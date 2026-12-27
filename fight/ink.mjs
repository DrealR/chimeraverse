// Drawn dust, smoke, water, fire, sparks, shock rings, impact frames and speed lines.
// The fight says what happened and how much energy it held. A few flat drawings, held on the pose clock, say it out loud.
//
// Rule: every size, height, speed and count below comes from one named law and the energy of one event.
// Mass: lobes, tongues, drops, dry brush and a wobbling line, laid where the eye already is.
import {MASS,BITE,STEP} from './arena.mjs'
import {materialOf} from './law.mjs'
import {C,AIR} from './clash.mjs'
import {CELL} from './city.mjs'
import {dice} from './build.mjs'
const {PI,sqrt,cbrt,min,max,floor,sin,cos,hypot,exp,abs,round}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:[0,1,0]},clamp=(v,a,b)=>min(b,max(a,v)),mix=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t),frac=x=>x-floor(x)

const FALL=9.8*1.7        // everything loose in the arena falls this fast, so drawn water does too
const RHO=1.2,WATER=1000  // kg in a cubic metre of air and of water
const pane=mat=>materialOf(mat).density*CELL*CELL*.02 // a city block is a thin box, as in the arena
const moving=(m,v)=>{const u=min(.999,v/C);return m*C*C*(1/sqrt(1-u*u)-1)} // the energy of motion, by the fight's own speed of light

// -------------------------------------------------------- joules into metres
const CRACK=2600 // pascals: about where a blast begins to crack a window
export const laws=Object.freeze({
  FALL,
  // Energy spread evenly through a ball is a pressure. This is the ball in which windows crack.
  crack:E=>cbrt(E/(4/3*PI*CRACK)),
  // Sedov and Taylor: a young blast grows as the two fifths of its age. Once that is slower than sound, sound carries it.
  front(E,t){if(!(E>0&&t>0))return 0;const k=Math.pow((E/RHO),.2),meet=Math.pow((.4*k/AIR),(5/3));return t<meet?k*Math.pow(t,.4):k*Math.pow(meet,.4)+AIR*(t-meet)},
  // The same growth for the slow, dusty share of the blow: four thousandths of it goes into rolling air.
  billow:(E,t)=>t>0?Math.pow((.004*E/RHO),.2)*Math.pow(t,.4):0,
  // Hoult: heavy dust on the ground runs out at 1.19 times the root of its weight and depth, so its reach grows with the root of its age. A tenth of the fall grinds stone, at Bond's 47 kilojoules a kilogram.
  surge:(E,t)=>E>0&&t>0?Math.pow((4*Math.pow(1.19,2)*FALL*(.1*E/47e3)/(RHO*PI)),.25)*sqrt(t):0,
  // Morton, Taylor and Turner: a hot puff climbs with the root of its age and widens by a quarter of its climb.
  plume(E,t){const lift=9.80665*E/(RHO*1005*293),rise=t>0?2.4*Math.pow(lift,.25)*sqrt(t):0;return {rise,wide:rise/4}},
  // Heskestad: flame height in metres from the heat it gives in kilowatts and the width of the fire.
  flame:(kW,wide)=>max(0,.235*Math.pow(kW,.4)-1.02*wide),
  // Fuel gone up in one breath makes a ball 5.8 metres wide for each cube root of a kilogram. A kilogram holds 46 megajoules.
  fireball:E=>E>0?5.8*cbrt(E/46e6):0,
  // A pool fire breathes this many times a second. Wide fires are slow.
  beat:wide=>1.5/sqrt(wide),
  // Half of the blow digs a bowl in the water, and lifting that water out is what stops it.
  bowl:E=>Math.pow((4*.5*E/(PI*WATER*FALL)),.25),
  // Cauchy and Poisson: where the crests stand on deep water, a time after the bowl fell in. Only waves about as long as the bowl was wide exist.
  crests(R,t){const out=[];if(!(R>0&&t>0))return out;for(let n=1;n<=6;n++){const r=FALL*t*t/(8*PI*n),long=r/n;if(long>=.7*R&&long<=5*R)out.push({n,r,long})}return out}
})

// The energy of one event, from its own numbers. What the arena does not price is mass, speed and height.
const own=(e,k,top)=>{const v=Object.hasOwn(e,k)?e[k]:NaN;return typeof v==='number'&&v>=0&&v<=top?v:NaN}
const fast=e=>own(e,'speed',1e5),many=e=>own(e,'blocks',1e6),weigh=e=>pane(own(e,'mat',7))
const stated=new Set(['hit','clash','spring','soak','burn','mirror','win','collapse','beam','well','hurl','step','bump','fling','tear']) // these say their own joules
const priced={
  splash:(e,mass)=>moving(mass,fast(e)),crash:(e,mass)=>moving(mass,fast(e)),break:e=>moving(weigh(e),fast(e)),land:e=>moving(weigh(e),fast(e)),
  crumble:e=>many(e)*moving(weigh(e),fast(e)),slam:e=>many(e)*moving(weigh(e),fast(e)),fall:e=>many(e)*weigh(e)*FALL*CELL,groan:e=>many(e)*weigh(e)*FALL*CELL,topple:e=>many(e)*weigh(e)*FALL*own(e,'tall',1e4)/2,
  pelt:e=>moving(weigh(e),90),sonic:()=>9e4,arrive:()=>5e6 // a pelt is a block above 90 m/s, a boom carries 90 kJ and a step costs 5 MJ: the arena's own numbers
}
export function energyOf(e,mass=MASS){
  if(e===null||typeof e!=='object')return 0
  const E=stated.has(e.type)?own(e,'energy',1e12):Object.hasOwn(priced,e.type)?priced[e.type](e,mass):0
  return E>0&&E<=1e12?E:0
}

// -------------------------------------------------------- the pose clock
// 24, 12 and 8 drawings a second are exactly 5, 10 and 15 steps of the fight. A quick thing gets more drawings than a slow one.
const clock={impact:[[1e9,5]],ring:[[1e9,5]],spark:[[1e9,5]],water:[[30,5],[1e9,10]],fire:[[1e9,10]],dust:[[10,5],[40,10],[1e9,15]],smoke:[[40,10],[1e9,15]]}
export function poseOf(kind,age){let from=0;for(const [to,hold] of clock[kind]){if(age<to)return from+floor((age-from)/hold)*hold;from=to}return from}

// -------------------------------------------------------- colours
// Aster is teal and gold, Oro crimson and ember, a well is violet, and nobody's is bone. Hot tones give light, the rest are lit by the sky.
const hot=[[.30,1.65,1.75],[2.4,.50,.16],[1.5,.55,2.6],[1.9,1.75,1.45]],second=[[2.3,1.45,.40],[2.6,1.05,.26],[2.2,1.3,2.9],[2.4,2.0,1.4]],deep=[[.010,.050,.066],[.070,.012,.016],[.036,.014,.070],[.030,.030,.040]],white=[3.4,3.1,2.6],INK=[.030,.026,.036]
const earth=[[.60,.60,.60],[.66,.80,.84],[.56,.36,.24],[.86,.76,.58],[.62,.45,.28],[.50,.55,.62],[.70,.62,.52],[.76,.88,.98]],SOOT=[.27,.245,.27],MIST=[.90,.95,1.0],AQUA=[.13,.38,.46],DEEP=[.20,.55,.70],FOAM=[.93,1.0,1.02],SEA=[.030,.105,.15]
// The light the drawings stand in, from the renderer's own sun, sky and light meter: one lit tone, one shaded tone and the strength of a lamp.
export function lightOf(L){
  const ok=L&&['sun','color','zenith','horizon'].every(k=>Array.isArray(L[k])&&L[k].length===3&&L[k].every(Number.isFinite))&&L.gain>0&&L.gain<1e3
  if(!ok)return {dir:unit([.4,.8,.3]),lit:[1,.97,.9],shade:[.34,.38,.48],emit:1}
  const raw=L.color.map((c,k)=>c*.30+L.zenith[k]*.8+L.horizon[k]*.25),grey=raw[0]*.25+raw[1]*.65+raw[2]*.1,lit=raw.map(x=>x+(grey-x)*.35),bright=(lit[0]*.25+lit[1]*.65+lit[2]*.1)*L.gain,k=clamp(bright,.30,.95)/max(bright,1e-6),l=lit.map(x=>x*k),y=l[0]*.25+l[1]*.65+l[2]*.1
  return {dir:unit(L.sun),lit:l,shade:[.30,.34,.44].map((x,i)=>x*(y*.7+l[i]*.3)),emit:min(1.3,Math.pow((.28/L.gain),.85))}
}

// -------------------------------------------------------- what each event asks for
const HEARD=5 // pascals: a ring is drawn while the wave is still this loud
const heard=E=>cbrt(E/(4/3*PI*HEARD))
const blow=(e,E,h,more=[])=>[['impact',E,h],['ring',E*.035,h],['spark',E,h],...more] // the arena gives the same .035 of a blow to the air
const plan={
  hit:(e,E,by)=>blow(e,E,by),clash:(e,E)=>blow(e,E,3),spring:(e,E,by,to)=>blow(e,E,to),soak:(e,E,by)=>[['ring',E*.035,by],['spark',E*.25,by]],
  burn:(e,E,by)=>blow(e,E,by,[['fire',E,by],['smoke',E,by]]),mirror:(e,E,by)=>blow(e,E,by),win:(e,E,by)=>blow(e,E,by,[['fire',E,by],['smoke',E,by]]),collapse:(e,E)=>blow(e,E,2,[['dust',E,2]]),
  beam:(e,E,by)=>[['ring',E*.03,by],['spark',E*.2,by]],hurl:(e,E,by)=>[['ring',E*.03,by]],step:(e,E,by)=>[['ring',E*.035,by],['spark',E*.2,by]],arrive:(e,E,by)=>[['ring',E*.035,by],['spark',E*.2,by]],
  crash:(e,E)=>[['ring',E*.035,3],['spark',E,3],['dust',E,3]],pelt:(e,E)=>[['spark',E,3]],break:(e,E)=>[['dust',E,3],['shard',E,3]],
  crumble:(e,E)=>[['dust',E,3]],land:(e,E)=>[['dust',E,3]],fall:(e,E)=>[['dust',E,3]],groan:(e,E)=>[['dust',E,3]],topple:(e,E)=>[['dust',E*.1,3],['dust',E*.9,3,'skirt']],sonic:(e,E)=>[['dust',E,3,'halo']],
  splash:(e,E,by)=>[['water',E,by]],
  bump:(e,E)=>blow(e,E,3),fling:(e,E,by)=>[['ring',E*.03,by]],tear:(e,E)=>[['dust',E,3],['shard',E,3]],slam:(e,E)=>[['ring',E*.035,3],['spark',E,3],['dust',E,3]]
}
const order=['dust','smoke','water','ring','fire','spark','impact'] // from one place, the light stands in front of the cloud it throws
const quiet=new Set(['swing','rush','throw','guard','miss','mend','ready','well','round','grab','reach','slip','strain','drive','out']) // a hand that closes, and a body driven through a wall whose breaking is already drawn
export const slots=phone=>phone?{impact:1,ring:3,spark:5,dust:6,smoke:2,fire:2,water:2}:{impact:2,ring:4,spark:8,dust:10,smoke:4,fire:4,water:3}
// How long a drawing lives, in seconds of the fight. A blow's own frames are counted in steps, for the eye.
const lives={impact:()=>.6,ring:E=>heard(E)/AIR,spark:()=>.9,dust:E=>min(4.6,1.1+.32*laws.billow(E,1)),smoke:E=>min(5,2+.2*laws.plume(E*.3,1).rise),fire:()=>1.1,water:E=>2.6*sqrt(3*laws.bowl(E)/FALL)+1.6}

const triple=a=>Array.isArray(a)&&a.length===3&&a.every(v=>typeof v==='number'&&abs(v)<1e6),whole=t=>Number.isSafeInteger(t)&&t>=0
const triple3=b=>Number.isFinite(b[0]+b[1]+b[2]),FAST=60 // m/s, a little above cruising
const CROWD=40,RACE=6,CLEARED=8 // the most bodies an arena holds, how many of the nearest who race leave lines, and how many the clouds make way for
const KEEP=1024 // eight and a half seconds of remembered clock and bodies, so a held or rewound picture comes back the same

export function ink(options={}){
  if(options===null||typeof options!=='object')throw new TypeError('ink takes {seed,calm,phone}')
  const {seed=1,calm=false,phone=false}=options
  if(!whole(seed)||typeof calm!=='boolean'||typeof phone!=='boolean')throw new TypeError('ink takes a whole seed, and true or false for calm and phone')
  const marks=[],times=new Float64Array(KEEP),flashed=[],room=slots(phone),s={tick:-1,time:0,marks,refused:0,made:0}
  const timeAt=t=>times[t&KEEP-1]
  let seats=2,paths=new Float64Array(KEEP*8);const tint=[0,1] // each body's remembered way, and the colour of its side
  const hueOf=i=>tint[i]??3
  function seat(bodies){ // a crowd takes more room the first time it is seen
    const n=min(CROWD,bodies.length);if(n>seats){const old=paths;paths=new Float64Array(KEEP*4*n).fill(NaN);for(let t=0;t<KEEP;t++)paths.set(old.subarray(t*4*seats,(t+1)*4*seats),t*4*n);seats=n}
    for(let i=0;i<seats;i++){const f=bodies[i],good=triple(f?.x)&&triple(f?.v),k=((s.tick&KEEP-1)*seats+i)*4,side=f?.side??i;tint[i]=side===0||side===1?side:3;for(let j=0;j<3;j++)paths[k+j]=good?f.x[j]:NaN;paths[k+3]=good?len(f.v):0}
  }
  const strength=(m,time)=>m.adds.at(-1)[1]*max(0,1-(time-m.time)/m.life)
  function mark(kind,e,E,hue,shape,dir){
    const slot=kind==='shard'?'spark':kind,time=s.time,alive=marks.filter(m=>m.slot===slot&&m.gone===undefined&&time-m.time<m.life)
    const wide=2+laws.billow(E,.3),same=alive.find(m=>m.kind===kind&&s.tick-m.tick<=12&&m.shape===shape&&m.hue===hue&&m.mat===(e.mat??0)&&len(sub(m.at,e.at))<max(wide,m.wide))
    if(same){const last=same.adds.at(-1),sum=last[1]+E;if(last[0]===s.tick)last[1]=sum;else same.adds.push([s.tick,sum]);same.wide=2+laws.billow(sum,.3);same.life=max(same.life,lives[slot](sum));return}
    if(alive.length>=(seats>2?CROWD+8:room[slot])){ // two bodies share one picture; a crowd's blows are remembered, and the lens picks from them
      const weak=alive.reduce((a,b)=>strength(b,time)<strength(a,time)?b:a);if(strength(weak,time)>=E)return;weak.gone=s.tick}
    marks.push({kind,slot,flash:kind==='impact'&&ask(E),at:[...e.at],tick:s.tick,time,adds:[[s.tick,E]],wide,hue,mat:e.mat??0,shape,dir,seed:(seed*7919+s.made++*104729)>>>0,life:shape==='skirt'?6.5:lives[slot](E),gone:undefined})
  }
  // Three flashes in any second, whoever asks: ink's own blows, and any other part of the picture that calls this first. Calm has none.
  function ask(E=Infinity){
    while(flashed.length&&flashed[0]<=s.tick-120)flashed.shift()
    if(calm)return false
    if(flashed.at(-1)===s.tick)return true // one moment is one flash, however many ask
    if(flashed.length>=(E>=6e6?3:2)||E<1.5e6)return false // the third is kept for a heavy blow
    flashed.push(s.tick);return true
  }
  // Read one step of the fight. Call it once after every step of the law.
  function feed(state){
    if(state===null||typeof state!=='object'||!whole(state.tick)||state.tick<=s.tick||!Number.isFinite(state.time)||!Array.isArray(state.events)||!Array.isArray(state.f)){s.refused++;return}
    s.tick=state.tick;s.time=state.time;times[s.tick&KEEP-1]=s.time;s.first??=s.tick
    seat(state.f);const here=i=>whole(i)&&i<min(CROWD,max(2,state.f.length))
    while(marks.length&&(s.tick-marks[0].tick>=KEEP||marks.length>600))marks.shift()
    if(Array.isArray(state.beams))for(const b of state.beams.slice(0,CROWD))ends(b,here)
    let left=400;for(const e of state.events){
      if(left--<=0)break;if(e===null||typeof e!=='object'||typeof e.type!=='string'){s.refused++;continue}
      if(quiet.has(e.type))continue
      if(!Object.hasOwn(plan,e.type)||!triple(e.at)||e.by!==undefined&&e.by!==-1&&!here(e.by)){s.refused++;continue}
      const f=state.f[e.by],mass=Number.isFinite(f?.mass)&&f.mass>0&&f.mass<=1e6?f.mass:MASS;let E=energyOf(e,mass);if((e.type==='hit'||e.type==='clash')&&own(e,'energy',1e12)>=0)E=max(E,BITE) // a blow that lands always bites this much out of the armour
      if(!E){if(!(own(e,'energy',1e12)===0||own(e,'speed',1e5)===0||own(e,'blocks',1e6)===0))s.refused++;continue}
      const v=f?.v,dir=triple(v)&&len(v)>1?unit(v):[0,1,0]
      for(const [kind,joules,hue,shape=''] of plan[e.type](e,E,hueOf(e.by),hueOf(e.to??1-e.by)))mark(kind,e,joules,hue,shape,dir)
    }
  }
  // A beam that ends in the city says nothing, so its own last place and energy say it.
  const ended=[];function ends(b,here){
    if(b===null||typeof b!=='object'||b.hit||!(b.done>0)||!triple(b.from)||!triple(b.dir)||!(own(b,'head',1e5)>0)||!(own(b,'energy',1e12)>0)||!here(b.by))return
    const key=`${b.by} ${b.born} ${b.from}`;if(ended.includes(key))return;ended.push(key);if(ended.length>2*CROWD)ended.shift()
    if(b.head>=(b.far??420))return // it flew off into the sky
    const at=add(b.from,b.dir,b.head);if(!triple(at))return;for(const kind of ['ring','fire','smoke','spark'])mark(kind,{at},kind==='ring'?b.energy*.035:b.energy,hueOf(b.by),'',unit(b.dir))
  }
  const pen=makePen({calm,phone})
  // The lens keeps the blows that look biggest: how far each one's blast reaches, over how far away it is. What it cannot see comes last.
  function fewest(seen,{eye,f,fov,aspect}){
    const wide=Math.atan(Math.tan(fov/2)*hypot(1,aspect>0&&aspect<10?aspect:2.4)),looks=q=>{const d=sub(q.m.at,eye),l=max(q.d,1),big=(2+laws.crack(q.E))/l,off=Math.acos(clamp(dot(d,f)/l,-1,1));return off>wide+Math.atan(big)?0:big}
    for(const q of seen)q.looks=looks(q)
    const left={...room};for(const q of [...seen].sort((a,b)=>b.looks-a.looks||a.m.seed-b.m.seed))if(!q.looks||left[q.m.slot]--<=0)seen.splice(seen.indexOf(q),1)
  }
  // The picture at any remembered step. put(a,b,width,kind,red,green,blue,dry) is the renderer's own glow().
  function draw(put,scene){
    const said={strokes:0};if(!scene||!whole(scene.tick)||scene.tick>s.tick||scene.tick<=s.tick-KEEP||!['eye','f','r'].every(k=>triple(scene[k]))||!(scene.fov>0&&scene.fov<3)||!(scene.pix>0&&scene.pix<1))return said
    const tick=scene.tick,seen=[];for(const m of marks){
      if(m.tick>tick||m.gone<=tick)continue
      const age=poseOf(m.slot,tick-m.tick),t=timeAt(m.tick+age)-m.time;if(t>=m.life)continue
      let E=m.adds[0][1];for(const [at,sum] of m.adds)if(at<=m.tick+age)E=sum
      seen.push({m,age,t,E,d:len(sub(m.at,scene.eye))})
    }
    if(seats>2)fewest(seen,scene)
    seen.sort((a,b)=>b.d-a.d||order.indexOf(a.m.slot)-order.indexOf(b.m.slot)||a.m.tick-b.m.tick||a.m.seed-b.m.seed);const where=(i,t)=>{const k=((t&KEEP-1)*seats+i)*4;return [paths[k],paths[k+1],paths[k+2],paths[k+3]]},bodies=Array.from({length:seats},(_,i)=>where(i,tick)),away=b=>len(sub(b,scene.eye)),racing=bodies.map((b,i)=>i).filter(i=>triple3(bodies[i])&&bodies[i][3]>FAST),lined=racing.length>RACE?new Set(racing.sort((a,b)=>away(bodies[a])-away(bodies[b])||a-b).slice(0,RACE)):new Set(racing)
    const plain=bodies.filter(triple3);pen.open(put,scene,plain.length>CLEARED?plain.filter(b=>dot(sub(b,scene.eye),scene.f)>0).sort((a,b)=>away(a)-away(b)).slice(0,CLEARED):plain);bodies.forEach((b,i)=>{if(lined.has(i))rushing(pen,hueOf(i),b[3],dice((seed*31+floor(tick/5)*2+i)>>>0),back=>{ // the true path, read backwards in the fight's own seconds
      const now=timeAt(tick);let t=tick,at=where(i,t);while(t>s.first&&t>s.tick-KEEP+1&&now-timeAt(t)<back){const was=where(i,t-1);if(!triple3(was)||len(sub(was,at))>12)return null;at=was;t--}return now-timeAt(t)<back-.02?null:at})})
    for(const q of seen)drawings[q.m.kind](pen,q,k=>timeAt(max(q.m.tick,q.m.tick+q.age-k))-q.m.time)
    pen.close();said.strokes=pen.count;return said
  }
  return {s,feed,draw,ask,clear(){marks.length=flashed.length=ended.length=0;s.tick=-1;s.first=undefined}}
}

// -------------------------------------------------------- the hand
// Two flat shapes with a hard edge. FLAT is a disc, or a bar with round ends. DART is blunt at a and runs out to a point at b.
export const FLAT=5,DART=6
const PUFF=64 // added to a hand, it gives a disc the scalloped edge of a cloud
// Every drawing is painted back to front in three coats: the ink line, the flat colour, then the shade.
function makePen({calm,phone}){
  const pen={calm,phone,count:0,cap:phone?1600:3000,scene:null,light:null,u:null,near:60,keep:[],all:[],raw:0},coats=[[],[],[]];let put=null
  const floorW=at=>len(sub(at,pen.scene.eye))*pen.scene.pix*2*Math.tan(pen.scene.fov/2)*.75 // nothing thinner than a pixel and a half: it has to survive a phone and a compressed stream
  Object.assign(pen,{
    open(p,scene,bodies){put=p;pen.count=pen.raw=pen.all.length=0;pen.paint=phone?.22:.45;pen.scene=scene;pen.keep=bodies.map(x=>{const d=sub(x,scene.eye),l=len(d);return {l,n:d.map(v=>v/max(l,1e-6))}});pen.near=min(60,...pen.keep.map(k=>k.l));pen.light=scene.light??lightOf(null);pen.u=cross(scene.r,scene.f);pen.tall=Math.tan(scene.fov/2)*1.06;pen.broad=pen.tall*(scene.aspect>0&&scene.aspect<10?scene.aspect:2.4)},
    // coat 0 is the line, 1 the colour, 2 the shade or the light on top. dry 0 is a full brush, 1 an empty one. hand picks which wobble the edge gets.
    lay(coat,a,b,w,kind,c,dry=0,hand=0){coats[coat].push([a,b,w,kind,c,dry,hand])},
    lined(a,b,w,kind,c,{coat=1,dry=0,hand=0,line=.09,ink=INK}={}){const f=floorW(a);pen.lay(0,a,b,w+max(f,w*line),kind,pen.lit(ink),dry,hand);pen.lay(coat,a,b,max(w,f),kind,c,dry,hand)},
    lit:c=>c.map((x,k)=>x*pen.light.lit[k]),shade:c=>c.map((x,k)=>x*pen.light.shade[k]),glow(c,k=1){const m=calm?min(k,.5/(c[0]*.21+c[1]*.72+c[2]*.07)):k;return c.map(x=>x*pen.light.emit*m)}, // calm light is never brighter than a lit wall
    // How wide a stroke may be here. A fighter is never covered, and nothing between the lens and the fight fills the picture.
    room(a,b){let best=Infinity;const {eye}=pen.scene,one=a===b;for(let i=0;i<(one?1:5);i++){const p=sub(one?a:mix(a,b,i/4),eye),l=len(p);best=min(best,l<1.2?0:l*.4*clamp((l/pen.near-.3)/.45,0,1))
      for(const k of pen.keep){const along=dot(p,k.n);if(along>1&&along<k.l-1)best=min(best,hypot(p[0]-k.n[0]*along,p[1]-k.n[1]*along,p[2]-k.n[2]*along)-CLEAR*along/k.l)}}return best},
    // How near a stroke comes to the lens. A line that flies past it stays a line.
    pass(a,b){const {eye}=pen.scene,d=sub(b,a),k=clamp(dot(sub(eye,a),d)/max(dot(d,d),1e-9),0,1);return len(sub(mix(a,b,k),eye))},
    // A stroke the lens cannot see is never sent: the smallest ball round it lies wholly outside the picture.
    seen(a,b,w){const {eye,f,r}=pen.scene,u=pen.u,x=(a[0]+b[0])/2-eye[0],y=(a[1]+b[1])/2-eye[1],z=(a[2]+b[2])/2-eye[2],R=(a===b?0:len(sub(a,b))/2)+w,deep=x*f[0]+y*f[1]+z*f[2];if(deep<-R)return false
      return abs(x*u[0]+y*u[1]+z*u[2])<=deep*pen.tall+R*hypot(1,pen.tall)&&abs(x*r[0]+y*r[1]+z*r[2])<=deep*pen.broad+R*hypot(1,pen.broad)},
    // How much of the picture a stroke covers, in pictures. What lies outside the frame is not counted.
    covers(a,b,w){const {eye,f,r}=pen.scene,u=pen.u,at=p=>{const d=sub(p,eye);return [dot(d,r),dot(d,u),dot(d,f)]};let p=at(a),q=a===b?p:at(b);if(p[2]<.3&&q[2]<.3)return 0
      const cut=(p,q)=>p[2]>=.3?p:mix(p,q,(.3-p[2])/(q[2]-p[2])),P=cut(p,q),Q=a===b?P:cut(q,p),k=1/Math.tan(pen.scene.fov/2),W=pen.broad/pen.tall,x=P[0]/P[2]*k,y=P[1]/P[2]*k,X=Q[0]/Q[2]*k,Y=Q[1]/Q[2]*k,o=w*k*(1/P[2]+1/Q[2])/2
      const over=(a,b,m)=>max(0,min(m,max(a,b)+o)-max(-m,min(a,b)-o)),bx=over(x,X,W),by=over(y,Y,1);if(!bx||!by)return 0;const l=hypot(X-x,Y-y),whole=(abs(X-x)+2*o)*(abs(Y-y)+2*o);return min(bx*by,(2*o*l+PI*o*o)*bx*by/max(whole,1e-9))/(4*W)},
    // The pen only gathers here. Every coat keeps its place in the pile until the whole picture is known.
    flush(){for(const coat of coats){for(const [a,b,wide,kind,c,dry,hand] of coat){if(!pen.seen(a,b,wide))continue;const thin=floorW(a),fat=wide>max(.3,thin*2.5),w=min(wide,fat?pen.room(a,b):Infinity),pass=a===b?Infinity:pen.pass(a,b)*.05;if(w<=0||fat&&w<wide*.2||pen.all.length>=pen.cap)continue;const own=fat?max(w,thin):max(.004,min(max(w,thin),pass));pen.raw+=pen.covers(a,b,own);pen.all.push([a,b,own,kind,c,(hand&63)+(hand&PUFF)+clamp(dry,.01,.98),thin])}coat.length=0}},
    close(){const share=shareOf(pen.raw,phone);for(const [a,b,w,kind,c,edge,thin] of pen.all){put(a,b,share<1?max(w*share,min(w,thin)):w,kind,c[0],c[1],c[2],edge);pen.count++}pen.all.length=0}
  });return pen
}
// Up to the first number nothing changes. The second is never passed, however many fight.
export const PAINT=Object.freeze({desk:[1.9,2.4],phone:[1.1,1.4]})
export const shareOf=(sum,phone=false)=>{const [free,most]=PAINT[phone?'phone':'desk'];return sum<=free?1:(free+(most-free)*(1-Math.exp(-(sum-free)/(most-free))))/sum}
const CLEAR=1.7 // metres kept open round the middle of a fighter, as seen from the lens
const ball=r=>{const a=r()*2*PI,y=r()*2-1,c=sqrt(1-y*y);return [c*cos(a),y,c*sin(a)]}
const leaving=(u,end)=>u>=end?0:min(1,sqrt((end-u)/.22)) // a puff keeps its size, then shrinks to nothing at its own time
const across=d=>{const a=unit(cross(d,abs(d[1])<.9?[0,1,0]:[1,0,0]));return [a,cross(d,a)]}

// The two shapes in the renderer's language: goes first in the air shader's main, after its discard. a carries which wobble, and how dry the brush is.
// Rule: a hard edge that only moves when the pose does. Mass: a wobble in the line, bristles in a stroke, a bite out of a cloud.
export const inkGLSL=`if(vK>4.5){
  float h=mod(floor(vC.a),64.),puff=step(64.,vC.a),dry=fract(vC.a),flatK=step(vK,5.5),n=texture(uNoise,vU*.055+vec2(h*.137,h*.071)).r-.5;
  float t=clamp((vU.y+vS)/max(2.*vS,.001),0.,1.),e=flatK>.5?r:(vU.y<-vS?r:abs(vU.x)/max(1.-t,.02));e+=n*(flatK>.5?.24:.30);
  if(vS<.01){float g=h*2.4;e+=puff*.15*(1.-abs(sin(atan(vU.y,vU.x)*(3.+mod(h,3.)*.5)+h)));float d=length(vU-vec2(cos(g),sin(g))*(2.1-dry*1.8))+n*.3;e=max(e,2.-d);}
  else if(dry>.03){float k=texture(uNoise,vec2(vU.x*.31+h*.31,vU.y*.012+h*.17)).r;if(k<.22+dry*.5&&t>.25*(1.-dry))discard;}
  float w=max(fwidth(e),.002),a=1.-smoothstep(.94-w,.94,e);if(a<=0.)discard;oC=vec4(vC.rgb*a,a);return;}
`

// The bite is a circle as big as the shape itself, pushed off to one side: hand says which side, dry says how far in.
const bite=off=>clamp((2.1-off)/1.8,.01,.98),turnOf=h=>frac(h*2.4/(2*PI))
const hands=Array.from({length:256},(_,i)=>Array.from({length:64},(_,h)=>{const d=abs(turnOf(h)-i/256);return [min(d,1-d),h]}).sort((a,b)=>a[0]-b[0]).slice(0,4).map(x=>x[1])) // the four hands nearest to each direction
const toward=(angle,k)=>hands[floor(frac(angle/(2*PI))*256)&255][k&3]
// A cloud is a handful of round lobes, far ones first: a lit ball, then a crescent of shade on the side away from the sun. It dissolves from the sunny side instead of fading.
function cloud(pen,lobes,albedo,ink=INK,coat=1){
  const {eye,pix}=pen.scene,L=pen.light,seen=[]
  for(const l of lobes){const d=len(sub(l.at,eye)),line=d*pix*1.6,w=min(l.w,(pen.room(l.at,l.at)-line)/1.07);if(w<l.w*.2||w<d*pix||!pen.seen(l.at,l.at,w))continue;seen.push({...l,w,d,line})}
  // Every cloud may paint so much of the picture and no more. Past that its puffs shrink together, so a lens inside the dust looks out between them.
  const sum=seen.reduce((a,l)=>a+Math.pow((l.w/l.d),2),0),fit=min(1,sqrt(min(pen.phone?.07:.15,pen.paint*.5)/max(sum,1e-9)));pen.paint-=sum*fit*fit;for(const l of seen)l.w*=fit
  seen.sort((a,b)=>b.d-a.d)
  for(const l of seen){const v=unit(sub(l.at,eye)),face=-dot(L.dir,v),r=cross(unit(cross(v,[.3,1,.2])),v),ax=cross(v,r),hand=toward(Math.atan2(dot(L.dir,ax),dot(L.dir,r)),l.hand)|PUFF // the renderer's own axes for a round shape
    pen.lay(0,l.at,l.at,l.w*1.05+l.line,FLAT,pen.lit(ink),l.dry,hand);pen.lay(coat,l.at,l.at,l.w,FLAT,pen.lit(albedo),l.dry,hand)
    pen.lay(coat,l.at,l.at,l.w*1.004,FLAT,pen.shade(albedo),max(bite(.34+.52*(1-face)),l.dry+.12),hand)}
}
// Rule: what a falling tower grinds up drops to the ground, then runs out along it by the weight of its own dust. Mass: a high uneven front and a lower heap behind it, gone puff by puff.
function skirt(pen,{m,age,t,E}){
  const run=t-sqrt(2*max(0,m.at[1])/FALL);if(run<=0)return
  const r=dice(m.seed),reach=laws.surge(E,run),front=pen.phone?10:18,back=pen.phone?5:10,u=t/m.life,lobes=[],colour=(earth[m.mat]??earth[6]).map(x=>x*.70),spin=r()*2*PI
  for(let i=0;i<front+back;i++){const led=i<front,k=spin+(led?i/front:(i-front+.5)/back)*2*PI+(r()-.5)*.22,o=reach*(led?.90+.18*r():.35+.35*r()),w=min(reach*.5,(1.2+reach*(led?.13:.10))*(.7+.65*r()))*leaving(u,.5+.5*((i*.618+m.seed%97/97)%1));if(w<=0)continue
    lobes.push({at:[m.at[0]+sin(k)*o,w*(.45+.5*r()),m.at[2]+cos(k)*o],w,dry:.12*u,hand:i*5+floor(age/15)})}
  cloud(pen,lobes,colour);pen.flush()
}
const drawings={
  // Rule: the ball grows by the two-fifths law, then hangs. Mass: three big puffs in the middle and a crust of small ones all round, sitting on the ground when there is ground, gone one by one.
  dust(pen,{m,age,t,E}){
    if(m.shape==='skirt')return skirt(pen,{m,age,t,E})
    const r=dice(m.seed),u=t/m.life,halo=m.shape==='halo',R=1+laws.billow(E,min(t,1.1))*(halo?1.6:1),crust=halo?10:min(pen.phone?8:14,6+round(laws.billow(E,1)*1.1)),heart=halo?0:3,lobes=[],colour=(halo?MIST:m.hue===2?[.52,.40,.66]:earth[m.mat]??earth[6]).map(x=>x*.70),[a,b]=across(m.dir),spin=r()*2*PI
    for(let i=0;i<crust+heart;i++){const rim=i>=heart,k=halo?i/crust*2*PI+r()*.3:0,y=1-2*(i-heart+.5)/crust,ring=sqrt(max(0,1-y*y)),x=(i-heart)*2.4+spin,d=halo?add(a.map(v=>v*cos(k)),b,sin(k)):rim?[cos(x)*ring,y,sin(x)*ring]:ball(r),o=R*(halo?1:rim?.70+.10*r():.22),left=leaving(u,.42+.58*((i*.618+m.seed%97/97)%1));if(left<=0)continue
      const w=R*(halo?.13+.13*r():rim?.24+.17*r():.54)*left,at=add(m.at,d,o);at[1]+=halo?0:.8*t;if(!halo&&m.at[1]<R+2)at[1]=max(w*.45,m.at[1]+(at[1]-m.at[1])*.62);lobes.push({at,w,dry:.4*(1-left),hand:i*5+floor(age/15)})}
    cloud(pen,lobes,colour);pen.flush()
  },
  // Rule: hot gas climbs with the root of its age and widens by a quarter of its climb. Mass: puffs packed round the climb like a cauliflower, the top ones biggest.
  smoke(pen,{m,age,t,E}){
    const r=dice(m.seed),late=t-.12;if(late<=0)return;const {rise,wide}=laws.plume(E*.3,late),u=t/m.life,n=pen.phone?9:16,lobes=[]
    for(let i=0;i<n;i++){const k=sqrt((i+.5)/n),turn=i*2.4+m.seed%7,body=wide*(.25+.95*k),h=laws.fireball(E)*.25+rise*(.55*u+k*(1-.55*u))+(r()-.5)*body*.5,left=leaving(u,.45+.55*(.35*k+.65*r()));if(left<=0)continue
      lobes.push({at:[m.at[0]+cos(turn)*body*.55,m.at[1]+h,m.at[2]+sin(turn)*body*.55],w:body*(.46+.22*r())*left,dry:.4*(1-left),hand:i*5+floor(age/15)})}
    cloud(pen,lobes,SOOT);pen.flush()
  },
  // Rule: a hundredth of the blow goes into two-kilogram pieces that fly, drag and fall. Mass: each streak is the path since the last drawing.
  spark(pen,{m,t,E},back,cold=false){
    const r=dice(m.seed),n=clamp(round(sqrt(E)/150),4,pen.phone?18:34),v0=min(170,sqrt(2*.01*E/(n*2))),was=max(0,back(10)),path=(d,v,t)=>{const k=1.6,s=(1-exp(-k*t))/k;return [m.at[0]+d[0]*v*s,m.at[1]+d[1]*v*s-FALL*t*t/2,m.at[2]+d[2]*v*s]}
    for(let i=0;i<n;i++){const d=unit(add(ball(r),m.dir,.35)),v=v0*(.45+.9*r()),end=.22+.62*r(),fat=.025+.035*r();if(t>=end)continue
      const head=path(d,v,max(t,.004)),tail=path(d,v,was),k=t/end,l=len(sub(head,tail)),b=l<.4?add(head,d,-.4):tail,w=fat*(1.5-k)*(cold?1.6:1)
      pen.lined(head,b,w,DART,cold?pen.lit(earth[m.mat]??earth[6]):pen.glow(k<.25?white:k<.6?second[m.hue]:hot[m.hue],2.2-1.4*k),{line:.7,hand:i})}
    pen.flush()
  },
  shard(pen,q,back){drawings.spark(pen,q,back,true)},
  // Rule: the front runs at the speed of sound and is drawn while it is still loud. Mass: a few long brush arcs, fat in the middle, that shorten as it fades.
  ring(pen,{m,t,E}){
    const R=laws.front(E,t);if(R<.4)return;const r=dice(m.seed),k=R/heard(E),n=pen.phone?4:6,[a,b]=across(m.dir),at=x=>add(m.at,add(a.map(v=>v*cos(x)),b,sin(x)),R),wide=.05*sqrt(R)*(1-k)+.03,turn=r()*2*PI,c=pen.glow(m.hue===3?white:mix(white,hot[m.hue],.45),.7*(1-k)+.25)
    for(let i=0;i<n;i++){const from=turn+(i+.4*r())/n*2*PI,span=2*PI/n*(.92-.62*k)*(.7+.3*r()),mid=from+span*.5,q=from+span*.24,p=from+span*.76;for(const [x,y,kind] of [[mid,q,FLAT],[mid,p,FLAT],[q,from,DART],[p,from+span,DART]])pen.lined(at(x),at(y),wide,kind,c,{line:.35,dry:k*.35,hand:i})}
    pen.flush()
  },
  // Rule: while the bowl opens its rim throws water up and out, the first bits fastest, and each bit then only falls. That is what bends the curtain and folds it back into the sea.
  // The curtain keeps its volume, so it thins as it grows, tears from the top, and the threads bead into drops. Mass: a far wall in shade and a near one in light, streaks that ride the water up, foam, and rings running out.
  water(pen,{m,age,t,E}){
    const {eye}=pen.scene,R=laws.bowl(E),n=pen.phone?13:20,sea=[m.at[0],0,m.at[2]],open=.95*sqrt(R/FALL),u0=sqrt(2*FALL*R*1.55),turn=dice(m.seed)()*2*PI,tear=1.25*open,wet=pen.lit(AQUA),fold=pen.lit(AQUA.map(x=>x*.66)),dim=pen.shade(DEEP),pale=pen.lit(FOAM)
    const fingers=[];for(let i=0;i<n;i++){const r=dice(m.seed+i*31+1),a=turn+(i+.35*(r()-.5))/n*2*PI;fingers.push({a,d:[cos(a),0,sin(a)],tall:(i%2?.80+.10*r():.94+.12*r())*(1+.15*sin(a*2+turn*3)+.08*sin(a*3-turn)),lean:.36+.05*r(),r})}
    const best=max(...fingers.map(f=>f.tall));for(const f of fingers)f.tall*=1.04/best // the lip swells round the ring; the tallest finger has the whole push and the others less
    // bit(k): the water thrown at moment k of the opening, 0 first and fastest, 1 last
    const bit=(f,k)=>{const born=k*open,s=t-born,u=u0*f.tall*(1-.80*k),out=R*(.35+.65*Math.pow(k,.4))+u*f.lean*max(0,s),y=s<=0?0:u*s-FALL*s*s/2;return add([sea[0]+f.d[0]*out,0,sea[2]+f.d[2]*out],[0,1,0],y)}
    const last=min(1,t/open),torn=clamp((t-tear)/(1.5*open),0,1),low=f=>{let k=last;while(k>0&&bit(f,k)[1]<=0&&t>k*open+.02)k-=.05;return max(0,k)} // the foot is the last bit still in the air
    laws.crests(R,t).slice(0,2).forEach(({r:out,long},j)=>{const k=clamp(out/(R*7),0,1),N=pen.phone?14:24;for(let i=0;i<N;i++){const q=dice(m.seed+i+j*99);if(q()<k*.75)continue;const a=(i+q()*.4)/N*2*PI,b=a+(.8-.45*k)/N*2*PI,at=x=>add(sea,[cos(x)*out,.12,sin(x)*out]);pen.lay(1,at(a),at(b),max(.06,long*.035*(1-k)),FLAT,pale,.25+.5*k,i)}})
    fingers.sort((a,b)=>dot(sub(eye,sea),a.d)-dot(sub(eye,sea),b.d))
    for(const f of fingers){const foot=low(f),far=dot(sub(eye,sea),f.d)<0,at=k=>bit(f,k),hand=round(f.a*9)&63;if(at(0)[1]<=0)continue
      const span=k=>{const p=at(k);return hypot(p[0]-sea[0],p[2]-sea[2])*PI/n},top=torn>0?min(foot,.18+torn*.95):.16,coat=far?0:1
      const tall=len(sub(at(0),at(foot))),thin=R*.15*sqrt(R*.6/(tall+R*.25)) // the same water in a taller thread is a thinner thread
      if(foot>top+.02){const S=3,ks=[0,1,2,3].map(i=>foot+(top-foot)*i/S),ps=ks.map(at);for(let i=0;i<S;i++){const w=span((ks[i]+ks[i+1])/2)*max(.22,1.35-1.7*torn);pen.lay(0,ps[i],ps[i+1],w*1.02+len(sub(ps[i],eye))*pen.scene.pix*2.2,FLAT,pen.lit(SEA),0,hand);pen.lay(far?1:2,ps[i],ps[i+1],w,FLAT,far?dim:wet,0,hand)}
        if(!far){const side=span(foot)*(.35+.3*f.r()),p=add(at(foot*.98),[-f.d[2],0,f.d[0]],side),q=add(at(foot+(top-foot)*(.55+.4*f.r())),[-f.d[2],0,f.d[0]],side*.8);pen.lay(2,p,q,thin*.8,DART,fold,0,hand)} // the sheet hangs in folds, and a fold is in its own shade
        for(let j=0;j<2;j++){const run=frac(t/open*.7+f.r()),k=x=>foot*(1-x),side=(j-.5)*span(foot)*.9,shift=p=>add(p,[-f.d[2],0,f.d[0]],side),a=shift(at(k(run))),b=shift(at(k(min(.92,run+.20)))),c=shift(at(k(min(.96,run+.62))));if(run>.85)continue;pen.lay(far?1:2,b,a,thin*.24,DART,far?wet:pale,0,hand+j);pen.lay(far?1:2,b,c,thin*.24,DART,far?wet:pale,0,hand+j)}} // a streak is the same water, further up its own path
      if(t<tear*1.35){const tip=at(0),base=at(top);pen.lined(base,mix(base,tip,.5),thin,FLAT,far?dim:wet,{coat:far?1:2,hand,line:.10,ink:SEA});pen.lined(mix(base,tip,.42),tip,thin*.92,DART,far?dim:wet,{coat:far?1:2,hand,line:.10,ink:SEA});if(!(hand%3))pen.lay(2,mix(base,tip,.2),mix(base,tip,.9),thin*.26,DART,far?wet:pale,0,hand)}
      else for(let i=0;i<(pen.phone?2:4);i++){const k=top*i/4+.03*f.r(),p=at(k),q=bit({...f,tall:f.tall*(1+.05*f.r())},k),w=R*(.028+.085*Math.pow(f.r(),2));if(p[1]<.1)continue;const s=t-k*open,v=[f.d[0]*u0*f.lean,u0*f.tall*(1-.8*k)-FALL*s,f.d[2]*u0*f.lean];pen.lined(q,add(q,unit(v),-w*min(4,1.5+len(v)*.12)),w,DART,wet,{coat:2,hand,line:.22,ink:SEA})}
    }
    if(t<open*3.4){const k=t/(open*3.4),foam=[];for(const f of fingers){const p=bit(f,min(1,last)),out=max(R*(.35+.65*Math.pow(last,.4)),hypot(p[0]-sea[0],p[2]-sea[2]));for(let j=0;j<2;j++){const w=R*(.05+.24*Math.pow(f.r(),2)+.05*j)*sqrt(1-k),a=f.a+(f.r()-.5)*.3,x=out*(1.02+.10*f.r());foam.push({side:dot(sub(eye,sea),f.d)<0?-1:1,at:add(sea,[cos(a)*x,w*.15,sin(a)*x]),w,dry:.3*k,hand:round(f.a*5)+j+floor(age/10)})}}for(const [coat,side] of [[1,-1],[2,1]])cloud(pen,foam.filter(q=>q.side===side),FOAM,SEA,coat)}
    for(const f of fingers){const fly=2*u0*f.tall/FALL,down=min(1,t/fly),since=max(0,t-fly);if(t<open*1.6||since>1.3)continue;const out=R*.9+u0*f.tall*f.lean*fly*Math.pow(down,2)-R*.55*down,b=f.a+(.55+.3*f.r())/n*2*PI;pen.lay(1,add(sea,[f.d[0]*out,.1,f.d[2]*out]),add(sea,[cos(b)*out,.1,sin(b)*out]),max(.05,R*.045*(1-since/1.4)),FLAT,pale,.15+since*.5,round(f.a*7))} // the sea is white where the curtain has come down
    // the bowl falls shut and throws one jet up the middle
    const late=t-2.1*open;if(late>0){const v=u0*.80,at=k=>[sea[0],v*k*late-FALL*late*late/2,sea[2]],foot=min(.98,FALL*late/2/v+.01);if(foot<.96&&at(1)[1]>.3){const w=R*.20*sqrt(1/(1+at(1)[1]/R)),a=at(foot),b=at(1),q=dice(m.seed+7);for(const [k,x,z,wide] of [[.72,.10,.04,.8],[.55,-.11,-.05,.7],[1,0,0,1]])pen.lined(add(a,[x*R,0,z*R]),add(mix(a,b,k),[x*R*1.7,0,z*R*1.7]),w*1.3*wide,DART,wet,{coat:2,line:.10,ink:SEA,hand:3+floor(wide*9)});pen.lay(2,mix(a,b,.05),mix(a,b,.75),w*.4,DART,pale,0,6)
        for(let i=1;i<=3;i++){const p=add(b,[(q()-.5)*R*.12,w*(1.2+1.5*i),(q()-.5)*R*.12]),z=w*(.42-.09*i);pen.lined(p,add(p,[0,z*2.2,0]),z,DART,wet,{coat:2,line:.2,ink:SEA,hand:i})}}}
    pen.flush()
  },
  // Rule: a ball of burning gas by the cube root of its fuel, tongues as tall as Heskestad's flame, breathing as a pool fire does. Mass: three flat colours, one inside the other, and licks that tear off the top.
  fire(pen,{m,age,t,E}){
    const r=dice(m.seed),D=laws.fireball(E)*min(1,Math.pow((t/.10),.4)+.3),u=t/m.life,left=Math.pow((1-u),.6),tall=laws.flame(E*.35/m.life/1000,laws.fireball(E)*.5)*min(1,t/.15+.2)*left,n=pen.phone?7:11,right=pen.scene.r,up=[0,1,0],base=add(m.at,up,.5*laws.plume(E*.1,t).rise),W=D*.5*left,list=[];if(W<.15)return
    for(let i=0;i<n;i++){const x=(i+.5)/n*2-1,c=frac(laws.beat(laws.fireball(E))*t*1.6+r()),side=x*1.15+(r()-.5)*.2,d=unit(add(right.map(v=>v*side*(1-.55*min(1,t*3))),up,1.15-.75*abs(x))),o=add(add(base,right,x*W*.62),up,-W*.35*(1-x*x)),h=W*.7+tall*(.40+.60*c)*(1-.6*x*x);list.push({o,d,h,w:W*(.36+.14*r())*(1-.25*c),c,i})}
    const heart=[[-.42,-.10,.62],[.40,-.16,.60],[0,.12,.72],[.05,-.42,.55]].map(([x,y,w],i)=>({at:add(add(base,right,x*W),up,y*W),w:w*W,i}))
    for(const [coat,size,colour] of [[1,1,pen.glow(hot[m.hue],.85)],[1,.68,pen.glow(second[m.hue],1.0)],[2,.38,pen.glow(white,.95)]]){
      for(const q of heart){const at=add(q.at,up,-W*.22*(1-size)),w=q.w*size;if(size===1)pen.lined(at,at,w,FLAT,colour,{line:.12,hand:q.i*3+floor(age/10)});else pen.lay(coat,at,at,w,FLAT,colour,0,q.i*3+floor(age/10))}
      for(const q of list){const w=q.w*size,h=q.h*size,bend=add(add(q.o,q.d,h*.5),right,sin(q.c*6+q.i)*w*.35),tip=add(add(q.o,q.d,h),up,h*.12),hand=q.i*3+floor(age/10)
        if(size===1){pen.lined(q.o,bend,w,FLAT,colour,{hand,line:.13});pen.lined(bend,tip,w*.96,DART,colour,{hand,line:.13});if(q.c>.55)pen.lined(add(tip,up,q.h*.10),add(tip,up,q.h*(.18+.5*(q.c-.55))),w*.34,DART,colour,{hand,line:.2})}
        else{pen.lay(coat,q.o,bend,w,FLAT,colour,0,hand);pen.lay(coat,bend,tip,w*.96,DART,colour,0,hand)}}}
    pen.flush()
  },
  // Rule: as wide as the blast still cracks a window, and never too wide to see its points. A blow without a flash of its own is lines alone. Mass: a dark card with a torn edge, a hot star in front of it, then loose lines.
  impact(pen,{m,age,E}){
    const r=dice(m.seed),{eye,r:right}=pen.scene,R=min(laws.crack(E),len(sub(m.at,eye))*.34),away=unit(sub(m.at,eye)),heavy=E>=8e6?1:0,pose=age/5-heavy+(m.flash?0:1+heavy),up=pen.u,ray=(c,a,l)=>add(add(c,right,cos(a)*l),up,sin(a)*l);if(pose>2+(m.flash?0:1))return
    const turn=r()*2*PI,back=add(m.at,away,3.5),front=add(m.at,away,1.6)
    if(pose<=0){const N=13,dark=pen.lit(deep[m.hue]);pen.lay(0,back,back,R*.66,FLAT,dark);for(let i=0;i<N;i++){const a=turn+(i+.5*r())/N*2*PI,l=R*(.95+.75*r());pen.lay(0,ray(back,a,R*.4),ray(back,a,l),R*(.17+.10*r()),DART,dark,0,i)}
      for(const [coat,size,colour] of [[1,1,pen.glow(hot[m.hue],1.5)],[2,.58,pen.glow(white,1.5)]])for(let i=0;i<9;i++){const q=dice(m.seed+i+1),a=turn+.3+(i+.6*q())/9*2*PI,l=R*(.42+.5*q())*size;pen.lay(coat,front,ray(front,a,l),R*.10*size,DART,colour,0,i)}
    }else for(let i=0;i<16;i++){const a=turn+(i+.7*r())/16*2*PI,l=R*(.75+.35*r())*(1+.18*pose),long=R*(1.05-.22*pose)*(.5+.8*r()),mid=ray(front,a,l+long*.6),c=pen.glow(i%3?hot[m.hue]:white,1.2);for(const x of [0,1])pen.lined(mid,ray(front,a,l+long*x),R*(.016+.010*r()),DART,c,{line:.35,hand:i,dry:.2*pose})} // each line comes to a point at both ends
    pen.flush()
  }
}

// Rule: a line is a piece of the path the body really flew in the last eighth of a second, so it is as long as the body is fast. Mass: a loose bundle, drawn again twenty-four times a second.
function rushing(pen,i,v,r,path){
  const span=.125,n=min(pen.phone?7:12,2+round((v-FAST)/18))>>(pen.calm?1:0),spots=[];for(let k=0;k<=6;k++){const at=path(span*k/6);if(!at)break;spots.push(at)}
  if(spots.length<3)return;const last=spots.length-1,on=k=>{const x=clamp(k,0,1)*last,j=min(last-1,floor(x));return mix(spots[j].slice(0,3),spots[j+1].slice(0,3),x-j)},dir=unit(sub(on(0),on(1))),[a,b]=across(dir)
  for(let k=0;k<n;k++){const turn=(k+r())/n*2*PI,off=1+1.5*r(),s0=k?.05+.4*r():0,s1=s0+(1-s0)*(.45+.55*r()),at=x=>add(add(on(x),a,cos(turn)*off),b,sin(turn)*off),m=(s0+s1)/2,w=.035+.0004*v,c=pen.glow(mix(white,k%3?second[i]:hot[i],.55),pen.calm?.3:.6)
    pen.lined(at(s0),at(m),w,FLAT,c,{line:.7,hand:k});pen.lined(at(m),at(s1),w,DART,c,{line:.7,hand:k,dry:.25})}
  pen.flush()
}
