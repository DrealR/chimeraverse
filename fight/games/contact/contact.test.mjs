// Two bodies that meet trade blows: the first ones hold, the last one sends. And the body you see answers where it is hit.
import test from 'node:test'
import assert from 'node:assert/strict'
const at=process.env.COPY?`${process.env.COPY}/fight/games`:new URL('..',import.meta.url).pathname
const {TRADE,blow,bind,mates,chases,hold,trades}=await import(`${at}/contact/law.mjs`)
const {stay,mine}=await import(`${at}/contact/stay.mjs`)
const {lean,bendJoints,NONE}=await import(`${at}/contact/look.mjs`)
const {games}=await import(`${at}/games.mjs`)
const len=v=>Math.hypot(...v),sub=(a,b)=>a.map((x,k)=>x-b[k])
const body=(i,x,v,mass=400)=>({i,x:[...x],v:[...v],mass,p:v.map(k=>k*mass),face:[0,0,1],heldBy:[],within:-1,down:0,wait:0})
const speed=(p,m)=>p.map(x=>x/m)
const run=(f,o,rush=60)=>{const all=[];let time=1;for(let n=0;n<12;n++){const r=blow(f,o,{time,tick:120+n*36,rush});all.push(r);if(r.sends)break;[f,o]=[o,f];time+=.3}return all}

test('Given two bodies racing at each other, When the first blow lands, Then they stay together and nothing of their momentum is lost',()=>{
  const f=body(0,[0,20,0],[0,3,120]),o=body(1,[0,20,3.4],[5,0,-90],700),before=[0,1,2].map(k=>f.p[k]+o.p[k]),r=blow(f,o,{time:1,tick:120,rush:210})
  assert.equal(r.sends,false);for(let k=0;k<3;k++)assert.ok(Math.abs(r.a[k]+r.b[k]-before[k])<1e-6)
  assert.ok(len(sub(speed(r.a,400),speed(r.b,700)))<=TRADE.keep+1e-9);assert.ok(r.took>0)})
test('Given a meeting, When blow follows blow, Then between four and eight land and only the last one sends',()=>{
  const seen=new Set();for(let i=0;i<20;i++){const r=run(body(i,[0,9,0],[0,0,9]),body(i+31,[0,9,3],[0,0,0]));seen.add(r.length);assert.ok(r.length>=TRADE.few&&r.length<=TRADE.many,`${r.length}`);assert.deepEqual(r.map(x=>x.sends),r.map((_,k)=>k===r.length-1))}
  assert.ok(seen.size>1,'not every meeting is the same length')})
test('Given somebody racing in far faster than a boost, When they hit, Then that blow sends at once',()=>assert.equal(blow(body(0,[0,9,0],[0,0,320]),body(1,[0,9,3],[0,0,0]),{time:1,tick:9,rush:320}).sends,true))
test('Given two in a meeting, When a third one hits one of them, Then the blow lands and the run of the two goes on',()=>{
  const f=body(0,[0,9,0],[0,0,9]),o=body(1,[0,9,3],[0,0,0]),z=body(2,[3,9,3],[-40,0,0]);blow(f,o,{time:1,tick:9,rush:20});const m=o.meet,r=blow(z,o,{time:1.1,tick:20,rush:60})
  assert.equal(r.sends,false);assert.equal(o.meet,m);assert.ok(mates(f,o,1.2));assert.equal(z.meet,undefined)})
test('Given a meeting, When one boosts away, Then nothing holds them, and whoever only walks is drawn back the same and opposite',()=>{
  const f=body(0,[0,9,0],[0,0,0]),o=body(1,[0,9,8],[0,0,0]),away={boost:true,move:[0,0,-1]},walk={boost:false,move:[0,0,-1]}
  assert.equal(hold({f,o,u:away,w:walk,dt:1/120}),null);const j=hold({f,o,u:walk,w:walk,dt:1/120});assert.ok(j[2]>0&&len(j)<=TRADE.most*200/120+1e-9)
  f.meet={to:1,at:1,sent:-9,rally:0};o.meet={to:0,at:1,sent:-9,rally:0};const s={time:1.2,f:[f,o]};trades().step(s,[walk,walk],1/120,b=>speed(b.p,b.mass));for(let k=0;k<3;k++)assert.ok(Math.abs(f.p[k]+o.p[k])<1e-9)})
test('Given whoever sent somebody flying, When they fly after them, Then they may meet them again, and at most a few times in a row',()=>{
  const f=body(0,[0,9,0],[0,0,9]),o=body(1,[0,9,3],[0,0,0]);f.meet={to:1,by:0,sent:1,at:-9,rally:0};assert.ok(chases(f,o,2));assert.ok(!chases(o,f,2));assert.ok(!chases(f,o,1+TRADE.again));f.meet.rally=TRADE.rally;assert.ok(!chases(f,o,2))})
test('Given a meeting, Then both get their run of blows, and a person is never steered',()=>{
  let own=0,theirs=0;for(let b=0;b<40;b++)for(let n=1;n<7;n++){const m={first:0,to:1,born:b,n};mine(0,m)?own++:theirs++;assert.notEqual(mine(0,m),mine(1,{...m,to:0}))}assert.ok(theirs/(own+theirs)>.35)
  const f=body(0,[0,9,0],[0,0,0]),o=body(1,[0,9,3],[0,0,0]);f.meet={to:1,at:1,sent:-9,n:1,of:6,first:0,born:3,rally:0};o.meet={...f.meet,to:0};const u=[{move:[1,0,0]},{move:[1,0,0]}],mine0=u[0];stay({time:1.1,f:[f,o]},u,0);assert.equal(u[0],mine0);assert.equal(u[1].stays,true);assert.ok(Math.hypot(...u[1].move)>.3,'nobody stands still while they strike')})
test('Given thirty fighters, When they fight for twenty seconds, Then most exchanges go both ways and the same seed gives the same fight',{timeout:240000},()=>{
  const play=()=>{const g=games({seed:31,many:30,show:true}),pairs=new Map(),near=new Map();let hits=0,fight=0;for(let t=0;t<120*60&&fight<120*20;t++){g.step();if(g.s.phase!=='fight')continue;fight++;for(const f of g.s.f){const m=f.meet;if(!m||m.n<1)continue;const k=`${Math.min(f.i,m.to)}-${Math.max(f.i,m.to)}-${m.born}`;if(near.get(k)===m.n)continue;near.set(k,m.n);hits++;(pairs.get(k)??pairs.set(k,new Set()).get(k)).add(m.by)}}
    const long=[...near].filter(([,n])=>n>=4);return {hits,long:long.length,both:long.filter(([k])=>pairs.get(k).size>1).length,end:g.s.f.map(f=>f.x[0]).join()}}
  const a=play(),b=play();assert.equal(a.end,b.end);assert.ok(a.long>25,`${a.long}`);assert.ok(a.both/a.long>.7,`${a.both}/${a.long}`)})
test('Given a blow from the front, Then the body is bent back within a sixteenth of a second and stands straight a second later',()=>{
  const f={struck:{time:1,way:[0,0,-1],hard:1,sends:false},down:0};assert.equal(lean({down:0},1,0),NONE);assert.ok(lean(f,1.06,0).pitch<-.6);assert.ok(lean(f,1.06,0).shift[2]<-.3);assert.ok(Math.abs(lean(f,2,0).pitch)<.02);assert.ok(Math.abs(lean(f,1.06,0,true).pitch)<Math.abs(lean(f,1.06,0).pitch)*.6)
  const g={struck:{time:1,way:[0,0,1],hard:1,sends:true},down:.6};assert.ok(Math.abs(lean(g,1.5,0).turn)>1);assert.equal(lean(g,1.5,0,true).turn,0)})
test('Given a body drawn from joints, When it bends, Then no bone changes its length',()=>{
  const p=(x,y,z)=>({x,y,z}),rig={hip:p(1,2,3),head:p(1,4,3.2),arms:[p(2,3,3),p(2.6,2.4,3.5)],tag:'a'},was=structuredClone(rig),d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);bendJoints(rig,[1,2,3],.7,{pitch:.5,roll:.3,turn:1,shift:[.2,.1,0]})
  assert.ok(Math.abs(d(rig.hip,rig.head)-d(was.hip,was.head))<1e-9);assert.ok(Math.abs(d(rig.arms[0],rig.arms[1])-d(was.arms[0],was.arms[1]))<1e-9);assert.ok(d(rig.head,was.head)>.2)})
// Put the player in the path of a real strike. A seed alone may leave
// their side of a large city deserted for the full 14-second check.
for(const own of [null,{name:'Aster'}])for(const guard of [false,true])
test('A held '+(guard?'block':'blow')+' lets the '+(own?'player':'pilot')+' answer immediately',()=>{
 const g=games({seed:5,many:3,own}),f=g.s.f[0],o=g.s.f.find(q=>q.side!==f.side)
 // Ordinary crystal, health, physical reach, input and recovery. Only the
 // initial positions are staged, with the third fighter a safe distance away.
 assert.equal(g.s.phase,'fight')
 for(const p of g.s.f){p.x=[0,85,30+p.i*12];p.v=[0,0,0];p.p=[0,0,0]}
 f.x=[0,85,0];o.x=[0,85,2.5];f.face=[0,0,1];o.face=[0,0,-1]
 const stroke=[[0,1.4,0],[0,0,.11]],rest={move:[0,0,0],boost:false,stroke:null,guard:false,power:null}
 for(let k=0;k<80&&!f.struck;k++)g.a.step(g.s.f.map(q=>q===f?{...rest,guard,target:o.i}:q===o?{...rest,target:f.i,stroke}:rest))
 assert.equal(g.s.total[guard?'soak':'hit'],1)
 assert.equal(f.struck?.sends,false)
 assert.equal(f.down,0)
 g.a.step(g.s.f.map(q=>q===f?{...rest,target:o.i,stroke}:rest))
 assert.ok(f.act,'the return stroke starts on the very next tick')
})
