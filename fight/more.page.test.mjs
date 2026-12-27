// The whole page: who is the first player, both sticks together, two more bodies in the picture, home again. It needs the game around it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {AT,COUNT} from './padmap.mjs'
import {table} from './padview.mjs'
import {IN,BESIDE} from './more.mjs'
import {turned,pulse,BEAT} from './morelight.mjs'
const fitted=existsSync(new URL('./fakepage.mjs',import.meta.url)),only={skip:!fitted&&'it needs the fight around it'},{openPage}=fitted?await import('./fakepage.mjs'):{}
let n=0
const named=readFileSync(new URL('./index.html',import.meta.url),'utf8').match(/<html[^>]*data-you="(\w+)"/)?.[1] // whoever the page itself names
async function visit(run,search=''){
  const page=openPage({search,touch:false,wide:1440,tall:900});let list=[];const doc=globalThis.document;doc.documentElement??={dataset:{you:named},style:{setProperty(){}}};Object.defineProperty(doc,'head',{get:()=>new Error().stack.includes('/folk.mjs')?{append(){}}:undefined});doc.createTextNode??=data=>({data,get textContent(){return this.data}})
  globalThis.navigator.getGamepads=()=>list
  await import('./play.mjs?more='+n++);const g=globalThis.chimera,pad=(down,index)=>({connected:true,index,timestamp:0,mapping:'standard',id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',axes:[0,0,0,0],buttons:Array.from({length:COUNT},(_,i)=>({pressed:down.includes(i),touched:down.includes(i),value:+down.includes(i)}))})
  const p={g,page,hold(k,...downs){list=downs.map(pad);for(let i=0;i<k;i++){g.pad();g.one(1/60);}},twins:i=>g.arena.s.twins[i].two.map(t=>t.stage),
    calm(){for(let i=0;i<30&&g.arena.s.phase!=='fight';i++)p.hold(60,...list.map(()=>[]));g.arena.s.f.forEach((f,i)=>{f.x=[i*60-30,120,0];f.v=[0,0,0];f.p=[0,0,0]});g.arena.s.minds?.fill(false)
      g.arena.s.twins.forEach((q,i)=>{for(const t of q.two)Object.assign(t,{J:0,stage:IN,did:0});Object.assign(q,{rest:0,fist:0});g.arena.s.f[i].charge=2e7})}} // until somebody presses, a machine plays for you, and it knows the gift too
  g.open();try{return await run(p)}finally{page.close()}
}
const words=p=>p.page.$?.('caption')?.textContent??globalThis.document.getElementById('caption').textContent
test('the page of every move names the press',()=>{assert.match(table('right'),/R3.{0,200}your own gift/is);assert.doesNotMatch(table('left')+table('right'),/Both sticks clicked/)})
test('who opens the game is the one with this gift, and L2 and the right stick make two more, drawn and whole',only,()=>visit(p=>{
  assert.equal(named,'reemy');p.hold(3,[]);p.hold(3,[AT.cross]);p.hold(3,[]);p.calm();assert.equal(p.g.me,0);assert.equal(p.g.arena.s.twins[0].gift,true);assert.equal(p.g.people[0].kind,'reemy');assert.equal(p.g.arena.own(0).name,'Two more of you')
  p.hold(20,[]);const at=()=>p.g.arena.s.twins[0].two.map(t=>p.g.view.flesh.list.filter(b=>b.kind==='reemy'&&Math.hypot(...b.at.map((v,k)=>v-t.x[k]))<2.6).length);p.hold(4,[AT.l2,AT.r3]);p.hold(50,[]);assert.deepEqual(p.twins(0),[BESIDE,BESIDE]);
  // Other people of the city are drawn too, so only a body where the law has one of them counts.
  const seen=at();assert.ok(seen.every(n=>n>=1),'a body where each of them is: '+seen);for(const b of p.g.view.flesh.list)assert.ok(b.at.every(Number.isFinite))
  p.hold(4,[AT.l2,AT.r3]);p.hold(120,[]);assert.deepEqual(p.twins(0),[IN,IN]);p.hold(4,[AT.l2,AT.r3]);assert.deepEqual(p.twins(0),[IN,IN],'they rest first')
}))
test('the key does the same',only,()=>visit(p=>{
  p.hold(3);p.calm();p.page.down('BracketLeft','[');p.hold(3);p.page.up('BracketLeft','[');p.hold(60);const s=p.twins(0);p.hold(200);assert.deepEqual(s,[BESIDE,BESIDE],'the key [')
}))
test('two at one screen: the second player presses too and nothing of the first changes',only,()=>visit(p=>{
  p.g.two.set(true);p.hold(3,[],[]);p.hold(3,[AT.cross],[]);p.hold(3,[],[]);p.hold(3,[],[AT.cross]);p.hold(3,[],[]);assert.ok(p.g.two.on);p.calm();p.hold(30,[],[]);p.hold(4,[AT.l2,AT.r3],[]);p.hold(60,[],[]);assert.deepEqual(p.twins(0),[BESIDE,BESIDE])
  p.hold(4,[],[AT.l2,AT.r3]);p.hold(20,[],[]);assert.deepEqual(p.twins(0),[BESIDE,BESIDE]);assert.equal(p.g.view.flesh.list.length>=4,true)
}))
test('a pose turned by hand is the pose of somebody who looks that way',()=>{
  const bones=new Float32Array([1,2,0,1, 0,Math.sin(.3),0,Math.cos(.3)]),to=turned(bones,new Float32Array(8),Math.PI/2);[0,2,-1,1,0,Math.sin(.3+Math.PI/4),0,Math.cos(.3+Math.PI/4)].forEach((v,i)=>assert.ok(Math.abs(to[i]-v)<1e-6,i+': '+to[i]))
  assert.ok(pulse(.13)>.99&&pulse(.8)===0,'one strong beat, and then quiet');let ups=0;for(let t=0;t<BEAT*3;t+=.01)if(pulse(t)>.7&&pulse(t-.01)<=.7)ups++;assert.equal(ups,3,'less than one a second')
})
