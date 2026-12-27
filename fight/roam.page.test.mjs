// The real page, left alone. The fight has to go from world to world by itself and never
// stop for the way. Nobody touches anything until the second half of this file.
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {worlds} from './voyage.mjs'
const page=openPage();await import('./play.mjs');const C=globalThis.chimera
const plates=s=>s.f.map(f=>f.armour.cells.reduce((n,c)=>n+(c>0),0)),blows=s=>['hit','clash','spring','soak'].reduce((n,k)=>n+s.total[k],0)
const frames=(n,dt=1/60)=>{for(let i=0;i<n;i++)C.one(dt)}
C.run(30);const shut={trip:C.trip,here:C.here} // looked at before the door opens (node starts the first test only when the rest of this file has run), and past the second round (20.5 s), where a leaky door would let them go
// Two guards in play.mjs keep them here: leave() refuses, and settle() is the second one (its clock stays at nothing). Each covers for the other, so this goes red only when both are gone; neither is dead code.
test('nothing leaves while the door is shut',()=>{assert.equal(shut.trip,null);assert.equal(shut.here,0)})

// One journey round all three worlds, watched from the first second to the last.
const trips=[];let stay=0,now=null,ground=null
C.open();C.ears.start()
for(let t=0;t<330&&trips.length<3;){
  const was=C.trip&&{v:C.trip.v},s0=C.arena.s,before={plates:plates(s0),phase:s0.phase,here:C.here}
  if(was?.v){C.one(1/60);t+=1/60}else{C.run(.05);t+=.05;if(!C.trip)stay+=.05}
  const s=C.arena.s
  if(C.trip&&!was){now={from:C.here,to:C.trip.to,why:C.trip.why,stay,at:[],held:[],frames:0,out:0,off:0,t:0,climb:0};stay=0}
  if(C.trip&&!C.trip.v)now.climb+=.05
  if(C.trip?.v&&!was?.v){now.rise={before:before.plates,after:plates(s),phase:s.phase};ground=blows(s)}
  if(C.trip?.v){now.frames++;now.t+=1/60;const b=blows(s);if(b!==ground){now.at.push(now.t);ground=b}
    if(s.f.some(f=>f.seam)){const q=now.held.at(-1);if(q&&now.t-q[1]<.1)q[1]=now.t;else now.held.push([now.t,now.t])}
    if(now.t>1.5)for(const f of s.f){const p=C.view.project(f.x);if(!(p.w>0&&Math.abs(p.x)<1&&Math.abs(p.y)<1)){now.out++;break}}
    if(now.t>3){const d=(C.shot.yaw-C.trip.v.heading)%(2*Math.PI);now.off=Math.max(now.off,Math.abs(Math.atan2(Math.sin(d),Math.cos(d))))}}
  if(was?.v&&!C.trip){now.land={before:before.plates,after:plates(s),phase:s.phase,here:C.here,y:s.f.map(f=>f.x[1])};now.said=page.say().findLast(x=>/^Welcome to/.test(x));trips.push(now)}
}
test('left alone, the fight goes round all three worlds, and each time for a reason',()=>{
  assert.equal(trips.length,3);assert.deepEqual(trips.map(t=>[t.from,t.to]),[[0,1],[1,2],[2,0]])
  for(const t of trips){assert.ok(['throw','round','time'].includes(t.why),t.why);assert.ok(t.stay>=14.9,`left after ${t.stay}`);assert.ok(t.stay<70,`stayed ${t.stay}`);assert.ok(t.climb<=12.2)}
})
test('nobody stops fighting on the way',()=>{for(const t of trips){assert.ok(t.at.length>=8,`${t.at.length} blows from ${t.from} to ${t.to}`);// Two beams that hold each other land no blow, and nobody would call that nothing.
  let gap=0,last=0;for(const [a,z] of [...t.at.map(a=>[a,a]),...t.held,[t.t,t.t]].sort((p,q)=>p[0]-q[0])){gap=Math.max(gap,a-last);last=Math.max(last,z)}assert.ok(gap<12,`${gap} s of nothing`)}})
test('armour is as broken when they arrive as it was a moment before',()=>{for(const t of trips)for(const q of [t.rise,t.land])if(q.phase!=='mend')q.after.forEach((n,i)=>assert.ok(n<=q.before[i],`${n} plates out of ${q.before[i]}`))})
test('they come in above the roofs of the next world',()=>{for(const t of trips){assert.equal(t.land.here,t.to);for(const y of t.land.y)assert.ok(y>60&&y<300,String(y))}})
test('in flight the picture holds them both and looks where they are going',()=>{for(const t of trips){assert.ok(t.out/t.frames<.05,`one was out of the picture in ${t.out} of ${t.frames}`);assert.ok(t.off<.75,`looked ${t.off} away`)}})
test('the chat says where they are and what the clocks say',()=>{const said=trips.map(t=>t.said);assert.equal(said.length,3);said.forEach((x,k)=>assert.match(x,new RegExp(worlds[trips[k].to].name)));assert.match(said[0],/took you 3\d seconds/)})

// ------------------------------------------------------------- and now with a hand on it
const fly=()=>{for(let i=0;i<900&&!C.trip?.v;i++)frames(1);assert.ok(C.trip?.v,'in the sky')}
const until=f=>{for(let i=0;i<4000&&!f();i++)frames(1);assert.ok(f())}
test('stay means stay, and go means go',()=>{
  until(()=>!C.trip&&C.arena.s.phase==='fight');C.send('stay here');for(let i=0;i<13;i++)C.run(5);assert.equal(C.trip,null,'65 seconds and still here')
  C.send('go');assert.ok(C.trip);assert.equal(C.trip.why,'asked')
})
test('stay while they still climb calls it off',()=>{assert.ok(C.trip&&!C.trip.v);C.send('stay');assert.equal(C.trip,null);assert.equal(C.arena.s.lift,false);frames(30);assert.equal(C.trip,null)})
test('your moves work between worlds',()=>{
  C.send('go');fly();const s=C.arena.s,me=()=>s.f[0],ready=()=>me().down<=0&&!me().act&&me().wait<=0&&!me().seam&&!me().draw&&!me().step&&!me().heldBy.length&&s.phase==='fight'
  until(ready)
  // The same key throws what you hold. Check that first, then ask a free hand for one stroke.
  if(me().hold){
    const thrown=s.total.fling
    page.down('ArrowRight');frames(2);page.up('ArrowRight');frames(1)
    assert.ok(!me().hold&&s.total.fling>thrown,'a throw');assert.equal(s.minds[0],false,'your throw')
  }
  until(()=>ready()&&!me().hold)
  assert.ok(C.trip?.v&&C.arena.s===s,'still between worlds')
  page.down('ArrowRight');frames(2);assert.ok(me().act,'a stroke');assert.equal(s.minds[0],false,'and it is you');page.up('ArrowRight')
  const x=[...me().x];C.send('charge up');frames(4);assert.ok(!/between worlds/.test(page.say().at(-1)),page.say().at(-1))
  me().charge=4e7;C.send('hurl');assert.match(page.say().at(-1),/nothing to throw/i);assert.ok(x.every(Number.isFinite))
})
test('where you say to go is where you are already going',()=>{until(()=>!C.trip);C.send('go');fly();frames(260);assert.ok(C.trip?.v);C.send('where are we');assert.match(page.say().at(-1),/Already on the way/);C.send('stay');assert.match(page.say().at(-1),/land/i);assert.ok(C.trip?.v,'nobody gets off half way')})
test('a fight somebody has switched off does not wander',()=>{until(()=>!C.trip);C.send('go');C.send('stay');const s=C.arena.s;C.send('take me to '+worlds[(C.here+1)%3].name);fly();until(()=>!C.trip);C.arena.s.minds.fill(false);for(let i=0;i<11;i++)C.run(5);assert.equal(C.trip,null)})
test('where a person says to go wins over where the fight was going by itself',()=>{
  const own=()=>{until(()=>!C.trip);C.arena.s.minds.fill(true);C.leave((C.here+1)%3,'time');assert.equal(C.trip.why,'time')},third=()=>worlds[(C.here+2)%3]
  own();let to=third();C.send('take me to '+to.name);assert.equal(worlds[C.trip.to],to);assert.equal(C.trip.why,'asked');assert.match(page.say().at(-1),new RegExp(to.name));C.send('take me to '+worlds[(C.here+1)%3].name);assert.equal(worlds[C.trip.to],to,'the first word stands')
  until(()=>!C.trip);assert.equal(worlds[C.here],to);own();C.send('take me to '+worlds[C.here].name);assert.equal(C.trip,null,'to stay where they are');assert.equal(C.arena.s.lift,false)
  own();to=third();fly();C.send('take me to '+to.name);assert.match(page.say().at(-1),/as soon as we land/);until(()=>!C.trip||worlds[C.trip.to]===to);assert.equal(worlds[C.trip.to],to);until(()=>!C.trip);assert.equal(worlds[C.here],to)
})
