// A planet comes apart, and nobody is stuck: the case that began it and the ones beside it.   node fight/planet/free.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,STEP,FULL} from '../arena.mjs'
import {worlds,heart} from '../voyage.mjs'
import {near as townOf} from '../skyline.mjs'
import {nothingBroken} from './breaker.mjs'
import {TURN,APART,BACK} from './crack.mjs'
import {FREE,OPEN,CORE,WELL,welling,open,least,nudge,weak,stones,thick,deeplight,roomFor,ROOM} from './way-out.mjs'
import {makeUndersea} from '../undersea.mjs'
const N=[0,0,0],len=v=>Math.hypot(...v),sub=(a,b)=>a.map((v,k)=>v-b[k]),R=worlds[0].R
function game(over={}){
  const broken=nothingBroken(worlds.length),a=arena({seed:5,endless:{broken,worlds,heart:heart.at},climb:{home:0,worlds},minds:[false,false],pours:true,whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,things:true,seas:true,wakes:true,city:townOf(worlds[0].key,worlds[0].seed).grid,...over}),s=a.s
  s.climb.atoms[0]=s.climb.atoms[1]=12;for(let i=0;i<900&&s.phase!=='fight';i++)a.step([{},{}]);const g={a,s,broken,f:s.f[0],log:[],slip:0,held:0,stop:0,wet:0,was:null}
  g.step=(u={move:N},w={move:N})=>{const f=g.f,was=[...f.x];a.step([u,w]);for(const e of s.events)g.log.push({...e,t:s.time});if(!(s.climb.tide>0)&&!s.events.some(e=>e.type==='layer'&&e.by===0))g.slip=Math.max(g.slip,len(sub(f.x,was))-(len(f.v)+6)*STEP);if(len(f.v)<2){g.stop+=STEP;g.held=Math.max(g.held,g.stop)}else g.stop=0;if(s.climb.inside[0]===false&&f.swim)g.wet++}
  return g
}
// all of it into the ground, and the same hands afterwards
function fire(g,along=[0,-1,0]){const {s,f}=g;let done=null;for(let i=0;i<120*9&&!(done&&s.time-done>.05);i++){const p=f.last?.phase;f.charge=Math.max(f.charge,p==='sends'?0:FULL);if(p==='all'&&f.last.age>.3&&done===null)done=s.time;g.step({move:N,gather:done===null,pouring:done===null,power:i===0?'beam':null,along})}g.held=g.stop=g.slip=0;return s.time}

test('the stick held after the last light: a second at the most until you move, and you are never put anywhere',()=>{
  const g=game(),t0=fire(g),{s,f}=g;let from=null,k=0,shut=0;while(s.time-t0<16){const a=k*Math.PI/4;g.step({move:[Math.cos(a),0,Math.sin(a)]});shut=from!==null&&len(f.v)<2?shut+STEP:0;if(shut>.3){k++;shut=0}if(from===null&&f.last?.phase!=='hush'&&f.last?.phase!=='sends'&&len(f.v)>2)from=s.time-t0}
  assert.ok(g.broken[0]?.age>TURN,'it did break');assert.ok(from!==null&&from<=FREE+.15,'you move after '+from);assert.ok(g.slip<1.7,'a step of '+g.slip.toFixed(1)+' m too many');assert.ok(g.held<=FREE+.15,'still for '+g.held.toFixed(2)+' s')
  const paid=g.log.filter(e=>e.type==='through'&&e.what==='world').length;assert.equal(paid,1,'the light that left went all the way')
})
test('and with a boost you are out of there before it comes apart',()=>{
  const g=game(),t0=fire(g),{s,f}=g;while(!(g.broken[0]?.age>=TURN-.3)&&s.time-t0<14)g.step({move:[.25,.95,0],boost:true})
  assert.equal(s.climb.inside[0],false,'out of the air, at '+f.x.map(v=>v|0));assert.ok(g.slip<2,'and no jump on the way '+g.slip)
})
test('hands still: the last light runs as long as ever',()=>{const g=game(),t0=fire(g),{s,f}=g;let n=0;while((f.last?.phase==='hush'||f.last?.phase==='sends')&&n++<600)g.step();assert.ok(s.time-t0>2.6,'it took '+(s.time-t0))})
test('out in the open there is no sea and no ground: through the middle of where it was, and always flying',()=>{
  const g=game({}),{s,f}=g;g.broken[0]={age:TURN+3,mend:null,given:0,k:0,by:0,hole:[0,1,0],out:[0,-1,0],took:null,wings:null};s.climb.wings=[true,true]
  g.a.climb().side(0,false);f.x=[R*1.5,-R*1.05,300];f.p=[0,0,0];g.wet=0;const mid=[0,-R,0];let near=9e9
  for(let i=0;i<120*20;i++){const d=sub(mid,f.x);g.step({move:i<120*9?d.map(v=>v/len(d)):[0,1,0],boost:true});near=Math.min(near,len(sub(f.x,mid)));assert.ok(f.x.every(Number.isFinite))}
  assert.equal(g.wet,0,'nobody swims in space');assert.ok(!g.log.some(e=>e.type==='splash'),'and there is no splash');assert.ok(near<R*.5&&near>R*(CORE-.02),'to the light in the middle and no further: '+(near/R).toFixed(2));assert.ok(len(f.v)>60,'and fast '+len(f.v));assert.ok(g.slip<30,'pushed softly '+g.slip)
})
test('when the pieces come home they carry you in front of them, and you are put nowhere',()=>{
  const g=game(),{s,f}=g;g.broken[0]={age:APART-2,mend:null,given:0,k:0,by:0,hole:[0,1,0],out:[0,-1,0],took:null,wings:null};s.climb.wings=[true,true]
  g.step();g.a.climb().side(0,false);f.x=[300,-R*.6,200];f.p=[0,0,0];f.v=[0,0,0];let far=0,was=[...f.x];for(let i=0;i<120*(BACK+4)&&(g.broken[0]||i<20);i++){g.step();if(!s.events.some(e=>e.type==='layer'))far=Math.max(far,len(sub(f.x,was)));was=[...f.x]}
  assert.equal(g.broken[0],null);assert.ok(far*120<4200,'the fastest it carries you: '+(far*120|0)+' m/s');assert.ok(len(sub(f.x,[0,-R,0]))>R*.99,'outside the stone')
})
test('from beside the broken planet a boost takes you to the next whole world in a few seconds, and you can see it come',()=>{
  const g=game(),{s,f}=g;g.broken[0]={age:TURN+6,mend:null,given:0,k:0,by:0,hole:[0,1,0],out:[0,-1,0],took:null,wings:null};s.climb.wings=[true,true];g.a.climb().side(0,false)
  const W=worlds[1],to=sub(W.at,worlds[0].top),n=(v=>v.map(a=>a/len(v)))(sub(to,[0,-R,0]));f.x=n.map((v,k)=>v*R*1.7+[0,-R,0][k]);f.p=[0,0,0];const t0=s.time,far=len(sub(f.x,to))-W.R;let fastest=0,last=0
  while(len(sub(f.x,to))-W.R>W.air&&s.time-t0<40){const was=[...f.x],d=sub(to,f.x);g.step({move:d.map(v=>v/len(d)),boost:true});last=len(sub(f.x,was))/STEP/(s.pace||1);fastest=Math.max(fastest,last)}
  const took=s.time-t0;assert.ok(took<9,far.toFixed(0)+' m took '+took.toFixed(1)+' s, '+fastest.toFixed(0)+' m/s at the most');assert.ok(last<2600,'you arrive at '+last.toFixed(0)+' m/s');assert.ok(open(0)===1&&open(4000)===1&&open(2e4)>3)
})
test('over the edge of your piece, every way and at every age: no step is longer than your speed',()=>{
  const g=game(),{s,f}=g;s.climb.wings=[true,true]
  for(const age of [10.5,17.5,40])for(let h=0;h<8;h++){const c=Math.cos(h*.785+.2),z=Math.sin(h*.785+.2);g.broken[0]={age,mend:null,given:0,k:0,by:0,hole:[0,1,0],out:[0,-1,0],took:null,wings:null};g.a.climb().side(0,true);f.x=[c*400,30,z*400];f.p=[0,0,0];f.v=[0,0,0];g.a.climb().fly(0,true)
    let left=false;for(let i=0;i<120*4;i++){const was=[...f.x];g.step({move:[c,0,z],boost:true});if(s.events.some(e=>e.type==='layer'&&e.by===0)){left=true;continue}const go=len(sub(f.x,was)),fair=len(f.v)*STEP*(1+s.climb.tide);assert.ok(go<fair+16,'age '+age+' way '+h+': '+go.toFixed(0)+' m in a step at '+(fair).toFixed(0))}assert.ok(left,'over the edge')}
})
test('weak is weak, and never stuck: the numbers',()=>{
  const x={move:[1,1,0],boost:true,jobs:{boost:true,heavy:true,jump:true},lifts:true};let w=weak(x,.2,{run:true});assert.ok(w.move[0]>.42&&w.move[0]<1&&w.move[1]===0&&!w.boost&&w.jobs===null)
  w=weak(x,1.1,{run:true});assert.deepEqual(w,{move:[1,1,0],boost:true,jobs:{boost:true,jump:true},lifts:true});w=weak(x,1.1);assert.ok(!w.boost&&!w.jobs.boost&&!w.jobs.jump&&w.move[1]===1&&w.lifts,'in the water you swim up');w=weak(x,1.1,{up:false});assert.ok(w.move[0]===1&&w.move[1]===0&&!w.jobs.jump&&!w.lifts,'over whole ground you sink, and you steer')
  for(let l=0,p=0;l<R*1.2;l+=50){const v=nudge(l,R,1/120);assert.ok(v>=0&&v<20);if(l>R*CORE)assert.equal(v,0);p=v}let was=0;for(let m=0;m<=BACK;m+=.02){const v=least(R,m,BACK);assert.ok(v>=was-1e-9&&(was===0||v-was<R*.02),'smooth');was=v}assert.ok(was>R)
  const sea=[.01,.1,.15],hue=[1,.6,.2],dark=[0,0,0];assert.equal(welling(sea,0,-30,hue,dark),sea,'a whole planet has the sea it had');assert.ok(welling(sea,1,-40,hue,dark)[1]>welling(sea,1,3,hue,dark)[1]*3);for(let l=0,p=0;l<=1;l+=.01){const v=welling(sea,l,-40,hue,[.02,.02,.02])[1];assert.ok(v>=p&&v<=WELL.most+.1);p=v}
  assert.equal(deeplight(1,2),0);assert.ok(deeplight(1,-46)>.9&&deeplight(1,-3)>.4&&deeplight(0,-46)===0)
})
test('the lens: out in the open it stays with you, and at the surface it makes room',()=>{
  const u=makeUndersea({r:()=>.5,out:{spark(){},puff(){},flash(){},splash(){}}}),sea={solid:()=>false,rock:()=>false},look=(x,inside)=>{const s={f:[{i:0,x,v:[0,0,0],sea:null}],beams:[],events:[],climb:{inside:[inside]}};u.frame(1/60,{s,me:0,time:0,sea,eye:x,at:()=>x,arm:()=>[x,x]})}
  const x=[4174,-1769,857],eye=[4161,-1765,855];for(let i=0;i<60;i++){look(x,false);assert.equal(u.lens(eye,[.95,-.2,.1],x,1/60),null,'left behind in the open')}
  let was=null,least=9;for(let y=-14;y<3;y+=14/60){const b=[0,y,0],e=[0,y+5.6,.7];look(b,true);const q=u.lens(e,[0,-.992,-.124],b,1/60),at=q?.eye??e;least=Math.min(least,len(sub(at,b)));if(was&&y>-9)assert.ok(len(sub(at,was))<(y<1?.9:2.1),'the lens jumps '+len(sub(at,was))) // it is carried through the surface and never lies in it
    was=at}
  assert.ok(least>ROOM-.4,'too near '+least);assert.deepEqual(roomFor([0,9,0],[0,0,0],[0,5,5],[0,0,-1]),[0,9,0])
})
