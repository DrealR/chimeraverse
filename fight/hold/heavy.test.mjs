// Something heavy in the long hand while you fly: it slows how fast you get going, turn and stop. It never takes your speed.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const at=p=>new URL(p,import.meta.url),laid=existsSync(at('../arena.mjs')),skip=laid?false:'laid out in fight/ only'
const {arena,STEP}=laid?await import('../arena.mjs'):{},{worlds}=laid?await import('../voyage.mjs'):{},{load,KNOCK}=laid?await import('../knock.mjs'):{},{GRIP}=laid?await import('../grip.law.mjs'):{}
const {hypot}=Math,sub=(a,b)=>a.map((v,k)=>v-b[k]),len=a=>hypot(...a),still={move:[0,0,0],jobs:[],on:[]},way=[1,0,0]
const make=()=>arena({seed:worlds[0].seed,climb:{home:0,worlds},minds:[false,false],pours:true,whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,things:true,seas:true,wakes:true})
const heart=q=>{const o=[0,0,0];for(const b of q.blocks)for(let k=0;k<3;k++)o[k]+=b.o[k]/q.blocks.length;return o.map((v,k)=>v+q.at[k])}
const LOADS=[['a lamp',4,117],['a car',8,904],['a bus',27,4140],['a piece of a house',125,4e4]]
// You, high over the roofs, and `mass` kg in blocks 14 m before you. The other one is far away, or in your hand.
function rig({n=0,mass=0,rival=false,light=2e8,high=300}={}){const a=make(),s=a.s,[f,o]=s.f;a.climb().fly(0);a.climb().fly(1);for(let i=0;i<4;i++)a.step([still,still]);f.x=[-100,high,0];const far=rival?[-97.6,high,0]:[-100,high,-600];o.x=[...far];for(const q of [f,o]){q.p=[0,0,0];q.v=[0,0,0]};f.face=[...way];f.charge=light
  if(rival)o.side=1-f.side
  if(n){const side=Math.ceil(Math.cbrt(n)),mid=(side-1)/2,blocks=[];for(let i=0;i<n;i++)blocks.push({id:3,home:-1-i,o:[(i%side-mid)*2,((i/side|0)%side-mid)*2,((i/side/side|0)-mid)*2]});s.slabs.push({at:[f.x[0]+14,high,0],v:[0,0,0],way:[...way],axis:[0,0,1],angle:0,spin:0,tall:8,blocks,age:0,full:n,few:3,torn:true,hands:[],by:0,clear:0,mass})}
  const holds=n?{pull:true,gaze:way}:rival?{grab:true}:{},step=u=>{if(!rival){o.x=[...far];o.p=[0,0,0];o.v=[0,0,0]}a.step([{...still,...holds,...u},still]);return s.events};for(let i=0;i<90;i++)step({})
  if(n)assert.equal(f.grip?.piece?.mass,mass,'it is in the hand');if(rival)assert.equal(f.hold?.to,1,'they are in the hand');return {a,s,f,o,step,piece:()=>f.grip?.piece??null}}
const flies=(r,secs,u,each)=>{for(let i=0;i<Math.round(secs/STEP);i++){r.step({move:way,...u});each?.(i)}return len(r.f.v)}
const alone={};const empty=(boost,secs)=>alone[boost+' '+secs]??=flies(rig(),secs,{boost})

test('plain flying: with anything in the hand you come to the speed you have with empty hands',{skip},()=>{
  for(const [name,n,mass] of LOADS){const v=flies(rig({n,mass}),4,{boost:false}),e=empty(false,4);assert.ok(Math.abs(v/e-1)<.02,`${name}: ${v.toFixed(0)} m/s, empty ${e.toFixed(0)}`)}
})
test('in a boost too: later the heavier it is, but you come to it',{skip},()=>{
  const e=empty(true,9),half={};for(const [name,n,mass] of LOADS){const r=rig({n,mass});let when=0;const v=flies(r,9,{boost:true},i=>{if(!when&&len(r.f.v)>e/2)when=(i+1)*STEP});assert.ok(r.piece(),name+' is still in the hand');assert.ok(Math.abs(v/e-1)<.02,`${name}: ${v.toFixed(0)} m/s, empty ${e.toFixed(0)}`);half[name]=when}
  const w=LOADS.map(([name])=>half[name]);let bare=0;const r=rig();flies(r,9,{boost:true},i=>{if(!bare&&len(r.f.v)>e/2)bare=(i+1)*STEP});for(const [i,t] of w.entries())assert.ok(t>(i?w[i-1]:bare),`half the way after ${[bare,...w].map(v=>v.toFixed(2)).join(' ')} s`)
})
test('somebody in your hands does not hold you back either',{skip},()=>{
  for(const boost of [false,true]){const v=flies(rig({rival:true}),3,{boost}),e=empty(boost,3);assert.ok(Math.abs(v/e-1)<.02,`${boost?'boost':'plain'}: ${v.toFixed(0)} m/s, empty ${e.toFixed(0)}`)}
})
test('the same push on more weight: of every push you get the share that the weight leaves you, never more',{skip},()=>{
  const marks=[90,130,160,200,240,280,320,360],up=has=>{const r=rig(has),at=[];let was=len(r.f.v),most=0;flies(r,9,{boost:true},i=>{const v=len(r.f.v);most=Math.max(most,v-was);was=v;while(at.length<marks.length&&v>=marks[at.length])at.push((i+1)*STEP)});assert.equal(at.length,marks.length,'every speed is reached');return {at,most}}
  const bare=up({});let last=bare;for(const [name,n,mass] of LOADS){const k=load(400,mass),r=up({n,mass});assert.ok(r.most<=bare.most*k*1.07&&r.most>=bare.most*k*.93,`${name}: the best step gives ${r.most.toFixed(2)} m/s, empty ${bare.most.toFixed(2)}, its share is ${k.toFixed(2)}`);for(const [i,t] of r.at.entries())assert.ok(t>=last.at[i],`${name}: ${marks[i]} m/s after ${t.toFixed(2)} s, with less in the hand ${last.at[i].toFixed(2)}`);last=r}
})
test('it turns and stops you later, and it does stop',{skip},()=>{
  const stop=has=>{const r=rig(has);flies(r,3,{boost:true});let t=0;for(;t<20&&len(r.f.v)>70;t+=STEP)r.step({});assert.ok(t<20,'you stop');return t},turn=has=>{const r=rig(has);flies(r,3,{boost:true});let t=0;for(;t<20&&!(r.f.v[2]>Math.abs(r.f.v[0]));t+=STEP)r.step({move:[0,0,1],boost:true});assert.ok(t<20,'you turn');return t}
  const bus={n:27,mass:4140};assert.ok(stop(bus)>=stop({})*.95,'stops');assert.ok(turn(bus)>turn({}),'turns')
})
test('it stays with you: never farther than its own place and a few metres, however fast you go',{skip},()=>{
  for(const [name,n,mass] of LOADS){const r=rig({n,mass}),q=r.piece(),rest=len(sub(heart(q),r.f.x));let far=0,near=1e9;flies(r,6,{boost:true},()=>{const l=len(sub(heart(q),r.f.x));far=Math.max(far,l);near=Math.min(near,l)});assert.ok(r.piece()===q,'in the hand');assert.ok(far<rest+8,`${name}: ${far.toFixed(1)} m off, ${rest.toFixed(1)} at rest`);assert.ok(near>rest-8&&near>2,`${name}: ${near.toFixed(1)} m near`);assert.ok(Math.abs(len(q.v)/len(r.f.v)-1)<.03,'as fast as you')}
})
test('every joule it carries was paid for: its way up in speed, and the wind on it',{skip},()=>{
  const E=(q)=>.5*q.mass*q.v.reduce((m,v)=>m+v*v,0);let last=0
  for(const [name,n,mass] of LOADS){const bare=rig(),r=rig({n,mass}),q=r.piece(),c=[bare.f.charge,r.f.charge],e=E(q);flies(bare,4,{boost:true});flies(r,4,{boost:true});const more=(c[1]-r.f.charge)-(c[0]-bare.f.charge),least=(E(q)-e)/GRIP.field
    assert.ok(E(q)>e*2,name+' did gain speed');assert.ok(more>=least*.97,`${name}: paid ${(more/1e6).toFixed(2)} MJ more, it carries ${(least/1e6).toFixed(2)}`);assert.ok(more>last,'heavier costs more');last=more
    const had=r.f.charge,free=bare.f.charge;flies(bare,1,{boost:true});flies(r,1,{boost:true});assert.ok(had-r.f.charge>free-bare.f.charge,'holding it in the wind costs')}
})
test('too little light: it falls out of your hand, and you fly on',{skip},()=>{
  const r=rig({n:125,mass:4e4,light:4e6});let lost=0;const said=[];for(let i=0;i<600;i++){said.push(...r.step({move:way,boost:true}).filter(e=>e.by===0).map(e=>e.type));if(!lost&&!r.piece())lost=i};assert.ok(lost,'the light is gone and it is still there');assert.ok(len(r.f.v)>200,'you fly on, '+len(r.f.v))
})
test('let go at full speed: it flies on as fast as you do, and you keep yours. What both carried they carry',{skip},()=>{
  for(const [name,n,mass] of LOADS){const r=rig({n,mass}),q=r.piece();flies(r,5,{boost:true});const v=r.f.v[0],w=len(q.v);assert.ok(v>200,'fast, '+v);const P=r.f.mass*v+q.mass*w;r.a.step([{...still,gaze:way,move:way,boost:true},still]);assert.ok(!r.piece(),'let go')
    assert.ok(Math.abs(len(q.v)-w)<1.5,`${name}: it had ${w.toFixed(0)}, now ${len(q.v).toFixed(0)}`);assert.ok(r.f.v[0]>v-2,`${name}: you had ${v.toFixed(0)}, now ${r.f.v[0].toFixed(0)}`);assert.ok(Math.abs((r.f.mass*len(r.f.v)+q.mass*len(q.v))/P-1)<.01,'together')}
})
test('thrown ahead out of a boost it still pushes you back',{skip},()=>{
  const r=rig({n:27,mass:4140}),q=r.piece();flies(r,3,{boost:true});const v=r.f.v[0],w=len(q.v);r.step({move:way,boost:true,push:true});assert.ok(!r.piece());assert.ok(len(q.v)>w+20,'sent off faster, '+len(q.v));assert.ok(r.f.v[0]<v-10&&r.f.v[0]>v-KNOCK.kick-3,`you had ${v}, now ${r.f.v[0]}`)
})
test('a look over your shoulder turns nothing round: thrown back out of a boost it goes back only as fast as you throw',{skip},()=>{
  for(const push of [false,true]){const r=rig({n:27,mass:4140}),q=r.piece(),back=[-1,0,0];flies(r,3,{boost:true});const v=r.f.v[0],had=r.f.charge;r.a.step([{...still,...(push?{pull:true,push:true}:{}),gaze:back,move:way,boost:true},still]);assert.ok(!r.piece(),'out of the hand');const gave=v-q.v[0]
    assert.ok(v>250,'fast, '+v);assert.ok(gave<130&&gave>(push?20:-6),`${push?'thrown':'let go'}: you have ${v.toFixed(0)}, it has ${q.v[0].toFixed(0)}`);if(push)assert.ok(had-r.f.charge>=.5*q.mass*(gave-6)**2/GRIP.field*.8,'and the throw is paid')}
})
test('thirty, sixty or a hundred and twenty pictures a second: the same speed',{skip},()=>{
  const out=[30,60,120].map(rate=>{const r=rig({n:27,mass:4140});let acc=0;for(let k=0;k<rate*3;k++){acc=Math.min(acc+1/rate,STEP*6);while(acc>=STEP-1e-9){acc-=STEP;r.step({move:way,boost:true})}}return len(r.f.v)});for(const v of out)assert.ok(Math.abs(v/out[2]-1)<.02,out.join(' '));assert.ok(out[2]>150,'and it is a boost, '+out[2])
})
// On your feet in the street with a car in the long hand: you stand a second, walk one, stand again. Written down from the game before this piece.
export function street(to=[1,0,0]){const a=make(),s=a.s,[f,o]=s.f;for(let i=0;i<240;i++)a.step([still,still]);assert.ok(f.onFoot,'on your feet');f.charge=4e7;const q={at:[f.x[0]+3,f.x[1]+9,f.x[2]-13],v:[0,0,0],way:[1,0,0],axis:[0,0,1],angle:0,spin:0,tall:8,blocks:Array.from({length:8},(_,i)=>({id:3,home:-1-i,o:[(i&1)*2-1,(i>>1&1)*2-1,(i>>2)*2-1]})),age:0,full:8,few:3,torn:true,hands:[],by:0,clear:0,mass:904};s.slabs.push(q)
  const d=sub(q.at,f.x),gaze=d.map(v=>v/len(d)),out=[];let feet=0;for(let i=0;i<480;i++){a.step([{...still,pull:true,gaze,move:i>=120&&i<240?to:[0,0,0]},still]);if(f.onFoot)feet++;if(i%120===119)out.push(f.x[2],len(f.v),q.at[1],q.at[2],f.charge/1e6)}
  assert.ok(f.grip?.piece===q,'in the hand');return {feet,out}}
const WRITTEN=[-17,0,14.865368,-26.627754,39.995173,-17,13.62402,14.191625,-25.654569,39.991106,-17,0,14.038276,-25.433066,39.987067,-17,0,14.007628,-25.388796,39.983398]
test('on your feet nothing is different: standing and walking with it is what it was, to the last digit',{skip},()=>{
  const {feet,out}=street();assert.ok(feet>470,'on your feet the whole time, '+feet);assert.deepEqual(out.map(v=>+v.toFixed(6)),WRITTEN)
})
