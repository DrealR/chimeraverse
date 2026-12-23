// The closer picture comes after the first one is up, and only when this machine can hold it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeCloser,asked} from './closer.mjs'
import {work} from './keep-up.mjs'
const card=(can=true)=>({getExtension:k=>k==='EXT_color_buffer_float'?can?{}:null:{}})
// The first picture, and a pretend closer one that is whole after `after` looks.
const first=(can=true)=>({gl:card(can),scale:1,setScale(s){this.scale=s}})
function part({after=0,fails=false}={}){const made=[];return {made,TOP:7,makePuppet:()=>'closer puppet',makeView(canvas,o){const v={canvas,o,old:o.over,gl:o.over.gl,scale:1,look:null,looks:0,rain:0,failed:'',moving:false,seen:null,get closer(){return !fails&&this.looks>=after},setLook(k){this.look=k},setScale(s){this.scale=s},setRain(mm){this.rain=mm},watch(f){this.seen=f},finish(){this.looks=after;return true}};made.push(v);return v}}}
const set=(more={})=>{const worn=[],p=more.part??part(more.like),near=makeCloser({canvas:'sky',dress:(v,puppet)=>worn.push([v,puppet]),fight:()=>'the fight',load:async()=>p,...more});return {near,worn,p}}
// each: how long a frame takes, a number of seconds or worked out from what is drawn, as on a real machine.
const run=(near,n,each=1/60)=>{for(let i=0;i<n;i++){const v=near.view;if('looks' in v)v.looks++;near.step(typeof each==='number'?each:each(near.at))}}

test('the address may ask for a rung, for rain and for the dial, and nonsense asks for nothing',()=>{
  assert.deepEqual(asked(''),{rung:null,rain:false,dial:false});assert.deepEqual(asked('?rung=3.5&rain'),{rung:3.5,rain:true,dial:false});assert.deepEqual(asked('?dial'),{rung:null,rain:false,dial:true})
  for(const bad of ['?rung=','?rung=x','?rung=-1','?rung=NaN','?rung=Infinity'])assert.equal(asked(bad).rung,null,bad)
})
test('it is laid over the first picture without waking, then shown once it is whole',async()=>{
  const f=first(),{near,worn,p}=set({like:{after:3}});assert.equal(await near.meet(f),true)
  assert.equal(worn.length,1);const [v,puppet]=worn[0];assert.equal(v.old,f);assert.equal(puppet,p.makePuppet);assert.equal(v.seen(),'the fight');assert.equal(v.look,0,'nothing of it is shown yet')
  run(near,2);assert.equal(v.look,0);run(near,1);assert.equal(v.look,2,'a wide screen starts at the richest look');assert.equal(near.at.look,2)
})
test('a phone is given the closer picture in the same light, with fewer dots',async()=>{
  const {near,worn}=set({phone:true});await near.meet(first());run(near,4000);assert.equal(worn[0][0].look,2);assert.equal(worn[0][0].scale,.8)
})
test('a card without float pictures, somebody saving data and a missing file all keep the first picture',async()=>{
  let loads=0;const load=async()=>{loads++;return part()}
  for(const more of [{can:false,load},{saving:true,load},{load:async()=>{throw new Error('404')}},{load:async()=>({...part(),makeView(){throw new Error('this card said no')}})}]){
    const f=first(more.can),{near,worn}=set(more);assert.equal(await near.meet(f),false);assert.equal(worn.length,0);assert.equal(near.view,f);run(near,100);assert.equal(near.at.look,0)}
  assert.equal(loads,0,'nothing is fetched that could not be shown')
})
test('the first picture still gives up dots when it falls behind, and gets them back',async()=>{
  const f=first(false),{near}=set();await near.meet(f);run(near,600,at=>.035*at.scale**2);assert.ok(f.scale<1);assert.equal(near.at.look,0);run(near,1200,1/60);assert.equal(f.scale,1)
})
test('a closer picture that falls behind gives up dots, then looks, in the order of keep-up',async()=>{
  const {near,worn}=set();await near.meet(first());const v=worn[0][0];run(near,1);assert.equal(v.look,2);const seen=new Set();for(let i=0;i<600;i++){run(near,1,at=>.0003*work(at));seen.add(v.look+' '+v.scale)}
  assert.deepEqual([...seen].slice(0,2),['2 1','2 0.86']);assert.ok(![...seen].some(s=>s[0]==='1'),[...seen].join());assert.deepEqual(near.at,{look:v.look,scale:v.scale})
})
test('a rung asked for by hand is held at every size of screen, and only dots are given up',async()=>{
  const {near,worn}=set({phone:true,search:'?rung=3&rain'});await near.meet(first());const [v]=worn[0];assert.equal(v.o.rung,3);assert.equal(v.rain,25);run(near,600,at=>.06*at.scale**2);assert.equal(v.look,2);assert.ok(v.scale<1)
  const high=set({search:'?rung=99'});await high.near.meet(first());assert.equal(high.worn[0][0].o.rung,7)
})
test('when the card was taken away the new first picture is met again, and the module is not fetched twice',async()=>{
  let loads=0;const p=part(),{near,worn}=set({load:async()=>{loads++;return p}});await near.meet(first());run(near,2);assert.equal(near.at.look,2)
  const f=first();const again=near.meet(f);assert.equal(near.at.look,0);await again;assert.equal(loads,1);assert.equal(worn.length,2);assert.equal(worn[1][0].old,f);run(near,1);assert.equal(worn[1][0].look,2)
})
test('a card taken away while the file is still coming leaves nothing drawn on the old one',async()=>{
  let give;const p=part(),{near,worn}=set({load:()=>new Promise(y=>{give=()=>y(p)})});const a=near.meet(first()),f=first(),b=near.meet(f);give();assert.deepEqual(await Promise.all([a,b]),[false,true]);assert.equal(worn.length,1);assert.equal(worn[0][0].old,f)
})
test('one that broke while it was being made gives the first picture back for good',async()=>{
  const {near,worn}=set({like:{fails:true}});await near.meet(first());const v=worn[0][0];run(near,300);assert.equal(near.at.look,0);v.failed='weave: no';run(near,100);assert.equal(v.look,0)
})
test('finish shows it at once, for stills and tests',async()=>{
  const {near,worn}=set({like:{after:1e9}});near.meet(first());assert.equal(await near.finish(),true);assert.equal(worn[0][0].look,2)
  const no=set();no.near.meet(first(false));assert.equal(await no.near.finish(),false)
})
test('the slider is fetched only when the address asks for it, and stays through a lost card',async()=>{
  const met=[];let loads=0;const hand=async()=>{loads++;return {makeDial:o=>({meet:()=>met.push([o.view(),o.rung,o.rain])})}}
  const plain=set({hand});await plain.near.meet(first());assert.equal(loads,0)
  const {near,worn}=set({hand,search:'?dial&rung=2&rain'});await near.meet(first());await near.meet(first());assert.equal(loads,1);assert.deepEqual(met,[[worn[0][0],2,true],[worn[1][0],2,true]])
})
test('a slider that cannot be fetched takes nothing else away',async()=>{
  const {near,worn}=set({search:'?dial',hand:async()=>{throw new Error('404')}});assert.equal(await near.meet(first()),true);assert.equal(worn.length,1);run(near,1);assert.equal(worn[0][0].look,2)
})
test('people keep up too: a machine that stays slow is given the simpler skin, and a quick one or a new card the fine one',async()=>{
  const eased=[],f=first(),{near,worn}=set({phone:true});f.flesh={ease:on=>eased.push(on)};await near.meet(f);worn[0][0].flesh={ease:on=>eased.push(on)};run(near,60);assert.equal(eased.at(-1),false)
  run(near,4000,at=>work(at,true)*.006);assert.equal(near.at.look,0);assert.equal(eased.at(-1),true);const back=first();back.flesh={ease:on=>eased.push(on)};near.meet(back);assert.equal(eased.at(-1),false)
})
