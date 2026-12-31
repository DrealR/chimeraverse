// What everybody carries instead of a blade of light (keeper: Ra). It draws only: who holds what is the table's (kit.mjs), who lost it
// is the arena's (drops.mjs). Rule: a thing lies on the arena's own line, from the hand toward the place the blow lands. Where the thing
// ends sooner, a stroke of dust through the air shows the rest. Mass: moulds that were there already, few, big and easy to tell apart.
import {at,aim,shift,tilt} from '../harbor/rush-frames.mjs'
import {remember,between,meet,crossings,pure} from '../blades/light.mjs'
import {drawPalm} from '../../ownlight.mjs'
const {hypot,min,max,sin,cos,PI,acos,atan2,ceil}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2])
const tint=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],clamp=(x,a=0,b=1)=>max(a,min(b,x)),smooth=t=>t*t*(3-2*t),spot=p=>({x:p[0],y:p[1],z:p[2]})
export const DUST=[.62,.56,.47],LONG=1.9,NEAR=75,REST=.34,LIFE=.55 // the colour of stirred air · m a thing is long on the floor · m · s between two knocks of one pair · s a splinter is seen
const BOTH=new Set(['staff','sticks','hook']) // these are in two hands. Of everything else there is one
const OPEN=new Set(['palm','arm']) // nothing that could knock against anything
const wood=0xa87040,pale=0xd3a566,dark=0x4a3222,iron=0x77828f,steel=0xd3dbe4,gold=0xecb646,bronze=0xc98a3c

const still=(row,i)=>!!row.kept&&row.seat===i // still in the hand it was in before there was a table
/** The row of what this body truly holds, or null: an empty hand, or a round from before the table. */
export function holding(g,f){
 if(!g?.gear||!f)return null
 const h=f.arms?.holds,n=!h?f.i:h[0]>=0?h[0]:h[1]
 return n<0?null:g.thing(n)
}
/** Before a suit or a visitor is drawn: what is in its hands. bare: no hilt there. lone: somebody else's light, and there is only one of it. */
export function outfit(a,g,f){
 a.gear=g.gear??0;const own=holding(g,f)
 a.ware=own&&!own.light?own:null;a.lone=!!own?.light&&own.seat!==f.i;a.bare=!!a.gear&&(!own?.light||a.lone)
 a.fore=!!a.ware&&!BOTH.has(own.thing)&&!OPEN.has(own.thing)&&!still(own,f.i) // one hand holds it: that hand goes ahead in flight (sky-body.mjs)
 if(a.gear)a.rig.beams.forEach((b,k)=>{b.slot=k});return a
}

// In a blow her leaves fly as far as it lands.
const leaves=(h,g,s)=>{for(let k=0;k<4;k++)h.stamp('flange','flex',0xfff4d6,tilt(shift(g,(k%2?.12:-.12)*s,(.7+k*.42)*s,0),.5*k,.9*k,.4),.3*s,.03*s,.42*s)}
/** One thing. `g`: a frame in the hand, y along the thing, z over the knuckles. `long`: m from the hand to its end. `slot`: the how-many-eth hand. */
export function drawThing(h,thing,g,{long=LONG,s=1,slot=0,live=false,cold=false}={}){
 if(slot>1||slot&&!BOTH.has(thing))return
 const L=long/s,put=(shape,m,c,b,w,l=w,d=w,x=0,y=0,z=0)=>h.stamp(shape,m,c,b,s*w,s*l,s*d,s*x,s*y,s*z)
 const rod=(from,to,w,c,m='flex',shape='axle',d=w)=>put(shape,m,c,g,w,to-from,d,0,(from+to)/2,0)
 const face=(y,z=0)=>({...shift(g,0,y*s,z*s),yx:-g.zx,yy:-g.zy,yz:-g.zz,zx:g.yx,zy:g.yy,zz:g.yz}) // a round thing that looks the way the blow goes
 switch(thing){
 case 'stick':rod(-.45,L,.19,wood,'flex','branch');rod(-.2,.16,.15,dark);break
 case 'stone':put('pearl','flex',0x9b9284,g,.52,.44,.46,0,.10,.05);put('pearl','flex',0x7f776b,g,.36,.34,.36,.12,.20,.02);break
 case 'staff':rod(slot?.3:-.9,L,.16,0x9fb0c2,'chrome');rod(L-.34,L,.25,bronze,'chrome');put('flange','chrome',iron,g,.27,.09,.27,0,L-.4,0);break
 case 'sticks':rod(-.3,L,.15,pale);rod(-.22,.24,.19,0x8c2f2a);put('pearl','flex',pale,g,.17,.17,.17,0,L,0);break
 case 'hook':{
   if(slot){for(const k of [0,1,2])put('hoop','flex',0xd8bd8a,tilt(shift(g,0,-.1*s,(.1+.05*k)*s),0,.25*k,0),.26,.34,1);break} // the coil in the other hand
   // The rope hangs while nothing happens and is taut in a blow.
   const end=L-.62,sag=live?.02:.24,P=t=>{const p=at(g,0,(t*(end+.5)-.5)*s,0);p.y-=sag*s*4*t*(1-t);return p}
   for(let k=0;k<5;k++)h.bar(P(k/5),P((k+1)/5+.02),.085*s,0xd8bd8a,'flex',.085*s,'axle')
   const b=shift(g,0,(L-.31)*s,0);put('sickle','chrome',steel,b,3.6,.86,1.35,0,0,.1);put('pearl','chrome',iron,b,.2,.2,.2,0,-.40,0);break
 }
 case 'mirror':{
   rod(-.34,.36,.1,gold,'chrome');const m=shift(g,0,.86*s,0)
   put('dish','chrome',0xe6f3fb,m,.5,.56,.45);put('hoop','chrome',gold,m,.52,.58,2);put('pearl','chrome',gold,m,.16,.16,.12,0,.62,0);break
 }
 case 'shield':{
   const m=face(.2);put('planks','flex',0x2f6aa0,m,.66,.66,1.3);put('hoop','chrome',steel,m,.66,.66,2);put('pearl','chrome',steel,m,.3,.3,.26,0,0,.09);break
 }
 case 'branch':
   rod(-.45,L-.05,.2,dark,'flex','branch');put('twigs','flex',dark,g,1.2,L*.8,1.2,0,L*.4,0)
   if(!cold){put('flame','beacon',0xff5412,g,.5,.98,.5,0,L-.16,0);put('flame','beacon',0xffa81e,g,.32,.5,.32,0,L-.16,0)}break
 case 'book':{
   const b=shift(g,0,.2*s,.06*s);put('volume','flex',0x8e2433,b,1.6);put('pages','flex',0xfff4d6,b,1.6);put('beam','chrome',gold,b,.07,.07,.95,0,-.02,0)
   if(live)leaves(h,g,s);break
 }
 case 'sword':rod(.2,L,.34,steel,'chrome','edge',.1);rod(.3,L*.72,.07,iron,'chrome','pin',.12)
   put('cap','chrome',gold,g,.86,.15,.2,0,.2,0);rod(-.5,.14,.12,0x5a3420);put('pearl','chrome',gold,g,.24,.24,.2,0,-.58,0);break
 case 'rapier':rod(.1,L,.13,steel,'chrome','edge',.09);put('dish','chrome',0xb9c4cf,face(.2),.3,.3,-.9);put('cap','chrome',0xb9c4cf,g,.7,.06,.08,0,.1,0)
   rod(-.34,.1,.1,0x1c1c22);put('pearl','chrome',0xb9c4cf,g,.16,.16,.16,0,-.4,0);break
 case 'spear':rod(-1.2,L-.5,.12,0x9a6a3c);rod(L-.58,L,.34,0xf0c46a,'chrome','leaf',.34);put('flange','chrome',bronze,g,.19,.16,.19,0,L-.56,0);rod(-1.34,-1.14,.13,bronze,'chrome');break
 case 'axe':rod(-.4,L,.13,0x6d4326);put('axe','chrome',steel,shift(g,0,(L-.24)*s,.03*s),4.2,1.05,1.5);put('cap','chrome',iron,g,.2,.3,.26,0,L-.24,0);put('thorn','chrome',iron,tilt(shift(g,0,(L-.24)*s,-.24*s),-PI/2,0,0),.17,.34,.17);break
 case 'quarterstaff':rod(-L*.7,L,.16,0xb98449);for(const [p,q] of [[-L*.7-.02,-L*.7+.24],[L-.24,L+.02]])rod(p,q,.2,iron,'chrome');break
 case 'iron':rod(-L*.7,L,.17,0xc8281c);for(const [p,q] of [[-L*.7,-L*.7+.5],[L-.5,L]])rod(p,q,.23,0xffc62e,'chrome');break
 case 'arm':rod(-.5,.62,.24,iron,'chrome','pin');for(const y of [-.46,.1,.58])put('flange','chrome',steel,g,.34,.12,.34,0,y,0);break
 case 'light':rod(-.36,.12,.15,0x5b6676,'chrome');put('flange','chrome',0x8a95a3,g,.24,.08,.24,0,.12,0);break // its handle; the blade is drawn as light
 }
}
/** The things of one suit, each on the line of its own beam. */
export function wear(h,a){
 const r=a.rig,s=r.scale||1
 for(const [i,b] of r.beams.entries()){
   if(!b.lit)continue
   const slot=b.slot??i,g=aim(b.base,b.tip,r.angle,0),back=(a.kind!==1?.219:slot?.342:.37)*s;if(!(g.d>.001))continue // how far a beam starts from its hand (rush-motion.mjs)
   drawThing(h,a.ware.thing,shift(g,0,-back,0),{long:back+g.d*a.ware.reach,s,slot,live:!!b.live,cold:!a.alive})
 }
}
/** The thing of a visitor, in the right hand: what strikes is what you see. */
export function hold(h,a,g){
 const name=a.ware?.thing??(a.lone?'light':null),b=a.rig.beams?.[0],s=a.rig.scale||1
 if(!name||!b)return
 if(a.ware&&still(a.ware,a.id)){if(name==='book'&&b.live)leaves(h,g,s);return} // it is drawn with them, where it always was
 h.tie?.('own');drawThing(h,name,g,{long:hypot(b.tip.x-g.x,b.tip.y-g.y,b.tip.z-g.z)*(a.ware?.reach??1),s,live:!!b.live,cold:!a.alive})
}
/** A thing that stands for itself in the list of the round: in the hand of somebody drawn as skin, on the floor, or in splinters. */
export function drawWare(h,w){
 if(w.chips){for(const c of w.chips)h.stamp(c.shape,c.finish,c.color,c.g,...c.size);return}
 const g=aim(spot(w.from),spot(w.to),w.yaw??0,0);if(!(g.d>.001))return
 const o={long:g.d*(w.reach??1),s:w.s??1,live:!!w.live,cold:!!w.cold};drawThing(h,w.thing,g,o)
 if(w.pair&&w.thing==='sticks')drawThing(h,w.thing,shift(g,.34*o.s,0,0),{...o,slot:1})
}

const dim=pen=>({glow:(...q)=>pen.glow(...q)}) // an ember in a hand lights nothing round it: thirty lamps would
/** A blow through the air. Dust, not light: dim, no bar, no heart, and it runs the whole way the blow lands. */
export function swing(pen,{base,tip,body,time,size=1,hot=false,d=0,calm=false,phone=false,memory}){
 if(!memory)return
 if(d>NEAR){memory.length=0;if(hot)pen.glow(base,tip,.3*size,5,...tint(DUST,.5));return}
 remember(memory,time,body,base,tip);if(!hot||memory.length<2)return
 const l=len(sub(tip,base)),rows=phone||d>38?2:3
 for(let k=1;k<memory.length;k++){
  const p=memory[k-1],q=memory[k],turn=acos(clamp(dot(sub(p.z,p.a),sub(q.z,q.a))/((len(sub(p.z,p.a))||1)*(len(sub(q.z,q.a))||1)),-1,1)),steps=clamp(ceil(turn/.2),1,phone?2:5)
  let from=p
  for(let s=1;s<=steps;s++){
   const u=s/steps,to=s===steps?q:between(p,q,u),age=clamp((time-(p.t+(q.t-p.t)*u))/.12),fade=(1-age)*(1-age)*(calm?.4:1)
   for(let r=0;r<rows;r++){const y=1-r/rows*.62;pen.glow(add(add(body,from.a),sub(from.z,from.a),y),add(add(body,to.a),sub(to.z,to.a),y),l*.31/rows*2.1,5,...tint(DUST,(.40-.18*r/rows)*fade))}
   from=to}}
}
/** Light in the open hands of a suit. Never a rod. */
export function palms(pen,{base,tip,hue,time,hot=false,d=0,n=1,calm=false}){
 if(d<140)drawPalm(dim(pen),base,tip,{hue:tint(pure(hue),n>3?.5:.8),hot:hot?1:0,time,calm,size:n>3?.42:.7})
}
export const strokeOf=row=>row.thing==='palm'?palms:swing
/** The plain block figure, when there is no room for moulds: what it holds is blocks as well. */
export function blocks(view,row,base,tip,live){
 const way=sub(tip,base)
 if(row.thing==='palm')view.glow(base,base,.3,0,.5,.45,.35,.9)
 else for(let k=0;k<6;k++)view.cube(...add(base,way,k/6*row.reach),.15,0,0,0,1,5,0,115,3)
 if(live)view.glow(base,tip,.3,5,...tint(DUST,.5),.9)
}
/** A pilot in a suit, or a fighter carrying light in an open hand. */
export function carry(pen,list,p,f,row,{hue,time,calm}){
 const hot=f.act?.live?1:0
 if(row.thing==='palm'){drawPalm(pen,p.hand,p.tip,{hue,hot,time,calm});return}
 list?.push({i:-1,x:[...p.hand],ware:{thing:row.thing,reach:row.reach,from:[...p.hand],to:[...p.tip],s:p.size??1,yaw:atan2(f.face?.[0]??0,f.face?.[2]??1),live:!!hot}})
 swing(pen,{base:p.hand,tip:p.tip,body:p.at,time,hot:!!hot,calm,memory:p.dust??=[]})
}
// Somebody calls it. The arena has it fly to that hand; iron has no light that would show the way, so it turns its grip to the hand and leaves
// stirred air behind. Where it points when nobody calls is the arena's.
const TURN=.25 // s until the grip leads
function called(g,t){
 if(!(t.n>=0))return null
 const to=q=>q?.arms?.calls===t.n&&!q.out,f=to(g.s.f[t.owner])?g.s.f[t.owner]:g.s.f.find(to);if(!f)return null
 const away=sub(t.x,f.x),l=len(away);if(!(l>.01))return null
 const k=smooth(clamp((g.s.time-(f.arms.since??g.s.time))/TURN)),d=add(tint(t.d,1-k),away,k/l),n=len(d);return n>.01?tint(d,1/n):tint(away,1/l)
}
/** On the floor and on the way home a thing stays what it is. False: it is a light, and is drawn as one. */
export function lay(view,list,g,t,{hue,time=0,calm=false}={}){
 const row=g?.gear?g.thing(t.owner):null;if(!row||row.light)return false
 if(row.thing==='palm'){const k=t.lit===false?.25:.6;drawPalm(dim(view),t.x,add(t.x,t.d,.4),{hue:tint(hue,k),hot:0,time,calm,size:.7});return true}
 const home=called(g,t),from=add(t.x,[0,.12,0]),to=add(from,home??t.d,LONG*row.reach),v=len(t.v??[0,0,0])
 if(home&&v>8)view.glow(to,add(to,t.v,-min(8,v*.06)/v),.42,5,...tint(DUST,calm?.3:.55),.9)
 list?.push({i:-1,x:[...t.x],ware:{thing:row.thing,reach:1,from,to,pair:true,cold:t.lit===false}});return true
}
/** Somebody small and far away strikes: a stroke of dust, or of soft light from an open hand. An empty hand stirs the air too, but it has no light. */
export function strike(view,g,f,from,to,hue){
 const row=holding(g,f);if(!g.gear||row?.light)return false
 view.glow(from,to,.34,5,...(row?.thing==='palm'?tint(hue,.6):tint(DUST,.6)),.9);return true
}

const chipsOf={branch:'wood',stick:'wood',sticks:'wood',quarterstaff:'wood',spear:'wood',shield:'wood',book:'paper',stone:'stone'}
const STUFF={wood:['pin','flex',0xc48a4e],steel:['flange','chrome',0x8d99a6],stone:['pearl','flex',0x9b9284],paper:['flange','flex',0xfff4d6]}
const pairs=new WeakMap(),chance=(a,b)=>{const x=sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)}
/** Where two things without light meet: a dull knock, splinters and a breath of dust. No star. */
export function knocks(pen,s,list,time,{calm=false}={}){
 let m=pairs.get(s);if(!m)pairs.set(s,m=new Map())
 const now=new Map(),out=[]
 for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){const p=list[i],q=list[j];if(p.i===q.i)continue
  if(len(sub(p.base,q.base))>9*max(p.size,q.size))continue
  const x=meet(p.base,p.end,q.base,q.end);if(x.gap<.34*max(p.size,q.size))now.set(min(p.i,q.i)*64+max(p.i,q.i),{at:x.at,of:[p.thing,q.thing],size:max(p.size,q.size)})}
 for(const [k,x] of now){const o=m.get(k)??{from:-9,on:false};if(time<o.from)o.from=-9;if(!o.on&&time-o.from>=REST)Object.assign(o,x,{from:time,n:(o.n??0)+1});o.on=true;m.set(k,o)}
 for(const [k,o] of m){
  if(!now.has(k))o.on=false
  const t=time-o.from;if(!(t>=0&&t<LIFE)){if(!o.on)m.delete(k);continue}
  const u=t/LIFE,w=o.size;pen.glow(o.at,o.at,(.7+1.5*u)*w,0,...tint(DUST,.34*(1-u)*smooth(clamp(t/.06))))
  if(calm)continue
  const chips=[];for(let c=0;c<8;c++){const [shape,finish,color]=STUFF[chipsOf[o.of[c&1]]??'steel'],a=chance(k+o.n,c)*2*PI,v=2.2+3.4*chance(c,k),z=(1-u*.7)*w
   const p=add(o.at,[cos(a)*v*t,(1.4+2.6*chance(c+9,k))*t-4.9*t*t,sin(a)*v*t]),g=tilt({x:p[0],y:p[1],z:p[2],xx:1,xy:0,xz:0,yx:0,yy:1,yz:0,zx:0,zy:0,zz:1},a+t*9,t*7*(c&2?1:-1),a*2)
   chips.push({shape,finish,color,g,size:[.055*z,(.2+.14*chance(c,3))*z,.055*z]})}
  out.push({i:-1,x:[...o.at],ware:{chips}})
 }
 return out
}
const NONE=Object.freeze([])
/** Everything that crosses this picture. A star stays where a blade of light takes part, in that light's own colour. */
export function meetings(pen,g,list,time,o){
 if(!g.gear){crossings(pen,g.s,list,time,o);return NONE}
 const things=[],had=new Set();let light=false
 for(const q of list){const row=holding(g,g.s.f[q.i]);if(row?.light){light=true;continue}
  q.dull=true;q.hue=[0,0,0];if(row&&!OPEN.has(row.thing)&&!(still(row,q.i)&&row.kept==='left')&&(BOTH.has(row.thing)||!had.has(q.i))&&had.add(q.i))things.push({i:q.i,base:q.base,end:add(q.base,sub(q.tip,q.base),row.reach),size:q.size,thing:row.thing})}
 crossings(pen,g.s,light?list:NONE,time,o);return knocks(pen,g.s,things,time,o)
}
