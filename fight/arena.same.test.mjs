import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,still} from './arena.mjs'

// The two-fighter fight must not move by one bit while the arena learns to hold a crowd.
// These prints were taken from the arena before that change.
// They read the raw bits of every number a fighter, a block, a beam and an event carries, on every step.
// Math.sin, exp and hypot belong to the engine, so a new engine may move all of them together (made on Node 25.2.1).
const num=new Float64Array(1),bits=new Uint32Array(num.buffer)
function ink(){
  let h=2166136261
  const word=w=>{h=Math.imul(h^w,16777619)>>>0},n=v=>{num[0]=v;word(bits[0]);word(bits[1])}
  return {n,all:a=>{for(const v of a)n(v)},text:t=>{for(let i=0;i<t.length;i++)word(t.charCodeAt(i))},end:()=>h}
}
export function trace(a,steps,inputs){
  const k=ink(),L=a.s.loose
  for(let i=0;i<steps;i++){
    a.step(inputs?.(i,a.s));const s=a.s
    k.n(s.time);k.n(s.pace);k.n(s.hold);k.n(s.round);k.all(s.wins);k.text(s.phase);k.text(JSON.stringify(s.events))
    for(const f of s.f){for(const v of [f.x,f.p,f.v,f.face])k.all(v);k.all([f.charge,f.guard,f.guardWait,f.down,f.wait,f.sore,f.combo,f.chips.length]);k.text(f.act?`${f.act.shape}${f.act.left}${f.act.live}`:'-');k.n(f.act?.tip??0)}
    k.all([L.n,s.falling.length,s.slabs.length,s.shocks.length,s.beams.length,s.wells.length]);for(const b of s.beams){k.all(b.from);k.all(b.dir);k.n(b.head);k.n(b.energy)}
    for(const q of s.slabs){k.all(q.at);k.n(q.angle);k.n(q.blocks.length)}
    if(i%30===29){for(let n=0;n<L.n;n++){k.n(L.id[n]);k.n(L.home[n]);k.n(L.mode[n]);k.n(L.age[n])}for(let n=0;n<L.n*3;n++){k.n(L.x[n]);k.n(L.v[n])}k.n(a.city());for(const f of s.f){k.all(f.armour.cells);for(const c of f.chips)k.all(c.x)}}
  }
  k.n(a.print());return k.end().toString(16)
}
// One hand and one mind: every power, a held guard, strokes and a boost, on a fixed beat.
const strokes=[[[0,0,0],[1,0,.12]],[[0,0,0],[0,1,.09]],[[0,0,0],[.5,.9,.05],[1,0,.1],[0,0,.15]],[[0,1,0],[0,0,.1]]]
export const beat=i=>[{...still,move:[Math.sin(i/90),Math.cos(i/70)*.4,Math.cos(i/90)],boost:i%400<120,guard:i%170>140,stroke:i%110===20?strokes[(i/110|0)%4]:null,power:i%300===5?['beam','well','hurl','step'][(i/300|0)%4]:null},null]
const today={'5':'8faac36','9':'5ce30e82','21':'7eef3e24','long 9':'dec7c66b','hand 3':'46a338ac','two hands 7':'a2c17046','mirror 1':'39a6eafb'}
const make={
  '5':()=>trace(arena({seed:5,minds:[true,true]}),2400),
  '9':()=>trace(arena({seed:9,minds:[true,true]}),2400),
  '21':()=>trace(arena({seed:21,minds:[true,true]}),2400),
  'long 9':()=>trace(arena({seed:9,minds:[true,true]}),5400),
  'hand 3':()=>{const a=arena({seed:3});return trace(a,2400,i=>{a.s.f[0].charge+=9e4;return beat(i)})},
  'two hands 7':()=>{const a=arena({seed:7,minds:[false,false]});return trace(a,1800,i=>{a.s.f[1].charge+=9e4;return [beat(i)[0],{...beat(i+55)[0],guard:i%40<24}]})},
  'mirror 1':()=>{const a=arena({seed:1,minds:[false,false]});return trace(a,900,i=>{for(const f of a.s.f)f.charge+=2e5;const g={...still,guard:i%60<30,power:i%60===2?'beam':null};return [g,{...g,power:i%60===20?'beam':i%180===50?'well':null}]})}
}
for(const name of Object.keys(make))test('two fighters, bit for bit: '+name,()=>assert.equal(make[name](),today[name]))
