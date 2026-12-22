import test from 'node:test'
import assert from 'node:assert/strict'
import { createApiRouter } from '../api/index.js'
import { execFileSync } from 'node:child_process'

test('preview is local-only before parsing any learner data or invoking a repository', async () => {
  const repo=new Proxy({}, {get(){throw Error('Must not access shared records')}})
  const request=createApiRouter({repo,localPreview:true})
  const health=await request(new Request('https://practice.invalid/api/health'))
  assert.deepEqual(await health.json(),{ok:true,mode:'local-practice',sharedRecords:false})
  for (const path of ['cohort/sync','cohort/snapshot','student/action','lecturer/action',
    'lecturer/auth','artifacts/upload','artifacts/download','artifacts/regrade']) {
    for (const method of ['GET','POST']) {
      const result=await request(new Request('https://practice.invalid/api/'+path,{method}))
      assert.equal(result.status,403,path)
      assert.equal(result.headers.get('Cache-Control'),'no-store')
    }
  }
})
test('separate Python evaluator rejects preview uploads before reading any bytes',()=>{
  execFileSync('python',['-c',`from api.py_grade import handler
class Sample:
    def _send_json(self, status, body):
        self.status = status
sample=Sample()
handler.do_POST(sample)
assert sample.status == 403`], {env:{...process.env,VERCEL_ENV:'preview'}})
})
