import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,STEP} from './law.mjs'
import {continueDay} from './book.mjs'
import {lift,roads} from './keeps.mjs'
import {goods,beacon,source,placement,soundLoad} from './parcels.mjs'
import {lights,replayPath} from './fireflies.mjs'
import {course,quickActions} from './helm.mjs'
import {weather,conditions,exposure,armour,spring,bellSpeed,windbreak} from './weather.mjs'
import {ports} from './ports.mjs'
import {groundHeightAt} from './spec.mjs'

const open=(seat=-1)=>createMatch({seed:405,sky:405,forever:true,atlas:true,seat})
function pictures(s,cam,phone){
 let vertices=0,boxes=0
 const point=p=>{assert.ok(p.length===3&&p.every(Number.isFinite));vertices++}
 const ink={curve(fn,n,w,c,power){assert.ok(n>1&&w>0&&power>=0);for(let j=0;j<=n;j++)point(fn(j/n))},
            line(a,b,w,c,power){point(a);point(b);assert.ok(w>0&&power>=0)},
            bead(at,r,c,power){point(at);assert.ok(r>0&&power>=0)}}
 const view={cube(...q){point(q.slice(0,3));assert.ok(Math.abs(Math.hypot(...q.slice(4,8))-1)<1e-6);boxes++}}
 lights(view,ink,s,cam,cam.eye,false,phone,{steel:1,glassWarm:2,glassEdge:3})
 return {vertices,boxes}
}
test('all five finds have silhouettes, a warning and a two-second physical hazard that guard can blunt',()=>{
 const {s}=open(0),f=s.fighters[0],a=goods(s)
 const marks=[]
 for(const [i,p] of s.planets.entries()){
   f.planet=i;f.localPos=source(p,groundHeightAt)
   s.time=0
   while(!weather(s,i)?.active||weather(s,i).power<.8)s.time+=.1
   const here=conditions(s,f,groundHeightAt)
   assert.equal(here.name,ports[i].danger)
   const trial=guard=>{
     f.fatigue=0;f.v.fill(0);f.guarding=guard
     let paid=0
     const pace=exposure(s,f,groundHeightAt,STEP,j=>paid+=j)
     return 1-pace+f.fatigue+Math.hypot(...f.v)+paid
   }
   assert.ok(trial(false)>trial(true)&&trial(true)>0)
   const cam={overview:false,inSpace:false,eye:[...p.top]}
   const near=pictures(s,cam,false),phone=pictures(s,cam,true)
   assert.ok(phone.vertices>10&&phone.boxes>=1&&phone.boxes<=4&&phone.vertices<near.vertices)
   marks.push(near.vertices+':'+near.boxes)
   const w=a.lots[i],j=i===0?1:0
   const at=s.fighters.find(m=>m.side===j)
   at.planet=j;at.localPos=[...s.planets[j].yardAt]
   const strength=()=>[beacon(s,j),-windbreak(s,j),-armour(s,at),spring(s,at),bellSpeed(s,j)][i]
   const old=strength()
   w.stock--;w.bank[j]++
   assert.ok(strength()>old)
   w.stock++;w.bank[j]--
 }
 assert.equal(new Set(marks).size,5)
})
test('a passenger cannot grab the controls. A volunteer is directed to the actual find and back',()=>{
 const m=open(0),s=m.s,f=s.fighters[0],a=goods(s)
 m.step({course:3})
 const q=course(s,f)
 assert.equal(q.pack,'Call crew')
 const before=f.charge
 f.charge=35.1e6
 m.step({course:4})
 const bound=course(s,f)
 assert.equal(bound.act,'launch')
 assert.match(bound.tip,/4 hands/)
 assert.doesNotMatch(bound.tip,/Gather/)
 m.step({course:3})
 f.charge=before
 assert.ok(quickActions(s,f,q).includes('venture'))
 m.step({cargo:'take'})
 assert.equal(a.teams[0].ids[0],0)
 assert.equal(a.teams[0].origin,3)
 assert.equal(course(s,f).pack,'Leave crew')
 m.step();m.step({cargo:'take'})
 assert.equal(a.teams.length,0)
 const p=s.planets[3]
 f.planet=3;f.localPos=source(p,groundHeightAt)
 m.step()
 const here=course(s,f)
 assert.equal(here.pack,'Lift')
 assert.ok(here.d<2&&here.at)
 m.step({cargo:'take'})
 const loaded=course(s,f),actions=quickActions(s,f,loaded)
 assert.equal(loaded.pack,'Drop')
 assert.ok(actions.includes('hurl')&&!actions.includes('strike'))
 assert.equal(placement(s,a.lots[3],groundHeightAt).carrier,f)
 assert.throws(()=>m.step({cargo:'copy'}),/cargo/)
})
test('crossings become findable through measured paths. Reload keeps the same cargo, crew and light',()=>{
 const m=open(),s=m.s,a=goods(s)
 let carried=0,mapped=0,loaded=0
 for(let j=0;j<215*120;j++){
   m.step()
   if(j%120!==0)continue
   assert.ok(soundLoad(s))
   const flight=a.lots.find(w=>w.unit?.ids&&w.unit.ids.length>1&&s.fighters[w.unit.ids[0]].zone==='space')
   if(flight&&!carried){
     carried=flight.unit.ids.length
     assert.equal(carried,lift(flight,6))
     const view={overview:true,eye:[0,6500,-3500]}
     assert.ok(pictures(s,view,false).vertices>0)
   }
   const lit=roads(a,s.time)
   if(!mapped&&lit.length){
     const t=lit[0],zero=[0,0,0]
     const route=replayPath(s,t,zero,false)
     for(let n=0;n<t.path.length;n++){
       const truth=s.arch.sample(...t.path[n])
       const at=route(n/(t.path.length-1))
       assert.ok(at.every((x,k)=>Math.abs(x-truth[k])<1e-6))
     }
     const view={overview:true,eye:[0,6500,-3500]}
     assert.ok(pictures(s,view,false).vertices>pictures(s,view,true).vertices)
     mapped++
   }
   if(!loaded&&lit.length&&flight){
     const saved=m.book.save()
     const other=continueDay(createMatch,saved,405)
     assert.equal(other.book.save()===saved,true)
     for(let k=0;k<60;k++){m.step();other.step()}
     assert.equal(m.stateHash(),other.stateHash())
     assert.equal(other.book.save()===m.book.save(),true)
     loaded++
   }
 }
 assert.ok(carried>=2&&mapped&&loaded,[carried,mapped,loaded].join(','))
})

test('choosing Home at a sleeping heart keeps the launch control on the glass',()=>{
 const m=open(0),s=m.s,f=s.fighters[0]
 const p=s.planets[4]
 f.planet=4;f.localPos=source(p,groundHeightAt)
 s.stats.day.routes.aim[f.i]=f.side
 for(const [charge,key] of [[21.3,'gather'],[34.3,'launch']]){
    f.charge=charge*1e6
    const q=course(s,f)
    assert.equal(q.act,key)
    assert.equal(q.title,'Home to '+ports[f.side].name)
    assert.ok(quickActions(s,f,q).includes('launch'))
 }
 s.stats.day.routes.aim[f.i]=-1
 assert.equal(course(s,f).pack,'Lift')
})
