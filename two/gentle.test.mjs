// Friends do not hurt each other when the arena is opened gentle. Without the word, every old fight stays the same, bit for bit.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from '../fight/arena.mjs'
import {makeGrid} from '../fight/law.mjs'
import {CELL,X,Y,Z} from '../fight/city.mjs'
const empty=()=>makeGrid(X,Y,Z,CELL),still={move:[0,0,0]}
const whole=f=>f.armour.cells.reduce((n,c)=>n+(c>0),0)
// Two friends and one rival in the open air. The friend stands right in the line from the first to the rival.
const three=(gentle,more={})=>arena({seed:5,city:empty(),whole:true,gentle,fighters:[{name:'One',side:'us',mind:false,x:[0,60,0]},{name:'Two',side:'us',mind:false,x:[12,60,0]},{name:'Foe',side:'them',mind:false,x:[40,60,0]}],...more})
const beam=gentle=>{const a=three(gentle),s=a.s;s.f[0].charge=4e7;const was=s.f.map(whole);let burnt=[];for(let i=0;i<150;i++){a.step([i===0?{...still,power:'beam'}:still,still,still]);burnt.push(...s.events.filter(e=>e.type==='burn'))}return {lost:s.f.map((f,i)=>was[i]-whole(f)),burnt,down:s.f.map(f=>f.down)}}
test('a beam goes past a friend and burns the rival behind',()=>{
  const old=beam(false),now=beam(true)
  assert.ok(old.lost[1]>0,'without the word the friend is burnt, as ever')
  assert.equal(now.lost[1],0);assert.ok(now.lost[2]>0,'the rival is burnt');assert.deepEqual([...new Set(now.burnt.map(e=>e.to))],[2])
})
test('a well knocks down a rival and not a friend',()=>{
  const go=gentle=>{const a=three(gentle),s=a.s;s.f[0].charge=4e7;const was=s.f.map(whole);let down=[0,0,0];for(let i=0;i<420;i++){a.step([i===0?{...still,power:'well'}:still,still,still]);s.f.forEach((f,k)=>down[k]=Math.max(down[k],f.down))}return {lost:s.f.map((f,i)=>was[i]-whole(f)),down}}
  const old=go(false),now=go(true);assert.ok(old.down[1]>0||old.lost[1]>0);assert.equal(now.lost[1],0);assert.equal(now.down[1],0);assert.ok(now.lost[2]+now.down[2]>0)
})
test('a friend who is thrown at a rival hurts the rival, and stands up unhurt',()=>{
  const go=gentle=>{const a=three(gentle),s=a.s;s.f[0].charge=4e7;s.f[1].x=[2.4,60,0];s.f[2].x=[26,60,0];const was=s.f.map(whole);let down=0,met=0
    for(let i=0;i<260;i++){const h=s.f[0].hold;a.step([h?{...still,throw:[1,.02,0]}:s.total.fling?still:{...still,grab:true,target:1},still,still]);down=Math.max(down,s.f[1].down);met+=s.events.filter(e=>e.type==='bump').length}
    return {lost:s.f.map((f,i)=>was[i]-whole(f)),down,met,flung:s.total.fling}}
  const now=go(true);assert.equal(now.flung,1);assert.ok(now.met>0,'they met');assert.equal(now.lost[1],0);assert.equal(now.down,0);assert.ok(now.lost[2]>0)
})
test('a friend’s thrown street and a torn wall pass a friend by',()=>{
  const city=empty();for(let y=0;y<34;y++)for(let z=66;z<78;z++)for(let x=66;x<71;x++)city.set(x,y,z,2)
  const go=gentle=>{const g=empty();g.cells.set(city.cells);const a=three(gentle,{city:g}),s=a.s;s.f[0].charge=4e7;s.f[1].x=[34,60,0];let on=[];for(let i=0;i<400;i++){a.step([i===0?{...still,power:'hurl'}:still,still,still]);on.push(...s.events.filter(e=>e.type==='pelt').map(e=>e.to))}return new Set(on)}
  assert.ok(go(false).has(1),'without the word it hits whoever is in the way');const now=go(true);assert.ok(!now.has(1));assert.ok(now.has(2))
})
test('without the word nothing has changed',()=>{
  const go=more=>{const a=arena({seed:11,whole:true,might:true,fighters:[0,1,2,3].map(i=>({side:i<2?'a':'b'})),...more});for(let i=0;i<900;i++)a.step([]);return a.print()}
  assert.equal(go({}),go({gentle:false}))
})
