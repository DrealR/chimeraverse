// Riding along on the real page: take the controls and the lens is at your shoulder, one button moves it, nothing jumps, and hands off gives the film back.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {lens,opening} from './voyage.mjs'
const {hypot,abs}=Math,sub=(a,b)=>a.map((v,i)=>v-b[i])
let n=0
async function visit(size,run){
  const page=openPage(size);await import('./play.mjs?ride='+n++);const g=globalThis.chimera;g.open()
  try{await run({page,g,frames(k,each){for(let i=0;i<k;i++){g.pad();g.one(1/60);each?.(i)}}})}finally{page.close()}
}
const far=g=>hypot(...sub(lens(g.shot).eye,g.arena.s.f[g.me].x)),press=(page,k)=>{page.down(k);page.up(k)}
test('your hands on it and the camera is at your shoulder; the same button takes it round and home',()=>visit({wide:1280,tall:720},({page,g,frames})=>{
  const me=()=>g.arena.s.f[g.me],o=()=>g.arena.s.f[1-g.me],hold=()=>{g.arena.s.minds[1-g.me]=false;const f=me();f.x=[0,170,0];o().x=[-50,170,0];o().v=[0,0,0];o().p=[0,0,0]}
  // Both in the open sky: between houses a wall behind you brings the lens closer, and that is not what is asked here.
  frames(60);page.down('KeyW');frames(150,hold);const near=far(g);assert.ok(near<11,`${near} m`);assert.match(page.get('broad').textContent,/shoulder/)
  press(page,'KeyY');assert.match(page.get('broad').textContent,/runner/);frames(120,hold);const back=far(g);assert.ok(back>near+1.5&&back<24,`${near} then ${back}`)
  press(page,'KeyY');assert.match(page.get('broad').textContent,/wide/);frames(200,hold);assert.ok(far(g)>back,`wide ${far(g)}`);press(page,'KeyY');frames(3,hold);assert.ok(globalThis.chimeraLook.reins.free);press(page,'KeyY');frames(120,hold);assert.equal(!!globalThis.chimeraLook.reins.free,false);assert.ok(far(g)<11);page.up('KeyW')
}))
test('nothing jumps while you fly, dash, change the place and turn your head, and you never leave the picture',()=>visit({wide:1280,tall:720},({page,g,frames})=>{
  frames(30);page.down('KeyW');frames(90);let was=null,worst=0,lost=0,count=0;const watch=()=>{const f=g.arena.s.f[g.me],q=lens(g.shot),d=sub(f.x,q.eye),z=d.reduce((s,v,k)=>s+v*q.f[k],0),{tx,ty}=opening(g.shot.wide,16/9),x=d.reduce((s,v,k)=>s+v*q.r[k],0);count++;if(z<.5||abs(x)>tx*z*1.05)lost++;if(was&&f.jumped!==was.jumped)was=null;if(was)worst=Math.max(worst,hypot(...sub(sub(q.eye,f.x),was.o)));was={o:sub(q.eye,f.x),jumped:f.jumped}}
  for(const k of ['ShiftLeft','KeyA','Space','KeyD','KeyC','KeyE','KeyQ']){page.down(k);frames(50,watch);if(k==='KeyA'||k==='KeyC')press(page,'KeyY');page.up(k);frames(20,watch)}
  assert.ok(lost<count*.02,`${lost} of ${count}`);assert.ok(worst<6,`${worst} m in a frame`)
}))
test('watching, the film is as it was; the button takes you along, and wide gives the film back',()=>visit({wide:1280,tall:720},({page,g,frames})=>{
  frames(200);assert.equal(!!g.arena.s.minds[g.me],true);press(page,'KeyY');assert.equal(!!g.arena.s.minds[g.me],true,'it takes over nobody');frames(120);assert.match(page.get('broad').textContent,/runner/);assert.ok(far(g)<40,`${far(g)}`);press(page,'KeyY');assert.match(page.get('broad').textContent,/wide/);frames(60)
}))
