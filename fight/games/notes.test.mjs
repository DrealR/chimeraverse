// What landed and how far the other blows missed.
import test from 'node:test'
import assert from 'node:assert/strict'
import {games} from './games.mjs'
import {makeTries} from './tries.mjs'
import {REACH} from '../arena.mjs'
const CUT=[[0,0,0],[1,0,.1]],{hypot}=Math
// Somebody who flies at the nearest one and strikes, with the other two called out.
const pilot=(g,k)=>{const f=g.s.f[g.own],foe=g.s.f.filter(o=>o!==f&&!o.out&&o.side!==f.side).sort((a,b)=>hypot(...a.x.map((v,j)=>v-f.x[j]))-hypot(...b.x.map((v,j)=>v-f.x[j])))[0];if(!foe)return {};const d=foe.x.map((v,j)=>v-f.x[j]),l=hypot(...d)||1;return {seat:g.own,move:d.map(v=>v/l),target:foe.i,boost:l>30,gather:l>60,stroke:l<9&&k%30===0?CUT:null,power:k%420===419?'beam':null,...(k%600===240?{own:true}:null)}}

test('the list says what you and your other two tried, what landed and by how much the rest went past',()=>{
  const g=games({seed:5,many:10,own:{name:'Aster'}}),t=makeTries({g,i:0});let hits=0,swings=0
  for(let k=0;k<120*25&&!g.result&&!g.s.f[0].out;k++){g.step(pilot(g,k));t.after();for(const e of g.s.events){if(e.by===0&&e.type==='hit')hits++;if(e.by===0&&e.type==='swing')swings++}}
  t.close();const sum=t.sum(),of=k=>sum.find(w=>w.way===k),blade=(of('blade')?.landed??0)+(of('ram')?.landed??0);console.log('# '+t.lines().join(' '))
  assert.equal(blade,hits,'every blow that landed is in it');assert.ok((of('blade')?.tried??0)+(of('ram')?.tried??0)>=swings);assert.ok(swings>3)
  for(const w of sum)assert.ok(w.landed+w.guarded+w.missed<=w.tried);const miss=t.all.filter(r=>r.how==='missed'&&r.m!==undefined);for(const r of miss)assert.ok(r.m>=0&&r.beside>=0)
})
test('a blow at the empty air says how far away the nearest one was',()=>{
  const g=games({seed:5,many:3,own:{name:'Aster'}}),t=makeTries({g,i:0}),f=g.s.f[0];for(let k=0;k<30;k++)g.step({seat:0})
  // From nearer than about a hundred metres a blow flies at whoever it means and lands: that is the ram.
  Object.assign(f,{x:[0,150,0],v:[0,0,0]});Object.assign(g.s.f[1],{x:[0,150,-144.6],v:[0,0,0]});Object.assign(g.s.f[2],{x:[90,150,90],v:[0,0,0]});for(const o of [g.s.f[1],g.s.f[2]])o.pause=3
  const stay=()=>{Object.assign(g.s.f[1],{x:[0,150,-144.6],v:[0,0,0]});Object.assign(g.s.f[2],{x:[90,150,90],v:[0,0,0]})}
  // The diagonal rival starts 127.3 m away, closer than the one 144.6 m
  // in front. Measure closest approach until the miss is reported.
  let next=null
  for(let k=0;k<100;k++){
    g.step({seat:0,stroke:k===0?CUT:null})
    if(!t.all.length&&(next||g.s.events.some(e=>e.type==='swing'&&e.by===0))){
      for(const o of g.s.f.slice(1)){
        const d=hypot(...o.x.map((x,j)=>x-f.x[j]))
        if(!next||d<next.d)next={d,i:o.i}
      }
    }
    t.after();stay()
  }
  const r=t.all[0];assert.equal(r?.way,'blade',JSON.stringify(r));assert.equal(r.how,'missed');assert.equal(r.beside,next.i);assert.equal(r.m,Math.round(10*(next.d-REACH))/10);assert.ok(r.m>5&&r.m<141,`${r.m} m`)
})
