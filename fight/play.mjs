import {makeLine} from './spark-line/visit.mjs'
import {makeTurning} from './turnback.page.mjs'
import {applyWorldHour} from './world-hours/law.mjs'
import {bodyOf} from './say/crossing.mjs'
import {makeVoice} from './say/voice.mjs'
import {drawWords} from './say/light.mjs'
import './bare.page.mjs'
import {makeWish} from './dry.mjs'
import './arrive.page.mjs'
import {makeDeep} from './deep.mjs'
import {makeSee} from './see.page.mjs'
import {needs as seeNeeds} from './climb.mjs'
import {sped} from './laps.mjs'
import {seen as layerSeen,makeRoll} from './layers.mjs'
const rolls=makeRoll(2) // the camera when somebody goes out of a world or into one: it keeps its look and rolls level
let seeAll=null
import {makePull} from './pull.look.mjs'
import {cools} from './fall.look.mjs' // the green of flight steps back from the fire
import {makeGears} from './gears.page.mjs'
import {makeFree,open as openWorld} from './free.mjs'
import {upStopLine} from './up-always.mjs'
import {makeTwo} from './two.page.mjs'
import * as folkOf from './folk.mjs'
import {makePadRoom} from './padroom.mjs'
import {tipWord} from './tip.word.mjs'
import {follow as formFollow} from './flesh/look.mjs'
const formStep=formFollow()
import {knockback_wall,show_camera,artifact_reuse} from '../extras/anime-impact-laws.mjs'
import {coherence_hit,form_state,attention_restore} from '../extras/coherence-laws.mjs'
import {ground_open,slam_impact,planet_fracture} from '../extras/rain-choreo-laws.mjs'
import {effort_tier,wreck_mass} from '../extras/spiral-laws.mjs'
// The page. It listens, steps the law 120 times a second, and shows what
// happened. Fighting, leaving a world and landing on the next are one shot.
//
// Rule: every light, puff and sound starts from an event in the law.
// Mass: sparks, dust, ribbons and spray, laid where the eye already is.
import {arena,STEP,powers,price,FULL,MASS,EDGE} from './arena.mjs'
import {makeLast,nothingBroken} from './planet/last.page.mjs'
import {makeKey,lasts,seenAt} from './key.mjs'
import {makeEyes} from './eyes.mjs'
import {laws,AIR,C} from './clash.mjs'
import {CELL,X,Y,Z,coats} from './city.mjs'
import {dice} from './build.mjs'
import {worlds,heart,height,voyage,makeEye,lens,opening,shadow4,cell24} from './voyage.mjs'
import {carry,cause,clear,roam,whole8,ways,MIDDLE,OVER} from './aloft.mjs'
import {RULE} from './one-rule.mjs'
import {makeForce} from './force.page.mjs'
import {makeView,makePuppet,turnq,unit,cross,sub,dot,hues} from './view.mjs'
import {makeFlesh} from './flesh.mjs'
import {makePerson,follow as pose,mood} from './person.mjs'
import {ready} from './ready.mjs'
import {makeTown} from './town.mjs'
import {fieldLink,beforePaint,readySuits,prepareWall} from './join-field/page.mjs'
import {startAvenue} from './avenue/draw.mjs'
import {applyAvenue,isBaselineFlight,makeAvenuePage} from './avenue/page.mjs'
import {offersTown} from './smooth-city/door.mjs'
import {near as townOf} from './skyline.mjs'
import {makeCloser} from './closer.mjs'
import {house} from './games/harbor/arena-sound.mjs'
import {makeEars} from './hear.mjs'
import {listener} from './presence.mjs'
import {ring,shows,readable,stand,inside} from './ring.mjs'
import {makeDoor,slowly,lit8,light,text as doorText} from './door.mjs'
import {makeBow} from './bow.mjs'
import {makeImpact} from './impact.mjs'
import {makeKnockShow} from './knock.page.mjs'
import {makeUndersea} from './undersea.mjs'
import {makeHush,makeLinger} from './hush.mjs'
import {makePour} from './pour.page.mjs'
import {makeMeeting} from './meeting.light.mjs'
import {makeRays} from './ray.light.mjs'
import {TAP} from './pour.law.mjs'
import {clearing,crowd,wider,hole,aside,WALL,WIDE} from './clearing.mjs'
import {matterWay,smokeThin,clear as clearViewOf} from './clearview.law.mjs'
import {sizeOf} from './size.mjs'
import {armOf,windowOf,faceOf,feltShake,sized} from './size.view.mjs'
import {makeLate,ahead,planted} from './liftoff.view.mjs'
import {makeDesk,follow} from './seat.mjs'
import {makeEntry} from './enter.mjs'
import {listen,answer,tell,row,lawRow,names} from './talk.mjs'
import {makePad,padNames} from './pad.mjs'
import {makeLook} from './look.mjs'
import {makeReins} from './reins.mjs'
import {hand_open} from './games/seat-check/laws.mjs'
import {REST_TILT} from './freelook.mjs'
import {makeSight,dotAt} from './beam/sight.page.mjs'
import {makePacePage} from './pace.page.mjs'
import {makeLens,wants as leans} from './beam/lens.page.mjs'
import {makeDirector,makeScout,solidOf,safeOf,BEAT} from './camera.mjs'
import {makeDoorway,covered} from './doorway.mjs'
import {makeGlass} from './glass.mjs'
import {makeRing} from './look-lock/ring.page.mjs'
import {makeSpy,around as whoIsThere} from './spy/page.mjs'
import {about as aboutWork} from './people/jobs.mjs'
import {makeHot,drawHot} from './hot.mjs'
import {makeCrier,makeBoard} from './crier.mjs'
import {makeShout,plainMark} from './announcer/board.page.mjs'
import * as shoutCrier from './crier.mjs'
import * as shoutCaller from './caller.mjs'
import {glyph as shoutGlyph} from './padview.mjs'
import {buttonsOf as shoutButtons} from './padmap.mjs'
import {makePanel,hangs} from './panel.mjs'
import {makeOrders,called,obey,forMe,ready as fit} from './orders.mjs'
import {makeJumps,drawJumps,burst} from './jumpin.mjs'
import {makeCaked,stuck as sticks} from './caked.mjs'
import {heaved,drawWithin,nameOf} from './heave.mjs'
import {makeRide,next as nextView,VIEWS,NAMES as VIEWNAMES} from './ride.mjs'
import {makeOver} from './over.mjs'
import {makeClashLens} from './clash/frame.page.mjs'
import {iris,spread} from './iris.mjs'
import {film} from './thumb/laws.mjs'
import {dusk} from './sheet.mjs'
import {makeTrail} from './steam.mjs'
import {makeQuiet} from './quiet.mjs'
import {makeGiftShow} from './giftshow.mjs'
import {makeGiftCard,notYet} from './giftcard.mjs'
import {makeLockPress} from './lockpress.mjs'
import {beginVerge} from './verge.mjs'
import {makeVergeShow} from './verge.look.mjs'
import {under as under_} from './aura.mjs'
import {beginInk} from './greatest.mjs'
import {makeInk} from './greatest.look.mjs'
import {makeTimeRoom} from './timeroom.mjs'
import {unlike} from './diary.mjs'
import {makeOurs} from './one-world/page.mjs'
import {makeTogether} from './one-world/together.mjs'
import {makeFlyOut,together} from './flyout.mjs'
import {thrown} from './thrown.mjs'
import {drawSteam,drawBlade,drawSeam,drawDraw,drawFriends,drawBeam,drawBends} from './stage.mjs'
import {makeWellShow} from './well.page.mjs'
import {makeCharge} from './charge.look.mjs'
import {cast,tints,seats,named,wants,grown,kinds,pair,first as first_,order as order_,place as place_,watch as watch_,takes,tally,open as open_,css as css_,makeHands,tells as tellsOwn,chosen as chosen_,heads as heads_} from './folk.mjs'
import {head} from './heads.mjs'
import {makeOwnLight,drawPalm} from './ownlight.mjs'
import {makeMoreLight,words as tellsMore} from './morelight.mjs'
import {makeCrossing} from './crossing.mjs'
import {makeClockLight,words as tellsClock,wayBack,NOTES as clockNotes} from './clocklight.mjs'
import {makeHoldTag} from './holdtag.mjs'
import {makeWatch} from './watch.mjs'
import {makeGirls,GIRLS} from './girls.mjs'
import {makeDragon} from './dragon/page.mjs'
import * as dragonLife from './dragon/life.mjs'
import {makePeople} from './people/page.mjs'
import {makeTalkwall} from './talkwall/page.mjs'
import {makeDesk as makeWorkDesk} from './people/desk.mjs'
import {makeAskPage} from './people/ask.page.mjs'
import {DRAW,onto} from './clashes.mjs'
import {press as fateOf} from './press-rattle/laws.mjs'
import {mind} from './minds.mjs'
import {room} from './room.mjs'
import {paths} from './paths.mjs'
import {makePosts,emptyTown,onward,told as toldWorlds} from '../posts/town.mjs'
import {dids} from './awaken.mjs'
import {makeFallen,moment,edge} from './fallen.mjs'
import {makeTale} from './tale.mjs'
import {speaks} from './answer-rattle/laws.mjs'
import {forceWords,forceFail as forceFail_,shortOf} from './will.page.mjs'
const lightShort=f=>k=>shortOf(k==='beam'&&f.load!==undefined?TAP:price[k],f.charge) // the same prices `dim` reads
import {makeShow} from './will.show.mjs'
import {makeGripShow} from './grip.page.mjs'
import {willMoment} from './will.light.mjs'
const {hypot,min,max,floor,sin,cos,exp,PI,sqrt,abs,asin,atan2,log}=Math
let willShow=null
const forceFail=(kind,move,why,...more)=>forceFail_(kind,move,why,...more)
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],between=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],lerp=(a,b,t)=>willShow?willShow.put(a,between(a,b,t)):between(a,b,t),len=a=>hypot(a[0],a[1],a[2]),$=id=>document.getElementById(id)
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,touch=matchMedia('(pointer: coarse)').matches,phone=touch&&min(screen.width,screen.height)<600

// ------------------------------------------------------------- the worlds
// `?train` opens the training room: you and three sisters against the Wizard, over one city.
const training=/[?&](?:train|family|crowd)\b/.test(globalThis.location?.search??'')
// Trained minds (minds.mjs). One flies for you in each world while your hands are off. The other is the one you meet:
// it is one rival all the way, it comes with you, and it takes up another way of fighting in every world.
const OPEN=+(globalThis.SEED_??52)/* the fight you come into: it has a clear first picture soon, with both of them whole and near each other over the town. Chosen again when the law changes (opening.look.mjs, opening.pick.mjs) */,schools=[['hero','wizard'],['mei','ra'],['chai','hero']],witOf=k=>mind(schools[k%schools.length][0],{side:0,seed:worlds[k].seed+OPEN}),foeOf=()=>room(schools[0][1],{side:1,seed:worlds[0].seed+OPEN}),HEADS=heads_&&{...heads_,seed:heads_.seed??1+Date.now()%9973},wits=worlds.map((_,k)=>HEADS?head(HEADS.you,{seed:HEADS.seed*100+k*10,fast:true}):witOf(k)),foe=HEADS?head(HEADS.rival,{seed:HEADS.seed*100+1,fast:true}):foeOf()
if(HEADS&&!heads_.seed)try{const u=new URL(location.href);u.searchParams.set('seed',HEADS.seed);history.replaceState(null,'',u)}catch{}
// The duel has grown bodies (flesh.mjs, held by person.mjs). The training room still has its five dressed ones, made of blocks.
const visiting=fieldLink(globalThis.location?.href)
const fitting=visiting&&Promise.all([readySuits(),prepareWall(phone)])
const people={tier:phone?'phone':'wide',...(visiting?{kinds:[]}:!training||kinds?{kinds:[...new Set([...(kinds??['aster','oro']),...GIRLS])]}:null)}
// The open world (free.mjs, climb.mjs): nobody has to fight, you begin on the ground, and nothing flies your body but you. `?duel` is the old fight.
const roaming=!training&&openWorld(globalThis.location?.search??'');let roams=null,cogs=null,pulls=null
// Each world has a town of its own. They are made one to a loading frame, and so are the four landmarks of the first one.
const turn=()=>new Promise(go=>document.hidden?setTimeout(go):requestAnimationFrame(go)),towns=[],cities=[]
const BROKEN=nothingBroken(worlds.length) // one planet state for each world, the same list in every arena
for(const w of training?worlds.slice(0,1):worlds){const t=w.post||visiting?emptyTown():makeTown(w,{phone,calm});if(!visiting&&!training&&w.key==='spark'&&!isBaselineFlight(globalThis.location?.search??''))applyAvenue(t);towns.push(t);cities.push(arena(training?{...RULE,seed:w.seed,looks:true,tempo:true,sizes:true,pours:true,whole:true,might:true,grabs:true,dives:true,force:true,city:t.grid,fighters:seats(),...(kinds?{owns:kinds}:null)}:{...RULE,seed:HEADS?w.seed+HEADS.seed:w.seed,tempo:true,sizes:true,endless:roaming&&{broken:BROKEN,worlds,heart:heart.at,owns:s=>A().s===s},climb:roaming&&!visiting&&{home:cities.length,worlds,...(HEADS?{start:HEADS.atoms}:null)},minds:[wits[cities.length],foe],pours:true,whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,things:!w.post&&!visiting,seas:true,wakes:true,city:t.grid,...pair([wits[cities.length],foe])}));await turn()}
const smooth=!visiting&&offersTown(training,globalThis.location?.search)?await import('./smooth-city/open.mjs').catch(e=>{console.warn('The blocks stay:',e.message);return null}):null,skinned=()=>smooth?.wear(view,{phone,calm,turn,keeps:true,grids:cities.filter((a,i)=>!worlds[i].post).map(a=>a.s.grid)})
if(smooth){for(const t of towns)if(t.near?.stood){smooth.front(t,phone);await turn()}}
else if(visiting)await beforePaint()
else for(let i=0;i<4;i++){towns[0].build(true);await turn()}
// The way between them is an arena too, with nothing in it. It is the one that moves.
const air=training?null:arena({...RULE,seed:77,tempo:true,sizes:true,pours:true,endless:roaming&&{broken:BROKEN,worlds,heart:heart.at,zero:()=>trip?.zero??worlds[0].top,owns:s=>A().s===s},climb:roaming&&{},minds:[true,true],city:'sky',force:true,whole:true,might:true,grabs:true,drops:true,wakes:true,...pair([true,true])}),CLIMB=12 // s: the longest anyone waits for the other to come up
// Everybody here walks a path, and the world reads it (awaken.mjs). Yours stays on this device, under one name. Both paths go where the fight goes.
if(HEADS)for(const a of cities)a.s.heads={...HEADS} // what this fight began with, kept in the fight
for(const a of air?[...cities,air]:cities)a.s.ink=beginInk() // the hit that decides (greatest.mjs)
for(const a of air?[...cities,air]:cities)a.s.verge=beginVerge(a.s.f.length) // who is close to waking (verge.mjs)
const SHELF='chimera.path',P=paths({cities:air?[...cities,air]:cities,store:visiting?null:{later:true,get:()=>localStorage.getItem(SHELF),set:t=>{if(!ours.guest)localStorage.setItem(SHELF,t)},drop:()=>localStorage.removeItem(SHELF)}}),ours=makeOurs({off:!!visiting||typeof HALF!=='undefined'&&!!HALF})
if(roaming&&!ours.off){foe.ready(new Set(schools.map(q=>q[1])));ours.begin([P,...cities,air,...wits,foe])}if(!ours.off)P.open()
// The picture and the bodies are made over the loading frames, and nothing below runs until they are whole. A tab at the back has no
// frames, so it takes plain turns. A page with its own view may hand it back at once, and then nothing waits.
const force_=makeForce()
let view=makeView($('sky'),{phone,sliced:true});if(view.next)view=await ready(view,turn)
const firstTown=skinned()?.ready(cities[0].s.grid,0)
const streetCard=!visiting&&!training&&towns[0]?.avenue&&view?.gl?startAvenue(view.gl):null
if(!training||kinds)view.flesh=await ready(makeFlesh(view.gl,{...people,sliced:true}),turn)
let feels=listener();const ears=makeEars(),eye=makeEye(),r=dice(9)
cities.forEach((a,i)=>{if(visiting||worlds[i].post)return;view.dawn(a.s.grid,i);if(!smooth||view.smooth?.off)view.work(a.s.grid,1e9)}) // the light of every city starts now, on its own thread
if(firstTown&&!await firstTown)view.work(cities[0].s.grid,1e9)
const full=cities[0].s.f[0].armour,whole=full.cells.slice(),shellSize=whole.reduce((n,c)=>n+(c>0),0)
const kept={...full,get:full.get,cells:whole};kept.get=(x,y,z)=>whole[x+full.X*(z+full.Z*y)]??0
if(fitting)await fitting
const who=cities[0].s.f.map(f=>f.name),looks=training||kinds?cast:who.map((_,i)=>({slot:i})),dolls=make=>who.map((_,i)=>training&&!kinds?make(looks[i].slot,kept,looks[i]):makePerson(i,kept,{calm,kind:kinds?.[i]}));let puppets=dolls(makePuppet);const girls=visiting||training&&!kinds||kinds?.some(k=>GIRLS.includes(k))?null:makeGirls({full:kept,calm,cell:CELL});globalThis.chimeraGirls=girls
const folks=training?null:makePeople({towns,seeds:worlds.map(w=>w.seed),phone,calm,ears,here:()=>here})
const avenuePage=visiting||training?null:makeAvenuePage({town:towns[0],view,prepared:streetCard?await ready(streetCard,turn):null,arena:()=>cities[0],onDirty:(g,d)=>{rays.mark(g,d);view.mark(g,d)},calm,search:globalThis.location?.search??'',caption})
const drake=training?null:makeDragon({rule:dragonLife,calm}),drakeYou={at:null,face:null,v:null},drakeIn={you:drakeYou,sea:null,grid:null,dt:0,time:0,sun:null,folk:null,loose:null,puff:(...a)=>puff(...a),spark:(...a)=>spark(...a),wave:(at,k)=>waves.push({at,age:0,k}),shake:k=>{shake=max(shake,k)},glow:(at,w,k)=>view.glow(at,at,w,0,1.5*k,1.0*k,.42*k)}
const giftShow=makeGiftShow({calm}),holdTag=makeHoldTag({calm}),canHoldTag=()=>door.inside&&!lesson&&!trip&&!two?.on&&!A().s.aloft&&!timeroom.still&&A().s.phase==='fight'
const keylight=makeKey({world:worlds[0].key,calm}),faces=who.map((_,i)=>makeEyes(i,{coat:looks[i].tint??(training?tints:hues)[i]})) // the lamps that follow whoever's moment it is, and the eyes
if(training||kinds)$('place').textContent=place_??'You and three sisters against the Wizard'
let star=0 // the body the picture follows
let me=first_,watching=watch_,led=false // the body you fly. In a duel it is always the first one. watching: nobody flies it, on purpose.
let here=0,trip=null,time=0,acc=0,wins=[0,0],base=worlds[0].top,wind=0,bare=null,shot=null,seenBy=null,kick=0,shake=0,lastLaw=null,oldEye=null,cut=true,came=0,stayed=false,stood=null // wind: the clock the smoke and the waves keep, which nobody ever sets back. came, stayed, stood: when they got here, on this world's clock, whether somebody asked to stay, and where you were in the last picture
let thirty,loaned // the Games, and while the hands are read, whose hands they are
const A=()=>loaned?.arena??(trip?.v?air:cities[here]),body=i=>bodyOf(A().s,i),self=()=>body(star),rival=()=>{const s=A().s,f=self(),t=s.f[f.target];return t&&t.side!==f.side?body(t.i):s.f.find(o=>o.side!==f.side&&o.within<0)??s.f[(me+1)%s.f.length]}
const prev=who.map(()=>[0,0,0]),keep=()=>A().s.f.forEach((f,i)=>{prev[i]=f.x})
keep();if(roaming&&!HEADS)for(const c of [...cities,air])c.s.minds[me]=false // your body waits for you, standing
// The way in. In the duel a friend wakes in Oro. In the training room they wake in a sister, and the Wizard is the host's to give.
// Nobody wakes in the body this screen flies, or in one that is joined into another.
let given=[] // what each one flying was told to do this step, a guest too: their body answers their own hands
const desk=makeDesk(follow(()=>({s:A().s,step(u){for(const q of guests)if(q.out)u[q.body]=q.out;u=two?.means(u)??u;u=posts?.hands(u,A().s)??u;if(ours.on)return ours.hear(u);given=u;return live_(u)}})),{order:kinds&&training?order_:training?['hero','guest-1','guest-2','guest-3','wizard']:['hero','guest-1'],busy:i=>i===me||A().s.f[i].within>=0}),way=makeEntry(desk);way.open('all')
const taken=i=>desk.seats()[i].held||ours.flies(i)
// Rule: the picture follows a person. While nobody at this screen is flying it goes to whoever came, and it glides there without a cut.
let two=null // the second picture, once the page stands
function lead(){const n=mine||two?.due?me:desk.seats().find(q=>q.held)?.i??me;if(n===star)return;star=n;if(bare){eye.hold(bare);ride.hold(bare);look.jump()}}

// The closer picture lies down over this one when it is ready. It is told what stands where, and may read the fight, never touch it.
const closer=makeCloser({canvas:$('sky'),phone,search:location.search,fight:()=>trip?.v?null:A().s,dress(v,make){view=v;avenuePage?.attach(v);if(training&&!kinds)puppets=dolls(make);posts?.meet(v);cities.forEach((a,i)=>{if(!worlds[i].post)view.work(a.s.grid,1e9,i)})}})

// A post you paste becomes a town, and you stand in its street with no trip in between (../posts/town.mjs).
const postAt=worlds.findIndex(w=>w.post);let cameFrom=null
const posts=training?null:makePosts({slot:postAt,me:()=>me,phone,calm,turn,open:!!roaming,game:{self:()=>self().x,here:()=>here,away:()=>!!trip?.v,near:()=>trip?.now?(trip.now.u>.5?trip.to:trip.from):here,base:()=>base,inside:()=>door.inside,shared:()=>ours.on,rival:()=>who[1-me]??who[1],note:t=>{note(t);lastTold=time*1000+3500},caption:(t,s)=>caption(t,s),quiet:()=>{if(glass.open)talk(false)},
  stand:()=>cities[postAt].climb?.()?.TABLE?.stand,told:()=>toldWorlds(worlds,cities),
  ground:q=>{const a=cities[postAt];BROKEN[postAt]=null;a.ground(q);return a.s.grid},enter:t=>dropIn(t),home:()=>dropBack()}});posts?.wear(view)
// Everybody is put down in another place, without a trip. t: {slot, at:[you, the others], look, yaw, tilt, inside, fly}
const DOWN=240,CARD=.6 // metres of sky a body comes down through when it is set down somewhere, and how long the name of the place stands before it
function dropIn(t){
  if(trip?.v||!door.inside||ours.on)return false;if(trip){trip=null;A().s.lift=false}
  mineNow() // whoever pressed the button is there with their own hands
  const from=A(),rise=from.climb?.()?.state;if(here!==postAt&&!t.back)cameFrom={slot:here,at:from.s.f.map(f=>[...f.x]),inside:rise?[...rise.S.inside]:null,fly:rise?rise.G.map(g=>g.fly):null,yaw:shot?.yaw??0,tilt:shot?.tilt??0,back:true}
  if(here!==t.slot){from.climb?.()?.out?.();bring(here,t.slot,{by:sub(worlds[here].top,worlds[t.slot].top),frame:[0,0,0]})}else timeroom.forget()
  arrive(t.slot) // also when a new town stands where the last one stood: it has another place in the sky
  const a=A(),s=a.s,c=a.climb?.();a.drop();s.beams=[];s.wells=[];s.phase='fight';s.hold=0;if(c){c.state.S.mood='calm';c.state.S.asks=false}
  s.f.forEach((f,i)=>{const k=i===me?0:i-(i>me?1:0);f.x=t.back?[...t.at[i]]:i===me?[...t.at[0]]:t.at[k+1]?[...t.at[k+1]]:add(t.at[1],[7*sin(k*2.4)*min(1,k),0,7*cos(k*2.4)*min(1,k)]);f.p=[0,0,0];f.v=[0,0,0];if(!c)f.home=[...f.x];f.trail=[];f.step=f.flung=f.was=f.act=f.draw=null;f.down=f.wait=f.combo=f.brink=0;f.guard=-1;f.gather=f.out=false;f.hurtBy=-1;f.jumped=s.tick
    const to=i===me?t.look??add(f.x,[sin(t.yaw),0,-cos(t.yaw)]):s.f[me].x,d=unit([to[0]-f.x[0],0,to[2]-f.x[2]]);if(d.every(Number.isFinite)&&len(d)>.5)f.face=d
    if(c){f.target=-1;c.side(i,t.inside?.[i]??true);c.fly(i,t.fly?.[i]??false)}prev[i]=f.x;arcs[i].length=0;hots[i].clear();puppets[i]?.cut?.();two?.jumped?.(f)})
  if(!c)stayed=true;came=s.time;stood=self().x;sparks.length=puffs.length=0;reins.moved();reins.stand(t.yaw,t.tilt)
  const h=self().x;bare=stand(h,rival().x,t.yaw,t.tilt,shape());eye.hold(bare);ride.hold(bare);look.jump();shot=laid(0,h,rival().x);cut=true;oldEye=null;keep();for(const f of s.f){crossShow.keep(f.i,f.x,puppets[f.i]);crossShow.goes(f.i,add(f.x,[0,DOWN,0]),f.x,time,false,CARD)}return true
}
// Back where you stood when you pressed the button. Whoever flew here on their own wings goes to the start of the first city.
function dropBack(){
  const nest=cities[0].climb?.()?.nest?.(),t=cameFrom??(nest?{slot:0,at:nest,yaw:atan2(nest[1][0]-nest[0][0],-(nest[1][2]-nest[0][2])),tilt:0,back:true}:null);if(!t||!dropIn(t))return false
  cameFrom=null;caption(worlds[here].name,2.4);return true
}

// ------------------------------------------------------------- your hands
let look=makeLook(),keys=new Set(),pad={x:0,y:0},hand={grab:0,stroke:null,power:null,guard:false,rise:0,boost:false,held:null,gather:false,bear:false,call:false,act:null},asked={},acts=[],orders=makeOrders()
let steered=-1e9,touched=-1e9,mine=false,door=makeDoor({calm}),welcomed=false
const mineNow=()=>{if(watching)return;avenuePage?.stop();touched=time;if(reins.free)return;if(door.inside)door.wake();if(!mine){mine=true;glass.stir();door.rush();if(!ours.on)A().s.minds[me]=false;seated();lead();paintMode()}}
const path_=(name,...a)=>P[name](...a),live_=u=>P.step(spot(),u)
const spot=()=>trip?.v?cities.length:here,seated=()=>ours.holds?null:mine?path_('sit',spot(),me):path_('rise') // while your hands are on it the path is yours, between worlds too
const takeBody=()=>{if(!HEADS||!watching||!door.inside)return false;watching=false;document.body.classList.remove('watched','alone');mineNow();$('whisper').textContent='';caption(who[me]+' is yours',2);return true}
const auto=()=>{mine=false;hand.stroke=hand.power=hand.act=null;acts.length=0;if(!ours.on)A().s.minds[me]=training||wits[here];seated();lead();paintMode()}
// Fly another of them. The one you leave goes on alone, and the picture glides over to the new one.
function become(i){if(!training||i===me||!A().s.f[i]||taken(i))return false;A().s.minds[me]=true;path_('rise');me=i;mine=false;if(kinds&&!watching)$('whisper').textContent=who[i]+' is yours now.';if(!led)follow_?.choose(i,A().s.time);if(watching)auto();else mineNow();hand.stroke=hand.power=hand.act=null;acts.length=0;cut=false;caption(who[i],1.6);return true}
const nextBody=(on=1)=>{let i=(me+on+who.length)%who.length;while(i!==me&&taken(i))i=(i+on+who.length)%who.length;return become(i)}
const setWatch=on=>{watching=on;if(on)auto();else mineNow()},giftCard=makeGiftCard({store:(()=>{try{return localStorage}catch{return null}})()}),ownHand=makeHands({hand,take:()=>{mineNow();const q_=A().own?.(me),f=self(),t_=notYet(q_,{down:f.down>0,held:f.heldBy.length>0});giftCard.press(q_);if(t_&&door.inside)caption(t_,1.6)},on:()=>wake(),ready:()=>door.inside&&!glass.open,watching:()=>watching,flip:()=>setWatch(!watching),name:()=>looks[me].name}),ownShow=grown?makeOwnLight({calm}):null,moreShow=grown?makeMoreLight({calm}):null,clockShow=grown?makeClockLight({calm,phone}):null,crossShow=makeCrossing({calm}),bladeOf=i=>({has:A().s.f[i].arms?puppets[i].wields??-1:open_(i)?-1:i,hot:arcs[i].hot??0,on:arcs[i].on??1,blade:drawBlade}),slowAt=x=>{const c=A().clock?.();return c?.on()&&x?max(.3,c.bubble(x)):1},follow_=kinds&&training?makeWatch(who.length):null,watchOver=(events,s)=>{follow_.hear(events,s.time);if(!watching||mine)return;const i=follow_.pick(s.f,me,s.time);if(i!==me&&i>=0&&!taken(i)){led=true;become(i);led=false}} // whoever only looks is shown whoever has the most happening
const quick={up:[[0,0,0],[0,1,.12]],down:[[0,1,0],[0,0,.12]],left:[[1,0,0],[0,0,.12]],right:[[0,0,0],[1,0,.12]]}
const arrows={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyI:'up',KeyK:'down',KeyJ:'left',KeyL:'right'}
const typing=e=>e.target instanceof HTMLElement&&/^(INPUT|TEXTAREA)$/.test(e.target.tagName)
addEventListener('keydown',e=>{
  if(typing(e)){if(e.key==='Escape')wallChat(false,'key','Escape','typing');return}
  if(e.metaKey||e.altKey||e.ctrlKey)return
  if(!door.inside){if((e.code==='Space'||e.code==='Enter')&&e.target!==$('skip')){e.preventDefault();if(!e.repeat)press(true)}return}
  if(HEADS&&watching&&!/^(KeyM|Escape|Tab|F\d+)$/.test(e.code)){e.preventDefault();wake();if(!e.repeat)takeBody();return}
  if(e.target instanceof HTMLButtonElement&&(e.code==='Space'||e.code==='Enter'))return
  if(e.code==='Escape'&&avenuePage?.stop()){e.preventDefault();return}
  if(e.code==='Escape'&&spy.away()){e.preventDefault();return}
  if(e.code==='Escape'&&reins.key(e)){e.preventDefault();return} // it only let go of the mouse
  if(twoHomes?.key(e)){wake();e.preventDefault();return}
  wake();if(e.code==='KeyP'){if(!e.repeat)chalk();return}if(e.code==='Enter'||e.code==='KeyT'||e.code==='Escape'){e.preventDefault();if(!e.repeat){if(e.code==='Escape'&&!glass.open){if(door.inside)padroom.open('menu')}else talk(!glass.open,'key',e.code)}return}
  if(e.code==='KeyU'){if(!e.repeat)tuner.toggle(undefined,'key');return}if(e.code==='Period'){if(!e.repeat)tuner.next();return}if(reins.key(e)){avenuePage?.stop();keys.add(e.code);touched=time;e.preventDefault();return}
  if(e.code==='KeyM'){mute();return}if(e.code==='BracketRight'){if(!e.repeat)spy.press(']');return}if(e.code==='Digit0'){if(!e.repeat)shout.flip();return}if(e.code==='KeyH'){showChat(document.body.classList.contains('alone'),'key','KeyH');return}
  if(thirty?.key(e)){e.preventDefault();return}
  if(roams?.KEYS[e.code]){if(!e.repeat){mineNow();roams.press(roams.KEYS[e.code])}e.preventDefault();return}
  if(e.code==='KeyO'){if(!e.repeat)flyOut();return}if(e.code==='KeyY'){if(!e.repeat)nextCamera();return}
  if(e.code==='Digit5'||e.code==='Numpad5'||e.code==='Digit6'||e.code==='Numpad6'){keys.add(e.code);mineNow();e.preventDefault();return}
  if(e.code==='KeyJ'){if(!e.repeat){hand.grab=time+.35;keys.add('KeyJ');mineNow()}e.preventDefault();return}
  if(e.code==='Tab'&&training){e.preventDefault();if(!e.repeat){const on=e.shiftKey?who.length-1:1;let i=(me+on)%who.length;while(i!==me&&taken(i))i=(i+on)%who.length;become(i)}return}
  if(e.code==='PageDown'||e.code==='PageUp'||e.code==='End'){keys.add(e.code);mineNow();e.preventDefault();return} // smaller, bigger, back to yourself
  const t_={KeyI:'slow',KeyK:'hold',KeyL:'again'}[e.code];if(t_){if(!e.repeat)hand.power=t_;keys.add(e.code);mineNow();e.preventDefault();return}
  const n=/^(?:Digit|Numpad)([1-4])$/.exec(e.code)?.[1];if(n){const p=powers[n-1];if(!(e.repeat&&(p==='beam'||p==='well')))hand.power=p;hand.held=p;if(p==='beam')keys.add('Beam');mineNow();e.preventDefault();return}
  if(arrows[e.code]){if(!e.repeat){hand.stroke=quick[arrows[e.code]];mineNow()}e.preventDefault();return}
  if(e.code==='KeyQ'||e.code==='KeyE'){keys.add(e.code);if(!turned){turned=true;hint('turn','Q and E turn the view. Space and C fly you up and down.',4)}e.preventDefault();return} // turning the view is not taking over
  if(['KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight','KeyC','KeyF','KeyG','KeyR','KeyV','KeyB','KeyN','KeyX','KeyZ'].includes(e.code)){keys.add(e.code);mineNow();e.preventDefault()}
})
addEventListener('keyup',e=>{if(e.key==='Meta')keys.clear();if(/^(?:Digit|Numpad)[1-4]$/.test(e.code)){hand.held=null;if(e.code.endsWith('1'))keys.delete('Beam')}keys.delete(e.code);if(e.code==='Space'||e.code==='Enter')press(false)});addEventListener('blur',()=>{keys.clear();hand.guard=hand.boost=hand.gather=hand.bear=hand.call=hand.pull=hand.push=false;hand.held=hand.act=null;hand.rise=0;draw=null;look.clear();turning=false;left_=null;showHands();pinned=null;press(false)})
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
    note(`You're in, and ${who[me]} is yours whenever you like. `+(touch?'Your left thumb flies. On the right, flick to strike, drag slowly to look round.':'Flick to strike, W A S D to fly. Drag slowly, or with the right button, to look round, and scroll to zoom.')+` Or just tell me what to do: “slam down”, “charge up”${training?'':' or “take us to Lantern Reach”'}.`,[{call:'door(15, 1)',out:'3',unit:'yours',code:doorText,says:'The light had been travelling for 0.15 seconds on this world’s clock. One hundredth less and it would have gone back.'}])
    if(touch){$('whisper').textContent='Your left thumb flies. On the right, flick to strike.';lesson=time+LESSON;document.body.classList.add('lesson')}
    else if(!document.body.classList.contains('alone'))$('whisper').textContent=watching?'You only watch. The picture goes to whoever has the most happening.':`${who[me]} is yours. `+(inHand?`Left stick moves you, ${padNames(inHand).strike} attacks.`:"Flick to strike, drag to look, W A S D to fly.")} // over the fight one line, in the chat all of it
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
  if(e.pointerType==='touch'&&takeBody())return
  wake();const [x,y,w,h]=spotOf(e);$('sky').setPointerCapture(e.pointerId);document.activeElement?.blur?.()
  if(e.pointerType==='touch'){heard(look.down(e.pointerId,x,y,e.timeStamp/1000,{w,h,look:reins.free&&x>w*.42}));showHands();return}
  rightDrag(e);if(e.pointerType!=='mouse')begin(e);else if(e.button===0)leftDown(e)
})
// The right mouse button looks. It is one more finger, with a name of its own.
function rightDrag(e){if(e.pointerType!=='mouse')return;const on=!!(e.buttons&6),[x,y,w,h]=spotOf(e),t=e.timeStamp/1000;if(on&&!turning)look.down('mouse',x,y,t,{w,h,look:true});else if(turning)look.move('mouse',x,y,t);if(turning&&!on)look.up('mouse',t);turning=on}
// The left one is a finger too: quick is a cut, slow looks. With the right one down, or the mouse turning the view already, every stroke of it is a cut.
let left_=null;function leftDown(e){if(left_!==null||draw)return;if(turning||reins.locked){begin(e);return}const [x,y,w,h]=spotOf(e);left_=e.pointerId+' left';look.down(left_,x,y,e.timeStamp/1000,{w,h,alone:!reins.free,look:reins.free})}
function leftUp(e,gone){if(left_===null)return;const id=left_;left_=null;if(gone)look.drop(id);else heard(look.up(id,e.timeStamp/1000));showHands()}
function begin(e){if(draw)return;const [x,y]=spotOf(e);draw={id:e.pointerId,at:e.timeStamp,p:[[x,y,0]]};line.setAttribute('points','');ink.style.opacity=1}
$('sky').addEventListener('pointermove',e=>{
  const all=e.getCoalescedEvents?.(),list=all?.length?all:[e]
  if(e.pointerType==='touch'){for(const c of list){const [x,y]=spotOf(c);heard(look.move(e.pointerId,x,y,c.timeStamp/1000))}showHands();return}
  rightDrag(e);if(e.pointerType==='mouse'&&e.button===0)(e.buttons&1?leftDown:lift)(e)
  if(left_!==null&&e.pointerType==='mouse'){for(const c of list){const [x,y]=spotOf(c);heard(look.move(left_,x,y,c.timeStamp/1000))}showHands();return}
  if(draw?.id!==e.pointerId||e.button>=0)return
  for(const c of list){const [x,y]=spotOf(c);if(draw.p.length>=3000)draw.p=draw.p.filter((_,i)=>i%2===0);draw.p.push([x,y,max(draw.p.at(-1)[2],(c.timeStamp-draw.at)/1000)])}
  showHands()
})
const lift=e=>{wake()
  if(e.pointerType==='touch'){if(e.type==='pointercancel')look.drop(e.pointerId);else heard(look.up(e.pointerId,e.timeStamp/1000,{watching:!mine}));showHands();return}
  if(e.type==='pointercancel'){if(turning)look.drop('mouse');turning=false}else rightDrag(e)
  if(left_!==null&&e.pointerType==='mouse'&&(e.type==='pointercancel'||e.button===0)){leftUp(e,e.type==='pointercancel');return}
  if(draw?.id!==e.pointerId||e.type==='pointerup'&&e.button===2)return
  const p=draw.p,far=p.reduce((m,q)=>max(m,hypot(q[0]-p[0][0],q[1]-p[0][1])),0);draw=null;showHands()
  if(e.type!=='pointercancel'){if(far<9)heard({tap:true});else cutBy(p)}
}
for(const t of ['pointerup','pointercancel'])$('sky').addEventListener(t,lift)
$('sky').addEventListener('contextmenu',e=>e.preventDefault())
$('sky').addEventListener('wheel',e=>{e.preventDefault();if(door.inside){avenuePage?.stop();reins.wheel(e)}else look.zoom(exp(max(-600,min(600,e.deltaY*(e.deltaMode===1?16:1)*(e.ctrlKey?6:1)))*.0012))},{passive:false})
const deeds=['ask','mend','give','tag','join'],touching=[];addEventListener('blur',()=>touching.forEach(down=>down.clear()))
for(const b of document.querySelectorAll('[data-do]')){
  const d=b.dataset.do;if(d==='own')continue;if(training?d==='leave'&&!kinds:['give','tag','join'].includes(d))b.hidden=true // no friend here to give to, or no other world to fly to
  const down=new Set(),on=e=>{e.preventDefault();wake();down.add(e.pointerId??'key');if(d==='leave'){if(training)nextBody();else flyOut();return}mineNow();if(d==='guard')hand.guard=true;else if(d==='gather')hand.gather=true;else if(d==='bear')hand.bear=true;else if(d==='pull')hand.pull=true;else if(d==='push')hand.push=true;else if(deeds.includes(d))hand.act=d;else if(d==='rise'||d==='fall')hand.rise=d==='rise'?1:-1;else if(d==='grab'){hand.grab=time+.35;hand.call=true}else{hand.power=d;hand.held=d}},off=e=>{if(e.type==='blur')down.clear();else down.delete(e.pointerId??'key');if(down.size)return;if(hand.held===d)hand.held=null;if(d==='guard')hand.guard=false;if(d==='gather')hand.gather=false;if(d==='bear')hand.bear=false;if(d==='pull')hand.pull=false;if(d==='push')hand.push=false;if(d==='grab')hand.call=false;if(hand.act===d)hand.act=null;if(d==='rise'||d==='fall')hand.rise=0}
  b.addEventListener('pointerdown',on);for(const t of ['pointerup','pointercancel','pointerleave'])b.addEventListener(t,off)
  b.addEventListener('keydown',e=>{if((e.code==='Space'||e.code==='Enter')&&!e.repeat)on(e)});b.addEventListener('keyup',off);b.addEventListener('blur',off);touching.push(down)
}
const cutsOn=[[[0,0,0],[1,-.2,.11]],[[0,0,0],[-1,-.2,.11]],[[0,0,0],[.2,1,.11]],[[0,0,0],[0,-1,.11]]];let cutNow=0
const pads=makePad();const SOON=/\b(x\.pull|makeForce)\b/.test(String(arena))?[]:['pull','push'];let stickNow=null,gone=1/60,own=-1
// Rule: the first controller somebody presses is yours, also when you were on the keys a moment ago. Every other one is its own person.
// Until then the first one lying there may look around, and that takes nothing.
const free=(g,i)=>!!g?.connected&&desk.seatOf('pad '+i)===null,awake=(g,i)=>free(g,i)&&([...(g.buttons??[])].some(b=>b?.pressed)||[...(g.axes??[])].slice(0,2).some(v=>abs(v)>.6))
// The buttons on the screen are named after whatever is in your hands: the controller while you use it, the keys again when you type.
let inHand='';const call=id=>{if(id===inHand)return;inHand=id;ownHand.label(id);const n=id?padNames(id):null;for(const b of document.querySelectorAll('#acts [data-do]')){const s=b.querySelector('small');if(!s)continue;s.dataset.key??=s.textContent;s.textContent=n?n[b.dataset.do]??'':s.dataset.key};padroom.inHands(id)}
const padroom=makePadRoom({own:()=>A().own?.(me)??null,gift:()=>{const q=A().own?.(me);if(q)ownHand.say(q.name,q)},law:()=>A().s,me:()=>me,arms:()=>A().arms(),rival,near:()=>len(sub(rival().x,self().x))<HANDY,thing:()=>!!A().within(self().i),let:()=>{hand.grab=time+.35},drop:()=>{hand.grab=0},cast:()=>{hand.power='hurl'},price:k=>price[k],trip:()=>!!trip,time:()=>time,ready:()=>time>.4&&view,
  inside:()=>door.inside,open:()=>{if(!door.inside)globalThis.chimera.open()},mine:()=>mine,take:mineNow,stay:()=>{touched=time},friend:()=>A().s.f.some(o=>o!==self()&&o.side===self().side&&!o.out)||folks?.wall?.state.reading?.open!=null,wakes:()=>!!A().wake?.(),become:d=>{if(two?.swaps)return true;for(let i=1;i<who.length;i++)if(become((me+d*i+who.length*i)%who.length))return true;return false},training,name:()=>who[me],named:i=>who[i],seatOf:w=>desk.seatOf(w),move:(a,b)=>way.move(a,b).ok,home:w=>way.home(w),rest:()=>auto(),foe:()=>who[rival().i],takes:()=>A().takes??[],face:near=>{if(near&&!two?.theirs(me))look.face()},
  caption,speak:()=>!!asks?.takes(true),talk:on=>on?chatLine('pad','touchpad'):talk(false,'pad','touchpad'),talking:()=>glass.open,wishes:()=>!!globalThis.chimeraWish?.open,camera:()=>VIEWNAMES[camera],nextCamera,yaw:()=>shot?.yaw??0,leave:()=>flyOut(),wake,call:id=>call(id),ears,sound:on=>{if(on!==ears.on)mute()},fps:()=>1000/max(1,beat.avg),glass:at=>onGlass(at),
  placed:()=>{keep();for(const f of A().s.f)f.jumped=A().s.tick+1},touch,back:()=>{last=performance.now();touched=time;if(!glass.open)$('sky').focus?.({preventScroll:true})},
  options:()=>[...ours.options(),...shout.options,...(seeAll?.options()??[]),...(two?.options()??[]),...(cogs?[cogs.option]:[]),...(roams?.options?.()??[]),...(folks?[{id:'street',name:'People in the street',on:()=>folks.on,flip:()=>folks.set(!folks.on)}]:[]),{id:'crisp',name:'Crisp picture',on:()=>crisp,flip:()=>setCrisp(!crisp)},{id:'rain',name:'Storm rain',on:()=>rainTarget()>0,flip:()=>$('rain').click()},{id:'chalk',name:'Chalk view',on:()=>!!door.peeking,flip:()=>chalk()}],
  go:q=>{location.search=q},quit:()=>{const up=(()=>{try{return parent!==globalThis&&parent.document.getElementById('home')}catch{return null}})();if(up)up.click();else location.href=new URL('../',location.href).href}},{pads,calm,search:location.search,soon:SOON})
// Everybody else with a controller at this screen has the very same hands, for the body they sit in. While they are asked, what is "yours" in this
// file is theirs: whatever another block adds to `hands` is theirs too. Whoever draws a picture for each of them says which way it looks (README, "For two pictures").
const BLANK={...hand}
function lend(q,fn){
  const was=[me,star,mine,stickNow,hand,keys,asked,acts,pad,held0,cutNow,steered,touched,inHand,shot];q.hand??={...BLANK};q.keys??=new Set();q.asked_??={};q.acts??=[];q.pad??={x:0,y:0};
  [me,star,mine,stickNow,hand,keys,asked,acts,pad,held0,cutNow,inHand,shot]=[q.body,q.body,true,q.g??null,q.hand,q.keys,q.asked_,q.acts,q.pad,!!q.held0,q.cut??0,q.id??'pad',globalThis.chimeraViews?.shot?.(q.n)??shot]
  const was_=theirs;theirs=true;try{return padroom.as(q,fn)}finally{theirs=was_;q.held0=held0;q.cut=cutNow;[me,star,mine,stickNow,hand,keys,asked,acts,pad,held0,cutNow,steered,touched,inHand,shot]=was}
}
let guests=[],theirs=false // guests: whoever they are in this picture. theirs: these hands are one of theirs now, and what is said about them starts with their name
// Read the wings before the click, including the first picture after a drop.
const preparePad=(pad,i)=>{pad.falling=!!A().climb()?.state.G[i]?.pull?.dive}
const guestsRead=all=>{guests=padroom.here(all,own);for(const q of guests){if(q.lost)continue;q.body=desk.seats().findIndex(s=>s.seat===desk.seatOf(q.who));q.id=all[q.at]?.id||'pad';lend(q,()=>{preparePad(q.pads,q.body);const g=q.g=stickNow=q.pads.read(all.map((p,i)=>i===q.at?p:null),true,gone);padroom.other(q,g,all);reach(g);if(g.active)wake();if(g.view){wake();nextCamera()}if(g.leave){wake();flyOut()}})}}
const guestsAsk=first=>{for(const q of guests)q.out=q.lost||desk.seatOf(q.who)===null?null:lend(q,()=>hands(first))}

addEventListener('keydown',()=>call(''))
const taken_=i=>{const n=desk.seatOf('pad '+i);return n===null?0:desk.seats().filter(q=>q.held).findIndex(q=>q.seat===n)+1}
const reach=g=>{
  if(g.stroke)hand.stroke=g.stroke==='next'?cutsOn[cutNow++%4]:g.stroke;if(g.power==='hurl'&&!(g.take&&A().arms()?.wants(self())))hand.grab=time+.35;else if(g.power&&!(g.power==='hurl'&&g.take&&A().arms()?.wants(self())))hand.power=g.power; // the same button takes the nearest thing: them if they are close, a saber that lies loose if your hand is empty, a piece of the city if not
}
function readPad(){ // once a frame, whoever is playing
  if(!twoHomes?.active&&thirty?.active&&!loaned)return inGames(readPad)
  let all=[];try{all=tuner.pads(timeroom.pads(Array.from(navigator.getGamepads?.()??[]),i=>i===own?0:taken_(i)||(own<0?0:-1),gone),gone)}catch{}if(posts)all=posts.pads(all); // a page inside another page may not be allowed to ask
  if(door.inside&&!padroom.checking)padroom.roll(all,all[own]?.connected?own:-1);const keyed=mine&&own<0&&time-touched<12&&!padroom.lost&&!padroom.checking;if(!all[own]?.connected)own=keyed?-1:two?.first(all)??all.findIndex(awake)
  preparePad(pads,me);const took=padroom.takes(all,i=>free(all[i],i),gone);if(keyed&&own<0)own=took // whoever presses, plays (padtakes.mjs)
  const at=own>=0?own:keyed?-1:all.findIndex(free),g=stickNow=pads.read(all.map((p,i)=>i===at?p:null),door.inside,gone);if(twoHomes?.active){if(g.any){if(!inHand)call(all[own>=0?own:at]?.id||'pad');wake()}return}ownHand.chord(pads.live?.b??[...(all[own>=0?own:at]?.buttons??[])].map(b=>!!b?.pressed),g,gone,typeof padroom==='undefined'?null:padroom);if(g.any&&!inHand){if(door.inside)talk(false);call(all[own>=0?own:at]?.id||'pad')}if(g.hold!==null)press(g.hold);padroom.tick(g,all,gone);if(g.zoom&&door.inside&&!globalThis.chimeraLook?.reins)look.zoom(exp(g.zoom*1.6*gone));if(!door.inside)return
  if(thirty?.active){if(thirty.seat>=0){reach(g);if(g.lock)reins.ask('lock')}return}
  sea_.pad(all[own>=0?own:at]);way.pads(all,{skip:padroom.checking?all.map((_,i)=>i):[own],stay:i=>padroom.sits(i),forward:(i,r)=>two.felt(i,r)??(shot?[sin(shot.yaw),0,-cos(shot.yaw)]:null)})
  if(!padroom.checking)guestsRead(all)
  reach(g)
  if(g.any)takeBody()
  if(g.active){if(!inHand)talk(false);call(all[own>=0?own:at]?.id||'pad');wake();mineNow()}if(g.chat){wake();talk(!glass.open,'pad','touchpad');if(glass.open)voice.pad()}if(g.view){wake();nextCamera()}if(g.lock)wake();lockPress(g,time,{on:()=>reins.lock!==null,asks:()=>reins.ask('lock'),says:()=>caption(`Still locked on ${who[reins.lock]??'them'}`,1.2)});if(g.glass){wake();spy.press(padNames(inHand).glass)}if(mine&&(g.look[0]||g.look[1]))touched=time;if(g.leave){wake();if(training&&kinds)nextBody();else flyOut()}
}
const lockPress=makeLockPress()
const wish_=makeWish(),HANDY=18;let held0=false // m: this close, the grabbing button means them
function hands(first){ // what you ask for, in the world's own directions
  if(!hand_open(+!!mine,loaned?loaned.player>=0?2:1:0))return null
  if(!loaned&&roams?.twice()&&!self().hold)hand.stroke=null // a controller said it by name already. The same press drawn as a path would wait here, and then say that you are busy
  const f0=self()
  const g=stickNow,k=c=>keys.has(c)?1:0,yaw=shot?.yaw??PI/2
  const x=k('KeyD')-k('KeyA')+pad.x+(g?.x??0),z=k('KeyW')-k('KeyS')+pad.y+(g?.y??0),y=k('Space')-k('KeyC')+hand.rise+(g?.rise??0)
  const out={...(hand.own?{own:true}:null),...(k('KeyL')||g?.late?{late:true}:null),...(k('KeyK')||hand.held==='hold'||g?.holding?{holding:true}:null),...(k('PageDown')||g?.small?{small:true}:null),...(k('PageUp')||g?.big?{big:true}:null),...(k('End')||g?.myself?{myself:true}:null),move:[sin(yaw)*z+cos(yaw)*x,y+(two?.hands(me)??reins).rise(z,f0),-cos(yaw)*z+sin(yaw)*x],boost:!!(k('ShiftLeft')||k('ShiftRight')||hand.boost||g?.boost),guard:!!(k('KeyF')||hand.guard||g?.guard),gather:!!(k('KeyG')||hand.gather||g?.gather),pull:!!(k('Digit5')||k('Numpad5')||hand.pull||g?.pull),push:!!(k('Digit6')||k('Numpad6')||hand.push||g?.push),bear:!!(k('KeyZ')||hand.bear||g?.bear),stroke:null,power:null,act:k('KeyR')?'ask':k('KeyV')?'give':k('KeyX')?'mend':k('KeyB')?'tag':k('KeyN')?'join':hand.act??g?.act??null}
  // Tilting the view while steering must never drag an explicit up press down or release a held down button.
  if(y>0&&out.move[1]<y)out.move[1]=y
  else if(g?.on?.includes('jump')&&out.move[1]<0)out.move[1]=0
  if(roaming&&z){const p=A().climb()?.state.G[me]?.pull;if(y<0||p?.down>0||p?.dive)out.move[1]=y}
  if(self().seam)out.lean=hand.held==='beam'||keys.has('Beam')||g?.lean?1.7:.75 // held light: keep the beam down to push, let up to cool
  Object.assign(out,(two?.hands(me)??reins).mean(f0.x,others()))
  if(loaned&&first&&f0.downed?.part&&(hand.stroke||hand.power||hand.grab>time)){out.wakePress=true;hand.stroke=hand.power=null;hand.grab=0}
  const dim=k=>!self().seam&&!(k==='again'&&A().clock?.()?.may(me))&&!(k==='hold'&&A().clock?.()?.look(me)?.hold?.stage===2)&&self().charge<(k==='beam'&&self().load!==undefined?TAP:price[k])&&!(k==='beam'&&A().s.phase==='fight'&&onto(A().s,self())) // too little light for it. A beam somebody still holds takes your hands for next to none, as the chat says too
  if(first){const w=wish_.step({press:hand.power??null,dim,filling:out.gather||self().gather===true,free:self().down<=0&&A().s.phase==='fight',time});hand.power=w.power;if(w.say)caption('The light is coming in. Keep holding, it goes by itself.',1.8)}
  if(first&&hand.power&&dim(hand.power))caption(touch?'Hold Gather to fill up. It is fastest when you stand still.':'Hold G to fill up. It is fastest when you stand still.',3)
  if(x||y||z||out.guard||out.gather||out.bear||out.small||out.big||out.myself||out.holding||out.late||out.act||hand.stroke||hand.power)steered=time
  // A press a moment early is kept until it can land. One that cannot work says why, and is let go.
  if(first)for(const k of ['stroke','power']){
    if(hand[k]!==asked[k]){asked[k]=hand[k];asked[k+'Age']=0}if(!hand[k])continue
    const s=A().s,f=self(),over=s.phase!=='fight',why=(f.down>0?1:0)|(k==='stroke'&&(f.act||f.wait>0||f.step)?2:0)|(over?4:0)|(k==='power'&&dim(hand.power)?8:0),fate=fateOf(min(255,asked[k+'Age']++),why)
    if(fate===2)continue;if(fate===1)out[k]=hand[k];else if(fate===3)forceFail(k,hand[k],why,s,{short:lightShort(self()),touch,pad:inHand?padNames(inHand):null,say:captionYours});hand[k]=null}
  const q=self();if(acts.length&&fit(acts[0],q)){if(!obey(acts[0],out,{yaw,free:!(x||y||z),time}))acts.shift();touched=time}
  // The same button, kept down with an empty hand, calls: the saber flies to you, or the hand you lost does. With the guard up it lets go of what you hold.
  const D=A().arms();if(D&&(k('KeyJ')||hand.call||g?.take)&&(D.wants(f0)||f0.arms.calls>=0)&&!out.guard){out.call=true;out.stroke=null;hand.grab=0;steered=touched=time}
  else if(D&&first&&hand.grab>time&&out.guard&&!f0.hold&&D.armed(f0)&&len(sub(rival().x,f0.x))>=HANDY){out.let=true;hand.grab=0;steered=time}
  // Hands. Press once to take hold, again to throw. Hold on and fly down, and the ground gets both of you.
  if(first&&(hand.grab>time||f0.hold&&out.stroke)){if(f0.hold){out.throw=x||y||z?[...out.move]:out.aim?[...out.aim]:true;out.stroke=null;hand.grab=0;steered=time}else if(!f0.act&&!f0.step&&f0.handWait<=0&&f0.down<=0){out.grab=true;out.stroke=out.power=null;hand.grab=0;steered=time}else if(hand.grab>time&&(f0.down>0||A().s.phase!=='fight')){hand.grab=0;forceFail('grab','grab',(f0.down>0?1:0)|(A().s.phase!=='fight'?4:0),A().s,{touch,pad:inHand?padNames(inHand):null,say:captionYours})}}else if(first&&hand.grab>0&&hand.grab<=time){const busy=!!(f0.act||f0.step||f0.handWait>0);hand.grab=0;if(!f0.hold&&busy)forceFail('grab','grab',2,A().s,{touch,pad:inHand?padNames(inHand):null,say:captionYours})}
  if(out.grab)delete out.target // an open hand takes whatever is nearest: them, or a piece of the city
  if(f0.hold&&!held0&&!A().s.aloft&&time>captionOff){held0=true;caption(touch?'You have them. Hold Fall and take them down.':inHand?`You have them. Let go of ${padNames(inHand).grab} to throw them where you lean.`:'You have them. Fly down hard and take them with you. Press again to throw.',3)}else if(!f0.hold)held0=false
  padroom.turn(out);if(y&&(x||z)&&!g?.rise)out.on=[...(out.on??[]),y<0?'drop':'rise'] // a key says it as a button does (tip.mjs)
  if(wish_.waits&&!self().grip?.piece)out.pull=out.push=false;if(g?.windup)out.gather=true;out.pouring??=!!(hand.held==='beam'||keys.has('Beam')||g?.lean||g?.windup);if(hand.held==='well'||g?.well)out.placing=true;{const r_=two?.hands(me)??reins;const look_=out.act==='mend'?(r_.dot?.(self().x,[])??r_.mean?.(self().x,[])?.aim??(two?.theirs?.(me)?self().face:wellShow.gaze(self(),null))):out.placing||out.pull||out.push||out.power==='well'?wellShow.gaze(self(),reins.dot(self().x,others())):undefined;if(look_)out.gaze=look_;else if(out.grab||out.throw||self().hold){const l_=wellShow.gaze(self(),reins.dot(self().x,others()));if(l_)out.gaze=l_}}{const lock_=(two?.hands(me)??reins).lock;sight_.hands(self().i,A().s,out,lock_);if(Number.isInteger(lock_))out.locks=lock_}if(out.stroke&&out.bear)out.will=true
  if(first&&sea_.take())out.wake=true // a blow thrown while you bear is a hardened one
  return roams&&!loaned?cogs.ask(asks?asks.hands(out,o=>roams.ask(o,first,A().s)):roams.ask(out,first,A().s)):out
}

// ------------------------------------------------------------- light and dust
const sparks=[],puffs=[],flashes=[],waves=[],arcs=who.map(()=>[])
const spark=(x,v,life,w,c,drag=.6,fall=9)=>{if(sparks.length<1300)sparks.push({x:[...x],v,life,age:0,w,c,drag,fall})}
const puff=(x,v,size,grow,life,c,thick=.5)=>{if(puffs.length>240)puffs.shift();puffs.push({x:[...x],v,size,grow,life,age:0,c,thick,k:r()})}
// Every flash asks the light first: a second holds so much and no more, so no fight can strobe.
const flash=(at,power,color,life=.22)=>{if(flashes.length>=48){if(power<150)return;flashes.shift()}const g=keylight.flash({power,life:lasts(life)});flashes.push({at:[...at],power:power*g,color,life:lasts(life,g),age:0,g})}
const any3=k=>{const a=r()*2*PI,b=r()*2-1,c=sqrt(1-b*b);return [c*cos(a)*k,b*k,c*sin(a)*k]}
const dust=[[.6,.6,.6],[.75,.86,.9],[.55,.36,.24],[.9,.8,.62],[.62,.44,.26],[.5,.54,.6],[.72,.64,.54],[.8,.9,1]]
willShow=makeShow({calm,phone,r,dust,tint:i=>tint(i),before:()=>prev,palm:i=>palm(i),reach:(i,at,t)=>puppets[i]?.reach?.(at,t),id:p=>A().s.aloft?0:A().s.grid.get(floor(p[0]/CELL+X/2),floor(p[1]/CELL),floor(p[2]/CELL+Z/2)),wet:p=>!A().s.aloft&&!!sea_.open(p,A().sea()),rain:()=>rainNow,
  spark,puff,ring:(...v)=>ringPuffs(...v),flash,feel:(a,b)=>{kick=max(kick,a);shake=max(shake,b)},
  sound:(what,at,q)=>{const say=(type,k)=>ears.play({type,at,by:q.by,to:q.to,energy:q.energy*k},ear(),A().s.pace,whose(q.by)),felt=(type,k)=>padroom.hear([{type,at,by:q.by,to:q.to,energy:max(1.2e6,q.energy*k)}]);if(what==='leave')say('sonic',1);else if(what==='hit'){say('release',1);felt('release',1);if(q.by===me||q.to===me)ears.near('boom',.55*q.k)}else if(what==='tug')felt('hurl',.4);else if(what==='jolt'){say('crash',1);felt('release',.8);if(q.by===me||q.to===me)ears.near('boom',.42*q.k)}}})
function show(e){ // one event from the law becomes light
  if(e.type==='foot'&&e.shake>.02){if(!calm)shake=max(shake,feltShake(e,eyeNow.at));const z=e.size,n=phone?2:4;for(let j=0;j<n;j++)puff(add(e.at,[any3(z)[0],.2*z,any3(z)[2]]),add(any3(1.6),[0,1.1,0]),.3*z,1.2*z,.8,[.72,.66,.58],min(.26,.06+.5*e.shake))}
  if(all_.hear(e,A().s,{me,mine,here}))return
  const newSwell=glow.hear(e,A().s,me,mine,hint)
  if(!roams&&mine&&e.type==='up-stop'&&e.by===me){const l=upStopLine(e);if(l)caption(l,1.8)}
  if(two?.on&&two.theirs(e.by)&&e.type==='up-stop'){const l=upStopLine(e);if(l)two.says(e.by,l,1.8)}
  if(mine&&(e.type==='dodge'||e.type==='tip'))tipWord_.hear(e,{mine,flies:!!A().climb?.()?.state.G[me]?.fly,speed:len(A().s.f[me].v),button:()=>touch&&!inHand?'Fall':inHand?padNames(inHand).fall:'C'})
  const whoOf=i=>i>=0?(A().s.f[i]?.name??who[i]??null):null
  if(mine){const fw=forceWords(e,me,{short:lightShort(self()),touch,pad:inHand?padNames(inHand):null,name:whoOf});if(fw)captionYours(...fw)}
  if(two?.on&&two.theirs(e.by)){const g2=guests.find(q=>!q.lost&&q.body===e.by),fw2=forceWords(e,e.by,{short:lightShort(A().s.f[e.by]),touch:false,pad:g2?padNames(g2.id||'pad'):null,name:whoOf});if(fw2)two.says(e.by,...fw2)}
  if(willShow.hear(e,A().s))return
  if(willMoment(e,{s:A().s,tint,r,flash,spark,puff,ring:ringPuffs,any:any3,few:phone?.6:1,calm,feel:(a,b)=>{kick=max(kick,a);shake=max(shake,b)}}))return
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
  else if(e.type==='mirror'||e.type==='burn'&&newSwell&&!calm){flash(at,1300,hue.map(x=>x*2),.35);kick=max(kick,.6);shake=max(shake,.8);for(let i=0;i<90;i++)spark(at,any3(30+80*r()),.3+.6*r(),.06,hue.map(x=>x*(2+3*r())))}
  else if(e.type==='well')flash(e.place??at,70,tint(e.by).map(v=>.7+v),.35)
  else if(e.type==='collapse'){const n_=Math.cbrt(e.m??1);flash(at,2200*n_,[2.4,1.9,1.35],.5);kick=1;shake=max(shake,.8);for(let i=0;i<(calm?30:120);i++)spark(at,any3((60+130*r())*n_),.4+.7*r(),.08,[2.9,2.1,1.25]);for(let i=0;i<12;i++)puff(at,any3(30*n_),3,14,1.6,[.78,.72,.64],.35)}
  else if(e.type==='step'||e.type==='arrive'){flash(at,420,hue.map(x=>x*1.5),.25);for(let i=0;i<30;i++)spark(at,any3(18),.35,.06,hue.map(x=>x*3),3,0)}
  else if(e.type==='win'){flash(at,1500,[2.6,2,1.4],.6);kick=.8;shake=1;for(let i=0;i<220;i++)spark(at,any3(40+120*r()),.8+1.4*r(),.07,(r()<.5?hue:[1,.86,.6]).map(x=>x*(2+3*r())))}
  else if(e.type==='guard'&&arcs[e.by])arcs[e.by].ring=.001
  else if(e.type==='gather'){}
  else if(e.type==='dive'){ // the long way down: one slow swell of light, a ring of dust along the ground and a column that stands after it
    const k=min(1.6,sqrt(E/1.2e7));flash(add(at,[0,3,0]),900*k,[2.4,1.7,1.1],.9);kick=1;shake=1
    for(let i=0;i<40;i++){const a=i/40*2*PI,o=[cos(a),0,sin(a)];puff(add(at,o.map(v=>v*4)),add(o.map(v=>v*(34+30*r())*k),[0,3+5*r(),0]),2.2,13*k,1.5+.9*r(),q.map((v,n)=>v*(.42+.28*r())),.42)}
    for(let i=0;i<9;i++)puff(add(at,[any3(3)[0],i*1.4,any3(3)[2]]),[any3(4)[0],16+22*r()*k,any3(4)[2]],2,7*k,2+1.2*r(),q.map(v=>v*(.4+.25*r())),.3)
    for(let i=0;i<150;i++){const a=r()*2*PI,u=25+85*r()*k;spark(at,[cos(a)*u,14+60*r(),sin(a)*u],.7+1.1*r(),.08,(i%3?q.map(v=>v*1.4):[3,1.7,.8]),.7,26)}}
  else if(e.type==='brink'){flash(at,700,hue.map(x=>x*1.3),.5);kick=max(kick,.25)}
  else if(e.type==='crackle'){flash(at,170,hue.map(x=>.5+x),.16);for(let i=0;i<3;i++)spark(at,any3(24),.25,.045,hue.map(x=>1.5+x*2),1.2,14)}
  else if(e.type==='tremor'){shake=max(shake,min(.5,e.radius/30));for(let i=0;i<3;i++){const a=i/3*6.283+r();puff(add(at,[cos(a)*e.radius*.6,.6,sin(a)*e.radius*.6]),[cos(a)*3,1.2,sin(a)*3],1,4,1,q,.28)}}
  else if(['seam-open','seam-warning','seam-reached','seam-burst','seam-away'].includes(e.type)){const k=thrown(e,{met:A().look(),tint,body:i=>A().s.f[i]&&add(A().s.f[i].x,[0,0,0]),r,out:{flash,spark,puff},few:phone?.6:1});if(k){kick=max(kick,k.kick);shake=max(shake,k.shake)}}
  else if(e.type==='clash-step'){kick=max(kick,.2+.2*e.step);shake=max(shake,.25+.25*e.step)}
  else if(e.type==='clash-press'){shake=max(shake,.22*e.hard)}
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
const splash=(at,speed)=>{const k=min(1.8,speed/160);waves.push({at:[at[0],0,at[2]],age:0,k});for(let i=0;i<34*k+10;i++){const a=r()*2*PI,u=.4+r();spark([at[0],.4,at[2]],[cos(a)*18*k*u,(20+34*r())*k,sin(a)*18*k*u],1.1+r()*.6,.14,[.85,.95,1],.5,30)}for(let i=0;i<9;i++)puff(add([at[0],1,at[2]],any3(3*k)),add(any3(8*k),[0,9*k,0]),.8,3,1.1,[.86,.93,1],.22)}
function ringPuffs(at,v,n,size){const a=unit(cross(v,[.3,1,.2])),b=cross(v,a);for(let i=0;i<n;i++){const t=i/n*2*PI,o=add(a.map(x=>x*cos(t)),b,sin(t));puff(add(at,o,2*size),add(o.map(x=>x*26*size),v,30),1.1*size,9*size,.55,[.95,.97,1],.3)}}
function age(dt_){const slow=A().clock?.()?.places().length?A().clock():null,dt=dt_
  {const s=A().s;if(s.wells.length&&!trip?.v){wellShow.pulls(sparks,s.wells,s.time,dt);wellShow.pulls(puffs,s.wells,s.time,dt,.8)}}
  for(let i=sparks.length-1;i>=0;i--){const p=sparks[i],dt=slow?dt_*slow.bubble(p.x):dt_;p.age+=dt;if(p.age>p.life||p.x[1]<-1&&!trip?.v){sparks[i]=sparks.at(-1);sparks.pop();continue}const k=exp(-p.drag*dt);p.v[0]*=k;p.v[1]=p.v[1]*k-(trip?.v?0:p.fall*dt);p.v[2]*=k;for(let q=0;q<3;q++)p.x[q]+=p.v[q]*dt}
  for(let i=puffs.length-1;i>=0;i--){const p=puffs[i],dt=slow?dt_*slow.bubble(p.x):dt_;p.age+=dt;if(p.age>p.life){puffs.splice(i,1);continue}const k=exp(-1.8*dt);for(let q=0;q<3;q++){p.v[q]*=k;p.x[q]+=p.v[q]*dt}p.size+=p.grow*dt*exp(-p.age*1.8)}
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
  const puffWay=trip?.v?null:matterWay(eyeAt,A().s.f.filter(f=>!f.out&&f.within<0).map(f=>({x:f.x,size:sizeOf(f)})))
  for(const p of [...puffs].sort((a,b)=>hypot(...sub(b.x,eyeAt))-hypot(...sub(a.x,eyeAt)))){const k=min(1,p.age*9)*Math.pow((1-p.age/p.life),1.4),st=smokeThin(puffWay?puffWay(p.x[0],p.x[1],p.x[2],p.size):1),a=p.thick*k*doorway.air*max(0,min(1,(hypot(...sub(p.x,eyeAt))-2)/7))*sea_.thin(p.x)*st.alpha;if(a>.005)view.glow(p.x,p.x,p.size*st.size,2,p.c[0]*sun[0],p.c[1]*sun[1],p.c[2]*sun[2],a)} // smoke right at the lens or in front of fighters thins cleanly
  // air rushing past: always there, only seen when you move. Rule: a streak is the way the air goes by in LONG seconds, so it is long because you are fast, and it comes and goes with your speed, never with a picture.
  const LONG=.2,S=74;gust+=(len(vel)-gust)*(1-exp(-dt*5));if(gust>85){const sp=max(1,len(vel)),m=min(.55,(gust-85)/900),n=phone?46:90,half=vel.map(v=>v/sp*min(30,gust*LONG*.5));for(let i=0;i<n;i++){const p=[0,1,2].map(k=>{const s=seeds[i*3+k]*S-eyeAt[k]-base[k];return eyeAt[k]+(((s%S)+S)%S)-S/2}),d=hypot(...sub(p,eyeAt));if(p[1]<1&&!trip?.v)continue;const a=m*max(0,1-d/(S*.5));if(a>.004)view.glow(sub(p,half),add(p,half),.028,7,a,a*1.05,a*1.15)}}
}
// What stage.mjs draws with. Lamps and rings it asks for join the page's own.
const glowing=new Map,near=[],pen={ease:(key,v)=>{const w=glowing.get(key),dt=w?time-w.at:-1,k=dt<0||dt>.5?v:w.v+(v-w.v)*(1-exp(-dt*(v>w.v?16:6)));glowing.set(key,{v:k,at:time});return k},glow:(a,b,w,kind,...c)=>view.glow(a,b,w,kind,...(kind===0?c.map(v=>v*sqrt(doorway.air)):c)),cube:(...v)=>view.cube(...v),shell:(...v)=>view.shell(...v),sheet:q=>view.sheet({...q,light:q.light*sqrt(doorway.air)}),lamp:(at,power,color)=>near.push({at,power:power*doorway.air,color}),ring:(at,r,a)=>seen.push({at,r,a}),meet:(q,o)=>meets_.add(q,o),pressed:q=>meets_.pressed(q),met:q=>meets_.has(q),light:q=>ray_.add(q),bend:(at,size,a,own=false)=>{if(wellsNow.length<2)wellsNow.push({at,size,a,own})}}
const tint=i=>looks[i]?.tint??(training?hues[3]:hues[i]??hues[3]),slot=i=>looks[i]?.slot??3
const seeds=Float64Array.from({length:660},r)
// Water and being down: bubbles, steam, dust, the lens under the surface and the words (undersea.mjs). The fight has decided all of it already.
const bow_=makeBow({calm,phone,say:k=>{const g=touch?'Grab':(inHand?padNames(inHand)?.grab:null)??'Grab';hint('down-'+k,k==='held'?'Pull away and their hand tires. Press '+g+' as it slips, and you turn it.':k==='turned'?'You turned it. They land first.':'They turned it. Now pull away.',2.6)}})
const deep_=makeDeep({calm,phone,tint:i=>tint(i)}) // the sea over a planet that has opened
const knockShow=makeKnockShow({calm,phone,puff:(...a)=>puff(...a),spark:(...a)=>spark(...a),near:at=>len(sub(at,self().x)),feel:(a,b)=>{kick=max(kick,a);shake=max(shake,b)},sound:e=>ears.play(e,ear(),A().s.pace,whose(e.by))})
const imp_=makeImpact({calm,phone,feel:(a,b)=>{kick=max(kick,a);shake=max(shake,b)},sound:()=>ears.near('boom',.8),say:k=>{const g=touch?'Guard':(inHand?padNames(inHand)?.guard:null)??'F';hint(k,k==='held'?'They have you under water. Hold '+g+' to blast free.':'You have them under water. Hold on and go deeper, or let go.',2.6)}})
const sea_=makeUndersea({r,calm,phone,touch,cell:CELL,out:{spark,puff,flash,splash:(at,v)=>splash(at,v)},say:(t,s)=>caption(t,s),hush:()=>{if(/to get up/.test($('caption').textContent))captionOff=min(captionOff,time)},hint:(n,t,s)=>hint(n,t,s),names:()=>inHand?padNames(inHand):null,tint:i=>tint(i),veil:$('faint')})
for(const t of ['pointerdown','keydown'])addEventListener(t,e=>{if(!e.repeat)sea_.press()},{capture:true,passive:true})
// What beams leave in the air (steam.mjs), the beat before a clash lands (quiet.mjs), and how dark it is meanwhile.
const trail=makeTrail({most:phone?56:150}),quiet=makeQuiet();let dark=0
function vapour(s,met,dt,real,eyeAt){
  if(trip?.v||training)trail.clear();else trail.step(s,met,dt*quiet.time,{tint});const stWay=trip?.v?null:matterWay(eyeAt,s.f.filter(f=>!f.out&&f.within<0).map(f=>({x:f.x,size:sizeOf(f)})));drawSteam(pen,trail.steam.puffs,{eye:eyeAt,shine:trail.shine,air:doorway.air,thin:stWay})
  const goal=trip?.v?0:dusk(s.f,met,quiet.on);dark+=(goal-dark)*(1-exp(-real*(goal>dark?7:3.5)))
}
const charging=makeCharge({phone}),rays={beam:drawBeam,draw:drawDraw,charge:charging.draw,seam:drawSeam,lay(){},hear:()=>false,meet(){},frame:s=>s,sway:()=>1,dim:charging.dim,mark(){}}

// ------------------------------------------------------------- bodies
const spinOf=h=>[((h*73)%17)/17-.5,((h*37)%13)/13-.5,((h*91)%19)/19-.5]
function drawCity(a,lag,small,o=[0,0,0]){ // small: how large a loose block is drawn at a place (clearing.mjs). o: where this city stands, measured from where the picture is measured from
  const s=a.s,L=s.loose,back=(lag-1)*STEP*s.pace
  for(let n=0;n<L.n;n++){const j=n*3,vx=L.v[j],vy=L.v[j+1],vz=L.v[j+2],mode=L.mode[n],h=L.home[n],sp=hypot(vx,vy,vz),t=(mode===1?L.age[n]*4*exp(-L.age[n]*2.4):L.age[n]*(2+h%5))*min(1,sp/13),q=turnq(unit(spinOf(h)),t),near=small(L.x[j]+vx*back+o[0],L.x[j+1]+vy*back+o[1],L.x[j+2]+vz*back+o[2],mode)
    if(near>.02&&(s.grid.district||!view.smooth?.loose?.(L,n,L.x[j]+vx*back+o[0],L.x[j+1]+vy*back+o[1],L.x[j+2]+vz*back+o[2],near)))view.cube(L.x[j]+vx*back+o[0],L.x[j+1]+vy*back+o[1],L.x[j+2]+vz*back+o[2],(s.grid.district?s.grid.cell-.03:1.97)*near,q[0],q[1],q[2],q[3],L.id[n],mode===1?14:mode>1?46:max(0,34-L.age[n]*110),h>>3,mode===1?1:mode>1?slot(mode===99?L.by[n]:mode-2):3)}
  for(const q of s.slabs){if(!s.grid.district&&view.smooth?.slab(s.grid,q,back,o))continue;const angle=q.angle+q.spin*back,t=turnq(q.axis,angle),c=cos(angle),d=sin(angle),at=add(add(q.at,o),q.v,back);for(const b of q.blocks){const o=b.o,out=o[0]*q.way[0]+o[2]*q.way[2],side=o[0]*q.axis[0]+o[2]*q.axis[2],flat=out*c+o[1]*d,x=at[0]+q.way[0]*flat+q.axis[0]*side,y=at[1]+o[1]*c-out*d,z=at[2]+q.way[2]*flat+q.axis[2]*side,near=small(x,y,z);view.cube(x,y,z,(s.grid.district?s.grid.cell:2)*near,t[0],t[1],t[2],t[3],b.id,0,b.home>>3,3,true)}} // every block of a piece is told, however small: the closer picture knows them by their order
  if(!quiet.on)for(const q of s.shocks){const R=AIR*(s.time-q.born),k=exp(-(s.time-q.born)*5.5)*min(1,q.energy/7e5);if(k>.02)view.shell(add(q.at,o),max(.5,R),[1,1.05,1.2],k*.9);if(!s.aloft&&q.at[1]<70&&q.energy>1e5&&R<200)seen.push({at:q.at,r:R,a:min(1.2,q.energy/9e5)*exp(-R/70)})}
  for(const b of s.beams)if(!glow.mine(s,b))rays.beam(pen,b,{tint,calm,time,palm})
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
const gripShow=makeGripShow({calm,phone,tint:i=>tint(i),palm:i=>palm(i),reach:(i,at,t)=>puppets[i]?.reach?.(at,t),feel:v=>{shake=max(shake,v)}})
const wellShow=makeWellShow({calm,phone,r,tint:i=>tint(i),palm:i=>palm(i),reach:(i,at,t)=>puppets[i]?.reach?.(at,t),solid:p=>solidAt(p),feel:v=>{shake=max(shake,v)},hear:e=>padroom.hear([e]),say:t=>{if(door.inside&&time>captionOff)caption(t,2.6)}})
// Where somebody's open hand is in this picture: light leaves from there.
function palm(i){const f=A().s.f[i],p=puppets[i];return f&&p?.palm&&prev[i]?lerp(prev[i],f.x,acc/STEP).map((v,k)=>v+p.palm[k]):null}
const all_=makeLast({worlds,tint,calm,phone,touch,ears,caption:(...a)=>caption(...a),hint:(...a)=>hint(...a),mark:id=>padroom.mark?.(id)??null,feel:(a,b)=>{kick=max(kick,a);shake=max(shake,b)},stage:$('stage')}) // the light that does not end (planet/)
const sight_=makeSight({worlds}),lens_=makeLens({calm}) // light goes where the dot lies, and the lens goes along (beam/)
const ray_=makeRays({phone}) // every beam as a round light that also falls on the world (ray.light.mjs)
const meets_=makeMeeting({phone}) // where two beams press against each other (meeting.light.mjs)
const clash_=makeClashLens({calm}) // beside two who push against each other (clash/)
const glow=makePour({puppets,tint,calm,touch}) // a beam you load, throw and pour (pour.page.mjs)
// Light in the hands, and light held between them.
function drawHeld(s,eye,dt=0){
  const q=A().feel(),at=i=>s.f[i]&&lerp(prev[i],s.f[i].x,acc/STEP);if(q)rays.charge(pen,q,{at,door:i=>s.f[i]?.door??0,tint,calm,time,eye,f:i=>s.f[i],bones:i=>puppets[i]?.rig?.bones,size:i=>puppets[i]?.size??1,view,grid:s.grid,aloft:s.aloft||s.climb?.inside?.[me]===false})
  for(const f of s.f)if(f.draw&&f.load===undefined)rays.draw(pen,{at:lerp(prev[f.i],f.x,acc/STEP),face:f.face,age:f.draw.age,whole:DRAW,hue:tint(f.i),calm,time})
  const met=A().look();for(const q of met)rays.seam(pen,q,{eye,tint,calm,time,after:q.gone?quiet.after(q.over):0,body:i=>s.f[i]&&at(i),palm});glow.draw(pen,s,{at,eye,time,met});all_.draw(pen,s,{at,eye,time,here:trip?.v?-1:here,zero:base})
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
const shout=makeShout({game:{...shoutCaller,...shoutCrier},names:i=>A().s.f[i]?.name??who[i]??'Somebody',tint:i=>tint(i),full:shellSize,ears,button:id=>padroom.mark?padroom.mark(id):plainMark(id,{using:padroom.using,touch,buttons:shoutButtons}),glyph:shoutGlyph,wake:()=>wake(),practice:training||/[?&]dojo\b/.test(globalThis.location?.search??''),calm,touch})
const fieldSound=house(ears,shout)
const crier=makeCrier({tell:(...a)=>shout.tell(...a),full:shellSize}),board=makeBoard({line:$('crier'),hurts:$('hurts')})
const onGlass=at=>{const p=view.project(at);return p.w<.5?null:{x:(.5+.5*p.x*doorway.whole/shape()*doorway.over)*$('stage').clientWidth,y:(.5-.5*p.y*doorway.over)*$('stage').clientHeight}}
function cry(dt,s,pair,lag){
  giftCard.draw(dt,{look:A().own?.(me)??null,free:arrived&&!lesson&&mine&&door.inside&&!trip&&!two?.on&&!glass.open&&s.phase==='fight'&&!self().out&&self().down<=0&&!timeroom.still,inHand:touch&&!inHand?'touch':inHand?'pad':'keys',box:/xbox|xinput|045e/i.test(inHand),body:onGlass(lerp(prev[me],self().x,lag)),foe:rival()&&prev[rival().i]?onGlass(lerp(prev[rival().i],rival().x,lag)):null,wide:$('stage').clientWidth,tall:$('stage').clientHeight})
  giftShow.paint({s,me,mine,free:arrived&&door.inside&&!trip&&!two?.on&&!s.aloft,see:onGlass,at:i=>prev[i]?lerp(prev[i],s.f[i].x,lag):null,who,full:FULL,color:i=>css_(looks[i]?.tint??tint(i)),pairs:[self().i,rival()?.i??-1]})
  holdTag.paint({s,me,mine,free:canHoldTag(),see:onGlass,at:i=>prev[i]?lerp(prev[i],s.f[i].x,lag):null,full:FULL,size:{wide:$('stage').clientWidth||innerWidth,tall:$('stage').clientHeight||innerHeight}})
  shout.draw(dt,s,{ok:arrived&&!lesson,see:onGlass,at:i=>s.f[i]&&!s.f[i].out&&prev[i]?lerp(prev[i],s.f[i].x,lag):null,me,foe:rival()?.i??-1,mine,size:{wide:$('stage').clientWidth||innerWidth,tall:$('stage').clientHeight||innerHeight,column:glass.still?null:$('util')}})
  if(!arrived||lesson){crier.clear();board.draw(null);return}
  if(crier.step(dt,s,{pair,seam:A().look().find(q=>!q.gone)??null,heat:i=>hots[i].k,busy:time<captionOff&&$('caption').classList.contains('great')||glass.busy}))glass.yield()
  board.draw(crier,trip?.v?()=>null:onGlass,i=>s.f[i]&&lerp(prev[i],s.f[i].x,lag))
}
const spy=globalThis.chimeraSpy=makeSpy($('stage')),ring_=makeRing($('stage')),mark=$('mark');function tag(at,gap,name){
  if(!at){mark.style.opacity=0;return}
  const p=view.project(add(at,[0,4.3*(at.size??1),0])),W=$('stage').clientWidth,H=$('stage').clientHeight,g=p.w<.5?-1:1,px=(.5+.5*p.x*g*doorway.whole/shape()*doorway.over)*W,py=(.5-.5*p.y*g*doorway.over)*H
  const x=max(44,min(W-44,px)),y=max(116,min(H-176,py)),out=g<0||abs(px-x)+abs(py-y)>30
  mark.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;mark.style.opacity=time<captionOff&&y>words.top&&y-40<words.end?0:1;mark.classList.toggle('out',out);mark.classList.toggle('draw',!!rival().draw);if(mark.firstChild.textContent!==name){mark.firstChild.textContent=name;mark.firstChild.style.color=name===names[0]?'#a6ece9':''}mark.lastChild.textContent=gap<1000?`${gap.toFixed(0)} m`:''
}
// How far the window through a wall has opened for each fighter. It opens quickly and closes slowly.
const opened=who.map(()=>0);function through(i,lens,at,dt){
  const v=sub(at,lens),l=len(v),n=Math.ceil(l/1.1);let shut=0;for(let k=0;k<n&&!shut;k++){const t=k/n;if(l*(1-t)<WALL)break;if(solidAt(add(lens,v,t)))shut=1}
  return opened[i]+=(shut-opened[i])*(1-exp(-dt*(shut?11:4)))
}
// A wall right before the lens, whoever it hides, is cut open too.
let roomy=0,stoodAt=null;const elbow=(eye,f,r,tx,ty,folk,dt)=>{const share=at=>crowd(at,{f,r,tx,ty},folk,solidAt),on=stoodAt&&dt>0?ahead(sub(eye,stoodAt).map(v=>v*min(12,.25/dt)),folk[0],solidAt):[0,0,0],k=wider(max(share(eye),len(on)>.5&&len(on)<20?share(add(eye,on)):0));stoodAt=eye;const p=planted(A().s,self().i);return roomy+=((p??k)-roomy)*(1-exp(-dt*(p!==null?12:k>roomy?14:2.5)))}
// The way somebody came is one line: a thin bright one, with a veil of their colour round it. Two who fight cross their own lines many times a second, and a veil as bright as the line would beat like a lamp.
// Between worlds that line is the way through space (T.rib), and the path inside the arena is left out. On the ground it grows again from nothing.
const VEIL=.45,hots=who.map(()=>makeHot()),caked=makeCaked();let ashore=-9
function drawFighter(i,f,x,dt,{trail=true,far=0,foe=null}={}){
  if(foe&&roams?.apart(f,foe))foe=null
  const hue=tint(i),sp=hypot(...f.v),a=arcs[i],guard=f.guard>=0,mendLow=0
  puppets[i].draw(view,f,x,{dt,time,...mood(f),foe,part:acc/STEP,going:f.onFoot?cogs?.going(A().s,f):0});const K=puppets[i].size??1
  caked.draw(view,f,{x,bones:puppets[i].bones,dt,time,calm,few:phone?.6:1,out:{spark,puff}})
  if(f.joined)puppets[f.joined.with].draw(view,f,x,{dt,time,bare:true}) // two in one body: it wears what both of them wear
  const w=max(2.4*K,far*.012);view.glow(x,x,w,0,hue[0]*.10,hue[1]*.10,hue[2]*.10)
  const L=view.light,l=eyeNow;if(L&&puppets[i].head){const p=puppets[i].head,face=faceOf(faces[i].face({head:p,px:view.gl.canvas.clientHeight/2/l.ty/max(1,len(sub(p.at,l.at)))*K,gain:L.gain,dim:rays.dim(keylight.dim),eye:l.at}),p.at,K)
    for(const c of face.cubes)view.cube(...c.at,c.size,...face.q,coats.eyes.plate,0,128,i|8);for(const g of face.strokes)view.glow(g.a,g.b,g.width,4,...g.color);for(const h of face.halos)view.glow(h.a,h.b,h.width,0,...h.color);if(far<EYES)lamps.push(face.lamp)}
  // the push behind you
  const cool=cools(roaming?pulls?.burns(A().s,i)??0:0)
  if(sp>70&&!(roaming&&(A().s.climb?.mode[i]??'air')!=='air')){const d=f.v.map(v=>-v/sp),l=min(16,sp*.03);for(const s of [-.26,.26]){const side=cross([0,1,0],f.face),p=add(add(x,side,s*K),d,K);view.glow(p,add(p,d,l*K),(.16+.1*sin(time*17+s*9))*K,4,...hue.map(c=>c*2.4*cool));view.glow(p,add(p,d,l*.5*K),.7*K,0,...hue.map(c=>c*.8*cool))}}
  if(trail&&f.trail.length>3){const T=f.trail,n=T.length;for(let k=1;k<n;k+=1){const p=T[k-1],q=k===n-1?[...x,p[3]]:T[k],u=k/n,b=u*u*min(1,p[3]/170)*min(1,(time-ashore)/.6)*cool;if(b<.02)continue;view.glow(p,q,(.10+.42*u)*K,5,...hue.map(c=>c*b*VEIL));if(u>.5)view.glow(p,q,.045*K,6,2*b,2*b,2*b)}}
  // the blade is light, and it leaves its path in the air
  const hot=f.act?(f.act.live?1:.45):guard?.6:0;a.hot=(a.hot??0)+(hot-(a.hot??0))*(1-exp(-dt*16));const H=puppets[i].hand,P=puppets[i].tip
  const has=f.arms?puppets[i].wields??-1:open_(i)?-1:i,glint=has>=0?tint(has):hue;a.on=has<0?0:min(1,(a.on??1)+dt*7) // whoever holds it, a saber keeps the colour of the one it belongs to
  if(has>=0)drawBlade(pen,H,sea_.tip(f,H,P),{size:K,hue:glint,eye:eyeNow.at,hot:a.hot,on:a.on*(puppets[i].steel??puppets[i].figure?.steel??1)})
  else if(open_(i))drawPalm(pen,H,P,{size:K,hue,hot:a.hot,time,calm})
  if(puppets[i].smear){if(has>=0)for(const l of puppets[i].smear())view.glow(add(x,l.a),add(x,l.b),l.wide,l.sort,...glint.map(c=>c*(l.sort===4?1.15:.5)*l.k*a.hot))} // the way the blade truly went between two drawn poses
  else{a.push({p:sub(P,x),m:sub(lerp(H,P,.55),x),at:time,hot:f.act?.live?a.hot:0});while(a.length&&time-a[0].at>.17)a.shift()
  for(let k=1;k<a.length;k++){const q=a[k],b=q.hot*(1-(time-q.at)/.17);if(b>.03){view.glow(add(x,a[k-1].p),add(x,q.p),.24,4,...hue.map(c=>c*1.9*b));view.glow(add(x,a[k-1].m),add(x,q.m),.6,0,...hue.map(c=>c*.8*b))}}}
  if(guard){const fresh=max(0,1-f.guard/.1),c=hue.map(x=>x*(.35+2.4*fresh));view.glow(x,x,(2.3+.5*fresh)*K,3,...c);view.shell(x,2*K,hue,.5+2*fresh)}
  // No air, no sound: the cone thins out with height, and coming in fast the air burns.
  const T=trip?.v?trip:null,wind=T?add(f.v,T.dir,T.w):f.v,rush=T?len(wind):sp,near=T&&worlds[T.now.u>.5?T.to:T.from],thick=T?exp(-max(0,height(near,add(base,x)))/(near.air*.2)):pulls?.thick(A().s,i)??1 // out among the worlds there is no air to be faster than
  if(rush>AIR&&thick>.05){const d=wind.map(v=>v/rush);view.shell(add(x,d,2),46,[.8,.95,1.2],.17*thick*cool,laws.cone(rush),d)}
  if(!T&&!(f.sea?.wet>=.5)){hots[i].step(x,f.v,dt,{thick});drawHot(pen,hots[i],x,f.v,{size:K,time,i,dt,calm,out:{spark,puff,any:any3,r}})}else hots[i].clear()
  const heat=T&&T.t>6?min(1,thick*Math.pow((rush/420),2)*1.4):0
  if(heat>.02){const d=wind.map(v=>v/rush),n=sin(time*17+i*3)*.12+1;view.shell(add(x,d,.5),2.1*n,[3.2,1.5,.6],1.5*heat);view.glow(add(x,d,1.2),add(x,d,-9*n),1.5,0,2.4*heat,.9*heat,.3*heat);view.glow(add(x,d,.6),add(x,d,-26*n),.55,1,1.8*heat,.8*heat,.35*heat);if(r()<heat*.7)spark(add(x,any3(1.2)),add(d.map(v=>-v*60),any3(16)),.5,.05,[3,1.6,.6],1,0)}
}

// ------------------------------------------------------------- the trip
const why={throw:n=>`Faster than sound. On to ${n}`,round:n=>`A new round. On to ${n}`,time:n=>`On to ${n}`}
let outs=makeFlyOut({clock:()=>time});const players=()=>A().s.minds.flatMap((m,i)=>!m||!ours.on&&taken(i)?[i]:[])
// Whoever asks to fly out asks for themselves. With others here it takes everybody's wish, so nobody is carried off.
function flyOut(to,by=me,sealed=false){
  if(thirty?.active)return thirty.tell()
  if(ours.on&&!sealed)return ours.out(by,to)
  const all=players(),go=door.inside&&!training?(ours.on?ours.outs:outs).press(by,all.includes(by)?all:[...all,by]):'go'
  if(go==='wait')caption(ours.on?ours.wants(by):'You want to fly out. It goes when everybody here wants to. The others: press Fly out too, or stay',4,false,false,true)
  if(go!=='go')return
  if(to!==undefined)leave(to);else if(all.length>1)leave(onward(worlds,here));else leave()
}
function leave(to=onward(worlds,here),cause_='asked'){ // they climb first, and they fight on the way up
  // In the open world it is always the way out. Out of a fight, out of a ride that has begun, out of the way between worlds.
  if(roams&&door.inside){if(trip?.v){letGo();return}if(trip){stayHere();caption(`Staying in ${worlds[here].name}`,1.6);return}if(!arguments.length&&A().s.climb.mood==='fight'){if(!ours.on||ours.asker===me){mineNow();roams.press('stop')}return}}
  if(trip||training||to===here||!door.inside)return;if(worlds[to]?.post&&!worlds[to].up){posts.open();return}chalk(false);door.rush();trip={to,from:here,why:cause_,phase:'climb',t:0,home:0,asked:time};stayed=false;A().s.lift=true
  caption(why[cause_]?.(worlds[to].name)??`Leaving ${worlds[here].name}`,2.6)
}
// Where a person says to go wins over where the fight was going by itself. While they climb the way can still change.
// Between worlds it cannot, so that place is the next one after this. Returns what to tell them, or nothing if they are on it already.
function instead(to){
  if(ours.on)return 'We all fly there together. Press Fly out to get out on the way.'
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
  if(roams){ // nobody is taken anywhere they did not ask to go
    if(!trip){came=s.time;const k=door.inside?roams.crosses(s,here):-1;if(k>=0&&together(players().map(i=>s.f[i].x)))crossing(k);return}
    if((ours.on?given:mine?[given[me]]:[]).some(u=>u&&(u.move?.[1]<-.3||u.stroke||u.dare))){stayHere();caption(`Staying in ${worlds[here].name}`,1.6);return}
  }
  if(trip){trip.t+=dt;if(clear(s)||(ours.on?trip.t:time-trip.asked)>CLIMB)launch();return}
  if(!door.inside||!door.settled||training)came=s.time
  const off=s.minds.some((m,i)=>!m&&!(mine&&i===me)),hold=training||stayed||!!worlds[here].post||off||door.peeking||s.phase!=='fight'||s.seams.length>0
  const go=ways[roam(whole8(s.time-came),hold?4:cause(s.events,s))];if(go!=='stay')leave(onward(worlds,here),go)
}
// Over another world by your own wings: from here on this is the one you are in. Nothing stops, nothing jumps, only the ruler changes.
function crossing(k){const by=sub(worlds[here].top,worlds[k].top);if(trip?.v)return;A().climb?.()?.out?.();bring(here,k,{by,frame:[0,0,0]});arrive(k);caption(worlds[k].name,3)}
function arrive(k){here=k;foe.as(schools[k%schools.length][1]);if(ours.on)ours.minds();else A().s.minds[me]=mine?false:wits[k];rebase(worlds[k].top,[0,0,0]);keylight.move(worlds[k].key);came=A().s.time}
// Out of the ride, in the middle of it: you hang where you are, under your own steering, nearest to whichever world that is.
function letGo(){const T=trip;sail(1);const at=add(T.zero,(ours.on?A().s.f[0]:self()).x),k=worlds.reduce((b,w,i)=>height(w,at)<height(worlds[b],at)?i:b,0);bring(cities.length,k,{by:sub(T.zero,worlds[k].top),frame:[0,0,0]});trip=null;ashore=time;arrive(k);caption('You have the controls',2)}
const plain=w=>w/sqrt(1+Math.pow((w/C),2)) // the voyage's speed is counted on the travellers' clock. This is the same speed on a clock at home.
// Everything loose in the air keeps its place and its speed when the ruler and the frame change. The lens keeps its place beside you.
function rebase(next,frame){crossShow.clear();reins.moved();two?.moved();const d=sub(base,next);for(const p of [...sparks,...puffs]){p.x=add(p.x,d);p.v=sub(p.v,frame)}for(const f of flashes)f.at=add(f.at,d);base=next;keep();tale.drop();telltale=false;if(bare){bare={...bare,x:add(bare.x,sub(self().x,stood))};eye.hold(bare);look.jump();shot=laid(0,self().x,rival().x)}}
// The fight goes over whole, and so do the two paths. What the world was just doing for somebody goes on.
function bring(from,to,how){timeroom.forget();moreShow?.clear();const a=cities[from]??air,b=cities[to]??air,late=b.s.time-a.s.time;carry(a,b,how);P.move(from,to);for(const q of bent)q.at+=late}
function launch(){
  const T=trip,s=A().s,mid=roams&&s.climb.mood==='calm'?[...s.f[ours.on?0:me].x]:lerp(s.f[0].x,s.f[1].x,.5),rise=(s.f[0].v[1]+s.f[1].v[1])/2,from=within_(s,me)?layerSeen(worlds[here],add(worlds[here].top,mid)).eye:add(worlds[here].top,mid)
  const V=voyage(from,add(worlds[T.to].top,[0,OVER,0]),{seconds:32,start:max(45,min(320,rise)),end:64,side:T.to>here?1:-1}),frame=[0,plain(V.at(0).v),0],by=sub(MIDDLE,mid)
  bring(here,cities.length,{by,frame});Object.assign(T,{v:V,phase:'sky',t:0,rib:s.f.map(()=>[]),fast:false});sail(1);rebase(T.zero,frame)
}
function land(){
  const T=trip,frame=[0,plain(T.v.at(T.v.seconds).v),0],by=[0,OVER-MIDDLE[1],0];here=T.to;bring(cities.length,here,{by,frame});trip=null;ashore=time;foe.as(schools[here%schools.length][1]);if(ours.on)ours.minds();else if(!mine)A().s.minds[me]=wits[here];rebase(worlds[here].top,frame);keylight.move(worlds[here].key);came=A().s.time;stayed=!!T.then
  let lapCap_=worlds[here].name;if(liveStarted&&T.to!==T.from){wreckLaps=min(255,wreckLaps+1);lastSlamTick[0]=lastSlamTick[1]=-1;const lfp_=currentFracture();if(lfp_>lastFracturePhase){lastFracturePhase=lfp_;lapCap_=Plain.arrived(worlds[here].name,lfp_);if(!calm)shake=max(shake,min(0.65,0.22+lfp_*0.14))}}caption(lapCap_,3);news(`Welcome to ${worlds[here].name}. That took you ${T.v.seconds} seconds. At home ${T.home.toFixed(0)} went by, because you were close to the speed of light.`,[lawRow('clock')]);if(T.next!==undefined)leave(T.next)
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
const ear=()=>({wet:sea_.under,x:oldEye?sub(oldEye,base):[0,60,0],v:self().v,right:shot?[cos((seenBy??shot).yaw),0,sin((seenBy??shot).yaw)]:[1,0,0]})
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
const within_=(s,i)=>s.climb?.inside?.[i]!==false // inside the world, where the sea lies level at nought
// Somebody goes over into the other layer: the same place, told by another ruler. The camera goes along with them.
function overLayer(e,s){rolls.hear([e]);moreShow?.hear(e);const f=s.f[e.by],by=sub(f.x,e.from);prev[f.i]=f.x;arcs[f.i].length=0;puppets[f.i].cut?.();if(f===self()){reins.moved();if(bare){bare={...bare,x:add(bare.x,by)};eye.hold(bare);ride.hold(bare)}if(shot)shot={...shot,x:add(shot.x,by)};if(stood)stood=add(stood,by);look.jump();oldEye=null;cut=true}two?.layer?.(f,by)}
const solidAt=p=>!A().s.aloft&&(p[1]<0&&within_(A().s,self().i)&&!sea_.open(p,A().sea())||!!A().s.grid.get(floor(p[0]/CELL+X/2),floor(p[1]/CELL),floor(p[2]/CELL+Z/2))),lookAt=(real,h=self().x,r=rival().x)=>{if(!hush.lens){still=true;return bare}if(waits&&!door.t)return bare;waits=false;if(still){still=false;eye.hold(bare)}const dt=real*hush.lens*(mine||star!==me?1:slowly(door.t)),slow=v=>v.map(q=>q*door.pace*hush.lens),H={x:h,v:slow(self().v)},R={x:r,v:slow(rival().v)};const side=meeting(),by=side&&!trip?.v?shoulder(dt,h,r,eye):null;if(!side&&stands!==null){if(stands!==self().i)eye.hold(bare);stands=null;behind.drop()} // it is over: back to yours, from where the lens is
  return trip?.v?eye.fly(H,R,dt,trip.now,{aspect:shape()}):eye.fight(by?.away?R:H,by?.away?H:R,dt,{solid:solidAt,aspect:shape(),play:mine||star!==me,across:side,over:by?.near??null,back:door.inside?1:4,long:door.settled&&!calm&&!training,room:(mine&&camera==='wide'?2:1)*giftShow.room*max(1,armOf(sizeOf(self())),armOf(sizeOf(rival())))})},shape=()=>max(.3,$('stage').clientWidth/max(1,$('stage').clientHeight))
// Your hands over the camera's own choice, on the ground and between worlds alike.
const laid=(dt,H,X2)=>{stood=H;return look.lay(bare,{dt,lull:hush.lens,hero:H,rival:X2,w:1,steady:true,through:true,waits,solid:solidAt,low:trip?.v||!within_(A().s,self().i)?-1/0:sea_.low,aspect:shape()})}
// Two cameras. The calm one follows a person. The director is for watching: it films two machines, and it knows what they will do.
// Rule: a machine fight is a pure function of its seed, so a second copy run two seconds ahead is the future. It is wrong for good
// once somebody has changed the fight, or once the fight has gone to another world and brought its own state along. From then on
// the calm camera has it. Mass: none. Neither draws anything.
const director=makeDirector({calm}),told=[];let scout=null,scene=-1,wall=null,unknown=training||phone||roaming,filming=false,begun=false,glassy=0
// The second copy has minds of its own, from the same seeds, and the world learns their paths there too.
function twin(k){const w=worlds[k],foe=foeOf();foe.as(schools[k%schools.length][1]);const two_=[witOf(k),foe],a=arena({...RULE,seed:w.seed,tempo:true,sizes:true,minds:two_,pours:true,whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,things:!w.post,seas:true,wakes:true,city:w.post?posts.fresh():townOf(w.key,w.seed).grid,...pair(two_)}),[on]=paths({cities:[a]}).worlds;for(const c of P.laws)on.hold(c);a.s.verge=beginVerge(a.s.f.length);a.s.ink=beginInk();return {s:a.s,step:u=>on.step(u)}}
function coming(late){
  if(HEADS&&unknown&&scene!==here&&!trip){scene=here;wall=solidOf(cities[here])}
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
// The player's own camera (reins.mjs, freelook.mjs). While a hand has it, nothing in this file turns, moves or cuts it.
const others=(at=q=>q.x)=>{const s=A().s,me_=self();return s.f.filter(q=>q!==me_&&!q.out&&!(q.within>=0)).map(q=>({i:q.i,x:at(q),friend:q.side===me_.side}))}
const store_=(()=>{try{return localStorage}catch{return null}})(),reins=makeReins({calm,touch,store:store_,place:camera,say:(t,n)=>caption(t,n),name:i=>who[i]??'them',leave:()=>auto(),back:()=>{hand.stroke=hand.power=hand.act=null;acts.length=0;mineNow()}})
let reined=false
const late_=makeLate({calm}) // the eye is left behind for a moment when somebody pushes off
function reinedIn(dt,H,lag){
  const f=self(),T=trip?.v?trip:null,q=reins.step(dt,{look,keys,pad,rise:hand.rise,boost:hand.boost,stick:stickNow,inside:door.inside,mine,trip:!!T,way:T?.dir,hero:{x:T?H:late_.behind(A().s,self().i,H,dt),v:T?f.v:sped(A().s.climb,f),face:f.face},thrown:f.down>0||f.heldBy.length>0,busy:!!f.hold||f.out,foes:others(q=>lerp(prev[q.i],q.x,lag)),target:rival().i,holds:f.hold?.to??-1,round:sight_.of(f.i)?.k??0,solid:solidAt,low:T||A().s.aloft||!within_(A().s,self().i)?-1/0:sea_.low,aspect:shape(),shot:shot??bare,idle:time-touched,room:giftShow.room,size:T?1:armOf(sizeOf(f))})
  if(q){stood=H;if(!reined){reined=true;filming=rode=apart=telltale=met2=false;begun=true;told.length=0;ride.drop();tale.drop()}if(reins.busy)touched=time}
  else if(reined){reined=false;eye.hold(bare);look.jump()}
  return q
}
const nameCamera=()=>{glass.broaden(camera==='wide');$('broad').textContent=VIEWNAMES[camera]}
let crisp=(()=>{try{return sessionStorage.getItem('chimera_crisp')!=='0'}catch{return true}})()
const showCrisp=()=>{const b=$('crisp');if(!b)return;b.setAttribute('aria-pressed',String(crisp))}
const setCrisp=v=>{crisp=Boolean(v);try{sessionStorage.setItem('chimera_crisp',crisp?'1':'0')}catch{};showCrisp()}
const rainQuery=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null
let calmRain=calm||Boolean(rainQuery?.matches)
let rainWant=(()=>{try{return sessionStorage.getItem('chimera_rain')!=='0'}catch{return true}})()
import {rainOver} from './rainfall.mjs'
const RAIN_MM=48
let rainNow=calmRain||!rainWant?0:RAIN_MM
const rainTarget=()=>rainWant&&!calmRain&&!trip?.v&&!worlds[here].post?RAIN_MM:0
const rainMm=()=>calmRain?0:Math.round(rainNow*10)/10
const showRain=()=>{const b=$('rain');if(!b)return;const on=rainWant&&!calmRain;b.disabled=calmRain;b.setAttribute('aria-pressed',String(on));b.textContent=calmRain?'Storm rain (off)':'Storm rain';b.title=calmRain?'Storm rain (off: reduced motion)':'Toggle storm rain'}
const setRain=v=>{if(calmRain){rainNow=0;showRain();return}rainWant=Boolean(v);try{sessionStorage.setItem('chimera_rain',rainWant?'1':'0')}catch{};showRain()}
rainQuery?.addEventListener?.('change',e=>{calmRain=calm||Boolean(e.matches);if(calmRain)rainNow=0;showRain()})
import * as Plain from './plain.mjs'
import {makeRadioPage} from './radio.page.mjs'
import {makeTwoHomes} from './two-homes/page.mjs'
let twoHomes
import {makeGames} from './games/page.mjs' // thirty at once in one city (games/)
const TIER_NAMES=['Holding back','Sabers & Pull','Flight & Wreckage','All-In']
const TIER_SHORT=['Hold','Sabers','Flight','All-In']
const WRECK_NAMES=['Intact','Scarred streets','Shattered skyline','Planet fractured']
const WRECK_SHORT=['Intact','Scarred','Shattered','Fractured']
const FRACTURE_NAMES=['Whole','Ground cracks','Continental split','Planet fractured']
const CRASH_NAMES=['Stagger','Wall Crack','Blast Through Building','Multi-Building Crater']
const CAM_MODES=['Free Follow','Hero Sweep','Dramatic Side-Cut','Impact Freeze-Frame']
const FORM_NAMES=['Crisp Form','Phase Jitter','Diffusing Light','Unbound Scatter']
const FORM_SHORT=['Crisp','Jitter','Diffuse','Scatter']
const MAX_SLABS=6,SLAB_USES=3
let slabPool=[],slabSeq=1,slabDust=0,crashCount=0,lastCrash=null,camMode=0,camDirector='show',lastCrashCap=-9,lastCohCap=-9
const fCoh=[100,100],fForm=[0,0],fFocus=[0,0],fFocusTick=[0,0],fAtoms=[12,12]
const FRACTURE_SHORT=['Whole','Cracks','Split','Broken']
let liveStarted=false,fightExchanges=0,fightHeat=0,wreckDamage=0,wreckLaps=0,peakTier=0,efLast='',lastSaberCap=-9
const fEx=[0,0],fHeat=[0,0],fPeak=[0,0],fAltPeak=[0,0],fCarryKg=[400,400],fCarryLatch=[400,400],fCarryUntil=[0,0],fSlamArmed=[true,true],lastSlamTick=[-1,-1],prevCatchKey=[-1,-1]
let lastCatchBonus=0,lastCatchBy=-1,lastCatchCap=-9,slamCount=0,lastSlam=null,lastSlamCap=-9,slamFallbackTick=0,lastFracturePhase=0,lastFractureCap=-9
const saberLog={out:0,taken:0,back:0,handOff:0,handBack:0}
const byteOf=v=>Number.isFinite(v)?max(0,min(255,floor(v))):0
const clampN=(v,lo,hi)=>Number.isFinite(v)?(v<lo?lo:v>hi?hi:v):lo
const altBandOf=m=>clampN(floor(clampN(m,0,150)/10),0,15)
const massBandOf=kg=>{const n=Number.isFinite(kg)?kg:0;return n<=0?0:clampN(Math.ceil(n/400),1,15)}
const currentTier=()=>max(peakTier,effort_tier(byteOf(fightExchanges),byteOf(fightHeat)))
const currentWreck=()=>wreck_mass(byteOf(wreckDamage),byteOf(wreckLaps))
const currentFracture=()=>{const f_=planet_fracture(currentWreck(),min(7,byteOf(wreckLaps)));return f_<=3?f_:lastFracturePhase}
const readEscalation=()=>{const tier=currentTier(),wreck=currentWreck(),fracturePhase=currentFracture();return {tier,tierName:TIER_NAMES[tier],exchanges:fightExchanges,heat:byteOf(fightHeat),wreck,wreckName:WRECK_NAMES[wreck],damage:byteOf(wreckDamage),laps:wreckLaps,fracturePhase,fractureName:FRACTURE_NAMES[fracturePhase],catchBonus:lastCatchBonus,slamCount,saberEvents:{...saberLog}}}
const readImpact=()=>Object.freeze({keeper:'weapons',crashCount,lastCrash:lastCrash?Object.freeze({...lastCrash}):null,slabs:slabPool.length,maxSlabs:MAX_SLABS,dust:slabDust,cameraMode:camMode,cameraName:CAM_MODES[camMode],director:camDirector,steeringLocked:false})
const readCoherence=()=>Object.freeze({keeper:'Ra',fighters:Object.freeze([0,1].map(i=>Object.freeze({name:who[i]??('Fighter '+(i+1)),coherence:fCoh[i],formState:fForm[i],formName:FORM_NAMES[fForm[i]],superAtomsHeld:fAtoms[i],focusHeld:fFocus[i]===1})))})
const readChoreo=()=>{const wreck=currentWreck(),fp=currentFracture();return Object.freeze({keeper:'weapons',fighters:Object.freeze([0,1].map(i=>Object.freeze({name:who[i]??('Fighter '+(i+1)),tier:fPeak[i],tierName:TIER_NAMES[fPeak[i]],exchanges:fEx[i],heat:byteOf(fHeat[i]),altPeakM:Math.round(fAltPeak[i]*10)/10,carryKg:Math.round(time<=fCarryUntil[i]?max(fCarryKg[i],fCarryLatch[i]):fCarryKg[i])}))),catchBonus:lastCatchBonus,slamCount,lastSlam:lastSlam?Object.freeze({...lastSlam}):null,fracturePhase:fp,fractureName:FRACTURE_NAMES[fp],laps:wreckLaps,wreckStage:wreck,wreckDamage:byteOf(wreckDamage)})}
const saySaber=(msg,sec)=>{if(door.inside&&time-lastSaberCap>=3.2){lastSaberCap=time;caption(msg,sec)}}
function nextCamera(){if(two?.theirs(me))return;if(reins.next(camera==='wide')){caption('Free camera · Y returns to your shoulder',1.6);return}camera=nextView(camera);chosen=!mine&&camera!=='wide';try{localStorage.setItem(PLACE,camera)}catch{}nameCamera();if(reins.held)reins.place(camera);else if(!trip&&bare){ride.hold({...bare,anchor:self().x})}caption(VIEWNAMES[camera],1.2)}
function along(real,h,r){
  if(!hush.lens){still=true;return bare}if(still){still=false;ride.hold(bare)}
  const f=self();return ride.step(camera,{x:h,v:f.v.map(q=>q*door.pace*hush.lens),face:f.face},{x:r},real*hush.lens*slowly(door.t),{size:armOf(sizeOf(f)),solid:solidAt,aspect:shape(),low:A().s.aloft||!within_(A().s,self().i)?-1/0:sea_.low})
}
function watch(dt,H,X2,lag){
  const a=self(),b=rival(),h={x:H,v:a.v},q={x:X2,v:b.v},ahead=coming(1-lag),aspect=shape();across=len(sub(H,X2))>45&&max(len(a.v),len(b.v))<12?min(1,across+dt*2.5):max(0,across-dt*1.6)
  const with_=camera!=='wide'&&(mine||chosen)&&door.settled&&!trip&&!waits&&!!bare,claims=[with_,!(HEADS&&watching)&&(!ahead||!begun&&!holds(ahead)),!shot,trip,!door.settled,mine,desk.seats().some(s=>s.held),look.fingers,!look.home].filter(Boolean).length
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
two=makeTwo({sight:sight_,over:lens_,calm,who,prev,C,tint,desk,full:shellSize,brim:FULL,view:()=>view,law:()=>A().s,sea:()=>A().sea?.(),me:()=>me,body,trip:()=>trip?.v?trip:null,inside:()=>door.inside&&door.done&&doorway.room===1,shape,solid:solidAt,lull:()=>hush.lens,pace:()=>door.pace,time:()=>time,broadly:o=>broadly(o),dimmed:()=>sea_.dim,pads:()=>padroom,names:()=>padNames(inHand||'pad'),
  // Nothing of the one before stays in the hands: what was asked for and has not happened yet is let go.
  wipe:i=>{const q=i===me?null:typeof guests==='undefined'?null:guests.find(q=>q.body===i),h=q?q.hand:i===me?hand:null;if(h)h.stroke=h.power=h.act=null;const l=q?q.acts:i===me?acts:null;if(l)l.length=0},
  folk:folkOf,seats:()=>({own}),
  pressed:i=>{try{const l=navigator.getGamepads?.()??[],k=i<0?own:[...l].findIndex((_,n)=>desk.seatOf('pad '+n)!==null&&desk.seatOf('pad '+n)===desk.seats()[i]?.seat);return [...(l[k]?.buttons??[])].some(b=>b?.pressed)}catch{return false}},
  makeReins:typeof makeReins==='undefined'?null:makeReins})
globalThis.chimeraViews=two.views
const jumps=makeJumps();
const inkShow=makeInk({calm})
const vergeShow=makeVergeShow({calm,phone});let vergeFelt=-9
function vergeHear(events,s,e){
  vergeShow.hear(events,s,{bones:i=>puppets[i]?.rig?.bones,ground:x=>{const g=s.aloft||s.climb?.inside?.[me]===false||x[1]<0?null:under_(s.grid,x);return g?g.y:null}})
  for(const q of events){if(!q.type.startsWith('verge'))continue
    if(q.type==='verge-bolt'||q.type==='verge-meet')ears.play({type:'crackle',at:q.at,by:q.by,energy:3e6},e,s.pace,whose(q.by))
    if(q.pushed?.length&&time-vergeFelt>6){vergeFelt=time;padroom.hear(q.pushed.map(to=>({type:'pelt',at:q.at,by:q.by,to,speed:60,mass:400})))} // the pad knocks once, and not again for a while
    if(q.type==='verge'&&q.by!==me)hint('verge',(who[q.by]??'Somebody')+' is close to waking',2.6)
    if(q.type==='verge-told'&&q.by===me)caption('You are close to waking. Stay up.',3)}
}
const present=(events,s,e=ear())=>{for(const ev of events)wellShow.hears(ev,me);vergeHear(events,s,e);inkShow.hear(events);padroom.hear(events);seeAll?.hear(events);sea_.hear(events,s,me,mine);imp_.hear(events,s,me,mine);knockShow.hear(events,s,me);bow_.hear(events,s,me,mine);if(follow_)watchOver(events,s);jumps.hear(events,s);crier.hear(events,s);shout.hear(events,s);for(const ev of events){if(!rays.hear(ev))show(ev);roams?.hear(ev,s);pulls?.hear(ev,s);cogs?.hear(ev);ears.play(ev,e,s.pace*slowAt(ev.at),whose(ev.by));speakOf(ev,s)}} // seen, heard and said
const POSE=16,EYES=40,eyeNow={at:[0,0,0],ty:1} // past this many metres nobody sees the light an eye throws on a chest
function advance(dt){if(two?.holds&&!ours.on)return; // the law first
  acc=min(acc+dt,STEP*6);let first=true
  const ask=()=>{const u=who.map(()=>null);u[me]=hands(first);guestsAsk(first);first=false;way.step(orders.step(u,A().s,{time,held:i=>i===me&&mine||taken(i)}))}
  while(ours.on&&acc>=STEP){acc-=STEP;ours.tick(ask)}
  while(ours.on?ours.due():acc>=STEP){if(!ours.on)acc-=STEP;keep();const a=A(),s=a.s,then=s.time;if(ours.on)ours.live();else ask()
    bending(s);const gone_=s.events.filter(e=>e.type==='layer');for(const e of gone_){crossShow.clear();overLayer(e,s)}for(const e of s.events){if(e.type==='step'&&prev[e.by])crossShow.goes(e.by,prev[e.by],s.f[e.by].x,time,true);else if(e.type==='arrive')crossShow.arrives(e.by,time);else if(e.type==='more'&&e.part==='trade')crossShow.other(e.by,e.into,e.from,time)}for(const f of s.f)if(f.jumped===s.tick&&prev[f.i]&&!gone_.length)crossShow.goes(f.i,prev[f.i],f.x,time);for(const f of s.f)if(f.jumped===s.tick&&!gone_.some(e=>e.by===f.i)){prev[f.i]=f.x;arcs[f.i].length=0;puppets[f.i].cut?.();two?.jumped(f);if(f===self()&&bare){eye.hold(bare);ride.hold(bare);look.jump()}}if(!training||kinds)pose(puppets,willShow.wear(s),given,a.tug);keylight.step(s,star);for(const e of faces)e.step(s);view.feed(s.grid,s.events,wind);if(!trip?.v)towns[here].tick(s);if(s.dirty.size){rays.mark(s.grid,s.dirty);view.mark(s.grid,s.dirty);if(here===0)avenuePage?.dirty(s.grid)}padroom.saw(s);if(filming)told.push(...s.events);present(quiet.hear(s.events),s);learned(s)
    const stepDt_=max(0,Number.isFinite(s.time-then)?s.time-then:0)
    if(liveStarted&&!training){
      for(let fi_=0;fi_<2;fi_++){
        const ff_=s.f[fi_];if(!ff_)continue
        const y_=clampN(ff_.x?.[1],0,150)
        const vy_=Number.isFinite(ff_.v?.[1])?ff_.v[1]:0
        const settled_=y_<4||Math.abs(vy_)<1.5
        if(!fSlamArmed[fi_]&&y_>=12&&vy_>2)fSlamArmed[fi_]=true
        if(y_>fAltPeak[fi_]&&vy_>0.5)fAltPeak[fi_]=y_
        else if(settled_)fAltPeak[fi_]=max(y_,fAltPeak[fi_]-40*stepDt_)
        if(ff_.hold){
          const slabBonus_=slabPool.length?slabPool[0].massBand*400:0
          const cur_=clampN(max(fCarryKg[fi_],800+slabBonus_),400,6000)
          fCarryKg[fi_]=cur_;fCarryLatch[fi_]=cur_;fCarryUntil[fi_]=time+1.2
        }else{
          fCarryKg[fi_]=400
        }
        const focusOn_=Boolean((typeof ff_.guard==='number'&&ff_.guard>=0)||(fi_===me&&(keys.has('KeyG')||keys.has('KeyF')||hand.gather||hand.guard||stickNow?.gather||stickNow?.guard)))
        fFocus[fi_]=focusOn_?1:0
        if(!roams&&focusOn_&&fCoh[fi_]<100){
          fFocusTick[fi_]+=stepDt_
          if(fFocusTick[fi_]>=0.75){
            fFocusTick[fi_]=0
            const gain_=attention_restore(10,fForm[fi_])
            if(gain_<255){
              fCoh[fi_]=min(100,fCoh[fi_]+gain_)
              const fs_=form_state(fCoh[fi_],1);if(fs_<=3)fForm[fi_]=fs_
              fAtoms[fi_]=Math.round(fCoh[fi_]*12/100)
            }
          }
        }else{
          fFocusTick[fi_]=0
        }
      }
    }
    if(liveStarted&&s.events.length){
      const tickId_=Number.isFinite(s.tick)?s.tick:++slamFallbackTick
      const bestSlam=[null,null]
      force_.hear(s.events,i=>s.f[i]&&add(base,s.f[i].x),s.time)
      for(const ev of s.events){
        const by_=(ev.by===0||ev.by===1)?ev.by:-1
        let acted_=false
        if(['hit','clash','spring','soak','sunder','grab'].includes(ev.type)){
          fightExchanges++;fightHeat=min(255,fightHeat+14)
          if(!training&&by_>=0){
            fEx[by_]++;fHeat[by_]=min(255,fHeat[by_]+18);acted_=true
            if(ev.type==='grab'){
              const extra_=ev.to>=0?400:(Number.isFinite(ev.mass)&&ev.mass>0?ev.mass:0)
              const mass_=clampN(400+extra_,400,6000)
              fCarryKg[by_]=mass_;fCarryLatch[by_]=mass_;fCarryUntil[by_]=time+1.2
            }
          }
        }else if(['beam','burn','mirror','dive','collapse'].includes(ev.type)){
          fightExchanges++;fightHeat=min(255,fightHeat+26)
          if(!training&&by_>=0){fEx[by_]++;fHeat[by_]=min(255,fHeat[by_]+30);acted_=true}
          if(ev.type!=='dive'||training)wreckDamage=min(255,wreckDamage+(ev.type==='dive'||ev.type==='collapse'?24:10))
        }else if((ev.type==='saber-out'&&ev.why!=='let')||ev.type==='saber-taken'||ev.type==='hand-off'){
          fightExchanges++;fightHeat=min(255,fightHeat+22)
          if(!training&&by_>=0){fEx[by_]++;fHeat[by_]=min(255,fHeat[by_]+22);acted_=true}
        }else if(['break','crumble','fall','topple'].includes(ev.type)){
          wreckDamage=min(255,wreckDamage+(ev.type==='break'?3:14))
        }
        if(!training&&['break','crumble','fall','topple','crash','collapse'].includes(ev.type)){
          const hitB_=ev.type==='collapse'||ev.type==='topple'?13:ev.type==='crumble'||ev.type==='crash'?10:7
          const wallM_=ev.type==='topple'||ev.type==='collapse'?5:4
          const cg_=knockback_wall(hitB_,wallM_)
          if(cg_>=1&&cg_<=3){
            crashCount++
            const freeS_=MAX_SLABS-slabPool.length
            const addS_=artifact_reuse(cg_,freeS_)
            const sp_=addS_>0&&addS_<=freeS_?addS_:0
            for(let k_=0;k_<sp_;k_++)slabPool.push({id:'slab-'+(slabSeq++),massBand:min(15,wallM_+1),uses:0,maxUses:SLAB_USES})
            const handAct_=(mine&&time-steered<1.2)?1:0
            const impB_=min(15,hitB_+cg_)
            const rawCam_=show_camera(impB_,handAct_)
            camMode=rawCam_<=3?(calm?min(rawCam_,2):rawCam_):0
            camDirector=handAct_===1?'player':'show'
            lastCrash={grade:cg_,crash:CRASH_NAMES[cg_],hitBand:hitB_,wallMass:wallM_,slabsSpawned:sp_,camera:CAM_MODES[camMode]}
            if(!calm&&camMode>=2){kick=max(kick,camMode===3?.42:.24);shake=max(shake,camMode===3?.34:.18)}
            if(door.inside&&cg_>=2&&time-lastCrashCap>=3.4&&time>captionOff){
              lastCrashCap=time
              caption(Plain.crashed(cg_),2.3)
            }
          }
        }
        if(!training&&by_>=0&&by_<=1&&['hit','clash','beam','burn','sunder','dive','collapse'].includes(ev.type)){
          const def_=1-by_
          const hBand_=ev.type==='beam'||ev.type==='dive'||ev.type==='collapse'?12:ev.type==='sunder'||ev.type==='burn'?9:6
          const aBand_=fFocus[def_]===1?11:4
          const drop_=coherence_hit(hBand_,aBand_)
          if(!roams&&drop_>0&&drop_<=100){
            fCoh[def_]=max(0,fCoh[def_]-drop_)
            const prevF_=fForm[def_]
            const nf_=form_state(fCoh[def_],fFocus[def_])
            if(nf_<=3)fForm[def_]=nf_
            fAtoms[def_]=Math.round(fCoh[def_]*12/100)
            // Information -> Light scattering sparks (calm-safe, zero strobe flash)
            const df_=s.f[def_]
            if(df_&&Array.isArray(df_.x)){
              const nSp_=calm?2:min(10,3+fForm[def_]*2)
              const cHue_=def_===0?[.38,.86,.86]:[.96,.52,.34]
              for(let k_=0;k_<nSp_;k_++)spark(add(df_.x,any3(1.1)),any3(10+fForm[def_]*4),.45,.07,cHue_,1.1,2)
            }
            if(door.inside&&fForm[def_]>prevF_&&fForm[def_]>=2&&time-lastCohCap>=3.4&&time>captionOff){
              lastCohCap=time
              caption(Plain.loosened(who[def_]??'Somebody',fForm[def_]),2.4)
            }
          }
        }
        if(!training&&(ev.type==='dive'||ev.type==='slam'||ev.type==='splash')){
          const sl_=by_>=0?by_:((ev.to===0||ev.to===1)?ev.to:-1)
          if(sl_>=0&&tickId_!==lastSlamTick[sl_]&&(fSlamArmed[sl_]||ev.type==='dive')){
            const impY_=Array.isArray(ev.at)&&Number.isFinite(ev.at[1])?clampN(ev.at[1],0,150):0
            const rawDrop_=max(0,fAltPeak[sl_]-impY_)
            const dropM_=ev.type==='dive'?max(30,rawDrop_):rawDrop_
            const qualify_=ev.type==='dive'||(ev.type==='slam'&&dropM_>=10)||(ev.type==='splash'&&dropM_>=10)
            if(qualify_){
              const effKg_=time<=fCarryUntil[sl_]?max(fCarryKg[sl_],fCarryLatch[sl_]):fCarryKg[sl_]
              const hb_=altBandOf(dropM_),mb_=massBandOf(effKg_),imp_=slam_impact(hb_,mb_)
              if(imp_>0&&imp_<255&&(!bestSlam[sl_]||imp_>bestSlam[sl_].imp)){
                const water_=ev.type==='splash'||(Array.isArray(ev.at)&&Number.isFinite(ev.at[1])&&ev.at[1]<=2.2)
                bestSlam[sl_]={sl:sl_,hb:hb_,mb:mb_,imp:imp_,type:ev.type,at:ev.at,impY:impY_,water:water_}
              }
            }
          }
        }
        if(!training&&acted_&&by_>=0){
          const st_=effort_tier(byteOf(fEx[by_]),byteOf(fHeat[by_]))
          if(st_>fPeak[by_])fPeak[by_]=st_
          const foe_=1-by_
          const cb_=ground_open(fPeak[by_],fPeak[foe_])
          if(cb_===0){
            prevCatchKey[by_]=-1
            if(lastCatchBy===by_)lastCatchBonus=0
          }else if(cb_<255){
            const key_=(fPeak[by_]<<2)|fPeak[foe_]
            lastCatchBonus=cb_;lastCatchBy=by_
            if(key_!==prevCatchKey[by_]){
              prevCatchKey[by_]=key_
              if(!calm)kick=max(kick,min(0.45,cb_/150))
              if(door.inside&&time-lastCatchCap>=3.2&&time>captionOff){
                lastCatchCap=time
                caption(Plain.caught(who[by_]??'Somebody',who[foe_]??'the other one'),2.3)
              }
            }
          }
          if(lastCatchBy===foe_){
            const foeCb_=ground_open(fPeak[foe_],fPeak[by_])
            if(foeCb_===0){prevCatchKey[foe_]=-1;lastCatchBonus=0}else if(foeCb_<255){lastCatchBonus=foeCb_}
          }
        }
      }
      for(let si_=0;si_<2;si_++){
        const cand=bestSlam[si_];if(!cand)continue
        lastSlamTick[si_]=tickId_
        fSlamArmed[si_]=false
        fAltPeak[si_]=cand.impY
        const rFac_=1+(calm?0:clampN(rainMm(),0,120))/600
        const spR_=cand.water?Math.round(3*Math.cbrt(cand.imp)*rFac_*10)/10:0
        const wAdd_=max(cand.type==='dive'?24:0,Math.round(cand.imp/4))
        wreckDamage=min(255,wreckDamage+wAdd_)
        slamCount++
        let slabUsed_=null
        if(slabPool.length){
          const sb_=slabPool[0];sb_.uses++
          slabUsed_=sb_.id
          if(sb_.uses>=sb_.maxUses){slabPool.shift();slabDust++}
        }
        lastSlam={by:cand.sl,heightBand:cand.hb,massBand:cand.mb,impact:cand.imp,water:cand.water,splashRadiusM:spR_,wreckAdded:wAdd_,slabUsed:slabUsed_}
        if(cand.water&&!calm&&Array.isArray(cand.at)){
          const wk_=min(2.1,0.65+cand.imp/140)
          waves.push({at:[cand.at[0],0,cand.at[2]],age:0,k:wk_})
          waves.push({at:[cand.at[0],0,cand.at[2]],age:.22,k:wk_*1.18})
        }
        if(door.inside&&time-lastSlamCap>=3.0&&time>captionOff){
          lastSlamCap=time
          caption(Plain.slammed(cand.water),2.4)
        }
      }
      const nt_=effort_tier(byteOf(fightExchanges),byteOf(fightHeat))
      if(nt_>peakTier){peakTier=nt_;if(door.inside&&time>captionOff)caption(Plain.climbs(nt_),2.2)}
      const fp_=currentFracture()
      if(fp_>lastFracturePhase){
        lastFracturePhase=fp_
        if(!calm)shake=max(shake,min(0.65,0.22+fp_*0.14))
        if(door.inside&&time-lastFractureCap>=3.0&&time>captionOff){
          lastFractureCap=time
          caption(Plain.breaks(fp_),2.8)
        }
      }
    }
    if(liveStarted){fightHeat=max(0,fightHeat-4*stepDt_);if(!training){fHeat[0]=max(0,fHeat[0]-4*stepDt_);fHeat[1]=max(0,fHeat[1]-4*stepDt_)}}
    if(roams)for(const i of [0,1]){fCoh[i]=s.climb.coh[i];fForm[i]=s.climb.form[i];fAtoms[i]=s.climb.atoms[i]} // one count, kept by the law
    if(!trip?.v){settle(s,s.time-then);continue}
    // The city they left goes on falling down for a while, and is seen and heard from further and further away.
    if(trip.t<8){const c=cities[trip.from],o=sub(worlds[trip.from].top,base);c.step(who.map(()=>null));towns[trip.from].tick(c.s);view.feed(c.s.grid,c.s.events,wind);if(c.s.dirty.size)view.mark(c.s.grid,c.s.dirty);for(const ev of c.s.events)if(['crumble','land','topple','fall','groan'].includes(ev.type)){const far={...ev,at:add(ev.at,o)};show(far);ears.play(far,ear(),c.s.pace)}}
    sky(s.time-then)
  }
  for(const n of way.news())greet(n)
  lead();overdue()
  if(keys.size||look.fingers||draw||hand.guard||hand.gather||hand.bear||hand.act||hand.rise||hand.held||hand.call||hand.pull||hand.push)touched=time
  if(!roams&&mine&&!worlds[here].post&&time-touched>12&&!(document.activeElement===lineBox&&lineBox.value))auto()
}
function picture(dt){
  const lag=acc/STEP;if(trip?.v){sail(lag);base=trip.zero}
  const a=A(),s=a.s,T=trip?.v?trip:null,pace=s.pace,soft=dt*door.pace*max(.12,pace),city=!T?here:T.now.u<.5?T.from:T.to
  view.begin();seen.length=0;wellsNow.length=0;near.length=0;age(soft*timeroom.clock.pace);willShow.tick(dt,s,door.pace*max(.12,pace))
  heard(look.tick(dt));showHands();const g=stickNow?.look??[0,0],q_=door.inside?(keys.has('KeyE')?1:0)-(keys.has('KeyQ')?1:0):0;if(!door.inside&&(g[0]||g[1]||q_))look.turn((g[0]+q_*2)*dt,g[1]*dt) // inside, the reins hear them
  imp_.tick(dt,pace);const p=self(),o=rival(),H=imp_.put(p.i,lerp(prev[p.i],p.x,lag)),X2=imp_.put(o.i,lerp(prev[o.i],o.x,lag));if(door.inside&&(g[0]||g[1]||q_||look.fingers||turning))avenuePage?.stop();const pilot_=door.inside&&!T&&here===0?avenuePage?.camera(dt):null;const own_=pilot_??reinedIn(dt,H,lag);bare=own_??watch(dt,H,X2,lag)
  shot=own_||filming||bare.story?bare:laid(dt,H,X2)
  // The keys steer by `shot`. What is drawn may be framed by somebody else, and then the keys never hear of it.
  const cam=T||pilot_?shot:rays.frame(shot,{s,dt,solid:wall,aspect:shape(),cut:!!bare.cut,looked:!look.turned,idle:time-touched,mine});seenBy=cam;if(cam===shot?bare.cut:cam.cut){cut=true;oldEye=null}
  const uni={...cam,x:add(base,cam.x)},q=lens(uni);if(!T&&!pilot_){const z=within_(s,self().i)?sea_.lens(q.eye,q.f,uni.x,dt,{base:base[1],cut}):null;if(z)Object.assign(q,z);imp_.hold({s,at:i=>imp_.put(i,lerp(prev[i],s.f[i].x,lag)),sea:a.sea(),me},dt);const b_=bow_.lens(q,dt,{s,at:i=>imp_.put(i,lerp(prev[i],s.f[i].x,lag)),me,base,hand:look.turned<.25&&!!(look.fingers||g[0]||g[1]||q_),solid:solidAt});if(b_)Object.assign(q,b_);const y=imp_.lens(q,dt,{base,hand:look.turned<.25&&!!(look.fingers||g[0]||g[1]||q_),solid:solidAt});if(y)Object.assign(q,y);rolls.tick(dt);Object.assign(q,rolls.hold(self().i,q,add(base,H)))}
  if(!pilot_&&cam===shot&&reins.held&&!reins.free&&!cut)Object.assign(q,lens_.hold(self().i,q,{x:add(base,H),dt,want:mine?leans(self(),s.beams,s.time):0,solid:p=>solidAt(sub(p,base))}))
  {const o_=opening(cam.wide,shape(),0),c_=!T&&!pilot_&&clash_.hold(self().i,q,{s,at:i=>imp_.put(i,lerp(prev[i],s.f[i].x,lag)),zero:base,dt,cut,hand:mine&&!!(look.fingers||g[0]||g[1]||q_),tx:o_.tx,ty:o_.ty,solid:p=>solidAt(sub(p,base))});if(c_)Object.assign(q,c_)}
  const level_=!T&&within_(s,self().i)?layerSeen(worlds[city],q.eye):null,trueEye=level_?level_.eye:q.eye // where the eye really is among the worlds
  shake*=exp(-dt*7);kick*=exp(-dt*5.5);let f=q.f,rt=q.r;const jolt=pilot_?0:shake/spy.zoom*hush.lens*rays.sway(A().s)*reins.give;if(!calm&&jolt>.004){const n=k=>sin(time*(61+k*17)+k*2)*sin(time*(37+k*11)+k);f=unit(add(add(f,rt,n(1)*jolt*.012),[0,1,0],n(2)*jolt*.012));rt=unit(sub(rt,f.map(x=>x*dot(rt,f))))}{const w=opening(shot.wide,shape()).ty;f=spy.step(dt,{f,r:rt,up:cam===shot?dotAt(reins,shot,w)*w:0,may:door.settled&&!trip?.v&&!two?.on&&!filming&&!pilot_,calm});reins.near(spy.zoom,spy.dot)}
  const vel=oldEye&&dt>0?sub(q.eye,oldEye).map(x=>x/dt):[0,0,0],local=sub(q.eye,base)
  if(!T)wellShow.look(local,f)
  // The light of the fight goes with the fight: the same lamps, the same eyes and the same dark before a blow, on the ground and between worlds.
  force_.begin(view,{calm,time:s.time});if(!T)for(const f of s.f)force_.body(view,f,{at:imp_.put(f.i,lerp(prev[f.i],f.x,lag)),base,eye:local,hue:tint(f.i),time:s.time,dt:soft,grid:s.grid})
  giftShow.draw(pen,{s,at:i=>lerp(prev[i],s.f[i].x,lag),hue:tint});ownShow?.draw(pen,{state:s.own,at:i=>lerp(prev[i],s.f[i].x,lag),hand:i=>puppets[i]?.palm?add(lerp(prev[i],s.f[i].x,lag),puppets[i].palm):null,hue:tint,face:i=>s.f[i].face,dt:dt*quiet.time,time});lamps.length=0;eyeNow.at=local;eyeNow.ty=broadly(opening(calm&&cam===shot?0:cam.wide,shape(),kick)).ty/(cam.glass??1)/spy.zoom*doorway.over;lamps.push(...keylight.lamps([p,o].map((f,k)=>({x:k?X2:H,face:f.face,coat:looks[f.i].tint??(training?tints:hues)[f.i]})),local,view.light?.color))
  vapour(s,a.look(),soft,dt,local) // first, so that the light stands in front of its own steam
  two.frame(dt,{lag,base,kick,shake});const small=two.clear(clearing(local,[sized(H,sizeOf(p)),sized(X2,sizeOf(o))]));drawCity(a,lag,small);if(T&&T.t<8)drawCity(cities[T.from],lag,small,sub(worlds[T.from].top,base))
  s.f.forEach((g,i)=>{if(g.within>=0)return;const x=imp_.put(i,lerp(prev[i],g.x,lag));if(clockShow?.back(view,pen,i,x,{s,law:A().clock?.(),puppet:puppets[i],hold:bladeOf(i),hue:tint,eye:local}))return;if(crossShow.draw(pen,{i,x,puppet:puppets[i],time,hue:tint(i),eye:local}))return;if(crossShow.landed(i)){flash(x,360,tint(i).map(v=>v*1.6),.28);for(let k=0;k<22;k++)spark(x,any3(9),.4,.05,tint(i).map(v=>v*2.6),3,0);if(g.onFoot)ringPuffs(add(x,[0,-1,0]),[0,1,0],10,.5)}if(!crossShow.crossing(i))crossShow.keep(i,x,puppets[i]);drawFighter(i,g,x,soft*(g.clock??1),{trail:!T,far:len(sub(x,local)),foe:training?kinds?s.f[g.target]??null:null:s.f[1-i]})
    if(T){const rib=T.rib[i],drift=max(45,min(95,T.w)),back=k=>add(k.o,T.dir,-(time-k.at)*drift);rib.push({o:x,at:time});while(rib.length&&time-rib[0].at>1.5)rib.shift();for(let k=1;k<rib.length;k++){const z=rib[k],P=back(rib[k-1]),Q=back(z),u=1-(time-z.at)/1.5,b=u*u*.8;view.glow(P,Q,.1+.42*u,5,...tint(i).map(c=>c*b*VEIL));if(u>.5)view.glow(P,Q,.045,6,2*b,2*b,2*b)}}}) // the way they have come, for a second and a half
  if(clockShow)for(const [i,k] of wayBack(A().clock?.(),s,{me,mine,pads:padroom.players.map(n=>padroom.player(n))}))clockShow.asks(i,k)
  clockShow?.draw(view,pen,{me:mine?me:-1,puff,s,law:A().clock?.(),puppets,hue:tint,hold:bladeOf,time,dt:soft,lag,step:STEP*max(.05,s.pace),eye:local,at:i=>imp_.put(i,lerp(prev[i],s.f[i].x,lag))})
  moreShow?.draw(view,pen,{s,puppets,hue:tint,time,dt:soft,lag,step:STEP*max(.05,s.pace),eye:local,open:open_,blade:drawBlade,palm:drawPalm,at:i=>imp_.put(i,lerp(prev[i],s.f[i].x,lag)),hold:i=>({has:s.f[i].arms?puppets[i].wields??-1:open_(i)?-1:i,hot:arcs[i].hot??0,on:arcs[i].on??1})})
  if(drake){const on=door.inside&&!T&&!s.aloft&&city===0;if(on){drakeYou.at=H;drakeYou.face=f;drakeYou.v=self().v;drakeIn.grid=s.grid;drakeIn.sea=a.sea();drakeIn.loose=s.loose;drakeIn.dt=soft;drakeIn.time=time;drakeIn.sun=view.light?.sun;if(!drakeIn.folk||!(s.tick%30))drakeIn.folk=[H,X2,...(girls?.at?.spots??[]).map(q=>q.x)];drake.frame(drakeIn)}else drake.hide()}
  twoHomes?.street(view,door.inside&&!T&&!s.aloft&&city===0&&here===0&&!two.on,H,local,dt)
  if(!twoHomes?.active)thirty?.street(view,door.inside&&!T&&!s.aloft&&city===0&&here===0&&!two.on,H,local,dt,door.inside&&!T&&!two.on&&!glass.open&&!padroom.page)
  folks?.frame({on:door.inside&&!T&&!s.aloft&&city===here,city,s,dt:soft,lag,eye:local,look:f,two:!!two?.on,at:[H,X2],clear:small,solid:solidAt,sun:view.light?.sun,ear:ear(),sisters:girls?.at?.spots?.map(q=>q.x),me,...asks?.hints})
  workDesk?.step(time,door.inside&&!T&&!s.aloft);asks?.step()
  girls?.draw(view,{on:door.inside&&!T&&!s.aloft,dt:soft,time,eye:local,look:f,at:[H,X2],two:[p,o],solid:solidAt});fallen?.draw(s,{lag,flesh:view.flesh,pen,eye:local,at:i=>imp_.put(i,lerp(prev[i],s.f[i].x,lag)),tint,dt:soft,time,calm});lost(s,lag);byHand(a,p,H)
  drawChips(s);cogs?.draw(view,s,i=>lerp(prev[i],s.f[i].x,lag),local,tint);pulls?.draw(view,s,i=>lerp(prev[i],s.f[i].x,lag),local);roams?.draw(view,s,i=>lerp(prev[i],s.f[i].x,lag),local,soft,puppets);folks?.glow(view);posts?.light(view,time)
  wellsNow.push(...wellShow.lenses(s,local))
  willShow.draw(view,pen,{time})
  if(!T)wellShow.draw(view,{s,at:i=>imp_.put(i,lerp(prev[i],s.f[i].x,lag)),eye:local,time,dt:soft,me})
  if(!T)gripShow.draw(view,{s,at:i=>imp_.put(i,lerp(prev[i],s.f[i].x,lag)),eye:local,time,dt:soft,lag,me})
  drawHeld(s,local,soft) // whoever gathers may hold a well of their own
  drawWords(pen,s.say,{lag,eye:local,calm,phone,puppets})
  vergeShow.draw(view,pen,{time,at:i=>s.f[i]&&lerp(prev[i],s.f[i].x,lag)})
  inkShow.draw(view,{time,at:i=>s.f[i]&&lerp(prev[i],s.f[i].x,lag)})
  for(let i=bent.length-1;i>=0;i--)if((bent[i].age=s.time-bent[i].at)>.6)bent.splice(i,1);drawBends(pen,bent,{at:shown,tint,calm,time})
  const folds=linger(wellsNow,dt,(at,size)=>aside(at,size,local,[H,X2]),at=>{const d=sub(at,local),l=len(d)||1,u=[rt[1]*f[2]-rt[2]*f[1],rt[2]*f[0]-rt[0]*f[2],rt[0]*f[1]-rt[1]*f[0]];return [rt,u,f].map(a=>dot(d,a)/l)},cut);for(const {at,g} of folds)if(g)view.glow(at,at,26*g,0,.10*g,.05*g,.2*g)
  const aspect=shape(),wide=filming||pilot_||cam!==shot?glassy=cam.wide:calm?glassy*=exp(-dt*3):shot.wide,mid=worlds[city].top;let {fov}=opening(wide,aspect,filming||pilot_?0:kick*hush.lens*rays.sway(A().s)*reins.give);/* with less motion the calm camera's lens stands still, and eases there */fov=pilot_?pilot_.pose.fov:2*Math.atan(broadly({tx:Math.tan(fov/2)*aspect,ty:Math.tan(fov/2)}).ty/(cam.glass??1)/spy.zoom*doorway.over);const whole=doorway.whole // a pinch on the way in, and a picture larger than what shows of it
  if(!smooth||view.smooth?.off)for(const [i,t] of towns.entries())if(i===city||!door.inside||trip?.to===i)t.build(!door.inside||!!T) // the big pieces at the door, or on the way there
  if(height(worlds[city],trueEye)<9000)towns[city].draw(view,{level:!!level_,eye:sub(q.eye,mid),f:two.on?null:f,fov,aspect:whole,time:clockOf(city),bodies:T?[]:s.f.map(g=>g.x),at:base===mid?null:sub(mid,base)})
  view.crown(q.eye,base,time,level_);{const at=i=>imp_.put(i,lerp(prev[i],s.f[i].x,lag)),arm=i=>[puppets[i].hand,puppets[i].tip],sea=a.sea(),q_={s,sea,eye:local,at,arm,time,trip:!!T,me,mine,pace:door.pace*max(.12,pace)};sea_.frame(dt,q_);sea_.draw(pen,q_);deep_.draw(pen,{s,q:s.broken?.[city],eye:local,at,dt,trip:!!T});imp_.frame(dt,q_);imp_.draw(view,pen,q_);bow_.draw(view,pen,{s,at,me,dt:soft,tint});sea_.stone((...v)=>view.cube(...v),{sea,grid:s.grid,eye:local})}drawLight(local,vel,dt)
  for(const w of waves)seen.push({at:w.at,r:4+w.age*26,a:w.k*1.3*exp(-w.age*1.1)})
  const speed=T?T.w:len(p.v),fast=T?speed/sqrt(C*C+speed*speed)*.62:min(.9,speed/C)
  // How speed colours the world. Rule: it follows them within a third of a second. A blow that stops somebody dead must not change the light of the whole picture with it.
  tilted=add(tilted,sub((T?T.dir:unit(p.v)).map(v=>v*fast),tilted),cut||calm?1:1-exp(-dt/TILT));const beta=len(tilted),go=beta>1e-6?unit(tilted):[0,0,1]
  sight_.sees(self().i,s,{eye:local,f,r:rt,ty:Math.tan(fov/2),up:spy.dot(dotAt(reins,shot,opening(shot.wide,shape()).ty)),x:H,dt,locked:reins.lock,at:i=>i===o.i?X2:lerp(prev[i],s.f[i].x,lag)})
  const might=a.might().frame
  view.work(cities[city].s.grid,T?20:6)
  const ty_=Math.tan(fov/2),opens=waits?1:dt,wide_=T?0:elbow(local,f,rt,ty_*whole,ty_,[H,X2],opens) // at the door a window through a wall is open from the first picture on
  if(view.flesh)view.flesh.aside=spy.close?H:null;if(view.flesh)view.flesh.form=formStep({[kinds?.[0]??'aster']:1-(fCoh[0]??100)/100,[kinds?.[1]??'oro']:1-(fCoh[1]??100)/100},time,calm);
  ray_.show(view,{time,calm,air:doorway.air})
  meets_.show(view,{time,calm,air:doorway.air})
  folks?.wall.show(view,s,door.inside&&!T&&city===0,mine&&!glass.open&&!two.on?me:-1,inHand)
  applyWorldHour(worlds[city]?.key,{turning:planetTurn.on,voyage:T?{from:worlds[T.from]?.key,to:worlds[T.to]?.key,u:T.now?.u}:null})
  two.draw({inside:!!level_,door:door.done?null:door.picture,eye:q.eye,f,r:rt,roll:calm?0:cam.lean,fov,see:T||pilot_?[]:[[H,p.i],[X2,o.i]].map(([at,i])=>({at:add(at,[0,.4,0]),r:max(through(i,local,at,opens)*max(4.4*windowOf(sizeOf(s.f[i])),.06*len(sub(at,local))),wide_*WIDE),color:tint(i).map(c=>c*.5)})),tints:training||kinds?tints:hues,time,city,grid:cities[city].s.grid,base,lamps:iris(lamps,local),waves:seen,wells:folds.map(w=>({...w,full:w.size,size:hole(w.show,dot(sub(w.at,local),f),ty_)*w.ease})),dust:might.bodies.map(b=>b.dust).filter(d=>d.thick>0),go,beta:calm?0:beta,blur:calm||crisp?0:cam.blur??.85,crisp,rain:calmRain?0:(rainNow+=(rainTarget()*rainOver(local,worlds[here])-rainNow)*(1-exp(-max(0,dt)*2.5))),kick:calm?0:kick,cut,calm,air:wind,dim:rays.dim(keylight.dim)*(1-dark)*sea_.dim*glow.dim(s,f,local,keylight.dim)*all_.dim(s,trip?.v?-1:city),folk:s.f.filter(g=>g.within<0).map(g=>sized(imp_.put(g.i,lerp(prev[g.i],g.x,lag)),sizeOf(g)))});cut=false;{const w=reins.who,q=w.on>=0&&mine&&door.settled&&!trip?.v?s.f[w.on]:null,X_=q&&!q.out&&prev[w.on]?lerp(prev[w.on],q.x,lag):null;ring_.draw(X_&&onGlass(X_),{far:X_?len(sub(X_,local))/sizeOf(q):1,ty:ty_,tall:$('stage').clientHeight,across:$('stage').clientWidth,lock:w.lock})}{const me_=self(),seen_=folks?.seen??null;spy.draw({dt,now:time,eye:local,f,see:onGlass,solid:solidAt,W:$('stage').clientWidth,H:$('stage').clientHeight,ty:ty_,you:{x:H,light:me_.charge,mass:me_.mass,speed:len(me_.v)},
    list:()=>whoIsThere({s,me:me_.i,who,at:i=>lerp(prev[i],s.f[i].x,lag),solid:solidAt,folks:seen_&&{...seen_,jobs:folks.jobs},about:aboutWork,sisters:girls?.at?.spots?.map(q=>q.x),dragon:drake&&!s.aloft&&city===0&&drake.out?drake.body:null})})}tag(door.settled?sized(X2,sizeOf(o)):null,len(sub(X2,H)),who[o.i]);point();cry(dt,s,[p.i,o.i],lag)
  oldEye=q.eye;const hi=height(worlds[city],trueEye);const held=a.look().find(q=>!q.gone),felt=a.feel();ears.hum({wet:A().sea?.()?.share?.(self())??0,out:self().down>.3||self().downed?.part>0,fight:{...s,f:[self(),rival()]},world:worlds[city].key,more:lent(),music:felt?{...felt.music,open:max(...s.f.map(f=>f.door/(1+Math.pow((len(sub(f.x,local))/120),2))))}:null,seam:held?{...held,tune:min(...held.tune),gain:1/(1+Math.pow((len(sub(held.at,local))/160),1.4))}:null,door:door.sound,height:max(0,hi),lid:min(sea_.lid,imp_.lid),speed,scale:worlds[city].air,pace:pace*(self().clock||1),dt,...feels(might.bodies.map(b=>b.felt),local,dt)})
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
  if(e.type==='word')return voice.hear(e,me,s)
  if(['slow','hold','again'].includes(e.type)){clockShow?.hear(e);if(e.part==='years'||e.part==='push'){const k=min(1,.3+e.count*.07);kick=max(kick,k);shake=max(shake,k);flash(e.at,900*k,[1.5,1.8,2.3],.3)}if(e.part==='there'){puppets[e.by].cut?.();arcs[e.by].length=0}const t_=holdTag.tells(e,me,{mine,free:canHoldTag(),see:onGlass,size:{wide:$('stage').clientWidth||innerWidth,tall:$('stage').clientHeight||innerHeight}})?null:tellsClock(e,{me,mine,who});if(t_&&door.inside)caption(...t_);const n_=clockNotes[e.type][e.part];if(n_&&e.at)ears.ring(n_,.05*min(1,40/max(20,len(sub(e.at,ear().x)))),e.type==='hold'?.03:.08,1.2);if(e.part==='hit')ears.play({...e,type:'hit'},ear(),s.pace*slowAt(e.at),whose(e.by))}
  if(e.type==='more'||e.type==='own')giftShow.hear(e,{me,mine,who,alone:!two?.on&&!guests.length});if(e.type==='more'){moreShow?.hear(e);const t_=giftShow.tells(e,me)?null:tellsMore(e,{me,mine,who}),c_=giftCard.hear(e,me);if(t_&&!c_&&door.inside)caption(...t_);const n_={split:[294,440,587],home:[587,440,294],popped:[880,659],trade:[659,880]}[e.part];if(n_&&(e.by===me||e.part==='split'))ears.ring(n_,.05,.07,1.1);if(e.part==='hit')ears.play({...e,type:'hit'},ear(),A().s.pace,whose(e.by))}
  if(e.type==='own'){ownShow?.hear(e);const t_=tellsOwn(e,{me,mine,who}),c_=giftCard.hear(e,me);if(t_&&!c_&&door.inside)caption(...t_)}
  if(e.type==='seam-open'&&mine&&self().seam)hint('seam',touch?'Tap Beam on its beat: every tap shoves. Holding only keeps it.':`Let go of ${inHand?padNames(inHand).beam:1} and press again on its beat: every press shoves. Holding only keeps it. Strike to break free.`,4)
  if(e.type==='breakout'&&e.by===me&&e.grip)caption(e.from>=0?'Your twin broke the grab. Move!':'Free! Move or counter.',1.4)
  if(e.type==='grab'&&e.to===me&&!inHand&&s.f[e.by]?.side!==self().side)caption(touch?'Hold Guard to break free.':'Hold F to break free.',1.5)
  if(e.type==='more'&&e.by===me&&e.part==='popped'&&mine)caption(e.fallen===3?'Both twins fell. Keep this set until you split again.':(e.one?'Left':'Right')+' twin down. Their powers are resting.',2)
  const pullKey=touch&&!inHand?'Hold Grab':inHand?`Tap ${padNames(inHand).hurl}`:'Hold J'
  if(e.type==='saber-out'&&e.why!=='let'){if(liveStarted)saberLog.out++;if(mine&&e.to===me)saySaber(`Your blade is loose! ${pullKey}: it flies to your hand`,2.8);else if(who[e.to])saySaber(`${who[e.to]}'s blade is loose! ${pullKey}: take it`,2.8)}
  if(e.type==='saber-taken'){if(liveStarted)saberLog.taken++;if(who[e.by]&&who[e.to]){const owner_=mine&&e.to===me?'your':`${who[e.to]}'s`;saySaber(`${who[e.by]} stole ${owner_} saber!`,3)}}
  if(e.type==='saber-back'){if(liveStarted)saberLog.back++;if(mine&&e.by===me)saySaber('Your blade is in your hand',1.8)}
  if(e.type==='hand-off'){if(liveStarted)saberLog.handOff++;if(mine&&e.to===me)saySaber(`Your hand is off! ${pullKey}: it comes back`,2.8);else if(who[e.to])saySaber(`${who[e.to]}'s hand severed!`,2.6)}
  if(e.type==='hand-back'){if(liveStarted)saberLog.handBack++;if(mine&&e.by===me)saySaber('Hand welded back on',1.8)}
  if(e.type==='ready'){if(liveStarted){fightExchanges=0;fightHeat=0;peakTier=0;fEx[0]=fEx[1]=0;fHeat[0]=fHeat[1]=0;fPeak[0]=fPeak[1]=0;fAltPeak[0]=fAltPeak[1]=0;fCarryKg[0]=fCarryKg[1]=400;fCarryLatch[0]=fCarryLatch[1]=400;fCarryUntil[0]=fCarryUntil[1]=0;fSlamArmed[0]=fSlamArmed[1]=true;lastSlamTick[0]=lastSlamTick[1]=-1;prevCatchKey[0]=prevCatchKey[1]=-1;lastCatchBonus=0;lastCatchBy=-1}fCoh[0]=fCoh[1]=100;fForm[0]=fForm[1]=0;fFocus[0]=fFocus[1]=0;fFocusTick[0]=fFocusTick[1]=0;fAtoms[0]=fAtoms[1]=12;camMode=0;camDirector='show';caption(`Round ${s.round}. Go.`,1.6)}
  if(e.type==='bare'&&mine&&e.by===me)caption('Nothing near enough to lift. Your light is back.',3.3)
  if(e.type==='win'){const side=e.side??s.f[e.by]?.side;if(side>=0){wins[side]=(wins[side]??0)+1;caption(takes(s.sides[side])??(training?`${s.sides[side]==='Wizard'?'The Wizard takes':'The sisters take'} it`:`${who[e.by]} takes it`),2.4,true)}}
  if(['hit','spring','soak','clash','burn','mirror'].includes(e.type))lastLaw=s.glass.rows.findLast(x=>['push','spring','beam'].includes(x.name))??lastLaw
  if(!arrived)return
  const now=time*1000,rows=s.glass.rows.filter(x=>s.tick-x.tick<3),t=tell(e,{rows,who,aloft:!!s.aloft});if(!t)return
  if(now-lastTold<(t.weight>=9?-1e9:t.weight>=4?1700:2600))return;if(!reading())lastTold=now
  const pick=t.laws.map(n=>s.glass.rows.findLast(x=>x.name===n&&(s.tick-x.tick<(n==='windup'?160:3)))).filter(Boolean).slice(0,3).map(row);news(t.say,pick)
}
// The world has learned something somebody always does. Said once: yours on the glass and in the chat, theirs in the chat.
let invited=false
function learned(s){
  for(const n of ours.news(P.news(spot()))){
    const x=body(n.i).x,hue=tint(n.i);flash(x,n.yours?1600:700,hue.map(v=>v*1.6+.4),1.4);ringPuffs(x,[0,1,0],22,1.2)
    if(n.yours){caption(n.first?'You are awake':'The world learned one more thing',3.4);ears.ring([293.66,440,587.33,880],.1,.14,3.4);kick=max(kick,.35)}
    news(n.yours?`${n.first?'You are awake. The world has learned what you always do, and from now on it does its part.':'It learned one more thing about you.'} ${n.says}`:`${n.name} is awake${n.first?' too':' to one more thing'}. ${n.says}`);if(!reading())lastTold=time*1000+2500
  }
  if(s.events.some(e=>e.type==='ready')){P.keep();const l=P.life();if(!invited&&!ours.on&&l&&l.path.length>=8&&!P.worlds[spot()].awake[me].awake){invited=true;note(`The world is reading what you always do. ${l.path.length} moments so far. Say “my path” to look.`)}}
}
// Words about your own path. Only the one who flies can ask, and only they can wipe it.
function walked(what){
  if(ours.on)return 'While a world is shared, paths and laws stay as they are.'
  if(what==='show')return P.tell()
  if(what==='write'){const r=path_('write');return r.why?r.why[0].toUpperCase()+r.why.slice(1)+'.':`${r.says} It holds for everybody here, them as much as you. Say “take back my law” and it stops.`}
  if(what==='back')return path_('back')?'Taken back. The world does that for nobody now.':'You have no law here to take back.'
  path_('forget');return 'Your path is gone from this device. The next thing you do starts a new one.'
}
const over=s=>`That round is over. Wait for ${s.aloft?'the armour':'the city'} to mend.`
const cant=m=>{ // why the arena would refuse this, before the words promise it
  const s=A().s,k=m.act?.power;if(m.kind==='chalk')return trip?'The chalk is under a city. It will be there when we land.':'';if(m.act?.gather&&(s.phase!=='fight'||self().seam))return s.phase!=='fight'?over(s):'Your hands are on the beam. Strike, or say let go, and then draw light in.';if(['give','tag','join','part'].includes(m.act?.act)&&!s.f.some(o=>o.i!==me&&o.side===s.f[me].side))return 'Nobody is on your side in this fight. Your friends are in the training room.';if(m.act&&('lean' in m.act))return self().seam?'':'No beams are holding each other right now. Fire as they do and one will.';if(k==='beam'&&s.phase==='fight'&&onto(s,self()))return ''
  if(k==='hurl'&&s.aloft)return 'There is nothing to throw between worlds.';return m.kind!=='move'?'':s.phase!=='fight'&&(k||m.act.stroke||m.act.act)?over(s):k&&self().charge<price[k]?`Not enough charge yet, ${floor(self().charge/price[k]*100)}% there. Trade blows to fill the thin bar.`:''}
// "/oro beam", "@chai guard me": somebody called by name does that one thing with their own light, and goes back to their own fight (orders.mjs).
function tellThem(i,say,outside){
  const s=A().s,f=s.f[i],n=who[i],heard=listen(say,here),own=voice.order(say,heard,!ours.on&&!trip,outside?null:n),fav=forMe(say,own,me),act=fav&&f.side===self().side?fav:own,k=act?.power;if(taken(i))return `${n} is somebody else right now.`
  if(fav&&f.side!==self().side)return `${n} is not on your side.`
  if(!act||act.lean!==undefined&&!f.seam)return say?`${n} does not know that one. Try “/${n.toLowerCase()} beam”.`:`${n} is listening. Say “/${n.toLowerCase()} beam”.`
  if(f.out||f.within>=0||trip?.v||s.phase!=='fight')return `${n} cannot do that right now.`;if(k&&f.charge<price[k])return `${n} has not enough light for that yet.`
  const mate=act.act&&act.mate===undefined?named(say,who,i):-1;orders.give(i,mate>=0?{...act,mate}:act);return fav?`${n} is coming.`:`${n} heard you.`
}
const voice=makeVoice({note,put,store:store_,speaker:()=>A().s.f[me],queued:()=>acts.some(a=>a.say),ask:a=>{watching=false;mineNow();return voice.queue(acts,a)}})
function send(text,outside=false){
  text=text.trim().slice(0,400);if(!text)return;if(mine&&!outside)touched=time;you(text);const post_=posts?.hear(text,outside);if(post_){note(post_);lastTold=time*1000+4000;return}if(ownHand.say(text,A().own?.(me))){note(A().own(me).name+'.');return}const seat=training?wants(text,who,me):-1;if(seat>=0){if(taken(seat)){note(`${who[seat]} is somebody else right now.`);return}become(seat);note(`You are ${who[seat]} now: ${looks[seat].says}. ${who.length-1} others fly themselves.`);return}
  const to=called(text,who,me);if(to.named&&to.i!==me){note(tellThem(to.i,to.say,outside));lastTold=time*1000+2500;return}text=to.say||text
  let m=listen(text,here);if(!trip&&m.act?.power==='beam'&&self().seam)m={kind:'move',act:{lean:1.7,seconds:1.4}} // hands already on a beam: the same word pushes it
  if(voice.send(text,m,{s:A().s,me,outside,shared:ours.on,trip:!!trip})){lastTold=time*1000+4000;return}
  if(training&&m.kind==='go'){note(kinds?'This one is fought over one city. Pick a duel to fly between worlds.':'The training room has one sky. Open the fight without ?train to fly between worlds.');return}
  if(outside&&['chat','toggle','camera','dock'].includes(m.kind)){note('Only the person at this screen can change the chat or camera.');return}
  if(m.kind==='toggle')m={kind:'chat',show:!glass.open}
  if(m.kind==='camera'){nextCamera();note(VIEWNAMES[camera]);return}
  if(m.kind==='dock'){panel.home();note('Back beside you.');return}
  if(outside&&time-steered<4&&['go','watch','chalk','stay'].includes(m.kind)){note('Someone is flying. That one waits until their hands are free.');return}
  if(trip&&['go','here','where'].includes(m.kind)){note((m.kind==='where'?'':instead(m.to))||`Already on the way to ${worlds[trip.to].name}.`);return}
  if(m.kind==='stay'&&m.here&&trip?.v&&!ours.on){stayHere();note(`We are between worlds. We stay when we land in ${worlds[trip.to].name}.`);return}
  if(m.kind==='path'){note(outside?'A path belongs to whoever is flying. They can ask for it here.':walked(m.what));lastTold=time*1000+4000;return}
  const no=['move','chalk'].includes(m.kind)&&cant(m);if(no){note(no);return}
  note(answer(m,{here,touch,wins:kinds&&training?tally(wins,A().s.f[star].side):mySide()?[wins[1],wins[0]]:wins,last:lastLaw,who:[who[me],...who.filter((_,i)=>i!==me)]}),m.kind==='law'?[lawRow(m.name)]:m.kind==='last'&&lastLaw?[row(lastLaw)]:[])
  lastTold=time*1000+4000 // the fight holds its tongue while you read
  if(m.kind==='chalk')chalk();if(m.kind==='go')flyOut(m.to);if(m.kind==='chat')talk(m.show);if(m.kind==='watch'){watching=!!HEADS;auto()}if(m.kind==='stay'){if(m.here)ours.on?ours.stay():stayHere();else{acts.length=0;mineNow()}}if(m.kind==='play'){watching=false;mineNow()}if(m.kind==='move'){watching=false;mineNow();const mate=m.act.act?named(text,who,me):-1;acts.push({...m.act,...(mate>=0?{mate}:null)});if(acts.length>6)acts.shift()}
}
$('talk').addEventListener('submit',e=>{
  if(twoHomes?.submit(e)){talk(false);return}
  e.preventDefault();wake();if(!lineBox.value.trim()){talk(false);return}if(/^\s*(?:autopilot|let them fight|you play)(?: please)?[.!]?\s*$/i.test(lineBox.value)||voice.direct(lineBox.value)||!asks?.heard(lineBox.value)&&!workDesk?.heard(lineBox.value))send(lineBox.value);lineBox.value='';log_.scrollTop=log_.scrollHeight})
for(const b of document.querySelectorAll('[data-say]'))b.addEventListener('click',()=>{wake();send(b.dataset.say);log_.scrollTop=log_.scrollHeight})
function chatLine(by,what){asks?.toLine();workDesk?.close();showChat(true,by,what);if(inHand)voice.pad()}
voice.welcome(t=>{wake();send(t);log_.scrollTop=log_.scrollHeight},()=>{if(asks?.typed>=0||workDesk?.to)chatLine()})
// A hint is for hands that have not done this yet. Three times, then it stops.
// What your hand gets round, if anything: a line of light under it, and the first times a word about the button.
function byHand(a,f,x){
  const t=mine&&!f.act&&a.s.phase==='fight'?a.within(f.i):null,button=touch&&!inHand?'Grab':inHand?padNames(inHand).grab:'J';if(t){drawWithin(view,t,{at:add(x,sub(t.at,f.x)),hue:tint(f.i),time,calm});if(t!==reached)hint('thing',`${button} lifts ${nameOf(t)}.`,2.6)}
  if(mine&&f.hold?.piece?.kind&&!carried)hint('throw',inHand?`Let go of ${button} to throw it.`:`${button} again throws it.`,2.6);reached=t;carried=!!f.hold?.piece?.kind
}
let reached=null,carried=false,turned=false;const hinted={},tipWord_=tipWord({say:(t,s)=>{if(globalThis.chimeraClear?.hint('dive')!==false)caption(t,s)}});function hint(name,text,seconds){if(globalThis.chimeraClear?.hint(name)===false)return;if((hinted[name]=(hinted[name]??0)+1)<=3)caption(text,seconds)}
let captionOff=0;const words={top:0,end:0},lineUp={kind:0,at:-9},captionYours=(text,seconds)=>caption(text,seconds,false,true);function caption(text,seconds,great=false,yours=false,waits=false){if(loaned&&globalThis.chimera?.thirty?.words){globalThis.chimera.thirty.words.say([text,seconds]);return} // among the thirty their own line says it, the city's is not on screen there
  if(theirs)text=who[me]+': '+text;if(roams&&(text=roams.words(text))===null)return;const kind=waits?3:great?2:yours?1:0;if(!speaks(kind,lineUp.kind+(time-lineUp.at>=0&&time-lineUp.at<(lineUp.kind===3?3:1.2)?4:0)))return;lineUp.kind=kind;lineUp.at=time;if(two?.says(me,text,seconds,great))return;const c=$('caption');seeAll?.said(text);c.textContent=text;c.classList.add('on');c.classList.toggle('great',great);captionOff=time+seconds;words.top=c.offsetTop||0;words.end=words.top+(c.offsetHeight||0)}
// Two ways to have no chat. The clear screen (glass.mjs) is the one you play in. body.alone is the picture with the controls hidden: H, or Hide chat.
const glass=makeGlass({body:document.body,get:$,store:(()=>{try{return localStorage}catch{return null}})()})
const workDesk=folks?makeWorkDesk({folks,at:()=>self().x,by:()=>me,note,you,store:(()=>{try{return localStorage}catch{return null}})(),version:location.pathname?.match(/\/b\/([^/]+)/)?.[1]??''}):null // beside somebody who builds this the chat is theirs
// Beside anybody the talk button is theirs: they fight you, take you along, tell you who is here (people/ask.mjs). No list and no card.
const asks=folks&&roaming?makeAskPage({folks,desk:workDesk,glass,log:(name,text)=>{if(!name){you(text);return}const n=el('article','told');n.append(el('p','',name+': '+text));put(n)},game:{who,touch,sisters:girls?['Chai','Mei','Ra']:[],me:()=>me,time:()=>time,players:()=>players(),here:()=>here,world:()=>worlds[here]?.post?-1:here,on:()=>
  door.inside&&!padroom.checking&&!trip&&!A().s.aloft&&!A().s.lift,apart:()=>!!trip?.v,shared:()=>ours.on,
  pad:i=>i===me?inHand:guests.find(q=>q.body===i&&!q.lost)?.id??'',fly:(k,by)=>flyOut(k,by),talk:on=>talk(on),say:caption,note:t=>note(t)}}):null
const wallChat=on=>glass.talk(on)
const talk=(on,by,what)=>{
  if(asks?.takes(on))return;if(on)document.body.classList.remove('alone');wallChat(on,by,what);workDesk?.open(on);log_.scrollTop=log_.scrollHeight}
const showChat=(on,by,what)=>{wallChat(on,by,what,'showChat');document.body.classList.toggle('alone',!on);$('fold').setAttribute('aria-expanded',on);$('fold').textContent=on?'Hide chat':'Show chat';log_.scrollTop=log_.scrollHeight}
$('fold').addEventListener('click',()=>showChat(document.body.classList.contains('alone'),'mouse','fold'))
// The chat hangs beside whoever you fly. Pulled by its name it stays where you leave it (panel.mjs).
const panel=makePanel({store:(()=>{try{return localStorage}catch{return null}})()}),roomFor=()=>({w:330,h:min(440,$('stage').clientHeight*.58),W:$('stage').clientWidth,H:$('stage').clientHeight});let pull=null,floats=false
function hangChat(dt){
  const size=roomFor(),on=hangs(size);if(on!==floats){floats=on;document.body.classList.toggle('float',on)}if(!on||!glass.open){panel.shut();return}
  const p=self(),o=rival(),lag=acc/STEP,head=f=>onGlass(add(lerp(prev[f.i],f.x,lag),[0,1.5,0])),q=panel.step(dt,{at:trip?.v?null:head(p),foe:trip?.v?null:head(o),size,calm}),c=$('chat').style;c.setProperty('--x',q.x.toFixed(1)+'px');c.setProperty('--y',q.y.toFixed(1)+'px');if($('back').hidden===panel.pulled)$('back').hidden=!panel.pulled
}
$('grip').addEventListener('pointerdown',e=>{if(!floats||e.target?.closest?.('button'))return;pull={x:e.clientX,y:e.clientY};$('grip').setPointerCapture?.(e.pointerId)})
$('grip').addEventListener('pointermove',e=>{if(!pull)return;panel.pull(e.clientX-pull.x,e.clientY-pull.y,roomFor());pull={x:e.clientX,y:e.clientY}});for(const n of ['pointerup','pointercancel'])$('grip').addEventListener(n,()=>{pull=null})
$('back').addEventListener('click',()=>panel.home());$('shut').addEventListener('click',()=>talk(false,'mouse','shut'))
$('talkto').addEventListener('click',()=>{wake();talk(!glass.open,'mouse','talkto')});$('broad').addEventListener('click',()=>{wake();nextCamera()});$('crisp')?.addEventListener('click',()=>{wake();setCrisp(!crisp)});$('rain')?.addEventListener('click',()=>{wake();setRain(!rainWant)});$('nextworld')?.addEventListener('click',()=>{if(training&&kinds){location.href='who.html?you='+kinds[me];return}if(!training&&door.inside&&!trip){wake();flyOut()}});nameCamera();showCrisp();showRain()
for(const n of ['pointermove','pointerdown'])addEventListener(n,e=>{if(e.pointerType==='mouse'||!mine||e.target?.closest?.('#util'))glass.stir()})
globalThis.visualViewport?.addEventListener('resize',()=>document.body.style.setProperty('--keys',max(0,Math.round(innerHeight-visualViewport.height-visualViewport.offsetTop))+'px')) // the keys of a phone lie over the page: the line you type stays above them
const mySide=()=>A().s.f[star].side===1
function paintMode(){ownHand.mode();$('mode').textContent=watching?`Watching ${who[me]}${training?touch&&!inHand?'. Switch: the next one':'. Tab: the next one':''}`:mine?`You are ${who[me]}${training?kinds&&touch&&!inHand?'. Switch: be the next one':'. Tab: be the next one':''}`:`${who[me]} plays itself. Touch to take over.`}
function wake(){shout.unlock();ears.start();paintSound()}
function mute(){if(!ears.awake){wake();return}ears.mute(ears.on);paintSound()}
function paintSound(){const on=ears.on;$('sound').textContent=on&&ears.awake?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',on&&ears.awake)}
$('sound').addEventListener('click',mute)
const tuner=makeRadioPage({ears,wake})
addEventListener('click',e=>{if(e.detail)e.target.closest?.('button')?.blur()})
const fine=n=>n>=1e4?Math.round(n/100)/10+' km/s':Math.round(n)+' m/s'
const pace_=makePacePage()
function paint(){two?.paint();{const f_=self(),o_=len(f_.v);pace_.paint({v:two?.on||A().s.climb?.legs?.[f_.i]?.on?0:o_+(A().s.climb?.way?.[f_.i]??0),light:two?.on?0:o_/C,hide:!!two?.on,gone:A().s.climb?.gone?.[f_.i]??0,full:A().s.climb?.full?.[f_.i]??0,took:A().s.climb?.took?.[f_.i]??0,round:2*Math.PI*worlds[here].R,time:performance.now()/1000})}
  const s=A().s;if(kinds)ownHand.paint(A().own?.(me)??null);for(const i of [0,1]){const f=i?rival():self(),n=f.armour.cells.reduce((k,c)=>k+(c>0),0)/shellSize;$('life'+i).style.transform=`scaleX(${max(0,(n-.34)/.66).toFixed(3)})`;$('life'+i).parentNode.setAttribute('aria-valuenow',Math.round(n*100));if($('name'+i).textContent!==who[f.i]){$('name'+i).textContent=who[f.i];if(kinds)$('life'+i).style.background=css_(looks[f.i].tint);$('life'+i).parentNode.setAttribute('aria-label',`${who[f.i]}'s armour`)}$('gas'+i).style.transform=`scaleX(${(f.charge/FULL).toFixed(3)})`}
  $('score').textContent=kinds&&training?tally(wins,A().s.f[star].side).join(' – '):mySide()?`${wins[1]} – ${wins[0]}`:`${wins[0]} – ${wins[1]}`;for(const b of document.querySelectorAll('[data-cost]')){const k=s.aloft&&b.dataset.cost==='hurl'?0:min(1,self().charge/price[b.dataset.cost]);b.style.setProperty('--full',k.toFixed(2));b.classList.toggle('ready',k>=1)}
  if(trip?.v){const w=trip.w,b=w/sqrt(C*C+w*w);$('where').textContent=`To ${worlds[trip.to].name}`;$('gauge').textContent=`${(b*100).toFixed(b>.9?1:0)}% of light · your clock ${trip.t.toFixed(0)} s · at home ${trip.home.toFixed(0)} s`}
  else{const own_=len(self().v),v=own_+(A().s.climb?.way?.[self().i]??0);$('where').textContent=worlds[here].name;$('gauge').textContent=`${fine(v)} · ${(own_/C*100).toFixed(0)}% of light`}
  const ef_=$('effort');if(ef_){const t_=currentTier(),w_=currentWreck(),fp_=currentFracture(),mc_=fCoh[me]??100,mf_=fForm[me]??0,narrow_=innerWidth<=900||innerHeight<=500,txt_=Plain.pill({form:mf_,ground:fp_,small:narrow_})||' ';if(txt_!==efLast){efLast=txt_;ef_.textContent=txt_;ef_.hidden=txt_===' ';ef_.dataset.fracture=String(fp_)}};const nw_=$('nextworld');if(nw_){const dis_=Boolean(training&&!kinds||trip||!door.inside);if(dis_&&document.activeElement===nw_)$('sky')?.focus?.();nw_.disabled=dis_}
  roams?.paint(s);if(time>captionOff)$('caption').classList.remove('on');if($('sound').dataset.was!==String(ears.awake)){$('sound').dataset.was=ears.awake;paintSound()}
}

// ------------------------------------------------------------- the clock
let last=0,painted=0,held_=false
const beat={avg:16,worst:0}
const liveSky=$('sky');if(liveSky)liveSky.fightPainted=-1
function frame(now){const seeT=seeAll?performance.now():0;
  requestAnimationFrame(frame);if(held_||document.hidden){last=now;return}
  const raw=(now-last)/1000;last=now;gone=max(0,min(.05,raw));if(!twoHomes?.active&&buildLine?.draw(gone))return;readPad();planetTurn.before(gone);if(timeroom.work()||raw<=0||padroom.held&&!ours.on)return // a page of the controller lies over the fight, and the fight stands still under it
  avenuePage?.recordFrame(raw*1000);one(min(.05,raw));if(liveSky)liveSky.fightPainted=now;beat.avg+=(raw*1000-beat.avg)*(1-exp(-3*raw))
  view.smooth?.step(raw);closer.step(raw);seeAll?.timed(seeT) // a device that falls behind gives up dots before it drops a frame, and gets them back once it keeps up
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!ours.on)P.keep();last=performance.now();ears.rest(document.hidden)})
// A phone can take the graphics card away. The fight waits, then the picture is built again where it was.
$('sky').addEventListener('webglcontextlost',e=>{e.preventDefault();held_=true;if(smooth)view.smooth?.end();$('err').textContent='The picture went dark. If it does not come back by itself, reload the page.';$('err').hidden=false})
$('sky').addEventListener('webglcontextrestored',()=>{view=makeView($('sky'),{phone});avenuePage?.attach(view);if(!training||kinds)view.flesh=makeFlesh(view.gl,people);if(smooth)smooth.restore(view,skinned(),cities,here);else cities.forEach(a=>view.work(a.s.grid,1e9));posts?.wear(view);closer.meet(view);rays.meet(view);cut=true;$('err').hidden=true;last=performance.now();held_=false})
const broadly=o=>{const k=document.body.classList.contains('alone')||!door.inside?1:glass.broad(o);return {tx:o.tx*k,ty:o.ty*k}} // Wide view
let breathed=0;const breath=dt=>{const on=A().s.phase==='slow'&&!filming&&!trip?.v;breathed=on?breathed+dt:0;return on&&!(breathed>.5&&A().wake?.()?.drops())}
function one(dt){if(twoHomes?.active){time+=dt;twoHomes.frame(dt);if(!twoHomes.active)picture(dt);return}
  if(thirty?.active){time+=dt;thirty.frame(dt);fieldSound.frame(dt,thirty,thirty.match?.port?.key??worlds[0].key);if(!thirty.active&&!visiting)picture(dt);return}if(visiting)return
  if(timeroom.work())return;planetTurn.after(dt);if(!ours.on)two?.before(dt,()=>advance(STEP*6));time+=dt;wind+=dt*timeroom.clock.pace;if(timeroom.still&&mine)touched=time;glass.step(dt,{far:!!trip?.v,hands:touch&&mine&&!inHand});door.step(dt);threshold();doorway.step(dt);hush.step(dt,breath(dt));giftShow.step(dt,!!A().own?.(me)?.out);present(quiet.step(dt),A().s);timeroom.speed(padroom.clock.goal,'practice');advance(ours.on?dt:timeroom.flow(dt*door.pace*hush.time*quiet.time*giftShow.time,dt));picture(dt);hangChat(dt);if(time-painted>.1){painted=time;paint()}seeAll?.tick(dt)}
// For the test rig: run the law ahead without drawing, then draw one picture.
// ------------------------------------------------------------- slower, stopped, back
// In here is only what this page has to set back itself, and its buttons. The rest is timeroom.mjs.
const veil_=$('backveil'),bar_=$('backbar'),lived_=P.step.bind(P),deals_=new Map
const spin_=(q,from,ms)=>{if(!calm)q?.animate?.([{transform:`rotate(${from}deg)`},{transform:`rotate(${from-360}deg)`}],{duration:ms,easing:'ease-out'})}
const let_=()=>{hand.stroke=hand.power=hand.act=null;hand.grab=0;draw=null}
const timeroom=makeTimeRoom(ours.sees({
  law:()=>A().s,rules:u=>lived_(spot(),u),counts:()=>door.inside&&!trip?.v,inside:()=>door.inside,between:()=>!!trip?.v,busy:()=>!!thirty?.active||!!padroom.page||!!padroom.checking||tuner.open,radio(){wake();tuner.toggle(true,'pad')},
  // Everybody else in it. Who sits at this screen with a controller of their own has a number; anybody else has none.
  others:()=>desk.seats().filter(q=>q.held).map((q,n)=>({seat:q.seat,w:/^pad \d+$/.test(desk.holderOf(q.seat)??'')?n+1:-1})),
  // What every step does beside the rules: the lights in the windows, and what the world has learned about somebody. Nothing is shown.
  rest(then){const s=A().s;towns[here].tick(s);s.dirty.clear();P.news(spot())},
  roots:()=>[P],skip(){const no=new Set;cities.forEach((a,k)=>{if(k!==here){no.add(a);no.add(a.s);no.add(P.worlds[k])}});if(air){no.add(air);no.add(air.s);no.add(P.worlds[cities.length])}return no},
  clock:()=>performance.now(),wind:()=>wind,wins:()=>wins,cells:()=>A().s.grid.cells.slice(),
  facts:()=>[fightExchanges,fightHeat,wreckDamage,wreckLaps,peakTier,lastCatchBonus,lastCatchBy,slamCount,lastSlam,slamFallbackTick,lastFracturePhase,slabSeq,slabDust,crashCount,lastCrash,camMode,camDirector,lastLaw,[...fEx],[...fHeat],[...fPeak],[...fAltPeak],[...fCarryKg],[...fCarryLatch],[...fCarryUntil],[...fSlamArmed],[...lastSlamTick],[...prevCatchKey],[...fCoh],[...fForm],[...fFocus],[...fFocusTick],[...fAtoms],slabPool.map(q=>({...q})),{...saberLog}],
  say(text,seconds){caption(text,seconds)},
  waits(on){if(!veil_)return;veil_.classList.toggle('on',on);if(on){ears.ring([659.26,523.25,392],.05,.07,.9);spin_($('backfive'),0,420);spin_(veil_.firstElementChild,40,520)}},
  // Stopped: a small bar for whoever has no controller, and in a few words what the buttons mean now.
  still({on,held,behind,length,speed}){
    const b=$('backfive');if(b){b.dataset.speed=speed<1?Math.round(speed*100)+'%':'';b.classList.toggle('on',on)}if(!bar_)return;bar_.hidden=!on;document.body.classList.toggle('stilled',on);if(!on)return
    const q=$('backslide'),box=/xbox|xinput|045e/i.test(inHand),[make,cross,top]=box?['View','A','Y']:['Create','✕','△'];q.max=length.toFixed(2);q.value=Math.max(0,length-behind).toFixed(2);$('backsays').textContent=behind<.005?'Now':behind.toFixed(2)+' s back'
    $('backspeed').textContent=speed===1?'Full speed':Math.round(speed*100)+'% speed'
    $('backhint').textContent=held?inHand?`It runs back. Right stick: you steer. ← →: one moment. ${cross}: stay here. ${top}: radio. Let go: play on.`:touch?'It runs back. Let go: play on from here.':'It runs back. ← →: stay here. Let go: play on.':inHand?`← →: one moment. ↑ ↓: speed. Right stick: look round. ${make}: play on.`:touch?'':'← →: one moment. ↑ ↓: speed. Backspace: play on.'
  },
  fresh:let_,
  // The fight stands at another moment. Now the picture, the sounds and the hands: whatever belongs to the time that is gone goes with it.
  // held: it only stands there and nobody plays yet, so the lens stays where you put it.
  land({held,facts,wins:won,undone,cells,events}){
    const s=A().s,far=puppets.some((p,i)=>s.f[i]&&prev[i]&&len(sub(s.f[i].x,prev[i]))>30);if(facts){const v=facts;[fightExchanges,fightHeat,wreckDamage,wreckLaps,peakTier,lastCatchBonus,lastCatchBy,slamCount,lastSlam,slamFallbackTick,lastFracturePhase,slabSeq,slabDust,crashCount,lastCrash,camMode,camDirector,lastLaw]=v;fEx.splice(0,fEx.length,...v[18]);fHeat.splice(0,fHeat.length,...v[19]);fPeak.splice(0,fPeak.length,...v[20]);fAltPeak.splice(0,fAltPeak.length,...v[21]);fCarryKg.splice(0,fCarryKg.length,...v[22]);fCarryLatch.splice(0,fCarryLatch.length,...v[23]);fCarryUntil.splice(0,fCarryUntil.length,...v[24]);fSlamArmed.splice(0,fSlamArmed.length,...v[25]);lastSlamTick.splice(0,lastSlamTick.length,...v[26]);prevCatchKey.splice(0,prevCatchKey.length,...v[27]);fCoh.splice(0,fCoh.length,...v[28]);fForm.splice(0,fForm.length,...v[29]);fFocus.splice(0,fFocus.length,...v[30]);fFocusTick.splice(0,fFocusTick.length,...v[31]);fAtoms.splice(0,fAtoms.length,...v[32]);slabPool=v[33].map(q=>({...q}));Object.assign(saberLog,v[34]);}
    wins.splice(0,wins.length,...won);acc=0;for(const q of [sparks,puffs,flashes,waves,lamps,bent,told,later,acts,...arcs])q.length=0
    rung.clear();quiet.clear();jumps.clear();crier.clear();orders.clear();caked.clear();for(const q of hots)q.clear();for(const p of puppets)p.cut?.();ears.drop?.()
    let_();kick=shake=0;scout=null;unknown=true;for(const f of s.f)prev[f.i]=f.x
    if(cells){const changed=new Set(unlike(cells,s.grid.cells));if(changed.size){rays.mark(s.grid,changed);view.mark(s.grid,changed);if(here===0)avenuePage?.dirty(s.grid)}}
    wind+=41;for(const q of events)view.feed(s.grid,q.list,wind-q.age) // the smoke that hung there then, and none that came after
    if(mine)touched=time;if(held&&!far)return
    if(!held){
      // Climbing away and it was called off, or the other way round: the climb goes back as well.
      if(trip){trip.t=max(0,trip.t-undone);if(!s.lift)trip=null}else if(s.lift)s.lift=false
      came=min(came,s.time)
      // Whoever has the hands now keeps them, and everybody else flies by themselves.
      s.minds.forEach((m,i)=>{if(i===me)s.minds[i]=mine?false:training||wits[here];else if(taken(i))s.minds[i]=false;else if(!m)s.minds[i]=training?true:i===0?wits[here]:foe});seated()
    }
    rebase(worlds[here].top,[0,0,0]);if(bare)ride.hold(bare);cut=true;oldEye=null
  }
}))
// Every step of the fight goes through here from now on, so that it is written down before it is lived.
P.step=(k,u)=>k===spot()?timeroom.step(u):lived_(k,u)
// Somebody asked the world to forget their path, or wrote a law, or took it back: nobody goes back to before that.
for(const n of ['forget','write','back']){const was=P[n];P[n]=(...a)=>{const r=was(...a);timeroom.forget();return r}}
// New powers come in from outside. They are written down like a press, and one that came in while the seconds that are gone went by comes in again.
for(const a of [...cities,air])if(a?.deal){deals_.set(a,a.deal.bind(a));a.deal=list=>{if(ours.on)return [];timeroom.word('cards',list);return []}}
if(folks)timeroom.join('people',{held:()=>folks.held()})
if(folks)folks.wall=makeTalkwall({gl:view.gl,town:towns[0],spot:cities[0].spot,folks,room:timeroom,girls,touch,calm,shared:()=>ours.on,rigs:()=>puppets,rain:()=>rainNow>0&&rainTarget()>0})
if(deals_.size)timeroom.join('cards',{hear:list=>deals_.get(A())?.(list)})
// ---- the keys and the fingers. Tapped: five seconds back. Held: the minute runs backwards, and let go it plays on from there. Whoever touches the bar meanwhile stays.
{let since=0,timer=0;const inFight=()=>door.inside&&document.activeElement!==lineBox,down=()=>{since=1;clearTimeout(timer);timer=setTimeout(()=>{if(since===1){since=2;if(timeroom.still)timeroom.go();else timeroom.stop(0,true)}},280)},stay=()=>{if(since===2&&timeroom.held)timeroom.stop(0,false)},up=()=>{clearTimeout(timer);const was=since;since=0;if(was===1){wake();timeroom.back()}else if(was===2&&timeroom.held)timeroom.go()}
addEventListener('keydown',e=>{if(e.code==='Backspace'&&!e.defaultPrevented&&inFight()){e.preventDefault();if(!e.repeat)down()}})
addEventListener('keyup',e=>{if(e.code==='Backspace'&&since)up()});addEventListener('blur',()=>{clearTimeout(timer);stay();since=0})
addEventListener('keydown',e=>{if(!timeroom.still||!inFight())return;const n={ArrowLeft:-1,ArrowRight:1,ArrowUp:2,ArrowDown:-2}[e.code];if(!n)return;e.preventDefault();e.stopImmediatePropagation();stay();if(Math.abs(n)===1)timeroom.moment(n);else if(!e.repeat)timeroom.gear(n/2)},true)
const b=$('backfive');b?.addEventListener('pointerdown',e=>{if(door.inside&&!(e.button>0)){try{b.setPointerCapture?.(e.pointerId)}catch{}down()}});b?.addEventListener('pointerup',()=>{if(since)up()});for(const n of ['pointercancel','pointerleave'])b?.addEventListener(n,()=>{clearTimeout(timer);stay();since=0})
b?.addEventListener('click',e=>{if(e.detail===0&&door.inside){wake();timeroom.back()}});b?.addEventListener('contextmenu',e=>e.preventDefault())
for(const [id,n] of [['momentback',-1],['momenton',1]])$(id)?.addEventListener('click',()=>{stay();timeroom.moment(n)})
$('backslide')?.addEventListener('pointerdown',stay);$('backslide')?.addEventListener('input',e=>timeroom.to(e.target.max-e.target.value));$('playon')?.addEventListener('click',()=>timeroom.go());$('backspeed')?.addEventListener('click',()=>timeroom.gear(timeroom.slow===.25?3:-1))}
globalThis.chimeraTime=timeroom
const planetTurn=globalThis.chimeraTurning=makeTurning({room:timeroom,fight:()=>A(),me:()=>me,say:caption,calm,busy:()=>!!two?.on,placed:i=>{prev[i]=A().s.f[i].x},button:()=>inHand?(/xbox|xinput|045e/i.test(inHand)?'Tap View':'Tap Create'):touch?'Tap the back arrow':'Backspace'})
ours.meet({get:$,mode:phone?'phone':'wide',cities,who,rays,view:()=>view,STEP,say:caption,wake,law:()=>A().s,here:()=>here,trip:()=>!!trip,inside:()=>door.inside,alone:()=>typeof apart_!=='undefined'&&(apart_()||gap()),still:()=>!!padroom.held||timeroom.still,stopped:()=>timeroom.still,keep,flyOut,advance,
  live(u){given=u;live_(u)},wit:b=>b?foe:wits[here],seats:()=>[me,...(!me&&desk.seats()[1].held?[1]:[])],path(){ours.on?P.sit(spot(),0):seated()},
  busy(on){timeroom.forget();outs=makeFlyOut({clock:()=>time});if(on)way.shut();else way.open('all')},fresh(){keep();acc=0},
  stand(k){trip=null;here=k;keylight.move(worlds[k].key)},
  // Your hands are on this body now. Less than nothing: you only look, and once it is settled, with a camera of your own.
  sit(b,settled){watching=b<0;if(b>=0)me=b;star=me;mine=false;hand.stroke=hand.power=hand.act=null;acts.length=0;if(settled&&reins.free!==watching)reins.ask('free');if(bare){eye.hold(bare);ride.hold(bare);look.jump()}if(watching)paintMode();else{mineNow();touched=-99}}})
globalThis.chimeraOurs=ours
// 12. The way to another computer in this house. It calls nobody before somebody opens the link of a host and presses Go in.
if(roaming&&!phone&&!ours.off&&ours.birth){const t=globalThis.chimeraTogether=makeTogether({ours,doc:document,bar:ours.row,wake,place:{get href(){return location.href},get hash(){return location.hash??''},clear(){history.replaceState(null,'',location.pathname+location.search)}}});addEventListener('hashchange',()=>t.read())}
seeAll=makeSee({law:()=>A().s,me:()=>me,own:()=>own,two:()=>typeof two==='undefined'?null:two,desk,room:()=>padroom,input:()=>stickNow,arms:()=>A().arms(),price:k=>price[k],
  time:()=>time,inside:()=>door.inside,mine:()=>mine,here:()=>here,trip:()=>!!trip,head:i=>onGlass(add(lerp(prev[i],A().s.f[i].x,acc/STEP),[0,1.5,0])),needs:seeNeeds})
globalThis.chimeraSee=seeAll
globalThis.chimeraMoves=(...more)=>{shout.moves.add(...more)}
globalThis.chimeraLook={options:reins.options,get reins(){return reins}}
if(typeof globalThis.dispatchEvent==='function')globalThis.dispatchEvent(new Event('chimera-look-ready'))
globalThis.chimera={flyOut,clear:(p,opts)=>thirty?.active?thirty.clear(p,opts):clearViewOf(p,{s:A().s,solid:(x,y,z)=>solidAt([x,y,z]),clouds:[...(view.airClouds?.(A().s.grid)??[]),...puffs.map(q=>({x:q.x,r:q.size,a:q.thick})),...trail.steam.puffs.map(q=>({x:q.x,r:q.size,a:.55}))]},opts),get folks(){return folks},get dragon(){return drake},get avenue(){return avenuePage?.avenue??null},get cityFlight(){return avenuePage},takeOver(i=me){if(!kinds||!training)return false;watching=false;if(i===me){mineNow();return true}return become(i)},handBack(){if(!kinds||!training)return false;setWatch(true);return true},get body(){return me},shout,see:seeAll,two,padroom,get gears(){return cogs},get crisp(){return crisp},setCrisp,get rain(){return rainMm()},setRain,get rainTarget(){return rainTarget()},get escalation(){return readEscalation()},get choreo(){return readChoreo()},get impact(){return readImpact()},get coherence(){return readCoherence()},nextWorld(){if(!training&&door.inside&&!trip){wake();flyOut();return true}return false},paths:P,bent,foe,way,desk,get scouting(){return !!scout},open(){door=makeDoor({open:true,calm});outside(false,true);threshold();arrived=true},press,chalk,get door(){return door},cities,get people(){return training?[]:puppets},get view(){return view},ears,beat,send:t=>send(t,true),leave,get here(){return here},get trip(){return trip},get arena(){return A()},get me(){return me},become,training,finish:()=>closer.finish(),closer,rays,get shot(){return shot},hold(v){held_=v;last=performance.now()},
  run(seconds,dt=1/60){if(thirty?.active)return thirty.run(seconds);if(twoHomes?.active)return twoHomes.run(seconds);for(let t=0;t<seconds;t+=dt){time+=dt;wind+=dt;advance(dt);age(dt);if(trip?.v){sail(1);base=trip.zero}bare=lookAt(dt);shot=laid(dt,self().x,rival().x)}},one,settle:()=>view.settle(cities[here].s.grid),look,pad:readPad,strike(s,p){mineNow();hand.stroke=s;hand.power=p}}
// Between the street and the roofs, and near each other: they fly far, and you came to see two people in a place.
const town=p=>p[1]>9&&p[1]<Y*CELL&&abs(p[0])<X*CELL/2&&abs(p[2])<Z*CELL/2,meet=()=>{const a=self().x,b=rival().x;return len(sub(a,b))<POSE&&town(a)&&town(b)}
const posed=()=>{if(!bare||!meet())return false;const {eye}=lens(bare),free=p=>{const d=sub(p,eye),l=hypot(...d);for(let k=.2;k<l-1.4;k+=.35)if(solidAt(add(eye,d,k/l)))return false;return true};return free(self().x)&&free(rival().x)}
// Before you come in the lens stands still, on the best view there is of the two of them (ring.mjs). It says whether both can be read from there.
const LOOK=6,place=()=>{const s=A().s,L=s.loose,h=self().x,r=rival().x,loose=[];for(let n=0;n<L.n;n++)loose.push([L.x[n*3],L.x[n*3+1],L.x[n*3+2],2]);for(const q of s.slabs)for(const b of q.blocks)loose.push([...add(q.at,b.o),2])
  const q={h,r,soon:inside(worlds[here].key,s.tick,1)?null:[self(),rival()].map(f=>add(f.x,f.v,.2)),loose,solid:solidAt,sun:unit(sub(heart.at,add(base,h))),aspect:shape(),under:covered($('stage'),[$('place'),$('pinbox')])};bare=ring(q);eye.hold(bare);return readable(shows(bare,q))}
if(roaming)pulls=makePull({calm,few:phone?.6:1,worlds,here:()=>here,me:()=>me,mine:()=>mine,say:caption,chime:(...a)=>ears.ring(...a),play:(e,s)=>ears.play(e,ear(),s.pace,whose(e.by)),key:()=>touch&&!inHand?'Guard':(inHand?padNames(inHand)?.guard:null)??'F',feel:(a,b)=>{kick=max(kick,a);shake=max(shake,b)},tug:k=>padroom.hear([{type:'well-pull',by:me,pull:1100*k}]),desk:()=>ears.desk,level:()=>ears.levelled?.effects??1,out:{spark,flash,any:any3,lamp:(...v)=>pen.lamp(...v)}});if(roaming)cogs=makeGears({calm,few:phone?.6:1,store:(()=>{try{return localStorage}catch{return null}})(),me:()=>me,say:caption,chime:(...a)=>ears.ring(...a),felt:()=>!!inHand});if(roaming)roams=makeFree({get:$,who,me:()=>me,rival:()=>who[rival().i],touch,calm,few:phone?.6:1,worlds,store:(()=>{try{return localStorage}catch{return null}})(),say:caption,cuts:cutsOn,stick:()=>stickNow,named:()=>inHand?padNames(inHand):null,chime:(...a)=>ears.ring(...a),play:(e,s)=>ears.play(e,ear(),s.pace,whose(e.by)),take:()=>{wake();mineNow()},out:{spark,puff,flash,ringPuffs,any:any3,tint,waves,feel:(a,b)=>{kick=max(kick,a);shake=max(shake,b)}}})
const start=d=>{liveStarted=false;
  if(Number.isInteger(d?.here)&&worlds[d.here]){here=d.here;foe.as(schools[here%schools.length][1]);base=worlds[here].top;keylight.move(worlds[here].key);keep()}
  if(typeof d?.line==='string')lineBox.value=d.line
  // They were already fighting when you came. The first picture is the first moment you can read the two of them in, in the town, near each other and with nothing in the way.
  // Come back inside, and the lens has to have come to rest too, or it would glide past every lit window in the street while nothing else moves.
  const rest=()=>{for(let i=0,was=null;i<400;i++){const at=lens(bare=lookAt(1/60)).eye;if(was&&len(sub(at,was))<.002)break;was=at}return posed()}
  // The words and the pin are put where they will be first, because nobody may stand behind those either.
  $('pinsay').textContent='Hold the pin';$('skip').hidden=false;outside(!d?.inside);let seat=false
  for(let t=0;!visiting&&t<(roams?.7:9)&&!seat;t+=1/60){time+=1/60;wind+=1/60;advance(1/60);age(1/60);if(t>(roams?-1:1.4))bare=lookAt(1/60);if(t>=2.4)seat=d?.inside?posed()&&rest():A().s.tick%LOOK===0&&meet()&&place()}time=0;kick=shake=0;fightExchanges=0;fightHeat=0;wreckDamage=0;wreckLaps=0;peakTier=0;fEx[0]=fEx[1]=0;fHeat[0]=fHeat[1]=0;fPeak[0]=fPeak[1]=0;fAltPeak[0]=fAltPeak[1]=0;fCarryKg[0]=fCarryKg[1]=400;fCarryLatch[0]=fCarryLatch[1]=400;fCarryUntil[0]=fCarryUntil[1]=0;fSlamArmed[0]=fSlamArmed[1]=true;lastSlamTick[0]=lastSlamTick[1]=-1;prevCatchKey[0]=prevCatchKey[1]=-1;lastCatchBonus=0;lastCatchBy=-1;lastCatchCap=-9;slamCount=0;lastSlam=null;lastSlamCap=-9;slamFallbackTick=0;lastFracturePhase=0;lastFractureCap=-9;slabPool=[];slabSeq=1;slabDust=0;crashCount=0;lastCrash=null;camMode=0;camDirector='show';lastCrashCap=-9;lastCohCap=-9;fCoh[0]=fCoh[1]=100;fForm[0]=fForm[1]=0;fFocus[0]=fFocus[1]=0;fFocusTick[0]=fFocusTick[1]=0;fAtoms[0]=fAtoms[1]=12;efLast='';lastSaberCap=-9;saberLog.out=saberLog.taken=saberLog.back=saberLog.handOff=saberLog.handBack=0;liveStarted=true;for(const f of A().s.f)prev[f.i]=[...f.x] // a blow from before you came does not move the lens, and they are drawn where the law has them, not a step behind
  if(!d?.inside){if(!seat)place();waits=true}for(const a of arcs)a.length=0;if(d?.inside)chimera.open()
  if(chosen_&&!d?.inside)door.skip() // whoever has chosen has come in already
  const tall=matchMedia('(min-height:520px)');tall.addEventListener('change',()=>{if(!tall.matches&&document.activeElement!==lineBox&&glass.open)talk(false)})
  if(roams){mineNow();touched=-99}paintMode();talk(false);if(HEADS){const st=el('style',null,'body.watched>*:not(#stage),body.watched #stage>*:not(#sky):not(#top):not(#faint):not(#err),body.watched #top :is(.bar,#mid){visibility:hidden!important;opacity:0!important;pointer-events:none!important}');document.head?.append(st);showChat(false);document.body.classList.add('watched')}if($('door').matches(':active'))press(true) // a finger that came before the game still counts
  if(avenuePage?.autoStart)chimera.open()
  requestAnimationFrame(t=>{last=t;frame(t+1);if(avenuePage?.autoStart)avenuePage.start()});closer.meet(view)
}
// The Games lend the same hands, for whoever you are among the thirty (games/HOOKS in the lane says what each line is for).
function inGames(fn){
  const before=[me,star,shot]
  try{loaned={arena:thirty.arena,player:thirty.seat};me=star=Math.max(0,thirty.seat);shot={...shot,yaw:thirty.yaw};return fn()}
  finally{[me,star,shot]=before;loaned=null}
}
if(roaming&&!HEADS)globalThis.chimera.thirty=thirty=makeGames({phone,calm,touch,airDesk:()=>ears.desk,airLevel:()=>ears.levelled?.effects??1,route:worlds.slice(0,3),districts:towns,town:towns[0],place:worlds[0].seed,view:()=>view,aspect:shape,rain:rainMm,own:()=>who[me],
  available:(invite=false)=>!trip&&!ours.on&&!glass.open&&!padroom.held&&!padroom.checking&&guests.length<2&&!two?.on&&(invite||A().s.climb?.mood!=='fight')&&!timeroom.still&&!timeroom.busy,
  input:()=>({keys,pad,stick:stickNow,inHand,cross:pads.live?.b?.slice(12,16)}),look:()=>look,fingers:dt=>{heard(look.tick(dt));showHands()},hands:first=>inGames(()=>hands(first)),
  // The same camera, the same lock and the same settings as in the town: only the bodies round you are others.
  eye:(dt,{at,solid})=>inGames(()=>{const f=self(),q=reins.step(dt,{look,keys,pad,rise:hand.rise,boost:hand.boost,stick:stickNow,inside:true,mine:true,trip:false,way:null,hero:{x:at(f.i),v:f.v,face:f.face},thrown:f.down>0||f.heldBy.length>0,busy:!!f.hold||f.out,foes:others(o=>at(o.i)),target:rival().i,holds:f.hold?.to??-1,round:0,solid:p=>solid(...p),low:f.sea&&at(f.i)[1]<1?-46.5:0,aspect:shape(),shot:null,idle:0,room:0,size:sizeOf(f)});return q&&{...lens(q),fov:opening(q.wide,shape()).fov,yaw:q.yaw,lock:reins.lock,on:reins.who.on,detached:!!reins.free}}),
  stand:(yaw,tilt=REST_TILT)=>{const q=reins.state;reins.moved();reins.stand(yaw,tilt);return q?[q.yaw,q.tilt]:null},
  start:()=>{wake();acts.length=0},city:(a,lag,space)=>{seen.length=0;drawCity(a,lag,space??(()=>1));return seen},
  release:home=>{hand.stroke=hand.power=hand.act=hand.held=null;hand.grab=0;hand.own=false;held0=false;wish_.step({free:false,time})
    if(home){cut=true;oldEye=null;look.jump();keys.clear();hand.guard=hand.call=hand.gather=hand.boost=false;hand.rise=0}},
  sound:fieldSound.effect})
const buildLine=thirty&&makeLine({
  sky:()=>twoHomes?.sky??1,
  passage:opts=>!twoHomes?.active&&thirty?.seat<0&&!thirty?.queued&&twoHomes?.enter(opts),
  arena:()=>thirty,getScene:()=>({view,base:worlds[0].top,grid:cities[0].s.grid}),
  calm,phone,room:null,
  pause(on){
    keys.clear();hand.guard=hand.boost=hand.gather=hand.bear=hand.call=hand.pull=hand.push=false
    hand.held=hand.act=hand.stroke=hand.power=null;hand.rise=hand.grab=0
    draw=null;look.clear();turning=false;pinned=null;press(false);acts.length=0
    oldEye=null;cut=true;last=performance.now()
    if(on||!document.hidden)ears.rest(on)
  }
})
if(roaming&&!HEADS)globalThis.chimera.twoHomes=twoHomes=makeTwoHomes({phone,calm,touch,view:()=>view,aspect:shape,time:()=>time,ears,wake,
  available:(invite=false)=>!trip&&!ours.on&&!glass.open&&!padroom.held&&!padroom.checking&&guests.length<2&&!two?.on&&(invite||A().s.climb?.mood!=='fight')&&!timeroom.still&&!timeroom.busy&&!thirty?.active,
  input:()=>({keys,pad,hand,stick:stickNow,inHand,cross:pads.live?.b?.slice(12,16)}),look:()=>look,fingers:dt=>{heard(look.tick(dt));showHands()},
  start:()=>{wake();mineNow();acts.length=0},
  release:home=>{hand.stroke=hand.power=hand.act=hand.held=null;hand.grab=0;if(home){cut=true;oldEye=null;look.jump();keys.clear();hand.guard=hand.call=hand.gather=hand.boost=false;hand.rise=0}}})

start(roaming?{inside:true}:{}) // the open world has no door to hold: you are standing in it
