import {test} from 'node:test'
import assert from 'node:assert/strict'
import {entry,sprayLine,wakeFan} from '../../spray.mjs'
import {seaPicture} from './sea-picture.mjs'

const f={mass:85,x:[2,.3,4],i:0,v:[1,-205,0],heldBy:[]}
const e={type:'splash',at:[2,.3,4],speed:205,by:0}
const match=()=>({a:{sea:()=>({})},s:{tick:0,time:0,f:[f],events:[e]}})
const drops=(h,t=.2,wet=false,phone=false,calm=false)=>{
 const v=new Float32Array(108*8),shapes=[]
 const n=wakeFan(h,t,shapes,v,0,108,phone,calm,wet)
 const a=Array.from({length:n},(_,i)=>Array.from(v.slice(i*8,i*8+8)))
 assert(a.flat().every(Number.isFinite))
 return a
}
test('a fast plunge goes tall, the low spray of a skip follows the direction of motion',()=>{
 const low=entry({...e,type:'skip'},{...f,v:[205,0,0]})
 const high=entry(e,f)
 const top=h=>Math.max(...drops(h).map(d=>d[1]))
 assert(top(high)>top(low)*2)
 assert.deepEqual(high.at,[2,0,4])
 assert(drops(low).length>4&&drops(low).every(d=>d[0]>2))
 assert(drops(high).every(d=>d[1]>0))
 const under=drops(high,.2,true)
 assert(under.length>10&&under.every(d=>d[1]<0))
 assert.equal(drops(low,.2,true).length,0)
 assert.deepEqual(drops(high),drops(high))
 assert(drops(high,.2,false,true).length<drops(high).length)
 assert(drops(high,.2,false,false,true).every(d=>d[7]<.55))
 assert.equal(drops(high,high.life).length,0)
})
test('subthreshold speed, missing fighters, land, invalid vectors and expired spray are quiet',()=>{
 for(const d of [{type:'bump'},{speed:8},{speed:Infinity},{at:[1,2]},{energy:NaN},{at:'123'}])assert.equal(entry({...e,...d},f),null)
 assert.equal(entry(e),null)
 assert.equal(entry(e,{...f,v:[1,0,NaN]}),null)
 const line=sprayLine({phone:true})
 for(let i=0;i<20;i++)line.hear([{...e,by:i}],{f:{[i]:f}})
 assert.equal(line.size,3)
 line.tick(.2)
 const data=new Float32Array(8*8)
 assert.equal(line.show([],data,5,false),8)
 assert.equal(line.show([],data,8,false),8)
 line.tick(2)
 assert.equal(line.size,0)
})
test('the actual match painter hears a water entry once across repeated views, resets on a new round and ignores dry worlds',()=>{
 const g=match(),pic=seaPicture()
 pic.start(g);pic.step(g);pic.step(g)
 assert.equal(pic.hits,1)
 assert.equal(pic.show({gl:{}},null,g,[],[0,1,0]),false)
 assert.equal(pic.hits,1)
 g.s.time=18;g.s.tick++;g.s.events=[];pic.step(g)
 assert.equal(pic.hits,0)
 const dry=match();dry.a.sea=()=>null
 pic.step(dry);assert.equal(pic.hits,0)
 pic.step(match());assert.equal(pic.hits,1)
 pic.start(match());assert.equal(pic.hits,0)
})
test('the same sea crosses the waterline on the same tick and disappears during travel',()=>{
 const feeds=[],views=[]
 const create=()=>({hits:[],tick(){},frame(){},hear(rows){feeds.push(...rows)},draw(v,p,o){views.push(o.eye[1]);v.water=()=>{}}})
 const g=match(),pic=seaPicture({create}),view={gl:{createShader(){}}}
 g.s.events=[{...e,by:99},{...e,type:'bump'},e,{...e,type:'skip'}]
 pic.step(g);pic.step(g)
 for(const y of [9,-3,15])assert.equal(pic.show(view,{},g,[f.x],[0,y,0]),true)
 assert.deepEqual(views,[9,-3,15]);assert.equal(feeds.length,2)
 g.flight={};g.s.tick++;pic.step(g)
 assert.equal(pic.show(view,{},g,[f.x],[0,-3,0]),false)
 assert.equal(view.water,null)
})
