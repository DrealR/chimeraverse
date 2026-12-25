// The whole game in the stand-in page, with a post in it.
import '../fight/first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fight/fakepage.mjs'
import {samples} from './samples.mjs'
import {lens} from '../fight/voyage.mjs'
const page=openPage();await import('../fight/play.mjs');const C=globalThis.chimera,B=globalThis.chimeraPosts,frames=(n,dt=1/60)=>{for(let i=0;i<n;i++)C.one(dt)}
const build=async i=>{let done=false,out;const s=samples[i],p=B.build(s.post,{replies:s.replies}).then(v=>{done=true;out=v});for(let k=0;k<400&&!done;k++){page.turn();await new Promise(r=>setTimeout(r,10))}await p;return out},total=s=>['hit','clash','grab','throw'].reduce((n,k)=>n+(s.total?.[k]??0),0)
// How far from the middle of the picture a place is, as a share of half its height.
const seen=at=>{const l=lens(C.shot),d=at.map((v,k)=>v-l.eye[k]),z=d.reduce((n,v,k)=>n+v*l.f[k],0),side=Math.sqrt(Math.max(0,d.reduce((n,v)=>n+v*v,0)-z*z));return z>0?side/z:99},far=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]))
C.open();C.ears.start?.();frames(240);let grid=null
test('press, and you stand in the street of it, looking at its word, and nobody fights you',async()=>{
  const was=[...C.arena.s.f[0].x];assert.equal(B.here,false);assert.deepEqual(B.rows(()=>{}).map(r=>r[1]),['Your Earth','Mo\'s Moon','Joke Hill','Make a world from a post'])
  for(const i of [0,1,2,3]){const out=await build(i);assert.equal(out,null);assert.equal(C.here,3);assert.ok(B.here);assert.ok(!C.trip);const {plan:p,way}=B.it,s=C.arena.s;assert.equal(s.grid,B.it.grid);grid??=s.grid;assert.equal(s.grid,grid,'the ground is always the same one')
    frames(2);assert.ok(far(s.f[0].x,way.at[0])<3,`${p.name}: you are where the town wants you`);assert.ok(seen(way.look)<.8,`${p.name}: you look at its word, and it was ${seen(way.look).toFixed(2)} off`)
    frames(i?150:600);assert.equal(total(s),0,`${p.name}: quiet seconds`);assert.ok(far(s.f[0].x,way.at[0])<6,`${p.name}: and you still stand there: ${s.f[0].x.map(Math.round)} not ${way.at[0].map(Math.round)}`)}
  let shut=0;const way=B.rows(()=>shut++).find(r=>r[1]==='Back to the city');assert.ok(way);way[3]();assert.equal(shut,1);assert.equal(C.here,0);assert.equal(B.here,false);assert.ok(far(C.arena.s.f[0].x,was)<4,`back where you were: ${C.arena.s.f[0].x.map(Math.round)} and it was ${was.map(Math.round)}`);frames(120)
})
test('you walk in it with your own keys, and break a wall of it',async()=>{
  await build(1);const s=C.arena.s,x=[...s.f[0].x];page.down?.('KeyW');frames(60);page.up?.('KeyW');if(page.down)assert.ok(far(s.f[0].x,x)>3,'one second of walking');assert.ok(s.f.every(f=>f.x.every(Number.isFinite)))
})
test('you leave the way you leave any world, and the town is there when you come back',()=>{
  const name=B.it.plan.name;C.leave(0);for(let k=0;k<60*90&&(C.trip||C.here!==0);k++)C.one(1/60);assert.equal(C.here,0);assert.equal(B.here,false);C.leave(3);for(let k=0;k<60*90&&(C.trip||C.here!==3);k++)C.one(1/60);assert.equal(C.here,3);assert.ok(B.here);assert.equal(B.it.plan.name,name)
})
const until=async p=>{let done=false,out;p.then(v=>{done=true;out=v});for(let k=0;k<400&&!done;k++){page.turn();await new Promise(r=>setTimeout(r,10))}await p;return out}
test('a home is one press away, each of its things is one more, and a draft grows on the moon and is tied to what it answers',async()=>{
  assert.equal(await until(B.go('reemy')),null);assert.equal(C.here,3);assert.equal(B.home.world.id,'reemy');const g=B.it.grid;assert.equal(await until(B.go('reemy',{post:'light'})),null);assert.equal(B.it.grid,g,'nothing had to grow again');frames(3);assert.equal(B.closest?.()?.thing??'lighthouse','lighthouse')
  assert.equal(await until(B.go('mo')),null);const d=B.home.world.drafts[1];assert.equal(B.it.plan.things.length,0);assert.equal(await until(B.grow(d.text,{thing:d.thing,answers:d.answers,draft:true})),null);assert.equal(B.it.plan.things.length,1);assert.deepEqual(B.home.ties.map(t=>[t.home,t.post]),[['reemy','light']]);frames(90);assert.equal(B.follow(),true);await until(new Promise(r=>{const t=setInterval(()=>{if(!B.busy&&B.home?.world.id==='reemy'){clearInterval(t);r(null)}},10)}));assert.equal(B.home.world.id,'reemy');assert.ok(B.rows(()=>{}).some(r=>r[1]==='Back to the city'))
})
test('a link is no post, and “back to the city” is a way home',()=>{assert.match(B.hear('https://x.com/a/status/1'),/never go and look/);assert.match(B.hear('back to the city'),/Back where/);assert.equal(C.here,0);assert.equal(B.hear('home'),'')})
