import assert from 'node:assert/strict'
import test from 'node:test'
import {makeChart} from './chart.mjs'
import {ports} from './ports.mjs'
import {signal} from './atlas.mjs'
import {manifest} from './keeps.mjs'

function room(){
 const s={seat:0,seed:405,time:8,planets:ports.map(p=>({name:p.name,gravity:p.gravity??1,heartAlive:p.slot<2,heartHp:1})),
   fighters:[{i:0,state:'up',planet:0,side:0,zone:'planet',name:'Fern',charge:2e7,carry:{metalKg:0,stoneKg:0},carryingBody:-1,kin:{canFly:true}}]}
 s.stats={day:{routes:{aim:[-1],haul:manifest(s.planets)}}}
 const base={},root={},actions=[],names=new Map()
 const add=(p,type,cls,name)=>{
   const n={type,cls,name,children:[],attrs:{},hidden:false}
   if(!names.has(cls))names.set(cls,n)
   if(p.children)p.children.push(n)
   p.lastChild=n
   return n
 }
 const button=(p,t,act,cls)=>Object.assign(add(p,'button',cls,t),{click:act})
 const chart=makeChart({base,root,add,button,show(n,on){n.hidden=!on},say(n,t){n.name=t},attr(n,k,v){n.attrs[k]=v},
   press(n,on){n.pressed=on},command(...args){actions.push(args)},open(){},close(){},hail(){actions.push(['call',chart.up])}})
 const find=key=>names.get(key)
 chart.paint(s);find('map-key').click()
 return {s,chart,find,actions}
}

test('a visitor reads the war from either side without ordering a launch',()=>{
 const {s,chart,find,actions}=room(),before=structuredClone(s)
 const toggle=find('map-view')
 assert.ok(toggle)
 const [yard,wells]=find('map-deck').children
 toggle.click()
 assert.ok(toggle.pressed)
 assert.match(find('map-lead').name,/Born on Spark City/)
 assert.equal(yard.disabled,true)
 assert.equal(wells.disabled,false)
 assert.match(wells.attrs['aria-label'],/Fly to Saffron Wells.*Spark 0.*Reach 0/)
 assert.deepEqual(s,before)
 assert.deepEqual(actions,[])
 s.seat=-1;chart.paint(s)
 assert.ok(wells.disabled)
 wells.click()
 assert.equal(chart.up,true)
 assert.deepEqual(actions,[])
 s.seat=0;s.fighters[0].side=1;chart.paint(s)
 assert.match(find('map-lead').name,/Born on Spark City.*With Lantern Reach/)
 wells.click()
 assert.equal(chart.up,false)
 assert.deepEqual(actions,[['course',3]])
})

test('a cargo handoff or a broken destination closes the window for a stale press',()=>{
 const {s,find,actions}=room()
 const [yard,target]=find('map-deck').children
 yard.click()
 const lot=s.stats.day.routes.haul.lots[1]
 lot.unit={where:'held',ids:[0]}
 target.click()
 lot.unit=null
 s.planets[3].broken=true
 target.click()
 assert.deepEqual(actions,[])
})

test('the flight deck and the moving map use the same name for Mothwake',()=>{
 const {find}=room()
 const labels=find('map-sky').children.map(n=>n.children.find(k=>k.type==='em')?.name)
 assert.deepEqual(labels,['Spark','Wells','Cinder','Mothwake','Reach'])
})

test('the carried pilot reads the lantern ride and cannot change course mid-rescue',()=>{
 const {s,chart,find,actions}=room()
 const seat=s.fighters[0]
 Object.assign(seat,{state:'carried',carriedBy:-3})
 s.stats.day.arks=[null,{state:'up',side:1,built:true,zone:'space',carryingBody:0,u:.7}]
 const before=structuredClone(s)
 find('map-view').click()
 assert.equal(find('map-cue').name,'Lantern ride to Lantern Reach')
 assert.match(find('map-lead').name,/Born on Spark City.*With Spark City/)
 const bottom=find('map-row map-bottom')
 assert.match(bottom.children[0].name,/after you recover/)
 const wells=find('map-deck').children[1]
 assert.equal(wells.disabled,true)
 wells.click()
 assert.deepEqual(actions,[])
 assert.deepEqual(s,before)
 Object.assign(seat,{state:'up',carriedBy:-1,planet:1,side:1})
 s.stats.day.arks[1].carryingBody=-1
 chart.paint(s)
 assert.match(find('map-lead').name,/Born on Spark City.*With Lantern Reach/)
 assert.equal(wells.disabled,false)
 assert.doesNotMatch(find('map-cue').name,/Lantern ride/)
})

test('the chart calls once from either map, closes first and ignores stale presses',()=>{
 for(const tactical of [false,true]){
   const {s,chart,find,actions}=room(),f=s.fighters[0],d=s.stats.day
   if(tactical)find('map-view').click()
   const b=find('map-hail'),hint=find('map-row map-bottom').children[0]
   assert.ok(b?.hidden)
   d.arks=[{built:true,side:0,target:-1,carryingBody:-1,charge:4.93e6,zone:'planet',planet:0}]
   d.routes.signals=[null,null]
   Object.assign(f,{planet:4,state:'down',downTime:3.99})
   chart.paint(s);assert.ok(b.hidden)
   f.downTime=4
   chart.paint(s);assert.equal(b.hidden,false)
   assert.match(hint.name,/Mothwake/)
   d.routes.signals[0]=0
   b.click()
   chart.paint(s);assert.ok(b.hidden)
   assert.match(hint.name,/4\.9.*16 MJ/)
   d.routes.signals[0]=null
   chart.paint(s)
   s.seat=-1;b.click()
   // A second pilot could also call. The old button belongs to the first.
   const other={...f,i:1,name:'Bramble'}
   s.fighters.push(other)
   s.seat=1
   assert.equal(signal(s,other),'Call')
   b.click()
   s.fighters.pop()
   s.seat=0;s.result={};b.click()
   s.result=null
   f.state='up';b.click()
   f.state='down';s.planets[4].broken=true;b.click()
   s.planets[4].broken=false
   assert.deepEqual(actions,[])
   assert.ok(chart.up)
   const before=structuredClone(s)
   b.click();b.click()
   assert.deepEqual(actions,[['call',false]])
   assert.deepEqual(s,before)
 }
})
