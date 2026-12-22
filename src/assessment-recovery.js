export function validateAssessment(run,course,quiz,bank) {
  if (!run || !['cpn5','cpn6'].includes(course) || run.course!==course || !['quiz','mock'].includes(run.kind) || typeof run.id!=='string' || !run.id || !Array.isArray(run.ids) || !run.ids.length || new Set(run.ids).size!==run.ids.length || !run.answers || typeof run.answers!=='object' || Array.isArray(run.answers) || !Number.isFinite(run.deadline)) return false
  const allowed=run.kind==='quiz'?quiz:bank
  if (run.kind === 'quiz' && run.ids.length !== quiz.filter(row=>row.course===course).length) return false
  if (!run.ids.every(id=>allowed.some(row=>row.id===id&&row.course===course))) return false
  if (['recorded','finished'].some(key => key in run && typeof run[key] !== 'boolean')) return false
  if (run.recorded && !run.finished) return false
  return Object.entries(run.answers).every(([id,answer]) => {
    if (!run.ids.includes(id)) return false
    if (run.kind === 'mock') return typeof answer === 'string'
    const item = allowed.find(row => row.id === id && row.course === course)
    return Number.isInteger(answer) && answer >= 0 && (!item.options || answer < item.options.length)
  })
}
export function archiveAssessment(state,course,expected,archivedAt) {
  if (!['cpn5','cpn6'].includes(course)||!expected) return state
  const slot=course==='cpn5'?'n5Run':'run'
  if(state.assessmentRecovery !== undefined && !Array.isArray(state.assessmentRecovery)) return state
  if(state[slot]!==expected) return state
  return {...state,[slot]:null,assessmentRecovery:[...(Array.isArray(state.assessmentRecovery)?state.assessmentRecovery:[]),{slot,record:expected,archivedAt}]}
}
