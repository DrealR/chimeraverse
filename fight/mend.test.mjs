// Replays at the 120 Hz arena boundary, followed by the actual page's input paths.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,ARM,FULL,STEP,joint} from './arena.mjs'
import {body,C,velocity} from './clash.mjs'
import {makeGrid} from './law.mjs'
import {lean} from './layers.mjs'
import {makeMoreLight} from './morelight.mjs'
import {worlds} from './voyage.mjs'

const down={on:['drop']},right={move:[1,0,0]},boost={...right,boost:true},plunge={move:[0,-1,0],boost:true}
const owns=['reemy','aster'],len=x=>Math.hypot(...x),sub=(a,b)=>a.map((x,k)=>x-b[k]),gap=(a,b)=>len(sub(a.x,b.x))
const near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`)
function flight({x=0,h=300,dx=100,v=[0,0,0],floor=2,masses,options={}}={}){
  const city=makeGrid(144,80,144,2)
  if(floor)for(let i=0;i<144;i++)for(let k=0;k<144;k++)city.set(i,0,k,floor)
  const a=arena({seed:5,tempo:true,minds:[false,false],whole:true,pours:true,might:true,grabs:true,
    dives:true,drops:true,covers:true,force:true,seas:true,wakes:true,city,climb:{home:0,worlds},
    fighters:masses?.map(mass=>({mass,mind:false})),...options})
  const {s}=a,[f,o]=s.f,G=a.climb()?.state.G,S=s.climb
  for(const b of s.f){
    const i=b.i
    if(G){S.atoms[i]=6;a.climb().fly(i);S.blade[i]=false}
    if(b.arms)b.arms.holds[0]=-1
    b.x=[x+i*dx,h,0];b.face=[i?-1:1,0,0];b.v=[...v];b.p=body({mass:b.mass,v}).p;b.charge=FULL
  }
  function step(...inputs){
    a.step(s.f.map((_,i)=>({jobs:[],on:[],...inputs[i]})))
    for(const b of s.f){
      assert.ok(b.charge>=0,`seat ${b.i}, tick ${s.tick}, charge ${b.charge}`)
      assert.ok(len(b.v)<C&&[...b.x,...b.p,b.charge,s.total.paid].every(Number.isFinite),`bad state at ${s.tick}`)
    }
    return s.events
  }
  function grab(){step({grab:true,gaze:right.move});assert.equal(f.hold?.to,1)}
  return {a,s,f,o,G,S,step,grab}
}
function run(p,n,input=()=>({})){
  const events=[]
  for(let tick=1;tick<=n;tick++)events.push(...p.step(input(tick)))
  return events.filter(e=>e.by===0)
}
const wings=events=>events.filter(e=>e.type==='wings').map(e=>[e.tick,e.open])

test('1. Empty hands can still hang on without spending a fraction of a joule they lack',()=>{
  const p=flight({h:120,dx:ARM})
  p.f.charge=0;p.grab();run(p,240,()=>boost)
  assert.equal(p.s.total.paid,0)
  assert.equal(p.f.hold?.to,1)
})
test('2. A 40 tonne passenger gets only the part of the boost the holder bought',()=>{
  function push(J){
    const p=flight({h:800,dx:ARM,v:[400,0,0],masses:[400,40000]})
    p.f.charge=J
    p.step({...boost,grab:true,gaze:right.move})
    assert.equal(p.f.hold?.to,1)
    assert.ok(p.s.total.paid>0&&p.s.total.paid<=J)
    const gain=p.o.v[0]-400
    p.step(boost)
    return gain
  }
  const small=push(510000),full=push(FULL)
  assert.ok(small>0&&small<full,`${small} vs ${full}`)
})
function leave(x=18000){
  const p=flight({x,h:1100,dx:ARM,options:{owns}})
  p.grab()
  for(let i=0;i<200;i++){
    const e=p.step({move:[0,1,0],boost:true,own:i===0}).find(e=>e.type==='layer'&&e.by===1)
    if(e)return {...p,e,move:lean([0,1,0],e.d,e.a)}
  }
  assert.fail('never crossed the air')
}
test('3. The far side turns the whole grip, including the offset in front of the hand',()=>{
  const {f,o,e,move,step}=leave()
  assert.equal(e.how,'leave')
  near(len(sub(o.x,e.at)),0)
  for(let i=0;i<30;i++){
    assert.equal(f.hold?.to,1)
    assert.ok(sub(o.x,f.x).reduce((d,v,k)=>d+v*f.face[k],0)>2)
    step({move,boost:true})
  }
})
test('4. Both twins cross on the same step and keep pace on the far side',()=>{
  const {s,f,move,step}=leave()
  for(let i=0;i<31;i++){
    for(const t of s.twins[0].two){
      assert.ok(t.stage&&gap(t,f)<15,`gap ${gap(t,f)} m`)
      assert.ok(len(t.v)<C)
    }
    step({move,boost:true})
  }
})
test('5. Trading with a twin immediately after re-entry preserves a physical momentum',()=>{
  const {s,f,step}=flight({x:9000,h:1600,options:{owns}})
  let entered=false
  for(let i=1;i<=900;i++){
    const events=step({...(i<=10?down:{}),own:i===31||entered})
    if(events.some(e=>e.type==='layer'&&e.by===0&&e.how==='enter'))entered=true
    if(events.some(e=>e.part==='trade')){
      assert.ok(entered)
      near(len(sub(f.v,velocity(f))),0)
      for(const t of s.twins[0].two)assert.ok(len(t.v)<C)
      step();return
    }
  }
  assert.fail('no trade')
})
test('Even a twin left far behind by a sudden move travels less than a light step',()=>{
  const p=flight({options:{owns}})
  run(p,90,t=>({own:t===1}))
  const [t]=p.s.twins[0].two
  t.x[0]-=1000
  for(let i=0;i<120;i++){
    const x=[...t.x];p.step()
    assert.ok(len(t.v)<C,`twin speed ${len(t.v)}`)
    assert.ok(len(sub(t.x,x))<C*STEP,'spring outran light')
  }
})
test('6. Leaning the stick while down is held never manufactures a release',()=>{
  const p=flight()
  const events=run(p,70,t=>t<=6?down:t<=60?{...right,...down}:{})
  assert.deepEqual(wings(events),[])
  assert.equal(p.G[0].pull.dive,false)
})
test('7. A lean steers the fall and a centred boost opens the wings',()=>{
  const p=flight()
  const events=run(p,30,t=>t<=12?down:right)
  assert.equal(p.G[0].pull.dive,true)
  assert.ok(p.f.v[0]>0)
  events.push(...p.step({boost:true}))
  assert.deepEqual(wings(events),[[13,false],[31,true]])
  assert.equal(p.G[0].pull.dive,false)
})
test('8. One offshore drop has one water impact and one whole fall time',()=>{
  const p=flight({x:300,h:60})
  const events=run(p,1200,t=>t<=10?down:{}),falls=events.filter(e=>e.type==='fallen')
  assert.equal(falls.length,1)
  assert.equal(falls[0].ground,false)
  assert.ok(falls[0].seconds>1&&falls[0].speed>80)
  assert.equal(events.filter(e=>e.type==='splash').length,1)
  assert.equal(p.G[0].pull.dive,false)
  assert.equal(p.S.fall[0],null)
})
test('A straight boosted carry reaches open water together in one big splash',()=>{
  const {f,o,step,grab}=flight({x:300,h:400,dx:ARM})
  grab()
  const splashes=[]
  for(let i=0;i<330;i++){
    for(const e of step(plunge)){
      if(e.type==='splash')splashes.push(e)
      if(e.type==='slip')assert.ok(splashes.length&&e.why!=='torn'&&e.why!=='stretched',e.why)
      assert.notEqual(e.type,'dive','water is not a street')
    }
    if(!splashes.length)assert.equal(f.hold?.to,1)
    if(splashes.length===1&&i<245)assert.ok(gap(f,o)<6)
  }
  assert.equal(splashes.length,1)
  assert.equal(splashes[0].by,1)
  assert.ok(splashes[0].speed>200&&splashes[0].energy>2e7)
})

// Round 1. Ask with the buttons, then with the same wishes in the arena.
import {makePad} from './pad.mjs'
import {AIR,AT,COUNT} from './padmap.mjs'
const controller=(keys=[],x=0)=>({id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',mapping:'standard',index:0,connected:true,timestamp:0,
  axes:[x,0,0,0],buttons:Array.from({length:COUNT},(_,i)=>({pressed:keys.includes(i),value:+keys.includes(i)}))})
function buttons(gift=false){
  const pad=makePad()
  pad.over(false,false,AIR);pad.gift=gift;pad.read([controller()],true)
  return (keys,x=0,falling=false)=>{pad.falling=falling;return pad.read([controller(keys,x)],true)}
}
test('Hands 1. A tap immediately after boost is not a downward boost',()=>{
  const p=flight()
  run(p,12,()=>boost)
  for(let i=0;i<12;i++){p.step(down);assert.equal(p.a.hands[0].boost,false)}
  assert.deepEqual(wings(p.step()),[[25,false]])
})
test('Hands 2. A held descent right after boosting has no short tail',()=>{
  const p=flight()
  assert.deepEqual(wings(run(p,60,t=>t<=12?boost:t<=48?down:{})),[])
})
test('Hands 3. The tap boundary is 24 steps, even when the world slows',()=>{
  for(const slow of [0,1])for(const n of [24,25]){
    const p=flight();p.s.hold=slow
    assert.deepEqual(wings(run(p,28,t=>t<=n?down:{})),n===24?[[25,false]]:[],`slow ${slow}, held ${n} steps`)
  }
})
test('Hands 4. A short press can end with a lean. A second short release catches it',()=>{
  const p=flight()
  const events=run(p,45,t=>t<=6?down:t<=10?{...right,...down}:t<=20?right:t<=30?down:{})
  assert.deepEqual(wings(events),[[11,false],[31,true]])
  assert.equal(p.S.fall[0],null)
})
test('Hands 5. A diagonal descent never turns into a tap when the stick springs back',()=>{
  for(const raw of [{...down,...right},{move:[1,-1,0]}]){
    const p=flight()
    assert.deepEqual(wings(run(p,15,t=>t<=8?raw:t<=12?down:{})),[])
  }
})
test('Hands 6. Pressing jump in a drop reopens once, inside and above the air',()=>{
  for(const h of [300,1800]){
    const p=flight({h})
    run(p,18,t=>t<=8?down:{})
    assert.ok(p.G[0].pull.dive)
    assert.deepEqual(wings(p.step({jobs:['jump']})),[[19,true]])
    assert.equal(p.S.fall[0],null)
  }
})
test('Hands 7. A jump near light speed is still a physical push',()=>{
  const p=flight({v:[1199.95,0,0]})
  p.step({jobs:['jump']})
  assert.ok(p.f.v[1]>0)
})
test('Hands 8. Circle stays down while the stick turns, then a centred L3 catches a fall',()=>{
  const read=buttons()
  assert.equal(read([AT.l3]).boost,false)
  read([])
  assert.equal(read([AT.circle]).rise,-1)
  for(let i=0;i<30;i++)assert.equal(read([AT.circle],1).rise,-1)
  assert.equal(read([]).rise,0)
  const catch_=read([AT.l3],0,true)
  assert.equal(catch_.boost,true)
  assert.equal(catch_.gear,false)
  assert.equal(read([]).boost,false)
})
test('Hands 9. A centred L3 acts at once and by itself, and the right stick beside it is the lock and not the gift',()=>{
  const read=buttons(true)
  assert.equal(read([AT.l3],0,true).boost,true)
  const both=read([AT.l3,AT.r3],0,true)
  assert.equal(both.own,false);assert.equal(both.lock,true)
})
test('Hands 10. Circle supplies a straight downhill direction for L3 without a sideways shove',()=>{
  const read=buttons()
  const g=read([AT.circle,AT.l3])
  assert.equal(g.rise,-1);assert.equal(g.boost,true)
  assert.equal(read([AT.circle]).boost,true)
  assert.equal(read([]).boost,false)
})

// Round 2. Cross a turn in the map, a change of height and a moving frame.
import {carry,seen} from './aloft.mjs'
import {round,LAYER} from './layers.mjs'
import {GOES,HOME,LIGHT,MORE} from './more.mjs'
const edge=Math.PI*worlds[0].R
const plus=(a,b)=>a.map((x,k)=>x+b[k]),exact=(a,b)=>near(len(sub(a,b)),0)
test('Border 1. A stationary grip astride the far line never flips back and forth',()=>{
  for(const seat of [0,1]){
    const p=flight({x:edge-1,dx:ARM})
    const grab={grab:true,gaze:[seat?-1:1,0,0]}
    const events=seat?p.step({},grab):p.step(grab)
    assert.equal(p.s.f[seat].hold?.to,1-seat)
    const once=events.filter(e=>e.type==='layer').length
    assert.ok(once===0||once===2)
    assert.equal(run(p,12).filter(e=>e.type==='layer').length,0)
    near(gap(p.f,p.o),ARM)
  }
})
test('Border 2. A slow pair passes the far line once in each direction, twins included',()=>{
  for(const sign of [1,-1]){
    const p=flight({x:sign*edge-3*sign,dx:ARM,v:[40*sign,0,0],options:{owns}})
    p.grab()
    const es=run(p,40,t=>({move:[sign,0,0],own:t===1}))
    assert.deepEqual(es.filter(e=>e.type==='layer').map(e=>e.how),['round'])
    assert.equal(p.f.hold?.to,1)
    for(const t of p.s.twins[0].two)assert.ok(gap(t,p.f)<10)
  }
})
test('Border 3. The player in the second seat boosts the passenger on the same step',()=>{
  function dive(i){
    // Equal notes give equal pressure from their light when the seats are swapped.
    const fighters=[0,1].map(()=>({note:140,mind:false}))
    const p=flight({x:300,h:400,dx:ARM,options:{fighters}}),a=p.s.f[i],b=p.s.f[1-i]
    for(let j=0;j<80;j++){
      const hands=[{},{}]
      hands[i]={...plunge,...(!j?{grab:true,gaze:[i?-1:1,0,0]}:{})}
      p.step(...hands);assert.equal(a.hold?.to,1-i)
    }
    return [a.x[1],b.x[1],gap(a,b),a.charge]
  }
  assert.deepEqual(dive(0),dive(1))
})
test('Border 4. An oblique departure turns both sets of twins and the grip as one',()=>{
  const p=flight({x:11000,dx:ARM,v:[200,30,-10],options:{owns:['reemy','reemy']}})
  for(const b of p.s.f)b.x[2]=-8000
  p.step({own:true},{own:true});p.grab()
  const {d,a}=round(worlds[0].R,p.f.x),turn=v=>lean(v,d,a)
  const groups=p.s.twins.map((q,i)=>q.two.map(t=>({v:turn(t.v),r:turn(sub(t.x,p.s.f[i].x)),side:turn(t.side)})))
  const offset=turn(sub(p.o.x,p.f.x)),momentum=turn(p.f.p)
  p.a.climb().out()
  exact(sub(p.o.x,p.f.x),offset);exact(p.f.p,momentum)
  p.s.twins.forEach((q,i)=>q.two.forEach((t,k)=>{
    assert.ok(t.stage);const b=groups[i][k]
    exact(t.v,b.v);exact(sub(t.x,p.s.f[i].x),b.r);exact(t.side,b.side)
  }))
})
test('Border 5. The second fighter keeps both twins close when the first leaves the air',()=>{
  const p=flight({x:9100,h:300,dx:2000,options:{owns:['reemy','reemy']}})
  p.step({own:true},{own:true})
  p.f.x[1]=worlds[0].air*LAYER.out+1
  const es=p.step()
  assert.deepEqual(es.filter(e=>e.type==='layer').map(e=>e.by),[0])
  assert.equal(p.G[1].inside,true)
  for(const t of p.s.twins[1].two)assert.ok(gap(t,p.o)<10)
})
test('Border 6. A twin starting from an older two-coordinate direction survives a turn',()=>{
  const p=flight({x:10700,options:{owns}})
  p.step({own:true})
  const [t]=p.s.twins[0].two
  t.side=[.6,.8]
  p.a.climb().out()
  near(len(t.side),1)
  p.step()
  assert.ok(gap(t,p.f)<10)
})
test('Border 7. Returning twins and loose light travel with the same owner',()=>{
  const p=flight({x:16200,options:{owns}})
  run(p,84,t=>({own:t===1}))
  const [a,b]=p.s.twins[0].two;a.stage=HOME;b.stage=LIGHT
  const before=[gap(a,p.f),gap(b,p.f),a.J+b.J]
  p.a.climb().out()
  near(gap(a,p.f),before[0]);near(gap(b,p.f),before[1]);near(a.J+b.J,before[2])
  assert.ok(before.every(n=>n>0))
})
test('Border 8. A moving arena reads each twin’s own velocity and keeps the original grip',()=>{
  const p=flight({dx:ARM,options:{owns}}),sky=flight({options:{owns,city:'sky'}})
  run(p,80,t=>({own:t===1}));p.grab();run(p,20,()=>boost)
  const h=p.f.hold,frame=[10,80,5],by=[-180,0,7]
  const expect=p.s.twins[0].two.map(t=>({x:plus(t.x,by),v:velocity({mass:p.f.mass,p:seen(body({mass:p.f.mass,v:t.v}),frame)}),J:t.J}))
  carry(p.a,sky.a,{frame,by})
  assert.equal(sky.f.hold,h);assert.deepEqual(sky.o.heldBy,[0]);assert.equal(p.s.holds.length,0)
  sky.s.twins[0].two.forEach((t,k)=>{exact(t.x,expect[k].x);exact(t.v,expect[k].v);near(t.J,expect[k].J)})
  sky.step(boost)
})
test('Border 9. Custom weight survives a change of arena without the armour system',()=>{
  const p=flight({dx:ARM,masses:[400,4000],options:{whole:false}}),next=flight({options:{whole:false,city:'sky'}})
  p.grab()
  carry(p.a,next.a)
  assert.equal(next.o.mass,4000);assert.equal(next.f.hold?.to,1)
  next.step(boost)
})
test('Border 10. The rival sees the same momentum the twin brings into a trade',()=>{
  const p=flight({options:{owns}})
  run(p,86,t=>({own:t===1}))
  p.s.twins[1].sees=0
  const [t]=p.s.twins[0].two;t.v=[840,300,-100]
  const target=p.a.more().sees(p.o,p.f)
  assert.equal(target.i,-1);exact(velocity(target),t.v)
})

// Round 3. Spend the last joule, skim the edge of the harbour and follow the splash.
import {SEA} from './sea.mjs'
import {makeImpact} from './impact.mjs'
const seaFlight=(options={})=>flight({x:300,h:400,floor:0,...options})
const ofType=(es,type)=>es.filter(e=>e.type===type)
test('Water 1. Very small payments still give a smaller push, even at the mass limits',()=>{
  for(const [m,n] of [[40,40000],[400,40000],[400,400],[40000,40]]){
    let last=-1
    for(const J of [0,.25,30,1e4,510000,FULL]){
      const p=seaFlight({dx:ARM,masses:[m,n],v:[400,0,0]})
      p.f.charge=J;p.step({...boost,grab:true,gaze:right.move})
      assert.equal(p.f.hold?.to,1)
      assert.ok(p.s.total.paid>=0&&p.s.total.paid<=J)
      const gain=p.o.v[0]-400
      assert.ok(gain>=last-1e-9);last=gain
      if(J>0)assert.ok(gain>0,`${m} and ${n} with ${J} J`)
      run(p,5,()=>boost)
    }
  }
})
test('Water 2. Empty hands can dive and a struggle can still open a grip',()=>{
  const p=seaFlight({dx:ARM});p.f.charge=0;p.grab()
  let splash=false
  for(let i=0;i<370&&!splash;i++){
    const es=p.step(plunge)
    splash=es.some(e=>e.type==='splash')
    if(!splash)assert.ok(p.f.hold)
  }
  assert.ok(splash);near(p.s.total.paid,0)
  const q=seaFlight({h:1600,dx:ARM});q.grab()
  const slips=[]
  for(let t=0;t<450&&!slips.length;t++)slips.push(...ofType(q.step(plunge,{move:[.6,.8,0],boost:true}),'slip'))
  assert.equal(slips.length,1);assert.equal(slips[0].why,'tired');assert.ok(q.f.x[1]>10)
})
test('Water 3. The last metre of harbour and the first metre offshore use the same sea',()=>{
  function shore(x){
    const p=seaFlight({x,h:60})
    const es=run(p,168,t=>t<=10?down:{})
    const falls=ofType(es,'fallen'),water=ofType(es,'splash')
    assert.equal(falls.length,1);assert.equal(water.length,1)
    assert.equal(falls[0].ground,false);assert.equal(water[0].tick,falls[0].tick)
    return [falls[0].tick,water[0].speed,p.f.x[1]]
  }
  const a=shore(150),b=shore(150.001);a.forEach((x,k)=>near(x,b[k],.001))
})
test('Water 4. A knockout during a drop does not make a street in midair',()=>{
  const p=seaFlight({h:100})
  run(p,60,t=>t<=10?down:{})
  p.f.down=10
  const es=run(p,440),falls=ofType(es,'fallen')
  assert.equal(falls.length,1);assert.equal(falls[0].ground,false)
  assert.equal(falls[0].tick,ofType(es,'splash')[0].tick)
  assert.equal(p.S.fall[0],null)
})
test('Water 5. Steel catches a long drop once, above the sea',()=>{
  const p=flight({h:1200,floor:5})
  const es=run(p,1200,t=>t<=10?down:{}),falls=ofType(es,'fallen')
  assert.equal(falls.length,1);assert.ok(falls[0].ground&&falls[0].at[1]>SEA.tall)
  assert.equal(ofType(es,'splash').length,0)
  assert.equal(p.G[0].pull.dive,false)
})
test('Water 6. Two separate bodies entering together still get two splashes',()=>{
  const p=seaFlight({h:60,dx:20}),es=[]
  for(let i=0;i<240;i++){const u=i<10?down:{};es.push(...p.step(u,u))}
  assert.deepEqual(ofType(es,'splash').map(e=>e.by).sort(),[0,1])
  assert.deepEqual(ofType(es,'fallen').map(e=>e.ground),[false,false])
})
test('Water 7. A blow that opens the hand still draws one crest for the two who landed',()=>{
  // Whether the water opens the hand hangs on the last hand's breadth of the fall, and so on every small change in how a body flies. What must hold is the promise, wherever it opens. So: many heights, and it has to open often enough to mean something.
  const heights=Array.from({length:25},(_,i)=>1500+i*8);let opened=0
  for(const h of heights){
    const p=seaFlight({h,dx:ARM});p.grab()
    const es=[]
    for(let i=0;i<460;i++){
      const events=p.step(plunge);es.push(...events)
      if(!p.f.hold)assert.ok(ofType(es,'splash').length,`from ${h} m: hand opened in the air`)
    }
    const splashes=ofType(es,'splash'),slips=ofType(es,'slip')
    assert.equal(splashes.length,1,`from ${h} m: ${splashes.length} crests`)
    const [e]=splashes;assert.equal(e.by+e.to,1,`from ${h} m: the crest is not for both`)
    if(!slips.length){assert.equal(p.f.hold?.to,1,`from ${h} m: let go and nobody said so`);continue}
    opened++;assert.equal(slips.length,1);assert.equal(slips[0].why,'water')
    assert.equal(slips[0].tick,e.tick);assert.equal(slips[0].at[1],0)
    for(const calm of [false,true]){
      const picture=makeImpact({calm})
      picture.hear(splashes,p.s,0,true)
      assert.equal(picture.hits.length,1)
      assert.deepEqual([...picture.hits[0].who].sort(),[0,1])
      near(picture.hits[0].c.J,e.energy)
      if(calm){assert.equal(picture.cast,null);assert.equal(picture.still,0)}
    }
  }
  assert.ok(opened>=heights.length*.4,`the hand opened at only ${opened} of ${heights.length} heights`)
})
test('Water 8. A prior splash in the next arena cannot silence a new arrival',()=>{
  const p=seaFlight({x:0,h:4,v:[0,-90,0],options:{city:'sky'}}),next=seaFlight({x:0,h:4,v:[0,-90,0]})
  assert.equal(ofType(run(next,7),'splash').length,1)
  carry(p.a,next.a)
  assert.equal(ofType(run(next,7),'splash').length,1)
})
test('Water 9. Four tonnes on the bed cannot slam a street 48 metres overhead',()=>{
  const p=seaFlight({dx:ARM,masses:[400,4000]});p.grab()
  const es=[]
  for(let i=0;i<580;i++)es.push(...p.step(plunge))
  assert.equal(ofType(es,'splash').length,1)
  for(const e of ofType(es,'dive'))assert.ok(e.at[1]<=SEA.bed+SEA.tall,e.at[1])
  for(const b of p.s.f)assert.ok(b.x[1]>=SEA.bed)
})
test('Water 10. Without the swimming rules the surface is still water on both sides of the quay',()=>{
  for(const x of [0,300]){
    const p=seaFlight({x,h:60,options:{seas:false}})
    const es=run(p,360,t=>t<=10?down:{})
    assert.deepEqual(ofType(es,'fallen').map(e=>e.ground),[false])
    assert.equal(ofType(es,'splash').length,1)
  }
})

// Same buttons, through the page and its camera. The test renderer checks finite drawing data.
import {openPage} from './fakepage.mjs'
async function flyPage(touch,check){
  const page=openPage({search:'?open',touch,audio:false,wide:touch?390:1280,tall:touch?844:720})
  const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  let pads=[]
  navigator.getGamepads=()=>pads
  // A player who already knows the gift has no lesson card over the view.
  globalThis.localStorage={getItem:k=>k.startsWith('chimera.gift.')?'3':null,setItem(){},removeItem(){}}
  try{
    await import('./play.mjs?mend='+touch)
    const c=globalThis.chimera;c.open()
    const a=c.arena,s=a.s,i=c.me,f=s.f[i],g=a.climb().state.G[i]
    function frames(n,...keys){
      if(!touch)pads=[controller(keys)]
      for(let j=0;j<n;j++){c.pad();c.one(1/60)}
      return g.pull?.dive
    }
    if(!touch){frames(5);frames(2,AT.square);frames(18)}
    for(const b of s.f){
      s.climb.atoms[b.i]=6;a.climb().fly(b.i);s.climb.blade[b.i]=false
      if(b.arms)b.arms.holds[0]=-1
      b.charge=FULL;b.x=[300+(i===b.i?0:100),200,0];b.p=[0,0,0];b.v=[0,0,0]
    }
    frames(4)
    check({page,frames,f,g,a})
  }finally{
    page.close()
    if(storage)Object.defineProperty(globalThis,'localStorage',storage);else delete globalThis.localStorage
  }
}
test('Page 1. Circle and L3 work on screen. Looking up and leaning cannot release C or catch a drop',()=>flyPage(false,({page,frames,f,a})=>{
  frames(6,AT.circle);assert.equal(frames(1),true)
  frames(1,AT.l3);assert.equal(frames(3),false)
  frames(12,AT.circle,AT.l3);assert.equal(a.hands[f.i].boost,true);assert.equal(a.hands[f.i].move[1],-1)
  frames(16)
  const r=globalThis.chimeraLook.reins
  r.stand(0,1.25);assert.ok(r.rise(1,f)>.6)
  page.down('KeyC');frames(5);page.down('KeyW')
  assert.equal(frames(4),false,'still holding C')
  frames(18);page.up('KeyC');assert.equal(frames(2),false)
  page.up('KeyW');frames(4)
  page.down('KeyC');frames(5);page.up('KeyC');assert.equal(frames(4),true)
  r.stand(0,1.25);page.down('KeyW')
  assert.equal(frames(4),true,'the camera is only steering')
  page.up('KeyW');page.down('ShiftLeft');assert.equal(frames(3),false);page.up('ShiftLeft')
}))
test('Page 2. A phone tap on Fall folds the wings and Rise catches the drop',()=>flyPage(true,({page,frames})=>{
  const button=id=>[...page.doc.querySelectorAll('[data-do]')].find(e=>e.dataset.do===id)
  page.press(button('fall'));frames(5);page.press(button('fall'),'pointerup')
  assert.equal(frames(6),true);page.press(button('rise'));assert.equal(frames(3),false)
  page.press(button('rise'),'pointerup')
}))

test('A slow heavy pair is one entry even when the other body arrives over 18 steps later',()=>{
  for(const mass of [1200,40000]){
    const p=seaFlight({h:3.9,dx:0,v:[0,-9,0],masses:[mass,mass]})
    p.o.x[1]-=ARM;p.f.face=[0,-1,0]
    const hits=[]
    for(let i=0;i<80;i++){
      hits.push(...ofType(p.step(i?plunge:{...plunge,grab:true,gaze:plunge.move}),'splash'))
      assert.equal(p.f.hold?.to,1)
    }
    assert.equal(hits.length,1);assert.equal(hits[0].by+hits[0].to,1)
    assert.ok(p.f.sea.wet>=.5&&p.o.sea.wet>=.5)
    // Let go, leave the water and enter again. Each person has their own splash now.
    p.step({grab:false})
    for(const b of p.s.f){b.x=[300+30*b.i,12,0];b.v=[0,10,0];b.p=body(b).p}
    p.step()
    const later=[]
    for(let t=0;t<220;t++)later.push(...ofType(p.step(plunge,plunge),'splash'))
    assert.deepEqual(later.map(e=>e.by).sort(),[0,1])
  }
})

test('One fall keeps its first height and elapsed time through two younger arena clocks',()=>{
  const town=seaFlight({x:0,h:80}),sky=seaFlight({options:{city:'sky',climb:{}}}),next=seaFlight({x:0})
  run(town,90,t=>t<=7?down:{})
  const fall={...town.S.fall[0]},elapsed=town.s.time-town.G[0].pull.since
  carry(town.a,sky.a)
  assert.equal(town.S.fall[0],null);assert.deepEqual(sky.S.fall[0],fall)
  run(sky,5)
  carry(sky.a,next.a)
  assert.equal(sky.S.fall[0],null);assert.deepEqual(next.S.fall[0],fall)
  const events=[]
  for(let i=0;i<250&&!events.length;i++)events.push(...ofType(next.step(),'fallen'))
  assert.equal(events.length,1);near(events[0].from,fall.from)
  near(events[0].seconds,elapsed+sky.s.time+next.s.time)
  assert.equal(events[0].ground,false)
})
test('A rival can read a previously stranded twin before its first spring step',()=>{
  const p=seaFlight({options:{owns}})
  run(p,86,t=>({own:t===1}));p.s.twins[1].sees=0
  p.s.twins[0].two[0].v=[40000,-15000,3000]
  const target=p.a.more().sees(p.o,p.f)
  assert.ok(len(target.v)<C);exact(velocity(target),target.v)
  p.step()
  assert.ok(len(p.s.twins[0].two[0].v)<C)
})
test('A displaced twin cannot hit at a place beyond the step it really took',()=>{
  const p=seaFlight({options:{owns}})
  run(p,86,t=>({own:t===1}))
  const [t]=p.s.twins[0].two,J=t.J
  Object.assign(t,{x:sub(p.o.x,[30,0,0]),v:[4300,0,0],stage:GOES,t:MORE.lands-STEP/2,to:1,done:false})
  const es=p.step()
  assert.ok(gap(p.o,t)>MORE.reach)
  assert.ok(!es.some(e=>e.part==='hit'));near(t.J,J)
})
test('The last sparks of a twin turn with it instead of drawing a line through the world',()=>{
  const p=seaFlight({x:18000,options:{owns}})
  run(p,86,t=>({own:t===1}))
  const show=makeMoreLight(),puppet={rig:{bones:new Float32Array(512)},hand:p.f.x,tip:p.f.x,palm:p.f.x}
  const segments=[],pen={glow:(a,b)=>segments.push([a,b])}
  const draw=()=>show.draw({},pen,{s:p.s,puppets:[puppet],at:i=>p.s.f[i].x,hue:()=>[1,1,1],hold:()=>({has:-1})})
  draw()
  for(const t of p.s.twins[0].two){t.stage=LIGHT;t.t=.1}
  show.hear({type:'more',part:'popped',by:0,at:p.f.x})
  draw()
  p.a.climb().out()
  show.hear(p.s.events.find(e=>e.type==='layer'&&e.by===0))
  segments.length=0
  draw()
  assert.ok(segments.length>20)
  for(const [a,b] of segments){
    assert.ok(len(sub(a,b))<10,`streak of ${len(sub(a,b))} metres`)
    assert.ok(len(sub(a,p.f.x))<20,`old spark ${len(sub(a,p.f.x))} metres away`)
  }
  show.clear()
  for(const b of [p.f,...p.s.twins[0].two])b.x=plus(b.x,[1500,0,0])
  segments.length=0
  draw()
  assert.ok(segments.length>0)
  for(const [a] of segments)assert.ok(len(sub(a,p.f.x))<20,'no old body after an arena change')
})
test('A slow straight plunge with a passive forty-tonne passenger lasts to the water',()=>{
  for(const masses of [[400,40000],[40,40000],[40000,400],[40000,40000],[10000,10000]]){
    const p=seaFlight({masses,dx:ARM});p.grab()
    const es=[]
    for(let i=0;i<3000;++i){
      const events=p.step(plunge);es.push(...events)
      if(events.some(e=>e.type==='splash'))break
      assert.ok(p.f.hold,`${masses} slipped at ${p.f.x[1]} m on step ${p.s.tick}`)
    }
    const [hit]=ofType(es,'splash')
    assert.ok(hit,`${masses} never arrived`)
    assert.equal(hit.by+hit.to,1)
    for(let i=0;i<90;++i)es.push(...p.step(plunge))
    assert.equal(ofType(es,'splash').length,1)
  }
})
test('A very heavy arm can turn its own grip without snapping it, but a blow can still tear it',()=>{
  const mass=40000,a=body({mass}),b=body({mass})
  for(let tick=0;tick<30;tick++){
    const j=joint(a,b,[1,2,0],STEP)
    assert.equal(j.torn,false,`the arm broke its own grip on step ${tick}`)
    a.p=j.a;b.p=j.b
    exact(plus(a.p,b.p),[0,0,0])
  }
  assert.ok(len(a.p)>0)
  assert.ok(joint(a,body({mass,v:[0,100,0]}),[1,2,0],STEP).torn)
})
test('An empty booster can share its own thrust but cannot create a second push',()=>{
  for(const masses of [[400,40000],[40,40000],[400,400]]){
    const p=seaFlight({masses,h:100,dx:ARM});p.f.charge=0;p.grab()
    const ref=seaFlight({masses,h:100});ref.f.charge=0;ref.step()
    p.step(plunge);ref.step(plunge)
    near(p.f.p[1]+p.o.p[1],ref.f.p[1]+ref.o.p[1],.001)
    assert.ok(p.f.v[1]<0&&p.o.v[1]<0)
    assert.ok(Math.abs(p.f.v[1])<Math.abs(ref.f.v[1]))
    let hit
    for(let i=0;i<2000&&!hit;i++){
      assert.ok(p.f.hold)
      hit=p.step(plunge).find(e=>e.type==='splash')
    }
    assert.ok(hit&&hit.by+hit.to===1);near(p.s.total.paid,0)
  }
})
test('An ordinary air jump keeps the advertised upward speed and the same sideways motion',()=>{
  for(const v of [[200,130,-60],[-90,-72,140]]){
    const {a,G,s,f}=seaFlight({v})
    const climb=a.climb()
    G[0].hop=s.time
    climb.feet(f,{move:[0,0,0]},STEP)
    exact(velocity(f),[v[0],Math.max(v[1],0)+climb.TABLE.hopUp,v[2]])
  }
})

// A quiet arena isolates the bill for the landing from the light of an aura.
import {GRACE,LONG,RISE} from './downed.mjs'
test('Landing. A voluntary drop onto steel ends on both feet with all light and armour intact',()=>{
  const p=flight({h:120,floor:5,options:{whole:false}})
  const plates=p.f.armour.cells.slice(),light=p.f.charge,life=p.S.coh[0]
  const es=run(p,255,t=>t<=10?down:{}),land=ofType(es,'fallen')
  assert.equal(land.length,1)
  assert.ok(land[0].ground&&land[0].feet&&p.f.onFoot)
  assert.equal(land[0].tick,ofType(es,'touch')[0].tick)
  assert.equal(p.f.charge,light);assert.equal(p.s.total.paid,0)
  assert.equal(p.S.coh[0],life);assert.deepEqual(p.f.armour.cells,plates)
})
test('Landing. A fall into water only boils a blade that is actually lit',()=>{
  for(const x of [300,0])for(const lit of [false,true]){
    const p=seaFlight({x,h:120,options:{whole:false,drops:false}})
    p.S.blade[0]=lit
    const light=p.f.charge,life=p.S.coh[0]
    const es=run(p,255,t=>t<=10?down:t>210?right:{})
    assert.deepEqual(ofType(es,'fallen').map(e=>e.ground),[false])
    assert.equal(ofType(es,'splash').length,1)
    assert.equal(p.S.coh[0],life)
    if(lit)assert.ok(p.f.charge<light&&p.f.sea.heat>0)
    else{assert.equal(p.f.charge,light);assert.equal(p.f.sea.heat,0)}
  }
})
function afterBlow(energy,x=300){
  const p=seaFlight({x,h:1.5}),wake=p.a.wake(),es=[]
  assert.ok(wake.struck(p.f,energy,1))
  while(p.f.downed.part&&p.s.tick<(LONG+RISE+.5)/STEP)es.push(...p.step())
  assert.equal(p.f.downed.part,0,'the knockout ends')
  assert.equal(ofType(es,'wake').filter(e=>e.by===0).length,1)
  return {...p,wake,es}
}
test('Knockout. A body supported by the sea rises once and cannot be put out twice in a row',()=>{
  const p=afterBlow(9e6)
  assert.equal(ofType(p.es,'rising').filter(e=>e.by===0).length,1)
  assert.equal(p.wake.struck(p.f,20e6,1),false)
  run(p,Math.round(GRACE/STEP)-1)
  assert.equal(p.wake.struck(p.f,20e6,1),false)
  p.step()
  assert.ok(p.wake.struck(p.f,20e6,1),'after the grace period another blow can land')
})
test('Knockout. Harder blows last longer with the same finite recovery on each side of the harbour',()=>{
  for(const x of [300,0]){
    const recovery=[5.5e6,7e6,20e6].map(J=>{
      const p=afterBlow(J,x)
      const rise=ofType(p.es,'rising').find(e=>e.by===0)
      assert.ok(rise&&Math.abs((p.s.tick-rise.tick)*STEP-RISE)<STEP)
      return p.s.tick
    })
    assert.ok(recovery[0]<recovery[1]&&recovery[1]<recovery[2],recovery.join(' / '))
    assert.ok(recovery[2]*STEP<=LONG+RISE+2*STEP)
  }
})
test('Landing. With still hands a dropped body floats back up without a stroke or a bill, even carrying a blade',()=>{
  for(const x of [300,0]){
    const p=seaFlight({x,h:1200,options:{whole:false}})
    p.S.blade[0]=true;p.f.arms.holds[0]=0
    const light=p.f.charge,es=[]
    let low=0
    for(let i=0;i<1440;i++){
      es.push(...p.step(i<10?down:{}).filter(e=>e.by===0))
      low=Math.min(low,p.f.x[1])
    }
    assert.ok(low<-10&&p.f.x[1]>-1,'the sea brings you back up')
    assert.equal(ofType(es,'stroke').length,0)
    assert.equal(p.f.charge,light);assert.equal(p.f.sea.heat,0)
    assert.ok(ofType(run(p,150,()=>right),'stroke').length>0,'a requested stroke still works')
    assert.ok(p.f.sea.heat>0&&p.f.charge<light,'a lit blade still boils water')
  }
})
test('Knockout. The first skim counts as contact on that very step and takes momentum away',()=>{
  for(const x of [0,300]){
    const p=seaFlight({x,h:1.6,v:[180,-15,0]})
    assert.ok(p.a.wake().struck(p.f,9.7e6,1))
    for(let j=0;j<6;j++){
      const before=len(p.f.p),es=p.step()
      if(es.some(e=>e.type==='skip'&&e.by===0)){
        assert.equal(p.f.downed.rest,p.s.tick)
        assert.ok(len(p.f.p)<before*.9)
        break
      }
    }
    assert.ok(p.f.downed.rest>0)
  }
})
test('Knockout. The wings return within 4.5 seconds across open water, even after repeated skips or a very high blow',()=>{
  for(const [x,h,v] of [[0,60,[140,8,0]],[300,1.6,[180,-45,0]],[300,1200,[350,-10,0]]]){
    const p=seaFlight({x,h,v})
    assert.ok(p.a.wake().struck(p.f,9.7e6,1))
    const es=run(p,Math.round(4.5/STEP))
    assert.equal(p.f.downed.part,0,'still out at '+p.s.time+' s, '+p.f.x[0]+' m')
    assert.equal(ofType(es,'wake').length,1)
    assert.equal(p.a.wake().struck(p.f,20e6,1),false)
  }
})
