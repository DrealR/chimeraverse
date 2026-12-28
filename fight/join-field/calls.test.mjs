import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {fieldPage} from './page.mjs'
import {openField} from './play.mjs'
import {windows,invite} from './invite.mjs'
import {matchAt} from './field.mjs'

test('a spectator finds the actual hand and sends one agreed side through the real carrier',async t=>{
 const page=openPage({byHand:true,search:'?open&field=30&watch',audio:false})
 const key='y'.repeat(22)
 location.href=invite('http://127.0.0.1:9746/fight/?open&field=30&watch',{key})
 const a=openField({id:'keeper1',owner:true,way:windows(key),now:()=>performance.now()})
 let g,seen=-1
 const b=fieldPage({game:{view:()=>({})},arrive:f=>{g=f.match},watching:()=>seen,follow:i=>{seen=i}})
 t.after(()=>{b.close();a.close();page.close()})
 assert.ok(a.take(24))
 b.begin(matchAt(1,1),1)
 const advance=async count=>{
   while(count--){
     a.tick();a.flush()
     await new Promise(r=>setImmediate(r))
     b.tick();b.flush();b.draw(!b.arriving)
     await new Promise(r=>setImmediate(r))
   }
 }
 for(let i=0;i<55&&!b.state?.painted;i++)await advance(1)
 assert.ok(b.state?.painted)
 assert.equal(g.seat,-1)
 assert.equal(a.seat,24)
 seen=5
 assert.ok(b.key({code:'Semicolon'}))
 assert.equal(seen,24)
 assert.ok(b.key({code:'Digit1'}))
 await advance(5)
 assert.ok(g.seat>=0&&g.seat!==24)
 assert.equal(g.s.f[g.seat].side,g.s.f[24].side)
 assert.equal(b.sum(),a.field.fingerprint())
 assert.equal(b.key({code:'Digit2'}),false,'do not take a second hand while playing')
 assert.ok(b.key({code:'Semicolon'}))
 assert.equal(g.fieldGlass.target,24)
 assert.equal(b.release(),true)
 await advance(5)
 assert.equal(g.seat,-1)
 b.controls({stick:{asked:['heavy']}})
 await advance(5)
 assert.ok(g.seat>=0)
 assert.notEqual(g.s.f[g.seat].side,g.s.f[24].side)
 assert.equal(b.sum(),a.field.fingerprint())
})
