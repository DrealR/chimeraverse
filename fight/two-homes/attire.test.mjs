import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createMatch,STEP} from './law.mjs'
import {STORIES,checkStory,homeOf} from './stories.mjs'
import {makeFar} from '../games/far.mjs'
import {show,hide,MOST,FAR_PARTS} from '../people/body.mjs'
import {PARTS,WIDE} from '../people/pose.mjs'
import {makeAttire} from './attire.mjs'
const len=WIDE*4
test('every file a source, every source one living native',()=>{
 for(const story of STORIES){
   const p=JSON.parse(readFileSync(new URL('../heroes/'+story.id+'.json',import.meta.url)))
   assert.deepEqual(checkStory(p),story)
 }
})
test('eight different outlines without dye at sixty metres, even in the small mesh',()=>{
 const m=createMatch({seed:7,sky:100})
 const s=m.s,far=makeFar({many:20,seed:7,hue:i=>[.1,.1,.1]})
 const list=s.fighters.map(({i})=>({i,f:{v:[0,0,0],face:[0,0,1],heldBy:[],guard:-1},at:[0,0,0]}))
 const glows=[],pen={line(...args){glows.push(args)},curve(cb,n){for(let i=0;i<=n;i++)assert.ok(cb(i/n).every(Number.isFinite))},bead(...args){glows.push(args)}}
 const size=()=>{assert.ok(show.n<=MOST);assert.equal(show.many.reduce((a,b)=>a+b),show.n)
   assert.equal(show.from[2]+show.many[2],show.n)
   assert.ok(show.rows.subarray(0,len*show.n).every(Number.isFinite))}
 const active=makeAttire(),outlines=new Set()
 for(const h of STORIES){
   const f=homeOf(h.id,100),sight=[list[f]]
   far(sight,0,.05);active.wear(show,sight,s,pen,[0,0,0],[0,0,-60])
   size();assert.ok(show.n>=2)
   const drawn=show.rows.subarray(len,len*2)
   const points=FAR_PARTS.flatMap(j=>[...drawn.slice(j*8,j*8+8)]).map(x=>Math.round(4*x))
   outlines.add(points.join('/'))
 }
 assert.equal(outlines.size,8)
 for(const phone of [false,true]){
   const suit=makeAttire({phone})
   for(let i=0;i<48;i++){
     m.step()
     const before=m.stateHash()
     far(list,s.time,STEP)
     suit.wear(show,list,s,pen,[0,0,0],[0,4,-16])
     size();assert.equal(m.stateHash(),before)
     assert.equal(show.n,20+8)
     assert.equal(suit.sheet.cols,phone?5:9)
     assert.equal(suit.sheet.indices.length/3,phone?64:128)
     assert.ok(suit.sheet.vertices.every(Number.isFinite))
   }
   assert.ok(glows.length>10)
   for(const args of glows)assert.ok(args.flat().every(Number.isFinite))
   suit.reset();hide()
   assert.equal(show.n,0)
 }
})
test('a spent staff follows the contact, never a target after the blow',()=>{
 const m=createMatch({sky:100,seed:4,seat:homeOf('monkey',100)}),s=m.s
 const f=s.fighters[m.seat],o=s.fighters[10]
 o.localPos=[f.localPos[0]+12,f.localPos[1],f.localPos[2]];o.planet=f.planet
 const base=s.planets[f.planet].top
 o.worldPos=o.localPos.map((x,i)=>x+base[i])
 m.step({strike:true})
 assert.ok(f.contact&&f.reach>10)
 const far=makeFar({many:20,seed:4,hue:i=>[.1,.1,.1]})
 const r={i:f.i,f:{v:f.v,face:f.face,heldBy:[],guard:-1},at:[...f.localPos]}
 const suit=makeAttire()
 function picture(){
   far([r],s.time,.04)
   suit.wear(show,[r],s,{line(){},bead(){},curve(){}},base,f.localPos)
   return [...show.rows.slice(22*8+4,22*8+7)]
 }
 const a=picture();o.worldPos[0]+=400
 assert.deepEqual(picture(),a)
 assert.ok(Math.abs(a[0]-(f.contact[0]-base[0]))<.001)
 hide()
})
