// A hand that reaches you holds you: every size, every distance, from the ground and in the air.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,FULL} from './arena.mjs'
import {worlds} from './voyage.mjs'
const N=[0,0,0]
export function grab({gap,h=0,fly=false,them=N,boost=false,me=1,you=1}){
  const a=arena({seed:5,minds:[false,false],city:'wall',tempo:true,sizes:true,endless:{worlds},climb:{home:0,worlds},pours:true,whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,seas:true,wakes:true}),[f,o]=a.s.f
  a.s.climb.atoms=[40,40];a.s.climb.wings[0]=a.s.climb.wings[1]=true;f.charge=FULL
  const size=()=>{if(me!==1){f.bulk.at=me;f.bulk.want=200}if(you!==1){o.bulk.at=you;o.bulk.want=200}}
  const put=()=>{if(fly)f.x=[-40,400,0];o.x=[f.x[0]+gap+(me+you-2)*.9,f.x[1]+h,f.x[2]];for(const b of fly?[f,o]:[o]){b.v=[...N];b.p=[...N]}}
  for(let t=0;t<120;t++){size();if(fly&&t>90)put();a.step([{move:fly&&t>100?[0,1,0]:N},{move:fly&&t>100?[0,1,0]:N}])}
  const said=[];let held=0,at=null
  for(let t=0;t<240;t++){size();if(t<2)put();const d=o.x.map((v,k)=>v-f.x[k]),l=Math.hypot(...d),u=d.map(v=>v/l)
    a.step([{move:N,along:u,gaze:u,grab:t>=2&&t<230},{move:them,boost}])
    for(const e of a.s.events)if(e.by===0&&/slip|miss/.test(e.type)&&t<229)said.push(e.type+':'+(e.why??''))
    if(f.hold?.to===1){at??=t;held++}}
  return {held:held/120,at:at===null?null:at/120,said}
}
const holds=(q,name)=>{const r=grab(q);assert.ok(r.held>=1,`${name}: held ${r.held.toFixed(2)} s, ${r.said.join(' ')||'nothing said'}`);assert.equal(r.said.length,0,`${name}: ${r.said.join(' ')}`)}
test('standing on the ground, a hand carries you to them at 15, 30, 60 and 110 m',()=>{for(const gap of [15,30,60,110])holds({gap},`${gap} m`)})
test('someone hovering over you is reached too',()=>holds({gap:15,h:20},'20 m up'))
test('someone flying off or crossing is held, not torn',()=>{for(const them of [[1,0,0],[0,0,1]])for(const gap of [20,60])holds({gap,them},`${them} ${gap} m`)})
test('someone boosting away is caught',()=>{for(const gap of [20,60])holds({gap,them:[2,0,0],boost:true},`${gap} m`)})
test('a giant holds what it catches, in the air, near and far',()=>{for(const me of [4,9])for(const gap of [20,60])holds({gap,me,fly:true},`size ${me} ${gap} m`)})
test('a giant is held as well',()=>holds({gap:40,you:9,fly:true},'size 9'))
