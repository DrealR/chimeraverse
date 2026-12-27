// The Games on the real page, without a screen: start, stand by one, be one, let go, and the way in from the square.
import test from 'node:test'
import assert from 'node:assert/strict'
import '../first.mjs'
import {openPage} from '../fakepage.mjs'
import {makeEye,onScreen,room} from './camera.mjs'
import {crew,CREW} from './stage.mjs'
import {doorstep,TABLE} from './door.mjs'
import {beside,worth,faces} from './page.mjs'
import {crossed} from './borrow.mjs'
import {begin,step,eyeOf} from '../freelook.mjs'
import {line} from './words.mjs'
import {FIGURES} from './signs.mjs'
import {KEYS} from './ways.mjs'
const {hypot}=Math

test('the one you stand by stays well inside the picture, wherever the other one is',()=>{
  for(let a=0;a<6.2;a+=.3)for(const d of [12,60,170])for(const up of [-50,0,60]){const eye=makeEye(),who=[0,80,0],foe=[d*Math.sin(a),80+up,d*Math.cos(a)];let cam
    for(let k=0;k<90;k++)cam=eye.frame({who,foe,id:1,aspect:1.78,dt:1/60});const p=onScreen(cam,who,1.78);assert.ok(p.on&&Math.abs(p.x)<.75&&Math.abs(p.y)<.66,`${a.toFixed(1)} ${d} ${up}: ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)}
})
test('all of them are in the picture when you stand by nobody',()=>{
  const all=Array.from({length:30},(_,k)=>[118*Math.sin(k*.21),20+k%5*20,118*Math.cos(k*.21)]);for(const aspect of [1.78,.56]){const cam=makeEye().frame({all,id:-1,aspect,dt:1/60});assert.ok(all.filter(p=>onScreen(cam,p,aspect).on).length>=28,`${aspect}`)}
})
test('however fast they go, the one you follow never slips out of the picture, and the eye does not jump for it',()=>{
  for(const playing of [true,false])for(const near of [18,90,null]){const eye=makeEye(),v=300;let who=[0,90,0],way=0,lost=0,most=0,last=null,far=0
    for(let k=0;k<1200;k++){if(k%40===0)way+=1.9;who=[who[0]+Math.sin(way)*v/60,90+30*Math.sin(k/50),who[2]+Math.cos(way)*v/60];const foe=near?[who[0]+near*Math.sin(k/23),who[1]+near*.4*Math.sin(k/31),who[2]+near*Math.cos(k/23)]:null
      const cam=eye.frame({who,foe,id:1,playing,pace:v,aspect:1.78,dt:1/60});if(k<30){last=cam.eye;continue}const q=onScreen(cam,who,1.78);if(!(q.z>1&&Math.abs(q.x)<.86&&Math.abs(q.y)<.8))lost++;most=Math.max(most,Math.abs(q.x),Math.abs(q.y));far=Math.max(far,hypot(...cam.eye.map((x,j)=>x-last[j])));last=cam.eye}
    assert.equal(lost,0,`${lost} of 1170 pictures without them, ${playing?'playing':'watching'}, the other at ${near} m, worst ${most.toFixed(2)}`);assert.ok(far<14,`the eye leapt ${far.toFixed(1)} m in one picture`)}
})
test('a wall behind you brings the eye closer, and calm never swings to a new one',()=>{
  const wall=(x,y,z)=>z>10?1:0;assert.ok(room(wall,[0,50,0],[0,0,1],40)<10)
  const e=makeEye({calm:true}),f=(id,x)=>e.frame({who:[x,80,0],id,aspect:1.6,dt:1/60});f(1,0);assert.equal(f(1,1).cut,false);assert.equal(f(2,40).cut,true);const g=makeEye();g.frame({who:[0,80,0],id:1,aspect:1.6,dt:1/60});assert.equal(g.frame({who:[40,80,0],id:2,aspect:1.6,dt:1/60}).cut,false,'a near one is flown to')
})
test('full bodies go to yours, to whoever they face and to the nearest, and do not change hands for nothing',()=>{
  const x=Array.from({length:30},(_,i)=>[i*5,40,0]),g={s:{f:x.map((p,i)=>({i,x:p,out:false}))}},at=i=>x[i]
  const ids=crew(g,{follow:9,foe:20,eye:[0,40,0],at});assert.equal(ids.length,CREW);assert.deepEqual(ids.slice(0,2),[9,20]);assert.ok(ids.includes(0))
  const near=crew(g,{follow:-1,foe:-1,eye:[14,40,0],at,has:[7]});assert.ok(near.includes(7),'who has one keeps it');assert.equal(crew(g,{follow:-1,foe:-1,eye:[900,40,0],at}).length,0)
})
test('left and right go round to the next one on that side',()=>{
  const l=[{i:0,at:[0,0,-10]},{i:1,at:[5,0,-10]},{i:2,at:[-5,0,-10]}];assert.equal(beside(l,[0,0,0],0,0,1),1);assert.equal(beside(l,[0,0,0],0,0,-1),2);assert.equal(beside(l,[0,0,0],0,1,1),2,'and round the back');assert.equal(beside([],[0,0,0],0,-1,1),-1)
})
test('walking past the table is no yes, and a no lasts until you have gone',()=>{
  const d=doorstep(),at=[TABLE[0]-3,4.2,TABLE[2]];assert.equal(d.step(true,[TABLE[0]-3,4.2,TABLE[2]],0,1),null,'still walking');assert.ok(d.near);assert.equal(d.step(true,at,0,1),null)
  d.step(true,at,0,0);assert.equal(d.step(true,at,0,1),'in','up is: go in, as yourself');d.step(true,at,0,0);assert.equal(d.step(true,at,1,0),'watch','to the side is: only look');d.step(true,at,0,0);assert.equal(d.step(true,at,0,-1),'no');assert.equal(d.near,false);d.step(true,at,0,0);assert.equal(d.step(true,at,0,1),null)
  d.step(true,[TABLE[0]-20,4.2,TABLE[2]],0,0);d.step(true,at,0,0);assert.ok(d.near);d.step(false,at,0,0);assert.equal(d.near,false)
})
test('every way has its figure, and every line reads as a sentence',()=>{
  for(const k of KEYS)assert.ok(FIGURES[k]?.length,k)
  const g={people:[{name:'Ash'},{name:'Brook'},{name:'Cloud'}],s:{f:[{out:false},{out:false},{out:true}]}},me={follow:0,playing:true}
  assert.equal(line(g,{type:'grow',by:0,way:'step',level:1,kind:'new'},me)[0],'You learned Step: gone, and then behind them.');assert.equal(line(g,{type:'grow',by:0,way:'cut',level:2,kind:'finer'},me)[0],'You now know Cut well.')
  assert.equal(line(g,{type:'grow',by:0,way:'cut',level:3,kind:'finer'},{follow:0})[0],'Ash now knows Cut by heart.');assert.equal(line(g,{type:'bond',by:0,to:1,team:[0,1]},me)[0],'You and Brook stand together.')
  assert.equal(line(g,{type:'fall',by:0,to:2,way:'ram'},me)[0],'You took Cloud out. 2 still up.');assert.equal(line(g,{type:'part',by:1,from:[0]},me)[0],'Brook goes on without you.');assert.equal(line(g,{type:'part',by:0,from:[1]},me)[0],'You go on without Brook.')
  assert.equal(line(g,{type:'end',team:[0]})[0],'The last one: Ash.');assert.equal(line(g,{type:'end',team:[0,1]})[0],'The last two: Ash and Brook.')
})
test('the page: ?open&games&watch is thirty in the city; watch, stand by one, be one, let go, leave, and come back from the square',async()=>{
  const page=openPage({search:'?open&games=5&watch',audio:false})
  try{
    await import('../play.mjs');const c=globalThis.chimera,t=c.thirty,world=c.arena,one=n=>{for(let i=0;i<n;i++)c.one(1/60)},tap=k=>{page.down(k);page.up(k);one(1)}
    one(2);assert.ok(t.active);assert.equal(t.match.many,30);assert.equal(t.seat,-1);const still=world.print();one(3)
    // Account for every step, including contact slow motion. Two seconds
    // on the station clock need not be two seconds of fight time.
    const s=t.match.s,k0=s.tick,start=s.time
    let spent=0,dilated=0
    for(let k=0;k<240;k++){
      c.run(1/120)
      assert.equal(s.tick,k0+k+1)
      assert.ok(s.pace>0&&s.pace<=1)
      spent+=s.pace/120;dilated+=(1-s.pace)/120
    }
    assert.ok(Math.abs((s.time-start)-spent)<1e-9)
    assert.ok(Math.abs((s.time-start)+dilated-2)<1e-9)
    tap('KeyD');const first=t.follow;assert.ok(first>=0);tap('KeyD');assert.notEqual(t.follow,first);tap('KeyS');assert.equal(t.follow,-1);tap('KeyA');const i=t.follow
    tap('KeyW');assert.equal(t.seat,i,'you are them');const mine=t.match.s.f[i];Object.assign(mine,{x:[0,95,0],v:[0,0,0],down:0});const x=[...mine.x];page.down('KeyW');c.run(1);one(2);page.up('KeyW');assert.ok(hypot(...t.match.s.f[i].x.map((v,k)=>v-x[k]))>5||t.match.s.f[i].out,'and they go where you go');assert.ok(t.match.tape.length>1,'your presses are kept')
    page.down('KeyG');c.run(.5);page.up('KeyG')
    if(t.seat>=0){tap('Comma');assert.equal(t.seat,-1);assert.ok(t.active,'the first time you let go of the body')}assert.equal(world.print(),still,'the town waits');tap('Comma');assert.equal(t.active,false,'the second time you leave');one(3);assert.ok(!t.active)
    t.enter();one(1);assert.ok(t.active);assert.equal(t.match.seed,6,'another thirty');t.leave();one(1)
    // The way in from the town: come to rest at the round table, and lean up to it.
    const go=n=>{for(let i=0;i<n;i++)page.turn()},body=c.arena.s.f[c.me??0],put=x=>{body.x=x;body.v=[0,0,0]};put([7,4.2,-17]);go(40);assert.ok(!t.active,'standing there is no yes');assert.ok(t.near,'the table has seen you: '+body.x)
    assert.match(page.get('games')?.textContent??[...page.doc.body.kids].map(k=>k.textContent).join(' '),/Chimera Games/);page.down('KeyW');go(3);page.up('KeyW');go(3);assert.ok(t.active,'up is: go in');assert.equal(t.seat,t.match.own,'and you are in it as yourself');t.leave();go(2)
  }finally{page.close()}
})
test('the eye never stands in a wall, however fast the two go round a corner',()=>{
  // Houses in rows of 24 m with streets of 16 m between them, and two who chase each other at 180 m/s through the streets.
  const solid=(x,y,z)=>y<120&&(((x%40)+40)%40)<24&&(((z%40)+40)%40)<24;let inside=0,behind=0,n=0;const eye=makeEye({}),street=t=>{const leg=Math.floor(t/.45),k=(t/.45)%1,a=leg*40,b=a+40;return leg%2?[32+40*Math.ceil(leg/2),50,32+40*(Math.floor(leg/2)+k)]:[32+40*(leg/2+k),50,32+40*(leg/2)]}
  for(let k=0;k<900;k++){const t=k/60,who=street(t),foe=street(t+.5);assert.ok(!solid(...who),'the test itself is in a street');const o=eye.frame({who,foe,all:[who,foe],id:1,pace:180,dt:1/60,solid}),e=o.eye;n++;if(solid(...e))inside++
    let hid=false;for(let q=.02;q<.98;q+=.02)if(solid(...e.map((v,j)=>v+(who[j]-v)*q)))hid=true;if(hid)behind++}
  assert.equal(inside,0,`${inside} of ${n} pictures from inside a house`);assert.ok(behind<n*.12,`${behind} of ${n} with a wall in between`)
})
test('the first look has room behind you, and whoever is nearest is still in it',()=>{
  // Somebody thirty metres to the north, and a house from two metres south of you, west of a line one metre east of you.
  const x=[0,20,0],o=[0,20,-30],solid=(a,b,c)=>c>2&&a<1,world={hero:{x,v:[0,0,0],face:[0,0,-1]},foes:[{i:1,x:o}],solid:p=>solid(...p),low:0},away=yaw=>{let s=begin({yaw});for(let k=0;k<30;k++)s=step(s,{turn:[0,0],zoom:1},world,1/60);return Math.hypot(...eyeOf(s,world).map((v,k)=>v-x[k]))}
  const yaw=faces(x,o,solid);assert.ok(Math.abs(yaw)<.75,`${yaw}`);assert.ok(away(yaw)>=6,`${away(yaw)} m at ${yaw.toFixed(2)}, ${away(0)} m straight`)
  assert.ok(Math.abs(faces(x,o,()=>false))<.13,'with nothing in the way it looks straight at them')
})
test('whoever falls into a narrow yard or under stones stays in sight: the eye finds the side with air by itself, and leaves a hand alone',()=>{
  const yard=(x,y,z)=>y<0||y<60&&(Math.abs(x)>4||Math.abs(z)>4),heap=(x,y,z)=>y<0||y<9&&hypot(x,z)<9,corner=(x,y,z)=>y<0||y<60&&(x<-2||z<-2)
  const between=(solid,a,b,from=0)=>{let n=0;for(let q=from;q<.96;q+=.02)if(solid(...a.map((v,j)=>v+(b[j]-v)*q)))n++;return n}
  for(const [name,solid,who] of [['yard',yard,[0,1.2,0]],['heap',heap,[0,5,0]],['corner',corner,[0,1.2,0]]])for(const yaw of [0,1.6,3.1,4.6]){
    const eye=makeEye();eye.yaw=yaw;let cam;for(let k=0;k<90;k++)cam=eye.frame({who,id:1,aspect:1.78,dt:1/60,solid});const d=hypot(...cam.eye.map((v,j)=>v-who[j])),q=onScreen(cam,who,1.78)
    assert.ok(!solid(...cam.eye),name+' '+yaw+': the eye is in a wall');assert.ok(d>7.5,`${name} from ${yaw}: only ${d.toFixed(1)} m of room`);assert.ok(q.on,name+': they are in the picture')
    if(name!=='heap')assert.equal(between(solid,cam.eye,who),0,`${name} from ${yaw}: something stands in between`)}
  // A room high in a tower, with walls one stone thick and nothing but air outside: the eye stays in there with them.
  const inside=(x,y,z)=>x>-6&&x<8&&z>-4&&z<14&&y>38&&y<50,cell=(x,y,z)=>inside(x,y,z)&&!(x>-4&&x<6&&z>-2&&z<12&&y>40&&y<48)
  for(const yaw of [0,1.6,3.1,4.6]){const eye=makeEye(),who=[5.1,41.2,-1.1];eye.yaw=yaw;let cam;for(let k=0;k<120;k++)cam=eye.frame({who,id:1,aspect:1.78,dt:1/60,solid:cell});const d=hypot(...cam.eye.map((v,j)=>v-who[j]))
    assert.equal(between(cell,cam.eye,who),0,`in a tower from ${yaw}: a wall between, ${d.toFixed(1)} m off`);assert.ok(d>4,`in a tower from ${yaw}: ${d.toFixed(1)} m`)}
  // A wall with a hole of one stone in it, right where the eye would look through: that is no view, there is all the air on the other side.
  const holed=(x,y,z)=>y<0||z>3&&z<5&&!(Math.abs(x)<1&&y>1&&y<5);{const eye=makeEye(),who=[0,1.6,0];let cam;for(let k=0;k<120;k++)cam=eye.frame({who,id:1,aspect:1.78,dt:1/60,solid:holed});assert.ok(cam.eye[2]<3,'it does not look at them through a hole: '+cam.eye.map(v=>v.toFixed(1)))}
  const eye=makeEye();let a,b;for(let k=0;k<60;k++){eye.frame({who:[0,1.2,0],id:1,aspect:1.78,dt:1/60,solid:yard},{look:[.05,0]});if(k===5)a=eye.yaw;b=eye.yaw}assert.ok(Math.abs(b-a-.05*54/60)<.01,'a hand on the look turns it and nobody else does')
})

test('the four arrows of a pad say what the stick says, when they are let go; one kept down says nothing here',()=>{
  const press=(k,s)=>{const c=crossed(),b=[0,0,0,0].map(()=>false),said=[];b[k]=true;for(let t=0;t<s;t+=1/60)said.push(c(b,1/60,true));b[k]=false;said.push(c(b,1/60,true),c(b,1/60,true));return said.filter(Boolean)}
  assert.deepEqual([0,1,2,3].map(k=>press(k,.12)),[['in'],['all'],['left'],['right']]);for(const k of [0,1,2,3])assert.deepEqual(press(k,.6),[],'kept down: that is another word')
  const c=crossed(),right=[false,false,false,true],none=[false,false,false,false];c(right,1/60,false);assert.equal(c(none,1/60,true),null,'a press from before does not count');assert.equal(c(undefined,1/60,true),null,'no pad, no word')
})
