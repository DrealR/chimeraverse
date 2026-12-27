// The ring of dust where somebody lands. It runs the very lines of play.mjs, with a pen that writes down where each puff would be.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const text=n=>readFileSync(new URL(n,import.meta.url),'utf8'),play=text('./play.mjs'),fn=play.match(/^function ringPuffs\(.*$/m)[0]
const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),unit=a=>{const l=len(a)||1;return a.map(v=>v/l)}
const draw=line=>{const out=[];new Function('add','cross','unit','cos','sin','PI','puff','x',fn+';'+line)(add,cross,unit,Math.cos,Math.sin,Math.PI,(at,v)=>out.push({at,v}),[10,3.4,-7]);return out}
const lands=play.match(/if\(g\.onFoot\)(ringPuffs\(.*?\))\}if\(!crossShow/)[1]
test('whoever arrives in a world on their feet lands in a ring of dust that can be seen',()=>{
  const puffs=draw(lands);assert.equal(puffs.length,10)
  for(const p of puffs)assert.ok([...p.at,...p.v].every(Number.isFinite),`a puff at ${p.at}`)
})
test('it is a ring: flat on the ground round your feet, as wide one way as the other, and it goes out and up',()=>{
  const feet=[10,2.4,-7],puffs=draw(lands),off=puffs.map(p=>add(p.at,feet,-1)),wide=off.map(len)
  assert.ok(Math.max(...wide)-Math.min(...wide)<1e-9&&wide[0]>.5,`${wide}`);assert.ok(off.every(o=>Math.abs(o[1])<1e-9))
  for(let i=0;i<10;i++){const v=puffs[i].v;assert.ok(v[1]>0);assert.ok(v[0]*off[i][0]+v[2]*off[i][2]>0)}
})
test('nobody asks for a ring of dust with a number where a direction belongs',()=>{
  for(const n of ['./play.mjs','./free.mjs'])for(const [all,to] of text(n).matchAll(/ringPuffs\((?:add\([^()]*\)|[a-z]+),([^,]+),/g))assert.ok(!/^[-\d.]+$/.test(to),`${n}: ${all}`)
})
