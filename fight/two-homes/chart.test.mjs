import test from 'node:test'
import assert from 'node:assert/strict'
import '../first.mjs'
import {openPage} from '../fakepage.mjs'
import {course} from './helm.mjs'
import {clearance} from './chart.mjs'
import {ports} from './atlas.mjs'

test('open Worlds with T, choose a shore, close, gather and leave from the same seat',async()=>{
 const game=openPage({search:'?open&forever=405&born=spark',audio:false})
 try{
   await import('../play.mjs')
   const c=globalThis.chimera,h=c.twoHomes,frame=()=>c.one(1/60)
   for(let k=0;k<4;k++)frame()
   const {s,tape}=h.match,seat=h.seat,me=s.fighters[seat]
   assert.equal(s.planets.length,ports.length)
   const find=(node,check)=>check(node)?node:Array.from(node.children??[]).map(n=>find(n,check)).find(Boolean)
   const pick=name=>find(game.doc.body,n=>n.className===name)
   const punch=code=>{game.down(code);game.up(code);frame()}
   assert.equal(clearance(me),'')
   const at=me.planet,pane=pick('flight-chart')
   assert.ok(pane?.hidden)
   punch('KeyT')
   assert.equal(pane.hidden,false)
   const row=[...pick('map-deck').children]
   assert.equal(row.length,ports.length)
   assert.equal(row[0].disabled,true)
   assert.equal(row[1].disabled,false)
   const peek=pick('map-view'),toggle=()=>peek.onclick({stopPropagation(){}})
   const before=JSON.stringify(tape)
   assert.ok(peek)
   toggle();frame()
   assert.equal(pick('map-scene').hidden,false)
   assert.match(pick('map-lead').textContent,/Born on Spark City/)
   assert.match(pick('map-counts').children[0].textContent,/Spark [0-9]+/)
   assert.equal(s.stats.day.routes.aim[seat],-1)
   assert.equal(h.seat,seat)
   assert.equal(JSON.stringify(tape),before)
   toggle();frame()
   assert.equal(pick('map-scene').hidden,true)
   toggle();frame()
   assert.equal(pick('map-scene').hidden,false)
   punch('Escape')
   assert.equal(pane.hidden,true)
   assert.equal(h.seat,seat)
   assert.equal(s.stats.day.routes.aim[seat],-1)
   pick('map-key').onclick({stopPropagation(){}})
   row[1].onclick({stopPropagation(){}})
   frame();frame()
   assert.equal(pane.hidden,true)
   assert.equal(s.stats.day.routes.aim[seat],3)
   assert.equal(me.planet,at)
   assert.equal(me.zone,'planet')
   assert.ok(tape.some(a=>a[2]?.course===3))
   assert.equal(course(s,me).act,'gather')
   assert.equal(course(s,me).pack,'Call crew')
   assert.match(find(pick('helm'),n=>n.className==='tip').textContent,/Hold G.*32 MJ.*1 hand/)
   const charged=me.charge
   me.charge=32e6
   assert.equal(course(s,me).act,'launch')
   assert.match(course(s,me).tip,/Launch.*alone/)
   assert.doesNotMatch(course(s,me).tip,/Gather/)
   me.charge=charged
   punch('KeyZ')
   assert.ok(tape.some(a=>a[2]?.cargo==='take'))
   const party=s.stats.day.routes.haul.teams.find(t=>t.ids[0]===seat)
   assert.ok(party&&party.ids.length>=2)
   assert.equal(course(s,me).pack,'Leave crew')
   game.down('KeyG')
   for(let i=0;i<1900&&me.charge<36e6;i++)frame()
   game.up('KeyG')
   assert.equal(course(s,me).act,'launch')
   assert.match(find(pick('helm'),n=>n.className==='tip').textContent,/setting out.*1 hand/)
   punch('KeyO')
   for(let i=0;i<860&&me.zone==='planet';i++)frame()
   assert.equal(me.zone,'space')
   assert.equal(me.destPlanet,3)
   assert.equal(h.seat,seat)
   punch('KeyT')
   assert.equal(row.every(b=>b.disabled),true)
   punch('Escape')
   assert.equal(h.seat,seat)

   // Switch to a controlled landing to check the page input, independently
   // of the complete flight and rescue in atlas.test.mjs.
   const p=s.planets[4],a=s.stats.day.arks[me.side],landed=[14,5,14]
   Object.assign(me,{zone:'planet',planet:4,state:'down',downTime:6,launching:false,
     carriedBy:-1,carryingBody:-1,v:[0,0,0],localPos:landed,worldPos:landed.map((x,i)=>x+p.top[i])})
   Object.assign(a,{built:true,stoneKg:108,metalKg:156,target:-1,carryingBody:-1,charge:5e6,lightIn:5e6})
   punch('KeyT')
   const bell=pick('map-hail'),start=tape.length
   assert.equal(bell.hidden,false)
   assert.equal(pane.hidden,false)
   bell.onclick({stopPropagation(){}})
   assert.equal(pane.hidden,true)
   frame();frame()
   assert.equal(s.stats.day.routes.signals[me.side],seat)
   assert.equal(tape.slice(start).filter(a=>a[2]?.grab).length,1)
   assert.ok(!tape.slice(start).some(a=>a[2]?.course!==undefined))
   assert.equal(h.seat,seat)
   punch('KeyT')
   assert.equal(bell.hidden,true)
   assert.match(pick('map-cue').textContent,/Call sent/)
   punch('Escape')
 }finally{game.close()}
})
