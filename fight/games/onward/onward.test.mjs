import test from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../games.mjs'
import {worlds,height} from '../../voyage.mjs'
import {level,place,round,lean} from '../../layers.mjs'
import {SIGHT,DIVE,FALL,TRACE,TOWN,ASPECT,FLY,before,lensOver,dive,hailOf,landed,landsAt,leavesAt,wayOf,wayGone,litOf,glowOf} from './law.mjs'
import {PORTRAIT} from './portrait.glsl.mjs'
import {skyFS} from '../../light.mjs'
import {street as road} from '../harbor/skyline.mjs'
import {wheel} from '../far.mjs'
import {comeFrom,opens,bare,fromAbove,drawOnward,spaceOf,title} from './picture.mjs'
const towns=['spark','lantern','bell','breakwater'],WALK=2.45,names=['Spark City','Lantern Reach','Bell Deep','Breakwater City'],ON=[0,1,2,0],roles=['kick','x','first-person']
const match=slot=>games({seed:4200+slot,many:30,show:true,own:{name:'Guest'},town:towns[slot]})
const street=(yaw=.4,at=[30,9,-40])=>({eye:at,f:[Math.sin(yaw)*Math.cos(.08),-Math.sin(.08),Math.cos(yaw)*Math.cos(.08)],r:[-Math.cos(yaw),0,Math.sin(yaw)],fov:1.1,mode:'street',cut:false})
const off=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k])),bend=(a,b)=>Math.acos(Math.min(1,a.reduce((s,v,k)=>s+v*b[k],0)))*180/Math.PI
const pen=()=>{const said=[];return {said,canvas:{width:1280,height:720},save(){},restore(){},scale(){},fillText:s=>said.push(s)}}
/** Where p stands in the picture, in halves of its width and height, and how far off. */
const seenAt=(q,p)=>{const d=p.map((v,k)=>v-q.eye[k]),up=[q.r[1]*q.f[2]-q.r[2]*q.f[1],q.r[2]*q.f[0]-q.r[0]*q.f[2],q.r[0]*q.f[1]-q.r[1]*q.f[0]],dot=a=>a.reduce((s,v,k)=>s+v*d[k],0),z=dot(q.f),t=Math.tan(q.fov/2);return [dot(q.r)/z/t/ASPECT,dot(up)/z/t,z]}

test('the last fight was on the stop before, and only another world is worth a look',()=>{
 assert.deepEqual([0,1,2,3].map(before),[null,0,1,2]) // Breakwater lies on the world of Spark City
 for(const x of [-1,4,1.5,undefined,NaN])assert.equal(before(x),null)
})
for(const slot of [1,2,3])test(`${towns[slot]}: its world fills the right of the picture and leaves it at the bottom, with the town in sight, on every channel`,()=>{
 const w=worlds[ON[slot]],mid=[0,-w.R,0];for(const role of roles)for(const gone of [0,1,DIVE]){
  const q=lensOver(before(slot),slot,gone,role),[x,y,z]=seenAt(q,mid),far=Math.hypot(...mid.map((v,k)=>v-q.eye[k])),wide=Math.tan(Math.asin(w.R/far))/Math.tan(q.fov/2)
  assert.ok(Math.abs(Math.hypot(...q.f)-1)<1e-9&&Math.abs(Math.hypot(...q.r)-1)<1e-9);assert.ok(z>0&&x-wide/ASPECT>-.05,`${role}: its left edge ${x-wide/ASPECT}, where the words end`);assert.ok(x+wide/ASPECT<1.06&&y+wide*1.05<1&&y-wide<-1,`${role}: only its lower edge leaves, ${x} ${y} ${wide}`);assert.ok(wide>.65,`${role}: large, ${wide}`)
  const [a,b,c]=seenAt(q,TOWN);assert.ok(c<z&&Math.abs(a-x)<wide/ASPECT*.7&&b>y&&b-y<wide*.95,'the town lies on the side we see')
  const at=q.eye.map((v,k)=>v+w.top[k]),h=worlds.map(o=>height(o,at));assert.equal(h.indexOf(Math.min(...h)),ON[slot],'no other world is nearer');assert.ok(Math.min(...h)>1500)}
})
test('every light comes in beside the picture and ends in the town, and it shrinks on the way',()=>{
 for(const slot of [1,2,3])for(let n=0;n<30;n++){const way=wayOf(n,before(slot),slot),q=lensOver(before(slot),slot,leavesAt(n)),[x,y,z]=seenAt(q,way(0))
  assert.ok(z>300&&(Math.abs(x)>.9||Math.abs(y)>.9),`light ${n} begins at ${x} ${y}`);assert.deepEqual(way(1),TOWN)
  let was=0;for(let u=0;u<=1.001;u+=.05){const p=way(u),d=Math.hypot(...p.map((v,k)=>v-q.eye[k]));if(u>.02&&u<.7)assert.ok(d>was,'always further off');was=d;assert.ok(p[1]>-worlds[ON[slot]].R+Math.sqrt(Math.max(0,worlds[ON[slot]].R**2-p[0]**2-p[2]**2))-1||u<.9,'not through the ground')}
  assert.equal(wayGone(n,leavesAt(n)-.01),null);assert.equal(wayGone(n,landsAt(n)),null);assert.ok(landsAt(n)<=DIVE)}
 assert.ok(Array.from({length:30},(_,n)=>wayGone(n,.05)).filter(u=>u!==null).length>=8,'some are on their way in the first picture');assert.ok(FLY<DIVE&&TRACE<SIGHT+WALK&&DIVE+FALL<SIGHT+WALK-1,'all of it is over a good while before the first blow')
})
test('the town lights up once and does not flicker',()=>{
 let was=0;for(let t=0;t<=DIVE;t+=1/60){const s=landed(t);assert.ok(s>=was&&s-was<.05,`${t} ${s-was}`);was=s}
 assert.equal(landed(0),0);assert.ok(was>.85)
 let lit=0;for(let t=0;t<3;t+=1/60){const v=litOf(t);assert.ok(v>=lit&&v-lit<.09,`${t} ${v-lit}`);lit=v}assert.equal(litOf(0),0);assert.equal(lit,1);assert.match(PORTRAIT,/1\.-\.5\*uLit/)
})
test('the glow over the town comes once and is gone before the lens falls, so it falls towards streets',()=>{
 let was=0,turns=0,up=true;for(let t=0;t<=DIVE;t+=1/60){const s=glowOf(t);assert.ok(Math.abs(s-was)<.07,`${t} ${s-was}`);if((s-was)*(up?1:-1)<-1e-9){up=!up;turns++}was=s}
 assert.equal(turns,1);assert.equal(glowOf(0),0);assert.equal(glowOf(DIVE),0);assert.ok(landed(DIVE)>.9)
})
test('the town seen from space is the real one: its island and its streets lie where the fight finds them',()=>{
 const {pier,docks,cell}=match(1).s.grid,X=Math.sqrt(pier.length*1)|0;assert.equal(cell,8);assert.match(PORTRAIT,/fract\(to\/96\.\)-\.5/)
 const isle=(x,z)=>Math.abs(x)<=512&&z>=-512&&z<=264&&Math.hypot(x,z)<644;let land=0;const wide=match(1).s.grid.X??X,deep=pier.length/wide
 for(let k=0;k<pier.length;k++){const x=(k%wide-wide/2+.5)*cell,z=(Math.floor(k/wide)-deep/2+.5)*cell,is=!!pier[k]&&!docks[k];assert.equal(is,isle(x,z),`${x} ${z}`);if(is){land++;if(road(Math.floor(x/cell),Math.floor(z/cell)))assert.ok([x,z].some(v=>Math.abs((v/96-Math.floor(v/96)-.5)*96)<16),`a street at ${x} ${z}`)}}
 assert.ok(land>5000)
})
test('two whose colours are close never come in side by side',()=>{
 const hue=n=>(n*.61803398875+.08)%1*360,apart=(a,b)=>{const d=Math.abs(a-b)%360;return Math.min(d,360-d)};assert.deepEqual(wheel(3).length,3)
 for(let a=0;a<30;a++)for(let b=a+1;b<30;b++)if(apart(hue(a),hue(b))<26){const q=lensOver(0,1,leavesAt(a)),p=[a,b].map(n=>{const [x,y]=seenAt(lensOver(0,1,leavesAt(n)),wayOf(n,0,1)(0));return Math.atan2(y,x)*180/Math.PI});assert.ok(q&&apart(p[0]+360,p[1]+360)>40,`${a} and ${b}: ${apart(p[0]+360,p[1]+360)} degrees`)}
})
test('the lens falls out of the sky into the very street the round opens in, and nothing is cut on the way',()=>{
 for(const slot of [1,2,3])for(const [k,role] of roles.entries()){const R=worlds[ON[slot]].R,to=street([.4,2.6,-1.9][k]),from=lensOver(before(slot),slot,DIVE,role)
  const first=dive(from,to,R,0),{d,a}=round(R,first.eye);assert.ok(off(place(R,first.eye),from.eye)<1&&bend(lean(first.f,d,a),from.f)<.1&&Math.abs(first.fov-from.fov)<1e-9,'it begins where it hung')
  const end=dive(from,to,R,1);assert.ok(off(end.eye,to.eye)<1e-6&&bend(end.f,to.f)<1e-3&&off(end.r,to.r)<1e-6&&end.fov===to.fov,'it ends as the lens of the street')
  let was=first;for(let n=1;n<=FALL*60;n++){const q=dive(from,to,R,n/(FALL*60));assert.ok(Math.abs(Math.hypot(...q.f)-1)<1e-9&&Math.abs(q.f.reduce((s,v,j)=>s+v*q.r[j],0))<1e-9)
   assert.ok(q.eye[1]<=was.eye[1]+1e-9&&q.eye[1]>=Math.min(to.eye[1],was.eye[1])-1e-6,'only down, never under the street');assert.ok(was.eye[1]/q.eye[1]<1.2,'no jump');assert.ok(bend(q.f,was.f)<5,`${role} ${n}: turns ${bend(q.f,was.f)} degrees in one picture`);was=q}}
 let h=1;for(let t=0;t<4;t+=1/60){const v=hailOf(t);assert.ok(v<=h&&h-v<.08,'the painted world gives way slowly, once');h=v}assert.equal(hailOf(DIVE),1);assert.equal(hailOf(DIVE+FALL*.5),0)
})
test('where the painted world ends, a place measured straight and one measured along the ground are the same',()=>{
 for(const slot of [1,2,3]){const R=worlds[ON[slot]].R,g={many:30,calm:false,s:{},onward:{was:before(slot),slot,gone:DIVE+FALL*.36-1e-5}},a=fromAbove('kick',g,street());g.onward.gone+=2e-5;const b=fromAbove('kick',g,street())
  assert.ok(off(level(R,a.eye),b.eye)<8,`${off(level(R,a.eye),b.eye)} m`);assert.ok(bend(a.f,b.f)<3)}
})
test('the fight does not notice',()=>{
 const g=match(2),was=JSON.stringify(g.s.f.map(f=>[f.x,f.v,f.charge])),tick=g.s.tick;g.onward=comeFrom(g,2,names);assert.equal(g.onward.ways.length,30)
 const drawn=[],p={glow:(...v)=>drawn.push(v)}
 for(const calm of [false,true])for(const gone of [0,.6,1.4,1.9,2.3,2.9,3.1,4.6]){g.onward.gone=gone;drawn.length=0;drawOnward(p,g,fromAbove('kick',g,street(),[0,0,0],calm).eye,calm);for(const v of drawn)for(const x of v.flat())assert.ok(Number.isFinite(x));assert.ok(drawn.length<30*13+60,`${drawn.length} strokes`);if(gone>4)assert.equal(drawn.length,0)}
 assert.equal(JSON.stringify(g.s.f.map(f=>[f.x,f.v,f.charge])),was);assert.equal(g.s.tick,tick)
})
test('the new world has the picture, then its town, then the round opens as before',()=>{
 const g=match(3);g.onward=comeFrom(g,3,names)
 g.onward.gone=1;const v=fromAbove('x',g,street(),[1,2,3]),q=lensOver(2,3,1,'x');assert.deepEqual(v.eye,q.eye.map((x,k)=>x+[1,2,3][k]))
 const a=pen();assert.ok(title(a,g));assert.deepEqual(a.said,['The fight goes on in','Breakwater City','from Bell Deep']);assert.equal(spaceOf(g).hail,1);assert.equal(spaceOf(g).grid,null);assert.ok(!('see' in spaceOf(g)),'without somebody to look at, the cameras of the stream do not draw');assert.ok(bare(g))
 g.onward.gone=DIVE+.1;assert.ok(!bare(g)&&!('grid' in spaceOf(g))&&spaceOf(g).hail<1,'on the way down it is the real town');g.onward.gone=DIVE+.7;const c=pen();assert.deepEqual(spaceOf(g),{});assert.ok(title(c,g)&&c.said.length===0,'the words are gone, and no others yet')
 const b=pen();g.onward.gone=DIVE+FALL;const s=street();assert.ok(!opens(g)&&!title(b,g)&&b.said.length===0&&fromAbove('kick',g,s)===s);assert.deepEqual(spaceOf(g),{})
})
test('whoever was knocked out in the last fight comes in dim',()=>{
 const g=match(1),shine=down=>{g.onward=comeFrom(g,1,names,down);g.onward.gone=.7;let sum=0;drawOnward({glow:(a,b,w,k,r,gg,bb)=>{sum+=w*w*(r+gg+bb)}},g,lensOver(0,1,.7).eye,false);return sum}
 const all=shine([]),most=shine(Array.from({length:28},(_,n)=>n)),none=shine(Array.from({length:30},(_,n)=>n));assert.ok(none<all*.45&&most<all*.6,`${all} ${most} ${none}`);assert.ok(none>0,'they still come along')
 assert.deepEqual(comeFrom(g,1,names).down,[],'a fresh page knows of nobody, so all of them shine')
})
test('with less movement asked for, the lens hangs still',()=>{
 assert.deepEqual(lensOver(0,1,0,'kick',true),lensOver(0,1,2,'kick',true));const g=match(1);g.onward=comeFrom(g,1,names);const at=gone=>{g.onward.gone=gone;return fromAbove('kick',g,street(),[0,0,0],true).eye}
 assert.deepEqual(at(0),at(DIVE+.3));assert.deepEqual(at(DIVE+.6),street().eye)
})
test('off, nothing is left of it: no other sky, no other start',()=>{
 for(const g of [match(1),{...match(1),onward:null}]){assert.deepEqual(spaceOf(g),{});assert.equal(opens(g),false);assert.equal(title(pen(),g),false);for(const role of roles){const s=street();assert.equal(fromAbove(role,g,s),s)}}
})
test('the painted world is written in words the sky shader knows',()=>{
 assert.equal(skyFS.split('vec4 portrait(int i,vec3 d){').length,2);assert.match(skyFS,/uHail>0\.&&uNear==float\(i\)/);assert.doesNotMatch(PORTRAIT,/undefined|NaN|\buT\b/) // the coasts stand still
})
test('a round on the same world, a duel and a flight open as they always did',()=>{
 assert.equal(comeFrom(match(0),0,names),null);assert.equal(comeFrom({...match(1),many:2},1,names),null);assert.equal(comeFrom({...match(1),flight:{}},1,names),null)
 assert.equal(fromAbove('kick',{s:{}},null),null);assert.deepEqual(spaceOf({}),{});assert.equal(title(pen(),{}),false);assert.doesNotThrow(()=>drawOnward(null,{},[0,0,0]))
})
