import test from 'node:test'
import assert from 'node:assert/strict'
import {feel,hardest,hum,level,makeBuzz,canShake,LONGEST} from './buzz.mjs'
const pad=(more={})=>{const said=[];return {said,vibrationActuator:{type:'dual-rumble',playEffect(kind,o){said.push({kind,...o});return Promise.resolve('complete')},reset(){said.push('rest');return Promise.resolve()},...more}}}
test('a heavier blow shakes harder and longer, and nothing is ever long or more than all there is',()=>{
  let last=0;for(const J of [3e5,1e6,3e6,7e6,1.4e7,3.4e7,5.1e7]){const q=feel({type:'hit',by:1,to:0,energy:J},0);assert.ok(q.strong>last,J+' '+q.strong);last=q.strong;assert.ok(q.ms<=LONGEST&&q.ms>=36)}
  for(const J of [1e9,1e12,Infinity,NaN,-5,undefined]){const q=feel({type:'burn',by:1,to:0,energy:J},0);if(q)for(const v of [q.strong,q.weak])assert.ok(v>=0&&v<=1)}
  assert.equal(level(1e3),0);assert.equal(level(5e7),1)
})
test('what hits you is felt more than what you hit with, and other people\'s blows not at all',()=>{
  const e={type:'hit',by:1,to:0,energy:5e6},got=feel(e,0),gave=feel(e,1);assert.ok(got.strong>gave.strong*1.3);assert.equal(feel(e,2),null);assert.equal(feel(e,-1),null);assert.equal(feel({type:'crumble'},0),null);assert.equal(feel(null,0),null);assert.equal(feel({type:'hit',by:1,to:0,energy:1000},0),null,'a blow with nothing in it')
})
test('weight goes to the heavy motor, spray and a blade on a blade to the light one',()=>{
  for(const J of [1e6,5e6,2e7]){const v=Math.sqrt(2*J/400),hit=feel({type:'hit',by:1,to:0,energy:J},0),wall=feel({type:'crash',by:0,speed:v},0);assert.ok(hit.strong>hit.weak&&wall.strong>wall.weak,'thud '+J);for(const q of [feel({type:'splash',by:0,speed:v},0),feel({type:'clash',by:1,to:0,energy:J},0),feel({type:'beam',by:0,to:1,energy:J},0)])assert.ok(q.weak>q.strong*1.5,'light '+J)}
  const small=feel({type:'slam',by:1,to:0,speed:60,mass:900},0),big=feel({type:'slam',by:1,to:0,speed:60,mass:9000},0);assert.ok(big.strong>small.strong&&big.ms>small.ms,'the same speed, ten times as heavy')
})
test('between two the fight names only who struck, and whoever was struck still feels it more',()=>{
  const e={type:'hit',by:1,energy:5e6};assert.equal(feel(e,0),null,'among many, a blow without a name is nobody\'s');assert.ok(feel(e,0,null,true).strong>feel(e,1,null,true).strong*1.3);assert.equal(feel({type:'crash',by:1,speed:200},0,null,true),null,'their wall is theirs');assert.equal(feel({type:'saber-back',by:1},0,null,true),null);assert.equal(feel({type:'hit',by:-1,energy:5e6},0,null,true),null)
})
test('another block may say what a blow really weighed, and one that breaks or says nothing changes nothing',()=>{
  const e={type:'hit',by:1,to:0,energy:1e6},own=feel(e,0);assert.ok(feel(e,0,()=>3e7).strong>own.strong);assert.equal(feel(e,0,()=>0),null);for(const w of [()=>null,()=>NaN,()=>undefined,()=>{throw Error('no')}])assert.deepEqual(feel(e,0,w),own)
})
test('of many things at once you feel the hardest',()=>{const q=hardest([{type:'pelt',to:0,by:1},{type:'burn',by:1,to:0,energy:3.4e7},{type:'grab',by:0,to:1}],0);assert.ok(q.strong>.7);assert.equal(hardest([],0),null);assert.equal(hardest(undefined,0),null)})
test('the hum rises for as long as light is held',()=>{let a=-1;for(let g=0;g<=1;g+=.1){const q=hum(g),w=q.strong+q.weak;assert.ok(w>a);a=w;assert.ok(q.strong<.3,'a hum, not a blow')}assert.deepEqual(hum(NaN),hum(0));assert.deepEqual(hum(9),hum(1))})
test('a softer blow does not cut a harder one short, and the hum steps aside for it',()=>{
  const b=makeBuzz(),g=pad(),big=[{type:'burn',by:1,to:0,energy:3e7}],small=[{type:'pelt',by:1,to:0}];assert.ok(b.hear(big,0,g,0));assert.equal(b.hear(small,0,g,20),null);assert.equal(b.hold(.5,g,40),null);assert.ok(b.hold(.5,g,400));assert.equal(b.hold(.5,g,430),null,'one breath at a time');assert.ok(b.hold(.6,g,510));assert.ok(b.hear(small,0,g,520));assert.equal(g.said.length,4)
})
test('letting go ends the hum',()=>{const b=makeBuzz(),g=pad();b.hold(.4,g,0);b.hold(null,g,20);assert.equal(g.said.at(-1),'rest');b.hold(null,g,40);assert.equal(g.said.length,2)})
test('off is off, less motion is off, and neither can be talked round',()=>{
  const e=[{type:'burn',by:1,to:0,energy:3e7}];for(const b of [makeBuzz({calm:true}),makeBuzz({on:false})]){const g=pad();b.hear(e,0,g,0);b.hold(1,g,1000);assert.equal(g.said.length,0)}
  const c=makeBuzz({calm:true});assert.equal(c.set(true),false);const b=makeBuzz(),g=pad();b.set(false,g);b.hear(e,0,g,0);assert.deepEqual(g.said,['rest']);assert.equal(b.set(true,g),true);assert.ok(b.hear(e,0,g,9))
})
test('a controller without motors, or one that refuses, stops nothing',async()=>{
  const e=[{type:'burn',by:1,to:0,energy:3e7}],b=makeBuzz();for(const g of [null,{},{vibrationActuator:null},{vibrationActuator:{}},pad({effects:['trigger-rumble']})]){assert.equal(canShake(g),false);assert.equal(b.hear(e,0,g,0),null);assert.equal(b.knock(g),false)}
  const no=pad({playEffect(){throw Error('no')}}),not=pad({playEffect:()=>Promise.reject(Error('no'))});b.hear(e,0,no,0);b.hear(e,0,not,900);await new Promise(r=>setTimeout(r));assert.equal(b.failed,2)
})
