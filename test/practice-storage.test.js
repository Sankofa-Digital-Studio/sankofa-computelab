import test from 'node:test'
import assert from 'node:assert/strict'
import { openPracticeStorage } from '../src/practice-storage.js'
import { key } from '../src/store.js'

const practice = { n5Run: { answers: { one: 0 } }, run: { answers: { two: 1 } } }
function fixture(raw = null) {
  const storage = {
    raw,
    getItem(k) { assert.equal(k, key); return this.raw },
    setItem(k, v) { assert.equal(k, key); this.raw = v }
  }
  return {storage, open: () => openPracticeStorage(() => storage)}
}
test('new and restored work uses the established key and preserves both slots', () => {
  const {open} = fixture()
  assert.equal(open().save(practice), 'saved')
  assert.deepEqual(open().state.n5Run, practice.n5Run)
  assert.deepEqual(open().state.run, practice.run)
})
test('quota failure keeps earlier work and retries the latest answers', () => {
  const {open,storage} = fixture('{}')
  const session = open()
  const write = storage.setItem
  storage.setItem = () => { throw Error('quota') }
  assert.equal(session.save({run:null}), 'failed')
  assert.equal(storage.raw, '{}')
  storage.setItem = write
  assert.equal(session.save(practice), 'saved')
  assert.equal(storage.raw, JSON.stringify(practice))
})
test('silent writes are detected and interrupted read-back is recoverable', () => {
  const {open,storage} = fixture()
  const session = open()
  storage.setItem = () => {}
  assert.equal(session.save(practice), 'failed')
  const read = storage.getItem
  storage.setItem = (_,v) => { storage.raw=v; storage.getItem=()=>{throw Error('read')} }
  assert.equal(session.save(practice), 'failed')
  storage.getItem = read
  assert.equal(session.save(practice), 'saved')
})
test('never overwrite a changed or damaged record', () => {
  for (const raw of ['[','[]','null','{"attempts":false}','{"assessmentRecovery":{}}']) {
    const {open,storage} = fixture(raw)
    assert.equal(open().save(practice), 'invalid')
    assert.equal(storage.raw, raw)
  }
  const {open,storage} = fixture()
  const stale = open()
  open().save(practice)
  assert.equal(stale.save({run:null}), 'conflict')
  assert.equal(storage.raw, JSON.stringify(practice))
})
test('storage denial at startup cannot silently replace a hidden previous record', () => {
  let storage
  const session=openPracticeStorage(()=>storage)
  assert.equal(session.status,'unavailable')
  storage=fixture('{}').storage
  assert.equal(session.save(practice),'conflict')
  assert.equal(storage.raw,'{}')
})
