// The real page, with the player's own hands on the camera. It runs in the fitted game (beside fakepage.mjs) and is passed over anywhere else.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const fitted=existsSync(new URL('./fakepage.mjs',import.meta.url)),only={skip:!fitted&&'needs the fitted game'}
const {openPage}=fitted?await import('./fakepage.mjs'):{},{lens}=fitted?await import('./voyage.mjs'):{},{PLACES}=fitted?await import('./freelook.mjs'):{}
const {hypot,abs,sin,cos,PI}=Math
let n=0;const open=async(o={})=>{const page=openPage({touch:false,wide:1280,tall:720,...o});await import('./play.mjs?reins='+n++);const game=globalThis.chimera;let t=10
  const send=(type,id,x,y,o={})=>{const e=new Event(type,{cancelable:true});Object.assign(e,{pointerId:id,clientX:x,clientY:y,pointerType:'touch',button:type==='pointermove'?-1:0,buttons:type==='pointerup'?0:1,...o});Object.defineProperty(e,'timeStamp',{value:t*1000});page.get('sky').dispatchEvent(e);return e}
  const p={page,game,send,wait(s){t+=s},frames(k,dt=1/60){for(let i=0;i<k;i++){t+=dt;game.one(dt)}},me:()=>game.arena.s.f[game.me],foe:()=>game.arena.s.f[1-game.me],watching:()=>!!game.arena.s.minds[game.me],reins:()=>globalThis.chimeraLook.reins,state:()=>globalThis.chimeraLook.reins.state,
    mouse:(type,x,y,button,buttons)=>send(type,1,x,y,{pointerType:'mouse',button,buttons}),wheel(o){const e=new Event('wheel',{cancelable:true});Object.assign(e,{deltaX:0,deltaY:0,deltaMode:0,...o});Object.defineProperty(e,'timeStamp',{value:t*1000});page.get('sky').dispatchEvent(e)},press(k){page.down(k);page.up(k)},
    look(dx,dy=0,k=6){p.mouse('pointerdown',600,300,2,2);for(let i=1;i<=k;i++){t+=1/60;p.mouse('pointermove',600+dx*i/k,300+dy*i/k,-1,2);game.one(1/60)}p.mouse('pointerup',600+dx,300+dy,2,0);p.frames(1)}}
  return p}
const turn=(a,b)=>{const d=(b-a)%(2*PI);return d>PI?d-2*PI:d<-PI?d+2*PI:d}
const using=async(o,go)=>{const p=await open(o);try{p.game.open();p.frames(4);await go(p)}finally{p.page.close()}}

test('flying: what a hand turned stays turned through a whole minute of fighting',only,()=>using({},async p=>{
  p.page.down('KeyW');p.frames(20);p.page.up('KeyW');p.look(260,-60);const {yaw,tilt}=p.state();for(let i=0;i<60;i++){p.press('ArrowRight');p.frames(12)}assert.equal(p.state().yaw,yaw);assert.equal(p.state().tilt,tilt);assert.equal(p.game.shot.yaw,yaw,'and it is what the picture shows');assert.equal(p.watching(),false)
}))
test('a full circle with the mouse, up and down, and the wheel from the shoulder to the city',only,()=>using({},async p=>{
  p.press('KeyW');p.frames(2);let sum=0,was=p.state().yaw;for(let i=0;i<8;i++){p.look(300);sum+=turn(was,p.state().yaw);was=p.state().yaw}assert.ok(sum>2*PI,String(sum));p.look(0,-900);assert.ok(p.state().tilt>1.4);p.look(0,1500);assert.ok(p.state().tilt<-1.4);p.look(0,-420)
  for(let i=0;i<30;i++){p.wheel({deltaY:-300});p.frames(2)}assert.ok(p.state().dist<4.5);for(let i=0;i<30;i++){p.wheel({deltaY:400});p.frames(3)}assert.ok(p.state().dist>380,String(p.state().dist))
}))
test('two fingers on a trackpad look, their pinch zooms, and a wheel zooms',only,()=>using({},async p=>{
  const a=p.state()?.yaw??p.game.shot.yaw;p.wheel({deltaX:12,deltaY:0,wheelDeltaX:-36});p.frames(1);for(let i=0;i<10;i++){p.wheel({deltaX:20,deltaY:0,wheelDeltaX:-60});p.frames(1)}assert.ok(turn(a,p.state().yaw)>.3);const d=p.state().ask;p.wait(1);p.wheel({deltaY:-8,ctrlKey:true});p.frames(1);assert.ok(p.state().ask<d*.97);assert.equal(p.watching(),true,'looking takes nobody over')
}))
test('a quick flick of the left button cuts, a slow drag of it looks, and with the right one down every stroke is a cut',only,()=>using({},async p=>{
  p.press('KeyW');p.frames(2);const settle=()=>{for(let i=0;i<900&&(p.game.arena.s.phase!=='fight'||p.me().act||p.me().down>0||p.me().wait>0||p.me().heldBy.length);i++)p.frames(1)}
  settle();const yaw=p.state().yaw;p.mouse('pointerdown',500,300,0,1);for(let i=1;i<=20;i++){p.wait(1/60);p.mouse('pointermove',500+i*2.2,300,-1,1);p.game.one(1/60)}p.mouse('pointerup',544,300,0,0);p.frames(1);assert.ok(abs(turn(yaw,p.state().yaw))>.05,'slow looks');assert.ok(!p.me().act,'and does not cut')
  settle();p.mouse('pointerdown',500,300,0,1);p.wait(.03);p.mouse('pointermove',560,300,-1,1);p.wait(.03);p.mouse('pointerup',620,300,0,0);p.frames(1);assert.ok(p.me().act,'quick cuts')
}))
test('lock on is one press, and off is the next. With it off a cut goes where you look',only,()=>using({},async p=>{
  p.press('KeyW');p.frames(2);p.press('Digit9');p.frames(1);assert.equal(p.state().lock,true);p.frames(90);p.press('Digit9');p.frames(1);assert.equal(p.state().lock,false)
  const ready=()=>{for(let i=0;i<1500&&(p.game.arena.s.phase!=='fight'||p.me().act||p.me().down>0||p.me().wait>0||p.me().heldBy.length||p.me().hold);i++)p.frames(1)};p.press('KeyY');p.frames(1);for(let i=0;i<40&&abs(turn(p.state().yaw,PI))>.2;i++)p.look(80)
  ready();p.foe().x=[p.me().x[0],p.me().x[1],p.me().x[2]-60];p.foe().v=[0,0,0];p.foe().p=[0,0,0];p.press('ArrowRight');p.frames(1);const a=p.me().act;assert.ok(a&&a.at===-1,'nobody there, so it is meant for the air: '+JSON.stringify(a));const z=p.me().x[2];p.frames(24);assert.ok(p.me().x[2]>z+4,'and it goes the way you look, not back to the rival')
}))
test('the free camera: the body goes on by itself, the keys fly the lens, and one press is back in it',only,()=>using({},async p=>{
  p.press('KeyW');p.frames(3);assert.equal(p.watching(),false);p.press('Digit7');p.frames(1);assert.ok(p.reins().free);assert.equal(p.watching(),true,'its own mind has it');const at=[...p.state().free.at];p.page.down('KeyW');p.page.down('ShiftLeft');p.frames(60);p.page.up('KeyW');p.page.up('ShiftLeft');assert.equal(p.watching(),true,'the keys are the camera’s now');assert.ok(hypot(...p.state().free.at.map((v,k)=>v-at[k]))>15)
  p.press('ArrowRight');p.press('Digit1');p.frames(30);assert.equal(p.watching(),true);p.press('Digit7');p.frames(2);assert.ok(!p.reins().free);assert.equal(p.watching(),false);const e=lens(p.game.shot).eye;assert.ok(hypot(...e.map((v,k)=>v-p.me().x[k]))<40)
}))
test('one press of 0 is behind you, and Y goes through three distances and the free camera',only,()=>using({},async p=>{
  p.press('KeyW');p.frames(2);p.look(500);p.press('Digit0');p.frames(1);assert.ok(p.state().goal);const far=[];for(let i=0;i<4;i++){p.press('KeyY');p.frames(80);far.push(p.reins().free?'free':p.state().ask)}const {shoulder,runner,wide}=PLACES,from=far.indexOf(shoulder);assert.deepEqual([0,1,2,3].map(i=>far[(from+i)%4]),[shoulder,runner,wide,'free'])
}))
const map=fitted&&existsSync(new URL('./padmap.mjs',import.meta.url))?await import('./padmap.mjs'):null,jobs=map?.N??{}
// The buttons a job is on, in the order they go down: some jobs need the block or the charge held first.
const presses=job=>{const row=['alone','load','block'].find(r=>Object.values(map.wearing()[r]).includes(job));return [...row==='load'?['charge']:row==='block'?['guard']:[],job].map(map.buttonOf)}
test('a pad: the right stick looks and strikes nobody, the zoom job zooms, the lock job locks',{skip:only.skip||!jobs.lock&&'needs the new layout from the controller room'},()=>using({},async p=>{
  let axes=[0,0,0,0],on=[];globalThis.navigator.getGamepads=()=>[{connected:true,mapping:'standard',id:'pad',axes,buttons:Array.from({length:18},(_,i)=>({pressed:on.includes(i),value:+on.includes(i)}))}]
  const go=(k)=>{for(let i=0;i<k;i++){p.game.pad();p.frames(1)}};axes=[0,-1,0,0];go(6);axes=[0,0,0,0];go(4);const yaw=p.state().yaw;axes=[0,0,.9,0];go(20);assert.ok(turn(yaw,p.state().yaw)>.2);axes=[0,0,0,0];go(3);for(const b of presses('view')){on=[...on,b];go(2)}const ask=p.state().ask,at=p.state().tilt;axes=[0,0,0,1];go(30);assert.ok(p.state().ask>ask*1.5,'pulled back is farther');assert.ok(abs(p.state().tilt-at)<.01,'and does not look down as well');axes=[0,0,0,0];on=[];go(3);on=presses('lock');go(2);assert.equal(p.state().lock,true)
}))
test('fingers: the free half looks, two fingers zoom, and quick taps in a fight turn nothing',only,()=>using({touch:true,wide:390,tall:844},async p=>{
  p.send('pointerdown',1,80,500);p.wait(.05);p.send('pointermove',1,80,440);p.frames(2);assert.equal(p.watching(),false);const yaw=p.state().yaw;p.send('pointerdown',2,320,400);for(let i=1;i<20;i++){p.wait(1/60);p.send('pointermove',2,320-i*4,400);p.game.one(1/60)}assert.ok(abs(turn(yaw,p.state().yaw))>.1);p.send('pointerup',2,244,400);p.send('pointerup',1,80,440);p.frames(80);const at=p.state().yaw;for(let i=0;i<4;i++){p.send('pointerdown',3,300,400);p.wait(.03);p.send('pointerup',3,300,400);p.frames(5)}assert.equal(p.state().goal,null);assert.equal(p.state().yaw,at)
  const d=p.state().ask;p.send('pointerdown',1,200,400);p.send('pointerdown',2,320,400);for(let i=1;i<8;i++){p.wait(1/60);p.send('pointermove',1,200-i*6,400);p.send('pointermove',2,320+i*4,400);p.game.one(1/60)}assert.ok(p.state().ask<d*.85,`${p.state().ask} of ${d}`)
}))
test('nobody touched it: the film has the picture, as before',only,()=>using({},async p=>{p.frames(120);assert.equal(p.reins().held,false);assert.equal(p.state(),null)}))
test('settings are kept, and a page that may not keep them plays all the same',only,()=>using({},async p=>{
  const o=globalThis.chimeraLook.options();assert.ok(o.every(q=>q.id&&q.name&&typeof q.on()==='boolean'));o.find(q=>q.id==='look-y').flip();assert.equal(p.reins().settings.flipY,true);p.press('KeyW');p.frames(2);const t=p.state().tilt;p.look(0,-100);assert.ok(p.state().tilt<t);o.find(q=>q.id==='look-y').flip()
}))
test('the open world begins with the whole body in the picture, seen from behind, and it stays so while nobody touches anything',only,async()=>{
  const p=await open({search:'?open'});try{
    const head=()=>p.game.people[p.game.me].head.at,TALL=3.95;for(let t=0;t<=12*60;t++){p.frames(1);if(t<60||t%30===0){
      const q=p.game.shot,l=lens(q),x=p.me().x,far=hypot(...l.eye.map((v,k)=>v-head()[k]));assert.ok(far>2.5*TALL*.93,`${far.toFixed(2)} m from the head after ${(t/60).toFixed(2)} s`)
      const U=[l.r[1]*l.f[2]-l.r[2]*l.f[1],l.r[2]*l.f[0]-l.r[0]*l.f[2],l.r[0]*l.f[1]-l.r[1]*l.f[0]],dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),ty=Math.tan((58+26*.12)*PI/360),at=o=>{const d=x.map((v,k)=>v+o[k]-l.eye[k]),z=dot(d,l.f);return [z,dot(d,l.r)/z/ty/(1280/720),dot(d,U)/z/ty]};for(const o of [[0,1.75,0],[0,-2.2,0]]){const [z,a,b]=at(o);assert.ok(z>0&&abs(a)<.9&&abs(b)<.95,`${a} ${b}`)}
      assert.ok(q.tilt>-.45,'the city is in the picture too: '+q.tilt);const f=p.me().face;assert.ok(abs(turn(Math.atan2(f[0],-f[2]),q.yaw))<.7,'from behind')
      const g=p.game.arena.s.grid;for(const y of [1.2,0,-1.6])for(let k=0;k<20;k++){const at=l.eye.map((v,i)=>v+(x[i]+(i===1?y:0)-v)*k/20);assert.ok(!g.get(Math.floor(at[0]/2+g.X/2),Math.floor(at[1]/2),Math.floor(at[2]/2+g.Z/2)),'nothing stands between the lens and the body')}}}
  }finally{p.page.close()}
})
