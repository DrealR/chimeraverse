import test from 'node:test'
import assert from 'node:assert/strict'
import {makeRide,next,VIEWS,NAMES,SET,ROLL,SMEAR,PLAIN} from './ride.mjs'
import {lens,opening,turn} from './voyage.mjs'
const {hypot,sin,cos,abs,max,PI}=Math,DT=1/60
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
// Where somebody is in the picture: -1 to 1 across and up, and how far in front.
const seen=(s,p,aspect=16/9)=>{const q=lens(s),u=cross(q.r,q.f),d=sub(p,q.eye),z=dot(d,q.f),{tx,ty}=opening(s.wide,aspect);return {x:dot(d,q.r)/(z*tx),y:dot(d,u)/(z*ty),z}}
const fine=s=>[...s.x,s.yaw,s.tilt,s.lean,s.dist,s.wide].every(Number.isFinite)
const run=(kind,at,foe,secs,opt={},ride=makeRide(opt))=>{const out=[];for(let i=0;i<secs*60;i++){const t=i*DT,x=at(t),x1=at(t+1e-3),v=sub(x1,x).map(d=>d/1e-3);out.push({t,x,r:foe(t),s:ride.step(kind,{x,v},{x:foe(t)},DT,opt)})}return out}
const still=()=>[0,40,0],ahead=()=>[0,42,-60]

test('one button goes round the three places and comes home',()=>{
  assert.deepEqual([...VIEWS],['shoulder','runner','wide']);let v='wide';for(const w of ['shoulder','runner','wide'])assert.equal(v=next(v),w);assert.equal(next('nowhere'),'shoulder')
  for(const v of VIEWS)assert.match(NAMES[v],/^Camera: /)
})
test('it stands at the shoulder, close behind, and both of them are in the picture',()=>{
  for(const kind of ['shoulder','runner'])for(const aspect of [16/9,390/844]){const {x,r,s}=run(kind,still,ahead,3,{aspect}).at(-1),h=seen(s,x,aspect),f=seen(s,r,aspect),q=lens(s)
    assert.ok(hypot(...sub(q.eye,x))<SET[kind].back*1.35,kind);assert.ok(h.z>2);for(const p of [h,f])assert.ok(p.z>0&&abs(p.x)<.95&&abs(p.y)<.95,`${kind} ${aspect} ${JSON.stringify(p)}`)}
})
test('a fighter who goes fast is never lost, and the camera goes with them',()=>{
  const at=t=>[90*t,40+12*sin(t*2),30*sin(t*1.3)],foe=t=>[90*t+55*cos(t*.7),44,30*sin(t*1.3)+55*sin(t*.7)]
  for(const kind of ['shoulder','runner'])for(const o of run(kind,at,foe,8)){const h=seen(o.s,o.x),q=lens(o.s);assert.ok(fine(o.s));assert.ok(h.z>1.5&&abs(h.x)<1&&abs(h.y)<1,`${kind} ${o.t.toFixed(2)} ${JSON.stringify(h)}`);assert.ok(hypot(...sub(q.eye,o.x))<40)}
})
test('up stays up: it leans only while the picture turns, and never far',()=>{
  const calm=run('shoulder',t=>[60*t,40,0],t=>[60*t,40,-50],4);for(const o of calm.slice(60))assert.ok(abs(o.s.lean)<.01)
  let most=0;for(const o of run('shoulder',still,t=>[50*sin(t*2.2),40,-50*cos(t*2.2)],6)){most=max(most,abs(o.s.lean));assert.ok(abs(o.s.lean)<=ROLL+1e-9)}assert.ok(most>.04,`it leaned ${most}`)
  for(const o of run('shoulder',still,t=>[50*sin(t*2.2),40,-50*cos(t*2.2)],3,{calm:true}))assert.ok(abs(o.s.lean)<1e-6)
})
test('nothing jumps: not when they pass each other, not straight overhead, not when the place is changed',()=>{
  const ride=makeRide();let was=null,big=0,kind='shoulder'
  for(let i=0;i<900;i++){const t=i*DT,x=[0,40+30*sin(t),0],r=[40*sin(t*1.7),60,3*cos(t*5)];if(i===300||i===600){kind=kind==='runner'?'shoulder':'runner';ride.hold({...ride.shot,anchor:x})}
    const s=ride.step(kind,{x,v:[0,30*cos(t),0]},{x:r},DT),e=lens(s).eye;if(was){big=max(big,hypot(...sub(e,was.e)));assert.ok(abs(turn(was.y,s.yaw))<.2,`turned ${turn(was.y,s.yaw)} at ${t}`)}was={e,y:s.yaw}}
  assert.ok(big<2.4,`moved ${big} m in a frame`)
})
test('the one who runs behind is left behind by a dash and catches up again',()=>{
  const at=t=>[0,40,t<2?0:-140*Math.min(t-2,.8)],far=o=>hypot(...sub(lens(o.s).eye,o.x)),runner=run('runner',at,()=>[0,42,-300],6),strapped=run('shoulder',at,()=>[0,42,-300],6)
  const rest=far(runner[110]),peak=max(...runner.filter(o=>o.t>2&&o.t<3.2).map(far)),end=far(runner.at(-1));assert.ok(peak>rest+2.5,`${rest} ${peak}`);assert.ok(abs(end-rest)<1)
  const a=far(strapped[110]),b=max(...strapped.filter(o=>o.t>2&&o.t<3.2).map(far));assert.ok(b-a<2.8,`strapped on it stays: ${a} ${b}`)
})
test('a wall behind one shoulder sends it to the other',()=>{
  const wall=p=>p[2]>1&&p[0]*side>.35;let side=0;const free=lens(run('shoulder',still,ahead,3).at(-1).s).eye;side=Math.sign(free[0])
  const other=lens(run('shoulder',still,ahead,3,{solid:wall}).at(-1).s).eye;assert.ok(other[0]*side<.35,`${free} ${other}`)
})
test('nonsense does not break it',()=>{
  const ride=makeRide(),h={x:[0,40,0],v:[0,0,0]};assert.throws(()=>ride.step('wide',h,null,DT),RangeError);assert.equal(ride.step('shoulder',{x:[NaN,0,0]},null,DT),null)
  for(const r of [null,{x:[NaN,0,0]},{x:[0,40,0]},{x:[0,1e6,0]}])for(const dt of [DT,0,NaN,-1,9])assert.ok(fine(ride.step('runner',{x:[0,40,0],v:[NaN,1,0]},r,dt)))
  const s=ride.step('runner',{...h,v:[1e6,0,0]},{x:[5,40,0]},DT);assert.ok(fine(s))
})
test('on the street with somebody high above you: you stay in the picture, over the street, however far up it wants to look',()=>{
  for(const kind of ['shoulder','runner'])for(const aspect of [16/9,390/844])for(const y of [1.6,3,6,11])for(const up of [25,60,110])for(const away of [1,12,40]){
    const o=run(kind,t=>[0,y+(t<1.5?60*(1-t/1.5):0),0],t=>[away*cos(t*.4),y+up,away*sin(t*.4)],4,{aspect,low:1.3})
    for(const q of o.slice(100)){const e=lens(q.s).eye,h=seen(q.s,q.x,aspect);assert.ok(e[1]>=1.3-1e-6,`${e[1]} m`);assert.ok(h.z>1&&abs(h.x)<.9&&h.y>-.76&&h.y<.8,`${kind} ${y} ${up} ${away} ${JSON.stringify(h)}`)}
    const h=seen(o.at(-1).s,o.at(-1).x,aspect);assert.ok(h.y>-.56,`${kind} ${y} ${up} ${away} at rest ${h.y}`)}
})
test('driven into the ground at full speed you are never out of the picture',()=>{
  for(const kind of ['shoulder','runner']){let low=0;for(const o of run(kind,t=>[0,max(1.6,160-(t<.5?0:260*(t-.5))),0],t=>[2,max(3,162-(t<.5?0:250*(t-.5))),1],2.4,{low:1.3})){const h=seen(o.s,o.x);low=Math.min(low,h.y);assert.ok(h.z>1&&abs(h.x)<1&&abs(h.y)<.9,`${kind} ${o.t.toFixed(2)} ${JSON.stringify(h)}`)}}
})
test('the picture smears less from a shoulder than from the wide view, and comes to that without a jump',()=>{
  const r=makeRide(),h={x:[0,40,0],v:[60,0,0],face:[1,0,0]},foe={x:[60,40,0]};r.hold({x:[0,42,0],yaw:0,tilt:0,lean:0,dist:20,wide:.1,side:1,spin:0});let last=PLAIN;for(let i=0;i<90;i++){const b=r.step('shoulder',h,foe,1/60).blur;assert.ok(b<=last+1e-9&&last-b<.05,b+' after '+last);last=b}assert.equal(last,SMEAR)
})
