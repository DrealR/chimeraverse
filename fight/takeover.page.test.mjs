// The keys and a controller at one screen, in the real page: whoever presses, plays.
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {AT,COUNT} from './padmap.mjs'
const fitted=existsSync(new URL('./fakepage.mjs',import.meta.url)),only={skip:!fitted&&'it needs the page around it'}
const {openPage}=fitted?await import('./fakepage.mjs'):{}
const pad=(down=[],axes=[0,0,0,0],index=0)=>({connected:true,index,timestamp:0,mapping:'standard',id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',axes,buttons:Array.from({length:COUNT},(_,i)=>({pressed:down.includes(i),value:+down.includes(i)}))})
let n=0
async function visit(search,run){
  const page=openPage({search,touch:false,wide:1280,tall:720}),box=new Map();let list=[];globalThis.navigator.getGamepads=()=>list;globalThis.localStorage={getItem:k=>box.get(k)??null,setItem:(k,v)=>box.set(k,String(v)),removeItem:k=>box.delete(k)}
  await import('./play.mjs?takes='+n++);const g=globalThis.chimera
  const p={g,page,me:()=>g.arena.s.f[g.me],mine:()=>g.arena.s.minds[g.me]===false,held:()=>g.desk.seats().filter(q=>q.held).map(q=>q.i),
    hold(k,...hands){list=hands.map((h,i)=>h&&pad(h[0],h[1],i));let up=0;for(let i=0;i<k;i++){g.pad();g.one(1/60);up=Math.max(up,p.me().v[1])}return up},key(k,...hands){page.down(k);p.hold(3,...hands);page.up(k)}}
  g.open();p.hold(60,[[]]);try{return await run(p)}finally{page.close()}
}
const OPEN={'the open world':'?open','the fight':''}
for(const [where,search] of Object.entries(OPEN)){
  test(`${where}: a key, and 0.2 s later X on the controller: your own body jumps`,only,()=>visit(search,p=>{
    p.key('KeyD',[[]]);p.hold(9,[[]]);assert.equal(p.mine(),true,'the keys have it');assert.equal(p.g.padroom.using,false)
    const before=p.me().x[1],still=p.hold(6,[[]]),up=p.hold(12,[[AT.cross]]);assert.equal(p.g.padroom.using,true,'the controller has it');assert.ok(up>still+2,`up at ${up.toFixed(1)} m/s, before ${still.toFixed(1)}`);p.hold(10,[[]]);assert.ok(p.me().x[1]>before);assert.deepEqual(p.held(),[],'and nobody else woke up')
  }))
  test(`${where}: a stick that drifts at .08 takes nothing away from somebody on the keys, a push does`,only,()=>visit(search,p=>{
    p.key('KeyD',[[],[.08,0,0,0]]);for(let k=0;k<8;k++){p.hold(27,[[],[.08,.02*(k%2),0,-.08]]);p.key('KeyD',[[],[.08,0,0,0]]);assert.equal(p.g.padroom.using,false)}
    p.hold(3,[[],[0,-1,0,0]]);assert.equal(p.g.padroom.using,false,'not yet');p.hold(6,[[],[0,-1,0,0]]);assert.equal(p.g.padroom.using,true);assert.deepEqual(p.held(),[])
  }))
}
test('the keys take over at once too, the controller stays yours, and the second one is still a friend',only,()=>visit('',p=>{
  p.key('KeyD',[[]],[[]]);p.hold(4,[[AT.cross]],[[]]);p.hold(10,[[]],[[]]);assert.equal(p.g.padroom.using,true)
  p.page.down('KeyW');p.hold(1,[[]],[[]]);assert.equal(p.g.padroom.using,false,'the words on the screen are the keys again');const at=[...p.me().x];p.hold(30,[[]],[[]]);p.page.up('KeyW');assert.ok(Math.hypot(p.me().x[0]-at[0],p.me().x[2]-at[2])>1,'and the body goes where they say')
  p.hold(4,[[]],[[AT.cross]]);p.hold(10,[[]],[[]]);assert.deepEqual(p.held(),[1-p.g.me],'the second controller wakes the other one');assert.equal(p.g.padroom.using,false)
  p.hold(3,[[AT.cross]],[[]]);assert.equal(p.g.padroom.using,true);assert.deepEqual(p.held(),[1-p.g.me])
}))
