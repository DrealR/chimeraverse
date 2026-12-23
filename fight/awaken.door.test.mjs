// The last door. Two roads reach it, and pain is not one of them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {draw} from './minds.mjs'
import * as A from './awaken.mjs'
import {world} from './awaken.world.mjs'
import {cases} from './awaken-rattle/cases.mjs'
import * as rattle from './awaken-rattle/laws.mjs'

const nothing=()=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null})
const stood=Array.from({length:200},()=>[A.whens.indexOf('friend'),A.dids.indexOf('stand'),0,0])
const thin=(f,left)=>{const n=f.armour.cells.reduce((k,c)=>k+(c>0),0);let cut=Math.floor(n*(1-left));for(let i=0;i<f.armour.cells.length&&cut>0;i++)if(f.armour.cells[i]){f.armour.cells[i]=0;cut--}}
// A foe draws on Mei. `me` says what the one beside her does. Then the round ends and everybody rises.
function given({me,path=stood,at=1,also=()=>{},x=[12,75,0],friends=['Mei']}={}){
  const foe=s=>s.tick===4?{...nothing(),stroke:draw('right',110),target:at}:s.tick>200&&s.phase==='fight'?{...nothing(),target:1}:nothing()
  const w=world({seed:1,fighters:[{name:'Me',side:'A',mind:me,x},{name:'Mei',side:'A',mind:false,x:[0,70,0]},{name:'Foe',side:'B',mind:foe,x:[32,70,0]}],lives:[{name:'Me',friends,path}]})
  thin(w.s.f[0],.345);let out=-1
  for(let i=0;i<400;i++){w.step();also(w);if(w.s.events.some(e=>e.type==='out'&&e.to===0))out=w.s.tick}
  if(out>0){thin(w.s.f[2],.2);w.s.f[2].bitten=true;for(let i=0;i<120*40&&w.s.round===1;i++)w.step()} // the friend and the city end the round
  return {w,out}
}
// Fly onto the line and brake there, as a hand on a stick would.
const between=s=>{const f=s.f[0],d=[12,70,0].map((v,k)=>(v-f.x[k])*.5-f.v[k]*.02),l=Math.hypot(...d);return s.tick>5&&s.tick<60?{...nothing(),move:l>1?d.map(v=>v/l):d}:nothing()}

test('the two rules are the answers that were written before them',()=>{
  for(const k of ['door','stays'])for(let a=0;a<256;a++)for(let b=0;b<256;b++)if(rattle[k](a,b)!==cases[k](a,b))assert.fail(k+' '+a+' '+b)
})
test('a fall that was given for somebody opens the last door, once they have risen',()=>{
  const {w,out}=given({me:between});assert.ok(out>0,'nobody fell');assert.equal(w.s.round,2)
  const d=A.door(w.lives[0]);assert.deepEqual(d,{open:true,road:'gift',for:'Mei'})
})
test('the same fall opens nothing when the blow was their own, or when they never chose it',()=>{
  const own=given({me:between,at:0});assert.ok(own.out>0,'nobody fell');assert.equal(A.door(own.w.lives[0]).open,false)
  const idle=given({me:false,x:[9,70,0]});assert.ok(idle.out>0);assert.equal(A.door(idle.w.lives[0]).open,false)
})
test('it opens nothing for somebody asleep, and nothing before they rise',()=>{
  const {w,out}=given({me:between,path:[]});assert.ok(out>0);assert.equal(A.door(w.lives[0]).open,false)
  let early=null;given({me:between,also:q=>{if(q.s.events.some(e=>e.type==='out'))early=A.door(q.lives[0]).open}});assert.equal(early,false)
})
test('a fall gives nothing but the door: no height, no share, and a second one gives nothing at all',()=>{
  const l=A.life({name:'Me',friends:['Mei'],path:stood}),g=A.life({...l,gave:0});assert.equal(A.awaken(g).height,A.awaken(l).height);assert.deepEqual(A.awaken(g).rules,A.awaken(l).rules);assert.notEqual(A.mark(g),A.mark(l))
  assert.throws(()=>A.life({...l,gave:1}));assert.throws(()=>A.life({...l,gave:'all'}))
})
test('one answer missing keeps it shut, whichever one it is',()=>{
  const all=Object.fromEntries(A.FACTS.map(k=>[k,true]));assert.equal(A.opens(0,all),2);assert.equal(A.opens(0,null),0);assert.equal(A.opens(.59,{}),0);assert.equal(A.opens(.6,{}),1)
  for(const k of A.FACTS)for(const v of [false,undefined,1,'yes'])assert.equal(A.opens(.5,{...all,[k]:v}),0,k)
})
test('the long road opens the same door with no fall at all',()=>{
  const path=[];for(let i=0;i<900;i++){const k=i%5;path.push([[1,2,9,6,4][k],[10,11,8,9,0][k],0,0])}
  const l=A.life({name:'Me',friends:['Mei'],path}),w=A.awaken(l);assert.ok(w.height>=.6,w.height+'');assert.deepEqual(A.door(l),{open:true,road:'long',for:null})
  assert.equal(A.door(A.life({...l,path:path.slice(0,60)})).open,false)
})
test('a life that already names all the friends it can hold still has room for the one a fall was given for',()=>{
  const {w,out}=given({me:between,friends:Array.from({length:A.FRIENDS},(_,i)=>'P'+i)});assert.ok(out>0,'nobody fell')
  assert.deepEqual(A.door(A.life(w.lives[0])),{open:true,road:'gift',for:'Mei'})
})
