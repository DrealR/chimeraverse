import test from 'node:test'
import assert from 'node:assert/strict'
import {worlds,voyage,height,dip,cell24,shadow4,makeEye,opening,mixShot,lens,turn,heart,ease} from './voyage.mjs'
import {arena,STEP} from './arena.mjs'
import {makeLook} from './look.mjs'
const deg=x=>x*180/Math.PI,trips=[];for(const a of worlds)for(const b of worlds)if(a!==b&&!a.post&&!b.post)trips.push([a,b])
const go=(a,b,o)=>voyage([a.top[0]-26,a.top[1]+70,a.top[2]],[b.top[0]-26,b.top[1]+70,b.top[2]],o)
test('every way out and every way in is one unbroken flight',()=>{
  for(const [a,b] of trips){const v=go(a,b),dt=1/60;let p=null,q=null,name=a.key+' to '+b.key,top={turn:0,push:0,jump:0}
    for(let i=0;i<=v.seconds*60;i++){const c=v.at(i*dt);for(const n of [...c.x,c.v,c.tilt,c.lean,c.wide])assert.ok(Number.isFinite(n),name)
      if(p){top.turn=Math.max(top.turn,deg(Math.abs(c.tilt-p.tilt))/dt);top.push=Math.max(top.push,Math.abs(Math.log(c.v/p.v))/dt)
        const step=Math.hypot(...c.x.map((x,k)=>x-p.x[k]));assert.ok(Math.abs(step/dt/((c.v+p.v)/2)-1)<.05,`${name}: the clock and the road disagree at ${(i*dt).toFixed(2)}`)
        if(q)top.jump=Math.max(top.jump,deg(Math.abs(c.tilt-2*p.tilt+q.tilt)))}
      q=p;p=c}
    assert.ok(top.turn<38,`${name} swings ${top.turn.toFixed(1)} degrees a second`);assert.ok(top.jump<.05,`${name} jerks ${top.jump}`);assert.ok(top.push<1.5,`${name} pushes ${top.push}`)}
})
test('it leaves and lands at flying speed, exactly where the fight is',()=>{
  for(const [a,b] of trips){const v=go(a,b),s=v.at(0),e=v.at(v.seconds);assert.ok(Math.hypot(...s.x.map((x,k)=>x-v.from[k]))<1e-6);assert.ok(Math.hypot(...e.x.map((x,k)=>x-v.to[k]))<1e-3);assert.ok(s.v<75&&e.v<75,s.v+' '+e.v);assert.ok(v.at(v.seconds/2).v>1500)}
})
test('it never cuts through a world, and it goes round the Super Atom',()=>{
  for(const [a,b] of trips){const v=go(a,b);for(let i=0;i<=600;i++){const c=v.at(i/600*v.seconds);for(const w of worlds)assert.ok(height(w,c.x)>60,`${a.key} to ${b.key} is ${height(w,c.x)} over ${w.key}`);assert.ok(Math.hypot(...c.x.map((x,k)=>x-heart.at[k]))>heart.size*1.02,'through the heart')}}
})
test('the edge of a world falls away as you climb',()=>{assert.equal(dip(6000,0),0);assert.ok(dip(6000,6000)>dip(6000,600));assert.ok(Math.abs(deg(dip(6000,6000))-60)<1e-9)})
test('the far structure is a real 24-cell: every edge the same, eight at each corner',()=>{
  assert.equal(cell24.points.length,24);assert.equal(cell24.edges.length,96);const n=Array(24).fill(0);for(const [i,j] of cell24.edges){n[i]++;n[j]++}assert.ok(n.every(x=>x===8))
  const a=shadow4(3),b=shadow4(3+1/60);assert.ok(a.every((p,i)=>Math.hypot(...p.slice(0,3).map((x,k)=>x-b[i][k]))<.02))
})
test('through a whole minute of fighting the camera turns and never snaps',()=>{
  const a=arena({seed:6,minds:[true,true]}),eye=makeEye();let p=null,q=null,worst=0,jerk=0,move=0
  for(let i=0;i<60*60;i++){a.step([null,null]);a.step([null,null]);const s=eye.fight(a.s.f[0],a.s.f[1],STEP*2);if(p){worst=Math.max(worst,deg(Math.hypot(turn(p.yaw,s.yaw),s.tilt-p.tilt)));move=Math.max(move,Math.abs(s.dist-p.dist));if(q)jerk=Math.max(jerk,deg(Math.abs(s.yaw-2*p.yaw+q.yaw)))}q=p;p=s}
  assert.ok(worst<4.5,'largest turn in a frame '+worst);assert.ok(jerk<.9,'largest change of turn '+jerk);assert.ok(move<.8,'zoom '+move)
})
test('the hand-over from fight to flight has no cut in it',()=>{
  const a=arena({seed:6,minds:[true,true]}),eye=makeEye();let shot;for(let i=0;i<600;i++){a.step([null,null]);shot=eye.fight(a.s.f[0],a.s.f[1],STEP)}
  const w=worlds[0],v=voyage(a.s.f[0].x,[worlds[1].top[0],worlds[1].top[1]+70,worlds[1].top[2]]);let last=null,before=null,worst=0
  for(let i=0;i<=240;i++){const c=v.at(i/60),s=mixShot({...shot,x:c.x},{x:c.x,yaw:v.heading,tilt:c.tilt,lean:c.lean,dist:11,wide:c.wide,side:.4},ease(i/60/3)),l=lens(s);if(last&&before)for(let k=0;k<3;k++)worst=Math.max(worst,Math.abs(l.f[k]-2*last.f[k]+before.f[k]));before=last;last=l}
  assert.ok(worst<.004,'kink '+worst)
})

test('with a wall behind you the camera finds open space, smoothly, and keeps both fighters in the picture',()=>{
  const eye=makeEye(),me={x:[0,60,0],v:[0,0,0]},rival={x:[0,60,-30],v:[0,0,0]},aspect=16/9
  const wall=p=>p[2]>4&&p[2]<6&&Math.abs(p[0])<9,open=(a,b)=>{for(let i=0;i<200;i++)if(wall(a.map((v,k)=>v+(b[k]-v)*i/200)))return false;return true}
  const seen=(shot,p)=>{const l=lens(shot),d=p.map((v,k)=>v-l.eye[k]),dot=(a,b)=>a.reduce((n,v,k)=>n+v*b[k],0),z=dot(d,l.f),{tx,ty}=opening(shot.wide,aspect),U=[l.r[1]*l.f[2]-l.r[2]*l.f[1],l.r[2]*l.f[0]-l.r[0]*l.f[2],l.r[0]*l.f[1]-l.r[1]*l.f[0]];return z>1&&Math.abs(dot(d,l.r)/z/tx)<.95&&Math.abs(dot(d,U)/z/ty)<.95}
  let last=null,most=0,shot,out=0
  const run=(n,solid)=>{for(let i=0;i<n;i++){shot=eye.fight(me,rival,1/60,{solid,aspect});if(last!==null)most=Math.max(most,Math.abs(shot.yaw-last));last=shot.yaw;if(!seen(shot,me.x)||!seen(shot,rival.x))out++}}
  run(180,()=>false);run(180,wall)
  const l=lens(shot);assert.ok(shot.dist>7,'it stands '+shot.dist.toFixed(1)+' m away');assert.ok(open(l.eye,me.x)&&open(l.eye,rival.x),'nothing between the lens and either fighter')
  run(240,()=>false);assert.ok(most<.045,'fastest turn '+(most*57.3).toFixed(2)+' degrees a picture');assert.equal(out,0,'a fighter was out of the picture '+out+' times')
})

test('a rival high above you is in the picture too, and the lens never goes under the street to look up',()=>{
  const seen=(s,p,aspect)=>{const l=lens(s),o=opening(s.wide,aspect),d=p.map((x,k)=>x-l.eye[k]),dot=a=>d.reduce((n,x,k)=>n+x*a[k],0),u=[l.r[1]*l.f[2]-l.r[2]*l.f[1],l.r[2]*l.f[0]-l.r[0]*l.f[2],l.r[0]*l.f[1]-l.r[1]*l.f[0]],z=dot(l.f);return z>.5&&Math.abs(dot(l.r)/z)<=o.tx&&Math.abs(dot(u)/z)<=o.ty}
  // At 45 degrees up the old lens could do it. At 72 and 80 it could not: it stopped at 29 degrees.
  for(const aspect of [16/9,390/520])for(const [up,off] of [[60,60],[90,30],[190,34]]){const eye=makeEye(),hand=makeLook(),me={x:[0,13,0],v:[0,0,0]},solid=p=>p[1]<0,lay=(s,x)=>hand.lay(s,{dt:1/60,hero:me.x,rival:x,aspect,steady:true,solid,low:1.3}),foe={x:[8,14,-10],v:[0,0,0]};let shot,low=9
    for(let i=0;i<60;i++)shot=lay(eye.fight(me,foe,1/60,{aspect,solid}),foe.x);for(let i=0;i<150;i++){const k=Math.min(1,i/40),x=[8,14+up*k,-10-off*k];shot=lay(eye.fight(me,{x,v:[0,0,0]},1/60,{aspect,solid}),x);low=Math.min(low,lens(shot).eye[1])}
    assert.ok(seen(shot,me.x,aspect),`you, with the rival ${up} up and ${off} away`);assert.ok(seen(shot,[8,14+up,-10-off],aspect),`the rival ${up} up and ${off} away, aspect ${aspect.toFixed(2)}`);assert.ok(low>1,'the lens at '+low.toFixed(1))}
})
test('the camera would rather stand outside than in a dark room',()=>{
  const eye=makeEye(),me={x:[0,60,0],v:[0,0,0]},rival={x:[0,60,-12],v:[0,0,0]},roof=p=>p[1]>70&&p[1]<72&&p[2]>2;let shot
  for(let i=0;i<240;i++)shot=eye.fight(me,rival,1/60,{solid:roof})
  const e=lens(shot).eye;let under=false;for(let k=1;k<18;k++)under||=roof([e[0],e[1]+k*2,e[2]]);assert.equal(under,false,'lens at '+e.map(v=>v.toFixed(1)))
})

test('thrown at any speed, in any direction, you stay in the picture and never pass through the lens',()=>{
  let near=1e9,off=0,worst=''
  for(const dir of [[0,0,1],[0,0,-1],[1,0,0],[0,1,0],[.6,-.5,.6]])for(const speed of [60,200,420]){
    const eye=makeEye(),x=[0,60,0];let v=[0,0,0]
    for(let i=0;i<150;i++){if(i===60)v=dir.map(d=>d*speed);if(i>=60&&i<110)for(let k=0;k<3;k++)x[k]+=v[k]/60;if(i===110)v=[0,0,0]
      const shot=eye.fight({x:[...x],v},{x:[x[0],60,x[2]-30]},1/60),l=lens(shot),d=x.map((a,k)=>a-l.eye[k]),len=Math.hypot(...d),ang=Math.acos(d.reduce((s,a,k)=>s+a*l.f[k],0)/len)*57.3
      near=Math.min(near,len);if(ang>off){off=ang;worst=`${dir} at ${speed}`}}
  }
  assert.ok(near>3.4,'nearest '+near.toFixed(1)+' m');assert.ok(off<30,`off the middle by ${off.toFixed(0)} degrees, thrown ${worst}`)
})
test('it takes over any picture without moving the lens, even one that looks away from you',()=>{
  const h={x:[0,60,0],v:[0,0,0]},r={x:[40,60,-30],v:[0,0,0]},far=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]))
  for(const yaw of [0,1.4,2.6,-2.2])for(const at of [[4,62,-9],[-12,55,14],[0,61,-22]]){
    const eye=makeEye();eye.fight(h,r,1/60);const shot={x:at,yaw,tilt:-.2,lean:0,wide:0,dist:8,side:1};eye.hold(shot);let was=lens(shot),most=0,now
    for(let i=0;i<240;i++){now=lens(eye.fight(h,r,1/60));most=Math.max(most,far(now.eye,was.eye));was=now}
    assert.ok(most<3,`${yaw} ${at}: ${most.toFixed(1)} m in one picture`)
    const calm=makeEye();let c;for(let i=0;i<900;i++)c=calm.fight(h,r,1/60);for(let i=0;i<660;i++)now=lens(eye.fight(h,r,1/60));assert.ok(far(now.eye,h.x)<60,'and it comes back to you')
    assert.ok(c&&(now.f[0]*(h.x[0]-now.eye[0])+now.f[1]*(h.x[1]-now.eye[1])+now.f[2]*(h.x[2]-now.eye[2]))>3,'with you before it')
  }
})
test('while two beams meet the camera comes round to the side, without a snap, so both people and the light between them are in the picture',()=>{
  const eye=makeEye(),h={x:[-45,95,0],v:[0,0,0]},r={x:[45,95,0],v:[0,0,0]},angle=s=>{const e=lens(s),f=[Math.sin(s.yaw),-Math.cos(s.yaw)],d=[r.x[0]-h.x[0],r.x[2]-h.x[2]],l=Math.hypot(...d);return Math.abs(Math.acos((f[0]*d[0]+f[1]*d[1])/l))}
  let s=null,was=null,turned=0;for(let i=0;i<240;i++)s=eye.fight(h,r,1/60,{play:true,aspect:16/9});const behind=angle(s)
  for(let i=0;i<240;i++){s=eye.fight(h,r,1/60,{play:true,aspect:16/9,across:true});if(was!==null)turned=Math.max(turned,deg(Math.abs(turn(was,s.yaw)))*60);was=s.yaw}
  assert.ok(behind<.8,`behind you at first: ${behind}`);assert.ok(angle(s)>.95,`then from the side: ${angle(s)}`);assert.ok(turned<150,`${turned} degrees a second`)
  for(let i=0;i<240;i++)s=eye.fight(h,r,1/60,{play:true,aspect:16/9});assert.ok(angle(s)<.8,'and back behind you when it is over')
})
test('beside a clash the lens stands on the side where nothing hides the place they meet, even when both fighters can be seen from the other',()=>{
  for(const at of [-1,1]){const eye=makeEye(),h={x:[-45,95,0],v:[0,0,0]},r={x:[45,95,0],v:[0,0,0]},wall=p=>Math.abs(p[0])<16&&at*p[2]>14&&at*p[2]<34;let s;for(let i=0;i<600;i++)s=eye.fight(h,r,1/60,{play:true,aspect:16/9,across:true,solid:wall})
    const e=lens(s).eye;let shut=false;for(let k=1;k<40;k++)shut||=wall(e.map((v,i)=>v+([0,95,0][i]-v)*k/40));assert.equal(shut,false,`a wall at ${at}: the lens is at ${e.map(v=>v.toFixed(0))}`)}
})
test('the wide view shows twice as much of the place around you, with both still in the picture',()=>{
  const h={x:[0,60,0],v:[0,0,0]},r={x:[30,64,-10],v:[0,0,0]},at=room=>{const eye=makeEye();let s;for(let i=0;i<360;i++)s=eye.fight(h,r,1/60,{play:true,aspect:16/9,room});const l=lens(s),{tx,ty}=opening(s.wide,16/9);for(const x of [h.x,r.x]){const o=x.map((v,k)=>v-l.eye[k]),z=o.reduce((n,v,k)=>n+v*l.f[k],0),q=Math.abs(o.reduce((n,v,k)=>n+v*l.r[k],0))/z/tx;assert.ok(z>0&&q<.9,`${room}: ${q}`)}return Math.hypot(...h.x.map((v,k)=>v-l.eye[k]))*ty}
  assert.ok(at(2)>1.6*at(1),`${at(1)} ${at(2)}`)
})
test('close beside a saber that tumbles: near, both in the picture while they are near each other, and no snap',()=>{
  const eye=makeEye();let last=null;for(let i=0;i<120;i++){const u=i/60,h={x:[0,60-9*u*u,0],v:[0,-18*u,0]},r={x:[4+6*u,60+3*u,-3],v:[6,3,0]},shot=eye.fight(h,r,1/60,{aspect:16/9,across:true,most:15}),l=lens(shot),o=h.x.map((v,k)=>v-l.eye[k]),z=o.reduce((n,v,k)=>n+v*l.f[k],0)
    if(i>30){assert(z>2&&z<19,'near it: '+z);assert(last===null||Math.abs(shot.yaw-last)<.06,'no snap');last=shot.yaw}}
})
test('a clash across a wide gap is seen from the side, and near enough to yours to see who it is',()=>{
  for(const gap of [30,60,90,120]){const eye=makeEye(),h={x:[0,60,0],v:[0,0,0]},r={x:[gap,62,0],v:[0,0,0]};let s;for(let i=0;i<360;i++)s=eye.fight(h,r,1/60,{play:true,aspect:16/9,across:true})
    const l=lens(s),ty=opening(s.wide,16/9).ty,size=x=>4.16/(2*Math.hypot(...x.map((v,k)=>v-l.eye[k]))*ty),off=Math.abs(turn(s.yaw,Math.PI/2));assert.ok(off>.55,`${gap} m: side on, ${off}`);assert.ok(size(h.x)>(gap>100?.065:gap>60?.09:.13),`${gap} m: ${size(h.x)}`)
    for(const x of [h.x,r.x]){const o=x.map((v,k)=>v-l.eye[k]),z=o.reduce((n,v,k)=>n+v*l.f[k],0),q=Math.abs(o.reduce((n,v,k)=>n+v*l.r[k],0))/z/opening(s.wide,16/9).tx;assert.ok(z>0&&q<.8,`${gap} m: both are in the picture, ${q}`)}}
})
