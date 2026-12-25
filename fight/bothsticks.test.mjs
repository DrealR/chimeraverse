// Both sticks clicked together: one press, and neither half of it counts by itself.
import test from 'node:test'
import assert from 'node:assert/strict'
import {AT,COUNT} from './padmap.mjs'
import {makePad,TOGETHER} from './pad.mjs'
const pad=(down=[],axes=[0,0,0,0])=>({connected:true,index:0,timestamp:0,mapping:'standard',id:'DualSense Wireless Controller',axes,buttons:Array.from({length:COUNT},(_,i)=>({pressed:down.includes(i),value:+down.includes(i)}))})
const AHEAD=[0,-1,0,0],BACK=[0,0,0,0],{l3,r3}=AT
// Every picture of these hands, one after the other: [pictures, buttons, stick].
let gift=true // whether your own gift could be done now: then a run, a gear and a lock wait for the other stick
const play=(...l)=>{const p=makePad(),said={gears:0,locks:0,asked:[],runs:[]};p.gift=gift;p.read([pad()],true,1/60);for(const [n,down,axes=BACK] of l)for(let i=0;i<n;i++){const g=p.read([pad(down,axes)],true,1/60);said.gears+=+!!g.gear;said.locks+=+!!g.lock;said.asked.push(...g.asked.filter(id=>id==='lock'));said.runs.push(g.boost)}return said}
const ends=q=>q.runs.at(-1),near=Math.floor(TOGETHER*60),far=near+2
test('together, in either order and up to the last picture that counts: no gear, no lock and no run',()=>{
  for(const [one,two] of [[l3,r3],[r3,l3]])for(let gap=0;gap<=near;gap++)for(const axes of [BACK,AHEAD])for(const last of [[],[one],[two]]){
    const q=play([5,[],axes],[gap,[one],axes],[8,[l3,r3],axes],[4,last,axes],[30,[],axes]),why=`${one} first, ${gap} pictures, ${axes}`
    assert.deepEqual([q.gears,q.locks,q.asked.length,ends(q)],[0,0,0,false],why)}
})
test('clicked first and pushed a breath later, it is still no run',()=>{for(let gap=0;gap<4;gap++){const q=play([gap,[l3]],[2,[l3,r3]],[8,[l3,r3],AHEAD],[30,[],AHEAD]);assert.deepEqual([q.gears,q.locks,q.runs.includes(true)],[0,0,false],`${gap} pictures`)}})
test('an old run is forgotten: after it, both sticks at rest and then a push begin nothing',()=>{const q=play([5,[],AHEAD],[4,[l3],AHEAD],[30,[],AHEAD],[4,[l3],AHEAD],[30,[],AHEAD],[30,[]],[3,[l3]],[6,[l3,r3]],[30,[],AHEAD]);assert.deepEqual([q.gears,q.locks,ends(q)],[1,0,false])})
test('in a run the run goes on, in the gear it had',()=>{
  for(const [one,two] of [[l3,r3],[r3,l3]])for(let gap=0;gap<=near;gap++){const q=play([5,[],AHEAD],[4,[l3],AHEAD],[30,[],AHEAD],[gap,[one],AHEAD],[8,[l3,r3],AHEAD],[30,[],AHEAD]);assert.deepEqual([q.gears,q.locks,ends(q)],[0,0,true],`${one} first, ${gap} pictures`)}
})
test('one after the other they are what they were: a lock, a run and a gear, once each',()=>{
  gift=false
  assert.equal(play([5,[r3]],[5,[]]).locks,1,'let go');assert.equal(play([60,[r3]],[5,[]]).locks,1,'kept down');assert.deepEqual(play([60,[r3]],[5,[]]).asked,['lock'])
  let q=play([5,[],AHEAD],[4,[l3],AHEAD],[30,[],AHEAD]);assert.deepEqual([q.gears,ends(q)],[0,true],'the first click is the run itself');assert.equal(q.runs[5],true,'and in the very picture it was pressed in')
  q=play([5,[],AHEAD],[4,[l3],AHEAD],[30,[],AHEAD],[4,[l3],AHEAD],[30,[],AHEAD],[60,[l3],AHEAD],[9,[],AHEAD]);assert.deepEqual([q.gears,ends(q)],[2,true],'every click after it is a gear, tapped or kept down')
  q=play([5,[],AHEAD],[4,[l3],AHEAD],[30,[],AHEAD],[far,[l3],AHEAD],[8,[l3,r3],AHEAD],[9,[],AHEAD]);assert.deepEqual([q.gears,q.locks],[1,1],'too far apart is two clicks')
  q=play([5,[],AHEAD],[4,[l3],AHEAD],[30,[],AHEAD],[2,[l3],AHEAD],[9,[]]);assert.deepEqual([q.gears,ends(q)],[0,false],'the stick let go before the click is over: no gear, the run is over')
})
