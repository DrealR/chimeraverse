import {keep as keep_} from './kept.mjs'
// Charging you can feel before anyone strikes. A held charge leaks a small share
// of itself into the world, and the world answers: air glows and breaks, stones
// lift, the ground rings, light bends, clocks slow. Nobody needs a number.
//
// Rule: every size, pitch, pull and price below comes from a law, in SI units.
// Mass: the branches of a bolt and the loose stones, many small parts with caps.
// Reading: marks a choice made for this world, where physics leaves it open.
//
// The watts shown are the watts paid (`paid.total`). The caller takes them from
// the fighter's charge. This file never changes a fighter.
import {materialOf} from './law.mjs'
import {C,AIR} from './clash.mjs'
import {dice} from './build.mjs'
import {tune} from './sound.mjs'
const {hypot,sqrt,exp,log,log2,log10,max,min,abs,floor,round,ceil,tanh,cos,sin,cbrt,PI}=Math,TAU=2*PI
const clamp=(v,a=0,b=1)=>max(a,min(b,v)),ease=t=>{const u=clamp(t);return u*u*(3-2*u)},fresh=x=>1-exp(-x)

export const EPS=8.8541878e-12        // how much field empty space takes, farads per metre
export const WEIGHT=9.8*1.7           // the fall in the arena, metres per second squared
export const BODY=1.45                // the round body the arena flies, metres, at 400 kg
export const HOLD=14                  // a body keeps its own fold within about this many metres
export const caps=Object.freeze({bodies:40,bolts:10,points:56,step:28,stones:96,cracks:16,lures:16,reach:160,flash:.36})
const BEAM=14e6,WELL=11e6,GRIP=3e5,LINGER=.6,LOSS=.01,SEEP=.01,DRAW=.22

// Air thins as you climb, by the same amount for every step up.
export const airAt=(height,scale=820)=>exp(-max(0,height)/scale)
// Air breaks at three million volts a metre, less where it is thin. In almost empty space there is nothing left to break (Paschen, 1889).
export const breaks=air=>3e6*(air+1e-10/max(air,1e-10))
// Reading: the share that leaks is set so that air first breaks at the price of a beam, at the height where a round begins (70 m).
// A crackle is how you know that somebody can fire. Higher up it comes a little sooner.
const holds=(size,field)=>2*PI*EPS*Math.pow(size,3)*field*field // joules around a ball whose skin has this field
export const SHARE=holds(BODY,breaks(airAt(70)))/BEAM
// The same build at eight times the weight is twice as wide.
export const sizeOf=mass=>BODY*cbrt(mass/400)
// The part of a held charge that the world can feel, in joules.
export const shown=charge=>charge*SHARE
// Depth of the fold: a joule out here pulls as hard as a joule in the arena's well, and a body keeps most of it close (Yukawa's shape).
export function depth(one,r){const q=hypot(r,one.size);return one.fold*exp(-q/HOLD)/q}
// The pull is the slope of that depth, metres per second squared.
export function pull(one,r){const q=hypot(r,one.size);return one.fold*exp(-q/HOLD)*(1/(q*q)+1/(q*HOLD))*r/q}
// A clock runs slower the deeper it sits. Depths add, so two strong bodies share one slow place (Majumdar and Papapetrou, 1947).
export const clockAt=(all,x)=>1/(1+all.reduce((n,f)=>n+(f.fold>0?depth(f,apart(f.x,x)):0),0)/(C*C))
// What a loose thing at x is drawn by. Reading: the deeper a body's own clock, the better its push and pull balance, so the strongest move little.
export function pullAt(all,x){
  const out=[0,0,0]
  for(const f of all){if(!f.fold)continue;const d=apart(f.x,x);if(d>HOLD*5||d<1e-6)continue;const k=pull(f,d)*f.clock*f.clock/d;for(let q=0;q<3;q++)out[q]+=(f.x[q]-x[q])*k}
  return out
}
// How far a ray that passes at distance b is turned, in radians: twice the sideways pull it gathers, over light squared (Einstein, 1915). It never turns past straight back.
export function bend(one,b){const q=hypot(b,one.size);return q>0?PI*tanh(4*one.fold/(C*C*HOLD)*bessel1(q/HOLD)*b/q/PI):0}
function bessel1(x){ // K1, Abramowitz and Stegun 9.8.7 and 9.8.8: the shape of a held fold seen from the side
  if(x<=2){const t=x*x/4,s=Math.pow((x/3.75),2),i=x*(.5+s*(.87890594+s*(.51498869+s*(.15084934+s*(.02658733+s*(.00301532+s*.00032411))))));return log(x/2)*i+(1+t*(.15443144+t*(-.67278579+t*(-.18156897+t*(-.01919402+t*(-.00110404-t*.00004686))))))/x}
  const t=2/x;return exp(-x)/sqrt(x)*(1.25331414+t*(.23498619+t*(-.0365562+t*(.01504268+t*(-.00780353+t*(.00325614-t*.00068245))))))
}
// How loud a pitch is to a person: almost nothing below twenty beats a second (IEC 61672, curve A), in decibels.
const heardAs=hz=>{const f=Math.pow(max(hz,1e-9),2),a=Math.pow(12194,2);return 20*log10(a*f*f/((f+Math.pow(20.6,2))*sqrt((f+Math.pow(107.7,2))*(f+Math.pow(737.9,2)))*(f+a)))+2}
// Bring a pitch to the octave nearest another one.
const octave=(hz,by)=>hz*Math.pow(2,round(log2(by/hz)))
const apart=(a,b)=>{const x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2];return sqrt(x*x+y*y+z*z)}

// --- the door: finite, bounded, its own keys only
const own=(o,k)=>Object.hasOwn(o,k)?o[k]:undefined
function plain(o,what){if(!o||typeof o!=='object'||Array.isArray(o)||Object.hasOwn(o,'__proto__'))throw new TypeError(what+' must be a plain object');return o}
function num(v,lo,hi,what,otherwise){if(v===undefined&&otherwise!==undefined)return otherwise;if(typeof v!=='number'||!(v>=lo&&v<=hi))throw new RangeError(`${what} must be a number from ${lo} to ${hi}`);return v}
function spot(v,what){if(!Array.isArray(v)||v.length!==3)throw new TypeError(what+' must be three numbers');return [num(v[0],-1e6,1e6,what),num(v[1],-1e6,1e6,what),num(v[2],-1e6,1e6,what)]}
const footing=v=>v===undefined?{y:0,mat:0}:{y:num(own(plain(v,'floor'),'y'),-1e6,1e6,'floor height'),mat:num(own(v,'mat'),0,7,'floor material',0)}
const place=w=>({g:num(own(plain(w,'world'),'g'),1e-3,1e4,'g',WEIGHT),thin:num(own(w,'air'),1,1e7,'air',820)})
const guest=b=>({x:spot(own(plain(b,'a body'),'x'),'x'),charge:num(own(b,'charge'),0,1e18,'charge'),mass:num(own(b,'mass'),1e-3,1e9,'mass'),rate:num(own(b,'rate'),-1e18,1e18,'rate',0),brink:num(own(b,'brink'),0,1,'brink',0),note:own(b,'note')===undefined?0:num(b.note,8,2e4,'note')})
const tempting=list=>{if(!Array.isArray(list)||list.length>caps.lures)throw new RangeError('at most '+caps.lures+' lures');return list.map(l=>({...plain(l,'a lure'),at:spot(own(l,'at'),'lure'),pull:num(own(l,'pull'),0,4,'pull')}))}

// What one fighter's charge does to the world around it.
// body {x, charge J, mass kg, rate W?, brink 0..1?, note Hz?}; world {g, air: scale height m, floor: {y, mat}}.
export function feel(body,world={}){return sense(guest(body),place(world),footing(own(world,'floor')))}
function sense(b,{g,thin},ground){
  const size=sizeOf(b.mass),air=airAt(b.x[1],thin),limit=breaks(air),stream=limit/6 // a spark, once lit, runs on a sixth of the field that lit it
  const U=shown(b.charge),fold=U/WELL*GRIP,clock=1/(1+fold*exp(-size/HOLD)/size/(C*C)),slow=clock*clock
  const hush=ease((b.brink-.7)/.3),edge=sqrt(U/(2*PI*EPS*Math.pow(size,3))),over=Math.pow((edge/limit),2),free=max(0,over-1),gain=max(0,b.rate)
  // The halo ends where the field is too weak to break air. Beyond it, sparks still run for a while.
  const halo=min(caps.reach,size*max(1,sqrt(edge/limit))),reach=min(caps.reach,size*max(1,sqrt(edge/stream))),gap=min(caps.reach,edge*size/stream)
  // What leaks: the part the air cannot hold back, a little seep, and a hundredth of what is being drawn in. A slow clock and a held breath close it.
  const total=((U-U/max(1,over))*fresh(free*1e3)/LINGER+U*SEEP+gain*LOSS)*slow*(1-.95*hush),share=.2*fresh(free/2.5)*(1-hush)
  const paid={bolts:total*share,ground:total*.1,lift:total*.078,sound:total*.002,light:0,total};paid.light=max(0,total-paid.bolts-paid.ground-paid.lift-paid.sound)
  // A ball of glowing air hums with one half wave across it, so a wide halo is deep. Its slow clock lowers it further.
  const hz=AIR/(2*halo)*clock,watts=paid.sound*air,db=watts>0?10*log10(watts/(4*PI*100)/1e-12)+heardAs(hz):-Infinity
  // Light climbing out of a slow place is fewer, redder and spread thinner: its brightness falls as the fourth power of the clock (Liouville).
  const bright=clamp(log10(1+paid.light/(4*PI*halo*halo)*slow/10)/5)
  const one={x:b.x,size,air,breaks:limit,edge,volts:edge*size,halo,reach,gap,fold,clock,hush,paid,
    hum:{hz,watts,gain:clamp((db-20)/90),far:watts>0?min(2000,10*Math.pow(10,(db-45)/20)):0},glow:{bright,radius:halo,far:reach,shift:0},strikes:2.8*fresh(free/2.5)*clock*(1-hush)}
  one.glow.shift=clockAt([one],[b.x[0]+halo,b.x[1],b.x[2]])
  one.lens={m:fold/(C*C),hold:HOLD,size,bend:bend(one,2*size)}
  one.lift=lifting(one,b,ground,g);one.ground=pulseOf(paid.ground/3,max(0,b.x[1]-ground.y),ground.mat,clock,g)
  one.music=leaning(one,b,air);return one
}
// A stone on the ground takes charge from the field and is pushed by it: 1.3685 times 4 pi eps r^2 E^2 (Lebedev and Skal'skaya, 1962). It lifts when that beats its weight.
const lightest=(field,density,g)=>4.1055*EPS*field*field/(density*g)
const densityOf=mat=>mat?materialOf(mat).density:1000
function lifting(one,b,ground,g){
  const h=max(.3,b.x[1]-ground.y),still=1-one.hush,E=min(one.breaks,2*one.edge*Math.pow((one.size/max(h,one.size)),2)),d=densityOf(ground.mat)
  const need=sqrt(d*g*5e-5/(4.1055*EPS)),far=cbrt(2*one.edge*Math.pow(one.size,2)*h/need),up=r=>{const l=hypot(h,r);return pull(one,l)*one.clock*one.clock*h/l-g}
  let ring=0;if(still>0&&up(0)>0){let a=0,z=caps.reach;for(let i=0;i<22;i++){const m=(a+z)/2;if(up(m)>0)a=m;else z=m}ring=a*still}
  // The sea stands where its height weighs as much as the depth above it, and no higher than the body that lifts it.
  return {dust:far>h?min(caps.reach,sqrt(far*far-h*h))*still:0,grain:lightest(E,d,g)*still,ring,tide:min(h,Math.pow(one.clock,2)*depth(one,h)/g)*still}
}
// A pulse opens a ring of cracks out to where each face gets less than its toughness. The slab rings as a free bar a fifth as thick as it is long.
// On open sea the same pulse makes a ripple, counted as far as it still stands a centimetre high.
function pulseOf(joules,h,mat,clock,g){
  const m=mat?materialOf(mat):null,R=m?sqrt(joules/(24*PI*m.toughness)):sqrt(2*joules/(PI*1000*g*1e-4)),wide=R>h?min(caps.reach,sqrt(R*R-h*h)):0
  return {crack:m?wide:0,ripple:m?0:wide,hz:(m?.2056*sqrt(m.young/m.density)/max(.05,R):sqrt(g/(TAU*max(1,R/6))))*clock,joules,mat}
}
// How the music leans in: a root in the key, tension, beats a second, how much air is left in the mix, and a silence held.
function leaning(one,b,air){
  const deep=1-exp(-log10(1+b.charge/1e6)/2),drive=fresh(2*max(0,b.rate)/max(b.charge,1e6)),still=Math.pow(1-one.clock,4),silence=1-(1-one.hush)*(1-still)
  const tension=clamp((1-(1-.6*deep)*(1-.5*drive*deep)*(1-.9*b.brink))*sqrt(one.clock))
  return {root:tune(octave(b.note||one.hum.hz,52)),tension,pulse:1.6*(1+.8*drive*deep)*one.clock*(1-one.hush),air:air*(1-.6*tension)*(1-.9*silence),silence}
}

// Two charged bodies. Like pushes like when their notes are in step. Out of step they draw in. The force is the same on both (Coulomb, 1785).
// phase is how far apart their notes are, in radians. push is in newtons along the line, positive is apart.
export function between(p,q,phase=0){
  const far=apart(p.x,q.x),U=sqrt(p.volts*q.volts*p.size*q.size)*p.clock*q.clock,push=4*PI*EPS*U*sqrt(p.volts*q.volts*p.size*q.size)*cos(phase)/(far*far+.25*Math.pow((p.size+q.size),2))
  // The voltage between two notes is the gap between two turning arrows. A spark needs a sixth of the breaking field all the way across.
  const volts=hypot(p.volts-q.volts*cos(phase),q.volts*sin(phase)),lit=p.edge>p.breaks||q.edge>q.breaks
  return {far,push,volts,jumps:lit&&volts/max(.1,far-p.size-q.size)>=max(p.breaks,q.breaks)/6}
}

// How much a leader is drawn to a thing: how freely its charge can move, times how sharp it is. Metal moves all of it.
const shift=[80,7,2,3,Infinity,Infinity,6,3.2] // handbook permittivity by block id: water, glass, cedar, paper, bronze, steel, stone, ice
export function tempt(mat,tip=1){num(mat,0,7,'mat');num(tip,1,1e4,'tip');const e=shift[mat],free=e===Infinity?1:(e-1)/(e+2);return free*free*(1+log2(min(12,tip)))/(1+log2(12))}

// A bolt grows one short step at a time, most often where the field is steepest (Niemeyer, Pietronero and Wiesmann, 1984), without a grid (Kim and others, 2007).
// from is the middle of the body. lures are [{at, pull}]. grow(n) adds up to n points and says when it is done.
export function bolt({from,out=null,size=1,reach,lures:aims=[],seed=1,most=caps.points}){
  const c=spot(from,'from'),r=dice(num(seed,0,4294967295,'seed'));num(size,.01,1e4,'size');num(reach,.01,1e5,'reach');num(most,2,caps.points,'most');aims=tempting(aims)
  const ends=aims.map(l=>({...l,far:max(.1,apart(l.at,c)-size)})),best=ends.reduce((a,l)=>!a||l.pull/l.far>a.pull/a.far?l:a,null)
  let way=out?spot(out,'out'):best?best.at.map((v,k)=>v-c[k]):[r()-.5,r()-.5,r()-.5];const w=hypot(...way)||1;way=way.map(v=>v/w)
  const span=best?best.far:max(.2,reach-size),cell=clamp(span/11,.06,9),limit=max(reach,...ends.map(l=>l.far+size))*1.12,root=c.map((v,k)=>v+way[k]*size)
  const points=[root],up=[-1],main=[],taken=new Set(),X=[],at=(i,j,k)=>(i+128)+256*((j+128)+256*(k+128))
  const q={points,up,main,cell,hit:-1,done:false,grow}
  function open(i,j,k,n){ // the free places next to a new point
    for(let c1=-1;c1<=1;c1++)for(let b1=-1;b1<=1;b1++)for(let a1=-1;a1<=1;a1++){
      const u=i+a1,v=j+b1,s=k+c1,key=at(u,v,s);if(taken.has(key)||max(abs(u),abs(v),abs(s))>120)continue
      const p=[root[0]+(u+(r()-.5)*.6)*cell,root[1]+(v+(r()-.5)*.6)*cell,root[2]+(s+(r()-.5)*.6)*cell],d=apart(p,c);if(d<size*1.01||d>limit)continue
      taken.add(key);let lean=-.35*size/d;for(const l of ends)lean+=l.pull*DRAW*l.far/(apart(l.at,p)+.25*l.far) // the field of the body itself, and of what waits across the gap: steeper the closer it is
      let own_=0;for(const e of points)own_+=1-cell*.5/max(cell*.5,apart(e,p))
      X.push({u,v,s,p,by:n,lean,self:own_})
    }
  }
  function grow(n){
    if(q.done)return true
    if(points.length===1&&!X.length){taken.add(at(0,0,0));open(0,0,0,0)}
    while(n-->0&&!q.done){
      if(!X.length||points.length>=most){finish(-1);break}
      let lo=Infinity,hi=-Infinity;const N=points.length;for(const e of X){const f=e.self/N+e.lean;e.f=f;if(f<lo)lo=f;if(f>hi)hi=f}
      let sum=0;const wide=hi-lo||1;for(const e of X){const u=(e.f-lo)/wide;sum+=e.w=u*u*u*u*u*u+1e-9}
      let t=r()*sum,i=0;while(i<X.length-1&&(t-=X[i].w)>0)i++
      const e=X[i];X[i]=X[X.length-1];X.pop();points.push(e.p);up.push(e.by);const n1=points.length-1
      for(const o of X)o.self+=1-cell*.5/max(cell*.5,apart(e.p,o.p))
      const hit=ends.findIndex(l=>l.pull>0&&apart(l.at,e.p)<cell*1.75);if(hit>=0){if(points.length<most){points.push([...ends[hit].at]);up.push(n1)}finish(hit)}else open(e.u,e.v,e.s,n1)
    }
    return q.done
  }
  function finish(hit){ // the path that carries the light: from the end back to the body
    q.done=true;q.hit=hit;let i=points.length-1;if(hit<0){let far=0;points.forEach((p,k)=>{const d=apart(p,c);if(d>far){far=d;i=k}})}
    for(let k=0;k<points.length;k++)main[k]=false;while(i>=0){main[i]=true;i=up[i]}
  }
  return  keep_(q,()=>({set:[from,out,size,reach,aims,seed,most,way],held:[c,r,ends,best,w,span,cell,limit,root,points,up,main,taken,X,q]}),v_=>{[from,out,size,reach,aims,seed,most,way]=v_})
}

// Light that can fill the screen passes here. It starts to rise at most once in .36 seconds, so never more than three times in one. Calm keeps every change under a tenth.
// Give each gate one clock: call it once per step with the step's length and the light you want, 0 to 1. A tick that is no length of time counts as none.
export function gate({calm=false}={}){
  let out=0,since=9,rising=false;const top=calm?.09:1
  return  keep_((dt,want)=>{
    dt=dt>0&&dt<Infinity?dt:0;since+=dt;const w=clamp(Number.isFinite(want)?want:0)*top
    if(w>out+.01){if(!rising&&since>=caps.flash){rising=true;since=0}if(rising)out=min(w,out+dt*(calm?.4:14))}
    else{rising=false;out=max(w,out-dt*(calm?.1:4))}
    return out
  },()=>({set:[calm,out,since,rising],held:[top]}),v_=>{[calm,out,since,rising]=v_})
}

// The highest thing below a place, in the arena's own grid: {y metres, mat}. mat 0 is the sea.
export function under(grid,x){
  const s=grid.cell,i=floor(x[0]/s+grid.X/2),k=floor(x[2]/s+grid.Z/2);if(!grid.inside(i,0,k))return {y:0,mat:0}
  for(let j=min(grid.Y-1,floor(x[1]/s));j>=0;j--){const id=grid.get(i,j,k)&7;if(id)return {y:(j+1)*s,mat:id}}
  return {y:0,mat:0}
}
// Roofs and spires a bolt may choose, best first. A post standing n blocks clear of its neighbours sharpens the field at its tip by 1 + 2n. Call it a few times a second, not every step.
export function lures(grid,x,reach){
  spot(x,'x');num(reach,.1,1e5,'reach');const s=grid.cell,R=min(24,ceil(min(reach,48)/s)),i=floor(x[0]/s+grid.X/2),k=floor(x[2]/s+grid.Z/2),top=min(grid.Y-1,floor(x[1]/s)+R),foot=max(0,floor(x[1]/s)-R),out=[]
  for(let c=-R;c<=R;c++)for(let a=-R;a<=R;a++){
    const u=i+a,w=k+c;if(!grid.inside(u,0,w))continue
    let j=top;while(j>=foot&&!grid.get(u,j,w))j--;if(j<foot||j===top)continue
    const at=[(u+.5-grid.X/2)*s,(j+1)*s,(w+.5-grid.Z/2)*s],far=apart(at,x);if(far>reach)continue
    let n=0;while(n<6&&j-n>=0&&grid.get(u,j-n,w)&&!grid.get(u+1,j-n,w)&&!grid.get(u-1,j-n,w)&&!grid.get(u,j-n,w+1)&&!grid.get(u,j-n,w-1))n++
    const mat=grid.get(u,j,w)&7;out.push({at,mat,pull:tempt(mat,1+2*n),far})
  }
  return out.sort((a,b)=>b.pull-a.pull||a.far-b.far).slice(0,caps.lures)
}

// The living part: phases, bolts, stones and rings, one step at a time.
// step(bodies, dt, {g, air, floor: one or a list, lures, ear}) returns the frame. Leave lures out to keep the last ones.
export function aura({seed=1,calm=false}={}){
  num(seed,0,4294967295,'seed');const r=dice(seed),shine=gate({calm}),mem=new Map(),B=[],S=[],K=[];let aims=[],time=0,number=0,root=0,next=0,waits=0
  const frame={time:0,bodies:[],pairs:[],push:[],bolts:B,stones:S,cracks:K,light:0,music:{root:73.416,tension:0,pulse:0,air:1,silence:0,beat:0,together:1},events:[]}
  frame.clockAt=x=>clockAt(frame.bodies,x);frame.pullAt=x=>pullAt(frame.bodies,x)

  function meet(list,dt){ // who is here, and how fast each is drawing in
    if(!Array.isArray(list)||list.length>caps.bodies)throw new RangeError('at most '+caps.bodies+' bodies')
    const here=new Set(),out=list.map((raw,i)=>{
      const b=guest(raw),id=own(raw,'id')??i;if(!(Number.isSafeInteger(id)||typeof id==='string'&&id.length>0&&id.length<=40))throw new TypeError('an id is a whole number or a short word')
      if(here.has(id))throw new RangeError('two bodies share the id '+id);here.add(id)
      let m=mem.get(id);if(!m){m={turn:r()*TAU,due:r()*.6,beat:r(),bolts:0,soil:0,last:b.charge,rate:0,rise:0};mem.set(id,m)}
      if(own(raw,'rate')===undefined&&dt>0){m.rate+=((b.charge-m.last)/dt-m.rate)*fresh(dt/.25);b.rate=clamp(m.rate,0,1e18)}
      m.last=b.charge;return {id,m,b}
    })
    for(const id of mem.keys())if(!here.has(id))mem.delete(id)
    return out
  }
  // Notes pull on each other as far as one field reaches into the other: near ones fall into step, far ones only beat (Adler, 1946, and Kuramoto, 1975).
  function listen(G,F,dt){
    const n=F.length;frame.pairs=[];frame.push=F.map(()=>[0,0,0]);if(!n)return
    const lead=F.reduce((a,f,i)=>f.edge>F[a].edge?i:a,0),tone=i=>G[i].b.note||F[i].hum.hz,ref=max(tone(lead),octave(tone(lead),28)),hz=F.map((_,i)=>octave(tone(i),ref)),turn=hz.map(h=>TAU*(h-hz[lead])),was=G.map(o=>o.m.turn),spin=turn.map(()=>0)
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
      const p=F[i],q=F[j];if(!p.edge||!q.edge)continue
      const far=apart(p.x,q.x);if(far>caps.reach)continue
      const phase=was[j]-was[i],s=sin(phase);spin[i]+=TAU*hz[i]/6*min(1,q.edge*Math.pow((q.size/far),2)/p.edge)*s;spin[j]-=TAU*hz[j]/6*min(1,p.edge*Math.pow((p.size/far),2)/q.edge)*s
      const w=between(p,q,phase);for(let k=0;k<3;k++){const f=(q.x[k]-p.x[k])/max(far,1e-6)*w.push;frame.push[i][k]-=f;frame.push[j][k]+=f}
      frame.pairs.push({a:i,b:j,phase,...w})
    }
    for(let i=0;i<n;i++){spin[i]=turn[i]+clamp(spin[i],-60,60);G[i].m.turn+=spin[i]*dt;F[i].hum.now=octave(max(1e-9,hz[i]+(spin[i]-turn[i])/TAU),max(1e-9,F[i].hum.hz))}
    for(const p of frame.pairs){p.beat=abs(spin[p.a]-spin[p.b])/TAU;p.together=(1+cos(p.phase))/2}
  }
  function strike(G,F,floors,dt){
    let left=caps.step
    for(const q of B){ // leaders grow, then the light runs back and fades
      const slow=mem.has(q.by)?q.slow:1
      if(!q.done){q.owed=min(8,q.owed+dt*480*slow);const n=min(left,floor(q.owed));if(n>0){left-=n;q.owed-=n;if(q.grow(n)){const l=q.aims[q.hit],full=q.hit>=0;q.to=full?l.to??-1:-1;q.kind=full?l.kind:'air';q.heat=(full?1:.35)*(calm?.5:1);q.mat=full?l.mat??0:0
        if(full)frame.events.push({type:q.to===-1?'strike':'arc',at:[...q.points.at(-1)],from:[...q.points[0]],by:q.by,to:q.to,kind:q.kind,mat:q.mat,energy:q.energy})}}}
      else q.heat*=exp(-dt*slow/.17)
    }
    for(let i=B.length-1;i>=0;i--)if(B[i].done&&B[i].heat<.03)B.splice(i,1)
    const line=F.map((f,i)=>{const m=G[i].m;m.due+=(calm?min(1,f.strikes):f.strikes)*dt;m.bolts+=f.paid.bolts*dt;return i}).sort((a,b)=>G[b].m.due-G[a].m.due||a-b) // who has waited longest goes first
    line.forEach(i=>{
      const f=F[i],{m,b,id}=G[i],often=f.strikes;if(m.due<1||!often||B.length>=caps.bolts)return
      const E=m.bolts;m.due=0;m.bolts=0;const fl=floors[i],near=[]
      for(const l of aims)if(l.pull>0&&apart(l.at,f.x)-f.size<=f.gap*min(1,sqrt(l.pull)))near.push({...l,kind:'lure'})
      const h=b.x[1]-fl.y,soil=tempt(fl.mat,1);if(h>f.size&&h-f.size<=f.gap*sqrt(soil))near.push({at:[b.x[0]+(r()-.5)*h*.6,fl.y,b.x[2]+(r()-.5)*h*.6],pull:soil,kind:'ground',mat:fl.mat})
      for(const p of frame.pairs)if((p.a===i||p.b===i)&&p.jumps){const j=p.a===i?p.b:p.a;near.push({at:[...F[j].x],pull:clamp(p.volts/f.volts,0,2),kind:'arc',to:G[j].id})}
      near.sort((a,c)=>c.pull/apart(c.at,f.x)-a.pull/apart(a.at,f.x));near.length=min(near.length,8)
      const forks=calm?1:min(caps.bolts-B.length,1+floor(2.2*fresh(Math.pow((f.edge/f.breaks),2)/9)))
      for(let k=0;k<forks;k++){const mine=k?near.filter((_,z)=>z%forks===k):near,q=bolt({from:f.x,size:f.size,reach:max(f.reach,f.size*1.6),lures:mine.map(({at,pull:p})=>({at,pull:p})),seed:floor(r()*4294967295)})
        Object.assign(q,{number:number++,by:id,to:-1,kind:'air',mat:0,aims:mine,energy:E/forks,heat:calm?.2:.3,owed:0,slow:f.clock});B.push(q);frame.events.push({type:'leader',at:[...q.points[0]],by:id,energy:q.energy})}
    })
  }
  // Loose things rise when the push beats their weight, in their own slow time, and only as fast as the fighter pays for the lift.
  function raise(G,F,floors,g,dt){
    const most=max(6,floor(caps.stones/max(1,F.filter(f=>f.lift.ring||f.lift.grain>4e-4).length))),byId=new Map(G.map((o,i)=>[o.id,i])),count=new Map();for(const s of S)count.set(s.by,(count.get(s.by)??0)+1)
    F.forEach((f,i)=>{
      const {m,b,id}=G[i],{ring,dust,grain}=f.lift;if(f.hush>.2||!f.paid.lift||!(ring>0||grain>4e-4))return
      m.rise=min(2,m.rise+dt*f.clock*(8+min(24,ring*2)));while(m.rise>=1){m.rise--;if(S.length>=caps.stones||(count.get(id)??0)>=most)break
        const h=max(.3,b.x[1]-floors[i].y),R=max(ring,min(dust,4*h))*sqrt(r()),a=r()*TAU,l=hypot(R,h),big=pull(f,l)*Math.pow(f.clock,2)*h/l>g*1.02,E=min(f.breaks,2*f.edge*Math.pow(f.size,2)*h/Math.pow(l,3)),fit=lightest(E,densityOf(floors[i].mat),g),u=r()
        const s=big?.04+.26*u*u*u:fit*(.4+.5*u);if(s<2e-4)continue
        count.set(id,(count.get(id)??0)+1);S.push({x:[b.x[0]+cos(a)*R,floors[i].y,b.x[2]+sin(a)*R],v:[0,0,0],size:s,mass:4/3*PI*Math.pow(s,3)*densityOf(floors[i].mat),mat:floors[i].mat,by:id,age:0,floor:floors[i].y,sign:1})}
    })
    const bill=F.map(()=>0)
    for(const s of S){
      const i=byId.get(s.by),f=i===undefined?null:F[i];s.t=dt*clockAt(F,s.x);s.a=[0,0,0];if(!f)continue
      const d=apart(f.x,s.x),k=f.hush;s.a=pullAt(F,s.x);const E=min(f.breaks,f.edge*Math.pow((f.size/max(d,f.size)),2)),e=min(400,g*lightest(E,densityOf(s.mat),g)/s.size)*s.sign/max(d,.1);for(let q=0;q<3;q++)s.a[q]+=(f.x[q]-s.x[q])*e
      // Reading: at the brink the pull is held to exactly the weight of what it holds, so nothing rises and nothing falls.
      if(k>0)for(let q=0;q<3;q++)s.a[q]=s.a[q]*(1-k)+(q===1?g*k:0)
      const v=s.a[0]*s.v[0]+s.a[1]*s.v[1]+s.a[2]*s.v[2],aa=Math.pow(s.a[0],2)+Math.pow(s.a[1],2)+Math.pow(s.a[2],2);s.w=max(0,s.mass*(v*s.t+(aa-s.a[1]*g)*s.t*s.t/2));bill[i]+=s.w
    }
    const part=bill.map((w,i)=>w>0?min(1,F[i].paid.lift*dt/w):1)
    for(let n=S.length-1;n>=0;n--){
      const s=S[n],i=byId.get(s.by),f=i===undefined?null:F[i],k=f?part[i]:0,t=s.t,hard=f?hypot(...s.a)+g:g
      for(let q=0;q<3;q++){const a=s.a[q]*k-(q===1?g:0),v=s.v[q]+a*t;s.x[q]+=(s.v[q]+v)/2*t;s.v[q]=v}
      const drag=1/(1+t*((f?hard/12:.05)+(f?f.hush*8:0)));for(let q=0;q<3;q++)s.v[q]*=drag // the glow is thick: nothing in it drifts faster than about 12 m/s
      if(f){const d=apart(s.x,f.x),shell=max(f.halo,f.size+.5)*1.08;if(d<shell){const u=s.x.map((v,q)=>(v-f.x[q])/max(d,1e-6)),into=u[0]*s.v[0]+u[1]*s.v[1]+u[2]*s.v[2];if(into<0)for(let q=0;q<3;q++)s.v[q]-=u[q]*into*1.3;s.sign=-1}else if(d>shell*2.2)s.sign=1} // a touched stone takes the body's own charge and is pushed off again (Franklin's bells)
      s.age+=t;delete s.a;delete s.w;delete s.t;if(s.x[1]<=s.floor&&s.v[1]<=0&&s.age>.05||s.age>12||s.x[1]<s.floor-1){S[n]=S[S.length-1];S.pop()}
    }
  }
  function ring(G,F,floors,g,dt){ // each beat spends what was saved for the ground since the last one
    for(let i=K.length-1;i>=0;i--){K[i].age+=dt;if(K[i].age>1.6)K.splice(i,1)}
    F.forEach((f,i)=>{const {m,b,id}=G[i],fl=floors[i];m.soil+=f.paid.ground*dt;m.beat+=f.music.pulse*dt;if(m.beat<1)return;m.beat%=1
      const w=pulseOf(m.soil,max(0,b.x[1]-fl.y),fl.mat,f.clock,g),radius=w.crack||w.ripple;m.soil=0;if(!(radius>.05))return
      const e={at:[b.x[0],fl.y,b.x[2]],radius,hz:w.hz,energy:w.joules,mat:fl.mat,by:id};if(K.length>=caps.cracks)K.shift();K.push({...e,age:0});frame.events.push({type:'ring',...e})})
  }
  function sing(F,ear,dt){
    const m=frame.music,w=F.map(f=>f.edge?1/(1+Math.pow((ear?apart(ear,f.x):0),2)/Math.pow((40+6*f.reach),2)):0),all=k=>1-F.reduce((n,f,i)=>n*(1-w[i]*f.music[k]),1);let lead=-1;F.forEach((f,i)=>{if(w[i]&&(lead<0||f.volts*w[i]>F[lead].volts*w[lead]))lead=i})
    m.tension=all('tension');m.silence=all('silence');m.air=F.reduce((n,f,i)=>min(n,1-w[i]*(1-f.music.air)),1);m.pulse=lead<0?0:F[lead].music.pulse
    const want=lead<0?73.416:F[lead].music.root;if(!root)root=want;if(want===root)waits=0;else if(want!==next){next=want;waits=0}else if((waits+=dt)>.6){root=want;waits=0};m.root=root // a new root must be meant for more than half a second
    const p=frame.pairs.reduce((a,q)=>!a||abs(q.push)>abs(a.push)?q:a,null);m.beat=p?p.beat:0;m.together=p?p.together:1
  }
  function step(bodies,dt,world={}){
    num(dt,0,.1,'dt');const w=place(world),ground=own(world,'floor'),G=meet(bodies,dt),floors=G.map((_,i)=>footing(Array.isArray(ground)?ground[i]:ground)),ear=own(world,'ear')===undefined?null:spot(world.ear,'ear')
    if(own(world,'lures')!==undefined)aims=tempting(world.lures)
    time+=dt;frame.time=time;frame.events=[];const F=frame.bodies=G.map((o,i)=>{const f=sense(o.b,w,floors[i]);f.id=o.id;return f})
    listen(G,F,dt);strike(G,F,floors,dt);raise(G,F,floors,w.g,dt);ring(G,F,floors,w.g,dt);sing(F,ear,dt)
    frame.light=shine(dt,B.reduce((n,q)=>q.done&&q.hit>=0?max(n,Math.pow(q.heat,2)*clamp(log10(1+q.energy)/6)):n,0));return frame
  }
  return  keep_({step,frame},()=>({set:[seed,calm,aims,time,number,root,next,waits],held:[r,shine,mem,B,S,K,frame]}),v_=>{[seed,calm,aims,time,number,root,next,waits]=v_})
}
