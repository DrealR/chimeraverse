// What the shaders say, read as text. The pictures are looked at by eye; these are the faults an eye finds too late.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as L from './light.mjs'
import {NEAR,FULL} from '../../fight/clearing.mjs'
import {KIN} from '../skin/plan.mjs'
import {COPE,DRUM,IRON,WOOD,LAMP} from './bench.mjs'
const parts=(s,i)=>{const l=[];let d=0,a=i;for(;;i++){const c=s[i];if('([{'.includes(c))d++;else if(')]}'.includes(c)){if(!d){l.push(s.slice(a,i));return l}d--}else if(c===','&&!d){l.push(s.slice(a,i));a=i+1}}}
const texts=Object.entries(L).filter(([,v])=>typeof v==='string')
test('no soft step runs backwards: a card may answer that with anything',()=>{
  let n=0;for(const [k,s] of texts)for(const m of s.matchAll(/\bsmoothstep\(/g)){const [a,b]=parts(s,m.index+m[0].length).map(Number);if(!Number.isFinite(a)||!Number.isFinite(b))continue;n++;assert.ok(a<b,`${k}: smoothstep(${a},${b}`)}assert.ok(n>30)
  assert.equal(L.forward('x*smoothstep(.36,.30,abs(d-(.5)))+smoothstep(0.,1.,y)'),'x*(1.-smoothstep(.30,.36,abs(d-(.5))))+smoothstep(0.,1.,y)')
})
test('every bracket closes',()=>{for(const [k,s] of texts)for(const [a,b] of ['()','{}','[]'])assert.equal(s.split(a).length,s.split(b).length,k+' '+a)})
test('no bad number leaves a wall or a broken piece: the water would spread it',()=>{
  for(const [name,s] of [['walls',L.wallFS],['pieces',L.lumpFS]]){const out=s.match(/oC=vec4\([^;]*/g);assert.equal(out.length,1,name);assert.match(out[0],/^oC=vec4\(daylightReal\(/,name)}
  for(const s of [L.wallVS,L.wallFS])assert.ok(!/normalize\([av]Way\)/.test(s),'a direction of no length has none')
})
test('a tower that falls onto the lens gives way before it, by the distances the fight keeps for loose blocks, and a wall that stands does not',()=>{
  const m=L.wallFS.match(/float show=uLoose>\.5\|\|uWait==2\?uShow\*smoothstep\(([\d.]+),([\d.]+),length\(vP\)\):uShow;\s*if\(show<1\.&&/);assert.ok(m);assert.equal(+m[1],NEAR);assert.ok(+m[2]>NEAR&&+m[2]<=FULL)
})
test('what the join makes has numbers of its own: a sheet of glass must never be painted as a coping stone',()=>{
  const mine=[COPE,DRUM,IRON,WOOD,LAMP],hers=Object.values(KIN);assert.equal(new Set([...mine,...hers]).size,mine.length+hers.length);for(const k of mine)assert.ok(k<98,'one byte, and below the two that are never drawn')
  for(const k of [...mine,KIN.slope,KIN.strip])assert.equal(L.wallFS.split(`kin==${k})`).length-1,1,'one paint for '+k)
  assert.match(L.wallFS,/\*\(1\.-step\(\.5,house\.y\)\)/,'no window in a steel belt')
})
test('a shader only calls what it has already heard of: a card refuses the whole city otherwise, and the blocks come back',()=>{
  const own='float int uint bool vec2 vec3 vec4 ivec2 ivec3 ivec4 uvec2 bvec3 mat2 mat3 mat4 if for while return switch layout defined abs acos all any asin atan ceil clamp cos cross dFdx dFdy distance dot equal exp exp2 faceforward floor fract fwidth greaterThan greaterThanEqual inverse inversesqrt isinf isnan length lessThan log log2 matrixCompMult max min mix mod normalize not notEqual outerProduct pow radians reflect refract round sign sin smoothstep sqrt step tan texelFetch texture textureLod textureGrad textureSize transpose trunc uintBitsToFloat floatBitsToUint floatBitsToInt intBitsToFloat'.split(' '),said=[];let n=0
  for(const [k,raw] of texts){if(!raw.includes('void main('))continue;const s=raw.replace(/\/\/[^\n]*/g,'').replace(/\/\*[^]*?\*\//g,''),known=new Set(own)
    for(const m of s.matchAll(/(?:#define\s+(\w+)\()|(?:\b(?:float|u?int|bool|void|[iu]?vec[234]|mat[234]|[A-Z]\w*)\s+(\w+)\s*\((?=[^()]*\)\s*\{))|(?:\bstruct\s+(\w+))|(?:\b([A-Za-z_]\w*)\s*\()/g)){const made=m[1]??m[2]??m[3];if(made)known.add(made);else{n++;if(!known.has(m[4]))said.push(`${k} calls ${m[4]}() at line ${s.slice(0,m.index).split('\n').length}`)}}
  }
  assert.ok(n>300);assert.deepEqual(said,[])
})
