// Friends on the real page: who wakes where, who the picture follows, and what stays yours.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {lens} from './voyage.mjs'
const {hypot,sin}=Math
let n=0;const open=async(o={})=>{const page=openPage(o);let list=[];Object.defineProperty(globalThis,'navigator',{value:{getGamepads:()=>list},configurable:true,writable:true});await import('./play.mjs?way='+n++);const game=globalThis.chimera
  const pad=(o={})=>({connected:true,mapping:'standard',axes:o.axes??[0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:!!o.down?.includes(i)}))})
  const S=()=>game.arena.s,p={page,game,S,pads:(...l)=>{list=l.map(x=>x&&pad(x))},frames(k,dt=1/60){for(let i=0;i<k;i++){game.pad();game.one(dt)}},held:()=>game.desk.seats().filter(q=>q.held).map(q=>q.i),said:()=>page.get('caption').textContent,
    calm(){for(let i=0;i<20&&S().phase!=='fight';i++)p.frames(60);for(const f of S().f)if(f.joined){const o=S().f[f.joined.with];f.mass-=o.mass;f.joined=null;f.crew=undefined;o.within=-1}S().f.forEach((f,i)=>{f.wish=null;f.x=[i*60-90,190,0];f.v=[0,0,0];f.p=[0,0,0];f.act=f.step=f.draw=f.seam=null;f.down=0;f.wait=0;f.guard=-1})}}
  game.open();p.frames(3);return p}
const page=(name,o,work)=>test(name,async()=>{const p=await open(o);try{await work(p)}finally{p.page.close()}})
const A=0,SQUARE=2,START=9

page('the first controller to wake is yours, and the second is a friend in Oro',{},p=>{
  p.pads({},{});p.frames(3);assert.deepEqual(p.held(),[]);assert.notEqual(p.S().minds[0],false,'a controller lying still takes nothing')
  p.pads({down:[A]},{});p.frames(2);assert.equal(p.S().minds[0],false);assert.deepEqual(p.held(),[])
  p.pads({},{down:[A]});p.frames(3);assert.deepEqual(p.held(),[1]);assert.match(p.said(),/^Oro wakes$/)
  p.calm();p.pads({},{axes:[0,-1,0,0]});p.frames(40);const f=p.S().f,yaw=(p.game.two.shot??p.game.shot).yaw;assert.ok(f[1].v[0]*sin(yaw)-f[1].v[2]*Math.cos(yaw)>15,'the friend flies where the stick and the view say');assert.ok(hypot(...f[0].v)<8,'you do not')
  p.pads({},{down:[START]});p.frames(3);assert.deepEqual(p.held(),[1],'Options is their own page and sends nobody home');p.pads({},{});p.frames(3);p.game.way.home('pad 1');p.frames(3);assert.deepEqual(p.held(),[]);assert.match(p.said(),/^Oro fights on$/)
})
page('you fly with the keys and press the only controller: it is still you, and nobody else wakes',{},p=>{
  p.page.down('KeyW');p.frames(3);p.pads({});p.frames(3);p.pads({down:[A]});p.frames(3);assert.deepEqual(p.held(),[]);assert.equal(p.S().minds[0],false);p.pads({});p.page.up('KeyW');p.frames(60*13);assert.notEqual(p.S().minds[0],false,'you let go');p.pads({axes:[1,0,0,0]});p.frames(9);assert.equal(p.S().minds[0],false,'and it is yours again');assert.deepEqual(p.held(),[])
})
test('a controller nobody has pressed yet can still look around, and takes nothing',async()=>{
  // Just after the door the lens swings by itself, sometimes against the stick. So the same start is played both ways, and right is measured against left.
  const look=async to=>{const p=await open({});try{p.pads({});p.frames(3);for(let i=0;i<60;i++){p.pads({axes:[0,0,to*Math.min(.6,i/40),0]});p.frames(1)}assert.notEqual(p.S().minds[0],false);assert.deepEqual(p.held(),[]);return p.game.shot.yaw}finally{p.page.close()}}
  const right=await look(1),left=await look(-1);assert.ok(sin((right-left)/2)>.39,`${left} to ${right}`)
})
page('with nobody at this screen the picture goes to the friend who came, without a jump, and back when you take over',{},p=>{
  p.calm();p.frames(60);const eye=()=>lens(p.game.shot).eye,near=i=>hypot(...eye().map((v,k)=>v-p.S().f[i].x[k]));
  // Two in a clinch are as near as each other, so whose picture it is shows over two seconds: how much further off Aster is, all in all.
  const sides=()=>{let sum=0;for(let i=0;i<120;i++){p.frames(1);sum+=near(0)-near(1)}return sum};const before=eye()
  assert.ok(p.game.way.hear('pip','!join').woke);p.frames(1);assert.ok(hypot(...eye().map((v,k)=>v-before[k]))<6,'no jump');p.frames(150);assert.ok(sides()>0,'the picture is at Oro');assert.match(p.page.get('name0').textContent,/Oro/)
  const ink=()=>p.page.get("mark").kids[0].style.color??"";assert.notEqual(ink(),"","the name over Aster is not in Oro's colour")
  p.game.strike(null,null);p.frames(150);assert.ok(sides()<0,'and back at Aster');assert.equal(ink(),"");assert.match(p.page.get('name0').textContent,/Aster/)
})
page('a line that says gather opens the friend\'s body to the light',{},p=>{
  assert.ok(p.game.way.hear('pip','!join').woke);p.calm();p.S().minds.fill(false);Object.assign(p.S().f[1],{charge:2e6});p.S().f[1].x[1]=14;const {desk}=p.game;for(let k=0;k<50;k++){assert.ok(desk.hear('pip',JSON.stringify({seat:'guest-1',tick:desk.tick,gather:true})).ok);p.frames(2)}assert.ok(p.S().f[1].gather);assert.equal(p.S().f[0].gather,false)
})
page('in the training room friends wake in the sisters, never in the one you fly, and never in the Wizard',{search:'?train'},p=>{
  p.pads({down:[A]},{},{},{},{});p.frames(3);assert.equal(p.game.me,0);p.game.become(2);p.frames(2);p.calm();p.S().minds.fill(false) // nobody mid-strike, so the first free sister is next
  p.pads({},{down:[A]});p.frames(3);assert.deepEqual(p.held(),[1]);assert.match(p.said(),/^Chai wakes$/);assert.equal(p.game.become(1),false,'a friend keeps their own body');assert.equal(p.game.me,2)
  p.pads({},{},{down:[A]});p.frames(3);assert.deepEqual(p.held(),[1,3]);p.pads({},{},{},{down:[A]});p.frames(3);assert.deepEqual(p.held(),[1,3],'nobody wakes in Mei, whom you fly, or in the Wizard')
  p.game.become(0);p.frames(3);assert.deepEqual(p.held(),[1,2,3],'the one who waited wakes in the body you left')
})
page('Tab goes past a sister somebody else is in',{search:'?train'},p=>{
  p.calm();assert.ok(p.game.way.hear('pip','!join').woke);assert.deepEqual(p.held(),[1]);p.page.down('Tab');assert.equal(p.game.me,2);p.game.send('be Chai');assert.equal(p.game.me,2);assert.match(p.page.say().at(-1),/Chai is somebody else/)
})
page('a friend goes along when the fight travels: the same body, the same hands, up there and in the next world',{},p=>{
  p.pads({});p.frames(2);p.pads({down:[A]});p.frames(2);p.pads({},{down:[A]});p.frames(3);assert.deepEqual(p.held(),[1]);const here=p.game.here,asks=(when)=>{ // the friend strikes, and only the friend's body does
      const f=()=>p.S().f;p.S().minds[0]=false;for(let i=0;i<900&&(p.S().phase!=='fight'||f()[1].act||f()[1].wait>0||f()[1].down>0||f()[1].step||f()[1].seam||f()[1].draw);i++)p.frames(1)
      p.pads({},{});p.frames(3);let hit=false;p.pads({},{down:[SQUARE]});for(let i=0;i<12;i++){p.frames(1);hit||=!!(f()[1].act||f()[1].fist?.move)}p.pads({},{});assert.ok(hit,'a strike '+when)}
  p.game.leave();for(let i=0;i<900&&!p.game.trip?.v;i++)p.frames(1);assert.ok(p.game.trip?.v);assert.deepEqual(p.held(),[1]);asks('between worlds')
  for(let i=0;i<4000&&p.game.trip;i++)p.frames(1);assert.equal(p.game.trip,null);assert.notEqual(p.game.here,here);assert.deepEqual(p.held(),[1]);asks('in the next world')
})
page('with a friend in Oro and nobody here, the picture stays with the friend all the way',{},p=>{
  p.calm();assert.ok(p.game.way.hear('pip','!join').woke);p.frames(150);p.game.leave();const over=()=>p.page.get('mark').kids[0].textContent;let mine=0,all=0,last=p.S()
  for(let i=0;i<3600&&(p.game.trip||!all);i++){p.game.desk.hear('pip',JSON.stringify({seat:'guest-1',tick:p.game.desk.tick}));p.frames(1);if(p.S()!==last){last=p.S();continue}if(p.game.trip?.v){all++;if(over()==='Aster')mine++ /* the name tag is on the other one */}}
  assert.ok(all>1000);assert.equal(mine,all);assert.equal(p.page.get('name0').textContent,'Oro')
})
