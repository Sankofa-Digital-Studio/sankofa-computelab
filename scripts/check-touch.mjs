// Browser simulation only. No accounts, real phones or remote writes.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { preview } from 'vite'
const require = createRequire(import.meta.url)
const { webkit, chromium } = require(process.env.COMPUTELAB_PLAYWRIGHT || 'playwright')
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const base = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
try {
  for (const [engine,width,height,course,slot] of [[chromium,360,800,'cpn5','n5Run'],[webkit,390,844,'cpn6','run']]) {
    const browser = await engine.launch(engine===chromium && process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {})
    try {
      const page = await browser.newPage({viewport:{width,height}, isMobile:true,hasTouch:true})
      page.setDefaultTimeout(12000)
      const errors=[]
      page.on('pageerror',err=>errors.push(err.message))
      const button = name => page.getByRole('button',{name,exact:true})
      const read = () => page.evaluate(()=>JSON.parse(localStorage.getItem('sankofa-study-v1')))
      const fit = async () => {
        const result = await page.evaluate(() => {
          const {scrollWidth, clientWidth} = document.documentElement
          const items = Array.from(document.querySelectorAll('body *'))
            .filter(el=>el.getBoundingClientRect().right>clientWidth || el.scrollWidth>el.clientWidth+1)
            .map(el=>[el.tagName,el.getAttribute('class'),Math.round(el.getBoundingClientRect().right),el.scrollWidth,el.clientWidth])
          return {scrollWidth,clientWidth,items:items.slice(0,25)}
        })
        if (result.scrollWidth>result.clientWidth) {
          await page.screenshot({path:'proof/overflow-'+engine.name()+'.png'})
          console.error('Touch overflow', JSON.stringify(result))
        }
        assert.ok(result.scrollWidth<=result.clientWidth)
      }
      await page.addInitScript(c=>localStorage.setItem('sankofa-course',c),course)
      await page.goto(base+'#practice/quiz')
      const shortcut = page.getByRole('combobox',{name:'Active course shortcut'})
      await shortcut.waitFor()
      const size = await shortcut.boundingBox()
      assert.ok(size && size.width>=44 && size.height>=44 && size.x+size.width<=width)
      assert.equal(await shortcut.inputValue(),course)
      await button('Start timed quiz').tap()
      const answer=page.locator('.options input').first()
      await answer.tap()
      await page.waitForFunction(s=>Object.keys(JSON.parse(localStorage.getItem('sankofa-study-v1'))[s].answers).length===1,slot)
      const snapshot=(await read())[slot]
      assert.equal(snapshot.course,course)
      assert.equal(await page.locator('.memo').count(),0)
      await fit()
      await page.reload()
      await answer.waitFor()
      assert.ok(await answer.isChecked())
      assert.deepEqual((await read())[slot].answers,snapshot.answers)
      assert.equal(await page.locator('.memo').count(),0)
      await button('Finish & submit').tap()
      await button('Back to practice').waitFor()
      assert.equal(await page.locator('.memo').count(),6)
      await fit()
      await page.reload()
      await button('Back to practice').waitFor()
      assert.equal((await read()).attempts.filter(a=>a.course===course).length,6)
      await page.screenshot({path:'proof/touch-'+engine.name()+'.png'})
      assert.deepEqual(errors,[])
      console.log('PASS simulated touch, resume, memo and single scoring',engine.name(),width,height,course)
    } finally {await browser.close()}
  }
} finally {await server.close()}
