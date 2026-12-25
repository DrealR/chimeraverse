// What a machine chooses is part of the fight: it goes back with it, and it comes along into somebody else's world.
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {arena} from './arena.mjs'
import {copy,back,told} from './kept.mjs'
import {worlds} from './voyage.mjs'
const still={move:[0,0,0],boost:false,stroke:null,guard:false,power:null},hit={...still,stroke:[[0,0,0],[1,-.2,.11]]}
// As the page opens it: who is who, the turns, the gifts, the poured power. `open`: with all there is in the open world.
const start=({seed=7,owns=['reemy','oro'],open=false,minds=[false,true]}={})=>{const a=arena({seed,whole:true,pours:true,might:true,owns,minds,...(open?{climb:{home:0,worlds},grabs:true,dives:true,drops:true,covers:true,force:true,things:true,seas:true,wakes:true}:null)});if(!open)a.s.f.forEach((f,i)=>{f.x=[i*60,90,0];f.v=[0,0,0]});return a}
const mine=i=>{const k=i%480;return k>300&&k<450?{...still,gather:true,pouring:true}:i%50===10?hit:{...still,move:[.4,0,.3],pouring:false}}
const play=(a,from,n)=>{const heard=new Set;for(let i=from;i<from+n;i++){a.step([a.s.minds[0]?null:mine(i),null]);for(const e of a.s.events)if(e.by===1)heard.add(e.type)}return heard}
for(const open of [false,true])test(`going back${open?', in the open world':''}: the machine winds up, pours and strikes as it did`,()=>{
  let winds=0;for(const seed of open?[7]:[7,12,13]){const a=start({seed,open,owns:['reemy',seed===7?'oro':'ra']});play(a,0,200);const at=copy([a]),heard=play(a,200,900),one=a.print();winds+=heard.has('wind')||heard.has('pour');back(at);play(a,200,900);assert.equal(a.print(),one,'seed '+seed)}
  if(!open)assert.ok(winds>0,'and a machine did run its light into its hands: '+winds)
})
test('every die that rolls in a fight is found by a copy',()=>{
  const a=start(),b=start();for(const x of [a,b]){play(x,0,300)}
  const dies=x=>[...copy([x]).all.keys()].filter(o=>typeof o==='function'&&told(o)?.some(t=>t.set.length===2&&t.set.every(Number.isInteger)&&!t.held.length)).length
  assert.ok(dies(a)>=7,'found '+dies(a));assert.equal(dies(a),dies(b))
})
const shared=existsSync(new URL('./one-world/whole.mjs',import.meta.url))
test('somebody comes into a running world: it goes on the same for both, also when a machine flies',{skip:!shared&&'the shared world is not in this game'},async()=>{
  const {makeWhole}=await import('./one-world/whole.mjs'),{TABLES}=await import('./one-world/tables.mjs'),{writers}=await import('./kept.mjs'),W=makeWhole({told,hidden:writers})
  for(const seed of [7,9,11]){
    const x=start({seed}),y=start({seed}),X=[x,...TABLES],Y=[y,...TABLES],bx=W.births(X),by=W.births(Y);assert.equal(W.made(bx),W.made(by),'the same game')
    play(x,0,700);play(y,33,260);// (a copy may be refused while the lesson of a blow is among the last laws that ran: its words are longer than a copy may bring. So: a step later.)
    let k=700,ok=null;while(!ok&&k<4000){const p=W.pack(X,bx);try{ok=p&&W.check(structuredClone(p),Y,by)}catch(e){if(e.message!=='A word too long')throw e}if(!ok)play(x,k++,1)}assert.ok(ok,'never calm');W.put(ok);assert.equal(W.sum(Y),W.sum(X),'at once');for(const n of [240,960,1200]){play(x,k,n);play(y,k,n);k+=n;assert.equal(y.print(),x.print(),`seed ${seed}, ${n} steps on`)}
    assert.equal(W.sum(Y),W.sum(X),'all of it')
  }
})
