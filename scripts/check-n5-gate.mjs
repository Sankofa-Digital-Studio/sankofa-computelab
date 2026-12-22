import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { preview } from 'vite'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.COMPUTELAB_PLAYWRIGHT || 'playwright')

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
let browser
try {
  browser = await chromium.launch(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {})

  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  page.setDefaultTimeout(8500)
  const pageErrors = []
  page.on('pageerror', (err) => { pageErrors.push(err.message); console.error('Gate rendering error', err.message) })

  await page.addInitScript(() => {
    localStorage.setItem('sankofa-course', 'cpn5')
  })

  const baseUrl = 'http://127.0.0.1:' + server.httpServer.address().port
  await page.goto(baseUrl)

  // 1. Navigate from N5 Overview CTA to #n5-gate
  await page.getByText('Explore course modules and intervention gates', {exact:true}).click()
  await page.getByRole('link', { name: /Open N5 Gates 01/i }).click()
  await page.waitForURL('**/#n5-gate')
  await page.locator('h1').filter({hasText:/Gate 01/}).waitFor()

  // 2. Auth: claim N5-101 and create private passphrase
  await page.getByRole('button', { name: /N5-101 · Lerato Mokoena/i }).click()
  await page.getByRole('button', { name: /Verify & Continue/i }).click()
  await page.locator('#n5g-new-passphrase').fill('Sankofa2026')
  await page.locator('#n5g-confirm-passphrase').fill('Sankofa2026')
  const blockGateWrites = async () => page.evaluate(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key,value) {
      if (key === 'sankofa-n5-gate-v1') throw new DOMException('Test quota','QuotaExceededError')
      return original.call(this,key,value)
    }
    window.restoreGateWrites = () => { Storage.prototype.setItem = original }
  })
  const restoreGateWrites = () => page.evaluate(() => window.restoreGateWrites())
  const gateSnapshot = () => page.evaluate(() => localStorage.getItem('sankofa-n5-gate-v1'))
  const beforePassphrase = await gateSnapshot()
  await blockGateWrites()
  const savePassphrase = page.getByRole('button', { name: /Save Passphrase & Lock Session/i })
  await savePassphrase.click()
  await page.getByText(/Passphrase save failed/).waitFor()
  assert.equal(await gateSnapshot(),beforePassphrase)
  await restoreGateWrites()
  await savePassphrase.click()

  // 3. Briefing -> Start Locked Gate
  await page.getByRole('heading', { name: /Ready to start N5 Gate 01/i }).waitFor()
  await page.getByText('What unlocks the next gate?').click()
  await page.getByText(/A lecturer hold/).waitFor()
  await page.getByRole('button', { name: /Start Locked Gate 01/i }).click()

  // 4. Locked Gate: answer all 12 questions (miss Q1 intentionally to trigger leak recovery)
  await page.getByText(/Locked Gate 01 in progress/i).waitFor()
  const cards = page.locator('article.n5g-question-card')
  await cards.first().waitFor()
  const count = await cards.count()
  assert.equal(count, 12)
  for (let i = 0; i < count; i += 1) {
    const optionIndex = 0 // Synthetic errors exercise the correction route
    await cards.nth(i).locator('input[type="radio"]').nth(optionIndex).check()
  }
  await page.getByRole('button', { name: /Lock & Submit Gate 01/i }).click()

  // 5. Diagnostics -> Begin Targeted Recovery
  await page.getByRole('heading', { name: /Net Marks/i }).waitFor()
  await page.getByRole('button', { name: /Begin Targeted Recovery/i }).click()

  // 6. Recovery: complete assigned drills + Week 1 Class 1 verification checks
  await page.getByRole('heading', { name: /Repair your diagnosed leaks/i }).waitFor()
  const drillCards = page.locator('.n5g-drill-card')
  const drillCount = await drillCards.count()
  assert.ok(drillCount >= 2, 'Expected at least 1 remediation drill card plus verification card')

  // All drill cards except the last one (which is Practical File & Output Proof)
  for (let i = 0; i < drillCount - 1; i += 1) {
    const card = drillCards.nth(i)
    await card.locator('textarea').first().fill('Use the Layout tab and exact command path before executing.')
    await card.getByRole('button', { name: /Reveal Criteria/i }).click()
    const checkboxes = card.locator('.n5g-checklist input[type="checkbox"]')
    const cbCount = await checkboxes.count()
    for (let c = 0; c < cbCount; c += 1) {
      await checkboxes.nth(c).check()
    }
    await card.locator('textarea').nth(1).fill('When target folder or orientation changes, verify command verb and Print Preview.')
  }

  const proofCard = drillCards.last()
  const proofBoxes = proofCard.locator('.n5g-checklist input[type="checkbox"]')
  for (let c = 0; c < (await proofBoxes.count()); c += 1) {
    await proofBoxes.nth(c).check()
  }
  await page
    .getByLabel(/Written verification summary/i)
    .fill('Identified Save As verb, saved Campus-Plan copy separately, reopened to verify output.')
  await page.getByRole('button', { name: /Continue to Verification Reassessment/i }).click()

  // 7. Reassessment -> Verify -> Final Submission
  await page.getByRole('heading', { name: /Confirm transfer on 3 fresh questions/i }).waitFor()
  const reCards = page.locator('article.n5g-question-card')
  assert.equal(await reCards.count(), 3)
  for (let i = 0; i < 3; i += 1) {
    await reCards.nth(i).locator('input[type="radio"]').first().check()
  }
  await page.getByRole('button', { name: /Verify Reassessment/i }).click()
  await page.getByRole('heading', { name: /Ready to seal N5 Gate 01/i }).waitFor()
  await page.getByRole('button', { name: /Submit N5 Gate 01/i }).click()

  // 8. Submitted Receipt + 390px mobile overflow check
  await page.getByRole('heading', { name: /N5 Gate 01 Submitted & Locked/i }).waitFor()
  const receiptText = await page.locator('.n5g-receipt-card').innerText()
  assert.match(receiptText, /N5G1-101-[A-F0-9]{8}/)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  assert.equal(overflow, false, 'Expected zero horizontal overflow at 390px viewport')

  // 9. Clear lock / Sign out -> Re-sign in with personal passphrase -> resumes Submitted state
  const beforeSignout = await gateSnapshot()
  await blockGateWrites()
  const signout = page.getByRole('button', { name: /Clear lock \/ Sign out/i })
  await signout.click()
  await page.getByText(/Sign-out failed/).waitFor()
  assert.equal(await gateSnapshot(),beforeSignout)
  await restoreGateWrites()
  await signout.click()
  console.log('PASS: failed passphrase and sign-out writes preserve the previous record and allow retry')
  await page.getByRole('heading', { name: /Sign in to N5 Gates 01/i }).waitFor()
  await page.getByRole('button', {name:/N5-101 · Lerato Mokoena/}).click()

  await page.locator('#n5g-secret').fill('Sankofa2026')
  await page.getByRole('button', { name: /Verify & Continue/i }).click()
  await page.getByRole('heading', { name: /N5 Gate 01 Submitted & Locked/i }).waitFor()

  // 10. Verify 100% score bypasses Targeted Recovery & Reassessment (using N5-102)
  await page.getByRole('button', { name: /Clear lock \/ Sign out/i }).click()
  await page.getByRole('button', { name: /N5-102 · Thabo Ndlovu/i }).click()
  await page.getByRole('button', { name: /Verify & Continue/i }).click()
  await page.locator('#n5g-new-passphrase').fill('Sankofa2026')
  await page.locator('#n5g-confirm-passphrase').fill('Sankofa2026')
  await page.getByRole('button', { name: /Save Passphrase & Lock Session/i }).click()
  await page.getByRole('button', { name: /Start Locked Gate 01/i }).click()

  const cards100 = page.locator('article.n5g-question-card')
  // In GATE_QUESTIONS: Q1 is index 1, Q3 is index 1, all others are index 0
  for (let i = 0; i < 12; i += 1) {
    const pick = i === 0 || i === 2 ? 1 : 0
    await cards100.nth(i).locator('input[type="radio"]').nth(pick).check()
  }
  await page.getByRole('button', { name: /Lock & Submit Gate 01/i }).click()
  await page.getByText(/100% Mastery — Zero skill leaks detected/i).waitFor()
  await page.getByRole('button', { name: /Proceed to Final Submission/i }).click()
  await page.getByText('You answered all 12 Gate 01 items correctly', {exact:false}).waitFor()
  assert.equal(await page.locator('#n5g-recovery-heading, #n5g-reassess-heading').count(), 0)
  await page.getByRole('heading', { name: /Ready to seal N5 Gate 01/i }).waitFor()
  await page.getByRole('button', { name: /Submit N5 Gate 01/i }).click()
  await page.getByRole('heading', { name: /N5 Gate 01 Submitted & Locked/i }).waitFor()
  const receipt100 = await page.locator('.n5g-receipt-card').innerText()
  assert.match(receipt100, /Exempt \(100% Gate score\)/)

  await page.getByRole('button', {name:'Start fresh practice cycle'}).click()
  await page.getByRole('button', {name:'Confirm Fresh Cycle'}).click()
  await page.getByRole('heading', {name:/Ready to start N5 Gate 01/i}).waitFor()
  await page.reload()
  await page.getByRole('heading', {name:/Ready to start N5 Gate 01/i}).waitFor()
  const preserved = await page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('sankofa-n5-gate-v1'))
    return [s.gateCycleArchive.at(-1).record.finalSubmission.recoveryExempt,
      Boolean(s.recordsByStudent['N5-101'].finalSubmission),Boolean(s.recordsByStudent['N5-102'].finalSubmission)]
  })
  assert.deepEqual(preserved,[true,true,false])
  assert.deepEqual(pageErrors, [], 'Expected zero uncaught page errors')
  console.log('PASS: Full N5 Gate 01 (<100% recovery + 100% direct bypass) verified at 390x844')
} finally {
  await browser?.close()
  await server.close()
}
