// What a player's hand on the camera must be able to do, asked of the rule alone. No page.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as rule from './freelook.mjs'
const {begin,step,shotOf,eyeOf,aimOf,rise,CLOSE,FAR,HIGH,LOW,REST_TILT,PLACES,vantage}=rule
const {hypot,abs,sin,cos,PI,atan2,min,max,floor}=Math,DT=1/60
const sub=(a,b)=>a.map((v,i)=>v-b[i]),len=a=>hypot(...a),turn=(a,b)=>{const d=(b-a)%(2*PI);return d>PI?d-2*PI:d<-PI?d+2*PI:d}
const still={turn:[0,0],zoom:1},open=(o={})=>({hero:{x:[0,40,0],v:[0,0,0],face:[1,0,0]},foes:[],target:null,solid:()=>false,low:1.3,aspect:1.6,calm:false,drift:true,travel:false,...o})
const run=(s,input,world,seconds,each)=>{for(let i=0;i<Math.round(seconds/DT);i++){s=step(s,typeof input==='function'?input(i):input,typeof world==='function'?world(i):world,DT);each?.(s,i)}return s}
const fresh=(o={},w=open())=>run(begin({yaw:0,tilt:REST_TILT,...o}),still,w,1)

test('a hand turns the view a full circle, and nearly straight up and down',()=>{
  let s=fresh();const w=open(),from=s.yaw;s=run(s,{turn:[.05,0],zoom:1},w,130*DT);assert.ok(abs(s.yaw-from-6.5)<1e-9,'no stop anywhere on the way round')
  s=run(s,{turn:[0,.05],zoom:1},w,2);assert.equal(s.tilt,HIGH);s=run(s,{turn:[0,-.05],zoom:1},w,2);assert.equal(s.tilt,LOW);assert.ok(HIGH>80*PI/180&&LOW<-80*PI/180)
})
test('after they let go it stays exactly where they put it, for minutes, through blows and falls',()=>{
  let s=run(fresh(),{turn:[.03,-.01],zoom:1.01},open(),.5);s=run(s,still,open(),1);const {yaw,tilt,dist}=s
  s=run(s,still,i=>open({hero:{x:[i*.5,40+20*sin(i/40),0],v:[90*sin(i/9),50,80],face:[0,0,1]}}),180);assert.equal(s.yaw,yaw);assert.equal(s.tilt,tilt);assert.ok(abs(s.dist-dist)<1e-6)
})
test('it drifts back behind them only while they travel, gently, and that can be turned off',()=>{
  const way=i=>open({hero:{x:[i*50*DT,40,0],v:[50,0,0],face:[1,0,0]},travel:true}),goal=PI/2 // flying along +x
  let s=run(fresh(),{turn:[-.01,0],zoom:1},open(),.1),was=s.yaw,most=0;s=run(s,still,way,1);assert.equal(s.yaw,was,'it waits a moment after the hand')
  s=run(s,still,way,9,q=>{most=max(most,abs(q.yaw-was)/DT);was=q.yaw});assert.ok(abs(turn(s.yaw,goal))<.12,String(turn(s.yaw,goal)));assert.ok(most<1.3,'never faster than a slow turn of the head: '+most)
  let off=run(fresh(),still,i=>({...way(i),drift:false}),9);assert.equal(off.yaw,0)
  const thrown=run(fresh(),still,i=>({...way(i),travel:false}),9);assert.equal(thrown.yaw,0,'thrown is not travelling')
  const back=run(fresh({yaw:-PI/2}),still,way,1);assert.ok(abs(turn(back.yaw,-PI/2))<.2,'flying towards the lens does not swing it round')
})
test('one control puts it behind them again',()=>{
  let s=run(fresh(),{turn:[.04,.01],zoom:1.02},open(),1);assert.ok(abs(turn(s.yaw,PI/2))>.5);s=step(s,{...still,centre:true},open(),DT);s=run(s,still,open(),1.1)
  assert.ok(abs(turn(s.yaw,PI/2))<.02);assert.ok(abs(s.tilt-REST_TILT)<.02);assert.ok(abs(s.dist-PLACES.shoulder)<.2)
  s=step(s,{...still,centre:true},open({hero:{x:[0,40,0],v:[0,0,0],face:[0,0,1]}}),DT);s=step(s,{turn:[.1,0],zoom:1},open(),DT);const yaw=s.yaw;s=run(s,still,open(),2);assert.equal(s.yaw,yaw,'a hand stops that too')
})
test('zoom goes smoothly from over the shoulder to the whole city',()=>{
  let s=fresh(),last=s.dist,jump=0;s=run(s,{turn:[0,0],zoom:.9},open(),2,q=>{jump=max(jump,abs(Math.log(q.dist/last)));last=q.dist});assert.ok(abs(s.dist-CLOSE)<.05,String(s.dist))
  s=run(s,{turn:[0,0],zoom:1.1},open(),4,q=>{jump=max(jump,abs(Math.log(q.dist/last)));last=q.dist});assert.ok(abs(s.dist-FAR)<1);assert.ok(jump<.15,'no picture is more than 15% nearer or farther than the one before: '+jump);assert.ok(FAR>=300&&CLOSE<=5)
})
test('a lock is a choice: on with one press, off with the next, and a hand still wins',()=>{
  const w=open({foes:[{i:1,x:[0,40,80]}],target:1}),toFoe=PI;let s=run(fresh(),still,w,3);assert.equal(s.yaw,0,'nobody locked it');s=step(s,{...still,lock:true},w,DT);assert.equal(s.lock,true);s=run(s,still,w,2);assert.ok(abs(turn(s.yaw,toFoe))<.05)
  s=run(s,{turn:[.05,0],zoom:1},w,.5);assert.ok(abs(turn(s.yaw,toFoe))>1,'looking away while it is on');s=run(s,still,w,3);assert.ok(abs(turn(s.yaw,toFoe))<.05)
  s=step(s,{...still,lock:true},w,DT);assert.equal(s.lock,false);const yaw=s.yaw;s=run(s,still,{...w,foes:[{i:1,x:[80,40,0]}]},3);assert.equal(s.yaw,yaw)
  s=step(s,{...still,lock:true},open(),DT);assert.equal(s.lock,false,'there is nobody to lock on to')
})
test('with the lock off, moves go where the camera faces',()=>{
  const hero=[0,40,0],s=fresh({yaw:PI/2}),ahead={i:1,x:[60,42,4]},behind={i:2,x:[-60,40,0]},near={i:3,x:[-6,40,3]}
  assert.deepEqual(aimOf(s,hero,[ahead,behind]),{target:1,aim:null});const a=aimOf(s,hero,[behind]);assert.equal(a.target,null);assert.ok(a.aim[0]>.99&&abs(a.aim[1])<.02,'straight ahead at the resting height: '+a.aim)
  assert.equal(aimOf(s,hero,[ahead,behind,near]).target,1,'the one you look at comes first');assert.equal(aimOf(s,hero,[behind,near]).target,3,'and somebody at arm’s length is never missed')
  assert.deepEqual(aimOf({...s,lock:true,on:2},hero,[ahead,behind]),{target:2,aim:null});assert.ok(aimOf({...s,tilt:1},hero,[]).aim[1]>.8,'look up and it goes up')
  assert.equal(rise(REST_TILT,1),0);assert.equal(rise(REST_TILT-.2,1),0);assert.ok(rise(1,1)>.7);assert.ok(rise(-1,1)<-.5);assert.equal(rise(1,0),0)
})
test('the free camera leaves the body, flies, and one press brings it back',()=>{
  let s=fresh();const a=eyeOf(s,open());s=step(s,{...still,free:true},open(),DT);assert.ok(s.free);assert.ok(len(sub(eyeOf(s,open()),a))<.5,'it starts where the lens was')
  s=run(s,{...still,fly:[0,0,1]},i=>open({hero:{x:[0,40,i],v:[0,0,60],face:[0,0,1]}}),2);const b=eyeOf(s,open());assert.ok(b[2]<a[2]-40,'forward is where it looks');s=run(s,still,open(),3);const c=eyeOf(s,open());s=run(s,still,i=>open({hero:{x:[i,40,0],v:[60,0,0],face:[1,0,0]}}),5);assert.ok(len(sub(eyeOf(s,open()),c))<1e-3,'it stays, whatever the body does')
  const slow=run(s,{...still,fly:[1,0,0]},open(),1),fast=run(s,{...still,fly:[1,0,0],fast:true},open(),1);assert.ok(len(sub(eyeOf(fast,open()),c))>2.5*len(sub(eyeOf(slow,open()),c)))
  s=run(s,{...still,fly:[0,1,0],fast:true},open(),60);assert.ok(eyeOf(s,open())[1]<700,'the world has an edge');s=step(s,{...still,free:true},open(),DT);assert.equal(s.free,null);assert.ok(s.cut);s=step(s,still,open(),DT);assert.ok(!s.cut);assert.ok(len(sub(eyeOf(s,open()),[0,40,0]))<PLACES.runner)
})
// A town of plain towers, so the walls are known.
const tower=(x,z)=>{const a=floor((x+500)/24),b=floor((z+500)/24),u=(x+500)%24,v=(z+500)%24;return u<14&&v<14?20+((a*7+b*13)%6)*12:0},town=p=>p[1]<0||p[1]<tower(p[0],p[2])
test('the lens is never inside a wall or under the ground, and it slides',()=>{
  let worst=0;for(const dist of [PLACES.shoulder,14,40,90,300]){
    const street=[-500+24*21+19,3,-500+24*20+19];let s=begin({yaw:0,tilt:REST_TILT,dist}),w=open({hero:{x:street,v:[0,0,0],face:[1,0,0]},solid:town}),was=null;s=run(s,still,w,2)
    run(s,i=>({turn:[.025,.012*sin(i/50)],zoom:1}),w,6,q=>{const e=eyeOf(q,w);assert.ok(!town(e),`inside at ${e} (${dist})`);assert.ok(e[1]>=1.3-1e-9);if(was){const moved=len(sub(e,was));worst=max(worst,moved/(dist*.03+1.2))}was=e})
  }
  assert.ok(worst<6,'the longest step between two pictures, against how far the hand alone would move it: '+worst.toFixed(2))
})
test('zooming out of a street climbs over the roofs, and never through them',()=>{
  const w=open({hero:{x:[-500+24*21+19,3,-500+24*20+19],v:[0,0,0],face:[1,0,0]},solid:town});let s=run(begin({yaw:.6,tilt:REST_TILT,dist:PLACES.shoulder}),still,w,1),was=eyeOf(s,w),top=0
  s=run(s,{turn:[0,0],zoom:1.03},w,3,q=>{const e=eyeOf(q,w);assert.ok(!town(e));top=max(top,len(sub(e,was)));was=e});s=run(s,still,w,2);assert.ok(len(sub(eyeOf(s,w),w.hero.x))>250);assert.ok(top<25,'one step: '+top)
})
test('it follows somebody who flies through the town without ever being in a wall',()=>{
  for(const dist of [6.8,PLACES.shoulder,14,28]){let s=begin({yaw:PI/2,tilt:REST_TILT,dist}),at=i=>{const t=i*DT;return [-200+70*t,18+14*sin(t*.7),19-500+24*20+3*sin(t)]};s=run(s,still,i=>open({hero:{x:at(i),v:[70,0,0],face:[1,0,0]},solid:town,travel:true}),6,(q,i)=>{const w=open({hero:{x:at(i),v:[70,0,0],face:[1,0,0]},solid:town});assert.ok(!town(eyeOf(q,w)))})}
})
test('a blink moves the body at once and the lens after it',()=>{
  let s=fresh();const a=eyeOf(s,open()),w=open({hero:{x:[30,40,0],v:[0,0,0],face:[1,0,0]}});s=step(s,still,w,DT);const b=eyeOf(s,w);assert.ok(len(sub(b,a))<8,String(len(sub(b,a))));s=run(s,still,w,1);assert.ok(abs(len(sub(eyeOf(s,w),a))-30)<.3)
  const next=open({hero:{x:[900,40,0],v:[0,0,0],face:[1,0,0]}});s=step({...s,hero:null},still,next,DT);assert.ok(len(sub(eyeOf(s,next),[900,40,0]))<PLACES.runner,'told that the world moved, it moves with it')
})
test('several people near: it steps back until they are in the picture, and never touches the angle',()=>{
  const ring=n=>Array.from({length:n},(_,k)=>({i:k+1,x:[26*cos(k*2*PI/n+.4),40,26*sin(k*2*PI/n+.4)]})),w=open({foes:ring(4),target:1});let s=run(fresh(),still,w,8);assert.equal(s.yaw,0);assert.equal(s.tilt,REST_TILT)
  const shot=shotOf(s,w),e=eyeOf(s,w),f=[sin(s.yaw)*cos(s.tilt),sin(s.tilt),-cos(s.yaw)*cos(s.tilt)],r=[cos(s.yaw),0,sin(s.yaw)],ty=Math.tan((58+26*shot.wide)*PI/360),seen=w.foes.filter(o=>{const d=sub(o.x,e),z=d[0]*f[0]+d[1]*f[1]+d[2]*f[2];return z>0&&abs(d[0]*r[0]+d[2]*r[2])<z*ty*1.6}).length;assert.equal(seen,4)
  assert.ok(abs(run(fresh(),still,open({foes:ring(1),target:1}),8).dist-PLACES.shoulder)<.01,'one rival moves nothing')
  let mine=run(fresh(),{turn:[0,0],zoom:.99},w,.3);const kept=mine.ask;mine=run(mine,still,w,8);assert.ok(abs(mine.dist-kept)<.01,'a distance chosen by hand is kept');mine=step(mine,{...still,centre:true},w,DT);mine=run(mine,still,w,8);assert.ok(mine.dist>12,'and given back by the one control that puts it behind them')
})
test('the shot is one the picture can draw, and looks where the lens looks',()=>{
  const w=open(),s=fresh({yaw:.7}),q=shotOf(s,w),e=eyeOf(s,w),f=[sin(q.yaw)*cos(q.tilt),sin(q.tilt),-cos(q.yaw)*cos(q.tilt)],r=[cos(q.yaw),0,sin(q.yaw)],eye=[0,1,2].map(k=>q.x[k]-f[k]*q.dist+r[k]*q.side*q.dist*.13+(k===1?q.dist*.1:0));assert.ok(len(sub(eye,e))<1e-9);for(const k of ['yaw','tilt','lean','dist','wide','side'])assert.ok(Number.isFinite(q[k]),k)
})
test('the same hands give the same view, the state is never changed in place, and nonsense is let go',()=>{
  const a=Object.freeze(begin({yaw:1,tilt:0})),w=open(),i={turn:[.1,.1],zoom:1.1};assert.deepEqual(step(a,i,w,DT),step(a,i,w,DT));let s=step(a,{turn:[NaN,1/0],zoom:-3,fly:['x',0,0]},w,DT);assert.equal(s.yaw,1);assert.equal(s.tilt,0);s=step(s,i,w,NaN);assert.ok(Number.isFinite(s.yaw)&&eyeOf(s,w).every(Number.isFinite))
})
test('less motion: the lens does not trail and does not lean',()=>{
  const w=i=>open({calm:true,hero:{x:[i,40,0],v:[60,0,0],face:[1,0,0]}});let s=run(begin({yaw:0,tilt:REST_TILT}),still,w,2),q=open({calm:true,hero:{x:[119,40,0],v:[60,0,0],face:[1,0,0]}});assert.ok(len(s.slip)<1e-6);assert.equal(shotOf(s,q).lean,0)
})
test('a friend counts for how much of the fight is in the picture, and is never locked on to or aimed at',()=>{
  const hero=[0,40,0],pal={i:2,x:[4,40,0],friend:true},pal2={i:3,x:[-30,40,20],friend:true},foe={i:1,x:[40,40,30]};let s=fresh({yaw:PI/2})
  assert.equal(step(s,{...still,lock:true},open({foes:[pal,pal2],target:null}),DT).lock,false,'only friends here');const on=step(s,{...still,lock:true},open({foes:[pal,pal2,foe],target:null}),DT);assert.equal(on.on,1)
  assert.equal(aimOf(s,hero,[pal]).target,null,'the friend straight ahead is not meant');assert.ok(aimOf(s,hero,[pal]).aim);const w=open({foes:[pal2,foe],target:1});assert.ok(run(fresh({},w),still,w,8).dist>PLACES.shoulder*1.2)
})
test('two fingers hold the distance: it moves with them in the same picture, in the open',()=>{
  const w=open();let s=fresh(),far=()=>len(sub(eyeOf(s,w),w.hero.x)),was=far();s=step(s,{...still,pinch:.7},w,1e-6);assert.ok(far()<was*.85,`${was} to ${far()}`);was=far();s=step(s,{...still,pinch:2},w,1e-6);assert.ok(far()>was*1.6,`${was} to ${far()}`)
})
test('it takes over from a wide or leaning picture without a jump, and is level a moment later',()=>{
  const w=open();let s=begin({yaw:0,tilt:REST_TILT,wide:.5,lean:.3});assert.ok(abs(shotOf(step(s,still,w,DT),w).wide-.5)<.06);let was=.5,most=0;s=run(s,still,w,2,q=>{const n=shotOf(q,w);most=max(most,abs(n.wide-was));was=n.wide});assert.ok(most<.06);assert.ok(abs(shotOf(s,w).lean)<.001);assert.ok(abs(shotOf(s,w).wide-.12)<.001)
})
test('from far away the lens follows calmly: a body that darts about does not shake the whole city',()=>{
  // It darts 240 m/s to and fro, four times a second. Near by the lens goes with it, far off it stays nearly where it is and keeps the body in the picture.
  const at=t=>[9.5*sin(8*PI*t/2),40,0],way=i=>open({hero:{x:at(i*DT),v:[119*cos(4*PI*i*DT),0,0],face:[1,0,0]}}),moved=dist=>{let s=run(begin({dist}),still,way,1),was=null,most=0;s=run(s,still,i=>way(i+60),2,(q,i)=>{const e=eyeOf(q,way(i+60));if(was)most=max(most,len(sub(e,was)));was=e});return most}
  assert.ok(moved(250)<moved(12)*.45,`${moved(250)} against ${moved(12)}`)
  let s=fresh({dist:250}),i=0;s=run(s,still,k=>open({hero:{x:[k*240*DT,40,0],v:[240,0,0],face:[1,0,0]}}),4,(q,k)=>{i=k});const x=[i*240*DT,40,0],w=open({hero:{x,v:[240,0,0],face:[1,0,0]}}),d=sub(x,eyeOf(s,w));assert.ok(abs(d[0])/hypot(d[1],d[2])<.4,'and it never loses them: '+d.map(v=>v.toFixed(0)))
})
test('boost widens the picture a little, gently, and never while a hand turns it or with reduced motion',()=>{
  const go=(o={})=>i=>open({hero:{x:[i*1.5,40,0],v:[90,0,0],face:[1,0,0]},travel:true,boost:true,drift:false,...o}),wide=(s,w)=>shotOf(s,w(0)).wide;let s=fresh(),was=.12,most=0
  s=run(s,still,go(),3,q=>{const n=wide(q,go());most=max(most,abs(n-was));was=n});assert.ok(was>.2&&was<.3,String(was));assert.ok(most<.006,'gently: '+most)
  assert.ok(abs(wide(run(fresh(),{turn:[.01,0],zoom:1},go(),3),go())-.12)<1e-6,'never while they steer');assert.ok(abs(wide(run(fresh(),still,go({calm:true}),3),go())-.12)<1e-6);assert.ok(abs(wide(run(fresh(),still,go({travel:false}),3),go())-.12)<1e-6,'nor when they are thrown')
  assert.ok(abs(wide(run(s,still,go({boost:false}),4),go())-.12)<.002,'and it goes back')
})
// The settled layout: R3 takes the one you look at, or puts the view behind you, and a flick goes on to the next.
test('a lock takes whoever is in the middle of the view, not whoever is nearest',()=>{
  const w=open({foes:[{i:1,x:[60,40,-4]},{i:2,x:[2,40,-90]}],target:1});assert.equal(step(fresh(),{...still,lock:true},w,DT).on,2)
  assert.equal(step(fresh(),{...still,lock:true},open({foes:[{i:1,x:[0,40,60]},{i:2,x:[0,40,90]}],target:2}),DT).on,2,'nobody in view: the one the fight means')
})
test('a lock with nobody near swings the view behind the body, and keeps the zoom',()=>{
  const w=open({hero:{x:[0,40,0],v:[0,0,0],face:[1,0,0]},foes:[{i:1,x:[0,40,9000]}],target:1});let s=run(fresh(),{...still,zoom:3},w,.02);s=run(s,still,w,1);const ask=s.ask;assert.ok(ask>15)
  s=step(s,{...still,lock:true},w,DT);assert.equal(s.lock,false);s=run(s,still,w,1.5);assert.ok(abs(turn(s.yaw,PI/2))<.05,'behind them');assert.equal(s.ask,ask)
})
test('a flick goes round everybody near, one at a time, and a slow hand still looks',()=>{
  const foes=[{i:1,x:[0,40,-60]},{i:2,x:[50,40,-30]},{i:3,x:[-50,40,-30]},{i:4,x:[10,40,-20],friend:true},{i:5,x:[0,40,2000]}],w=open({foes,target:1});let s=step(fresh(),{...still,lock:true},w,DT);assert.equal(s.on,1)
  const next=k=>{s=step(s,{...still,next:k},w,DT);return s.on};assert.deepEqual([next(1),next(1),next(1)],[2,3,1]);assert.deepEqual([next(-1),next(-1),next(-1)],[3,2,1])
  s=run(step(s,{...still,next:1},w,DT),still,w,1.5);assert.ok(abs(turn(s.yaw,atan2(50,30)))<.06,'and turns to them');const off=step(fresh(),{...still,next:1},w,DT);assert.equal(off.lock,false);assert.equal(off.yaw,0)
  assert.equal(step(step(fresh(),{...still,lock:true},open({foes:[foes[0]]}),DT),{...still,next:1},open({foes:[foes[0]]}),DT).on,1,'nobody else: it stays')
})
test('a lock lets go when they are gone or far away, and never turns to somebody out of view by itself',()=>{
  const near={i:1,x:[0,40,-60]},back={i:2,x:[0,40,60]};let s=step(fresh(),{...still,lock:true},open({foes:[near,back]}),DT);assert.equal(s.on,1);const gone=step(s,still,open({foes:[back]}),DT);assert.equal(gone.lock,false)
  assert.equal(step(s,still,open({foes:[back,{i:3,x:[8,40,-50]}]}),DT).on,3,'somebody else in the picture takes over');assert.equal(step(s,still,open({foes:[{i:1,x:[0,40,-400]}]}),DT).lock,true,'a long knock never loses them');assert.equal(step(s,still,open({foes:[{i:1,x:[0,40,-9000]}]}),DT).lock,false)
})
// Another block may stop the fight, or run it backwards. The camera has its own clock and goes on.
test('the fight stands still: the hand turns, zooms, locks and flies free all the same, and nothing drifts',()=>{
  const w=open({hero:{x:[0,40,0],v:[90,10,0],face:[1,0,0]},foes:[{i:1,x:[0,40,80]}],travel:true,boost:true});let s=fresh({},w);const yaw=s.yaw;s=run(s,still,w,6);assert.equal(s.yaw,yaw,'nobody goes anywhere, so nothing goes behind them');assert.ok(abs(s.wide-.12)<1e-6)
  s=run(s,{turn:[.03,.004],zoom:1.02},w,.5);assert.ok(abs(s.yaw-yaw-.9)<1e-9);assert.ok(s.ask>10);const eye=eyeOf(s,w);s=run(s,still,w,2);assert.ok(len(sub(eyeOf(s,w),eye))<s.dist*.3);s=run(step(s,{...still,lock:true},w,DT),still,w,2);assert.ok(abs(turn(s.yaw,PI))<.05)
  s=step(s,{...still,free:true},w,DT);const at=s.free.at;s=run(s,{...still,fly:[0,0,1]},w,1);assert.ok(len(sub(s.free.at,at))>20,'the free camera flies')
})
test('the fight runs backwards, four times as fast: the lens stays with the body the whole way',()=>{
  const at=t=>[90*t,40+12*sin(t*2),30*sin(t)],v=t=>[90,24*cos(t*2),30*cos(t)],w=t=>open({hero:{x:at(t),v:v(t),face:[1,0,0]}});let s=run(fresh({},w(0)),still,i=>w(i*DT),4),t=4,most=0,last=null
  s=run(s,{turn:[.01,0],zoom:1},()=>w(t-=4*DT),.9,q=>{const arm=q.arm;most=max(most,len(arm));if(last)assert.ok(len(sub(arm,last))<3,'and goes smoothly: '+len(sub(arm,last)));last=arm});assert.ok(most<PLACES.shoulder*2.06,'the arm is '+PLACES.shoulder+' m and was '+most)
  s=run(s,still,w(t),.3);assert.ok(len(s.arm)<PLACES.shoulder*1.33)
})
// The body is four metres from its feet to the top of its hair. Two and a half of them is how near the lens comes by itself.
const TALL=3.95,ROOM=2.5*TALL,headOf=x=>[x[0],x[1]+1.06,x[2]],toHead=(s,w)=>len(sub(eyeOf(s,w),headOf(w.hero.x)))
// How far down the picture something is: 0 is the middle, 1 the edge.
const seenAt=(q,p,aspect=1.6)=>{const f=[sin(q.yaw)*cos(q.tilt),sin(q.tilt),-cos(q.yaw)*cos(q.tilt)],r=[cos(q.yaw),0,sin(q.yaw)],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],eye=[0,1,2].map(k=>q.x[k]-f[k]*q.dist+(k===1?q.dist*.1:0)),d=sub(p,eye),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),z=dot(d,f),ty=Math.tan((58+26*.12)*PI/360);return {z,x:dot(d,r)/z/ty/aspect,y:dot(d,u)/z/ty}}
const whole=(q,x)=>[[0,1.75,0],[0,-2.2,0],[.6,0,0],[-.6,0,0]].every(o=>{const p=seenAt(q,x.map((v,k)=>v+o[k]));return p.z>0&&abs(p.x)<1&&abs(p.y)<1})
// The quay where the open world begins: water, a post behind them, a house behind that, and towers beside the way (the city's own blocks).
const BLOCKS=[[-12,2,-66,-52,18],[-6,-4,-50,-48,8],[2,6,-52,-50,22],[4,10,-50,-48,22],[10,14,-48,-46,22]],quay=p=>p[1]<0||p[1]<2&&p[0]>-6&&p[0]<8&&p[2]>-52&&p[2]<-42||BLOCKS.some(([a,b,c,d,h])=>p[0]>=a&&p[0]<b&&p[2]>=c&&p[2]<d&&p[1]<h)
const standing=(o={})=>open({hero:{x:[-1,4.2,-47],v:[0,0,0],face:[.95,0,.32]},foes:[{i:1,x:[35,4.2,-35]}],target:1,solid:quay,low:.6,...o})
test('where the open world begins there is a post and a house behind them: the whole body is in the picture all the same, whichever way they look',()=>{
  for(let k=0;k<24;k++){const w=standing(),s=run(begin({yaw:2.19+k*PI/12,tilt:-.01,dist:PLACES.shoulder}),still,w,2),q=shotOf(s,w);assert.ok(toHead(s,w)>ROOM*.93,`${toHead(s,w).toFixed(2)} m from the head, looking ${(2.19+k*PI/12).toFixed(2)}`);assert.ok(whole(q,w.hero.x),'whole body, looking '+(2.19+k*PI/12).toFixed(2));assert.ok(!quay(eyeOf(s,w)))}
})
test('the lens never comes near by itself, whatever is behind them, and it does when they zoom in',()=>{
  const hero={x:[0,2.2,0],v:[0,0,0],face:[0,0,-1]}
  for(const far of [1,2,3,5,9])for(const tilt of [-1.2,-.5,REST_TILT,.1,.5,1]){const w=open({hero,low:.4,solid:p=>p[1]<0||p[2]>far&&p[1]<30}),s=run(begin({yaw:0,tilt,dist:PLACES.shoulder}),still,w,2);assert.ok(toHead(s,w)>ROOM*.86,`a wall ${far} m behind, looking ${tilt}: ${toHead(s,w).toFixed(2)} m from the head`);assert.equal(s.yaw,0);assert.equal(s.tilt,tilt,'their own angle is kept')}
  const w=open({hero,low:.4,solid:p=>p[1]<0||p[2]>3&&p[1]<30});let s=run(begin({yaw:0,dist:PLACES.shoulder}),still,w,1);s=run(s,{turn:[0,0],zoom:.95},w,1.5);s=run(s,still,w,1);assert.ok(abs(s.reach-CLOSE)<.2,'as near as they asked: '+s.reach)
})
test('with a wall behind them the lens rises, sees more of the way ahead than of the floor, and the hand still wins',()=>{
  const hero={x:[0,2.2,0],v:[0,0,0],face:[0,0,-1]},behind={hero,low:.4,solid:p=>p[1]<0||p[2]>1&&p[1]<30},run=(s,w,n,input={})=>{for(let i=0;i<n;i++)s=step(s,input,w,1/60);return s}
  let s=run(begin({yaw:0}),behind,120);const q=shotOf(s,behind);assert.ok(q.tilt<-.6&&q.tilt>-1.3,'it looks down from above them, not at the floor alone: '+q.tilt);assert.ok(whole(q,hero.x))
  s=run(s,{...behind,solid:p=>p[1]<0},240);assert.ok(Math.abs(shotOf(s,{hero}).tilt-REST_TILT)<.03,'in the open it is back')
  s=run(run(begin({yaw:0}),behind,60),behind,60,{turn:[0,.014]});assert.ok(shotOf(s,behind).tilt>.5,'they looked up, so it looks up')
  const cave={...behind,solid:p=>p[1]<0||p[2]>1||p[1]>3.8};s=run(begin({yaw:0}),cave,120);assert.ok(shotOf(s,cave).tilt>-.3,'no room above either: it does not stare at the floor')
  let was=null,at=null,most=0,far=0,near=99;s=begin({yaw:0});for(let i=0;i<360;i++){const w={...behind,hero:{...hero,x:[0,2.2,-15+i*.042],v:[0,0,2.5]}};s=step(s,{},w,1/60);const t=shotOf(s,w).tilt,e=eyeOf(s,w);if(was!==null){most=Math.max(most,Math.abs(t-was));far=Math.max(far,len(sub(e,at)))}was=t;at=e;near=min(near,toHead(s,w))}
  assert.ok(most<.05,`backing into it is smooth, ${most.toFixed(3)} rad in one picture`);assert.ok(far<.5,`${far.toFixed(2)} m in one picture`);assert.ok(near>ROOM*.8,`and it stays away from the head the whole time: ${near.toFixed(2)} m`)
})
test('looking up from the ground: they see where they look, and not their own back',()=>{
  const hero={x:[0,2.2,0],v:[0,0,0],face:[0,0,-1]},w=open({hero,low:.4,solid:p=>p[1]<0});for(const tilt of [.2,.5,.9,1.3]){const s=run(begin({yaw:0,tilt}),still,w,2),q=shotOf(s,w);assert.ok(abs(q.tilt-tilt)<.13,`${q.tilt} for ${tilt}`);assert.ok(toHead(s,w)>ROOM*.9,`${toHead(s,w).toFixed(2)} m`);assert.ok(eyeOf(s,w)[1]>=.4)}
})
test('nobody has turned the camera yet: it begins behind them, with the way ahead open, and turns aside before it looks down',()=>{
  const w=standing(),v=vantage(w,{dist:PLACES.shoulder}),s=run(begin({...v,dist:PLACES.shoulder}),still,w,1),q=shotOf(s,w),back=atan2(.95,-.32);assert.ok(abs(turn(back,v.yaw))<.7,'behind them: '+turn(back,v.yaw));assert.ok(q.tilt>-.45,'the city is in it: '+q.tilt);assert.ok(whole(q,w.hero.x));const foe=seenAt(q,w.foes[0].x);assert.ok(foe.z>0&&abs(foe.x)<.9&&abs(foe.y)<.9,'and whoever is there')
  const bare=open({hero:{x:[0,40,0],v:[0,0,0],face:[1,0,0]}});assert.ok(abs(turn(vantage(bare,{dist:10}).yaw,PI/2))<1e-9,'nothing in the way: straight behind them');assert.deepEqual(vantage(w,{dist:10}),vantage(w,{dist:10}))
})
test('somebody pressed against a wall, or in a corner: the lens is never in the wall',()=>{
  const wide=p=>p[0]>.35||p[1]<0,corner=p=>p[0]>.35||p[2]>.2||p[1]<0
  for(const solid of [wide,corner])for(const dist of [4.2,6.8,PLACES.shoulder,14,28]){const w={hero:{x:[0,1.2,0],v:[0,0,0],face:[0,0,-1]},solid,low:.4,aspect:1.6};let s=begin({yaw:0,dist});for(let i=0;i<420;i++){s=step(s,{turn:[.03,.004*sin(i/30)],zoom:1},w,DT);const e=eyeOf(s,w);assert.ok(!solid(e),`inside at ${e.map(v=>v.toFixed(2))}, arm ${dist}`)}}
})
// A town of towers and ledges, the same one every time, and somebody who walks about in it by themselves.
const ledges=seed=>{let n=seed;const rnd=()=>(n=(n*16807)%2147483647)/2147483647,cells=new Map;for(let i=-14;i<=14;i++)for(let j=-14;j<=14;j++){const q=rnd();cells.set(i+','+j,q<.13?[0,24]:q<.2?[8,10]:q<.24?[12,24]:null)}
  const solid=p=>{if(p[1]<0)return true;const c=cells.get(floor(p[0]/2)+','+floor(p[2]/2));return !!c&&p[1]>=c[0]&&p[1]<c[1]},wide=x=>[-.9,0,.9].every(a=>[-.9,0,.9].every(b=>!solid([x[0]+a,x[1],x[2]+b])));return {rnd,solid,wide}}
const walks=(seed,each,calm=false)=>{const t=ledges(seed);for(let k=0;k<8;k++){let x;do x=[t.rnd()*44-22,2.2,t.rnd()*44-22];while(!t.wide(x));let h=t.rnd()*2*PI,s=begin({yaw:h});for(let i=0;i<300;i++){if(i%60===0)h+=(t.rnd()-.5)*2.4
  const v=[sin(h)*7,0,-cos(h)*7],to=x.map((q,j)=>q+v[j]*DT),go=t.wide(to);if(go)x=to;const w=open({hero:{x,v:go?v:[0,0,0],face:[sin(h),0,-cos(h)]},low:.4,solid:t.solid,travel:go,calm});s=step(s,still,w,DT);each(s,w,i)}}}
test('a wall in the way of the lens: it travels to its next place within a third of a second, and never jumps there',()=>{
  let trips=0;for(const seed of [3,11,29,71]){let was=null,tilt=0,inside=0;walks(seed,(s,w,i)=>{const e=sub(eyeOf(s,w),w.hero.x),q=shotOf(s,w);if(i<20){was=e;tilt=q.tilt;inside=0;return}
    const l=len(sub(e,was));assert.ok(l<1.7,`${l.toFixed(1)} m in one picture, walk ${seed}, picture ${i}`);assert.ok(abs(q.tilt-tilt)<.2,`${abs(q.tilt-tilt).toFixed(2)} rad in one picture`);if(l>.5)trips++
    inside=w.solid(eyeOf(s,w))?inside+1:0;assert.ok(inside<=20,'and it is out of the wall again at once');was=e;tilt=q.tilt})}
  assert.ok(trips>5,'the town is one where that happens: '+trips)
})

// The stretch of quay by (-65,-28) in the first town, as the city has it: squares of 2 m, how many of them the stone is high there, and a dot where it is water.
const QUAY=['811181111111111331111...','8111811111111121111.....','8999811111111111........','11111133314111..........','211111333111..........11','211111311...........1133','1111111..........1112111','11111..........111111211','11...........12111111111','..........1111311111dddd','........113311111111e111','.....111133311111111f111','...11111133188888881f111','.1111111111191111191f111']
const pierAt=(x,z)=>{const c=QUAY[-8-floor(z/2)]?.[floor(x/2)+44]??'.';return c==='.'?0:2*parseInt(c,36)},roofed=(x,z)=>z<-34?x>=-72&&x<-68:x>=(z<-32?-72:z<-30?-72:-74)&&x<-66&&z<-24&&!(z>=-28&&x>=-68),pier=p=>p[1]<0||p[1]<pierAt(p[0],p[2])||p[1]>=4&&p[1]<6&&p[2]>=-36&&roofed(p[0],p[2])
const swim=(from,way,speed,face,seconds,each)=>{let x=[from[0],-1,from[1]],s=begin({yaw:face,dist:10}),was=null;const go=[sin(way),0,-cos(way)];for(let i=0;i<seconds/DT;i++){
  const to=[x[0]+go[0]*speed*DT,-1+.25*sin(i/30),x[2]+go[2]*speed*DT],ok=!pierAt(to[0]+1.4*Math.sign(go[0]),to[2])&&!pierAt(to[0],to[2]+1.4*Math.sign(go[2])),now=ok?to:[x[0],to[1],x[2]],w=open({hero:{x:now,v:[ok?go[0]*speed:0,.5*cos(i/30),ok?go[2]*speed:0],face:go},solid:pier,travel:true})
  s=step(s,still,w,DT);const e=eyeOf(s,w);if(was&&i>5)each(len(e.map((v,k)=>v-was[k]-(now[k]-x[k]))),len(sub(e,now)),e);was=e;x=now}}
test('drifting in the water beside a quay: the lens goes over the edge like at every other wall, and stays away from their hair',()=>{
  let most=0,near=0,all=0;for(const from of [[-65,-28],[-68,-28],[-71,-31],[-62,-25]])for(let k=0;k<16;k++)for(const speed of [3,7]){let inside=0;swim(from,k*PI/8,speed,k*PI/8,5,(moved,away,e)=>{most=max(most,moved);all++;near+=away<5;inside=pier(e)?inside+1:0;assert.ok(inside<=20,'in the stone');assert.ok(e[1]>=1.3-1e-9,'in the water')})}
  assert.ok(most<2,'it was somewhere else at once, by '+most.toFixed(1)+' m');assert.ok(near/all<.01,'near their hair for '+(near/all*100).toFixed(1)+' percent of the time')
})
test('going into the water, under it, and up again: the lens keeps its place above the surface and is nowhere at once',()=>{
  let s=fresh(),was=null,most=0,under=false;for(let i=0;i<400;i++){const y=1.6-5*(i<180?i/180:max(0,2-i/180));under=under?y<-.7:y<-2.2;const w=open({hero:{x:[0,y,0],v:[0,i<180?-1.7:1.7,0],face:[0,0,-1]},solid:p=>!under&&p[1]<0,low:under?-46:1.3});if(!i)s=run(begin({yaw:0,dist:10}),still,w,1)
    s=step(s,still,w,DT);const e=eyeOf(s,w);if(was)most=max(most,len(sub(e,was)));if(y<1&&!under)assert.ok(e[1]>1.3&&e[1]<4.5,'height '+e[1]);was=e}
  assert.ok(most<.5,'by '+most.toFixed(2)+' m')
})
