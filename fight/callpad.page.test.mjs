// The arrow down on both controllers in the open world, on the real page. The long list of cases is in callpad.world.test.mjs, which draws nothing.
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {AT} from './padmap.mjs'
const fitted=['./twohands.mjs','./fakepage.mjs'].every(n=>existsSync(new URL(n,import.meta.url))),{visit}=fitted?await import('./twohands.mjs'):{},{down,cross}=AT
test('on either controller a short press calls for light, and kept down it is all your powers and no call',{skip:!fitted&&'it needs the page around it'},()=>visit('?open',p=>{
  p.hold(4,[cross]);p.hold(3);p.hold(4,[],[cross]);p.hold(6);const s=p.g.arena.s,S=s.climb,me=p.g.me;s.minds?.fill(false);assert.deepEqual([p.body(1),p.body(2)],[me,1-me])
  for(const who of [0,1]){const f=s.f[who?1-me:me],go=(n,b=[])=>{let calls=0;for(let k=0;k<n;k++){p.hold(1,...who?[[],b]:[b]);calls+=!!f.call}return calls}
    if(!who){assert.ok(S.atoms[me]<12);assert.equal(go(6,[down]),0);go(2);assert.ok(f.call,'the first one calls');go(3,[down]);go(2);assert.equal(f.call,null,'and sends it');assert.equal(go(50,[down]),0,'kept down: no call');assert.equal(S.atoms[me],12)}
    else{go(6,[down]);go(2);assert.ok(f.call,'and so does the second one')}}
},{wait:10}))
