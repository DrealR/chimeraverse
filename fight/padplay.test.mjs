import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {COMBOS,LINK,LAST,TOLD,makePlay,didOf,endingOf,keysOf,partner} from './padplay.mjs'
import {MOVES,AT} from './padmap.mjs'
const ME=0,ev=(type,more={})=>({type,by:ME,to:1,...more}),blow=fist=>ev('fist',{fist})
// What the fight says for each thing a combo asks for, and the press before it.
const SAYS={quick:['quick',blow('jab')],up:['heavy',blow('launch')],away:['heavy',blow('send')],down:['heavy',blow('spike')],after:['jump',ev('rush')],dodge:['dodge',ev('dodge')],behind:['step',ev('step')],blast:['beam',ev('beam')],grab:['grab',ev('grab')],throw:['grab',ev('fling')],parry:['guard',{type:'spring',by:1,to:ME}]}
const play=(p,did,gap=.3)=>{let last=null;for(const d of did){const [press,e]=SAYS[d];p.pressed([press]);p.saw([],ME,gap-.01);last=p.saw([e],ME,.01)??last}return last}
test('every combo has a name of its own, asks for real buttons, and is found by doing it',()=>{
  assert.equal(new Set(COMBOS.map(c=>c.id)).size,COMBOS.length);assert.equal(new Set(COMBOS.map(c=>c.name)).size,COMBOS.length);assert.equal(new Set(COMBOS.map(c=>c.did.join())).size,COMBOS.length)
  for(const c of COMBOS){assert.ok(c.by.every(q=>MOVES.some(m=>m?.id===q.id)),c.id);assert.ok(keysOf(c).every(k=>k.keys.length),c.id);assert.ok(c.name.length<24);const p=makePlay();assert.equal(play(p,c.did)?.id,c.id,c.id);assert.equal(p.chain.name,c.name);assert.equal(p.chain.count,c.did.length);assert.ok(p.found.includes(c))}
})
test('a press the fight did not answer counts for nothing, and neither does a blow of somebody else',()=>{
  const p=makePlay();for(let i=0;i<5;i++){p.pressed(['quick']);p.saw([],ME,.2)}assert.equal(p.chain,null);assert.deepEqual(p.found,[]);for(let i=0;i<5;i++)p.saw([{type:'fist',by:1,fist:'jab'},{type:'hit',by:1}],ME,.2);assert.equal(p.chain,null);assert.equal(p.kept.hits,0)
})
test('too slow is a new chain, and one thing between is no longer that combo',()=>{
  const p=makePlay();play(p,['quick','quick','quick'],LINK+.05);assert.deepEqual(p.found,[]);assert.equal(p.chain,null);const q=makePlay();play(q,['quick','dodge','quick','quick']);assert.deepEqual(q.found.map(c=>c.id),['slip']);assert.equal(q.chain.count,4)
})
test('a quick and a heavy blow with the same word from the fight are told apart by the press',()=>{assert.equal(didOf(blow('kick'),ME,false),'quick');assert.equal(didOf(blow('kick'),ME,true),'heavy');assert.equal(didOf(blow('spike'),ME,false),'quick');assert.equal(didOf(blow('spike'),ME,true),'down');assert.equal(didOf({type:'spring',by:ME,to:1},ME),null,'their parry is not yours');assert.equal(didOf({type:'spring',by:1},ME),'parry','a parried blade does not say whose guard it was');assert.equal(didOf(ev('rush',{tip:9}),ME),'quick','a blow with the blade');assert.equal(didOf(ev('rush'),ME),'after','the jump after them')})
test('the longest ending is the one that is named, and one hint is left until all are found',()=>{
  assert.equal(endingOf(['up','after','quick','quick']).id,'sky');const p=makePlay();for(const c of COMBOS){assert.ok(p.next);play(p,c.did);p.saw([],ME,LINK+.1);assert.ok(!p.found.includes(p.next))}assert.equal(p.next,null);assert.equal(p.found.length,COMBOS.length)
})
test('the name of a move comes with its line and goes again, a power says the name on its card, and the row stays short',()=>{
  const p=makePlay({cards:()=>({power1:'Water whip'})});p.pressed(['power1']);assert.equal(p.shown.name,'Water whip');p.pressed(['jump']);assert.equal(p.shown.name,'Jump');assert.ok(p.shown.line);p.tick(TOLD+.01);assert.equal(p.shown,null)
  for(let i=0;i<30;i++)p.pressed(['quick']);assert.equal(p.row.length,LAST);p.pressed(['heavy']);p.saw([blow('launch')],ME);assert.equal(p.shown.name,'Launch')
})
test('the partner is left alone while you hit them, then gets up whole, and comes back from far away',()=>{
  assert.equal(partner({down:1,far:90,whole:.4,quiet:.2}),null);assert.equal(partner({down:1,quiet:LINK}),'heal');assert.equal(partner({whole:.7,quiet:LINK}),'heal');assert.equal(partner({far:90,quiet:LINK}),'back');assert.equal(partner({far:20,quiet:9}),null)
})
test('what is kept is small, counts only, and the same presses give the same',()=>{
  const run=()=>{const p=makePlay();for(const c of COMBOS){play(p,c.did);p.saw([ev('hit')],ME,.1);p.saw([],ME,2)}return p.kept},a=run();assert.deepEqual(a,run());assert.ok(JSON.stringify(a).length<700);assert.deepEqual(Object.keys(a),['v','kind','seconds','moves','hits','longest','found']);assert.equal(a.hits,COMBOS.length);assert.ok(Object.values(a.moves).every(Number.isInteger))
})
// Every combo in the fight itself, with the names of the jobs a controller asks for. Passed over where the fight is not beside this file.
const beside=['./arena.mjs','./voyage.mjs','./fists.mjs'].every(n=>existsSync(new URL(n,import.meta.url)))
test('every combo can be done in the fight itself',{skip:!beside&&'it needs the fight beside it'},async()=>{
  const {arena}=await import('./arena.mjs'),{worlds}=await import('./voyage.mjs'),w=worlds[0],bad=[]
  const lean={up:[0,0,0],down:[0,0,0],side:[0,0,0]},aim={up:'up',down:'down',side:'away'}
  const EARNED=['behind','blast'] // these need more Super Atoms than you begin with
  for(const all of [false,true])for(const c of COMBOS){if(!all&&c.did.some(d=>EARNED.includes(d)))continue
   let done=false,last='';for(let late=6;!done&&late<(c.did.includes('parry')?80:7);late+=5){ // a parry has its moment, and here the test looks for it
    const a=arena({seed:w.seed,climb:{home:0,worlds},minds:[false,false],pours:true,whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,things:true}),s=a.s,p=makePlay(),still={move:[0,0,0],jobs:[],on:[]},story=[];let foe=still
    if(all)a.step([{...still,full:true},still]) // in the open world you earn your powers and your blade; a practice gives them all
    const step=(n,x={})=>{for(let i=0;i<n;i++){a.step([{...still,...x,...(i?{jobs:[]}:null)},foe]);foe=still;for(const e of s.events)if(didOf(e,ME,true)||e.type==='hit')story.push(e.type+(e.fist?':'+e.fist:'')+(e.by===ME?'':'(them)'));p.saw(s.events,ME,s.time-was);was=s.time}};let was=s.time
    step(120);for(const f of s.f)f.charge=4e7
    const until=d=>{const from=p.kept.longest,n0=story.length;for(let i=0;i<150;i++){const k=story.length;step(1);if(story.length>k&&story.slice(n0).some(q=>d(q)))return true}return false}
    for(const [i,q] of c.by.entries()){
      const id=q.id;p.pressed([id]);const x=s.f[1].x.map((v,k)=>v-s.f[0].x[k]),l=Math.hypot(x[0],x[2])||1,to=[x[0]/l,0,x[2]/l]
      if(id==='grab'){step(30,{grab:true,move:to});step(1,{grab:true,throw:to});step(14)}
      else if(id==='guard'){foe={...still,jobs:['quick'],on:['quick'],move:to.map(v=>-v)};step(1);step(late);step(24,{guard:true,on:['guard']})}
      else if(id==='beam'){step(60,{power:'beam',move:[0,0,0]})}
      else if(id==='step'){step(1,{power:'step'});step(30)}
      else{const n=story.length;step(6,{jobs:[id],on:[id],move:id==='dodge'?[to[2],0,-to[0]]:to,...(id==='heavy'?{aim:aim[q.lean]}:null)});for(let k=0;k<110&&!(id==='jump'||id==='dodge'?story.length>n:story.slice(n).some(e=>e.startsWith('hit')));k++)step(1);step(id==='jump'?3:10)}
    }
    step(30);done=p.found.some(f=>f.id===c.id);last=story.join(' ')}
   if(!done)bad.push(`${c.id}${all?' with everything':''}: ${last}`)
  }
  assert.deepEqual(bad,[])
})
