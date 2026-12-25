import test from 'node:test'
import assert from 'node:assert/strict'
import {MARKS,BEAT,LOOKS,stepOf,lookAt,makeSteps} from './charge.steps.mjs'
test('four steps at a quarter, half, three quarters and full',()=>{assert.deepEqual([0,.24,.25,.49,.5,.74,.75,.97,.985,1].map(x=>stepOf(x)),[0,0,1,1,2,2,3,3,4,4])})
test('light that trembles at a mark does not make the step flicker',()=>{const s=makeSteps();let last=s.at(0,.26,.016).step,turns=0;for(let i=0;i<400;i++){const n=s.at(0,.25+.02*(i%2?1:-1),.016).step;if(n!==last)turns++;last=n}assert.equal(turns,0);assert.equal(s.at(0,.2,.016).step,0)})
test('a step up is one beat, and a step down is none',()=>{const s=makeSteps();s.at(0,.1,.016);let beats=0,was=0;for(let i=0;i<=1000;i++){const b=s.at(0,i/1000,.016).beat;if(b>was)beats++;was=b}assert.equal(beats,4);for(let i=0;i<Math.ceil(BEAT/.016)+1;i++)s.at(0,1,.016);assert.equal(s.at(0,1,.016).beat,0);assert.equal(s.at(0,.1,.016).beat,0)})
test('nobody is met in the middle of a beat',()=>{const s=makeSteps(),m=s.at(3,1,.016);assert.equal(m.level,4);assert.equal(m.beat,0)})
test('each step reaches at least half as far again as the one before, and never less of anything',()=>{for(let k=1;k<5;k++){assert.ok(LOOKS[k].tongue>=LOOKS[k-1].tongue*1.5);for(const n of ['skin','core','threads','ring','stones','dark'])assert.ok(LOOKS[k][n]>LOOKS[k-1][n],n)}})
test('between two steps it is between their looks',()=>{for(let l=0;l<4;l+=.1){const a=lookAt(l),b=lookAt(l+.1);assert.ok(b.tongue>=a.tongue)}assert.deepEqual(lookAt(9),{...LOOKS[4]});assert.deepEqual(lookAt(-1),{...LOOKS[0]})})
test('the same light gives the same steps',()=>{const run=()=>{const s=makeSteps(),out=[];for(let i=0;i<300;i++){const m=s.at(0,Math.abs(Math.sin(i*.07)),.016);out.push(m.step,m.level,m.beat)}return out};assert.deepEqual(run(),run())})
test('a new body has its own memory, and it can be let go',()=>{const s=makeSteps();s.at(0,1,.1);s.at(1,0,.1);assert.equal(s.size,2);s.drop(0);assert.equal(s.size,1);assert.equal(MARKS.length,4)})
