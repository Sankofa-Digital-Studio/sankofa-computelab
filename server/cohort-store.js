import { createHash, randomUUID } from 'node:crypto'
import { get, list, put } from '@vercel/blob'
import { neon } from '@neondatabase/serverless'
import { DEFAULT_LECTURER_PIN } from '../src/lecturer-engine.js'

const INDEX_PATH = 'records/cohort-index-v1.json'
const SETTINGS_PATH = 'records/lecturer-settings-v1.json'

function hashPin(pin) {
  return createHash('sha256').update(`sankofa-lecturer:${String(pin ?? '').trim().toUpperCase()}`).digest('hex')
}

function emptyCohortState() {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    students: {},
    gateSubmissions: {},
    gateRecordsByGate: {},
    topicSnapshots: {},
    officeArtifacts: [],
    issues: [],
    customPathways: {},
    gateDecisions: {},
    alerts: [],
    auditLog: [],
  }
}

function normalizeCohortState(raw) {
  const base = emptyCohortState()
  if (!raw || typeof raw !== 'object') return base
  return {
    version: 1,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : base.updatedAt,
    students: raw.students && typeof raw.students === 'object' ? raw.students : {},
    gateSubmissions: raw.gateSubmissions && typeof raw.gateSubmissions === 'object' ? raw.gateSubmissions : {},
    gateRecordsByGate:
      raw.gateRecordsByGate && typeof raw.gateRecordsByGate === 'object' ? raw.gateRecordsByGate : {},
    topicSnapshots: raw.topicSnapshots && typeof raw.topicSnapshots === 'object' ? raw.topicSnapshots : {},
    officeArtifacts: Array.isArray(raw.officeArtifacts) ? raw.officeArtifacts : [],
    issues: Array.isArray(raw.issues) ? raw.issues : [],
    customPathways: raw.customPathways && typeof raw.customPathways === 'object' ? raw.customPathways : {},
    gateDecisions: raw.gateDecisions && typeof raw.gateDecisions === 'object' ? raw.gateDecisions : {},
    alerts: Array.isArray(raw.alerts) ? raw.alerts : [],
    auditLog: Array.isArray(raw.auditLog) ? raw.auditLog : [],
  }
}

function safeFileSegment(name) {
  return String(name || 'file.bin')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'artifact.bin'
}

export function createMemoryBackend() {
  const blobs = new Map()
  return {
    kind: 'memory',
    async putPrivateBlob(pathname, body, contentType) {
      blobs.set(pathname, { body: Buffer.from(body), contentType })
      return { pathname, url: `memory://${pathname}` }
    },
    async getPrivateBlob(pathname) {
      const hit = blobs.get(pathname)
      if (!hit) return null
      return {
        buffer: hit.body,
        contentType: hit.contentType || 'application/octet-stream',
        pathname,
      }
    },
    async listPrivateBlobs(prefix) {
      return [...blobs.keys()]
        .filter((p) => p.startsWith(prefix))
        .map((pathname) => ({ pathname, url: `memory://${pathname}` }))
    },
  }
}

export function createVercelBlobBackend() {
  return {
    kind: 'vercel-blob',
    async putPrivateBlob(pathname, body, contentType) {
      const blob = await put(pathname, body, {
        access: 'private',
        contentType,
        addRandomSuffix: false,
        allowOverwrite: true,
      })
      return { pathname: blob.pathname, url: blob.url }
    },
    async getPrivateBlob(pathname) {
      const result = await get(pathname, { access: 'private', useCache: false })
      if (!result || result.statusCode !== 200 || !result.stream) return null
      const arrayBuffer = await new Response(result.stream).arrayBuffer()
      return {
        buffer: Buffer.from(arrayBuffer),
        contentType: result.blob?.contentType || 'application/octet-stream',
        pathname: result.blob?.pathname || pathname,
      }
    },
    async listPrivateBlobs(prefix) {
      const out = await list({ prefix, limit: 200 })
      return out.blobs || []
    },
  }
}

async function ensurePostgresSchema(sql) {
  await sql`
    create table if not exists public.cohort_index_snapshot (
      id text primary key default 'default',
      payload jsonb not null default '{}'::jsonb,
      updated_at timestamptz not null default now()
    )
  `
  await sql`
    create table if not exists public.lecturer_settings (
      id text primary key default 'default',
      lecturer_name text not null default 'Lead Lecturer',
      pin_hash text,
      updated_at timestamptz not null default now()
    )
  `
}

export function createCohortRepository({
  backend = null,
  databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || '',
  blobToken = process.env.BLOB_READ_WRITE_TOKEN || '',
  envPin = process.env.LECTURER_ACCESS_PIN || DEFAULT_LECTURER_PIN,
} = {}) {
  const storage =
    backend || (blobToken ? createVercelBlobBackend() : createMemoryBackend())
  const sql = databaseUrl ? neon(databaseUrl) : null
  const storageMode = sql ? `postgres+${storage.kind}` : storage.kind

  async function readCohortState() {
    if (sql) {
      await ensurePostgresSchema(sql)
      const rows = await sql`select payload from public.cohort_index_snapshot where id = 'default' limit 1`
      if (rows?.[0]?.payload) return normalizeCohortState(rows[0].payload)
      return emptyCohortState()
    }
    const blob = await storage.getPrivateBlob(INDEX_PATH)
    if (!blob) return emptyCohortState()
    try {
      return normalizeCohortState(JSON.parse(blob.buffer.toString('utf8')))
    } catch {
      return emptyCohortState()
    }
  }

  async function writeCohortState(state) {
    const normalized = normalizeCohortState({
      ...state,
      updatedAt: new Date().toISOString(),
    })
    if (sql) {
      await ensurePostgresSchema(sql)
      await sql`
        insert into public.cohort_index_snapshot (id, payload, updated_at)
        values ('default', ${JSON.stringify(normalized)}::jsonb, now())
        on conflict (id) do update set payload = excluded.payload, updated_at = now()
      `
      return normalized
    }
    await storage.putPrivateBlob(
      INDEX_PATH,
      Buffer.from(JSON.stringify(normalized, null, 2)),
      'application/json'
    )
    return normalized
  }

  async function readSettings() {
    const defaultPinHash = hashPin(envPin || DEFAULT_LECTURER_PIN)
    if (sql) {
      await ensurePostgresSchema(sql)
      const rows = await sql`select lecturer_name, pin_hash from public.lecturer_settings where id = 'default' limit 1`
      if (rows?.[0]) {
        return {
          lecturerName: rows[0].lecturer_name || 'Lead Lecturer',
          pinHash: rows[0].pin_hash || defaultPinHash,
          hasCustomPin: Boolean(rows[0].pin_hash && rows[0].pin_hash !== defaultPinHash),
        }
      }
      return { lecturerName: 'Lead Lecturer', pinHash: defaultPinHash, hasCustomPin: false }
    }
    const blob = await storage.getPrivateBlob(SETTINGS_PATH)
    if (!blob) {
      return { lecturerName: 'Lead Lecturer', pinHash: defaultPinHash, hasCustomPin: false }
    }
    try {
      const parsed = JSON.parse(blob.buffer.toString('utf8'))
      const pinHash = parsed.pinHash || defaultPinHash
      return {
        lecturerName: parsed.lecturerName || 'Lead Lecturer',
        pinHash,
        hasCustomPin: Boolean(parsed.pinHash && parsed.pinHash !== defaultPinHash),
      }
    } catch {
      return { lecturerName: 'Lead Lecturer', pinHash: defaultPinHash, hasCustomPin: false }
    }
  }

  async function writeSettings({ lecturerName, pinHash }) {
    const next = {
      lecturerName: String(lecturerName || 'Lead Lecturer').trim() || 'Lead Lecturer',
      pinHash: pinHash || hashPin(envPin || DEFAULT_LECTURER_PIN),
      updatedAt: new Date().toISOString(),
    }
    if (sql) {
      await ensurePostgresSchema(sql)
      await sql`
        insert into public.lecturer_settings (id, lecturer_name, pin_hash, updated_at)
        values ('default', ${next.lecturerName}, ${next.pinHash}, now())
        on conflict (id) do update set lecturer_name = excluded.lecturer_name, pin_hash = excluded.pin_hash, updated_at = now()
      `
      return next
    }
    await storage.putPrivateBlob(SETTINGS_PATH, Buffer.from(JSON.stringify(next)), 'application/json')
    return next
  }

  async function verifyLecturerAuth(candidatePin) {
    const settings = await readSettings()
    const clean = String(candidatePin ?? '').trim()
    if (!clean) return { ok: false, error: 'Missing lecturer access PIN.' }
    const candidateHash = hashPin(clean)
    const fallbackEnvHash = hashPin(envPin || DEFAULT_LECTURER_PIN)
    if (candidateHash !== settings.pinHash && candidateHash !== fallbackEnvHash) {
      return { ok: false, error: 'Invalid lecturer access PIN.' }
    }
    return { ok: true, settings }
  }

  function sliceForStudent(state, studentCode) {
    const cleanCode = String(studentCode || 'local-learner').trim() || 'local-learner'
    return {
      studentCode: cleanCode,
      gateRecordsByGate: state.gateRecordsByGate?.[cleanCode] || {},
      customPathway: state.customPathways?.[cleanCode] || null,
      gateDecision: state.gateDecisions?.[cleanCode] || null,
      alerts: (state.alerts || []).filter(
        (a) => a.targetStudentCode === 'ALL' || a.targetStudentCode === cleanCode
      ),
      issues: (state.issues || []).filter((i) => i.studentCode === cleanCode),
      artifacts: (state.officeArtifacts || [])
        .filter((a) => a.studentCode === cleanCode)
        .slice(-25),
      syncedAt: new Date().toISOString(),
    }
  }

  return {
    storageMode,
    verifyLecturerAuth,
    readSettings,

    async storeArtifactRecord({
      fileName,
      bytes,
      contentType = 'application/octet-stream',
      gradedReport,
    }) {
      const studentCode = String(gradedReport.studentCode || 'local-learner').trim() || 'local-learner'
      const safeName = safeFileSegment(fileName)
      const pathname = `artifacts/${studentCode}/${gradedReport.sha256.slice(0, 16)}-${safeName}`
      const stored = await storage.putPrivateBlob(pathname, bytes, contentType)

      const record = {
        ...gradedReport,
        id: gradedReport.id || `art-${randomUUID()}`,
        blobPathname: stored.pathname,
        blobUrl: `/api/artifacts/download?pathname=${encodeURIComponent(stored.pathname)}`,
        storedPrivately: true,
        storageMode,
        analyzedAt: gradedReport.analyzedAt || new Date().toISOString(),
      }

      const state = await readCohortState()
      const filtered = state.officeArtifacts.filter(
        (a) => !(a.studentCode === studentCode && a.sha256 === record.sha256 && a.contextTag === record.contextTag)
      )
      state.officeArtifacts = [...filtered, record].slice(-250)
      await writeCohortState(state)
      return record
    },

    async downloadArtifact(pathname) {
      if (!pathname || !String(pathname).startsWith('artifacts/')) return null
      return storage.getPrivateBlob(String(pathname))
    },

    async syncStudentWorkspace({
      studentCode = 'local-learner',
      profile = null,
      gateRecord = null,
      gateRecordsByGate = null,
      topicStates = null,
      localIssues = [],
    }) {
      const cleanCode = String(studentCode || 'local-learner').trim() || 'local-learner'
      const state = await readCohortState()

      if (profile && typeof profile === 'object') {
        state.students[cleanCode] = {
          studentCode: cleanCode,
          allocatedNumber: profile.allocatedNumber || null,
          firstName: profile.firstName || '',
          lastName: profile.lastName || '',
          updatedAt: new Date().toISOString(),
        }
      }

      if (gateRecord && typeof gateRecord === 'object') {
        state.gateSubmissions[cleanCode] = {
          ...gateRecord,
          studentCode: cleanCode,
          updatedAt: new Date().toISOString(),
        }
      }

      if (gateRecordsByGate && typeof gateRecordsByGate === 'object') {
        state.gateRecordsByGate[cleanCode] = {
          ...(state.gateRecordsByGate[cleanCode] || {}),
          ...gateRecordsByGate,
          updatedAt: new Date().toISOString(),
        }
      }

      if (topicStates && typeof topicStates === 'object') {
        state.topicSnapshots[cleanCode] = {
          ...(state.topicSnapshots[cleanCode] || {}),
          ...topicStates,
          updatedAt: new Date().toISOString(),
        }
      }

      if (Array.isArray(localIssues) && localIssues.length) {
        const byId = new Map(state.issues.map((i) => [i.id, i]))
        for (const issue of localIssues) {
          if (!issue?.id) continue
          const existing = byId.get(issue.id)
          if (!existing) {
            byId.set(issue.id, issue)
          } else {
            // Merge replies by reply ID preserving server + student replies
            const replyMap = new Map((existing.replies || []).map((r) => [r.id, r]))
            for (const r of issue.replies || []) {
              if (r?.id && !replyMap.has(r.id)) replyMap.set(r.id, r)
            }
            byId.set(issue.id, {
              ...existing,
              replies: [...replyMap.values()],
              updatedAt: issue.updatedAt > existing.updatedAt ? issue.updatedAt : existing.updatedAt,
            })
          }
        }
        state.issues = [...byId.values()].slice(-200)
      }

      await writeCohortState(state)
      return sliceForStudent(state, cleanCode)
    },

    async fetchStudentState(studentCode) {
      const state = await readCohortState()
      return sliceForStudent(state, studentCode)
    },

    async applyStudentAction({ action, payload = {} }) {
      const state = await readCohortState()
      const studentCode = String(payload.studentCode || 'local-learner').trim() || 'local-learner'
      const now = new Date().toISOString()

      if (action === 'create_issue') {
        const subject = String(payload.subject || '').trim()
        const details = String(payload.details || '').trim()
        if (!subject || !details) return { ok: false, error: 'Subject and details are required.' }
        const ticket = {
          id: payload.id || `iss-${randomUUID().slice(0, 8)}`,
          studentCode,
          studentName: String(payload.studentName || 'Local Learner').trim(),
          course: payload.course || 'cpn5',
          issueType: payload.issueType || 'general',
          priority: payload.priority || 'normal',
          status: 'open',
          subject,
          details,
          route: payload.route || 'feedback',
          createdAt: payload.createdAt || now,
          updatedAt: now,
          replies: [],
        }
        state.issues = [ticket, ...state.issues.filter((i) => i.id !== ticket.id)].slice(0, 200)
      } else if (action === 'student_reply') {
        const body = String(payload.body || '').trim()
        if (!payload.issueId || !body) return { ok: false, error: 'Reply body is required.' }
        state.issues = state.issues.map((i) =>
          i.id === payload.issueId && i.studentCode === studentCode
            ? {
                ...i,
                updatedAt: now,
                replies: [
                  ...(i.replies || []),
                  {
                    id: payload.replyId || `rep-${randomUUID().slice(0, 8)}`,
                    authorRole: 'student',
                    authorName: String(payload.authorName || studentCode),
                    body,
                    date: now,
                  },
                ],
              }
            : i
        )
      } else if (action === 'toggle_pathway_step') {
        const pathway = state.customPathways?.[studentCode]
        if (pathway) {
          state.customPathways[studentCode] = {
            ...pathway,
            steps: (pathway.steps || []).map((s) =>
              s.id === payload.stepId
                ? { ...s, completed: Boolean(payload.completed ?? !s.completed), updatedAt: now }
                : s
            ),
          }
        }
      } else if (action === 'dismiss_alert') {
        state.alerts = state.alerts.map((a) =>
          a.id === payload.alertId
            ? {
                ...a,
                dismissedBy: Array.from(new Set([...(a.dismissedBy || []), studentCode])),
              }
            : a
        )
      } else {
        return { ok: false, error: `Unknown student action: ${action}` }
      }

      await writeCohortState(state)
      return { ok: true, studentState: sliceForStudent(state, studentCode) }
    },

    async fetchCohortSnapshot() {
      const state = await readCohortState()
      const settings = await readSettings()
      return {
        ...state,
        storageMode,
        hasCustomPin: settings.hasCustomPin,
        lecturerName: settings.lecturerName,
      }
    },

    async applyLecturerAction({ action, payload = {}, actor = 'Lead Lecturer' }) {
      const state = await readCohortState()
      const now = new Date().toISOString()
      const addAudit = (studentCode, detail) => {
        state.auditLog = [
          {
            id: `aud-${randomUUID().slice(0, 8)}`,
            at: now,
            actor,
            action,
            studentCode,
            detail,
          },
          ...state.auditLog,
        ].slice(0, 200)
      }

      if (action === 'assign_pathway') {
        const studentCode = String(payload.studentCode || '').trim()
        if (!studentCode || !payload.pathway) {
          return { ok: false, error: 'Student code and pathway are required.' }
        }
        const normalizedLeaks = Array.isArray(payload.pathway.leaks)
          ? payload.pathway.leaks
          : [...new Set((payload.pathway.steps || []).map((s) => s.leak).filter((l) => l && l !== 'ENRICHMENT'))]
        state.customPathways[studentCode] = {
          ...payload.pathway,
          leaks: normalizedLeaks,
          updatedAt: now,
        }
        addAudit(studentCode, `Assigned ${payload.pathway.steps?.length || 0}-step cloud remediation pathway.`)
      } else if (action === 'clear_pathway') {
        const studentCode = String(payload.studentCode || '').trim()
        if (studentCode) {
          delete state.customPathways[studentCode]
          addAudit(studentCode, 'Cleared custom remediation pathway.')
        }
      } else if (action === 'gate_decision') {
        const studentCode = String(payload.studentCode || '').trim()
        if (!studentCode) return { ok: false, error: 'Student code is required.' }
        state.gateDecisions[studentCode] = {
          decision: payload.decision || 'released',
          note: String(payload.note || ''),
          decidedBy: actor,
          updatedAt: now,
        }
        addAudit(studentCode, `Gate decision -> ${payload.decision}${payload.note ? `: ${payload.note}` : ''}`)
      } else if (action === 'reply_issue') {
        const body = String(payload.body || '').trim()
        const issue = state.issues.find((i) => i.id === payload.issueId)
        if (!issue || !body) return { ok: false, error: 'Valid issue and reply text required.' }
        state.issues = state.issues.map((i) =>
          i.id === payload.issueId
            ? {
                ...i,
                status: i.status === 'open' ? 'in_progress' : i.status,
                updatedAt: now,
                replies: [
                  ...(i.replies || []),
                  {
                    id: payload.replyId || `rep-${randomUUID().slice(0, 8)}`,
                    authorRole: 'lecturer',
                    authorName: actor,
                    body,
                    date: now,
                  },
                ],
              }
            : i
        )
        addAudit(issue.studentCode, `Replied to issue "${issue.subject}".`)
      } else if (action === 'update_issue_status') {
        const issue = state.issues.find((i) => i.id === payload.issueId)
        if (!issue) return { ok: false, error: 'Issue not found.' }
        state.issues = state.issues.map((i) =>
          i.id === payload.issueId
            ? {
                ...i,
                status: payload.status || 'resolved',
                updatedAt: now,
              }
            : i
        )
        addAudit(issue.studentCode, `Issue "${issue.subject}" marked ${payload.status || 'resolved'}.`)
      } else if (action === 'send_alert') {
        const title = String(payload.title || '').trim()
        const message = String(payload.message || '').trim()
        if (!title || !message) return { ok: false, error: 'Alert title and message are required.' }
        const alert = {
          id: payload.id || `alr-${randomUUID().slice(0, 8)}`,
          targetStudentCode: payload.targetStudentCode || 'ALL',
          severity: payload.severity || 'info',
          title,
          message,
          createdBy: actor,
          createdAt: now,
          dismissedBy: [],
        }
        state.alerts = [alert, ...state.alerts.filter((a) => a.id !== alert.id)].slice(0, 60)
        addAudit(alert.targetStudentCode, `Broadcast alert "${alert.title}".`)
      } else if (action === 'remove_alert') {
        state.alerts = state.alerts.filter((a) => a.id !== payload.alertId)
        addAudit('COHORT', `Removed alert ${payload.alertId}.`)
      } else if (action === 'update_pin') {
        const cleanPin = String(payload.newPin || '').trim()
        if (cleanPin && cleanPin.length < 4) {
          return { ok: false, error: 'PIN must be at least 4 characters (or empty to reset).' }
        }
        await writeSettings({
          lecturerName: payload.lecturerName || actor,
          pinHash: cleanPin ? hashPin(cleanPin) : hashPin(envPin || DEFAULT_LECTURER_PIN),
        })
        addAudit('COHORT', cleanPin ? 'Updated server lecturer PIN.' : 'Restored pilot default lecturer PIN.')
      } else {
        return { ok: false, error: `Unknown lecturer action: ${action}` }
      }

      const saved = await writeCohortState(state)
      const settings = await readSettings()
      return {
        ok: true,
        snapshot: {
          ...saved,
          storageMode,
          hasCustomPin: settings.hasCustomPin,
          lecturerName: settings.lecturerName,
        },
      }
    },
  }
}
