import { archiveGateCycle, openGateStorage } from './gate-storage.js'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
} from 'lucide-react'
import {
  EXTRA_REASSESSMENT_BANK,
  GATE_DURATION_MINUTES,
  GATE_QUESTIONS,
  GATE_RUBRIC,
  GATE_SUBTITLE,
  GATE_TITLE,
  LEAK_GUIDANCE,
  N5_GATES,
  N5_ROSTER,
  PRACTICAL_PROOF_CHECKS,
  REASSESSMENT_BANK,
  getGateDefinition,
} from './n5-gate-data.js'
import {
  acknowledgeDiagnostics,
  claimOrSignInStudent,
  completePassphraseSetup,
  finalizeGateSubmission,
  formatSubmissionReceiptText,
  getActiveStudentRecord,
  getAllRoster,
  getGateSequenceStatus,
  getGateStage,
  getOrCreateDeviceId,
  getRecoveryDrillsForLeaks,
  hasZeroLeaks,
  isGateExpired,
  isRecoveryComplete,
  recordGateAnswer,
  recordGateConfidence,
  selectReassessmentQuestions,
  signOutStudent,
  startLockedGate,
  submitLockedGate,
  submitReassessment,
  updateActiveStudentRecord,
} from './n5-gate-engine.js'
import { downloadFile, saveFiles } from './files.js'
import { ingestOfficeFile, readOfficeIngestStore, recordOfficeInspection, writeOfficeIngestStore } from './office-ingest.js'
import { readLecturerStore } from './lecturer-engine.js'
import { syncStudentCloudWorkspace, uploadAndGradeOfficeArtifact } from './phase3-client.js'
import { Header } from './ui.jsx'

const STEPPER_ITEMS = [
  { key: 'gate', label: '1. Gate Attempt' },
  { key: 'diagnostics', label: '2. Leak Report' },
  { key: 'recovery', label: '3. Targeted Recovery' },
  { key: 'reassessment', label: '4. Reassessment' },
  { key: 'submitted', label: '5. Submitted' },
]

function createBlankRecord() {
  return {
    startedAt: null,
    endTime: null,
    submittedAt: null,
    timedOut: false,
    diagnosticsAckedAt: null,
    answers: {},
    confidence: {},
    result: null,
    recovery: {
      drills: {},
      checks: {},
      proofSummary: '',
      evidenceFiles: [],
      confirmedAt: null,
    },
    reassessment: {
      questionIds: [],
      answers: {},
      result: null,
    },
    finalSubmission: null,
  }
}

function formatRemainingTime(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function triggerTextDownload(filename, text, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([text], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

function getActiveStepperIndex(stage) {
  if (stage === 'briefing' || stage === 'locked_exam') return 0
  if (stage === 'diagnostics') return 1
  if (stage === 'recovery') return 2
  if (stage === 'reassessment') return 3
  if (stage === 'final_review' || stage === 'submitted') return 4
  return 0
}

export function N5Gate({ notify, onNav }) {
  const [storage] = useState(() => openGateStorage())
  const [store, setStore] = useState(() => getOrCreateDeviceId(storage.state).store)
  const [storageStatus, setStorageStatus] = useState(storage.status)
  const storeRef = useRef(store)
  const unconfirmed = !['ready','saved'].includes(storageStatus)

  useEffect(() => {
    if (!unconfirmed) return
    const warn = event => {event.preventDefault();event.returnValue = true}
    window.addEventListener('beforeunload',warn)
    return () => window.removeEventListener('beforeunload',warn)
  }, [unconfirmed])

  function commitStore(updater, requireSave = false) {
    const next = typeof updater === 'function' ? updater(storeRef.current) : updater
    const status = storage.save(next)
    setStorageStatus(status)
    if (requireSave && status !== 'saved') return false
    storeRef.current = next
    setStore(next)
    return status === 'saved'
  }

  // Auth state
  const [authMode, setAuthMode] = useState('roster')
  const [allocatedNumber, setAllocatedNumber] = useState('')
  const [firstName, setFirstName] = useState('')
  const [surname, setSurname] = useState('')
  const [secret, setSecret] = useState('')
  const [showSecret, setShowSecret] = useState(false)
  const [newPassphrase, setNewPassphrase] = useState('')
  const [confirmPassphrase, setConfirmPassphrase] = useState('')
  const [showNewPass, setShowNewPass] = useState(false)
  const [authError, setAuthError] = useState('')
  const [authBusy, setAuthBusy] = useState(false)

  // Exam & recovery UI state
  const [activeGateId, setActiveGateId] = useState('gate-01')
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [confirmEarlySubmit, setConfirmEarlySubmit] = useState(false)
  const [showRationale, setShowRationale] = useState(false)
  const [fileBusy, setFileBusy] = useState(false)
  const [finalBusy, setFinalBusy] = useState(false)
  const [confirmResetCycle, setConfirmResetCycle] = useState(false)

  const session = store.session
  const pendingAuth = store.pendingAuth
  const activeGate = useMemo(() => getGateDefinition(activeGateId), [activeGateId])
  const gateQuestions = activeGate.questions || GATE_QUESTIONS
  const lecturerStore = useMemo(() => readLecturerStore(), [store, activeGateId])
  const lecturerDecision = session ? lecturerStore?.gateDecisions?.[session.studentCode] || null : null
  const gateSequence = useMemo(() => getGateSequenceStatus(store, lecturerDecision), [store, lecturerDecision])
  const record = getActiveStudentRecord(store, activeGateId)
  const engineStage = getGateStage(session, record, nowMs)

  // Keep user on recovery until they click "Continue to Verification Reassessment"
  // so typing the 10th character of proofSummary doesn't unmount the editor mid-sentence.
  const stage =
    engineStage === 'reassessment' && !record?.recovery?.confirmedAt && !record?.reassessment?.result
      ? 'recovery'
      : engineStage

  const allRoster = useMemo(() => getAllRoster(store), [store])
  const drills = useMemo(
    () => getRecoveryDrillsForLeaks(record?.result?.recommendedLeaks || []),
    [record?.result?.recommendedLeaks]
  )

  const reassessmentQuestions = useMemo(() => {
    const ids = record?.reassessment?.questionIds || []
    if (ids.length > 0) {
      const byId = new Map([...REASSESSMENT_BANK, ...EXTRA_REASSESSMENT_BANK].map((q) => [q.id, q]))
      const resolved = ids.map((id) => byId.get(id)).filter(Boolean)
      if (resolved.length > 0) return resolved
    }
    return selectReassessmentQuestions(record?.result?.recommendedLeaks || [])
  }, [record?.reassessment?.questionIds, record?.result?.recommendedLeaks])

  // Live 50-minute countdown timer
  useEffect(() => {
    if (stage !== 'locked_exam' || !record?.endTime) return undefined
    setNowMs(Date.now())
    const timer = setInterval(() => {
      const current = Date.now()
      setNowMs(current)
      const latestRecord = getActiveStudentRecord(storeRef.current, activeGateId)
      if (latestRecord && isGateExpired(latestRecord, current)) {
        commitStore((prev) =>
          updateActiveStudentRecord(prev, (r) => submitLockedGate(r, current, true, activeGateId), activeGateId)
        )
        notify?.(`Time expired (${activeGate.durationMinutes}:00). Your ${activeGate.code} attempt has been locked and scored.`)
      }
    }, 500)
    return () => clearInterval(timer)
  }, [stage, record?.endTime, activeGateId])

  function resetAuthFields() {
    setSecret('')
    setNewPassphrase('')
    setConfirmPassphrase('')
    setAuthError('')
  }

  function handleSelectRosterCandidate(student) {
    setAuthMode('roster')
    setAllocatedNumber(student.allocatedNumber)
    setSurname(student.lastName)
    const hasPassphrase = Boolean(store.credentialsByStudent?.[student.studentCode])
    setSecret(hasPassphrase ? '' : student.initialCode)
    setAuthError('')
  }

  async function handleClaimOrSignIn(e) {
    e.preventDefault()
    setAuthError('')
    setAuthBusy(true)
    try {
      const payload =
        authMode === 'new'
          ? {
              allocatedNumber,
              firstName,
              lastName: surname,
              surname,
              secret,
            }
          : {
              allocatedNumber,
              surname,
              secret,
            }
      const res = await claimOrSignInStudent(storeRef.current, payload)
      if (!res.ok) {
        setAuthError(res.error || 'Could not verify student access.')
        return
      }
      commitStore(res.store)
      if (res.needsPassphraseSetup) {
        setNewPassphrase('')
        setConfirmPassphrase('')
        notify?.('Local roster match. Create a practice passphrase for this browser.')
      } else {
        resetAuthFields()
        notify?.(`Signed in as ${res.student.firstName} ${res.student.lastName} (${res.student.studentCode}).`)
      }
    } finally {
      setAuthBusy(false)
    }
  }

  async function handlePassphraseSetup(e) {
    e.preventDefault()
    setAuthError('')
    setAuthBusy(true)
    try {
      const res = await completePassphraseSetup(storeRef.current, {
        newPassphrase,
        confirmPassphrase,
      })
      if (!res.ok) {
        setAuthError(res.error || 'Could not save passphrase.')
        return
      }
      if (!commitStore(res.store, true)) {
        setAuthError('Passphrase save failed. Keep this form open and submit it again when storage is available.')
        return
      }
      resetAuthFields()
      notify?.(`Practice passphrase saved on this device. Welcome, ${res.session.firstName}!`)
    } finally {
      setAuthBusy(false)
    }
  }

  function handleSignOut() {
    if (!commitStore((prev) => signOutStudent(prev), true)) {
      notify?.('Sign-out failed. Stay with this device and retry sign-out before handing it over.')
      return
    }
    resetAuthFields()
    setConfirmEarlySubmit(false)
    setConfirmResetCycle(false)
    notify?.('Session lock cleared. Your saved progress remains on this device.')
  }

  function handleStartLockedGate() {
    const now = Date.now()
    setNowMs(now)
    commitStore((prev) => updateActiveStudentRecord(prev, (r) => startLockedGate(r, now), activeGateId))
    notify?.(`${activeGate.code} timer started (${activeGate.durationMinutes} minutes).`)
  }

  function handleSelectGateAnswer(questionId, optionIndex) {
    const now = Date.now()
    setConfirmEarlySubmit(false)
    commitStore((prev) =>
      updateActiveStudentRecord(prev, (r) => recordGateAnswer(r, questionId, optionIndex, now), activeGateId)
    )
  }

  function handleSelectGateConfidence(questionId, level) {
    const now = Date.now()
    commitStore((prev) =>
      updateActiveStudentRecord(prev, (r) => recordGateConfidence(r, questionId, level, now), activeGateId)
    )
  }

  function handleSubmitLockedGate() {
    const currentRecord = getActiveStudentRecord(storeRef.current, activeGateId)
    const answeredCount = gateQuestions.filter((q) =>
      Number.isInteger(currentRecord?.answers?.[q.id])
    ).length
    if (answeredCount < Math.ceil(gateQuestions.length / 2)) {
      notify?.(`Answer at least ${Math.ceil(gateQuestions.length / 2)} of ${gateQuestions.length} questions before locking your ${activeGate.code} attempt.`)
      return
    }
    if (answeredCount < gateQuestions.length && !confirmEarlySubmit) {
      setConfirmEarlySubmit(true)
      return
    }
    const now = Date.now()
    commitStore((prev) =>
      updateActiveStudentRecord(prev, (r) => submitLockedGate(r, now, false, activeGateId), activeGateId)
    )
    setConfirmEarlySubmit(false)
    notify?.(`${activeGate.code} locked and scored. Review your rubric and leak report.`)
  }

  function handleAcknowledgeDiagnostics() {
    commitStore((prev) =>
      updateActiveStudentRecord(prev, (r) => acknowledgeDiagnostics(r, Date.now()), activeGateId)
    )
  }

  function patchDrill(drillId, patch) {
    commitStore((prev) =>
      updateActiveStudentRecord(prev, (r) => {
        const currentDrills = r.recovery?.drills || {}
        return {
          ...r,
          recovery: {
            ...r.recovery,
            confirmedAt: null,
            drills: {
              ...currentDrills,
              [drillId]: {
                ...(currentDrills[drillId] || {}),
                ...patch,
              },
            },
          },
        }
      }, activeGateId)
    )
  }

  function toggleProofCheck(checkId) {
    commitStore((prev) =>
      updateActiveStudentRecord(prev, (r) => {
        const checks = r.recovery?.checks || {}
        return {
          ...r,
          recovery: {
            ...r.recovery,
            confirmedAt: null,
            checks: {
              ...checks,
              [checkId]: !checks[checkId],
            },
          },
        }
      }, activeGateId)
    )
  }

  function updateProofSummary(value) {
    commitStore((prev) =>
      updateActiveStudentRecord(prev, (r) => ({
        ...r,
        recovery: {
          ...r.recovery,
          confirmedAt: null,
          proofSummary: value,
        },
      }), activeGateId)
    )
  }

  async function handleAttachEvidenceFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !session?.studentCode) return
    setFileBusy(true)
    try {
      const fileId = `${activeGate.receiptPrefix.toLowerCase()}-${session.studentCode}-${Date.now()}`
      await saveFiles([{ id: fileId, blob: file }])
      let officeReport = null
      try {
        const buffer = await file.arrayBuffer()
        officeReport = await ingestOfficeFile({
          fileName: file.name,
          buffer,
          byteSize: file.size,
          studentCode: session.studentCode,
          course: 'cpn5',
          contextTag: `${activeGate.id}-recovery`,
          fileId,
        })
        const nextOffice = recordOfficeInspection(readOfficeIngestStore(), officeReport)
        writeOfficeIngestStore(nextOffice)
        const cloud = await uploadAndGradeOfficeArtifact({
          fileName: file.name,
          buffer,
          contentType: file.type || 'application/octet-stream',
          studentCode: session.studentCode,
          course: 'cpn5',
          contextTag: `${activeGate.id}-recovery`,
          receiptReferenceId: record?.finalSubmission?.referenceId || '',
        })
        if (cloud?.ok && cloud.artifact) {
          officeReport = { ...officeReport, ...cloud.artifact, fileId }
        }
      } catch {
        // Non-Office binary files still remain attached cleanly.
      }
      commitStore((prev) =>
        updateActiveStudentRecord(prev, (r) => ({
          ...r,
          recovery: {
            ...r.recovery,
            evidenceFiles: [
              ...(r.recovery?.evidenceFiles || []),
              {
                id: fileId,
                file: file.name,
                size: file.size,
                savedAt: Date.now(),
                officeSummary: officeReport?.summary || '',
                officeWarnings: officeReport?.leakWarnings?.length || 0,
              },
            ],
          },
        }), activeGateId)
      )
      notify?.(
        officeReport?.leakWarnings?.length
          ? `Attached "${file.name}" · ${officeReport.leakWarnings.length} Office check warning(s) flagged.`
          : `Attached "${file.name}" to your device evidence vault.`
      )
    } catch {
      notify?.('Could not save evidence file on this device. Keep your original file.')
    } finally {
      setFileBusy(false)
    }
  }

  function handleRemoveEvidenceFile(fileId) {
    commitStore((prev) =>
      updateActiveStudentRecord(prev, (r) => ({
        ...r,
        recovery: {
          ...r.recovery,
          evidenceFiles: (r.recovery?.evidenceFiles || []).filter((item) => item.id !== fileId),
        },
      }), activeGateId)
    )
  }

  function handleContinueToReassessment() {
    if (!isRecoveryComplete(record, drills)) return
    commitStore((prev) =>
      updateActiveStudentRecord(prev, (r) => ({
        ...r,
        recovery: {
          ...r.recovery,
          confirmedAt: Date.now(),
        },
      }), activeGateId)
    )
    notify?.('Recovery verified. Complete the 3 fresh reassessment questions.')
  }

  function handleBackToRecovery() {
    commitStore((prev) =>
      updateActiveStudentRecord(prev, (r) => ({
        ...r,
        recovery: {
          ...r.recovery,
          confirmedAt: null,
        },
      }), activeGateId)
    )
  }

  function handleSelectReassessmentAnswer(questionId, optionIndex) {
    commitStore((prev) =>
      updateActiveStudentRecord(prev, (r) => ({
        ...r,
        reassessment: {
          ...(r.reassessment || {}),
          answers: {
            ...(r.reassessment?.answers || {}),
            [questionId]: optionIndex,
          },
        },
      }), activeGateId)
    )
  }

  function handleVerifyReassessment() {
    const answers = record?.reassessment?.answers || {}
    const allAnswered = reassessmentQuestions.every((q) => Number.isInteger(answers[q.id]))
    if (!allAnswered) {
      notify?.('Answer all 3 reassessment questions before verifying.')
      return
    }
    commitStore((prev) =>
      updateActiveStudentRecord(prev, (r) => submitReassessment(r, answers, Date.now()), activeGateId)
    )
    notify?.('Reassessment verified. Review your final packet and submit.')
  }

  async function handleFinalizeSubmission() {
    if (!session || !record) return
    setFinalBusy(true)
    try {
      const updatedRecord = await finalizeGateSubmission(session, record, Date.now(), activeGateId)
      let nextStoreSnapshot = null
      commitStore((prev) => {
        const next = updateActiveStudentRecord(prev, () => updatedRecord, activeGateId)
        nextStoreSnapshot = next
        return next
      })
      const studentGateMap = {}
      for (const g of N5_GATES) {
        const gRec = getActiveStudentRecord(nextStoreSnapshot || storeRef.current, g.id)
        if (gRec?.submittedAt || gRec?.finalSubmission) {
          studentGateMap[g.id] = gRec
        }
      }
      syncStudentCloudWorkspace({
        studentCode: session.studentCode,
        profile: session,
        gateRecord: getActiveStudentRecord(nextStoreSnapshot || storeRef.current, 'gate-01'),
        gateRecordsByGate: studentGateMap,
      }).catch(() => {})
      notify?.(`N5 ${activeGate.code} practice receipt created. Check local save status before leaving.`)
    } catch (err) {
      notify?.(err?.message || `Unable to finalize ${activeGate.code} submission.`)
    } finally {
      setFinalBusy(false)
    }
  }

  function handleDownloadReceipt() {
    if (!record?.finalSubmission) return
    const text = formatSubmissionReceiptText(record.finalSubmission)
    triggerTextDownload(`N5-${activeGate.code.replace(/\s+/g, '-')}-Receipt-${record.finalSubmission.studentCode}.txt`, text)
    notify?.('Submission receipt (.txt) downloaded.')
  }

  function handleDownloadFullPacket() {
    if (!record?.finalSubmission || !session) return
    const packet = {
      gate: { id: activeGate.id, title: activeGate.title, subtitle: activeGate.subtitle, durationMinutes: activeGate.durationMinutes },
      student: {
        studentCode: session.studentCode,
        firstName: session.firstName,
        lastName: session.lastName,
        deviceId: session.deviceId,
      },
      gateResult: record.result,
      recovery: record.recovery,
      reassessment: record.reassessment,
      finalSubmission: record.finalSubmission,
    }
    triggerTextDownload(
      `N5-${activeGate.code.replace(/\s+/g, '-')}-Packet-${record.finalSubmission.studentCode}.json`,
      JSON.stringify(packet, null, 2),
      'application/json;charset=utf-8'
    )
    notify?.(`Full ${activeGate.code} packet (.json) downloaded.`)
  }

  function handleResetFreshCycle() {
    if (!commitStore(prev => archiveGateCycle(prev, activeGateId, createBlankRecord()), true)) return
    setConfirmResetCycle(false)
    setConfirmEarlySubmit(false)
    setShowRationale(false)
    notify?.(`Started a fresh N5 ${activeGate.code} practice cycle.`)
  }

  const activeStepIdx = getActiveStepperIndex(stage)
  const zeroLeaks = hasZeroLeaks(record)
  const answeredCount = gateQuestions.filter((q) => Number.isInteger(record?.answers?.[q.id])).length
  const remainingMs = record?.endTime ? Math.max(0, record.endTime - nowMs) : activeGate.durationMinutes * 60_000
  const timerUrgent = remainingMs <= 5 * 60_000
  const recoveryReady = isRecoveryComplete(record, drills)

  return (
    <div className="n5g-shell">
      <Header
        eyebrow="N5 LOCKED INTERVENTION SEQUENCE · GATES 01–06"
        title={activeGate.title}
        description={`${activeGate.subtitle} · Local practice only. Use sample details and a new practice passphrase. A receipt does not confirm lecturer delivery.`}
      >
        {onNav && (
          <button className="btn outline" type="button" onClick={() => onNav('overview')}>
            Back to Overview
          </button>
        )}
      </Header>

      {unconfirmed && <section className="practice-warning" role="alert">
        <span>{storageStatus === 'conflict' || storageStatus === 'invalid'
          ? 'The saved gate changed or could not be read. It has been preserved. Copy this work before leaving.'
          : 'Gate changes are unconfirmed. Keep this screen open and retry before leaving.'}</span>
        {!['invalid','conflict'].includes(storageStatus) &&
          <button className="btn outline" onClick={()=>commitStore(storeRef.current)}>Retry gate save</button>}
      </section>}
      {session && (
        <section className="n5g-identity-bar" aria-label="Active student session and Gate progress">
          <div className="n5g-identity-top">
            <div className="n5g-identity-meta">
              <span className="icon-tile mint">
                <UserCheck size={19} />
              </span>
              <div>
                <strong>
                  {session.firstName} {session.lastName} · {session.studentCode}
                </strong>
                <small>
                  Device Lock: {(session.deviceId || store.deviceId || 'local').slice(0, 12)}
                </small>
              </div>
            </div>
            <button className="btn outline" type="button" onClick={handleSignOut}>
              <LogOut size={16} /> Clear lock / Sign out
            </button>
          </div>

          <details className="capability-disclosure">
            <summary>What unlocks the next gate?</summary>
            <p>Submit the previous timed gate or ask for lecturer release. A lecturer hold can keep a new gate locked. A timed score alone does not confirm lecturer approval.</p>
            <p>Review your result. If skills need correction, complete the drills, show your work and try three fresh questions. A perfect score with no diagnosed gaps goes straight to packet review.</p>
            {gateSequence.filter(g=>!g.unlocked).map(g=><p key={g.id}>{g.code} · {g.lockReason}</p>)}
          </details>
          <div className="button-row" style={{ marginTop: 10 }} role="tablist" aria-label="Select N5 Gate 01 to 06">
            {gateSequence.map((g) => {
              const isSelected = g.id === activeGateId
              return (
                <button
                  key={g.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  disabled={!g.unlocked}
                  title={g.unlocked ? g.title : g.lockReason}
                  className={isSelected ? 'btn primary' : 'btn outline'}
                  style={{ minHeight: 36, padding: '0 12px', fontSize: '.82rem', opacity: g.unlocked ? 1 : 0.6 }}
                  onClick={() => {
                    setActiveGateId(g.id)
                    setConfirmEarlySubmit(false)
                    setConfirmResetCycle(false)
                    setShowRationale(false)
                  }}
                >
                  {!g.unlocked && <Lock size={13} />}
                  {g.completed && <CheckCircle2 size={13} />}
                  <span>
                    {g.code}
                    {g.completed && g.percent !== null ? ` (${g.percent}%)` : !g.unlocked ? ' · Locked' : ''}
                  </span>
                </button>
              )
            })}
          </div>

          <ol className="n5g-stepper" aria-label={`${activeGate.code} workflow steps`}>
            {STEPPER_ITEMS.map((item, index) => {
              const exemptStep = zeroLeaks && (item.key === 'recovery' || item.key === 'reassessment')
              const isDone = stage === 'submitted' ? true : exemptStep || index < activeStepIdx
              const isActive = stage !== 'submitted' && !exemptStep && index === activeStepIdx
              return (
                <li
                  key={item.key}
                  className={`n5g-step ${isDone ? 'done' : ''} ${isActive ? 'active' : ''}`}
                  aria-current={isActive ? 'step' : undefined}
                >
                  <span className="n5g-step-num">{isDone ? '✓' : index + 1}</span>
                  <span className="n5g-step-label">
                    {exemptStep ? `${item.label} (Exempt)` : item.label}
                  </span>
                </li>
              )
            })}
          </ol>
        </section>
      )}

      {/* STAGE 1: AUTH & DEVICE SESSION LOCK */}
      {stage === 'auth' && (
        <section className="n5g-panel n5g-auth-wrap" aria-labelledby="n5g-auth-heading">
          {pendingAuth ? (
            <form onSubmit={handlePassphraseSetup} noValidate>
              <div className="eyebrow">FIRST-TIME DEVICE LOCK SETUP</div>
              <h2 id="n5g-auth-heading">Create Your Private Passphrase</h2>
              <p>
                Claiming record for{' '}
                <strong>
                  {pendingAuth.firstName} {pendingAuth.lastName} ({pendingAuth.studentCode})
                </strong>
                . Set a personal passphrase (minimum 8 characters, including letters and numbers).
                Future sign-ins on this device will require this passphrase.
              </p>

              {authError && (
                <div className="n5g-alert error" role="alert">
                  <AlertTriangle size={17} />
                  <span>{authError}</span>
                </div>
              )}

              <div className="n5g-form-grid">
                <label className="field" htmlFor="n5g-new-passphrase">
                  <span>New private passphrase</span>
                  <div className="n5g-password-wrap">
                    <input
                      id="n5g-new-passphrase"
                      type={showNewPass ? 'text' : 'password'}
                      value={newPassphrase}
                      onChange={(e) => setNewPassphrase(e.target.value)}
                      placeholder="e.g. Sankofa2026"
                      autoComplete="new-password"
                      required
                    />
                    <button
                      className="icon-button"
                      type="button"
                      aria-label={showNewPass ? 'Hide passphrase' : 'Show passphrase'}
                      aria-pressed={showNewPass}
                      onClick={() => setShowNewPass((v) => !v)}
                    >
                      {showNewPass ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </label>

                <label className="field" htmlFor="n5g-confirm-passphrase">
                  <span>Confirm passphrase</span>
                  <input
                    id="n5g-confirm-passphrase"
                    type={showNewPass ? 'text' : 'password'}
                    value={confirmPassphrase}
                    onChange={(e) => setConfirmPassphrase(e.target.value)}
                    placeholder="Re-enter passphrase"
                    autoComplete="new-password"
                    required
                  />
                </label>
              </div>

              <div className="button-row">
                <button className="btn primary" type="submit" disabled={authBusy}>
                  <KeyRound size={16} />
                  {authBusy ? 'Securing session...' : 'Save Passphrase & Lock Session'}
                </button>
                <button
                  className="btn outline"
                  type="button"
                  onClick={handleSignOut}
                  disabled={authBusy}
                >
                  Use a different student number
                </button>
              </div>
            </form>
          ) : (
            <div>
              <div className="eyebrow">STUDENT ACCESS &amp; SESSION LOCK</div>
              <h2 id="n5g-auth-heading">Sign in to N5 Gates 01–06</h2>
              <p>
                Verify your allocated number and surname to bind N5 Gates 01–06 to your student
                record on this device.
              </p>

              <div className="segmented" role="tablist" aria-label="Student registration mode" style={{ marginTop: 12 }}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'roster'}
                  className={authMode === 'roster' ? 'active' : ''}
                  onClick={() => {
                    setAuthMode('roster')
                    setAuthError('')
                  }}
                >
                  <UserCheck size={14} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                  Rostered Student
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'new'}
                  className={authMode === 'new' ? 'active' : ''}
                  onClick={() => {
                    setAuthMode('new')
                    setAllocatedNumber('')
                    setFirstName('')
                    setSurname('')
                    setSecret('')
                    setAuthError('')
                  }}
                >
                  <UserPlus size={14} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                  New Candidate
                </button>
              </div>

              {authMode === 'roster' && allRoster.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <small className="muted">Quick-select cohort student:</small>
                  <div className="n5g-roster-chips">
                    {allRoster.map((student) => {
                      const active =
                        allocatedNumber.trim().toUpperCase().replace(/^N5-/, '') ===
                        student.allocatedNumber
                      const claimed = Boolean(store.credentialsByStudent?.[student.studentCode])
                      return (
                        <button
                          key={student.studentCode}
                          type="button"
                          className={`n5g-chip ${active ? 'active' : ''}`}
                          onClick={() => handleSelectRosterCandidate(student)}
                        >
                          {student.studentCode} · {student.firstName} {student.lastName}
                          {claimed ? ' (Locked)' : ''}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {authError && (
                <div className="n5g-alert error" role="alert">
                  <AlertTriangle size={17} />
                  <span>{authError}</span>
                </div>
              )}

              <form onSubmit={handleClaimOrSignIn} noValidate style={{ marginTop: 8 }}>
                <div className="n5g-form-grid">
                  <label className="field" htmlFor="n5g-alloc-num">
                    <span>Allocated student number</span>
                    <input
                      id="n5g-alloc-num"
                      type="text"
                      value={allocatedNumber}
                      onChange={(e) => setAllocatedNumber(e.target.value)}
                      placeholder={authMode === 'roster' ? 'e.g. 101 or N5-101' : 'e.g. 106 or N5-106'}
                      required
                    />
                  </label>

                  {authMode === 'new' && (
                    <label className="field" htmlFor="n5g-first-name">
                      <span>First name</span>
                      <input
                        id="n5g-first-name"
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="e.g. Zanele"
                        required
                      />
                    </label>
                  )}

                  <label className="field" htmlFor="n5g-surname">
                    <span>Surname</span>
                    <input
                      id="n5g-surname"
                      type="text"
                      value={surname}
                      onChange={(e) => setSurname(e.target.value)}
                      placeholder="e.g. Mokoena"
                      required
                    />
                  </label>

                  {authMode === 'roster' && (
                    <label className="field" htmlFor="n5g-secret">
                      <span>Initial access code or personal passphrase</span>
                      <div className="n5g-password-wrap">
                        <input
                          id="n5g-secret"
                          type={showSecret ? 'text' : 'password'}
                          value={secret}
                          onChange={(e) => setSecret(e.target.value)}
                          placeholder="First visit: N5-101 · Returning: passphrase"
                          autoComplete="current-password"
                          required
                        />
                        <button
                          className="icon-button"
                          type="button"
                          aria-label={showSecret ? 'Hide access code' : 'Show access code'}
                          aria-pressed={showSecret}
                          onClick={() => setShowSecret((v) => !v)}
                        >
                          {showSecret ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </label>
                  )}
                </div>

                {authMode === 'new' && (
                  <p className="compact muted" style={{ marginBottom: 10 }}>
                    After verifying your candidate details, you will set your private passphrase on
                    the next screen.
                  </p>
                )}

                <div className="button-row" style={{ marginTop: 6 }}>
                  <button className="btn primary" type="submit" disabled={authBusy}>
                    <Lock size={16} />
                    {authBusy
                      ? 'Verifying...'
                      : authMode === 'new'
                        ? 'Register & Set Passphrase'
                        : 'Verify & Continue'}
                  </button>
                </div>
              </form>

              <details className="n5g-demo-details">
                <summary>Demo cohort credentials for testing</summary>
                <p className="compact muted" style={{ marginTop: 6 }}>
                  First-time claims use the student code (e.g. <code>N5-101</code>) as the initial
                  access code, then prompt for private passphrase creation.
                </p>
                <ul className="n5g-demo-list">
                  {N5_ROSTER.map((student) => (
                    <li key={student.studentCode}>
                      <span>
                        <strong>{student.studentCode}</strong> · {student.firstName}{' '}
                        {student.lastName} (Initial code: <code>{student.initialCode}</code>)
                      </span>
                      <button
                        className="btn outline"
                        type="button"
                        style={{ minHeight: 32, padding: '0 10px', fontSize: '.76rem' }}
                        onClick={() => handleSelectRosterCandidate(student)}
                      >
                        Fill
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            </div>
          )}
        </section>
      )}

      {/* STAGE 2: BRIEFING & SEQUENCE LOCK */}
      {stage === 'briefing' && (
        <section className="n5g-panel" aria-labelledby="n5g-briefing-heading">
          <div className="eyebrow">STAGE 1 · {activeGate.code.toUpperCase()} BRIEFING &amp; SEQUENCE LOCK</div>
          <h2 id="n5g-briefing-heading">Ready to start N5 {activeGate.code}</h2>
          <p>
            {activeGate.target}{' '}
            Once you start, your <strong>{activeGate.durationMinutes}-minute fixed clock</strong> begins
            immediately and cannot be paused or reset. Answer all {gateQuestions.length} questions (100 marks total)
            before progressing to your leak profile, targeted recovery drills, and reassessment.
          </p>

          <div className="n5g-alert info" style={{ marginTop: 12 }}>
            <ShieldCheck size={18} />
            <div>
              <strong>Enforced Read → Plan → Execute → Verify rules</strong>
              <div className="compact">
                {gateQuestions.length} diagnostic &amp; practical control items · 100 total marks · Critical-leak
                deductions apply if core file, formula, or print checks are missed.
                {activeGate.eraNote ? ` · ${activeGate.eraNote}` : ''}
              </div>
            </div>
          </div>

          <h3 style={{ marginTop: 14 }}>5-Dimension Gate Rubric</h3>
          <div className="n5g-rubric-grid">
            {Object.values(GATE_RUBRIC).map((dim) => (
              <div className="n5g-rubric-card" key={dim.code}>
                <div className="n5g-rubric-head">
                  <strong>{dim.title}</strong>
                  <span className="pill neutral">{dim.code.replace(/_/g, ' ')}</span>
                </div>
                <p className="compact">{dim.detail}</p>
              </div>
            ))}
          </div>

          <div className="button-row" style={{ marginTop: 14 }}>
            <button className="btn primary" type="button" onClick={handleStartLockedGate}>
              <Lock size={16} /> Start Locked {activeGate.code} ({activeGate.durationMinutes} min)
            </button>
          </div>
        </section>
      )}

      {/* STAGE 3: LOCKED TIMED GATE */}
      {stage === 'locked_exam' && (
        <section className="stack" aria-labelledby="n5g-exam-heading">
          <div className="n5g-timer-bar" role="status" aria-live="polite">
            <div className="n5g-timer-meta">
              <strong id="n5g-exam-heading">Locked {activeGate.code} in progress</strong> · {answeredCount} /{' '}
              {gateQuestions.length} answered
            </div>
            <span className={`timer ${timerUrgent ? 'urgent' : ''}`}>
              <Clock size={16} /> {formatRemainingTime(remainingMs)}
            </span>
          </div>

          {gateQuestions.map((q, index) => {
            const selected = record?.answers?.[q.id]
            const confidence = record?.confidence?.[q.id] || ''
            return (
              <article className="n5g-question-card" key={q.id}>
                <div className="n5g-question-head">
                  <span className="pill neutral">
                    Question {index + 1} of {gateQuestions.length} · {q.marks} marks
                  </span>
                  <span className="compact muted">
                    {GATE_RUBRIC[q.rubricCategory]?.title || q.rubricCategory}
                  </span>
                </div>

                <fieldset>
                  <legend>
                    {index + 1}. {q.prompt}
                  </legend>
                  <div className="stack">
                    {q.options.map((opt, optIdx) => {
                      const isChecked = selected === optIdx
                      return (
                        <label
                          key={optIdx}
                          className={`n5g-option ${isChecked ? 'selected' : ''}`}
                        >
                          <input
                            type="radio"
                            name={q.id}
                            checked={isChecked}
                            onChange={() => handleSelectGateAnswer(q.id, optIdx)}
                          />
                          <span>{opt}</span>
                        </label>
                      )
                    })}
                  </div>
                </fieldset>

                <div className="n5g-confidence-row">
                  <span>Confidence (optional):</span>
                  <div className="segmented" role="group" aria-label={`Confidence for question ${index + 1}`}>
                    {[
                      ['unsure', 'Unsure'],
                      ['likely', 'Likely'],
                      ['certain', 'Certain'],
                    ].map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        className={confidence === val ? 'active' : ''}
                        onClick={() => handleSelectGateConfidence(q.id, val)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </article>
            )
          })}

          {confirmEarlySubmit && answeredCount < gateQuestions.length && (
            <div className="n5g-alert warn" role="alert">
              <AlertTriangle size={18} />
              <div>
                <strong>
                  {gateQuestions.length - answeredCount} question(s) are still unanswered.
                </strong>{' '}
                Unanswered items score 0 marks and trigger leak remediation. Click{' '}
                <strong>Lock &amp; Submit {activeGate.code}</strong> again to confirm locking now, or complete
                the remaining questions above.
              </div>
            </div>
          )}

          <div className="n5g-panel">
            <div className="button-row" style={{ justifyContent: 'space-between' }}>
              <span className="compact muted">
                {answeredCount === gateQuestions.length
                  ? `All ${gateQuestions.length} questions answered. Ready to lock and score.`
                  : `${answeredCount} of ${gateQuestions.length} answered (minimum ${Math.ceil(gateQuestions.length / 2)} required to submit early).`}
              </span>
              <button
                className="btn primary"
                type="button"
                disabled={answeredCount < Math.ceil(gateQuestions.length / 2)}
                onClick={handleSubmitLockedGate}
              >
                <Lock size={16} />
                {confirmEarlySubmit ? `Confirm Lock & Submit ${activeGate.code}` : `Lock & Submit ${activeGate.code}`}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* STAGE 4: RUBRIC & LEAK REPORT */}
      {stage === 'diagnostics' && record?.result && (
        <section className="n5g-panel stack" aria-labelledby="n5g-diag-heading">
          <div className="n5g-score-hero">
            <div>
              <div className="eyebrow" style={{ color: '#ffcb8d' }}>
                STAGE 2 · RUBRIC &amp; LEAK REPORT
              </div>
              <h2 id="n5g-diag-heading">
                {record.result.score}/{record.result.total} Net Marks ({record.result.percent}%)
              </h2>
              <p>
                Raw score: {record.result.rawScore}/{record.result.total}
                {record.result.deductionTotal > 0
                  ? ` · Critical-leak deductions: -${record.result.deductionTotal} marks`
                  : ' · No critical-leak deductions'}
                {record.timedOut ? ' · Auto-submitted at 50:00 timeout' : ''}
              </p>
            </div>
            <div>
              <span
                className={`n5g-band-pill ${String(record.result.readinessBand || 'critical').replace(/_/g, '-')}`}
              >
                Readiness: {record.result.readinessLabel}
              </span>
            </div>
          </div>

          {record.result.deductions?.length > 0 && (
            <div className="n5g-alert warn">
              <AlertTriangle size={18} />
              <div>
                <strong>Critical-Leak Deductions Triggered (-5 each):</strong>{' '}
                {record.result.deductions
                  .map((d) => `${d.title} (-${d.points})`)
                  .join(' · ')}
              </div>
            </div>
          )}

          {record.result.overconfidentCount > 0 && (
            <div className="n5g-alert error">
              <AlertTriangle size={18} />
              <div>
                <strong>
                  {record.result.overconfidentCount} confident error
                  {record.result.overconfidentCount > 1 ? 's' : ''} detected:
                </strong>{' '}
                You marked &ldquo;Certain&rdquo; on {record.result.overconfidentCount} missed
                question{record.result.overconfidentCount > 1 ? 's' : ''}. Slow down to verify
                before executing.
              </div>
            </div>
          )}

          <div>
            <h3>5-Dimension Rubric Breakdown</h3>
            <div className="n5g-rubric-grid">
              {Object.values(record.result.rubricScores || {}).map((item) => (
                <div className="n5g-rubric-card" key={item.code}>
                  <div className="n5g-rubric-head">
                    <strong>{item.title}</strong>
                    <span>
                      {item.earned}/{item.possible} ({item.percent}%)
                    </span>
                  </div>
                  <div className="n5g-rubric-bar" aria-hidden="true">
                    <div className="n5g-rubric-fill" style={{ width: `${item.percent}%` }} />
                  </div>
                  <small className="muted">
                    {item.missedCount === 0
                      ? 'All criteria met'
                      : `${item.missedCount} item(s) missed in this dimension`}
                  </small>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3>Ranked Leak Profile &amp; Immediate Actions</h3>
            {record.result.recommendedLeaks?.length > 0 ? (
              <div className="stack" style={{ marginTop: 8 }}>
                {record.result.recommendedLeaks.map((leak, idx) => {
                  const guidance = LEAK_GUIDANCE[leak]
                  const count = record.result.leakCounts?.[leak] || 0
                  return (
                    <div className="n5g-leak-card" key={leak}>
                      <div className="n5g-question-head">
                        <strong>
                          #{idx + 1} · {guidance?.title || leak}
                        </strong>
                        <span className="pill neutral">{count} missed</span>
                      </div>
                      <p className="compact">{guidance?.action}</p>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="n5g-alert info" style={{ marginTop: 8 }}>
                <CheckCircle2 size={18} />
                <span>
                  100% Mastery — Zero skill leaks detected! Targeted recovery and weak-area
                  reassessment are not required. Review your breakdown below and proceed directly to
                  final submission.
                </span>
              </div>
            )}
          </div>

          <details
            className="n5g-demo-details"
            open={showRationale}
            onToggle={(e) => setShowRationale(e.currentTarget.open)}
          >
            <summary>Question-by-question rationale review ({gateQuestions.length} items)</summary>
            <div className="stack" style={{ marginTop: 10 }}>
              {gateQuestions.map((q, idx) => {
                const chosen = record.answers?.[q.id]
                const isCorrect = chosen === q.correctIndex
                return (
                  <article className="n5g-question-card" key={q.id}>
                    <div className="n5g-question-head">
                      <strong>
                        {idx + 1}. {q.prompt}
                      </strong>
                      <span className={isCorrect ? 'success-text' : 'error-text'}>
                        {isCorrect ? 'Correct' : 'Missed'}
                      </span>
                    </div>
                    <p className="compact">
                      <strong>Your answer:</strong>{' '}
                      {Number.isInteger(chosen) ? q.options[chosen] : 'Unanswered'}
                      {record.confidence?.[q.id] ? ` (${record.confidence[q.id]})` : ''}
                    </p>
                    {!isCorrect && (
                      <p className="compact">
                        <strong>Correct answer:</strong> {q.options[q.correctIndex]}
                      </p>
                    )}
                    <p className="compact muted">{q.rationale}</p>
                  </article>
                )
              })}
            </div>
          </details>

          <div className="button-row">
            <button className="btn primary" type="button" onClick={handleAcknowledgeDiagnostics}>
              {zeroLeaks ? 'Proceed to Final Submission' : 'Begin Targeted Recovery'}{' '}
              <ArrowRight size={16} />
            </button>
          </div>
        </section>
      )}

      {/* STAGE 5: TARGETED RECOVERY & PRACTICAL VERIFICATION */}
      {stage === 'recovery' && (
        <section className="n5g-panel stack" aria-labelledby="n5g-recovery-heading">
          <div>
            <div className="eyebrow">STAGE 3 · TARGETED RECOVERY &amp; EVIDENCE</div>
            <h2 id="n5g-recovery-heading">Repair your diagnosed leaks</h2>
            <p>
              Complete each assigned drill (write your own answer, reveal criteria, check off all
              criteria, and write a changed-facts correction), then confirm the Week 1 Class 1
              practical verification checks below.
            </p>
          </div>

          {drills.map((drill, idx) => {
            const attempt = record?.recovery?.drills?.[drill.id] || {}
            const points = Array.isArray(attempt.points) ? attempt.points : []
            const drillDone =
              attempt.revealed === true &&
              Boolean(String(attempt.answer || '').trim()) &&
              Boolean(String(attempt.correction || '').trim()) &&
              drill.answerPoints.every((_, pIdx) => points.includes(pIdx))

            return (
              <article className="n5g-drill-card" key={drill.id}>
                <div className="n5g-question-head">
                  <div>
                    <small className="muted">
                      Drill {idx + 1} of {drills.length} · {LEAK_GUIDANCE[drill.leak]?.title || drill.leak}
                    </small>
                    <h3>{drill.topic}</h3>
                  </div>
                  <span className="pill neutral">{drillDone ? 'Completed ✓' : 'In progress'}</span>
                </div>

                <p>{drill.text}</p>

                <label className="field" htmlFor={`drill-answer-${drill.id}`}>
                  <span>1. Write your independent answer before revealing criteria</span>
                  <textarea
                    id={`drill-answer-${drill.id}`}
                    value={attempt.answer || ''}
                    onChange={(e) =>
                      patchDrill(drill.id, {
                        answer: e.target.value,
                        revealed: false,
                        points: [],
                        correction: '',
                      })
                    }
                    placeholder="Explain the exact rule, formula, or sequence in your own words..."
                  />
                </label>

                <div>
                  <button
                    className="btn outline"
                    type="button"
                    disabled={!String(attempt.answer || '').trim()}
                    onClick={() => patchDrill(drill.id, { revealed: true })}
                  >
                    Reveal Criteria &amp; Explanation
                  </button>
                </div>

                {attempt.revealed && (
                  <div className="learning-callout">
                    <p>
                      <strong>Expected reasoning:</strong> {drill.explanation}
                    </p>
                    <div className="n5g-checklist" role="group" aria-label={`Criteria for ${drill.topic}`}>
                      {drill.answerPoints.map((pt, pIdx) => {
                        const checked = points.includes(pIdx)
                        return (
                          <label className="n5g-check-item" key={pIdx}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                const nextPoints = checked
                                  ? points.filter((x) => x !== pIdx)
                                  : [...points, pIdx]
                                patchDrill(drill.id, { points: nextPoints })
                              }}
                            />
                            <span>{pt.label}</span>
                          </label>
                        )
                      })}
                    </div>

                    <label className="field" htmlFor={`drill-correction-${drill.id}`}>
                      <span>2. Changed-facts correction (apply the rule to a new scenario)</span>
                      <textarea
                        id={`drill-correction-${drill.id}`}
                        value={attempt.correction || ''}
                        onChange={(e) => patchDrill(drill.id, { correction: e.target.value })}
                        placeholder="State how your answer stays valid when the target cell, filename, or requirement changes..."
                      />
                    </label>
                  </div>
                )}
              </article>
            )
          })}

          <div className="n5g-drill-card">
            <div className="eyebrow">WEEK 1 CLASS 1 VERIFICATION CHECK</div>
            <h3>Practical File &amp; Output Proof</h3>
            <p className="compact">
              Confirm all three Week 1 control checks, enter your verification summary (at least 10
              characters), and optionally attach a working file to this device.
            </p>

            <div className="n5g-checklist">
              {Object.values(PRACTICAL_PROOF_CHECKS).map((item) => {
                const checked = Boolean(record?.recovery?.checks?.[item.id])
                return (
                  <label className="n5g-check-item" key={item.id}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleProofCheck(item.id)}
                    />
                    <div>
                      <strong>{item.label}</strong>
                      <small>{item.detail}</small>
                    </div>
                  </label>
                )
              })}
            </div>

            <label className="field" htmlFor="n5g-proof-summary">
              <span>Written verification summary (min 10 characters)</span>
              <textarea
                id="n5g-proof-summary"
                value={record?.recovery?.proofSummary || ''}
                onChange={(e) => updateProofSummary(e.target.value)}
                placeholder="Describe the command verb, target filename, and how you reopened/verified your file..."
              />
            </label>

            <label className="field" htmlFor="n5g-evidence-upload">
              <span>Optional practical working file (saved in browser IndexedDB)</span>
              <input
                id="n5g-evidence-upload"
                type="file"
                disabled={fileBusy}
                onChange={handleAttachEvidenceFile}
              />
            </label>

            {record?.recovery?.evidenceFiles?.length > 0 && (
              <div className="stack">
                {record.recovery.evidenceFiles.map((fileItem) => (
                  <div className="row-card card" key={fileItem.id}>
                    <FileText size={17} />
                    <div>
                      <strong>{fileItem.file}</strong>
                      <small>Saved on this device</small>
                    </div>
                    <div className="button-row push-right">
                      <button
                        className="btn outline"
                        type="button"
                        onClick={() =>
                          downloadFile(fileItem).catch(() =>
                            notify?.('Evidence file is unavailable on this device.')
                          )
                        }
                      >
                        <Download size={14} /> Download
                      </button>
                      <button
                        className="btn outline"
                        type="button"
                        onClick={() => handleRemoveEvidenceFile(fileItem.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="button-row" style={{ justifyContent: 'space-between' }}>
            <span className="compact muted">
              {recoveryReady
                ? 'All drills and verification checks complete.'
                : 'Complete all drills, all 3 verification checkboxes, and a 10+ char proof summary to continue.'}
            </span>
            <button
              className="btn primary"
              type="button"
              disabled={!recoveryReady}
              onClick={handleContinueToReassessment}
            >
              Continue to Verification Reassessment <ArrowRight size={16} />
            </button>
          </div>
        </section>
      )}

      {/* STAGE 6: FRESH REASSESSMENT & FINAL SUBMISSION */}
      {stage === 'reassessment' && (
        <section className="n5g-panel stack" aria-labelledby="n5g-reassess-heading">
          <div className="n5g-question-head">
            <div>
              <div className="eyebrow">STAGE 4 · FRESH VERIFICATION REASSESSMENT</div>
              <h2 id="n5g-reassess-heading">Confirm transfer on 3 fresh questions</h2>
              <p>
                These 3 unseen checks target your weak areas. Answer all 3, verify your score, then
                submit your final {activeGate.code} packet.
              </p>
            </div>
            {!record?.reassessment?.result && (
              <button className="btn outline" type="button" onClick={handleBackToRecovery}>
                Edit Recovery &amp; Evidence
              </button>
            )}
          </div>

          {!record?.reassessment?.result ? (
            <>
              {reassessmentQuestions.map((q, index) => {
                const selected = record?.reassessment?.answers?.[q.id]
                return (
                  <article className="n5g-question-card" key={q.id}>
                    <div className="n5g-question-head">
                      <span className="pill neutral">
                        Fresh Check {index + 1} of {reassessmentQuestions.length}
                      </span>
                      <span className="compact muted">
                        {LEAK_GUIDANCE[q.leak]?.title || q.leak}
                      </span>
                    </div>
                    <fieldset>
                      <legend>
                        {index + 1}. {q.prompt}
                      </legend>
                      <div className="stack">
                        {q.options.map((opt, optIdx) => {
                          const isChecked = selected === optIdx
                          return (
                            <label
                              key={optIdx}
                              className={`n5g-option ${isChecked ? 'selected' : ''}`}
                            >
                              <input
                                type="radio"
                                name={`re-${q.id}`}
                                checked={isChecked}
                                onChange={() => handleSelectReassessmentAnswer(q.id, optIdx)}
                              />
                              <span>{opt}</span>
                            </label>
                          )
                        })}
                      </div>
                    </fieldset>
                  </article>
                )
              })}

              <div className="button-row">
                <button
                  className="btn primary"
                  type="button"
                  disabled={
                    !reassessmentQuestions.every((q) =>
                      Number.isInteger(record?.reassessment?.answers?.[q.id])
                    )
                  }
                  onClick={handleVerifyReassessment}
                >
                  <FileCheck2 size={16} /> Verify Reassessment
                </button>
              </div>
            </>
          ) : (
            <>
              <div
                className={`n5g-alert ${record.reassessment.result.passed ? 'info' : 'warn'}`}
              >
                {record.reassessment.result.passed ? (
                  <CheckCircle2 size={18} />
                ) : (
                  <AlertTriangle size={18} />
                )}
                <div>
                  <strong>
                    Reassessment Result: {record.reassessment.result.correct}/
                    {record.reassessment.result.total} correct (
                    {record.reassessment.result.passed
                      ? 'Verification Passed'
                      : 'Review Recommended'}
                    )
                  </strong>
                  <div className="compact">
                    {record.reassessment.result.passed
                      ? 'Your targeted recovery transferred cleanly to unseen questions.'
                      : 'Review the explanations below before locking your final submission packet.'}
                  </div>
                </div>
              </div>

              <div className="stack">
                {record.reassessment.result.details.map((item, idx) => {
                  const sourceQ = reassessmentQuestions.find((q) => q.id === item.id)
                  return (
                    <article className="n5g-question-card" key={item.id}>
                      <div className="n5g-question-head">
                        <strong>
                          {idx + 1}. {item.prompt}
                        </strong>
                        <span className={item.correct ? 'success-text' : 'error-text'}>
                          {item.correct ? 'Correct' : 'Missed'}
                        </span>
                      </div>
                      {sourceQ && (
                        <p className="compact">
                          <strong>Your answer:</strong> {sourceQ.options[item.selectedIndex]}
                          {!item.correct && (
                            <>
                              {' '}
                              · <strong>Expected:</strong> {sourceQ.options[item.correctIndex]}
                            </>
                          )}
                        </p>
                      )}
                      <p className="compact muted">{item.rationale}</p>
                    </article>
                  )
                })}
              </div>

              <div className="n5g-drill-card" aria-label="Final Submission Packet Review">
                <div className="eyebrow">FINAL SUBMISSION PACKET REVIEW</div>
                <h3>Ready to seal N5 {activeGate.code}</h3>
                <div className="n5g-packet-grid">
                  <div className="n5g-packet-item">
                    <small>Student Identity</small>
                    <strong>
                      {session.firstName} {session.lastName} ({session.studentCode})
                    </strong>
                  </div>
                  <div className="n5g-packet-item">
                    <small>{activeGate.code} Score &amp; Readiness</small>
                    <strong>
                      {record.result.score}/{record.result.total} ({record.result.percent}%) ·{' '}
                      {record.result.readinessLabel}
                    </strong>
                  </div>
                  <div className="n5g-packet-item">
                    <small>Leaks Addressed</small>
                    <strong>
                      {record.result.recommendedLeaks?.length
                        ? record.result.recommendedLeaks.join(', ')
                        : 'None (100% accuracy)'}
                    </strong>
                  </div>
                  <div className="n5g-packet-item">
                    <small>Reassessment &amp; Evidence Files</small>
                    <strong>
                      {record.reassessment.result.correct}/{record.reassessment.result.total} ·{' '}
                      {record.recovery?.evidenceFiles?.length
                        ? record.recovery.evidenceFiles.map((f) => f.file).join(', ')
                        : 'Summary check only'}
                    </strong>
                  </div>
                </div>
                <div className="n5g-packet-item">
                  <small>Recovery Verification Summary</small>
                  <p className="compact prewrap">{record.recovery?.proofSummary}</p>
                </div>

                <div className="button-row" style={{ marginTop: 6 }}>
                  <button
                    className="btn primary"
                    type="button"
                    disabled={finalBusy}
                    onClick={handleFinalizeSubmission}
                  >
                    <ShieldCheck size={17} />
                    {finalBusy ? 'Generating SHA-256 Receipt...' : `Submit N5 ${activeGate.code}`}
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* STAGE 6B: 100% SCORE DIRECT FINAL SUBMISSION REVIEW */}
      {stage === 'final_review' && record?.result && (
        <section className="n5g-panel stack" aria-labelledby="n5g-final-review-heading">
          <div className="n5g-alert info">
            <CheckCircle2 size={18} />
            <div>
              <strong>100% Gate Mastery — Targeted Recovery &amp; Reassessment Exempt</strong>
              <div className="compact">
                You answered all {gateQuestions.length} {activeGate.code} items correctly with
                zero skill leaks. Review your packet below and submit to seal your receipt.
              </div>
            </div>
          </div>

          <div className="n5g-drill-card" aria-label="Final Submission Packet Review">
            <div className="eyebrow">FINAL SUBMISSION PACKET REVIEW</div>
            <h2 id="n5g-final-review-heading">Ready to seal N5 {activeGate.code}</h2>
            <div className="n5g-packet-grid">
              <div className="n5g-packet-item">
                <small>Student Identity</small>
                <strong>
                  {session.firstName} {session.lastName} ({session.studentCode})
                </strong>
              </div>
              <div className="n5g-packet-item">
                <small>{activeGate.code} Score &amp; Readiness</small>
                <strong>
                  {record.result.score}/{record.result.total} ({record.result.percent}%) ·{' '}
                  {record.result.readinessLabel}
                </strong>
              </div>
              <div className="n5g-packet-item">
                <small>Targeted Recovery</small>
                <strong>Exempt (0 leaks detected)</strong>
              </div>
              <div className="n5g-packet-item">
                <small>Reassessment</small>
                <strong>Exempt (100% Gate score)</strong>
              </div>
            </div>

            <label className="field" htmlFor="n5g-optional-evidence-upload">
              <span>Optional practical working file (not required for 100% mastery)</span>
              <input
                id="n5g-optional-evidence-upload"
                type="file"
                disabled={fileBusy}
                onChange={handleAttachEvidenceFile}
              />
            </label>

            {record?.recovery?.evidenceFiles?.length > 0 && (
              <div className="stack">
                {record.recovery.evidenceFiles.map((fileItem) => (
                  <div className="row-card card" key={fileItem.id}>
                    <FileText size={17} />
                    <div>
                      <strong>{fileItem.file}</strong>
                      <small>Saved on this device</small>
                    </div>
                    <button
                      className="btn outline push-right"
                      type="button"
                      onClick={() => handleRemoveEvidenceFile(fileItem.id)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="button-row" style={{ marginTop: 6 }}>
              <button
                className="btn primary"
                type="button"
                disabled={finalBusy}
                onClick={handleFinalizeSubmission}
              >
                <ShieldCheck size={17} />
                {finalBusy ? 'Generating SHA-256 Receipt...' : `Submit N5 ${activeGate.code}`}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* STAGE 7: LOCKED SUBMISSION RECEIPT */}
      {stage === 'submitted' && record?.finalSubmission && (
        <section className="n5g-receipt-card" aria-labelledby="n5g-submitted-heading">
          <div className="n5g-question-head">
            <div>
              <div className="eyebrow">
                <Sparkles size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                STAGE 5 · PRACTICE RECEIPT
              </div>
              <p>Local practice receipt. Lecturer delivery and approval remain unconfirmed.</p>
              <h2 id="n5g-submitted-heading">N5 {activeGate.code} Submitted &amp; Locked</h2>
              <p className="compact">
                Reference <strong>{record.finalSubmission.referenceId}</strong> ·{' '}
                {new Date(record.finalSubmission.submittedAt).toLocaleString()}
              </p>
            </div>
            <span className="n5g-band-pill exam-ready">
              <CheckCircle2 size={15} /> Sealed
            </span>
          </div>

          <div className="n5g-packet-grid">
            <div className="n5g-packet-item">
              <small>Learner</small>
              <strong>
                {record.finalSubmission.studentName} ({record.finalSubmission.studentCode})
              </strong>
            </div>
            <div className="n5g-packet-item">
              <small>{activeGate.code} Score</small>
              <strong>
                {record.finalSubmission.gateScore}/{record.finalSubmission.gateTotal} (
                {record.finalSubmission.gatePercent}%) · {record.finalSubmission.readinessLabel}
              </strong>
            </div>
            <div className="n5g-packet-item">
              <small>Verification Reassessment</small>
              <strong>{record.finalSubmission.reassessmentScore}</strong>
            </div>
            <div className="n5g-packet-item">
              <small>Leaks Addressed</small>
              <strong>
                {record.finalSubmission.leaksAddressed?.length
                  ? record.finalSubmission.leaksAddressed.join(', ')
                  : 'None (100% accuracy)'}
              </strong>
            </div>
          </div>

          <div className="n5g-packet-item">
            <small>Evidence Checklist &amp; Proof Summary</small>
            <p className="compact prewrap">{record.finalSubmission.proofSummary}</p>
            <p className="compact muted" style={{ marginTop: 6 }}>
              Attached files:{' '}
              {record.finalSubmission.evidenceFiles?.length
                ? record.finalSubmission.evidenceFiles.join(', ')
                : 'None attached'}
            </p>
          </div>

          <div>
            <small className="muted">Verification Digest (SHA-256)</small>
            <div className="n5g-digest">{record.finalSubmission.digest}</div>
          </div>

          <div className="button-row">
            <button className="btn primary" type="button" onClick={handleDownloadReceipt}>
              <Download size={16} /> Download Submission Receipt (.txt)
            </button>
            <button className="btn outline" type="button" onClick={handleDownloadFullPacket}>
              <FileText size={16} /> Download Full Gate Packet (.json)
            </button>
            <button className="btn outline" type="button" onClick={handleSignOut}>
              <LogOut size={16} /> Sign out / Switch learner
            </button>
          </div>

          <div style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
            {!confirmResetCycle ? (
              <button
                className="btn text-button"
                type="button"
                onClick={() => setConfirmResetCycle(true)}
              >
                <RefreshCw size={14} /> Start fresh practice cycle
              </button>
            ) : (
              <div className="n5g-alert warn">
                <AlertTriangle size={17} />
                <div style={{ flex: 1 }}>
                  <strong>Start a fresh practice cycle?</strong>
                  <div className="compact">
                    Download a copy. Starting again archives this{' '}
                    {activeGate.code} receipt for {session.studentCode} on this device.
                  </div>
                  <div className="button-row" style={{ marginTop: 8 }}>
                    <button
                      className="btn primary"
                      type="button"
                      onClick={handleResetFreshCycle}
                    >
                      Confirm Fresh Cycle
                    </button>
                    <button
                      className="btn outline"
                      type="button"
                      onClick={() => setConfirmResetCycle(false)}
                    >
                      Keep Receipt
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
