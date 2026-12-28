import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'

test('Play enters the field in control. Watch keeps the field and releases the seat.',async()=>{
 const page=openPage({search:'?open&circuit&play',audio:false})
 try{
   await import('../play.mjs')
   const t=globalThis.chimera.thirty
   for(let i=0;i<8;i++)page.turn()
   const g=t.match
   assert.equal(g.many,30)
   assert.ok(t.seat>=0)
   assert.equal(t.seat,g.own)
   t.take('watch')
   assert.equal(t.seat,-1)
   assert.equal(t.match,g)
   assert.equal(t.take('next'),true)
   assert.equal(t.queued,true)
   assert.equal(t.take('join'),false)
 }finally{page.close()}
})
