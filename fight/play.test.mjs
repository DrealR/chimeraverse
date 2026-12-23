// The real page, run where there is no screen. It is not a look at the picture. It proves
// the page starts, plays, and never sends the picture or the sound a number that is not one.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
const page=openPage();await import('./play.mjs');const C=globalThis.chimera
const frames=(n,dt=1/60)=>{for(let i=0;i<n;i++)C.one(dt)}
test('the page opens, draws and stays inside its caps',()=>{
  assert.ok(C);C.open();C.ears.start();frames(120);assert.ok(page.seen.cubes>500,'cubes '+page.seen.cubes);assert.ok(page.seen.mostCubes<=26000&&page.seen.mostAirs<=7000);assert.ok(page.say().length>=1)
})
const far=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]))
// Put the two of them face to face, full, with nobody deciding for the other one.
function face(gap=60,charge=4e7){const s=C.cities[C.here].s;for(let i=0;i<9&&s.phase!=='fight';i++)frames(60);s.minds.fill(false);s.seams.length=0;s.f.forEach((f,i)=>{f.x=[(i?1:-1)*gap/2,90,0];f.v=[0,0,0];f.p=[0,0,0];f.charge=charge;f.down=0;f.act=null;f.guard=-1;f.wait=0;f.seam=f.draw=null});return s}
test('press Beam as they do and the light holds; keep it down to lean, let up to cool',()=>{
  const s=face();page.down('Digit1');frames(3);assert.ok(s.f[0].draw,'light gathers in the hands');page.up('Digit1')
  s.f[1].draw={at:0,age:0};frames(40);assert.equal(s.seams.length,1);const q=s.seams[0],mine=()=>q.it.s.lean.find(l=>l.id===0)
  frames(20);assert.ok(s.f[0].push<1);page.down('Digit1');frames(6);assert.ok(s.f[0].push>1.5,'held down it pushes');const hot=mine().heat;frames(20);assert.ok(mine().heat>hot);page.up('Digit1');frames(4);assert.ok(s.f[0].push<1)
  assert.ok(page.seen.shells>0,'the ball has a skin')
})
test('you can say it too, and it says no when there is nothing to lean on',()=>{
  const s=face();C.send('push harder');assert.match(page.say().at(-1),/No beams are holding/);C.cities[0].s.seams.length=0
  page.down('Digit1');frames(2);page.up('Digit1');s.f[1].draw={at:0,age:0};frames(40);assert.equal(s.seams.length,1);C.send('send it up');frames(10);assert.ok(s.f[0].tilt?.[1]>.9);C.send('let go');frames(200);assert.equal(s.f[0].seam,null)
})
test('with too little light, “Beam away.” is only said when your hands really go onto a beam that is held',()=>{
  const held=()=>{const s=face();page.down('Digit1');frames(2);page.up('Digit1');s.f[1].draw={at:0,age:0};frames(40);assert.equal(s.seams.length,1);frames(20);return s},off=(s,i)=>{s.f[i].seam?.it.leave(i);s.f[i].seam=null}
  let s=held();off(s,0);s.f[0].charge=1.4e6;C.send('beam');assert.match(page.say().at(-1),/Beam away/,'control: they still hold it, so it takes your hands');frames(6);assert.equal(s.f[0].seam,s.seams[0])
  s=held();off(s,0);off(s,1);s.f[0].charge=1.4e6;assert.ok(s.seams.some(q=>!q.gone),'control: the light is still there, and nobody is on it');C.send('beam');const said=page.say().at(-1);frames(6);assert.equal(s.f[0].seam,null,'the arena takes no hands on it');assert.equal(s.f[0].draw,null)
  assert.match(said,/Not enough charge yet, 10%/)
})
test('the key, the button and the controller go by the same rule as the chat: with little light your hands still go back onto a beam they hold, and only onto one',()=>{
  const beam=page.doc.querySelectorAll('[data-do]').find(b=>b.dataset.do==='beam');assert.ok(beam,'control: there is a button');let pad=[];const was=navigator.getGamepads;navigator.getGamepads=()=>pad
  const g=(...down)=>({connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:down.includes(i)}))}),ticks=n=>{for(let i=0;i<n;i++){C.pad();frames(1)}}
  const ways={key:()=>{page.down('Digit1');ticks(3);page.up('Digit1')},button:()=>{page.press(beam);ticks(3);page.press(beam,'pointerup')},controller:()=>{pad=[g(5)];ticks(3);pad=[g()];ticks(1)}} // 5 is the right shoulder button, the beam in the layout the page starts with (pad.mjs)
  // Two hold one beam. Then your hands come off it, with a tenth of a beam's light left. `both`: theirs come off too.
  const off=(s,i)=>{s.f[i].seam?.it.leave(i);s.f[i].seam=null},held=both=>{const s=face();page.down('Digit1');frames(2);page.up('Digit1');s.f[1].draw={at:0,age:0};frames(60);assert.equal(s.seams.length,1,'control: a beam is held');off(s,0);if(both)off(s,1);s.f[0].charge=1.4e6;page.get('caption').textContent='';return s}
  try{for(const [name,press] of Object.entries(ways)){
    if(name==='controller'){face();frames(60*13);pad=[g()];ticks(2);pad=[g(1)];ticks(2);pad=[g()];ticks(2);assert.equal(C.cities[C.here].s.minds[0],false,'control: the keys were still for a while, so the controller is yours')}
    let s=held(false);press();assert.equal(s.f[0].seam,s.seams[0],name+': they still hold it, so it takes your hands');assert.doesNotMatch(page.get('caption').textContent,/fill up/,name)
    s=held(true);press();assert.equal(s.f[0].seam,null,name+': nobody is on it');assert.equal(s.f[0].draw,null,name);assert.match(page.get('caption').textContent,/^Hold (G|Gather) to fill up/,name)
    s=face(60,1.4e6);page.get('caption').textContent='';press();assert.equal(s.f[0].draw,null,name+': no beam at all');assert.match(page.get('caption').textContent,/^Hold (G|Gather) to fill up/,name)
    s=held(false);page.down('Digit2');ticks(3);page.up('Digit2');assert.equal(s.f[0].seam,null,'a well is not a beam');assert.match(page.get('caption').textContent,/^Hold (G|Gather) to fill up/)
  }}finally{pad=[];ticks(2);navigator.getGamepads=was}
})
test('hold G and light comes in: the bar fills, the world answers, and letting go stops it',()=>{
  const s=face(90,2e6);s.f.forEach(f=>f.x[1]=14);page.down('KeyG');frames(60);assert.ok(s.f[0].gather);assert.ok(s.f[0].charge>6e6,'charge '+s.f[0].charge);frames(90);assert.ok(C.cities[C.here].feel().bodies.length);page.up('KeyG');frames(40);assert.equal(s.f[0].gather,false);assert.equal(s.f[0].door,0)
  s.f[0].charge=2e6;C.send('charge up');frames(30);assert.ok(s.f[0].gather,'said it, and it happened');frames(260);assert.equal(s.f[0].gather,false)
  const b=page.doc.querySelectorAll('[data-do]').find?.(b=>b.dataset.do==='gather');if(b){page.press(b,'pointerdown');frames(20);assert.ok(s.f[0].gather);page.press(b,'pointerup');frames(5);assert.equal(s.f[0].gather,false)}
})
// Count the chimes while something is done, and put the ears back.
const chimes=does=>{const was=C.ears.ring;let n=0;C.ears.ring=()=>{n++};try{does()}finally{C.ears.ring=was}return n}
test('the chalk view chimes when it changes, and never when it was already so',()=>{
  C.chalk(false);frames(20);assert.equal(chimes(()=>C.chalk(false)),0,'it was off already');assert.equal(chimes(()=>C.chalk(true)),1);assert.equal(chimes(()=>C.chalk(true)),0,'it was on already');frames(20);assert.equal(chimes(()=>C.chalk(false)),1);frames(20)
  assert.equal(chimes(()=>C.leave()),0,'setting off for another world is not putting the chalk away');assert.ok(C.trip)
})
test('a held P asks for the chalk once',()=>{
  for(let i=0;i<4000&&C.trip;i++)frames(1);frames(400);assert.ok(!C.trip);C.chalk(false);frames(20);const held=()=>{const e=new Event('keydown',{cancelable:true});Object.assign(e,{code:'KeyP',key:'p',repeat:true});Object.defineProperty(e,'target',{value:page.doc.body});page.world.dispatchEvent(e)}
  assert.equal(chimes(()=>{page.down('KeyP');for(let i=0;i<30;i++){held();frames(2)}page.up('KeyP')}),1);assert.equal(C.door.peeking,true);C.chalk(false);frames(20)
})
