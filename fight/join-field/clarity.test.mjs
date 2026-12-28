import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {onScreen} from '../games/camera.mjs'
import {crowns,letters} from './names.mjs'
import {glance} from './glance.mjs'
import {rail} from './rail.mjs'
import {newField} from './field.mjs'

function scene(){
  return {width:960,height:590,at:[[-2,0,0],[2,0,0]],eye:[0,0,10],
    bodies:[{i:0},{i:1}],people:[{i:0,name:'Kite',me:true},{i:1,name:'Halo'}],
    project:([x,y,z])=>({x:x/8,y:y/6,w:10-z}),blocked:()=>false}
}
function windowOf(t){
  const p=openPage({byHand:true,audio:false,wide:960,tall:590})
  t.after(()=>p.close())
  const stage=p.doc.getElementById('stage'),names=letters(stage,p.doc),view=scene()
  const list=stage.kids.find(q=>q.id==='field-names')
  const draw=(count=1)=>{while(count--)names.draw(view,1/60)}
  draw(25)
  return {view,list,draw}
}
test('a fast turn or a wall never leaves a fading word on somebody else’s head',t=>{
  const {view,list,draw}=windowOf(t)
  view.blocked=p=>p[0]>0
  draw()
  assert.deepEqual(list.kids.map(q=>q.textContent),['Kite'])
  view.at[0]=[0,1,12]
  draw()
  assert.equal(list.kids.length,0)
})
test('the last light of a hand let go moves with the coat',t=>{
  const {view,list,draw}=windowOf(t)
  const word=list.kids.find(q=>q.textContent==='Halo'),was=word.style.transform
  view.people.pop()
  view.at[1][0]=3
  draw()
  assert.notEqual(word.style.transform,was)
  assert.ok(Number(word.style.opacity)<1&&Number(word.style.opacity)>0)
  draw(20)
  assert.ok(!list.kids.includes(word))
})
test('words avoid actual sharing controls and the active caption across a narrow street',()=>{
  const s=scene()
  const block={left:530,top:184,right:960,bottom:232}
  s.keepOut=[block]
  const q=crowns(s)
  assert.equal(q.length,2)
  for(const {x,y,width} of q)assert.ok(y<block.top-10||y>block.bottom+10||x+width/2<block.left)
  s.keepOut=[{left:0,top:0,right:960,bottom:590}]
  assert.equal(crowns(s).length,0)
})
test('two public Kites carry their own seat numbers on the glass, without changing either name',()=>{
  const s=scene()
  s.people[1].name='Kite'
  assert.deepEqual(crowns(s).map(p=>p.name),['Kite · 1','Kite · 2'])
  assert.deepEqual(s.people.map(p=>p.name),['Kite','Kite'])
  s.people.pop()
  assert.equal(crowns(s)[0].name,'Kite')
})
test('when an identical name replaces a departed friend, tapping it follows the new hand',t=>{
  const page=openPage({byHand:true,audio:false})
  t.after(()=>page.close())
  const chosen=[]
  const edge=rail({standBy:i=>chosen.push(i),call:()=>{}})
  function swap(i){
    edge.draw({on:true,owner:false,seat:-1,guests:[{name:'Kite',i}],people:'Kite',offers:{name:'Kite',i,with:6,against:3}})
    const pilot=page.doc.body.kids.find(q=>q.id==='field-edge').kids[2]
    page.click(pilot.kids.find(s=>s.textContent==='Kite'))
  }
  swap(2)
  swap(8)
  assert.deepEqual(chosen,[2,8])
})
test('a crowd can tell which friend offered a side even with no pointer to hover',t=>{
  const page=openPage({byHand:true,audio:false,touch:true})
  t.after(()=>page.close())
  const edge=rail({touch:true,standBy:()=>{},call:()=>{}})
  const company=page.doc.body.kids.find(q=>q.id==='field-edge').kids[4]
  const guests=[{i:2,name:'Kite'},{i:9,name:'Axle'}]
  const show=i=>edge.draw({on:true,owner:false,seat:-1,guests,people:'Kite / Axle',offers:{...guests[i],with:10,against:8}})
  show(0)
  assert.equal(company.getAttribute('data-friend'),'Kite')
  show(1)
  assert.equal(company.getAttribute('data-friend'),'Axle')
})

const base={eye:[3,12,7],f:[0,0,-1],r:[1,0,0],far:15,fov:.9}
function setUp(){
  const g=newField().match
  const at=g.s.f.map(f=>f.i===0?[0,20,0]:[15,37,6]),lens=glance(g)
  const show=(dt=1/60,aspect=1.6)=>lens.frame(base,at,0,true,dt,aspect,()=>false)
  lens.find(1)
  return {g,at,lens,show}
}
test('a still picture between Find and the first moving frame cannot swallow the call',()=>{
  const {lens,show}=setUp()
  assert.equal(show(0),base)
  assert.equal(lens.target,1)
  for(let i=0;i<30;i++)show()
  assert.equal(show().friend,1)
})
test('Find keeps a high coat and its name below the top controls during a climb',()=>{
  const {at,show}=setUp()
  for(let tick=0;tick<95;tick++){
    for(const i of [0,1])at[i][1]+=1.1
    const shot=show()
    if(tick<29)continue
    for(const p of at.slice(0,2)){
      const centre=onScreen(shot,p,1.6),tip=onScreen(shot,[p[0],p[1]+2.35,p[2]],1.6)
      assert.ok(centre.on&&tip.on&&tip.y<.53&&Math.abs(tip.x)<.83,JSON.stringify({tick,tip,centre}))
    }
  }
})
test('an already held move lets Find finish, a new turn or attack gives the eye back',async()=>{
  const eyes=await import('./glance.mjs')
  const moving={keys:new Set(['KeyW']),stick:{x:0,y:1}}
  const fresh=eyes.listening(moving)
  for(let t=0;t<42;t++)assert.equal(fresh(moving),false)
  assert.equal(fresh({...moving,stick:{x:1,y:0}}),true)
  for(const press of [{stroke:'quick'},{jump:true},{lock:true},{look:[.6,0]},{zoom:-.6}]){
    assert.equal(eyes.listening(moving)({...moving,stick:{x:0,y:1,...press}}),true)
  }
  const again=eyes.listening(moving)
  assert.equal(again({}),false)
  assert.equal(again(moving),true)
})
test('a new name can never take the last friend’s light for its first picture',t=>{
  const {view,list,draw}=windowOf(t)
  view.people[1].name='Axle'
  draw()
  const word=list.kids.find(q=>q.textContent==='Axle')
  assert.ok(word&&Number(word.style.opacity)<.1)
})
