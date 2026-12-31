import test from 'node:test'
import assert from 'node:assert/strict'
import {sheds,shellInFlight,middleOf} from '../wreck/look.mjs'
import {cases} from './seams/cases.mjs'
import {salvage} from './seams/laws.mjs'
import {bones,sketch,styles} from '../harbor/rush-motion.mjs'
import {dress,stamps} from '../harbor/rush-plates.mjs'
import {glacial,rememberSuit,scatter,printSuit} from './iron.mjs'
import {stateOf,turn} from '../wreck/law.mjs'
function pilot(kind,t=.24,y=9){
 const a={kind,pilot:1,id:1,rig:bones(kind),gait:1.45,out:Infinity,alive:true,
   bankSide:1,side:1,yaw:.42,vx:2.9,vy:1,vz:4.35,x:-4,y,z:2,begin:0,duration:styles[kind].span,
   stagger:0,sway:0,size:1,broken:Array(10).fill(false),time:t,suit:glacial(styles[kind].name,{kind:'rush',index:kind})}
 sketch(a,t)
 return a
}
function record(a,holds){
 const f={out:true,i:1,arms:holds?{holds}:null}
 return rememberSuit(a,f,stamps,dress)
}
const wreck=a=>({how:{id:74,v:[3,-.5,4],way:[0,0,1],hard:.82},floor:()=>-a.y,base:[a.x,a.y,a.z]})

const near=(a,b,e=1e-5)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b)
function cast(m,t,simple=false){
 const ink=stamps()
 assert.ok(printSuit(ink.bins,{m,t},simple))
 return [...ink.bins].flatMap(([key,b])=>Array.from({length:b.n},(_,i)=>[key,Array.from(b.data.subarray(16*i,16*i+16))]))
}
test('The whole two-byte table distinguishes paint, a grip, the frame and light',()=>{
 for(let i=0;i<=255;i++)for(let j=0;j<=255;j++)assert.equal(salvage(i,j),cases.salvage(i,j))
})
test('All four bodies leave one continuous unlit frame, part for part, from the last reach',()=>{
 for(let i=0;i<4;i++){
  const a=pilot(i),frame=record(a),m=wreck(a)
  const w=scatter(m,frame),p=w.named.frame
  assert(p&&p===m.big&&p.n>75)
  assert(w.pieces.some(b=>b.name==='helmet'&&!b.alone))
  assert.equal(Object.keys(w.named).filter(n=>n.startsWith('grip')).length,[1,1,2,10][i])
  const drawn=cast(m,0),tracks=new Map()
  for(const [k,v] of drawn){
    assert(v.every(Number.isFinite));assert(v[15]<3)
    if(!tracks.has(k))tracks.set(k,[])
    tracks.get(k).push(v)
  }
  assert.equal(drawn.length,frame.rows.length)
  for(const {key,row} of frame.rows)tracks.get(key).shift().forEach((x,j)=>near(x,row[j]))
  for(let axis=0;axis<3;axis++)near(w.pieces.reduce((n,b)=>n+b.n*b.u[axis],0)/w.all,m.how.v[axis])
  const t=.35,one=cast(m,t)
  assert.notDeepEqual(one,drawn)
  const stop=cast(m,w.still),flat=stateOf(p,w.still),q=[...p.axis.map(k=>k*Math.sin(flat.a/2)),Math.cos(flat.a/2)]
  near(turn(q,frame.spine)[1],0)
  assert(flat.x[1]+a.y>.2&&flat.x[1]+a.y<1.4)
  assert.deepEqual(cast(m,50),stop)
  assert.deepEqual(cast(m,t),one)
  assert(cast(m,t,true).length<one.length)
 }
})
test('A grip no longer in a hand never falls twice and the handle is dark',()=>{
 const a=pilot(2)
 assert.equal(record(a,[-1,-1]).rows.some(o=>o.tag.startsWith('grip')),false)
 const left=record(a,[-1,10]).rows.filter(o=>o.tag.startsWith('grip'))
 assert(left.length>=7&&left.every(o=>o.tag==='grip1'&&o.row[15]===2))
 assert.equal(rememberSuit({...a,alive:false},{out:true},stamps,dress),null)
 assert.equal(rememberSuit(a,{out:false},stamps,dress),null)
 const h={kind:'rush',index:2}
 assert.equal(glacial('Mica II',h),undefined)
 assert.equal(glacial('Mica',h).shell,0xafd3e3)
 const suit={shell:0xff6699}
 assert.equal(glacial('Mica',{...h,suit}),suit)
})
test('The camera follows that frame, a second fall uses another pose, a rewind clears it',()=>{
 const a=pilot(2),f={i:0,out:false,v:[3,1,2],face:[0,0,1]},g={s:{f:[f],time:2},calm:true}
 const view={glow(...args){assert(args.flat().every(Number.isFinite))}}
 const x=[a.x,a.y+2.05,a.z],entry={}
 const call=(shell=null)=>sheds({f,g,entry,view,x,shell})
 assert(!call())
 f.out=true;g.s.time+=.02
 assert(call(record(a)))
 const first=entry.shed.m.big
 assert.deepEqual(shellInFlight(g,0).at,middleOf(entry.shed.m,entry.shed.t))
 g.s.time+=.12;assert(call());assert.equal(entry.shed.m.big,first)
 f.out=false;assert(!call());assert.equal(shellInFlight(g,0),null)
 f.out=true;g.s.time+=.01;assert(call(record(pilot(1))))
 assert.notEqual(entry.shed.m.big,first);assert(entry.shed.m.savedSuit)
 g.s.time=1;assert(!call())
 assert.equal(shellInFlight(g,0),null)
})
