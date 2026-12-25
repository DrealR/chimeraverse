import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from './arena.mjs'
import {beginInk,greatest,weight,HOLD,REST,HALF} from './greatest.mjs'
import {copy,back} from './kept.mjs'
const none={move:[0,0,0],boost:false,stroke:null,guard:false,power:null}
const set=()=>({tick:9,hold:0,ink:beginInk(),events:[],f:[{x:[0,3,0]},{x:[4,3,0]}]})
const hit=(chips,more={})=>({type:'hit',by:0,to:1,at:[2,3,0],energy:3e6,chips,...more})
test('an ordinary blow is an ordinary blow',()=>{const s=set();s.events=[hit(HALF-1,{energy:9e9}),hit(211,{braced:true}),{type:'dive',by:0,to:1,at:[0,0,0],energy:3e9,chips:66},{type:'burn',by:0,to:1,at:[0,0,0],energy:9e9,chips:9},{type:'through',what:'house',by:0,at:[0,0,0]},{type:'hit',at:[0,0,0]}];greatest(s);assert.equal(s.hold,0);assert.ok(!s.events.some(e=>e.type==='ink'))})
test('one that decides holds time and says where it came from',()=>{const s=set();s.events=[hit(HALF)];greatest(s);const e=s.events.at(-1);assert.equal(e.type,'ink');assert.equal(s.hold,HOLD);assert.deepEqual(e.dir,[1,0,0]);assert.deepEqual(e.at,[2,3,0]);assert.equal(e.of,'hit')})
test('of several the one that decides most, and a longer hold stays',()=>{const s=set();s.hold=.4;s.events=[hit(HALF),{type:'win',by:0,to:1,at:[4,3,0],energy:2e7}];greatest(s);assert.equal(s.events.at(-1).of,'win');assert.equal(s.hold,.4)})
test('not again for eight seconds, however hard they hit',()=>{const s=set();let n=0;for(let i=0;i<REST*3;i++){s.events=[hit(211)];greatest(s);n+=s.events.filter(e=>e.type==='ink').length}assert.equal(n,3)})
test('nobody there, no way known: it still has a direction',()=>{const s=set();s.events=[{type:'win',by:-1,at:[0,0,0]}];greatest(s);assert.deepEqual(s.events.at(-1).dir,[1,0,0])})
test('without the mark the fight is the same fight; with it nothing changes until the first one',()=>{
  const a=arena({pours:true,whole:true,seed:3}),b=arena({pours:true,whole:true,seed:3});b.s.ink=beginInk();let same=0,first=-1;for(let i=0;i<120*20;i++){a.step([]);b.step([]);if(b.s.events.some(e=>e.type==='ink')){first=i;break}if(i%60===0){assert.equal(a.print(),b.print());same++}}assert.ok(same>3||first>=0)})
test('back in time: the same hit is the same ink',()=>{
  const a=arena({minds:[false,false],pours:true,whole:true});a.s.ink=beginInk();a.step([none,none]);const was=copy([a]),go=()=>{const out=[];for(let i=0;i<30;i++){a.step([none,none]);if(i===5){a.s.events.push(hit(HALF));greatest(a.s)}out.push(a.s.hold,a.s.pace,...a.s.events.filter(e=>e.type==='ink').map(e=>e.seed))}return out};const one=go();back(was);assert.deepEqual(go(),one)})
test('what weighs most',()=>{assert.ok(weight({type:'win'})>weight({type:'through',what:'world'}));assert.ok(weight({type:'through',what:'body'})>weight({type:'dive',energy:9e9,chips:150}));assert.equal(weight({type:'swing',energy:9e9,chips:200}),0)})
test('the mark is half of a whole body, and a dive from any height is not that',()=>{
  const down={move:[0,-1,0],boost:true},still={move:[0,0,0]};for(const from of [120,500]){const a=arena({seed:5,minds:[false,false],pours:true,whole:true,might:true,grabs:true,dives:true}),s=a.s,[f,o]=s.f;s.ink=beginInk();assert.equal(HALF,Math.ceil(o.armour.cells.reduce((n,c)=>n+(c>0),0)/2))
    for(const [q,x] of [[f,0],[o,2.5]]){q.x=[x,from,0];q.p=[0,0,0];q.v=[0,0,0]}let dives=0;for(let i=0;i<1400&&!dives;i++){a.step([f.hold?down:{move:[0,0,0],grab:i<30,target:1},still]);for(const e of s.events)if(e.type==='dive')dives++}assert.equal(dives,1);assert.equal(s.ink.n,0,'from '+from)}})
