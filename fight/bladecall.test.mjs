// L2 and R2: a tap is your blade, kept down it is the long hand. And filling up with light never holds you where you stand.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {makePad,padNames,HOLD} from './pad.mjs'
import {AT,COUNT,N,becomes,OVER,buttonsOf,move,job,FILL,MOVES} from './padmap.mjs'
import {hints} from './padhints.mjs'
import {table} from './padview.mjs'
const at=(axes,...down)=>({connected:true,index:0,mapping:'standard',id:'DualSense Wireless Controller',axes:[...axes,0,0],buttons:Array.from({length:COUNT},(_,i)=>({pressed:down.includes(i),value:+down.includes(i)}))})
const {l2:L2,r2:R2,l1:L1,l3:L3,cross:X}=AT,FWD=[0,-1]
// plan: [pictures, buttons]. What came out of each picture, the stick forward all the time.
const play=(...plan)=>{const p=makePad();p.read([at([0,0])],true);const out=[];for(const [n,...down] of plan)for(let i=0;i<n;i++)out.push(p.read([at(FWD,...down)],true,1/60));return out}
const long=Math.ceil(HOLD*60)+6
test('a tap of R2 with L2 down is one tap, never the long hand and never the hand, and the stick is yours the whole time',()=>{
  for(const n of [1,4,9]){const l=play([10,L2],[n,L2,R2],[10,L2]);assert.equal(l.filter(o=>o.tap).length,1,n+' pictures');assert.ok(l.every(o=>!o.reach&&!o.hand&&!o.guard),'nothing else');assert.deepEqual(l.flatMap(o=>o.asked),['charge','home']);assert.ok(l.every(o=>o.y>.9),'forward');assert.ok(l.every(o=>o.gather),'the light goes on')}
})
test('kept down it grows into the long hand once, and then letting go is no tap',()=>{
  const l=play([5,L2],[long,L2,R2],[5,L2]);assert.deepEqual(l.flatMap(o=>o.asked),['charge','home','reach']);assert.equal(l.filter(o=>o.tap).length,0);assert.ok(l.filter(o=>o.reach).length>=5);assert.equal(becomes(N.home,OVER),N.reach);assert.equal(becomes(N.home,0),N.home)
})
test('both triggers at once count as both, whichever comes first, and R2 alone stays the hand',()=>{
  for(const first of [L2,R2])for(const gap of [0,1,4]){const l=play([gap,first],[4,L2,R2],[8]);assert.equal(l.filter(o=>o.tap).length,1,`${first===L2?'L2':'R2'} first by ${gap}`)}
  const late=play([15,R2],[6,L2,R2],[8]);assert.equal(late.filter(o=>o.tap).length,0,'you hold on to somebody and then fill up: that is the hand');assert.ok(late.slice(0,20).every(o=>o.hand))
  assert.ok(play([6,R2]).every(o=>o.hand&&!o.tap))
})
test('light goes on coming while you jump, run and boost',()=>{
  for(const b of [X,L3]){const l=play([10,L2],[4,L2,b],[20,L2]);assert.ok(l.slice(1).every(o=>o.gather),MOVES[job(b,FILL)]?.id)}
  assert.ok(play([10,L2],[4,L2,L1],[10,L2]).slice(11,14).some(o=>!o.gather||o.guard),'a block is still safety first')
})
test('every place that names the way to your blade says the two triggers, and the arrow stays',()=>{
  assert.deepEqual(buttonsOf('home'),[L2,R2]);assert.deepEqual(buttonsOf('reach'),[L2,R2]);assert.deepEqual(buttonsOf('blade'),[L2,AT.up]);assert.equal(padNames('').hurl,'L2 + R2')
  const calm={page:false,trip:false,down:0,charge:1,low:0,fresh:99,near:false,locked:false};const row=l=>l.find(h=>h.keys.includes(R2))?.word
  assert.match(row(hints({...calm,force:true,loose:true})),/^Tap: your blade/);assert.match(row(hints({...calm,force:true})),/^Tap: blade\. Hold/);assert.deepEqual(hints({...calm,loose:true})[0],{keys:[L2,R2],word:'Tap: your blade flies to you'})
  const page=table('right').replace(/<svg.*?<\/svg>/g,'').replace(/<[^>]+>/g,'|');assert.match(page,/Your blade\|+Hold: long hand\|+Tap\. It flies to your hand/);assert.match(page,/Hold: long hand/);assert.ok(!move('home').hold)
})
const law=existsSync(new URL('./arena.mjs',import.meta.url))&&existsSync(new URL('./drops.mjs',import.meta.url)),body={skip:!law&&'it needs the fight around it'}
const len=a=>Math.hypot(...a),still={move:[0,0,0],boost:false,stroke:null,guard:false,power:null}
const two=async(charge=4e6)=>{const {arena}=await import('./arena.mjs'),a=arena({seed:3,minds:[false,false],whole:true,drops:true});a.s.f.forEach((f,i)=>{f.x=[(i?1:-1)*300,120,0];f.charge=charge});return a}
const go=(a,secs,one)=>{for(let i=0;i<secs*120;i++)a.step([{...still,...one},still]);return a.s.f[0]}
test('somebody who fills up on the way is as fast as without, and it comes in half as fast as standing still',body,async()=>{
  const {MOVING}=await import('./charge.mjs'),FORTH={move:[0,0,1]}
  for(const boost of [false,true]){const plain=go(await two(),1.5,{...FORTH,boost}),full=go(await two(),1.5,{...FORTH,boost,gather:true});assert.ok(len(plain.v)>8,'it moves at all');assert.ok(Math.abs(len(full.v)-len(plain.v))<.02*len(plain.v),`${boost?'boost':'fly'}: ${len(full.v).toFixed(1)} and ${len(plain.v).toFixed(1)} m/s`);assert.ok(full.gather)}
  const got=async o=>{const a=await two();go(a,1.5,{...o,gather:true});const was=a.s.f[0].charge;return go(a,1,{...o,gather:true}).charge-was},rest=async o=>{const a=await two();go(a,1.5,o);const was=a.s.f[0].charge;return go(a,1,o).charge-was}
  const stand=await got({}),way=await got(FORTH)-await rest(FORTH);assert.ok(way/stand>MOVING*.9&&way/stand<MOVING*1.15,`${(way/stand).toFixed(2)} of standing still`)
  const half=await got({move:[0,0,.5]})-await rest({move:[0,0,.5]});assert.ok(half>way*1.2&&half<stand,'the slower you go the faster it fills')
})
test('the blade flies to a hand that keeps moving, as fast as an empty hand would go, and from further than a call reaches',body,async()=>{
  const {FAR}=await import('./drops.mjs')
  for(const away of [40,FAR*2]){
    const run=async call=>{const a=await two(2e7),f=a.s.f[0];a.step([{...still,let:true},still]);const own=a.arms().things[0];assert.equal(own.by,-1,'it is out of the hand');own.x=[f.x[0],f.x[1],f.x[2]-away];own.v=[0,0,0];let back=-1,v=0;for(let i=0;i<120*4;i++){a.step([{...still,move:[1,0,0],...(call&&back<0?{call:0}:{})},still]);if(i===60)v=len(f.v);if(back<0&&a.arms().armed(f))back=i/120}return {back,v}}
    const with_=await run(true),none=await run(false);assert.ok(with_.back>0&&with_.back<3,`${away} m: in the hand after ${with_.back} s`);assert.ok(Math.abs(with_.v-none.v)<.03*none.v,`${with_.v.toFixed(1)} and ${none.v.toFixed(1)} m/s`)
  }
})
