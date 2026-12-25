// What came in with the controller room/rumble: each of the four is felt, by the right hands, for a short moment, and not at all by who asked for calm.
import test from 'node:test'
import assert from 'node:assert/strict'
import {feel,hardest,makeBuzz,LONGEST} from './buzz.mjs'
const pad=()=>{const said=[];return {said,vibrationActuator:{type:'dual-rumble',playEffect(kind,o){said.push({strong:o.strongMagnitude,weak:o.weakMagnitude,ms:o.duration});return Promise.resolve('complete')},reset(){said.push('rest');return Promise.resolve()}}}}
const w=q=>q.strong*1.5+q.weak,fast=(speed,more={})=>({type:'hit',by:0,to:1,energy:2.8e6,rush:speed*1.1,speed,...more})
const FOUR=[fast(500),{type:'ink',by:0,to:1,energy:0},{type:'brink',by:0,energy:4e7},{type:'loaded',by:0,energy:2e7},{type:'full',by:0},{type:'lap',by:0,n:1}]
test('all of them are felt, never longer than the longest there is, and never by somebody who has no part in it',()=>{for(const e of FOUR){const q=feel(e,0);assert.ok(q,e.type);for(const v of [q.strong,q.weak])assert.ok(v>=0&&v<=1);assert.ok(q.ms>=36&&q.ms<=LONGEST);assert.equal(feel(e,2),null,e.type)}for(const type of ['brink','loaded','full','lap'])assert.equal(feel({type,by:0,to:1,n:1},1),null,type+' is your own')})
test('a hit on arrival: the faster you come in the harder it is, and it stops the one who brings it too',()=>{
  let last=0;for(const v of [240,350,500]){const q=feel(fast(v),0);assert.ok(w(q)>last,`${v} m/s`);last=w(q)}
  const still={...fast(500)};delete still.rush;delete still.speed;assert.ok(feel(fast(500),0).strong>feel(still,0).strong*1.8);assert.ok(feel(fast(500),1).strong>feel(fast(500),0).strong)
  assert.ok(feel(fast(500,{type:'soak'}),1).strong<feel(fast(500),1).strong*.8,'a guard takes most of it');assert.ok(feel(fast(500,{type:'soak'}),1).strong>.4)
  assert.deepEqual(feel(fast(500),0,()=>1e6),feel({type:'hit',by:0,to:1,energy:1e6},0),'whoever weighs a blow better still has the last word')
})
test('the ink hit is two beats for both, and it is what you feel of everything in that step',()=>{
  const all=[{type:'burn',by:1,to:0,energy:5e7},{type:'win',by:1},{type:'ink',by:1,to:0}];assert.deepEqual(hardest(all,0),feel(all[2],0));assert.deepEqual(hardest([...all].reverse(),1,null,true),feel(all[2],1));assert.ok(feel(all[2],0).strong>feel(all[2],1).strong)
  assert.ok(feel({type:'ink',by:1,to:-1},0,null,true),'a line through a whole world names nobody, and between two both feel it')
  const b=makeBuzz(),g=pad();b.hear(all,0,g,0);b.hear([{type:'pelt',by:1,to:0}],0,g,180);b.hold(null,g,230);b.hold(null,g,400);assert.deepEqual(g.said.map(q=>q.ms),[150,150],'a stone in the pause does not take the second beat')
})
test('full is two short knocks, once around the world too, and the second time around one',()=>{
  const play=e=>{const b=makeBuzz(),g=pad();b.hear([e],0,g,0);for(let t=16;t<900;t+=16)b.hold(null,g,t);return g.said.filter(q=>q!=='rest').length}
  assert.equal(play({type:'brink',by:0}),2);assert.equal(play({type:'lap',by:0,n:1}),2);assert.equal(play({type:'lap',by:0,n:2}),1);assert.equal(play({type:'full',by:0}),1)
  const b=makeBuzz(),g=pad();for(let t=0;t<400;t+=16)b.hold(.5,g,t);const n=g.said.length;b.hear([{type:'brink',by:0}],0,g,400);for(let t=416;t<1000;t+=16)b.hold(.5,g,t);assert.ok(g.said.slice(n).some(q=>q.weak===.7));assert.ok(g.said.at(-1).weak<.4,'and the hum goes on after it')
})
test('calm, or off: not one of them',()=>{for(const b of [makeBuzz({calm:true}),makeBuzz({on:false})]){const g=pad();FOUR.forEach((e,i)=>{b.hear([e],0,g,i*1000);b.hold(null,g,i*1000+300)});assert.equal(g.said.length,0)}})
