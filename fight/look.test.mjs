import test from 'node:test'
import assert from 'node:assert/strict'
import {makeLook,REST,LOW,HIGH,CLOSE,SHARE,TALL} from './look.mjs'
import {lens,opening,makeEye,turn} from './voyage.mjs'
import {read} from './stroke.mjs'
const {hypot,abs,min,max,sin,cos,PI,sqrt}=Math
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],add=(a,b,s=1)=>a.map((v,i)=>v+b[i]*s),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const near=(a,b,e,say)=>assert.ok(abs(a-b)<=e,`${say??''} ${a} is not ${b} within ${e}`)
const random=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647
// The picture, worked out here from the lens alone, so the camera law is not marking its own work.
const spotOf=(shot,p,[W,H])=>{const l=lens(shot),up=cross(l.r,l.f),d=sub(p,l.eye),z=dot(d,l.f),{tx,ty}=opening(shot.wide,W/H),a=dot(d,l.r)/z,b=dot(d,up)/z,c=cos(shot.lean),s=sin(shot.lean);return {x:(1+(a*c+b*s)/tx)/2*W,y:(1-(b*c-a*s)/ty)/2*H,z}}
// Which far place is under a point of the picture.
const under=(shot,[x,y],[W,H])=>{const l=lens(shot),up=cross(l.r,l.f),{tx,ty}=opening(shot.wide,W/H),A=(x/W*2-1)*tx,B=(1-y/H*2)*ty,c=cos(shot.lean),s=sin(shot.lean),a=A*c-B*s,b=A*s+B*c;return add(l.eye,add(add(l.f,l.r,a),up,b),1e7)}
const heights=(shot,hero,size)=>TALL/(2*opening(shot.wide,size[0]/size[1]).ty*spotOf(shot,hero,size).z)
const base=(o={})=>({x:[4,30,6],yaw:.4,tilt:-.1,lean:0,dist:14,wide:.1,side:1,...o}),hero=[4.5,31,5],rival=[13,32,-9]
const scene=(o={})=>({dt:1/60,hero,rival,aspect:390/557,...o})
const sizes=[[390,557],[360,488],[844,390],[912,720]]
// One finger along a path of [seconds, x, y].
const finger=(h,id,path,[w,H],o={})=>{const out=[];path.forEach(([t,x,y],i)=>{const a=i?h.move(id,x,y,t):h.down(id,x,y,t,{w,h:H,...o});if(a)out.push(a)});const e=h.up(id,path.at(-1)[0]+.005,o);if(e)out.push(e);return out}
const swing=(x,y,dx,dy,seconds,n=24,wait=0)=>[[0,x,y],...Array.from({length:n},(_,i)=>{const u=(i+1)/n,s=u*u*u*(10-15*u+6*u*u);return [wait+u*seconds,x+dx*s,y+dy*s]})] // how a hand really moves: slow, quick, slow

// ------------------------------------------------------------- fingers
test('two fingers spread at the middle of the picture never move the stick and never strike, at every size we tried',()=>{
  for(const [w,h] of sizes){const L=makeLook(),y=h*.47,d=min(w,h)*.151,a=w*.28,b=w*.59,watching=true
    assert.equal(L.down(1,a,y,1,{w,h,watching}),null);assert.equal(L.down(2,b,y,1,{w,h,watching}),null)
    for(const [t,k,dy] of [[1.028,.18,2],[1.06,.62,8]]){for(const [i,x] of [[1,a-d*k],[2,b+d*k]]){assert.equal(L.move(i,x,y+dy,t),null);assert.ok(!L.stick?.on,'no stick');assert.equal(L.ink,null)}}
    assert.equal(L.stick,null);const A=base(),B=L.lay(A,scene({aspect:w/h}))
    near(heights(B,hero,[w,h])/heights(A,hero,[w,h]),(b-a+1.24*d)/(b-a),.02,'the fighter grows as far as the fingers spread')
    assert.equal(L.up(1,1.08,{watching}),null);assert.equal(L.up(2,1.08,{watching}),null);assert.equal(L.tick(1,{watching}),null)
  }
})
test('a 22 ms flick strikes, and the same road in 220 ms looks',()=>{
  for(const [w,h] of sizes){const d=min(w,h)*.151,x=w*.685,y=h*.5,road=ms=>[[0,x,y],[ms/2000,x-12,y+1],[ms/1000,x-d,y+5]]
    const L=makeLook();L.down(1,x,y,0,{w,h});L.move(1,x-12,y+1,.011);assert.ok(L.ink?.length>1,'the line is drawn while it is quick');L.move(1,x-d,y+5,.022);const hit=L.up(1,.029);assert.equal(read(hit.strike.map(([a,b,t])=>[a,-b,t])).shape,'left');assert.equal(L.ink,null)
    const S=makeLook();assert.deepEqual(finger(S,1,road(220),[w,h]),[]);const A=base(),B=S.lay(A,scene({aspect:w/h}));assert.ok(hypot(...sub(lens(A).f,lens(B).f))>.1,'and the view turned')
  }
})
test('a hand speeds up and slows down: flicks of every length strike and unhurried drags look',()=>{
  for(const size of sizes)for(const dir of [[1,0],[-1,0],[0,-1],[.7,.7]])for(const wait of [0,.4]){
    for(const [px,s] of [[60,.09],[110,.12],[160,.16],[220,.2]]){const out=finger(makeLook(),1,swing(size[0]*.7,size[1]*.5,dir[0]*px,dir[1]*px,s,max(4,Math.round(s*90)),wait),size);assert.equal(out.length,1,`${px} px in ${s}`);assert.ok(out[0].strike)
      assert.ok(read(out[0].strike.map(([a,b,t])=>[a,-b,t])).speed>.6/s,'resting first does not make it a weak one')}
    for(const [px,s] of [[40,.4],[90,.4],[150,.6],[250,.9],[300,1.4]])assert.deepEqual(finger(makeLook(),1,swing(size[0]*.7,size[1]*.5,dir[0]*px,dir[1]*px,s,Math.round(s*60),wait),size),[],`${px} px in ${s}`)
  }
})
test('a drawn shape is still a shape, corners and all',()=>{
  const leg=(pts,s)=>{const out=[[0,...pts[0]]];let t=0;for(let i=1;i<pts.length;i++)for(let k=1;k<=8;k++){const u=k/8,m=u*u*(3-2*u);out.push([t+u*s,pts[i-1][0]+(pts[i][0]-pts[i-1][0])*m,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*m]);if(k===8)t+=s}return out}
  const ring=Array.from({length:33},(_,i)=>[i/32*.45,280+55*sin(i/32*2*PI),250-55*cos(i/32*2*PI)])
  for(const [name,path] of [['circle',ring],['triangle',leg([[230,300],[280,200],[330,300],[230,300]],.17)],['zed',leg([[230,200],[330,200],[230,300],[330,300]],.17)],['square',leg([[230,200],[330,200],[330,300],[230,300],[230,200]],.15)]]){
    const out=finger(makeLook(),1,path,[390,557]);assert.equal(out.length,1,name);assert.equal(read(out[0].strike.map(([a,b,t])=>[a,-b,t])).shape,name)}
})
test('an unhurried circle on a phone is a look, so a shape has to be brisk',()=>assert.deepEqual(finger(makeLook(),1,Array.from({length:33},(_,i)=>[i/32*.9,280+55*sin(i/32*2*PI),250-55*cos(i/32*2*PI)]),[390,557]),[]))
test('left thumb flies while the right one strikes, looks, or does both in turn',()=>{
  const L=makeLook(),w=390,h=557;L.down(1,80,300,0,{w,h});L.move(1,80,250,.1);assert.deepEqual([L.stick.on,L.stick.dx,L.stick.dy],[true,0,-50])
  L.down(2,300,280,1,{w,h});L.move(2,280,280,1.01);L.move(2,220,280,1.03);assert.ok(L.up(2,1.035).strike);assert.ok(L.stick.on)
  L.down(3,300,280,2,{w,h});for(let i=1;i<12;i++)assert.equal(L.move(3,300-i*6,280,2+i*.03),null);assert.equal(L.ink,null);assert.equal(L.up(3,2.4),null);assert.ok(L.stick.on)
  assert.notEqual(L.lay(base(),scene()).yaw,base().yaw);L.up(1,3);assert.equal(L.stick,null)
})
test('two thumbs that land in the same instant are still two thumbs if only one of them moves',()=>{
  const L=makeLook(),w=390,h=557;L.down(1,80,300,0,{w,h});L.down(2,300,300,.02,{w,h});for(let i=1;i<8;i++)L.move(1,80,300-i*6,.02+i*.016)
  assert.ok(L.stick.on);assert.equal(L.stick.dy,-42);L.move(2,270,300,.2);L.move(2,220,300,.215);assert.ok(L.up(2,.22).strike)
})
test('a pinch so quick that each finger comes in one leap is still a pinch',()=>{
  for(const [w,h] of sizes)for(const first of [1,2]){const L=makeLook(),A=base(),y=h*.5,d=min(w,h)*.095,a=w*.28,b=w*.59,q=scene({aspect:w/h}),to={1:a-d,2:b+d};L.lay(A,q);L.down(1,a,y,0,{w,h});L.down(2,b,y,0,{w,h})
    for(const i of [first,3-first]){assert.equal(L.move(i,to[i],y+5,.032),null);assert.equal(L.stick,null);assert.equal(L.ink,null)}assert.ok(heights(L.lay(A,q),hero,[w,h])>1.1*heights(A,hero,[w,h]))}
})
test('two thumbs down together, and a flick so quick it is one leap and gone, is a flick',()=>{const L=makeLook();L.down(1,80,300,0,{w:390,h:557});L.down(2,300,300,.02,{w:390,h:557});assert.equal(L.move(2,240,300,.036),null);assert.ok(L.up(2,.04).strike);assert.ok(L.stick)})
test('a second finger on the right ends the strike the first was drawing, and the one left behind only looks',()=>{
  const L=makeLook(),w=390,h=557;L.down(1,250,280,0,{w,h});L.move(1,270,280,.011);assert.ok(L.ink);L.down(2,340,280,.02,{w,h});assert.equal(L.ink,null)
  for(let i=1;i<9;i++){assert.equal(L.move(1,270-i*5,280,.02+i*.01),null);assert.equal(L.move(2,340+i*4,280,.02+i*.01),null)}
  assert.equal(L.up(2,.12),null);assert.equal(L.move(1,150,280,.13),null);assert.equal(L.move(1,60,280,.14),null);assert.equal(L.up(1,.15),null);assert.equal(L.tick(1),null)
})
test('a finger the browser takes away never strikes',()=>{const L=makeLook();L.down(1,300,280,0,{w:390,h:557});L.move(1,250,280,.01);L.drop(1);assert.equal(L.ink,null);assert.equal(L.tick(1),null);assert.equal(L.up(1,.1),null)})
test('the finger that holds the pin looks and never strikes, however quick',()=>{const L=makeLook(),A=base();assert.deepEqual(finger(L,1,[[0,195,340],[.01,150,340],[.02,90,340]],[390,557],{look:true}),[]);assert.ok(abs(L.lay(A,scene({w:0,steady:false})).yaw-A.yaw)>.2)})
test('every tap jabs, and the second of two faces the rival as well',()=>{
  const L=makeLook(),o={w:390,h:557},tap=(t,x=300,y=280,q={})=>{L.down(1,x,y,t,{...o,...q});return L.up(1,t+.05,q)}
  assert.deepEqual(tap(1),{tap:true});assert.equal(L.facing,false);assert.deepEqual(tap(1.2),{tap:true});assert.equal(L.facing,true)
  const F=makeLook();F.down(1,300,280,0,o);F.up(1,.05);F.down(1,300,280,.5,o);F.up(1,.55);assert.equal(F.facing,false,'half a second apart is two taps, not one double');F.down(1,200,280,.7,o);F.up(1,.75);assert.equal(F.facing,false,'nor is a tap somewhere else')
  F.down(1,300,280,3,o);assert.equal(F.up(1,3.8),null,'and a thumb that rested was not a tap')
})
test('while you only watch, two taps turn the view and leave the fight alone, and one tap takes over',()=>{
  const L=makeLook(),q={watching:true},o={w:390,h:557,...q},tap=t=>{L.down(1,300,280,t,o);return L.up(1,t+.042,q)}
  assert.equal(tap(1),null);assert.equal(tap(1.15),null);assert.equal(L.facing,true);assert.equal(L.tick(1,q),null)
  assert.equal(tap(5),null);assert.equal(L.tick(.2,q),null);assert.deepEqual(L.tick(.2,q),{tap:true});assert.equal(L.tick(.5,q),null)
})
test('a thumb set down on the left only takes over once it pushes or stays',()=>{
  const o={w:390,h:557,watching:true},L=makeLook();L.down(1,80,300,0,o);assert.equal(L.stick.on,false);L.move(1,80,295,.02);assert.equal(L.stick.on,false);L.move(1,80,288,.04);assert.equal(L.stick.on,true)
  const S=makeLook();S.down(1,80,300,0,o);S.tick(.1);assert.equal(S.stick.on,false);S.tick(.1);assert.equal(S.stick.on,true)
})
test('a flick that stops with the thumb still down strikes then, and the thumb can look from there',()=>{
  const L=makeLook();L.down(1,300,280,0,{w:390,h:557});L.move(1,280,280,.012);L.move(1,230,280,.05);assert.equal(L.tick(.1),null);const hit=L.tick(.1);assert.ok(hit.strike);assert.equal(L.tick(1),null);assert.equal(L.ink,null);const A=base(),B=L.lay(A,scene());assert.equal(B.yaw,A.yaw)
  L.move(1,180,280,2);assert.notEqual(L.lay(A,scene()).yaw,A.yaw);assert.equal(L.up(1,2.1),null)
})
test('a quick start that goes on and on in a line was a look, and the view catches up without a jump',()=>{
  const L=makeLook(),A=base();L.down(1,360,280,0,{w:390,h:557});let was=A.yaw,most=0,struck=null;for(let i=1;i<=50;i++){struck??=L.move(1,360-i*6,280,i/60);const y=L.lay(A,scene()).yaw;most=max(most,abs(y-was));was=y}
  assert.equal(struck,null);assert.equal(L.up(1,.86),null);assert.ok(abs(was-A.yaw)>.6);assert.ok(most<.25,`${most} in one picture`)
})

// ------------------------------------------------------------- the view
test('untouched, the camera is the one that was there, not a copy of it',()=>{const L=makeLook(),A=base({dist:9});assert.equal(L.lay(A,scene({rival:[90,31,5]})),A)})
test('one to one: the far place under the thumb stays under the thumb',()=>{
  const r=random(7);for(const size of sizes)for(let n=0;n<60;n++){
    const L=makeLook(),A=base({yaw:r()*7-3,tilt:r()*.9-.5,wide:r(),lean:r()*.3-.15}),q=scene({aspect:size[0]/size[1]});let x=size[0]*(.45+.5*r()),y=size[1]*(.2+.6*r()),t=0
    L.down(1,x,y,0,{w:size[0],h:size[1],look:true});let shot=L.lay(A,q);const mark=under(shot,[x,y],size)
    for(let k=0;k<6;k++){x+=(r()-.5)*70;y+=(r()-.5)*50;t+=.05;L.move(1,x,y,t);shot=L.lay(A,q)}
    const at=spotOf(shot,mark,size);near(at.x,x,.02,'across');near(at.y,y,.02,'up')
  }
})
test('that check can fail: turning by a plain share of the picture leaves the thumb behind',()=>{
  const size=[390,557],A=base(),mark=under(A,[340,280],size),{tx}=opening(A.wide,size[0]/size[1]),B={...A,yaw:A.yaw+Math.atan(tx)*2*200/390};assert.ok(abs(spotOf(B,mark,size).x-140)>5)
})
test('one thumb goes round you: your fighter keeps its place and its size',()=>{
  for(const size of sizes){const L=makeLook(),A=base(),q=scene({aspect:size[0]/size[1]});L.lay(A,q);L.down(1,size[0]*.8,200,0,{w:size[0],h:size[1],look:true});L.move(1,size[0]*.5,240,.3);const B=L.lay(A,q),a=spotOf(A,hero,size),b=spotOf(B,hero,size);assert.ok(abs(B.yaw-A.yaw)>.2);for(const k of ['x','y','z'])near(b[k],a[k],1e-6,k)}
})
test('two fingers go round the middle of the fight, and it keeps its place',()=>{
  const size=[844,390],L=makeLook(),o={w:844,h:390},A=base(),q=scene({aspect:844/390}),gap=sub(rival,hero),l=hypot(...gap),z=dot(sub(hero,lens(A).eye),lens(A).f),mid=add(hero,gap,min(.5*l,.35*z)/l)
  L.down(1,400,150,0,o);L.down(2,520,150,.4,o);L.lay(A,q);L.move(1,498,150,.5);L.move(2,618,150,.5);const B=L.lay(A,q),a=spotOf(A,mid,size),b=spotOf(B,mid,size);near(b.x,a.x,1e-6);near(b.y,a.y,1e-6);near(abs(B.yaw-A.yaw),98/195,1e-9,'one radian for half the short side');near(heights(B,mid,size),heights(A,mid,size),1e-9)
})
test('a pinch stops at arm’s length and at the edge of the fight, and turns round at once',()=>{
  const L=makeLook(),size=[390,557],A=base(),o={w:390,h:557};L.down(1,250,200,0,o);L.down(2,300,200,.3,o);let t=.4;const to=g=>{L.move(1,250-(g-50)/2,200,t+=.02);L.move(2,300+(g-50)/2,200,t);return spotOf(L.lay(A,scene()),hero,size).z}
  for(const g of [120,400,3000])to(g);near(to(3000),CLOSE,1e-6);assert.ok(to(1500)>CLOSE*1.9,'no wasted travel');for(const g of [300,60,30,24])to(g);near(to(24),90,1e-6)
  assert.ok(TALL/(2*opening(1,390/557).ty*CLOSE)>=1/6,'pinched right in, the fighter is at least a sixth of the picture whatever the speed')
})
test('it never flips, and a thumb pushed past the end turns round at once',()=>{
  const r=random(3),size=[390,557];for(let n=0;n<40;n++){const L=makeLook(),A=base({tilt:r()*1.4-.95});let shot=A;for(let k=0;k<30;k++){L.down(1,200,280,k,{w:390,h:557,look:true});L.move(1,200+(r()-.5)*380,280+(n%2?1:-1)*270*r(),k+.1);shot=L.lay(A,scene());L.up(1,k+.2);assert.ok(shot.tilt<=HIGH+1e-9&&shot.tilt>=LOW-1e-9,String(shot.tilt));const l=lens(shot);assert.ok(cross(l.r,l.f)[1]>.3,'the sky stays up')}
    const back=n%2?-1:1;L.down(1,200,280,50,{w:390,h:557,look:true});L.move(1,200,280+back*30,50.1);assert.ok(abs(L.lay(A,scene()).tilt-shot.tilt)>.03)}
})
const box=(x0,x1,y1,z0,z1)=>p=>p[1]<0||p[0]>x0&&p[0]<x1&&p[1]<y1&&p[2]>z0&&p[2]<z1
test('it never goes underground or inside a wall, wherever the thumb pulls it',()=>{
  const r=random(11),solid=p=>box(8,30,60,-40,40)(p)||box(-60,40,50,14,40)(p)||box(-60,-9,20,-30,8)(p);let touched=0
  for(let n=0;n<30;n++){const L=makeLook(),me=[0,3+r()*30,0],q=scene({hero:me,rival:[-3,4,-20],solid});let A=base({x:add(me,[r()*2,0,1]),yaw:r()*6,dist:8+r()*16})
    for(let k=0;k<120;k++){if(k%20===0)L.down(1,200,280,k,{w:390,h:557,look:true});L.move(1,200+150*sin(k*.3+n),280+160*sin(k*.21),k+.01);if(k%20===19)L.up(1,k+.5);const free=lens(makeLook().lay(A,{...q,solid:()=>false,low:-1e9})).eye,e=lens(L.lay(A,q)).eye;if(solid(free))touched++;assert.ok(!solid(e),`${e}`);assert.ok(e[1]>=1.3-1e-9)}}
  assert.ok(touched>100,'the walls were really in the way '+touched)
})
test('coming out from behind a wall is slow, going in front of it is at once',()=>{
  const L=makeLook(),me=[0,20,0],A=base({x:me,yaw:0,tilt:0,dist:16,side:0}),q=scene({hero:me,rival:[0,20,-40]});L.lay(A,q);const z=s=>dot(sub(me,lens(s).eye),lens(s).f),wall={...q,solid:p=>p[2]>9&&p[2]<40},a=z(L.lay(A,wall));assert.ok(a<9&&a>7.5,String(a));let was=a;for(let i=0;i<120;i++){const now=z(L.lay(A,q));assert.ok(now>=was-1e-9&&now-was<.5);was=now}near(was,z(A),.01)
})
test('three seconds after the last finger leaves, it eases home the short way and ends exactly there',()=>{
  const L=makeLook(),A=base();for(let k=0;k<9;k++){L.down(1,60,280,k,{w:390,h:557,look:true});L.move(1,380,250,k+.1);L.lay(A,scene());L.up(1,k+.2)} // more than one whole turn
  const away=s=>{const d=lens(s).f,f=lens(A).f;return hypot(...sub(d,f))},there=away(L.lay(A,scene()));assert.ok(there>.3);let t=0;for(;t<REST-.1;t+=1/60)near(away(L.lay(A,scene())),there,1e-9,'it waits for you');let was=there,shot,turned=0,y=null
  for(;t<REST+6;t+=1/60){shot=L.lay(A,scene());const now=away(shot);assert.ok(now<=was+1e-9,'and never swings wide');was=now;if(y!==null)turned+=abs(turn(y,shot.yaw));y=shot.yaw}
  assert.ok(turned<=PI+.01,`${turned}`);assert.equal(shot,A)
})
test('while you look the view stays where you put it, whatever the fight does',()=>{
  const L=makeLook();let A=base();const q=scene({steady:true});L.lay(A,q);L.down(1,300,280,0,{w:390,h:557,look:true});L.move(1,250,280,.1);const put=L.lay(A,q);for(let i=1;i<100;i++){A=base({yaw:.4+i*.04,tilt:-.1-i*.002,dist:14+i*.1});const s=L.lay(A,q);near(cos(s.yaw-put.yaw),1,1e-12);near(s.tilt,put.tilt,1e-9)}
})
test('two taps: the rival is in the picture within six tenths of a second, wherever they were',()=>{
  const r=random(23);for(const size of sizes)for(let n=0;n<60;n++){const L=makeLook(),me=[0,60,0],a=r()*7,d=8+r()*200,e=r()*1.6-.8,foe=add(me,[sin(a)*d*cos(e),d*sin(e)*.6,cos(a)*d*cos(e)]),A=base({x:add(me,[.5,-1,1]),yaw:r()*7,tilt:-.1}),q=scene({hero:me,rival:foe,aspect:size[0]/size[1],steady:true});L.lay(A,q);L.face();let s;for(let i=0;i<36;i++)s=L.lay(A,q);const p=spotOf(s,foe,size);assert.ok(p.z>0&&p.x>0&&p.x<size[0]&&p.y>0&&p.y<size[1],JSON.stringify(p))}
})
test('while you wait at the door the lens goes no nearer, and it sets off when you come in',()=>{
  const l=makeLook(),b=base({dist:26}),o=scene({steady:true,through:true});for(let i=0;i<30;i++)assert.deepEqual(l.lay(b,{...o,waits:true}),b);let shot;for(let i=0;i<60;i++)shot=l.lay(b,o);assert.ok(shot.dist<b.dist-1,String(shot.dist))
})
test('up close your fighter is a sixth of the picture or more, with the real camera, at every size',()=>{
  for(const size of sizes)for(const gap of [3,6,10])for(const way of [0,1.1,2.4])for(const speed of [0,120,620]){const L=makeLook(),eye=makeEye(),v=[speed,0,0];let s;for(let i=0;i<90;i++){const me=[i*speed/60,60,0],foe=add(me,[sin(way)*gap,1,-cos(way)*gap]);const q={dt:1/60,hero:me,rival:foe,aspect:size[0]/size[1],steady:true};s=L.lay(eye.fight({x:me,v},{x:foe,v},1/60,{aspect:q.aspect}),q);if(i===89){assert.ok(heights(s,me,size)>=SHARE-1e-9,`${size} gap ${gap} speed ${speed}: ${heights(s,me,size)}`);for(const p of [me,foe]){const at=spotOf(s,p,size);assert.ok(at.z>0&&at.x>0&&at.x<size[0]&&at.y>0&&at.y<size[1],'both of them are still in the picture '+JSON.stringify(at))}}}}
})
test('it sees a clash coming: a rival who crosses the sky at you finds you near your full size',()=>{
  // From a real fight: the lens stands 41 m off, they wait 84 m away and come at 240 m/s, .31 s to within 10 m. By hand: a glide at 14
  // a second has (1+4.3)e^-4.3 = 7% of the way left by then, so you are at .86 of the size you will have or a little less. It used to be .4.
  const come=(size,side)=>{const L=makeLook(),me=[0,60,0],A=base({x:me,yaw:0,tilt:0,dist:41,side:0}),see=foe=>L.lay(A,scene({hero:me,rival:foe,aspect:size[0]/size[1],steady:true}));for(let i=0;i<60;i++)see([side,60,-84])
    let least=null,same=true;for(let z=-84;z<84;z+=4){const foe=[side,60,z],s=see(foe);same&&=s===A;if(least===null&&hypot(...sub(foe,me))<=10)least=heights(s,me,size)}return {least,same}}
  for(const size of sizes){const {least}=come(size,0);assert.ok(least>=.8*SHARE,`${size}: ${(least/SHARE).toFixed(2)} of a sixth`)}
  for(const size of sizes)assert.ok(come(size,45).same,'one who will pass wide of you brings nothing closer')
})
test('it opens again before they part: coming near you never puts out of the picture a rival the camera of the fight still held',()=>{
  for(const size of sizes){let held=0,lost=0;for(const way of [.5,1.1,1.6,2.1,-.8,-1.4]){const L=makeLook(),me=[0,60,0],A=base({x:me,yaw:0,tilt:0,dist:41,side:0}),inside=s=>foe=>{const p=spotOf(s,foe,size);return p.z>0&&p.x>0&&p.x<size[0]&&p.y>0&&p.y<size[1]}
    for(let k=-24;k<24;k++){const foe=[sin(way)*k*4,62,-cos(way)*k*4],s=L.lay(A,scene({hero:me,rival:foe,aspect:size[0]/size[1],steady:true}));if(k>-20&&inside(A)(foe)){held++;if(!inside(s)(foe))lost++}}}
    assert.ok(held>40&&lost<=held*.05,`${size}: lost in ${lost} of ${held}`)}
})
test('on the door the look turns where you stand, and the way in carries on',()=>{
  const L=makeLook(),A=base({side:.4});L.down(1,195,340,0,{w:390,h:557,look:true});L.move(1,140,340,.1);const B=L.lay(A,scene({w:0,steady:false}));for(let k=0;k<3;k++)near(lens(B).eye[k],lens(A).eye[k],1e-9);assert.ok(abs(B.yaw-A.yaw)>.1)
  const on=base({side:.4,x:[4,30,-20],yaw:.6}),C=L.lay(on,scene({w:0,steady:false}));near(C.yaw-on.yaw,B.yaw-A.yaw,1e-9);for(let k=0;k<3;k++)near(lens(C).eye[k],lens(on).eye[k],1e-9)
})
test('on the way in there is nothing near to walk to, so two fingers bring the picture closer like a glass',()=>{
  const size=[390,557],o={w:390,h:557},A=base({side:0}),q=scene({w:0,steady:false}),L=makeLook();L.lay(A,q);L.down(1,109,260,0,o);L.down(2,230,260,.01,o);L.move(1,79,260,.05);L.move(2,260,260,.05);const B=L.lay(A,q);near(B.glass,181/121,.01);for(let k=0;k<3;k++)near(lens(B).eye[k],lens(A).eye[k],1e-9)
  L.up(1,.1);L.up(2,.1);const seen=(shot,p)=>{const g=shot.glass??1,at=spotOf(shot,p,size);return {x:(at.x-195)*g+195,y:(at.y-278.5)*g+278.5}},far=(shot,x,y)=>under(shot,[(x-195)/(shot.glass??1)+195,(y-278.5)/(shot.glass??1)+278.5],size)
  L.down(3,300,280,1,{...o,look:true});let C=L.lay(A,q);const mark=far(C,300,280);L.move(3,240,300,1.1);C=L.lay(A,q);const at=seen(C,mark);near(at.x,240,.05,'still one to one through the glass');near(at.y,300,.05);L.up(3,1.2)
  let was=C.glass;for(let i=1;i<=20;i++){const s=L.lay(A,{...q,w:i/20}),g=s.glass??1;assert.ok(g<=was+1e-9);was=g}assert.equal(was,1,'and once you are there it is plain sight again')
})
test('keys, a wheel and a stick turn and zoom the same view, and it rests and goes home the same way',()=>{
  const L=makeLook(),A=base();L.lay(A,scene());L.turn(.5,.1);L.zoom(.8);const B=L.lay(A,scene());near(B.yaw,A.yaw+.5,1e-9);near(B.tilt,A.tilt+.1,1e-9);near(spotOf(B,hero,[390,557]).z,spotOf(A,hero,[390,557]).z*.8,1e-9);let s;for(let t=0;t<REST+7;t+=1/60)s=L.lay(A,scene());assert.equal(s,A)
})
test('a jump of light moves you, not the lens, even while you look',()=>{
  const L=makeLook(),A=base(),q=scene({steady:true});L.lay(A,q);L.turn(.4,0);const e=lens(L.lay(A,q)).eye,to=add(hero,[60,10,-30]);L.jump();const l=lens(A),kept={...A};const s=L.lay(kept,{...q,hero:to});near(hypot(...sub(lens(s).eye,l.eye)),0,45,'near where the lens was');assert.ok(hypot(...sub(lens(s).eye,to))>40);assert.ok(e)
})
test('numbers that are not numbers are refused quietly',()=>{const L=makeLook(),A=base();for(const [x,y,t] of [[NaN,1,1],[1,Infinity,1],[1,1,NaN]]){assert.equal(L.down(1,x,y,t,{w:390,h:557}),null);assert.equal(L.move(1,x,y,t),null)}assert.equal(L.up(1,1),null);L.turn(NaN,0);L.zoom(NaN);L.zoom(0);assert.equal(L.lay(A,scene({rival:[90,31,5]})),A)})
test('it knows how long every hand has been away, and whether the view is home',()=>{
  const L=makeLook(),A=base(),q=scene();L.lay(A,q);assert.ok(L.still>REST&&L.home,'nobody has touched it yet')
  const rest=(s,yes)=>{for(let t=0;t<s;t+=1/60){L.lay(A,q);if(yes!==undefined)assert.equal(L.still>REST,yes)}}
  L.down(1,300,300,0,{w:390,h:557});assert.equal(L.still,0,'at once, before the next picture');rest(8,false);L.up(1,8);assert.equal(L.still,0);rest(REST-.1,false);assert.ok(L.home,'a resting finger moved nothing');rest(.2);assert.ok(L.still>REST)
  for(const hand of [()=>L.turn(.3,0),()=>L.zoom(.8),()=>L.face()]){rest(12);assert.ok(L.home&&L.still>REST);hand();assert.equal(L.still,0);L.lay(A,q);L.lay(A,q);assert.equal(L.home,false);rest(12);assert.ok(L.home)}
  L.turn(0,0);assert.ok(L.still>REST,'a stick at rest is no hand')
})
test('fresh: the next camera starts from the picture it is given, with nothing left over from the last one',()=>{
  const L=makeLook(),far=base({dist:40}),near_=base({dist:9});for(let i=0;i<60;i++)L.lay(far,scene());const s=L.lay(near_,scene({dt:0}));assert.notEqual(s,near_,'the size rule is still easing');L.fresh();assert.equal(L.lay(near_,scene({dt:0})),near_)
})
