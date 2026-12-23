import test from 'node:test'
import assert from 'node:assert/strict'
import {makePuppet} from '../flesh.mjs'
import {centres} from './rig.mjs'
import {SLOTS,slots,plateBone} from './body.mjs'
import {marks,joints} from './sculpt.mjs'
import {plates,plateOf,wholeness,makePieces,makePuppet as today} from '../figure.mjs'
import {spin} from '../pose.mjs'
import {arena,wear} from '../arena.mjs'
import {body} from './fixture.mjs'
const KINDS=['aster','oro'],full=wear(),quiet={cube(){},glow(){}},DT=1/60
const play=(kind,f,n=60,o={})=>{const p=makePuppet(KINDS.indexOf(kind),full,kind);for(let k=0;k<n;k++)p.draw(quiet,f,f.x,{dt:DT,time:k*DT,...o});return p}
const bone=(p,n)=>[...p.bones.subarray(n*8,n*8+8)],turn=b=>b.slice(4),place=b=>b.slice(0,3),near=(a,b,e=1e-5)=>a.forEach((v,k)=>assert.ok(Math.abs(v-b[k])<e,`${a} is not ${b}`))
// takes away the given share of one plate's blocks
const strip=(name,keep,o={})=>{const f=body(o),c=f.armour.cells,list=[];for(let i=0;i<c.length;i++){const y=Math.floor(i/28),z=Math.floor(i%28/7),x=i%7;if(c[i]&&plates[plateOf(x,y,z)]===name)list.push([i,x,y,z])}list.slice(Math.ceil(list.length*keep)).forEach(([i,x,y,z])=>{f.chips.push({x:[f.x[0]+3,f.x[1]+1,f.x[2]],v:[4,2,0],age:.01,id:c[i],cell:{x,y,z}});c[i]=0});return f}

test('every bone is a real place and a whole turn, in every moment of a fight',()=>{
  const a=arena({seed:33,minds:[true,true]}),p=KINDS.map((k,i)=>makePuppet(i,full,k)),law=makePieces()
  for(let k=0;k<1200;k++){a.step();if(k%2)continue;law.step(a.s.f,1/60);a.s.f.forEach((f,i)=>{p[i].draw(quiet,f,f.x,{dt:DT,time:k/120,foe:a.s.f[1-i],pieces:law.list});assert.ok(p[i].bones.every(Number.isFinite));for(let s=0;s<slots(KINDS[i]);s++){const q=turn(bone(p[i],s));assert.ok(Math.abs(Math.hypot(...q)-1)<1e-3,`slot ${s} ${q}`)}})}
})

test('armour sits on the joint it is strapped to',()=>{for(const kind of KINDS){const p=play(kind,body());plates.forEach((n,i)=>{const a=bone(p,SLOTS.plates+i),b=bone(p,SLOTS[plateBone(kind,n)]);near(a,b)})}})

test('a cracked plate hangs a little loose, a lost one is not there',()=>{
  for(const kind of KINDS){const i=plates.indexOf('chestA'),cracked=play(kind,strip('chestA',.65)),lost=play(kind,strip('chestA',.2)),b=bone(cracked,SLOTS.plates+i),j=bone(cracked,SLOTS.chest),off=Math.hypot(...place(b).map((v,k)=>v-j[k]))
    const dot=Math.abs(turn(b).reduce((s,v,k)=>s+v*j[k+4],0));assert.ok(dot<.9999&&dot>.98,`turned ${dot}`);assert.ok(off<.12);assert.equal(b[3],1);assert.equal(bone(lost,SLOTS.plates+i)[3],0);assert.ok(cracked.health[i]<.8&&cracked.health[i]>=.5)}
})

test('a plate that flies off is the same plate, where the law says it is, and it goes home with its own middle on the piece',()=>{
  for(const kind of KINDS){const f=strip('chestA',.2),law=makePieces(),i=plates.indexOf('chestA');law.step([f],DT);assert.equal(law.list.length,1);const p=play(kind,f,3,{pieces:law.list}),b=bone(p,SLOTS.plates+i),m=centres(kind)[i],q=law.list[0]
    assert.equal(b[3],1);near(turn(b),q.q,1e-6);near(spin(turn(b),m).map((v,k)=>v+b[k]),q.x.map((v,k)=>v-f.x[k]),1e-4)}
})

test('eyes sit in the head, lids meet when they shut and part when they look',()=>{
  for(const kind of KINDS){const edge=(p,n)=>{const h=bone(p,SLOTS.head),q=turn(bone(p,SLOTS[n])),z=spin([-h[4],-h[5],-h[6],h[7]],spin(q,[0,0,1]));return Math.atan2(z[1],z[2])}
    const open=play(kind,body(),20),shut=play(kind,body({down:.9}));const wide=Math.max(...[10,20,30,40].map(n=>{const p=play(kind,body(),n);return edge(p,'lidUA')-edge(p,'lidLA')}));assert.ok(wide>.6,`${wide}`);assert.ok(Math.abs(edge(shut,'lidUA')-edge(shut,'lidLA'))<.12)
    const h=bone(open,SLOTS.head),K=marks(kind),e=spin(turn(h),[K.eye[0],K.eye[1],K.eye[2]]).map((v,k)=>v+h[k]);for(const n of ['eyeB','lidUB','lidLB'])near(place(bone(open,SLOTS[n])),e,1e-5)}
})

test('the free hand is loose at rest and a fist in a blow',()=>{
  const act={kind:'strike',shape:'down',tip:120,left:1,age:.1,ready:.17,live:true,until:0},fold=(p,a,b)=>{const u=turn(bone(p,SLOTS[a])),v=turn(bone(p,SLOTS[b]));return 2*Math.acos(Math.min(1,Math.abs(u.reduce((s,q,k)=>s+q*v[k],0))))}
  for(const kind of KINDS){const rest=play(kind,body()),blow=play(kind,body({act}));assert.ok(fold(rest,'wristA','knuckleA')<.8);assert.ok(fold(blow,'wristA','knuckleA')>1.2);assert.ok(fold(blow,'knuckleA','tipsA')>1)}
})
test('the saber is off at rest and for a friend, and whole again before a guard is up',()=>{
  for(const kind of KINDS){const out=(p)=>bone(p,SLOTS.blade)[3],f=body(),p=makePuppet(KINDS.indexOf(kind),full,kind),run=(o,n=60,g=f)=>{for(let k=0;k<n;k++)p.draw(quiet,g,g.x,{dt:DT,time:k*DT,...o})}
    run({});assert.equal(out(p),0,`${kind} at rest`);const old=today(KINDS.indexOf(kind),full,kind),same=o=>{for(let k=0;k<60;k++)old.draw(quiet,f,f.x,{dt:DT,time:k*DT,...o})};same({});run({stow:1});same({stow:1});assert.ok(out(p)<.06,`${kind} ${out(p)}`);assert.deepEqual(p.tip,old.tip,'the numbers of the fight stay today\'s')
    run({},12,body({guard:.2}));assert.ok(out(p)>.88);run({stow:NaN},30);assert.ok(out(p)>.95,'it stays on for a while');run({tended:1});assert.ok(out(p)<.06,'tending puts it away by itself');run({stow:1},12,body({guard:.2}));assert.ok(out(p)>.95,`${kind} guard ${out(p)}`)
    const h=bone(p,SLOTS.wristB),b=bone(p,SLOTS.blade),J=joints(kind).wristB;assert.ok(Math.abs(Math.hypot(b[0]-h[0],b[1]-h[1],b[2]-h[2])-Math.hypot(.17,.24))<1e-5,'it slides into the mouth of the hilt')
    const g=bone(p,SLOTS.hilt);assert.equal(g[3],1,'the hilt stays in the hand until somebody empties it');assert.ok(Math.abs(Math.hypot(g[0]-h[0],g[1]-h[1],g[2]-h[2])-.17)<1e-5);assert.deepEqual([...g.slice(4)],[...h.slice(4)],'and turns with it')}
})
test('one who is tended opens up, bone for bone as today',()=>{
  for(const [i,kind] of KINDS.entries()){const f=body(),foe=body({x:[2,70.4,1.2]}),a=makePuppet(i,full,kind),b=today(i,full,kind);for(let k=0;k<40;k++)for(const p of [a,b])p.draw(quiet,f,f.x,{dt:DT,time:k*DT,foe,tended:1});assert.deepEqual([...a.pose.bone],[...b.pose.bone]);const c=makePuppet(i,full,kind);for(let k=0;k<40;k++)c.draw(quiet,f,f.x,{dt:DT,time:k*DT,foe});assert.notDeepEqual([...a.pose.bone],[...c.pose.bone])}
})
