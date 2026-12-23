// The shard law: the pieces in motion, on the way home, and inside the real fight.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from '../fight/arena.mjs'
import {materialOf} from '../fight/law.mjs'
import {crack,solid,pose,put,after,back,rubble,floors,puffs,floorOf} from './shard.mjs'
const all=[1,2,3,4,5,6,7],sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.sqrt(dot(a,a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const blow=(mat,o={})=>crack({mat,at:[.2,-.1,-1],push:[0,0,60],seed:7,...o})
// A piece as it stands at one instant: every corner, and its true middle by the volume it closes.
const corners=(p,o)=>{const s=solid(p,0);return s.points.map(q=>put(p,o,sub(q,p.centre)))}
const middle=(s)=>{let v=0,c=[0,0,0];for(const f of s.faces)for(let i=1;i<f.length-1;i++){const [a,b,d]=[s.points[f[0]],s.points[f[i]],s.points[f[i+1]]],k=dot(a,cross(b,d));v+=k;c=c.map((x,q)=>x+k*(a[q]+b[q]+d[q])/4)}return c.map(x=>x/v)}

test('nothing leaves until the last crack is through',()=>{
  for(const mat of all){const b=blow(mat);assert.ok(b.through>0&&b.through<.004,'a crack is quick');for(const c of [0,.3,1])for(const p of b.pieces){const o=pose(b,p,c);assert.ok(len(sub(o.x,p.centre))<1e-12);assert.ok(corners(p,o).every((q,i)=>len(sub(q,solid(p,0).points[i]))<1e-12))}
    assert.equal(after(b,0),0);assert.equal(after(b,b.through/2),.5);assert.ok(Math.abs(after(b,b.through+.5)-1.5)<1e-12)}
})
test('the middle of the pieces stays the middle of the block at every instant',()=>{
  for(const mat of all){const b=blow(mat),W=b.weight,mean=c=>{let m=[0,0,0];for(const p of b.pieces){const s=solid(p,0,p.theta?16:1),o=pose(b,p,c),q=middle({faces:s.faces,points:s.points.map(q=>put(p,o,sub(q,p.centre)))});m=m.map((x,i)=>x+p.weight*q[i]/W)}
      const d=b.dust;if(d.weight){const o=c>1?(c-1)/(1+(c-1)/b.drag):0;m=m.map((x,i)=>x+d.weight*(d.centre[i]+d.v[i]*o)/W)}return m}
    const start=mean(0);for(const c of [1.01,1.05,1.3,2,4]){const d=len(sub(mean(c),start));assert.ok(d<.004,`material ${mat} at ${c}: the middle moved ${d} m`)}}
})
test('a piece keeps its shape while it turns, and does turn',()=>{
  for(const mat of [1,2,6]){const b=blow(mat);let most=0;for(const p of b.pieces){const o=pose(b,p,1.4),A=solid(p,0).points,B=corners(p,o);for(let i=1;i<A.length;i++)assert.ok(Math.abs(len(sub(A[i],A[0]))-len(sub(B[i],B[0])))<1e-8,'a hundredth of a micron');most=Math.max(most,2*Math.acos(Math.min(1,Math.abs(o.q[3]))))}assert.ok(most>1,`material ${mat} turned ${most}`)}
})
test('a piece flies the way its momentum says, and the air slows all of them alike',()=>{
  const b=blow(1);for(const p of b.pieces){const e=1e-4,v=sub(pose(b,p,1+e).x,pose(b,p,1).x).map(x=>x/e);assert.ok(len(sub(v,p.v))<1e-3*len(p.v)+1e-6)}
  const far=c=>b.pieces.reduce((a,p)=>a+len(sub(pose(b,p,c).x,p.centre)),0);assert.ok(far(2)-far(1.9)<.75*(far(1.1)-far(1)))
})
test('mending runs the same cracks backwards',()=>{
  const b=blow(1),T=2.7,ks=Array.from({length:401},(_,i)=>1-i/400),cs=ks.map(k=>back(T,k));assert.equal(cs[0],T);assert.equal(cs.at(-1),0)
  for(let i=1;i<cs.length;i++)assert.ok(cs[i]<=cs[i-1],'never opens again on the way home');assert.ok(cs.filter(c=>c<1).length>30,'you can watch the cracks close')
  const reach=(p,c)=>len(sub(p.centre,b.at))<c*b.through*b.front,open=c=>b.pieces.filter(p=>reach(p,c)).map(p=>p.weight).join()
  const out=[],home=[];for(let c=0;c<=1;c+=.05){const o=open(c);if(out.at(-1)!==o)out.push(o)}for(const c of [...cs.filter(c=>c<=1)]){const o=open(Math.round(c*20)/20);if(home.at(-1)!==o)home.push(o)}
  assert.deepEqual(home.reverse(),out,'the last to close is the first that opened')
  for(const k of [.9,.5,.2])for(const p of b.pieces)assert.deepEqual(pose(b,p,back(T,k)),pose(b,p,back(T,k)+0))
})
test('the ground stops a piece, and it comes to lie flat',()=>{
  for(const mat of all){const b=blow(mat);for(const p of b.pieces){for(const y of [2,.5,-.5,-3]){const o=pose(b,p,1.6,{x:[0,y,0],floor:0}),low=Math.min(...solid(p,0,p.theta?16:1).points.map(q=>put(p,o,sub(q,p.centre))[1]));assert.ok(low>-1e-6,`material ${mat}: ${low} under the ground`)}
    if(p.theta<.05){const o=pose(b,p,1.6,{x:[0,-90,0],floor:0}),ys=corners(p,o).map(q=>q[1]);assert.equal(o.laid,1);const flat=p.kind==='beam'?p.section.h:p.thick;assert.ok(Math.max(...ys)-Math.min(...ys)<flat+.02,p.kind+' stands on edge')}}}
})
test('a wall standing on something does not stir until the last crack is through, and no piece leaps when it is',()=>{
  let worst=0,leap=0,deep=0;for(const mat of all)for(const at of [[.2,-.1,-1],[0,1.4,-1],[-1.2,-.6,-1]])for(const skins of [[-3],[-3,3],[-3,1,2]]){const b=blow(mat,{at,skins}),g={x:[0,1,0],floor:0}
    for(const p of b.pieces){for(const c of [0,.5,1]){const o=pose(b,p,c,g);worst=Math.max(worst,len(sub(o.x,[p.centre[0],p.centre[1]+1,p.centre[2]])),len(o.q.slice(0,3)))}
      let was=pose(b,p,1,g);for(let c=1;c<1.6;c+=1/480){const o=pose(b,p,c,g),free=pose(b,p,c);leap=Math.max(leap,Math.abs(o.x[1]-was.x[1])-Math.abs(p.v[1])/480);was=o}
      for(const c of [1.02,1.05,1.1,1.2,1.4])deep=Math.max(deep,-Math.min(...corners(p,pose(b,p,c,g)).map(q=>q[1])))}}
  assert.ok(worst<1e-9,`a piece stirred by ${worst}`);assert.ok(leap<.08,`a piece leapt ${leap} m in two milliseconds`);assert.ok(deep<.3,`a piece went ${deep} m into the sill`)
})
test('in the real fight every loose block is a set of pieces of the same weight, round the same middle, and the fight never feels it',()=>{
  const A=arena({seed:5,minds:[true,true]}),B=arena({seed:5,minds:[true,true]}),R=rubble();let most=0,seen=0,kinds=new Set()
  for(let i=0;i<120*14;i++){A.step();B.step();R.step(A.s,{eye:[0,20,60],perRadian:1100});const L=A.s.loose;most=Math.max(most,L.n)
    if(i%40===0)for(let n=0;n<L.n;n++){const e=R.list.get(L.home[n]);assert.ok(e,'a loose block nobody draws');const m=materialOf(L.id[n]&7);kinds.add(e.b.mat);seen++
      assert.equal(e.b.mat,L.id[n]&7);assert.equal(e.b.pieces.concat(e.b.dust).reduce((a,p)=>a+p.weight,0),Math.round(m.density*.08*1e6));assert.ok(len(sub(e.x,[0,1,2].map(k=>L.x[n*3+k])))<1e-9||e.sink>0)}}
  assert.ok(most>200&&seen>200&&kinds.size>=4,`${most} ${seen} ${kinds.size}`);assert.equal(A.print(),B.print())
})
test('one flight through a wall makes one web across the blocks it breaks',()=>{
  const A=arena({seed:2,city:'wall',minds:[false,false]}),R=rubble();A.s.f[1].x=[0,20,200];A.s.f[0].x=[-1,21,-30];A.throw(0,[0,0,160]);for(let i=0;i<60;i++){A.step();R.step(A.s,{eye:[0,20,20],perRadian:1100})}
  const blows=new Map();for(const e of R.list.values())blows.set(e.blow,(blows.get(e.blow)??0)+1);assert.ok(R.list.size>6,'it went through');assert.ok(Math.max(...blows.values())>=6,'blocks share a blow: '+[...blows.values()])
})
test('every block one body strikes on its way through a wall shares its web, out to the rim of the hole',()=>{
  const A=wallOf(6,1,14),R=rubble(),own=new Map();A.s.f[0].x=[-1,21,-30];A.throw(0,[0,0,300]);for(let i=0;i<60;i++){A.step();R.step(A.s,{eye:[0,20,20],perRadian:1100});for(const e of R.list.values())if(e.blow)own.set(e.blow,(own.get(e.blow)??0)+1)}
  assert.ok(R.list.size>=40);assert.equal(own.size,1,`one flight made ${own.size} webs`)
})
test('after the round every piece is home and nothing is left lying',()=>{
  const A=arena({seed:3,minds:[false,false]}),R=rubble(),o={eye:[0,20,60],perRadian:1100};for(let x=66;x<78;x++)for(let y=2;y<8;y++)for(let z=42;z<54;z++)A.pull(x,y,z)
  const run=n=>{for(let i=0;i<n;i++){A.step();R.step(A.s,o)}};run(1);const first=R.list.size;assert.ok(first>20);run(600);assert.ok(R.list.size>=first,'what lies about is still drawn')
  const lying=[...R.list.values()].filter(e=>e.rest);assert.ok(lying.length>5);A.s.phase='mend';A.s.phaseAt=A.s.time;let last=new Map(),jump=0
  for(let i=0;i<120*12&&R.list.size;i++){run(1);for(const [h,e] of R.list){const c=last.get(h);if(c!==undefined&&e.home)jump=Math.max(jump,e.c-c);last.set(h,e.c)}}
  assert.equal(R.list.size,0,'left behind');assert.ok(jump<=1e-9,'a piece opened again on the way home');assert.ok([...last.values()].filter(c=>c<.6).length>.8*last.size,'the cracks were seen to close')
  assert.equal(A.blocks(),A.origin.reduce((n,c)=>n+(c>0),0))
})
test('a broken block that falls back into its own place closes, it never snaps whole',()=>{
  const A=arena({seed:3,minds:[false,false]}),R=rubble(),o={eye:[0,20,60],perRadian:1100};for(let x=66;x<78;x++)for(let y=2;y<8;y++)for(let z=42;z<54;z++)A.pull(x,y,z)
  let closed=0;for(let i=0;i<400;i++){const before=new Map([...R.list].map(([h,e])=>[h,e.c]));A.step();R.step(A.s,o);for(const [h,c] of before)if(!R.list.has(h)){closed++;assert.ok(c<.2,`popped shut from ${c}`)}
    for(const [h,e] of R.list)if(e.shut)assert.equal(R.lying.get(h),h,'the picture must not also draw the whole block')}
  assert.ok(closed>20)
})
test('far blocks break into fewer pieces',()=>{
  const n=eye=>{const A=arena({seed:2,city:'wall',minds:[false,false]}),R=rubble();for(let x=66;x<76;x++)A.pull(x,8,71);for(let i=0;i<40;i++){A.step();R.step(A.s,{eye,perRadian:1100})}assert.equal(R.waiting,0);return [...R.list.values()].reduce((a,e)=>a+e.b.level,0)}
  assert.ok(n([0,17,8])>n([0,17,60]));assert.ok(n([0,17,60])>n([0,17,900]));assert.equal(n([0,17,90000]),0)
})
test('dust hangs where the blow was, spreads and thins, and comes home with the cracks',()=>{
  const b=blow(6,{push:[0,0,40]}),e={b,x:[0,9,0],from:{x:[0,9,0],floor:0},c:1,air:0},sum=l=>l.reduce((a,q)=>a+q[7],0);assert.ok(b.dust.weight>0);assert.deepEqual(puffs({...e,c:.5}),[])
  const at=t=>puffs({...e,c:1+t,air:t}),a=at(.05),z=at(4);assert.ok(a.length&&a.every(q=>q.length===8&&q.every(Number.isFinite)));assert.ok(z[0][3]>a[0][3],'it spreads');assert.ok(sum(z)<sum(a)&&sum(z)>0,'it thins');for(const q of a)assert.ok(q[7]>=0&&q[7]<=1)
  assert.ok(Math.abs(z[0][1]-a[0][1])<3,'it hangs');assert.deepEqual(puffs({...e,b:{...b,dust:{...b.dust,weight:0,parts:[]}},c:2,air:1}),[])
})
// A side is named by its axis, 1 2 3 for x y z, and its sign.
const sideOf=p=>(p.face+1)*(p.centre[p.face]<0?-1:1),flat=b=>b.pieces.concat(b.dust.parts).filter(p=>p.kind!=='beam')
test('every open side of a block has its own skin, and together they weigh what the block weighed',()=>{
  for(const mat of all)for(const skins of [[-3],[3],[-3,3],[-3,1],[-3,3,2,-1],[1,2,3,-1,-2,-3]]){const one=blow(mat),b=blow(mat,{skins});assert.equal(b.weight,one.weight);assert.equal(b.pieces.concat(b.dust).reduce((a,p)=>a+p.weight,0),b.weight);for(let i=0;i<3;i++)assert.equal(b.pieces.concat(b.dust).reduce((a,p)=>a+p.p[i],0)+0,0)
    const area=new Map();for(const p of flat(b)){assert.ok(Math.abs(p.centre[p.face])>.97,'a skin is on the outside');const s=sideOf(p);area.set(s,(area.get(s)??0)+p.volume/p.thick)}
    assert.deepEqual([...area.keys()].sort(),[...skins].sort());for(const a of area.values())assert.ok(Math.abs(a-4)<1e-5,`material ${mat}: a side of ${a} square metres`)}
  for(const bad of [[],[0],[1,1],[4],'x',[NaN],[1.5]])assert.throws(()=>blow(6,{skins:bad}),RangeError)
})
const wallOf=(mat,deep=1,tall=7)=>{const A=arena({seed:2,city:'wall',minds:[false,false]}),g=A.s.grid;g.cells.fill(0);for(let x=66;x<78;x++)for(let y=0;y<tall;y++)for(let z=0;z<deep;z++)g.cells[g.at(x,y,72+z)]=mat;for(let i=0;i<A.origin.length;i++)A.origin[i]=g.cells[i];A.s.f[1].x=[0,20,250];return A}
test('the skin breaks on every side that could be seen, and on no other',()=>{
  const sides=(A,...at)=>{const R=rubble();A.pull(...at);A.step();R.step(A.s,{eye:[0,8,20],perRadian:900});const [e]=R.list.values();return [...new Set(flat(e.b).map(sideOf))].sort((a,b)=>a-b)}
  assert.deepEqual(sides(wallOf(6),70,4,72),[-3,3]);assert.deepEqual(sides(wallOf(6,2),70,4,72),[-3]);assert.deepEqual(sides(wallOf(6,2),66,6,72),[-3,-1,2]);assert.deepEqual(sides(wallOf(6,2),66,0,72),[-3,-1],'nobody sees it from under the ground')
})
const flown=(mat,speed,seconds,more)=>{const A=wallOf(mat);if(more){more(A.s.grid);for(let i=0;i<A.origin.length;i++)A.origin[i]=A.s.grid.cells[i]}A.s.f[0].x=[0,7.2,-speed*.1];A.throw(0,[0,0,speed]);const R=rubble({quick:4000}),o={eye:[11,6,17],perRadian:600},go=n=>{for(let i=0;i<n;i++){A.step();R.step(A.s,o)}};for(let i=0;i<120&&!A.s.loose.n;i++)go(1);go(Math.round(seconds*120));return {A,R,go}}
test('dust stays in the air where the blow was while the pieces fly on',()=>{
  const {R,go}=flown(6,200,0),e=[...R.list.values()].sort((a,b)=>b.b.dust.weight-a.b.dust.weight)[0],from=[...e.x];go(50)
  assert.ok(len(sub(e.x,from))>4,'the block flew');assert.ok(puffs(e).length>0);for(const q of puffs(e))assert.ok(len(sub(q.slice(0,3),from))<4,`dust went ${len(sub(q.slice(0,3),from))} m along`)
})
test('a piece beyond the ledge falls to what is really under it, and does not jump there',()=>{
  const {A,R,go}=flown(6,200,1,g=>{for(let x=60;x<84;x++)for(let z=73;z<80;z++)for(let y=0;y<2;y++)g.cells[g.at(x,y,z)]=6}),g=A.s.grid,high=(e,p,i)=>{const at=pose(e.b,p,e.c,{x:e.x,floor:floorOf(e,i)});let top=0;for(let y=Math.min(9,Math.floor((at.x[1]+.3)/2));y>=0;y--){const X=Math.floor(at.x[0]/2+g.X/2),Z=Math.floor(at.x[2]/2+g.Z/2),c=g.at(X,y,Z);if(g.cells[c]&&!R.lying.has(c)){top=(y+1)*2;break}}return [at.x[1]-top,at.x]}
  let was=new Map(),jump=0;for(let n=0;n<840;n++){go(1);for(const [h,e] of R.list)if(e.rest)e.b.pieces.forEach((p,i)=>{const y=high(e,p,i)[1][1],k=h*4096+i;if(was.has(k))jump=Math.max(jump,was.get(k)-y);was.set(k,y)})}
  let lying=0,worst=0;for(const e of R.list.values())if(e.rest)e.b.pieces.forEach((p,i)=>{lying++;worst=Math.max(worst,high(e,p,i)[0])});assert.ok(lying>100);assert.ok([...R.list.values()].filter(e=>e.rest?.deep>1).length>=5,'the scene has ledges in it');assert.ok(worst<.4,`a piece hangs ${worst} m above what is under it`);assert.ok(jump<.35,`a piece jumped ${jump} m in one step`)
})
test('stone and ice can be drawn as stout as a real wall, and the ledger still counts what the fight weighed',()=>{
  for(const mat of [6,7])for(const skins of [[-3],[-3,3]]){const thin=blow(mat,{skins}),b=blow(mat,{skins,stout:12}),paid=b.paid;assert.equal(b.weight,thin.weight);assert.equal(b.paid.given,thin.paid.given);assert.ok(Math.abs(paid.cracks/thin.paid.cracks-1)<.05,`cracks cost ${paid.cracks} J, the thin sheet's ${thin.paid.cracks}`);assert.ok(paid.heat>=0&&Math.abs(paid.given-paid.cracks-paid.bends-paid.fly-paid.spin-paid.heat)<1e-6)
    for(let i=0;i<3;i++)assert.equal(b.pieces.concat(b.dust).reduce((a,p)=>a+p.p[i],0)+0,0);assert.equal(b.pieces.concat(b.dust).reduce((a,p)=>a+p.weight,0),b.weight)
    const fat=l=>l.pieces.reduce((a,p)=>a+p.weight*p.thick,0)/l.weight;assert.ok(fat(b)>4*fat(thin),`${fat(b)} against ${fat(thin)}`)}
  for(const bad of [0,.5,NaN,Infinity,'2',1000])assert.throws(()=>blow(6,{stout:bad}),RangeError)
})
test('in the fight a stone wall comes apart in chunks, not in tiles',()=>{
  const {R}=flown(6,200,.1),near=[...R.list.values()].filter(e=>e.b.level===3);assert.ok(near.length>5);let W=0,T=0,wide=0;for(const e of near)for(const p of e.b.pieces){W+=p.weight;T+=p.weight*p.thick;wide+=p.weight*Math.sqrt(p.volume/p.thick)}
  assert.ok(T/W>.08,`chunks ${T/W} m deep`);assert.ok(wide/T<5,`${wide/T} times as wide as deep`)
})
test('blocks that break together do not take each other for open air, and an old gap is open air',()=>{
  const {R}=flown(6,200,0);assert.ok(R.list.size>3);for(const e of R.list.values())assert.deepEqual([...e.how.skins].sort((a,b)=>a-b),[-3,3])
  const A=wallOf(6),Q=rubble(),o={eye:[0,8,20],perRadian:900},go=n=>{for(let i=0;i<n;i++){A.step();Q.step(A.s,o)}};A.pull(70,4,72);go(60);A.pull(71,4,72);go(1);assert.deepEqual([...Q.list.get(A.s.grid.at(71,4,72)).how.skins].sort((a,b)=>a-b),[-3,-1,3])
})

test('the cap on pieces holds, with the finer cuts that had to wait counted in',()=>{
  for(const [most,quick,perRadian] of [[3000,100,500],[6000,200,800]]){
    const A=arena({seed:2,city:'wall',minds:[false,false]}),R=rubble({most,quick});A.s.f[1].x=[0,20,200];A.s.f[0].x=[-1,21,-30];A.throw(0,[0,0,300])
    let peak=0,waited=0,blocks=0;for(let i=0;i<240;i++){A.step();R.step(A.s,{eye:[0,20,20],perRadian});peak=Math.max(peak,R.pieces);waited=Math.max(waited,R.waiting);blocks=Math.max(blocks,R.list.size)}
    assert.ok(blocks>1000&&waited>200,`the blow is a great one: ${blocks} blocks, ${waited} waiting`)
    assert.ok(peak<=most,`${peak} pieces under a cap of ${most}`)
    assert.ok(peak>most*.6,`the room there is gets used: ${peak} of ${most}`)
    let same=0;for(const e of R.list.values())same+=e.b.pieces.length;assert.equal(same,R.pieces,'the count is the true count')
  }
})
