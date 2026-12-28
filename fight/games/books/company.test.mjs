// Deliberately small. The heavier replay lives beside the release evidence.
import test from 'node:test'
import assert from 'node:assert/strict'
import {lineup,meet,legend,label,introduction,openBook,leaf,collect,latest,signs,castList,archive,giveMoon,carrying,phase,keepsake} from './company.mjs'
import {album,slip,unpack} from './album.mjs'
import {line} from '../words.mjs'
import {kits} from '../harbor/kits.mjs'
import {uniformFor} from '../harbor/foundry.mjs'
import {who} from '../harbor/circuit.mjs'
const blank=()=>{
 const people=Array.from({length:30},(_,i)=>i<22?{name:'pilot '+i}:{pilot:'Breakwater',name:Object.keys(kits)[i-22]})
 return {show:true,many:30,people,seed:77,bout:8,course:1,grow:{who:people.map(()=>({level:{cut:1,beam:3}}))},stats:[],tally:people.map(()=>({downs:1})),s:{tick:120,time:1,f:people.map((_,i)=>({i,v:[0,0,0],x:[i,0,0]}))}}
}
test('Eight book heroes wear the existing articulated suits. A title cannot rename a guest or change a replay.',()=>{
 const g=blank(),before=JSON.stringify(g)
 meet(g);meet(g)
 assert.equal(leaf(g).length,8)
 assert.deepEqual(leaf(g).map(x=>x.name).sort(),['Achilles','Beowulf','Captain Nemo','Monkey King','Robin Hood','Scheherazade','The Count','The Creature'])
 assert.equal(new Set(leaf(g).map(x=>x.source)).size,8)
 for(const [i,p] of g.people.entries()){
   const h=legend(p)
   assert.equal(introduction(p,false),label(p))
   if(i<22){assert.ok(!h);assert.equal(introduction(p,true),p.name);continue}
   assert.equal(introduction(p,true),h.name+' ('+p.name+')')
   assert.equal(label(p),h.name);assert.equal(uniformFor(p),kits[p.name])
   assert.equal(who(g,i).name,h.name);assert.equal(who(g,i).level,3)
   assert.equal(openBook(g,h.id),i)
   assert.ok(h.source&&h.price>0&&h.bond&&h.teacher&&h.debt)
 }
 assert.equal(before,JSON.stringify(g))
 for(const variant of [{own:true},{name:'friend'},{pilot:'visitor'},{shade:true}]){
   const x=blank();Object.assign(x.people[22],variant);meet(x)
   assert.equal(leaf(x).length,7);assert.equal(legend(x.people[22]),null)
 }
 for(const args of [{many:2},{show:false},{flight:{}}]){
   const x=Object.assign(blank(),args);meet(x);assert.equal(leaf(x).length,0)
 }
 for(const id of ['','constructor','__proto__',null,22])assert.equal(openBook(g,id),-1)
 const it=leaf(g)[0];g.s.f[it.i].out=true;assert.equal(openBook(g,it.id),-1)
 assert.equal(leaf(g).find(h=>h.id===it.id).out,true)
 g.s.f[it.i].out=false;g.s.f[it.i].within=3;assert.equal(openBook(g,it.id),-1)
 g.s.f[it.i].within=-1;g.result={};assert.equal(openBook(g,it.id),-1)
})
test('A quiet match grows nothing. Twelve different contacts can each leave a page with a real tick.',()=>{
 assert.ok(Object.keys(signs).length>=12)
 for(const type of Object.keys(signs)){
   const g=blank();meet(g);collect(g,[])
   assert.equal(latest(g),null)
   for(const bad of [{by:28,to:28},{by:-1,to:22},{by:22,to:30},{by:29,to:2.25},{by:1,to:2}])collect(g,[{type,...bad}])
   assert.equal(latest(g),null)
   const event={type,by:28,to:23,part:'hit',text:'discard me'}
   g.s.tick++;collect(g,[event]);const c=latest(g)
   assert.equal(c.round,8);assert.equal(c.tick,121);assert.equal(c.seconds,1);assert.equal(c.type,type)
   assert.ok(c.hero==='monkey'||c.hero==='scheherazade');assert.equal(c.feathers,1)
   assert.ok(c.lines.join(' ').split(/\s+/).length<=12)
   assert.ok(!JSON.stringify(c).includes('discard me'))
   assert.equal(Object.isFrozen(c),true);assert.equal(Object.isFrozen(c.lines),true)
   collect(g,[event,event]);assert.deepEqual(latest(g),c)
 }
})
test('A wing for a new joke, one moon per round. Rereading and three cameras have no effect.',()=>{
 const run=()=>{
   const g=blank();meet(g)
   const raw=JSON.stringify(g)
   collect(g,[{type:'constructor',by:22,to:23}]);assert.equal(latest(g),null)
   const events=Object.keys(signs).map((type,i)=>({type,by:22+i%8,to:10}))
   collect(g,events);collect(g,events.slice().reverse())
   const c=latest(g)
   assert.equal(c.feathers,8);assert.equal(c.moon,true);assert.equal(raw,JSON.stringify(g))
   for(let k=0;k<3;k++)assert.equal(latest(g),c)
   assert.equal(castList(g).length,8)
   g.bout++;meet(g);assert.equal(latest(g),null)
   return c
 }
 assert.deepEqual(run(),run())
})
test('Books and uniforms each point to a single place',()=>{
 assert.equal(new Set(lineup.map(h=>h.id)).size,8)
 assert.deepEqual(lineup.map(h=>h.uniform),Object.keys(kits))
 assert.ok(lineup.every(h=>h.name&&h.source&&h.book&&h.gift&&h.name.length<=16))
})

test('Eight different moments light the moon. Taking it through the Veil is local and does not touch either match.',()=>{
 const g=blank();meet(g)
 const before=JSON.stringify(g)
 assert.equal(phase(g),0)
 const events=Object.keys(signs).slice(0,8).map(type=>({type,by:24,to:27}))
 collect(g,events.slice(0,7));assert.equal(phase(g),7);assert.equal(giveMoon(g,'monkey'),false)
 collect(g,events)
 assert.equal(phase(g),8)
 assert.equal(giveMoon(g,'bogus'),false)
 assert.equal(giveMoon(g,'monkey'),true);assert.equal(carrying(g),28)
 assert.equal(giveMoon(g,'nemo'),true);assert.equal(carrying(g),26)
 assert.equal(before,JSON.stringify(g))
 const second=blank();second.bout++
 meet(second,[],latest(g))
 assert.equal(phase(second),8)
 assert.equal(archive(second).length,0)
 assert.equal(giveMoon(second,'count'),true);assert.equal(carrying(second),29)
 assert.equal(carrying(g),26)
 second.s.f[23].out=true;assert.equal(giveMoon(second,'scheherazade'),false)
 assert.ok(!!keepsake(second))
})
test('A kept joke survives revisits, a full album, broken storage and a forged label without keeping a private name',()=>{
 const g=blank();meet(g)
 let memory=''
 const w={localStorage:{setItem:(k,v)=>{memory=v},getItem:()=>memory}}
 const a=album(w)
 for(const type of Object.keys(signs)){
    g.s.tick++;g.s.time+=.23
    const e={type,by:28,to:0,part:'hit'}
    collect(g,[e])
    const card=archive(g).at(-1)
    assert.ok(a.save(card))
    assert.ok(a.save(card));assert.ok(a.stored)
    assert.equal(a.read(0).tick,card.tick);assert.equal(a.read(0).hero,'monkey')
    assert.equal(a.read(0).partner,null);assert.ok(!memory.includes('pilot'))
    const bad=slip(card)
    for(const [i,v] of [[0,'constructor'],[1,'private chat'],[2,'toString'],[3,'<b>'],[4,-2],[5,NaN],[6,9],[7,8],[9,6],[10,-19],[11,Infinity]]){
       assert.equal(unpack(bad.with(i,v)),null)
    }
 }
 assert.equal(a.count,8)
 const b=album(w);assert.equal(b.count,8);assert.deepEqual(b.read(0),a.read(0))
 const outside=album({get localStorage(){throw Error('Unavailable')}})
 assert.equal(outside.count,0);assert.ok(outside.save(latest(g)));assert.equal(outside.count,1)
 assert.equal(outside.stored,false)
 memory='not a slip';assert.equal(album(w).count,0)
 memory='[["bad",1,2,3,4]]';assert.equal(album(w).count,0)
})
test('An announcer reads a book title in the field. The old name stays on the tape.',()=>{
 const g=blank();meet(g)
 assert.match(line(g,{type:'fall',to:28,by:25})[0],/Monkey King is out/)
 assert.match(line(g,{type:'fall',to:25,by:28},{follow:28})[0],/Monkey King took Achilles out/)
 assert.equal(g.people[28].name,'Latch II')
})
