import test from 'node:test'
import assert from 'node:assert/strict'
import {studentJourney} from '../src/student-journey.js'
import {diagnostics} from '../src/learning-model.js'
const perfect=course=>({submitted:true,answers:Object.fromEntries(diagnostics.filter(q=>q.course===course).map(q=>[q.id,q.correct]))})
test('new learner starts diagnostic without invented performance',()=>{const j=studentJourney({},'cpn5');assert.equal(j.next.route,'learning/diagnose');assert.equal(j.diagnostic,null);assert.equal(j.proofs,0)})
test('qualification records remain isolated',()=>{const j=studentJourney({learning:{cpn6:{run:perfect('cpn6')}},attempts:[{course:'cpn6'}]},'cpn5');assert.equal(j.diagnostic,null);assert.equal(j.attempts,0)})
test('perfect diagnosis bypasses mandatory repairs',()=>{const j=studentJourney({learning:{cpn5:{run:perfect('cpn5')}}},'cpn5');assert.equal(j.repairs.total,0);assert.equal(j.next.route,'learning/path')})
test('unfinished assessment takes priority in its qualification',()=>{const s={n5Run:{kind:'mock'}};assert.equal(studentJourney(s,'cpn5').next.route,'practice/mocks');assert.equal(studentJourney(s,'cpn6').next.route,'learning/diagnose')})
test('recorded practical evidence is not confused with diagnostic or assessment results',()=>{const j=studentJourney({learning:{cpn5:{run:perfect('cpn5'),proofs:{a:{completed:true,plan:'p',evidence:'e',correction:'c'},b:{completed:true}}}}},'cpn5');assert.equal(j.proofs,1);assert.equal(j.next.route,'practice/quiz')})

test('one primary action follows the current course and actual answer state',()=>{
  const state={learning:{cpn5:{run:{answers:{q:0}}}}}
  assert.equal(studentJourney(state,'cpn6').next.action,'Start diagnostic')
  assert.equal(studentJourney(state,'cpn5').next.action,'Resume diagnostic')
  assert.equal(studentJourney({...state,n5Run:{kind:'quiz'}},'cpn5').next.action,'Resume practice')
})
test('only the current learner and course can review a reply and a new reply reopens it',()=>{
  const issue={id:'a',studentCode:'demo',course:'cpn5',replies:[{id:'r',authorRole:'lecturer'}]}
  const opts={studentCode:'demo',issues:[issue]}
  const next=(s={},o=opts)=>studentJourney(s,'cpn5',o).next
  assert.equal(next().route,'feedback/a')
  assert.equal(next().action,'Review feedback')
  assert.equal(next({n5Run:{kind:'mock'}}).route,'practice/mocks')
  assert.equal(next({},{...opts,studentCode:'other'}).action,'Start diagnostic')
  assert.equal(studentJourney({},'cpn6',opts).next.action,'Start diagnostic')
  const read={reviewedReplies:{[JSON.stringify(['demo','cpn5','a'])]:'r'}}
  assert.equal(next(read).action,'Start diagnostic')
  issue.replies.push({id:'s',authorRole:'student'})
  assert.equal(next(read).action,'Start diagnostic')
  issue.replies.push({id:'t',authorRole:'lecturer'})
  assert.equal(next(read).action,'Review feedback')
})
