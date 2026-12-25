import test from 'node:test'
import assert from 'node:assert/strict'
import {KNOCK,bears,returns,gives,answers,throws,struck,brakes,stops,load,arc,aims,nearest,knocked,leaves} from './knock.mjs'
import {body,velocity,energyOf} from './clash.mjs'

const M=400,at=(v,mass=M)=>({mass,p:body({mass,v}).p}),V=a=>velocity(a),sum=(...l)=>[0,1,2].map(k=>l.reduce((n,a)=>n+(a.p??a)[k],0)),X=[1,0,0]
const same=(a,b,why)=>{for(let k=0;k<3;k++)assert.ok(Math.abs(a[k]-b[k])<=1e-9*(1+Math.abs(a[k])+Math.abs(b[k])),`${why}: ${a} and ${b}`)}

test('momentum before is momentum after, with what the ground held counted, at every speed, weight and place',()=>{
  for(const ground of [false,true])for(const v of [0,13,60,300,900])for(const w of [[0,0,0],[-120,4,30],[80,-9,0]])for(const mass of [80,400,3000])for(const [push,lift] of [[40,8],[21,4],[2,15.5],[9,-40]]){
    const a=at([v,0,3]),b=at(w,mass),r=gives({a,b,way:X,push,lift,ground});same(sum(a,b),sum(r.a,r.b,r.held),'two bodies and the ground')
    if(!ground&&!push&&!lift)same(r.held,[0,0,0],'in the air nobody holds what you bring yourself')
  }
})
test('a heavy blow sends them off and pushes you back; planted feet hold most of it',()=>{
  const air=gives({a:at([13,0,0]),b:at([0,0,0]),way:X,push:40,lift:8}),feet=gives({a:at([13,0,0]),b:at([0,0,0]),way:X,push:40,lift:8,ground:true})
  assert.ok(V(air.b)[0]>45&&V(air.b)[0]<60,String(V(air.b)));assert.ok(V(air.a)[0]<-8&&V(air.a)[0]<V(feet.a)[0]-1,'in the air you fly back further: '+V(air.a));assert.ok(V(feet.a)[0]<-4&&V(feet.a)[0]>-14,'on your feet you slide a step: '+V(feet.a))
  assert.ok(Math.abs(V(feet.b)[0]-V(air.b)[0])<1e-9,'they get the same')
})
test('what you bring you give: twice the speed hits harder, and the faster it is the more you go on together',()=>{
  const of=v=>gives({a:at([v,0,0]),b:at([0,0,0]),way:X,push:40,lift:8});let was=0;for(const v of [50,100,200,300,600,900]){const r=of(v),n=V(r.b)[0];assert.ok(n>was);was=n;assert.ok(energyOf(r.a)+energyOf(r.b)<=energyOf(at([v,0,0]))+.5*M*40*40*4+1e6,'no energy from nowhere')}
  assert.ok(V(of(300).b)[0]>220,'a speed punch at 300 carries: '+V(of(300).b));assert.ok(V(of(900).a)[0]>V(of(300).a)[0])
})
test('a heavier one leaves slower with the same momentum',()=>{const l=gives({a:at([0,0,0]),b:at([0,0,0],400),way:X,push:40}),h=gives({a:at([0,0,0]),b:at([0,0,0],1600),way:X,push:40});assert.ok(Math.abs(V(l.b)[0]/V(h.b)[0]-4)<.02)})
test('whoever comes at you meets your feet and leaves the way they came',()=>{const r=gives({a:at([0,0,0]),b:at([-100,0,0]),way:X,push:40,ground:true});assert.ok(V(r.b)[0]>40,String(V(r.b)));assert.ok(V(r.a)[0]<0)})
test('somebody who runs away from it gets less',()=>{const n=v=>V(gives({a:at([100,0,0]),b:at([v,0,0]),way:X,push:40}).b)[0]-v;assert.ok(n(60)<n(0));assert.ok(n(200)>=37)})
test('an answered blow comes back to the one who brought it, and is counted',()=>{for(const ground of [false,true]){const a=at([200,0,0]),b=at([0,0,0]),r=answers({a,b,way:X,ground});same(sum(a,b),sum(r.a,r.b,r.held),'answered');assert.ok(V(r.a)[0]<-100);assert.ok(V(r.b)[0]>0)}})
test('a throw: exactly where you look, with the speed the swing had, and the same momentum back at you',()=>{
  const look=[.6,.0,.8],a=at([50,0,0]),b=at([50,20,0]);for(const ground of [false,true]){
    const r=throws({a,b,way:look,energy:12e6,ground});same(sum(a,b),sum(r.a,r.b,r.held),'thrown');const v=V(r.b),l=Math.hypot(...v);assert.ok((v[0]*look[0]+v[1]*look[1]+v[2]*look[2])/l>.99999,'where you look: '+v);assert.ok(l>130,String(l))
    assert.ok(V(r.a)[0]*look[0]+V(r.a)[2]*look[2]<30,'and you go the other way')
    const swung=throws({a,b,way:look,energy:12e6,ground,swing:50});assert.ok(Math.hypot(...V(swung.b))>l+20,'the swing is in it')
  }
})
test('a throw pushes you back and leaves you in the fight: a step on your feet, more on wings',()=>{
  const of=ground=>throws({a:at([0,0,0]),b:at([0,0,0]),way:X,energy:12e6,ground}),feet=-V(of(true).a)[0],air=-V(of(false).a)[0]
  assert.ok(feet>8&&feet<20,'on your feet '+feet);assert.ok(air>feet*1.5&&air<40,'in the air '+air)
})
test('heavy things leave the hand slower and carry more',()=>{let v=1e9,p=0;for(const mass of [400,1500,6000,24000]){const r=throws({a:at([0,0,0]),b:at([0,0,0],mass),way:X,energy:12e6}),n=V(r.b)[0];assert.ok(n<v,mass+' '+n);assert.ok(r.b.p[0]>p);v=n;p=r.b.p[0];assert.ok(r.paid<=12e6*1.0001)}})
test('no light, no throw, and what was swung still goes on',()=>{const r=throws({a:at([0,0,0]),b:at([80,0,0]),way:[0,0,1],energy:0});assert.ok(V(r.b)[2]>79&&Math.abs(V(r.b)[0])<1e-6)})
test('a wall takes what it costs and no more: the pieces fly with what the body lost',()=>{
  for(const v of [16,40,120,400])for(const [weight,work] of [[216,504],[30,2940],[704,252000]]){const r=struck(v,M,weight,work);assert.ok(r.speed<v&&r.speed>=0);assert.ok(Math.abs(M*v-M*r.speed - weight*r.pieces-r.stays)<1e-6*M*v,'counted');if(r.through)assert.ok(.5*M*v*v>=work)}
  assert.equal(struck(40,M,628,504000).through,false,'steel holds a body at 40 m/s');assert.ok(struck(400,M,628,504000).through)
  assert.ok(struck(40,M,216,504).speed<36&&struck(40,M,216,504).speed>28)
})
test('the brake comes back in time: little at first, all of it soon, and more for a hand that catches itself',()=>{
  assert.ok(brakes(60,0,false)<brakes(60,0,true));assert.ok(brakes(60,.1,true)<brakes(60,.6,true));assert.ok(brakes(250,0,false)>brakes(60,0,false));assert.ok(brakes(60,.8,true)>=300)
  let v=50,x=0,t=0;while(v>4&&t<9){v-=brakes(v,t,false)/120;x+=v/120;t+=1/120}assert.ok(x>12&&x<60,'nobody holds the stick: '+x+' m');let w=50,y=0,u=0;while(w>4&&u<9){w-=brakes(w,u,true)/120;y+=w/120;u+=1/120}assert.ok(y<x*.6,'you catch yourself: '+y+' m')
})
test('hit stop grows with the weight and ends at .12 s',()=>{assert.ok(stops(5)<.05);assert.ok(stops(21)>stops(7));assert.ok(stops(50)<=.12&&stops(1e6)<=.12&&stops(50)>.1);assert.equal(stops(0),0)})
test('what you hold slows you by its weight against yours, and an empty hand does not',()=>{assert.equal(load(M,0),1);let was=1;for(const m of [80,400,2e3,2e5,2e6]){const k=load(M,m);assert.ok(k<was&&k>.3);was=k}assert.ok(load(1600,400)>load(400,400))})
test('a swing gathers while you turn, runs out when you stop, and has a top',()=>{let w=0;for(let i=0;i<120;i++)w=arc(w,6,1/120);assert.ok(w>25&&w<=KNOCK.arc,String(w));for(let i=0;i<120;i++)w=arc(w,0,1/120);assert.ok(w<6);assert.ok(arc(1e9,99,1/120)<=KNOCK.arc)})
test('let go and it goes to the place you look at, the fall allowed for',()=>{const eye=[0,50,0],look=[1,0,0],from=[10,42,12],v=aims({eye,look,far:90,from,speed:70,g:16.66});assert.ok(Math.abs(Math.hypot(...v)-70)<1e-9);let x=[...from],w=[...v],best=1e9;for(let i=0;i<480;i++){w[1]-=16.66/120;x=x.map((q,k)=>q+w[k]/120);best=Math.min(best,Math.hypot(x[0]-90,x[1]-50,x[2]))}assert.ok(best<3,'past it by '+best+' m')})
test('the hand takes what is nearest to where you look, not what stands first in a list',()=>{
  const from=[0,0,0];assert.equal(nearest(from,X,[{at:[0,0,4]},{at:[4,0,.5]},{at:[-3,0,0]}],6),1);assert.equal(nearest(from,X,[{at:[9,0,0]}],6),-1);assert.equal(nearest(from,X,[{at:[5.5,0,0]},{at:[2,0,0]}],6),1,'the same way: the nearer one');assert.equal(nearest(from,X,[],6),-1)
})
test('knocked is a state of the body: it begins with speed and no say, and ends when you stand or catch yourself',()=>{
  assert.equal(knocked(null,{down:.5,speed:40}),true);assert.equal(knocked(null,{down:0,speed:40}),false,'whoever flies fast is not knocked');assert.equal(knocked(null,{down:.5,speed:6}),false)
  assert.equal(knocked({at:0},{down:0,speed:30}),true,'it goes on when they can steer again');assert.equal(knocked({at:0},{down:0,speed:5}),false);assert.equal(knocked({at:0},{down:0,speed:60,held:true}),false);assert.equal(knocked({at:0},{down:0,speed:60,free:true}),false,'broken out')
})
test('sliding: the ground takes speed, and leaves a mark only where something really slides',()=>{assert.ok(leaves(30)>leaves(10)&&leaves(3)===0&&leaves(500)<=1)})
test('broken input never goes in',()=>{assert.throws(()=>gives({a:at([0,0,0]),b:at([0,0,0]),way:[NaN,0,0],push:4}),RangeError);assert.throws(()=>throws({a:at([0,0,0]),b:at([0,0,0]),way:[0,0,0],energy:1}),RangeError)})
test('racing at them, a heavy blow is thrown in full flight; from the side, from far off or slowly it is not',()=>{
  assert.equal(bears([40,0,0],[120,0,0]),true);assert.equal(bears([40,0,0],[50,0,0]),false,'a run is not a race');assert.equal(bears([40,0,0],[120,0,80]),false,'past them');assert.equal(bears([200,0,0],[120,0,0]),false,'too early');assert.equal(bears([40,0,0],[-120,0,0]),false,'away from them');assert.equal(bears([2,0,0],[120,0,0]),false,'already there')
})
test('whoever is sent off by a blade pushes you back by the same momentum, wings or feet hold part of it',()=>{
  for(const ground of [true,false]){const a={mass:400,p:[2e4,0,0]},got=[3e4,4e3,-1e3],r=returns({a,got,ground});for(let k=0;k<3;k++)assert.ok(Math.abs(a.p[k]-(r.a.p[k]+got[k]+r.held[k]))<1e-6);assert.ok(r.a.p[0]<a.p[0])}
  const w=returns({a:{mass:400,p:[0,0,0]},got:[3e4,0,0]}),g=returns({a:{mass:400,p:[0,0,0]},got:[3e4,0,0],ground:true});assert.ok(w.a.p[0]<g.a.p[0]&&g.a.p[0]<0)
})
test('whoever hits upwards from the ground stands: the ground holds all of it, wings do not',()=>{
  const of=ground=>V(gives({a:at([0,0,0]),b:at([0,0,0]),way:X,push:2,lift:15,ground}).a)[1];assert.ok(Math.abs(of(true))<1e-6,String(of(true)));assert.ok(of(false)<-2,'in the air you go down a little: '+of(false))
})
test('the run you brought into it counts, though your legs stopped you before the fist landed: the same blow as in full flight, and you stand',()=>{
  for(const ground of [true,false])for(const [push,lift] of [[40,8],[21,4],[2,15.5],[3,-14],[9,-40]])for(const v of [20,40,60,200]){
    const b=at([0,0,0]),full=gives({a:at([v,0,0]),b,way:X,push,lift,ground}),run=gives({a:at([2,0,0]),b,way:X,push,lift,ground,brought:v}),none=gives({a:at([2,0,0]),b,way:X,push,lift,ground})
    same(sum(at([2,0,0]),b),sum(run.a,run.b,run.held),'what they get, you or your feet gave');assert.ok(Math.abs(V(full.b)[0]-V(run.b)[0])<V(full.b)[0]*.01,`${push},${lift} at ${v}: ${V(run.b)} and in full flight ${V(full.b)}`)
    assert.ok(V(run.b)[0]>V(none.b)[0]+v*.3,'more than from a stand');assert.ok(Math.abs(V(run.a)[0]-V(none.a)[0])<1.5,'and you end where a blow from a stand leaves you: '+V(run.a)+' and '+V(none.a))
  }
})
test('once and only once: what you still have when it lands is not added to what you came with',()=>{
  for(const v of [0,30,120,600])for(const ground of [true,false]){const o={a:at([v,0,0]),b:at([5,0,0]),way:X,push:40,lift:8,ground};assert.deepEqual(gives({...o,brought:v*.5}),gives(o),'less than now changes nothing');const twice=gives({...o,brought:velocity(o.a)[0]});same(twice.b.p,gives(o).b.p,'as much as now changes nothing');assert.deepEqual(answers({...o,brought:v*.5}),answers(o))}
})
test('an uppercut out of a run takes them up higher and along with it, and a guard lets half of a run through',()=>{
  const up=v=>V(gives({a:at([2,0,0]),b:at([0,0,0]),way:X,push:2,lift:15.5,ground:true,brought:v}).b);let was=up(0);for(const v of [20,40,60]){const n=up(v);assert.ok(n[0]>was[0]+5&&n[1]>was[1]+2,`${v}: ${n}`);was=n}assert.ok(was[1]<30,'it stays an uppercut: '+was)
  const soft=v=>V(gives({a:at([2,0,0]),b:at([0,0,0]),way:X,push:16,ground:true,soft:true,brought:v}).b)[0];assert.ok(Math.abs(soft(60)-soft(0)-29)<1.5,String(soft(60)-soft(0)))
})
test('an answered run comes back whole, and is counted',()=>{for(const ground of [true,false])for(const v of [20,60,200]){const a=at([2,0,0]),b=at([0,0,0]),r=answers({a,b,way:X,ground,brought:v});same(sum(a,b),sum(r.a,r.b,r.held),'answered');assert.ok(V(r.a)[0]<=-v*.95&&V(r.a)[0]>-v*1.05-KNOCK.least-1,`${v} → ${V(r.a)}`)}})
