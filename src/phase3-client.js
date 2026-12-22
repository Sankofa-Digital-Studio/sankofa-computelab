import {
  OFFICE_INGEST_STORAGE_KEY,
  readOfficeIngestStore,
  recordOfficeInspection,
  writeOfficeIngestStore,
} from './office-ingest.js'
import { LECTURER_STORAGE_KEY, readLecturerStore, writeLecturerStore } from './lecturer-engine.js'

const LECTURER_PIN_SESSION_KEY = 'sankofa-lecturer-session-pin'

export function setSessionLecturerPin(pin) {
  try {
    if (typeof sessionStorage !== 'undefined') {
      if (pin) sessionStorage.setItem(LECTURER_PIN_SESSION_KEY, String(pin))
      else sessionStorage.removeItem(LECTURER_PIN_SESSION_KEY)
    }
  } catch {
    // Ignore storage unavailability
  }
}

export function getSessionLecturerPin() {
  try {
    if (typeof sessionStorage !== 'undefined') {
      return sessionStorage.getItem(LECTURER_PIN_SESSION_KEY) || ''
    }
  } catch {
    // Ignore storage unavailability
  }
  return ''
}

function arrayBufferToBase64(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize)
    binary += String.fromCharCode(...chunk)
  }
  return btoa(binary)
}

export async function checkPhase3Health() {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' })
    if (!res.ok) return { ok: false, online: false }
    return await res.json()
  } catch {
    return { ok: false, online: false }
  }
}

export async function uploadAndGradeOfficeArtifact({
  fileName,
  buffer,
  contentType = 'application/octet-stream',
  studentCode = 'local-learner',
  course = 'cpn5',
  contextTag = 'general',
  rubricId = 'auto',
  receiptReferenceId = '',
}) {
  if (import.meta.env && import.meta.env.LOCAL_PRACTICE_PREVIEW) return { ok:false, error:'Local practice preview.' }
  try {
    if (!buffer || buffer.byteLength > 4_100_000) {
      return { ok: false, error: 'File exceeds 4 MB direct cloud upload window.' }
    }
    const contentBase64 = arrayBufferToBase64(buffer)
    const res = await fetch('/api/artifacts/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName,
        contentType,
        contentBase64,
        studentCode,
        course,
        contextTag,
        rubricId,
        receiptReferenceId,
      }),
    })
    const data = await res.json()
    if (!res.ok || !data?.ok || !data?.artifact) {
      return { ok: false, error: data?.error || 'Cloud grading unavailable.' }
    }

    // Merge enriched server rubric + blob fields into local Office ingest store
    const current = readOfficeIngestStore()
    const next = recordOfficeInspection(current, data.artifact)
    writeOfficeIngestStore(next)
    return { ok: true, artifact: data.artifact, officeStore: next }
  } catch (err) {
    return { ok: false, error: err?.message || 'Offline or cloud sync unavailable.' }
  }
}

export async function downloadPrivateArtifact({ blobPathname, fileName, studentCode = '', pin = '' }) {
  const activePin = pin || getSessionLecturerPin()
  const headers = activePin ? { 'x-lecturer-pin': activePin } : {}
  const query = new URLSearchParams({ pathname: blobPathname })
  if (studentCode) query.set('studentCode', studentCode)

  if (import.meta.env && import.meta.env.LOCAL_PRACTICE_PREVIEW) throw new Error('Local practice preview.')
  const res = await fetch(`/api/artifacts/download?${query.toString()}`, { headers })
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}))
    throw new Error(msg?.error || 'Unable to download private artifact.')
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName || 'artifact.bin'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function mergeStudentCloudStateIntoLocal(studentState) {
  if (!studentState || !studentState.studentCode) return null
  const code = studentState.studentCode
  const current = readLecturerStore()

  const nextCustomPathways = { ...current.customPathways }
  if (studentState.customPathway) {
    nextCustomPathways[code] = studentState.customPathway
  }

  const nextGateDecisions = { ...current.gateDecisions }
  if (studentState.gateDecision) {
    nextGateDecisions[code] = studentState.gateDecision
  }

  const alertMap = new Map((current.alerts || []).map((a) => [a.id, a]))
  for (const a of studentState.alerts || []) {
    if (!a?.id) continue
    const localAlert = alertMap.get(a.id)
    const dismissed = Array.from(
      new Set([...(localAlert?.dismissedBy || []), ...(a.dismissedBy || [])])
    )
    alertMap.set(a.id, { ...a, dismissedBy: dismissed })
  }

  const issueMap = new Map((current.issues || []).map((i) => [i.id, i]))
  for (const iss of studentState.issues || []) {
    if (!iss?.id) continue
    const existing = issueMap.get(iss.id)
    if (!existing) {
      issueMap.set(iss.id, iss)
    } else {
      const replyMap = new Map((existing.replies || []).map((r) => [r.id, r]))
      for (const r of iss.replies || []) {
        if (r?.id) replyMap.set(r.id, r)
      }
      issueMap.set(iss.id, {
        ...iss,
        replies: [...replyMap.values()],
      })
    }
  }

  const nextLecturer = {
    ...current,
    customPathways: nextCustomPathways,
    gateDecisions: nextGateDecisions,
    alerts: [...alertMap.values()],
    issues: [...issueMap.values()],
  }
  writeLecturerStore(nextLecturer)

  if (Array.isArray(studentState.artifacts) && studentState.artifacts.length) {
    let nextOffice = readOfficeIngestStore()
    for (const art of studentState.artifacts) {
      nextOffice = recordOfficeInspection(nextOffice, art)
    }
    writeOfficeIngestStore(nextOffice)
  }

  return nextLecturer
}

export async function syncStudentCloudWorkspace(payload) {
  if (import.meta.env && import.meta.env.LOCAL_PRACTICE_PREVIEW) return { ok:false, error:'Local practice preview.' }
  try {
    const res = await fetch('/api/cohort/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await res.json()
    if (!res.ok || !data?.ok || !data?.studentState) {
      return { ok: false, error: data?.error || 'Sync failed.' }
    }
    const mergedLecturer = mergeStudentCloudStateIntoLocal(data.studentState)
    return { ok: true, storageMode: data.storageMode, studentState: data.studentState, lecturerStore: mergedLecturer }
  } catch (err) {
    return { ok: false, error: err?.message || 'Offline' }
  }
}

export async function pushStudentCloudAction(action, payload) {
  if (import.meta.env && import.meta.env.LOCAL_PRACTICE_PREVIEW) return { ok:false, error:'Local practice preview.' }
  try {
    const res = await fetch('/api/student/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, payload }),
    })
    const data = await res.json()
    if (res.ok && data?.ok && data?.studentState) {
      mergeStudentCloudStateIntoLocal(data.studentState)
      return { ok: true, studentState: data.studentState }
    }
    return { ok: false, error: data?.error || 'Action sync failed.' }
  } catch {
    return { ok: false, error: 'Offline' }
  }
}

export async function fetchLecturerCloudSnapshot(pin) {
  const activePin = pin || getSessionLecturerPin()
  if (!activePin) return { ok: false, error: 'Missing lecturer PIN.' }
  if (import.meta.env && import.meta.env.LOCAL_PRACTICE_PREVIEW) return { ok:false, error:'Local practice preview.' }
  try {
    const res = await fetch('/api/cohort/snapshot', {
      headers: { 'x-lecturer-pin': activePin },
      cache: 'no-store',
    })
    const data = await res.json()
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || 'Unable to load cloud cohort.' }
    }
    return { ok: true, snapshot: data.snapshot }
  } catch (err) {
    return { ok: false, error: err?.message || 'Offline' }
  }
}

export async function pushLecturerCloudAction({ pin, action, payload, actor }) {
  const activePin = pin || getSessionLecturerPin()
  if (!activePin) return { ok: false, error: 'Missing lecturer PIN.' }
  if (import.meta.env && import.meta.env.LOCAL_PRACTICE_PREVIEW) return { ok:false, error:'Local practice preview.' }
  try {
    const res = await fetch('/api/lecturer/action', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-lecturer-pin': activePin,
      },
      body: JSON.stringify({ action, payload, actor }),
    })
    const data = await res.json()
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || 'Cloud update failed.' }
    }
    return { ok: true, snapshot: data.snapshot }
  } catch (err) {
    return { ok: false, error: err?.message || 'Offline' }
  }
}

export async function regradeArtifactCloud({ pin, blobPathname, fileName, studentCode, course, contextTag, rubricId, receiptReferenceId }) {
  const activePin = pin || getSessionLecturerPin()
  if (!activePin) return { ok: false, error: 'Missing lecturer PIN.' }
  if (import.meta.env && import.meta.env.LOCAL_PRACTICE_PREVIEW) return { ok:false, error:'Local practice preview.' }
  try {
    const res = await fetch('/api/artifacts/regrade', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-lecturer-pin': activePin,
      },
      body: JSON.stringify({
        blobPathname,
        fileName,
        studentCode,
        course,
        contextTag,
        rubricId,
        receiptReferenceId,
      }),
    })
    const data = await res.json()
    if (!res.ok || !data?.ok) return { ok: false, error: data?.error || 'Regrade failed.' }
    return { ok: true, artifact: data.artifact }
  } catch (err) {
    return { ok: false, error: err?.message || 'Offline' }
  }
}

export { LECTURER_STORAGE_KEY, OFFICE_INGEST_STORAGE_KEY }
