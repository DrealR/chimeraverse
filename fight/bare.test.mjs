// The law of the clear picture: what is seen when, and the one line of help.
import test from 'node:test'
import assert from 'node:assert/strict'
import {shows,makeHelp,did,missing,LINES,FIRST,GAP,REST,VISITS} from './bare.mjs'
const n={strike:'R2',guard:'Circle',jump:'Cross',all:'L2',options:'Options'},q=(o={})=>({device:'keys',fight:false,canFly:false,calling:'',n,hush:false,...o})
const run=(h,s,o)=>{let t=null;for(let k=0;k<s*20;k++)t=h.step(.05,q(o));return t}
test('nobody fights: nothing but the world, until L2 or its key is held',()=>{
  const v=shows({city:true});assert.deepEqual(v,{clear:true,powers:false,bars:false,thumbs:false});assert.equal(shows({city:true,held:true}).powers,true);assert.equal(shows({city:true,held:true}).bars,false)
  assert.equal(shows({city:true,fight:true}).bars,true);assert.equal(shows({city:true,fight:true}).powers,false)
})
test('fingers keep their buttons, a tournament keeps its page, and the switch goes before both',()=>{
  assert.equal(shows({city:true,touch:true}).clear,false);assert.equal(shows({city:false}).clear,false);assert.equal(shows({city:true,buttons:true}).clear,false)
  const v=shows({city:true,touch:true,buttons:false});assert.equal(v.clear,true);assert.equal(v.thumbs,true,'a finger cannot play without them')
})
test('one line at a time, and once you did it, it is gone for good',()=>{
  let kept=null;const h=makeHelp({keep:v=>kept=v});assert.equal(run(h,FIRST-.2),null);assert.equal(run(h,.4),'W A S D to walk');assert.equal(run(h,3),'W A S D to walk')
  h.did(['walk']);assert.equal(run(h,GAP-.5),null);assert.equal(run(h,1),'Drag to look around')
  const later=makeHelp({store:JSON.parse(JSON.stringify(kept))});assert.equal(run(later,FIRST+.2),'Drag to look around');later.did(['look','powers','options']);assert.equal(run(later,60),null,'nothing left to say')
})
test('a line you leave alone rests, and after a few visits it stays away',()=>{
  let store=null;for(let k=0;k<VISITS;k++){const h=makeHelp({store,keep:v=>store=v});assert.equal(run(h,FIRST+1),'W A S D to walk');assert.equal(run(h,REST),null);assert.notEqual(run(h,GAP+1),'W A S D to walk')}
  assert.notEqual(run(makeHelp({store}),FIRST+1),'W A S D to walk')
})
test('it speaks of what you hold in your hands, and of flying only when you can',()=>{
  const h=makeHelp();h.did(['walk','look']);assert.equal(run(h,FIRST+1,{device:'pad',canFly:true}),'Run, and hold Cross. You will lift off');h.did(['fly']);assert.equal(run(h,GAP+1,{device:'pad'}),'Hold L2 to see your powers')
  const k=makeHelp();k.did(['walk','look']);assert.equal(run(k,FIRST+1),'Hold G to see your powers')
  for(const l of LINES)for(const d of ['keys','pad','touch'])if(l[d])assert.doesNotMatch(String(l[d](q({calling:'x'}))),/undefined|null/,l.id+' '+d)
})
test('a fight has lines of its own, at once, and they go with the fight',()=>{
  const h=makeHelp();run(h,FIRST+1);h.did(['walk']);assert.equal(run(h,2,{fight:true}),'Arrow keys to strike');h.did(['hit']);assert.equal(run(h,2,{fight:true}),'Hold F to guard');assert.equal(run(h,.1),null)
})
test('it holds its tongue while a page is open or somebody speaks, and the line is still there after',()=>{const h=makeHelp();assert.ok(run(h,FIRST+1));assert.equal(run(h,60,{hush:true}),null);assert.equal(run(h,.1),'W A S D to walk')})
test('the word at a thing is said until you did it, and never more than a few times',()=>{
  const h=makeHelp();assert.equal(h.hint('thing'),false,'not in your first moments here');run(h,FIRST+GAP+.1);assert.equal(h.hint('thing'),true);h.did(['thing']);assert.equal(h.hint('thing'),false);for(let k=0;k<VISITS;k++)assert.equal(h.hint('sea'),true);assert.equal(h.hint('sea'),false);h.again();assert.equal(h.hint('thing'),true)
})
test('what counts as having done it',()=>{
  assert.deepEqual(did({codes:['KeyW']}),[],'a press that moved nobody is no walk');assert.deepEqual(did({moving:true,held:true}),['walk','powers']);assert.deepEqual(did({codes:['ArrowLeft','KeyF']}),['hit','guard']);assert.deepEqual(did({device:'pad',asked:['quick']}),['pad','hit'])
})
test('the word about a controller comes after everything else, because whoever plays with keys may have none',()=>{
  const h=makeHelp();assert.equal(run(h,FIRST+1,{calling:'Press any button on your controller'}),'W A S D to walk');h.did(['walk','look','fly','powers','options']);assert.equal(run(h,GAP+1,{calling:'Press any button on your controller'}),'Press any button on your controller');assert.equal(run(h,.1),null,'one is in your hands now')
})
test('a store somebody wrote nonsense into is an empty one',()=>{for(const store of [null,7,'x',{done:3,seen:null},{done:[1,{}],seen:{walk:'a'}}])assert.equal(run(makeHelp({store}),FIRST+1),'W A S D to walk')})
test('no button leaves the picture that Options does not have',()=>{
  const b=(id,o={})=>({id,name:id,off:false,hidden:false,...o});assert.deepEqual(missing([b('talkto'),b('tune'),b('new'),b('sound'),b('x',{off:true}),b('y',{hidden:true}),b('')],['chat','sound']).map(q=>q.id),['tune','new']);assert.deepEqual(missing(['share','join','shout'].map(k=>b(k)),['share','join','announcer']),[],'nothing stands there twice')
})
