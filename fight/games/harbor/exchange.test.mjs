import test from 'node:test'
import assert from 'node:assert/strict'
import {see,exchange} from './exchange.mjs'
import {circuit} from './circuit.mjs'
import {on_card} from './call-check/laws.mjs'

const many=30
const roster=f=>Array.from({length:many},(_,i)=>f(i))
function round(){
 const g={show:true,many,bout:344,seat:-1,seed:344,tape:[],
  s:{tick:0,time:0,events:[],f:roster(i=>({i,x:[i,2,0],v:[10,0,0],guard:-1,act:{kind:'strike'}}))},
  people:roster(i=>({name:['Kestrel','Deji'][i]??'Fighter '+i,first:'beam',meta:i?{}:{model:'Kestrel'}})),
  stats:roster(()=>({})),tally:roster(()=>({downs:0})),grow:{who:roster(()=>({level:{cut:1,beam:3}}))}}
 const cup=circuit({session:null,store:null})
 cup.begin(g,344,0)
 function play(tick,...events){
   g.s.tick=tick;g.s.time=tick/120;g.s.events=events
   cup.step()
 }
 return {g,play}
}
const ev=(type,by=0,to=1,extra={})=>Object.freeze({type,by,to,...extra})

test('R344 • an attempted beam, a normal hit, a rush and the actual return',()=>{
 const {g,play}=round()
 play(83,ev('beam',0,1,{energy:14000000}))
 assert.equal(exchange(g,0,1).label,'BEAM FIRED')
 play(830,ev('hit',0,1,{energy:2385000}))
 assert.equal(exchange(g,1,0).label,'HIT')
 play(886,ev('hit',0,1,{energy:2725000}),ev('bump',0,27))
 assert.equal(exchange(g,0,27),null)
 play(952,ev('hit',0,1,{speed:282.7,rush:287.4,energy:4360000}))
 const before=JSON.stringify(g)
 assert.equal(exchange(g,1,0).label,'RUSH HIT')
 assert.equal(JSON.stringify(g),before,'drawing does not write into the fight')
 play(980,ev('rush',1,0),ev('hit',1,0,{energy:1159000}))
 assert.deepEqual(exchange(g,0,1),{by:1,to:0,tone:'strike',label:'RETURN HIT',age:0})
})
test('R360 • the two beams meet, contact resolves once and the guard belongs to the defender',()=>{
 const {g,play}=round()
 play(43,ev('beam'))
 play(47,ev('seam-open'))
 assert.equal(exchange(g,1,0).label,'BEAM CLASH')
 play(51,ev('burn'),ev('seam-reached'),ev('draw'))
 assert.equal(exchange(g,1,0).label,'BEAM HIT')
 play(92,ev('spring',25,22))
 assert.deepEqual(exchange(g,25,22),{by:22,to:25,tone:'guard',label:'PARRY',age:0})
 play(211,ev('clash',11,19))
 assert.equal(exchange(g,11,19).label,'BLADE CLASH')
 play(226,ev('soak',28,0))
 assert.equal(exchange(g,0,28).by,0)
 assert.equal(exchange(g,0,28).label,'BLOCK')
 play(2513,ev('seam-together',29,-1))
 assert.equal(exchange(g,29,-1),null)
})
test('a public card has a precise lifetime and can never move to a new round',()=>{
 const {g,play}=round()
 play(23,ev('clash',0,1,{fist:'jab'}))
 for(const d of [0,1,72,107,108,109,255,256,30000]){
   g.s.tick=23+d
   assert.equal(exchange(g,1,0)?.label??null,d<108?'FIST CLASH':null)
 }
 play(10)
 assert.equal(exchange(g,0,1),null)
 play(18,ev('hit'))
 g.bout++
 assert.equal(exchange(g,0,1),null)
 play(19,ev('grab'))
 g.flight={}
 assert.equal(exchange(g,1,0),null)
 delete g.flight
 g.result={team:[0]}
 assert.equal(exchange(g,1,0),null)
})
test('two bytes of on_card agree with the duration and pair rules',()=>{
 for(let t=0;t<256;t++)for(let pair=0;pair<256;pair++)
   assert.equal(on_card(t,pair),+(pair===1&&t<108))
})
test('private slots, off-camera duels, missed attempts and unpaired throws',()=>{
 const {g,play}=round()
 play(900,ev('fling',0,-1),ev('grab',0,0),ev('swing'),ev('reach'),ev('more',0,1,{part:'turned'}))
 assert.equal(exchange(g,0,1),null)
 play(901,ev('clash',0,2),ev('hit',0,15))
 see(g,[ev('hit',-1,1),ev('hit',30,1),ev('hit',0,1.1)])
 assert.equal(exchange(g,0,1),null)
 for(const many of [6,12]){
   g.many=many
   see(g,[ev('hit')])
   assert.equal(exchange(g,0,1),null)
 }
})
