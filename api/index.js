import { metric } from '@vercel/functions'
import { createCohortRepository } from '../server/cohort-store.js'
import { gradeOfficeArtifactServer } from '../server/office-rubric.js'

const MAX_UPLOAD_BYTES = 4_200_000

let defaultRepo = null
function getDefaultRepo() {
  if (!defaultRepo) defaultRepo = createCohortRepository()
  return defaultRepo
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

async function callPythonGrader({ origin, fileName, bytes, studentCode, rubricId, receiptReferenceId }) {
  if (!origin || origin.startsWith('memory://') || !/\.(xlsx|xlsm|docx)$/i.test(fileName || '')) {
    return null
  }
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 4500)
  try {
    const res = await fetch(`${origin}/api/py_grade`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        fileName,
        studentCode,
        rubricId,
        receiptReferenceId,
        contentBase64: Buffer.from(bytes).toString('base64'),
      }),
    })
    if (!res.ok) return null
    const data = await res.json()
    return data?.ok ? data : null
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}

async function parseUploadRequest(request) {
  const ct = request.headers.get('content-type') || ''
  if (ct.includes('multipart/form-data')) {
    const form = await request.formData()
    const file = form.get('file')
    if (!file || typeof file.arrayBuffer !== 'function') {
      throw new Error('Missing file in multipart upload.')
    }
    const bytes = new Uint8Array(await file.arrayBuffer())
    return {
      fileName: String(form.get('fileName') || file.name || 'submission.bin'),
      contentType: file.type || 'application/octet-stream',
      bytes,
      studentCode: String(form.get('studentCode') || 'local-learner'),
      course: String(form.get('course') || 'cpn5'),
      contextTag: String(form.get('contextTag') || 'general'),
      rubricId: String(form.get('rubricId') || 'auto'),
      receiptReferenceId: String(form.get('receiptReferenceId') || ''),
    }
  }

  const body = await request.json()
  if (!body?.contentBase64 || !body?.fileName) {
    throw new Error('fileName and contentBase64 are required.')
  }
  return {
    fileName: String(body.fileName),
    contentType: String(body.contentType || 'application/octet-stream'),
    bytes: new Uint8Array(Buffer.from(String(body.contentBase64), 'base64')),
    studentCode: String(body.studentCode || 'local-learner'),
    course: String(body.course || 'cpn5'),
    contextTag: String(body.contextTag || 'general'),
    rubricId: String(body.rubricId || 'auto'),
    receiptReferenceId: String(body.receiptReferenceId || ''),
  }
}

export function createApiRouter({ repo = null, allowPythonRemote = true, localPreview = process.env.VERCEL_ENV === 'preview' } = {}) {
  const getRepo = () => repo || getDefaultRepo()

  return async function handleApiRequest(request) {
    const startedAt = performance.now()
    const url = new URL(request.url)
    const pathname = url.pathname
    // Do this before requesting a repository or parsing a learner payload.
    if (localPreview) {
      if (pathname === '/api/health' && request.method === 'GET') {
        return jsonResponse({ok:true, mode:'local-practice', sharedRecords:false})
      }
      return jsonResponse({ok:false, error:'Shared records are disabled in the practice preview.'}, 403)
    }
    const activeRepo = getRepo()

    try {
      if (pathname === '/api/health' && request.method === 'GET') {
        const settings = await activeRepo.readSettings()
        return jsonResponse({
          ok: true,
          phase: 3,
          storageMode: activeRepo.storageMode,
          blobConfigured: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
          databaseConfigured: Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL),
          hasCustomPin: settings.hasCustomPin,
          pythonGraderRoute: '/api/py_grade',
        })
      }

      if (pathname === '/api/artifacts/upload' && request.method === 'POST') {
        const upload = await parseUploadRequest(request)
        if (!upload.bytes.byteLength || upload.bytes.byteLength > MAX_UPLOAD_BYTES) {
          return jsonResponse(
            { ok: false, error: `File must be between 1 byte and ${Math.round(MAX_UPLOAD_BYTES / 1000000)} MB for server upload.` },
            413
          )
        }

        const pythonGraderFn = allowPythonRemote
          ? (args) => callPythonGrader({ origin: url.origin, ...args })
          : null

        const gradedReport = await gradeOfficeArtifactServer({
          fileName: upload.fileName,
          bytes: upload.bytes,
          studentCode: upload.studentCode,
          course: upload.course,
          contextTag: upload.contextTag,
          rubricId: upload.rubricId,
          receiptReferenceId: upload.receiptReferenceId,
          pythonGraderFn,
        })

        const stored = await activeRepo.storeArtifactRecord({
          fileName: upload.fileName,
          bytes: upload.bytes,
          contentType: upload.contentType,
          gradedReport,
        })

        metric('office.grade.completed', 1, {
          outcome: 'success',
          engine: stored.evaluatorEngine || 'node-ooxml',
          fileType: stored.fileType || 'unknown',
        })
        metric('office.grade.duration_ms', performance.now() - startedAt, {
          fileType: stored.fileType || 'unknown',
        })

        return jsonResponse({ ok: true, artifact: stored }, 201)
      }

      if (pathname === '/api/artifacts/download' && request.method === 'GET') {
        const blobPath = url.searchParams.get('pathname') || ''
        const studentCode = url.searchParams.get('studentCode') || ''
        const pin = request.headers.get('x-lecturer-pin') || url.searchParams.get('pin') || ''

        let authorized = false
        if (pin) {
          const auth = await activeRepo.verifyLecturerAuth(pin)
          authorized = auth.ok
        } else if (studentCode && blobPath.startsWith(`artifacts/${studentCode}/`)) {
          authorized = true
        }

        if (!authorized) {
          return jsonResponse({ ok: false, error: 'Authentication required to download private artifact.' }, 401)
        }

        const file = await activeRepo.downloadArtifact(blobPath)
        if (!file) {
          return jsonResponse({ ok: false, error: 'Artifact not found in private storage.' }, 404)
        }

        const rawName = blobPath.split('/').pop()?.replace(/^[a-f0-9]{16}-/, '') || 'artifact.bin'
        return new Response(file.buffer, {
          status: 200,
          headers: {
            'Content-Type': file.contentType || 'application/octet-stream',
            'Content-Disposition': `attachment; filename="${rawName.replace(/"/g, '')}"`,
            'Cache-Control': 'private, no-store',
          },
        })
      }

      if (pathname === '/api/artifacts/regrade' && request.method === 'POST') {
        const auth = await activeRepo.verifyLecturerAuth(request.headers.get('x-lecturer-pin'))
        if (!auth.ok) return jsonResponse({ ok: false, error: auth.error }, 401)

        const body = await request.json()
        const blobPath = String(body?.blobPathname || '')
        const file = await activeRepo.downloadArtifact(blobPath)
        if (!file) return jsonResponse({ ok: false, error: 'Stored artifact binary not found.' }, 404)

        const pythonGraderFn = allowPythonRemote
          ? (args) => callPythonGrader({ origin: url.origin, ...args })
          : null

        const gradedReport = await gradeOfficeArtifactServer({
          fileName: String(body.fileName || blobPath.split('/').pop() || 'artifact.bin'),
          bytes: new Uint8Array(file.buffer),
          studentCode: String(body.studentCode || 'local-learner'),
          course: String(body.course || 'cpn5'),
          contextTag: String(body.contextTag || 'lecturer-regrade'),
          rubricId: String(body.rubricId || 'auto'),
          receiptReferenceId: String(body.receiptReferenceId || ''),
          pythonGraderFn,
        })

        const stored = await activeRepo.storeArtifactRecord({
          fileName: String(body.fileName || 'artifact.bin'),
          bytes: file.buffer,
          contentType: file.contentType,
          gradedReport,
        })
        return jsonResponse({ ok: true, artifact: stored })
      }

      if (pathname === '/api/cohort/sync') {
        if (request.method === 'GET') {
          const studentCode = url.searchParams.get('studentCode') || 'local-learner'
          const studentState = await activeRepo.fetchStudentState(studentCode)
          metric('cohort.sync.completed', 1, { outcome: 'pull' })
          return jsonResponse({ ok: true, storageMode: activeRepo.storageMode, studentState })
        }
        if (request.method === 'POST') {
          const body = await request.json()
          const studentState = await activeRepo.syncStudentWorkspace(body || {})
          metric('cohort.sync.completed', 1, { outcome: 'push' })
          return jsonResponse({ ok: true, storageMode: activeRepo.storageMode, studentState })
        }
      }

      if (pathname === '/api/student/action' && request.method === 'POST') {
        const body = await request.json()
        const res = await activeRepo.applyStudentAction(body || {})
        return jsonResponse(res, res.ok ? 200 : 400)
      }

      if (pathname === '/api/lecturer/auth' && request.method === 'POST') {
        const body = await request.json()
        const auth = await activeRepo.verifyLecturerAuth(body?.pin || request.headers.get('x-lecturer-pin'))
        if (!auth.ok) return jsonResponse({ ok: false, error: auth.error }, 401)
        const snapshot = await activeRepo.fetchCohortSnapshot()
        return jsonResponse({ ok: true, snapshot })
      }

      if (pathname === '/api/cohort/snapshot' && request.method === 'GET') {
        const auth = await activeRepo.verifyLecturerAuth(request.headers.get('x-lecturer-pin'))
        if (!auth.ok) return jsonResponse({ ok: false, error: auth.error }, 401)
        const snapshot = await activeRepo.fetchCohortSnapshot()
        return jsonResponse({ ok: true, snapshot })
      }

      if (pathname === '/api/lecturer/action' && request.method === 'POST') {
        const auth = await activeRepo.verifyLecturerAuth(request.headers.get('x-lecturer-pin'))
        if (!auth.ok) return jsonResponse({ ok: false, error: auth.error }, 401)
        const body = await request.json()
        const res = await activeRepo.applyLecturerAction({
          action: body?.action,
          payload: body?.payload || {},
          actor: body?.actor || auth.settings.lecturerName,
        })
        metric('cohort.sync.completed', 1, { outcome: res.ok ? 'lecturer_action' : 'lecturer_error' })
        return jsonResponse(res, res.ok ? 200 : 400)
      }

      return jsonResponse({ ok: false, error: `Unknown endpoint: ${pathname}` }, 404)
    } catch (error) {
      metric('office.grade.completed', 1, { outcome: 'error', engine: 'api', fileType: 'unknown' })
      return jsonResponse(
        { ok: false, error: error?.message || 'Unexpected server error.' },
        500
      )
    }
  }
}

const defaultRouter = createApiRouter()

export default {
  async fetch(request) {
    return defaultRouter(request)
  },
}
