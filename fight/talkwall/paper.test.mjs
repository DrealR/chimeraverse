import test from 'node:test'
import assert from 'node:assert/strict'
import {paper} from './paper.mjs'
import {openPage} from '../fakepage.mjs'
import {near} from '../skyline.mjs'
import {blank} from './law.mjs'
import {makePicture} from './picture.mjs'
import {PW,PH} from './etch.mjs'

function stand(){
  let workers=0
  class Worker{
    constructor(url,options){
      assert.equal(url.pathname.endsWith('/talkwall/roller.mjs'),true)
      assert.equal(options.type,'module')
      workers++
      booth.w=this
    }
    postMessage(v){booth.sent.push(v)}
    terminate(){booth.stopped=true}
    returnInk(image){this.onmessage({data:image})}
  }
  const booth={sent:[],defaultView:{Worker,OffscreenCanvas:class{}},get workers(){return workers}}
  return booth
}

test('one impression in flight, a new path through the same beat, no stamp from the abandoned path',()=>{
  const booth=stand(),rack=paper(booth)
  const a={tick:90},b={tick:107},c={tick:90}
  rack.prepare([])
  assert.equal(booth.sent.length,0)
  rack.prepare([{print:a}])
  rack.prepare([{print:a}])
  rack.prepare([{print:b},{print:a}])
  assert.equal(booth.workers,1)
  assert.deepEqual(booth.sent,[a])
  assert.equal(rack.get(a),null)
  rack.prepare([{print:c}])
  const image={data:new Uint8ClampedArray(36)}
  booth.w.returnInk({data:1})
  assert.equal(rack.get(c),null)
  assert.equal(rack.get(a),undefined)
  assert.deepEqual(booth.sent,[a,c])
  assert.equal(booth.sent.at(-1),c)
  booth.w.returnInk(image)
  assert.equal(rack.get(c),image)
  rack.prepare([])
  assert.equal(rack.get(c),undefined)
})

test('a closed press or a missing drawing surface leaves the ordinary brush in charge',()=>{
  const a={},b={}
  for(const doc of [{}, {defaultView:{Worker:class{},OffscreenCanvas:null}},
    {defaultView:{Worker:class{constructor(){throw Error('no worker')}},OffscreenCanvas:class{}}}]){
    const rack=paper(doc)
    rack.prepare([{print:a}])
    assert.equal(rack.get(a),undefined)
  }
  const booth=stand(),rack=paper(booth)
  rack.prepare([{print:a}])
  booth.w.onerror()
  assert.equal(booth.stopped,true)
  rack.prepare([{print:b}])
  assert.equal(booth.sent.length,1)
  assert.equal(rack.get(b),undefined)
  assert.equal(rack.get(a),undefined)
})

const grid=near('spark',4).grid
const title={name:'Bobbin',text:'Feet over the puddle.',tick:31}
const image={width:PW,height:PH,data:new Uint8ClampedArray(4*PW*PH)}
const print={way:[1,0],at:[-5,4,-30],tick:31,kind:'leap',cast:[],beams:[],
  horizon:Array(31).fill({height:2}),near:Array(31).fill({height:2}),ground:2}
const topic={id:1,wall:0,born:31,gone:7231,lines:[title],print}
const idle=blank(9),q={...idle,topics:[topic]}

for(const late of [false,true])test(late?'a stuck press cannot hold the news past the first tenth of a second':
  'a fresh print reaches the street from the press once, already in bytes',()=>{
  const page=openPage()
  try{
    const booth=stand(),{doc,gl}=page
    doc.defaultView=booth.defaultView
    const pic=makePicture(doc,{gl}),frames=[]
    const bag={gl,off:[5,-6,34],W:1280,H:720,gain:1,VP:[.94,0,0,0,0,1.65,0,0,0,0,-1,-1,0,0,-.7,0]}
    const draw=(s,t)=>pic.draw(bag,s,t,grid)
    gl.texSubImage2D=(...args)=>frames.push(args)
    draw(idle,30);draw(q,31);draw(q,33)
    assert.equal(frames.length,0)
    assert.deepEqual(booth.sent,[print])
    if(!late)booth.w.returnInk(image)
    draw(q,35)
    if(late){
      assert.equal(frames.length,0)
      draw(q,43)
      assert.equal(frames.length,1)
      assert.equal(frames[0].at(-1).width,PW)
      booth.w.returnInk(image)
    }else{
      assert.equal(frames.length,1)
      assert.equal(frames[0].at(-1),image.data)
      assert.deepEqual(frames[0].slice(4,6),[PW,PH])
    }
    for(let i=44;i<80;i++)draw(q,i)
    assert.equal(frames.length,1)
  }finally{page.close()}
})

test('a new wall seen on the very step of a leap sets the words without making the same cut twice',()=>{
  const page=openPage()
  try{
    const booth=stand(),{doc,gl}=page,frames=[],ink=[]
    doc.defaultView=booth.defaultView
    const pic=makePicture(doc,{gl})
    const bag={gl,off:[5,-6,34],W:1280,H:720,gain:1,VP:[.94,0,0,0,0,1.65,0,0,0,0,-1,-1,0,0,-.7,0]}
    const actual=gl.bufferData
    gl.bufferData=(target,v,use)=>{
      if(use===gl.DYNAMIC_DRAW)ink.push(v)
      return actual(target,v,use)
    }
    gl.texSubImage2D=(...args)=>frames.push(args)
    pic.draw(bag,q,31,grid)
    assert.ok(ink.some(set=>set.some((n,j)=>j%12===8&&n===31)),'set the sentence straight away')
    assert.equal(frames.length,0)
    const first=pic.stats.writes
    for(let n=32;n<=36;n++)pic.draw(bag,q,n,grid)
    assert.equal(pic.stats.writes,first)
    assert.equal(booth.sent.length,1)
    booth.w.returnInk(image)
    pic.draw(bag,q,37,grid)
    assert.equal(frames.length,1)
    assert.equal(frames[0].at(-1),image.data)
    assert.equal(pic.stats.prepared,1)
    assert.ok(pic.stats.writes>first)
  }finally{page.close()}
})
