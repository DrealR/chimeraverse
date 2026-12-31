// A blow comes out of the back foot and arrives with the hand, on the step the count says.
import test from 'node:test'
import assert from 'node:assert/strict'
import {behind} from './behind.mjs'
import {RULES} from './first.mjs'
import {landing,strike,tilt} from './blow.mjs'
import {pose} from '../games/harbor/paint.mjs'
import {lean} from '../games/contact/look.mjs'
RULES.upto=9
function meet({gap=2.6,at=200,upto=9,kind=0}={}){
  RULES.upto=upto
  const mk=i=>({i,x:[0,60,i?gap+20:0],p:[0,0,0],v:[0,0,0],mass:400,face:[0,0,i?-1:1],armour:[],chips:[],charge:8e6,guard:-1,down:0,act:null,wait:0,trail:[],target:1-i,out:false,hold:null,heldBy:[],flung:null,knock:null,struck:null,swung:null}),a=mk(0),b=mk(1),s={tick:0,time:0,pace:1,f:[a,b],events:[],dirty:new Set}
  const live={s,seat:-1,result:null,told:[],hands:[],stats:[],step(){const k=s.tick++;s.time+=1/120;b.v=k<at?[0,0,-20*120/at]:[0,0,60];b.x[2]+=b.v[2]/120;a.act=k>=at-40&&k<=at?{kind:'strike',age:(k-at+40)/120,ready:.25,live:k>at-8,at:1}:null;if(k===at-1){b.struck={time:s.time,way:[0,0,1],hard:1};a.swung={time:s.time,n:1}}}}
  const g=behind(live),out=[];for(let k=0;k<at+120;k++){g.step();const [p,o]=g.s.f,r=pose(p,{index:kind},p.x,g.s.time,null,g.s.time,false,null,o.x,o.x),m=landing(p,g.s.time);const mid=[0,60,0],tip=[...r.arms.map(q=>q.hand),...r.beams.flatMap(q=>[.3,.4,.5,.6,.7,.8,.9,1].map(k=>({x:q.base.x+(q.tip.x-q.base.x)*k,y:q.base.y+(q.tip.y-q.base.y)*k,z:q.base.z+(q.tip.z-q.base.z)*k})))];out.push({u:p.swung||m?(g.s.time-(m?.at??p.swung.time)):null,m:m&&{to:[...m.to],j:m.j},far:m?Math.min(...tip.map(q=>Math.hypot(q.x-mid[0]-m.to[0],q.y-mid[1]-m.to[1],q.z-mid[2]-m.to[2]))):null,hand:Math.max(...r.arms.map(q=>q.hand.z)),belt:r.belt.z,foot:Math.min(...r.feet.map(q=>q.ankle.z)),reach:r.arms.map(q=>(q.upper+q.lower)),arm:r.arms.map(q=>Math.hypot(q.base.x-q.joint.x,q.base.y-q.joint.y,q.base.z-q.joint.z)/q.upper),oz:o.x[2],tick:g.s.tick})}
  RULES.upto=9;return out}
const near=(o,u)=>o.filter(q=>q.u!=null).reduce((b,q)=>Math.abs(q.u-u)<Math.abs(b.u-u)?q:b)
test('the hand is there when the blow lands, and not before',()=>{for(const kind of [0,1,2,3]){const o=meet({kind}),a=near(o,0),b=near(o,-.12);console.log('# kind',kind,'short by',a.far.toFixed(2),'before',b.far.toFixed(2));assert.ok(a.far<.45,'kind '+kind+' short by '+a.far);assert.ok(b.far>a.far+.5,'already there '+b.far)}})
test('back foot first, then the hip, then the hand',()=>{const o=meet(),p=meet({upto:3}),d=(k,q,i)=>q[k]-p[i][k],when=(k,s,min)=>{const i=o.findIndex((q,i)=>q.tick>140&&s*d(k,q,i)>min);return i<0?1e9:o[i].tick};const f=when('foot',-1,.12),h=when('belt',1,.12),a=when('hand',1,.6);assert.ok(f<h&&h<a,'foot '+f+' hip '+h+' hand '+a)})
test('it stays a blink and is thrown back',()=>{const o=meet(),z=near(o,.03).hand,y=near(o,.25).hand;assert.ok(near(o,.03).far<.6);assert.ok(y<z-.4,z+' '+y)})
test('out of reach nothing is torn: arms keep their length',()=>{for(const gap of [2,3.5,6,8.5])for(const q of meet({gap}))for(const l of q.arm)assert.ok(Math.abs(l-1)<.02,'arm '+l)})
test('nothing pulls anybody who does not strike',()=>{const o=meet({upto:3});assert.ok(o.every(q=>q.m===null));assert.equal(strike({arms:[],beams:[]},{i:0},1,[0,0,0]),null)})
test('of the stiff tilt only a part is left, and off is today',()=>{const f={struck:{time:1,way:[1,0,0],hard:1,sends:false},swung:null,act:null,down:0};assert.deepEqual(tilt(f,1.05,0),lean(f,1.05,0))})
