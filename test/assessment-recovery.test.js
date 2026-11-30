import test from 'node:test'
import assert from 'node:assert/strict'
import {validateAssessment,archiveAssessment} from '../src/assessment-recovery.js'
const quiz=[{id:'q5',course:'cpn5'},{id:'q6',course:'cpn6'}]
const bank=[{id:'m5',course:'cpn5'}]
const run={id:'run1',course:'cpn5',kind:'quiz',ids:['q5'],answers:{q5:0},deadline:100}
const valid=r=>validateAssessment(r,'cpn5',quiz,bank)
test('valid assessment resumes including expired assessment',()=>assert.equal(valid(run),true))
test('reject wrong qualification and missing ownership',()=>{assert.equal(valid({...run,course:'cpn6'}),false);assert.equal(valid({...run,course:undefined}),false)})
test('reject duplicate, unknown, cross-course and wrong-kind questions',()=>{for(const ids of [['q5','q5'],['missing'],['q6'],['m5'],[]])assert.equal(valid({...run,ids}),false)})
test('reject malformed saved assessment',()=>{for(const patch of [{answers:null},{answers:[]},{deadline:NaN},{kind:'other'},{id:''}])assert.equal(valid({...run,...patch}),false)})
test('archive retains original record and isolates qualification slots',()=>{const other={id:'other'};const state={n5Run:run,run:other,assessmentRecovery:[{record:other}]};const next=archiveAssessment(state,'cpn5',run,'date');assert.equal(next.n5Run,null);assert.equal(next.run,other);assert.deepEqual(next.assessmentRecovery,[{record:other},{slot:'n5Run',record:run,archivedAt:'date'}]);assert.equal(state.n5Run,run)})
test('archive refuses stale state and duplicate archive',()=>{const state={n5Run:run};assert.equal(archiveAssessment(state,'cpn5',{...run},'date'),state);const next=archiveAssessment(state,'cpn5',run,'date');assert.equal(archiveAssessment(next,'cpn5',run,'date'),next)})
