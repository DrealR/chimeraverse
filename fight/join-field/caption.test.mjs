import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {rail} from './rail.mjs'

test('the first quiet picture has a caption, and opening a door keeps that same place for a name',t=>{
  const page=openPage({audio:false,byHand:true})
  t.after(()=>page.close())
  const buttons=rail({doc:page.doc,folded:true})
  const edge=page.doc.body.kids.find(q=>q.id==='field-edge')
  buttons.alone(-1)
  const [actions,manual,pilot]=edge.kids
  assert.ok(pilot&&manual,'the first drawing needs the caption and the closed invitation')
  assert.ok(pilot.hidden&&manual.hidden&&manual.readOnly)
  assert.equal(pilot.textContent,'')
  assert.equal(actions.kids.length,1)
  const share=actions.kids[0]
  buttons.draw({on:true,owner:true,seat:-1,people:'Halo II'})
  assert.equal(edge.kids[2],pilot)
  assert.equal(edge.kids[1],manual)
  assert.equal(edge.kids[0].kids[0],share)
  assert.equal(pilot.textContent,'Halo II')
  assert.ok(!pilot.hidden)
  buttons.draw({on:false,owner:false,seat:-1,people:''})
  assert.equal(pilot.textContent,'')
  assert.ok(pilot.hidden&&manual.hidden)
})
