import test from 'node:test'
import assert from 'node:assert/strict'
import {makeHelp,FIRST,GAP} from './bare.mjs'
const names={jump:'Cross',all:'L2',options:'Options'},run=(h,s,q={})=>{let t=null;for(let k=0;k<Math.round(s*20);k++)t=h.step(.05,{device:'keys',n:names,...q});return t}
test('nobody in the air is told how to walk, on keys, a controller or glass',()=>{for(const device of ['keys','pad','touch']){const h=makeHelp();for(let k=0;k<30;k++)assert.doesNotMatch(run(h,1,{device,afoot:false})??'',/walk/)}})
test('the word waits for you: it is said once you stand',()=>{const h=makeHelp();run(h,FIRST+1,{afoot:false});assert.match(run(h,40),/walk|look/);const b=makeHelp();b.did(['look','powers','options']);assert.equal(run(b,20,{afoot:false}),null);assert.equal(run(b,GAP+1),'W A S D to walk')})
test('whoever does not say where they stand is told as before',()=>{assert.equal(run(makeHelp(),FIRST+1),'W A S D to walk')})
