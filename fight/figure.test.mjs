import test from 'node:test'
import assert from 'node:assert/strict'
import {circle,offer,step as giftStep,land} from './gift.mjs'
import {dice} from './build.mjs'
import {makeFigure,makePuppet,plates,plateOf,wholeness,makePieces,cubes,BUDGET,BOX,FAR,GONE,WELD,figures,energyIn} from './figure.mjs'
import {makePose,BLADE,BONES} from './pose.mjs'
import {arena,wear,MASS,FULL,SHELL,REACH} from './arena.mjs'
import {coats,GRID} from './city.mjs'
import {look} from './view.mjs'

const {hypot,abs,min,max,floor,round,PI,sin,cos,acos}=Math,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const len=a=>hypot(...a),sub=(a,b)=>a.map((v,k)=>v-b[k]),add=(a,b)=>a.map((v,k)=>v+b[k])
const DT=1/60
const body=(more={})=>({i:0,x:[0,70,0],v:[0,0,0],mass:MASS,face:[0,0,1],armour:wear(),chips:[],charge:8e6,guard:-1,down:0,act:null,wait:0,step:null,...more})
const full=wear(),N=full.cells.reduce((n,c)=>n+(c>0),0)
const settle=(kind,f=body(),n=90,o={})=>{const fig=makeFigure(kind,full),pose=makePose(kind);for(let k=0;k<n;k++){pose.step(f,{dt:DT});fig.build(pose,f,{dt:DT,...o})}return {fig,pose,f}}
const turn=(q,v)=>{const x=q[1]*v[2]-q[2]*v[1]+q[3]*v[0],y=q[2]*v[0]-q[0]*v[2]+q[3]*v[1],z=q[0]*v[1]-q[1]*v[0]+q[3]*v[2];return [v[0]+2*(q[1]*z-q[2]*y),v[1]+2*(q[2]*x-q[0]*z),v[2]+2*(q[0]*y-q[1]*x)]}
const cellsOf=p=>{const o=[];for(let y=0;y<SHELL[1];y++)for(let z=0;z<SHELL[2];z++)for(let x=0;x<SHELL[0];x++)if(full.get(x,y,z)&&plateOf(x,y,z)===p)o.push([x,y,z])
  return o}
const plate=n=>plates.findIndex(p=>p===n)
const strip=(f,p,keep=0,at=[0,70,0])=>{const c=cellsOf(p);for(const [x,y,z] of c.slice(floor(c.length*keep))){const id=f.armour.get(x,y,z);if(!id)continue;f.armour.set(x,y,z,0);f.chips.push({x:[...at],v:[0,0,0],id,cell:{x,y,z},age:0})}return f}

// Eight corners of a box, the top drawn in by its taper and slid by its skew.
function corners(b,j){const q=[b[j+6],b[j+7],b[j+8],b[j+9]],o=[];for(let k=0;k<8;k++){const top=k>>1&1,w=top?b[j+10]:1,d=top?b[j+11]:1,v=turn(q,[((k&1)-.5)*b[j+3]*w,(top-.5)*b[j+4],((k>>2)-.5)*b[j+5]*d+(top?b[j+12]*b[j+5]:0)]);o.push([v[0]+b[j],v[1]+b[j+1],v[2]+b[j+2]])}return o}
// A picture in two colours: what a phone shows when the figure is this many dots tall.
function shadow(fig,yaw,W=44,H=48,metres=5.6){
  const m=new Uint8Array(W*H),c=cos(yaw),s=sin(yaw),b=fig.boxes
  for(let n=0;n<fig.n;n++){const p=corners(b,n*BOX).map(v=>[(v[0]*c+v[2]*s)/metres*H+W/2,H/2-(v[1]+.15)/metres*H]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),h=[];const cr=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    for(const l of [p,[...p].reverse()]){const k=h.length;for(const v of l){while(h.length>=k+2&&cr(h.at(-2),h.at(-1),v)<=0)h.pop();h.push(v)}h.pop()}
    if(h.length<3)continue;for(let y=max(0,floor(min(...h.map(v=>v[1]))));y<=min(H-1,max(...h.map(v=>v[1])));y++)for(let x=max(0,floor(min(...h.map(v=>v[0]))));x<=min(W-1,max(...h.map(v=>v[0])));x++)if(h.every((v,k)=>cr(v,h[(k+1)%h.length],[x+.5,y+.5])>=0))m[x+W*y]=1}
  return m}
const apart=(a,b)=>{let u=0,d=0;for(let k=0;k<a.length;k++){if(a[k]||b[k])u++;if(a[k]!==b[k])d++}return d/u}

// What an eye far away on one side sees: the nearest box in every direction, with its tapered walls. Returns a box number per dot, or -1.
function gaze(fig,yaw,{W=56,H=72,metres=6.4,at=[0,0],keep=()=>true}={}){
  const b=fig.boxes,out=new Int16Array(W*H).fill(-1),c=cos(yaw),s=sin(yaw),from=[s,0,c],R=[c,0,-s],deep=new Float64Array(W*H).fill(1e9)
  for(let n=0;n<fig.n;n++){const j=n*BOX;if(!keep(j,b))continue;const back=[-b[j+6],-b[j+7],-b[j+8],b[j+9]],r=hypot(b[j+3],b[j+4],b[j+5]),cx=b[j]*R[0]+b[j+2]*R[2],cy=b[j+1],d=turn(back,from.map(v=>-v)),h=[b[j+3]/2,b[j+4]/2,b[j+5]/2],tx=b[j+10],tz=b[j+11],sk=b[j+12]*b[j+5]
    for(let py=0;py<H;py++){const y=(.5-(py+.5)/H)*metres+at[1];if(abs(y-cy)>r)continue;for(let px=0;px<W;px++){const x=((px+.5)/W-.5)*metres*W/H+at[0];if(abs(x-cx)>r)continue
      const o=turn(back,[0,1,2].map(k=>x*R[k]+(k===1?y:0)+from[k]*9-b[j+k]));let lo=0,hi=1e9
      const cut=(num,den)=>{if(abs(den)<1e-12){if(num<0)hi=-1}else if(den>0)lo=max(lo,-num/den);else hi=min(hi,-num/den)} // inside where num + den t >= 0
      cut(h[1]+o[1],d[1]);cut(h[1]-o[1],-d[1]);const mx=(tx-1)/b[j+4],mz=(tz-1)/b[j+4],ux=1+mx*(o[1]+h[1]),uz=1+mz*(o[1]+h[1]),sl=sk/b[j+4],oz=o[2]-sl*(o[1]+h[1]),dz=d[2]-sl*d[1]
      cut(h[0]*ux+o[0],h[0]*mx*d[1]+d[0]);cut(h[0]*ux-o[0],h[0]*mx*d[1]-d[0]);cut(h[2]*uz+oz,h[2]*mz*d[1]+dz);cut(h[2]*uz-oz,h[2]*mz*d[1]-dz)
      if(lo<hi&&lo<deep[px+W*py]){deep[px+W*py]=lo;out[px+W*py]=n}}}}
  return out}
// Is a point in a box, or within e metres of it?
const inside=(b,j,p,e)=>{const o=turn([-b[j+6],-b[j+7],-b[j+8],b[j+9]],[p[0]-b[j],p[1]-b[j+1],p[2]-b[j+2]]),h=o[1]/b[j+4]+.5,g=e/b[j+4];if(h<-g||h>1+g)return false;const u=min(1,max(0,h)),w=1+(b[j+10]-1)*u,d=1+(b[j+11]-1)*u;return abs(o[0])<=b[j+3]*w/2+e&&abs(o[2]-b[j+12]*b[j+5]*u)<=b[j+5]*d/2+e}
const bone=(pose,n)=>{const j=BONES.indexOf(n)*7;return [...pose.bone.slice(j,j+3)]}
const wound=body({act:{kind:'strike',shape:'down',tip:200,left:1,age:0,ready:9,live:false}})

// ------------------------------------------------------------- the plates
test('every block of armour belongs to one plate, and every plate has blocks',()=>{
  const n=new Array(plates.length).fill(0);for(let y=0;y<SHELL[1];y++)for(let z=0;z<SHELL[2];z++)for(let x=0;x<SHELL[0];x++){const p=plateOf(x,y,z);if(full.get(x,y,z)){assert.ok(p>=0&&p<plates.length,`${x} ${y} ${z}`);n[p]++}}
  assert.equal(n.reduce((a,b)=>a+b),N);n.forEach((c,p)=>assert.ok(c>=4,`${plates[p]} has ${c}`));assert.equal(new Set(plates).size,plates.length)
  for(const bad of [[-1,0,0],[7,1,1],[NaN,1,1],['1',1,1],[1.5,1,1]])assert.equal(plateOf(...bad),-1)
})
test('left and right are the same plate seen in a mirror',()=>{
  for(let y=0;y<13;y++)for(let z=0;z<4;z++)for(let x=0;x<7;x++){if(!full.get(x,y,z)||x===3)continue;const a=plates[plateOf(x,y,z)],b=plates[plateOf(6-x,y,z)];assert.equal(a.replace(/[AB]$/,s=>s==='A'?'B':'A'),b)}
})
test('a plate is as whole as the blocks it still has',()=>{
  const f=body(),p=plate('chestA');assert.ok(wholeness(f.armour,full).every(w=>w===1));strip(f,p,.5);const w=wholeness(f.armour,full);assert.ok(abs(w[p]-.5)<.13);assert.ok(w.every((v,k)=>k===p||v===1))
})

// ------------------------------------------------------------- the budget and the numbers
test('no body, in any state of any fight, is more than 220 boxes',()=>{
  assert.equal(BUDGET,220);const a=arena({seed:7,minds:[true,true]}),k=['aster','oro'],pose=k.map(n=>makePose(n)),fig=k.map(n=>makeFigure(n,full));let most=0,least=999
  for(let t=0;t<7200;t++){a.step();if(t%4)continue;a.s.f.forEach((f,i)=>{pose[i].step(f,{dt:a.s.pace/30,foe:a.s.f[1-i]});fig[i].build(pose[i],f,{dt:a.s.pace/30});most=max(most,fig[i].n);least=min(least,fig[i].n);for(let j=0;j<fig[i].n*BOX;j++)if(!Number.isFinite(fig[i].boxes[j]))assert.fail(`box ${floor(j/BOX)} value ${j%BOX}`)})}
  assert.ok(most<=BUDGET,`${most}`);assert.ok(least>=60)
})
test('every box is a real box: unit turn, positive sides, nothing larger than a limb, a known colour',()=>{
  for(const kind of figures)for(const f of [body(),body({v:[0,0,200]}),body({guard:0}),body({down:.6,v:[0,0,-100]})]){const {fig}=settle(kind,f,40),b=fig.boxes
    for(let j=0;j<fig.n*BOX;j+=BOX){assert.ok(abs(hypot(b[j+6],b[j+7],b[j+8],b[j+9])-1)<1e-4);for(let k=3;k<6;k++)assert.ok(b[j+k]>.02&&b[j+k]<2.6,`side ${b[j+k]}`);for(const k of [10,11])assert.ok(b[j+k]>=0&&b[j+k]<=2);assert.ok(abs(b[j+12])<=1);assert.ok(Object.values(coats[kind]).includes(b[j+13]));assert.ok(b[j+14]>=0&&b[j+14]<=255)}}
})
test('the same fight builds the same body',()=>{
  const once=()=>{const a=arena({seed:11,minds:[true,true]}),p=makePose('oro'),g=makeFigure('oro',full);let h=0;for(let t=0;t<1800;t++){a.step();p.step(a.s.f[1],{dt:a.s.pace/120});g.build(p,a.s.f[1],{dt:a.s.pace/120});for(let j=0;j<g.n*BOX;j+=7)h=Math.imul(h^(g.boxes[j]*4096|0),16777619)>>>0}return h}
  assert.equal(once(),once())
})
test('nonsense in, a drawable body out',()=>{
  const bad=[NaN,Infinity,'x',null,undefined,{},[],-5];const g=makeFigure('aster',full),p=makePose('aster');p.step(body(),{dt:DT})
  for(const b of bad)for(const k of ['armour','chips','charge','x','v','down','guard','i']){g.build(p,body({[k]:b}),{dt:DT,time:b,far:b,alarm:b});g.build(p,body(),{dt:b});assert.ok(g.n>0&&g.n<=BUDGET);for(let j=0;j<g.n*BOX;j++)assert.ok(Number.isFinite(g.boxes[j]),`${k} ${String(b)}`)}
  g.build(p,body({chips:[null,{},{cell:null},{cell:{x:'__proto__',y:1,z:1},x:[NaN,0,0]},{cell:{x:3,y:9,z:3},x:[1e300,0,0]}]}),{dt:DT});for(let j=0;j<g.n*BOX;j++)assert.ok(Number.isFinite(g.boxes[j]))
  for(const k of ['__proto__','constructor',null,3])assert.ok(makeFigure(k,full).kind==='aster')
})

// ------------------------------------------------------------- what the eye can read
test('two fighters twenty-four dots tall cannot be taken for each other from any side',()=>{
  const a=settle('aster').fig,o=settle('oro').fig,ins=[];for(let k=0;k<8;k++){const d=apart(shadow(a,k*PI/4,44,24*5.6/4.2|0),shadow(o,k*PI/4,44,24*5.6/4.2|0));ins.push(d.toFixed(2));assert.ok(d>.34,`turned ${k*45} degrees they differ by ${d.toFixed(2)}`)}
})
test('a wound-up body, a guarding body and a flying body have three different outlines',()=>{
  for(const kind of figures){const s=[body(),body({act:{kind:'strike',shape:'right',tip:200,left:1,age:0,ready:.3,live:false}}),body({guard:0})].map(f=>shadow(settle(kind,f,24).fig,PI/4));for(const [i,j] of [[0,1],[0,2],[1,2]])assert.ok(apart(s[i],s[j])>.28,`${kind} ${i} ${j} ${apart(s[i],s[j]).toFixed(2)}`)}
})
test('far away it is drawn with eighty boxes at most and keeps its outline',()=>{
  for(const kind of figures){const near=settle(kind).fig,far=settle(kind,body(),90,{far:FAR+1}).fig;assert.ok(far.n<=80,`${kind} ${far.n}`);for(const y of [0,PI/4,PI/2])assert.ok(apart(shadow(near,y,44,32),shadow(far,y,44,32))<.16,`${kind} ${apart(shadow(near,y,44,32),shadow(far,y,44,32)).toFixed(2)}`)}
})

test('the eyes are seen from in front and from both sides of it, standing, charging and with the helmet gone',()=>{
  const bare=strip(body(),plate('head'),0);bare.chips.length=0
  for(const kind of figures)for(const [name,f] of [['standing',body()],['charging',wound],['bare',bare]]){const {fig,pose}=settle(kind,f,60),h=bone(pose,'head');for(const yaw of [0,-.6,.6]){const o={W:40,H:40,metres:1.2,at:[h[0]*cos(yaw)-h[2]*sin(yaw),h[1]+.22]},eye=(j,b)=>(b[j+13]&7)===2&&b[j+1]>h[1]+.1&&b[j+1]<h[1]+.42&&hypot(b[j]-h[0],b[j+2]-h[2])<.6,seen=gaze(fig,yaw,o),only=gaze(fig,yaw,{...o,keep:eye});let a=0,n=0;only.forEach((v,k)=>{if(v>=0){n++;if(seen[k]===v)a++}});assert.ok(n>=18,`${kind} ${name} ${yaw}: eyes of ${n} dots`);assert.ok(a>n*.6,`${kind} ${name} ${yaw}: ${a} of ${n}`)}}
})
test('the shoulders stay below the eyes, so the head is part of the outline from every side',()=>{
  for(const kind of figures){const {fig,pose}=settle(kind),h=bone(pose,'head'),p=['A','B'].map(s=>plate('shoulder'+s)),whole=fig.n;let top=-9;const b=fig.boxes,less=settle(kind,(()=>{const f=body();p.forEach(k=>strip(f,k,0));f.chips.length=0;return f})()).fig,key=(g,j)=>[...g.boxes.slice(j,j+6)].map(v=>v.toFixed(3)).join(),kept=new Set();for(let j=0;j<less.n*BOX;j+=BOX)kept.add(key(less,j))
    for(let j=0;j<whole*BOX;j+=BOX)if(!kept.has(key(fig,j))&&abs(b[j])>.35)for(const c of corners(b,j))top=max(top,c[1]);let eye=9;for(let j=0;j<whole*BOX;j+=BOX)if((b[j+13]&7)===2&&b[j+1]>h[1]+.1&&hypot(b[j]-h[0],b[j+2]-h[2])<.6)eye=min(eye,b[j+1]);assert.ok(top>-9&&eye<9);assert.ok(top<eye,`${kind}: shoulders reach ${top.toFixed(2)}, eyes at ${eye.toFixed(2)}`)}
})
test('a hand that reaches opens: three fingers and a thumb round the palm; at rest it is a fist',()=>{
  for(const kind of figures){const far=reach=>{const f=body(),pose=makePose(kind),fig=makeFigure(kind,full),j=BONES.indexOf('wristA')*7,o=reach?{reach:{a:[-.5,70.5,1.5]}}:{};for(let k=0;k<60;k++){pose.step(f,{dt:DT,...o});fig.build(pose,f,{dt:DT})}const at=[...pose.bone.slice(j,j+3)],q=[...pose.bone.slice(j+3,j+7)],un=v=>turn([-q[0],-q[1],-q[2],q[3]],sub(v,at)),P=[];for(let n=0;n<fig.n;n++){const c=corners(fig.boxes,n*BOX).map(un);if(c.every(v=>len(v)<.95)&&c.some(v=>v[1]<-.25))P.push(...c)}
      const long=-min(...P.map(v=>v[1])),tips=P.filter(v=>v[1]<-long*.72);return {long,wide:max(...tips.map(v=>v[2]))-min(...tips.map(v=>v[2])),across:max(...tips.map(v=>v[0]))-min(...tips.map(v=>v[0]))}}
    const fist=far(false),open=far(true);assert.ok(open.long>fist.long+.10,`${kind}: the hand is ${fist.long.toFixed(2)} long shut and ${open.long.toFixed(2)} open`);assert.ok(open.wide>.28&&open.across>.15,`${kind}: the fingers stand ${open.wide.toFixed(2)} by ${open.across.toFixed(2)} apart`)}
})
test('her face is a star, not a pair of eyes: every light on it meets in one point on the middle line',()=>{
  const {fig,pose}=settle('aster'),h=bone(pose,'head'),b=fig.boxes,L=[];for(let k=0;k<fig.n;k++){const j=k*BOX;if((b[j+13]&7)===2&&hypot(b[j]-h[0],b[j+1]-h[1]-.3,b[j+2]-h[2])<.45)L.push(corners(b,j))}
  assert.ok(L.length>=4,`${L.length} lights`);const mid=[0,1,2].map(i=>L.flat().reduce((a,c)=>a+c[i],0)/L.flat().length);for(const c of L)assert.ok(min(...c.map(v=>hypot(v[0]-mid[0],v[1]-mid[1])))<.09,`a light ${min(...c.map(v=>hypot(v[0]-mid[0],v[1]-mid[1]))).toFixed(2)} m off the middle`)
  const X=L.flat().map(v=>v[0]),Y=L.flat().map(v=>v[1]);assert.ok(max(...Y)-min(...Y)>.26&&max(...X)-min(...X)>.2,'large enough to see')
})
test('her wings are crescents, not blades: along each one the pieces bend the same way, more than half a radian in all',()=>{
  const {fig,pose}=settle('aster'),f=body();for(const w of ['wingA','wingB'])strip(f,plate(w),0);f.chips.length=0;const none=settle('aster',f).fig,key=(q,j)=>[...q.boxes.slice(j,j+6)].map(v=>v.toFixed(3)).join(),kept=new Set();for(let j=0;j<none.n*BOX;j+=BOX)kept.add(key(none,j))
  const W=[];for(let n=0;n<fig.n;n++)if(!kept.has(key(fig,n*BOX)))W.push(n);const up=n=>turn([...fig.boxes.slice(n*BOX+6,n*BOX+10)],[0,1,0]),gold=W.filter(n=>(fig.boxes[n*BOX+13]&7)===1);assert.equal(gold.length,6);let bent=0
  for(const g of gold){let least=1;for(const n of W)if(hypot(...[0,1,2].map(i=>fig.boxes[n*BOX+i]-fig.boxes[g*BOX+i]))<1.8&&(fig.boxes[n*BOX+13]&7)!==2&&n<g&&n>=g-3)least=min(least,dot(up(n),up(g)));if(least<cos(.5))bent++}assert.equal(bent,6)
})
test('the faster she flies the closer her wings lie to the wind',()=>{
  const off=v=>{const f=body({v:[0,0,v]}),bare=body({v:[0,0,v]});for(const w of ['wingA','wingB'])strip(bare,plate(w),0);bare.chips.length=0;const a=settle('aster',f,150).fig,c=settle('aster',bare,150).fig,key=(q,j)=>[...q.boxes.slice(j,j+6)].map(v=>v.toFixed(3)).join(),kept=new Set();for(let j=0;j<c.n*BOX;j+=BOX)kept.add(key(c,j));let s=0,n=0;for(let k=0;k<a.n;k++)if(!kept.has(key(a,k*BOX))&&(a.boxes[k*BOX+13]&7)!==2){s+=acos(min(1,max(-1,-turn([...a.boxes.slice(k*BOX+6,k*BOX+10)],[0,1,0])[2])));n++}return s/n}
  const slow=off(60),fast=off(230);assert.ok(fast<slow-.25&&fast<.95,`${slow.toFixed(2)} rad off the wind at 60 m/s, ${fast.toFixed(2)} at 230`)
})
test('one who has lost plates carries it: the puppet stoops, and stands up again when they are put back',()=>{
  const v={box(){}},p=makePuppet(0,full),f=body(),go=n=>{for(let k=0;k<n;k++)p.draw(v,f,[0,70,0],{dt:DT});return bone(p.pose,'head')[1]},whole=go(120),keep=f.armour.cells.slice();for(const n of ['chestA','shoulderA','foreA','thighA','shinB','back','belly'])strip(f,plate(n),0);f.chips.length=0;const bad=go(150);assert.ok(whole-bad>.10,`${(whole-bad).toFixed(2)} m lower`);f.armour.cells.set(keep);assert.ok(abs(go(200)-whole)<.06)
})
test('nothing floats: every part of a whole body touches the next, all the way back to the chest',()=>{
  const dots=(b,j)=>{const o=[],m=7;for(let a=0;a<m;a++)for(let c=0;c<m;c++)for(let d=0;d<m;d++){const h=c/(m-1),v=turn([b[j+6],b[j+7],b[j+8],b[j+9]],[(a/(m-1)-.5)*b[j+3]*(1+(b[j+10]-1)*h),(h-.5)*b[j+4],(d/(m-1)-.5)*b[j+5]*(1+(b[j+11]-1)*h)+b[j+12]*b[j+5]*h]);o.push([v[0]+b[j],v[1]+b[j+1],v[2]+b[j+2]])}return o}
  for(const kind of figures)for(const [more,o] of [[{}],[{guard:.1}],[{v:[0,0,180]}],[{},{reach:{a:[-.5,70.5,1.5]}}]]){const f=body(more),pose=makePose(kind),fig=makeFigure(kind,full);for(let k=0;k<90;k++){pose.step(f,{dt:DT,...o});fig.build(pose,f,{dt:DT})}const b=fig.boxes,n=fig.n,P=Array.from({length:n},(_,k)=>dots(b,k*BOX)),seen=new Set([0]),next=[0]
    while(next.length){const a=next.pop();for(let c=0;c<n;c++)if(!seen.has(c)&&(P[a].some(v=>inside(b,c*BOX,v,.012))||P[c].some(v=>inside(b,a*BOX,v,.012)))){seen.add(c);next.push(c)}}
    const lost=[];for(let k=0;k<n;k++)if(!seen.has(k)){const j=k*BOX;lost.push(`${b[j+13]} at ${[0,1,2].map(i=>b[j+i].toFixed(2))}`)}assert.deepEqual(lost,[],`${kind} ${JSON.stringify([more,o])}`)}
})
test('a fin grows out of the plate it is on, along its length and not by one corner',()=>{
  for(const kind of figures)for(const n of ['kneeA','kneeB','elbowA','elbowB']){const {fig,pose}=settle(kind,body({v:[0,0,180]})),b=fig.boxes,own=[],q=BONES.indexOf(n)*7,mid=add(bone(pose,n),turn([...pose.bone.slice(q+3,q+7)],[0,-.35,0]));for(let k=0;k<fig.n;k++)if(hypot(b[k*BOX]-mid[0],b[k*BOX+1]-mid[1],b[k*BOX+2]-mid[2])<.5)own.push(k*BOX)
    for(const j of own){const fin=min(b[j+3],b[j+5])<.13&&b[j+12]<-.1;if(!fin)continue;let held=0;for(let m=0;m<20;m++){const h=(m+.5)/20,at=[0,1,2,3,4,5,6,7,8].map(a=>(a/8-.5)*b[j+5]*(1+(b[j+11]-1)*h)+b[j+12]*b[j+5]*h);if(at.some(z=>{const v=turn([b[j+6],b[j+7],b[j+8],b[j+9]],[0,(h-.5)*b[j+4],z]),p=[v[0]+b[j],v[1]+b[j+1],v[2]+b[j+2]];return own.some(o=>o!==j&&inside(b,o,p,b[j+3]/2+.01))}))held++}
      assert.ok(held>=13,`${kind} ${n}: held along ${held*5}% of its length`)}}
})
test('no long bare neck: under the chin there is a hand of dark at most, and then a collar',()=>{
  for(const kind of figures)for(const yaw of [0,.7,-.7,PI]){const {fig,pose}=settle(kind),h=bone(pose,'head'),W=24,H=100,g=gaze(fig,yaw,{W,H,metres:.7,at:[h[0]*cos(yaw)-h[2]*sin(yaw),h[1]]});let bare=0;for(let y=0;y<H;y++){const k=g[W/2+W*y],at=h[1]+(.5-(y+.5)/H)*.7;if(k>=0&&(fig.boxes[k*BOX+13]&7)===(kind==='oro'?3:4)&&at<h[1]+.10)bare++}
    assert.ok(bare*.007<.13,`${kind} from ${yaw.toFixed(1)}: ${(bare*.7).toFixed(0)} cm`)}
})
test('a wound is a dark limb with a seam of light down it, not a lamp',()=>{
  for(const kind of figures)for(const [name,joint,down] of [['foreA','elbowA',.34],['thighA','hipA',.42],['shinA','kneeA',.42],['shoulderA','shoulderA',.32]]){const f=strip(body(),plate(name),0,[0,20,0]),{fig,pose}=settle(kind,f),j=BONES.indexOf(joint)*7,at=add([...pose.bone.slice(j,j+3)],turn([...pose.bone.slice(j+3,j+7)],[0,-down,0]))
    const paint=k=>fig.boxes[k*BOX+13]&7,LIGHT=2,DARK=kind==='oro'?3:4;for(const yaw of [0,.8,-.8]){const g=gaze(fig,yaw,{W:60,H:24,metres:.4,at:[at[0]*cos(yaw)-at[2]*sin(yaw),at[1]],keep:(q,b)=>hypot(b[q]-at[0],b[q+1]-at[1],b[q+2]-at[2])<.35});let light=0,dark=0;for(const k of g)if(k>=0){if(paint(k)===LIGHT)light++;else if(paint(k)===DARK)dark++}
      const share=light/(light+dark||1);assert.ok(share>.08&&share<.5,`${kind} ${name} from ${yaw}: ${(share*100).toFixed(0)}% light`)}}
})
// What of a head's light is seen from straight ahead, dot by dot: how many, how wide, how tall, and whether it is one blob.
const facing=(kind,f,n=90,o={})=>{const {fig,pose}=settle(kind,f,n,o),h=bone(pose,'head'),b=fig.boxes,W=80,near=j=>hypot(b[j]-h[0],b[j+1]-h[1]-.27,b[j+2]-h[2])<.40,g=gaze(fig,0,{W,H:W,metres:1.2,at:[h[0],h[1]+.27],keep:near}),dots=[];g.forEach((k,i)=>{if(k>=0&&(b[k*BOX+13]&7)===2&&near(k*BOX))dots.push([i%W,floor(i/W)])})
  const on=new Set(dots.map(d=>d[0]+W*d[1])),go=dots.length?[dots[0][0]+W*dots[0][1]]:[],seen=new Set(go);while(go.length){const k=go.pop();for(const d of [1,-1,W,-W])if(on.has(k+d)&&!seen.has(k+d)){seen.add(k+d);go.push(k+d)}}
  const X=dots.map(d=>d[0]),Y=dots.map(d=>d[1]);return {n:dots.length,wide:dots.length?max(...X)-min(...X)+1:0,tall:dots.length?max(...Y)-min(...Y)+1:0,whole:seen.size/(dots.length||1),fig,pose,h}}
const gathers={charge:FULL,charging:1},shut={guard:.1}
test('his face is a low sun: one round light behind a bank, and no line across it',()=>{
  const {n,wide,tall,whole,fig}=facing('oro',body({i:1}));assert.ok(n>300,`${n} dots of light`);assert.ok(wide/tall>1.02&&wide/tall<1.45,`${wide} wide, ${tall} tall`);const fill=n/(wide*tall);assert.ok(fill>.70&&fill<.92,`it fills ${fill.toFixed(2)} of its square; a circle fills .79`);assert.ok(whole>.98,'one piece');for(let k=0;k<fig.n;k++)assert.notEqual(fig.boxes[k*BOX+13],coats.oro.pale,'nothing on him is pale')
})
test('the sun rises whole when he gathers light and narrows when he guards, and is never a slit',()=>{
  const rest=facing('oro',body({i:1})),open=facing('oro',body({i:1,...gathers})),low=facing('oro',body({i:1,...shut}));assert.ok(open.n>rest.n*1.25,`${rest.n} dots at rest, ${open.n} when he gathers`);assert.ok(abs(open.wide/open.tall-1)<.1,`open: ${open.wide} by ${open.tall}`);assert.ok(low.n<rest.n*.5&&low.n>30,`${rest.n} dots at rest, ${low.n} on guard`);assert.ok(low.wide/low.tall>.7&&low.wide/low.tall<1.45,`on guard: ${low.wide} by ${low.tall}`)
})
test('at rest he wears a crown of rays and on guard he is a closed ball, so the two are told apart by outline',()=>{
  const crown=o=>{const {fig,pose}=settle('oro',body({i:1,...o})),h=bone(pose,'head'),b=fig.boxes,W=80,q=BONES.indexOf('head')*7,g=gaze(fig,0,{W,H:W,metres:1.2,at:[h[0],h[1]+.27],keep:(j,b)=>hypot(...sub([b[j],b[j+1],b[j+2]],add(h,turn(pose.bone.slice(q+3,q+7),[0,.25,.1]))))<.42});let n=0;for(const k of g)if(k>=0)n++;return n}
  const rest=crown({}),low=crown(shut);assert.ok(rest>low*1.12,`${rest} dots of head at rest, ${low} on guard`)
})
test('no cheek guards and no mouth plate: below the middle of the sun his head is round',()=>{
  const {fig,pose}=settle('oro',body({i:1})),h=bone(pose,'head'),b=fig.boxes,W=80,g=gaze(fig,0,{W,H:W,metres:1.2,at:[h[0],h[1]+.27],keep:(j,b)=>hypot(b[j]-h[0],b[j+1]-h[1]-.27)<.42&&b[j+2]>h[2]-.02}),out=[];let mx=0,my=0,n=0;g.forEach((k,i)=>{if(k>=0&&(b[k*BOX+13]&7)===2){mx+=i%W;my+=floor(i/W);n++}});mx/=n;my/=n
  for(let a=0;a<16;a++){if(a<9||abs(a-12)<2)continue;let r=0;for(let q=1;q<40;q+=.5){const x=round(mx+q*cos(a*PI/8)),y=round(my-q*sin(a*PI/8));if(x>=0&&y>=0&&x<W&&y<W&&g[x+W*y]>=0)r=q}out.push(r)} // where the neck comes in there is no edge to measure
  assert.ok(min(...out)>max(...out)*.72,`its edge is ${out.map(v=>(v*1.2/W).toFixed(2))} m from the middle of the sun`)
})
// Where a box is, as a bone sees it.
const chestward=(pose,b,j,at='chest')=>{const q=BONES.indexOf(at)*7,c=bone(pose,at);return turn([-pose.bone[q+3],-pose.bone[q+4],-pose.bone[q+5],pose.bone[q+6]],[0,1,2].map(i=>b[j+i]-c[i]))}
// Light on the ring behind him, in dots, seen from one side with the figure this many dots tall.
const ringed=(share,yaw,{far=0,tall=24}={})=>{const {fig,pose}=settle('oro',body({i:1,charge:FULL*share}),120,{far}),c=bone(pose,'chest'),b=fig.boxes,H=round(tall*6.4/4.2),g=gaze(fig,yaw,{W:H,H,metres:6.4,at:[0,0]});let n=0;for(const k of g)if(k>=0&&(b[k*BOX+13]&7)===2&&b[k*BOX+2]<c[2]-.25&&hypot(b[k*BOX]-c[0],b[k*BOX+1]-c[1]-.24)>.8)n++;return n}
test('the ring at his back says how much charge he has: twenty-four dots tall, from in front, from behind and between, more charge is more light',()=>{
  for(const far of [0,FAR+1])for(const yaw of [0,.7,-.7,PI]){const n=[0,.25,.5,.75,1].map(s=>ringed(s,yaw,{far}));assert.equal(n[0],0,`empty is dark: ${n}`);for(let k=1;k<5;k++)assert.ok(n[k]>n[k-1],`far ${far}, turned ${yaw}: ${n} dots`);assert.ok(n[4]>=10,`full, far ${far}, turned ${yaw}: ${n[4]} dots`)}
})
test('the ring is a gauge from the side too: empty is dark, half shows, and full shows more',()=>{
  for(const far of [0,FAR+1])for(const yaw of [PI/2,-PI/2,1.2,-1.2]){const n=[0,.5,1].map(s=>ringed(s,yaw,{far}));assert.equal(n[0],0);assert.ok(n[1]>=3&&n[2]>n[1],`far ${far}, turned ${yaw.toFixed(1)}: ${n} dots`)}
})
test('half the ring is half the charge: the light that shows above his shoulders is the share he has, to a tenth',()=>{
  const all=ringed(1,0,{tall:160});for(const s of [.1,.25,.5,.75,.9]){const seen=ringed(s,0,{tall:160})/all;assert.ok(abs(seen-s)<.08,`${s*100}% of the charge lights ${(seen*100).toFixed(0)}% of what shows`)}
})
test('his ribs stay across the fire when the chest opens, so it is a furnace and never one bare lamp',()=>{
  const {fig,pose}=settle('oro',body({i:1,...gathers}),90),c=bone(pose,'chest'),W=60,g=gaze(fig,0,{W,H:W,metres:1.2,at:[c[0],c[1]+.45]}),b=fig.boxes;let runs=0,was=-1,lit=0;for(let y=0;y<W;y++){const k=g[W/2+W*y];if(k<0)continue;const id=b[k*BOX+13]&7,now=id===2?1:id===3?0:-1;if(now===1)lit++;if(now===1&&was!==1)runs++;was=now}
  assert.ok(runs>=4,`the light down his middle is in ${runs} pieces`);assert.ok(lit>12,`${lit} dots of it`)
})
test('the ring fills one segment at a time, from the shoulders up to the crown',()=>{
  const at=s=>{const {fig,pose}=settle('oro',body({i:1,charge:FULL*s}),120),c=bone(pose,'chest'),b=fig.boxes,o=[];for(let j=0;j<fig.n*BOX;j+=BOX)if((b[j+13]&7)===2&&b[j+2]<c[2]-.25&&hypot(b[j]-c[0],b[j+1]-c[1]-.24)>.8){const v=chestward(pose,b,j);o.push({y:v[1],x:v[0],long:b[j+4]})};return o}
  assert.equal(at(0).length,0);const all=at(1);assert.ok(all.length>=8,`${all.length} segments`);const half=at(.5);assert.ok(half.length<all.length&&max(...half.map(v=>v.y))<max(...all.map(v=>v.y))-.2,'the crown lights last');for(const l of [half,all])assert.ok(abs(l.reduce((a,v)=>a+v.x*v.long,0))<.05,'both sides rise together')
  let was=0;for(let k=1;k<=20;k++){const n=at(k/20).reduce((a,v)=>a+v.long,0);assert.ok(n>was,`at ${k*5}%: ${n.toFixed(2)} m of light after ${was.toFixed(2)}`);was=n}
})
// Rule: a flash is a light that grows and shrinks again by a tenth of its full size.
const flashes=list=>{let most=0;const top=max(...list.map(v=>v[1])),turns=[];let lo=list[0][1],hi=lo,up=0;for(const [t,v] of list){lo=min(lo,v);hi=max(hi,v);if(up<=0&&v>lo+top*.1){turns.push(t);up=1;hi=v}else if(up>=0&&v<hi-top*.1){turns.push(t);up=-1;lo=v}}for(let a=0,b=0;b<turns.length;b++){while(turns[b]-turns[a]>=1)a++;most=max(most,floor((b-a+1)/2))}return most}
const lights=(fig,pose)=>{const b=fig.boxes,before=j=>{const v=chestward(pose,b,j,'head');return abs(v[0])<.03&&abs(v[1]-.27)<.26&&v[2]>.1&&v[2]<.32},behind=j=>{const v=chestward(pose,b,j);return v[2]<-.25&&hypot(v[0],v[1]-.24)>.8&&b[j+3]>.2&&b[j+5]<.2} // the ring's lights are broad and flat
 ;let face=0,ring=0;for(let j=0;j<fig.n*BOX;j+=BOX)if((b[j+13]&7)===2){const a=b[j+3]*b[j+4];if(before(j))face+=a;else if(behind(j))ring+=a}return {face,ring}}
test('nothing on either flashes more than three times a second, even when guard, charge and blows are thrown to and fro every step',()=>{
  for(const kind of figures)for(const every of [1,2,3,5,8,12,20]){const f=body({i:1}),pose=makePose(kind),fig=makeFigure(kind,full),seen={face:[],ring:[],sword:[]};for(let k=0;k<600;k++){const on=floor(k/every)%2;f.guard=on?.1:-1;f.charging=on?0:1;f.charge=on?0:FULL;pose.step(f,{dt:DT});fig.build(pose,f,{dt:DT});const l=lights(fig,pose);if(kind==='oro'){seen.face.push([k*DT,l.face]);seen.ring.push([k*DT,l.ring])}}
    for(let k=0;k<600;k++){f.guard=-1;f.charging=0;f.act=floor(k/every)%2?{shape:'down',tip:200,left:.2,live:false}:null;pose.step(f,{dt:DT});fig.build(pose,f,{dt:DT});seen.sword.push([k*DT,fig.steel])}
    for(const n in seen)if(seen[n].length)assert.ok(flashes(seen[n])<=3,`${kind}'s ${n}, thrown over every ${every} steps: ${flashes(seen[n])} a second`)}
})
test('the sword is out in time for a blow, however short a while ago it was put away',()=>{
  for(const kind of figures)for(const rest of [1,4,8,14,22,30,50]){const f=body(),pose=makePose(kind),fig=makeFigure(kind,full),go=(n,act)=>{f.act=act;for(let k=0;k<n;k++){pose.step(f,{dt:DT});fig.build(pose,f,{dt:DT})}},blow={shape:'down',tip:200,left:.3,live:false};go(60,null);go(20,blow);go(rest,null);go(9,blow);assert.ok(fig.steel>.9,`${kind}, ${rest} steps after the last: ${fig.steel.toFixed(2)} of it`)}
})
test('his blades frame the back and leave the legs alone',()=>{
  const {fig,pose}=settle('aster'),g=(()=>{const f=body();for(const w of ['wingA','wingB'])strip(f,plate(w),0);f.chips.length=0;return settle('aster',f).fig})(),seen=gaze(fig,PI),hip=bone(pose,'pelvis')[1];let low=9;const key=(q,j)=>[...q.boxes.slice(j,j+6)].map(v=>v.toFixed(3)).join(),kept=new Set();for(let j=0;j<g.n*BOX;j+=BOX)kept.add(key(g,j));const wing=n=>!kept.has(key(fig,n*BOX))
  for(let n=0;n<fig.n;n++)if(wing(n))for(const c of corners(fig.boxes,n*BOX))low=min(low,c[1]);assert.ok(low>hip+.1,`lowest point of a blade ${low.toFixed(2)}, hips at ${hip.toFixed(2)}`);const trunk=gaze(g,PI),W=56;let all=0,hid=0;trunk.forEach((v,k)=>{if(v<0)return;const x=k%W;if(abs(x-W/2)>5)return;all++;if(wing(seen[k]))hid++});assert.ok(hid<all*.12,`${hid} of ${all} dots of the trunk are behind a blade`)
})
test('gold is an accent and one colour leads: white and teal for one, crimson for the other',()=>{
  for(const [kind,lead] of [['aster',[0,3,5]],['oro',[0,4]]])for(const yaw of [0,.7,PI]){const {fig}=settle(kind),s=gaze(fig,yaw),n=new Array(8).fill(0);let all=0;s.forEach(v=>{if(v>=0){n[fig.boxes[v*BOX+13]&7]++;all++}});assert.ok(n[1]/all<.2,`${kind} turned ${yaw}: gold ${(n[1]/all).toFixed(2)}`);assert.ok(lead.reduce((a,k)=>a+n[k],0)/all>.5,`${kind} turned ${yaw}: ${n.map(v=>(v/all).toFixed(2))}`)}
})
const along=(fig,pose)=>{const d=sub(pose.tip,pose.hand).map(v=>v/BLADE),b=fig.boxes,out=[];for(let j=0;j<fig.n*BOX;j+=BOX){const c=corners(b,j).map(v=>sub(v,pose.hand)),a=c.map(v=>v[0]*d[0]+v[1]*d[1]+v[2]*d[2]),off=max(...c.map((v,k)=>len(sub(v,d.map(x=>x*a[k])))));if(off<.42&&max(...a)>.5)out.push({far:max(...a),wide:b[j+3]*b[j+10],thick:b[j+5]*b[j+11],long:b[j+4],near:Math.min(...a),id:b[j+13]&7})}return out}
test('a saber that is off is a handle and nothing else',()=>{
  for(const kind of figures){const {fig,pose}=settle(kind,body(),400);assert.deepEqual(along(fig,pose),[],kind);assert.ok(fig.steel<.01)}
})
test('a saber that is on is round light from the handle to the tip, as thick at the end as at the start, and no metal',()=>{
  for(const kind of figures)for(const f of [wound,body({guard:0})]){const {fig,pose}=settle(kind,f,60),l=along(fig,pose).filter(q=>q.long>.3); // a hand that braces the blade is not the blade
    assert.ok(l.length>0);const most=max(...l.map(q=>q.far));assert.ok(most>.94*BLADE&&most<1.03*BLADE,`${kind}: ${most.toFixed(2)} m of ${BLADE}`)
    for(const q of l){assert.equal(q.id,2,`${kind}: something in the blade is not light`);assert.ok(abs(q.wide-q.thick)<.02,`${kind} is flat: ${q.wide} by ${q.thick}`)}}
})
test('it comes on in a tenth of a second, stays on between blows and goes out by itself',()=>{
  for(const kind of figures){const f=body(),pose=makePose(kind),fig=makeFigure(kind,full),go=(s,act)=>{f.act=act;for(let k=0;k<s/DT;k++){pose.step(f,{dt:DT});fig.build(pose,f,{dt:DT})}return fig.steel},blow={shape:'down',tip:200,left:.3,live:false};go(3,null);assert.ok(go(.12,blow)>.88);assert.ok(go(1,null)>.95,'on between two blows');assert.ok(go(3,null)<.01,'off when nobody needs it')}
})

// ------------------------------------------------------------- open, crack, leave
test('his fire burns behind ribs: three pairs cross it, more of it shows when he charges, and there is no jewel in a gold frame',()=>{
  const seen=o=>{const f=body({i:1,...o}),{fig,pose}=settle('oro',f,90),c=bone(pose,'chest'),W=40,H=60,g=gaze(fig,0,{W,H,metres:.62,at:[c[0],c[1]+.47],keep:(j,b)=>abs(b[j]-c[0])<.7&&b[j+2]>c[2]}),ids=[];for(let y=0;y<H;y++){const n=g[W/2-4+W*y];ids.push(n<0?-1:fig.boxes[n*BOX+13]&7)}let turns=0;for(let y=1;y<H;y++)if((ids[y]===2)!==(ids[y-1]===2))turns++;let gold=0,light=0;for(const n of g)if(n>=0){const id=fig.boxes[n*BOX+13]&7;if(id===1)gold++;if(id===2)light++}return {turns,gold,light:light/g.length}}
  const rest=seen({}),hot=seen({charge:FULL,charging:1});assert.ok(rest.turns>=5,`${rest.turns} edges between fire and rib down the middle`);assert.equal(rest.gold,0);assert.equal(hot.gold,0);assert.ok(hot.light>rest.light*1.6,`${rest.light.toFixed(2)} lit at rest, ${hot.light.toFixed(2)} charged`)
})
test('charging opens the plates from the heart outward and a guard shuts them',()=>{
  const f=body({act:{kind:'strike',shape:'down',tip:200,left:1,age:0,ready:9,live:false}}),{fig,pose}=settle('aster',body(),60);const c=plate('chestA'),s=plate('shinA');assert.ok(fig.open[c]<.1)
  let first=[0,0];for(let k=0;k<60;k++){pose.step(f,{dt:DT});fig.build(pose,f,{dt:DT});for(const [n,p] of [[0,c],[1,s]])if(!first[n]&&fig.open[p]>.5)first[n]=k+1}
  assert.ok(first[0]&&first[1]&&first[0]<first[1],`${first}`);const g=body({guard:0});for(let k=0;k<20;k++){pose.step(g,{dt:DT});fig.build(pose,g,{dt:DT})}assert.ok(fig.open.every(o=>o<.12),`${[...fig.open]}`)
})
test('light from the core shows more when the plates open',()=>{
  const lit=(f,n)=>{const {fig}=settle('aster',f,n);let s=0;for(let j=0;j<fig.n*BOX;j+=BOX)if(fig.boxes[j+13]===coats.aster.light)s+=fig.boxes[j+14]*fig.boxes[j+3]*fig.boxes[j+4];return s}
  assert.ok(lit(body({act:{kind:'strike',shape:'down',tip:200,left:1,age:0,ready:9,live:false}}),60)>lit(body(),60)*1.5)
})
test('a struck plate cracks first, and only then leaves; the outline shows it gone',()=>{
  for(const kind of figures){const p=plate('shoulderA'),whole=settle(kind),cracked=settle(kind,strip(body(),p,.7),60),gone=settle(kind,strip(body(),p,.2),60)
    assert.equal(whole.fig.state[p],2);assert.equal(cracked.fig.state[p],1);assert.equal(gone.fig.state[p],0);assert.ok(apart(shadow(whole.fig,0),shadow(gone.fig,0))>.05,`${kind} ${apart(shadow(whole.fig,0),shadow(gone.fig,0)).toFixed(3)}`)}
})
test('what left the body is drawn where its blocks are, as that plate, and its blocks are not drawn twice',()=>{
  const p=plate('chestB'),f=body(),{fig,pose}=settle('oro',f,30);strip(f,p,.2,[3,66,2]);pose.step(f,{dt:DT});fig.build(pose,f,{dt:DT});assert.equal(fig.loose.length,1);const l=fig.loose[0];assert.equal(l.plate,p);assert.ok(len(sub(l.x,[3,66,2]))<1e-6);assert.ok(f.chips.every(c=>fig.holds(c)))
  let there=0;for(let j=0;j<fig.n*BOX;j+=BOX)if(len(sub([fig.boxes[j],fig.boxes[j+1]+70,fig.boxes[j+2]],[3,66,2]))<1.1)there++;assert.ok(there>=2)
  for(const c of f.chips)f.armour.set(c.cell.x,c.cell.y,c.cell.z,c.id);f.chips.length=0;pose.step(f,{dt:DT});fig.build(pose,f,{dt:DT});assert.equal(fig.loose.length,0);assert.equal(fig.state[p],2)
})
test('every plate has a shape of its own on every body: take it away and there are fewer boxes, left as many as right',()=>{
  for(const kind of figures){const whole=settle(kind,body(),30).fig.n,less=plates.map((_,p)=>{const f=strip(body(),p,0);f.chips.length=0;return whole-settle(kind,f,30).fig.n})
    plates.forEach((n,p)=>{assert.ok(less[p]>=1,`${kind} ${n} ${less[p]}`);if(n.endsWith('A'))assert.equal(less[p],less[plate(n.replace(/A$/,'B'))],`${kind} ${n}`)})}
})
test('a crumb from a plate that still holds is drawn as a crumb',()=>{const f=body(),{fig,pose}=settle('aster',f,30);strip(f,plate('back'),.8);pose.step(f,{dt:DT});fig.build(pose,f,{dt:DT});assert.equal(fig.loose.length,0);assert.ok(f.chips.every(c=>!fig.holds(c)))})

test('a plate that is put back comes in open and hot, then closes and cools within a second',()=>{
  for(const kind of figures){const p=plate('chestA'),f=strip(body(),p,0),{fig,pose}=settle(kind,f,40);assert.equal(fig.state[p],0);for(const c of f.chips)f.armour.set(c.cell.x,c.cell.y,c.cell.z,c.id);f.chips.length=0
    const heat=()=>{let h=0;for(let j=0;j<fig.n*BOX;j+=BOX)if(fig.boxes[j+13]%8!==2)h=max(h,fig.boxes[j+14]);return h},tick=()=>{pose.step(f,{dt:DT});fig.build(pose,f,{dt:DT})};tick();assert.equal(fig.state[p],2);assert.ok(fig.open[p]>.8,`open ${fig.open[p]}`);assert.ok(heat()>90,`heat ${heat()}`)
    let last=fig.open[p];for(let k=0;k<60;k++){tick();assert.ok(fig.open[p]<=last+1e-6);last=fig.open[p]}assert.ok(last<.02&&heat()<5,`${last} ${heat()}`);assert.ok(fig.open[plate('chestB')]<.05)}
})
test('a fresh body does not begin with every plate flying shut',()=>{const {fig}=settle('aster',body(),1);assert.ok(max(...fig.open)<.1)})

// ------------------------------------------------------------- picked up, and put back by a friend
const drop=(at=[2,70,0],p='chestA')=>{const f=strip(body(),plate(p),.2,at),law=makePieces();law.step([f],DT);return {f,law,piece:law.list[0],p:plate(p)}}
const count_=f=>f.armour.cells.reduce((n,c)=>n+(c>0),0)+f.chips.length
test('blocks that leave together travel as one body with their weight and their speed',()=>{
  const f=strip(body(),plate('chestA'),.2);f.chips.forEach((c,k)=>{c.v=[k%2?10:20,0,k]});const p=[0,1,2].map(k=>f.chips.reduce((s,c)=>s+c.v[k],0)/f.chips.length),law=makePieces({gravity:0,drag:0});law.step([f],0)
  assert.equal(law.list.length,1);const q=law.list[0];assert.equal(q.cells.length,f.chips.length);assert.ok(q.mass>5&&q.mass<60);assert.ok(len(sub(q.v,p))<1e-9);assert.equal(count_(f),N)
})
test('old crumbs far away do not fly back to join a plate',()=>{const f=strip(body(),plate('chestA'),.2);f.chips[0].x=[60,3,0];f.chips[0].age=4;const law=makePieces();law.step([f],DT);assert.equal(law.list[0].cells.length,f.chips.length-1)})
test('a hold is a joint between two real weights: what one gains the other loses',()=>{
  const {f,law,piece}=drop([1.5,70,0]),friend=body({i:2,x:[3,70,0],v:[0,0,30]});law.step([f],DT,{gravity:0});assert.ok(law.grab(piece,friend));const m=()=>[0,1,2].map(k=>friend.mass*friend.v[k]+piece.mass*piece.v[k]),a=m();for(let k=0;k<240;k++){law.step([f],1/120,{gravity:0,drag:0});friend.x=friend.x.map((x,k)=>x+friend.v[k]/120)}
  assert.ok(len(sub(m(),a))<1e-6*len(a),`${m()} ${a}`);assert.ok(len(sub(piece.x,friend.x))<2.2);assert.ok(friend.v[2]<30&&friend.v[2]>25,'carrying costs speed')
})
test('a hold gives back no more than it was given',()=>{
  const {f,law,piece}=drop([1.5,70,0]),friend=body({i:2,x:[4,70,0],v:[0,0,0]});piece.v=[-20,5,9];law.grab(piece,friend);const e=()=>.5*friend.mass*len(friend.v)**2+.5*piece.mass*len(piece.v)**2+law.stretch(piece);let was=e();for(let k=0;k<600;k++){law.step([f],1/120,{gravity:0,drag:0});friend.x=friend.x.map((x,k)=>x+friend.v[k]/120);const now=e();assert.ok(now<=was+max(1,was*.02),`${k}: ${was} to ${now}`);was=now}
})
test('no hand is long enough to take what is far away, and a piece has one holder',()=>{const {law,piece}=drop([2,70,0]);assert.equal(law.grab(piece,body({i:2,x:[40,70,0]})),false);const a=body({i:2,x:[3,70,0]});assert.equal(law.grab(piece,a),true);assert.equal(law.grab(piece,body({i:3,x:[1,70,0]})),false);law.drop(piece);assert.equal(law.grab(piece,body({i:3,x:[1,70,0]})),true)})
test('a friend puts the plate back: the same blocks, paid for out of the friend’s own charge',()=>{
  const {f,law,piece,p}=drop([1.5,70,0]),friend=body({i:2,x:[2.6,70,.4],charge:6e6}),had=f.charge,cost=energyIn(piece.cells);law.grab(piece,friend);let t=0,back=null;while(!back&&t<8){law.step([f],1/120,{gravity:0});law.mend(piece,f,friend,1/120);t+=1/120;back=law.events.find(e=>e.type==='mended')??null}
  assert.ok(back,'it went back');assert.equal(wholeness(f.armour,full)[p],1);assert.equal(f.chips.length,0);assert.equal(count_(f),N);assert.equal(law.list.length,0);assert.equal(f.charge,had,'being hurt never pays');assert.ok(abs(6e6-friend.charge-cost)<1,`paid ${6e6-friend.charge}, owed ${cost}`);assert.ok(cost>1e4);assert.ok(t>cost/WELD*.99,'it takes time');assert.ok(t<3)
})
test('a friend with nothing left cannot put it back, and nobody is charged for half a job',()=>{
  const {f,law,piece,p}=drop([1.5,70,0]),friend=body({i:2,x:[2.6,70,.4],charge:1000});law.grab(piece,friend);for(let k=0;k<600;k++){law.step([f],1/120,{gravity:0});law.mend(piece,f,friend,1/120)}
  assert.ok(wholeness(f.armour,full)[p]<GONE);assert.equal(friend.charge+piece.paid,1000);law.drop(piece);assert.equal(friend.charge,1000);assert.equal(count_(f),N)
})
test('two bodies racing past each other cannot fit a plate',()=>{const {f,law,piece}=drop([1.5,70,0]),friend=body({i:2,x:[2.6,70,0],v:[0,0,90]});law.grab(piece,friend);assert.equal(law.mend(piece,f,friend,.1),false);assert.equal(piece.paid,0)})
test('a plate is held at arm’s length and has to be brought to the body before it can be welded',()=>{
  const {f,law,piece}=drop([4.5,70,0]),friend=body({i:2,x:[7.2,70,0],charge:6e6});assert.equal(law.grab(piece,friend),true);for(let k=0;k<240;k++)law.step([f],1/120,{gravity:0})
  assert.ok(len(sub(piece.x,friend.x))<1.35,`${len(sub(piece.x,friend.x))}`);assert.equal(law.mend(piece,f,friend,1/60),false);assert.equal(piece.paid,0);assert.equal(piece.done,0)
  for(let k=0;k<240;k++){friend.x[0]-=.02;law.step([f],1/120,{gravity:0})}assert.equal(law.mend(piece,f,friend,1/60),true);assert.ok(piece.done>0&&piece.done<1)
})
test('a hit makes the hand let go',()=>{const {f,law,piece}=drop([1.5,70,0]),friend=body({i:2,x:[2.6,70,0]});law.grab(piece,friend);friend.down=.6;law.step([f],DT);assert.equal(piece.held,null);assert.ok(law.events.some(e=>e.type==='dropped'))})
test('a piece falls, lands and stays; when the round mends itself the piece goes with its blocks',()=>{
  const {f,law,piece}=drop([2,20,0]);let k=0;while(!piece.still&&k++<2000)law.step([f],1/120,{solid:x=>x[1]<0});assert.ok(piece.still);assert.ok(piece.x[1]>=0&&piece.x[1]<1.5);for(const c of f.chips){assert.equal(c.x[0],piece.x[0]);f.armour.set(c.cell.x,c.cell.y,c.cell.z,c.id)}f.chips.length=0;law.step([f],DT);assert.equal(law.list.length,0)
})
test('through a whole fight with a friend who mends, no block is made or lost and every joule has an owner',()=>{
  const a=arena({seed:13,minds:[true,true]}),law=makePieces(),friend=body({i:2,x:[0,70,5],charge:FULL});let mended=0,joules=0
  for(let t=0;t<9600;t++){a.step();const f=a.s.f[0];if(a.s.phase==='mend')law.clear();else law.step(a.s.f,1/120);const piece=law.list.find(p=>p.of===f);if(piece){if(!piece.held){friend.x=piece.x.map((v,k)=>v+(k===0?1:0));friend.v=[...piece.v];law.grab(piece,friend)}friend.x=f.x.map((v,k)=>v+(k===2?2:0));friend.v=[...f.v];piece.x=f.x.map((v,k)=>v+(k===2?1:0));piece.v=[...f.v];const was=friend.charge+piece.paid;law.mend(piece,f,friend,1/120);for(const e of law.events)if(e.type==='mended'){mended++;joules+=e.energy}assert.ok(friend.charge+piece.paid<=was+1e-6)}for(const g of a.s.f)assert.equal(count_(g),N,`tick ${t}`)}
  assert.ok(mended>0,'someone was mended');assert.ok(abs(FULL-friend.charge-joules-law.list.reduce((s,p)=>s+p.paid,0))<1)
})
test('hostile hands get nothing',()=>{
  const {f,law,piece}=drop();for(const bad of [null,undefined,{},{x:[NaN,0,0],v:[0,0,0],mass:1,charge:1},{x:[2,70,0],v:[0,0,0],mass:NaN,charge:1},{x:[2,70,0],v:'no',mass:400,charge:1},'x',7])assert.equal(law.grab(piece,bad),false)
  for(const bad of [null,{},'x',{cells:[]}])assert.equal(law.grab(bad,body()),false);const g=body({i:2,x:[2.5,70,0],charge:NaN});assert.equal(law.grab(piece,g),true);assert.equal(law.mend(piece,f,g,.1),false);for(const dt of [NaN,Infinity,-1,'x'])law.step([f],dt);law.step(null,DT);law.step([null,{},{chips:7}],DT);for(const v of [...piece.x,...piece.v])assert.ok(Number.isFinite(v))
  const many=makePieces();for(let k=0;k<200;k++)many.step([strip(body(),k%plates.length,.2)],DT);assert.ok(many.list.length<=many.room)
})

// ------------------------------------------------------------- what a breaker found
test('a plate that cracked first and left later is drawn where its piece is, not halfway to its old crumbs',()=>{
  const f=body(),{fig,pose}=settle('aster',f,30),law=makePieces(),p=plate('chestA'),c=cellsOf(p),friend=body({i:2,x:[4,70,0]}),off=(list,at)=>{for(const [x,y,z] of list){f.chips.push({x:[...at],v:[0,0,0],id:f.armour.get(x,y,z),cell:{x,y,z},age:0});f.armour.set(x,y,z,0)}},tick=()=>{for(const q of f.chips)q.age+=DT;law.step([f],DT,{gravity:0});pose.step(f,{dt:DT});fig.build(pose,f,{dt:DT})}
  off(c.slice(0,floor(c.length*.4)),[1,70,0]);for(let k=0;k<60;k++)tick();off(c.slice(floor(c.length*.4)),[1.5,70,0]);tick();const piece=law.list[0];assert.ok(piece);assert.ok(law.grab(piece,friend));for(let k=0;k<240;k++){friend.x[0]+=.05;tick()}
  assert.equal(fig.loose.length,1);assert.ok(len(sub(fig.loose[0].x,piece.x))<1e-6,`drawn ${len(sub(fig.loose[0].x,piece.x)).toFixed(2)} m from the piece`)
})
test('taking hold gives nothing: from the instant before the hand closes, the two together never have more',()=>{
  for(const [at,v] of [[[7.19,70,0],[0,0,0]],[[4.4,71.2,.8],[6,-3,2]],[[6,70,1],[-12,2,0]]]){const {law,piece,f}=drop([4,70,0]),friend=body({i:2,x:at,v:[0,0,0]});piece.v=[...v];friend.charge=0;const e=()=>.5*friend.mass*len(friend.v)**2+.5*piece.mass*len(piece.v)**2+law.stretch(piece),was=e();assert.ok(law.grab(piece,friend));assert.ok(e()<=was+1e-6,`the grab itself made ${(e()-was).toFixed(0)} J`);let top=0;for(let k=0;k<480;k++){law.step([f],1/120,{gravity:0,drag:0});friend.x=friend.x.map((x,k)=>x+friend.v[k]/120);top=max(top,e())}
    assert.ok(top<=was+1e-6,`${was.toFixed(0)} J became ${top.toFixed(0)}`);friend.charge=5e6;for(let k=0;k<480;k++){law.step([f],1/120,{gravity:0,drag:0});friend.x=friend.x.map((x,k)=>x+friend.v[k]/120)}assert.ok(len(sub(piece.x,friend.x))<1.4,'and it still comes to the hand')}
})
test('drawing a piece in is the arm’s work and the arm is paid out of the holder’s own charge',()=>{
  const {law,piece,f}=drop([4,70,0]),friend=body({i:2,x:[7.1,70,0],charge:5e6});law.grab(piece,friend);const all=()=>friend.charge+piece.paid+.5*friend.mass*len(friend.v)**2+.5*piece.mass*len(piece.v)**2+law.stretch(piece);let was=all();const start=was;for(let k=0;k<480;k++){law.step([f],1/120,{gravity:0,drag:0});friend.x=friend.x.map((x,k)=>x+friend.v[k]/120);const now=all();assert.ok(now<=was+1e-3,`step ${k}: ${(now-was).toFixed(4)} J from nowhere`);was=now}assert.ok(friend.charge<5e6&&start-was<5e3)
})
test('a friend takes a plate by its near edge: the palm stays outside it and the fingers reach over it',()=>{
  for(const kind of figures){const {law,piece,f}=drop([4,70,0]),friend=body({i:1,x:[5.6,70,.8],face:[-1,0,0],charge:3e7}),pose=makePose(kind),fig=makeFigure(kind,full);assert.deepEqual(law.handle(piece),piece.x,'loose: where it is');assert.ok(law.grab(piece,friend))
    for(let k=0;k<90;k++){law.step([f],DT,{gravity:0});pose.step(friend,{dt:DT,foe:f,reach:{a:law.handle(piece)}});fig.build(pose,friend,{dt:DT})}
    const d=sub(piece.x,add(friend.x,pose.grip)),near=sub(piece.x,friend.x);assert.ok(len(d)>.22&&len(d)<.40,`${kind}: palm ${len(d).toFixed(2)} m from the middle of the plate`);assert.ok(dot(d,near)/len(d)/len(near)>.8,`${kind}: on the side of the one who holds it`)}
  const law=makePieces();for(const bad of [null,undefined,{},{x:[NaN,0,0]},7])assert.equal(law.handle(bad),null)
})
test('grabbing and letting go again and again is not an engine',()=>{const {law,piece,f}=drop([4,70,0]),friend=body({i:2,x:[7.1,70,0],charge:0});for(let n=0;n<60;n++){law.grab(piece,friend);for(let k=0;k<6;k++)law.step([f],1/120,{gravity:0,drag:0});law.drop(piece)}assert.ok(len(piece.v)<2.1,`${len(piece.v)} m/s with nothing paid`)})
test('a hand that is torn away lets go',()=>{const {law,piece,f}=drop([4,70,0]),friend=body({i:2,x:[5,70,0]});law.grab(piece,friend);law.step([f],1/120);friend.x=[500,70,0];law.step([f],1/120,{gravity:0});assert.equal(piece.held,null);assert.ok(len(piece.v)<30,`${len(piece.v)}`);assert.ok(law.events.some(e=>e.type==='dropped'))})
test('more loose plates than there is room for are let go once, not made again every step',()=>{
  const law=makePieces(),fs=Array.from({length:40},(_,i)=>{const f=body({i});strip(f,plate('chestA'),0);strip(f,plate('chestB'),0);return f});let off=0;for(let k=0;k<30;k++){law.step(fs,1/120);off+=law.events.filter(e=>e.type==='off').length;for(const f of fs)for(const c of f.chips)c.age+=1/120}assert.equal(off,80);assert.equal(law.list.length,law.room)
})
test('what comes back after a broken mend never lifts a charge above where it stood or above what a body can hold',()=>{
  const {f,law,piece}=drop([1.5,70,0]),friend=body({i:2,x:[2.6,70,.4],charge:FULL});law.grab(piece,friend);for(let k=0;k<6;k++){law.step([f],1/120,{gravity:0});law.mend(piece,f,friend,1/120)}assert.ok(piece.paid>0);friend.charge=min(FULL,friend.charge+1.2e6);law.drop(piece);assert.ok(friend.charge<=FULL,`${friend.charge}`)
})
test('blocks that found their own way home are not paid for and not put in twice',()=>{
  const {f,law,piece}=drop([1.5,70,0]),friend=body({i:2,x:[2.6,70,.4],charge:6e6});law.grab(piece,friend);law.step([f],1/120,{gravity:0});for(const c of f.chips)f.armour.set(c.cell.x,c.cell.y,c.cell.z,c.id);f.chips=[];for(let k=0;k<120;k++)law.mend(piece,f,friend,1/60);assert.equal(friend.charge,6e6);assert.ok(!law.events.some(e=>e.type==='mended'));assert.equal(count_(f),N)
  const b=drop([1.5,70,0]),pal=body({i:2,x:[2.6,70,.4],charge:6e6});b.law.grab(b.piece,pal);b.law.step([b.f],1/120,{gravity:0});const c=b.f.chips[0];b.f.chips.splice(0,1);b.f.chips.push({...c,in:undefined,x:[9,70,0],age:0});for(let k=0;k<120;k++)b.law.mend(b.piece,b.f,pal,1/60);assert.equal(count_(b.f),N)
})
test('a field that throws, armour that is gone and a list with nothing in it do not stop a picture',()=>{
  const g=makeFigure('aster',full),p=makePose('aster');p.step(body(),{dt:DT});for(const key of ['armour','chips','charge','x','v','down','guard','i','act']){const f=body();Object.defineProperty(f,key,{get(){throw new Error('no')}});g.build(p,f,{dt:DT});assert.ok(g.n>0)}
  let reads=0;const long=body();long.chips=new Proxy([],{get(t,k){if(++reads>2e4)throw new Error('read the whole list');return k==='length'?3e7:t[k]},has(t,k){if(++reads>2e4)throw new Error('read the whole list');return k in t}});g.build(p,long,{dt:DT});assert.ok(reads<=2e4,`${reads} reads`);assert.ok(g.n>0) // counted, not timed: a clock measures the machine
  const {f,law,piece}=drop([1.5,70,0]),friend=body({i:2,x:[2.6,70,0]});law.grab(piece,friend);delete f.armour;assert.equal(law.mend(piece,f,friend,DT),false);law.step([f],DT)
})

// ------------------------------------------------------------- the path of a blow
const swung=(kind,shape,frames,o={},fps=60)=>{const f=body({v:[0,0,200]}),foe=body({i:1,x:[0,70,90],face:[0,0,-1]}),pose=makePose(kind),fig=makeFigure(kind,full),out=[],dt=1/fps,go=()=>{pose.step(f,{dt,foe});fig.build(pose,f,{dt,...o})};for(let k=0;k<30;k++)go();f.act={kind:'strike',shape,tip:140,left:1,age:0,ready:.1,live:true,until:1};let gap=90;while(gap>REACH+.5){foe.x=[0,70,gap];go();gap-=200/fps}f.act=null;f.wait=.14;f.v=[0,0,120];for(let k=0;k<frames;k++){go();out.push({n:fig.n,path:fig.path,b:fig.boxes.slice(0,fig.n*BOX),tip:[...pose.tip]})}return out}
test('a blow leaves its path in the air: one unbroken crescent, widest at the blade and closing to a point',()=>{
  for(const kind of figures)for(const shape of ['down','right']){const all=swung(kind,shape,40),q=all.reduce((a,b)=>b.path>a.path?b:a),at=(q.n-q.path)*BOX,b=q.b;assert.ok(q.path>=9&&q.path<=40,`${kind} ${shape}: ${q.path} pieces`)
    const mid=(j,y,x=0)=>add(turn([b[j+6],b[j+7],b[j+8],b[j+9]],[x*b[j+3]*(y>0?b[j+10]:1),y*b[j+4],0]),[b[j],b[j+1],b[j+2]]);let last=9,long=0
    for(let k=0;k<q.path;k++){const j=at+k*BOX;assert.equal(b[j+13]&7,2,'made of light');assert.ok(b[j+10]<=1&&b[j+3]<=last+1e-6,'narrower the older it is');last=b[j+3];long+=b[j+4];if(k){const d=sub(mid(j,-.5),mid(j-BOX,.5)),on=turn([b[j+6],b[j+7],b[j+8],b[j+9]],[0,1,0]),gap=dot(d,on);assert.ok(gap<.01&&gap>-.3&&len(sub(d,on.map(v=>v*gap)))<.03,`${kind} ${shape}: a gap of ${gap.toFixed(3)} m, ${len(sub(d,on.map(v=>v*gap))).toFixed(3)} m to the side`)}}
    const outer=[-.5,.5].map(x=>len(sub(mid(at,-.5,x),q.tip)));assert.ok(min(...outer)<.06,`starts ${min(...outer).toFixed(2)} m from the point of the blade`);assert.ok(b[at+3]>.35,'broad at the blade');assert.ok(last*b[at+(q.path-1)*BOX+10]<.08,'a point at the end');assert.ok(long>2.5,`${long.toFixed(1)} m long`);assert.equal(all.at(-1).path,0,'and it is gone after half a second')}
})
test('no blow, no path; a guard, a flight and a fall leave none, and the budget holds with one',()=>{
  for(const kind of figures){for(const m of [{},{guard:.1},{v:[180,20,0]},{down:.8,v:[60,0,0]}]){const f=body(m),{fig}=settle(kind,f,20);assert.equal(fig.path,0)}for(const shape of ['down','up','left','right','tap'])for(const q of swung(kind,shape,20))assert.ok(q.n<=BUDGET)}
})
test('lifting the blade to strike leaves no path; only the blow itself does',()=>{
  for(const kind of figures)for(const shape of ['down','up','left','right','tap']){const f=body({v:[0,0,200]}),foe=body({i:1,x:[0,70,160]}),pose=makePose(kind),fig=makeFigure(kind,full);for(let k=0;k<30;k++){pose.step(f,{dt:DT,foe});fig.build(pose,f,{dt:DT})}
    f.act={kind:'strike',shape,tip:140,left:1,age:0,ready:.1,live:false,until:1};for(let k=0;k<40;k++){if(k===8)f.act.live=true;foe.x=[0,70,160-k*3];pose.step(f,{dt:DT,foe});fig.build(pose,f,{dt:DT});assert.equal(fig.path,0,`${kind} ${shape}: a path with the other one ${foe.x[2]} m away`)}}
})
test('every light on a body and in the air is handed over with the same grain, so a path has no step of brightness in it',()=>{
  for(const [i,kind] of figures.entries())for(const box of [true,false]){const grain=new Set(),plain=new Set(),view={look:null,cube:(...a)=>{((a[8]&7)===2?grain:plain).add(a[10])}};if(box)view.box=(...a)=>{((a[13]&7)===2?grain:plain).add(a[15])}
    const p=makePuppet(i,full,kind);view.look=new Proxy({},{get:()=>[1,1,1]});p.draw(view,body({i,charge:FULL,charging:1}),[0,70,0],{dt:DT});assert.deepEqual([...grain],[128],`${kind}: ${[...grain].length} grains of light`);assert.ok(plain.size>10,'and the plates keep theirs')}
})
test('the path is the same length at 30 pictures a second and at 120, and cheaper far away',()=>{
  const long=(fps,o)=>max(...swung('aster','right',fps/2,o,fps).map(q=>{let s=0;for(let k=q.n-q.path;k<q.n;k++)s+=q.b[k*BOX+4];return s})),a=long(30),b=long(120);assert.ok(abs(a/b-1)<.3,`${a.toFixed(1)} and ${b.toFixed(1)} m`);assert.ok(max(...swung('aster','right',20,{},120).map(q=>q.path))<=40);assert.ok(max(...swung('aster','right',20,{far:FAR+1}).map(q=>q.path))<=9)
})

test('two strokes are two paths: the second never starts from where the first one ended',()=>{
  for(const kind of figures)for(const shape of ['zed','triangle'])for(const fps of [30,60,120]){const f=body({v:[0,0,40]}),foe=body({i:1,x:[0,70,4.4],v:[0,0,40],face:[0,0,-1]}),pose=makePose(kind),fig=makeFigure(kind,full),dt=1/fps;let gone=0,was=false,at=null,second=0
    const go=s=>{for(let k=0;k<s*fps;k++){pose.step(f,{dt,foe});fig.build(pose,f,{dt});if(pose.cutting&&!was){gone=0;at=null}if(pose.cutting){if(at)gone+=len(sub(pose.tip,at));at=[...pose.tip]}was=pose.cutting;let l=0;for(let i=fig.n-fig.path;i<fig.n;i++)l+=fig.boxes[i*BOX+4];if(f.act?.left===1&&f.act.live){second=max(second,fig.path);assert.ok(l<=gone*1.25+.3,`${kind} ${shape} at ${fps}: a path of ${l.toFixed(1)} m when this stroke has gone ${gone.toFixed(1)} m`)}}}
    go(.5);f.act={kind:'strike',shape,tip:140,left:2,age:0,ready:.1,live:false,until:1};go(.1);f.act.live=true;go(.12);f.act.live=false;f.act.left=1;go(.1);f.act.live=true;go(.2);assert.ok(second>5,`${kind} ${shape} at ${fps}: the second stroke has a path of its own`)}
})
test('a blow that never went leaves no path, and neither does an open hand',()=>{
  for(const kind of figures)for(const kd of ['strike','grab']){const f=body({v:[0,0,60]}),foe=body({i:1,x:[0,70,5]}),pose=makePose(kind),fig=makeFigure(kind,full),go=n=>{for(let k=0;k<n;k++){pose.step(f,{dt:DT,foe});fig.build(pose,f,{dt:DT});assert.equal(fig.path,0,`${kind} ${kd}`)}}
    go(30);f.act={kind:kd,shape:kd==='grab'?'grab':'down',tip:kd==='grab'?0:140,left:1,age:0,ready:.1,live:false,until:1};go(6);if(kd==='grab'){f.act.live=true;go(12)}f.act=null;go(30)}
})
test('an open hand does not draw the sword out',()=>{
  const long=act=>{const f=body({act}),{fig}=settle('aster',f,40);let l=0;for(let i=0;i<fig.n;i++)l=max(l,...[0,1,2].map(k=>len(sub([fig.boxes[i*BOX],fig.boxes[i*BOX+1],fig.boxes[i*BOX+2]],[0,0,0]))));return fig.steel};assert.ok(long({kind:'strike',shape:'down',tip:140,left:1,live:false})>.95);assert.ok(long({kind:'grab',shape:'grab',tip:0,left:1,live:false})<.5);assert.ok(long({kind:'grab',shape:'grab',tip:0,left:1,live:true})<.5)
})
test('the broad side of a path never turns over between one piece and the next',()=>{
  let seen=0;for(const seed of [1,2,3]){const a=arena({seed,minds:[true,true]}),S=figures.map(k=>({p:makePose(k),g:makeFigure(k,full)}));for(let t=0,acc=0;t<3600;t++){a.step();acc+=a.s.pace/120;if(!(t%2))continue;const dt=acc;acc=0;a.s.f.forEach((f,i)=>{const {p,g}=S[i];p.step(f,{dt,foe:a.s.f[1-i]});g.build(p,f,{dt});let last=null;for(let k=g.n-g.path;k<g.n;k++){const j=k*BOX,b=g.boxes,x=turn([b[j+6],b[j+7],b[j+8],b[j+9]],[1,0,0]);if(last){seen++;assert.ok(dot(x,last)>-.05,`seed ${seed}, step ${t}: ${(Math.acos(dot(x,last))*57.3).toFixed(0)} degrees`)}last=x}})}}
  assert.ok(seen>3000,`${seen}`)
})

test('a path is one clean band: no notch at a joint, no sharp twist, and never so broad that it hides a body',()=>{
  let joints=0,open=0,twist=0,broad=0;for(const seed of [1,2]){const a=arena({seed,minds:[true,true]}),S=figures.map(k=>({p:makePose(k),g:makeFigure(k,full)}));for(let t=0,acc=0;t<3600;t++){a.step();acc+=a.s.pace/120;if(!(t%2))continue;const dt=acc;acc=0;a.s.f.forEach((f,i)=>{const {p,g}=S[i],b=g.boxes;p.step(f,{dt,foe:a.s.f[1-i]});g.build(p,f,{dt})
    const side=(j,y,s)=>add([b[j],b[j+1],b[j+2]],turn([b[j+6],b[j+7],b[j+8],b[j+9]],[s*.5*b[j+3]*(y>0?b[j+10]:1),y*b[j+4],0])),along=(j,s)=>turn([b[j+6],b[j+7],b[j+8],b[j+9]],[0,s,0]);for(let k=g.n-g.path;k<g.n;k++){const j=k*BOX;broad=max(broad,b[j+3]);if(k===g.n-g.path)continue;const h=j-BOX;joints++
      // the two edges of a joint: a gap is how far the new piece begins past the end of the old one, on the side where they part
      for(const s of [-1,1])if(dot(sub(side(j,-.5,s),side(h,.5,s)),along(h,1))>.03)open++
      const x=q=>turn([b[q+6],b[q+7],b[q+8],b[q+9]],[1,0,0]);if(dot(x(j),x(h))<cos(PI/4))twist++}})}}
  assert.ok(joints>5000,`${joints}`);assert.ok(open/joints<.002,`${open} of ${joints} joints show a notch`);assert.ok(twist/joints<.002,`${twist} of ${joints} joints twist more than 45 degrees`);assert.ok(broad<.62,`${broad.toFixed(2)} m broad`)
})

// ------------------------------------------------------------- beside the other laws
test('a plate is drawn where its blocks are together; blocks that flew apart are blocks',()=>{
  const f=body(),{fig,pose}=settle('aster',f,30);strip(f,plate('chestA'),0,[3,70,0]);const n=f.chips.length;f.chips.forEach((c,k)=>{const a=k*2.4;c.v=[cos(a)*18,sin(a)*18,(k%5-2)*9]});let split=0
  for(let k=0;k<60;k++){for(const c of f.chips){c.x=c.x.map((v,j)=>v+c.v[j]*DT);c.age+=DT}pose.step(f,{dt:DT});fig.build(pose,f,{dt:DT});if(k===0)assert.equal(fig.loose.length,1,'at first it leaves whole')
    for(const l of fig.loose)for(const c of l.cells)assert.ok(len(sub(c.x,l.x))<2,`picture ${k}: a block ${len(sub(c.x,l.x)).toFixed(1)} m from the plate it is drawn as`);for(const c of f.chips)if(fig.holds(c))assert.ok(fig.loose.some(l=>l.cells.includes(c)));split=f.chips.filter(c=>!fig.holds(c)).length}
  assert.equal(split,n,'after a second every one is seen where it is');assert.equal(fig.loose.length,0)
})
test('a block somebody already carries is theirs: the pieces law leaves it alone and lets go of it',()=>{
  const f=strip(body(),plate('chestA'),0,[2,70,0]),law=makePieces({gravity:0});f.chips[0].held='Mei';law.step([f],DT);const p=law.list[0];assert.equal(f.chips[0].in,undefined);assert.equal(p.cells.length,f.chips.length-1)
  f.chips[1].held='Mei';f.chips[1].x=[5,70,0];law.step([f],DT);assert.equal(f.chips[1].in,undefined);assert.deepEqual(f.chips[1].x,[5,70,0]);assert.equal(p.cells.length,f.chips.length-2);for(const c of f.chips)c.held='Mei';law.step([f],DT);assert.equal(law.list.length,0);assert.ok(f.chips.every(c=>c.in===undefined))
})
test('a circle of friends can still give blocks back while plates fly as pieces',()=>{
  const one=(id,o)=>({...body(o),id,p:[0,0,0]}),keep=[one('Mei',{x:[4,50,0],charge:3.6e7}),one('Oro',{i:1,x:[0,50,0],charge:2.2e7})],law=makePieces({gravity:0,drag:0}),set=n=>n.forEach((b,i)=>Object.assign(keep[i],b));let w=circle({seed:3});set([keep[0],land(keep[1],{joules:4e7,from:[9,50,0]},dice(3)).body]);for(const c of keep[1].chips)c.v=[0,0,0]
  const on=()=>keep[1].armour.cells.reduce((n,c)=>n+(c>0),0),before=on(),off=keep[1].chips.length;assert.ok(off>20);law.step(keep,DT);let r=offer(w,keep,'Mei',{act:'mend'});w=r.w;set(r.bodies);for(let k=0;k<600;k++){r=giftStep(w,keep,DT);w=r.w;set(r.bodies);law.step(keep,DT)}
  assert.equal(on(),before+off,`${on()-before} of ${off} blocks came home`)
})
test('no options at all, and a block that throws when it is read, still make a picture',()=>{
  const p=makePuppet(0,full),v={box(){v.n++},n:0};p.draw(v,body(),[0,70,0],null);assert.ok(v.n>60);v.n=0;p.draw(v,body(),[0,70,0]);assert.ok(v.n>60)
  const bad=k=>Object.defineProperty({x:[0,70,0],v:[0,0,0],id:4,cell:{x:2,y:7,z:3},age:0},k,{get(){throw new Error('no')}});for(const k of ['cell','x','v','age','held','in','q','still','weld','id']){const f=strip(body(),plate('chestA'),0);f.chips.push(bad(k),bad(k));v.n=0;p.draw(v,f,[0,70,0],{dt:DT});assert.ok(v.n>60,k);for(const c of f.chips)p.holds(c);makePieces().step([f],DT)}
  for(const key of ['armour','chips','charge','x','v','down','guard','i','act','face','wait']){const f=body();Object.defineProperty(f,key,{enumerable:true,get(){throw new Error('no')}});v.n=0;p.draw(v,f,[0,70,0],{dt:DT});assert.ok(v.n>60,key)}
})
test('a lost plate is known by its blocks, even when somebody hands back a fresh copy of every block each step',()=>{
  const f=body(),{fig,pose}=settle('aster',f,30);strip(f,plate('chestA'),0,[3,70,0]);for(let k=0;k<90;k++){f.chips=f.chips.map(c=>({...c,x:[c.x[0]+.02,70,0],age:c.age+DT}));pose.step(f,{dt:DT});fig.build(pose,f,{dt:DT})}
  assert.equal(fig.loose.length,1);assert.ok(abs(fig.loose[0].x[0]-f.chips[0].x[0])<1e-9);for(const c of f.chips)assert.ok(fig.holds(c))
})
test('blocks a friend is carrying one by one are seen as blocks; the rest stays a plate',()=>{
  const f=body(),{fig,pose}=settle('aster',f,30);strip(f,plate('chestA'),0,[3,70,0]);pose.step(f,{dt:DT});fig.build(pose,f,{dt:DT});const n=floor(f.chips.length/2);f.chips=f.chips.map((c,k)=>k<n?{...c,held:'pal',x:[1,70,0]}:c);fig.build(pose,f,{dt:DT})
  assert.equal(fig.loose.length,1);assert.equal(fig.loose[0].x[0],3);f.chips.forEach((c,k)=>assert.equal(fig.holds(c),k>=n));f.chips=f.chips.map(c=>({...c,held:'pal'}));fig.build(pose,f,{dt:DT});assert.equal(fig.loose.length,0);for(const c of f.chips)assert.ok(!fig.holds(c))
})
test('the page can ask about a block one step later: a copy that moved a little is still drawn, an old block from the same place is not',()=>{
  const f=body(),{fig,pose}=settle('aster',f,30);strip(f,plate('chestA'),0,[3,70,0]);pose.step(f,{dt:DT});fig.build(pose,f,{dt:DT});const c=f.chips[0]
  assert.ok(fig.holds({...c,x:[5,71,0]}));assert.ok(!fig.holds({...c,x:[60,4,0]}));for(const bad of [null,undefined,7,{},{cell:null,x:[0,0,0]},{...c,x:[NaN,0,0]}])assert.equal(fig.holds(bad),false)
})
test('a piece keeps its blocks when they are copied, and can still be put back',()=>{
  const {f,law,piece}=drop([1.5,70,0]),friend=body({i:2,x:[2.6,70,.4],charge:6e6}),copy=()=>{f.chips=f.chips.map(c=>({...c}))};law.grab(piece,friend);for(let k=0;k<240&&law.list.length;k++){copy();law.step([f],1/120,{gravity:0});copy();law.mend(piece,f,friend,1/60)}
  assert.equal(law.list.length,0);assert.equal(f.chips.length,0);assert.equal(count_(f),N)
})
test('a friend comes with the blade put away',()=>{
  const f=body(),pose=makePose('aster'),fig=makeFigure('aster',full);const long=o=>{for(let k=0;k<60;k++){pose.step(f,{dt:DT});fig.build(pose,f,{dt:DT,...o})}const h=pose.hand,t=pose.tip,b=fig.boxes;let far=0;for(let j=0;j<fig.n*BOX;j+=BOX)for(const c of corners(b,j)){const d=sub(c,h),w=sub(t,h).map(v=>v/BLADE),a=dot(d,w);if(len(sub(d,w.map(v=>v*a)))<.35)far=max(far,a)}return far}
  f.guard=0;assert.ok(long({})>1.1);assert.ok(long({stow:NaN})>1.1);f.guard=-1;for(let k=0;k<4;k++)long({});const away=long({stow:1});assert.ok(away<.55,`${away.toFixed(2)} m still out`)
})
test('the top of the ring is held by something',()=>{
  const {fig,pose}=settle('oro'),b=fig.boxes,c=bone(pose,'chest'),tops=[];for(let j=0;j<fig.n*BOX;j+=BOX)if(b[j+1]-c[1]>1.15&&(b[j+13]&7)===1)tops.push(j);assert.ok(tops.length>=2)
  const solid=j=>corners(b,j);let low=9;for(let j=0;j<fig.n*BOX;j+=BOX)if([3,4].includes(b[j+13]&7)&&abs(b[j]-c[0])<.2&&b[j+2]<c[2]-.2){const y=solid(j).map(v=>v[1]-c[1]);if(max(...y)>1.30)low=min(low,min(...y))}assert.ok(low<.95,'a dark strut runs from the back to the ring')
})

// ------------------------------------------------------------- in the game
test('the puppet can stand in for the one the game has: same call, same hand and tip',()=>{
  const seen=[],view={cube:(...a)=>{seen.push(a)},glow(){},shell(){}},p=makePuppet(0,full),f=body();p.draw(view,f,f.x,{dt:DT,time:0,glowing:0,alarm:0});assert.ok(seen.length>200&&seen.length<4000,`${seen.length} cubes`);for(const a of seen){assert.ok(a.slice(0,8).every(Number.isFinite));assert.ok(a[8]>=GRID&&look[a[8]],`no look for ${a[8]}`)}assert.equal(p.hand.length,3);assert.ok(len(sub(p.hand,f.x))<4&&len(sub(p.tip,p.hand))>3)
  const boxes=[],better={...view,box:(...a)=>boxes.push(a)};p.draw(better,f,f.x,{dt:DT,time:0});assert.ok(boxes.length<=BUDGET&&boxes.length>60)
})
test('a view that only knows cubes gets the same body in cubes',()=>{const g=settle('aster').fig;let n=0;for(let k=0;k<g.n;k++)cubes(g.boxes,k*BOX,(x,y,z,s)=>{n++;assert.ok([x,y,z,s].every(Number.isFinite)&&s>0)});assert.ok(n>g.n&&n<4000,`${n}`)})
