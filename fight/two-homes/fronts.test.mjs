import test from 'node:test'
import assert from 'node:assert/strict'
import {ports} from './ports.mjs'
import {manifest,trace} from './keeps.mjs'
import {path_glow} from './watch-share.mjs'
import {homeSide} from './accord.mjs'
import {fronts,portray,stationX,standing,whereNext} from './fronts.mjs'

const sky=()=>{
 const planets=ports.map(p=>({name:p.name,heartAlive:p.slot<2,heartHp:1}))
 const fighters=Array.from({length:30},(_,i)=>({i,side:homeSide(i),state:'up',planet:homeSide(i),zone:'planet',u:homeSide(i)}))
 return {seat:0,planets,fighters,time:12,stats:{day:{routes:{haul:manifest(planets)}}}}
}
const set=(s,i,o)=>Object.assign(s.fighters[i],o)

test('a rescue at the Wells. The pilot who changed sides still sees both homes',()=>{
 const s=sky()
 set(s,0,{side:1,planet:3})
 set(s,3,{planet:3})
 set(s,18,{planet:3,state:'down'})
 set(s,19,{planet:3,state:'carried',carriedBy:0})
 set(s,8,{state:'aboard',planet:3})
 const then=structuredClone(s),v=fronts(s)
 assert.deepEqual(v.worlds[3].up,[1,1])
 assert.deepEqual(v.worlds[3].down,[0,1])
 assert.deepEqual(v.worlds[0].up,[12,0])
 assert.deepEqual(v.worlds[1].up,[0,13])
 assert.equal(v.birth,0)
 assert.equal(v.crew,1)
 assert.match(standing(v,3),/Both crews/)
 assert.match(whereNext(v),/Saffron Wells.*1.*lift/i)
 assert.deepEqual(then,s)
 s.seat=-1
 assert.equal(fronts(s).crew,-1)
 assert.equal(fronts(s).birth,-1)
})

test('a pilot in the sky is never also counted at the landing. No passengers in the standing count',()=>{
 const s=sky()
 for(const side of [0,1])for(const state of ['up','down','aboard','carried'])for(const zone of ['space','planet']){
   set(s,0,{state,zone,side,planet:4,u:.57,spaceLat:0})
   const v=fronts(s),w=v.worlds[4]
   assert.equal(w.up[side],Number(zone==='planet'&&state==='up'))
   assert.equal(w.down[side],Number(zone==='planet'&&state==='down'))
   assert.equal(v.flights.length,Number(zone==='space'&&state==='up'))
   assert.equal(v.worlds.reduce((n,w)=>n+w.up[0]+w.up[1],0),29+w.up[side])
 }
})

test('four shoulders move one sleeping heart. One beacon follows the load, then it belongs to the shore',()=>{
 const s=sky(),m=s.stats.day.routes.haul,lot=m.lots[4]
 for(const id of [0,1,2,8])set(s,id,{zone:'space',planet:-1,u:.33,spaceLat:4,spaceAlt:8})
 lot.stock--
 lot.unit={where:'held',ids:[0,1,2,8],home:0}
 const v=fronts(s)
 assert.equal(v.flights.length,4)
 assert.equal(v.flights.filter(f=>f.load===4).length,1)
 assert.match(whereNext(v),/Sleeping heart.*Spark City/i)
 lot.unit=null
 lot.bank[0]++
 assert.equal(fronts(s).flights.some(f=>f.load>=0),false)
 assert.doesNotMatch(whereNext(fronts(s)),/Sleeping heart/i)
})

test('a recorded trail uses every age of the same light table. Seeking backward recovers the same picture',()=>{
 const s=sky(),m=s.stats.day.routes.haul
 const points=[[.60,-3,4],[.44,-2,5],[.1,-1,6],[0,0,0]]
 m.lots[4].bank[0]++
 m.lots[4].stock--
 trace(m,4,0,points,s.time)
 const first=fronts(s)
 assert.equal(first.paths.length,1)
 for(let age=0;age<=255;age++){
   s.time=12+age
   const frame=fronts(s)
   assert.equal(frame.paths[0]?.glow??0,path_glow(76,age))
   if(age>=180)assert.equal(frame.paths.length,0)
 }
 s.time=12
 assert.deepEqual(fronts(s),first)
 assert.deepEqual(m.traces[0].path,points)
})

test('chart positions follow real station order, with room for the three close landings',()=>{
 const order=ports.map(p=>p.u).sort((a,b)=>a-b)
 assert.deepEqual(order.map(u=>stationX(u,order)),[0,.25,.5,.75,1])
 let last=-1
 for(let k=0;k<=1024;k++){
   const x=stationX(k/1024,order)
   assert.ok(x>last&&x>=0&&x<=1)
   last=x
 }
})

test('a world can be contested without inventing a winner',()=>{
 const s=sky()
 assert.equal(standing(fronts(s),3),'No pilots up')
 set(s,0,{planet:1})
 assert.match(standing(fronts(s),1),/Both crews/)
 set(s,0,{planet:3})
 assert.match(standing(fronts(s),3),/Spark/)
 set(s,0,{planet:0})
 s.planets[0].heartAlive=false
 assert.match(standing(fronts(s),0),/Heart dark/)
 s.planets[1].broken=true
 assert.match(standing(fronts(s),1),/Broken/)
})
test('lost cargo follows its own position. An occupied ship is one hull, even with several passengers',()=>{
 const s=sky(),lot=s.stats.day.routes.haul.lots[2]
 lot.unit={where:'drift',sail:[.315,12,26]}
 s.ships=[{id:3,built:true,zone:'space',side:0,u:.7},{id:4,built:true,zone:'space',side:0,u:.3,destroyed:true}]
 for(const id of [0,3,8])set(s,id,{state:'aboard',zone:'space',shipId:3})
 const v=fronts(s)
 assert.deepEqual(v.adrift,[{load:2,u:.315,lat:12,alt:26}])
 assert.equal(v.ships.length,1)
 assert.ok(v.ships[0].mine)
 assert.equal(v.shore,-1)
 assert.equal(v.flights.length,0)
 assert.match(whereNext(v),/Cold metal adrift/)
})

test('same sky, different screen widths. Rewinding restores the drawing with all five shores',()=>{
 const s=sky(),a=s.stats.day.routes.haul
 a.lots[3].stock--;a.lots[3].bank[1]++
 trace(a,3,1,[[.3984375,0,0],[.63,-18,5],[1,1,1]],10)
 set(s,0,{zone:'space',u:.72,spaceLat:-35,spaceAlt:14})
 set(s,4,{state:'down',planet:3})
 set(s,19,{planet:3})
 s.ships=[{id:1,built:true,zone:'space',side:1,u:.18}]
 a.lots[4].unit={where:'drift',sail:[.49,-11,24]}
 function draw(width){
   const marks=[]
   const ctx=new Proxy({},{
     get:(_,p)=>(...args)=>{
       for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n))
       marks.push([p,...args])
       if(p==='createRadialGradient')return {addColorStop:(...v)=>marks.push(['stop',...v])}
     },
     set:(_,p,v)=>{marks.push([p,typeof v==='object'?'gradient':v]);return true}
   })
   portray(ctx,fronts(s),width,width>400?126:112)
   assert.equal(marks.filter(l=>l[0]==='save').length,marks.filter(l=>l[0]==='restore').length)
   assert.deepEqual(marks.filter(l=>l[0]==='fillText').map(l=>l[1]),['Spark','Reach','Cinder','Wells','Mothwake'])
   return marks
 }
 for(const width of [277,342,419]){
   const first=draw(width)
   s.time+=190
   assert.notDeepEqual(draw(width),first)
   s.time-=190
   assert.deepEqual(draw(width),first)
 }
})
test('a ground marker follows the pilot and disappears in flight, on board and for a spectator',()=>{
 const s=sky()
 set(s,0,{zone:'planet',state:'up',planet:4});assert.equal(fronts(s).shore,4)
 set(s,0,{state:'down',planet:2});assert.equal(fronts(s).shore,2)
 set(s,0,{zone:'space',state:'up'});assert.equal(fronts(s).shore,-1)
 s.seat=-1;assert.equal(fronts(s).shore,-1)
})

test('the same mark follows a rescuer without giving the passenger a second body',()=>{
 const s=sky()
 set(s,0,{state:'carried',carriedBy:5,planet:4})
 set(s,5,{name:'Gale',carryingBody:0,planet:3})
 const before=structuredClone(s),onLand=fronts(s)
 assert.deepEqual(s,before)
 assert.equal(onLand.shore,3)
 assert.equal(onLand.worlds[3].up[0]+onLand.worlds[3].up[1],1)
 assert.equal(onLand.worlds[4].up[0]+onLand.worlds[4].up[1],0)
 assert.match(whereNext(onLand),/Gale.*carrying you/i)
 set(s,5,{zone:'space',planet:-1,u:.26})
 const v=fronts(s)
 assert.equal(v.shore,-1)
 assert.deepEqual(v.flights.filter(a=>a.mine).map(a=>a.i),[5])
 assert.equal(v.flights.length,1)
 set(s,5,{carryingBody:-1})
 assert.ok(!fronts(s).flights.some(f=>f.mine))
 assert.doesNotMatch(whereNext(fronts(s)),/carrying you/i)
 set(s,0,{carriedBy:-1,state:'down',planet:4})
 assert.equal(fronts(s).shore,4)
})

test('a rival lantern carries the same mark through space until the guest actually changes crews',()=>{
 const s=sky(),ark={side:1,state:'up',built:true,carryingBody:0,zone:'space',u:.65,spaceLat:0,spaceAlt:0}
 s.stats.day.arks=[null,ark]
 set(s,0,{state:'carried',carriedBy:-3,planet:2})
 const a=fronts(s)
 assert.equal(a.crew,0);assert.equal(a.birth,0)
 assert.equal(a.shore,-1);assert.equal(a.flights.length+a.ships.length,0)
 assert.deepEqual(a.beacon,{u:.65,lat:0,alt:0,side:1})
 assert.match(whereNext(a),/lantern.*Lantern Reach/i)
 ark.u=.84
 assert.equal(a.beacon.u,.65)
 assert.equal(fronts(s).beacon.u,.84)
 ark.zone='planet';ark.planet=1
 assert.equal(fronts(s).shore,1)
 assert.equal(fronts(s).beacon,null)
 ark.carryingBody=-1
 set(s,0,{state:'up',planet:1,side:1,carriedBy:-1})
 const changed=fronts(s)
 assert.equal(changed.birth,0);assert.equal(changed.crew,1);assert.equal(changed.shore,1)
 assert.doesNotMatch(whereNext(changed),/lantern/i)
 s.seat=-1
 assert.equal(fronts(s).shore,-1);assert.equal(fronts(s).beacon,null)
})

test('a fallen pilot between worlds can still find their own signal without adding a flight',()=>{
 const s=sky()
 set(s,0,{state:'down',zone:'space',u:.44,spaceLat:3,spaceAlt:6})
 const v=fronts(s)
 assert.deepEqual(v.beacon,{u:.44,lat:3,alt:6,side:0,down:true})
 assert.equal(v.flights.length+v.ships.length,0)
 assert.equal(v.shore,-1);assert.match(whereNext(v),/down between worlds/i)
 s.seat=-1
 assert.equal(fronts(s).beacon,null)
})

test('each hand in the thirty follows one real ride and never a stale one',()=>{
 const s=sky()
 let checked=0
 for(let i=0;i<30;i++){
   const p=s.fighters[i],save={...p}
   s.seat=i
   for(let j=0;j<30;j++){
     if(i===j)continue
     const host=s.fighters[j],old={...host}
     set(s,i,{state:'carried',carriedBy:j})
     set(s,j,{state:'up',carryingBody:i,zone:'space',u:.55,planet:-1})
     const v=fronts(s)
     assert.equal(v.shore,-1)
     assert.deepEqual(v.flights.map(f=>[f.i,f.mine]),[[j,true]])
     assert.equal(v.beacon,null)
     assert.equal(v.worlds.reduce((n,w)=>n+w.up[0]+w.up[1],0),28)
     host.carryingBody=-1
     assert.ok(!fronts(s).flights[0].mine)
     checked+=2
     s.fighters[j]=old
   }
   s.fighters[i]=save
 }
 assert.equal(checked,1740)
})

test('the rescue symbol really draws, stays inside a phone map and can be rewound',()=>{
 const s=sky()
 set(s,0,{state:'down',zone:'space',u:.44,spaceLat:3,spaceAlt:6})
 const v=fronts(s)
 const draw=(a,w)=>{
   const rings=[],h=112
   const ctx=new Proxy({},{
     get:(_,k)=>(...p)=>{
       if(k==='arc'&&p[2]===7)rings.push(p.slice(0,3))
       if(k==='createRadialGradient')return {addColorStop(){}}
     },set:()=>true
   })
   portray(ctx,a,w,h)
   return rings
 }
 for(const w of [277,342,419]){
   const base=draw({...v,beacon:null},w),marks=draw(v,w)
   assert.equal(marks.length,base.length+1)
   const [x,y,r]=marks.at(-1)
   assert.ok(x>=r&&x<=w-r&&y>=r&&y<=112-r)
   set(s,0,{u:.71})
   assert.notDeepEqual(draw(fronts(s),w),marks)
   assert.deepEqual(draw(v,w),marks)
 }
})

test('the outbound star follows only the dispatched light and never adds a fighter',()=>{
 const s=sky(),d=s.stats.day
 const lamp={side:0,built:true,state:'up',zone:'planet',planet:0,charge:15999999,carryingBody:-1,target:-1}
 d.arks=[lamp,null];d.routes.signals=[null,null]
 set(s,0,{state:'down',planet:4,downTime:6})
 const call=fronts(s)
 assert.equal(call.rescue?.state,'Call')
 assert.match(whereNext(call),/Mothwake/)
 d.routes.signals[0]=0
 assert.match(whereNext(fronts(s)),/15\.9.*16 MJ/)
 lamp.charge=16e6
 assert.match(whereNext(fronts(s)),/queued/i)
 lamp.carryingBody=4;lamp.target=4
 assert.match(whereNext(fronts(s)),/passenger/i)
 lamp.carryingBody=-1;lamp.target=0
 d.routes.signals[0]=null
 assert.equal(fronts(s).rescue.star,null)
 Object.assign(lamp,{zone:'space',u:.32,spaceLat:15,spaceAlt:24})
 const before=structuredClone(s),v=fronts(s)
 assert.deepEqual(s,before)
 assert.equal(v.rescue.state,'Coming')
 assert.match(whereNext(v),/Mothwake/)
 assert.deepEqual(v.rescue.star,{u:.32,lat:15,alt:24})
 assert.equal(v.shore,4)
 assert.equal(v.flights.length+v.ships.length,0)
 const draw=(v,w)=>{
   const marks=[]
   const ctx=new Proxy({},{
     get:(_,k)=>(...p)=>{
       if(k==='arc'&&p[2]===2.3)marks.push(p.slice(0,3))
       if(k==='createRadialGradient')return {addColorStop(){}}
     },set:()=>true
   })
   portray(ctx,v,w,112)
   return marks
 }
 for(const w of [277,342,419]){
   lamp.u=.32
   const a=draw(v,w)
   assert.equal(a.length,1)
   const [[x,y]]=a
   assert.ok(x>=8&&x<=w-8&&y>=8&&y<=104)
   const t=stationX(lamp.u)
   assert.ok(Math.abs(x-w*(.094+.812*t))<1e-8)
   assert.ok(Math.abs(y-(112*(.55-.24*Math.sin(Math.PI*t))-.24*15-.26*24))<1e-8)
   lamp.u=.62
   assert.notDeepEqual(draw(fronts(s),w),a)
   assert.deepEqual(draw(v,w),a)
 }
 s.seat=1;assert.equal(fronts(s).rescue,null)
 s.seat=-1;assert.equal(fronts(s).rescue,null)
 s.seat=0;lamp.target=4
 assert.equal(fronts(s).rescue.star,null)
 lamp.target=0;lamp.carryingBody=0
 set(s,0,{state:'carried',carriedBy:-2})
 assert.equal(fronts(s).rescue,null)
 assert.equal(fronts(s).beacon.u,lamp.u)
})
