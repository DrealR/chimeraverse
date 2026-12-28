import test from 'node:test'
import assert from 'node:assert/strict'
import {coming,kindle} from './light.mjs'
import {dress} from '../harbor/rush-plates.mjs'
// What the body draws for one hand: every stamp with its colour, its length and where its middle sits along the blade.
const drawn=open=>{
 const out=[],h={stamp:(shape,finish,color,g,w,l,d,x=0,y=0)=>out.push({shape,finish,color,l,y}),bar(){}}
 const b={base:{x:0,y:0,z:0},tip:{x:0,y:2,z:0},lit:true,live:false,open}
 dress(h,{rig:{beams:[b],angle:0,scale:1},alive:true,kind:0,suit:{lit:0x33ddff}},0,1,true);return out
}
const heart=o=>o.filter(s=>s.color===0xfffbea)
test('a blade that is off shows its hilt and nothing else',()=>{
 const off=drawn(0);assert.equal(heart(off).length,0,'the white heart is still there');assert.ok(off.length>=6,'the hilt is gone')
 assert.ok(off.every(s=>s.l<.6),'something long is left: '+Math.max(...off.map(s=>s.l)))
})
test('it grows out of the hilt, never out of the middle',()=>{
 for(const o of [.25,.5,1]){const [s]=heart(drawn(o));assert.ok(Math.abs(s.y-s.l*.5+1)<1e-9,'it does not begin at the hand');assert.ok(s.l<=2+1e-9)}
 assert.ok(heart(drawn(.25))[0].l<heart(drawn(.5))[0].l&&heart(drawn(.5))[0].l<heart(drawn(1))[0].l)
})
const me={i:0,x:[0,0,0],v:[0,0,0],target:1,side:0},foe=(d,v,target=0)=>({i:1,x:[d,0,0],v:[v,0,0],target,side:1})
test('it comes on for somebody who is coming, not for somebody who is far or leaving',()=>{
 assert.equal(coming(me,[me,foe(50,0)]),false,'fifty metres away and standing');assert.equal(coming(me,[me,foe(30,20)]),false,'flying away')
 assert.equal(coming(me,[me,foe(40,-60)]),true,'here in half a second');assert.equal(coming(me,[me,foe(6,0)]),true,'at arm\'s length')
 assert.equal(coming({...me,target:2},[me,foe(40,-60,2)]),false,'flying past to somebody else');assert.equal(coming(me,[me,{...foe(6,0),out:true}]),false)
})
test('it is fully out before the one who is coming can touch',()=>{
 for(const v of [10,30,60,120]){const m={};let t=0,d=120;kindle(m,false,0)
  while(d>4){t+=1/120;d-=v/120;kindle(m,coming(me,[me,foe(d,-v)]),t)}
  assert.ok(m.o>.98,`at ${v} m/s only ${m.o.toFixed(2)} out`)}
})
