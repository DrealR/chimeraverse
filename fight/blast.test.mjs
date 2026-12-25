// Both pictures draw the sky with one program. Whatever that program asks for, both have to give it.   node fight/blast.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {skyFS} from './light.mjs'
import {planetOf,feed} from './planet/planet.glsl.mjs'
const text=n=>readFileSync(new URL(n,import.meta.url),'utf8')
const asked=()=>[...new Set([...skyFS.matchAll(/uniform\s+\w+\s+([^;]+);/g)].flatMap(m=>m[1].split(',').map(v=>v.trim().replace(/\[.*/,''))))]
const given=src=>{const line=src.split('\n').find(l=>/use\(S\.sky,E,\{/.test(l));assert.ok(line,'the sky is drawn');return line}
feed([{age:12,mend:null,k:0,by:-1,hole:[0,1,0],out:[0,-1,0]},null,null])
const planet=Object.keys(planetOf([0,1,2],[{at:[0,-6000,0],R:6000},{at:[9e4,0,0],R:1},{at:[0,0,9e4],R:1}],[0,9000,0]))
for(const n of ['./view.mjs','../matter/weave.mjs'])test(n+' gives the sky everything it asks for',()=>{
  assert.ok(planet.includes('uKb')&&planet.includes('uKp'));const line=given(text(n)),day=['uSun','uSunCol','uZen','uHorA','uHorB','uGnd','uDay']
  const missing=asked().filter(u=>!day.includes(u)&&!line.includes(u+':')&&!(planet.includes(u)&&line.includes('...planetOf(')))
  assert.deepEqual(missing,[])
})
