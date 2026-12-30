import assert from 'node:assert/strict'
import test from 'node:test'
import { openGateStorage,archiveGateCycle } from '../src/gate-storage.js'
import { initialStudentRecord } from '../src/n5-gate-engine.js'

const record={finalSubmission:{referenceId:'demo'},answers:{q:1}}
const original={session:{studentCode:'sample'}, recordsByStudent:{sample:record,other:record}}
function fixture(data) {
  let raw=JSON.stringify(data)
  const storage={getItem:()=>raw,setItem:(_,v)=>{raw=v}}
  return {storage,open:()=>openGateStorage(()=>storage)}
}
test('fresh cycle saves both archive and blank in one write and preserves the other learner',()=>{
  const {open}=fixture(original)
  const session=open()
  const next=archiveGateCycle(session.state,'gate-01',initialStudentRecord())
  assert.equal(session.save(next),'saved')
  const restored=open().state
  assert.deepEqual(restored.gateCycleArchive[0].record,record)
  assert.deepEqual(restored.recordsByStudent.other,record)
  assert.equal(restored.recordsByStudent.sample.finalSubmission,null)
  assert.equal(archiveGateCycle(restored,'gate-01',initialStudentRecord()),restored)
})
test('unconfirmed resets leave the stored receipt untouched',()=>{
  const {storage,open}=fixture(original)
  const session=open()
  storage.setItem=()=>{}
  assert.equal(session.save(archiveGateCycle(session.state,'gate-01',initialStudentRecord())),'failed')
  assert.deepEqual(open().state.recordsByStudent.sample,record)
  for(const damaged of [{gateCycleArchive:'broken'},{recordsByStudent:null}]) {
    const {storage,open}=fixture(damaged)
    assert.equal(open().save({}),'invalid')
    assert.deepEqual(JSON.parse(storage.getItem()),damaged)
  }
})
