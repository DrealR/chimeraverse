import test from 'node:test'
import assert from 'node:assert/strict'
import {makeKnockShow,TRACK,MARK} from './knock.page.mjs'
const rig=(o={})=>{const puffs=[],sparks=[],felt=[],heard=[];const show=makeKnockShow({puff:(...a)=>puffs.push(a),spark:(...a)=>sparks.push(a),feel:(a,b)=>felt.push([a,b]),sound:e=>heard.push(e),r:()=>.5,...o});return {show,puffs,sparks,felt,heard}}
const slide=(speed,by=1)=>({type:'scrape',at:[3,0,4],speed,way:[speed,0,0],mat:6,by}),wall=(speed,by=1)=>({type:'crash',knocked:true,at:[3,9,4],speed,way:[-1,0,0],mat:2,by})
test('a slide leaves two dark lines that stay, and dust that does not',()=>{const g=rig();g.show.hear([slide(30)],{time:1});const marks=g.puffs.filter(p=>p[5]===MARK);assert.equal(marks.length,2);for(const m of marks){assert.equal(m[4],TRACK);assert.deepEqual(m[1],[0,0,0],'it lies still')}assert.ok(g.puffs.length>2);assert.ok(g.puffs.filter(p=>p[5]!==MARK).every(p=>p[4]<2&&p[1][0]<0),'dust is thrown back, against the way')})
test('slow feet leave nothing',()=>{const g=rig();g.show.hear([slide(4)],{time:1});assert.equal(g.puffs.length,0)})
test('faster is darker, never brighter',()=>{const of=v=>{const g=rig();g.show.hear([slide(v)],{time:1});return g.puffs.find(p=>p[5]===MARK)[6]};assert.ok(of(40)>of(12));assert.ok(of(900)<=.64+1e-9)})
test('a slide is heard three or four times a second, not sixty',()=>{const g=rig();for(let i=0;i<60;i++)g.show.hear([slide(20)],{time:1+i/60});assert.ok(g.heard.length>=3&&g.heard.length<=4,String(g.heard.length))})
test('a wall: harder is more, and the one who hits it feels it most',()=>{const of=(v,me)=>{const g=rig();g.show.hear([wall(v)],{time:1},me);return g};assert.ok(of(60,1).puffs.length>of(14,1).puffs.length);assert.ok(of(60,1).felt[0][1]>of(60,0).felt[0][1]);const old=rig();old.show.hear([{type:'crash',at:[0,0,0],speed:90}],{time:1});assert.equal(old.puffs.length,0,'the old crash has its own picture')})
test('for quiet eyes: no shake, no sparks, and still a track',()=>{const g=rig({calm:true});g.show.hear([slide(40,0),wall(60,0)],{time:1},0);assert.equal(g.felt.length,0);assert.equal(g.sparks.length,0);assert.ok(g.puffs.some(p=>p[5]===MARK))})
test('half a message draws nothing and breaks nothing',()=>{const g=rig();g.show.hear([{type:'scrape'},{type:'crash',knocked:true},{type:'scrape',at:[NaN,0,0],speed:30,way:[1,0,0]},null],{time:1});assert.equal(g.puffs.length,0)})
