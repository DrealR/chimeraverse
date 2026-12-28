// An invitation is a single press on a live page. Y also changes the
// city camera, so never put it on the list of keys that can be held.
import test from 'node:test'
import assert from 'node:assert/strict'
import '../first.mjs'
import {openPage} from '../fakepage.mjs'
import {pending} from './accord.mjs'

test('a seated Y answers a lantern, a seated N waits, neither switches the city camera',async()=>{
 const game=openPage({search:'?open&forever=405&born=spark',audio:false})
 try{
   await import('../play.mjs')
   const c=globalThis.chimera,h=c.twoHomes
   const frame=()=>c.one(1/60)
   for(let k=0;k<4;k++)frame()
   const {s,tape}=h.match,me=s.fighters[h.seat],p=s.planets[1],d=s.stats.day,a=d.arks[1]
   const seat=h.seat
   assert.equal(me.side,0)
   const signature=n=>n.className==='signature'?n:(n.children??[]).map(signature).find(Boolean)
   const tip=signature(game.doc.body)
   assert.ok(tip)
   me.hero=s.fighters.find(f=>f.hero?.id==='count').hero
   frame()
   assert.equal(tip.hidden,false,'show an available skill')
   assert.match(tip.textContent,/Dusk toll/)
   me.carry.metalKg=2;frame()
   assert.equal(tip.hidden,true,'no strike suggestion with both hands full')
   me.carry.metalKg=0;frame()
   assert.equal(tip.hidden,false)
   s.tick=932*120;s.time=932;d.number=2;d.phase='Evening'
   const place=[80,1,17],where=place.map((x,k)=>x+p.top[k])
   Object.assign(me,{planet:1,zone:'planet',state:'down',downTime:622,carriedBy:-1,carryingBody:-1,
     localPos:[...place],worldPos:[...where],v:[0,0,0],carry:{stoneKg:0,metalKg:0}})
   Object.assign(a,{built:true,stoneKg:108,metalKg:156,target:seat,carryingBody:-1,charge:27e6,lightIn:27e6,
     localPos:[...place],worldPos:[...where]})
   const press=key=>{game.down(key);game.up(key);frame()}
   const reach=()=>{
     for(let k=0;k<30&&!pending(s,seat);k++)frame()
     assert.ok(pending(s,seat)?.asked,'the lantern must physically arrive first')
   }
   press('KeyY')
   reach()
   assert.equal(tape.filter(x=>x[2]?.welcome).length,0,'cannot agree before an offer')
   press('KeyN')
   assert.equal(pending(s,seat),null)
   assert.equal(a.carryingBody,-1)
   assert.equal(tip.hidden,true,'a fallen visitor cannot strike after declining')
   assert.deepEqual(tape.filter(x=>x[2]?.welcome).map(x=>x[2].welcome),['stay'])

   // A new test invitation at the same spot isolates the other edge.
   d.welcome.tried[1]=0;a.target=seat
   reach()
   press('KeyY')
   assert.equal(a.carryingBody,seat)
   assert.equal(tip.hidden,true,'a passenger cannot strike either')
   assert.equal(me.side,0)
   assert.deepEqual(tape.filter(x=>x[2]?.welcome).map(x=>x[2].welcome),['stay','join'])
   assert.equal(h.seat,seat)
   assert.equal(c.trip,null)
   for(let k=0;k<660&&me.side===0;k++)frame()
   assert.equal(me.side,1,'reached the hosts')
   const birth=s.planets[0]
   birth.heartAlive=false;birth.heartHp=0
   Object.assign(me,{zone:'planet',planet:0,localPos:[...birth.heartAt],state:'up',
     worldPos:birth.heartAt.map((x,k)=>x+birth.top[k]),v:[0,0,0],charge:22e6,
     carryingBody:-1,carriedBy:-1,carry:{stoneKg:0,metalKg:0}})
   press('KeyL')
   assert.ok(birth.heartAlive)
   assert.equal(me.side,1)
   assert.equal(d.welcome.visits[0].lit.price,8e6)
   press('KeyY')
   assert.equal(me.side,0)
   assert.deepEqual(tape.filter(x=>x[2]?.welcome).map(x=>x[2].welcome),['stay','join','kindle','return'])
   assert.equal(h.seat,seat)
   assert.equal(c.trip,null)
 }finally{game.close()}
})
