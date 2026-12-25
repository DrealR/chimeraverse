// The page side without a page: a small town, a glass made of nothing, and a camera that is one matrix.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makePeople} from './page.mjs'
import {show} from './body.mjs'
import {lively} from './on.mjs'
import {LINES} from './lines.mjs'
import {WIDE} from './pose.mjs'
function little(){const X=48,Y=12,Z=48,cells=new Uint16Array(X*Y*Z),put=(x,y,z,v=1)=>{cells[x+X*(z+Z*y)]=v}
  for(let x=0;x<X;x++)for(let z=0;z<Z;z++)put(x,0,z);const homes=[];for(const [a,b] of [[8,8],[36,8],[8,36],[36,36]]){for(let y=1;y<5;y++)for(let x=a;x<a+4;x++)for(let z=b;z<b+4;z++)put(x,y,z,2);homes.push({who:{},on:3,off:2,cells:[a+2+X*(b+3+Z*3)]})}
  return {grid:{X,Y,Z,cells,get:(x,y,z)=>x>=0&&y>=0&&z>=0&&x<X&&y<Y&&z<Z?cells[x+X*(z+Z*y)]:0},homes,jobs:[{at:[14,2,0],over:[1,0]},{at:[0,2,14],over:[0,1]}],key:'little'}}
const element=()=>({style:{},className:'',textContent:'',clientWidth:1280,clientHeight:720,kids:[],append(...k){this.kids.push(...k)}}),glass=()=>{const m={stage:element(),stage2:element()};return {m,head:element(),createElement:element,getElementById:id=>m[id]}}
// Looks along -z from the eye, 60 degrees high.
const lens=eye=>{const f=1/Math.tan(Math.PI/6),a=16/9;return {VP:[f/a,0,0,0,0,f,0,0,0,0,-1,-1,0,0,-.2,0],off:eye.map(v=>-v)}}
const world=()=>({time:0,tick:0,events:[],beams:[],dirty:new Set,loose:{n:0,x:[],v:[]},f:[{i:0,x:[0,9,0],v:[0,0,0]},{i:1,x:[7,9,0],v:[0,0,0]}]})
const make=()=>{const doc=glass(),near=little(),town={near,tick(){return 7}},s=world(),folk=makePeople({towns:[town],doc}),eye=[0,8,42],o={on:true,city:0,s,dt:1/60,lag:0,eye,look:[0,0,-1],two:false,at:s.f.map(f=>f.x),clear:()=>1,solid:()=>false,sun:[.5,.7,.5],ear:null,sisters:[]}
  const step=(n,each)=>{for(let i=0;i<n;i++){for(let k=0;k<2;k++){s.tick++;s.time+=1/120;s.events=[];each?.(s,i*2+k);assert.equal(town.tick(s),7,'the town answers as before')}folk.frame(o)}};return {doc,folk,s,o,step,eye}}
const bad=(s,i)=>{if(i%240===60)s.events.push({type:'slam',tick:s.tick,at:[6,2,(i%5)*5-10],by:1,energy:4e6})},shown=(doc,k='stage')=>doc.m[k].kids.filter(e=>+e.style.opacity>.05)
const text=e=>e.kids?.length?e.kids.map(k=>k.textContent??'').join(''):e.textContent??''
test('everybody in sight is one row of real numbers, sorted into near, further and far',()=>{const {folk,step}=make();step(400,bad);assert.ok(show.on&&show.n>10,show.n+' are drawn');assert.equal(show.many[0]+show.many[1]+show.many[2],show.n);for(let i=0;i<show.n*WIDE*4;i++)assert.ok(Number.isFinite(show.rows[i]));assert.ok(lively.on);folk.rest()})
test('words stand on the glass: true lines, at most three, never over a fighter and never over each other',()=>{const {doc,folk,s,o,step,eye}=make(),b=lens(eye);let most=0,seen=new Set
  for(let i=0;i<2400;i++){step(1,(s,k)=>{if(i%130===20&&k===0)bad(s,60)});show.seen(b);const on=shown(doc);most=Math.max(most,on.length);const boxes=on.map(e=>{const [x,y]=e.style.transform.match(/-?[\d.]+/g).map(Number),size=parseFloat(e.style.fontSize),w=text(e).length*size*.46;seen.add(text(e));return [x-w/2,y-size,x+w/2,y]})
    for(const f of s.f){const w=eye[2]-f.x[2],h=1/Math.tan(Math.PI/6)*360/w,X=640+f.x[0]*h,Y=360-(f.x[1]-eye[1])*h;for(const [k,q] of boxes.entries())if(+on[k].style.opacity>.4)assert.ok(X<q[0]||X>q[2]||Y<q[1]||Y>q[3],text(on[k])+' stands over a fighter')}
    for(let a=0;a<boxes.length;a++)for(let c=a+1;c<boxes.length;c++)if(+on[a].style.opacity>.6&&+on[c].style.opacity>.6){const [p,q]=[boxes[a],boxes[c]];assert.ok(p[2]<=q[0]||q[2]<=p[0]||p[3]<=q[1]||q[3]<=p[1],text(on[a])+' over '+text(on[c])+' '+JSON.stringify([on[a].style,p,on[c].style,q,i]))}}
  assert.ok(seen.size>=6,'they speak: '+seen.size);assert.ok(most<=3);console.log(seen.size,'different lines in 40 s, at most',most,'at once:',[...seen].slice(0,9).join(' | '))})
test('two pictures: each has its own words',()=>{const {doc,o,step,eye}=make();o.two=true;for(let i=0;i<1500;i++){step(1,(s,k)=>{if(i%130===20&&k===0)bad(s,60)});show.seen(lens([3,8,40]));show.seen(lens(eye))}assert.ok(doc.m.stage2.kids.length&&doc.m.stage.kids.length)})
test('in the sky, on the way and switched off nothing of it runs or stands',()=>{const {doc,folk,s,o,step,eye}=make();for(let i=0;i<300;i++){step(1,(s,k)=>{if(i%130===20&&k===0)bad(s,60)});show.seen(lens(eye))}
  o.on=false;folk.frame(o);assert.equal(show.n,0);assert.equal(show.on,false);assert.equal(lively.on,false);assert.equal(shown(doc).length,0);s.aloft=true;const n=folk.life.S.n;for(let i=0;i<60;i++){s.tick++;s.time+=1/120;folk.life.tick(s)}assert.equal(folk.life.S.n,n,'the street waits');s.aloft=false
  o.on=true;folk.frame(o);assert.ok(show.n>0);folk.set(false);folk.frame(o);assert.equal(show.n,0);step(20);assert.equal(folk.life.S.n,n);folk.set(true);step(2);assert.ok(show.n>0)})
test('a card that cannot draw them gets the old block people back, and no words from nobody',()=>{const {doc,folk,step,eye}=make();step(30);assert.ok(lively.on);show.dead=true;step(2);assert.equal(lively.on,false);assert.equal(show.n,0);assert.equal(shown(doc).length,0);show.dead=false;step(2);assert.ok(lively.on&&show.n>0)})
test('a lantern warms who stands beside it, less with every step away, and a town without lamps gives nothing',async()=>{const {glowing}=await import('./glow.mjs'),{paints}=await import('../city.mjs'),{grid}=little();assert.equal(glowing(grid)(3,3),0);grid.cells[30+48*(24+48*2)]=paints.lantern;const w=glowing(grid),x=(30-24)*2;let was=9;for(let d=2;d<18;d+=2){const v=w(x+d,0);assert.ok(v<=was&&v>=0&&v<.62,`${d} ${v}`);was=v}assert.ok(w(x,0)>.03);assert.equal(w(-40,-40),0)})
