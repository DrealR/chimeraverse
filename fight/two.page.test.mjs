// Two people on the real page, each with their own picture: when it splits, whose picture is whose, and that the fight is the same fight.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {lens} from './voyage.mjs'
const {hypot,sin,cos}=Math,A=0,SQUARE=2,R1=5,R2=7,L2=6
let n=0
async function visit(o,run){
  const page=openPage({wide:1280,tall:720,...o});let list=[];Object.defineProperty(globalThis,'navigator',{value:{getGamepads:()=>list},configurable:true,writable:true});await import('./play.mjs?two='+n++);const g=globalThis.chimera;g.two.set(true)
  const pad=o=>({connected:true,mapping:'standard',id:'DualSense',index:0,axes:o.axes??[0,0,0,0],buttons:Array.from({length:18},(_,i)=>({pressed:!!o.down?.includes(i),value:o.down?.includes(i)?1:0}))}),S=()=>g.arena.s
  const p={page,g,S,pads:(...l)=>{list=l.map((x,i)=>({...pad(x),index:i}))},frames(k,dt=1/60){for(let i=0;i<k;i++){g.pad();g.one(dt)}},
    sit(){p.pads({down:[A]},{});p.frames(3);p.pads({},{down:[A]});p.frames(3);p.pads({},{});p.frames(2)},
    calm(){for(let i=0;i<20&&S().phase!=='fight';i++)p.frames(60);S().f.forEach((f,i)=>{f.x=[i*60-90,190,0];f.v=[0,0,0];f.p=[0,0,0];f.act=f.step=f.draw=f.seam=null;f.down=0;f.wait=0;f.guard=-1})}}
  g.open();p.frames(3);try{return await run(p)}finally{page.close();try{localStorage.removeItem('chimera.two')}catch{/* the pretend page has none */}}
}
const near=(g,shot,i)=>hypot(...lens(shot).eye.map((v,k)=>v-g.arena.s.f[i].x[k])),has=(p,c)=>p.page.doc.body.classList.contains(c)
test('the second controller brings the second picture, and it goes when they do',()=>visit({},p=>{
  const {g}=p;p.pads({},{});p.frames(5);assert.equal(g.two.on,false);p.pads({down:[A]},{});p.frames(3);assert.equal(g.two.on,false,'one player, one picture');assert.equal(has(p,'two'),false)
  p.sit();assert.equal(g.two.how,'beside');assert.ok(has(p,'two'));assert.equal(g.two.body,1);p.frames(90);assert.ok(near(g,g.two.shot,1)<14,`${near(g,g.two.shot,1)} m behind Oro`);assert.ok(near(g,g.shot,0)<14,`${near(g,g.shot,0)} m behind Aster`)
  g.way.clear();p.frames(2);assert.equal(g.two.on,false);assert.equal(has(p,'two'),false);assert.equal(g.two.shot,null);p.frames(30);p.sit();assert.ok(g.two.on,'and again')
}))
test('a tall window is split into top and bottom, and the setting keeps one shared picture',()=>visit({wide:720,tall:1100},p=>{
  p.sit();assert.equal(p.g.two.how,'stacked');assert.ok(has(p,'stacked'));p.g.two.set(false);p.frames(2);assert.equal(p.g.two.on,false);assert.equal(has(p,'stacked'),false);assert.equal(p.g.desk.seats()[1].held,true,'they play on');p.g.two.set(true);p.frames(2);assert.ok(p.g.two.on)
}))
test('each stick means what its own picture shows',()=>visit({},p=>{
  p.sit();p.calm();p.S().minds.fill(false);p.frames(60);p.calm();p.pads({},{axes:[0,-1,0,0]});p.frames(30);const f=p.S().f,yaw=p.g.two.shot.yaw;assert.ok(f[1].v[0]*sin(yaw)-f[1].v[2]*cos(yaw)>15,'Oro flies into their own picture');assert.ok(hypot(...f[0].v)<8)
  const at=p.g.two.shot.yaw,mine=p.g.shot.yaw;p.pads({},{axes:[0,0,1,0]});p.frames(20);assert.ok(sin(p.g.two.shot.yaw-at)>.2,'their right stick turns their picture');assert.ok(Math.abs(sin(p.g.shot.yaw-mine))<.2,'and not yours')
}))
test('the first picture stays yours while you rest',()=>visit({},p=>{
  p.sit();for(let i=0;i<14*60;i+=30){p.pads({},{axes:[Math.sin(i),0,0,0]});p.frames(30)}assert.ok(p.g.two.on);assert.ok(near(p.g,p.g.shot,0)<near(p.g,p.g.shot,1)+1);assert.match(p.page.get('name0').textContent,/Aster/)
}))
test('it goes along to another world and back into a fight',()=>visit({},p=>{
  p.sit();p.g.leave();let seen=0;for(let i=0;i<4500&&(p.g.trip||!seen);i++){p.pads({},{axes:[Math.sin(i/40),0,0,0]});p.frames(1);if(p.g.trip?.v){seen++;assert.ok(p.g.two.on);assert.ok(p.g.two.shot.x.every(Number.isFinite))}}
  assert.ok(seen>500);assert.equal(p.g.trip,null);p.frames(120);assert.ok(p.g.two.on);assert.ok(near(p.g,p.g.two.shot,1)<40)
}))
// ---- the same fight. What a state is made of, in one line of text.
const sum=a=>{let h=2166136261;for(const v of a)h=Math.imul(h^v,16777619)>>>0;return h},digest=s=>JSON.stringify([s.tick,s.time,s.phase,s.round,s.f.map(f=>[f.x,f.v,f.p,f.charge,f.down,f.wait,f.guard,f.act?.kind??null,sum(f.armour.cells)]),sum(s.grid.cells),s.loose.count??s.loose.length??0])
// Six hundred pictures of both of them pressing things. sticks: with the second one's left stick, which their own picture gives a direction.
const play=(p,sticks,every)=>{const at=(i,k,d,l)=>i%k<d?[l]:[];for(let i=0;i<600;i++){p.pads({axes:[sin(i/37),cos(i/53),0,0],down:[...at(i,41,4,SQUARE),...at(i,190,60,R2),...at(i+90,230,30,L2)]},{axes:sticks?[cos(i/29),sin(i/61),.4*sin(i/80),0]:[0,0,0,0],down:[...at(i+20,47,4,SQUARE),...at(i+100,210,70,R2),...at(i,170,20,R1),...at(i+50,140,40,A)]});p.frames(1);every?.(i)}}
// Sharing one picture, the second player aims where the first one looks. With their own they aim where they look themselves, which is the point of it. So here nobody's order says where they aim.
test('same presses, same fight, with one picture or two',async()=>{
  const run=two=>visit({},p=>{const step=p.g.paths.step;p.g.paths.step=(k,u)=>step(k,u.map(q=>{if(!q)return q;const {aim,target,...rest}=q;return rest}));p.g.two.set(two);p.sit();p.frames(10);const line=[];play(p,false,i=>{if(i%60===59)line.push(digest(p.S()))});assert.equal(p.g.two.on,two);assert.equal(p.g.desk.seats()[1].held,true);return line})
  const one=await run(false),two=await run(true);assert.ok(new Set(one).size===one.length,'something happens');assert.deepEqual(two,one)
})
test('and with every stick in play: the orders of a split fight, given to a fight in one picture, end in the same fight',async()=>{
  const orders=[],copy=u=>u.map(q=>q&&JSON.parse(JSON.stringify(q)))
  const split=await visit({},p=>{const step=p.g.paths.step;p.g.paths.step=(k,u)=>{orders.push(copy(u));return step(k,u)};p.sit();play(p,true);assert.ok(p.g.two.on);p.g.paths.step=step;return digest(p.S())})
  let k=0;const one=await visit({},p=>{const step=p.g.paths.step;p.g.paths.step=(i,u)=>step(i,copy(orders[k++]??u));p.g.two.set(false);p.sit();play(p,true);p.g.paths.step=step;assert.equal(p.g.two.on,false);return digest(p.S())})
  assert.equal(k,orders.length);assert.ok(orders.length>500);assert.equal(one,split)
})
