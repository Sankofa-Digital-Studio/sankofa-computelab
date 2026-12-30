import { learnerTickets, unreadReply } from './student-journey.js'
import { challenges, challengeSources } from './challenge-data'
import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Bell,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Download,
  FileSpreadsheet,
  FileText,
  LockKeyhole,
  MessageSquare,
  Route,
  Search,
  Send,
  Upload,
} from 'lucide-react'
import { Empty, Header, IconTile, Select } from './ui'
import { assignments, courses, materials, notices } from './data'
import { downloadFile, saveFile } from './files'
import { materialCatalogue } from './store'
import { readGateStore } from './n5-gate-engine.js'
import {
  formatOfficeInspectionText,
  ingestOfficeFile,
  readOfficeIngestStore,
  recordOfficeInspection,
  writeOfficeIngestStore,
} from './office-ingest.js'
import {
  createIssueTicket,
  dismissAlertForStudent,
  readLecturerStore,
  replyToIssueTicket,
  togglePathwayStep,
  writeLecturerStore,
} from './lecturer-engine.js'
import {
  downloadPrivateArtifact,
  pushStudentCloudAction,
  syncStudentCloudWorkspace,
  uploadAndGradeOfficeArtifact,
} from './phase3-client.js'
const LecturerConsole = lazy(() =>
  import('./LecturerConsole.jsx').then((m) => ({ default: m.LecturerConsole }))
)

const unique = (items, key) => [...new Set(items.map((item) => item[key]))].sort()
const date = () => new Date().toISOString()
const stamp = (value) =>
  value && new Date(value).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' })

function triggerTextDownload(filename, text) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function useFiles(update, notify) {
  return async (version, item) => {
    try {
      await downloadFile(version)
      if (item)
        update((s) => ({
          ...s,
          downloads: [
            ...s.downloads,
            {
              id: item.id,
              title: item.title,
              course: item.course,
              version: version.label,
              date: date(),
              student: 'Demo student',
            },
          ],
        }))
      notify('Download started.')
    } catch (error) {
      notify(error.message || 'Download unavailable.')
    }
  }
}

function MaterialCard({ item, state, update, download }) {
  const [attempt, setAttempt] = useState('')
  const memo = item.memoOnly ? item.versions.at(-1) : item.memo
  const receipt = state.paperAttempts[item.id]
  const completed = receipt || state.activity.includes(item.id)
  return (
    <article className="card material-card">
      <div className="row-card">
        <IconTile icon={FileText} color={item.type === 'Past paper' ? 'peach' : 'mint'} />
        <div>
          <small>
            {item.type} · {item.session}
          </small>
          <h3>{item.title}</h3>
          <p>{item.note || [item.topic, item.app].join(' / ')}</p>
        </div>
        {!item.memoOnly && (
          <button
            className="btn outline push-right"
            onClick={() => download(item.versions.at(-1), item)}
          >
            <Download size={17} /> Download
          </button>
        )}
      </div>
      <div className="material-meta">
        <span className="pill neutral">Latest · {item.versions.at(-1).label}</span>
        <span className="muted compact">Downloads can be reopened offline on this device.</span>
      </div>
      {item.versions.length > 1 && (!item.memoOnly || completed) && (
        <details>
          <summary>Version history ({item.versions.length})</summary>
          {[...item.versions].reverse().map((v) => (
            <div className="history-row" key={v.id}>
              <span>
                {v.label} · {v.file} {v.date ? ' · ' + stamp(v.date) : ''}
              </span>
              <button className="btn text-button" onClick={() => download(v, item)}>
                <Download size={16} /> Get version
              </button>
            </div>
          ))}
        </details>
      )}
      {memo && (
        <details>
          <summary>
            <LockKeyhole size={15} /> Official marking guideline
          </summary>
          {completed ? (
            <div className="memo">
              <p>Your attempt is recorded on this device.</p>
              {receipt && (
                <p className="prewrap compact">
                  {receipt.notes} · {stamp(receipt.date)}
                </p>
              )}
              <button className="btn outline" onClick={() => download(memo, item)}>
                <Download size={16} /> Download marking guideline
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (attempt.trim())
                  update((s) => ({
                    ...s,
                    paperAttempts: {
                      ...s.paperAttempts,
                      [item.id]: { notes: attempt.trim(), date: date() },
                    },
                  }))
              }}
            >
              <p className="muted compact">
                Complete the paper in your Office applications. Record what you attempted to unlock
                the official marking guideline.
              </p>
              <label className="field">
                <span>Sections attempted and working files saved</span>
                <textarea required value={attempt} onChange={(e) => setAttempt(e.target.value)} />
              </label>
              <button className="btn primary" disabled={!attempt.trim()}>
                Record attempt &amp; reveal memo
              </button>
            </form>
          )}
        </details>
      )}
    </article>
  )
}

export function Library({ state, update, course, setCourse, notify }) {
  const [filter, setFilter] = useState({ query: '', topic: '', app: '', type: '', session: '' })
  const scoped = materialCatalogue(materials, state.materials).filter((row) => row.course === course)
  const rows = scoped.filter((row) =>
    Object.entries(filter).every(([key, value]) =>
      !value
        ? true
        : key === 'query'
          ? [row.title, row.note, row.topic, row.app]
              .join(' ')
              .toLowerCase()
              .includes(value.toLowerCase().trim())
          : row[key] === value
    )
  )
  const download = useFiles(update, notify)
  const references = [
    ...new Set(challenges.filter((row) => row.course === course).flatMap((row) => row.sources)),
  ].map((id) => challengeSources[id])
  return (
    <>
      <Header
        eyebrow="COURSE RESOURCES"
        title="Study Library"
        description="Find past papers, worksheets and course material. Download resources before studying offline."
      />
      <div className="card filter-card">
        <label className="search">
          <Search size={18} />
          <input
            aria-label="Search study material"
            value={filter.query}
            onChange={(e) => setFilter({ ...filter, query: e.target.value })}
            placeholder="Search study material"
          />
        </label>
        <div className="filters">
          <Select
            label="Course"
            options={courses}
            value={course}
            onChange={(id) => {
              setCourse(id)
              setFilter({ query: '', topic: '', app: '', type: '', session: '' })
            }}
          />
          {[
            ['topic', 'Topic'],
            ['app', 'Application or skill'],
            ['type', 'Material type'],
            ['session', 'Exam session'],
          ].map(([key, label]) => (
            <Select
              key={key}
              label={label}
              options={unique(scoped, key)}
              value={filter[key]}
              all={
                'All ' +
                (key === 'app'
                  ? 'applications'
                  : key === 'type'
                    ? 'types'
                    : key === 'session'
                      ? 'sessions'
                      : key + 's')
              }
              onChange={(value) => setFilter({ ...filter, [key]: value })}
            />
          ))}
        </div>
      </div>
      <div className="section-head">
        <div>
          <h2>
            {rows.length} {rows.length === 1 ? 'resource' : 'resources'}
          </h2>
        </div>
      </div>
      <div className="stack">
        {rows.map((item) => (
          <MaterialCard
            key={item.id}
            item={item}
            state={state}
            update={update}
            download={download}
          />
        ))}
      </div>
      {!rows.length && scoped.length > 0 && (
        <Empty icon={BookOpen} title="No matching resources">
          <button
            className="btn outline"
            onClick={() => setFilter({ query: '', topic: '', app: '', type: '', session: '' })}
          >
            Clear filters
          </button>
        </Empty>
      )}
      {references.length > 0 && (
        <section>
          <div className="section-head">
            <div>
              <h2>Reading and practice references</h2>
              <p>Optional source links for this course. Drive may ask you to sign in.</p>
            </div>
          </div>
          <div className="lab-grid">
            {references.map((ref) => (
              <a
                className="card padded library-reference"
                key={ref.url}
                href={ref.url}
                target="_blank"
                rel="noreferrer"
              >
                <small>{ref.type}</small>
                <h3>{ref.title}</h3>
              </a>
            ))}
          </div>
        </section>
      )}
    </>
  )
}

export function Assignments({ course, state, update, notify, saveFailed }) {
  const [busy, setBusy] = useState(false)
  const [rubricId, setRubricId] = useState('auto')
  const [officeStore, setOfficeStore] = useState(() => readOfficeIngestStore())
  const download = useFiles(update, notify)
  const gateStore = useMemo(() => readGateStore(), [])
  const studentCode = gateStore?.session?.studentCode || 'local-learner'
  const receiptReferenceId = gateStore?.recordsByStudent?.[studentCode]?.finalSubmission?.referenceId || ''

  async function processOfficeUpload(file, id, contextTag) {
    const buffer = await file.arrayBuffer()
    const report = await ingestOfficeFile({
      fileName: file.name,
      buffer,
      byteSize: file.size,
      studentCode,
      course,
      contextTag,
      fileId: id,
    })
    let next = recordOfficeInspection(readOfficeIngestStore(), report)
    setOfficeStore(next)
    writeOfficeIngestStore(next)

    const cloud = await uploadAndGradeOfficeArtifact({
      fileName: file.name,
      buffer,
      contentType: file.type || 'application/octet-stream',
      studentCode,
      course,
      contextTag,
      rubricId,
      receiptReferenceId,
    })
    if (cloud?.ok && cloud.artifact) {
      const merged = { ...report, ...cloud.artifact, fileId: id }
      next = recordOfficeInspection(readOfficeIngestStore(), merged)
      setOfficeStore(next)
      writeOfficeIngestStore(next)
      return merged
    }
    return report
  }

  async function submit(e, assignment) {
    e.preventDefault()
    if (busy) return
    const form = e.currentTarget
    const fields = new FormData(form)
    const file = fields.get('file')
    if (!file?.size) {
      notify('Choose a file to upload.')
      return
    }
    const id = crypto.randomUUID()
    setBusy(true)
    try {
      await saveFile(id, file)
      const report = await processOfficeUpload(file, id, assignment.id)
      update((s) => ({
        ...s,
        submissions: [
          ...s.submissions,
          {
            id,
            assignment: assignment.id,
            studentCode,
            title: assignment.title,
            course,
            file: file.name,
            note: fields.get('note'),
            date: date(),
            officeSummary: report?.summary || '',
          },
        ],
      }))
      form.reset()
      notify(
        report?.leakWarnings?.length
          ? `Practice file saved here · ${report.leakWarnings.length} Office check warning(s) flagged.`
          : 'Practice file saved here. Review the inspection details before sharing.'
      )
    } catch {
      notify('This device could not store the file.')
    } finally {
      setBusy(false)
    }
  }

  async function inspectOnly(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      const id = crypto.randomUUID()
      await saveFile(id, file)
      const report = await processOfficeUpload(file, id, 'office-self-check')
      notify(
        report?.leakWarnings?.length
          ? `Inspected ${file.name}: ${report.leakWarnings.length} leak warning(s) found.`
          : `Inspected ${file.name}: ${report.summary}`
      )
    } catch {
      notify('Could not inspect the selected Office file.')
    } finally {
      setBusy(false)
    }
  }

  const courseReports = [...(officeStore.reports || [])]
    .filter((r) => r.course === course && (r.studentCode || 'local-learner') === studentCode)
    .reverse()
    .slice(0, 6)

  return (
    <>
      <Header
        eyebrow="COURSEWORK & MS OFFICE CONSUMPTION"
        title="Assignments"
        description="Use a sample file. Saving here does not confirm lecturer receipt. Available checks depend on the file format."
      />
      <div className="stack">
        <article className="card padded">
          <div className="row-card">
            <IconTile icon={FileSpreadsheet} color="mint" />
            <div>
              <small>CLIENT-SIDE OOXML INSPECTOR</small>
              <h2>Check an MS Office file before submission</h2>
              <p className="compact">
                Select a practice file to inspect supported Office structures. A structure check cannot confirm the full answer or mark.
              </p>
            </div>
          </div>
          <div className="filters" style={{ marginTop: 10 }}>
            <label className="field">
              <span>Requested rubric (requires a connected evaluator)</span>
              <select disabled={import.meta.env.LOCAL_PRACTICE_PREVIEW} value={rubricId} onChange={(e) => setRubricId(e.target.value)}>
                <option value="auto">Auto-detect (.xlsx / .docx / .csv)</option>
                <option value="excel-formulas-abs">Excel Formulas &amp; $ Anchors</option>
                <option value="excel-sort-filter">Excel Sort, Filter &amp; Validation</option>
                <option value="word-layout-styles">Word Styles, Tabs &amp; Pagination</option>
                <option value="word-mail-merge">Word Mail Merge Template</option>
              </select>
            </label>
            <label className="field">
              <span>Inspect &amp; archive Office file (.xlsx, .docx, .csv, .txt)</span>
              <input
                type="file"
                accept=".xlsx,.xlsm,.docx,.csv,.txt,.md,.html"
                disabled={busy}
                onChange={inspectOnly}
              />
            </label>
          </div>
        </article>

        {assignments
          .filter((row) => row.course === course)
          .map((row) => (
            <article className="card padded" key={row.id}>
              <IconTile icon={ClipboardList} color="blue" />
              <h2>{row.title}</h2>
              <p>{row.description}</p>
              <form onSubmit={(e) => submit(e, row)}>
                <label className="field">
                  <span>Working file (.xlsx, .docx, .pdf, .csv)</span>
                  <input required type="file" name="file" />
                </label>
                <label className="field">
                  <span>Submission note (optional)</span>
                  <textarea name="note" />
                </label>
                <button className="btn primary" disabled={busy}>
                  <Upload size={16} /> Save &amp; inspect submission
                </button>
              </form>
              {state.submissions
                .filter((v) => v.assignment === row.id && (v.studentCode || 'local-learner') === studentCode)
                .slice()
                .reverse()
                .map((v) => (
                  <div className="history-row" key={v.id}>
                    <div>
                      <strong>{v.file}</strong>
                      <p className="compact muted">
                        {saveFailed?'Save unconfirmed':'Saved in this browser'} · {stamp(v.date)}
                        {v.officeSummary ? ` · ${v.officeSummary}` : ''}
                      </p>
                      {v.note && <p>{v.note}</p>}
                    </div>
                    <button className="btn text-button" onClick={() => download(v)}>
                      <Download size={17} /> Download
                    </button>
                  </div>
                ))}
            </article>
          ))}

        {courseReports.length > 0 && (
          <section className="card padded">
            <h2>Recent MS Office Inspections ({courseReports.length})</h2>
            <div className="stack" style={{ marginTop: 10 }}>
              {courseReports.map((r) => (
                <article className="card padded" key={r.id || r.sha256}>
                  <div className="row-card">
                    <div>
                      <small>
                        {String(r.kind || r.fileType || 'office').toUpperCase()} · {stamp(r.analyzedAt)}
                        {r.evaluatorEngine ? ` · ${r.evaluatorEngine}` : ''}
                      </small>
                      <h3>{r.fileName}</h3>
                      <p className="compact">{r.summary}</p>
                      {(r.sha256 || r.receiptReferenceId || Number.isFinite(r.rubricScore)) && (
                        <p className="compact muted">
                          {Number.isFinite(r.rubricScore) && r.rubricMax
                            ? `Server Rubric: ${r.rubricScore}/${r.rubricMax} (${r.rubricPercent}%) · `
                            : ''}
                          {r.sha256 ? `SHA-256: ${r.sha256.slice(0, 12)}…` : ''}
                          {r.receiptReferenceId ? ` · Receipt: ${r.receiptReferenceId}` : ''}
                        </p>
                      )}
                    </div>
                    <div className="button-row push-right">
                      {r.blobPathname && (
                        <button
                          className="btn outline"
                          onClick={() =>
                            downloadPrivateArtifact({
                              blobPathname: r.blobPathname,
                              fileName: r.fileName,
                              studentCode: r.studentCode,
                            }).catch((err) => notify?.(err.message))
                          }
                        >
                          <Download size={15} /> Private Copy
                        </button>
                      )}
                      <button
                        className="btn outline"
                        onClick={() =>
                          triggerTextDownload(`${r.fileName}-Inspection.txt`, formatOfficeInspectionText(r))
                        }
                      >
                        <FileText size={15} /> Report
                      </button>
                    </div>
                  </div>
                  {r.checks?.length > 0 && (
                    <div className="button-row" style={{ marginTop: 8 }}>
                      {r.checks.map((c) => (
                        <span
                          key={c.id}
                          className={c.passed ? 'n5g-band-pill exam-ready' : 'n5g-band-pill developing'}
                        >
                          {c.label}: {c.score}/{c.maxScore}
                        </span>
                      ))}
                    </div>
                  )}
                  {r.changedFactChecks?.length > 0 && (
                    <div className="n5g-alert info" style={{ marginTop: 8 }}>
                      <div>
                        <strong>Changed-Fact Recalculation:</strong>{' '}
                        {r.changedFactChecks
                          .map(
                            (cf) =>
                              `${cf.sheet}!${cf.formulaCell} (${cf.formula}) responded ${cf.baselineOutput} -> ${cf.perturbedOutput} when ${cf.perturbedInputCell} changed ${cf.originalInput} -> ${cf.newInput}`
                          )
                          .join(' | ')}
                      </div>
                    </div>
                  )}
                  {r.detectedSignals?.length > 0 && (
                    <p className="compact" style={{ marginTop: 6 }}>
                      <strong>Detected:</strong> {r.detectedSignals.join(' · ')}
                    </p>
                  )}
                  {r.rubricMatches?.length > 0 && (
                    <ul style={{ marginTop: 6 }}>
                      {r.rubricMatches.map((m, idx) => (
                        <li key={idx} className="success-text">
                          ✓ {m}
                        </li>
                      ))}
                    </ul>
                  )}
                  {r.leakWarnings?.length > 0 && (
                    <div className="stack" style={{ marginTop: 6 }}>
                      {r.leakWarnings.map((w, idx) => (
                        <div className="n5g-alert warn" key={idx}>
                          <AlertTriangle size={16} />
                          <div>
                            <strong>[{w.leak}]</strong> {w.detail}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  )
}

export function Feedback({ state, update, course, admin = false, notify, selected }) {
  const [lecturerStore, setLecturerStore] = useState(() => readLecturerStore())
  const [issueType, setIssueType] = useState('assessment')
  const [priority, setPriority] = useState('normal')
  const [subject, setSubject] = useState('')
  const [details, setDetails] = useState('')
  const [followUpDrafts, setFollowUpDrafts] = useState({})

  const gateStore = useMemo(() => readGateStore(), [])
  const studentCode = gateStore?.session?.studentCode || 'local-learner'
  const studentName = gateStore?.session
    ? `${gateStore.session.firstName} ${gateStore.session.lastName}`
    : 'Local Learner'

  const items = state.feedback
    .filter((item) => (admin ? courses.some((c) => c.id === item.course) : item.course === course && (item.studentCode || 'local-learner') === studentCode))
    .slice()
    .reverse()

  const activeAlerts = (lecturerStore.alerts || []).filter(
    (a) =>
      (a.targetStudentCode === 'ALL' || a.targetStudentCode === studentCode) &&
      !(a.dismissedBy || []).includes(studentCode)
  )
  const customPathway = lecturerStore.customPathways?.[studentCode] || null
  const gateDecision = lecturerStore.gateDecisions?.[studentCode] || null
  const myTickets = admin ? (lecturerStore.issues || []) : learnerTickets(lecturerStore.issues, studentCode, course)
  const target = !admin && selected && myTickets.find(t => encodeURIComponent(t.id) === selected)
  const targetId = target?.id
  const [ticketError, setTicketError] = useState(false)
  useEffect(() => {
    if (!targetId) return
    const article = document.getElementById('reply-' + targetId)
    article?.focus({preventScroll:true})
    article?.scrollIntoView({block:'start'})
  }, [targetId])
  function markReviewed(ticket) {
    const reply = unreadReply(ticket, state)
    if (!reply) return
    update(s => ({...s, reviewedReplies:{...s.reviewedReplies, [reply.key]:reply.id}}))
  }
  function commitLecturer(next) {
    const saved=writeLecturerStore(next)
    setTicketError(!saved)
    if (saved) setLecturerStore(next)
    return saved
  }

  useEffect(() => {
    let active = true
    syncStudentCloudWorkspace({
      studentCode,
      profile: gateStore?.session || null,
      gateRecord: gateStore?.recordsByStudent?.[studentCode] || null,
      localIssues: (lecturerStore.issues || []).filter((i) => i.studentCode === studentCode),
    }).then((res) => {
      if (active && res?.ok && res?.lecturerStore) setLecturerStore(res.lecturerStore)
    })
    return () => { active = false }
  }, [studentCode])

  function submitTicket(e) {
    e.preventDefault()
    const res = createIssueTicket(lecturerStore, {
      studentCode,
      studentName,
      course,
      issueType,
      priority,
      subject,
      details,
      route: 'feedback',
    })
    if (!res.ok) {
      notify(res.error)
      return
    }
    if (!commitLecturer(res.store)) return
    pushStudentCloudAction('create_issue', res.ticket)
    setSubject('')
    setDetails('')
    notify('Help request saved here. Lecturer delivery is unconfirmed.')
  }

  function sendStudentReply(e, issueId) {
    e.preventDefault()
    const body = String(followUpDrafts[issueId] || '').trim()
    if (!body) return
    const res = replyToIssueTicket(lecturerStore, {
      issueId,
      authorRole: 'student',
      authorName: studentName,
      body,
    })
    if (res.ok) {
      if (!commitLecturer(res.store)) return
      pushStudentCloudAction('student_reply', { studentCode, issueId, authorName: studentName, body })
      setFollowUpDrafts((p) => ({ ...p, [issueId]: '' }))
      notify('Follow-up saved here. Lecturer delivery is unconfirmed.')
    }
  }

  function post(e) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const title = String(data.get('title')).trim()
    const body = String(data.get('body')).trim()
    if (!title || !body) return
    update((s) => ({
      ...s,
      feedback: [...s.feedback, { id: crypto.randomUUID(), title, body, course, studentCode, date: date(), replies: [] }],
    }))
    e.currentTarget.reset()
    notify('Feedback saved on this device.')
  }

  function reply(e, id) {
    e.preventDefault()
    const body = String(new FormData(e.currentTarget).get('reply')).trim()
    if (!body) return
    update((s) => ({
      ...s,
      feedback: s.feedback.map((row) =>
        row.id === id ? { ...row, replies: [...row.replies, { id: crypto.randomUUID(), body, date: date() }] } : row
      ),
    }))
    e.currentTarget.reset()
    notify('Reply saved.')
  }

  return (
    <div className="stack">
      {!admin && (
        <>
          <Header
            eyebrow="STUDENT–LECTURER COMMUNICATION & HELP"
            title="Help, Issues & Lecturer Feedback"
            description="Save a note or practise a help request in this browser. Check directly with your lecturer before relying on delivery."
          />

          {activeAlerts.length > 0 && (
            <section className="card padded">
              <h2>
                <Bell size={17} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                Lecturer Alerts ({activeAlerts.length})
              </h2>
              <div className="stack" style={{ marginTop: 8 }}>
                {activeAlerts.map((a) => (
                  <div className="n5g-alert warn" key={a.id}>
                    <AlertTriangle size={17} />
                    <div style={{ flex: 1 }}>
                      <strong>
                        [{a.severity.toUpperCase()}] {a.title}
                      </strong>
                      <div className="compact">{a.message}</div>
                      <small className="muted">
                        From {a.createdBy} · {stamp(a.createdAt)}
                      </small>
                    </div>
                    <button
                      className="btn outline"
                      onClick={() => {
                        commitLecturer(dismissAlertForStudent(lecturerStore, a.id, studentCode))
                        pushStudentCloudAction('dismiss_alert', { studentCode, alertId: a.id })
                      }}
                    >
                      Dismiss
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(customPathway || gateDecision) && (
            <section className="card padded">
              <h3>
                <Route size={17} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                Lecturer Remediation Pathway &amp; Gate Status ({studentCode})
              </h3>
              {gateDecision && (
                <p className="compact" style={{ marginTop: 6 }}>
                  <strong>Gate Status:</strong> {gateDecision.decision}
                  {gateDecision.note ? ` — ${gateDecision.note}` : ''}
                </p>
              )}
              {customPathway && (
                <div className="stack" style={{ marginTop: 8 }}>
                  <p className="compact">
                    <strong>Guidance ({customPathway.dueLabel}):</strong> {customPathway.note}
                  </p>
                  {customPathway.steps.map((step) => (
                    <label className="n5g-check-item" key={step.id}>
                      <input
                        type="checkbox"
                        checked={Boolean(step.completed)}
                        onChange={() => {
                          commitLecturer(togglePathwayStep(lecturerStore, studentCode, step.id))
                          pushStudentCloudAction('toggle_pathway_step', {
                            studentCode,
                            stepId: step.id,
                            completed: !step.completed,
                          })
                        }}
                      />
                      <div>
                        <strong>{step.title}</strong> ({step.routeLabel})
                        <small>{step.officeDrill}</small>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </section>
          )}

          {selected && !target && <p role="status">No matching reply is available for this learner and course.</p>}
          {ticketError && <p role="alert">Could not save this change. Keep your text and retry after checking browser storage.</p>}
          <form className="card padded narrow" onSubmit={submitTicket}>
            <h2>Report an Issue / Request Lecturer Help</h2>
            <div className="filters">
              <label className="field">
                <span>Issue category</span>
                <select value={issueType} onChange={(e) => setIssueType(e.target.value)}>
                  <option value="assessment">Assessment / Gate Flow</option>
                  <option value="office_upload">MS Office Upload / Formula Check</option>
                  <option value="content">Concept / Remediation Help</option>
                  <option value="auth">Access / Roster / PIN</option>
                  <option value="sync">Save / Offline Storage</option>
                  <option value="ui">Screen / Mobile Display</option>
                </select>
              </label>
              <label className="field">
                <span>Urgency</span>
                <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High (Blocking Practice)</option>
                  <option value="blocker">Blocker (Exam / Gate Locked)</option>
                </select>
              </label>
            </div>
            <label className="field">
              <span>Issue subject</span>
              <input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Excel workbook flagged missing $ lock"
              />
            </label>
            <label className="field">
              <span>What happened?</span>
              <textarea
                required
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Describe what you tried, what you expected, and which module/file you are working on..."
              />
            </label>
            <button className="btn primary">
              <Send size={16} /> Save help request
            </button>
          </form>

          {myTickets.length > 0 && (
            <section className="card padded">
              <h2>My Help &amp; Issue Threads ({myTickets.length})</h2>
              <div className="stack" style={{ marginTop: 8 }}>
                {myTickets.map((t) => (
                  <article className="card padded reply-focus" tabIndex={-1} id={'reply-'+t.id} key={t.id}>
                    <div className="row-card">
                      <div>
                        <small>
                          [{t.issueType} · {t.priority}] · {stamp(t.createdAt)}
                        </small>
                        <h3>{t.subject}</h3>
                        <p className="prewrap">{t.details}</p>
                      </div>
                      <span className="pill neutral push-right">{t.status}</span>
                    </div>
                    {t.replies?.map((r) => (
                      <div className="memo" key={r.id} style={{ marginTop: 8 }}>
                        <small>
                          <strong>{r.authorName}</strong> ({r.authorRole}) · {stamp(r.date)}
                        </small>
                        <p className="prewrap">{r.body}</p>
                      </div>
                    ))}
                    {unreadReply(t,state) && <button type="button" className="btn outline" onClick={()=>markReviewed(t)}>Mark reply reviewed</button>}
                    {t.status !== 'resolved' && (
                      <form onSubmit={(e) => sendStudentReply(e, t.id)} style={{ marginTop: 8 }}>
                        <label className="field">
                          <span>Add follow-up note</span>
                          <input
                            value={followUpDrafts[t.id] || ''}
                            onChange={(e) => setFollowUpDrafts((p) => ({ ...p, [t.id]: e.target.value }))}
                            placeholder="Reply to your lecturer..."
                          />
                        </label>
                        <button className="btn outline" type="submit">
                          Save follow-up
                        </button>
                      </form>
                    )}
                  </article>
                ))}
              </div>
            </section>
          )}

          <form className="card padded narrow" onSubmit={post}>
            <h2>Quick course note or general feedback</h2>
            <label className="field">
              <span>Subject</span>
              <input required name="title" />
            </label>
            <label className="field">
              <span>Message</span>
              <textarea required name="body" />
            </label>
            <button className="btn outline">
              <Send size={16} /> Save local note
            </button>
          </form>
        </>
      )}

      {items.map((item) => (
        <article className="card padded" key={item.id}>
          <h3>{item.title}</h3>
          <p className="compact muted">
            {courses.find((c) => c.id === item.course)?.title} · {stamp(item.date)}
          </p>
          <p className="prewrap">{item.body}</p>
          {item.replies.map((r) => (
            <div className="memo" key={r.id}>
              <h4>Lecturer / Admin reply</h4>
              <p className="prewrap">{r.body}</p>
              <small>{stamp(r.date)}</small>
            </div>
          ))}
          {admin && (
            <form onSubmit={(e) => reply(e, item.id)}>
              <label className="field">
                <span>Reply to student</span>
                <textarea name="reply" required />
              </label>
              <button className="btn primary">Save reply</button>
            </form>
          )}
        </article>
      ))}
      {!items.length && !myTickets.length && <Empty icon={MessageSquare} title="No feedback yet" />}
    </div>
  )
}

async function deviceNotification(title, body) {
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return false
  const registration = await navigator.serviceWorker.getRegistration()
  if (Notification.permission !== 'granted' || !registration?.active) return false
  await registration.showNotification(title, { body, icon: '/icon-192.png' })
  return true
}

export function Notices({ state, notify }) {
  async function test() {
    try {
      if (!('Notification' in window)) {
        notify('Device notifications are unavailable in this browser.')
        return
      }
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        notify('Notifications need browser permission.')
        return
      }
      const shown = await deviceNotification('Sankofa ComputeLab', 'Device notification test.')
      notify(
        shown ? 'Test notification sent to this device.' : 'Notifications need an active service worker.'
      )
    } catch {
      notify('Device notifications are unavailable in this browser.')
    }
  }
  return (
    <>
      <Header
        eyebrow="COLLEGE INFORMATION"
        title="College Notices"
        description="See announcements saved on this device. Live push delivery requires a connected service."
      >
        <button className="btn outline" onClick={test}>
          <Bell size={17} /> Test device notifications
        </button>
      </Header>
      <div className="stack">
        {[...state.notices]
          .reverse()
          .concat(notices)
          .map((row) => (
            <article className="card row-card notice" key={row.id}>
              <IconTile icon={Bell} color="peach" />
              <div>
                <small>{row.date === 'Sample college notice' ? row.date : stamp(row.date)}</small>
                <h3>{row.title}</h3>
                <p className="prewrap">{row.body}</p>
              </div>
            </article>
          ))}
      </div>
    </>
  )
}

export function Admin({ state, update, notify, leave }) {
  return (
    <Suspense fallback={<div className="card padded">Loading Lecturer Console…</div>}>
      <LecturerConsole state={state} update={update} notify={notify} leave={leave} />
    </Suspense>
  )
}
