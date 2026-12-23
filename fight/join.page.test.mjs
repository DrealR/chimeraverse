// The duel page with everything on it: grown bodies, held poses, and light you can feel. The real page, run where there is no screen.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {still,FULL} from './arena.mjs'
import {tell} from './talk.mjs'
import {wanted} from './hear.mjs'
import {voice} from './sound.mjs'
import {coats} from './city.mjs'
import {spin} from './view.mjs'
import {SLOTS} from './flesh/body.mjs'
import {BONE} from './flesh/rig.mjs'
import {X as WIDE,Y as TALL,Z as DEEP} from './city.mjs'
const page=openPage();await import('./play.mjs');const C=globalThis.chimera,frames=(n,dt=1/60)=>{for(let i=0;i<n;i++)C.one(dt)}
const now=()=>C.cities[C.here],heard=[],play=C.ears.play;C.ears.play=(e,...r)=>{heard.push(e.type);return play.call(C.ears,e,...r)}
// Face to face, both full, nobody deciding for either of them.
function face(gap=60,charge=4e7){const s=now().s;for(let i=0;i<9&&s.phase!=='fight';i++)frames(60);s.minds.fill(false);s.seams.length=0;s.f.forEach((f,i)=>{f.x=[(i?1:-1)*gap/2,90,0];f.v=[0,0,0];f.p=[0,0,0];f.face=[i?-1:1,0,0];f.charge=charge;f.down=0;f.act=null;f.guard=-1;f.wait=0;f.seam=f.draw=null;f.armour.cells.set(f.armour.cells.map(c=>c));f.chips=[]});return s}
// The top of what stands at x, z = 0.
const floorAt=x=>{const c=now().s.grid.cells,i=Math.round(x/2+(WIDE-1)/2),k=Math.round((DEEP-1)/2);for(let y=TALL-1;y>=0;y--)if(c[i+WIDE*(k+DEEP*y)])return (y+1)*2;return 0}
C.open();C.ears.start()

test('both fighters are grown bodies now, one of each kind, and no fighter is drawn in blocks',()=>{
  frames(2);const l=C.view.flesh?.list;assert.ok(l,'the picture has no bodies to grow');assert.deepEqual(l.map(p=>p.kind),['aster','oro'])
  for(const [i,p] of l.entries())assert.ok(Math.hypot(...p.at.map((v,k)=>v-now().s.f[i].x[k]))<6,'drawn where the law has them')
  assert.equal(C.people.length,2);assert.ok(C.people.every(p=>p.rig&&p.bones.length>100),'a grown body stands on bones')
})
test('eyes are lamps on a grown face too: their light falls ahead of the real head, and no block mask is put over it',()=>{
  const bags=[],cubes=[],draw=C.view.draw,cube=C.view.cube;C.view.draw=q=>{bags.push(q.lamps.map(l=>({...l})));return draw.call(C.view,q)};C.view.cube=(...c)=>{cubes.push(c);return cube.apply(C.view,c)}
  try{
    face(9,4e7);frames(60);const full=bags.at(-1).filter(l=>l.name==='eyes');assert.deepEqual(full.map(l=>l.by).sort(),[0,1],'one lamp for each face')
    for(const l of full){const p=C.people[l.by],b=p.rig.bones.subarray(SLOTS.head*BONE,SLOTS.head*BONE+BONE),q=[...b.subarray(4,8)],d=l.at.map((v,k)=>v-p.at[k]-b[k]),out=spin(q,[0,0,1]),ahead=d[0]*out[0]+d[1]*out[1]+d[2]*out[2];assert.ok(ahead>.6&&Math.hypot(...d)<1.8,`${l.by}: ${ahead.toFixed(2)} m ahead, ${Math.hypot(...d).toFixed(2)} m off`)}
    const s=face(9,2e6);frames(90);const low=bags.at(-1).filter(l=>l.name==='eyes');assert.ok(low[0].power<full[0].power*.8,'less charge, less light');assert.ok(s.f.every(f=>f.charge<1e7))
    assert.equal(cubes.filter(c=>c[8]===coats.eyes.plate).length,0,'a mask of blocks over a face')
  }finally{C.view.draw=draw;C.view.cube=cube}
})
test('Oro\'s ring in the picture is his charge in the law',()=>{
  const s=face(40,1.2e7);frames(90);const p=C.view.flesh.list[1];assert.equal(p.kind,'oro');assert.ok(Math.abs(p.charge-s.f[1].charge/FULL)<.03,`${p.charge} shown, ${s.f[1].charge/FULL} held`);assert.ok(p.charge>.05&&p.charge<.95)
})
test('the law moves a body on every picture, and the pose you see is held',()=>{
  face(40);page.down('KeyD');frames(30);C.strike([[0,0,0],[.4,.5,.05],[1,.2,.12]]);let poses=0,moved=0,old=null,at=null
  for(let i=0;i<60;i++){frames(1);const b=[...C.people[0].rig.bones],x=[...C.people[0].at],p=C.people[0],rel=p.tip.map((v,k)=>v-p.at[k]);if(old&&rel.some((v,k)=>Math.abs(v-old[k])>1e-9))poses++;if(at&&x.some((v,k)=>v!==at[k]))moved++;old=rel;at=x;assert.ok(b.every(Number.isFinite))}
  page.up('KeyD');assert.ok(moved>=57,'moved in '+moved+' of 59 pictures');assert.ok(poses>=12&&poses<=40,'new poses '+poses)
})
test('a lost plate lies where its blocks are, and its blocks are not drawn a second time',()=>{
  const s=face(60);frames(20);const f=s.f[1],L=[];let id=0;for(let y=0;y<f.armour.Y&&L.length<400;y++)for(let z=0;z<f.armour.Z;z++)for(let x=0;x<f.armour.X;x++){const i=x+f.armour.X*(z+f.armour.Z*y);if(f.armour.cells[i])L.push([i,{x,y,z},f.armour.cells[i]])}
  let loose=0;const cube=C.view.cube;C.view.cube=(...c)=>{if(c[3]===.23)loose++;return cube.apply(C.view,c)} // a block of armour is .23 m wide, and nothing else is
  frames(1);loose=0;for(const [i,cell,c] of L){f.armour.cells[i]=0;f.chips.push({cell,id:c,x:[f.x[0]+(id++%7)*.1,f.x[1]-1,f.x[2]],v:[0,0,0],age:0,still:false})}
  try{frames(1)}finally{C.view.cube=cube}
  const held=f.chips.filter(c=>C.people[1].holds(c)).length;assert.ok(held>40,'blocks that belong to a plate: '+held);assert.ok(loose<=f.chips.length-held,`${loose} blocks drawn, ${f.chips.length} lost, ${held} in plates`)
})
test('hold Z and your light goes out into the world; let go, or look away, and it comes home',()=>{
  const s=face(40);page.down('KeyZ');frames(30);assert.equal(s.f[0].bear,true);assert.ok(s.f[0].shown>0,'the world feels more than you hold');page.up('KeyZ');frames(3);assert.equal(s.f[0].bear,false)
  page.down('KeyZ');frames(3);assert.equal(s.f[0].bear,true);page.world.dispatchEvent(new Event('blur'));frames(3);assert.equal(s.f[0].bear,false)
})
test('low over the floor your light raises dust, the picture is given the same column the law keeps, and the ear feels the pull',()=>{
  const s=face(12),bags=[],hums=[],draw=C.view.draw,hum=C.ears.hum;C.view.draw=q=>{bags.push(q);return draw.call(C.view,q)};C.ears.hum=q=>{hums.push(q);return hum.call(C.ears,q)}
  try{
    frames(120);const quiet=hums.at(-1);assert.ok(quiet.keep>.95,'quiet: '+quiet.keep);const floor=()=>s.f.forEach((f,i)=>{f.x=[i?6:-6,floorAt(i?6:-6)+2.2,0];f.p=[0,0,0];f.v=[0,0,0];f.charge=4e7})
    page.down('KeyZ');for(let i=0;i<240;i++){floor();frames(1)}
    const law=now().might().frame.bodies[0].dust,given=bags.at(-1).dust;assert.ok(law.tall>4&&law.foot>1&&law.thick>0,JSON.stringify(law));assert.ok(given.length>=1&&given.length<=2);assert.deepEqual(given[0],law);assert.ok(hums.at(-1).keep<quiet.keep-.02,`${quiet.keep} then ${hums.at(-1).keep}`);assert.ok(hums.at(-1).pitch<=1)
  }finally{page.up('KeyZ');C.view.draw=draw;C.ears.hum=hum}
  frames(1);
})
test('there is a button for it, for a hand with no keys',()=>{
  const s=face(40),b=page.doc.querySelectorAll('[data-do]').find(b=>b.dataset.do==='bear');assert.ok(b,'no Bear button');page.press(b);frames(4);assert.equal(s.f[0].bear,true);page.press(b,'pointerup');frames(4);assert.equal(s.f[0].bear,false)
})
test('a blow thrown while you bear is a hardened one, and a plain one is not',()=>{
  const s=face(14);page.down('ArrowLeft');page.up('ArrowLeft');frames(3);assert.ok(s.f[0].act,'a plain blow');assert.equal(s.f[0].fist,0);
  face(14);frames(40);face(14);page.down('KeyZ');frames(3);page.down('ArrowLeft');page.up('ArrowLeft');frames(3);assert.ok(s.f[0].fist>1e6,'packed '+s.f[0].fist);page.up('KeyZ')
})
test('a guard that breaks is seen, heard and told',()=>{
  const s=face(5),a=now(),step=a.step,sunders=()=>heard.includes('sunder');heard.length=0;a.step=u=>{const q=s.f[0].act;return step([u[0],{...still,guard:!!q&&(q.live||q.age>q.ready-.5)}])};let glows=0,plain=page.seen.airs
  for(let t=0;t<240&&!sunders();t++){s.f[1].charge=5e6;s.f[1].x=[2.5,90,0];if(!s.f[0].act){s.f[0].x=[-2.5,90,0];s.f[0].wait=0;s.f[0].charge=4e7;page.down('KeyZ');page.down('ArrowLeft');page.up('ArrowLeft')}plain=page.seen.airs;frames(1);glows=page.seen.airs}
  page.up('KeyZ');a.step=step;assert.ok(sunders(),'no guard broke');assert.ok(glows>plain+60,`${plain} lights before, ${glows} after`)
  assert.ok(wanted().some(([n])=>n==='sunder')&&Math.max(...voice('sunder',{energy:4e6}))>.1,'it has no voice');assert.match(tell({type:'sunder',by:0,to:1})?.say??'',/Aster.*Oro's guard/)
})
test('the page asks the law how strongly two clocks pull into step, and rivals are never pulled',()=>{
  const a=C.cities[C.here],was=a.tug,asked=[];a.tug=(i,j)=>{asked.push([i,j,was(i,j)]);return was(i,j)};frames(4);a.tug=was;assert.ok(asked.length>=8,`${asked.length}`);for(const q of asked)assert.deepEqual(q,[0,1,0])
})
test('at full strength the one you see stands before their own light and their own dark, not under them',()=>{
  const s=face(9),bag=[],glows=[],draw=C.view.draw,glow=C.view.glow;page.down('KeyG');for(let i=0;i<200;i++){s.f.forEach((f,j)=>{f.x=[(j?1:-1)*4.5,90,0];f.v=[0,0,0];f.p=[0,0,0]});s.f[0].charge=4e7;frames(1)}
  C.view.draw=q=>{bag.push(q);return draw.call(C.view,q)};C.view.glow=(a,b,w,...v)=>{if(w>5&&a.every((x,k)=>x===b[k]))glows.push([a,w]);return glow.call(C.view,a,b,w,...v)};frames(1);C.view.draw=draw;C.view.glow=glow;page.up('KeyG')
  const q=bag.at(-1),eye=q.eye.map((v,k)=>v-q.base[k]),me=C.people[0].at,far=p=>Math.hypot(...p.map((v,k)=>v-eye[k])),mine=glows.filter(([p])=>Math.hypot(...p.map((v,k)=>v-me[k]))<3)
  assert.ok(q.wells.some(w=>w.own),'they hold a well');assert.ok(mine.length>1);for(const [p,w] of mine)assert.ok(far(p)-far(me)>.8,`a glow ${w} wide at ${far(p)}, the body at ${far(me)}`)
})
test('they are the same two people in the sky, held as on the ground, and what they learned by flying goes along',()=>{
  const s=face(60);page.down('KeyD');page.down('ShiftLeft');frames(240);page.up('KeyD');page.up('ShiftLeft');const from=C.here,kept=now().might().record(0);assert.ok(kept.along.some(v=>v>0),'nothing learned')
  s.minds.fill(true);C.leave((from+1)%C.cities.length);let sky=0,poses=0,held=0,was=''
  for(let t=0;t<60*60&&C.here===from;t++){frames(1);if(!C.trip?.v)continue
    if(++sky===900)assert.deepEqual(C.view.flesh.list.map(p=>p.kind),['aster','oro'])
    if(sky>900&&held<60){const p=C.people[0],j=p.tip.map((v,k)=>(v-p.at[k]).toFixed(4)).join();if(p.clock.hold&&was)[held++,j!==was&&poses++];was=j}} // a body that was struck moves on every step, so only held pictures count
  assert.notEqual(C.here,from,'never landed');assert.equal(held,60);assert.ok(poses>8&&poses<45,`${poses} poses in a second of pictures`)
  const got=now().might().record(0);assert.ok(got.along.every((v,k)=>v>=kept.along[k]-1e-12)&&got.along.some(v=>v>0),JSON.stringify([kept,got]))
})
test('a friend wakes in Oro: every step they fly is still read by the world, his body is told the same thing, and he has his own mind back when they go',()=>{
  for(let i=0;i<60*120&&C.trip;i++)frames(1);assert.equal(C.trip,null) // the fight before this one may be on its way to another world
  const s=face(60),P=C.paths,step=P.step,oro=C.people[1],pose=oro.follow,read=[],told=[];s.minds[1]=C.foe;P.step=(k,u)=>{read.push(u);return step(k,u)};oro.follow=(a,i,u)=>{told.push(u);return pose.call(oro,a,i,u)}
  try{
    assert.ok(C.way.hear('pip','!join').woke);frames(2);read.length=told.length=0;const from=s.tick;for(let k=0;k<20;k++){assert.ok(C.desk.hear('pip',JSON.stringify({seat:'guest-1',tick:C.desk.tick,gather:true})).ok);frames(1)}
    assert.ok(s.tick>from+20);assert.equal(read.length,s.tick-from,'a step the world did not read');assert.ok(read.every(u=>u[1]),'the friend is not in it');assert.ok(read.at(-1)[1].gather);assert.deepEqual(told,read.map(u=>u[1]),'his body was told something else')
    assert.ok(C.way.hear('pip','!leave'));frames(3);assert.equal(read.at(-1)[1]??null,null);assert.equal(s.minds[1],C.foe)
  }finally{P.step=step;oro.follow=pose}
})
test('a grown body and its light stay inside the caps while two machines fight for a minute',()=>{
  now().s.minds.fill(true);page.seen.mostCubes=page.seen.mostAirs=0;frames(900,1/30);assert.ok(page.seen.mostCubes<=26000,'cubes '+page.seen.mostCubes);assert.ok(page.seen.mostAirs<=7000,'glows '+page.seen.mostAirs)
})
