import test from 'node:test'
import assert from 'node:assert/strict'
import {makeEye,NEAR} from './eye.mjs'
const see=(q,p,aspect)=>{const d=p.map((v,k)=>v-q.eye[k]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],u=[q.r[1]*q.f[2]-q.r[2]*q.f[1],q.r[2]*q.f[0]-q.r[0]*q.f[2],q.r[0]*q.f[1]-q.r[1]*q.f[0]],z=dot(d,q.f);return {x:dot(d,q.r)/z/(q.ty*aspect),y:dot(d,u)/z/q.ty,z}}
const inside=(q,p,a,m=.97)=>{const s=see(q,p,a);return s.z>1&&Math.abs(s.x)<=m&&Math.abs(s.y)<=m}
for(const aspect of [16/9,4/3,21/9])test('both people are in the picture at every moment, however they fly, at '+aspect.toFixed(2),()=>{
  const e=makeEye();let was=null,worst=0
  for(let i=0;i<60*60;i++){const t=i/60,a=[60*Math.sin(t*1.7),45+35*Math.sin(t*.9),-46+70*Math.cos(t*1.3)],b=[-60*Math.sin(t*1.1+1),50+40*Math.cos(t*1.4),-46+60*Math.sin(t*2)],q=e.look([a,b],[],1/60,{aspect})
    assert.ok(inside(q,a,aspect)&&inside(q,b,aspect),'lost somebody at '+t.toFixed(2));if(was)worst=Math.max(worst,Math.hypot(...q.eye.map((v,k)=>v-was[k])));was=q.eye}
  assert.ok(worst<6,'the lens jumped '+worst.toFixed(1)+' m in one picture')
})
test('near each other the lens is near, and it never stands in anybody',()=>{const e=makeEye();let q;for(let i=0;i<600;i++)q=e.look([[1,40,-46],[-1,40,-46]],[],1/60,{aspect:16/9});const z=see(q,[1,40,-46],16/9).z;assert.ok(z>=NEAR-.5&&z<NEAR*2.2,'at '+z)})
test('it pulls apart fast and comes back slowly',()=>{
  const e=makeEye(),at=(d,n)=>{let q;for(let i=0;i<n;i++)q=e.look([[d,40,-46],[-d,40,-46]],[],1/60,{aspect:16/9});return see(q,[0,40,-46],16/9).z},near=at(3,900),out=at(45,30),far=at(45,900);assert.ok(out>near+(far-near)*.6,'half a second out: '+[near,out,far].map(Math.round));const back=at(3,30);assert.ok(back>near+(far-near)*.4,'half a second back: '+back)
})
test('a rival who comes near comes into the picture without a jump',()=>{
  const e=makeEye();let was=null,worst=0,q;for(let i=0;i<600;i++){const r=[160-i*.26,45,-46];q=e.look([[4,40,-46],[-4,40,-46]],[r],1/60,{aspect:16/9});if(was)worst=Math.max(worst,Math.hypot(...q.eye.map((v,k)=>v-was[k])));was=q.eye}assert.ok(worst<1.2,'jumped '+worst);assert.ok(inside(q,[160-599*.26,45,-46],16/9))
})
test('the lens stays above the water and looks at the city, and left is always left',()=>{const e=makeEye();let q;for(let i=0;i<300;i++)q=e.look([[10,2,-100],[-10,2,-100]],[],1/60,{aspect:16/9});assert.ok(q.eye[1]>1.2);assert.ok(q.f[2]>.5);assert.ok(see(q,[10,2,-100],16/9).x<see(q,[-10,2,-100],16/9).x)})
test('when a wall stands between, the lens goes up',()=>{const e=makeEye(),solid=p=>p[2]>0&&p[2]<4&&p[1]<30;let q;for(let i=0;i<300;i++)q=e.look([[4,5,10],[-4,5,10]],[],1/60,{aspect:16/9,solid});const o=makeEye();let w;for(let i=0;i<300;i++)w=o.look([[4,5,10],[-4,5,10]],[],1/60,{aspect:16/9});assert.ok(q.f[1]<w.f[1]-.1)})
test('while everybody stays in the middle of the picture the lens stands still',()=>{const e=makeEye();let q,was=null,far=0;for(let i=0;i<900;i++){const t=i/60,w=i<300?0:1;q=e.look([[12+w*3*Math.sin(t*5),40,-46],[-12+w*3*Math.sin(t*4),40+w*2*Math.sin(t*6),-46]],[],1/60,{aspect:16/9});if(i>420&&was)far=Math.max(far,Math.hypot(...q.eye.map((v,k)=>v-was[k]))*60);was=q.eye}assert.ok(far<3,'it moves at '+far.toFixed(1)+' m a second')})
test('nobody is drawn under the bars at the top of the picture, and once it is calm there is air above them',()=>{const e=makeEye();let worst=-1,q;for(let i=0;i<60*40;i++){const t=i/60,a=[30*Math.sin(t*1.7),45+30*Math.sin(t*2.3),-46+30*Math.cos(t*1.3)],b=[-30*Math.sin(t*1.1),50+30*Math.cos(t*1.9),-46];q=e.look([a,b],[],1/60,{aspect:16/9});worst=Math.max(worst,see(q,a,16/9).y,see(q,b,16/9).y)}assert.ok(worst<.74,'at '+worst.toFixed(2)+' of the way up');for(let i=0;i<600;i++)q=e.look([[12,70,-46],[-12,40,-46]],[],1/60,{aspect:16/9});assert.ok(see(q,[12,70,-46],16/9).y<.52)})
// A window, a lamp and a spark all flash when they sweep across the glass. How fast they sweep is the lens, not the light: from 22 m the hardest round went over the flash line on 38.8% of a ninth of the picture (the line is 25%), from 55 m on 19.1%, with every lamp and spark left as bright as it was.
test('when two people fly side by side at speed the city behind them does not rush past',()=>{
  const e=makeEye(),V=120,BEHIND=30;let was=null,worst=0
  for(let i=0;i<240;i++){const x=i<60?0:(i-60)/60*V,q=e.look([[x+4,60,-46],[x-4,60,-46]],[],1/60,{aspect:16/9});if(was&&i>150)worst=Math.max(worst,Math.hypot(...q.eye.map((v,k)=>v-was[k]))*60/(2*q.ty*(q.dist+BEHIND)));was=q.eye}
  assert.ok(worst<1.4,'the city crosses '+worst.toFixed(2)+' picture heights a second')
})
