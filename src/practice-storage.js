import { initial as defaults, key as practiceKey } from './store.js'

// Keep the last confirmed snapshot separate from edits in memory. Never replace
// an unreadable record or another tab's changes just because this tab was open.
export function openPracticeStorage(getStorage = () => globalThis.localStorage) {
  return openSnapshot(practiceKey, defaults, getStorage, parsed => {
    if (parsed.assessmentRecovery !== undefined && !Array.isArray(parsed.assessmentRecovery)) {
      throw new Error('Invalid archive')
    }
    return {...defaults, ...parsed}
  })
}

export function openSnapshot(key, initial, getStorage, restore) {
  let baseline, pending
  let state = initial
  let status = 'ready'
  try {
    baseline = getStorage().getItem(key)
    if (baseline !== null) {
      const parsed = JSON.parse(baseline)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) ||
          Object.entries(initial).some(([name, value]) =>
            Array.isArray(value) && name in parsed && !Array.isArray(parsed[name]))) {
        throw new Error('Invalid practice record')
      }
      state = restore(parsed)
    }
  } catch {
    status = baseline === undefined ? 'unavailable' : 'invalid'
  }
  function save(next) {
    if (status === 'invalid') return status
    try {
      const storage = getStorage()
      const raw = storage.getItem(key)
      if (baseline === undefined && raw === null) baseline = null
      if (raw !== baseline && raw !== pending) return 'conflict'
      const encoded = JSON.stringify(next)
      if (raw !== encoded) {
        storage.setItem(key, encoded)
        pending = encoded
        if (storage.getItem(key) !== encoded) return 'failed'
      }
      baseline = encoded
      pending = undefined
      return 'saved'
    } catch {
      return 'failed'
    }
  }
  return { state, status, save }
}
