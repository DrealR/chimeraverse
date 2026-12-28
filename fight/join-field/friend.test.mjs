import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {rail} from './rail.mjs'

function view(t){
 const page=openPage({touch:true,byHand:true,audio:false,wide:390,tall:844}),moves=[]
 t.after(()=>page.close())
 const glass=rail({touch:true,standBy:()=>{},call:k=>moves.push(k)})
 const edge=page.doc.body.kids.find(q=>q.id==='field-edge')
 const buttons=e=>!e||e.hidden?[]:e.tag==='button'?[e]:e.kids.flatMap(buttons)
 const q=k=>buttons(edge).find(b=>b.textContent===k)
 const show=(more={})=>glass.draw({on:true,seat:-1,owner:false,people:'Kite',guests:[{i:2,name:'Kite'}],
   offers:{name:'Kite',with:4,against:7},...more})
 return {q,show,moves,press:k=>{const b=q(k);assert.ok(b,k+' is missing');page.click(b)}}
}
test('all three calls are reachable with a finger while watching, and only Find while in a fighter',t=>{
 const {q,press,show,moves}=view(t)
 show()
 for(const k of ['Find your friend','With you','Against you'])press(k)
 assert.deepEqual(moves,['find','with','against'])
 show({seat:7})
 assert.ok(q('Find your friend'))
 assert.ok(!q('With you')&&!q('Against you'))
 assert.ok(q('Let go'))
})
test('a held offer, a quiet line or covered glass cannot take another fighter',t=>{
 const {q,show}=view(t)
 for(const change of [{warning:'Quiet'},{covered:true},{over:true},{waiting:true},{offers:null}]){
   show(change)
   for(const k of ['Find your friend','With you','Against you'])assert.ok(!q(k),JSON.stringify(change))
 }
 show({held:true})
 assert.ok(!q('With you')&&!q('Against you'))
})
test('a closed side is marked, and a changed seat updates the offer without any new caption',t=>{
 const {q,show}=view(t)
 show({offers:{name:'Kite',with:-1,against:7}})
 assert.ok(q('With you')?.disabled)
 assert.ok(!q('Against you')?.disabled)
 show({offers:{name:'Kite',with:1,against:7}})
 assert.equal(q('With you').disabled,false)
 assert.match(q('With you').getAttribute('aria-label'),/Kite/)
})
