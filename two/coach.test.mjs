import test from 'node:test'
import assert from 'node:assert/strict'
import {makeCoach} from './coach.mjs'
import {makeMatch} from './match.mjs'
import {makeSeats} from './seats.mjs'
import {makeGrid} from '../fight/law.mjs'
import {CELL,X,Y,Z} from '../fight/city.mjs'
const set=()=>{const seats=makeSeats(),m=makeMatch({level:'easy',seed:1,city:makeGrid(X,Y,Z,CELL)});m.take(0);m.take(1);const h=[seats.hand('keys:left'),seats.hand('keys:right')];while(m.phase==='count')m.step(h,Math.PI);return {m,h,c:makeCoach({hold:0})}}
const settle=(c,m,p,h)=>{let w;for(let i=0;i<3;i++)w=c.word(m,p,h);return w}
test('far from everybody the first word is to fly there, near a rival it is to strike',()=>{const {m,h,c}=set();m.s.f[2].x=[80,46,-46];m.s.f[3].x=[90,46,-46];m.s.f[0].x=[0,46,-46];assert.equal(settle(c,m,0,h[0]).keys[0],'move');m.s.f[2].x=[12,46,-46];assert.equal(settle(c,m,0,h[0]).keys[0],'strike')})
test('what somebody has done three times is not said again, and the next thing is',()=>{const {m,h,c}=set();m.s.f[2].x=[...m.s.f[0].x].map((v,k)=>v+(k?0:7));m.deeds[0].strike=3;assert.equal(settle(c,m,0,h[0]).keys[0],'grab');m.deeds[0].grab=2;m.s.f[0].charge=3e7;assert.equal(settle(c,m,0,h[0]).keys[0],'beam');m.deeds[0].beam=2;m.deeds[0].guard=2;m.deeds[0].hurl=2;assert.equal(settle(c,m,0,h[0]),null)})
test('a friend who fell comes before everything, and holding somebody says throw',()=>{const {m,h,c}=set();m.s.f[1].out=true;m.s.f[1].x=[60,3,-46];assert.match(settle(c,m,0,h[0]).text,/friend/);m.s.f[1].out=false;m.s.f[0].hold={to:2};assert.match(settle(c,m,0,h[0]).text,/[Tt]hrow/)})
test('nobody who has fallen is told to do anything',()=>{const {m,h,c}=set();m.s.f[0].out=true;assert.equal(settle(c,m,0,h[0]),null)})
