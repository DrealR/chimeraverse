import test from 'node:test'
import assert from 'node:assert/strict'
import {WAYS,BODIES,SHAPES,power,lands,edge,strike,all} from './powers.mjs'
import {step,stretch,hurry,melt,again,gifts,chosen} from './acts.mjs'
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e*Math.max(1,Math.abs(a),Math.abs(b)),`${a} is not ${b}`)
const p=(way,body,shape='burst')=>power({way,body,shape})

test('one new power is three words, and it already knows where it stands with every other',()=>{
  assert.ok(all().length>=500);const names=new Set(all().map(x=>x.name));assert.equal(names.size,all().length)
  for(const a of all())for(const b of BODIES_)assert.ok(lands(a,power({way:'push',body:b,shape:'burst'}))>=0)
  assert.throws(()=>power({way:'magic',body:'fire',shape:'burst'}));assert.throws(()=>power({way:'constructor',body:'fire',shape:'burst'}))
})
const BODIES_=Object.keys(BODIES)
test('no blow gives more than it was paid: what misses goes somewhere and is counted',()=>{
  for(const way of Object.keys(WAYS))for(const body of BODIES_){const r=strike(p(way,'flesh'),p('push',body),1e6);near(r.lands+r.spills,1e6);assert.ok(r.lands>=0&&r.spills>=0)}
})
test('water undoes fire, fire undoes ice, and nobody is on top of everything',()=>{
  const fire=p('heat','fire'),water=p('push','water'),ice=p('cut','ice'),bolt=p('charge','lightning'),sand=p('push','sand'),steel=p('grip','metal'),band=p('push','rubber')
  assert.ok(edge(water,fire)>2);assert.ok(edge(fire,ice)>1.5);assert.ok(edge(bolt,water)>1.5);assert.ok(edge(band,bolt)>2,'rubber does not carry a current');assert.ok(edge(water,sand)>1.2,'wet sand cannot fly apart')
  assert.ok(lands(steel,steel)>.9);assert.equal(lands(steel,sand),0,'a magnet has no hold on sand')
  const field=[fire,water,ice,bolt,sand,band,p('pull','stone'),p('wave','stone'),p('light','light'),p('push','air')]
  for(const a of field)assert.ok(field.some(b=>b!==a&&edge(b,a)>1),`${a.name} has nothing to fear`)
})
test('the wrong side can still win by training, and has to work about as much harder as the table says',()=>{
  const fire=p('heat','fire'),water=p('push','water'),need=edge(water,fire),even=strike(water,fire,1e6).lands
  assert.ok(strike(fire,water,1e6).lands<even);assert.ok(strike(fire,water,1e6*need*1.01).lands>even)
})
test('a tremor crosses from ground into a body as far as the two are alike',()=>{
  const w=p('wave','stone');assert.ok(lands(w,p('push','stone'))>.95);assert.ok(lands(w,p('push','air'))<.001);assert.ok(lands(w,p('push','water'))>.2&&lands(w,p('push','water'))<.6)
})
test('a jump through nothing takes its speed along, pays for height, and reaches farther with practice',()=>{
  const m=400,g=9.81,a=step({at:[0,10,0],v:[30,0,0],mass:m,store:1e7,practice:0},[3,2,0],g);assert.ok(a.ok);assert.deepEqual(a.v,[30,0,0]);near(a.store,1e7-a.fee-m*g*2);assert.equal(step({at:[0,0,0],v:[0,0,0],mass:m,store:1e7,practice:0},[500,0,0],g).ok,false);assert.equal(step({at:[0,0,0],v:[0,0,0],mass:m,store:1e9,practice:9},[500,0,0],g).ok,true)
  const down=step({at:[0,100,0],v:[0,0,0],mass:m,store:1e7,practice:9},[0,-100,0],g);near(down.store+down.heat+down.fee,1e7+m*g*100)
})
test('a stretched arm hits with what was put into the stretch. A bigger fist is the same blow over more ground',()=>{
  const a=stretch({k:2000,by:40,mass:5}),b=stretch({k:2000,by:80,mass:5}),big=stretch({k:2000,by:40,mass:5,swell:10});near(b.energy,4*a.energy);near(.5*5*a.speed**2,a.energy);near(big.energy,a.energy);near(big.area,100*a.area);near(big.press,a.press/100)
})
test('a fast clock is paid for by the one who lives in it',()=>{const a=hurry({mass:400,speed:50,rate:3});near(a.seen,150);near(a.cost,.5*400*(150**2-50**2));near(hurry({mass:400,speed:50,rate:1}).cost,0)})
test('a body that comes apart into its element comes back whole, unless somebody kept a part',()=>{
  const c=melt({mass:80,body:'sand'},64);near(c.reduce((n,x)=>n+x.mass,0),80);near(again(c).mass,80);near(again(c.slice(1)).mass,80*63/64);assert.equal(again(c).body,'sand')
})
test('a gift falls by chance, the same for everybody who plays that world, and no two are alike',()=>{
  const a=gifts(7,60),b=gifts(7,60);assert.deepEqual(a,b);assert.notDeepEqual(a,gifts(8,60));assert.equal(new Set(a.map(x=>x.name)).size,60)
  let pull=0,other=0;for(let s=0;s<300;s++)for(const f of gifts(s,20))f.way==='pull'?pull++:other++;const share=pull/(pull+other);assert.ok(share>.005&&share<.06,`gravity is ${share}`)
})
test('the ring goes to the one who gave the most of what they had, and to nobody when that is a tie',()=>{
  assert.equal(chosen([{name:'a',given:9e6,had:1e9},{name:'b',given:4e6,had:1e7}])?.name,'b');assert.equal(chosen([{name:'a',given:1,had:2},{name:'b',given:1,had:2}]),null);assert.equal(chosen([{name:'a',given:0,had:5}]),null)
})
