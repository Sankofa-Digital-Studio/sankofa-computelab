import { openSnapshot } from './practice-storage.js'
import { GATE_STORAGE_KEY, createInitialGateStore, getActiveStudentRecord, readGateStore, updateActiveStudentRecord } from './n5-gate-engine.js'

export function openGateStorage(getStorage = () => globalThis.localStorage) {
  return openSnapshot(GATE_STORAGE_KEY,createInitialGateStore(),getStorage,parsed=>{
    for (const key of ['recordsByGate','recordsByStudent','credentialsByStudent']) {
      if (key in parsed && (!parsed[key] || typeof parsed[key] !== 'object' || Array.isArray(parsed[key]))) throw Error('Damaged gate records')
    }
    if ('gateCycleArchive' in parsed && !Array.isArray(parsed.gateCycleArchive)) throw Error('Invalid archive')
    return {...parsed,...readGateStore({getItem:()=>JSON.stringify(parsed)})}
  })
}

export function archiveGateCycle(store,gateId,blank) {
  const record = getActiveStudentRecord(store,gateId)
  if (!record?.finalSubmission || !store.session?.studentCode || !blank) return store
  const entry = {gateId,studentCode:store.session.studentCode,record,archivedAt:new Date().toISOString()}
  return {
    ...updateActiveStudentRecord(store,()=>blank,gateId),
    gateCycleArchive:[...(store.gateCycleArchive || []),entry]
  }
}
