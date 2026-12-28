// Fast requests on a live glass, including a change of mind on a busy pad.
import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {newField} from './field.mjs'
import {glance,shortcut} from './glance.mjs'
import {openPage} from '../fakepage.mjs'
import {rail} from './rail.mjs'
import {samePicture} from './pair.mjs'
import {openField} from './play.mjs'
const base={eye:[0,25,12],f:[0,0,-1],r:[1,0,0],far:15,fov:1}
function view(calm=false){
 const g=newField().match,lens=glance(g,calm)
 const at=g.s.f.map((f,i)=>[i===1?32:i===2?-38:0,25,i===2?-36:0])
 const step=()=>lens.frame(base,at,0,true,1/60,1.6,()=>false)
 const wait=()=>{for(let i=0;i<36;i++)step();return step()}
 lens.find(1)
 return {lens,step,wait,at}
}
const gap=(a,b)=>Math.hypot(...a.eye.map((x,i)=>x-b.eye[i]))
test('a second Find starts at the current eye and eases to the other friend',()=>{
 const {lens,step,wait}=view()
 const before=wait()
 assert.equal(before.friend,1)
 lens.find(2)
 assert.ok(gap(step(),before)<1)
 const after=wait()
 assert.equal(after.friend,2)
 assert.ok(gap(after,before)>10)
})
test('a second call in calm mode dissolves the old view before showing the next one',()=>{
 const {lens,step,wait}=view(true)
 const before=wait()
 lens.find(2)
 const next=step()
 assert.deepEqual(next.eye,before.eye)
 assert.ok(lens.shade>0&&lens.shade<.25)
 let veil=0
 for(let i=0;i<30;i++){step();veil=Math.max(veil,lens.shade)}
 assert.ok(veil>.9)
 assert.equal(wait().friend,2)
})
test('a friend leaving the shared frame cannot pull the eye a hundred metres in one picture',()=>{
 const {wait,step,at}=view()
 const before=wait()
 at[1][0]=151
 const after=step()
 assert.ok(gap(before,after)<10)
 assert.equal(wait().friend,1)
})
test('a thumb across both offers never chooses a side, and looking still takes precedence',()=>{
 assert.equal(shortcut({asked:['heavy','quick']},false),null)
 assert.equal(shortcut({asked:['jump','quick','heavy']},false),'find')
})
test('a return still on the line cannot offer a new hand or an eye movement',t=>{
 const page=openPage({touch:true,byHand:true,audio:false})
 t.after(()=>page.close())
 const r=rail({touch:true,call:()=>{}})
 r.draw({on:true,owner:false,seat:-1,held:true,people:'Returning to watch…',guests:[{i:0,name:'Halo'}],
    offers:{i:0,name:'Halo',with:1,against:2}})
 const edge=page.doc.body.kids.find(q=>q.id==='field-edge')
 assert.equal(edge.kids[4].hidden,true)
 assert.equal(edge.kids[3].kids[3].hidden,false,'withdrawal must remain possible')
})
test('a second identical public name is counted twice before a double portrait is certified',()=>{
 const sheet=(owner,seat,names)=>({seat,match:{people:[{name:'Kite'},{name:'Kite'}]},
    sharing:{owner,ready:true,painted:true,names,step:71},sharedSum:()=>5345})
 const both=['Kite','Kite'],a=sheet(true,0,both)
 assert.throws(()=>samePicture(a,sheet(false,1,['Kite'])))
 assert.equal(samePicture(a,sheet(false,1,both)).keeper,'Kite')
})
test('a malformed offer is never mistaken for an ordinary W press',t=>{
 const keeper=openField({owner:true,id:'keeper1',way:{on(){},send(){},close(){}},now:()=>0})
 t.after(()=>keeper.close())
 for(const side of [NaN,null,'',false,Infinity,.4,-32])assert.equal(keeper.take(24,side),false,String(side))
 assert.equal(keeper.take(24),true)
})
