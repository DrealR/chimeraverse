// The words for a blow on arrival, against the fight itself: what the row promises is what a press does.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from './arena.mjs'
import {worlds} from './voyage.mjs'
import {body} from './clash.mjs'
import {arrivals} from './arrival.mjs'
import {moment,movesAt,row,wordFor,URGENT} from './see.learn.mjs'
import {press,observe,WAIT} from './see.watch.mjs'
import {move,buttonsOf,AT} from './padmap.mjs'
const calm={out:false,down:0,held:false,holding:null,seam:false,drawing:false,sent:false,threat:false,second:[],loose:false,charge:6e7,low:4e7,far:300,reach:18}
const all={quick:{n:9},heavy:{n:9},guard:{n:9}} // learnt long ago
const still={move:[0,0,0],jobs:[],on:[]},open=()=>arena({seed:worlds[0].seed,climb:{home:0,worlds},minds:[false,false],pours:true,whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,things:true})
const put=(q,x,v)=>{q.x=[...x];q.v=[...v];q.p=body({mass:q.mass,v}).p}
test('two hundred ways to fly: when the row says a blow waits, a press makes it wait, and when it says nothing about it, it does not',()=>{
  let k=11;const roll=()=>(k=(k*48271)%2147483647)/2147483647,between=(a,b)=>a+(b-a)*roll(),a=open(),[f,o]=a.s.f;let n=0;while(a.s.phase!=='fight'&&n++<900)a.step([still,still]);assert.equal(a.s.phase,'fight')
  const seen={racing:0,coming:0,both:0,none:0},wrong=[]
  for(let i=0;i<200;i++){
    a.step([still,still]);a.s.phase='fight';f.target=1;o.target=0;for(const q of [f,o]){q.down=0;q.act=q.hold=q.step=null;q.guard=-1;q.charge=6e7;q.heldBy.length=0;if(q.fist){q.fist.spear=q.fist.dodge=q.fist.rush=q.fist.next=null;q.fist.reel=0;q.fist.move=q.fist.phase=null}}
    const d=between(40,900) /* nearer than that it is there within the same step */,mine=between(0,980),theirs=i%3?0:between(0,980),off=between(-.5,.5);put(f,[-60,520,0],[mine*Math.cos(off),mine*Math.sin(off),0]);put(o,[-60+d,520,0],[-theirs,0,0])
    const at=scale=>{const v=[f.v,o.v];f.v=f.v.map(x=>x*scale);o.v=o.v.map(x=>x*scale);const r=arrivals(a.s,f);[f.v,o.v]=v;return r},say=at(1);if(JSON.stringify(at(.96))!==JSON.stringify(at(1.04)))continue // on the edge itself either is right
    seen[say.racing&&say.coming?'both':say.racing?'racing':say.coming?'coming':'none']++;assert.equal(arrivals(a.s,o).coming,say.racing,'the other one is told of the same thing');assert.equal(arrivals(a.s,o).racing,say.coming)
    a.step([{...still,jobs:['quick'],on:['quick']},still]);if(!!f.fist.spear!==(say.racing||say.coming))wrong.push(`${d|0} m, ${mine|0} and ${theirs|0} m/s: said ${JSON.stringify(say)}, waits ${!!f.fist.spear}`)
    if(f.fist.spear)assert.equal(arrivals(a.s,o).coming,true,'a blow that waits for you is told until it is there')
  }
  // Nobody fights yet and it is no person: one who only flies past is no attack, and only somebody very fast is told of.
  const calm_=v=>{f.target=o.target=-1;f.fist.spear=null;put(f,[-60,520,0],[v,0,0]);put(o,[200,520,0],[0,0,0]);return arrivals(a.s,o).coming};assert.equal(calm_(300),true,'a person');a.s.minds[0]=()=>still;a.s.flown[0]=false;assert.equal(calm_(300),false);assert.equal(calm_(700),true)
  assert.deepEqual(wrong,[]);assert.ok(Object.values(seen).every(v=>v>=8),JSON.stringify(seen))
})
test('somebody on the way is told at once, with the words for it, however well you know the moves',()=>{
  const ids=q=>row(all,'learning',{...calm,...q}),words=q=>movesAt({...calm,...q}).map(id=>wordFor(moment({...calm,...q}),id,move(id).name))
  assert.deepEqual(ids({}).filter(id=>['quick','heavy','guard'].includes(id)),[]);assert.deepEqual(ids({racing:true}),['quick','heavy']);assert.deepEqual(words({racing:true}),['Hit on arrival','Heavy hit on arrival'])
  assert.deepEqual(ids({coming:true}),['guard']);assert.deepEqual(words({coming:true}),['Block']);assert.deepEqual(ids({coming:true,racing:true}),['guard','quick','heavy']);assert.deepEqual(buttonsOf('guard'),[AT.l1])
  assert.deepEqual(row(all,'off',{...calm,coming:true}),[],'hints that are off stay off');assert.ok(['racing','coming','headon'].every(m=>URGENT.includes(m)))
})
test('what is happening to you comes first: on the ground you get up, with L2 held your powers stay, and Block is told even then',()=>{
  const at=q=>moment({...calm,...q});assert.equal(at({down:1,coming:true}),'down');assert.equal(at({held:true,coming:true}),'held');assert.equal(at({second:['power1','power2'],racing:true}),'second','Square is a power there');assert.equal(at({second:['power1','power2'],coming:true,racing:true}),'coming')
})
test('a blow of a bare hand came, and one the fight did not take did not',()=>{
  const f={v:[0,0,0],charge:1,down:0,guard:-1},after=(id,events,t=.02)=>observe(press([],{move:id,t:0,f}),{t,f,events}).done.map(d=>d.came)
  for(const id of ['quick','heavy'])assert.deepEqual(after(id,[{type:'fist',fist:'jab'}]),[true]);assert.deepEqual(after('grab',[{type:'fist',fist:'jab'}]),[],'a blow is no grab');assert.deepEqual(after('quick',[],WAIT+.1),[false])
})
