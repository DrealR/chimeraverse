// The watching camera on the real page. It films only while machines fight and no hand is near the view, and it comes and goes without a jump.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {lens,opening} from './voyage.mjs'
import {styles} from './camera.mjs'
import {CELL,X,Z} from './city.mjs'
const {hypot,abs,acos,min,floor,PI}=Math
let n=0;const open=async(o={})=>{const page=openPage({wide:1280,tall:720,...o});let list=[];Object.defineProperty(globalThis,'navigator',{value:{getGamepads:()=>list},configurable:true,writable:true});await import('./play.mjs?film='+n++);const game=globalThis.chimera;let t=10
  let before=[];const law=game.arena,real=law.step.bind(law);law.step=u=>{before=law.s.f.map(f=>[...f.x]);return real(u)}
  const p={page,game,cuts:0,before:()=>before,S:()=>game.arena.s,films:()=>styles.includes(game.shot?.style),
    send(type,id,x,y,o={}){const e=new Event(type,{cancelable:true});Object.assign(e,{pointerId:id,clientX:x,clientY:y,pointerType:'touch',button:type==='pointermove'?-1:0,buttons:type==='pointerup'?0:1,deltaY:0,...o});Object.defineProperty(e,'timeStamp',{value:t*1000});page.get('sky').dispatchEvent(e)},
    pads(...l){list=l.map(x=>x&&{connected:true,mapping:'standard',axes:x.axes??[0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:!!x.down?.includes(i)}))})},
    eye(){const l=lens(game.shot);return {x:l.eye,f:l.f,wide:game.shot.wide}},
    // Pictures one after another. each(p,i) looks at every one of them.
    frames(k,each,dt=1/60){for(let i=0;i<k;i++){t+=dt;game.pad();game.one(dt);if(game.shot?.cut)p.cuts++;each?.(p,i)}}}
  game.open();for(let i=0;i<1200&&!game.door.settled;i++)p.frames(1);assert.ok(game.door.settled);return p}
const page=(name,o,work)=>test(name,async()=>{const p=await open(o);try{await work(p)}finally{p.page.close()}})
// A wall where the lens stood brings it in at once (look.mjs), and only then may it move further than that, and still not turn.
// How far the lens moved and turned since the last picture, in metres and degrees. What it follows may be thrown at 500 m/s, 8 m a picture, and then it goes along.
// The picture shows everybody between their last two places (lag in play.mjs), so how far they went is the further of the two ways: who stops dead from 1000 m/s in the last step is still drawn going.
// Only a wall that comes between a held view and you brings the lens in at once, and then there has to be one where it was.
const walled=(p,[x,y,z])=>[-1,0,1].some(a=>[-1,0,1].some(b=>[-1,0,1].some(c=>p.S().grid.get(floor((x+a)/CELL+X/2),floor((y+b)/CELL),floor((z+c)/CELL+Z/2)))))
const smooth=(p,say)=>{let was=p.eye(),at=p.S().f.map(f=>f.x),old=p.before();return ()=>{const now=p.eye(),s=step(was,now),f=p.S().f,stand=was.x.map((v,k)=>v+f[p.game.me].x[k]-at[p.game.me][k]),then=p.before(),went=Math.max(...f.map((g,i)=>hypot(...g.x.map((v,k)=>v-at[i][k]))),...then.map((x,i)=>old[i]?hypot(...x.map((v,k)=>v-old[i][k])):0)),in_=!p.films()&&s.far>8+went&&walled(p,was.x.map((v,k)=>v+f[0].x[k]-at[0][k]))?99:0;was=now;old=then;at=f.map(g=>g.x);const wall=[[0,0,0],...[0,1,2].flatMap(k=>[-.5,.5].map(d=>[0,1,2].map(j=>j===k?d:0)))].some(d=>{const [x,y,z]=stand.map((v,k)=>v+d[k]);return p.S().grid.get(floor(x/CELL+X/2),floor(y/CELL),floor(z/CELL+Z/2))});if(!p.game.shot.cut)assert.ok((s.far<8+went+in_||wall)&&s.turn<4&&s.wide<.15,say+' '+JSON.stringify({...s,went,trip:!!p.game.trip}))}}
const step=(a,b)=>({far:hypot(...b.x.map((v,k)=>v-a.x[k])),turn:acos(min(1,a.f.reduce((s,v,k)=>s+v*b.f[k],0)))*180/PI,wide:abs(b.wide-a.wide)})
const filmed=p=>{p.frames(120);for(let i=0;i<900&&!p.films();i++)p.frames(1);assert.ok(p.films(),'the director is filming')}

page('while machines fight and nobody touches anything, the director films, cuts and stays out of the walls',{},p=>{
  let inside=0,on=0,over=0;p.frames(1000,()=>{if(p.game.shot.style==='across'||p.game.shot.story)over++;if(!p.films())return;on++;const [x,y,z]=p.eye().x;if(y<0||p.S().grid.get(floor(x/CELL+X/2),floor(y/CELL),floor(z/CELL+Z/2)))inside++})
  assert.ok(on+over>900&&on>300,on+' and '+over+' of 1000 pictures');assert.ok(p.cuts>0,'it cut');assert.equal(inside,0)
})
page('it never has the view while a finger is on the screen, or for three seconds after it lifts, and nothing jumps',{touch:true,wide:1024,tall:768},p=>{
  filmed(p);const even=smooth(p,'touch'),calm=()=>{assert.ok(!p.films(),'the view is the hand\'s');even()}
  p.send('pointerdown',1,700,400);p.frames(600,calm);p.send('pointerup',1,700,400);p.frames(179,calm);assert.notEqual(p.S().minds[0],false,'resting a finger is not taking over')
  const cuts=p.cuts;const back=()=>p.films()||p.game.shot.style==='across'||p.game.shot.story;for(let i=0;i<30&&!back();i++)p.frames(1,even);assert.ok(back(),'then it films again');if(p.cuts>cuts)assert.ok(['wall','across','saber'].includes(p.game.shot.why),'it starts from the picture that was there, unless that was up against a wall')
})
page('a look with a finger, the wheel, the right button, Q or a controller hands the view over in one movement',{touch:false},p=>{
  p.game.send('stay here') // so no round ends in a flight to another world while five hands take their turn
  const hands=[()=>p.send('wheel',1,0,0,{deltaY:-120}),even=>{p.page.down('KeyQ');p.frames(1,even);p.page.up('KeyQ')},()=>{p.send('pointerdown',1,600,300,{pointerType:'mouse',button:2,buttons:2});p.send('pointermove',1,590,300,{pointerType:'mouse',buttons:2});p.send('pointerup',1,590,300,{pointerType:'mouse',button:2})},even=>{p.pads({axes:[0,0,.4,0]});p.frames(8,even);p.pads({})}]
  for(const hand of hands){for(let i=0;i<900&&!p.films();i++)p.frames(1);assert.ok(p.films());p.frames(30);const even=smooth(p,String(hand));hand(even);p.frames(1,even);assert.ok(!p.films(),String(hand));assert.notEqual(p.S().minds[0],false);p.frames(170,()=>{assert.ok(!p.films());even()})}
})
page('it leaves the view alone while you fly, and a fight you have changed is not one it can plan',{},p=>{
  filmed(p);p.page.down('KeyW');p.frames(60,(q,i)=>assert.ok(i<1||!p.films()));p.page.up('KeyW');p.frames(60*16,()=>assert.ok(!p.films()));assert.notEqual(p.S().minds[0],false,'the machine has you again')
})
page('it never films while a friend is in the fight',{},p=>{
  filmed(p);assert.ok(p.game.way.hear('pip','!join').woke);p.frames(600,(q,i)=>assert.ok(i<1||!p.films()))
})
page('it never films in the training room',{search:'?train'},p=>p.frames(600,()=>assert.ok(!p.films())))
page('it never films on a phone, and builds no second city there',{touch:true,wide:390,tall:844},p=>{p.frames(600,()=>assert.ok(!p.films()));assert.equal(p.game.scouting,false)})
// Where a place stands in the picture, -1 to 1 across and up. The name of the place and who fights stand over the top, the buttons over the foot.
const seen=(p,x)=>{const s=p.game.shot,l=lens(s),{clientWidth:w,clientHeight:h}=p.page.get('stage'),{tx,ty}=opening(s.wide,w/h),g=s.glass??1,d=x.map((v,k)=>v-l.eye[k]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],z=dot(d,l.f),U=[l.r[1]*l.f[2]-l.r[2]*l.f[1],l.r[2]*l.f[0]-l.r[0]*l.f[2],l.r[0]*l.f[1]-l.r[1]*l.f[0]];return {x:dot(d,l.r)*g/z/tx,y:dot(d,U)*g/z/ty,z,tall:4.16*g/(2*z*ty)*h}}
// Two who hover seventy metres apart and wait for each other. How often they choose to do that is the fight's business, and it changes with every new thing they can do. So here they are asked to.
const standoff=p=>{const a=p.game.arena,real=a.step.bind(a),none=()=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null}),[A,B]=a.s.f;[[A,-35,1],[B,35,-1]].forEach(([f,x,w])=>{f.x=[x,150,0];f.v=[0,0,0];f.p=[0,0,0];f.face=[w,0,0];f.down=0;f.act=null});a.step=()=>real([none(),none()])}
for(const [name,o] of [['wide',{}],['phone',{touch:true,wide:390,tall:844}]])page('two who stand still far apart are both in the picture and large enough to see, on a '+name,o,p=>{
  let on=0,small=0,out=0,cuts=0,low=[1e9,1e9];standoff(p);p.frames(300,()=>{const s=p.game.shot;if(s.style!=='across')return;if(s.cut)cuts++;const [a,b]=p.S().f.map(f=>seen(p,f.x)),still=p.S().f.every(f=>hypot(...f.v)<12)&&hypot(...p.S().f[0].x.map((v,k)=>v-p.S().f[1].x[k]))>45;if(!still)return;on++;if([a,b].some(q=>q.z<0||abs(q.x)>1||abs(q.y)>1))out++;if(b.tall<24||a.tall<60)small++;low=[Math.min(low[0],a.tall),Math.min(low[1],b.tall),p.page.get('stage').clientHeight,s.glass]})
  assert.ok(on>200,on+' pictures of it');assert.ok(cuts>=1,'it is there with a cut');assert.ok(out<on*.03,out+' of '+on+' lose one of them');assert.ok(small<on*.1,small+' of '+on+' too small '+low)
})
page('the hand of a person is never cut away from while two stand far apart',{touch:true,wide:390,tall:844},p=>{
  standoff(p);for(let i=0;i<300&&p.game.shot?.style!=='across';i++)p.frames(1);assert.equal(p.game.shot.style,'across');const cuts=p.cuts;p.send('pointerdown',1,300,200);p.send('pointermove',1,280,200);p.frames(300,()=>assert.notEqual(p.game.shot.style,'across'));assert.equal(p.cuts,cuts)
})
