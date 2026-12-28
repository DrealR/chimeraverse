import test from 'node:test'
import assert from 'node:assert/strict'
import {may_pursue} from './pursuit-rule/laws.mjs'
import {cases} from './pursuit-rule/cases.mjs'
import {footwork,leg,riseTogether} from './footwork.mjs'
test('Only native unconstrained seats qualify for the new approach',()=>{
 for(let i=0;i<256;i++)for(let c=0;c<256;c++)assert.equal(may_pursue(i,c),cases.may_pursue(i,c))
})
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b)
const norm=v=>Math.hypot(...v)
const angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,a.reduce((n,x,i)=>n+x*b[i],0)/(norm(a)*norm(b)))))
function arena(){
 const people=Array.from({length:30},(_,i)=>({chassis:{kind:'rush'}}))
 const f=people.map((_,i)=>({i,x:[0,12,0],v:[0,0,0],side:i,down:0,within:-1,heldBy:[]}))
 f[9].x[0]=35;f[9].v[2]=100
 const s={f,tick:200,time:4,grid:{district:'harbor'},phase:'fight'}
 const run=footwork(people,1/120),u={move:[.75,0,0],target:9}
 return {s,f,people,run,u}
}
test('Predict only sideways motion. Do not push the stick past its previous strength',()=>{
 const {f,u}=arena()
 for(const v of [-450,-35,110,600]){
   f[9].v=[v,0,0]
   const m=leg(f[4],f[9],u,0)
   approx(m[0],.75);approx(m[2],0)
 }
 for(const v of [40,180,1080]){
   f[9].v=[110,0,v]
   const m=leg(f[4],f[9],u,0)
   assert.ok(m[2]>0&&m[0]>.65)
   approx(norm(m),.75)
   assert.ok(angle(m,u.move)<.44)
 }
 f[9].x=[0,35,0];f[9].v=[0,88,0]
 assert.deepEqual(leg(f[4],f[9],{move:[0,1,0]},1),[0,1,0])
 for(const move of [[0,0,0],[0,-1,0],[1,0,0]])assert.equal(leg(f[4],f[9],{move},0),move)
})
test('The turn stays on a bounded arc through a direct reversal, releases on a brake and never steers a neutral stick',()=>{
 const {s,f,u,run}=arena()
 f[9].v=[0,0,0]
 let a=run(s,4,f[9],u).move
 for(let i=0;i<52;i++){
   s.tick++
   const b=run(s,4,f[9],{...u,move:[-.75,0,0]}).move
   assert.ok(angle(a,b)<=8/120+1e-6);approx(norm(b),.75);a=b
 }
 approx(a[0],-.75)
 s.tick++;f[9].x=[6,12,0];f[4].v=[-52,0,0]
 assert.deepEqual(run(s,4,f[9],u).move,u.move)
 s.tick++;assert.deepEqual(run(s,4,f[9],{...u,move:[0,0,0]}).move,[0,0,0])
})
test('No inherited turn across a target change, interruption, handover or missed tick',()=>{
 for(const stop of ['opponent','skip','team','grab','guard','held','power','step','out','seam','draw','acting','down','target']){
   const {s,f,u,run}=arena(),o=f[9]
   run(s,4,o,u);s.tick++
   const next={...u,move:[-1,0,0]},me=f[4],old={...me}
   if(stop==='opponent'){assert.deepEqual(run(s,4,f[12],{...next,target:12}).move,next.move);continue}
   if(stop==='team')me.side=o.side
   if(stop==='held')me.heldBy=[1]
   if(stop==='target')next.target=15
   if(stop==='acting')me.act={live:true}
   if(['step','out','seam','draw','down'].includes(stop))me[stop]=1
   if(['guard','grab','power'].includes(stop))next[stop]=true
   if(stop!=='skip')assert.equal(run(s,4,o,next),next,stop)
   s.tick++;Object.assign(me,old)
   assert.deepEqual(run(s,4,o,{...u,move:[-1,0,0]}).move,[-1,0,0],stop)
 }
})
test('This layer never drives an authored pilot, owner, shifter, smaller duel or non-city',()=>{
 const {s,people,run,u,f}=arena(),copy=structuredClone(s)
 for(const i of [0,1,2])assert.equal(run(s,i,f[9],u),u)
 people[4].own=true;people[5].chassis.kind='shift'
 for(const i of [4,5])assert.equal(run(s,i,f[9],u),u)
 const cmd=run(s,6,f[9],u)
 assert.notDeepEqual(cmd.move,u.move);assert.deepEqual({...cmd,move:u.move},u)
 assert.deepEqual(s,copy)
 for(const state of [{phase:'result'},{grid:null},{f:f.slice(0,10)}])assert.equal(run({...s,...state},6,f[9],u),u)
})
test('Surface by ordinary input only, after a continuous dive. Respect the player, a held fighter and a resolving power',()=>{
 const {s,f,u}=arena(),recover=riseTogether()
 const press=Object.freeze({...u,move:[5,-1,4],guard:true,stroke:'slash',power:'beam',boost:false,stays:true,grab:true,gather:true})
 const input=Array(30).fill(press)
 for(const p of f)p.x[1]=-3
 f[5].heldBy=[17];f[6].hold={to:5};f[7].seam={};f[8].draw={};f[9].down=2;f[10].within=3;f[11].out=true
 recover(s,input,3);s.time+=1.22;recover(s,input,3)
 assert.ok(input.every(v=>v===press))
 s.time+=.05;const copy=structuredClone(s);recover(s,input,3)
 for(const i of [0,1,2,3,5,6,7,8,9,10,11])assert.equal(input[i],press)
 assert.deepEqual(s,copy)
 const v=input[4];assert.ok(v.boost&&v.move[1]>.85&&norm(v.move)<=1)
 for(const a of ['guard','stroke','stays','grab','power','gather'])assert.ok(!v[a])
 f[4].x[1]=2;input[4]=press;recover(s,input,3)
 f[4].x[1]=-2;s.time+=5;recover(s,input,3);assert.equal(input[4],press)
})
