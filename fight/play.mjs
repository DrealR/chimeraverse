// The page. It listens, steps the law 120 times a second, and shows what
// happened. Fighting, leaving a world and landing on the next are one shot.
//
// Rule: every light, puff and sound starts from an event in the law.
// Mass: sparks, dust, ribbons and spray, laid where the eye already is.
import {arena,STEP,powers,price,FULL,MASS,EDGE} from './arena.mjs'
import {makeKey,lasts,seenAt} from './key.mjs'
import {makeEyes} from './eyes.mjs'
import {laws,AIR,C} from './clash.mjs'
import {CELL,X,Y,Z,coats} from './city.mjs'
import {dice} from './build.mjs'
import {worlds,heart,height,voyage,makeEye,lens,opening,shadow4,cell24} from './voyage.mjs'
import {carry,cause,clear,roam,whole8,ways,MIDDLE,OVER} from './aloft.mjs'
import {makeView,makePuppet,turnq,unit,cross,sub,dot,hues} from './view.mjs'
import {makeFlesh} from './flesh.mjs'
import {makePerson,follow as pose,mood} from './person.mjs'
import {ready} from './ready.mjs'
import {makeTown} from './town.mjs'
import {near as townOf} from './skyline.mjs'
import {makeCloser} from './closer.mjs'
import {makeEars} from './hear.mjs'
import {listener} from './presence.mjs'
import {ring,shows,readable,stand,inside} from './ring.mjs'
import {makeDoor,slowly,lit8,light,text as doorText} from './door.mjs'
import {makeHush,makeLinger} from './hush.mjs'
import {clearing,crowd,wider,hole,aside,WALL,WIDE} from './clearing.mjs'
import {makeDesk,follow} from './seat.mjs'
import {makeEntry} from './enter.mjs'
import {listen,answer,tell,row,lawRow,names} from './talk.mjs'
import {makePad,padNames} from './pad.mjs'
import {makeLook} from './look.mjs'
import {makeDirector,makeScout,solidOf,safeOf,BEAT} from './camera.mjs'
import {makeDoorway,covered} from './doorway.mjs'
import {makeGlass} from './glass.mjs'
import {makeHot,drawHot} from './hot.mjs'
import {makeCrier,makeBoard} from './crier.mjs'
import {makePanel,hangs} from './panel.mjs'
import {makeOrders,called,obey,forMe,ready as fit} from './orders.mjs'
import {makeJumps,drawJumps,burst} from './jumpin.mjs'
import {makeCaked,stuck as sticks} from './caked.mjs'
import {heaved,drawWithin,nameOf} from './heave.mjs'
import {makeRide,next as nextView,VIEWS,NAMES as VIEWNAMES} from './ride.mjs'
import {makeOver} from './over.mjs'
import {iris,spread} from './iris.mjs'
import {film} from './thumb/laws.mjs'
import {dusk} from './sheet.mjs'
import {makeTrail} from './steam.mjs'
import {makeQuiet} from './quiet.mjs'
import {thrown} from './thrown.mjs'
import {drawSteam,drawBlade,drawSeam,drawDraw,drawCharge,drawFriends,drawBeam,drawBends} from './stage.mjs'
import {cast,tints,seats,named,wants} from './train.mjs'
import {DRAW,onto} from './clashes.mjs'
import {press as fateOf} from './press-rattle/laws.mjs'
import {mind} from './minds.mjs'
import {room} from './room.mjs'
import {paths} from './paths.mjs'
import {dids} from './awaken.mjs'
import {makeFallen,moment,edge} from './fallen.mjs'
import {makeTale} from './tale.mjs'
const {hypot,min,max,floor,sin,cos,exp,PI,sqrt,abs,asin,atan2,log}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],len=a=>hypot(a[0],a[1],a[2]),$=id=>document.getElementById(id)
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,touch=matchMedia('(pointer: coarse)').matches,phone=touch&&min(screen.width,screen.height)<600

// ------------------------------------------------------------- the worlds
// `?train` opens the training room: you and three sisters against the Wizard, over one city.
const training=/[?&]train\b/.test(globalThis.location?.search??'')
// Trained minds (minds.mjs). One flies for you in each world while your hands are off. The other is the one you meet:
// it is one rival all the way, it comes with you, and it takes up another way of fighting in every world.
const OPEN=+(globalThis.SEED_??52)/* the fight you come into: it has a clear first picture soon, with both of them whole and near each other over the town. Chosen again when the law changes (opening.look.mjs, opening.pick.mjs) */,schools=[['hero','wizard'],['mei','ra'],['chai','hero']],witOf=k=>mind(schools[k%schools.length][0],{side:0,seed:worlds[k].seed+OPEN}),foeOf=()=>room(schools[0][1],{side:1,seed:worlds[0].seed+OPEN}),wits=worlds.map((_,k)=>witOf(k)),foe=foeOf()
// The duel has grown bodies (flesh.mjs, held by person.mjs). The training room still has its five dressed ones, made of blocks.
const people={tier:phone?'phone':'wide'}
// Each world has a town of its own. They are made one to a loading frame, and so are the four landmarks of the first one.
const turn=()=>new Promise(go=>document.hidden?setTimeout(go):requestAnimationFrame(go)),towns=[],cities=[]
for(const w of training?worlds.slice(0,1):worlds){const t=makeTown(w,{phone,calm});towns.push(t);cities.push(arena(training?{seed:w.seed,whole:true,might:true,grabs:true,dives:true,city:t.grid,fighters:seats()}:{seed:w.seed,minds:[wits[cities.length],foe],whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,things:true,city:t.grid}));await turn()}
for(let i=0;i<4;i++){towns[0].build(true);await turn()}
// The way between them is an arena too, with nothing in it. It is the one that moves.
const air=training?null:arena({seed:77,minds:[true,true],city:'sky',whole:true,might:true,grabs:true,drops:true}),CLIMB=12 // s: the longest anyone waits for the other to come up
// Everybody here walks a path, and the world reads it (awaken.mjs). Yours stays on this device, under one name. Both paths go where the fight goes.
const SHELF='chimera.path',P=paths({cities:air?[...cities,air]:cities,store:{get:()=>localStorage.getItem(SHELF),set:t=>localStorage.setItem(SHELF,t),drop:()=>localStorage.removeItem(SHELF)}})
// The picture and the bodies are made over the loading frames, and nothing below runs until they are whole. A tab at the back has no
// frames, so it takes plain turns. A page with its own view may hand it back at once, and then nothing waits.
let view=makeView($('sky'),{phone,sliced:true});if(view.next)view=await ready(view,turn);if(!training)view.flesh=await ready(makeFlesh(view.gl,{...people,sliced:true}),turn)
// ?city=smooth: the same city with one smooth skin where the blocks were (../city/join). Without that word nothing of it is loaded. If it cannot be loaded, the blocks stay.
const smooth=!training&&/[?&]city=smooth\b/.test(globalThis.location?.search??'')?await import('../city/join/join.mjs').catch(e=>{console.warn('The blocks stay:',e.message);return null}):null,skinned=()=>smooth?.wear(view,{phone,calm,grids:cities.map(a=>a.s.grid)})
let feels=listener();const ears=makeEars(),eye=makeEye(),r=dice(9)
cities.forEach((a,i)=>{view.dawn(a.s.grid,i);view.work(a.s.grid,1e9)}) // the light of every city starts now, on its own thread
if(smooth)await skinned().ready(cities[0].s.grid,0)
const full=cities[0].s.f[0].armour,whole=full.cells.slice(),shellSize=whole.reduce((n,c)=>n+(c>0),0)
const kept={...full,get:full.get,cells:whole};kept.get=(x,y,z)=>whole[x+full.X*(z+full.Z*y)]??0
const who=cities[0].s.f.map(f=>f.name),looks=training?cast:who.map((_,i)=>({slot:i})),dolls=make=>who.map((_,i)=>training?make(looks[i].slot,kept,looks[i]):makePerson(i,kept,{calm}));let puppets=dolls(makePuppet)
const keylight=makeKey({world:worlds[0].key,calm}),faces=who.map((_,i)=>makeEyes(i,{coat:(training?tints:hues)[i]})) // the lamps that follow whoever's moment it is, and the eyes
if(training)$('place').textContent='You and three sisters against the Wizard'
let star=0 // the body the picture follows
let me=0 // the body you fly. In a duel it is always the first one.
let here=0,trip=null,time=0,acc=0,wins=[0,0],base=worlds[0].top,wind=0,bare=null,shot=null,seenBy=null,kick=0,shake=0,lastLaw=null,oldEye=null,cut=true,came=0,stayed=false,stood=null // wind: the clock the smoke and the waves keep, which nobody ever sets back. came, stayed, stood: when they got here, on this world's clock, whether somebody asked to stay, and where you were in the last picture
const A=()=>trip?.v?air:cities[here],body=i=>{const f=A().s.f[i];return f.within>=0?A().s.f[f.within]:f},self=()=>body(star),rival=()=>{const s=A().s,f=self(),t=s.f[f.target];return t&&t.side!==f.side?body(t.i):s.f.find(o=>o.side!==f.side&&o.within<0)??s.f[(me+1)%s.f.length]}
const prev=who.map(()=>[0,0,0]),keep=()=>A().s.f.forEach((f,i)=>{prev[i]=f.x})
keep()
// The way in. In the duel a friend wakes in Oro. In the training room they wake in a sister, and the Wizard is the host's to give.
// Nobody wakes in the body this screen flies, or in one that is joined into another.
let given=[] // what each one flying was told to do this step, a guest too: their body answers their own hands
const desk=makeDesk(follow(()=>({s:A().s,step(u){given=u;return P.step(spot(),u)}})),{order:training?['hero','guest-1','guest-2','guest-3','wizard']:['hero','guest-1'],busy:i=>i===me||A().s.f[i].within>=0}),way=makeEntry(desk);way.open('all')
const taken=i=>desk.seats()[i].held
// Rule: the picture follows a person. While nobody at this screen is flying it goes to whoever came, and it glides there without a cut.
function lead(){const n=mine?me:desk.seats().find(q=>q.held)?.i??me;if(n===star)return;star=n;if(bare){eye.hold(bare);ride.hold(bare);look.jump()}}

// The closer picture lies down over this one when it is ready. It is told what stands where, and may read the fight, never touch it.
const closer=makeCloser({canvas:$('sky'),phone,search:location.search,saving:smooth?true:undefined,fight:()=>trip?.v?null:A().s,dress(v,make){view=v;if(training)puppets=dolls(make);cities.forEach((a,i)=>view.work(a.s.grid,1e9,i))}})

// ------------------------------------------------------------- your hands
const look=makeLook(),keys=new Set(),pad={x:0,y:0},hand={grab:0,stroke:null,power:null,guard:false,rise:0,boost:false,held:null,gather:false,bear:false,call:false,act:null},asked={},acts=[],orders=makeOrders()
let steered=-1e9,touched=-1e9,mine=false,door=makeDoor({calm}),welcomed=false
const mineNow=()=>{touched=time;if(door.inside)door.wake();if(!mine){mine=true;glass.stir();door.rush();A().s.minds[me]=false;seated();lead();paintMode()}}
const spot=()=>trip?.v?cities.length:here,seated=()=>mine?P.sit(spot(),me):P.rise() // while your hands are on it the path is yours, between worlds too
const auto=()=>{mine=false;hand.stroke=hand.power=hand.act=null;acts.length=0;A().s.minds[me]=training||wits[here];seated();lead();paintMode()}
// Fly another of them. The one you leave goes on alone, and the picture glides over to the new one.
function become(i){if(!training||i===me||!A().s.f[i]||taken(i))return false;A().s.minds[me]=true;P.rise();me=i;mine=false;mineNow();hand.stroke=hand.power=hand.act=null;acts.length=0;cut=false;caption(who[i],1.6);return true}
const quick={up:[[0,0,0],[0,1,.12]],down:[[0,1,0],[0,0,.12]],left:[[1,0,0],[0,0,.12]],right:[[0,0,0],[1,0,.12]]}
const arrows={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyI:'up',KeyK:'down',KeyJ:'left',KeyL:'right'}
const typing=e=>e.target instanceof HTMLElement&&/^(INPUT|TEXTAREA)$/.test(e.target.tagName)
addEventListener('keydown',e=>{
  if(typing(e)){if(e.key==='Escape')glass.talk(false);return}
  if(e.metaKey||e.altKey||e.ctrlKey)return
  if(!door.inside){if((e.code==='Space'||e.code==='Enter')&&e.target!==$('skip')){e.preventDefault();if(!e.repeat)press(true)}return}
  if(e.target instanceof HTMLButtonElement&&(e.code==='Space'||e.code==='Enter'))return
  wake();if(e.code==='KeyP'){if(!e.repeat)chalk();return}if(e.code==='Enter'||e.code==='KeyT'||e.code==='Escape'){e.preventDefault();if(!e.repeat&&(glass.open||e.code!=='Escape'))talk(!glass.open);return}
  if(e.code==='KeyM'){mute();return}if(e.code==='KeyH'){showChat(document.body.classList.contains('alone'));return}
  if(e.code==='KeyO'){leave();return}if(e.code==='KeyY'){if(!e.repeat)nextCamera();return}
  if(e.code==='KeyJ'){if(!e.repeat){hand.grab=time+.35;keys.add('KeyJ');mineNow()}e.preventDefault();return}
  if(e.code==='Tab'&&training){e.preventDefault();if(!e.repeat){const on=e.shiftKey?who.length-1:1;let i=(me+on)%who.length;while(i!==me&&taken(i))i=(i+on)%who.length;become(i)}return}
  const n=/^(?:Digit|Numpad)([1-4])$/.exec(e.code)?.[1];if(n){const p=powers[n-1];if(!(e.repeat&&p==='beam'))hand.power=p;hand.held=p;if(p==='beam')keys.add('Beam');mineNow();e.preventDefault();return}
  if(arrows[e.code]){if(!e.repeat){hand.stroke=quick[arrows[e.code]];mineNow()}e.preventDefault();return}
  if(e.code==='KeyQ'||e.code==='KeyE'){keys.add(e.code);if(!turned){turned=true;caption('Q and E turn the view. Space and C fly you up and down.',4)}e.preventDefault();return} // turning the view is not taking over
  if(['KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight','KeyC','KeyF','KeyG','KeyR','KeyV','KeyB','KeyN','KeyX','KeyZ'].includes(e.code)){keys.add(e.code);mineNow();e.preventDefault()}
})
addEventListener('keyup',e=>{if(e.key==='Meta')keys.clear();if(/^(?:Digit|Numpad)[1-4]$/.test(e.code)){hand.held=null;if(e.code.endsWith('1'))keys.delete('Beam')}keys.delete(e.code);if(e.code==='Space'||e.code==='Enter')press(false)});addEventListener('blur',()=>{keys.clear();hand.guard=hand.boost=hand.gather=hand.bear=hand.call=false;hand.held=hand.act=null;hand.rise=0;draw=null;look.clear();turning=false;showHands();pinned=null;press(false)})
// The pin. Holding it lets the light in; after that it shows the chalk under the world.
let tries=0;function press(on){if(door.inside&&on)return;if(on)wake();else if(door.phase==='opening'&&++tries)$('pinsay').textContent='Keep holding'
  door.hold(on);$('door').classList.toggle('held',on)}
function chalk(on=!door.peeking){if(!door.inside||trip||on===door.peeking)return;door.peek(on);$('rules').setAttribute('aria-pressed',on);ears.ring(on?[440,293.66]:[293.66,440,587.33],.06)}
// Any finger on the door may look around. Only the one that holds the pin lets it go.
let pinned=null
$('door').addEventListener('pointerdown',e=>{if(e.target===$('skip'))return;e.preventDefault();$('door').setPointerCapture(e.pointerId);const [x,y,w,h]=spotOf(e);look.down(e.pointerId,x,y,e.timeStamp/1000,{w,h,look:true});if(pinned===null){pinned=e.pointerId;press(true)}})
$('door').addEventListener('pointermove',e=>{const [x,y]=spotOf(e);look.move(e.pointerId,x,y,e.timeStamp/1000)})
for(const t of ['pointerup','pointercancel'])$('door').addEventListener(t,e=>{if(t==='pointerup')look.up(e.pointerId,e.timeStamp/1000);else look.drop(e.pointerId);if(pinned===null||pinned===e.pointerId){pinned=null;press(false)}wake()}) // a finger may only start sound as it lifts
$('door').addEventListener('contextmenu',e=>e.preventDefault())
$('skip').addEventListener('click',()=>{wake();door.skip()});$('rules').addEventListener('click',()=>{wake();chalk()})
const doorway=makeDoorway({body:document.body,stage:$('stage'),canvas:$('sky'),calm}) // the picture has the page to itself until the chat comes in
const outside=(on,atOnce)=>{glass.stir();document.body.classList.toggle('outside',on);on?doorway.leave():doorway.enter(atOnce);for(const n of ['top','low','util','chat'])$(n).inert=on;$('door').inert=!on}
function drawPin(){ // a coin with the Super Atom's own shape turning inside it
  const c=$('pin'),n=c.width,g=c.getContext('2d'),h=n/2,held=door.phase==='opening',k=min(1,light(door.t)/.15),R=n*.40,glow=.25+.75*k
  g.clearRect(0,0,n,n);const halo=g.createRadialGradient(h,h,R*.8,h,h,h);halo.addColorStop(0,`rgba(255,206,128,${.16+.6*k})`);halo.addColorStop(1,'rgba(255,190,110,0)');g.fillStyle=halo;g.fillRect(0,0,n,n)
  const rim=g.createLinearGradient(h-R,h-R,h+R,h+R);rim.addColorStop(0,'#fff0c4');rim.addColorStop(.35,'#d79a45');rim.addColorStop(.62,'#8c5423');rim.addColorStop(1,'#ffd98f');g.fillStyle=rim;g.beginPath();g.arc(h,h,R,0,7);g.fill()
  const bowl=g.createRadialGradient(h-R*.3,h-R*.4,R*.1,h,h,R*.9);bowl.addColorStop(0,'#2f6a86');bowl.addColorStop(1,'#122536');g.fillStyle=bowl;g.beginPath();g.arc(h,h,R*.86,0,7);g.fill()
  const p=shadow4(calm?1:door.idle*.35+door.t*1.4),s=R*.44;g.lineCap='round';for(const [i,j] of cell24.edges){const w=(p[i][3]+p[j][3])*.25+.5;g.strokeStyle=`rgba(255,${190+50*w|0},${110+90*w|0},${(.22+.6*w)*(.6+.4*glow)})`;g.lineWidth=n*(.003+.006*w);g.beginPath();g.moveTo(h+p[i][0]*s,h-p[i][1]*s);g.lineTo(h+p[j][0]*s,h-p[j][1]*s);g.stroke()}
  if(k>0){g.strokeStyle='#fff6dc';g.lineWidth=n*.018;g.beginPath();g.arc(h,h,R*1.07,-PI/2,-PI/2+2*PI*k);g.stroke()}
}
// What changes the moment the place is yours, and again when its sky arrives.
// One cut, to a place close behind the one who is yours (ring.mjs). A person who has turned the picture round keeps what they turned it to.
function comeIn(){const at=bare&&!trip&&look.home&&inside(worlds[here].key,A().s.tick,shape());if(!at)return;bare=stand(self().x,rival().x,...at,shape());eye.hold(bare);look.jump();cut=true;oldEye=null}
const LESSON=8;let arrived=false,lesson=0,thumb=Infinity;function threshold(){ // on a phone the two moves stand in the picture until your thumb has flown, eight seconds at most
  if(lesson&&time>Math.min(lesson,thumb+.6)){lesson=0;document.body.classList.remove('lesson')}
  if(!door.inside){drawPin();return}
  if(!welcomed){welcomed=true;comeIn();outside(false);ears.ring([293.66,440,587.33,880]);document.activeElement?.blur?.()
    note(`You're in, and ${who[me]} is yours whenever you like. `+(touch?'Your left thumb flies. On the right, flick to strike, drag slowly to look round.':'Drag to strike, W A S D to fly, right drag to look.')+` Or just tell me what to do: “slam down”, “charge up”${training?'':' or “take us to Lantern Reach”'}.`,[{call:'door(15, 1)',out:'3',unit:'yours',code:doorText,says:'The light had been travelling for 0.15 seconds on this world’s clock. One hundredth less and it would have gone back.'}])
    if(touch){$('whisper').textContent='Your left thumb flies. On the right, flick to strike.';lesson=time+LESSON;document.body.classList.add('lesson')}
    else if(!document.body.classList.contains('alone'))$('whisper').textContent=`${who[me]} is yours. Drag to strike, W A S D to fly.`} // over the fight one line, in the chat all of it
  if(!arrived&&door.t>5.6&&time>captionOff){arrived=true;caption(worlds[here].name,4);ears.ring([146.83,220,293.66,440],.12,.16,4)}
}
// A quick drag is a cut, and how fast and in what shape is up to your hand. A slower one looks around.
const ink=$('ink'),line=$('trace');let draw=null,turning=false
const spotOf=e=>{const b=$('stage').getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top,b.width,b.height]}
const cutBy=p=>{const s=touch?120:180;hand.stroke=p.map(q=>[q[0]/s,-q[1]/s,q[2]]);mineNow()}
const heard=a=>{if(a?.tap){hand.stroke=[[0,0,0],[.02,0,.12]];mineNow()}else if(a?.strike)cutBy(a.strike)}
function showHands(){ // the picture of what your fingers are doing, straight away
  const p=draw?.p??look.ink,s=look.stick,on=!!s&&(mine||s.on);ink.style.opacity=p?1:0;if(p)line.setAttribute('points',p.slice(-90).map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' '))
  pad.x=pad.y=0;hand.boost=false;$('stick').style.opacity=on?1:0;if(!on)return
  const l=hypot(s.dx,s.dy),k=min(1,l/52);if(lesson&&mine&&l>8)thumb=min(thumb,time);if(l){pad.x=s.dx/l*k;pad.y=-s.dy/l*k}hand.boost=l>64;$('stick').style.left=s.x+'px';$('stick').style.top=s.y+'px';$('knob').style.transform=`translate(${pad.x*46}px,${-pad.y*46}px)`;$('stick').classList.toggle('fast',hand.boost);mineNow()
}
$('sky').addEventListener('pointerdown',e=>{
  wake();const [x,y,w,h]=spotOf(e);$('sky').setPointerCapture(e.pointerId);document.activeElement?.blur?.()
  if(e.pointerType==='touch'){heard(look.down(e.pointerId,x,y,e.timeStamp/1000,{w,h}));showHands();return}
  rightDrag(e);if(e.button!==2)begin(e)
})
// The right mouse button looks. It is one more finger, with a name of its own.
function rightDrag(e){if(e.pointerType!=='mouse')return;const on=!!(e.buttons&2),[x,y,w,h]=spotOf(e),t=e.timeStamp/1000;if(on&&!turning)look.down('mouse',x,y,t,{w,h,look:true});else if(turning)look.move('mouse',x,y,t);if(turning&&!on)look.up('mouse',t);turning=on}
function begin(e){if(draw)return;const [x,y]=spotOf(e);draw={id:e.pointerId,at:e.timeStamp,p:[[x,y,0]]};line.setAttribute('points','');ink.style.opacity=1}
$('sky').addEventListener('pointermove',e=>{
  const all=e.getCoalescedEvents?.(),list=all?.length?all:[e]
  if(e.pointerType==='touch'){for(const c of list){const [x,y]=spotOf(c);heard(look.move(e.pointerId,x,y,c.timeStamp/1000))}showHands();return}
  rightDrag(e);if(e.pointerType==='mouse'&&e.button===0)(e.buttons&1?begin:lift)(e)
  if(draw?.id!==e.pointerId||e.button>=0)return
  for(const c of list){const [x,y]=spotOf(c);if(draw.p.length>=3000)draw.p=draw.p.filter((_,i)=>i%2===0);draw.p.push([x,y,max(draw.p.at(-1)[2],(c.timeStamp-draw.at)/1000)])}
  showHands()
})
const lift=e=>{wake()
  if(e.pointerType==='touch'){if(e.type==='pointercancel')look.drop(e.pointerId);else heard(look.up(e.pointerId,e.timeStamp/1000,{watching:!mine}));showHands();return}
  if(e.type==='pointercancel'){if(turning)look.drop('mouse');turning=false}else rightDrag(e)
  if(draw?.id!==e.pointerId||e.type==='pointerup'&&e.button===2)return
  const p=draw.p,far=p.reduce((m,q)=>max(m,hypot(q[0]-p[0][0],q[1]-p[0][1])),0);draw=null;showHands()
  if(e.type!=='pointercancel'){if(far<9)heard({tap:true});else cutBy(p)}
}
for(const t of ['pointerup','pointercancel'])$('sky').addEventListener(t,lift)
$('sky').addEventListener('contextmenu',e=>e.preventDefault())
$('sky').addEventListener('wheel',e=>{e.preventDefault();look.zoom(exp(max(-600,min(600,e.deltaY*(e.deltaMode===1?16:1)*(e.ctrlKey?6:1)))*.0012))},{passive:false})
const deeds=['ask','mend','give','tag','join'],touching=[];addEventListener('blur',()=>touching.forEach(down=>down.clear()))
for(const b of document.querySelectorAll('[data-do]')){
  const d=b.dataset.do;if(training?d==='leave':['give','tag','join'].includes(d))b.hidden=true // no friend here to give to, or no other world to fly to
  const down=new Set(),on=e=>{e.preventDefault();wake();down.add(e.pointerId??'key');if(d==='leave'){leave();return}mineNow();if(d==='guard')hand.guard=true;else if(d==='gather')hand.gather=true;else if(d==='bear')hand.bear=true;else if(deeds.includes(d))hand.act=d;else if(d==='rise'||d==='fall')hand.rise=d==='rise'?1:-1;else if(d==='grab'){hand.grab=time+.35;hand.call=true}else{hand.power=d;hand.held=d}},off=e=>{if(e.type==='blur')down.clear();else down.delete(e.pointerId??'key');if(down.size)return;if(hand.held===d)hand.held=null;if(d==='guard')hand.guard=false;if(d==='gather')hand.gather=false;if(d==='bear')hand.bear=false;if(d==='grab')hand.call=false;if(hand.act===d)hand.act=null;if(d==='rise'||d==='fall')hand.rise=0}
  b.addEventListener('pointerdown',on);for(const t of ['pointerup','pointercancel','pointerleave'])b.addEventListener(t,off)
  b.addEventListener('keydown',e=>{if((e.code==='Space'||e.code==='Enter')&&!e.repeat)on(e)});b.addEventListener('keyup',off);b.addEventListener('blur',off);touching.push(down)
}
const cutsOn=[[[0,0,0],[1,-.2,.11]],[[0,0,0],[-1,-.2,.11]],[[0,0,0],[.2,1,.11]],[[0,0,0],[0,-1,.11]]];let cutNow=0
const pads=makePad({glide:!/[?&]pad=old\b/.test(location.search)});let stickNow=null,gone=1/60,own=-1
// Rule: the first controller somebody presses is yours, unless you are already flying with the keys. Every other one is its own person.
// Until then the first one lying there may look around, and that takes nothing.
const free=(g,i)=>!!g?.connected&&desk.seatOf('pad '+i)===null,awake=(g,i)=>free(g,i)&&([...(g.buttons??[])].some(b=>b?.pressed)||[...(g.axes??[])].slice(0,2).some(v=>abs(v)>.6))
// The buttons on the screen are named after whatever is in your hands: the controller while you use it, the keys again when you type.
let inHand='';const call=id=>{if(id===inHand)return;inHand=id;const n=id?padNames(id):null;for(const b of document.querySelectorAll('#acts [data-do]')){const s=b.querySelector('small');if(!s)continue;s.dataset.key??=s.textContent;s.textContent=n?n[b.dataset.do]??'':s.dataset.key}}
addEventListener('keydown',()=>call(''))
function readPad(){ // once a frame, whoever is playing
  let all=[];try{all=[...(navigator.getGamepads?.()??[])]}catch{} // a page inside another page may not be allowed to ask
  const keyed=mine&&own<0&&time-touched<12;if(!all[own]?.connected)own=keyed?-1:all.findIndex(awake)
  const at=own>=0?own:keyed?-1:all.findIndex(free),g=stickNow=pads.read(all.map((p,i)=>i===at?p:null),door.inside,gone);if(g.hold!==null)press(g.hold);if(!door.inside)return
  way.pads(all,{skip:[own],forward:shot?[sin(shot.yaw),0,-cos(shot.yaw)]:null})
  if(g.stroke)hand.stroke=g.stroke==='next'?cutsOn[cutNow++%4]:g.stroke;if(g.power==='hurl'&&(self().hold||g.let||len(sub(rival().x,self().x))<HANDY||A().within(self().i)))hand.grab=time+.35;else if(g.power&&!(g.power==='hurl'&&g.take&&A().arms()?.wants(self())))hand.power=g.power; // the same button takes the nearest thing: them if they are close, a saber that lies loose if your hand is empty, a piece of the city if not
  if(g.active){if(!inHand)talk(false);call(all[own>=0?own:at]?.id||'pad');wake();mineNow()}if(g.chat){wake();talk(!glass.open)}if(g.view){wake();nextCamera()}if(mine&&(g.look[0]||g.look[1]))touched=time;if(g.leave){wake();leave()}
}
const HANDY=18;let held0=false // m: this close, the grabbing button means them
function hands(first){ // what you ask for, in the world's own directions
  if(!mine)return null
  const f0=self()
  const g=stickNow,k=c=>keys.has(c)?1:0,yaw=shot?.yaw??PI/2
  const x=k('KeyD')-k('KeyA')+pad.x+(g?.x??0),z=k('KeyW')-k('KeyS')+pad.y+(g?.y??0),y=k('Space')-k('KeyC')+hand.rise+(g?.rise??0)
  const out={move:[sin(yaw)*z+cos(yaw)*x,y,-cos(yaw)*z+sin(yaw)*x],boost:!!(k('ShiftLeft')||k('ShiftRight')||hand.boost||g?.boost),guard:!!(k('KeyF')||hand.guard||g?.guard),gather:!!(k('KeyG')||hand.gather||g?.gather),bear:!!(k('KeyZ')||hand.bear),stroke:null,power:null,act:k('KeyR')?'ask':k('KeyV')?'give':k('KeyX')?'mend':k('KeyB')?'tag':k('KeyN')?'join':hand.act??g?.act??null}
  if(self().seam)out.lean=hand.held==='beam'||keys.has('Beam')||g?.lean?1.7:.75 // held light: keep the beam down to push, let up to cool
  const dim=k=>!self().seam&&self().charge<price[k]&&!(k==='beam'&&A().s.phase==='fight'&&onto(A().s,self())) // too little light for it. A beam somebody still holds takes your hands for next to none, as the chat says too
  if(first&&hand.power&&dim(hand.power))caption(touch?'Hold Gather to fill up. You have to stand still.':'Hold G to fill up. You have to stand still.',3)
  if(x||y||z||out.guard||out.gather||out.bear||out.act||hand.stroke||hand.power)steered=time
  // A press a moment early is kept until it can land. One that cannot work says why, and is let go.
  if(first)for(const k of ['stroke','power']){
    if(hand[k]!==asked[k]){asked[k]=hand[k];asked[k+'Age']=0}if(!hand[k])continue
    const s=A().s,f=self(),over=s.phase!=='fight',why=(f.down>0?1:0)|(k==='stroke'&&(f.act||f.wait>0||f.step)?2:0)|(over?4:0)|(k==='power'&&dim(hand.power)?8:0),fate=fateOf(min(255,asked[k+'Age']++),why)
    if(fate===2)continue;if(fate===1)out[k]=hand[k];else if(fate===3&&over&&time>captionOff&&!(s.phase==='mend'&&s.time-s.phaseAt>1.2))caption('Wait for the next round.',1.6);hand[k]=null}
  const q=self();if(acts.length&&fit(acts[0],q)){if(!obey(acts[0],out,{yaw,free:!(x||y||z),time}))acts.shift();touched=time}
  // The same button, kept down with an empty hand, calls: the saber flies to you, or the hand you lost does. With the guard up it lets go of what you hold.
  const D=A().arms();if(D&&(k('KeyJ')||hand.call||g?.take)&&(D.wants(f0)||f0.arms.calls>=0)&&!out.guard){out.call=true;out.stroke=null;hand.grab=0;steered=touched=time}
  else if(D&&first&&hand.grab>time&&out.guard&&!f0.hold&&D.armed(f0)&&len(sub(rival().x,f0.x))>=HANDY){out.let=true;hand.grab=0;steered=time}
  // Hands. Press once to take hold, again to throw. Hold on and fly down, and the ground gets both of you.
  if(first&&(hand.grab>time||f0.hold&&out.stroke)){if(f0.hold){out.throw=x||y||z?[...out.move]:true;out.stroke=null;hand.grab=0;steered=time}else if(!f0.act&&!f0.step&&f0.handWait<=0&&f0.down<=0){out.grab=true;out.stroke=out.power=null;hand.grab=0;steered=time}}
  if(f0.hold&&!held0&&!A().s.aloft&&time>captionOff){held0=true;caption(touch?'You have them. Hold Fall and take them down.':'You have them. Fly down hard and take them with you. Press again to throw.',3)}else if(!f0.hold)held0=false
  if(out.stroke&&out.bear)out.will=true // a blow thrown while you bear is a hardened one
  return out
}

// ------------------------------------------------------------- light and dust
const sparks=[],puffs=[],flashes=[],waves=[],arcs=who.map(()=>[])
const spark=(x,v,life,w,c,drag=.6,fall=9)=>{if(sparks.length<1300)sparks.push({x:[...x],v,life,age:0,w,c,drag,fall})}
const puff=(x,v,size,grow,life,c,thick=.5)=>{if(puffs.length>240)puffs.shift();puffs.push({x:[...x],v,size,grow,life,age:0,c,thick,k:r()})}
// Every flash asks the light first: a second holds so much and no more, so no fight can strobe.
const flash=(at,power,color,life=.22)=>{if(flashes.length>=48){if(power<150)return;flashes.shift()}const g=keylight.flash({power,life:lasts(life)});flashes.push({at:[...at],power:power*g,color,life:lasts(life,g),age:0,g})}
const any3=k=>{const a=r()*2*PI,b=r()*2-1,c=sqrt(1-b*b);return [c*cos(a)*k,b*k,c*sin(a)*k]}
const dust=[[.6,.6,.6],[.75,.86,.9],[.55,.36,.24],[.9,.8,.62],[.62,.44,.26],[.5,.54,.6],[.72,.64,.54],[.8,.9,1]]
function show(e){ // one event from the law becomes light
  if(moment(e,{flash,spark,puff,any:any3,tint,feel:(a,b)=>{kick=max(kick,a);shake=max(shake,b)}}))return
  const at=e.at,hue=tint(e.by),E=e.energy??0,q=dust[e.mat??6]??dust[6],came=burst(e,{tint,body:i=>A().s.f[i]?.x??null,out:{spark,r},few:phone?.6:1})??sticks(e,{out:{spark,puff},body:i=>A().s.f[i]?.x??null,r})??heaved(e,{out:{spark,puff},r,few:phone?.6:1});if(came){kick=max(kick,came.kick);shake=max(shake,came.shake)}
  if(['hit','spring','soak','clash'].includes(e.type)){
    const k=min(1.6,sqrt(E/1.2e7)),mine_=e.type==='spring'?tint(e.to??1-e.by):hue,c=e.type==='clash'?[2.2,2,1.8]:mine_;flash(at,520*k+140,c.map(x=>x*1.4),.2+.12*k);kick=max(kick,.55*k);shake=max(shake,.9*k)
    const f=A().s.f[e.by??0].v,dir=unit(f);for(let i=0;i<34+70*k;i++){const s=any3(1),v=e.type==='soak'?s.map(x=>x*22):add(s.map(x=>x*(24+90*r()*k)),dir,40*r());spark(at,v,.25+.5*r(),.05+.05*r(),c.map(x=>x*(2+3*r())),1.6)}
    if(e.type!=='soak')for(let i=0;i<4;i++)puff(at,any3(9),1.4,14*k+5,.7,[.9,.9,.95],.18)
  }else if(e.type==='sunder'){ // a guard that a harder fist went through. It was light, so it goes as light, away from the blow
    const c=tint(e.to),v=unit(sub(at,A().s.f[e.by].x));flash(at,1500,c.map(x=>x*1.6),.3);kick=max(kick,.6);shake=max(shake,.9);ringPuffs(at,v,18,1);for(let i=0;i<110;i++){const s=any3(1);spark(add(at,s,2),add(s.map(x=>x*(30+60*r())),v,50*r()),.35+.6*r(),.06,(i%3?c:hue).map(x=>x*(2+3*r())),1.4,6)}
  }else if(e.type==='break'){for(let i=0;i<4;i++)puff(at,add(any3(6),[0,2,0]),1.2,5,1.2+r(),q,.4);const n=e.mat===1||e.mat===7?26:9;for(let i=0;i<n;i++)spark(at,any3(16+50*r()),.35+.6*r(),.045,e.mat===1?[1.3,1.6,1.7]:q.map(x=>x*1.5),.8,20);shake=max(shake,.16)}
  else if(e.type==='crumble'){const n=min(9,2+e.blocks/4);for(let i=0;i<n;i++)puff(add(at,any3(7)),add(any3(7),[0,2.5,0]),3,7,2.4+1.6*r(),q,.5);shake=max(shake,min(.4,e.blocks/90))}
  else if(e.type==='groan'||e.type==='fall'||e.type==='topple'){for(let i=0;i<10;i++)puff(add(at,any3(8)),add(any3(8),[0,1,0]),2.5,6,2.6,q,.45)}
  else if(e.type==='land'){puff(at,[0,1.4,0],1,3.4,1.1,q,.3);for(let i=0;i<3;i++)spark(at,add(any3(9),[0,7,0]),.3,.04,q)}
  else if(e.type==='crash'||e.type==='pelt'){flash(at,60,[1.5,1.2,.9],.12);for(let i=0;i<16;i++)spark(at,any3(34),.35,.05,[2.6,1.8,.9]);puff(at,any3(3),1,6,.9,q,.35)}
  else if(e.type==='splash'){splash(at,e.speed)}
  else if(e.type==='sonic'){const v=unit(A().s.f[e.by].v);ringPuffs(at,v,26,1);flash(at,90,[1.3,1.5,1.8],.16);kick=max(kick,.22)}
  else if(e.type==='beam'){flash(at,900,hue.map(x=>x*2),.4);kick=max(kick,.3);for(let i=0;i<40;i++)spark(at,any3(40),.4,.06,hue.map(x=>x*3))}
  else if(e.type==='burn'||e.type==='mirror'){flash(at,1300,hue.map(x=>x*2),.35);kick=max(kick,.6);shake=max(shake,.8);for(let i=0;i<90;i++)spark(at,any3(30+80*r()),.3+.6*r(),.06,hue.map(x=>x*(2+3*r())))}
  else if(e.type==='well'){flash(at,300,[1.6,.8,2.6],.5)}
  else if(e.type==='collapse'){flash(at,2600,[2,1.4,2.8],.5);kick=1;shake=1;for(let i=0;i<120;i++)spark(at,any3(60+130*r()),.4+.7*r(),.08,[2.4,1.5,3.4]);for(let i=0;i<12;i++)puff(at,any3(30),3,14,1.6,[.7,.62,.82],.35)}
  else if(e.type==='step'||e.type==='arrive'){flash(at,420,hue.map(x=>x*1.5),.25);for(let i=0;i<30;i++)spark(at,any3(18),.35,.06,hue.map(x=>x*3),3,0)}
  else if(e.type==='win'){flash(at,1500,[2.6,2,1.4],.6);kick=.8;shake=1;for(let i=0;i<220;i++)spark(at,any3(40+120*r()),.8+1.4*r(),.07,(r()<.5?hue:[1,.86,.6]).map(x=>x*(2+3*r())))}
  else if(e.type==='guard'&&arcs[e.by])arcs[e.by].ring=.001
  else if(e.type==='gather'){for(let i=0;i<26;i++){const d=any3(1);spark(add(at,d,9+6*r()),d.map(v=>-v*26),.42,.05,hue.map(x=>x*3),0,0)}}
  else if(e.type==='dive'){ // the long way down: one slow swell of light, a ring of dust along the ground and a column that stands after it
    const k=min(1.6,sqrt(E/1.2e7));flash(add(at,[0,3,0]),900*k,[2.4,1.7,1.1],.9);kick=1;shake=1
    for(let i=0;i<40;i++){const a=i/40*2*PI,o=[cos(a),0,sin(a)];puff(add(at,o.map(v=>v*4)),add(o.map(v=>v*(34+30*r())*k),[0,3+5*r(),0]),2.2,13*k,1.5+.9*r(),q.map((v,n)=>v*(.42+.28*r())),.42)}
    for(let i=0;i<9;i++)puff(add(at,[any3(3)[0],i*1.4,any3(3)[2]]),[any3(4)[0],16+22*r()*k,any3(4)[2]],2,7*k,2+1.2*r(),q.map(v=>v*(.4+.25*r())),.3)
    for(let i=0;i<150;i++){const a=r()*2*PI,u=25+85*r()*k;spark(at,[cos(a)*u,14+60*r(),sin(a)*u],.7+1.1*r(),.08,(i%3?q.map(v=>v*1.4):[3,1.7,.8]),.7,26)}}
  else if(e.type==='brink'){flash(at,700,hue.map(x=>x*1.3),.5);kick=max(kick,.25)}
  else if(e.type==='crackle'){flash(at,170,hue.map(x=>.5+x),.16);for(let i=0;i<9;i++)spark(at,any3(24),.25,.045,hue.map(x=>1.5+x*2),1.2,14)}
  else if(e.type==='tremor'){shake=max(shake,min(.5,e.radius/30));for(let i=0;i<8;i++){const a=i/8*6.283+r();puff(add(at,[cos(a)*e.radius*.6,.6,sin(a)*e.radius*.6]),[cos(a)*3,1.2,sin(a)*3],1,4,1,q,.28)}}
  else if(['seam-open','seam-warning','seam-reached','seam-burst','seam-away'].includes(e.type)){const k=thrown(e,{met:A().look(),tint,body:i=>A().s.f[i]&&add(A().s.f[i].x,[0,0,0]),r,out:{flash,spark,puff},few:phone?.6:1});if(k){kick=max(kick,k.kick);shake=max(shake,k.shake)}}
  else if(e.type==='seam-join'){flash(at,500,hue.map(x=>x*1.6),.3);for(let i=0;i<24;i++)spark(at,any3(26),.5,.06,hue.map(x=>x*3),2,0)}
  // What friends do. Each one is lit in the colours of the two who did it.
  else if(e.type==='release'){flash(at,3800,[2.6,2.3,1.8],.8);kick=1;shake=1.3;ringPuffs(at,[0,1,0],30,1.6);for(let i=0;i<190;i++)spark(at,any3(60+190*r()),.5+r(),.08,(i%3?[1.15,.95,.6]:hue).map(x=>x*(2+3*r())),1,3)}
  else if(e.type==='scatter'){flash(at,700,[1.8,1.5,1],.6);for(let i=0;i<80;i++)spark(at,add(any3(34),[0,6,0]),1+1.3*r(),.07,[2.4,1.7,.9],.7,-3)}
  else if(e.type==='tag'){flash(e.from,480,tint(e.to).map(v=>v*1.8),.3);flash(e.into,480,hue.map(v=>v*1.8),.3)} // the rest of it is in jumpin.mjs
  else if(e.type==='pair'){const k=min(1.6,sqrt(E/2e7)),c=tint(e.with);flash(at,900*k+200,hue.map((v,j)=>v+c[j]),.4);kick=max(kick,.6*k);shake=max(shake,.7*k);for(let i=0;i<50+60*k;i++)spark(at,any3(30+80*r()),.35+.5*r(),.07,(i%2?hue:c).map(x=>x*(2+3*r())),1.3)}
  else if(e.type==='join'||e.type==='part'){const c=tint(e.with),out=e.type==='part';flash(at,1300,hue.map((v,j)=>v+c[j]),.5);kick=max(kick,.4);for(let i=0;i<70;i++){const o=any3(1);spark(out?at:add(at,o,9),out?o.map(v=>v*46):o.map(v=>v*-26),.4,.07,(i%2?hue:c).map(x=>x*3),out?1.6:.2,0)}}
  else if(e.type==='bond'){for(let i=0;i<22;i++)spark(at,any3(9),.7,.05,(i%2?hue:tint(e.to)).map(x=>x*2.4),1,-2)}
  else if(e.type==='set'){flash(at,70,hue,.14);for(let i=0;i<7;i++)spark(at,any3(9),.25,.05,hue.map(x=>x*2.4),1,4)}
  else if(e.type==='pick'||e.type==='spill'){for(let i=0;i<12;i++)spark(at,any3(12),.35,.05,hue.map(x=>x*2.6),1.4,2)}
  else if(e.type==='pact'){flash(at,1100,[2.2,.12,.25],.7);kick=max(kick,.4);for(let i=0;i<60;i++)spark(add(at,any3(8)),any3(6),.8,.06,[2.6,.2,.35],.6,-1)}
  else if(e.type==='unbound'){flash(at,1200,hue.map(x=>x*1.6),.5);for(let i=0;i<80;i++)spark(at,any3(50+50*r()),.6,.06,i%3?hue.map(x=>x*3):[2.4,.2,.3],1,3)}
  else if(e.type==='seam-overheat'){for(let i=0;i<26;i++)spark(at,add(any3(12),[0,9,0]),.6,.06,[3,1.3,.4],1,2)}
}
const splash=(at,speed)=>{const k=min(1.8,speed/160);waves.push({at:[at[0],0,at[2]],age:0,k});for(let i=0;i<34*k+10;i++){const a=r()*2*PI,u=.4+r();spark([at[0],.4,at[2]],[cos(a)*18*k*u,(20+34*r())*k,sin(a)*18*k*u],1.1+r()*.6,.14,[.85,.95,1],.5,30)}for(let i=0;i<9;i++)puff([at[0],1,at[2]],add(any3(8*k),[0,9*k,0]),2,8,1.3,[.86,.93,1],.4)}
function ringPuffs(at,v,n,size){const a=unit(cross(v,[.3,1,.2])),b=cross(v,a);for(let i=0;i<n;i++){const t=i/n*2*PI,o=add(a.map(x=>x*cos(t)),b,sin(t));puff(add(at,o,2*size),add(o.map(x=>x*26*size),v,30),1.1*size,9*size,.55,[.95,.97,1],.3)}}
function age(dt){
  for(let i=sparks.length-1;i>=0;i--){const p=sparks[i];p.age+=dt;if(p.age>p.life||p.x[1]<-1&&!trip?.v){sparks[i]=sparks.at(-1);sparks.pop();continue}const k=exp(-p.drag*dt);p.v[0]*=k;p.v[1]=p.v[1]*k-(trip?.v?0:p.fall*dt);p.v[2]*=k;for(let q=0;q<3;q++)p.x[q]+=p.v[q]*dt}
  for(let i=puffs.length-1;i>=0;i--){const p=puffs[i];p.age+=dt;if(p.age>p.life){puffs.splice(i,1);continue}const k=exp(-1.8*dt);for(let q=0;q<3;q++){p.v[q]*=k;p.x[q]+=p.v[q]*dt}p.size+=p.grow*dt*exp(-p.age*1.8)}
  for(let i=flashes.length-1;i>=0;i--){flashes[i].age+=dt;if(flashes[i].age>flashes[i].life)flashes.splice(i,1)}
  for(let i=waves.length-1;i>=0;i--){waves[i].age+=dt;if(waves[i].age>5)waves.splice(i,1)}
}
const lamps=[]
let gust=0,tilted=[0,0,0]
const TILT=.33 // seconds
function drawLight(eyeAt,vel,dt){
  lamps.push(...near);const L=view.light,sun=L?L.color.map((c,k)=>c*.26+L.zenith[k]*1.1+L.horizon[k]*.18):[1,1,1]
  for(const f of flashes){const k=seenAt(f.age,f.life,f.g),wide=1.2+sqrt(f.power)*.32*(.7+.3*k),thin=spread(wide,len(sub(f.at,eyeAt)),eyeNow.ty);lamps.push({at:f.at,power:f.power*k*doorway.air,color:f.color});view.glow(f.at,f.at,wide,0,...f.color.map(c=>c*1.6*k*f.g*thin*sqrt(doorway.air)))}
  // A spark is a streak of the way it went in a thirtieth of a second, so one drawing meets the next, and a place it passes swells and sinks and is not struck. Its light is the same light, over a longer way.
  for(const p of sparks){const k=(1-p.age/p.life)*.6;view.glow(p.x,add(p.x,p.v,-.034),p.w*(.6+.6*k),7,p.c[0]*k,p.c[1]*k,p.c[2]*k)}
  for(const p of [...puffs].sort((a,b)=>hypot(...sub(b.x,eyeAt))-hypot(...sub(a.x,eyeAt)))){const k=min(1,p.age*9)*Math.pow((1-p.age/p.life),1.4);view.glow(p.x,p.x,p.size,2,p.c[0]*sun[0],p.c[1]*sun[1],p.c[2]*sun[2],p.thick*k*doorway.air*max(0,min(1,(hypot(...sub(p.x,eyeAt))-2)/7)))} // smoke right at the lens would only be a pale sheet over everything
  // air rushing past: always there, only seen when you move. Rule: a streak is the way the air goes by in LONG seconds, so it is long because you are fast, and it comes and goes with your speed, never with a picture.
  const LONG=.2,S=74;gust+=(len(vel)-gust)*(1-exp(-dt*5));if(gust>85){const sp=max(1,len(vel)),m=min(.55,(gust-85)/900),n=phone?46:90,half=vel.map(v=>v/sp*min(30,gust*LONG*.5));for(let i=0;i<n;i++){const p=[0,1,2].map(k=>{const s=seeds[i*3+k]*S-eyeAt[k]-base[k];return eyeAt[k]+(((s%S)+S)%S)-S/2}),d=hypot(...sub(p,eyeAt));if(p[1]<1&&!trip?.v)continue;const a=m*max(0,1-d/(S*.5));if(a>.004)view.glow(sub(p,half),add(p,half),.028,7,a,a*1.05,a*1.15)}}
}
// What stage.mjs draws with. Lamps and rings it asks for join the page's own.
const glowing=new Map,near=[],pen={ease:(key,v)=>{const w=glowing.get(key),dt=w?time-w.at:-1,k=dt<0||dt>.5?v:w.v+(v-w.v)*(1-exp(-dt*(v>w.v?16:6)));glowing.set(key,{v:k,at:time});return k},glow:(a,b,w,kind,...c)=>view.glow(a,b,w,kind,...(kind===0?c.map(v=>v*sqrt(doorway.air)):c)),cube:(...v)=>view.cube(...v),shell:(...v)=>view.shell(...v),sheet:q=>view.sheet({...q,light:q.light*sqrt(doorway.air)}),lamp:(at,power,color)=>near.push({at,power:power*doorway.air,color}),ring:(at,r,a)=>seen.push({at,r,a}),bend:(at,size,a,own=false)=>{if(wellsNow.length<2)wellsNow.push({at,size,a,own})}}
const tint=i=>looks[i]?.tint??(training?hues[3]:hues[i]??hues[3]),slot=i=>looks[i]?.slot??3
const seeds=Float64Array.from({length:660},r)
// What beams leave in the air (steam.mjs), the beat before a clash lands (quiet.mjs), and how dark it is meanwhile.
const trail=makeTrail({most:phone?56:150}),quiet=makeQuiet();let dark=0
function vapour(s,met,dt,real,eyeAt){
  if(trip?.v||training)trail.clear();else trail.step(s,met,dt*quiet.time,{tint});drawSteam(pen,trail.steam.puffs,{eye:eyeAt,shine:trail.shine,air:doorway.air})
  const goal=trip?.v?0:dusk(s.f,met,quiet.on);dark+=(goal-dark)*(1-exp(-real*(goal>dark?7:3.5)))
}
const rays={beam:drawBeam,draw:drawDraw,charge:drawCharge,seam:drawSeam,lay(){},hear:()=>false,meet(){},frame:s=>s,sway:()=>1,dim:k=>k,mark(){}}

// ------------------------------------------------------------- bodies
const spinOf=h=>[((h*73)%17)/17-.5,((h*37)%13)/13-.5,((h*91)%19)/19-.5]
function drawCity(a,lag,small,o=[0,0,0]){ // small: how large a loose block is drawn at a place (clearing.mjs). o: where this city stands, measured from where the picture is measured from
  const s=a.s,L=s.loose,back=(lag-1)*STEP*s.pace
  for(let n=0;n<L.n;n++){const j=n*3,vx=L.v[j],vy=L.v[j+1],vz=L.v[j+2],mode=L.mode[n],h=L.home[n],sp=hypot(vx,vy,vz),t=(mode===1?L.age[n]*4*exp(-L.age[n]*2.4):L.age[n]*(2+h%5))*min(1,sp/13),q=turnq(unit(spinOf(h)),t),near=small(L.x[j]+vx*back+o[0],L.x[j+1]+vy*back+o[1],L.x[j+2]+vz*back+o[2])
    if(near>.02)view.cube(L.x[j]+vx*back+o[0],L.x[j+1]+vy*back+o[1],L.x[j+2]+vz*back+o[2],1.97*near,q[0],q[1],q[2],q[3],L.id[n],mode===1?14:mode>1?46:max(0,34-L.age[n]*110),h>>3,mode===1?1:mode>1?slot(mode===99?L.by[n]:mode-2):3)}
  for(const q of s.slabs){if(view.smooth?.slab(s.grid,q,back,o))continue;const angle=q.angle+q.spin*back,t=turnq(q.axis,angle),c=cos(angle),d=sin(angle),at=add(add(q.at,o),q.v,back);for(const b of q.blocks){const o=b.o,out=o[0]*q.way[0]+o[2]*q.way[2],side=o[0]*q.axis[0]+o[2]*q.axis[2],flat=out*c+o[1]*d,x=at[0]+q.way[0]*flat+q.axis[0]*side,y=at[1]+o[1]*c-out*d,z=at[2]+q.way[2]*flat+q.axis[2]*side,near=small(x,y,z);view.cube(x,y,z,2*near,t[0],t[1],t[2],t[3],b.id,0,b.home>>3,3,true)}} // every block of a piece is told, however small: the closer picture knows them by their order
  if(!quiet.on)for(const q of s.shocks){const R=AIR*(s.time-q.born),k=exp(-(s.time-q.born)*5.5)*min(1,q.energy/7e5);if(k>.02)view.shell(add(q.at,o),max(.5,R),[1,1.05,1.2],k*.9);if(!s.aloft&&q.at[1]<70&&q.energy>1e5&&R<200)seen.push({at:q.at,r:R,a:min(1.2,q.energy/9e5)*exp(-R/70)})}
  for(const b of s.beams)rays.beam(pen,b,{tint,calm,time,palm})
}
// What the world did for somebody awake, as it was written down (awaken.world.mjs), for as long as it can be seen.
const bent=[],rung=new Map(),shown=i=>{const f=i>=0?body(i):null;return f&&add(f.x,[0,.4,0])},notes=[392,440,494,587,659] // one note for each kind of thing the world does
function bending(s){
  for(const b of P.worlds[spot()].bends){
    const was=bent.find(q=>q.me===b.me&&q.did===b.did&&q.to===b.to&&q.law===b.law);if(was&&s.time-was.at<.05){Object.assign(was,b,{at:s.time});continue}
    bent.push({...b,at:s.time,age:0});if(bent.length>40)bent.shift()
    const l=len(sub(body(b.me).x,self().x)),k=dids.indexOf(b.did),key=b.me+b.did;if(l<90&&!(s.time-(rung.get(key)??-9)<.9)&&(rung.set(key,s.time),true))ears.ring([notes[k%5]*(k>9?2:k>4?1.5:1)],.045/(1+Math.pow((l/30),2)),0,.9)
  }
}
// Armour that came off a block at a time. A plate that came off whole is drawn by the body it came from, so its blocks are left out here.
function drawChips(s){for(const f of s.f)for(const c of f.chips){if(puppets[f.i].holds?.(c))continue;const k=c.still?0:c.age*9,q=turnq(unit(spinOf(c.cell.x*7+c.cell.y*13+c.cell.z*3+1)),k);view.cube(...c.x,.23,...q,puppets[f.i].paint[c.id===5?1:0],max(0,50-c.age*70),90,slot(f.i))}}
const seen=[],wellsNow=[],linger=makeLinger()
// Where somebody's open hand is in this picture: light leaves from there.
function palm(i){const f=A().s.f[i],p=puppets[i];return f&&p?.palm&&prev[i]?lerp(prev[i],f.x,acc/STEP).map((v,k)=>v+p.palm[k]):null}
// Light in the hands, and light held between them.
function drawHeld(s,eye,dt=0){
  const q=A().feel(),at=i=>s.f[i]&&lerp(prev[i],s.f[i].x,acc/STEP);if(q)rays.charge(pen,q,{at,door:i=>s.f[i]?.door??0,tint,calm,time,eye})
  for(const f of s.f)if(f.draw)rays.draw(pen,{at:lerp(prev[f.i],f.x,acc/STEP),face:f.face,age:f.draw.age,whole:DRAW,hue:tint(f.i),calm,time})
  const met=A().look();for(const q of met)rays.seam(pen,q,{tint,calm,time,after:q.gone?quiet.after(q.over):0,body:i=>s.f[i]&&at(i),palm})
  if(trip?.v||training)jumps.clear();else{const news=jumps.step(dt*quiet.time,s);if(news){show(news);crier.hear([news],s)}drawJumps(pen,jumps,{at:i=>s.f[i]&&!s.f[i].out?at(i):null,tint,calm,time})}
  const t=A().together();if(t)drawFriends(pen,t,{at:i=>{const f=s.f[i];return !f||f.within>=0||f.out?null:lerp(prev[i],f.x,acc/STEP)},tint,calm,time})
  rays.lay(s,{...pen,more:{time,dt,eye,air:doorway.air,clashes:met,charge:q,friends:t,at,hand:i=>puppets[i]?.hand,figure:i=>puppets[i],flesh:view.flesh,head:i=>puppets[i]?.head?.at,bone:i=>puppets[i]?.pose?.bone,who:i=>String(who[i]).toLowerCase(),tint}})
}
// Your rival's name rides above their head. When they leave the picture it waits at the edge they left by.
// Great words over the fight have that place for as long as they stand there: they often say the very same name.
const fallen=training?null:makeFallen(puppets),stray=$('stray')
// Your own saber, when it is somewhere you cannot see: one small arrow at the edge, in its colour. Nothing while it is in the picture.
let astray=null;function lost(s,lag){const D=A().arms(),t=D?.things[self().i];astray=t&&t.by<0&&door.inside?fallen.place(s,t.n,{lag,at:i=>s.f[i].x}):null}
function point(){
  const p=astray&&view.project(astray),q=p&&edge(p,{w:$('stage').clientWidth,h:$('stage').clientHeight,whole:doorway.whole/shape(),over:doorway.over});stray.style.opacity=q?1:0
  if(q){stray.style.color=`rgb(${tint(self().i).map(c=>min(255,Math.round(150+105*c))).join()})`;stray.style.transform=`translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-50%) rotate(${q.turn.toFixed(3)}rad)`}
}
// The voice above the fight and what each blow took off (crier.mjs). A line somebody asked for in the chat, or great words over the fight, come first.
const crier=makeCrier({full:shellSize}),board=makeBoard({line:$('crier'),hurts:$('hurts')})
const onGlass=at=>{const p=view.project(at);return p.w<.5?null:{x:(.5+.5*p.x*doorway.whole/shape()*doorway.over)*$('stage').clientWidth,y:(.5-.5*p.y*doorway.over)*$('stage').clientHeight}}
function cry(dt,s,pair,lag){
  if(trip?.v||!arrived||lesson){crier.clear();board.draw(null);return}
  if(crier.step(dt,s,{pair,seam:A().look().find(q=>!q.gone)??null,heat:i=>hots[i].k,busy:time<captionOff||glass.busy}))glass.yield()
  board.draw(crier,onGlass,i=>s.f[i]&&lerp(prev[i],s.f[i].x,lag))
}
const mark=$('mark');function tag(at,gap,name){
  if(!at){mark.style.opacity=0;return}
  const p=view.project(add(at,[0,4.3,0])),W=$('stage').clientWidth,H=$('stage').clientHeight,g=p.w<.5?-1:1,px=(.5+.5*p.x*g*doorway.whole/shape()*doorway.over)*W,py=(.5-.5*p.y*g*doorway.over)*H
  const x=max(44,min(W-44,px)),y=max(116,min(H-176,py)),out=g<0||abs(px-x)+abs(py-y)>30
  mark.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;mark.style.opacity=time<captionOff&&y>words.top&&y-40<words.end?0:1;mark.classList.toggle('out',out);mark.classList.toggle('draw',!!rival().draw);if(mark.firstChild.textContent!==name){mark.firstChild.textContent=name;mark.firstChild.style.color=name===names[0]?'#a6ece9':''}mark.lastChild.textContent=gap<1000?`${gap.toFixed(0)} m`:''
}
// How far the window through a wall has opened for each fighter. It opens quickly and closes slowly.
const opened=who.map(()=>0);function through(i,lens,at,dt){
  const v=sub(at,lens),l=len(v),n=Math.ceil(l/1.1);let shut=0;for(let k=0;k<n&&!shut;k++){const t=k/n;if(l*(1-t)<WALL)break;if(solidAt(add(lens,v,t)))shut=1}
  return opened[i]+=(shut-opened[i])*(1-exp(-dt*(shut?11:4)))
}
// A wall right before the lens, whoever it hides, is cut open too.
let roomy=0,stoodAt=null;const elbow=(eye,f,r,tx,ty,folk,dt)=>{const share=at=>crowd(at,{f,r,tx,ty},folk,solidAt),on=stoodAt&&dt>0?sub(eye,stoodAt).map(v=>v*min(12,.25/dt)):[0,0,0],k=wider(max(share(eye),len(on)>.5&&len(on)<20?share(add(eye,on)):0));stoodAt=eye;return roomy+=(k-roomy)*(1-exp(-dt*(k>roomy?14:2.5)))}
// The way somebody came is one line: a thin bright one, with a veil of their colour round it. Two who fight cross their own lines many times a second, and a veil as bright as the line would beat like a lamp.
// Between worlds that line is the way through space (T.rib), and the path inside the arena is left out. On the ground it grows again from nothing.
const VEIL=.45,hots=who.map(()=>makeHot()),caked=makeCaked();let ashore=-9
function drawFighter(i,f,x,dt,{trail=true,far=0,foe=null}={}){
  const hue=tint(i),sp=hypot(...f.v),a=arcs[i],guard=f.guard>=0,mendLow=0
  puppets[i].draw(view,f,x,{dt,time,...mood(f),foe})
  caked.draw(view,f,{x,bones:puppets[i].bones,dt,time,calm,few:phone?.6:1,out:{spark,puff}})
  if(f.joined)puppets[f.joined.with].draw(view,f,x,{dt,time,bare:true}) // two in one body: it wears what both of them wear
  const w=max(2.4,far*.012);view.glow(x,x,w,0,hue[0]*.10,hue[1]*.10,hue[2]*.10)
  const L=view.light,l=eyeNow;if(L&&puppets[i].head){const p=puppets[i].head,face=faces[i].face({head:p,px:view.gl.canvas.clientHeight/2/l.ty/max(1,len(sub(p.at,l.at))),gain:L.gain,dim:rays.dim(keylight.dim),eye:l.at})
    for(const c of face.cubes)view.cube(...c.at,c.size,...face.q,coats.eyes.plate,0,128,i|8);for(const g of face.strokes)view.glow(g.a,g.b,g.width,4,...g.color);for(const h of face.halos)view.glow(h.a,h.b,h.width,0,...h.color);if(far<EYES)lamps.push(face.lamp)}
  // the push behind you
  if(sp>70){const d=f.v.map(v=>-v/sp),l=min(16,sp*.03);for(const s of [-.26,.26]){const side=cross([0,1,0],f.face),p=add(add(x,side,s),d,1);view.glow(p,add(p,d,l),.16+.1*sin(time*17+s*9),4,...hue.map(c=>c*2.4));view.glow(p,add(p,d,l*.5),.7,0,...hue.map(c=>c*.8))}}
  if(trail&&f.trail.length>3){const T=f.trail,n=T.length;for(let k=1;k<n;k+=1){const p=T[k-1],q=k===n-1?[...x,p[3]]:T[k],u=k/n,b=u*u*min(1,p[3]/170)*min(1,(time-ashore)/.6);if(b<.02)continue;view.glow(p,q,.10+.42*u,5,...hue.map(c=>c*b*VEIL));if(u>.5)view.glow(p,q,.045,6,2*b,2*b,2*b)}}
  // the blade is light, and it leaves its path in the air
  const hot=f.act?(f.act.live?1:.45):guard?.6:0;a.hot=(a.hot??0)+(hot-(a.hot??0))*(1-exp(-dt*16));const H=puppets[i].hand,P=puppets[i].tip
  const has=f.arms?puppets[i].wields??-1:i,glint=has>=0?tint(has):hue;a.on=has<0?0:min(1,(a.on??1)+dt*7) // whoever holds it, a saber keeps the colour of the one it belongs to
  if(has>=0)drawBlade(pen,H,P,{hue:glint,eye:eyeNow.at,hot:a.hot,on:a.on*(puppets[i].steel??puppets[i].figure?.steel??1)})
  if(puppets[i].smear){if(has>=0)for(const l of puppets[i].smear())view.glow(add(x,l.a),add(x,l.b),l.wide,l.sort,...glint.map(c=>c*(l.sort===4?1.15:.5)*l.k*a.hot))} // the way the blade truly went between two drawn poses
  else{a.push({p:sub(P,x),m:sub(lerp(H,P,.55),x),at:time,hot:f.act?.live?a.hot:0});while(a.length&&time-a[0].at>.17)a.shift()
  for(let k=1;k<a.length;k++){const q=a[k],b=q.hot*(1-(time-q.at)/.17);if(b>.03){view.glow(add(x,a[k-1].p),add(x,q.p),.24,4,...hue.map(c=>c*1.9*b));view.glow(add(x,a[k-1].m),add(x,q.m),.6,0,...hue.map(c=>c*.8*b))}}}
  if(guard){const fresh=max(0,1-f.guard/.1),c=hue.map(x=>x*(.35+2.4*fresh));view.glow(x,x,2.3+.5*fresh,3,...c);view.shell(x,2,hue,.5+2*fresh)}
  // No air, no sound: the cone thins out with height, and coming in fast the air burns.
  const T=trip?.v?trip:null,wind=T?add(f.v,T.dir,T.w):f.v,rush=T?len(wind):sp,near=T&&worlds[T.now.u>.5?T.to:T.from],thick=T?exp(-max(0,height(near,add(base,x)))/(near.air*.2)):1
  if(rush>AIR&&thick>.05){const d=wind.map(v=>v/rush);view.shell(add(x,d,2),46,[.8,.95,1.2],.17*thick,laws.cone(rush),d)}
  if(!T){hots[i].step(x,f.v,dt);drawHot(pen,hots[i],x,f.v,{time,i,dt,calm,out:{spark,puff,any:any3,r}})}else hots[i].clear()
  const heat=T&&T.t>6?min(1,thick*Math.pow((rush/420),2)*1.4):0
  if(heat>.02){const d=wind.map(v=>v/rush),n=sin(time*17+i*3)*.12+1;view.shell(add(x,d,.5),2.1*n,[3.2,1.5,.6],1.5*heat);view.glow(add(x,d,1.2),add(x,d,-9*n),1.5,0,2.4*heat,.9*heat,.3*heat);view.glow(add(x,d,.6),add(x,d,-26*n),.55,1,1.8*heat,.8*heat,.35*heat);if(r()<heat*.7)spark(add(x,any3(1.2)),add(d.map(v=>-v*60),any3(16)),.5,.05,[3,1.6,.6],1,0)}
}

// ------------------------------------------------------------- the trip
const why={throw:n=>`Faster than sound. On to ${n}`,round:n=>`A new round. On to ${n}`,time:n=>`On to ${n}`}
function leave(to=(here+1)%worlds.length,cause_='asked'){ // they climb first, and they fight on the way up
  if(trip||training||to===here||!door.inside)return;chalk(false);door.rush();trip={to,from:here,why:cause_,phase:'climb',t:0,home:0};stayed=false;A().s.lift=true
  caption(why[cause_]?.(worlds[to].name)??`Leaving ${worlds[here].name}`,2.6)
}
// Where a person says to go wins over where the fight was going by itself. While they climb the way can still change.
// Between worlds it cannot, so that place is the next one after this. Returns what to tell them, or nothing if they are on it already.
function instead(to){
  const T=trip,name=worlds[to].name;if(T.why==='asked'||to===T.to)return ''
  if(T.v){T.next=to;T.then=false;return `We are between worlds. We go on to ${name} as soon as we land in ${worlds[T.to].name}.`}
  if(to===here){stayHere();return `Staying in ${name} until you say go.`}
  T.to=to;T.why='asked';caption(`On to ${name}`,2.6);return `Then we go to ${name}.`
}
function stayHere(){ // still climbing: they come back down. Already between worlds: they stay in the next one.
  if(trip?.v){trip.then=true;trip.next=undefined;return}if(trip){trip=null;A().s.lift=false}stayed=true
}
// Is it time? The rule in rattle/src/lib.rt decides from two bytes. Whatever asks them to stay is a 4.
function settle(s,dt){
  if(trip){trip.t+=dt;if(clear(s)||trip.t>CLIMB)launch();return}
  if(!door.inside||!door.settled||training)came=s.time
  const off=s.minds.some((m,i)=>!m&&!(mine&&i===me)),hold=training||stayed||off||door.peeking||s.phase!=='fight'||s.seams.length>0
  const go=ways[roam(whole8(s.time-came),hold?4:cause(s.events,s))];if(go!=='stay')leave((here+1)%worlds.length,go)
}
const plain=w=>w/sqrt(1+Math.pow((w/C),2)) // the voyage's speed is counted on the travellers' clock. This is the same speed on a clock at home.
// Everything loose in the air keeps its place and its speed when the ruler and the frame change. The lens keeps its place beside you.
function rebase(next,frame){const d=sub(base,next);for(const p of [...sparks,...puffs]){p.x=add(p.x,d);p.v=sub(p.v,frame)}for(const f of flashes)f.at=add(f.at,d);base=next;keep();tale.drop();telltale=false;if(bare){bare={...bare,x:add(bare.x,sub(self().x,stood))};eye.hold(bare);look.jump();shot=laid(0,self().x,rival().x)}}
// The fight goes over whole, and so do the two paths. What the world was just doing for somebody goes on.
function bring(from,to,how){const a=cities[from]??air,b=cities[to]??air,late=b.s.time-a.s.time;carry(a,b,how);P.move(from,to);for(const q of bent)q.at+=late}
function launch(){
  const T=trip,s=A().s,mid=lerp(s.f[0].x,s.f[1].x,.5),rise=(s.f[0].v[1]+s.f[1].v[1])/2,from=add(worlds[here].top,mid)
  const V=voyage(from,add(worlds[T.to].top,[0,OVER,0]),{seconds:32,start:max(45,min(320,rise)),end:64,side:T.to>here?1:-1}),frame=[0,plain(V.at(0).v),0],by=sub(MIDDLE,mid)
  bring(here,cities.length,{by,frame});Object.assign(T,{v:V,phase:'sky',t:0,rib:s.f.map(()=>[]),fast:false});sail(1);rebase(T.zero,frame)
}
function land(){
  const T=trip,frame=[0,plain(T.v.at(T.v.seconds).v),0],by=[0,OVER-MIDDLE[1],0];here=T.to;bring(cities.length,here,{by,frame});trip=null;ashore=time;foe.as(schools[here%schools.length][1]);if(!mine)A().s.minds[me]=wits[here];rebase(worlds[here].top,frame);keylight.move(worlds[here].key);came=A().s.time;stayed=!!T.then
  caption(worlds[here].name,3);news(`Welcome to ${worlds[here].name}. That took you ${T.v.seconds} seconds. At home ${T.home.toFixed(0)} went by, because you were close to the speed of light.`,[lawRow('clock')]);if(T.next!==undefined)leave(T.next)
}
// One step of the way, on the clock of the fight itself. When a hard blow slows them, it slows everything they see.
function sky(dt){
  const T=trip;T.t=min(T.v.seconds,T.t+dt);const w=T.v.at(T.t).v;T.home+=dt*sqrt(1+Math.pow((w/C),2))
  if(w>AIR!==T.fast){T.fast=w>AIR;ears.play({type:'sonic',at:self().x,by:me,speed:w},ear())} // through the speed of sound, up and later down
  if(T.t>=T.v.seconds)land()
}
// Where the moving arena is in this very picture, between one step and the next.
function sail(lag){const T=trip,V=T.v,t=max(0,T.t-(1-lag)*STEP*air.s.pace),n=V.at(min(V.seconds,t+.02)),b=V.at(max(0,t-.02));T.now=V.at(t);T.dir=unit(sub(n.x,b.x));T.w=T.now.v;T.zero=sub(T.now.x,MIDDLE)}

// ------------------------------------------------------------- one picture
// The clock of the town you can see. A town only runs while its fight does, so on a trip the one you left runs on
// from where it stopped, and the one ahead counts up to the moment you land in it.
const clockOf=c=>{const t=cities[c].s.time,T=trip;return !T?.v?t:c===T.to?t-(T.v.seconds-T.t):t+max(0,T.t-8)}
const ear=()=>({x:oldEye?sub(oldEye,base):[0,60,0],v:self().v,right:shot?[cos((seenBy??shot).yaw),0,sin((seenBy??shot).yaw)]:[1,0,0]})
const hush=makeHush();let waits=false,still=false // after a last blow the lens stands still, and then goes on from there
// Two lights are pushing against each other, and one of them is yours.
let met2=false
const beside=new WeakSet,meeting=()=>{const met=A().look();return A().s.seams.some((q,i)=>{const l=met[i].lines;if(l.length>1&&l.some(l=>l.id===self().i))beside.add(q);return beside.has(q)})} // once beside it, you stay until its light has folded shut and hit
// And when one of the two is losing, it goes round behind that one's shoulder (over.mjs). With less motion it stays where it is.
const behind=makeOver();let stands=null
function shoulder(dt,h,r,eye){
  const a=self(),b=rival(),k=A().look().findIndex((q,i)=>beside.has(A().s.seams[i])&&q.who.some(w=>w.id===a.i)),met=A().look()[k];if(calm)return null
  const q=behind.step(dt,met?{at:met.at,v:A().s.seams[k].it.s.v,who:met.who,over:met.over}:null,{id:a.i,x:h},{id:b.i,x:r},bare.yaw);stands=q.who;if(q.turned)eye.hold(bare);return {away:q.who===b.i,near:q.near}
}
const solidAt=p=>!A().s.aloft&&(p[1]<0||!!A().s.grid.get(floor(p[0]/CELL+X/2),floor(p[1]/CELL),floor(p[2]/CELL+Z/2))),lookAt=(real,h=self().x,r=rival().x)=>{if(!hush.lens){still=true;return bare}if(waits&&!door.t)return bare;waits=false;if(still){still=false;eye.hold(bare)}const dt=real*hush.lens*(mine||star!==me?1:slowly(door.t)),slow=v=>v.map(q=>q*door.pace*hush.lens),H={x:h,v:slow(self().v)},R={x:r,v:slow(rival().v)};const side=meeting(),by=side&&!trip?.v?shoulder(dt,h,r,eye):null;if(!side&&stands!==null){if(stands!==self().i)eye.hold(bare);stands=null;behind.drop()} // it is over: back to yours, from where the lens is
  return trip?.v?eye.fly(H,R,dt,trip.now,{aspect:shape()}):eye.fight(by?.away?R:H,by?.away?H:R,dt,{solid:solidAt,aspect:shape(),play:mine||star!==me,across:side,over:by?.near??null,back:door.inside?1:4,long:door.settled&&!calm&&!training,room:mine&&camera==='wide'?2:1})},shape=()=>max(.3,$('stage').clientWidth/max(1,$('stage').clientHeight))
// Your hands over the camera's own choice, on the ground and between worlds alike.
const laid=(dt,H,X2)=>{stood=H;return look.lay(bare,{dt,lull:hush.lens,hero:H,rival:X2,w:1,steady:true,through:true,waits,solid:solidAt,low:trip?.v?-1/0:1.3,aspect:shape()})}
// Two cameras. The calm one follows a person. The director is for watching: it films two machines, and it knows what they will do.
// Rule: a machine fight is a pure function of its seed, so a second copy run two seconds ahead is the future. It is wrong for good
// once somebody has changed the fight, or once the fight has gone to another world and brought its own state along. From then on
// the calm camera has it. Mass: none. Neither draws anything.
const director=makeDirector({calm}),told=[];let scout=null,scene=-1,wall=null,unknown=training||phone,filming=false,begun=false,glassy=0
// The second copy has minds of its own, from the same seeds, and the world learns their paths there too.
function twin(k){const w=worlds[k],foe=foeOf();foe.as(schools[k%schools.length][1]);const a=arena({seed:w.seed,minds:[witOf(k),foe],whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,things:true,city:townOf(w.key,w.seed).grid}),[on]=paths({cities:[a]}).worlds;for(const c of P.laws)on.hold(c);return {s:a.s,step:u=>on.step(u)}}
function coming(late){
  if(unknown)return null
  if(scene<0){scene=here;wall=solidOf(cities[here]);scout=makeScout(()=>twin(here))}
  if(!trip&&here===scene){const s=scout.follow(A(),20,late);if(!scout.lost)return s}
  unknown=true;scout=null;return null
}
// Rule: who has the view is decided in thumb/src/lib.rt. Anybody flying, any friend, any finger and any look that is not over yet has a claim on it.
// Two who stand still far from each other, gathering: no wide picture shows them both. Then the calm camera stands behind yours and looks across through a long glass.
// It is there with one cut, like any other picture of the film: on the way over it would lose one of them. A person at the controls, or one who has turned the picture, is not cut away from.
let across=0,apart=false;
function seat(H,X2){apart=true;eye.hold({...bare,dist:Math.min(bare.dist,40)});/* it is a cut, so it need not come all the way from a picture that stood far off */const h={x:H,v:[0,0,0]},q={x:X2,v:[0,0,0]};let s=bare;for(let k=0;k<48;k++)s=eye.fight(h,q,1/12,{solid:solidAt,aspect:shape(),long:true});look.jump();return {...s,cut:true,why:'across'}}
// The director begins from the picture it is handed, and may not cut for its first moments. So the first time it waits until the two stay within reach of one picture that long.
const SPREAD=60,holds=ahead=>{for(let t=0;t<BEAT+.6;t+=.1){const p=ahead.at(t);if(hypot(p[0]-p[3],p[1]-p[4],p[2]-p[5])>SPREAD)return false}return true}
// A saber that has just been lost, or that somebody calls, is a story of its own (tale.mjs), told while two machines fight. While you fly, the picture stays yours and only leans a little that way.
const tale=makeTale();let telltale=false,gaze=0,glanced=[0,0,0]
function storyShot(dt,H,X2,aspect){
  const s=A().s,at=i=>i===self().i?H:i===rival().i?X2:s.f[i].x,q=tale.shot(s,A().arms(),dt,{place:n=>fallen.place(s,n,{at}),at,solid:solidAt,aspect,slow:door.pace,last:shot});if(q){stood=H;if(q.cut)look.jump()}return q
}
function glance(dt,H,X2){
  const D=A().arms(),t=D?.things.find(t=>t.kind==='saber'&&t.by<0&&t.age<2.6&&len(sub(t.x,H))<60);if(t)glanced=fallen.place(A().s,t.n,{at:()=>H});gaze+=((t?.3:0)-gaze)*(1-exp(-dt*4));return gaze<.004?X2:lerp(X2,glanced,gaze)
}
// Ride along (ride.mjs): the lens goes with the one you fly. One button changes where it stands, and the device remembers it. Two beams that meet are still seen from the side,
// and between worlds the camera of the voyage has it. While two machines fight it is the film's picture, until somebody presses the button.
const PLACE='chimera.camera',ride=makeRide({calm}),kept_=()=>{try{const v=localStorage.getItem(PLACE);return VIEWS.includes(v)?v:VIEWS[0]}catch{return VIEWS[0]}};let camera=kept_(),chosen=false,rode=false
const nameCamera=()=>{glass.broaden(camera==='wide');$('broad').textContent=VIEWNAMES[camera]}
function nextCamera(){camera=nextView(camera);chosen=!mine&&camera!=='wide';try{localStorage.setItem(PLACE,camera)}catch{}nameCamera();if(!trip&&bare){ride.hold({...bare,anchor:self().x})}caption(VIEWNAMES[camera],1.2)}
function along(real,h,r){
  if(!hush.lens){still=true;return bare}if(still){still=false;ride.hold(bare)}
  const f=self();return ride.step(camera,{x:h,v:f.v.map(q=>q*door.pace*hush.lens),face:f.face},{x:r},real*hush.lens*slowly(door.t),{solid:solidAt,aspect:shape(),low:A().s.aloft?-1/0:1.3})
}
function watch(dt,H,X2,lag){
  const a=self(),b=rival(),h={x:H,v:a.v},q={x:X2,v:b.v},ahead=coming(1-lag),aspect=shape();across=len(sub(H,X2))>45&&max(len(a.v),len(b.v))<12?min(1,across+dt*2.5):max(0,across-dt*1.6)
  const with_=camera!=='wide'&&(mine||chosen)&&door.settled&&!trip&&!waits&&!!bare,claims=[with_,!ahead||!begun&&!holds(ahead),!shot,trip,!door.settled,mine,desk.seats().some(s=>s.held),look.fingers,!look.home].filter(Boolean).length
  const now=film(claims,max(0,min(255,floor(look.still*10))))===1;if(now!==filming){filming=now;begun||=now;kick=0;if(now)director.hold({...shot,wide:calm?0:shot.wide});else{eye.hold(bare);look.fresh()}}
  const easy=!calm&&!training&&!mine&&!with_&&door.settled&&look.home&&!look.fingers&&hush.lens===1,free=easy&&!trip,pushing=meeting()&&door.settled&&!trip,over=across===1&&free&&!pushing,story=free&&!apart&&!pushing&&!over&&fallen?storyShot(dt,H,X2,aspect):tale.drop()
  if(pushing!==met2){met2=pushing;if(now&&!apart){if(pushing)eye.hold(shot);else director.hold({...shot,wide:calm?0:shot.wide})}} // the side view begins from the picture there is, and hands it back the same way
  const riding=with_&&!pushing;if(riding!==rode){rode=riding;if(riding)ride.hold({...bare,anchor:H});else{ride.drop();if(!now)eye.hold(bare)}}
  if(riding)return along(dt,H,mine&&fallen?glance(dt,H,X2):X2)
  if((!across||pushing)&&apart){apart=false;if(now)director.hold({...shot,wide:shot.wide})}
  if(story){told.length=0;telltale=true;return story}if(telltale){telltale=false;look.fresh();if(now&&!apart&&!pushing)director.hold(shot);else eye.hold(shot)} // and the picture that was there takes over from where this one ends
  if(!now||apart||over||pushing){told.length=0;const s=over&&!apart?seat(H,X2):lookAt(dt,H,mine&&fallen&&!pushing?glance(dt,H,X2):X2);return apart&&free?{...s,style:'across'}:s}
  const c=view.gl.canvas,s=A().s;return director.fight(h,q,dt,{solid:wall,aspect,events:told.splice(0),phase:s.phase,pace:s.pace,ahead,safe:safeOf({width:c.clientWidth,height:c.clientHeight,kind:document.body.classList.contains('alone')?'stream':'page'})})
}
// The score follows the one you fly and the one against them. A blow by anybody else is nobody's tune.
const whose=i=>i===self().i?0:i===rival().i?1:-1
function lent(){const t=A().together(),i=self().i,c=t?.calls.find(c=>c.by===i&&c.count),g=t?.gives.filter(g=>g.to===i)??[];return c?{friends:{n:c.count,r:c.r}}:g.length?{friends:{n:g.length,r:min(...g.map(g=>g.r))}}:null}
// Rule: somebody arriving is light and a word at the body they woke in. Who they are is never shown.
function greet(n){
  const i=desk.seats().findIndex(q=>q.seat===n.seat),f=A().s.f[i];if(!f||n.type==='moved')return
  if(n.type==='left'){caption(`${who[i]} fights on`,2);return}
  if(door.inside)door.wake();flash(f.x,900,tint(i),1.1);for(let k=0;k<60;k++)spark(f.x,add(f.v,[r()-.5,r()-.5,r()-.5],70),.7,.09,tint(i).map(c=>c*2.4),2,0)
  caption(`${who[i]} wakes`,.75)
}
const jumps=makeJumps();
const present=(events,s,e=ear())=>{jumps.hear(events,s);crier.hear(events,s);for(const ev of events){if(!rays.hear(ev))show(ev);ears.play(ev,e,s.pace,whose(ev.by));speakOf(ev,s)}} // seen, heard and said
const POSE=16,EYES=40,eyeNow={at:[0,0,0],ty:1} // past this many metres nobody sees the light an eye throws on a chest
function advance(dt){ // the law first
  acc=min(acc+dt,STEP*6);let first=true
  while(acc>=STEP){acc-=STEP;keep();const a=A(),s=a.s,u=who.map(()=>null),then=s.time;u[me]=hands(first);first=false
    way.step(orders.step(u,s,{time,held:i=>i===me&&mine||taken(i)}));bending(s);for(const f of s.f)if(f.jumped===s.tick){prev[f.i]=f.x;arcs[f.i].length=0;puppets[f.i].cut?.();if(f===self()&&bare){eye.hold(bare);ride.hold(bare);look.jump()}}if(!training)pose(puppets,s,given,a.tug);keylight.step(s,star);for(const e of faces)e.step(s);view.feed(s.grid,s.events,wind);if(!trip?.v)towns[here].tick(s);if(s.dirty.size){rays.mark(s.grid,s.dirty);view.mark(s.grid,s.dirty)}if(filming)told.push(...s.events);present(quiet.hear(s.events),s);learned(s)
    if(!trip?.v){settle(s,s.time-then);continue}
    // The city they left goes on falling down for a while, and is seen and heard from further and further away.
    if(trip.t<8){const c=cities[trip.from],o=sub(worlds[trip.from].top,base);c.step(who.map(()=>null));towns[trip.from].tick(c.s);view.feed(c.s.grid,c.s.events,wind);if(c.s.dirty.size)view.mark(c.s.grid,c.s.dirty);for(const ev of c.s.events)if(['crumble','land','topple','fall','groan'].includes(ev.type)){const far={...ev,at:add(ev.at,o)};show(far);ears.play(far,ear(),c.s.pace)}}
    sky(s.time-then)
  }
  for(const n of way.news())greet(n)
  lead();overdue()
  if(keys.size||look.fingers||draw||hand.guard||hand.gather||hand.bear||hand.act||hand.rise||hand.held||hand.call)touched=time
  if(mine&&time-touched>12&&!(document.activeElement===lineBox&&lineBox.value))auto()
}
function picture(dt){
  const lag=acc/STEP;if(trip?.v){sail(lag);base=trip.zero}
  const a=A(),s=a.s,T=trip?.v?trip:null,pace=s.pace,soft=dt*door.pace*max(.12,pace),city=!T?here:T.now.u<.5?T.from:T.to
  view.begin();seen.length=0;wellsNow.length=0;near.length=0;age(soft)
  heard(look.tick(dt));showHands();const g=stickNow?.look??[0,0],q_=door.inside?(keys.has('KeyE')?1:0)-(keys.has('KeyQ')?1:0):0;if(g[0]||g[1]||q_)look.turn((g[0]+q_*2)*dt,g[1]*dt)
  const p=self(),o=rival(),H=lerp(prev[p.i],p.x,lag),X2=lerp(prev[o.i],o.x,lag);bare=watch(dt,H,X2,lag)
  shot=filming||bare.story?bare:laid(dt,H,X2)
  // The keys steer by `shot`. What is drawn may be framed by somebody else, and then the keys never hear of it.
  const cam=T?shot:rays.frame(shot,{s,dt,solid:wall,aspect:shape(),cut:!!bare.cut,looked:!look.turned,idle:time-touched,mine});seenBy=cam;if(cam===shot?bare.cut:cam.cut){cut=true;oldEye=null}
  const uni={...cam,x:add(base,cam.x)},q=lens(uni);if(!T){const low=base[1]+1.3;if(q.eye[1]<low)q.eye[1]=low}
  shake*=exp(-dt*7);kick*=exp(-dt*5.5);let f=q.f,rt=q.r;const jolt=shake*hush.lens*rays.sway(A().s);if(!calm&&jolt>.004){const n=k=>sin(time*(61+k*17)+k*2)*sin(time*(37+k*11)+k);f=unit(add(add(f,rt,n(1)*jolt*.012),[0,1,0],n(2)*jolt*.012));rt=unit(sub(rt,f.map(x=>x*dot(rt,f))))}
  const vel=oldEye&&dt>0?sub(q.eye,oldEye).map(x=>x/dt):[0,0,0],local=sub(q.eye,base)
  // The light of the fight goes with the fight: the same lamps, the same eyes and the same dark before a blow, on the ground and between worlds.
  lamps.length=0;eyeNow.at=local;eyeNow.ty=broadly(opening(calm&&cam===shot?0:cam.wide,shape(),kick)).ty/(cam.glass??1)*doorway.over;lamps.push(...keylight.lamps([p,o].map((f,k)=>({x:k?X2:H,face:f.face,coat:(training?tints:hues)[f.i]})),local,view.light?.color))
  vapour(s,a.look(),soft,dt,local) // first, so that the light stands in front of its own steam
  const small=clearing(local,[H,X2]);drawCity(a,lag,small);if(T&&T.t<8)drawCity(cities[T.from],lag,small,sub(worlds[T.from].top,base))
  s.f.forEach((g,i)=>{if(g.within>=0)return;const x=lerp(prev[i],g.x,lag);drawFighter(i,g,x,soft,{trail:!T,far:len(sub(x,local)),foe:training?null:s.f[1-i]})
    if(T){const rib=T.rib[i],drift=max(45,min(95,T.w)),back=k=>add(k.o,T.dir,-(time-k.at)*drift);rib.push({o:x,at:time});while(rib.length&&time-rib[0].at>1.5)rib.shift();for(let k=1;k<rib.length;k++){const z=rib[k],P=back(rib[k-1]),Q=back(z),u=1-(time-z.at)/1.5,b=u*u*.8;view.glow(P,Q,.1+.42*u,5,...hues[i].map(c=>c*b*VEIL));if(u>.5)view.glow(P,Q,.045,6,2*b,2*b,2*b)}}}) // the way they have come, for a second and a half
  fallen?.draw(s,{lag,flesh:view.flesh,pen,eye:local,at:i=>lerp(prev[i],s.f[i].x,lag),tint,dt:soft,time,calm});lost(s,lag);byHand(a,p,H)
  drawChips(s)
  for(const w of s.wells){const t=s.time-w.born,g=min(1,t*3)*min(1,(w.life-t)*7);wellsNow.push({at:w.at,size:max(.1,4.6*g+.3*sin(time*12)*g),a:1.4*g,g})}
  drawHeld(s,local,soft) // whoever gathers may hold a well of their own
  for(let i=bent.length-1;i>=0;i--)if((bent[i].age=s.time-bent[i].at)>.6)bent.splice(i,1);drawBends(pen,bent,{at:shown,tint,calm,time})
  const folds=linger(wellsNow,dt,(at,size)=>aside(at,size,local,[H,X2]),at=>{const d=sub(at,local),l=len(d)||1,u=[rt[1]*f[2]-rt[2]*f[1],rt[2]*f[0]-rt[0]*f[2],rt[0]*f[1]-rt[1]*f[0]];return [rt,u,f].map(a=>dot(d,a)/l)},cut);for(const {at,g} of folds)if(g)view.glow(at,at,26*g,0,.10*g,.05*g,.2*g)
  const aspect=shape(),wide=filming||cam!==shot?glassy=cam.wide:calm?glassy*=exp(-dt*3):shot.wide,mid=worlds[city].top;let {fov}=opening(wide,aspect,filming?0:kick*hush.lens*rays.sway(A().s));/* with less motion the calm camera's lens stands still, and eases there */fov=2*Math.atan(broadly({tx:Math.tan(fov/2)*aspect,ty:Math.tan(fov/2)}).ty/(cam.glass??1)*doorway.over);const whole=doorway.whole // a pinch on the way in, and a picture larger than what shows of it
  for(const [i,t] of towns.entries())if(i===city||!door.inside||trip?.to===i)t.build(!door.inside||!!T) // the big pieces at the door, or on the way there
  if(height(worlds[city],q.eye)<9000)towns[city].draw(view,{eye:sub(q.eye,mid),f,fov,aspect:whole,time:clockOf(city),bodies:T?[]:s.f.map(g=>g.x),at:base===mid?null:sub(mid,base)})
  view.crown(q.eye,base,time);drawLight(local,vel,dt)
  for(const w of waves)seen.push({at:w.at,r:4+w.age*26,a:w.k*1.3*exp(-w.age*1.1)})
  const speed=T?T.w:len(p.v),fast=T?speed/sqrt(C*C+speed*speed)*.62:min(.9,speed/C)
  // How speed colours the world. Rule: it follows them within a third of a second. A blow that stops somebody dead must not change the light of the whole picture with it.
  tilted=add(tilted,sub((T?T.dir:unit(p.v)).map(v=>v*fast),tilted),cut||calm?1:1-exp(-dt/TILT));const beta=len(tilted),go=beta>1e-6?unit(tilted):[0,0,1]
  const might=a.might().frame
  view.work(cities[city].s.grid,T?20:6)
  const ty_=Math.tan(fov/2),opens=waits?1:dt,wide_=T?0:elbow(local,f,rt,ty_*whole,ty_,[H,X2],opens) // at the door a window through a wall is open from the first picture on
  view.draw({door:door.done?null:door.picture,eye:q.eye,f,r:rt,roll:calm?0:cam.lean,fov,see:T?[]:[[H,p.i],[X2,o.i]].map(([at,i])=>({at:add(at,[0,.4,0]),r:max(through(i,local,at,opens)*max(4.4,.06*len(sub(at,local))),wide_*WIDE),color:tint(i).map(c=>c*.5)})),tints:training?tints:hues,time,city,grid:cities[city].s.grid,base,lamps:iris(lamps,local),waves:seen,wells:folds.map(w=>({...w,full:w.size,size:hole(w.show,dot(sub(w.at,local),f),ty_)*w.ease})),dust:might.bodies.map(b=>b.dust).filter(d=>d.thick>0),go,beta:calm?0:beta,blur:calm?0:cam.blur??.85,kick:calm?0:kick,cut,calm,air:wind,dim:rays.dim(keylight.dim)*(1-dark),folk:s.f.filter(g=>g.within<0).map(g=>lerp(prev[g.i],g.x,lag))});cut=false;tag(door.settled?X2:null,len(sub(X2,H)),who[o.i]);point();cry(dt,s,[p.i,o.i],lag)
  oldEye=q.eye;const hi=height(worlds[city],q.eye);const held=a.look().find(q=>!q.gone),felt=a.feel();ears.hum({fight:{...s,f:[self(),rival()]},world:worlds[city].key,more:lent(),music:felt?{...felt.music,open:max(...s.f.map(f=>f.door/(1+Math.pow((len(sub(f.x,local))/120),2))))}:null,seam:held?{...held,tune:min(...held.tune),gain:1/(1+Math.pow((len(sub(held.at,local))/160),1.4))}:null,door:door.sound,height:max(0,hi),speed,scale:worlds[city].air,pace,dt,...feels(might.bodies.map(b=>b.felt),local,dt)})
}

// ------------------------------------------------------------- words on the glass
const log_=$('log'),lineBox=$('line');let lastTold=0,pending=null,low=null
// The log follows what is new, until you scroll up. What is longer than the log is shown from its first line and not from its last.
let newest=null,left=-1;const stuck=()=>log_.scrollHeight-log_.scrollTop-log_.clientHeight<60||log_.scrollTop===left,put=n=>{newest=n;if(low===null){low=stuck();requestAnimationFrame(()=>{if(low){log_.scrollTop=min(log_.scrollHeight-log_.clientHeight,newest.offsetTop-log_.offsetTop-4)||0;left=log_.scrollTop}low=null})}log_.append(n);while(log_.children.length>70)log_.firstChild.remove()}
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
const tool=r=>{const d=el('details','tool'),m=el('summary');m.append(el('b','','The rule behind it'),el('span','',r.says));d.append(m,el('code','',(r.out?`${r.call} = ${r.out} ${r.unit}\n\n`:'')+(r.code.startsWith('pub fn')?r.code:`${r.name} = ${r.code}`)));return d} // plain words first, and the code itself once you open it
function note(text,rows=[],asked=true){const n=el('article','told');n.append(el('p','',text));for(const x of rows)n.append(tool(x));put(n);if(!lesson&&(glass.said(text,asked)||document.body.classList.contains('alone')))$('whisper').textContent=text}
const you=text=>put(el('article','you',text))
// The big news waits while somebody reads an answer. It is told as soon as they have had their time.
const later=[],reading=()=>time*1000<lastTold,news=(text,rows=[])=>{if(reading()){if(later.length<4)later.push([text,rows,false])}else note(text,rows,false)}
function overdue(){if(later.length&&!reading()){note(...later.shift());lastTold=time*1000+(later.length?2000:0)}}
function speakOf(e,s){
  if(e.type==='seam-open'&&mine&&self().seam)hint('seam',touch?'Beam pushes, lift to cool. Strike frees you. Both rise to end it.':`Hold ${inHand?padNames(inHand).beam:1} to push, let go to cool. Strike to break free. Fly up together to end it kindly.`,4)
  if(e.type==='saber-out'&&mine&&e.to===me&&e.why!=='let')hint('saber',`Hold ${touch&&!inHand?'Grab':inHand?padNames(inHand).hurl:'J'} and your saber comes to you.`,3.4)
  if(e.type==='hand-off'&&mine&&e.to===me)hint('hand',`Hold ${touch&&!inHand?'Grab':inHand?padNames(inHand).hurl:'J'} to call your hand back.`,3.4)
  if(e.type==='ready')caption(`Round ${s.round}. Go.`,1.6)
  if(e.type==='bare'&&mine&&e.by===me)caption('Nothing near enough to lift. Your light is back.',3.3)
  if(e.type==='win'){const side=e.side??s.f[e.by]?.side;if(side>=0){wins[side]++;caption(training?`${s.sides[side]==='Wizard'?'The Wizard takes':'The sisters take'} it`:`${who[e.by]} takes it`,2.4,true)}}
  if(['hit','spring','soak','clash','burn','mirror'].includes(e.type))lastLaw=s.glass.rows.findLast(x=>['push','spring','beam'].includes(x.name))??lastLaw
  if(!arrived)return
  const now=time*1000,rows=s.glass.rows.filter(x=>s.tick-x.tick<3),t=tell(e,{rows,who,aloft:!!s.aloft});if(!t)return
  if(now-lastTold<(t.weight>=9?-1e9:t.weight>=4?1700:2600))return;if(!reading())lastTold=now
  const pick=t.laws.map(n=>s.glass.rows.findLast(x=>x.name===n&&(s.tick-x.tick<(n==='windup'?160:3)))).filter(Boolean).slice(0,3).map(row);news(t.say,pick)
}
// The world has learned something somebody always does. Said once: yours on the glass and in the chat, theirs in the chat.
let invited=false
function learned(s){
  for(const n of P.news(spot())){
    const x=body(n.i).x,hue=tint(n.i);flash(x,n.yours?1600:700,hue.map(v=>v*1.6+.4),1.4);ringPuffs(x,[0,1,0],22,1.2)
    if(n.yours){caption(n.first?'You are awake':'The world learned one more thing',3.4);ears.ring([293.66,440,587.33,880],.1,.14,3.4);kick=max(kick,.35)}
    news(n.yours?`${n.first?'You are awake. The world has learned what you always do, and from now on it does its part.':'It learned one more thing about you.'} ${n.says}`:`${n.name} is awake${n.first?' too':' to one more thing'}. ${n.says}`);if(!reading())lastTold=time*1000+2500
  }
  if(s.events.some(e=>e.type==='ready')){P.keep();const l=P.life();if(!invited&&l&&l.path.length>=8&&!P.worlds[spot()].awake[me].awake){invited=true;note(`The world is reading what you always do. ${l.path.length} moments so far. Say “my path” to look.`)}}
}
// Words about your own path. Only the one who flies can ask, and only they can wipe it.
function walked(what){
  if(what==='show')return P.tell()
  if(what==='write'){const r=P.write();return r.why?r.why[0].toUpperCase()+r.why.slice(1)+'.':`${r.says} It holds for everybody here, them as much as you. Say “take back my law” and it stops.`}
  if(what==='back')return P.back()?'Taken back. The world does that for nobody now.':'You have no law here to take back.'
  P.forget();return 'Your path is gone from this device. The next thing you do starts a new one.'
}
const over=s=>`That round is over. Wait for ${s.aloft?'the armour':'the city'} to mend.`
const cant=m=>{ // why the arena would refuse this, before the words promise it
  const s=A().s,k=m.act?.power;if(m.kind==='chalk')return trip?'The chalk is under a city. It will be there when we land.':'';if(m.act?.gather&&(s.phase!=='fight'||self().seam))return s.phase!=='fight'?over(s):'Your hands are on the beam. Strike, or say let go, and then draw light in.';if(['give','tag','join','part'].includes(m.act?.act)&&!s.f.some(o=>o.i!==me&&o.side===s.f[me].side))return 'Nobody is on your side in this fight. Your friends are in the training room.';if(m.act&&('lean' in m.act))return self().seam?'':'No beams are holding each other right now. Fire as they do and one will.';if(k==='beam'&&s.phase==='fight'&&onto(s,self()))return ''
  if(k==='hurl'&&s.aloft)return 'There is nothing to throw between worlds.';return m.kind!=='move'?'':s.phase!=='fight'&&(k||m.act.stroke||m.act.act)?over(s):k&&self().charge<price[k]?`Not enough charge yet, ${floor(self().charge/price[k]*100)}% there. Trade blows to fill the thin bar.`:''}
// "/oro beam", "@chai guard me": somebody called by name does that one thing with their own light, and goes back to their own fight (orders.mjs).
function tellThem(i,say){
  const s=A().s,f=s.f[i],n=who[i],own=listen(say,here).act,fav=forMe(say,own,me),act=fav&&f.side===self().side?fav:own,k=act?.power;if(taken(i))return `${n} is somebody else right now.`
  if(fav&&f.side!==self().side)return `${n} is not on your side.`
  if(!act||act.lean!==undefined&&!f.seam)return say?`${n} does not know that one. Try “/${n.toLowerCase()} beam”.`:`${n} is listening. Say “/${n.toLowerCase()} beam”.`
  if(f.out||f.within>=0||trip?.v||s.phase!=='fight')return `${n} cannot do that right now.`;if(k&&f.charge<price[k])return `${n} has not enough light for that yet.`
  const mate=act.act&&act.mate===undefined?named(say,who,i):-1;orders.give(i,mate>=0?{...act,mate}:act);return fav?`${n} is coming.`:`${n} heard you.`
}
function send(text,outside=false){
  text=text.trim().slice(0,400);if(!text)return;if(mine&&!outside)touched=time;you(text);const seat=training?wants(text,who,me):-1;if(seat>=0){if(taken(seat)){note(`${who[seat]} is somebody else right now.`);return}become(seat);note(`You are ${who[seat]} now: ${looks[seat].says}. ${who.length-1} others fly themselves.`);return}
  const to=called(text,who,me);if(to.named&&to.i!==me){note(tellThem(to.i,to.say));lastTold=time*1000+2500;return}text=to.say||text
  let m=listen(text,here);if(!trip&&m.act?.power==='beam'&&self().seam)m={kind:'move',act:{lean:1.7,seconds:1.4}} // hands already on a beam: the same word pushes it
  if(training&&m.kind==='go'){note('The training room has one sky. Open the fight without ?train to fly between worlds.');return}
  if(outside&&['chat','toggle','camera','dock'].includes(m.kind)){note('Only the person at this screen can change the chat or camera.');return}
  if(m.kind==='toggle')m={kind:'chat',show:!glass.open}
  if(m.kind==='camera'){nextCamera();note(VIEWNAMES[camera]);return}
  if(m.kind==='dock'){panel.home();note('Back beside you.');return}
  if(outside&&time-steered<4&&['go','watch','chalk','stay'].includes(m.kind)){note('Someone is flying. That one waits until their hands are free.');return}
  if(trip&&['go','here','where'].includes(m.kind)){note((m.kind==='where'?'':instead(m.to))||`Already on the way to ${worlds[trip.to].name}.`);return}
  if(m.kind==='stay'&&m.here&&trip?.v){stayHere();note(`We are between worlds. We stay when we land in ${worlds[trip.to].name}.`);return}
  if(m.kind==='path'){note(outside?'A path belongs to whoever is flying. They can ask for it here.':walked(m.what));lastTold=time*1000+4000;return}
  const no=['move','chalk'].includes(m.kind)&&cant(m);if(no){note(no);return}
  note(answer(m,{here,touch,wins:mySide()?[wins[1],wins[0]]:wins,last:lastLaw,who:[who[me],...who.filter((_,i)=>i!==me)]}),m.kind==='law'?[lawRow(m.name)]:m.kind==='last'&&lastLaw?[row(lastLaw)]:[])
  lastTold=time*1000+4000 // the fight holds its tongue while you read
  if(m.kind==='chalk')chalk();if(m.kind==='go')leave(m.to);if(m.kind==='chat')talk(m.show);if(m.kind==='watch')auto();if(m.kind==='stay'){if(m.here)stayHere();else{acts.length=0;mineNow()}}if(m.kind==='play')mineNow();if(m.kind==='move'){mineNow();const mate=m.act.act?named(text,who,me):-1;acts.push({...m.act,...(mate>=0?{mate}:null)});if(acts.length>6)acts.shift()}
}
$('talk').addEventListener('submit',e=>{e.preventDefault();wake();if(!lineBox.value.trim()){talk(false);return}send(lineBox.value);lineBox.value='';log_.scrollTop=log_.scrollHeight})
for(const b of document.querySelectorAll('[data-say]'))b.addEventListener('click',()=>{wake();send(b.dataset.say);log_.scrollTop=log_.scrollHeight})
// A hint is for hands that have not done this yet. Three times, then it stops.
// What your hand gets round, if anything: a line of light under it, and the first times a word about the button.
function byHand(a,f,x){
  const t=mine&&!f.act&&a.s.phase==='fight'?a.within(f.i):null,button=touch&&!inHand?'Grab':inHand?padNames(inHand).hurl:'J';if(t){drawWithin(view,t,{at:add(x,sub(t.at,f.x)),hue:tint(f.i),time,calm});if(t!==reached)hint('thing',`${button} lifts ${nameOf(t)}.`,2.6)}
  if(mine&&f.hold?.piece?.kind&&!carried)hint('throw',`${button} again throws it.`,2.6);reached=t;carried=!!f.hold?.piece?.kind
}
let reached=null,carried=false,turned=false;const hinted={};function hint(name,text,seconds){if((hinted[name]=(hinted[name]??0)+1)<=3)caption(text,seconds)}
let captionOff=0;const words={top:0,end:0};function caption(text,seconds,great=false){const c=$('caption');c.textContent=text;c.classList.add('on');c.classList.toggle('great',great);captionOff=time+seconds;words.top=c.offsetTop||0;words.end=words.top+(c.offsetHeight||0)}
// Two ways to have no chat. The clear screen (glass.mjs) is the one you play in. body.alone is the picture with the controls hidden: H, or Hide chat.
const glass=makeGlass({body:document.body,get:$,store:(()=>{try{return localStorage}catch{return null}})()})
const talk=on=>{if(on)document.body.classList.remove('alone');glass.talk(on);log_.scrollTop=log_.scrollHeight}
const showChat=on=>{glass.talk(on);document.body.classList.toggle('alone',!on);$('fold').setAttribute('aria-expanded',on);$('fold').textContent=on?'Hide chat':'Show chat';log_.scrollTop=log_.scrollHeight}
$('fold').addEventListener('click',()=>showChat(document.body.classList.contains('alone')))
// The chat hangs beside whoever you fly. Pulled by its name it stays where you leave it (panel.mjs).
const panel=makePanel({store:(()=>{try{return localStorage}catch{return null}})()}),roomFor=()=>({w:330,h:min(440,$('stage').clientHeight*.58),W:$('stage').clientWidth,H:$('stage').clientHeight});let pull=null,floats=false
function hangChat(dt){
  const size=roomFor(),on=hangs(size);if(on!==floats){floats=on;document.body.classList.toggle('float',on)}if(!on||!glass.open){panel.shut();return}
  const p=self(),o=rival(),lag=acc/STEP,head=f=>onGlass(add(lerp(prev[f.i],f.x,lag),[0,1.5,0])),q=panel.step(dt,{at:trip?.v?null:head(p),foe:trip?.v?null:head(o),size,calm}),c=$('chat').style;c.setProperty('--x',q.x.toFixed(1)+'px');c.setProperty('--y',q.y.toFixed(1)+'px');if($('back').hidden===panel.pulled)$('back').hidden=!panel.pulled
}
$('grip').addEventListener('pointerdown',e=>{if(!floats||e.target?.closest?.('button'))return;pull={x:e.clientX,y:e.clientY};$('grip').setPointerCapture?.(e.pointerId)})
$('grip').addEventListener('pointermove',e=>{if(!pull)return;panel.pull(e.clientX-pull.x,e.clientY-pull.y,roomFor());pull={x:e.clientX,y:e.clientY}});for(const n of ['pointerup','pointercancel'])$('grip').addEventListener(n,()=>{pull=null})
$('back').addEventListener('click',()=>panel.home());$('shut').addEventListener('click',()=>talk(false))
$('talkto').addEventListener('click',()=>{wake();talk(!glass.open)});$('broad').addEventListener('click',()=>{wake();nextCamera()});nameCamera()
for(const n of ['pointermove','pointerdown'])addEventListener(n,e=>{if(e.pointerType==='mouse'||!mine||e.target?.closest?.('#util'))glass.stir()})
globalThis.visualViewport?.addEventListener('resize',()=>document.body.style.setProperty('--keys',max(0,Math.round(innerHeight-visualViewport.height-visualViewport.offsetTop))+'px')) // the keys of a phone lie over the page: the line you type stays above them
const mySide=()=>A().s.f[star].side===1
function paintMode(){$('mode').textContent=mine?`You are ${who[me]}${training?'. Tab: be the next one':''}`:`${who[me]} plays itself. Touch to take over.`}
function wake(){ears.start();paintSound()}
function mute(){if(!ears.awake){wake();return}ears.mute(ears.on);paintSound()}
function paintSound(){const on=ears.on;$('sound').textContent=on&&ears.awake?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',on&&ears.awake)}
$('sound').addEventListener('click',mute)
addEventListener('click',e=>{if(e.detail)e.target.closest?.('button')?.blur()})
const fine=n=>n>=1e4?Math.round(n/100)/10+' km/s':Math.round(n)+' m/s'
function paint(){
  const s=A().s;for(const i of [0,1]){const f=i?rival():self(),n=f.armour.cells.reduce((k,c)=>k+(c>0),0)/shellSize;$('life'+i).style.transform=`scaleX(${max(0,(n-.34)/.66).toFixed(3)})`;$('life'+i).parentNode.setAttribute('aria-valuenow',Math.round(n*100));if($('name'+i).textContent!==who[f.i]){$('name'+i).textContent=who[f.i];$('life'+i).parentNode.setAttribute('aria-label',`${who[f.i]}'s armour`)}$('gas'+i).style.transform=`scaleX(${(f.charge/FULL).toFixed(3)})`}
  $('score').textContent=mySide()?`${wins[1]} – ${wins[0]}`:`${wins[0]} – ${wins[1]}`;for(const b of document.querySelectorAll('[data-cost]')){const k=s.aloft&&b.dataset.cost==='hurl'?0:min(1,self().charge/price[b.dataset.cost]);b.style.setProperty('--full',k.toFixed(2));b.classList.toggle('ready',k>=1)}
  if(trip?.v){const w=trip.w,b=w/sqrt(C*C+w*w);$('where').textContent=`To ${worlds[trip.to].name}`;$('gauge').textContent=`${(b*100).toFixed(b>.9?1:0)}% of light · your clock ${trip.t.toFixed(0)} s · at home ${trip.home.toFixed(0)} s`}
  else{const v=len(self().v);$('where').textContent=worlds[here].name;$('gauge').textContent=`${fine(v)} · ${(v/C*100).toFixed(0)}% of light`}
  if(time>captionOff)$('caption').classList.remove('on');if($('sound').dataset.was!==String(ears.awake)){$('sound').dataset.was=ears.awake;paintSound()}
}

// ------------------------------------------------------------- the clock
let last=0,painted=0,held_=false
const beat={avg:16,worst:0}
function frame(now){
  requestAnimationFrame(frame);if(held_)return
  const raw=(now-last)/1000;last=now;gone=max(0,min(.05,raw));readPad();if(raw<=0)return
  one(min(.05,raw));beat.avg+=(raw*1000-beat.avg)*(1-exp(-3*raw))
  view.smooth?.step(raw);closer.step(raw) // a device that falls behind gives up dots before it drops a frame, and gets them back once it keeps up
}
// A tab at the back is quiet, and the time it slept is not a slow picture.
document.addEventListener('visibilitychange',()=>{if(document.hidden)P.keep();last=performance.now();ears.rest(document.hidden)})
// A phone can take the graphics card away. The fight waits, then the picture is built again where it was.
$('sky').addEventListener('webglcontextlost',e=>{e.preventDefault();held_=true;$('err').textContent='The picture went dark. If it does not come back by itself, reload the page.';$('err').hidden=false})
$('sky').addEventListener('webglcontextrestored',()=>{view=makeView($('sky'),{phone});if(!training)view.flesh=makeFlesh(view.gl,people);cities.forEach(a=>view.work(a.s.grid,1e9));skinned();closer.meet(view);rays.meet(view);cut=true;$('err').hidden=true;last=performance.now();held_=false})
const broadly=o=>{const k=document.body.classList.contains('alone')||!door.inside?1:glass.broad(o);return {tx:o.tx*k,ty:o.ty*k}} // Wide view
function one(dt){time+=dt;wind+=dt;glass.step(dt,{far:!!trip?.v,hands:touch&&mine&&!inHand});door.step(dt);threshold();doorway.step(dt);hush.step(dt,A().s.phase==='slow'&&!filming&&!trip?.v);present(quiet.step(dt),A().s);advance(dt*door.pace*hush.time*quiet.time);picture(dt);hangChat(dt);if(time-painted>.1){painted=time;paint()}}
// For the test rig: run the law ahead without drawing, then draw one picture.
globalThis.chimera={paths:P,bent,foe,way,desk,get scouting(){return !!scout},open(){door=makeDoor({open:true,calm});outside(false,true);threshold();arrived=true},press,chalk,get door(){return door},cities,get people(){return training?[]:puppets},get view(){return view},ears,beat,send:t=>send(t,true),leave,get here(){return here},get trip(){return trip},get arena(){return A()},get me(){return me},become,training,finish:()=>closer.finish(),closer,rays,get shot(){return shot},hold(v){held_=v;last=performance.now()},
  run(seconds,dt=1/60){for(let t=0;t<seconds;t+=dt){time+=dt;wind+=dt;advance(dt);age(dt);if(trip?.v){sail(1);base=trip.zero}bare=lookAt(dt);shot=laid(dt,self().x,rival().x)}},one,settle:()=>view.settle(cities[here].s.grid),look,pad:readPad,strike(s,p){mineNow();hand.stroke=s;hand.power=p}}
// Between the street and the roofs, and near each other: they fly far, and you came to see two people in a place.
const town=p=>p[1]>9&&p[1]<Y*CELL&&abs(p[0])<X*CELL/2&&abs(p[2])<Z*CELL/2,meet=()=>{const a=self().x,b=rival().x;return len(sub(a,b))<POSE&&town(a)&&town(b)}
const posed=()=>{if(!bare||!meet())return false;const {eye}=lens(bare),free=p=>{const d=sub(p,eye),l=hypot(...d);for(let k=.2;k<l-1.4;k+=.35)if(solidAt(add(eye,d,k/l)))return false;return true};return free(self().x)&&free(rival().x)}
// Before you come in the lens stands still, on the best view there is of the two of them (ring.mjs). It says whether both can be read from there.
const LOOK=6,place=()=>{const s=A().s,L=s.loose,h=self().x,r=rival().x,loose=[];for(let n=0;n<L.n;n++)loose.push([L.x[n*3],L.x[n*3+1],L.x[n*3+2],2]);for(const q of s.slabs)for(const b of q.blocks)loose.push([...add(q.at,b.o),2])
  const q={h,r,soon:inside(worlds[here].key,s.tick,1)?null:[self(),rival()].map(f=>add(f.x,f.v,.2)),loose,solid:solidAt,sun:unit(sub(heart.at,add(base,h))),aspect:shape(),under:covered($('stage'),[$('place'),$('pinbox')])};bare=ring(q);eye.hold(bare);return readable(shows(bare,q))}
const start=d=>{
  if(Number.isInteger(d?.here)&&worlds[d.here]){here=d.here;foe.as(schools[here%schools.length][1]);base=worlds[here].top;keylight.move(worlds[here].key);keep()}
  if(typeof d?.line==='string')lineBox.value=d.line
  // They were already fighting when you came. The first picture is the first moment you can read the two of them in, in the town, near each other and with nothing in the way.
  // Come back inside, and the lens has to have come to rest too, or it would glide past every lit window in the street while nothing else moves.
  const rest=()=>{for(let i=0,was=null;i<400;i++){const at=lens(bare=lookAt(1/60)).eye;if(was&&len(sub(at,was))<.002)break;was=at}return posed()}
  // The words and the pin are put where they will be first, because nobody may stand behind those either.
  $('pinsay').textContent='Hold the pin';$('skip').hidden=false;outside(!d?.inside);let seat=false
  for(let t=0;t<9&&!seat;t+=1/60){time+=1/60;wind+=1/60;advance(1/60);age(1/60);if(t>1.4)bare=lookAt(1/60);if(t>=2.4)seat=d?.inside?posed()&&rest():A().s.tick%LOOK===0&&meet()&&place()}time=0;kick=shake=0;for(const f of A().s.f)prev[f.i]=[...f.x] // a blow from before you came does not move the lens, and they are drawn where the law has them, not a step behind
  if(!d?.inside){if(!seat)place();waits=true}for(const a of arcs)a.length=0;if(d?.inside)chimera.open()
  const tall=matchMedia('(min-height:520px)');tall.addEventListener('change',()=>{if(!tall.matches&&document.activeElement!==lineBox&&glass.open)talk(false)})
  paintMode();talk(false);if($('door').matches(':active'))press(true) // a finger that came before the game still counts
  requestAnimationFrame(t=>{last=t;frame(t+1)});closer.meet(view)
}
start({})
