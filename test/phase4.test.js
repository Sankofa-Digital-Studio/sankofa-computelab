import test from 'node:test'
import assert from 'node:assert/strict'

import {
  GATE_02_QUESTIONS,
  GATE_03_QUESTIONS,
  GATE_04_QUESTIONS,
  GATE_05_QUESTIONS,
  GATE_06_QUESTIONS,
  LEAK_GUIDANCE,
  N5_GATES,
  N5_ROSTER,
  getGateDefinition,
} from '../src/n5-gate-data.js'

import {
  claimOrSignInStudent,
  completePassphraseSetup,
  createInitialGateStore,
  finalizeGateSubmission,
  getActiveStudentRecord,
  getGateSequenceStatus,
  hasZeroLeaks,
  initialStudentRecord,
  startLockedGate,
  submitLockedGate,
  updateActiveStudentRecord,
} from '../src/n5-gate-engine.js'

import {
  N6_FILTERS,
  N6_MODULES,
  N6_MODULES_STORAGE_KEY,
} from '../src/n6-modules-data.js'

import {
  computeN6ModulesSummary,
  evaluateQuickCheck,
  formatN6ModulesSummaryText,
  initialModuleProgress,
  isN6ModuleComplete,
  readN6ModulesStore,
  writeN6ModulesStore,
} from '../src/n6-modules-engine.js'

import {
  buildCohortDiagnostics,
  createInitialLecturerStore,
  mergeCloudSnapshotIntoStores,
} from '../src/lecturer-engine.js'

import { COMPLIANCE_MATRIX, LEAK_TO_PATHWAY_MAP } from '../src/lecturer-data.js'

function createMemoryStorage() {
  const map = new Map()
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null
    },
    setItem(key, value) {
      map.set(key, String(value))
    },
  }
}

async function signInRosterStudent(allocatedNumber = 'N5-101', surname = 'Mokoena', secret = 'n5-101') {
  let store = createInitialGateStore()
  const claim = await claimOrSignInStudent(store, { allocatedNumber, surname, secret })
  assert.equal(claim.ok, true)
  store = claim.store
  const setup = await completePassphraseSetup(store, {
    newPassphrase: 'Sankofa2026',
    confirmPassphrase: 'Sankofa2026',
  })
  assert.equal(setup.ok, true)
  return setup.store
}

test('N5_GATES defines Gates 01-06 with unique question IDs and 100 marks per gate', () => {
  assert.equal(N5_GATES.length, 6)
  assert.deepEqual(
    N5_GATES.map((g) => g.id),
    ['gate-01', 'gate-02', 'gate-03', 'gate-04', 'gate-05', 'gate-06']
  )
  assert.deepEqual(
    N5_GATES.map((g) => g.receiptPrefix),
    ['N5G1', 'N5G2', 'N5G3', 'N5G4', 'N5G5', 'N5G6']
  )

  const seenIds = new Set()
  for (const gate of N5_GATES) {
    assert.ok(Array.isArray(gate.questions) && gate.questions.length >= 10, `${gate.id} has >= 10 questions`)
    const totalMarks = gate.questions.reduce((sum, q) => sum + q.marks, 0)
    assert.equal(totalMarks, 100, `${gate.id} totals exactly 100 marks`)
    for (const q of gate.questions) {
      assert.equal(seenIds.has(q.id), false, `Duplicate gate question id: ${q.id}`)
      seenIds.add(q.id)
      assert.ok(q.options.length >= 4)
      assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length)
      assert.ok(q.leak && LEAK_GUIDANCE[q.leak], `Known leak code for ${q.id}: ${q.leak}`)
    }
  }

  assert.equal(GATE_02_QUESTIONS.length, 12)
  assert.equal(GATE_03_QUESTIONS.length, 10)
  assert.equal(GATE_04_QUESTIONS.length, 10)
  assert.equal(GATE_05_QUESTIONS.length, 10)
  assert.equal(GATE_06_QUESTIONS.length, 10)
  assert.match(getGateDefinition('gate-05').eraNote, /2019\/2021 Legacy Database/)
  assert.ok(LEAK_TO_PATHWAY_MAP.NOTEBOOK_WORKFLOW)
  assert.ok(LEAK_TO_PATHWAY_MAP.THEORY_RECALL)
})

test('getGateSequenceStatus enforces sequential unlocks, lecturer holds, and lecturer release overrides', async () => {
  let store = await signInRosterStudent('N5-101', 'Mokoena', 'n5-101')

  const initialSeq = getGateSequenceStatus(store)
  assert.equal(initialSeq[0].unlocked, true)
  assert.equal(initialSeq[1].unlocked, false)
  assert.match(initialSeq[1].lockReason, /Submit Gate 01/)

  // Submitting Gate 01 unlocks Gate 02 only
  store = updateActiveStudentRecord(store, (rec) => ({ ...rec, startedAt: 1000, submittedAt: 2000 }), 'gate-01')
  const afterG1 = getGateSequenceStatus(store)
  assert.equal(afterG1[1].unlocked, true)
  assert.equal(afterG1[2].unlocked, false)

  // Lecturer hold locks unreleased subsequent gates
  const held = getGateSequenceStatus(store, { decision: 'integrity_hold' })
  assert.equal(held[2].unlocked, false)
  assert.match(held[2].lockReason, /Held by lecturer/)

  // Lecturer release unlocks the sequence
  const released = getGateSequenceStatus(store, { decision: 'cleared_next_gate' })
  assert.equal(released.every((g) => g.unlocked), true)
})

test('Gates 02-06 honor 100% zero-leak bypass and issue N5G2..N5G6 SHA-256 receipts without mutating Gate 01', async () => {
  const student2 = N5_ROSTER[1]
  let store = await signInRosterStudent(student2.allocatedNumber, student2.lastName, student2.initialCode)

  for (const gateId of ['gate-02', 'gate-04']) {
    const gateDef = getGateDefinition(gateId)
    let rec = startLockedGate(initialStudentRecord(), 1_700_000_000_000, gateId)
    rec = {
      ...rec,
      answers: Object.fromEntries(gateDef.questions.map((q) => [q.id, q.correctIndex])),
      confidence: Object.fromEntries(gateDef.questions.map((q) => [q.id, 'sure'])),
    }
    rec = submitLockedGate(rec, 1_700_000_120_000, false, gateId)
    assert.equal(rec.result.percent, 100)
    assert.equal(hasZeroLeaks(rec), true)

    const finalized = await finalizeGateSubmission(store.session, rec, 1_700_000_130_000, gateId)
    assert.ok(finalized.finalSubmission.referenceId.startsWith(`${gateDef.receiptPrefix}-`))
    assert.equal(finalized.finalSubmission.recoveryExempt, true)
    assert.equal(finalized.finalSubmission.digest.length, 64)

    store = updateActiveStudentRecord(store, () => finalized, gateId)
  }

  // Gate 01 primary slot remains untouched for backward compatibility
  assert.equal(getActiveStudentRecord(store, 'gate-01').submittedAt, null)
  assert.ok(getActiveStudentRecord(store, 'gate-02').finalSubmission.referenceId.startsWith('N5G2-'))
  assert.ok(getActiveStudentRecord(store, 'gate-04').finalSubmission.referenceId.startsWith('N5G4-'))
})

test('N6_MODULES standalone pack covers 8 modules, 24 unique Quick Checks (incl. Mod 4 Cmd Sim & Mod 5 Security), and persistence', () => {
  assert.equal(N6_FILTERS.length, 5)
  assert.equal(N6_MODULES.length, 8)

  const seenQ = new Set()
  for (const mod of N6_MODULES) {
    assert.equal(mod.quickCheck.length, 3, `${mod.id} has 3 Quick Checks`)
    for (const q of mod.quickCheck) {
      assert.equal(seenQ.has(q.id), false)
      seenQ.add(q.id)
      assert.ok(q.options.length >= 4)
      assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length)
      assert.ok(q.rationale.length > 10)
    }
  }
  assert.equal(seenQ.size, 24)

  const mod4Cmd = N6_MODULES.find((m) => m.id === 'n6-mod4a-commands')
  assert.ok(mod4Cmd)
  assert.match(mod4Cmd.quickCheck[0].options[mod4Cmd.quickCheck[0].correctIndex], /DIR C:\\Campus\\\*\.DOCX \/S/)

  const mod5Virus = N6_MODULES.find((m) => m.id === 'n6-mod5a-viruses')
  assert.ok(mod5Virus)
  assert.match(mod5Virus.title, /Malware|Viruses/)

  const storage = createMemoryStorage()
  storage.setItem(N6_MODULES_STORAGE_KEY, '{corrupt json')
  assert.deepEqual(readN6ModulesStore(storage), { version: 1, byOwner: {} })

  const mod = N6_MODULES[0]
  const answers = Object.fromEntries(mod.quickCheck.map((q) => [q.id, q.correctIndex]))
  const checklist = Object.fromEntries(mod.evidenceTask.checklist.map((c) => [c.id, true]))
  const progress = {
    ...initialModuleProgress(),
    quickCheckAnswers: answers,
    quickCheckResult: evaluateQuickCheck(mod, answers),
    evidenceNotes: 'Checked PMT monthly rate division by 12 and verified $ anchors across copied rows.',
    checklist,
    evidenceFiles: [{ name: 'n6-mod2-loan.xlsx' }],
  }
  assert.equal(isN6ModuleComplete(mod, progress), true)

  const ownerProg = { modules: { [mod.id]: progress } }
  const summary = computeN6ModulesSummary(ownerProg)
  assert.equal(summary.completedModules, 1)
  assert.equal(summary.totalModules, 8)
  assert.equal(summary.percent, 13)

  writeN6ModulesStore({ version: 1, byOwner: { 'N5-101': ownerProg } }, storage)
  assert.equal(readN6ModulesStore(storage).byOwner['N5-101'].modules[mod.id].evidenceFiles.length, 1)

  const text = formatN6ModulesSummaryText({ ownerLabel: 'N5-101', ownerProgress: ownerProg })
  assert.match(text, /N6 MODULES 2–5 STANDALONE PACK/i)
  assert.match(text, /Overall Completion: 1\/8 modules/)
  assert.match(text, /Wave 1 Progress: 1\/6 modules/)
  assert.doesNotMatch(text, /undefined/)
})

test('Cloud sync merge & cohort diagnostics aggregate multi-gate N5 progress, N6 Hub, and full compliance status', () => {
  const complianceG26 = COMPLIANCE_MATRIX.find((row) => row.id === 'cpn5-gates-02-06')
  const complianceN6 = COMPLIANCE_MATRIX.find((row) => row.id === 'cpn6-curriculum')
  assert.equal(complianceG26?.status, 'compliant')
  assert.equal(complianceN6?.status, 'compliant')

  const firstN6 = N6_MODULES[0]
  const completedMod0 = {
    quickCheckAnswers: Object.fromEntries(firstN6.quickCheck.map((q) => [q.id, q.correctIndex])),
    quickCheckResult: { correct: 3, total: 3, passed: true },
    evidenceNotes: 'Verified monthly PMT formulas and exact table lookup keys.',
    checklist: Object.fromEntries(firstN6.evidenceTask.checklist.map((c) => [c.id, true])),
    evidenceFiles: [],
  }

  const merged = mergeCloudSnapshotIntoStores(
    {
      gateStore: createInitialGateStore(),
      topicStores: { topic1: { version: 1, byOwner: {} } },
      officeStore: { version: 1, reports: [] },
      lecturerStore: createInitialLecturerStore(),
    },
    {
      gateSubmissions: {
        'N5-101': { submittedAt: 1000, result: { percent: 84, readinessBand: 'ready', readinessLabel: 'Gate Ready', recommendedLeaks: [] } },
      },
      gateRecordsByGate: {
        'N5-101': {
          'gate-01': { submittedAt: 1000, finalSubmission: { referenceId: 'N5G1-101-AAA' } },
          'gate-02': { submittedAt: 2000, finalSubmission: { referenceId: 'N5G2-101-BBB' } },
        },
      },
      topicSnapshots: {
        'N5-101': {
          n6Hub: {
            modules: {
              [firstN6.id]: completedMod0,
            },
          },
        },
      },
    }
  )

  const diag = buildCohortDiagnostics({
    gateStore: merged.gateStore,
    topicStores: merged.topicStores,
    officeStore: merged.officeStore,
    lecturerStore: merged.lecturerStore,
    studyStore: { learning: { cpn5: { marks: ['', '', ''] } } },
  })

  const n5101 = diag.learners.find((l) => l.studentCode === 'N5-101')
  assert.ok(n5101)
  assert.equal(n5101.gate.gatesCompletedCount, 2)
  assert.deepEqual(n5101.gate.completedGateIds, ['gate-01', 'gate-02'])
  assert.equal(n5101.n6Hub.completedModules, 1)
  assert.equal(n5101.n6Hub.percent, 13)
})
