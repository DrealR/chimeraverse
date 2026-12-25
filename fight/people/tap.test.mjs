// On glass the line over somebody is the button itself. With keys or a controller a click on it is nothing: there a click is a blow.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makePeople} from './page.mjs'
import {show} from './body.mjs'
function little(){const X=48,Y=12,Z=48,cells=new Uint16Array(X*Y*Z),put=(x,y,z,v=1)=>{cells[x+X*(z+Z*y)]=v}
  for(let x=0;x<X;x++)for(let z=0;z<Z;z++)put(x,0,z);const homes=[];for(const [a,b] of [[8,8],[36,8],[8,36],[36,36]]){for(let y=1;y<5;y++)for(let x=a;x<a+4;x++)for(let z=b;z<b+4;z++)put(x,y,z,2);homes.push({who:{},on:3,off:2,cells:[a+2+X*(b+3+Z*3)]})}
  return {grid:{X,Y,Z,cells,get:(x,y,z)=>x>=0&&y>=0&&z>=0&&x<X&&y<Y&&z<Z?cells[x+X*(z+Z*y)]:0},homes,jobs:[{at:[14,2,0],over:[1,0]},{at:[0,2,14],over:[0,1]}],key:'little'}}
const element=()=>({style:{},className:'',textContent:'',clientWidth:1280,clientHeight:720,kids:[],on:{},append(...k){this.kids.push(...k)},addEventListener(t,f){this.on[t]=f}}),lens=eye=>{const f=1/Math.tan(Math.PI/6),a=16/9;return {VP:[f/a,0,0,0,0,f,0,0,0,0,-1,-1,0,0,-.2,0],off:eye.map(v=>-v)}}
const make=touch=>{const m={stage:element(),stage2:element()},doc={m,head:element(),createElement:element,getElementById:id=>m[id]},near=little(),s={time:0,tick:0,events:[],beams:[],dirty:new Set,loose:{n:0,x:[],v:[]},climb:{mood:'calm',asks:false},f:[{i:0,x:[0,4.08,20],v:[0,0,0],face:[0,0,-1],guard:-1},{i:1,x:[0,190,0],v:[0,0,0],face:[0,0,1],guard:-1}]}
  const folk=makePeople({towns:[{near,tick(){return 7}}],doc}),o={on:true,city:0,s,dt:1/60,lag:0,eye:[0,8,42],look:[0,0,-1],two:false,me:0,press:touch?'Talk':'T',touch,at:s.f.map(f=>f.x),clear:()=>1,solid:()=>false,sun:[.5,.7,.5],ear:null,sisters:[]};let eye=o.eye
  const step=n=>{for(let i=0;i<n;i++){for(let k=0;k<2;k++){s.tick++;s.time+=1/120;s.events=[];folk.life.tick(s)}o.at=s.f.map(f=>f.x);o.eye=eye;folk.frame(o);show.seen(lens(eye))}};step(60)
  const p=folk.life.S.people.find(p=>!p.inside&&!p.small),beside=()=>{p.path=[];p.wait=s.time+99;s.f[0].x=[p.x-3.4,p.y+2.08,p.z];eye=[p.x,p.y+5,p.z+14]},sign=()=>m.stage.kids.find(e=>e.className==='by');beside();for(let k=0;k<20&&!(+sign().style.opacity>.6);k++){beside();step(20)}return {folk,s,p,step,sign}}
test('a finger on the line opens the talk, and only while it stands there',()=>{const q=make(true),e=q.sign();assert.ok(+e.style.opacity>.6,'no sign');assert.equal(e.style.pointerEvents,'auto');let n=0;q.folk.calls=()=>n++;e.on.click();assert.equal(n,1);q.s.f[0].x=[0,190,40];q.step(60);assert.equal(+e.style.opacity,0);assert.equal(e.style.pointerEvents,'none');e.on.click();assert.equal(n,1,'a line that is gone is no button')})
test('with keys or a controller a click goes through it',()=>{const q=make(false),e=q.sign();assert.ok(+e.style.opacity>.6,'no sign');assert.notEqual(e.style.pointerEvents,'auto');let n=0;q.folk.calls=()=>n++;e.on.click?.();assert.equal(n,0)})
