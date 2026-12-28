import test from 'node:test'
import assert from 'node:assert/strict'
import {disciplines,equip,familiar} from './disciplines.mjs'
import {FIRST,WAYS} from '../ways.mjs'
import {ROOTS} from '../grow.mjs'
import {take_angle} from './angle-rule/laws.mjs'
import {readField,chooseWay,material,terrain} from './field.mjs'

test('four distinct opening ways, root pair included, on every body and first move',()=>{
 for(const body of ['middle','light','heavy'])for(const first of FIRST)for(const care of [0,.5,1])for(const bold of [0,.62,1]){
   const p={body,first,temper:{care,bold}}
   const hand=disciplines(p),special=hand.filter(k=>ROOTS[k])
   assert.equal(hand[0],first)
   assert.equal(new Set(hand).size,4)
   assert.equal(hand.length,4)
   assert.ok(hand.every(k=>Object.hasOwn(WAYS,k)))
   assert.equal(special.length,1)
   assert.ok(ROOTS[special[0]].every(pair=>pair.some(k=>hand.includes(k))))
   assert.deepEqual(hand,disciplines({...p,i:27,own:true,pilot:'Reemy',name:'Test',medals:400}))
   const level={[first]:2},grow={who:[{level}]}
   equip([p],grow)
   assert.equal(level[first],2)
   assert.deepEqual(Object.keys(level),hand)
 }
 assert.throws(()=>disciplines({first:'miracle'}),RangeError)
})
test('window for leaving a flurry agrees over every pair of bytes',()=>{
 for(let c=0;c<256;c++)for(let t=0;t<256;t++){
   assert.equal(take_angle(c,t),Number(c>=2&&t>=16&&t<=144))
 }
})
const body=(i,x)=>({i,x:[x,12,0],v:[0,0,0],face:[i?-1:1,0,0],charge:17e6,guard:-1,down:0,side:i,target:1-i,
  heldBy:[],handWait:0,within:-1})
const ask=(more={})=>chooseWay({d:70,m:{last:null,care:.5,first:'beam'},charge:17e6,foe:body(1,70),hand:true,
  can:()=>true,lane:true,crowd:1,mate:false,closing:0,near:0,aloft:false,hasStone:()=>true,...more})
test('clear lines and crowd pressure, no free cast or stone in space',()=>{
 assert.equal(ask({crowd:3}), 'well')
 assert.notEqual(ask({crowd:3,mate:true}),'well')
 assert.notEqual(ask({crowd:3,charge:WAYS.well.light-1}),'well')
 assert.equal(ask({can:()=>false}),null)
 assert.equal(ask({charge:0}),null)
 assert.equal(ask({foe:{...body(1,70),draw:{}}}),null)
 assert.equal(ask(), 'beam')
 assert.notEqual(ask({lane:false}),'beam')
 assert.equal(ask({lane:false,hasStone:()=>true}), 'stone')
 assert.equal(ask({lane:false,aloft:true}),null)
 assert.equal(ask({closing:-75,lane:false,hasStone:()=>false}), 'step')
 assert.equal(ask({d:11,foe:{...body(1,11),guard:.1}}),'hold')
 assert.equal(ask({d:11,near:1}),'push')
})
function ring({time=2,distance=70,who=-1,pilot='Breakwater',own=false,solid=()=>0,morph=null,extra={}}={}){
 const people=[{pilot,own,first:'beam',temper:{care:.6}},{pilot:'Guest'}]
 const f=[body(0,0),body(1,distance)]
 const s={phase:'fight',tick:100,time:2+100/120,f,events:[]}
 const known=(i,v)=>({...v,confirmed:i})
 const plans=readField(people,[{morph},{}],solid,4,{can:()=>true},known)
 const input={move:[.3,0,0],target:1,stroke:[[0,1,0],[1,0,.15]],...extra}
 const play=(at=s.tick)=>{
   s.tick=at;s.time=time+at/120
   const u=[input,Object.freeze({move:[0,0,0],target:0})]
   plans.act(s,u,who)
   return u[0]
 }
 const cut=(at,to=1)=>{
   s.tick=at;s.time=time+at/120;f[0].act={at:to}
   s.events=[{by:0,type:'swing'}]
   plans.note(s)
   f[0].act=null
 }
 return {s,f,input,play,cut}
}
test('human, guest, committed hand, pilot under tow and folding car keep their own inputs',()=>{
 for(const options of [{who:0},{own:true},{pilot:'Kestrel'},{pilot:'Deji'},{pilot:'Guest'},
     {morph:{form:'Jet',until:0}},{morph:{form:'Walker',until:120}},{solid:x=>x>19&&x<24},
     ...['throw','guard','act','grab','push','pull','power'].map(k=>({extra:{[k]:true}}))]){
   const r=ring(options);assert.equal(r.play(),r.input)
 }
 for(const patch of [{out:true},{heldBy:[1]},{step:{}},{hold:{}},{draw:{}},{act:{}},{down:.1},{guard:.2},{seam:{}},{within:0},{upFrozen:true}]){
   const r=ring();Object.assign(r.f[0],patch);assert.equal(r.play(),r.input)
 }
 const r=ring()
 r.f[1].side=0
 assert.equal(r.play(),r.input)
})
test('the field reader only presses buttons and cannot inspect a private line',()=>{
 const r=ring()
 Object.defineProperty(r.f[1],'charge',{get(){throw Error('private energy')}})
 Object.defineProperty(r.f[1],'target',{get(){throw Error('private target')}})
 const initial=r.f[0].x.slice()
 const u=r.play()
 assert.equal(u.power,'beam');assert.equal(u.stroke,null);assert.equal(u.confirmed,0)
 assert.deepEqual(r.f[0].x,initial);assert.equal(r.f[0].charge,17e6)
 assert.equal(r.play(101),r.input)
})
test('a break is a bounded steer after two related swings, cancellable on a new threat',()=>{
 const r=ring({distance:8})
 r.cut(30);r.cut(82)
 assert.equal(r.play(100).choice,'break')
 const turn=r.play(101)
 assert.equal(turn.boost,true);assert.equal(turn.stays,false)
 assert.ok(turn.move[0]<-.35&&Math.abs(turn.move[2])>.23&&Math.hypot(...turn.move)<=1)
 assert.equal(r.play(121).boost,true)
 assert.equal(r.play(122).boost,false)
 r.f[1].draw={}
 assert.notEqual(r.play(123).choice,'break')
 for(const [a,b]of [[81,82],[3,221],[10,60]]){
   const q=ring({distance:8});q.cut(a,a===10?2:1);q.cut(b)
   assert.notEqual(q.play(b+(a===81?2:19)).choice,'break')
 }
 const inside=ring({distance:8,solid:(x,y,z)=>x< -5})
 inside.cut(30);inside.cut(82);assert.notEqual(inside.play(100).choice,'break')
})

test('empty sky does not spend a hurl, free debris, cells and possessions matter',()=>{
 const solid=()=>0,empty=ring({extra:{power:'hurl'}})
 assert.equal(empty.play().power,null)
 const human=ring({who:0,extra:{power:'hurl'}})
 assert.equal(human.play().power,'hurl')
 const r=ring({extra:{power:'hurl'}}),f=r.f[0]
 const x=[0,12,0];r.s.loose={n:1,mode:[2],x}
 assert.equal(material(r.s,f,solid,2),false)
 assert.equal(material(r.s,f,(_x,y)=>y===3,2),true)
 r.s.loose.mode[0]=0
 assert.equal(r.play().power,'hurl')
 x[0]=85
 assert.equal(material(r.s,f,solid,2),false)
 x[0]=84.99
 assert.equal(material(r.s,f,solid,2),true)
 r.s.aloft=true
 assert.equal(material(r.s,f,()=>1,2),false)
})

test('a native opener never takes a button away from a guest or changes the hand',()=>{
 const actors=[{pilot:'Breakwater',first:'cut',temper:{care:.6}},{pilot:'Guest',first:'beam'}]
 const all={ways:()=>['cut','hold','beam','well'],knows:(i,k)=>k==='cut'?2:1,can:()=>true}
 const s={time:0}
 const opens=familiar(s,actors,all)
 assert.deepEqual(opens.ways(0),['cut'])
 assert.equal(opens.knows(0,'cut'),2)
 assert.equal(opens.knows(0,'well'),0)
 assert.equal(all.knows(0,'well'),1)
 assert.ok(opens.can(0,'well'))
 assert.deepEqual(opens.ways(1),all.ways(1))
 s.time=1.5
 assert.deepEqual(opens.ways(0),all.ways(0))
 assert.equal(opens.knows(0,'well'),1)
 const q=ring()
 q.s.time=.08;q.s.tick=10
 const u=[q.input,{}]
 const menus=readField(actors,[{},{}],()=>false,4,{can:()=>true},(i,v)=>v)
 menus.act(q.s,u,-1);assert.equal(u[0],q.input)
})

test('track the beam target throughout the draw, and release it if that duel ends',()=>{
 const r=ring({extra:{target:2}})
 const me=r.f[0];me.draw={at:1}
 const other=body(2,-45)
 r.s.f.push(other)
 const hand=r.play()
 assert.equal(hand.target,1);assert.equal(hand.choice,'sight')
 assert.equal(hand.power,null);assert.equal(hand.stroke,null)
 assert.equal(me.target,1)
 r.f[1].out=true
 assert.equal(r.play(),r.input)
 r.f[1].out=false;r.f[1].side=me.side
 assert.equal(r.play(),r.input)
 for(const options of [{who:0},{pilot:'Deji'},{own:true},{extra:{guard:true}},{extra:{throw:true}}]){
   const t=ring(options);t.f[0].draw={at:1};assert.equal(t.play(),t.input)
 }
})
test('recharge is a vulnerable action and uses no light unless the arena supplies it',()=>{
 const q=ring({distance:54,extra:{stroke:null}})
 q.f[0].charge=9e6
 const v=q.play()
 assert.equal(v.choice,'approach');assert.ok(v.gather)
 assert.equal(q.f[0].charge,9e6)
 for(const k of ['draw','act']){
   const a=ring({distance:54,extra:{stroke:null}})
   a.f[0].charge=9e6;a.f[1][k]={live:true}
   const dodge=a.play()
   assert.equal(!!dodge.gather,false)
   if(k==='draw')assert.equal(dodge.power,'step')
   else assert.equal(dodge,a.input)
 }
 const p=ring({distance:59,extra:{stroke:null}})
 p.f[0].charge=1e6
 const first=p.play()
 assert.ok(first.gather&&!first.boost&&!first.stroke)
 assert.equal(first.choice,'bank')
 assert.ok(Math.hypot(...first.move)<.5)
 p.f[0].charge=20e6
 assert.notEqual(p.play(101).choice,'bank')
})

test('let a close windup meet a raised blade, never inject a counterattack',()=>{
 const r=ring({distance:8})
 r.cut(82)
 r.f[1].act={kind:'strike',live:false}
 Object.defineProperty(r.f[1].act,'at',{get(){throw Error('private choice')}})
 assert.equal(r.play(100),r.input)
 const twice=ring({distance:8})
 twice.cut(10);twice.cut(82);twice.f[1].act={kind:'strike',live:false}
 assert.equal(twice.play(100).choice,'break')
 const far=ring({distance:23})
 far.cut(10);far.cut(82);far.f[1].act={kind:'strike',live:false}
 assert.equal(far.play(100).choice,'break')
 const q=ring({distance:8,extra:{stroke:null}})
 q.f[1].act={kind:'strike',live:false}
 assert.ok(!q.play().stroke)
})

test('an empty hurl cannot slip through the end of a guard',()=>{
 for(const pose of [{guard:.16},{act:{kind:'strike'}},{down:.003}]){
   const q=ring({extra:{power:'hurl',stroke:null}})
   Object.assign(q.f[0],pose)
   assert.equal(q.play().power,null)
   assert.equal(q.play().choice,'seek')
 }
})
test('circle while gathering, save an explosive exit for the cost of a heavy swing',()=>{
 const r=ring({distance:75})
 r.f[0].charge=9e6
 const u=r.play()
 assert.equal(u.choice,'bank')
 assert.equal(u.gather,true)
 assert.equal(u.stroke,null)
 const q=ring({distance:75,extra:{stroke:null}})
 q.f[0].charge=9e6
 const v=q.play()
 assert.equal(v.choice,'approach')
 assert.ok(v.move[0]>0&&v.move[0]<=q.input.move[0])
 assert.deepEqual(q.input.move,[.3,0,0])
})

test('enough space for the whole beam windup, but no third on a single read',()=>{
 assert.notEqual(ask({d:48,closing:123,charge:22e6}),'beam')
 assert.equal(ask({d:77,closing:123,charge:14e6}),'beam')
 const m={last:'beam',fresh:true,chain:2,first:'beam'}
 assert.notEqual(ask({m,d:120,closing:16,charge:22e6}),'beam')
 assert.equal(ask({m:{...m,fresh:false},d:120,closing:16}),'beam')
})
test('keep the pilot input when the rival is fast',()=>{
 const t=ring({distance:87,extra:{stroke:null}})
 t.f[0].charge=9e6
 t.f[1].v=[-120,0,0]
 assert.deepEqual(t.play().move,t.input.move)
})
test('a long pursuit can begin a visible charge during the first pass',()=>{
 const t=ring({time:0,distance:279,extra:{stroke:null,boost:true}})
 t.f[0].charge=18e6
 const q=t.play(75)
 assert.equal(q.choice,'approach')
 assert.ok(q.gather)
 assert.equal(q.stroke,null)
 assert.equal(t.f[0].charge,18e6)
 const v=ring({time:0,distance:279})
 assert.equal(v.play(75),v.input)
})

import {placeFor,coast} from './coast.mjs'
import {sight} from './read-draw.mjs'
test('field readers see the same wall as the arena from Motor Row and Civic Square',()=>{
 for(const town of ['breakwater','lantern','spark','bell']){
   const grid=coast(town),p=placeFor(8,323),q=placeFor(5,323)
   const {solid,cell}=terrain(grid,2)
   assert.equal(cell,grid.cell)
   const old=terrain({get:grid.get},2)
   assert.equal(old.cell,2)
   assert.ok(sight(p,q,old.solid,2))
   assert.equal(sight(p,q,solid,cell),false)
   assert.equal(sight(q,p,solid,cell),false)
   for(const t of [[-393,12,30],[24,3,-39],[33,1,-212],[-.001,63,-.001]]){
     const [x,y,z]=t.map(c=>Math.floor(c/cell))
     assert.equal(solid(...t),grid.get(x+grid.X/2,y,z+grid.Z/2))
   }
 }
 assert.throws(()=>terrain({district:true},2),RangeError)
})

test('spend a short gathering beat on a clean line only while the rival gives room',()=>{
 const r=ring({distance:66})
 r.f[0].charge=12e6
 const q=r.play()
 assert.equal(q.choice,'set')
 assert.ok(q.gather)
 assert.equal(q.stroke,null)
 assert.equal(r.f[0].charge,12e6)
 r.f[1].v=[-64,0,0]
 assert.notEqual(r.play(101).choice,'set')
 const a=ring({distance:66,solid:x=>x>=24&&x<32})
 a.f[0].charge=12e6
 assert.notEqual(a.play().choice,'set')
})

import {navigator as shifterRoute,outlet} from './outlet.mjs'
function quarry(closed=false){
 const grid={district:true,X:144,Z:144,cell:6,
   get(i,j,k){return +(closed?!(i===72&&j===1&&k===72):j===0||i===73&&j<=3)}}
 const f={side:1,guard:-1,x:[3,9,3],v:[0,0,0],heldBy:[],within:-1},o={side:2,x:[39,9,3]}
 const s={tick:10,grid},read=shifterRoute(1/120)
 return {s,f,o,drive(n=1){let q;while(n--){s.tick++;f.rub=s.tick;q=read(s,f,o)}return q}}
}
test('a driver can back off and take the air over a blocked turn without changing the body',()=>{
 const {f,o,drive}=quarry()
 assert.equal(drive(30),null)
 const q=drive(6)
 assert.deepEqual(q.axis,[0,1,0]);assert.ok(q.point[1]-f.x[1]>=24)
 assert.equal(q.into,false);assert.deepEqual(f.x,[3,9,3])
 o.x=[-39,9,3]
 assert.equal(drive(13),null)
 assert.equal(drive(60),null)
})
test('one car, one throttle, pinned by restored blocks on every face',()=>{
 const {s,f,o,drive}=quarry(true)
 const a=drive(41)
 assert.ok(a.into)
 assert.deepEqual(a.axis,[1,0,0])
 assert.ok(drive(249).into)
 assert.equal(drive(77),null)
 assert.equal(s.grid.get(73,1,72),1)
 assert.deepEqual(f.v,[0,0,0])
 assert.deepEqual(o.x,[39,9,3])
})
test('a hold, a step, guard, a knockout and an interrupted turn let go of the wheel',()=>{
 for(const change of [{down:1},{out:true},{step:{}},{guard:0},{guard:1},{draw:{}},{seam:{}},{hold:{}},{heldBy:[2]},{within:1},{act:{live:true}}]){
   const {f,drive}=quarry(true)
   assert.ok(drive(40).into)
   Object.assign(f,change)
   assert.equal(drive(),null)
 }
 const {s,drive}=quarry(true)
 assert.ok(drive(40))
 s.tick+=42
 assert.equal(drive(),null)
})

test('do not stand gathering if the gap will close before the beam leaves',()=>{
 const r=ring({distance:56})
 const p=r.f[0]
 p.charge=8e6
 r.f[1].v=[-34,0,0]
 assert.notEqual(r.play().choice,'set')
 const c=ring({distance:106})
 c.f[0].charge=8e6
 assert.equal(c.play().choice,'set')
})

test('a local breaks contact with cover while the player, guest and spotter hold their lines',()=>{
 for(const opts of [{},{who:0},{pilot:'Kestrel'},{own:true},{extra:{stays:true}}]){
   const r=ring({...opts,solid:x=>x>5&&x<15,distance:36})
   r.s.grid=quarry().s.grid
   r.f[0].x=[3,9,3];r.f[1].x=[39,9,3]
   let cmd
   for(let i=200;i<240;i++){r.f[0].rub=i;cmd=r.play(i)}
   if(!Object.keys(opts).length){
     assert.equal(cmd.choice,'climb');assert.equal(cmd.boost,false)
     assert.ok(cmd.move[1]>.3);assert.equal(cmd.stroke,null)
   }else assert.equal(cmd,r.input)
   assert.deepEqual(r.f[0].x,[3,9,3])
 }
})

test('cross the line while gathering, change shoulder if the street is closed',()=>{
 const caught=solid=>{
   const r=ring({distance:101,solid})
   r.f[0].charge=11e6;r.f[0].v=[0,0,-4]
   const q=r.play()
   assert.equal(q.choice,'set');assert.ok(Math.hypot(...q.move)<=.33)
   return q.move[2]
 }
 assert.ok(caught((x,y,z)=>z< -3)>0)
 assert.ok(caught(()=>0)<0)
 assert.equal(caught((x,y,z)=>Math.abs(z)>3),0)
})

test('read the glow without knowing energy, and leave room for a beam windup',()=>{
 const warm=({light=6e6,wall=false,guard=false,close=0}={})=>{
    const r=ring({distance:88,solid:x=>wall&&x>20&&x<26,extra:{guard}})
    Object.assign(r.f[1],{gather:true,v:[-close,0,0]})
    Object.defineProperty(r.f[1],'charge',{get(){throw Error('private energy')}})
    r.f[0].charge=light
    return r.play()
 }
 const a=warm()
 assert.equal(a.choice,'pace')
 assert.equal(a.gather,true);assert.equal(a.stroke,null)
 const b=warm({light:16e6})
 assert.equal(b.choice,'answer');assert.equal(b.power,'beam');assert.equal(b.gather,false)
 assert.notEqual(warm({wall:true}).choice,'pace')
 assert.notEqual(warm({guard:true}).choice,'pace')
 assert.notEqual(warm({close:100}).choice,'pace')
})

test('a spent pilot makes use of a quiet opening, but keeps moving when rushed',()=>{
 const r=ring({distance:110})
 r.f[1].gather=true
 r.f[0].charge=1e6
 assert.equal(r.play().choice,'pace')
 r.f[1].v=[-54,0,0]
 assert.notEqual(r.play(101).choice,'pace')
})

test('change a distant mark only for a visible, clear crossing in front',()=>{
 const run=({side=2,off=false,wall=false,ally=false,close=false,stays=false,draw=false}={})=>{
   const q=ring({distance:221,solid:()=>wall,extra:{stays}})
   q.f[1].draw=draw
   const rival={...body(2,off?-95:95),side}
   q.f.push(rival)
   if(ally||close)q.f.push({...body(3,close?12:71),side:ally?0:3})
   return q.play()
 }
 assert.equal(run().target,2)
 assert.equal(run().choice,'crossing')
 for(const v of [{side:0},{off:true},{wall:true},{ally:true},{close:true},{stays:true},{draw:true}])
   assert.notEqual(run(v).choice,'crossing')
})
