// Two controllers and somebody at the keys, one screen, the real page: what the two tests beside it share (twohands.page, twohandsback.page).
import './first.mjs'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {AT,COUNT} from './padmap.mjs'
const fitted=existsSync(new URL('./fakepage.mjs',import.meta.url));export const only={skip:!fitted&&'it needs the page around it'}
const {openPage}=fitted?await import('./fakepage.mjs'):{}
const PUSH='stick' // in the list of what is down: the left stick, all the way forward
export const pad=(down,index)=>({connected:true,index,timestamp:0,mapping:'standard',id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',axes:[0,down.includes(PUSH)?-1:0,0,0],buttons:Array.from({length:COUNT},(_,i)=>({pressed:down.includes(i),value:+down.includes(i)}))})
// The pretend page has no head, and without one the room builds none of its pages. This gives it what they ask for.
const dressed=doc=>{const El=Object.getPrototypeOf(doc.body);doc.head??=doc.createElement('head');doc.createTextNode??=t=>({textContent:String(t)});El.querySelectorAll??=function(q){const out=[],go=e=>{for(const k of e.kids??[]){if(k.tag===q)out.push(k);go(k)}};go(this);return out};for(const [name,by] of [['before',0],['after',1]])El[name]??=function(...n){const k=this.parentNode?.kids,i=k?.indexOf(this)??-1;if(i>=0){k.splice(i+by,0,...n);for(const e of n)e.parentNode=this.parentNode}};El.querySelector??=function(q){return this.querySelectorAll(q)[0]??null}}
let n=0
// pages: also build the pages of the controller (Options, every move, the check) and the button of somebody you name in the address.
// at: where the browser lists each of the two, or -1 for gone. down: what each has pressed while the page loads and right after.
export async function visit(search,run,{at=[0,1],down=[[],[]],wait=40,pages=false}={}){
  const page=openPage({search,touch:false,wide:1280,tall:720}),box=new Map();if(pages)dressed(globalThis.document);let list=[];globalThis.navigator.getGamepads=()=>list;globalThis.localStorage={getItem:k=>box.get(k)??null,setItem:(k,v)=>box.set(k,String(v)),removeItem:k=>box.delete(k)}
  const hands=(a=[],b=[])=>{list=[null,null,null,null];[a,b].forEach((d,k)=>{if(at[k]>=0)list[at[k]]=pad(d,at[k])})};hands(...down)
  await import('./play.mjs?twohands='+n++);const g=globalThis.chimera
  const p={g,at,body:k=>g.padroom.player(k)?.body??-1,x:i=>g.arena.s.f[i].x,held:()=>g.desk.seats().filter(q=>q.held).map(q=>q.i),lost:()=>[1,2].map(k=>!!g.padroom.player(k)?.lost),
    hold(k,a,b){hands(a,b);for(let i=0;i<k;i++){g.pad();g.one(1/60)}},key(k){page.down(k);p.hold(3);page.up(k);p.hold(3)},
    tap(who,k=5){p.hold(k,...who?[[],[AT.cross]]:[[AT.cross]]);p.hold(8)},
    // Whose body does this one's left stick push? Both begin at rest in the air, far from each other.
    pushes(who){const s=g.arena.s;g.arena.arms()?.settle?.();for(const f of s.f){f.down=0;f.v=[0,0,0];f.p=[0,0,0];f.x=[f.i===g.me?21:-21,96,0]}const from=s.f.map(f=>[...f.x]);p.hold(24,...who?[[],[PUSH]]:[[PUSH]]);const by=from.map((x,i)=>Math.hypot(p.x(i)[0]-x[0],p.x(i)[2]-x[2]));p.hold(6);return by[0]>2*by[1]+.5?0:by[1]>2*by[0]+.5?1:by.slice(0,2).map(v=>v.toFixed(2)).join(' and ')}}
  g.open();p.hold(wait,...down);p.hold(4);try{return await run(p)}finally{page.close()}
}
export const apart=(p,first)=>{ // first: which of the two controllers is the first player
  const me=p.g.me,ours=first?[1-me,me]:[me,1-me];assert.deepEqual([p.body(1),p.body(2)],[me,1-me]);assert.deepEqual(p.held(),[1-me],'nobody but the second player came in');assert.deepEqual(p.lost(),[false,false])
  assert.deepEqual([p.pushes(0),p.pushes(1)],ours,'each controller moves its own body')
}
export const typed=(p,why)=>{const me=p.g.me,from=[...p.x(me)];p.key('KeyD');assert.equal(p.g.padroom.using,false,why);assert.ok(Math.hypot(p.x(me)[0]-from[0],p.x(me)[2]-from[2])>.01,'the keys move the first body')}
