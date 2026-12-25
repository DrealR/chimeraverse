// One click of the left stick is one gear: counted once, felt in the hands, and for two players.
// The runs need the open world around them (beside fakepage.mjs) and are passed over anywhere else.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {AT,COUNT} from './padmap.mjs'
import {makePad} from './pad.mjs'
import {makeBuzz,feel} from './buzz.mjs'
const fitted=existsSync(new URL('./fakepage.mjs',import.meta.url))&&existsSync(new URL('./gears.page.mjs',import.meta.url)),only={skip:!fitted&&'it needs the open world around it'}
const {openPage}=fitted?await import('./fakepage.mjs'):{}
const pad=(down=[],axes=[0,0,0,0],index=0)=>({connected:true,index,timestamp:0,mapping:'standard',id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',axes,buttons:Array.from({length:COUNT},(_,i)=>({pressed:down.includes(i),value:+down.includes(i)}))})
const AHEAD=[0,-1,0,0]
test('every click with the stick pushed is one press, and the run goes on until the stick is let go',()=>{
  const p=makePad(),say=(n,down,axes)=>{let g,clicks=0;for(let i=0;i<n;i++){g=p.read([pad(down,axes)],true,1/60);clicks+=g.gear}return {clicks,runs:g.boost}}
  say(3,[]);assert.deepEqual(say(20,[AT.l3]),{clicks:0,runs:false},'with the stick in the middle it is nothing');say(3,[])
  // The first click is the run itself. Every one after it is a gear, told when the click is over: until then it may be half of a press of both sticks.
  say(5,[],AHEAD);for(let k=0;k<4;k++){const a=say(6,[AT.l3],AHEAD),b=say(12,[],AHEAD);assert.deepEqual([a.clicks,b.clicks,a.runs,b.runs],[0,k?1:0,true,true])}
  assert.deepEqual(say(60,[AT.l3],AHEAD),{clicks:1,runs:true},'held down it is still one');assert.equal(say(6,[]).runs,false)
})
test('one knock when the next gear opens, a soft double one when you were too early, and nothing for somebody else’s',()=>{
  const sent=[],g={vibrationActuator:{effects:['dual-rumble'],playEffect:(_,q)=>{sent.push(q);return Promise.resolve()},reset:()=>Promise.resolve()}},b=makeBuzz(),run=(from,to)=>{for(let t=from;t<to;t+=16)b.hold(null,g,t)}
  b.hear([{type:'opened',by:0}],0,g,0,null,false);run(0,600);assert.equal(sent.length,1);b.hear([{type:'early',by:0}],0,g,1000,null,false);run(1000,1600);assert.equal(sent.length,3);assert.deepEqual(sent[1],sent[2]);assert.ok(sent[1].weakMagnitude<sent[0].weakMagnitude)
  b.hear([{type:'opened',by:1},{type:'early',by:1}],0,g,2000,null,false);run(2000,2600);assert.equal(sent.length,3)
  b.hear([{type:'early',by:0}],0,g,3000,null,false);b.rest(g);run(3000,3600);assert.equal(sent.length,4,'let go in between, the second half never comes');assert.equal(feel({type:'opened',by:0},-1),null)
})
let n=0
async function outside(two,run){
  const page=openPage({search:'?open',touch:false,wide:1280,tall:720}),kept_=new Map();let list=[];globalThis.navigator.getGamepads=()=>list;globalThis.localStorage={getItem:k=>kept_.get(k)??null,setItem:(k,v)=>kept_.set(k,String(v)),removeItem:k=>kept_.delete(k)}
  if(two)kept_.set('chimera.gears.2','manual');else kept_.set('chimera.gears',two===null?'automatic':'manual')
  await import('./play.mjs?gears='+n++);const g=globalThis.chimera,told=[]
  const p={g,told,gear:i=>g.arena.s.climb.gear[i],hold(k,...hands){list=hands.map(([down,axes],i)=>pad(down,axes,i));for(let i=0;i<k;i++){g.pad();g.one(1/60);for(const [j,q] of (g.arena.s.climb?.gear??[]).entries())if(q)for(const w of ['opened','early'])if(q[w]>0&&!told.some(e=>e.i===j&&e.w===w&&e.at===q[w]))told.push({i:j,w,at:q[w]})}}}
  g.open();p.hold(6,[[]]);p.hold(2,[[AT.square]]);p.hold(60,[[]])
  try{return await run(p)}finally{page.close()}
}
test('a run through the streets on one click: nobody says too early, whatever your feet do',only,()=>outside(null,p=>{
  p.hold(20,[[],AHEAD]);p.hold(5,[[AT.l3],AHEAD]);p.hold(600,[[],AHEAD]);assert.equal(p.told.filter(e=>e.i===p.g.me&&e.w==='early').length,0);assert.ok(p.gear(p.g.me).gear>=1,'and it is still a run')
  p.hold(5,[[]]);p.hold(30,[[]]);assert.equal(p.gear(p.g.me).gear,0,'the stick let go ends it')
}))
test('by hand: a click too early says so once and stops nothing, a click once it is open takes the gear',only,()=>outside(false,p=>{
  const me=p.g.me,up=()=>p.gear(me).gear,early=()=>p.told.filter(e=>e.i===me&&e.w==='early').length,click=n=>{p.hold(5,[[AT.l3],AHEAD]);p.hold(n,[[],AHEAD])};assert.equal(p.gear(me).auto,false)
  p.hold(20,[[],AHEAD]);click(8);assert.equal(early(),0,'the click that starts the run is never too early');click(20);assert.equal(early(),1);assert.equal(up(),1)
  // Open water without the town, so that there is room to run.
  {const w=p.g.arena.s,f=w.f[me];w.grid.cells.fill(0);f.x=[0,2.4,0];f.p=f.p.map((v,k)=>k===1?0:v)}
  let k=0;while(!p.gear(me).open&&k++<900)p.hold(1,[[],AHEAD]);assert.ok(p.gear(me).open,'the next one opens');assert.equal(up(),1,'and waits for you')
  p.hold(2,[[AT.l3],AHEAD]);p.hold(2,[[],AHEAD]);assert.equal(up(),2);assert.equal(early(),1)
}))
test('a second player has gears of their own liking',only,()=>outside(true,p=>{
  p.g.two.set(true);p.hold(10,[[]],[[]]);p.hold(4,[[]],[[AT.cross]]);p.hold(30,[[]],[[]]);const two=p.g.two.body;assert.ok(p.g.two.on&&two>=0&&two!==p.g.me)
  p.hold(5,[[AT.l3],AHEAD],[[AT.l3],AHEAD]);p.hold(30,[[],AHEAD],[[],AHEAD]);assert.equal(p.gear(p.g.me)?.auto,true);assert.equal(p.gear(two)?.auto,false)
}))
