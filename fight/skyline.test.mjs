import test from 'node:test'
import assert from 'node:assert/strict'
import {near,tend,person,state,homesLit,landmarks,model,frameOf,motion,skyline,crew,stand,budget,look as more,DAY,EYE,REACH} from './skyline.mjs'
import {worlds,heart} from './voyage.mjs'
import {city,X,Y,Z,CELL} from './city.mjs'
import {look} from './view.mjs'
import {strike,count} from './law.mjs'

const keys=['spark','lantern','bell'],seedOf=k=>worlds.find(w=>w.key===k).seed,built=Object.fromEntries(keys.map(k=>[k,near(k,seedOf(k))]))
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i])
const spot=(x,y,z)=>[Math.floor(x/CELL+X/2),Math.floor(y/CELL),Math.floor(z/CELL+Z/2)]

test('each world has its own breakable city, and it comes out the same every time',()=>{
  for(const k of keys)assert.ok(same(built[k].grid.cells,near(k,seedOf(k)).grid.cells),k)
  for(const [a,b] of [['spark','lantern'],['lantern','bell'],['bell','spark']]){const p=built[a].grid.cells,q=built[b].grid.cells;let both=0,either=0;for(let i=0;i<p.length;i++){const u=p[i]&7,v=q[i]&7;if(u||v){either++;if(u===v)both++}}assert.ok(both/either<.3,`${a} and ${b} share ${(both/either*100).toFixed()}%`)}
  assert.ok(!same(near('spark',5).grid.cells,built.spark.grid.cells),'another seed is another city')
})
test('it has the shape the arena and the view already use',()=>{
  for(const k of keys){const g=built[k].grid,n=count(g);assert.deepEqual([g.X,g.Y,g.Z,g.cell],[X,Y,Z,CELL]);assert.ok(n>60000&&n<150000,`${k} ${n}`)
    const ids=new Set(g.cells);ids.delete(0);for(const id of ids){assert.ok(look[id]??more[id],`${k} ${id} has a look`);assert.ok((id&7)>=1&&(id&7)<=6)}}
})
test('the middle is open water with room for two and a camera',()=>{
  for(const k of keys){const g=built[k].grid;for(let z=0;z<Z;z++)for(let x=0;x<X;x++)if((x-71.5)**2+(z-71.5)**2<20*20)for(let y=1;y<Y;y++)assert.equal(g.get(x,y,z),0,`${k} ${x},${y},${z}`)}
})
test('every block is held up by the ground',()=>{
  for(const k of keys){const g=built[k].grid,seen=new Uint8Array(g.cells.length),q=[];for(let z=0;z<Z;z++)for(let x=0;x<X;x++)if(g.get(x,0,z)){const i=g.at(x,0,z);seen[i]=1;q.push(x,0,z)}
    while(q.length){const z=q.pop(),y=q.pop(),x=q.pop();for(const [a,b,c] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const u=x+a,v=y+b,w=z+c;if(u<0||v<0||w<0||u>=X||v>=Y||w>=Z)continue;const i=g.at(u,v,w);if(g.cells[i]&&!seen[i]){seen[i]=1;q.push(u,v,w)}}}
    let loose=0;for(let i=0;i<g.cells.length;i++)if(g.cells[i]&&!seen[i])loose++;assert.equal(loose,0,k)}
})
test('the blocks near you are real: a blow takes them out by the same law',()=>{
  for(const k of keys){const g=near(k,seedOf(k)).grid,before=count(g);let hit=null;for(let x=X/2;x<X&&!hit;x++)for(let z=0;z<Z&&!hit;z++)if(g.get(x,12,z))hit=[x,12,z]
    const broke=strike({...g,get:(x,y,z)=>g.get(x,y,z)&7},{x:hit[0],y:hit[1],z:hit[2],energy:4e7});assert.ok(broke.length>3,`${k} ${broke.length}`);for(const b of broke)g.set(b.x,b.y,b.z,0);assert.equal(count(g),before-broke.length)}
})
test('every landmark owns a street: from the middle, at eye height, nothing near stands in front of it',()=>{
  for(const k of keys){const w=worlds.find(w=>w.key===k),g=built[k].grid;assert.ok(landmarks[k].length>=4)
    for(const m of landmarks[k]){const d=m.far,sunk=w.R-Math.sqrt(w.R*w.R-d*d);
      for(const v of [.55,.75,.95]){const to=[m.toward[0]*d,m.tall*v-sunk,m.toward[1]*d],l=Math.hypot(to[0],to[1]-EYE,to[2]);for(let s=2;s<200;s+=.5){const [x,y,z]=spot(to[0]/l*s,EYE+(to[1]-EYE)/l*s,to[2]/l*s);if(x<0||z<0||x>=X||z>=Z||y>=Y)break;assert.equal(g.get(x,y,z),0,`${k} ${m.key} at ${v}: a block at ${s} m`)}}}}
})
test('someone lives behind every window, and it is lit only while they are home and awake',()=>{
  for(const k of keys){const b=near(k,seedOf(k)),g=b.grid;assert.ok(b.homes.length>150,`${k} ${b.homes.length} homes`)
    for(const t of [0,DAY*.21,DAY*.5,DAY*.83]){tend(g,b.homes,t);let lit=0;for(const h of b.homes){const on=state(h.who,t)==='home';lit+=on;for(const i of h.cells)assert.equal(g.cells[i],on?h.on:h.off)}
      assert.ok(lit/b.homes.length>.2&&lit/b.homes.length<.6,`${k} ${(lit/b.homes.length*100).toFixed()}% lit`);assert.equal(homesLit(b.homes,t),lit)}}
})
test('a window with nobody up is a dark window, not a piece of wall',()=>{
  const all={...look,...more};for(const k of keys)for(const h of built[k].homes){const on=all[h.on],off=all[h.off];assert.ok([1,3].includes(off[7]),`${k} ${h.off} has no panes`);assert.ok(on[4]+on[5]+on[6]>1.5&&off[4]+off[5]+off[6]<.3)}
})
test('a window changes its paint and never its material, a broken one stays broken, and each change is named once',()=>{
  const b=near('lantern',9),g=b.grid,gone=b.homes[0].cells[0];tend(g,b.homes,0);g.cells[gone]=0;const was=g.cells.slice(),told=[];tend(g,b.homes,DAY*.4,i=>told.push(i));let n=0
  for(let i=0;i<was.length;i++){assert.equal(was[i]&7,g.cells[i]&7);if(was[i]!==g.cells[i])n++}
  assert.ok(n>20);assert.equal(told.length,n);assert.equal(new Set(told).size,n);assert.equal(g.cells[gone],0)
  assert.equal(tend(g,b.homes,DAY*.4),0,'nothing left to do')
  let most=0;for(let t=0;t<DAY;t++){let c=0;for(const h of b.homes)if((state(h.who,t)==='home')!==(state(h.who,t+1)==='home'))c++;most=Math.max(most,c)}assert.ok(most<=32,`${most} homes change in one second`) // the view can redraw 360 chunks a second
})
test('a person is somewhere every moment, and a day comes round again',()=>{
  for(let i=0;i<60;i++){const p=person(3,i),n={home:0,out:0,asleep:0};for(let t=0;t<DAY;t+=2)n[state(p,t)]++;assert.ok(n.home>0&&n.out>0&&n.asleep>0);for(const t of [1,77,300])assert.equal(state(p,t),state(p,t+DAY))}
})

// --- landmarks
const mask=(cubes,box,N=36)=>{const m=new Uint8Array(N*N),[u0,u1,v0,v1]=box;for(const c of cubes){const a=c.s/2;for(let j=Math.max(0,Math.floor((c.v-a-v0)/(v1-v0)*N+.5));j<Math.min(N,(c.v+a-v0)/(v1-v0)*N+.5);j++)for(let i=Math.max(0,Math.floor((c.u-a-u0)/(u1-u0)*N+.5));i<Math.min(N,(c.u+a-u0)/(u1-u0)*N+.5);i++)m[j*N+i]=1}return m}
const boxOf=c=>[Math.min(...c.map(c=>c.u-c.s/2)),Math.max(...c.map(c=>c.u+c.s/2)),0,Math.max(...c.map(c=>c.v+c.s/2))]
const alike=(a,b)=>{let n=0,o=0;for(let i=0;i<a.length;i++){n+=a[i]&b[i];o+=a[i]|b[i]}return n/o}
test('you can tell every landmark from its outline alone, and none is just another tower',()=>{
  for(const k of keys){const m=landmarks[k].map((_,i)=>{const c=model(k,i,0);return mask(c,boxOf(c))}),tower=new Uint8Array(36*36).fill(1)
    for(let i=0;i<m.length;i++){assert.ok(alike(m[i],tower)<.72,`${k} ${landmarks[k][i].key} is ${alike(m[i],tower).toFixed(2)} a plain tower`);for(let j=0;j<i;j++)assert.ok(alike(m[i],m[j])<.66,`${k} ${landmarks[k][i].key} and ${landmarks[k][j].key} ${alike(m[i],m[j]).toFixed(2)}`)}}
})
test('a landmark keeps its outline when it is drawn with fewer, larger cubes',()=>{
  for(const k of keys)landmarks[k].forEach((l,i)=>{const a=model(k,i,0),b=model(k,i,1),c=model(k,i,2),box=boxOf(a),A=mask(a,box,24);assert.ok(alike(A,mask(b,box,24))>.78,`${l.key} one step: ${alike(A,mask(b,box,24)).toFixed(2)}`);assert.ok(alike(A,mask(c,box,24))>.6,`${l.key} two steps: ${alike(A,mask(c,box,24)).toFixed(2)}`);assert.ok(b.length<a.length*.55&&c.length<b.length*.5,`${l.key} ${a.length} ${b.length} ${c.length}`)})
})
test('its height is the height on the list, and its top is well above the horizon from a boat',()=>{
  for(const k of keys){const R=worlds.find(w=>w.key===k).R;landmarks[k].forEach((l,i)=>{const top=Math.max(...model(k,i,0).map(c=>c.v+c.s/2));assert.ok(Math.abs(top-l.tall)<=9,`${l.key} ${top}`);const sunk=R-Math.sqrt(R*R-l.far*l.far);assert.ok((l.tall-sunk-EYE)/l.far>.24,`${l.key} rises ${((l.tall-sunk-EYE)/l.far).toFixed(2)}`)})}
})
test('in every world one landmark holds the star in its opening',()=>{
  for(const k of keys){const w=worlds.find(w=>w.key===k),h=heart.at.map((v,j)=>v-w.top[j]),f=frameOf(k,0),l=Math.hypot(h[0],h[1]-EYE,h[2]),d=[h[0]/l,(h[1]-EYE)/l,h[2]/l],o=[0,EYE,0]
    const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],t=dot(f.foot.map((v,j)=>v-o[j]),f.front)/dot(d,f.front),p=o.map((v,j)=>v+d[j]*t-f.foot[j]),u=dot(p,f.right),v=dot(p,f.up),c=model(k,0,0)
    for(const q of c)assert.ok(Math.hypot(q.u-u,q.v-v)>18,`${k}: a block in front of the star at ${q.u},${q.v}`)
    const at=side=>c.some(q=>Math.abs(q.v-v)<12&&(q.u-u)*side>18&&(q.u-u)*side<140);assert.ok(at(1)&&at(-1),`${k}: open at ${u.toFixed()},${v.toFixed()}`)}
})
test('a landmark costs what it should',()=>{for(const k of keys){const n=landmarks[k].map((_,i)=>model(k,i,0).length);assert.ok(Math.max(...n)<1900,`${k} ${n}`);assert.ok(n.reduce((a,b)=>a+b)<5600,`${k} ${n}`)}})
test('what moves on a landmark moves by its own law',()=>{
  // The tide turns the wheel at the speed of the tide. The great bell is a pendulum: two pi root length over gravity.
  const w=motion('spark',1,0),w2=motion('spark',1,10);assert.ok(Math.abs(w2-w)*84/10>2&&Math.abs(w2-w)*84/10<8,'metres a second at the rim')
  const g=9.80665*worlds[2].gravity,L=74,T=2*Math.PI*Math.sqrt(L/g),a=t=>motion('bell',1,t);let far=0;for(let t=0;t<60;t+=.5){assert.ok(Math.abs(a(t)-a(t+T))<.004);far=Math.max(far,Math.abs(a(t)))}assert.ok(far>.03&&far<.14)
  assert.equal(motion('lantern',2,5),0);assert.equal(motion('spark',1,50,true),motion('spark',1,0,true),'calm holds it still')
})
test('the new paints do not take a number that is already taken',()=>{for(const [id,v] of Object.entries(more)){assert.ok(!look[id],`${id}`);assert.ok(+id>0&&+id<64&&v.length===8&&v.every(Number.isFinite))}for(const k of keys)landmarks[k].forEach((l,i)=>{for(const c of model(k,i,0))assert.ok(look[c.id]||more[c.id],`${l.key} ${c.id}`)})})

// --- the town beyond, and the people in the streets
const pen=()=>{const v={c:[],g:[],cube(...a){v.c.push(a)},glow(...a){v.g.push([...a[0],...a[1],...a.slice(2)])}};return v}
const skies=Object.fromEntries(keys.map(k=>{const s=skyline(built[k]);s.work(1e9);return [k,s]})),phones=Object.fromEntries(keys.map(k=>{const s=skyline(built[k],{phone:true});s.work(1e9);return [k,s]}))
const ahead=(yaw,tilt)=>[Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),-Math.cos(yaw)*Math.cos(tilt)],WIDE=1.13
const eyes=[[0,4,0],[17,70,0],[-120,30,90],[60,150,-96],[205,120,0],[-140,185,-150],[0,900,400],[-1500,3600,3400],[2600,1400,-2600],[0,9000,9000]]
const draw=(s,o)=>{const v=pen(),n=s.draw(v,o);return {...v,n}}
test('from the street, the roofs and orbit, whichever way you look, it stays inside its budget',()=>{
  for(const [set,b] of [[skies,budget.desktop],[phones,budget.phone]])for(const k of keys){let most=0,lights=0;for(const eye of eyes)for(let i=0;i<12;i++)for(const tilt of [-.7,-.1,.3]){const d=draw(set[k],{eye,f:ahead(i*Math.PI/6,tilt),wide:WIDE,time:60});assert.ok(d.c.length<=b.cubes&&d.g.length<=b.glows,`${k} at ${eye}: ${d.c.length} cubes ${d.g.length} glows`);assert.deepEqual([d.n.cubes,d.n.glows],[d.c.length,d.g.length]);most=Math.max(most,d.c.length);lights=Math.max(lights,d.g.length)}
    assert.ok(most>b.cubes*.3&&lights>b.glows*.2,`${k} hardly there: ${most} ${lights}`);assert.ok(most<b.cubes,`${k} was cut off at its limit instead of drawn coarser`)}
  assert.ok(budget.desktop.cubes<=10000&&budget.phone.cubes<=budget.desktop.cubes/2,'the view holds 26,000 for everyone')
})
test('nothing you could fly into is only a picture: what cannot break stands past where anyone can go',()=>{
  for(const k of keys)for(const eye of eyes.slice(0,6))for(const c of draw(skies[k],{eye,time:33}).c){const r=Math.hypot(c[0],c[2]);if(c[3]>2)assert.ok(r-c[3]*.87>REACH-12,`${k}: a ${c[3].toFixed()} m cube at ${r.toFixed()} m`)}
})
test('detail is spent by how large it looks: far cubes are larger, and look about the same size',()=>{
  for(const k of keys){const near=[],far=[] // the far ones from higher up, because the world is round and hides them from a roof
    for(const eye of [[0,120,0],[0,900,0]])for(const c of draw(skies[k],{eye,time:0}).c){const d=Math.hypot(c[0]-eye[0],c[1]-eye[1],c[2]-eye[2]);if(eye[1]<200&&d>300&&d<600)near.push([c[3],c[3]/d]);if(eye[1]>200&&d>1500&&d<3200)far.push([c[3],c[3]/d])}
    const mid=(l,i)=>l.map(x=>x[i]).sort((a,b)=>a-b)[l.length>>1];assert.ok(near.length>300&&far.length>200,`${k} ${near.length} ${far.length}`);assert.ok(mid(far,0)>mid(near,0)*1.8,`${k} ${mid(near,0)} ${mid(far,0)}`);const q=mid(far,1)/mid(near,1);assert.ok(q>.35&&q<2.2,`${k} ${q}`)}
})
test('turning your head changes nothing: how fine the town is drawn depends on where you stand',()=>{
  for(const set of [skies,phones])for(const k of keys)for(const eye of eyes){const all=new Set(draw(set[k],{eye,time:60}).c.map(String)),sharp=new Set();for(let i=0;i<8;i++){const d=draw(set[k],{eye,f:ahead(i*Math.PI/4,-.1),wide:.85,time:60});sharp.add(d.n.sharp);if(d.n.cubes<4000&&all.size<4400)for(const c of d.c)assert.ok(all.has(String(c)),`${k} a cube only seen from one side`)}assert.equal(sharp.size,1,`${k} at ${eye}: ${[...sharp]}`)}
  const s=skies.spark;let was=draw(s,{eye:[-120,40,0],time:0}).n.sharp;for(let x=-120;x<=120;x+=2){const now=draw(s,{eye:[x,40,0],time:0}).n.sharp;assert.ok(Math.abs(now-was)<was*.03,'and it changes slowly as you fly');was=now}
})
test('each town has its own plan, so you know it from orbit: rays, a chain of islands, rings',()=>{
  const lots=k=>skies[k].lots.filter(l=>Math.hypot(l.x,l.z)>800),bins=(l,f,n)=>{const h=new Array(n).fill(0);for(const x of l)h[Math.min(n-1,Math.floor(f(x)*n))]++;return h.sort((a,b)=>b-a).slice(0,n>>2).reduce((a,b)=>a+b)/l.length}
  const turn=l=>(Math.atan2(l.z,l.x)/Math.PI+1)/2,out=l=>Math.min(.999,(Math.hypot(l.x,l.z)-800)/2400)
  assert.ok(bins(lots('spark'),turn,64)>.7,`rays ${bins(lots('spark'),turn,64)}`);assert.ok(bins(lots('bell'),out,48)>.7,`rings ${bins(lots('bell'),out,48)}`);assert.ok(bins(lots('bell'),turn,64)<.55);assert.ok(bins(lots('spark'),out,48)<.55)
  const l=lots('lantern'),near=l.filter(a=>l.filter(b=>Math.hypot(a.x-b.x,a.z-b.z)<130).length>=4).length/l.length;assert.ok(near>.7,`islands ${near}`)
})
test('no house stands in a landmark\'s street, or hides it from the middle',()=>{
  for(const k of keys)for(const m of landmarks[k])for(const l of skies[k].lots){const [a,c]=m.toward,s=l.x*a+l.z*c,o=Math.abs(l.x*c-l.z*a);if(s<=0||s>m.far)continue;assert.ok(o>m.open*CELL+l.w*.6,`${k} ${m.key}`);if(o<110)assert.ok(l.h/s<m.tall/m.far*.6,`${k} ${m.key}: a house of ${l.h.toFixed()} m at ${s.toFixed()}`)}
})
test('the same moment is the same picture, whatever was drawn before it',()=>{
  for(const k of keys){const o={eye:[30,60,20],f:ahead(1,0),wide:WIDE,time:91.5},a=draw(skies[k],o);draw(skies[k],{...o,time:400});const fresh=skyline(near(k,seedOf(k)));fresh.work(1e9);assert.deepEqual(draw(skies[k],o).c,a.c);assert.deepEqual(draw(fresh,o).c,a.c);assert.deepEqual(draw(fresh,o).g,a.g)}
})
test('a machine whose sine is a hair off still builds and draws the same town',async()=>{
  const names=['sin','cos','tan','atan','atan2','pow','exp','log','hypot','acos','asin','cbrt'],real=Object.fromEntries(names.map(n=>[n,Math[n]])),rand=Math.random
  const o={eye:[12,40,-9],time:77,f:ahead(2,0),wide:WIDE},want=draw(skies.bell,o)
  let other;try{for(const n of names)Math[n]=(...a)=>real[n](...a)+1e-7;Math.random=()=>{throw new Error('random')};other=await import('./skyline.mjs?another-machine');const n=other.near('bell',seedOf('bell')),s=other.skyline(n);s.work(1e9);const v=pen();s.draw(v,o);assert.ok(same(n.grid.cells,built.bell.grid.cells));assert.deepEqual(v.c,want.c);assert.deepEqual(v.g,want.g)}finally{for(const n of names)Math[n]=real[n];Math.random=rand}
})
test('the town comes in nearest first, a little at a time, and can be drawn before it is all there',()=>{
  const s=skyline(built.lantern),o={eye:[0,100,0],time:5};assert.ok(s.left>300);const none=draw(s,o);assert.ok(none.c.every(c=>c[3]<=2),'only the street life');let last=s.left,n=none.c.length
  for(let i=0;i<6;i++){s.work(40);assert.equal(s.left,Math.max(0,last-40));last=s.left;const m=draw(s,o).c.length;assert.ok(m>=n);n=m}
  const far=s.lots.map(l=>Math.hypot(l.x,l.z)),ready=s.lots.map(l=>l.ready),a=Math.max(...far.filter((_,i)=>ready[i])),b=Math.min(...far.filter((_,i)=>!ready[i]));assert.ok(a<=b);s.work(1e9);assert.equal(s.left,0);assert.equal(s.work(5),0)
})
test('every job on the street is staffed at every hour, by someone whose own window is dark',()=>{
  for(const k of keys){const b=built[k];assert.ok(b.jobs.length>=12,`${k} ${b.jobs.length} jobs`);assert.ok(new Set(b.jobs.map(j=>j.kind)).size>=4);const spots=b.jobs.flatMap(j=>j.crew);assert.ok(spots.length>=24)
    const own=new Set(spots.flat());assert.equal(own.size,spots.length*2,'nobody has two jobs');let changed=0
    for(let t=3;t<DAY;t+=17){const on=crew(b,t);assert.equal(on.length,spots.length);for(const [i,h] of on.entries()){assert.equal(state(b.homes[h].who,t),'out');const other=spots[i].find(x=>x!==h);assert.notEqual(state(b.homes[other].who,t),'out')}if(on.some((h,i)=>h!==crew(b,t+17)[i]))changed++}assert.ok(changed>5,'the shifts change')}
})
test('people stand on something. When the quay breaks they are gone, and when a fight comes close they get inside',()=>{
  for(const k of keys){const b=near(k,seedOf(k)),s=skyline(b),o={eye:[0,20,0],time:40,grid:b.grid},life=d=>d.c.filter(c=>c[3]<1.2).length,all=life(draw(s,o));assert.ok(all>120,`${k} ${all}`)
    const j=b.jobs.find(j=>j.kind==='haul'),with_=draw(s,{...o,bodies:[j.at]});assert.ok(life(with_)<all-8,`${k} ${life(with_)} of ${all}`)
    for(let z=0;z<Z;z++)for(let x=0;x<X;x++)b.grid.set(x,0,z,0);assert.ok(life(draw(s,o))<all*.25,`${k} ${life(draw(s,o))} left of ${all}`)}
})
test('the work goes on: carriers walk at a walking pace, and a hung load sways with its rope and the pull of its world',()=>{
  for(const k of keys){const s=skyline(built[k]),at=t=>s.hands(t),a=at(10),b=at(10.5);assert.ok(a.length>=24);let moved=0;for(let i=0;i<a.length;i++){const v=Math.hypot(...a[i].at.map((x,j)=>x-b[i].at[j]))/.5;assert.ok(v<2.2,`${k} ${v} m/s`);if(v>.6)moved++}assert.ok(moved>=6,`${k} ${moved} walking`)}
  const period=k=>{const s=skyline(built[k]),x=t=>s.loads(t)[0].lean;let was=x(0),cross=[];for(let t=.01;t<60;t+=.01){const v=x(t);if(was<0&&v>=0)cross.push(t);was=v}return (cross.at(-1)-cross[0])/(cross.length-1)}
  for(const k of keys){const g=9.80665*worlds.find(w=>w.key===k).gravity,L=skyline(built[k]).loads(0)[0].rope;assert.ok(Math.abs(period(k)-2*Math.PI*Math.sqrt(L/g))<.08,`${k} ${period(k)}`)}
})
test('no light on the street or the skyline flashes more than three times a second, and calm holds still',()=>{
  for(const k of keys){const s=skyline(built[k]);s.work(1e9);const o={eye:[0,12,0]},N=240,bright=[];for(let i=0;i<N;i++)bright.push(draw(s,{...o,time:20+i/60}).g.map(g=>g[8]+g[9]+g[10]));const n=Math.min(...bright.map(b=>b.length));for(let j=0;j<n;j++){let ups=0,up=false,lo=1e9,hi=0;for(let i=0;i<N;i++){const v=bright[i][j];if(up){hi=Math.max(hi,v);if(v<hi*.8){up=false;lo=v}}else{lo=Math.min(lo,v);if(v>lo*1.25+.05){up=true;hi=v;ups++}}}assert.ok(ups<=12,`${k} light ${j}: ${ups} in four seconds`)}
    const c=skyline(built[k],{calm:true});c.work(1e9);const tally=t=>{const m=new Map();for(const g of draw(c,{...o,time:t}).g)m.set(g[8],(m.get(g[8])??0)+1);return m},p=tally(20),q=tally(21);let moved=0;for(const b of new Set([...p.keys(),...q.keys()]))moved+=Math.abs((p.get(b)??0)-(q.get(b)??0));assert.ok(moved<=4,`${k} ${moved} lights changed, more than a few boats over the horizon`)}
})
test('far traffic is a blob of colour: it keeps its size in the eye, and moves at the speed of a boat',()=>{
  for(const k of keys){const s=skies[k],a=s.traffic(50),b=s.traffic(51);assert.ok(a.length>=80);let n=0;for(let i=0;i<a.length;i++){const v=Math.hypot(...a[i].map((x,j)=>x-b[i][j]));if(v<30){assert.ok(v>3&&v<22,`${k} ${v} m/s`);n++}}assert.ok(n>a.length*.95);for(const p of a)assert.ok(Math.hypot(p[0],p[2])>REACH)}
})
test('a car that comes to the end of its road and starts again leaves no streak behind it, going out or coming in',()=>{
  const s=skies.spark,laps={out:0,in:0};for(let n=0;n<1200&&(laps.out<5||laps.in<5);n++){const t=n/10,a=s.traffic(t),b=s.traffic(t+.1),turned=a.map((p,i)=>i).filter(i=>Math.hypot(...a[i].map((x,j)=>x-b[i][j]))>1000);if(!turned.length)continue
    const eye=[0,300,0],strokes=draw(s,{eye,time:t}).g.filter(g=>g[7]===2&&g[11]===.86);for(const i of turned)if(strokes.some(g=>g[0]===a[i][0]&&g[2]===a[i][2]))laps[Math.hypot(a[i][0],a[i][2])>Math.hypot(b[i][0],b[i][2])?'out':'in']++ // a boat at the far end is past the curve of the world, a car in the air is not
    // Nothing out there goes faster than 22 m/s, and a stroke is one and a half times a tenth of a second long, in its own widths.
    for(const g of strokes){const long=Math.hypot(g[3]-g[0],g[4]-g[1],g[5]-g[2]);assert.ok(long<=g[6]*22*.1*1.5,`a stroke of ${long.toFixed()} m at ${t} s, ${g[6].toFixed(1)} m wide`)}}
  assert.ok(laps.out>=5&&laps.in>=5,JSON.stringify(laps))
})
test('up close a person has a head, a body, two arms and two legs, and stands about as tall as a person',()=>{
  for(const k of keys){const s=skies[k],list=s.hands(40);let n=0;for(const h of list){const c=draw(s,{eye:[h.at[0]+4,h.at[1]+2,h.at[2]+3],time:40}).c.filter(c=>c[3]<.7&&Math.hypot(c[0]-h.at[0],c[2]-h.at[2])<.62&&c[1]<h.at[1]+2.4),top=Math.max(...c.map(c=>c[1]+c[3]/2))-h.at[1],foot=Math.min(...c.map(c=>c[1]-c[3]/2))-h.at[1];if(!c.length)continue;n++;assert.ok(c.length>=11,`${k} ${h.kind} ${c.length} parts`);assert.ok(top>1.7&&top<2.3,`${k} ${top}`);assert.ok(Math.abs(foot)<.12,`${k} feet at ${foot}`)}assert.ok(n>=list.length*.8,`${k} ${n} of ${list.length} there`)}
})
test('someone standing still has daylight between their boots',()=>{
  const s=skies.spark,h=s.hands(40).find(h=>!h.step&&h.kind==='lift'),c=draw(s,{eye:[h.at[0]+4,h.at[1]+2,h.at[2]+3],time:40}).c.filter(c=>Math.hypot(c[0]-h.at[0],c[2]-h.at[2])<.4&&c[1]<h.at[1]+.3&&c[1]>h.at[1]);assert.equal(c.length,2);assert.ok(Math.hypot(c[0][0]-c[1][0],c[0][2]-c[1][2])>c[0][3]+.05)
})
test('the whole of each world has one fingerprint, so another machine can prove it built the same place',()=>{
  // FNV-1a over every block, every far cube and every landmark, to a thousandth of a metre.
  const print=k=>{let h=0x811c9dc5;const eat=n=>{h=Math.imul(h^(n&255),16777619);h=Math.imul(h^(n>>8&255),16777619);h=Math.imul(h^(n>>16&255),16777619)>>>0};for(const c of built[k].grid.cells)eat(c)
    for(const L of skies[k].lots)for(const b of L.bake){for(const p of b.pos)eat(Math.round(p*1000));for(const i of b.on)eat(i);for(const i of b.off)eat(i)}
    for(let i=0;i<4;i++)for(const n of [0,1,2,3])for(const c of model(k,i,n)){eat(Math.round(c.u*1000));eat(Math.round(c.v*1000));eat(Math.round(c.z*1000));eat(c.id)}
    return h.toString(16)}
  assert.deepEqual(Object.fromEntries(keys.map(k=>[k,print(k)])),{spark:'79800f7b',lantern:'575a0cb9',bell:'18579d53'})
})
test('far traffic is paint, so it shows in daylight, and every dab looks the same size',()=>{
  for(const k of keys){const eye=[0,900,0],d=draw(skies[k],{eye,time:50}).g.filter(g=>g[7]===2&&g[11]>=.6);assert.ok(d.length>=60,`${k} ${d.length}`);const w=d.map(g=>g[6]/Math.hypot(g[0]-eye[0],g[1]-eye[1],g[2]-eye[2])).sort((a,b)=>a-b);assert.ok(w.at(-1)/w[0]<1.6,`${k} ${w[0]} ${w.at(-1)}`)}
})
test('nothing looks blocky from orbit, and no far tower has gaps in it',()=>{ // six dots of a 720 line picture, 58 degrees tall
  for(const k of keys){const eye=[-1500,3600,3400];for(const c of draw(skies[k],{eye,time:0}).c){const q=c[3]/Math.hypot(c[0]-eye[0],c[1]-eye[1],c[2]-eye[2]);assert.ok(q<6/650,`${k} a ${c[3].toFixed()} m cube, ${q.toFixed(4)} across`)}
    const R=worlds.find(w=>w.key===k).R;for(const L of skies[k].lots)for(const n of [0,1]){const b=L.bake[n],l=[];for(let i=n;i<b.n;i++){const [x,y,z,s]=b.pos.slice(i*4,i*4+4);l.push([Math.hypot(x,y+R,z)-R,s])}l.sort((a,b)=>a[0]-b[0]);assert.ok(l[0][0]-l[0][1]/2<3);for(let i=1;i<l.length;i++)assert.ok(l[i][0]-l[i-1][0]<=(l[i][1]+l[i-1][1])/2+.05,`${k} a gap at ${l[i][0].toFixed()} m`)}}
})
test('the rings of Bell Deep have neighbourhoods behind them, not teeth like a gear',()=>{
  for(const R of [1240,1700,2250]){const a=skies.bell.lots.map(l=>[Math.hypot(l.x,l.z),Math.atan2(l.z,l.x)]).filter(l=>l[0]>R+20&&l[0]<R+140).map(l=>l[1]).sort((a,b)=>a-b),gaps=a.slice(1).map((v,i)=>v-a[i]).sort((a,b)=>a-b),mid=gaps[gaps.length>>1];assert.ok(a.length>30,`${R} ${a.length}`)
    const alike=gaps.filter(g=>Math.abs(g-mid)<mid*.08).length/gaps.length;assert.ok(alike<.7,`ring ${R}: ${(alike*100).toFixed()} in 100 gaps are the same`);assert.ok(gaps.at(-1)>mid*5,`ring ${R} has no quiet stretch`)}
})
test('it refuses what it cannot use',()=>{
  for(const bad of ['__proto__','constructor','',null,'mars'])assert.throws(()=>near(bad,1));for(const bad of [NaN,Infinity,'4'])assert.throws(()=>near('spark',bad));for(const bad of [null,{},{key:'__proto__'},{key:'spark'}])assert.throws(()=>skyline(bad))
  const s=skies.spark,v=pen();for(const o of [{eye:[NaN,0,0]},{eye:[1,2]},{eye:[0,0,1e12]},{eye:[0,4,0],time:Infinity},{eye:[0,4,0],f:[0,NaN,1]},{eye:[0,4,0],wide:NaN},{eye:[0,4,0],bodies:new Array(100).fill([0,0,0])},{eye:[0,4,0],bodies:[[0,NaN,0]]}])assert.throws(()=>s.draw(v,o),JSON.stringify(o));assert.equal(v.c.length+v.g.length,0)
  assert.throws(()=>s.work(NaN));assert.throws(()=>model('spark',9));assert.throws(()=>model('spark',0,1.5));assert.throws(()=>stand('spark','moon'))
})
