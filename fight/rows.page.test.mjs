// The two rows that said the wrong thing: Create on the page of every move, and what stands under a held L2, for each player.
// It needs the whole game around it (beside fakepage.mjs) and is passed over anywhere else.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {AT,COUNT,SETS} from './padmap.mjs'
import {table} from './padview.mjs'
import {STEPS} from './padcheck.mjs'
const fitted=existsSync(new URL('./fakepage.mjs',import.meta.url))&&existsSync(new URL('./see.page.mjs',import.meta.url)),only={skip:!fitted&&'it needs the fight around it'}
const {openPage}=fitted?await import('./fakepage.mjs'):{}
const plain=html=>html.replace(/<svg.*?<\/svg>/gs,'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ')
test('Create says what it does, on the page and in the check',()=>{
  const rows=['left','right'].map(s=>table(s)).join('').split('<tr').filter(r=>r.includes(`data-row="${AT.create}"`));assert.equal(rows.length,1);assert.match(plain(rows[0]),/Back five seconds Hold: stop and slide/)
  assert.doesNotMatch(plain(table('left')+table('right')),/This picture/)
  const every=STEPS.find(q=>q.id==='sheet');assert.equal(every.press,'menu');assert.equal(every.words('play'),'Press Options and pick: Every move')
})
test('the small line above the buttons is not drawn without words, whatever else shows it',only,()=>{
  const css=readFileSync(new URL('./index.html',import.meta.url),'utf8');assert.match(css,/#whisper:empty\{visibility:hidden\}/);assert.doesNotMatch(css,/#whisper[^{}]*\{[^}]*visibility:visible/,'nothing may bring it back')
})
let n=0
async function visit(run,search=''){
  const page=openPage({search,touch:false,wide:1440,tall:900});let list=[];globalThis.navigator.getGamepads=()=>list;for(const k of ['chimera.hints','chimera.learnt','chimera.two','pad.layout','pad.layout.on'])try{localStorage.removeItem(k)}catch{/* the pretend page has none */}
  await import('./play.mjs?rows='+n++);const g=globalThis.chimera,pad=(down,index)=>({connected:true,index,timestamp:0,mapping:'standard',id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',axes:[0,0,0,0],buttons:Array.from({length:COUNT},(_,i)=>({pressed:down.includes(i),value:+down.includes(i)}))})
  const p={g,page,hold(k,...downs){list=downs.map(pad);for(let i=0;i<k;i++){g.pad();g.one(1/60)}},row:who=>g.see.players.find(q=>q.n===who).chips.list.map(c=>c.id),
    calm(){for(let i=0;i<30&&g.arena.s.phase!=='fight';i++)p.hold(60,...list.map(()=>[]));g.arena.s.f.forEach((f,i)=>{f.x=[i*60-90,190,0];f.v=[0,0,0];f.p=[0,0,0]});g.arena.s.minds?.fill(false)}}
  g.open();try{return await run(p)}finally{page.close()}
}
const three=l=>l.slice(0,3)
test('somebody on the keys never keeps the controller out, in a fight or in the controller check',only,async()=>{
  const heard=search=>visit(p=>{p.hold(30,[]);p.page.down('KeyW');p.hold(3,[]);p.page.up('KeyW');p.hold(6,[AT.circle]);p.hold(6,[]);return p.g.padroom.using},search)
  assert.equal(await heard(''),true);assert.equal(await heard('?pad=check'),true)
})
test('under L2 the row begins with your three powers, and with the next three after an arrow',only,()=>visit(p=>{
  p.hold(3,[]);p.hold(3,[AT.cross]);p.hold(3,[]);p.calm();p.hold(30,[]);p.hold(40,[AT.l2]);assert.deepEqual(three(p.row(1)),SETS[0])
  p.hold(4,[AT.l2,AT.right]);p.hold(40,[AT.l2]);assert.deepEqual(three(p.row(1)),SETS[1],'make a wish is one of them')
}))
test('two players: each row shows the powers of its own player',only,()=>visit(p=>{
  p.g.two.set(true);p.hold(3,[],[]);p.hold(3,[AT.cross],[]);p.hold(3,[],[]);p.hold(3,[],[AT.cross]);p.hold(3,[],[]);assert.ok(p.g.two.on);p.calm();p.hold(30,[],[])
  p.hold(4,[],[AT.l2,AT.right]);p.hold(40,[AT.l2],[AT.l2]);assert.deepEqual(three(p.row(1)),SETS[0]);assert.deepEqual(three(p.row(2)),SETS[1])
}))
