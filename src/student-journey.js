import { diagnosticResult, recommendedRepairs, repairComplete, proofComplete } from './learning-model.js'
import { diagnosticAction } from './diagnostic-action.js'

export function learnerTickets(issues, studentCode, course) {
  if (!studentCode || !Array.isArray(issues)) return []
  return issues.filter(i => i?.studentCode === studentCode && i.course === course && i.id)
}

export function unreadReply(ticket, state) {
  if (!Array.isArray(ticket.replies)) return null
  const reply = ticket.replies.findLast(r => r?.authorRole === 'lecturer' && r.id)
  const key = JSON.stringify([ticket.studentCode, ticket.course, ticket.id])
  return reply && state.reviewedReplies?.[key] !== reply.id ? {key, id:reply.id} : null
}

export function studentJourney(state, course, {issues, studentCode} = {}) {
  const data=state.learning?.[course]||{}
  const run=data.run||{}
  const result=run.submitted?diagnosticResult(course,run):null
  const weak=new Set(result?.weaknesses.map(([key])=>key)||[])
  const repairs=result?recommendedRepairs(course,run).filter(q=>weak.has(q.leak)):[]
  const completed=repairs.filter(q=>repairComplete(q,data.repairs?.[q.id])).length
  const proofs=Object.values(data.proofs||{}).filter(p=>p.completed&&proofComplete(p)).length
  const assessment=course==='cpn5'?state.n5Run:state.run
  const attempts=(state.attempts||[]).filter(row=>row.course===course)
  const steps=[
    {id:'diagnose',title:'Find your starting point',description:'Answer the diagnostic questions to identify skills that need attention.',route:'learning/diagnose',done:Boolean(result)},
    {id:'repair',title:'Correct weak skills',description:'Review the reasoning behind missed questions and record corrections.',route:'learning/repair',done:Boolean(result)&&completed===repairs.length},
    {id:'learn',title:'Learn and produce evidence',description:'Work through structured sessions and record practical evidence.',route:'learning/path',done:proofs>0},
    {id:'assess',title:'Test your skills',description:'Complete a timed assessment and review the result.',route:'practice/quiz',done:attempts.some(row=>row.kind==='Timed quiz'||row.kind==='Self-marked mock')}
  ]
  const ticket = learnerTickets(issues,studentCode,course).find(t => unreadReply(t,state))
  let next = steps.find(step => !step.done) || {
    title:'Review and strengthen your skills', description:'Use your score history to identify practice priorities.',
    route:'progress', action:'Review progress'
  }
  if (assessment && !assessment.recorded) {
    next = {
      title:'Continue your saved assessment', description:'Resume or recover your work in the assessment centre.',
      route:'practice/'+(assessment.kind==='mock'?'mocks':'quiz'), action:'Resume practice'
    }
  } else if (ticket) {
    next = {
      title:'Your lecturer has replied', description:'Read the reply and decide what to practise next.',
      route:'feedback/'+encodeURIComponent(ticket.id), action:'Review feedback'
    }
  } else if (next.id === 'diagnose') {
    const action = diagnosticAction(run)
    next = {...next, action, ...(action==='Resume diagnostic' && {
      title:'Continue your diagnostic', description:'Pick up from your answers and confidence ratings on this device.'
    })}
  } else if (next.id) {
    next = {...next, action: {repair:'Review corrections', learn:'Resume practice', assess:'Open assessment'}[next.id]}
  }
  return {next,steps,diagnostic:result?{correct:result.correct,total:result.total}:null,repairs:{completed,total:repairs.length},proofs,attempts:attempts.length}
}
