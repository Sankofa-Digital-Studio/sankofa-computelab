import { diagnosticResult, recommendedRepairs, repairComplete, proofComplete } from './learning-model.js'
export function studentJourney(state, course) {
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
  const next=assessment&&!assessment.recorded?{title:'Continue your saved assessment',description:'Open the assessment centre to resume or recover your work.',route:'practice/'+(assessment.kind==='mock'?'mocks':'quiz')}:steps.find(s=>!s.done)||{title:'Review and strengthen your skills',description:'Use your score history to identify further practice priorities.',route:'progress'}
  return {next,steps,diagnostic:result?{correct:result.correct,total:result.total}:null,repairs:{completed,total:repairs.length},proofs,attempts:attempts.length}
}
