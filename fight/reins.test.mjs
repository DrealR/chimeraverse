// The hands without a page: what each named job of a controller does to the camera. No button is read here, ever.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
const here=f=>new URL('./'+f,import.meta.url),fitted=existsSync(here('voyage.mjs')),only={skip:!fitted&&'needs the fitted game'},{makeReins}=fitted?await import('./reins.mjs'):{},{PLACES}=await import('./freelook.mjs')
const {abs}=Math,DT=1/60,hands=()=>{const o={drag:[0,0],turn:[0,0],zoom:1,face:false,size:[1280,720]};return {asks:false,fingers:0,take:()=>o}}
const made=(o={})=>{const said=[],r=makeReins({page:null,say:t=>said.push(t),...o}),look=hands(),foes=[{i:1,x:[60,40,-60]}];let shot={x:[0,40,0],yaw:0,tilt:-.14,lean:0,dist:7,wide:.12,side:0}
  const go=(k,stick=null,more={})=>{for(let i=0;i<k;i++)shot=r.step(DT,{look,keys:new Set(),pad:null,rise:0,boost:false,stick,inside:true,mine:true,trip:false,way:null,hero:{x:[0,40,0],v:[0,0,0],face:[0,0,-1]},thrown:false,busy:false,foes,target:1,solid:()=>false,low:1.3,aspect:1.6,shot,idle:0,...more})??shot;return r.state}
  return {r,go,said}}
test('look and zoom are held jobs: how far, and it goes on as long as they do',only,()=>{
  const {go}=made();go(5);const a=go(1);const b=go(30,{look:[1,0],zoom:0});assert.ok(abs(b.yaw-a.yaw-.5)<.02);assert.equal(go(30,{look:[0,0],zoom:0}).yaw,b.yaw,'and stays where they let go')
  const near=go(40,{look:[0,0],zoom:-1}).ask;assert.ok(near<a.ask*.7,'the stick up comes nearer');assert.ok(go(80,{look:[0,0],zoom:1}).ask>near*2,'and down goes back')
})
test('lock is one press on and one press off, and says so',only,()=>{
  const {r,go,said}=made({name:()=>'Oro'});go(3);r.ask('lock');assert.equal(go(1).lock,true);assert.equal(go(5).lock,true);r.ask('lock');assert.equal(go(1).lock,false);assert.equal(said.length,2);assert.match(said[0],/Oro/)
})
test('the next camera after the widest is the free one, and the one after that is back in the body',only,()=>{
  const out=[],{r,go}=made({leave:()=>out.push('leave'),back:()=>out.push('back')});go(3);assert.equal(r.next(false),false,'the page goes to its next distance');assert.equal(r.next(true),true);assert.ok(go(1).free);assert.deepEqual(out,['leave']);assert.equal(r.next(true),false,'and on to the first distance');assert.equal(go(1,null,{mine:false}).free,null);assert.deepEqual(out,['leave','back'])
  r.next(true);go(1);r.next(true);r.place('shoulder');go(1,null,{mine:false});assert.equal(go(60).ask,PLACES.shoulder,'back at the first distance, behind them')
  go(3,null,{trip:true,way:[0,1,0]});assert.equal(r.next(true),false,'not between worlds')
})
test('a fast flick of the stick goes to the next one while locked, and a longer push only looks',only,()=>{
  const foes=[{i:1,x:[0,40,-60]},{i:2,x:[50,40,-30]}],{r,go}=made(),look=x=>({look:[x,0],zoom:0}),w={foes,target:1};go(3,null,w);r.ask('lock');go(1,null,w);assert.equal(r.state.on,1)
  go(5,look(4.5),w);go(1,look(0),w);assert.equal(r.state.on,2,'five pictures and back');go(90,look(0),w);go(40,look(4.5),w);go(1,look(0),w);assert.equal(r.state.on,2,'that was a look');go(90,look(0),w);go(6,look(1),w);go(1,look(0),w);assert.equal(r.state.on,2,'and that was gentle')
})
test('a flight to another world ends the free camera, says so and gives the body back',only,()=>{
  const out=[],{r,go,said}=made({back:()=>out.push('back')});go(3);r.ask('free');assert.ok(go(1).free);assert.equal(go(2,null,{mine:false,trip:true,way:[0,1,0]}).free,null);assert.deepEqual(out,['back']);assert.match(said.at(-1),/Between worlds/)
})
test('somebody who only watches sees the buttons too, and they never show at the door',only,()=>{
  const El=()=>{const cls=new Set();return {style:{},kids:[],append(...k){this.kids.push(...k)},addEventListener(){},setAttribute(){},classList:{toggle:(c,on)=>on?cls.add(c):cls.delete(c)},cls}},stage=El(),page={getElementById:id=>id==='stage'?stage:null,createElement:El,addEventListener(){},head:El(),body:El()}
  const {r,go}=made({page}),root=stage.kids[0];go(2,null,{mine:false,inside:false});assert.ok(!root.cls.has('on'));go(2,null,{mine:false});assert.equal(r.held,false,'the film has the picture');assert.ok(root.cls.has('on'))
})
test('nothing in this block reads a button',()=>{
  for(const f of ['reins.mjs','freelook.mjs'].filter(f=>existsSync(here(f)))){const s=readFileSync(here(f),'utf8');assert.ok(!/pads\.live|\.axes|\.buttons\[|\.b\[/.test(s),f)}
})
test('two presses in one picture are both heard: let go, then fly free',only,()=>{
  const {r,go,said}=made();go(3);r.ask('lock');assert.equal(go(1).lock,true);r.ask('lock');r.ask('free');go(2);assert.equal(r.free,true);assert.equal(r.state.lock,false,'the lock was let go first');const n=said.length
  r.ask('lock');go(1);assert.equal(r.free,true);assert.equal(said.length,n,'there is nothing to lock on to from a free camera, and it says nothing')
})
test('a flight to the next world never changes the zoom, and turns nothing until the hand has rested',only,()=>{
  const {r,go}=made(),fly={trip:true,way:[1,0,0]};go(3);go(150,{look:[0,0],zoom:1});const ask=r.state.ask;assert.ok(ask>100)
  go(20,{look:[1,0],zoom:0});const yaw=r.state.yaw;go(1,null,fly);assert.equal(r.state.yaw,yaw,'the hand was there a picture ago');go(120,{look:[.5,0],zoom:0},fly);assert.equal(r.state.ask,ask);assert.ok(abs(r.state.yaw-yaw-1)<.05,'only the hand turned it')
  const b=made();b.go(3);b.go(150,{look:[0,0],zoom:1});b.go(90);b.go(60,null,fly);assert.equal(b.r.state.ask>100,true);assert.ok(abs(b.r.state.yaw-Math.PI/2)<.1,'a hand at rest: it looks ahead')
})
test('whoever comes back after a rest finds the camera where they left it',only,()=>{
  const {r,go}=made();go(3);go(120,{look:[0,0],zoom:1});go(60);const {ask,yaw}=r.state;go(200,null,{mine:false,idle:12});go(120,null,{idle:0});assert.equal(r.state.ask,ask);assert.equal(r.state.yaw,yaw)
  const b=made();b.go(3,null,{mine:false});b.go(150,{look:[0,0],zoom:1},{mine:false});b.go(90,null,{mine:false,idle:5});b.go(60,null,{idle:0});assert.equal(b.r.state.ask,PLACES.shoulder,'only somebody who zoomed out to watch is brought down to the body they take')
})
