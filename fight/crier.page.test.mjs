// The voice above the fight and the numbers on the bodies, on the real page.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
let n=0
async function visit(size,run){const page=openPage(size);await import('./play.mjs?crier='+n++);const g=globalThis.chimera;g.open();try{await run({page,g,frames(k,each){for(let i=0;i<k;i++){each?.(i);g.pad();g.one(1/60)}}})}finally{page.close()}}
test('an ordinary fight gets called, a line at a time, and what a blow took stands at the body that took it',()=>visit({wide:1280,tall:720},({page,g,frames})=>{
  const said=new Set,shown=new Set;let both=0
  for(let i=0;i<60*30;i++){frames(1);const c=page.get('crier'),on=+(c.style.opacity??0)>.5;if(on)said.add(c.children[1].textContent);for(const b of page.get('hurts').children)if(+(b.style.opacity??0)>.5){shown.add(b.textContent);assert.match(b.textContent,/^\d{1,3}$/)}if(on&&page.get('whisper').classList.contains('fresh'))both++}
  assert.ok(said.size>=2,[...said].join(' | '));assert.ok(shown.size>=2,[...shown].join(' '));assert.ok(both<60*3,`two lines of words for ${both} pictures`)
}))
test('"/oro beam" typed in the chat makes Oro do it, and he says so in the chat',()=>visit({wide:1280,tall:720},({page,g,frames})=>{
  frames(30);const A=g.arena,f=A.s.f[1-g.me],name=['Aster','Oro'][f.i],say=t=>{page.get('line').value=t;page.get('talk').dispatchEvent(new Event('submit',{cancelable:true}))},last=()=>page.say().at(-1)??''
  let k=0;const free=()=>A.s.phase==='fight'&&!f.act&&!(f.down>0)&&!A.s.beams.length&&!f.hold&&!A.s.holds.size;while(!free()&&k++<3000)frames(1);f.charge=4e7;say(`/${name.toLowerCase()} beam`);assert.match(last(),new RegExp(name+' heard you'));const was=f.charge;k=0;while(f.charge>=was-1e6&&k++<400)frames(1);assert.ok(k<400,'and it left his hands')
  say(`@${name} sing me a song`);assert.match(last(),/does not know/)
}))
test('the chat hangs beside your fighter, stays where you pull it, and a phone keeps its sheet',async()=>{
  await visit({wide:1280,tall:720},({page,frames})=>{const c=page.get('chat').style,spot=()=>[parseFloat(c.props['--x']),parseFloat(c.props['--y'])];frames(20);page.down('KeyT');page.up('KeyT');frames(3);const [x,y]=spot();assert.ok(x>=14&&x+330<=1266&&y>=92&&y+418<=720,`${x} ${y}`);assert.ok(page.get('back').hidden)
    const move=(type,cx,cy)=>{const e=new Event(type,{cancelable:true});Object.assign(e,{pointerId:3,clientX:cx,clientY:cy,pointerType:'mouse',button:0,buttons:1});page.get('grip').dispatchEvent(e)};move('pointerdown',400,200);move('pointermove',340,230);move('pointerup',340,230);frames(1);const p=spot();frames(90);const q=spot();assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])<1,'it stays');assert.ok(!page.get('back').hidden);page.click(page.get('back'));frames(1);assert.ok(page.get('back').hidden);page.click(page.get('shut'));assert.ok(!page.doc.body.classList.contains('talk'))})
  await visit({touch:true,wide:390,tall:844},({page,frames})=>{frames(10);page.click(page.get('talkto'));frames(3);assert.ok(!page.doc.body.classList.contains('float'))})
})
