import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { deflateRawSync } from 'node:zlib'
import { createApiRouter } from '../api/index.js'
import { createCohortRepository, createMemoryBackend } from '../server/cohort-store.js'
import { computeSha256Hex, gradeOfficeArtifactServer } from '../server/office-rubric.js'
import { buildRecommendedPathwayForLeaks, mergeCloudSnapshotIntoStores } from '../src/lecturer-engine.js'

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i]
    for (let k = 0; k < 8; k += 1) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0)
    }
  }
  return (c ^ 0xffffffff) >>> 0
}

function makeZipBuffer(filesMap) {
  const localParts = []
  const centralParts = []
  let offset = 0

  for (const [name, content] of Object.entries(filesMap)) {
    const nameBuf = Buffer.from(name, 'utf8')
    const dataBuf = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8')
    const compressed = deflateRawSync(dataBuf)
    const crc = crc32(dataBuf)

    const localHeader = Buffer.alloc(30 + nameBuf.length)
    localHeader.writeUInt32LE(0x04034b50, 0)
    localHeader.writeUInt16LE(20, 4)
    localHeader.writeUInt16LE(0, 6)
    localHeader.writeUInt16LE(8, 8)
    localHeader.writeUInt32LE(crc, 14)
    localHeader.writeUInt32LE(compressed.length, 18)
    localHeader.writeUInt32LE(dataBuf.length, 22)
    localHeader.writeUInt16LE(nameBuf.length, 26)
    localHeader.writeUInt16LE(0, 28)
    nameBuf.copy(localHeader, 30)

    localParts.push(localHeader, compressed)

    const central = Buffer.alloc(46 + nameBuf.length)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(0, 8)
    central.writeUInt16LE(8, 10)
    central.writeUInt32LE(crc, 16)
    central.writeUInt32LE(compressed.length, 20)
    central.writeUInt32LE(dataBuf.length, 24)
    central.writeUInt16LE(nameBuf.length, 28)
    central.writeUInt16LE(0, 30)
    central.writeUInt16LE(0, 32)
    central.writeUInt32LE(offset, 42)
    nameBuf.copy(central, 46)
    centralParts.push(central)

    offset += localHeader.length + compressed.length
  }

  const centralBuf = Buffer.concat(centralParts)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(Object.keys(filesMap).length, 8)
  eocd.writeUInt16LE(Object.keys(filesMap).length, 10)
  eocd.writeUInt32LE(centralBuf.length, 12)
  eocd.writeUInt32LE(offset, 16)
  eocd.writeUInt16LE(0, 20)

  return Buffer.concat([...localParts, centralBuf, eocd])
}

function buildDynamicXlsxBuffer() {
  return makeZipBuffer({
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`,
    '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`,
    'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets><sheet name="Bookings" sheetId="1" r:id="rId1"/></sheets>
</workbook>`,
    'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`,
    'xl/worksheets/sheet1.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
  <sheetData>
    <row r="1"><c r="A1" t="inlineStr"><is><t>Item</t></is></c><c r="B1" t="inlineStr"><is><t>Amount</t></is></c><c r="H1"><v>0.15</v></c></row>
    <row r="2"><c r="A2" t="inlineStr"><is><t>Lab</t></is></c><c r="B2"><v>100</v></c><c r="C2"><f>B2*$H$1</f><v>15</v></c></row>
    <row r="3"><c r="B3"><v>200</v></c><c r="C3"><f>B3*$H$1</f><v>30</v></c></row>
    <row r="4"><c r="B4"><f>SUM(B2:B3)</f><v>300</v></c></row>
  </sheetData>
  <autoFilter ref="A1:C3"/>
  <pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>
</worksheet>`,
  })
}

function buildStyledDocxBuffer() {
  return makeZipBuffer({
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
    '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Sankofa Campus Merge Notice</w:t></w:r></w:p>
    <w:p><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText> MERGEFIELD Student_Code </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>N5-101</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>
    <w:tbl><w:tr><w:tc><w:p><w:r><w:t>Agenda Item</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
    <w:p><w:r><w:br w:type="page"/></w:r></w:p>
    <w:sectPr/>
  </w:body>
</w:document>`,
  })
}

test('server/office-rubric grades Excel formulas, $ anchors, print setup, changed-fact delta, and SHA-256', async () => {
  const xlsx = buildDynamicXlsxBuffer()
  const graded = await gradeOfficeArtifactServer({
    fileName: 'Bookings_Solution.xlsx',
    bytes: new Uint8Array(xlsx),
    studentCode: 'N5-101',
    course: 'cpn5',
    contextTag: 'n5-gate-01-recovery',
    rubricId: 'excel-formulas-abs',
    receiptReferenceId: 'N5G1-101-DEAD1234',
  })

  assert.equal(graded.sha256, computeSha256Hex(xlsx))
  assert.equal(graded.rubricScore, 10)
  assert.equal(graded.rubricMax, 10)
  assert.equal(graded.rubricPercent, 100)
  assert.equal(graded.receiptReferenceId, 'N5G1-101-DEAD1234')
  assert.ok(graded.changedFactChecks.length >= 1)
  assert.equal(graded.changedFactChecks[0].dynamicResponse, true)
  assert.notEqual(graded.changedFactChecks[0].baselineOutput, graded.changedFactChecks[0].perturbedOutput)
})

test('Python openpyxl & python-docx evaluator grades Phase 3 Excel and Word payloads deterministically', () => {
  const xlsxB64 = buildDynamicXlsxBuffer().toString('base64')
  const docxB64 = buildStyledDocxBuffer().toString('base64')

  const script = `
import json
from api.py_grade import evaluate_office_payload
x = evaluate_office_payload({"fileName": "Bookings.xlsx", "contentBase64": "${xlsxB64}", "studentCode": "N5-102", "rubricId": "excel-formulas-abs"})
d = evaluate_office_payload({"fileName": "Merge.docx", "contentBase64": "${docxB64}", "studentCode": "N5-102", "rubricId": "word-mail-merge"})
print(json.dumps({"xlsx": x, "docx": d}))
`
  const out = execFileSync('python', ['-c', script], { encoding: 'utf8' })
  const parsed = JSON.parse(out)
  assert.equal(parsed.xlsx.evaluatorEngine, 'python-openpyxl')
  assert.equal(parsed.xlsx.rubricScore, 10)
  assert.equal(parsed.xlsx.changedFactChecks[0].dynamicResponse, true)
  assert.equal(parsed.docx.evaluatorEngine, 'python-docx')
  assert.deepEqual(parsed.docx.metrics.mergeFields, ['Student_Code'])
})

test('API router handles private artifact upload/download, student-scoped sync, and PIN-gated lecturer moderation loop', async () => {
  const repo = createCohortRepository({
    backend: createMemoryBackend(),
    databaseUrl: '',
    blobToken: '',
    envPin: 'SANKOFA-2026',
  })
  // This in-memory moderation fixture exercises shared mode. preview.test.js covers denial.
  const handler = createApiRouter({ repo, allowPythonRemote: false, localPreview: false })
  const xlsx = buildDynamicXlsxBuffer()

  // 1. Upload Office artifact with Gate receipt
  const upRes = await handler(
    new Request('https://sankofa.local/api/artifacts/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: 'N5_Practical.xlsx',
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        contentBase64: xlsx.toString('base64'),
        studentCode: 'N5-101',
        course: 'cpn5',
        contextTag: 'assignments',
        rubricId: 'excel-formulas-abs',
        receiptReferenceId: 'N5G1-101-CAFE9999',
      }),
    })
  )
  assert.equal(upRes.status, 201)
  const upData = await upRes.json()
  assert.equal(upData.ok, true)
  assert.equal(upData.artifact.storedPrivately, true)
  assert.equal(upData.artifact.rubricPercent, 100)
  assert.ok(upData.artifact.blobPathname.startsWith('artifacts/N5-101/'))

  // 2. Private download requires matching studentCode or Lecturer PIN
  const unauthDownload = await handler(
    new Request(`https://sankofa.local/api/artifacts/download?pathname=${encodeURIComponent(upData.artifact.blobPathname)}&studentCode=N5-102`)
  )
  assert.equal(unauthDownload.status, 401)

  const okDownload = await handler(
    new Request(`https://sankofa.local/api/artifacts/download?pathname=${encodeURIComponent(upData.artifact.blobPathname)}`, {
      headers: { 'x-lecturer-pin': 'SANKOFA-2026' },
    })
  )
  assert.equal(okDownload.status, 200)
  const dlBytes = new Uint8Array(await okDownload.arrayBuffer())
  assert.equal(computeSha256Hex(dlBytes), computeSha256Hex(xlsx))

  // 3. Student creates Help Ticket and syncs Gate submission
  const issueRes = await handler(
    new Request('https://sankofa.local/api/student/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_issue',
        payload: {
          studentCode: 'N5-101',
          studentName: 'Lerato Mokoena',
          course: 'cpn5',
          issueType: 'office_upload',
          priority: 'high',
          subject: 'Verify my Bookings formula',
          details: 'Uploaded from lab PC 4',
        },
      }),
    })
  )
  const issueJson = await issueRes.json()
  assert.equal(issueJson.ok, true)
  assert.equal(issueJson.studentState.issues.length, 1)

  // 4. Lecturer assigns pathway + gate decision + alert + PIN update
  const pathway = buildRecommendedPathwayForLeaks(['EXCEL_REFERENCING'], 'Lock $H$1 and re-upload.')
  const lecRes = await handler(
    new Request('https://sankofa.local/api/lecturer/action', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-lecturer-pin': 'SANKOFA-2026',
      },
      body: JSON.stringify({
        action: 'assign_pathway',
        actor: 'Ms Khumalo',
        payload: { studentCode: 'N5-101', pathway },
      }),
    })
  )
  const lecJson = await lecRes.json()
  assert.equal(lecJson.ok, true)
  assert.equal(lecJson.snapshot.customPathways['N5-101'].steps.length, 1)

  // 5. Cross-student isolation check on /api/cohort/sync
  const n5101Sync = await (
    await handler(new Request('https://sankofa.local/api/cohort/sync?studentCode=N5-101'))
  ).json()
  const n5102Sync = await (
    await handler(new Request('https://sankofa.local/api/cohort/sync?studentCode=N5-102'))
  ).json()

  assert.ok(n5101Sync.studentState.customPathway)
  assert.equal(n5101Sync.studentState.issues.length, 1)
  assert.equal(n5102Sync.studentState.customPathway, null)
  assert.equal(n5102Sync.studentState.issues.length, 0)

  // 6. Merge cloud snapshot cleanly into local stores for diagnostics
  const merged = mergeCloudSnapshotIntoStores(null, lecJson.snapshot)
  assert.equal(merged.lecturerStore.customPathways['N5-101'].leaks[0], 'EXCEL_REFERENCING')
  assert.equal(merged.officeStore.reports.length, 1)
})
