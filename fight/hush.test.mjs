import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {makeHush,makeLinger,HOLD,DRIFT,FULL,LINGER,AWAY} from './hush.mjs'
const {hypot,acos,abs,min,max}=Math
const run=(h,slow,s,hz=60)=>{const list=[];for(let i=0;i<Math.round(s*hz);i++){h.step(1/hz,slow);list.push({t:(i+1)/hz,time:h.time,lens:h.lens})}return list}
test('a last blow stops the lens at once and time almost, and both come back without a step',()=>{
  for(const hz of [30,60,120]){const h=makeHush();assert.ok(run(h,false,1,hz).every(v=>v.time===1&&v.lens===1))
    const a=run(h,true,5,hz);assert.ok(a.filter(v=>v.t<HOLD-.05).every(v=>v.lens===0&&v.time<.11));assert.ok(a.every((v,i)=>!i||v.time-a[i-1].time<2/hz&&v.lens<=DRIFT));assert.ok(a.at(-1).time>=FULL-1e-9)
    const b=run(h,false,4,hz);assert.ok(b.every((v,i)=>!i||v.lens>=b[i-1].lens&&v.lens-b[i-1].lens<2.5/hz));assert.ok(b.at(-1).lens>.99);assert.ok(b.every(v=>v.time===1))}
})
test('a dark well grows as fast as its law and is never gone between two pictures',()=>{
  for(const hz of [30,60,120]){const linger=makeLinger(),w={at:[1,2,3],size:4.6,a:1.4,g:1,own:true},see=(now,s)=>{const out=[];for(let i=0;i<Math.round(s*hz);i++)out.push(linger(now(i),1/hz));return out}
    assert.deepEqual(linger([],1/hz),[]);const on=see(()=>[w],.5);assert.ok(on.every(v=>v.length===1&&v[0].size===4.6&&v[0].a===1.4&&v[0].own))
    const off=see(i=>i<3?[{...w,size:.3,a:.1,g:.07}]:[],1),sizes=off.map(v=>v[0]?.size??0);assert.ok(sizes.every((v,i)=>{const was=i?sizes[i-1]:4.6;return v<=was&&was-v<=4.6/LINGER/hz+1e-9}));assert.ok(sizes[Math.round(.5*hz)]>.4);assert.equal(off.at(-1).length,0)
    see(()=>[w],.2);const two=linger([w,{...w,at:[300,2,3]}],1/hz);assert.equal(two.length,2);assert.equal(linger([{...w,at:[300,2,3]}],1/hz)[0].at[0],300,'the living one comes first')}
})
test('a dark well gives way to whoever is behind it, fast, and comes back slowly, so nobody who flies past makes it blink',()=>{
  for(const hz of [30,60,120]){const linger=makeLinger(),w={at:[1,2,3],size:4,a:1.4,g:1};let room=4;const go=s=>Array.from({length:Math.round(s*hz)},()=>linger([w],1/hz,(at,size)=>Math.min(size,room))[0]);assert.equal(go(.2).at(-1).show,4)
    room=0;const down=go(.3);assert.ok(down.at(-1).show<.1);assert.equal(down.at(-1).size,4,'the law still has all of it');assert.ok(down.every((v,i)=>(i?down[i-1].show:4)-v.show<=4*AWAY/hz));room=4;const up=go(.1);assert.ok(up.at(-1).show<1);assert.ok(go(3).at(-1).show>3.9)}
})
test('a dark well opens from a point, is drawn small while it hurries across the picture, and a cut is no hurry',()=>{
  for(const hz of [30,60,120]){const linger=makeLinger(),w={at:[1,2,3],size:4,a:1.4,g:1};let a=0,room=(at,size)=>size;const go=(s,turn,cut=()=>false)=>Array.from({length:Math.round(s*hz)},(_,i)=>{a+=turn/hz;return linger([w],1/hz,room,()=>[Math.sin(a),0,Math.cos(a)],cut(i))[0]})
    const born=go(2,.1);assert.ok(born[0].ease<.15,String(born[0].ease));assert.ok(born.every((v,i)=>!i||v.ease>=born[i-1].ease));assert.ok(born.at(-1).ease>.97,'at rest it has all of its size');const fast=go(.3,10);assert.ok(fast.at(-1).ease<.15,String(fast.at(-1).ease));assert.ok(fast.every(v=>v.ease>.05&&v.show===4),'it never goes out, and its law keeps all of it')
    const slow=go(2,.1),jump=max(...slow.map((v,i)=>v.ease-(i?slow[i-1].ease:fast.at(-1).ease)));assert.ok(slow.at(-1).ease>.95);assert.ok(jump<=3/hz,'it grows again in its own time: '+jump);a+=2;assert.ok(linger([w],1/hz,room,()=>[Math.sin(a),0,Math.cos(a)],true)[0].ease>.95,'a cut')}
  assert.equal(makeLinger()([{at:[0,0,0],size:3,a:1}],1/60)[0].ease,1,'whoever does not say where it lies has all of it')
})
let n=0
test('after a last blow the calm picture stands still, then goes on from where it stood, whoever holds the hands',async()=>{
  for(const size of [{touch:true,wide:390,tall:844},{wide:1280,tall:720}]){
    const page=openPage({search:'?hour=0',...size});try{await import('./play.mjs?hush='+n++);const g=globalThis.chimera;let cam=null;const draw=g.view.draw;g.view.draw=function(q){cam=q;return draw.call(this,q)}
      g.open();const step=()=>{const was=cam,far=g.shot?.dist;g.pad();g.one(1/60);return was?{wall:abs(g.shot.dist-far)>.2,v:hypot(...cam.eye.map((x,k)=>x-was.eye[k]))*60,w:acos(min(1,cam.f.reduce((s,x,k)=>s+x*was.f[k],0)))*60,zoom:abs(cam.fov-was.fov)}:null}
      for(let i=0;i<60;i++)step();page.down('KeyE');page.up('KeyE');for(let i=0;i<30;i++)step();const s=g.arena.s;s.minds[1]=false
      s.f.forEach((f,i)=>{f.x=[i?9:-9,120,0];f.v=[0,0,0]}) // over the roofs: a wall may bring the lens in at once, and that is not what this asks
      for(let i=0;i<60;i++)step();s.phase='slow';s.phaseAt=s.time;step();step()
      const held=Array.from({length:30},step),off=held.find(m=>m.v>6||m.w>1e-5||m.zoom>1e-9);assert.ok(!off,JSON.stringify(off))
      const after=Array.from({length:130},step),top=max(...after.map((m,i)=>m.wall||after[i-1]?.wall?0:abs(m.v-(i?after[i-1].v:0))));assert.ok(after.filter(m=>m.wall).length<3,'a wall that comes between takes the lens in at once (look.mjs), and only a wall does');assert.ok(top<20,'no jump when it goes on, it gathers speed: '+top);assert.equal(s.phase,'slow','the round is still ending')
    }finally{page.close()}}
})
test('the well of someone who gathers reaches the picture, and leaves it as slowly as a thrown one',async()=>{
  const page=openPage({search:'?hour=0',wide:1280,tall:720});try{await import('./play.mjs?hush='+n++);const g=globalThis.chimera;let wells=[];const draw=g.view.draw;g.view.draw=function(q){wells=q.wells.map(w=>({...w}));return draw.call(this,q)}
    g.open();const s=g.arena.s,put=()=>{s.f.forEach((f,j)=>{f.x=[(j?1:-1)*4.5,90,0];f.v=[0,0,0];f.p=[0,0,0]})};s.minds.fill(false);page.down('KeyG');for(let i=0;i<200;i++){put();s.f[0].charge=4e7;g.pad();g.one(1/60)}
    const full=wells.find(w=>w.own);assert.ok(full,'they hold a well');page.up('KeyG');assert.ok(full.size<=full.full,'near the lens it is drawn smaller than it is (clearing.mjs)');let was=full.full,worst=0;for(let i=0;i<60;i++){put();s.f[0].charge=0;g.pad();g.one(1/60);const now=wells.find(w=>w.own)?.full??0;worst=max(worst,was-now);was=now}
    assert.equal(was,0,'and then it is gone');assert.ok(worst<=full.full/LINGER/60+.06,`it lost ${worst} of ${full.full} in one picture`)
  }finally{page.close()}
})
