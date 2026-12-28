// The light that hangs in the air and the light that rushes by, on the real page. Nothing is drawn here: what the page asks the picture for is written down.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {C} from './clash.mjs'
const {hypot,max,abs}=Math,len=a=>hypot(...a),sub=(a,b)=>a.map((v,k)=>v-b[k])
const page=openPage({search:'?hour=0',wide:1280,tall:720});await import('./play.mjs?air');const g=globalThis.chimera,real=g.view.glow,draw=g.view.draw
let list=[],cam=null;g.view.glow=function(a,b,w,kind,...c){list.push({a:[...a],b:[...b],w,kind,c});return real.call(this,a,b,w,kind,...c)};g.view.draw=function(q){cam=q;return draw.call(this,q)}
const one=hz=>{list=[];g.one(1/hz);return list}
g.press(true);for(let i=0;i<150&&!g.door.inside;i++)one(60);g.press(false)
test.after(()=>page.close())

test('a trail is one band: every piece begins where the last one ended',()=>{
  // A piece may go on from any piece before it, not only the last one: the lightning round somebody who gathers branches like a tree.
  let seen=0;for(let i=0;i<360;i++){const t=one(60).filter(q=>q.kind===5),key=a=>a.map(v=>v.toFixed(6)).join(),ends=new Set();let last=null,loose=0;for(const q of t){if(last&&len(sub(q.a,last))<1e-9)seen++;last=q.b;if(ends.size&&!ends.has(key(q.a)))loose++;ends.add(key(q.b))}assert.ok(!t.length||loose<=1+t.length/10,'a trail in pieces')}
  assert.ok(seen>200,'nobody flew: '+seen)
})
test('streaks of air come and go with speed, never with a picture, and the world changes colour no faster',()=>{
  const p=g.arena.s.f[g.me??0],lit=[],hue=[];let most=0
  for(let i=0;i<240;i++){for(const [k,f] of g.arena.s.f.entries()){const v=i>=60&&i<120?330:0;if(i<61)f.x=[k*9,380,300];f.v=[0,0,-v];f.p=[0,0,-f.mass*v/Math.sqrt(1-(v/C)**2)]}const air=one(60).filter(q=>q.kind===7&&q.w===.028);most=max(most,air.length);lit.push(air.reduce((n,q)=>n+q.c[0],0)/60);hue.push(cam.beta);for(const q of air)assert.ok(len(sub(q.b,q.a))>12,'a streak as short as a spark')}
  assert.ok(most>10&&most<=90,'streaks '+most);assert.ok(max(...hue)>.2,'speed colours the world: '+max(...hue))
  // The first ten pictures belong to the camera: this test has just set the fighters down hundreds of metres away, and it is still on its way to them.
  for(const [name,l,step] of [['air',lit,.12],['colour',hue,.09]])for(let i=10;i<l.length;i++)assert.ok(abs(l[i]-l[i-1])<step*max(.2,...l)+1e-9||name==='colour'&&abs(l[i]-l[i-1])<.05,`${name} jumps from ${l[i-1]} to ${l[i]} at ${i}`)
})
