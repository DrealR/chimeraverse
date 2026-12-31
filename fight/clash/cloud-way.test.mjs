import test from 'node:test'
import assert from 'node:assert/strict'
import {matterWay} from '../clearview.law.mjs'
import {clearAt,seesOf,whiteOf,WAY} from './cloud-way.mjs'
import {sources,blastOf} from '../meeting.light.mjs'
const near=(a,b,e,m)=>assert.ok(Math.abs(a-b)<e,`${m}: ${a} and ${b}`)
// Ten seconds into the round: tick 600, from the lens. A clash has just ended 16 m away and Spark stands 13 m away, inside what it left.
const EYE=[-292.834,436.509,103.421],SPARK=[-286.7,432,114.2],JULEP=[-350.8,352,200.9],MIDDLE=[-288.296,425.89,115.47],from=p=>p.map((v,i)=>v-EYE[i])
// How much of what stands at `to` still reaches the lens through that cloud, with the card's own sum along the line of sight (BLAST_FS).
function left(to,way,S,steps=200){const q=from(to),c=from(MIDDLE),L=Math.hypot(...q);let keep=1;for(let i=0;i<steps;i++){const t=(i+.5)/steps,p=q.map(v=>v*t),r=Math.hypot(...p.map((v,k)=>v-c[k]))/S.cloud;if(r<.98)keep*=Math.exp(-way(p)*L/steps/S.cloud*7*S.thick)}return keep}
const S=blastOf({energy:5.4e7,reach:62},.4)
test('the cloud a clash leaves behind does not hide the fighter you follow',()=>{
  const see=seesOf([SPARK,JULEP],from)
  assert.ok(left(SPARK,()=>1,S)<.05,'as it was, it hides them: this is the green fog')
  assert.ok(left(SPARK,p=>clearAt(p,see),S)>.8)
})
test('the card asks the way for every step through the cloud, and is told who the two are',()=>{
  const fs=sources.blast[1];assert.ok(fs.includes(WAY));assert.match(fs,/aim\(d\);/)
  // It is asked before the cloud's shape is worked out: that shape is six looks into a texture, and where the way is clear nobody sees it.
  assert.ok(fs.indexOf('clearOf(t);if(way<.004)continue;')>0&&fs.indexOf('clearOf(t);if(way<.004)continue;')<fs.indexOf('float q=thick(p)'))
  assert.doesNotMatch(WAY.slice(WAY.indexOf('float clearOf')),/length|sqrt|dot\(/,'a step costs no square root')
})
test('it is the same way that bricks, dust and steam already take',()=>{
  const see=seesOf([SPARK],from),way=matterWay(EYE,[SPARK]),q=from(SPARK),L=Math.hypot(...q);let many=0
  for(let i=0;i<4000;i++){const p=[0,1,2].map(k=>EYE[k]+34*(((i*(k*2+3)*.61803)%1)-.5)),k=way(...p),s=from(p).reduce((n,v,j)=>n+v*q[j],0)/L;if(s<=0||s>=L-2.1)continue;many++;near(clearAt(from(p),see),k*k,1e-6,'at '+p.map(v=>v.toFixed(1)))}
  assert.ok(many>300)
})
test('the white of a blast is a light in the picture and never the whole picture',()=>{
  const share=(far,field)=>{const [,shine]=whiteOf(14,far,field);return Math.exp(-far*Math.tan(.7)/shine)} // what is left of its shine at the edge of the glass
  assert.ok(share(14,false)>.6,'as it was: the edge of the glass has two thirds of it')
  for(const far of [3,8,14,30,60])assert.ok(share(far,true)<.15,far+' m')
  assert.deepEqual(whiteOf(14,400,true),whiteOf(14,400,false)) // from far off nothing changed
})
test('behind the two it stays whole, and nothing jumps on the way there',()=>{
  const see=seesOf([SPARK],from),q=from(SPARK),L=Math.hypot(...q);near(clearAt(q.map(v=>v*1.3),see),1,1e-9,'behind')
  let was=clearAt(q.map(v=>v*.01),see);for(let s=.02;s<1.6;s+=.002){const k=clearAt(q.map(v=>v*s),see);assert.ok(Math.abs(k-was)<.06,'a jump at '+(s*L).toFixed(2));was=k}
})
test('nobody there, or nonsense, leaves the cloud as it was away from the lens',()=>{
  for(const folk of [undefined,null,[],[null],[[NaN,0,0]]])near(clearAt([0,0,-40],seesOf(folk,p=>p)),1,1e-9,'nobody')
})
