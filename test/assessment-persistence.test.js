import test from 'node:test'
import assert from 'node:assert/strict'
import {commitAttemptRows} from '../src/store.js'
const run={id:'r',course:'cpn5',ids:['q']}
const state={attempts:[],n5Run:run,run:null}
const row={id:'q',course:'cpn5',earned:1,possible:2}
const save=(rows,s=state)=>commitAttemptRows(s,rows,'r','date')
test('valid run commits once',()=>{const next=save([row]);assert.equal(next.attempts.length,1);assert.equal(next.n5Run.recorded,true);assert.equal(save([row],next),next)})
test('reject foreign ownership and question identifiers',()=>{for(const patch of [{course:'cpn6'},{id:'other'}])assert.equal(save([{...row,...patch}]),state);assert.equal(save([row],{...state,n5Run:{...run,course:'cpn6'}}).attempts.length,0)})
test('reject invalid scores and incomplete or duplicate rows',()=>{for(const patch of [{earned:-1},{earned:3},{earned:0.5},{possible:0},{earned:NaN}])assert.equal(save([{...row,...patch}]),state);assert.equal(save([]),state);assert.equal(save([row,row]),state)})
