// The awakening on the real page, run where there is no screen. A person plays, the world learns, and says so once.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {draw} from './minds.mjs'
import {whens,dids,PASS} from './awaken.mjs'
import {worlds} from './voyage.mjs'
const names=k=>worlds[k].name
const KEY='chimera.path' // the name it is kept under (play.mjs)
const W=k=>whens.indexOf(k),D=k=>dids.indexOf(k),cycle=[[W('light'),PASS,1,-1],[W('blow'),D('guard'),1,-1],[W('light'),D('step'),1,-1],[W('blow'),D('guard'),1,-1]]
const guards=n=>({name:'Aster',friends:[],path:Array.from({length:n},(_,k)=>cycle[k%4])}),shelf=new Map() // everything this page keeps on the device, a camera or a chat window as well as the path
globalThis.localStorage={getItem:k=>shelf.get(k)??null,setItem:(k,v)=>shelf.set(k,String(v)),removeItem:k=>shelf.delete(k)}
const read=()=>JSON.parse(shelf.get(KEY)??'null')
const page=openPage({});await import('./play.mjs?path');const C=globalThis.chimera,P=C.paths
const frames=(n,dt=1/60)=>{for(let i=0;i<n;i++)C.one(dt)},S=()=>C.cities[C.here].s,own=t=>{page.get('line').value=t;page.get('talk').dispatchEvent(new Event('submit',{cancelable:true}))},last=()=>page.say().at(-1)
const calmDown=()=>{for(let i=0;i<40&&S().phase!=='fight';i++)frames(30);S().minds.fill(false);S().f.forEach((f,i)=>{f.x=[i?17:-17,140,0];f.v=[0,0,0];f.p=[0,0,0];f.down=0;f.act=null;f.wait=0;f.charge=2e7;f.seam=f.draw=null})}
const nothing=()=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null})

test('nobody flying writes nothing of yours, and a hand on the keys starts your path',()=>{
  C.open();frames(60*6);assert.equal(P.life(),null);own('my path');assert.match(last(),/path/);page.down('KeyF');frames(20);page.up('KeyF');assert.ok(P.life(),'yours now');assert.equal(P.life().name,'Aster')
})
test('someone in the chat outside cannot read, write or wipe your path',()=>{
  const n=P.life().path.length;for(const t of ['forget my path','write my law','my path','take back my law']){C.send(t);assert.match(last(),/whoever is flying/)}assert.equal(P.life().path.length,n)
})
test('the world wakes to you between rounds: said once, on the glass and in the chat, with what it learned',()=>{
  calmDown();P.life().path.push(...guards(60).path);const before=page.say().length;for(let i=0;i<60*24&&!P.worlds[C.here].awake[0].awake;i++){if(i%300===0){page.down('KeyF');frames(1);page.up('KeyF')}frames(1)}
  frames(6);const said=page.say().slice(before);assert.ok(P.worlds[C.here].awake[0].awake);assert.equal(said.filter(t=>/When a blow comes at you/.test(t)).length,1,said.join(' | '));assert.match(page.get('caption').textContent,/You are awake/)
  frames(200);assert.equal(page.say().slice(before).filter(t=>/When a blow comes at you/.test(t)).length,1)
})
test('and then the bend is seen, and only while the world really pushed',()=>{
  calmDown();const a=C.cities[C.here],was=a.step,W=P.worlds[C.here],step=W.step;W.step=u=>{const r=step(u);pushed+=W.bends.filter(b=>b.me===0).length;return r};let k=0,pushed=0,lit=0;assert.equal(C.bent.length,0)
  a.step=u=>{const n=k++,me={...nothing(),gather:n<2,guard:n>=8&&n<60},foe={...nothing(),stroke:n===4?draw('right',120):null};return was([me,foe])}
  for(let i=0;i<70;i++){frames(1);lit+=C.bent.filter(b=>b.me===0).length}a.step=was;W.step=step
  assert.ok(pushed>0,'control: the world pushed');assert.ok(lit>0,'and it was drawn');frames(80);assert.equal(C.bent.length,0,'and then it is over')
})
test('“write my law”, “forget my path”: said, done, and gone from the shelf',()=>{
  own('write my law');assert.match(last(),/last door is still shut/);P.life().path.push(...guards(160).path);own('write my law');assert.match(last(),/^Aster’s law\. When/);assert.equal(read().laws.length,1);assert.ok(P.worlds.every(w=>w.laws.length===1))
  own('take back my law');assert.ok(P.worlds.every(w=>w.laws.length===0));assert.ok(shelf.has(KEY),'control: it was kept');own('forget my path');assert.ok(!shelf.has(KEY));assert.ok(![...shelf.values()].some(v=>/Aster/.test(v)),'and nothing else of it is kept');assert.equal(P.life().path.length,0);assert.match(last(),/gone/)
})
test('your path comes with you, keeps growing between worlds, and waits for you when you let go',()=>{
  P.life().path.push(...guards(30).path);calmDown();S().minds[1]=C.foe;C.foe.as('mei');own('take me to '+names(1));const press=n=>{for(let i=0;i<n;i++){if(i%60===0)page.down('KeyF');if(i%60===20)page.up('KeyF');frames(1)}page.up('KeyF')},theirs=()=>P.worlds[C.trip?.v?3:C.here].lives[1].path.length
  for(let i=0;i<60*20&&!C.trip?.v;i++)press(1);assert.ok(C.trip?.v,'on the way');const n0=P.life().path.length,t0=theirs();assert.ok(n0>=30);press(60*14);assert.ok(P.life().path.length>n0,'it grew up there');assert.ok(theirs()>=t0&&t0>0);assert.equal(C.arena.s.minds[1],C.foe)
  for(let i=0;i<60*90&&C.trip;i++)press(60);assert.equal(C.here,1);assert.ok(P.life().path.length>n0);assert.ok(theirs()>=t0);assert.equal(C.arena.s.minds[1],C.foe,'the same one');assert.notEqual(C.foe.who,'mei','in another way of fighting')
  const n=P.life().path.length;own('watch');assert.equal(P.life(),null);assert.ok(read().lives.find(l=>l.name==='Aster').path.length>=n)
})
