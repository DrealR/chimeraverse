import test from 'node:test'
import assert from 'node:assert/strict'
import {thrown,rays,which} from './thrown.mjs'
import {flower} from './sheet.mjs'
import {arena} from './arena.mjs'
const hold=(x={})=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null,...x})
function clash({push,steps,draw}){const a=arena({seed:5,minds:[false,false],whole:true}),s=a.s;s.f[0].x=[-25,70,0];s.f[1].x=[25,70,0];for(const f of s.f)f.charge=4e7;for(let i=0;i<steps;i++){const p=push(i);a.step([0,1].map(k=>hold({power:i===0?'beam':null,...p[k]})));draw(a,i)}return a}
const dice=(s=7)=>()=>(s=(s*16807)%2147483647)/2147483647,tint=()=>[1,.5,.2]
const catcher=()=>{const l={flash:[],spark:[],puff:[]};return {l,out:{flash:(...a)=>l.flash.push(a),spark:(...a)=>l.spark.push(a),puff:(...a)=>l.puff.push(a)}}}
test('what a clash throws goes out along its own sheet, and the blow is where the loser is',()=>{
  let met;clash({push:()=>[{lean:1.6},{lean:.25}],steps:240,draw:(a,i)=>{if(i===239)met=a.look()}});const q=met[0],f=flower(q);assert.ok(f&&Math.abs(f.lean)>.2)
  for(const d of rays(q,40,dice())){assert.ok(Math.abs(Math.hypot(...d)-1)<1e-6);assert.ok(Math.abs(d.reduce((n,v,i)=>n+v*f.axis[i],0)-f.lean)<1e-6,'each at the angle of the sheet')}
  const c=catcher(),felt=thrown({type:'seam-burst',at:q.at,by:0,to:1},{met,tint,r:dice(),out:c.out,body:i=>i===1?[9,9,9]:null});assert.deepEqual(c.l.flash[0][0],[9,9,9]);assert.ok(felt.kick===1&&c.l.spark.length<=40&&c.l.puff.length<=16)
  assert.ok(c.l.spark.every(s=>s[3]>=.1),'thick enough not to look like string');assert.equal(which(met,[900,0,0]),null)
})
test('no meeting, nobody to hit, an event of another kind, or a place that is no place',()=>{
  for(const t of ['open','warning','reached','burst','away','join']){const c=catcher();thrown({type:'seam-'+t,at:[1,2,3],by:0},{tint,r:dice(),out:c.out});for(const l of Object.values(c.l))for(const a of l)for(const v of a.flat())assert.ok(Number.isFinite(v))}
  const c=catcher();for(const e of [{type:'hit',at:[0,0,0]},{type:'seam-burst'},{type:'seam-burst',at:[NaN,0,0]},{at:[0,0,0]}])assert.equal(thrown(e,{tint,r:dice(),out:c.out}),null);assert.equal(c.l.spark.length,0)
})
