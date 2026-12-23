// How high a body can fly. The air it pushes on runs out above the towers, in every kind of fight.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,EDGE,ROOF,still} from './arena.mjs'
import {makeDesk} from './seat.mjs'
import {makeEntry} from './enter.mjs'
const up={...still,move:[0,1,0]},five=()=>Array.from({length:5},(_,i)=>({name:'b'+i,side:i<4?'a':'b',mind:false,x:[i*8-40,99,0]}))
const kinds={'two, as it always was':()=>arena({seed:4,minds:[false,false]}),'whole':()=>arena({seed:4,whole:true,minds:[false,false]}),'five':()=>arena({seed:4,whole:true,fighters:five()})}
for(const [name,make] of Object.entries(kinds))test('nobody flies out of the sky, however long they climb: '+name,()=>{
  for(const boost of [false,true]){const a=make(),f=a.s.f[0];let top=0;for(let i=0;i<120*40;i++){f.charge=3e7;a.step([{...up,boost}]);top=Math.max(top,f.x[1])}
    assert.ok(top>EDGE-20,'high places are still reached: '+top);assert.ok(top<=ROOF+12,(boost?'boost ':'fly ')+top)
    for(let i=0;i<240;i++)a.step([still]);assert.ok(Math.abs(f.v[1])<2&&f.x[1]>EDGE-40,'it can rest up there: '+f.x[1]);for(let i=0;i<240;i++)a.step([{...still,move:[0,-1,0]}]);assert.ok(f.x[1]<ROOF-80,'and come down: '+f.x[1])}
})
test('a chat that says !rise forty times stays in the sky with the others',()=>{
  const a=arena({seed:8,whole:true,fighters:[{name:'Hero',side:'a',mind:true,x:[0,90,0]},{name:'Wizard',side:'b',mind:true,x:[80,90,0]},...Array.from({length:4},(_,i)=>({name:'g'+i,side:'a',mind:true,x:[-60+i*9,95,40]}))]}),d=makeDesk(a),e=makeEntry(d);e.open('all');assert.ok(e.hear('ann','!join').ok)
  const i=d.seats().find(q=>q.held)?.i??a.s.f.length-1;let top=0;for(let k=0;k<40;k++){e.hear('ann','!rise fast');for(let n=0;n<40;n++){e.step();top=Math.max(top,a.s.f[i].x[1])}}
  assert.ok(top<=ROOF+12,'top '+top)
})
test('a body thrown up and out comes back by its own weight',()=>{
  const a=arena({seed:4,whole:true,minds:[false,false]}),f=a.s.f[0];f.x=[0,190,0];f.p=[0,f.mass*280,0];f.down=1.5;let top=0;for(let i=0;i<120*12;i++){a.step([still]);top=Math.max(top,f.x[1])}assert.ok(top<ROOF+90,'thrown to '+top);assert.ok(f.x[1]<=ROOF+1,'and back to '+f.x[1])
})
