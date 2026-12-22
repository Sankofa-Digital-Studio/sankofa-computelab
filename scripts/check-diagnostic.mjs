// Run against an isolated local preview build. The script has no hosted write target.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFile, mkdir } from 'node:fs/promises'
import { preview } from 'vite'
import { capabilities } from '../src/capabilities.js'

const require = createRequire(import.meta.url)
const {chromium} = require(process.env.COMPUTELAB_PLAYWRIGHT || 'playwright')
const server = await preview({preview:{host:'127.0.0.1', port:0}})
const base = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
const errors = []
const button = (page,name) => page.getByRole('button',{name,exact:true})
const hero = page => page.locator('.hero-actions .accent')
const read = page => page.evaluate(()=>JSON.parse(localStorage.getItem('sankofa-study-v1')))
async function widthCheck(page) {
  const widths = await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth])
  if(widths[0]>widths[1]) console.error('Overflowing elements',await page.evaluate(()=>
    [...document.querySelectorAll('body *')].filter(el=>el.getBoundingClientRect().right>innerWidth+0.5)
      .slice(0,15).map(el=>[el.tagName,el.className,el.getBoundingClientRect().right])))
  assert.ok(widths[0]<=widths[1], page.url() + ' overflow ' + widths.join(' > '))
}
async function snap(page, name) {
  await page.screenshot({path:'proof/'+name+'.png', animations:'disabled'})
}
let browser
async function open(width,height,course='cpn5') {
  const page=await browser.newPage({viewport:{width,height}})
  page.setDefaultTimeout(9500)
  page.on('pageerror',err=>errors.push(err.message))
  page.on('request',req=>{
    if(new URL(req.url()).pathname.startsWith('/api/') && req.method()!=='GET') errors.push('Unexpected preview write '+req.url())
  })
  await page.addInitScript(course=>{
    if (!localStorage.getItem('sankofa-course')) localStorage.setItem('sankofa-course',course)
  },course)
  await page.goto(base)
  await hero(page).waitFor()
  return page
}
async function diagnostic(page) {
  assert.equal(await hero(page).innerText().then(t=>t.trim().toLowerCase()),'start diagnostic')
  await hero(page).focus()
  await page.keyboard.press('Enter')
  await page.waitForURL('**/#learning/diagnose')
  await page.locator('fieldset.learning-question input').first().check()
  await page.goto(base+'#overview')
  await button(page,'Resume diagnostic').click()
  const questions=page.locator('fieldset.learning-question')
  await questions.first().waitFor()
  assert.equal(await questions.count(),12)
  assert.ok(await questions.first().locator('input').first().isChecked())
  for (let i=0;i<12;i++) {
    await questions.nth(i).locator('input').first().check()
    await questions.nth(i).locator('select').selectOption('likely')
  }
  assert.equal(await page.locator('article.learning-question').count(),0)
  await button(page,'Submit diagnosis and reveal reasoning').click()
  await page.locator('article.learning-question').first().waitFor()
  assert.equal(await page.locator('article.learning-question').count(),12)
  await page.reload()
  await button(page,'Start a new diagnosis').waitFor()
  await widthCheck(page)
}
async function quiz(page,course) {
  const slot=course==='cpn5'?'n5Run':'run'
  await page.goto(base+'#practice/quiz')
  await button(page,'Start timed quiz').click()
  const option=page.locator('.options input').first()
  await option.check()
  assert.ok(await page.locator('.run-top .timer').evaluate(el=>el.offsetHeight<=48 && el.scrollWidth<=el.clientWidth))
  const original=(await read(page))[slot]
  assert.equal(original.ids.length,6)
  assert.equal(original.course,course)
  assert.equal(await page.locator('.memo').count(),0)
  await page.goto(base+'#overview')
  await button(page,'Resume practice').click()
  await page.reload()
  await option.waitFor()
  assert.ok(await option.isChecked())
  assert.equal(await page.locator('.memo').count(),0)
  await widthCheck(page)
  await button(page,'Finish & submit').click()
  await button(page,'Back to practice').waitFor()
  assert.equal(await page.locator('.memo').count(),6)
  await page.reload()
  await button(page,'Back to practice').waitFor()
  assert.equal((await read(page)).attempts.filter(row=>row.course===course).length,6)
  await snap(page,course+'-marked')
  await page.goto(base+'#progress')
  await button(page,'Score history').click()
  assert.equal(await page.getByText('No scored attempts yet').count(),0)
  await widthCheck(page)
}
async function archive(page) {
  const original=await read(page)
  const invalid={...original.n5Run,recorded:false,finished:false,answers:{other:1},deadline:1}
  await page.evaluate(obj=>localStorage.setItem('sankofa-study-v1',JSON.stringify(obj)),{...original,n5Run:invalid})
  await page.goto(base+'#practice/quiz')
  await page.reload()
  await button(page,'Archive and start again').click()
  assert.equal(await page.locator('.memo').count(),0)
  await button(page,'Confirm archive and start fresh').click()
  await button(page,'Start timed quiz').click()
  await page.reload()
  await page.locator('.options input').first().waitFor()
  const recovered=await read(page)
  assert.notEqual(recovered.n5Run.id,invalid.id)
  assert.deepEqual(recovered.assessmentRecovery.at(-1).record,invalid)
  assert.deepEqual(recovered.attempts,original.attempts)
  assert.deepEqual(recovered.run,original.run)
  assert.equal(await page.locator('.memo').count(),0)
  await page.evaluate(()=>{
    const write=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){
      if(k==='sankofa-study-v1') throw new DOMException('Test quota','QuotaExceededError')
      return write.call(this,k,v)
    }
    window.restoreWrite=()=>{Storage.prototype.setItem=write}
  })
  await page.locator('.options input').first().check()
  await button(page,'Retry save').waitFor()
  assert.deepEqual((await read(page)).n5Run.answers,{})
  await widthCheck(page)
  await snap(page,'save-pending')
  await page.evaluate(()=>window.restoreWrite())
  await button(page,'Retry save').click()
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await page.context().setOffline(true)
  await page.reload()
  await page.locator('.options input').first().waitFor()
  assert.ok(await page.locator('.options input').first().isChecked())
  assert.deepEqual((await read(page)).assessmentRecovery.at(-1).record,invalid)
  await page.context().setOffline(false)
  await page.reload()
  await page.locator('.options input').first().waitFor()
  assert.equal((await read(page)).attempts.length,original.attempts.length)
}
async function evidence(page) {
  await page.goto(base+'#learning')
  await page.locator('input[type=file]').first().setInputFiles({
    name:'synthetic.txt',mimeType:'text/plain',buffer:Buffer.from('Sample work')
  })
  await button(page,'Download synthetic.txt').waitFor()
  await page.reload()
  async function download(label){
    const [item]=await Promise.all([page.waitForEvent('download'),button(page,label).click()])
    return readFile(await item.path(),'utf8')
  }
  assert.equal(await download('Download synthetic.txt'),'Sample work')
  assert.match(await download('Export my review'),/Course: CPN5/)
  await page.goto(base+'#feedback')
  await page.fill('input[name=title]','Sample course note')
  await page.fill('textarea[name=body]','Synthetic text')
  await button(page,'Save local note').click()
  await page.reload()
  await page.getByText('Sample course note',{exact:true}).waitFor()
  await page.evaluate(()=>{
    const ticket={id:'demo',studentCode:'local-learner',course:'cpn5',subject:'Review sample',status:'resolved',
      createdAt:new Date().toISOString(),replies:[{id:'reply',authorRole:'lecturer',body:'Try again',date:new Date().toISOString()}]}
    localStorage.setItem('sankofa-lecturer-ops-v1',JSON.stringify({issues:[ticket,{...ticket,id:'other',course:'cpn6',subject:'Other course'}]}))
  })
  await page.goto(base+'#overview')
  await button(page,'Review feedback').click()
  await page.locator('#reply-demo:focus').waitFor()
  assert.equal(await page.getByText('Other course').count(),0)
  await button(page,'Mark reply reviewed').click()
  await page.goto(base+'#overview')
  await button(page,'Start diagnostic').waitFor()
  await page.goto(base+'#notices')
  await page.evaluate(()=>Object.defineProperty(Notification,'requestPermission',{value:async()=>'denied'}))
  await button(page,'Test device notifications').click()
  await page.getByText('Notifications need browser permission.').waitFor()
}
try {
  await mkdir('proof',{recursive:true})
  browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})
  for (const [width,height] of [[320,568],[360,800],[390,844],[1280,800]]) {
    const page=await open(width,height)
    await widthCheck(page)
    await snap(page,'workspace-'+width)
    await page.locator('.capability-disclosure summary').focus()
    await page.keyboard.press('Enter')
    await page.locator('.capability-disclosure a').first().waitFor()
    await widthCheck(page)
    assert.equal(await page.locator('.capability-disclosure a').count(),6)
    for (const claim of capabilities) {
      const summary=page.locator('.capability-disclosure summary')
      if(!await page.locator('.capability-disclosure a').first().isVisible()) await summary.click()
      await page.locator('.capability-disclosure').getByRole('link',{name:claim.title,exact:true}).click()
      await page.waitForURL(base+'#'+claim.route)
      await page.waitForFunction(()=>document.querySelector('main h1')?.innerText !== 'Computer Practice workspace')
      await widthCheck(page)
      await page.goto(base+'#overview')
      await summary.waitFor()
    }
    await page.close()
    console.log('PASS keyboard, width and six destinations',width)
  }
  const denied=await browser.newPage({viewport:{width:320,height:568}})
  await denied.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Disabled','SecurityError')}}))
  await denied.goto(base)
  await button(denied,'Retry save').waitFor({timeout:6000})
  await button(denied,'Start diagnostic').click()
  await widthCheck(denied)
  await denied.close()
  console.log('PASS storage disabled at startup')
  const page=await open(360,800)
  for(const course of ['cpn5','cpn6']) {
    await page.goto(base+'#overview')
    await page.locator('.page-head select[aria-label="Active course"]').selectOption(course)
    await diagnostic(page)
    await quiz(page,course)
    console.log('PASS diagnostic, resume, memo, submission, score history',course)
  }
  await page.goto(base+'#overview')
  await page.locator('.page-head select[aria-label="Active course"]').selectOption('cpn5')
  await archive(page)
  console.log('PASS archive, failed write, retry, offline reload and reconnect')
  await page.close()
  const review=await open(390,844)
  await evidence(review)
  await review.goto(base+'#assignments')
  await review.locator('input[name=file]').setInputFiles({name:'demo.csv', mimeType:'text/csv',buffer:Buffer.from('name,count\nDemo,1')})
  await button(review,'Save & inspect submission').click()
  await review.locator('.history-row').getByText('demo.csv').waitFor()
  await review.reload()
  await review.locator('.history-row').getByText('demo.csv').waitFor()
  await review.evaluate(()=>localStorage.setItem('sankofa-n5-gate-v1',JSON.stringify({session:{studentCode:'another'}})))
  await review.reload()
  await review.getByRole('heading',{name:'Assignments',exact:true}).waitFor()
  assert.equal(await review.getByText('demo.csv').count(),0)
  assert.equal(await review.locator('.history-row button').count(),0)
  await review.goto(base+'#feedback')
  await button(review,'Save local note').waitFor()
  assert.equal(await review.getByText('Sample course note').count(),0)
  await review.close()
  console.log('PASS local assignment reload, file, report and note isolation after learner change')
  console.log('PASS attachment, review export, note, scoped reply and simulated notification denial')
  assert.deepEqual(errors,[])
} catch(err) {
  for(const ctx of browser?.contexts()||[]) for(const page of ctx.pages()) {
    console.error(page.url(),await page.locator('body').innerText({timeout:1000}).then(t=>t.slice(0,500)).catch(()=>''))
    await snap(page,'failure').catch(()=>{})
  }
  throw err
} finally {
  await browser?.close()
  await server.close()
}
