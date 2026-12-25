import test from 'node:test'
import assert from 'node:assert/strict'
const it=await import('./person.mjs').catch(()=>({}))
import {arena,wear,STEP,FULL} from './arena.mjs'
import {plates,plateOf} from './figure.mjs'
import {SLOTS,RIG} from './flesh/body.mjs'
import {spin,BLADE} from './pose.mjs'
import {centres} from './flesh/rig.mjs'
import * as Beat from './beat.mjs'

const full=wear(),{hypot,max,abs}=Math,sub=(a,b)=>a.map((v,k)=>v-b[k])
const glass=()=>{const seen=[];return {seen,flesh:{put:p=>seen.push({kind:p.kind,at:[...p.at],bones:Float32Array.from(p.bones),glow:p.glow})}}}
const joints=b=>[...b.subarray(0,RIG*8)].join(),slot=(b,s)=>({x:[...b.subarray(s*8,s*8+3)],size:b[s*8+3],q:[...b.subarray(s*8+4,s*8+8)]})
// One fight, looked at sixty times a second, as the page does it.
function watch(seed,seconds,o={},each=()=>{}){
  const a=arena({seed,minds:[true,true]}),who=[0,1].map(i=>it.makePerson(i,full,o)),view=glass();let k=0
  for(let t=0;t<seconds*60;t++){for(let n=0;n<2;n++){a.step();it.follow(who,a.s,[null,null])}
    a.s.f.forEach((f,i)=>{who[i].draw(view,f,f.x,{time:t/60,dt:1/60,foe:a.s.f[1-i]});each(who[i],f,view.seen.at(-1),k)});k++}
  return {a,who,seen:view.seen}
}
test('the body moves on every step, and the drawn pose is held between beats',()=>{
  const {seen}=watch(5,20,{flow:false}),n=[0,1].map(i=>{let was='',c=0;for(const s of seen.filter((_,k)=>k%2===i)){const j=joints(s.bones);if(j!==was)c++;was=j}return c/20})
  for(const c of n)assert.ok(c>=20&&c<=45,`${c} new poses a second`) // 60 pictures; 24 beats, and more while a body answers an order or lies thrown
})
test('the drawn pose is the true one of the step it was taken on, for both bodies',()=>{
  const a=arena({seed:9,minds:[true,true]}),who=[0,1].map(i=>it.makePerson(i,full,{flow:false})),view=glass();let fresh=0
  for(let t=0;t<1200;t++){a.step();const took=it.follow(who,a.s,[null,null]);a.s.f.forEach((f,i)=>{who[i].draw(view,f,f.x,{time:t/120,dt:STEP});if(!took[i])return;fresh++;const b=view.seen.at(-1).bones,w=slot(b,SLOTS.wristB),B=who[i].pose.bone;for(let k=0;k<3;k++)assert.ok(abs(w.x[k]-B[SLOTS.wristB*7+k])<1e-6)})}
  assert.ok(fresh>200,`${fresh}`)
})
test('for eyes that want calm the pose is new in every picture',()=>{
  const {seen}=watch(5,5,{calm:true});for(const i of [0,1]){let was='',same=0;for(const s of seen.filter((_,k)=>k%2===i)){const j=joints(s.bones);if(j===was)same++;was=j}assert.ok(same<6,`${same} pictures repeated a pose`)}
})
test('a held body still goes where the law says, in every picture',()=>{watch(12,6,{},(p,f,s)=>assert.deepEqual(s.at,f.x))})
test('hair and cloth are given all the time that went by, no more and no less',()=>{
  const a=arena({seed:5,minds:[true,true]}),who=[0,1].map(i=>it.makePerson(i,full)),given=[0,0];let went=0;who.forEach((p,i)=>{const step=p.rig.step;p.rig.step=function(b,f,o){given[i]+=o.dt;return step.call(this,b,f,o)}})
  for(let t=0;t<900;t++){for(let n=0;n<2;n++){a.step();went+=STEP*a.s.pace;it.follow(who,a.s,[null,null])}a.s.f.forEach((f,i)=>who[i].draw(null,f,f.x,{time:t/60,dt:1/60}))}
  for(const g of given)assert.ok(abs(g-went)<=.05,`${g} of ${went}`)
})
const strip=(f,name,at)=>{const p=plates.indexOf(name),out=[];for(let y=0;y<13;y++)for(let z=0;z<4;z++)for(let x=0;x<7;x++)if(full.get(x,y,z)&&plateOf(x,y,z)===p){const c={x:[...at],v:[0,0,0],id:f.armour.get(x,y,z),cell:{x,y,z},age:.01};f.armour.set(x,y,z,0);f.chips.push(c);out.push(c)}return out}
test('a plate that is off lies where its blocks lie in every picture, though the body it left flies on with its pose held',()=>{
  const a=arena({seed:5}),f=a.s.f[0],p=it.makePerson(0,full),view=glass(),i=plates.indexOf('chestA'),m=centres('aster')[i];let held=0
  for(let t=0;t<30;t++){a.step();it.follow([p],a.s,[null])}
  const chips=strip(f,'chestA',f.x.map((v,k)=>v+[1,0,0][k])),x=[...f.x],rest=[...chips[0].x]
  for(let t=0;t<24;t++){f.v=[60,0,0];x[0]+=.5;f.x=[...x];a.s.tick++;const took=p.follow(a.s,0,null);p.draw(view,f,f.x,{time:t/120,dt:STEP});if(!took)held++;const s=slot(view.seen.at(-1).bones,SLOTS.plates+i),c=spin(s.q,m).map((v,k)=>v+s.x[k]+f.x[k])
    assert.equal(s.size,1);assert.ok(hypot(...sub(c,rest))<1e-4,`it slid ${hypot(...sub(c,rest))} m`);assert.ok(chips.every(c=>p.holds(c)))}
  assert.ok(held>10,`only ${held} held`)
})
test('the light of the blade starts in the hand that is drawn and ends at its tip',()=>{
  watch(9,6,{},(p,f,s)=>{const w=slot(s.bones,SLOTS.wristB);assert.ok(hypot(...sub(sub(p.hand,f.x),w.x))<.35);assert.ok(hypot(...sub(p.tip,p.hand))>.5)})
})
test('between two drawn poses the blade leaves light along the way it truly went',()=>{
  let most=0,none=0;watch(5,20,{},(p,f)=>{const s=p.smear();if(!s.length){none++;return}most=max(most,s.length);for(const l of s){assert.ok(l.k>=0&&l.k<=1&&[...l.a,...l.b].every(Number.isFinite));assert.ok(max(hypot(...l.a),hypot(...l.b))<3+BLADE,'no further than an arm and a blade reach')}})
  assert.ok(most>=4,`${most}`);assert.ok(none>0)
  watch(5,3,{calm:true},p=>assert.equal(p.smear().length,0))
})
test('one who steps through space starts a new pose there and drags no light along',()=>{
  const a=arena({seed:5,minds:[true,true]}),p=it.makePerson(0,full);for(let t=0;t<400;t++){a.step();p.follow(a.s,0,null)}
  p.cut();a.step();assert.equal(p.follow(a.s,0,null),true);assert.equal(p.smear().length,0)
})
test('the same fight gives the same people, bone for bone',()=>{
  const [a,b]=[watch(31,6).seen,watch(31,6).seen];assert.equal(a.length,b.length);a.forEach((s,k)=>assert.deepEqual(s.bones,b[k].bones))
})

test('two people drawn side by side fall into step as far as the law says they pull, and lose it when it stops',()=>{
  const go=pull=>{const a=arena({seed:3,whole:true,fighters:[{name:'Chai',side:'Sisters',mind:false,x:[-40,90,-8],note:146.83},{name:'Mei',side:'Sisters',mind:false,x:[-40,90,8],note:220}]}),who=[0,1].map(i=>it.makePerson(i,full,{mastery:0})),up={move:[0,1,0],boost:true,stroke:null,guard:false,power:null},seen=[]
    for(let k=0;k<4800;k++){const u=[k>300?up:{...up,move:[0,0,0],boost:false},k>307?up:{...up,move:[0,0,0],boost:false}];a.s.f.forEach(f=>{f.x[1]=Math.min(f.x[1],200)});a.step(u);it.follow(who,a.s,u,(i,j)=>{assert.deepEqual([i,j],[0,1]);return pull(k)});if(k%1200===1199)seen.push(Beat.together(who[0].clock,who[1].clock))}return seen}
  assert.deepEqual(go(()=>0),[0,0,0,0]);const kept=go(()=>1);assert.equal(kept[2],1);const left=go(k=>k<2400?1:0);assert.equal(left[1],1);assert.equal(left[3],0)
})
test('the ring at his back is handed the share of the charge he holds, and never flashes it more than three times a second',()=>{
  const a=arena({seed:3,minds:[false,false]}),p=it.makePerson(1,full),seen=[],view={flesh:{put:b=>seen.push(b.charge)}},f=a.s.f[1],show=n=>{for(let k=0;k<n;k++)p.draw(view,f,f.x,{dt:1/60,time:k/60})}
  for(const share of [0,.25,1,.5]){f.charge=share*FULL;show(90);assert.ok(abs(seen.at(-1)-share)<.01,`${share} held, ${seen.at(-1)} shown`)}
  let turns=0,way=0,was=seen.at(-1);for(let k=0;k<240;k++){f.charge=k%2?0:FULL;show(1);const d=seen.at(-1)-was;was=seen.at(-1);if(abs(d)>.02&&Math.sign(d)!==way){way=Math.sign(d);turns++}}assert.ok(turns<=4*6+1,turns+' turns in four seconds')
})
