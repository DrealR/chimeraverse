// The shard law. Every number a test checks is measured here from the shapes themselves, never read from the law's own report.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {materials} from '../fight/law.mjs'
import {crack,solid} from './shard.mjs'

const GLASS=1,CEDAR=2,PAPER=3,BRONZE=4,STEEL=5,STONE=6,ICE=7,all=[1,2,3,4,5,6,7]
const by=id=>Object.values(materials).find(m=>m.id===id)
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.sqrt(dot(a,a))
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const near=(a,b,e,why)=>assert.ok(Math.abs(a-b)<=e,`${why}: ${a} is not within ${e} of ${b}`)
// Volume and surface of any closed shape, from its faces.
const volume=s=>{let v=0;for(const f of s.faces)for(let i=1;i<f.length-1;i++)v+=dot(s.points[f[0]],cross(s.points[f[i]],s.points[f[i+1]]))/6;return v}
const area=(s,f)=>{let n=[0,0,0];for(let i=1;i<f.length-1;i++)n=n.map((x,k)=>x+cross(sub(s.points[f[i]],s.points[f[0]]),sub(s.points[f[i+1]],s.points[f[0]]))[k]/2);return len(n)}
const surface=s=>s.faces.reduce((a,f)=>a+area(s,f),0)
const blow=(mat,o={})=>crack({mat,at:[.2,-.1,-1],push:[0,0,40],seed:7,...o})
const size=p=>{const s=solid(p),c=p.centre;return Math.max(...s.points.map(q=>len(sub(q,c))))}
// Every new edge a crack made on the front of a sheet: both ends, and nothing that lies on the block's own border or on a joint.
const edges=b=>{const out=[];for(const p of b.pieces){if(!p.outline)continue;const n=p.outline.length;for(let i=0;i<n;i++)if(p.torn[i])out.push([p.outline[i],p.outline[(i+1)%n]])}return out}

test('weight: the pieces and the dust add up to the block, to the milligram, in any order',()=>{
  for(const mat of all)for(const speed of [0,3,40,260])for(let seed=1;seed<9;seed++){
    const b=blow(mat,{push:[0,0,speed],seed}),want=Math.round(by(mat).density*.08*1e6)
    const w=[...b.pieces.map(p=>p.weight),b.dust.weight];assert.ok(w.every(Number.isInteger));
    assert.equal(w.reduce((a,x)=>a+x,0),want);assert.equal(w.reverse().reduce((a,x)=>a+x,0),want)
  }
})
test('weight: each piece weighs its own volume of glass, wood or steel, and every shape is closed',()=>{
  for(const mat of all)for(const p of blow(mat).pieces){
    const s=solid(p),sides=new Map();for(const f of s.faces)f.forEach((a,i)=>{const b=f[(i+1)%f.length];sides.set(a+' '+b,(sides.get(a+' '+b)??0)+1)})
    for(const [k,n] of sides){const [a,b]=k.split(' ');assert.equal(n,1);assert.equal(sides.get(b+' '+a),1,'a hole in the skin')}
    const kg=volume(s)*by(mat).density;assert.ok(kg>0,'inside out');near(p.weight/1e6,kg,2e-6+kg*1e-9,p.kind)
  }
})
test('weight: a heavier block is a thicker block, so stone that weighs like a wall breaks like a wall',()=>{
  const thin=blow(STONE),wall=blow(STONE,{mass:216*15}),deep=b=>Math.max(...b.pieces.map(p=>{const z=solid(p).points.map(q=>q[2]);return Math.max(...z)-Math.min(...z)}))
  near(deep(thin),.02,1e-9,'two centimetres');assert.ok(deep(wall)>.1,'a chunk is thick')
  assert.equal([...wall.pieces,wall.dust].reduce((a,p)=>a+p.weight,0),216*15e6)
})
test('momentum: what the pieces do among themselves adds up to nothing, exactly',()=>{
  for(const mat of all)for(const push of [[0,0,40],[90,10,-20],[0,-30,0],[.5,0,0]])for(let seed=1;seed<6;seed++){
    const b=blow(mat,{push,at:undefined,seed}),sum=[0,0,0];for(const p of [...b.pieces,b.dust])for(let i=0;i<3;i++){assert.ok(Number.isSafeInteger(p.p[i]));sum[i]+=p.p[i]}
    assert.deepEqual(sum.map(x=>x+0),[0,0,0]);for(const p of b.pieces)for(let i=0;i<3;i++)near(p.v[i]*p.weight*1e3,p.p[i],1e-3*Math.abs(p.p[i])+1e-6,'speed is momentum over weight')
    if(b.pieces.length>1&&len(push)>9)assert.ok(b.pieces.every(p=>len(p.v)>0),'they fly apart')
  }
})
test('energy: the blow pays for every crack, bend and flight, and the rest is heat',()=>{
  for(const mat of all)for(const speed of [2,10,40,150,260]){
    const b=blow(mat,{push:[0,0,speed]}),{given,cracks,bends,fly,spin,heat}=b.paid;near(given,.5*by(mat).density*.08*speed*speed,1e-6*given,'given')
    for(const x of [cracks,bends,fly,spin,heat])assert.ok(x>=0,by(mat).name+' '+speed+' '+JSON.stringify(b.paid));near(cracks+bends+fly+spin+heat,given,1e-9*given,'the ledger')
    near(fly,b.pieces.concat(b.dust).reduce((a,p)=>a+.5*p.weight/1e6*dot(p.v,p.v),0),1e-6*given,'flight')
  }
})
test('energy: crack cost is new surface times toughness, measured on the pieces',()=>{
  const b=blow(CEDAR,{push:[0,0,60]});let skin=0;for(const p of b.pieces)skin+=surface(solid(p))
  const boards=8*(2*2*.25+2*2*.02+2*.25*.02);near(b.paid.cracks,(skin-boards)/2*350,b.paid.cracks*.01,'two faces for each crack')
})
test('the cracks start where the blow lands',()=>{
  for(const mat of [GLASS,ICE,STONE])for(const at of [[.2,-.1,-1],[-.7,.6,-1]]){
    const b=blow(mat,{at,push:[0,0,60]});let through=0,total=0
    for(const [p,q] of edges(b)){const d=sub(q,p),l=len(d),off=len(cross(sub([at[0],at[1],p[2]],p),d))/l;total+=l;if(off<1e-6)through+=l}
    assert.ok(through/total>.35,`${by(mat).name}: ${(through/total).toFixed(2)} of the cracks point at the blow`)
    // Only pieces with a crack on every side: one the block's own border cuts short says nothing about cracks. A blow near a corner leaves room to compare.
    if(at[0]>0)continue
    const far=b.pieces.filter(p=>p.torn.every(Boolean)).map(p=>[Math.hypot(p.centre[0]-at[0],p.centre[1]-at[1]),size(p)]),mean=a=>{assert.ok(a.length>4);return a.reduce((s,x)=>s+x[1],0)/a.length}
    assert.ok(mean(far.filter(x=>x[0]<.45))<.7*mean(far.filter(x=>x[0]>1)),'small near the blow, large far from it')
  }
})
test('the cracks follow the grain, and turn when the grain turns',()=>{
  const run=(mat,grain)=>{const o=1-grain;let along=0,across=0;for(let seed=1;seed<7;seed++)for(const [p,q] of edges(blow(mat,{grain,seed,push:[0,0,90]}))){along+=Math.abs(q[grain]-p[grain]);across+=Math.abs(q[o]-p[o])}return along/across}
  for(const g of [0,1]){const cedar=run(CEDAR,g),stone=run(STONE,g),glass=run(GLASS,g);assert.ok(cedar>4,'cedar '+cedar);assert.ok(stone>1.15&&stone<2.2,'stone '+stone);assert.ok(glass>.8&&glass<1.25,'glass '+glass)}
})
test('one blow makes one web: the cracks run on into the block next door',()=>{
  const at=[.7,.1,-1];for(const mat of [GLASS,STONE,CEDAR]){
    const a=blow(mat,{at,push:[0,0,70],grain:0}),b=blow(mat,{at:[at[0]-2,at[1],at[2]],push:[0,0,70],grain:0})
    const hits=(w,x)=>{const s=new Set();for(const e of edges(w))for(const q of e)if(Math.abs(q[0]-x)<1e-9&&Math.abs(Math.abs(q[1])-1)>1e-6)s.add(q[1].toFixed(6)+' '+(q[2]>0));return [...s].sort()}
    const l=hits(a,1),r=hits(b,-1);assert.ok(l.length>=3,by(mat).name+' '+l.length);assert.deepEqual(l,r)
  }
})
test('a harder blow makes more pieces, and what is tough makes fewer',()=>{
  const n=(mat,v)=>blow(mat,{push:[0,0,v],level:4}).pieces.length
  for(const mat of all){const c=[2,12,60,200].map(v=>n(mat,v));for(let i=1;i<4;i++)assert.ok(c[i]>=c[i-1],by(mat).name+' '+c);assert.ok(c[3]>c[0],by(mat).name+' '+c)}
  assert.ok(n(GLASS,30)>n(STONE,30));assert.ok(n(STONE,30)>n(CEDAR,30));assert.ok(n(CEDAR,30)>n(STEEL,30))
})
test('a soft push loosens the boards and breaks none of them',()=>{const b=blow(CEDAR,{push:[0,0,.5]});assert.equal(b.pieces.length,8);assert.equal(b.paid.cracks,0);assert.equal(edges(b).length,0)})
test('no gap and no overlap: a point in the sheet is in one piece',()=>{
  for(const mat of [GLASS,STONE,BRONZE,ICE]){const b=blow(mat,{level:4}),shapes=[...b.pieces,...b.dust.parts].filter(p=>p.outline).map(p=>solid(p));let seen=0
    const planes=shapes.map(s=>s.faces.map(f=>{const n=cross(sub(s.points[f[1]],s.points[f[0]]),sub(s.points[f[2]],s.points[f[0]]));return [n,dot(n,s.points[f[0]])]}))
    const z=mat===GLASS?-.995:-.99;for(let i=0;i<40;i++)for(let j=0;j<40;j++){const q=[-.987+i*.0503,-.991+j*.0507,z],n=planes.filter(f=>f.every(([m,d])=>dot(m,q)<d)).length;assert.ok(n<=1,'two pieces in one place');seen+=n}
    assert.ok(seen>1590,by(mat).name+' '+seen)
  }
})
test('a nearer look only cuts finer: each coarse piece is the sum of the fine ones inside it',()=>{
  for(const mat of [GLASS,STONE,CEDAR,PAPER])for(let level=1;level<4;level++){
    const a=blow(mat,{level,push:[0,0,80]}),b=blow(mat,{level:level+1,push:[0,0,80]});assert.ok(b.pieces.length>=a.pieces.length)
    const inside=(p,c)=>{const f=p.outline,n=f.length;let s=0;if(Math.abs(p.centre[2]-c[2])>.015)return false;for(let i=0;i<n;i++){const u=f[i],w=f[(i+1)%n],k=Math.sign((w[0]-u[0])*(c[1]-u[1])-(w[1]-u[1])*(c[0]-u[0]));if(s&&k!==s)return false;s=k}return true}
    const fine=[...b.pieces,...b.dust.parts];for(const p of a.pieces){const kids=fine.filter(k=>inside(p,k.centre)),sum=kids.reduce((s,k)=>s+k.weight,0);near(sum,p.weight,kids.length+2,`${by(mat).name} level ${level}`)}
  }
})
test('metal bends where it is hit, away from the blow, and only as far as it is paid to',()=>{
  const bars=b=>b.pieces.filter(p=>p.kind==='beam'),turn=v=>Math.max(...bars(blow(STEEL,{push:[0,0,v]})).map(p=>p.theta))
  assert.equal(bars(blow(STEEL)).length,2);assert.ok(turn(30)<turn(70));assert.ok(turn(70)<turn(120));assert.ok(turn(120)>.8,'a hard blow folds a bar');assert.ok(turn(10)<.06,'a soft one hardly marks it')
  for(const p of bars(blow(STEEL,{push:[0,0,120]}))){
    const flat=solid(p,0),bent=solid(p,1);near(volume(bent),volume(flat),volume(flat)*.004,'bending moves no weight')
    const z=(s,y)=>{const q=s.points.filter(x=>Math.abs(x[1]-y)<.3).map(x=>x[2]);return q.reduce((a,x)=>a+x,0)/q.length},top=bent.points.reduce((a,x)=>Math.max(a,x[1]),-9)
    assert.ok(z(bent,-.1)-z(bent,top)>.15,'the middle goes the way of the blow and the ends stay behind')
  }
  for(const mat of [GLASS,STONE,ICE,CEDAR])assert.ok(blow(mat).pieces.every(p=>p.theta===0),'stone and glass do not bend')
})
test('the same blow gives the same pieces, and another seed gives others',()=>{
  for(const mat of all){assert.deepEqual(blow(mat),blow(mat));assert.notDeepEqual(blow(mat,{push:[0,0,90]}).pieces.map(p=>p.weight),blow(mat,{seed:8,push:[0,0,90]}).pieces.map(p=>p.weight))}
})
test('only sums every machine agrees on: no clock, no chance, no library curves',()=>{
  const text=readFileSync(new URL('./shard.mjs',import.meta.url),'utf8').replace(/\/\/.*$/gm,'')
  assert.equal(text.match(/Math\.(random|sin|cos|tan|exp|log|pow|hypot|atan2?|cbrt)|Date|performance|\*\*(?!2\b)/),null)
})
test('what is not a number, not a material or far too big is refused',()=>{
  for(const bad of [{mat:0},{mat:8},{mat:'__proto__'},{mat:1.5},{push:[NaN,0,0]},{push:[0,0,Infinity]},{push:[0,0,1e6]},{push:[0,0]},{at:[0,0,1e9]},{at:['0',0,0]},{seed:1.5},{seed:-1},{level:9},{level:NaN},{mass:0},{mass:-3},{mass:1e9},{grain:2,face:2},{face:3},{grain:'x'}])
    assert.throws(()=>crack({mat:1,push:[0,0,9],...bad}),RangeError,JSON.stringify(bad))
  const [p]=blow(STEEL).pieces;for(const bad of [-.1,1.1,7,NaN,'1'])assert.throws(()=>solid(p,bad),RangeError)
  assert.throws(()=>crack(JSON.parse('{"mat":1,"__proto__":{"level":99},"push":"no"}')),RangeError)
})
test('every number out is finite, at any place the blow can land',()=>{
  const flat=x=>typeof x==='number'?[x]:Array.isArray(x)?x.flatMap(flat):x&&typeof x==='object'?Object.values(x).flatMap(flat):[]
  for(const mat of all)for(const at of [[1,1,-1],[0,0,0],[-1,1,-1],[60,3,-1],[1.0000001,0,-1]])for(const push of [[0,0,1e-9],[1e-3,1e-3,1e-3],[150,150,150]])assert.ok(flat(crack({mat,at,push,seed:3})).every(Number.isFinite))
})
