// The look, the page and the mark. The parts that need the whole game run in the fitted copy (fight/look-lock/) and are passed over anywhere else.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {makeRing,width,LEAST,MOST} from './ring.page.mjs'
const El=()=>{const cls=new Set;return {style:{},kids:[],append(...k){this.kids.push(...k)},setAttribute(){},classList:{toggle:(c,on)=>on?cls.add(c):cls.delete(c)},cls}}
test('the mark is on the body at once, is never too small or too big to read, and shuts when you are locked on',()=>{
  const stage=El(),doc={createElement:El,head:El()},r=makeRing(stage,doc),el=stage.kids[0],see={ty:.59,tall:720,across:1280};r.draw({x:600,y:300},{...see,far:40});assert.equal(el.style.opacity,1);assert.match(el.style.transform,/translate\(5\d\d/);assert.ok(!el.cls.has('lock'))
  r.draw({x:200,y:300},{...see,far:40,lock:true});assert.ok(el.cls.has('lock'));assert.match(el.style.transform,/translate\(1\d\d/);r.draw({x:-9,y:300},see);assert.equal(el.style.opacity,0);r.draw({x:9,y:300},see);r.draw(null);assert.equal(el.style.opacity,0)
  assert.equal(width(3000,.59,720),LEAST);assert.equal(width(4,.59,720),MOST);assert.ok(width(60,.59,720)>40);assert.ok(width(60,1.03,812)>=LEAST);const css=doc.head.kids[0].textContent;assert.ok(!/animation|transition/.test(css),'nothing moves by itself, so there is nothing to turn off');assert.match(css,/body\.clear:not\(\.clear-bars,\.clear-powers\) \.who-ring:not\(\.lock\)/,'a clean picture keeps the ring of somebody you locked on to');makeRing(null).draw({x:1,y:1})
})
test('the four rule files match their public fingerprints',()=>{
  const was={'target.mjs':'c8713e536ebfe7fb','glass.mjs':'401d1c8abac18016','index.mjs':'f34a303962f81abd','rattle/laws.mjs':'9fcd672125219668'}
  for(const [n,h] of Object.entries(was))assert.equal(createHash('sha256').update(readFileSync(new URL('./'+n,import.meta.url))).digest('hex').slice(0,16),h,n)
})
const fitted=existsSync(new URL('../arena.mjs',import.meta.url)),only={skip:!fitted&&'needs the fitted game'}
const {makeReins}=fitted?await import('../reins.mjs'):{},{lens}=fitted?await import('../voyage.mjs'):{},{openPage}=fitted?await import('../fakepage.mjs'):{}
const eyes={asks:false,fingers:0,take:()=>({drag:[0,0],turn:[0,0],zoom:1,face:false,size:[1280,720]})}
const made=(foes,more={})=>{const said=[],r=makeReins({page:null,store:null,say:t=>said.push(t),name:i=>'N'+i}),x=[0,40,0];let shot={x,yaw:0,tilt:-.14,dist:10,wide:.12,lean:0,side:0}
  const go=(n,turn=0,w={})=>{for(let i=0;i<n;i++)shot=r.step(1/60,{look:eyes,keys:new Set,pad:{x:0,y:0},rise:0,boost:false,stick:{look:[turn,0]},inside:true,mine:true,trip:false,hero:{x,v:[0,0,0],face:[0,0,-1]},thrown:false,busy:false,foes,target:0,solid:()=>false,low:-1e9,aspect:16/9,shot,idle:0,...more,...w});return r.mean(x,foes)};return {r,go,said,x}}
test('the look passes and the very next step means the other one, with nothing locked and with a lock',only,()=>{
  for(const lock of [false,true]){const foes=[{i:1,x:[-10,40,-45]},{i:2,x:[12,40,-48]}],{r,go}=made(foes);go(3);for(let i=0;i<30&&r.who.on!==1;i++)go(1,-.8);assert.deepEqual(go(1),{target:1});if(lock){r.ask('lock');go(1);assert.equal(r.lock,1)}
    let n=0;while(go(1,3).target===1&&n<60)n++;assert.ok(n<9,`${n} pictures at 3 rad/s`);assert.deepEqual(go(1),{target:2});assert.equal(r.lock,lock?2:null);assert.deepEqual(go(100),{target:2},'and it stays');if(lock){r.ask('lock');go(1);assert.equal(r.lock,null)}}
})
test('a trembling thumb is not a look: with somebody flying close past, the one you mean stays, also with a lock',only,()=>{
  for(const lock of [false,true]){const foes=[{i:1,x:[0,40,-45]},{i:2,x:[30,40,-45]}],{r,go}=made(foes);go(3);if(lock){r.ask('lock');go(40)}assert.deepEqual(go(1),{target:1});for(let k=0;k<240;k++){foes[1].x=[1.6+1.3*Math.sin(k/22),40,-45];assert.deepEqual(go(1,.09*(k%2?1:-1)),{target:1},`picture ${k}`)}}
})
test('locked on, nobody who only flies through the picture takes your lock, and a flick does not pass twice',only,()=>{
  const foes=[{i:1,x:[0,40,-45]},{i:2,x:[30,40,-45]},{i:3,x:[60,40,-30]}],{r,go}=made(foes);go(3);r.ask('lock');go(90);assert.equal(r.lock,1);for(let k=-30;k<30;k++){foes[1].x=[k,41,-40];go(1);assert.equal(r.lock,1)}
  foes[1].x=[16,40,-45];go(60);go(7,3.6);go(1);assert.equal(r.lock,2,'the look got there, and the flick that took it there is not a second step')
})
test('behind you there is nobody: it goes where you look. And whoever you hold is not whom you mean',only,()=>{
  const foes=[{i:1,x:[0,40,14]}],{r,go}=made(foes);const m=go(4);assert.equal(m.target,undefined);assert.ok(m.aim[2]<-.9);assert.equal(r.who.on,-1)
  const two=[{i:1,x:[0,40,-4]},{i:2,x:[6,41,-50]}],b=made(two,{holds:1});assert.deepEqual(b.go(4),{target:2})
})
test('whoever is behind the lens by the time you press is not meant any more, and with a lock they are',only,()=>{
  for(const lock of [false,true]){const foes=[{i:1,x:[0,40,-45]}],{r,go,x}=made(foes);go(3);if(lock){r.ask('lock');go(1)}assert.deepEqual(go(1),{target:1});foes[0].x=[0,40,60];const m=r.mean(x,foes);if(lock)assert.deepEqual(m,{target:1});else assert.ok(m.aim[2]<-.9)}
})
test('through a wall nobody is meant, and the answer is ready before your first press',only,()=>{
  const foes=[{i:1,x:[0,40,-45]}],a=made(foes,{solid:p=>p[2]<-20&&p[2]>-24});assert.ok(a.go(4).aim);assert.equal(made(foes).go(4).target,1);const c=made(foes,{mine:false,stick:{look:[.01,0]}});c.go(4);assert.equal(c.r.who.on,1)
})
const {people}=fitted?await import('../oro.stage.mjs'):{}
test('the real page with five people: the law means whom the look means, one step later, and the mark is there',only,()=>people('?crowd=5&each&you=oro',async p=>{
  await new Promise(r=>setTimeout(r,20)) // what the page put off until later has to run while the page is still there
  const d=globalThis.document,El=Object.getPrototypeOf(d.createElement('div'));El.querySelector??=()=>d.createElement('i') // the pretend page has no way to ask an element for its parts, and the gift's card does
  p.hold(4,[]);p.calm();const s=p.s,me=p.g.me,folk=s().f.filter(f=>f.i!==me),still=[0,0,0,0];let axes=still;const buttons=()=>Array.from({length:18},()=>({pressed:false,touched:false,value:0}))
  globalThis.navigator.getGamepads=()=>[{connected:true,index:0,timestamp:0,mapping:'standard',id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',axes,buttons:buttons()}]
  const pin=()=>{for(const f of s().f){const k=folk.indexOf(f);f.x=f.i===me?[0,150,0]:[Math.sin(k*Math.PI/2)*50,138,Math.cos(k*Math.PI/2)*50];f.v=[0,0,0];f.p=[0,0,0]}},step=()=>{pin();p.g.pad();p.g.one(1/60)},who=()=>globalThis.chimeraLook.reins.who,seen=new Set;let same=0,all=0,shown=0
  const ring=()=>[...globalThis.document.getElementById('stage').children].find(e=>e.className?.includes?.('who-ring'))
  for(let i=0;i<20;i++)step();for(let i=0;i<130;i++){axes=[0,-.6,1,0];const w=who().on;step();if(w<0)continue;all++;seen.add(w);if(s().f[me].target===w)same++;if(+ring()?.style.opacity===1)shown++}
  assert.ok(all>60&&seen.size>1,`${all} pictures, ${seen.size} people`);assert.ok(same>all*.97,`the law meant them in ${same} of ${all}`);assert.ok(shown>all*.9,`the mark was there in ${shown} of ${all}`)
}))
