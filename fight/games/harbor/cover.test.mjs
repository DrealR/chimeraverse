import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=n=>readFileSync(new URL(n,import.meta.url),'utf8')
// The fourth number of the picture says who may be smeared: 1 a wall, 2 open sky or sea, 0 somebody.
// passing.mjs turns a wall that flies past into a long look. A fighter marked as a wall was painted over with the sky behind it.
test('every paint a fighter wears says somebody, never a wall',()=>{
  for(const [file,line] of [['./enamel.mjs',/col=vec4\(c,([^)]*)\);/g],['./rush-plates.mjs',/col=vec4\(tint,([^)]*)\);/g]]){
    const all=[...read(file).matchAll(line)];assert.ok(all.length>0,file);for(const m of all)assert.equal(Number(m[1]),0,file)}
})
test('the long look still leaves out whatever says somebody',()=>{const t=read('../../passing.mjs');assert.match(t,/float k=uPassSmear[^;]*clamp\(c\.a,0\.,1\.\);/)})
