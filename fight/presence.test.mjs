import test from 'node:test'
import assert from 'node:assert/strict'
import {held,ground,dip,bearing,shows,rise,LEGS,SLOWEST,column,turned,ears,harden,pressure,guardOf,breaks,bites,glassed,flier,wing,practise,topSpeed,presence,listener} from './presence.mjs'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {presence as behind,INTAKE} from './charge.mjs'
import {WEIGHT,feel,pull,depth,bend,clockAt,EPS,caps} from './aura.mjs'
import {FULL,MASS,REACH,BOOST,price} from './arena.mjs'
import {C,AIR,laws} from './clash.mjs'
import {materials,materialOf} from './law.mjs'
const near=(a,b,e=1e-6,why='')=>assert.ok(Math.abs(a-b)<=e*Math.max(1e-12,Math.abs(a),Math.abs(b)),`${why} ${a} and ${b}`)
const stone=materials.stone.id,cedar=materials.cedar.id,steel=materials.steel.id,PI=Math.PI

test('the number is the joules held, and joules have weight',()=>{
  assert.equal(held(0),0);near(held(FULL),FULL/(C*C));near(held(FULL),27.78,1e-3)
  for(const door of [.3,1])near(held(8e6,door),behind(8e6,door)/(C*C))
  assert.ok(held(FULL,1)>40*MASS,'with the door open the ground carries what stands behind it')
})
// The true answer, worked out the long way: a plate on water, one ripple size at a time (Hertz, 1884).
const J0=x=>{let s=0;for(let i=0;i<48;i++)s+=Math.cos(x*Math.sin(PI*(i+.5)/48));return s/48}
const truth=(volume,l,h,r)=>{let s=0;const n=1200,d=16/l/n;for(let i=0;i<n;i++){const k=(i+.5)*d;s+=J0(k*r)*Math.exp(-k*h)*k/(1+(l*k)**4)*d}return volume*s/(2*PI)}
const stiff=m=>Math.sqrt(Math.sqrt(m.young*.02**3/(12*(1-.25**2))/(1000*WEIGHT)))
test('the ground bows as a thin floor on water does, for wood, stone and steel',()=>{
  for(const mat of [cedar,stone,steel])for(const high of [1.45,2.2,4,9]){
    const load=2000,q=ground({load,high,mat}),l=stiff(materialOf(mat)),volume=load/(1000*WEIGHT),mid=truth(volume,l,high,0)
    near(dip(q,0),mid,.035,`middle, ${mat} at ${high}`)
    for(const r of [1,2,4,8])assert.ok(Math.abs(dip(q,r)-truth(volume,l,high,r))<.18*mid,`side ${r}, ${mat} at ${high}`) // one short line for the shader: the shoulders come out up to 17% of the depth too shallow
  }
})
test('whatever the floor is made of, the hollow holds exactly the weight of water that the load weighs',()=>{
  for(const mat of [0,cedar,stone])for(const load of [900,4e4,3e5]){const q=ground({load,high:2,mat});let v=0;for(let r=.01;r<4000;r*=1.01)v+=dip(q,r*1.005)*2*PI*(r*1.005)*(r*.01);near(v*1000*WEIGHT,load,.01)}
})
test('stone cracks under a load that wood only bends to, and a cracked floor bows further',()=>{
  const at=(load,mat)=>ground({load,high:2,mat});let lastDeep=0
  assert.equal(at(MASS*WEIGHT,stone).crack,0,'standing still breaks nothing')
  assert.ok(at(MASS*760,stone).crack>0,'a launch at full push does');assert.equal(at(MASS*WEIGHT*3,cedar).crack,0);assert.equal(at(3e5,0).crack,0,'the sea has nothing to crack')
  for(let w=100;w<4e6;w*=1.05){const q=at(w,stone);assert.ok(q.deep>lastDeep);lastDeep=q.deep;assert.ok(q.crack>=0&&q.crack<=1)}
  assert.ok(lastDeep<2,'the floor never comes up to meet the body, and never leaves the world')
})
test('the work stored in the hollow is the load times the depth, added up over the floor',()=>{
  for(const [load,high,mat] of [[7e3,1.45,stone],[2.5e5,2.4,cedar],[4e4,3,0]]){const q=ground({load,high,mat});let e=0
    for(let r=.002;r<900;r*=1.004){const m=r*1.002,p=load*high/(2*PI*(high*high+m*m)**1.5);e+=.5*p*dip(q,m)*2*PI*m*(r*.004)}
    near(q.work,e,.01)}
})
test('you can read how strong someone is from the floor, and from far up you cannot',()=>{
  const under=(charge,door,high)=>ground({load:(MASS+held(charge,door))*WEIGHT,high,mat:stone}).deep
  assert.ok(under(6e6,1,2)>2*under(6e6,0,2));assert.ok(under(FULL,1,2)>.3,'a full charge with the door open: '+under(FULL,1,2));assert.ok(under(FULL,1,70)<.004)
})

const one=(charge,more={})=>feel({x:[0,2.2,0],charge,rate:0,mass:MASS,...more},{floor:{y:0,mat:stone}}),hyp=Math.hypot

test('bearing puts a two-hundredth of your light outside your skin, and it pulls as hard as the same joules in the well',()=>{
  near(bearing(FULL),FULL/200);assert.equal(bearing(0),0)
  const f=one(shows(FULL,0,bearing(FULL))),plain=one(FULL);near((f.fold-plain.fold)/(6000*6000),laws.pull(bearing(FULL)/price.well,6000),1e-3)
  assert.ok(f.fold>50*plain.fold);near(shows(6e6,.4,0),behind(6e6,.4))
  assert.ok(f.paid.total>1e5&&f.paid.total<FULL*.02,'it costs under a fiftieth of the charge a second, and it is not nothing: '+f.paid.total)
})
test('the weaker one is slower to stand, equals stand as they always did, and nobody is held longer than twice',()=>{
  const at=(mine,theirs,far=REACH,mineOut=0,out=1)=>rise(one(shows(mine,0,mineOut*bearing(mine))),[one(shows(theirs,0,out*bearing(theirs)),{x:[far,2.2,0]})])
  assert.equal(at(FULL,FULL,REACH,1,1),1);assert.equal(at(FULL,2e6,REACH,1,1),1,'the stronger one is not slowed');assert.equal(rise(one(5e6),[]),1)
  const slow=at(2e6,FULL);assert.ok(slow<.65&&slow>=SLOWEST,'full over nearly empty: '+slow);assert.ok(at(2e6,FULL,20)>.95,'twenty metres off it hardly matters')
  assert.ok(at(2e6,FULL,REACH,0,0)>.98,'only what is let out is felt');let last=1;for(const e of [3e6,8e6,2e7,4e7]){const r=at(2e6,e);assert.ok(r<last);last=r}
  assert.equal(rise(one(0),Array.from({length:9},()=>one(shows(FULL,1),{x:[3,2.2,0]}))),SLOWEST);assert.equal(SLOWEST,.5);near(LEGS,300-WEIGHT)
})
test('dust climbs to where the push on it equals its weight, finest highest, and the lift that raises it was paid',()=>{
  const f=one(8e6),world={high:2.2,mat:stone};for(const grain of [2e-5,5e-5,2e-4]){const q=column(f,{...world,grain}),r=q.top-2.2,E=Math.min(f.breaks,f.edge)
    const push=1.3685*4*PI*EPS*grain**2*E*f.edge*(f.size/r)**2;near(push,4/3*PI*grain**3*2700*WEIGHT,1e-3)}
  assert.ok(column(f,{...world,grain:2e-5}).top>column(f,{...world,grain:2e-4}).top)
  const q=column(f,world);near(q.flow*WEIGHT*q.top,f.paid.lift,1e-9);let last=0;for(const e of [2e5,1e6,4e6,1.2e7]){const t=column(one(e),world).top;assert.ok(t>last*1.3,'four times the light, twice the climb');last=t}
  const door=column(one(shows(FULL,1)),world),shut=column(one(FULL),world);assert.ok(door.top>4*shut.top&&door.top<=caps.reach,'the open door shows from across the city: '+door.top)
  assert.equal(column(one(0),world).top,0);assert.equal(column(one(8e6,{x:[0,70,0]}),{high:70,mat:stone}).top,0,'seventy metres up you raise no dust');assert.equal(column(one(FULL,{brink:1}),world).flow,0,'and at the brink nothing moves')
})
test('light leans: a ray that starts beside a body is turned by exactly the pull it still has ahead of it',()=>{
  const f=one(shows(FULL,1));for(const [from,b] of [[-60,4],[-6,3],[0,5],[8,3]]){
    let s=0;const h=.004;for(let l=from;l<200;l+=h){const r=hyp(b,l+h/2);s+=2/(C*C)*pull(f,r)*b/r*h}
    const got=turned([f],[b,2.2,from],[0,0,1]);near(hyp(...got),1,1e-12);const angle=Math.asin(-got[0]);assert.ok(Math.abs(angle-s)<=.1*bend(f,b),`${from} ${b}: ${angle} ${s}`)}
  assert.deepEqual(turned([],[1,2,3],[0,0,1]),[0,0,1]);assert.ok(hyp(...turned([one(FULL)],[3,2.2,0],[0,0,1]).map((v,k)=>v-[0,0,1][k]))<1e-3,'with the door shut no shadow moves')
  assert.deepEqual(turned([f],[0,2.2,-9],[0,0,1]),[0,0,1],'straight through the middle there is no side to lean to')
})
test('sound drops: air piles up around the strong and presses on the ear, so everything goes quiet and low',()=>{
  const ear=[6,2.2,0],calm=ears([one(4e6)],ear),bears=ears([one(shows(FULL,0,bearing(FULL)))],ear),open=ears([one(shows(FULL,1))],ear)
  assert.ok(calm.drop<.1,'nobody loses their hearing to a stranger');assert.ok(bears.drop>2&&bears.drop<8,'bearing: '+bears.drop);assert.ok(open.drop>15&&open.drop<20,'door: '+open.drop)
  near(open.keep,10**(-open.drop/20));assert.ok(ears([one(shows(FULL,1))],[90,2.2,0]).drop<.1,'from across the city the world is as loud as ever')
  // The air stands still: the push of its own pressure holds up the pull, all the way in.
  const f=one(shows(FULL,1)),at=d=>ears([f],[d,2.2,0]).press,d=7,slope=(at(d)-at(d+1e-3))/1e-3,thick=(101325*Math.exp(-2.2/820)+at(d))/(343*343/1.4);near(slope,thick*pull(f,d)*f.clock**2,2e-3)
  const s=one(1e12);near(ears([s],[600,2.2,0]).pitch,s.clock,1e-3);near(ears([s],s.x).pitch,1,1e-9,'beside it your own clock is as slow');assert.deepEqual(ears([],ear),{press:0,drop:0,keep:1,pitch:1})
})
test('what pulls harder weighs more, in the same measure, so the floor can tell when you bear on it',()=>{
  const out=bearing(FULL);near(held(FULL,0,out)/held(FULL),one(shows(FULL,0,out)).fold/one(FULL).fold,1e-9)
  const deep=(e,o)=>ground({load:(MASS+held(e,0,o))*WEIGHT,high:2,mat:stone}).deep;assert.ok(deep(FULL,out)>3*deep(FULL,0));assert.ok(deep(6e6,bearing(6e6))>1.3*deep(6e6,0))
})

// --- will, hardened over a fist
const plate=materials.steel.id,bronze=materials.bronze.id
test('hardening costs charge and time, and the time is the tell',()=>{
  const w=harden(2e7);near(w.cost,2e6);near(w.time,2e6/INTAKE);assert.deepEqual(harden(0),{cost:0,time:0});near(harden(2e7,.2).cost,4e6)
  assert.ok(harden(FULL).time>.3&&harden(FULL).time<.4,'the strongest fist takes a third of a second to make')
  for(const bad of [-.1,.21,NaN,'1'])assert.throws(()=>harden(1e7,bad));for(const bad of [-1,NaN,Infinity])assert.throws(()=>harden(bad))
})
test('equal will breaks a guard that has settled, and a guard raised at the last moment still springs it',()=>{
  const fist=e=>harden(e).cost;for(const e of [2e6,8e6,FULL]){assert.equal(breaks(.5,fist(e),e),true);assert.equal(breaks(.05,fist(e),e),false)}
  assert.equal(breaks(.5,fist(4e6),1.2e7),false,'a third of their light does not');assert.equal(breaks(.05,fist(2e7),1e7),true,'twice their light goes through even that')
  assert.equal(breaks(-1,fist(FULL),1e6),false,'no guard, nothing to break');assert.equal(breaks(.5,0,1e6),false,'a plain fist never does');assert.equal(breaks(.5,0,0),false)
  assert.equal(breaks(.5,1e5,0),true,'an empty guard holds nothing')
})
test('the byte is honest: the rule turns within one part in thirty-two of where the pressures cross',()=>{
  for(const age of [.05,.5]){const need=age<.1?3.5:1;let turn=0;for(let r=0;r<8;r+=.001)if(breaks(age,r*1e6,6e6*4)){turn=r;break}
    const over=pressure(turn*1e6)/guardOf(6e6*4);assert.ok(over>=need&&over<=need+1/32+2e-3,`${age}: ${over}`)}
})
test('a harder fist puts more of the same blow into the plate, never twice, and a plain one bites as it always did',()=>{
  for(const mat of [bronze,plate]){assert.equal(bites(0,mat),1);let last=1;for(const w of [1e5,6e5,2e6,8e6]){const b=bites(w,mat);assert.ok(b>last&&b<2);last=b}}
  assert.ok(bites(6e5,bronze)>1.3&&bites(6e5,bronze)<1.45,'an ordinary fight, a third more: '+bites(6e5,bronze));assert.ok(bites(6e5,plate)<bites(6e5,bronze),'steel gives less')
  // Two bodies press on each other with one force: the work each takes goes as one over the root of how hard it is (Tabor, 1951).
  const h=pressure(6e5)+240e6,t=240e6,work=x=>1/Math.sqrt(x);near(bites(6e5,bronze)/2,work(t)/(work(t)+work(h)),1e-9)
})
test('you can see it: the layer goes from clear air to glass, and its rim lights',()=>{
  assert.deepEqual(glassed(0),{index:1,rim:0});const a=glassed(6e5),b=glassed(4e6);assert.ok(a.index>1.1&&b.index>a.index&&b.index<1.52);near(b.rim,((b.index-1)/(b.index+1))**2)
})
test('the guard rule is the checked body, the whole table, and its source has not moved',async()=>{
  const {cases}=await import('./presence-rattle/cases.mjs'),{pierce,sourceId}=await import('./presence-rattle/laws.mjs');for(let g=0;g<256;g++)for(let h=0;h<256;h++)if(pierce(g,h)!==cases.pierce(g,h))assert.fail(`${g} ${h}`)
  assert.equal(sourceId,createHash('sha256').update(readFileSync(new URL('./presence-rattle/src/lib.rt',import.meta.url))).digest('hex'))
})

// --- flight
const fresh_=()=>flier(),full=()=>flier({v:1,along:[20,20,20],turn:[20,20,20]}),N0=760*MASS,rows=[[0,0,0],[60,0,0],[0,0,150],[200,0,120],[0,0,300],[-90,0,30]]
test('a first flight is exactly the flight of today, and practice buys more push from the same bill',()=>{
  for(const v of rows)for(const pull of [300,760]){const push=[pull*MASS,0,0],a=wing(fresh_(),v,push),b=wing(full(),v,push);assert.equal(a.gain,1);assert.ok(b.gain>1&&b.gain<=Math.SQRT2+1e-9,String(b.gain))
    near(a.power,b.power,1e-7,'the bill is the same');assert.ok(b.wash<a.wash,'the air leaves more gently');if(v[0]>0)assert.ok(b.wake<a.wake,'so less of the bill is left in it');else near(b.wake,a.wake,1e-7);for(const w of [a,b]){near(w.useful+w.wake,w.power,1e-9);assert.ok(w.useful>=0&&w.wake>0)}}
  near(wing(full(),[0,0,0],[N0,0,0]).gain,2**(1/3),1e-7);assert.ok(wing(full(),[0,0,250],[N0,0,0]).gain>1.38,'most of it is in the turns');assert.ok(wing(full(),[300,0,0],[N0,0,0]).gain<1.13,'the faster you go the less there is to learn')
})
test('an ear that listens on its own hears what the keeper\'s ear hears, and gets used to a pull the same way',()=>{
  const k=presence(),ear=[6,2.2,0],b={id:0,side:0,x:[0,2.2,0],v:[0,0,0],mass:MASS,charge:FULL,bear:true},own=listener();let mine,first=0,most=0
  for(let i=0;i<1200;i++){const f=k.step([b],1/120,{ear});mine=own(f.bodies.map(q=>q.felt),ear,1/120);assert.deepEqual(mine,f.ears);b.charge=FULL;if(i===120)first=mine.drop;most=Math.max(most,mine.drop)}
  assert.ok(first>1&&mine.drop<most*.6,'it gets used to it: '+[first,most,mine.drop]);assert.deepEqual(listener()([],ear,1/60),{press:0,drop:0,keep:1,pitch:1})
})
test('push is air thrown back: mass each second times how fast it leaves, and the wake is what that air carries off',()=>{
  for(const v of rows.slice(0,5)){const w=wing(fresh_(),v,[N0,0,0]),a=v[0],s=hyp(v[1],v[2]),flow=1.2*w.area*hyp(a+w.wash,s);near(2*flow*w.wash,N0,1e-7);near(w.wake,.5*flow*(2*w.wash)**2,1e-7)}
  const thin=wing(fresh_(),[60,0,0],[N0,0,0],{air:.5});assert.ok(thin.power>wing(fresh_(),[60,0,0],[N0,0,0]).power,'thin air costs more')
})
test('top speed is where the air holds you back as hard as you push: a master is faster, and still under sound',()=>{
  assert.equal(topSpeed(fresh_(),BOOST),BOOST);const t=topSpeed(full(),BOOST);assert.ok(t>304&&t<AIR,String(t))
  const bill=wing(fresh_(),[BOOST,0,0],[N0,0,0]).power;near(blastOf(full(),t,N0*(t/BOOST)**2),bill,1e-3,'at the top the same bill just holds the drag')
})
const blastOf=(r,v,force)=>{const A=wing(r,[v,0,0],[1,0,0]).area;let w=0,h=600;for(let i=0;i<80;i++){const m=(w+h)/2;if(2*1.2*A*m*(v+m)<force)w=m;else h=m}return force*(v+w)}
test('you learn by flying: straight, turning, slow and fast are learned apart, and only from your own push',()=>{
  let r=fresh_();for(let i=0;i<120*60;i++)r=practise(r,{v:[290,0,0],push:[N0,0,0],mass:MASS,dt:1/120});assert.ok(r.along[2]>.25&&r.along[0]===0&&r.turn.every(v=>v===0),JSON.stringify(r))
  assert.ok(wing(r,[290,0,0],[N0,0,0]).gain>1.02);assert.equal(wing(r,[0,0,0],[N0,0,0]).gain,1,'speed does not teach starting');assert.equal(wing(r,[290,0,0],[0,0,N0]).gain,1,'nor turning')
  const still=practise(fresh_(),{v:[0,0,0],push:[0,MASS*WEIGHT,0],mass:MASS,dt:1});assert.deepEqual(still,fresh_(),'hanging in the air teaches nothing');assert.deepEqual(practise(r,{v:[200,0,0],push:[0,0,0],mass:MASS,dt:1}),r,'being thrown teaches nothing')
})
test('practice pays most at first, never runs out and never runs away, and it can be kept',()=>{
  const after=s=>{let r=fresh_();for(let i=0;i<s;i++)r=practise(r,{v:[0,0,0],push:[N0,0,0],mass:MASS,dt:1});return wing(r,[0,0,0],[N0,0,0]).gain}
  const g=[0,60,180,360,720,3600].map(after);for(let i=1;i<g.length;i++)assert.ok(g[i]>g[i-1]);assert.ok(g[1]-g[0]>(g[2]-g[1])*.7);assert.ok(g[1]>1.08,'one hard minute can be felt: '+g[1]);assert.ok(g[5]<=2**(1/3)+1e-9)
  const r=practise(fresh_(),{v:[100,0,40],push:[N0,0,N0/3],mass:MASS,dt:.5});assert.deepEqual(flier(JSON.parse(JSON.stringify(r))),r)
  for(const bad of [null,[],{v:2,along:[0,0,0],turn:[0,0,0]},{v:1,along:[0,0],turn:[0,0,0]},{v:1,along:[NaN,0,0],turn:[0,0,0]},{v:1,along:[21,0,0],turn:[0,0,0]},{v:1,along:[-1,0,0],turn:[0,0,0]},JSON.parse('{"__proto__":{"v":1},"v":1,"along":[0,0,0],"turn":[0,0,0]}')])assert.throws(()=>flier(bad))
})
test('a whole flight closes: what was spent is speed plus wake, for a beginner and for a master',()=>{
  const go=r=>{let p=[0,0,0],spent=0,wake=0,useful=0,t=0;const dt=1/960;while(p[0]/MASS<240&&t<9){const v=p.map(x=>x/MASS),w=wing(r,v,[N0,0,0]),k=v[0]+.5*N0*w.gain/MASS*dt;p=[p[0]+N0*w.gain*dt,0,0];useful+=N0*w.gain*k*dt;spent+=w.power*dt;wake+=w.wake*dt;t+=dt}return {t,spent,wake,ke:p[0]*p[0]/2/MASS,useful}}
  const a=go(fresh_()),b=go(full());for(const f of [a,b]){near(f.useful,f.ke,1e-9);near(f.spent,f.ke+f.wake,4e-3)}assert.ok(b.t<a.t*.93,`${a.t} ${b.t}`);assert.ok(b.spent<a.spent,'the master gets there on less')
})
