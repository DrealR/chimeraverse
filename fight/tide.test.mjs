import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {readList,offered,next,now,begin,kept} from './radio.mjs'
import {makeRadio} from './radio.desk.mjs'
import {ride} from './tide.mjs'
const library=new URL('./music/',import.meta.url)
const json=JSON.parse(readFileSync(new URL('songs.json',library),'utf8'))
const list=readList(json)
test('every track can be chosen and all six are here',async()=>{
 assert.deepEqual(list.his.map(q=>q.name),['Breakaway','Redline','Crosscurrent'])
 assert.deepEqual(list.fresh.map(q=>q.name),['Knock Twice','Green Lights','Three Windows'])
 assert.deepEqual(readdirSync(library).sort(),['songs.json',...list.his.concat(list.fresh).map(q=>q.file)].sort())
 const radio=makeRadio({ask:async()=>json})
 await radio.list()
 for(const bank of ['his','fresh','his']){
   radio.pick(bank)
   assert.deepEqual(radio.tracks.map(q=>q.name),list[bank].map(q=>q.name))
   for(const i of [2,1,0]){
     assert.equal(radio.choose(i),true)
     assert.equal(radio.selected,i)
     assert.equal(radio.now.station,bank)
     assert.equal(radio.now.name,list[bank][i].name)
   }
   for(const bad of [3,-1,1.5,null,'1'])assert.equal(radio.choose(bad),false)
   radio.next()
   assert.equal(radio.selected,1)
 }
 radio.pick('off')
 assert.equal(radio.plays,false)
 assert.equal(radio.selected,-1)
 radio.next()
 assert.equal(radio.now.station,'off')
})
test('stored silence stays silent and the fight still has its own music',()=>{
 assert.deepEqual(offered(list),['his','fresh','own','off'])
 for(const station of ['off','own']){
   const s=begin(list,kept(list,{station,at:0}))
   assert.equal(s.station,station)
   assert.equal(now(list,next(list,s)),null)
 }
 assert.equal(now(list,begin(list,null)).name,'Breakaway')
 assert.equal(begin(list,{station:'his',last:'green-lights.m4a'}).station,'fresh')
 assert.deepEqual(offered(readList(null)),['own','off'])
 assert.equal(readList({songs:[{file:'../x.m4a',name:'Skip',seconds:90}]}).his.length,0)
})
test('every speed and impact leaves the measured space for the fight',()=>{
 for(let v=0;v<256;v++)for(let power=0;power<256;power++){
   const room=Math.max(0,32-(v>>2))+Math.min(power*2,64)
   const q=ride(v,power)
   assert.ok(Math.abs(q.gain-10**(-room/320))<1e-10)
   assert.equal(q.seconds,power>=4?.014:.18)
 }
 assert.deepEqual(ride(NaN,-1),ride(0,0))
 assert.deepEqual(ride(300,999),ride(255,255))
})
