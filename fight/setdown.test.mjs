import test from 'node:test'
import assert from 'node:assert/strict'
import {makeCrossing,lasts} from './crossing.mjs'
const doll=()=>({rig:{bones:new Float32Array(8*40).map((_,k)=>k%8<3?Math.sin(k)*.6:0)}}),pen=()=>{const l=[];return {l,glow:(...v)=>l.push(v)}}
const see=(c,p,t)=>{const q=pen(),hides=c.draw(q,{i:0,x:[0,2,0],puppet:p,time:t});return {hides,lines:q.l.length,bad:q.l.flat(3).some(v=>typeof v==='number'&&!Number.isFinite(v))}}
const set=(later)=>{const c=makeCrossing(),p=doll();c.keep(0,[0,2,0],p);assert.equal(c.goes(0,[0,242,0],[0,2,0],10,false,later),true);return {c,p}}
test('nobody is seen until the name of the place is gone, then they come down in their own light',()=>{const {c,p}=set(.6);for(const t of [10,10.3,10.59]){const s=see(c,p,t);assert.equal(s.hides,true);assert.equal(s.lines,0)}const s=see(c,p,10.6+lasts(240)*.6);assert.equal(s.hides,true);assert.ok(s.lines>0&&!s.bad)})
test('they are whole again a third of a second later, once',()=>{const {c,p}=set(.6);see(c,p,10.7);let t=10.7;while(see(c,p,t).hides&&t<13)t+=1/120;assert.ok(t<10.6+.34+.3,'whole at '+t);assert.equal(c.landed(0),true);assert.equal(c.landed(0),false)})
test('a jump without a wait begins at once, as before',()=>{const {c,p}=set(0);assert.ok(see(c,p,10+lasts(240)*.6).lines>0)})
test('a clock that went back leaves nobody unseen',()=>{const {c,p}=set(.6);assert.equal(see(c,p,2).hides,false)})
