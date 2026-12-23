// A body's paint has to come through weave's pictures as the number it went in with.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeView,look} from '../weave.mjs'
import {coats,GRID,PAINTS} from '../../fight/city.mjs'
import {worlds} from '../../fight/voyage.mjs'
import {fakeGL} from '../../fight/fakepage.mjs'
import {thingFS,lightFS} from './pass.mjs'
const js=t=>t.replace(/uint\((\w+)\)/g,'$1').replace(/\b(\d+)u\b/g,'$1').replace(/\bint\(/g,'(')
const write=new Function('part','vI','kind','fl','return '+js(/packN\(turn\(vQ,n\)\),(.*?),uint\(c\.x/.exec(thingFS)[1]).replaceAll('vI.x','vI[0]').replaceAll('vI.y','vI[1]')+'>>>0')
const read=n=>{const m=new RegExp(`\\b${n}=(int\\(g\\.z.*?\\))[,;]`).exec(lightFS({phone:false,count:false}));assert.ok(m,n);return new Function('g','return '+js(m[1]))}

test('the number, the kind, the heat and whose it is all come back whole, for every paint there is',()=>{
  const part=read('part'),id=read('id'),kind=read('kind'),by=read('by');for(let n=1;n<PAINTS;n++)for(const k of [2,3])for(const heat of [0,255])for(const fl of [0,3]){const z=write(200,[n,heat],k,fl),g={z};assert.deepEqual([part(g),id(g),kind(g),z>>>17&255,by(g)],[200,n,k,heat,fl],`paint ${n}`)}
})
test('a mesh keeps how open it is where a body keeps the top of its paint, and is still read right',()=>{
  const t=lightFS({}),said=/\bid=int\((g\.z.*?)\);(if\(kind>3\)[^;]*;)?/.exec(t),ask=new Function('g','kind',`let id=${js(said[1])};${said[2]??''}return id`)
  for(const kind of [4,5])for(const ao of [0,1,31])assert.equal(ask({z:(30<<8|kind<<14|ao<<27)>>>0},kind),30,`kind ${kind}, open ${ao}`)
})
test('the gold on both fighters is metal, by name',()=>{const t=lightFS({phone:false,count:false});for(const c of [coats.aster,coats.oro])assert.match(t,new RegExp(`id==${c.trim}\\b`));for(const m of t.matchAll(/\bid==(\d+)/g))assert.ok(+m[1]<GRID||Object.values(coats).some(c=>c.trim===+m[1]),m[0])})
test('its own table of colours holds every paint',()=>{
  const sent=[],{gl}=fakeGL();gl.getProgramParameter=(p,k)=>k===gl.LINK_STATUS?true:0;gl.texImage2D=(...a)=>{if(a[8] instanceof Float32Array&&a[4]===2)sent.push(a)};const v=makeView({getContext:()=>gl,clientWidth:640,clientHeight:360,width:640,height:360},{rung:5});sent.length=0;v.finish()
  v.begin();v.draw({eye:worlds[0].top.map((x,k)=>x+[0,60,30][k]),f:[0,0,-1],r:[1,0,0],fov:1,time:0,city:-1})
  assert.equal(sent.length,1);const [,,,w,,,,,d]=sent[0];assert.equal(w,PAINTS);for(let id=0;id<PAINTS;id++)for(const row of [0,1])assert.deepEqual([...d.slice((id+row*PAINTS)*4,(id+row*PAINTS)*4+4)],[...new Float32Array(look[id]?.slice(row*4,row*4+4)??4)],`paint ${id}`)
})
