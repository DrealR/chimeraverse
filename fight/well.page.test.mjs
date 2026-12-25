// What a well looks like: the page's side reads the fight, never writes to it, and says the same as the law.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeWellShow,fallOf,lensOf} from './well.page.mjs'
import {WELL,softOf,ringOf,darkOf,weightOf,gAt} from './well.law.mjs'
const len=a=>Math.hypot(...a),sub=(a,b)=>a.map((v,k)=>v-b[k]),near=(a,b,e,m='')=>assert.ok(Math.abs(a-b)<=e,`${m} ${a} and not ${b}`)
const deep=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)&&!ArrayBuffer.isView(o)){Object.freeze(o);Object.values(o).forEach(deep)}return o}
const fight=(more={})=>({time:1,wells:[],slabs:[],things:[],loose:{n:0,x:[],v:[]},f:[{i:0,x:[0,50,0],v:[0,0,0],star:null},{i:1,x:[0,50,-60],v:[0,0,0],star:null}],...more})
const star=(m=2,at=[0,50,-50],age=1)=>({J:m*11e6,m,far:50,dir:[0,0,-1],at,age,on:-1}),dice=()=>{let k=1;return()=>(k=k*16807%2147483647)/2147483647}
const pen=()=>{const list=[];return {list,glow:(a,b,w,kind,...c)=>{for(const v of [...a,...b,w,kind,...c])assert.ok(Number.isFinite(v),'not a number');assert.ok(w>0);list.push({a:[...a],b:[...b],w,kind,c})}}}
test('where you look is a direction from your own chest, and it leads to the middle of the picture',()=>{
  const g=makeWellShow({});assert.equal(g.gaze({x:[0,50,0]}),undefined,'nobody has looked yet')
  const eye=[3,53,8],f=[0,0,-1];g.look(eye,f);for(const far of [15,60,140]){const me={x:[0,50,0],star:{far}},d=g.gaze(me),at=me.x.map((v,k)=>v+d[k]*far);near(len(d),1,1e-9);near(at[0],3,1e-6);near(at[1],53,1e-6)}
  assert.deepEqual(g.gaze({x:[0,50,0]},[0,1,0]),[0,1,0],'the dot in the picture comes first')
})
test('nothing hangs in the air while no hand holds it: a body full of light bends nothing',()=>{
  const s=deep(fight());s.f[0].x;const g=makeWellShow({}),p=pen();assert.deepEqual(g.lenses(s,[0,50,20]),[]);g.draw(p,{s,eye:[0,50,20],me:0,dt:1/60});assert.equal(p.list.length,0)
})
test('held, a ring stands where it will be, as wide as the law makes it, and it grows with the light in it',()=>{
  const wide=m=>{const s=fight();s.f[0].star=star(m);const g=makeWellShow({}),p=pen();deep(s);g.draw(p,{s,eye:[0,50,40],me:0,time:2,dt:1/60});const R=softOf(m),ring=p.list.filter(q=>q.kind===9&&Math.abs(len(sub(q.a,[0,50,-50]))-R)<1e-6&&Math.abs(q.a[2]+50)<1e-6);assert.ok(ring.length>30,'no ring '+ring.length);return R};assert.ok(wide(3.6)>wide(1)*1.5)
})
test('the threads show where they will fall: from where they are, toward it, and not through it',()=>{
  const w={at:[0,50,-50],m:2,born:-9,life:99},path=fallOf(w,[0,50,-90],[0,0,0],.9);assert.deepEqual(path[0],[0,50,-90]);let was=40;for(const p of path){const l=len(sub(p,w.at));assert.ok(l<=was+1e-9);was=l}assert.ok(was<25,'fell to '+was)
  const side=fallOf(w,[0,50,-90],[90,0,0],.9);assert.ok(Math.min(...side.map(p=>len(sub(p,w.at))))>14,'one who flies sideways goes round it and never into the middle');assert.ok(Math.max(...side.map(p=>p[0]))>20)
})
test('the lens is the law: its ring is Einstein\'s, its dark is what light cannot leave, and far away the dark is a smaller part of it',()=>{
  for(const [m,D] of [[1,60],[3.6,60],[2,150]]){const q=lensOf(m,D);near(q.size,ringOf(m,D),1e-9);near(q.dark*q.size,darkOf(m),darkOf(m)*.02+.02*q.size)}assert.ok(lensOf(2,150).dark<lensOf(2,40).dark)
})
test('the town leans while it is open and stands again when it is over',()=>{
  const g=makeWellShow({}),at=t=>g.lenses(fight({time:t,wells:[{at:[0,50,-50],born:0,life:2.6,m:2,by:0}]}),[0,50,20])[0];near(at(1.3).lean,2,1e-9);assert.ok(at(.02).lean<.1&&at(2.59).lean<.1);assert.ok(makeWellShow({calm:true}).lenses(fight({time:1.3,wells:[{at:[0,50,-50],born:0,life:2.6,m:2,by:0}]}),[0,50,20])[0].lean<=1)
})
test('smoke and sparks fall toward it as fast as everything else',()=>{
  const g=makeWellShow({}),list=[{x:[0,50,-80],v:[0,0,0]},{x:[40,50,-50],v:[0,0,0]}],w={at:[0,50,-50],born:0,life:2.6,m:2};g.pulls(list,[w],1.3,.01);near(list[0].v[2],gAt(2,30)*.01,1e-6);assert.ok(list[1].v[0]<0);const still=[{x:[0,50,-80],v:[0,0,0]}];g.pulls(still,[],1.3,.01);assert.deepEqual(still[0].v,[0,0,0])
})
test('what goes round it is drawn by the same law, there is never too much of it, and the calm one has less and shakes nobody',()=>{
  const run=o=>{let shook=0,rumble=0;const g=makeWellShow({r:dice(),feel:v=>{assert.ok(v<=.42);shook++},hear:e=>{assert.equal(e.type,'well-pull');rumble++},...o}),w={at:[0,50,-30],born:0,life:2.6*1.4,m:2.6,by:0,axis:[0,1,0]};let most=0,glows=0
    for(let i=0;i<150;i++){const s=fight({time:i/60,wells:[w]});const p=pen();g.draw(p,{s,eye:[0,55,20],me:0,time:i/60,dt:1/60});most=Math.max(most,g.motes.length);glows=Math.max(glows,p.list.length);for(const m of g.motes)if(m.age>.1)assert.ok(len(sub(m.x,w.at))<softOf(w.m)*6,'a mote flew off')}return {most,glows,shook,rumble}}
  const full=run({}),small=run({phone:true}),calm=run({calm:true});assert.ok(full.most>60&&full.most<=190,'motes '+full.most);assert.ok(small.most<=90);assert.ok(calm.most<full.most/2);assert.ok(full.glows<460,'glows '+full.glows);assert.ok(full.shook>60&&full.rumble>5);assert.equal(calm.shook+calm.rumble,0)
})
test('it says how it is done the first times, and then no more',()=>{
  const told=[],g=makeWellShow({say:t=>told.push(t)});for(let i=0;i<6;i++){g.hears({type:'well-held',by:0},0);g.hears({type:'well-held',by:1},0)}assert.equal(told.length,3);assert.match(told[0],/Let go/)
})
