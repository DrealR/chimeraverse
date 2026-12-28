import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {crowns,letters} from './names.mjs'

const frame=()=>({
 width:800,height:600,eye:[0,0,10],at:[[-2,0,0],[2,0,0]],
 project:([x,y,z])=>({x:x/8,y:y/6,w:10-z}),
 people:[{i:0,name:'Kite',me:true},{i:1,name:'Mica',me:false}],
 bodies:[{i:0},{i:1}],harbor:[],blocked:()=>false
})
test('small letters sit over their own coat and follow the actual eye through a turn',()=>{
 const shot=frame(),q=crowns(shot)
 assert.equal(q.length,2)
 for(const p of q){
   assert.equal(p.name,shot.people[p.i].name)
   assert.equal(p.x,p.i?500:300)
   assert.ok(p.y>130&&p.y<245)
   assert.ok(p.tip[1]>p.y&&p.tip[1]<300)
 }
 shot.at[1]=[-4,0,0]
 assert.equal(crowns(shot).find(p=>p.i===1).x,200)
 assert.deepEqual(crowns(shot),crowns(structuredCloneData(shot)))
 function structuredCloneData({project,blocked,...data}){return {...structuredClone(data),project,blocked}}
})
test('a wall, a body behind the eye, a hidden passenger and an empty seat have no hovering words',()=>{
 for(const change of [s=>s.blocked=p=>p[0]<0,s=>s.at[0][2]=30,s=>s.at[0][0]=-10,
   s=>s.bodies[0].within=1,s=>s.bodies[0].out=true,s=>s.people.shift(),s=>s.at[0][0]=NaN]){
   const s=frame();change(s)
   assert.deepEqual(crowns(s).map(p=>p.name),['Mica'])
 }
})
test('a folded pilot is measured at the suspension, with a quiet edge on a narrow page',()=>{
 const shot=frame()
 shot.width=340
 shot.harbor.push({i:1,rig:{},x:[6,0,0],pivot:0})
 const p=crowns(shot).find(p=>p.i===1)
 assert.ok(p.x>275&&p.x+p.width/2<=337)
 assert.ok(p.tip[0]>290)
})
test('two friends shoulder to shoulder have separate names even when another face is just above them',()=>{
 const shot=frame()
 shot.at=[[0,0,0],[.05,0,0],[0,1.4,0]]
 shot.bodies.push({i:2})
 const [a,b]=crowns(shot)
 assert.ok(Math.abs(a.y-b.y)>=18||Math.abs(a.x-b.x)>=(a.width+b.width)/2)
 for(const p of [a,b])assert.ok(Math.abs(p.x-400)>p.width/2+10||Math.abs(p.y-192)>22)
})
test('the page writes plain text, eases it in and out, and leaves no name on its return to town',t=>{
 const page=openPage({audio:false,byHand:true})
 t.after(()=>page.close())
 const stage=page.doc.getElementById('stage'),glass=letters(stage,page.doc),shot=frame()
 shot.people[1].name='<Mica>'
 const paint=()=>glass.draw(shot,1/60)
 paint()
 const node=stage.kids.find(e=>e.id==='field-names')
 assert.ok(node)
 const text=node.kids.find(e=>e.textContent==='<Mica>')
 assert.ok(text&&Number(text.style.opacity)>0&&Number(text.style.opacity)<.5)
 for(let k=0;k<28;k++)paint()
 assert.equal(Number(text.style.opacity),1)
 shot.people[1].away=true
 paint()
 assert.ok(text.classList.contains('away'))
 shot.people.pop()
 paint()
 assert.ok(Number(text.style.opacity)>0&&Number(text.style.opacity)<1)
 for(let k=0;k<26;k++)paint()
 assert.equal(node.kids.length,1)
 glass.close()
 assert.ok(!stage.kids.includes(node))
})
