import test from 'node:test'
import assert from 'node:assert/strict'
import {airAt,breaks,sizeOf,shown,feel,depth,pull,bend,clockAt,pullAt,between,tempt,bolt,gate,lures,under,aura,caps,SHARE,WEIGHT,HOLD} from './aura.mjs'
import {arena,price,STEP,FULL,MASS} from './arena.mjs'
import {laws,C} from './clash.mjs'
import {materials,makeGrid} from './law.mjs'
import {dice} from './build.mjs'
import {tune} from './sound.mjs'
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e*Math.max(1e-12,Math.abs(a),Math.abs(b)),`${a} and ${b}`)
const one=(charge,more={})=>({x:[0,4,0],charge,rate:charge/3,mass:MASS,...more})
const rock={floor:{y:0,mat:materials.stone.id}},hyp=Math.hypot
const deep=(v,fn,at='')=>{if(typeof v==='number')fn(v,at);else if(v&&typeof v==='object')for(const k of Object.keys(v))deep(v[k],fn,at+'.'+k)}
const run=(a,bodies,seconds,world,see)=>{let f;for(let i=0;i<seconds*120;i++){f=a.step(bodies,STEP,world);see?.(f,i)}return f}

test('air breaks at three million volts a metre at sea level, and sooner where it is thin',()=>{
  near(breaks(1),3e6,1e-9);near(airAt(820,820),Math.exp(-1));near(breaks(.5),1.5e6,1e-4);assert.ok(breaks(1e-8)>breaks(1e-5),'nothing is left to break in empty space')
  const low=feel(one(3e7)),high=feel(one(3e7,{x:[0,900,0]}));assert.ok(high.halo>low.halo*1.2);assert.ok(high.hum.watts<low.hum.watts,'thin air carries less sound')
})
test('the first crackle is the price of a beam, so you hear when somebody can fire',()=>{
  const x=[0,arena({seed:1}).s.f[0].x[1],0],quiet=feel(one(price.beam*.999,{x,rate:0})),ready=feel(one(price.beam*1.01,{x,rate:0}))
  assert.equal(quiet.strikes,0);assert.ok(ready.strikes>0);near(ready.edge,ready.breaks,.01)
  assert.ok(feel(one(FULL,{x,rate:0})).strikes>.8,'a full charge spits lightning')
})
test('at the rim of the halo the field is exactly the one that breaks air',()=>{
  for(const e of [2e7,4e7,1e9,1e11]){const f=feel(one(e));near(f.edge*(f.size/f.halo)**2,f.breaks,1e-9);assert.ok(f.reach>f.halo)}
  assert.ok(sizeOf(800)>sizeOf(400));assert.ok(feel(one(4e7,{mass:3200})).edge<feel(one(4e7)).edge,'a larger body curves less and holds more')
})
test('a held joule pulls as hard as a joule in the arena well',()=>{
  // Far enough for both to be round, near enough that the hold has not closed.
  const f=feel(one(price.well/SHARE)),r=6000;near(f.fold/(r*r),laws.pull(1,r),1e-4)
})
test('the pull is the slope of the depth, and the bend is what a ray really gathers',()=>{
  const f=feel(one(2e11));for(const r of [.5,2,8,30])near(pull(f,r),(depth(f,r-1e-4)-depth(f,r+1e-4))/2e-4,1e-5)
  for(const b of [2,6,20]){let s=0;const h=.01;for(let l=-400;l<400;l+=h){const r=hyp(b,l+h/2);s+=2/(C*C)*pull(f,r)*b/r*h}const got=bend(f,b);near(Math.atanh(got/Math.PI)*Math.PI,s,2e-3)}
  const wide=feel(one(2e10)),b=1.5;assert.ok(bend(wide,b)<4*wide.fold/(C*C*b),'never more than the open law');assert.ok(bend(feel(one(1e16)),2)<=Math.PI)
})
test('time runs slower close in, and only for the very strong',()=>{
  const f=feel(one(4e7)),s=feel(one(1e12));assert.ok(f.clock>.9999);assert.ok(s.clock<.6);assert.equal(clockAt([],[0,0,0]),1)
  let last=0;for(const r of [0,2,5,12,40,200]){const c=clockAt([s],[r,4,0]);assert.ok(c>last&&c<=1);last=c}
  assert.ok(clockAt([s],[200,4,0])>.9999,'the city keeps its own time');near(clockAt([s],[0,4,0]),s.clock,1e-9)
})
test('dust goes first, then grit, then any loose stone: whatever the push outweighs',()=>{
  const at=e=>feel(one(e,{x:[0,2.2,0]}),rock).lift
  assert.ok(at(1e6).dust>0&&at(1e6).grain<.001);assert.ok(at(3e7).grain>.002&&at(3e7).grain<.02);assert.equal(at(2e7).ring,0);assert.ok(at(1e9).ring>3)
  for(const g of [6,WEIGHT]){const w=feel(one(2e9,{x:[0,2.2,0]}),{...rock,g}),l=hyp(w.lift.ring,2.2);near(pull(w,l)*w.clock**2*2.2/l,g,1e-3)} // at the edge of the ring, push and weight are equal
  const f=feel(one(3e7,{x:[0,2.2,0]}),rock),E=Math.min(f.breaks,2*f.edge*(f.size/2.2)**2),m=4/3*Math.PI*f.lift.grain**3*2700,push=1.3685*4*Math.PI*8.8541878e-12*f.lift.grain**2*E*E;near(push,m*WEIGHT,1e-3)
  assert.ok(feel(one(3e7,{x:[0,2.2,0]}),{...rock,g:4}).lift.grain>f.lift.grain,'a lighter world lets go sooner')
  assert.ok(feel(one(4e7,{x:[0,3,0]})).lift.tide>.5,'the sea stands up under a full charge');assert.ok(feel(one(1e11,{x:[0,3,0]})).lift.tide<=3)
})
test('thirteen powers of ten and no step anywhere',()=>{
  let last=null,grew=0;for(let p=3;p<=16;p+=.004){const f=feel(one(10**p),rock),row={halo:f.halo,reach:f.reach,gap:f.gap,clock:f.clock,hz:f.hum.hz,paid:f.paid.total},soft={gain:f.hum.gain,bright:f.glow.bright,strikes:f.strikes,bend:f.lens.bend,crack:f.ground.crack/200,ring:f.lift.ring/60,tension:f.music.tension,silence:f.music.silence,air:f.music.air,pulse:f.music.pulse}
    if(last){for(const k in row)assert.ok(Math.abs(Math.log(row[k]/last.row[k]))<.06,k+' at 10^'+p.toFixed(2));for(const k in soft)assert.ok(Math.abs(soft[k]-last.soft[k])<.03,k+' at 10^'+p.toFixed(2)+' '+last.soft[k]+' '+soft[k]);if(p>7.2)assert.ok(row.halo>=last.row.halo);assert.ok(row.clock<=last.row.clock);grew++}
    last={row,soft}}
  assert.ok(grew>3000);assert.ok(feel(one(1e16)).halo<=caps.reach)
})
test('the strongest is the stillest: nothing roars, nothing flashes, light bends and clocks nearly stop',()=>{
  const top=feel(one(1e16),rock);let loud=0,bright=0,bolts=0;for(let p=6;p<=16;p+=.05){const f=feel(one(10**p),rock);loud=Math.max(loud,f.hum.gain);bright=Math.max(bright,f.glow.bright);bolts=Math.max(bolts,f.strikes)}
  assert.ok(loud>.6&&bright>.7&&bolts>2,'the middle is a storm '+[loud,bright,bolts]);assert.ok(top.hum.gain<.01&&top.glow.bright<.01&&top.strikes<.01)
  assert.ok(top.clock<.001);const mid=feel(one(1e13));near(mid.hum.hz,343/(2*mid.halo)*mid.clock,1e-9);const drawn=e=>hyp(...pullAt([feel(one(e))],[20,4,0]));assert.ok(drawn(1e16)<drawn(1e12)/100,'and it hardly tugs at anything');assert.ok(top.lens.bend>2);assert.ok(top.music.silence>.98&&top.music.tension<.05&&top.music.pulse<.01)
})
test('one ledger: every watt the world shows was paid, and an empty body shows nothing',()=>{
  for(let p=3;p<=16;p+=.37)for(const brink of [0,.5,1]){const f=feel(one(10**p,{brink}),rock),{total,...parts}=f.paid;near(Object.values(parts).reduce((a,b)=>a+b,0),total,1e-9);assert.ok(Object.values(parts).every(v=>v>=0));assert.ok(total<=.01*10**p,'it never costs more than a hundredth of the charge a second')}
  const none=feel(one(0),rock);assert.equal(none.paid.total,0);assert.equal(none.strikes,0);assert.equal(none.hum.gain,0);assert.equal(none.glow.bright,0);assert.equal(none.clock,1);assert.equal(none.lift.dust,0)
})
test('just before release everything holds its breath',()=>{
  const go=feel(one(4e7,{brink:.4})),hush=feel(one(4e7,{brink:1}));assert.ok(hush.strikes<go.strikes*.1&&hush.paid.total<go.paid.total*.1);assert.ok(hush.music.silence>.95&&hush.music.tension>go.music.tension);assert.equal(hush.music.pulse,0)
  const a=aura({seed:3}),b={id:'a',...one(3e9,{x:[0,3,0]})};run(a,[b],3,rock);const up=a.frame.stones.length;assert.ok(up>5,'stones '+up)
  run(a,[{...b,brink:1}],.7,rock);const was=a.frame.stones.map(s=>[...s.x]);run(a,[{...b,brink:1}],.4,rock);const now=a.frame.stones
  assert.equal(now.length,was.length);now.forEach((s,i)=>assert.ok(hyp(...s.x.map((v,k)=>v-was[i][k]))<.12,'it hangs'))
  assert.equal(a.frame.bolts.filter(q=>!q.done).length,0)
})
test('two in step push apart, two out of step draw in, and both feel the same force',()=>{
  const p=feel(one(1e9)),q=feel(one(3e9,{x:[9,4,0]})),same=between(p,q,0),flip=between(p,q,Math.PI);assert.ok(same.push>0);near(flip.push,-same.push,1e-9);near(between(q,p,0).push,same.push,1e-12)
  near(between(p,{...q,x:[1e3,4,0]},0).push/between(p,{...q,x:[2e3,4,0]},0).push,4,1e-3)
  const f=run(aura({seed:1}),[one(1e9),one(3e9,{x:[7,8,3]})],.02);f.push[0].forEach((v,k)=>near(v,-f.push[1][k],1e-12));assert.ok(f.push[0][0]!==0)
  const s=feel(one(1e15)),t=feel(one(1e15,{x:[9,4,0]}));assert.ok(Math.abs(between(s,t,0).push)<same.push*100,'the strongest hold their balance')
})
test('matched notes beat slowly when apart, and fall into step when near',()=>{
  const beats=far=>{const a=aura({seed:2}),b=[one(4e7,{rate:0}),one(3.4e7,{x:[far,4,0],rate:0})];run(a,b,2);let turns=0,last=null;run(a,b,4,{},f=>{const d=f.pairs[0].phase;if(last!==null){let q=d-last;q-=2*Math.PI*Math.round(q/(2*Math.PI));turns+=q}last=d});return Math.abs(turns)/(2*Math.PI)/4}
  const free=Math.abs(feel(one(4e7)).hum.hz-feel(one(3.4e7)).hum.hz);assert.ok(free>1&&free<8);near(beats(60),free,.02);assert.ok(beats(14)<beats(60));assert.ok(beats(3.2)<.01,'locked: '+beats(3.2))
  const a=aura({seed:2}),f=run(a,[one(4e7,{note:110}),one(4e7,{x:[60,4,0],note:221})],1);near(f.pairs[0].beat,.5,.05)
})
test('a bolt crosses to the other fighter when their notes oppose, and never when they agree or stand far apart',()=>{
  const p=feel(one(4e7)),q=feel(one(4e7,{x:[9,4,0]}));assert.ok(between(p,q,Math.PI).jumps);assert.ok(!between(p,q,0).jumps);assert.ok(!between(p,{...q,x:[90,4,0]},Math.PI).jumps)
  let arcs=0;run(aura({seed:5}),[one(4e7,{note:60,x:[0,60,0]}),one(4e7,{x:[7,60,0],note:67})],6,{},f=>{for(const e of f.events)if(e.type==='arc'){arcs++;assert.ok(e.energy>0&&e.by!==e.to)}});assert.ok(arcs>=2,'arcs '+arcs)
})
test('bolts choose metal before wood, a spire before a slab, and a charged fighter before a stone',()=>{
  const duel=(a,b)=>{let n=0,all=0;for(let s=1;s<=60;s++){const q=bolt({from:[0,0,0],out:[0,1,0],size:1,reach:12,seed:s,lures:[{at:[-6,7,0],pull:a},{at:[6,7,0],pull:b}]});q.grow(999);if(q.hit>=0){all++;n+=q.hit===0}}assert.ok(all>=30,'found '+all);return n/all}
  assert.equal(tempt(4,3),tempt(5,3));assert.ok(tempt(5,3)>tempt(6,3)&&tempt(6,3)>tempt(2,3));assert.ok(duel(tempt(5,5),tempt(2,5))>.8);assert.ok(duel(tempt(5,9),tempt(5,1))>.75);assert.ok(duel(2,tempt(6,3))>.8);const fair=duel(.6,.6);assert.ok(fair>.25&&fair<.75,'fair '+fair)
})
test('a bolt is one tree: every point grew from an earlier one, a short step away, and it forks',()=>{
  let forks=0;for(let s=1;s<=20;s++){const q=bolt({from:[0,30,0],size:1.4,reach:9,seed:s});q.grow(999);assert.ok(q.done&&q.points.length<=caps.points);const kids=new Map()
    q.points.forEach((p,i)=>{if(!i){assert.equal(q.up[0],-1);return}assert.ok(q.up[i]>=0&&q.up[i]<i);assert.ok(hyp(...p.map((v,k)=>v-q.points[q.up[i]][k]))<q.cell*3);kids.set(q.up[i],(kids.get(q.up[i])??0)+1);assert.ok(hyp(p[0],p[1]-30,p[2])>.9,'it leaves the body')})
    forks+=[...kids.values()].filter(n=>n>1).length;assert.ok(q.main[0]&&q.main.filter(Boolean).length>2)}
  assert.ok(forks>40,'forks '+forks)
  const a=bolt({from:[0,0,0],reach:9,seed:8}),b=bolt({from:[0,0,0],reach:9,seed:8});a.grow(999);while(!b.done)b.grow(3);assert.deepEqual(a.points,b.points,'grown at once or a little at a time');assert.deepEqual(a.up,b.up)
})
test('a stone rises only as fast as somebody pays for it, and falls when the charge is gone',()=>{
  const a=aura({seed:9}),b=one(4e9,{x:[0,4,0]});let paid=0,most=0;const lifted=f=>f.stones.reduce((n,s)=>n+s.mass*(WEIGHT*s.x[1]+.5*hyp(...s.v)**2),0)
  run(a,[b],4,rock,f=>{paid+=f.bodies[0].paid.lift*STEP;const e=lifted(f);most=Math.max(most,e);assert.ok(e<=paid*1.001,e+' of '+paid)});assert.ok(most>1000,'most '+most)
  // A heavy world and steel rubble, with no new light coming in: the budget is thin, and it still never overspends or whips them about.
  const poor=aura({seed:9}),steel={g:60,floor:{y:0,mat:5}};let had=0,best=0,quick=0;run(poor,[one(2e9,{x:[0,6,0],rate:0})],3,steel,f=>{had+=f.bodies[0].paid.lift*STEP;const held=f.stones.reduce((n,s)=>n+s.mass*(60*s.x[1]+.5*hyp(...s.v)**2),0);best=Math.max(best,held);assert.ok(held<=had*1.001,held+' of '+had);for(const s of f.stones)quick=Math.max(quick,hyp(...s.v))});assert.ok(best>had*.1,best+' of '+had);assert.ok(quick<13,'speed '+quick)
  run(a,[{...b,charge:0,rate:0}],6,rock);assert.equal(a.frame.stones.length,0)
})
test('the ground cracks within reach of the push, and a wider slab rings deeper',()=>{
  const f=feel(one(1e9,{x:[0,2,0]}),rock),g=feel(one(1e11,{x:[0,2,0]}),rock);assert.ok(f.ground.crack>1&&g.ground.crack>f.ground.crack&&g.ground.hz<f.ground.hz);assert.equal(feel(one(1e9,{x:[0,300,0]}),rock).ground.crack,0);assert.equal(feel(one(1e9,{x:[0,2,0]})).ground.crack,0,'water does not crack')
  assert.ok(feel(one(1e9,{x:[0,2,0]}),{floor:{y:0,mat:5}}).ground.crack<f.ground.crack,'steel holds longer');let rings=0;run(aura({seed:1}),[one(1e9,{x:[0,2,0]})],3,rock,q=>{rings+=q.events.filter(e=>e.type==='ring'&&e.radius>0&&e.hz>0).length});assert.ok(rings>=4&&rings<=9,'rings '+rings)
})
test('bolts, rings and stones together never spend more than was paid, while two fighters keep drawing in',()=>{
  const a=aura({seed:7}),paid={},got={};let q=3e7;for(let i=0;i<120*8;i++){q*=1.004;const f=a.step([one(q,{id:'a',x:[0,3,0],rate:q*.48}),one(q*.7,{id:'b',x:[6,3,2],rate:q*.3})],STEP,rock)
    for(const b of f.bodies)for(const k of ['bolts','ground','lift'])paid[b.id+k]=(paid[b.id+k]??0)+b.paid[k]*STEP
    for(const e of f.events){if(e.type==='leader')got[e.by+'bolts']=(got[e.by+'bolts']??0)+e.energy;if(e.type==='ring')got[e.by+'ground']=(got[e.by+'ground']??0)+e.energy}
    for(const k in got)assert.ok(got[k]<=paid[k]*(1+1e-9),`${k} spent ${got[k]} of ${paid[k]}`)
    const up=f.stones.reduce((n,s)=>n+s.mass*(WEIGHT*s.x[1]+.5*hyp(...s.v)**2),0);assert.ok(up<=(paid.alift+paid.blift)*(1+1e-9))}
  for(const k of ['abolts','bbolts','aground','bground'])assert.ok(got[k]>paid[k]*.3,`${k} spent ${got[k]} of ${paid[k]}`)
})
test('over open sea each pulse makes a ripple, wider for a stronger one, and none reaches down from the sky',()=>{
  const s=feel(one(1e7,{x:[0,3,0]})),t=feel(one(1e8,{x:[0,3,0]}));assert.ok(s.ground.ripple>3&&t.ground.ripple>s.ground.ripple&&t.ground.ripple<=caps.reach);assert.equal(feel(one(1e7,{x:[0,150,0]})).ground.ripple,0);assert.equal(feel(one(1e8),rock).ground.ripple,0)
  let wet=0;run(aura({seed:1}),[one(1e8,{x:[0,3,0]})],3,{},f=>{wet+=f.events.filter(e=>e.type==='ring'&&e.mat===0&&e.radius>3).length});assert.ok(wet>=4)
})
test('when every bolt slot is busy, whoever waited longest goes next and keeps what was saved',()=>{
  const crowd=Array.from({length:20},(_,i)=>one(3e9,{id:i,x:[i*60,3,0],rate:0})),turns=Array(20).fill(0);let paid=0,spent=0,full=0
  run(aura({seed:4}),crowd,6,rock,f=>{for(const b of f.bodies)paid+=b.paid.bolts*STEP;for(const e of f.events)if(e.type==='leader'){turns[e.by]++;spent+=e.energy}full+=f.bolts.length===caps.bolts})
  assert.ok(full>360,'slots were full for '+full);assert.ok(Math.min(...turns)>0,'turns '+turns);assert.ok(spent>paid*.35&&spent<=paid*(1+1e-9),`spent ${spent} of ${paid}`)
})
test('light that fills the screen never flashes more than three times a second, whatever asks for it',()=>{
  for(const calm of [false,true]){const g=gate({calm}),r=dice(4),out=[];for(let i=0;i<120*20;i++)out.push(g(STEP,r()<.3?1:r()*.2))
    const ups=[];let low=out[0],rising=false;for(let i=1;i<out.length;i++){if(out[i]<out[i-1]){low=out[i];rising=false}else if(!rising&&out[i]-low>=.1){ups.push(i);rising=true}}
    for(let i=3;i<ups.length;i++)assert.ok(ups[i]-ups[i-3]>=120,'four flashes in '+(ups[i]-ups[i-3])+' steps');if(calm){assert.equal(ups.length,0);assert.ok(Math.max(...out)<.1)}else assert.ok(ups.length>20)}
})
test('a storm of forty stays inside its caps, inside its numbers and inside its time',()=>{
  const r=dice(6),crowd=Array.from({length:40},(_,i)=>one(10**(7+4*r()),{id:'c'+i,x:[(r()-.5)*120,2+40*r(),(r()-.5)*120]})),a=aura({seed:4}),light=[];const t=process.cpuUsage()
  run(a,crowd,4,rock,f=>{light.push(f.light);assert.ok(f.bolts.length<=caps.bolts&&f.stones.length<=caps.stones&&f.cracks.length<=caps.cracks);assert.ok(f.bolts.every(b=>b.points.length<=caps.points))})
  const c=process.cpuUsage(t),ms=(c.user+c.system)/1e3/480;assert.ok(!process.env.SPEED||ms<6,'processor ms a step '+ms);deep(a.frame,(v,at)=>assert.ok(Number.isFinite(v),at));assert.ok(a.frame.stones.length>10);assert.ok(Math.max(...light)>.2)
  const quiet=aura({seed:4,calm:true});let n=0,loudest=0;run(quiet,crowd.slice(0,4),6,rock,f=>{loudest=Math.max(loudest,f.light);n+=f.events.filter(e=>e.type==='leader').length;assert.ok(f.bolts.every(b=>b.heat<=.5))});assert.ok(loudest<.1);assert.ok(n<=4*7,'calm bolts '+n)
})
test('the same seed tells the same story, and another seed a sibling',()=>{
  const go=seed=>{const a=aura({seed}),log=[];run(a,[one(4e8),one(9e7,{x:[8,5,1]})],3,rock,f=>log.push(f.light,f.events.length,...f.bolts.flatMap(b=>b.points.at(-1)),...f.stones.flatMap(s=>s.x)));return JSON.stringify(log)}
  assert.equal(go(5),go(5));assert.notEqual(go(5),go(6))
})
test('the music leans, and every value stays playable',()=>{
  for(let p=3;p<=16;p+=.05){const m=feel(one(10**p)).music;near(tune(m.root),m.root,1e-9);assert.ok(m.root>=34&&m.root<78);for(const k of ['tension','air','silence'])assert.ok(m[k]>=0&&m[k]<=1,k);assert.ok(m.pulse>=0&&m.pulse<3)}
  assert.ok(feel(one(4e7)).music.tension>feel(one(4e6)).music.tension);const a=aura({seed:1});let last=null,moves=0;run(a,[one(4e7),one(3e7,{x:[12,4,0]})],8,{},f=>{if(last!==null&&f.music.root!==last)moves++;last=f.music.root});assert.ok(moves<=2,'the root does not flutter '+moves)
  const h=aura({seed:1}),low=run(h,[one(4e7,{note:110})],1).music.root;assert.equal(run(h,[one(4e7,{note:147})],.3).music.root,low,'a flicker is not a new root');assert.notEqual(run(h,[one(4e7,{note:147})],1).music.root,low)
  assert.ok(run(aura({seed:1}),[one(1e16),one(4e7,{x:[12,4,0]})],1).music.silence>.9,'one still body quiets the room')
})
test('spires and floors are read from the same blocks the fight stands on',()=>{
  const g=makeGrid(24,30,24,2),flat=(x0,x1,h,m)=>{for(let y=0;y<h;y++)for(let z=8;z<16;z++)for(let x=x0;x<x1;x++)g.set(x,y,z,m)};flat(2,8,6,2);flat(15,20,6,5);for(let y=6;y<11;y++)g.set(17,y,12,5)
  const found=lures(g,[0,16,0],26);assert.ok(found.length&&found.length<=caps.lures);assert.equal(found[0].mat,5);assert.equal(found[0].at[1],22);near(found[0].pull,tempt(5,11),1e-12);assert.ok(found[0].pull>=found.at(-1).pull);for(const l of found)assert.ok(hyp(l.at[0],l.at[1]-16,l.at[2])<=27)
  assert.deepEqual(under(g,[-14,40,1]),{y:12,mat:2});assert.deepEqual(under(g,[1,40,1]),{y:0,mat:0});assert.deepEqual(under(g,[900,40,1]),{y:0,mat:0})
})
test('nonsense is refused at the door',()=>{
  for(const bad of [null,1,[],{},one(NaN),one(-1),one(Infinity),one(1e30),one(1,{mass:0}),one(1,{rate:NaN}),one(1,{x:[0,0]}),one(1,{x:[0,NaN,0]}),one(1,{x:[0,1e9,0]}),one(1,{brink:2}),one(1,{note:NaN}),{__proto__:one(1)},JSON.parse('{"__proto__":{"charge":5},"x":[0,1,0],"charge":1,"mass":4}')])assert.throws(()=>feel(bad),/./,JSON.stringify(bad))
  const a=aura({seed:1});assert.throws(()=>a.step([one(1)],NaN));assert.throws(()=>a.step([one(1)],-1));assert.throws(()=>a.step(Array(99).fill(one(1)),STEP));assert.throws(()=>a.step([one(1,{id:'q'}),one(1,{id:'q'})],STEP));assert.throws(()=>a.step([one(1)],STEP,{g:NaN}));assert.throws(()=>a.step([one(1)],STEP,{lures:[{at:[0,0,NaN],pull:1}]}));assert.throws(()=>bolt({from:[0,0,0],reach:NaN,seed:1}));assert.throws(()=>tempt(5,NaN))
})
test('beside a real fight it only watches: the fight ends the same, and the air answers a fighter who gathers',()=>{
  const plain=arena({seed:4,minds:[true,true]}),seen=arena({seed:4,minds:[true,true]}),a=aura({seed:4});let glow=0,bolts=0
  for(let i=0;i<120*6;i++){plain.step([null,null]);const s=seen.step([null,null]);const f=a.step([{...s.f[0],charge:s.f[0].charge+2.5e7},s.f[1]],STEP*s.pace,{lures:i%30?undefined:lures(s.grid,s.f[0].x,30),floor:s.f.map(q=>under(s.grid,q.x))});glow=Math.max(glow,f.bodies[0].glow.bright);bolts+=f.events.filter(e=>e.type==='leader').length;deep(f.music,v=>assert.ok(Number.isFinite(v)))}
  assert.equal(plain.print(),seen.print());assert.ok(glow>.05);assert.ok(bolts>0,'bolts '+bolts);assert.equal(a.frame.bodies.length,2);assert.ok(HOLD>0)
})
test('the picture is never handed a power number',()=>{
  const f=feel(one(4e7),rock);deep(f,(v,at)=>assert.ok(!/charge|level|power|rank/i.test(at)&&v!==4e7,at));assert.equal(shown(4e7),4e7*SHARE);assert.ok(pullAt([f],[0,1,0])[1]>0)
})
test('one broken clock tick does not put the light out for good',()=>{
  const g=gate();for(const bad of [NaN,Infinity,-1,undefined])g(bad,1);let top=0;for(let i=0;i<240;i++)top=Math.max(top,g(STEP,1));assert.equal(top,1)
})
test('a fold that is less than nothing pulls no clock, and a body of no size bends no light',()=>{
  const none=fold=>({x:[0,0,0],size:1,fold,clock:1});for(const fold of [-1,-9e15,NaN,0])assert.equal(clockAt([none(fold)],[0,0,0]),1,String(fold))
  assert.equal(bend({fold:1e9,size:0},0),0);assert.equal(bend({fold:0,size:0},0),0);assert.ok(bend({fold:1e9,size:0},1)>0)
})
