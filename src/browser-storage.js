// In a restricted profile, reading the storage property itself can throw.
export function browserStorage() {
  try { return globalThis.localStorage } catch { return null }
}
