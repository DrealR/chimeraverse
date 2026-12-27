import test from 'node:test'
import assert from 'node:assert/strict'
import {makePose} from '../pose.mjs'
import {near} from '../skyline.mjs'
import {record} from './moment.mjs'
import {report} from './events.mjs'
import {press} from './etch.mjs'

const grid=near('spark',4).grid
const witness={id:'a',name:'Quill',eye:[-5,4,-30]},at=[-5,4.2,-21]
const a={i:0,x:at,v:[0,12,0],name:'Reemy',face:[0,0,1]}
const s={grid,tick:130,f:[a]},rigs=[{pose:makePose('reemy')}]
const take=()=>record(grid,report({type:'leap',by:0,at},s),witness,{bodies:s.f,rigs})
function print(q){
  const path=[]
  const c=new Proxy({},{get:(t,k)=>(...xs)=>{
    for(const n of xs)if(typeof n==='number')assert.ok(Number.isFinite(n),k)
    path.push([k,...xs]);return {addColorStop(){}}
  }})
  const doc={createElement(){return {getContext:()=>c}}}
  const p=press(doc)
  const image=p.draw(q)
  assert.ok(image.width>=256&&image.height>=160)
  return path
}
test('inking an old print is repeatable, and the ink follows the joints, weather and ground',()=>{
  const q=take(),paths=print(q)
  assert.deepEqual(print(q),paths)
  assert.notDeepEqual(print({...q,rain:true}),paths)
  assert.notDeepEqual(print({...q,ground:0}),paths)
  rigs[0].pose.bone[35]+=.8
  assert.notDeepEqual(print(take()),paths)
})
test('the centre of a new address has cut glass, with different ink for a lit pane',()=>{
  const centre={u:0,v:0,paint:17,glass:true,lit:true}
  const q={...take(),cast:[],kind:'house',front:[centre]}
  const turns=p=>print(p).filter(([name])=>name==='bezierCurveTo'||name==='quadraticCurveTo')
  assert.ok(turns(q).length>turns({...q,front:[]}).length)
  assert.ok(turns(q).length>turns({...q,front:[{...centre,lit:false}]}).length)
})
test('storm clouds cover the disc and rain breaks in little rings on the paving',()=>{
  const p=print({...take(),cast:[],rain:true,kind:'storm'})
  assert.ok(!p.some(([name,x,y,r])=>name==='ellipse'&&r===76))
  assert.ok(p.filter(([name,x,y,r])=>name==='ellipse'&&y>=186&&r<=20).length>=6)
})
test('the light on the guard belongs to the person who stopped the blow, never the striker',()=>{
  const q=take(),first=q.cast[0]
  const other={...first,id:'f1',name:'Oro',kind:'oro',x:[-3,4.2,-21]}
  const rings=(kind,cast)=>print({...q,kind,cast}).filter(([name])=>name==='ellipse').length
  for(const kind of ['guard','mirror']){
    const one=rings(kind,[first])-rings('bout',[first])
    assert.equal(one,1)
    assert.equal(rings(kind,[first,other])-rings('bout',[first,other]),one)
  }
})
test('a ground floor window has a sill on the street, even if no stone below it can be seen',()=>{
  const centre={u:0,v:0,paint:38,glass:true,lit:false}
  const home=print({...take(),cast:[],kind:'home',front:[centre,{...centre,v:1}]})
  assert.ok(home.some(([name,x,y,u,v])=>name==='quadraticCurveTo'&&u>80&&u<300&&v>156&&v<210))
})

test('the ink follows the moving stone and the light in its windows',()=>{
  const stones=Array.from({length:9},(_,j)=>({paint:6,x:[-7+j%3*2,6+Math.floor(j/3)*2,-21]}))
  const q={...take(),kind:'topple',cast:[],stones,cell:2}
  const path=print(q)
  assert.ok(path.length>print({...q,stones:null}).length)
  const shift=structuredClone(q)
  shift.stones[0].x[0]-=.8
  assert.notDeepEqual(print(shift),path)
  const glow=structuredClone(q)
  glow.stones[4].paint=22
  assert.notDeepEqual(print(glow),path)
})

test('a record flight leaves its wake behind the actual direction of travel',()=>{
  const q={...take(),kind:'record'},f=q.cast[0]
  const course=v=>print({...q,cast:[{...f,v}]})
  assert.notDeepEqual(course([110,0,0]),course([-110,0,0]))
  assert.deepEqual(course([0,95,0]),course([0,95,0]))
})
test('a moving window keeps its arch when the light is out and the address is no longer standing',()=>{
  const q={...take(),kind:'tear',stones:[{x:[-6,6,-22],paint:38},{x:[-4,6,-22],paint:6}],cell:2}
  const curves=p=>print(p).filter(([name])=>name==='quadraticCurveTo')
  assert.ok(curves(q).length>curves({...q,stones:q.stones.map(p=>({...p,paint:6}))}).length)
})

test('roof trim cannot jump in front of a nearer window when a slab is listed the other way round',()=>{
  const stones=[{x:[-5,6,-23],paint:22},{x:[-5,6,-21],paint:4},{x:[-3,8,-21],paint:38}]
  const q={...take(),kind:'tear',stones,cell:2}
  assert.deepEqual(print(q),print({...q,stones:[...stones].reverse()}))
})
