import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {place} from './glass.mjs'
import {WALLS} from './walls.mjs'
import {atlas,W,H} from './enamel.mjs'
import {frame,impression} from './lens.mjs'

const run={depth:15,fx:2,fy:3,across:[11,-.3,3],down:[0,-14,-1.5]}
const wall=WALLS[0]
test('the corners follow the far wall and meet the very same glass as the Give button',()=>{
  for(const [w,h] of [[1280,720],[390,844],[844,390]]){
    const spot=place(w,h,2/15,3/15),[px,py,dx,dy]=spot.pane
    for(const k of [0,.27,1]){
      const m=frame(w,h,spot,run,k)
      assert.equal(m.length,16)
      for(const v of [0,.5,1])for(const u of [0,.5,1]){
        const x=u*W,y=v*H,d=m[3]*x+m[7]*y+m[15]
        const pos=j=>(m[j]*x+m[j+4]*y+m[j+12])/d
        const a=u-.5,b=v-.5
        const clip=(n,i)=>n+run.across[i]*a+run.down[i]*b
        const z=clip(15,2)*(1-k)+15*k
        const ax=(clip(2,0)*(1-k)+15*(px+2*a*dx)*k)/z
        const ay=(clip(3,1)*(1-k)+15*(py-2*b*dy)*k)/z
        assert.ok(Math.abs(pos(0)-w*(1+ax)*.5)<.001)
        assert.ok(Math.abs(pos(1)-h*(1-ay)*.5)<.001)
      }
    }
  }
})
test('an open page uses the same ink through a turn, a hold and a fade, then adds one line',()=>{
  const p=openPage()
  try{
    const {doc}=p,stage=doc.getElementById('stage'),art=atlas(doc),spot=place(1280,720,0,0)
    const opt={spot,run,wall,amount:1,hold:0,travel:-1,why:null,button:'V',stretch:1}
    const name='Copper',text='A clear landing.',lines=[{name,text,tick:1}]
    let t={id:1,wall:0,born:1,gone:7201,lines,print:{}}
    let pressed=0
    const lens=impression(doc,art,()=>{pressed++;return doc.createElement('canvas')},false)
    const draw=(tick,options={})=>lens.paint({...opt,t,tick,...options})
    draw(130)
    const n=lens.writes,node=stage.lastChild
    assert.equal(pressed,1)
    assert.match(node.getAttribute('aria-label'),/Copper.*A clear landing/)
    assert.ok(node.style.pointerEvents==='none')
    for(let i=131;i<191;i++)draw(i,{hold:(i-131)/60,spot:place(1280,720,.002*i,0)})
    assert.equal(lens.writes,n)
    t={...t,lines:[...lines,{name:'Quill',to:'Copper',saw:true,text:'No smudges.',tick:200}]}
    draw(201)
    assert.equal(lens.writes,n+1)
    assert.equal(pressed,1)
    assert.match(node.getAttribute('aria-label'),/Quill.*No smudges/)
    for(let i=202;i<280;i++)draw(i)
    assert.equal(lens.writes,n+1)
    draw(281,{why:'sent',travel:.25})
    assert.match(node.getAttribute('aria-label'),/spark crossed/)
    assert.equal(pressed,1)
    lens.hide()
    assert.equal(node.hidden,true)
  }finally{p.close()}
})
test('the glass says the spark has crossed only after light reaches the last face',()=>{
  const p=openPage()
  try{
    const {doc}=p,spot=place(1280,720,0,0),stage=doc.getElementById('stage')
    const lens=impression(doc,atlas(doc),()=>{},false)
    const t={id:1,wall:0,born:1,gone:7201,lines:[{name:'Tally',text:'A turn.',tick:1}],
      spark:{by:0,wall:0,tick:400,arrival:[400,407,411,404,412,407]}}
    function draw(tick,why='sent',wall=WALLS[0]){
      lens.paint({spot,run,wall,amount:1,hold:0,travel:0,why,button:'V',stretch:1,t,tick})
      return stage.lastChild.getAttribute('aria-label')
    }
    assert.doesNotMatch(draw(400),/crossed|Hold /)
    const ink=lens.writes
    for(let n=401;n<412;n++)assert.doesNotMatch(draw(n),/crossed|Hold /)
    assert.equal(lens.writes,ink)
    assert.match(draw(412),/Your spark crossed/)
    assert.equal(lens.writes,ink+1)
    assert.doesNotMatch(draw(406,'carried',WALLS[1]),/carried|Hold /)
    assert.match(draw(407,'carried',WALLS[1]),/A spark carried/)
  }finally{p.close()}
})
