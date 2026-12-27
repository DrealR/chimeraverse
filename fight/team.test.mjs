import test from 'node:test'
import assert from 'node:assert/strict'
import {TEAM,strand,meeting,drawTeam} from './team.light.mjs'
import {makeMore,BESIDE} from './more.mjs'
import {styleOf} from './pour.law.mjs'
const pen=()=>{const all=[];return {all,glow:(...v)=>all.push(v),lamp:(...v)=>all.push(v)}},Q={from:[0,1,0],hand:[4.6,1,0],dir:[0,0,1],far:80,style:styleOf('wave'),hue:[.3,1.6,.4],eye:[0,3,-8],time:1}
test('the two lights are always across from each other, and never wider than a beam hits',()=>{for(let s=0;s<100;s+=3)for(const t of [0,.4,9]){const a=strand(0,s,t),b=strand(1,s,t);assert.ok(Math.hypot(...a)<=3.4);assert.ok(Math.abs(a[0]+b[0])<1e-9&&Math.abs(a[1]+b[1])<1e-9)}})
test('they start at the meeting place, so nothing jumps',()=>{assert.deepEqual(strand(0,0,5).map(v=>Math.abs(v)),[0,0]);assert.ok(Math.hypot(...strand(1,1,5))<.4)})
test('close to a wall they meet before it',()=>{const m=meeting([0,0,0],[0,0,1],10);assert.equal(m[2],5);assert.equal(meeting([0,0,0],[0,0,1],400)[2],TEAM.meets)})
test('every light in it is a number, and none is under nothing',()=>{for(const k of [1,.4])for(const calm of [false,true])for(const dir of [[0,0,1],[0,1,0],[.6,-.8,0]]){const p=pen();drawTeam(p,{...Q,dir,calm,k});assert.ok(p.all.length>20);for(const g of p.all)for(const v of g.flat())assert.ok(Number.isFinite(v),String(g))}})
test('a tired one draws nothing',()=>{const p=pen();drawTeam(p,{...Q,k:0});assert.equal(p.all.length,0)})
test('with less motion the light stands',()=>{const a=pen(),b=pen();drawTeam(a,{...Q,calm:true,time:1});drawTeam(b,{...Q,calm:true,time:2});assert.deepEqual(a.all.filter(g=>g[3]===7).at(-1),b.all.filter(g=>g[3]===7).at(-1))})
test('the law still counts them in: it is their light',()=>{assert.equal(typeof makeMore,'function');assert.equal(BESIDE,2)})
