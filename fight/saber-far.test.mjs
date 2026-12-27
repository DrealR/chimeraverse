// Your own blade comes when you call it, from anywhere, while you stand, while you fly fast and while you turn.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from './arena.mjs'
const idle={move:[0,0,0]},len=a=>Math.hypot(...a),sub=(a,b)=>a.map((x,i)=>x-b[i])
const open=(o={})=>arena({seed:5,minds:[false,false],whole:true,might:true,grabs:true,dives:true,drops:true,...o})
const far=(where,{light=4e7,at=[0,60,0]}={})=>{const a=open(),f=a.s.f[0];f.x=[...at];f.v=[0,0,0];f.p=[0,0,0];f.charge=light;a.arms().open(f);const t=a.arms().things[0];t.x=[...where];t.v=[0,0,0];t.rest=true;t.from=-1;t.age=9;return a}
const calls=(a,how,move=()=>({}),secs=4)=>{let v=0;for(let i=1;i<=secs*120;i++){const f=a.s.f[0],t=a.arms().things[0];a.step([{...idle,call:how,...move(i/120)},idle]);if(t.by===0)return {after:i/120,v:len(sub(t.v,f.v)),light:f.charge};v=len(sub(t.v,f.v))}return {after:Infinity,far:len(sub(a.arms().things[0].x,a.s.f[0].x))}}
const places={'27 kilometres':[27158,.2,-2285],'one street':[60,.2,30],'above':[0,2400,0],'the sea':[-9000,-20,4000]}
for(const how of [0,true])for(const [n,x] of Object.entries(places))test(`called ${how===true?'by holding':'by a tap'} from ${n}, it is in the hand soon`,()=>{const r=calls(far(x),how);assert.ok(r.after<2,JSON.stringify(r))})
for(const how of [0,true])test(`called ${how===true?'by holding':'by a tap'} while flying as fast as it goes and turning`,()=>{const r=calls(far(places['27 kilometres']),how,t=>({move:[Math.cos(t*2),.2,Math.sin(t*2)],boost:true}));assert.ok(r.after<2.5,JSON.stringify(r))})
for(const how of [0,true])test(`called ${how===true?'by holding':'by a tap'} with no light left: slower is fine, never is not`,()=>{const r=calls(far(places['27 kilometres'],{light:0}),how,undefined,5);assert.ok(r.after<4,JSON.stringify(r))})
