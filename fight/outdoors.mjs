// Out of doors: where the daylight and the air meet the live picture. The view asks it for a gain, a light and the space between things.
//
// Rule: it owns no law. The light is daylight.mjs, the air is air.mjs, the city is the fight's own grid.
// It decides when each is worked out, and what stands in until it is ready.
//   first    dawn.mjs works out a city on its own thread and sends it
//   later    a block breaks, and only what it touched is asked again, a slice of a picture's time at once
//   no thread allowed here    the same work on this one, in the same slices
// One city's light is on the graphics card at a time: some 11 MB.
import {makeDaylight,make as makeCard,makeCamera,skyFor,skyOf,STEPS} from './daylight.mjs'
import {expose,bright} from './daylight.camera.mjs'
import {makeAir} from './air.mjs'
import {matterWay} from './clearview.law.mjs'
import {growPass} from './air/pass.mjs'
import {whole} from './little.mjs'
import {softFor} from './soft-wall.mjs'
import {wearsCity,CLEAR} from './games/harbor/city-wear.mjs'
import {look} from './view.mjs'
import {worlds,heart} from './voyage.mjs'
import {sunForWorld} from './world-hours/law.mjs'
import {sameLight,waitingLight,underGlass} from './join-field/light.mjs'
const {min,max,exp,log,hypot}=Math
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],step3=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)},clock=()=>performance.now()
export const NEAR=[260,1400] // metres from the city's middle: inside, the camera meters by its own lines through the streets, and outside by the sky alone
export const UNIT=9 // daylight's two pictures sit on this unit and the next, past everything the view and the paint use
const DISC=.008 // how wide the sun is, from its middle to its rim: 1.7 times the real one. At five times, as the law has it by itself, a tower's shadow frays six metres wide and the one look a pixel may take shows as stipple
const ROUNDS=5 // how often each face of the city looks around: 13 s of a thread's time instead of 43, for light that is off by 17 in a hundred on one face and far less across a wall
const HAND=48 // blocks told to the light in one go

// ---------------------------------------------------------------- cities. Kept by grid, so a lost graphics card loses no light.
const cities=new WeakMap(),asked=new Map();let thread=null,barred=false,count=0
const of=(grid,world)=>{let c=cities.get(grid);if(!c){const w=worlds[world],sun=sunForWorld(w,grid?.town??w.key);cities.set(grid,c={grid,w,sun,home:sun,sky:skyFor(w,sun,3),day:null,cam:null,air:null,shade:null,sent:null,done:false,out:false,idle:false,queue:new Set(),rows:null,wait:[]})}return c}
const wake=c=>{for(const f of c.wait.splice(0))f()}
const bar=()=>{barred=true;try{thread?.terminate()}catch{}thread=null;for(const c of asked.values()){c.out=false;wake(c)}asked.clear()} // this page may not start a thread, or it died: everything is worked out here instead
function send(c){
  if(c.out||c.sent||c.day||barred||underGlass(c.grid))return;if(typeof Worker==='undefined'){barred=true;return}
  try{
    if(!thread){thread=new Worker(new URL('./dawn.mjs',import.meta.url),{type:'module'});thread.onerror=bar;thread.onmessage=({data:m})=>{const c=asked.get(m.id);if(!c)return;c.sent=m.day;c.shade=m.shade??c.shade;c.idle=false;if(m.done){c.done=true;c.out=false;asked.delete(m.id)}wake(c)}}
    const {X,Y,Z,cells}=c.grid,id=++count;thread.postMessage({id,X,Y,Z,cells,district:!!c.grid.district,cell:c.grid.cell,sky:c.sky,sun:c.sun,look:{...look},rounds:ROUNDS,disc:DISC});asked.set(id,c);c.out=true
  }catch{bar()}
}
// What is known so far becomes the light in use. False while there is nothing yet.
function take(c,step){
  if(c.sent){const gain=c.cam?.gain;c.day=makeDaylight(c.grid,{sky:c.sky,rounds:ROUNDS,disc:DISC,from:c.sent});c.sent=null;c.cam=makeCamera(c.day,gain);for(const i of c.day.missed())c.queue.add(i)}
  else if(!c.day){send(c);if(c.out)return false;c.day=makeDaylight(c.grid,{sky:c.sky,rounds:ROUNDS,disc:DISC});c.cam=makeCamera(c.day)}
  if(!c.air){const s=c.sky;c.air=makeAir({seed:c.w.seed,step,grid:c.grid,round:c.w.R,ready:c.shade,light:{sun:s.sun,sunColor:s.sunColor,zenith:s.zenith,toward:s.toward,away:s.away,ground:s.ground}});c.shade=null}
  return true
}
// Every camera has its own eye for the light. What one of them sees never changes how bright another one's picture is.
function eyeOf(c,k){const all=c.eyes??=new Map(),e=all.get(k);if(!e){const n={day:c.day,cam:k?makeCamera(c.day):c.cam,turn:0,last:null,at:null,f:null};all.set(k,n);return n}if(e.day!==c.day||!k&&e.cam!==c.cam){e.cam=k?makeCamera(c.day,e.cam.gain):c.cam;e.day=c.day}return e}
// A camera that only redraws keeps its eye. A new place, a new direction or a long rest is a real cut.
const FAR=14,ASIDE=.8,REST=1
const moved=(e,eye,f,time)=>!e.at||time-e.last>REST||time<e.last||hypot(eye[0]-e.at[0],eye[1]-e.at[1],eye[2]-e.at[2])>FAR||f[0]*e.f[0]+f[1]*e.f[1]+f[2]*e.f[2]<ASIDE*hypot(...f)*hypot(...e.f)
function told(c,n){ // the next blocks that changed
  const some=[];for(const i of c.queue){some.push(i);c.queue.delete(i);if(some.length>=n)break}
  c.day.touch(some);const r=c.air.touch(some);if(r.asked)c.rows=c.rows?[min(c.rows[0],r.rows[0]),max(c.rows[1],r.rows[1])]:r.rows
}
function work(c,ms){if(c.idle)return;const end=clock()+ms;while(c.queue.size){told(c,HAND);if(clock()>=end)return}do if(c.day.work(300)<=0){c.idle=true;return}while(clock()<end)}

export const dawn=(grid,world)=>send(of(grid,world)) // start on a city before anybody looks at it
export function forget(grid){const c=cities.get(grid);if(!c)return;for(const [id,q] of asked)if(q===c)asked.delete(id);cities.delete(grid)} // another town stands on it: its light starts from nothing
export function touch(grid,dirty){const c=cities.get(grid);if(c?.day){for(const i of dirty)c.queue.add(i);c.idle=false}} // no light yet: whoever makes it sees what is missing
export function feed(grid,events,now){cities.get(grid)?.air?.feed(events,now)}
export function airClouds(grid){return cities.get(grid)?.lastClouds??[]}
export async function settle(grid,step){const c=cities.get(grid);if(!c)return;while(c.out&&!c.done)await new Promise(f=>c.wait.push(f));take(c,step);while(c.queue.size)told(c,4096);while(c.day.work(1e6)>0);c.idle=true}

// ---------------------------------------------------------------- one picture's worth. One of these for each graphics context.
// Made a little at a time, like the view: `busy` asks whether the card is still building a programme, and then this yields `pending`.
// A card that keeps bright light in half a float only (no EXT_color_buffer_float), or that cannot build the air's programmes, gets the daylight and goes without the air.
export const makeOutdoors=(...a)=>whole(growOutdoors(...a))
export function* growOutdoors(gl,{phone=false,busy=()=>false}={}){
  const step=phone?0:1,STEP=STEPS[phone?'phone':'wide'],glassy={...STEPS.phone,dull:9},slice=phone?1:2 // the city upside down in the water is seen small and through waves, so it has no mirrors of its own
  let pass=null;if(gl.getExtension('EXT_color_buffer_float')){const job=growPass(gl,{step,mirror:true,busy});for(;;){let o;try{o=job.next()}catch(e){if(gl.isContextLost?.())throw e;console.error('The picture goes without its air:',e.message);break}if(o.done){pass=o.value;break}yield o.value===true?'pending':'air'}}
  const nowhere=skyOf({sun:[0,1,0],sunColor:[1,1,1],zenith:[.1,.1,.1],toward:[.1,.1,.1],away:[.1,.1,.1],ground:[.1,.1,.1]})
  yield 'daylight';const open=makeDaylight({X:1,Y:1,Z:1,cells:new Uint8Array(1)},{sky:nowhere}),plain=makeCard(gl,open) // light with nothing in its way, for people between worlds and for a city whose light is on its way
  let card=null,cardOf=null,c=null,gain=1,soft_=false,clear_=1,out=null,mapOf=null,plainKey=''
  const near=()=>!!c?.day,lit=grid=>{const c=cities.get(grid);return !!c&&(!!(c.day||c.sent)||barred)} // is there light for this city, now or as soon as it is asked for
  return {
    step,get ready(){return near()},get sunAt(){return near()?c.sun.join():''},get sunLow(){return near()&&c.sun[1]<=0}, // where the star stands, and whether it is under the edge of the world
get airy(){return !!pass&&near()}, // airy: the space between things can be drawn
    // Everything that has to be known before the first wall is drawn. Gives the camera's gain.
    begin({grid,world,show,apart,eye,f,r,fov,aspect,folk,cut,time,sky,from=null,viewer=0}){soft_=softFor(viewer);clear_=wearsCity(grid)?CLEAR:1
      c=show?of(grid,world):null
      if(c&&!c.day&&!c.sent&&!c.out){send(c);if(underGlass(grid)||barred&&waitingLight(c,ROUNDS,DISC))c=null}
      if(c&&!(c.sent&&sameLight(grid)?c.day:take(c,step)))c=null
      const home=c?sunForWorld(c.w,c.grid?.town??c.w.key):null;if(c)c.home=home;const at=from??home;if(c&&at.some((v,k)=>v!==c.sun[k])){c.sun=[...at];c.sky=skyFor(c.w,c.sun,3);c.day.aim(c.sky);c.idle=false} // the same city at another hour, for a still
      const s=skyOf({...sky,ground:sky.ground.map(v=>max(0,v))}),wild=min(.8,expose({mid:.15*bright(s.toward)+.55*bright(s.away)+.3*bright(s.zenith)+.04,high:bright(s.toward),folk:[]}))
      if(!c||apart){const pk=[...s.sun,...s.sunColor,...s.zenith,...s.toward,...s.away,...s.ground].map(v=>v.toFixed(3)).join(',');if(pk!==plainKey){plainKey=pk;open.aim(s.up?s:{...s,up:s.sunColor.some(v=>v>0)});open.work(1e4);plain.refresh()}}
      if(!c)return gain=wild
      if(!viewer||c.workTime!==time){c.workTime=time;work(c,slice)}
      const day=c.day,people=apart?[]:folk.slice(0,8),far=hypot(...eye.map((v,k)=>v-(k===1?60:0))),away=step3(...NEAR,far)
      if(cardOf!==day){card?.drop();card=makeCard(gl,day);cardOf=day}
      day.bodies(people.map(x=>{const k=x.size??1;return {a:[x[0],x[1]-1.6*k,x[2]],b:[x[0],x[1]+1.2*k,x[2]],r:.62*k}}));for(let i=0;i<min(3,people.length);i++)day.stand(i,people[i],time);card.refresh()
      if(apart&&!f&&away===1)return gain=wild // A sky-only daylight pass has no camera direction to remember.
      const e=eyeOf(c,viewer),new_=viewer?moved(e,eye,f,time):cut,past=e.last===null?0:min(.25,max(0,time-e.last));e.last=time;e.at=[...eye];e.f=[...f];e.wait=(e.wait??0)+past
      if(away<1&&(new_||!e.cam.gain||e.turn++%3===0)){e.cam.look({eye,f,r,fov:min(2.9,max(.06,fov)),wide:min(9.9,max(.11,aspect)),folk:people,cut:new_},new_?0:e.wait);e.wait=0}
      return gain=away<1?exp(log(e.cam.gain)*(1-away)+log(wild)*away):wild
    },
    bind(program,{apart=false,flip=false}={}){(near()&&!apart?card:plain).bind(program,{step:flip?glassy:STEP,unit:UNIT,gain,soft:soft_})},
    // For another picture of the same place (../matter/weave.mjs): the light, the camera's gain and the two pictures the light is kept in. So a wall is lit once, and by one law. Null until there is light.
    lit,get light(){return near()?{gain,uniforms:card.uniforms({step:STEP}),city:card.textures.uDaylightCity.texture,kept:card.textures.uDaylightKept.texture}:null},
    // The space between things, over the finished picture. Gives the picture to go on with.
    breathe({tide=null,ridge=null,T,W,H,near:N,cam,eye,pix,city,light,field=false,rain=0,moving=[0,0,0],now,mid,folk=[]}){
      if(!pass||!near())return T.flat
      c.air.relight({...light,sun:c.sun});const shade=c.air.shade(),thin=folk?.length?matterWay(eye,folk):null,world=c.air.frame({now,eye,moving,rain,pix,mid,thin});world.clear=clear_;c.lastClouds=world.clouds;if(mapOf!==shade)pass.sunMap(shade);else if(c.rows)pass.sunMap(shade,c.rows);mapOf=shade;c.rows=null
      if(out?.w!==W||out.h!==H){if(out){gl.deleteTexture(out.t);gl.deleteFramebuffer(out.f)}const t=gl.createTexture(),f=gl.createFramebuffer();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,W,H,0,gl.RGBA,gl.HALF_FLOAT,null);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);out={t,f,w:W,h:H}}
      pass.draw({tide,ridge,world,cam,near:N,color:T.flat,depth:T.deep,city,field,glass:gain,w:W,h:H,into:out.f});return out.t
    }
  }
}
