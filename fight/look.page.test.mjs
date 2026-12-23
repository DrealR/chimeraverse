// The real page with real fingers on a stand-in browser: what a hand does to the view, and what it must not do to the fight.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {openPage} from './fakepage.mjs'
import {makePad} from './pad.mjs'
import {lens} from './voyage.mjs'
const {hypot,abs,sin,cos}=Math,sizes=[[390,557,844],[360,488,740],[844,390,390]] // what shows of the picture, and how tall the page is
let n=0;const open=async(o={})=>{const page=openPage({touch:true,wide:390,tall:844,...o});await import('./play.mjs?look='+n++);const game=globalThis.chimera;let t=10
  const send=(el,type,id,x,y,o={})=>{const e=new Event(type,{cancelable:true});Object.assign(e,{pointerId:id,clientX:x,clientY:y,pointerType:'touch',button:type==='pointermove'?-1:0,buttons:type==='pointerup'?0:1,...o});Object.defineProperty(e,'timeStamp',{value:t*1000});page.get(el).dispatchEvent(e);return e}
  return {page,game,send,wait(s){t+=s},frames(k,dt=1/60){for(let i=0;i<k;i++){t+=dt;game.one(dt)}},ink:()=>+page.get('ink').style.opacity===1,stick:()=>+page.get('stick').style.opacity===1,watching:()=>!!game.arena.s.minds[game.me],
    seen(){const l=lens(game.shot),f=game.arena.s.f[game.me].x;return {f:l.f,deep:game.shot.dist,far:hypot(...l.eye.map((v,k)=>v-f[k]))}},ready(){const f=game.arena.s.f[game.me];for(let i=0;i<1200&&(game.arena.s.phase!=='fight'||f.heldBy.length);i++)this.frames(1);f.act=f.step=null;f.wait=f.down=0},struck:()=>game.arena.s.f[game.me].act}} // ready: nobody may strike between two rounds or out of somebody's grip, so it waits until neither is so
const turned=(a,b)=>hypot(...a.f.map((v,k)=>v-b.f[k]))
// A still world, so that only the hand moves the view.
const drawn=p=>{p.frames(1,1e-9);return p.seen()}

test('two fingers spread while you watch: closer, and the fight goes on without you',async()=>{
  for(const [w,h,tall] of sizes){const p=await open({wide:w,tall});try{p.game.open();p.frames(4);const y=h*.47,d=Math.min(w,h)*.151,a=w*.28,b=w*.59,was=drawn(p)
    p.send('sky','pointerdown',1,a,y);p.send('sky','pointerdown',2,b,y);assert.ok(!p.ink()&&!p.stick());for(const k of [.18,.62]){p.wait(.03);p.send('sky','pointermove',1,a-d*k,y);p.send('sky','pointermove',2,b+d*k,y);assert.ok(!p.ink()&&!p.stick())}
    const now=drawn(p);assert.ok(now.far<was.far/1.1,`${was.far} to ${now.far}`);p.send('sky','pointerup',1,a,y);p.send('sky','pointerup',2,b,y);p.frames(3);assert.equal(p.watching(),true);assert.ok(!p.ink()&&!p.stick())}finally{p.page.close()}}
})
test('a flick shows its line at once, takes over and strikes; an unhurried drag only looks',async()=>{
  for(const [w,h,tall] of sizes){const p=await open({wide:w,tall});try{p.game.open();p.frames(4);const d=Math.min(w,h)*.151,x=w*.685,y=h*.5,was=drawn(p)
    p.send('sky','pointerdown',1,x,y);for(let i=1;i<=11;i++){p.wait(.02);p.send('sky','pointermove',1,x-d*i/11,y+i/2);assert.ok(!p.ink())}p.send('sky','pointerup',1,x-d,y+5);assert.ok(turned(was,drawn(p))>.1);p.frames(2);assert.equal(p.watching(),true)
    p.wait(1);p.ready();p.send('sky','pointerdown',1,x,y);p.wait(.011);p.send('sky','pointermove',1,x-12,y+1);assert.ok(p.ink(),'the line is there before the next picture');p.wait(.011);p.send('sky','pointermove',1,x-d,y+5);assert.ok(!p.stick());p.wait(.007);p.send('sky','pointerup',1,x-d,y+5);assert.ok(!p.ink());assert.equal(p.watching(),false);p.frames(1);assert.ok(p.struck(),'and the strike begins in the next picture')}finally{p.page.close()}}
})
test('left thumb flies while the right one looks, and letting go of one leaves the other alone',async()=>{
  const p=await open();try{p.game.open();p.frames(4);p.send('sky','pointerdown',1,80,400);p.wait(.05);p.send('sky','pointermove',1,80,350);assert.ok(p.stick()&&!p.watching());const was=drawn(p)
    p.send('sky','pointerdown',2,300,300);for(let i=1;i<9;i++){p.wait(.03);p.send('sky','pointermove',2,300-i*6,300);assert.ok(p.stick()&&!p.ink())}assert.ok(turned(was,drawn(p))>.07) /* the picture fills the whole phone, so 48 points are a smaller angle than they were */;p.send('sky','pointerup',2,252,300);assert.ok(p.stick());p.send('sky','pointerup',1,80,350);assert.ok(!p.stick())}finally{p.page.close()}
})
test('you can look around while you hold the pin, with that finger or another, and only its own lift lets go',async()=>{
  const p=await open();try{p.frames(2);p.send('door','pointerdown',1,195,430);p.frames(3);const was=drawn(p);p.wait(.03);p.send('door','pointermove',1,150,430);const one=drawn(p);assert.ok(turned(was,one)>.08)
    p.send('door','pointerdown',2,300,200);p.wait(.03);p.send('door','pointermove',2,240,200);assert.ok(turned(one,drawn(p))>.08);p.send('door','pointerup',2,240,200);p.frames(3);assert.equal(p.game.door.phase,'opening','the pin is still held');assert.equal(p.watching(),true)
    p.send('door','pointerup',1,150,430);p.frames(2);assert.notEqual(p.game.door.phase,'opening')}finally{p.page.close()}
})
test('two taps while watching turn to the rival and leave the fight alone, one tap takes over',async()=>{
  const p=await open();try{p.game.open();p.frames(4);const tap=()=>{p.send('sky','pointerdown',1,280,280);p.wait(.04);p.send('sky','pointerup',1,280,280)};tap();p.wait(.1);tap();p.frames(40);assert.equal(p.watching(),true);tap();p.frames(24);assert.equal(p.watching(),false)}finally{p.page.close()}
})
test('mouse: right drag looks and never guards, the wheel comes closer, left drag still cuts',async()=>{
  const p=await open({touch:false,wide:1280,tall:720}),m=(type,x,y,button,buttons)=>p.send('sky',type,1,x,y,{pointerType:'mouse',button,buttons});try{p.game.open();p.frames(4);let was=drawn(p)
    m('pointerdown',500,300,2,2);p.wait(.02);m('pointermove',560,300,-1,2);let now=drawn(p);assert.ok(turned(was,now)>.05);m('pointerup',560,300,2,0);p.frames(2);assert.equal(p.watching(),true,'looking is not taking over');m('pointermove',700,300,-1,0);was=drawn(p);assert.ok(turned(was,drawn(p))<1e-6,'and it stops when the button is up')
    const wheel=new Event('wheel',{cancelable:true});Object.assign(wheel,{deltaY:-300,deltaMode:0});p.page.get('sky').dispatchEvent(wheel);assert.ok(wheel.defaultPrevented);assert.ok(drawn(p).far<was.far*.8);assert.equal(p.watching(),true)
    p.ready();m('pointerdown',500,300,0,1);p.wait(.03);m('pointermove',560,300,-1,1);assert.ok(p.ink());p.wait(.03);m('pointerup',620,300,0,0);p.frames(1);assert.equal(p.watching(),false);assert.ok(p.struck())}finally{p.page.close()}
})
test('Q and E turn the view and do not fly or take over',async()=>{
  const p=await open({touch:false,wide:1280,tall:720});try{p.game.open();p.frames(4);const yaw=()=>p.game.shot.yaw;for(const [k,s] of [['KeyE',1],['KeyQ',-1]]){const a=yaw();p.page.down(k);p.frames(12,1/60);const b=yaw();p.page.up(k);assert.ok(s*sin(b-a)>.25,`${k} ${a} ${b}`);assert.equal(p.watching(),true)}
    p.page.down('Space');p.frames(1);assert.equal(p.watching(),false);p.page.up('Space')}finally{p.page.close()}
})
test('right stick: a push from rest strikes once, a slow or a held one looks',()=>{
  const g=(rx=0,ry=0)=>({connected:true,mapping:'standard',axes:[0,0,rx,ry],buttons:[]}),dt=1/60,p=makePad();p.read([g()],true,dt)
  assert.ok(p.read([g(1)],true,dt).stroke);let looks=0,strikes=0;for(let i=0;i<30;i++){const o=p.read([g(1)],true,dt);looks+=o.look[0];if(o.stroke)strikes++;if(i<8)assert.equal(o.look[0],0,'the strike does not drag the view along')}assert.equal(strikes,0);assert.ok(looks>10)
  p.read([g()],true,dt);for(let i=1;i<=30;i++){const o=p.read([g(0,-i/30)],true,dt);assert.equal(o.stroke,null,'pushed slowly it never strikes');assert.equal(o.active,false,'and looking takes nothing over');if(i>15)assert.ok(o.look[1]>0,'up looks up')} // from about half way out: a worn stick that rests off the middle moves nothing
  p.read([g()],true,dt);assert.deepEqual(p.read([g(.1)],true,dt).look,[0,0])
})
test('a right stick turns the page’s view',async()=>{
  // Just after the door the lens swings by itself, sometimes against the stick. So the same start is played both ways, and right is measured against left: a quarter each.
  const pushed=async to=>{const p=await open({touch:false,wide:1280,tall:720});let axes=[0,0,0,0];globalThis.navigator.getGamepads=()=>[{connected:true,mapping:'standard',axes,buttons:[]}];try{p.game.open();p.frames(4);for(let i=0;i<40;i++){axes=[0,0,to*Math.min(.6,i/40),0];p.game.pad();p.frames(1)}assert.equal(p.watching(),true);return {...p.seen(),yaw:p.game.shot.yaw}}finally{p.page.close()}}
  const right=await pushed(1),left=await pushed(-1),by=turned(right,left);assert.ok(by>.5,String(by));assert.ok(sin(right.yaw-left.yaw)>0,'right is right')
})
test('between worlds your hands do what they do anywhere, and neither jump throws your view away',async()=>{
  const p=await open();try{p.game.open();p.frames(4);const drag=async(k=60)=>{p.wait(.4);p.send('sky','pointerdown',1,300,280);for(let i=1;i<=k/6;i++){p.wait(.03);p.send('sky','pointermove',1,300-i*6,280)}}
    const across=(there)=>{let worst=0,was=p.seen();for(let i=0;i<2600&&!there();i++){p.frames(1);const now=p.seen();if(there())worst=Math.max(turned(was,now),abs(now.deep/was.deep-1));was=now}assert.ok(there());return worst}
    p.game.leave();await drag();assert.ok(across(()=>!!p.game.trip?.v)<.06,'on the way out');assert.ok(p.game.look.away>.2,'the hand still holds the view');p.send('sky','pointerup',1,240,280);assert.equal(p.watching(),true)
    p.frames(500);let was=drawn(p);await drag();assert.ok(turned(was,drawn(p))>.1,'it looks');p.send('sky','pointerup',1,240,280);assert.equal(p.watching(),true,'and only looks')
    p.wait(1);was=drawn(p);p.send('sky','pointerdown',1,110,260);p.send('sky','pointerdown',2,230,260);p.wait(.03);p.send('sky','pointermove',1,80,260);p.send('sky','pointermove',2,260,260);assert.ok(drawn(p).far<was.far/1.1,'it pinches');p.send('sky','pointerup',1,80,260);p.send('sky','pointerup',2,260,260)
    assert.ok(p.game.trip?.v);p.wait(1);p.ready();p.send('sky','pointerdown',1,280,280);p.wait(.011);p.send('sky','pointermove',1,268,281);p.wait(.011);p.send('sky','pointermove',1,220,285);p.wait(.007);p.send('sky','pointerup',1,220,285);p.frames(1);assert.equal(p.watching(),false);assert.ok(p.struck(),'it strikes')
    for(let i=0;i<2600&&p.game.trip&&p.game.trip.t<30.8;i++)p.frames(1);await drag();was=drawn(p);assert.ok(across(()=>!p.game.trip)<.06,'on the way in');assert.ok(turned(was,p.seen())<.01,'a held view stays held all the way down')}finally{p.page.close()}
})
test('the door says in one line what this place is',()=>{
  const html=readFileSync(new URL('./index.html',import.meta.url),'utf8'),line=/<p id="place">([^<]+)<\/p>/.exec(html)?.[1];assert.ok(line&&line.length<=52&&/fight/i.test(line),String(line))
})
test('three seconds after you let go the page has its own camera back',async()=>{
  const p=await open();try{p.game.open();p.frames(600);p.send('sky','pointerdown',1,300,280);for(let i=1;i<9;i++){p.wait(.03);p.send('sky','pointermove',1,300-i*10,280)}p.send('sky','pointerup',1,220,280);p.frames(1);const l=p.game.look.away;assert.ok(l>.15,String(l));p.frames(120);assert.ok(p.game.look.away>.05);p.frames(400);assert.ok(p.game.look.away<1e-3,String(p.game.look.away))}finally{p.page.close()}
})
test('a pinch comes closer in the first second after the pin opens',async()=>{
  const p=await open();try{p.game.press(true);for(let i=0;i<200&&!p.game.door.inside;i++)p.frames(1);p.game.press(false);const was=drawn(p)
    p.send('sky','pointerdown',1,109,260);p.send('sky','pointerdown',2,230,260);p.wait(.03);p.send('sky','pointermove',1,79,260);p.send('sky','pointermove',2,260,260);const now=drawn(p);assert.ok(now.far<was.far/1.1,`${was.far} to ${now.far}`);assert.equal(p.watching(),true)}finally{p.page.close()}
})
test('the first Q or E says once that Space and C fly up and down, and only a keyboard is told',async()=>{
  const p=await open({touch:false,wide:1280,tall:720});try{p.game.open();p.frames(4);const said=()=>p.page.get('caption').textContent,clear=()=>{p.page.get('caption').textContent=''}
    clear();p.page.down('KeyW');p.page.up('KeyW');assert.doesNotMatch(said(),/Space/);p.page.down('KeyE');assert.match(said(),/Space.*\bC\b.*up and down/);p.page.up('KeyE');clear();p.page.down('KeyQ');p.page.up('KeyQ');assert.doesNotMatch(said(),/Space/)}finally{p.page.close()}
  const q=await open();try{q.game.open();q.frames(4);q.send('sky','pointerdown',1,300,300);q.wait(.05);q.send('sky','pointerup',1,300,300);q.frames(60);assert.doesNotMatch(q.page.get('caption').textContent,/Space/)}finally{q.page.close()}
})
test('a fighter behind a wall is seen through a window from the first picture on',async()=>{
  const p=await open();try{let cam=null;const draw=p.game.view.draw;p.game.view.draw=function(q){cam=q;return draw.call(this,q)};const {CELL,X,Z}=await import('./city.mjs'),g=p.game.arena.s.grid,put=(at,v)=>{g.cells[Math.floor(at[0]/CELL+X/2)+X*(Math.floor(at[2]/CELL+Z/2)+Z*Math.floor(at[1]/CELL))]=v}
    p.frames(8);const eye=cam.eye,h=p.game.arena.s.f[0].x;for(let k=.4;k<.7;k+=.02)for(const d of [[0,0,0],[0,0,1],[0,1,0],[0,1,1]])put(eye.map((v,i)=>v+(h[i]-v)*k+d[i]),9);let r=0;for(let i=0;i<30;i++){p.frames(1);r=Math.max(r,cam.see[0].r)}assert.equal(p.game.door.inside,false);assert.ok(r>2,'window '+r)}finally{p.page.close()}
})
test('on a phone the two moves stand in the picture for the first six seconds, whichever way you hold it, and go once your thumb has flown',async()=>{
  for(const [wide,tall] of [[390,844],[844,390]])for(const fly of [false,true]){const p=await open({wide,tall}),on=()=>document.body.classList.contains('lesson'),words=()=>p.page.get('whisper').textContent;try{
    assert.equal(on(),false);p.game.press(true);for(let i=0;i<600&&!p.game.door.inside;i++)p.frames(1,1/60);p.game.press(false);p.frames(2,1/60);assert.equal(on(),true);assert.equal(words(),'Your left thumb flies. On the right, flick to strike.')
    if(fly){p.send('sky','pointerdown',1,90,tall*.4);p.send('sky','pointermove',1,90,tall*.4-40);p.frames(50,1/60);assert.equal(on(),false,'the thumb has flown');assert.equal(p.watching(),false);p.send('sky','pointerup',1,90,tall*.4-40)}
    else{p.game.send('what can i do');p.frames(6*60,1/60);assert.equal(on(),true);assert.match(words(),/thumb/,'nothing said meanwhile takes their place');p.frames(3*60,1/60);assert.equal(on(),false)}}finally{p.page.close()}}
  const p=await open({touch:false,wide:1280,tall:720});try{p.game.press(true);p.frames(120,1/60);assert.equal(document.body.classList.contains('lesson'),false)}finally{p.page.close()}
})
