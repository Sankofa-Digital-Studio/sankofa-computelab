import { createHash } from 'node:crypto'
import { ingestOfficeFile, readZipEntries } from '../src/office-ingest.js'

const textDecoder = new TextDecoder('utf-8')
const CELL_REF_RE = /\$?[A-Z]{1,3}\$?[0-9]+/g
const RANGE_RE = /(\$?[A-Z]{1,3}\$?[0-9]+):(\$?[A-Z]{1,3}\$?[0-9]+)/g

export function computeSha256Hex(bufferOrBytes) {
  const bytes =
    bufferOrBytes instanceof Uint8Array
      ? bufferOrBytes
      : bufferOrBytes instanceof ArrayBuffer
        ? new Uint8Array(bufferOrBytes)
        : ArrayBuffer.isView(bufferOrBytes)
          ? new Uint8Array(bufferOrBytes.buffer, bufferOrBytes.byteOffset, bufferOrBytes.byteLength)
          : Buffer.from(bufferOrBytes || '')
  return createHash('sha256').update(bytes).digest('hex')
}

function colToIndex(col) {
  let num = 0
  for (const ch of String(col || '').replace(/\$/g, '').toUpperCase()) {
    num = num * 26 + (ch.charCodeAt(0) - 64)
  }
  return num
}

function indexToCol(idx) {
  let out = ''
  let n = idx
  while (n > 0) {
    const rem = (n - 1) % 26
    out = String.fromCharCode(65 + rem) + out
    n = Math.floor((n - 1) / 26)
  }
  return out
}

function expandRange(startRef, endRef) {
  const m1 = /^\$?([A-Z]+)\$?([0-9]+)$/i.exec(startRef)
  const m2 = /^\$?([A-Z]+)\$?([0-9]+)$/i.exec(endRef)
  if (!m1 || !m2) return []
  const c1 = colToIndex(m1[1])
  const r1 = parseInt(m1[2], 10)
  const c2 = Math.min(colToIndex(m2[1]), c1 + 25)
  const r2 = Math.min(parseInt(m2[2], 10), r1 + 200)
  const refs = []
  for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r += 1) {
    for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c += 1) {
      refs.push(`${indexToCol(c)}${r}`)
    }
  }
  return refs
}

function evalSimpleExcelFormula(formula, cellValues) {
  const expr = String(formula || '').replace(/^=/, '').trim()
  const upper = expr.toUpperCase()
  const aggMatch = /^(SUM|AVERAGE|MIN|MAX|COUNT)\(([^()]+)\)$/.exec(upper)
  if (aggMatch) {
    const fnName = aggMatch[1]
    const parts = aggMatch[2]
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const vals = []
    for (const part of parts) {
      const rm = /^\$?([A-Z]+\$?[0-9]+):(\$?[A-Z]+\$?[0-9]+)$/.exec(part)
      if (rm) {
        for (const ref of expandRange(part.split(':')[0], part.split(':')[1])) {
          if (typeof cellValues[ref] === 'number' && Number.isFinite(cellValues[ref])) {
            vals.push(cellValues[ref])
          }
        }
      } else {
        const clean = part.replace(/\$/g, '')
        if (typeof cellValues[clean] === 'number' && Number.isFinite(cellValues[clean])) {
          vals.push(cellValues[clean])
        }
      }
    }
    if (!vals.length) return 0
    if (fnName === 'SUM') return vals.reduce((a, b) => a + b, 0)
    if (fnName === 'AVERAGE') return vals.reduce((a, b) => a + b, 0) / vals.length
    if (fnName === 'MIN') return Math.min(...vals)
    if (fnName === 'MAX') return Math.max(...vals)
    if (fnName === 'COUNT') return vals.length
  }

  // Evaluate safe simple binary arithmetic e.g. B2*$H$2 or B2+C2
  const simpleArith = /^(\$?[A-Z]{1,3}\$?[0-9]+|[0-9]+(?:\.[0-9]+)?)\s*([+\-*/])\s*(\$?[A-Z]{1,3}\$?[0-9]+|[0-9]+(?:\.[0-9]+)?)$/.exec(upper)
  if (simpleArith) {
    const readVal = (tok) => {
      const clean = tok.replace(/\$/g, '')
      if (/^[A-Z]+[0-9]+$/.test(clean)) return typeof cellValues[clean] === 'number' ? cellValues[clean] : 0
      const parsed = Number(tok)
      return Number.isFinite(parsed) ? parsed : 0
    }
    const left = readVal(simpleArith[1])
    const op = simpleArith[2]
    const right = readVal(simpleArith[3])
    if (op === '+') return left + right
    if (op === '-') return left - right
    if (op === '*') return left * right
    if (op === '/' && right !== 0) return left / right
  }
  return null
}

async function simulateXlsxChangedFacts(bytes, report) {
  try {
    const entries = await readZipEntries(bytes)
    const checks = []
    for (const [path, raw] of entries.entries()) {
      if (!/^xl\/worksheets\/[^/]+\.xml$/i.test(path)) continue
      const xml = textDecoder.decode(raw)
      const numericInputs = {}
      const formulaCells = []
      const tagRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/gi
      let m
      while ((m = tagRe.exec(xml)) !== null) {
        const attrs = m[1] || ''
        const inner = m[2] || ''
        const refMatch = /(?:^|\s)r\s*=\s*"([A-Z0-9]+)"/i.exec(attrs)
        const ref = refMatch ? refMatch[1] : ''
        if (!ref) continue
        const fMatch = /<f\b[^>]*>([\s\S]*?)<\/f>/i.exec(inner)
        const vMatch = /<v\b[^>]*>([\s\S]*?)<\/v>/i.exec(inner)
        if (fMatch) {
          formulaCells.push({ ref, formula: `=${fMatch[1].trim()}` })
        } else if (vMatch && !/(?:^|\s)t\s*=\s*"(?:s|str|b|e|inlineStr)"/i.test(attrs)) {
          const num = Number(vMatch[1])
          if (Number.isFinite(num)) numericInputs[ref] = num
        }
      }

      if (!formulaCells.length || !Object.keys(numericInputs).length) continue
      for (const item of formulaCells) {
        const referenced = [...(item.formula.match(CELL_REF_RE) || [])].map((r) => r.replace(/\$/g, ''))
        for (const rangeMatch of item.formula.matchAll(RANGE_RE)) {
          referenced.push(...expandRange(rangeMatch[1], rangeMatch[2]))
        }
        const targetInput = referenced.find((r) => typeof numericInputs[r] === 'number')
        if (!targetInput) continue
        const baseline = evalSimpleExcelFormula(item.formula, numericInputs)
        if (baseline === null) continue
        const perturbed = { ...numericInputs, [targetInput]: numericInputs[targetInput] + 10 }
        const after = evalSimpleExcelFormula(item.formula, perturbed)
        if (after === null) continue
        checks.push({
          sheet: report?.metrics?.sheets?.[0] || report?.analysis?.sheets?.[0]?.name || path.split('/').pop(),
          formulaCell: item.ref,
          formula: item.formula,
          perturbedInputCell: targetInput,
          originalInput: numericInputs[targetInput],
          newInput: perturbed[targetInput],
          baselineOutput: Number(baseline.toFixed(4)),
          perturbedOutput: Number(after.toFixed(4)),
          dynamicResponse: Math.abs(after - baseline) > 1e-9,
        })
        break
      }
      if (checks.length >= 2) break
    }
    return checks
  } catch {
    return []
  }
}

/**
 * Deterministically score a parsed Office artifact report against N5/N6 Phase 3 rubrics.
 */
export function evaluateOfficeRubric(report, { rubricId = 'auto', changedFactChecks = [] } = {}) {
  const safeReport = report || {}
  const fileType = safeReport.kind || safeReport.fileType || 'unknown'
  const metrics = safeReport.metrics || safeReport.analysis || {}
  const leakWarnings = Array.isArray(safeReport.leakWarnings) ? safeReport.leakWarnings : []

  if (fileType === 'xlsx') {
    const formulaCount = Number(metrics.formulaCount || 0)
    const anchorCount = Number(metrics.absoluteRefCount ?? metrics.absoluteAnchorCount ?? 0)
    const sheets = Array.isArray(metrics.sheets) ? metrics.sheets : []
    const landscapeOrFit = Number(metrics.landscapeSheets || 0) + Number(metrics.fitToWidthSheets || 0)
    const dynamicPassed = changedFactChecks.some((c) => c.dynamicResponse)

    const checks = [
      {
        id: 'xlsx-live-formulas',
        label: 'Live Excel Formulas Present',
        passed: formulaCount > 0,
        score: formulaCount > 0 ? 4 : 0,
        maxScore: 4,
        detail: `${formulaCount} live formula(s) detected.`,
      },
      {
        id: 'xlsx-abs-anchors',
        label: 'Absolute Reference Anchors ($)',
        passed: anchorCount > 0 || formulaCount < 2,
        score: anchorCount > 0 || formulaCount < 2 ? 2 : 0,
        maxScore: 2,
        detail: `${anchorCount} absolute ($) reference(s).`,
      },
      {
        id: 'xlsx-changed-fact',
        label: 'Changed-Fact Dynamic Recalculation',
        passed: dynamicPassed || formulaCount === 0,
        score: dynamicPassed ? 2 : formulaCount > 0 ? 1 : 0,
        maxScore: 2,
        detail: changedFactChecks.length
          ? `Perturbing ${changedFactChecks[0].perturbedInputCell} updated ${changedFactChecks[0].formulaCell} (${changedFactChecks[0].baselineOutput} -> ${changedFactChecks[0].perturbedOutput}).`
          : 'No scalar numeric input target matched simple formula evaluator.',
      },
      {
        id: 'xlsx-print-setup',
        label: 'Print Scaling / Landscape Setup',
        passed: landscapeOrFit > 0,
        score: landscapeOrFit > 0 ? 2 : 0,
        maxScore: 2,
        detail: `${metrics.landscapeSheets || 0} landscape / ${metrics.fitToWidthSheets || 0} fit-to-width across ${sheets.length || metrics.sheetCount || 1} sheet(s).`,
      },
    ]

    const score = checks.reduce((acc, c) => acc + c.score, 0)
    const maxScore = checks.reduce((acc, c) => acc + c.maxScore, 0)
    const percent = maxScore ? Math.round((score / maxScore) * 100) : 0
    return {
      fileType,
      rubricId,
      rubricScore: score,
      rubricMax: maxScore,
      rubricPercent: percent,
      checks,
      changedFactChecks,
    }
  }

  if (fileType === 'docx') {
    const headingList = Array.isArray(metrics.headingStyles)
      ? metrics.headingStyles
      : Object.keys(metrics.headingStyles || {})
    const headingCount = headingList.length
    const tableCount = Number(metrics.tableCount || 0)
    const tabCount = Number(metrics.tabCount ?? metrics.tabStopCount ?? 0)
    const spacePaddingHits = Number(metrics.spacePaddingLines ?? metrics.spacePaddingHits ?? 0)
    const mergeFields = Array.isArray(metrics.mergeFields) ? metrics.mergeFields : []
    const repeatedBlankBlocks = Number(metrics.maxConsecutiveEmpty >= 3 ? 1 : metrics.repeatedBlankBlocks || 0)
    const autoPageFields = Boolean(metrics.hasPageField || metrics.autoPageFields)

    const checks = [
      {
        id: 'docx-heading-styles',
        label: 'Built-in Heading / Title Style Tree',
        passed: headingCount > 0,
        score: headingCount > 0 ? 3 : 0,
        maxScore: 3,
        detail: headingCount > 0 ? `Applied: ${headingList.join(', ')}.` : 'No Heading/Title styles detected.',
      },
      {
        id: 'docx-structure',
        label: 'Tables, Tabs & Clean Alignment',
        passed: spacePaddingHits === 0,
        score: spacePaddingHits === 0 ? 3 : 1,
        maxScore: 3,
        detail: `${tableCount} table(s), ${tabCount} tab stop(s), ${spacePaddingHits} space-padding leak(s).`,
      },
      {
        id: 'docx-fields-pages',
        label: 'Dynamic PAGE Fields / Merge Placeholders',
        passed: autoPageFields || mergeFields.length > 0 || rubricId !== 'word-mail-merge',
        score: autoPageFields || mergeFields.length > 0 ? 2 : 0,
        maxScore: 2,
        detail: `Auto page fields: ${autoPageFields ? 'yes' : 'no'}; Merge fields: ${mergeFields.join(', ') || 'none'}.`,
      },
      {
        id: 'docx-pagination',
        label: 'Pagination Control',
        passed: repeatedBlankBlocks === 0,
        score: repeatedBlankBlocks === 0 ? 2 : 0,
        maxScore: 2,
        detail: `${metrics.pageBreakCount || 0} explicit page break(s), ${metrics.maxConsecutiveEmpty || 0} max consecutive blank paragraphs.`,
      },
    ]

    const score = checks.reduce((acc, c) => acc + c.score, 0)
    const maxScore = checks.reduce((acc, c) => acc + c.maxScore, 0)
    const percent = maxScore ? Math.round((score / maxScore) * 100) : 0
    return {
      fileType,
      rubricId,
      rubricScore: score,
      rubricMax: maxScore,
      rubricPercent: percent,
      checks,
      changedFactChecks: [],
    }
  }

  const validFormat = fileType !== 'invalid_zip' && fileType !== 'legacy_binary'
  const cleanCheck = leakWarnings.length === 0 && validFormat
  const checks = [
    {
      id: 'artifact-integrity',
      label: 'File Integrity & Structure Check',
      passed: cleanCheck,
      score: validFormat ? (cleanCheck ? 4 : 2) : 0,
      maxScore: 4,
      detail: safeReport.summary || 'Structure evaluated.',
    },
  ]
  const score = checks[0].score
  const maxScore = checks[0].maxScore
  return {
    fileType,
    rubricId,
    rubricScore: score,
    rubricMax: maxScore,
    rubricPercent: Math.round((score / maxScore) * 100),
    checks,
    changedFactChecks: [],
  }
}

/**
 * Full server-side Node OOXML inspection + SHA-256 verification + rubric scoring.
 */
export async function gradeOfficeArtifactServer({
  fileName,
  bytes,
  studentCode = 'local-learner',
  course = 'cpn5',
  contextTag = 'general',
  rubricId = 'auto',
  receiptReferenceId = '',
  pythonGraderFn = null,
}) {
  const sha256 = computeSha256Hex(bytes)

  if (typeof pythonGraderFn === 'function' && /\.(xlsx|xlsm|docx)$/i.test(fileName || '')) {
    try {
      const pyResult = await pythonGraderFn({ fileName, bytes, studentCode, rubricId, receiptReferenceId })
      if (pyResult?.ok) {
        return {
          ...pyResult,
          sha256,
          course,
          contextTag,
        }
      }
    } catch {
      // Fall through cleanly to deterministic Node OOXML rubric evaluator.
    }
  }

  const parsed = await ingestOfficeFile({
    fileName,
    buffer: bytes,
    byteSize: bytes.byteLength,
    studentCode,
    course,
    contextTag,
  })
  const changedFactChecks =
    parsed.kind === 'xlsx' ? await simulateXlsxChangedFacts(bytes, parsed) : []
  const rubric = evaluateOfficeRubric(parsed, { rubricId, changedFactChecks })

  return {
    ...parsed,
    sha256,
    receiptReferenceId,
    evaluatorEngine: 'node-ooxml',
    ...rubric,
  }
}
