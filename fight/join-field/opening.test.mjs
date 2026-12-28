import test from 'node:test'
import assert from 'node:assert/strict'
import '../first.mjs'
import {openPage} from '../fakepage.mjs'
import {matchAt} from './field.mjs'
import {fieldPage} from './page.mjs'
import {openField} from './play.mjs'

function waiting(t) {
  const view=openPage({search:'?open&field=30&watch',byHand:true,audio:false})
  Object.assign(location,{origin:'http://127.0.0.1:9483',protocol:'http:',pathname:'/fight/',
    href:'http://127.0.0.1:9483/fight/?open&field=30&watch'})
  let answer,arrivals=0
  t.mock.method(globalThis,'fetch',()=>new Promise(go=>{answer=()=>go({ok:false})}))
  const g=matchAt(1,1,'OnlyHere')
  const p=fieldPage({game:{view(){return {}}},arrive(){arrivals++},
    leave(){},join(){},release(){},follow(){}})
  p.begin(g,1)
  t.after(()=>{p.close();view.close()})
  const edge=view.doc.body.kids.find(e=>e.id==='field-edge')
  return {p,g,edge,finish:()=>answer(),arrivals:()=>arrivals}
}
test('the owner keeps watching while a door is requested and shares the step reached by then',async t=>{
  const {p,g,edge,finish,arrivals}=waiting(t)
  const url=p.share()
  assert.ok(!p.on&&!p.arriving)
  assert.equal(edge.classList.contains('covered'),false)
  for(let i=0;i<15;i++)g.step()
  finish()
  assert.match(await url,/#field=/)
  assert.equal(arrivals(),1)
  assert.equal(p.state.step,15)
  assert.equal(p.state.owner,true)
})
test('a local hand during opening has priority over a late answer to Share',async t=>{
  const {p,g,finish,arrivals}=waiting(t)
  const url=p.share()
  g.step({seat:2,guard:true})
  p.draw()
  finish()
  assert.equal(await url,null)
  assert.equal(arrivals(),0)
  assert.equal(p.on,false)
  assert.equal(g.people[2].name,'OnlyHere')
  assert.equal(g.seat,2)
})
test('taking a fighter cancels the last beat of the welcome before a hand can be delayed',()=>{
  const mail=[], take=[]
  let t=0
  const make=(id,owner=false)=>openField({id,owner,now:()=>t,way:{
    on:f=>{take[+!owner]=f},send:m=>mail.push([+owner,m]),close(){}}})
  const deliver=()=>{while(mail.length){const [i,m]=mail.shift();take[i](m)}}
  const a=make('keeper1',true),b=make('visitor1')
  deliver();a.flush();deliver()
  t=220
  b.frame();deliver()
  assert.equal(a.framing,true)
  assert.ok(a.take(24))
  assert.ok(!a.framing)
  a.tick();a.flush();deliver();b.tick()
  assert.equal(a.seat,24)
  assert.equal(b.field.seat(a.id),24)
  assert.equal(b.field.fingerprint(),a.field.fingerprint())
  a.close();b.close()
})

test('a key pasted onto a training or two-fighter link never chooses a field or puts aside the home town',async t=>{
  const {invite,direct}=await import('./invite.mjs')
  const view=openPage({search:'?open',byHand:true,audio:false})
  t.after(()=>view.close())
  const base='http://127.0.0.1:9483/fight/'
  const url=invite(base+'?open&field=30&watch',{key:'a'.repeat(22)})
  assert.equal(direct(url),'?open')
  for(const wrong of ['?train?open&field=30&watch','?open&field=2&watch','?open','?look=?open&field=30&watch']){
    location.href=url.replace('?open&field=30&watch',wrong)
    assert.equal(direct(location.href),null,wrong)
    const page=fieldPage({game:{}})
    assert.equal(page.invited,false,wrong)
    page.close()
  }
})
