// A real fight to try the light that does not end in. Only for the tests here.
import assert from 'node:assert/strict'
import {arena,STEP,FULL} from '../arena.mjs'
import {worlds,heart} from '../voyage.mjs'
import {near as townOf} from '../skyline.mjs'
import {nothingBroken} from './breaker.mjs'
export const len=a=>Math.hypot(...a),sub=(a,b)=>a.map((v,k)=>v-b[k]),unit=a=>a.map(v=>v/len(a))
export const N=[0,0,0],near=(a,b,e,m='')=>assert.ok(Math.abs(a-b)<=e,`${m} ${a} is not ${b}`)
export const blocks=s=>s.grid.cells.reduce((n,c)=>n+(c>0),0)+s.loose.n+s.slabs.reduce((n,q)=>n+q.blocks.length,0)
export function game({minds=[false,false],seed=5,up=true}={}){const broken=nothingBroken(worlds.length),a=arena({seed,endless:{broken,worlds,heart:heart.at},climb:{home:0,worlds},minds,pours:true,whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,things:true,seas:true,wakes:true,city:townOf(worlds[0].key,worlds[0].seed).grid}),s=a.s;s.climb&&(s.climb.atoms[0]=s.climb.atoms[1]=12);if(up)for(const i of [0,1])a.climb().fly(i,true);for(let i=0;i<900&&s.phase!=='fight';i++)a.step([{},{}]);const log=[];return {a,s,log,broken,step(u){a.step(u);for(const e of s.events)log.push({...e,t:s.time});return s}}}
export const has=(g,t,f=()=>true)=>g.log.filter(e=>e.type===t&&f(e)),still={move:N}
export const place=(g,x,o)=>{g.s.f[0].x=[...x];g.s.f[1].x=[...o];for(const f of g.s.f){f.p=[0,0,0];f.v=[0,0,0]}}
// Hold until all of it is in, then let go and aim with `along`.
export function all(g,along,{other=()=>still,hold=9,after=0,charge=FULL}={}){const s=g.s;s.f[0].charge=charge;const T=s.time;let let_=null;for(let i=0;i<120*hold&&!(let_&&s.time-let_>after);i++){const p=s.f[0].last?.phase;if(p==='all'&&s.f[0].last.age>.3&&let_===null)let_=s.time;g.step([{move:N,gather:let_===null,pouring:let_===null,power:i===0?'beam':null,along},other(s,let_)])}return let_===null?null:let_-T}
export {worlds,FULL}
