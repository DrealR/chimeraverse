// A blade of light in a machine's hand (keeper: Ra). Rule: a white heart, its colour round that, soft light on the air, and a lamp on
// whoever holds it. Mass: the arc it has just cut, and the bright cross where two blades meet. It draws only; no blow is decided here.
const {hypot,min,max,sqrt,acos,sin,ceil}=Math
export const KEEP=.12,GAP=.2,FAR=190,NEAR=75,REST=.34 // s the arc is seen · s after which an old arc is forgotten · m · m · s between two flares of one pair
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2])
const tint=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],clamp=(x,a=0,b=1)=>max(a,min(b,x)),smooth=t=>t*t*(3-2*t)
/** Pure light: the strongest part of the colour is one, so every pilot's blade burns equally bright. */
export function pure(c){const m=max(c[0],c[1],c[2],1e-6);return [c[0]/m*.98+.02,c[1]/m*.98+.02,c[2]/m*.98+.02]}
/** What one blade remembers: where it was, seen from the body that swings it. A flight does not smear it, a swing does. */
export function remember(m,time,body,base,tip){
 const last=m.at(-1);if(last&&(time<last.t||time-last.t>GAP||len(sub(sub(tip,body),last.z))>14))m.length=0
 if(!m.length||time>m.at(-1).t)m.push({t:time,a:sub(base,body),z:sub(tip,body)})
 while(m.length&&time-m[0].t>KEEP)m.shift()
 return m
}
/** Between two places a blade turns; it does not cut the corner. */
export function between(p,q,u){
 const a=add(p.a,sub(q.a,p.a),u),v=sub(p.z,p.a),w=sub(q.z,q.a),lv=len(v),lw=len(w);if(lv<1e-5||lw<1e-5)return {a,z:add(p.z,sub(q.z,p.z),u)}
 const x=tint(v,1/lv),y=tint(w,1/lw),g=acos(clamp(dot(x,y),-1,1)),l=lv+(lw-lv)*u
 const d=g<1e-3||g>3.13?add(x,sub(y,x),u):add(tint(x,sin((1-u)*g)/sin(g)),y,sin(u*g)/sin(g)),n=len(d)||1
 return {a,z:add(a,d,l/n)}
}
/** The nearest two points of two blades. */
export function meet(p,q,r,s){
 const u=sub(q,p),v=sub(s,r),w=sub(p,r),a=dot(u,u),b=dot(u,v),c=dot(v,v),d=dot(u,w),e=dot(v,w),D=a*c-b*b
 let x=D>1e-6?clamp((b*e-c*d)/D):0,y=c>1e-9?clamp((b*x+e)/c):0;x=a>1e-9?clamp((b*y-d)/a):0
 const m=add(p,u,x),n=add(r,v,y);return {gap:len(sub(m,n)),at:add(m,sub(n,m),.5),x,y}
}
/** How open the ring of a guard is, 0 to 1. It opens in .18 s, fades in .45 s and, once closing, opens again at most three times a second. */
export function shelter(m,on,time){
 const dt=clamp(time-(m.t??time),0,.1);m.t=time;m.o??=0
 if(on&&!m.up&&time-(m.from??-9)>=REST){m.up=true;m.from=time}
 if(!on)m.up=false
 return m.o=clamp(m.o+(m.up?dt/.18:-dt/.45))
}
/** The glow of a whole body. A blow starts and ends in one tick, light may not: a quarter more takes .35 s, up and down alike. */
export function warm(m,target,time){
 const dt=clamp(time-(m.t??time),0,.1),step=dt*.24/.35;m.t=time;m.h??=target
 return m.h+=clamp(target-m.h,-step,step)
}
/** How bright a crossing is. It rises in a twentieth of a second and sinks in a third, and never starts more than three times a second. */
export function flare(m,target,time){
 const dt=clamp(time-(m.t??time),0,.1);m.t=time;m.k??=0
 if(target<=m.k){m.up=false;m.k=max(target,m.k-dt*3)}
 else if(m.up||m.k>.35||time-(m.from??-9)>=REST){if(!m.up&&m.k<=.35)m.from=time;m.up=true;m.k=min(target,m.k+dt*20+.001)}
 return m.k
}
/** Is somebody coming? Within arm's length always; from further only who is after me or whom I am after, and only when the way left is under a second. */
export function coming(f,all){
 for(const o of all){
  if(o===f||o.i===f.i||o.out||o.side===f.side)continue
  const d=sub(o.x,f.x),far=len(d);if(far<5)return true
  if(o.target!==f.i&&f.target!==o.i)continue
  if(far<9)return true
  const closing=-dot(d,sub(o.v,f.v))/far;if(closing>2&&far-6<closing*.95)return true
 }
 return false
}
/** A blade is switched on and off. It comes out in a sixth of a second and goes in a little slower, and the blades of one body follow each other. `m` keeps {o,t,at}. */
export function kindle(m,want,time,k=0){
 const dt=clamp(time-(m.t??time),0,.1);m.t=time;if(m.o===undefined){m.o=want?1:0;m.want=want}
 if(want!==m.want){m.want=want;m.at=time+k*.035}
 if(time>=(m.at??0))m.o=clamp(m.o+(want?dt/.16:-dt/.26))
 return m.o
}
/** A pale colour in its deep form, for the light round the heart. */
export const deep=c=>{const p=pure(c),l=min(...p);return p.map(v=>max(.02,(v-l*.8)/(1-l*.8)))}
/** One blade. `pen` is the stage's own: glow, and lamp when there is one. n = how many blades this body holds, so ten do not burn a hole in the picture. */
export function drawLight(pen,{base,tip,body,hue,eye,time,size=1,hot=false,n=1,d=0,wet=0,calm=false,phone=false,hero=false,lamp=false,memory,open=1,bare=false}){
 // A different camera can be right beside a subject 200 m from the main one.
 // Keep the compact colour strokes there. No long-distance trails or lamp.
 const remote=d>FAR
 if((remote&&!hero)||!(open>.03))return
 if(open<1)tip=add(base,sub(tip,base),smooth(open))
 const way=sub(tip,base),l=len(way);if(!(l>.05))return
 // The hot core is never culled. On the far side of the field the
 // light shell already covers the arc. Spend the trail on the duel.
 const spare=remote||!hero&&!lamp&&d>42*max(1,size)
 const c=pure(hue),to=sub(eye,base),far=len(to)||1,near=tint(to,remote?0:min(.09*size,far*.1)/far),a=add(base,near),z=add(tip,near)
 const crowd=1/sqrt(n),wide=(.082+(hot?.014:0))*size*(1+.5*wet)*(remote?1:max(1,min(2.4,d/60))),air=(1+wet*1.6)*crowd // far off a blade keeps the width of a line you can see
 if(bare){if(hot)pen.glow(a,z,wide*2.2,0,...tint(c,.34*air))}else{ // steel, wood and bronze are drawn as things; only the stroke leaves light
 if(!spare&&d<NEAR*1.6)pen.glow(a,z,wide*10,0,...tint(c,(hot?.20:.11)*air))
 // The colour lives round the heart. Ten blades in one body share the wide haze, never this: without it a blade is a white stick.
 const shell=deep(hue),n4=1/Math.sqrt(n),heart=n>3?c.map((v,k)=>v*.22+shell[k]*.85):c,end=add(a,sub(z,a),1-min(.3,wide*1.6/l))
 pen.glow(a,z,wide*3.8,0,...tint(shell,(hot?.95:.66)*(1+wet*1.6)*n4))
 pen.glow(a,z,wide*1.9,0,...tint(shell,(hot?1.5:1.15)*n4))
 pen.glow(a,end,wide*.62,9,...tint(heart,hot?2.7:2.15),1)
 if(!spare){pen.glow(end,z,wide*.36,9,...tint(heart,hot?2.5:1.9),1);pen.glow(a,add(a,sub(z,a),min(.12,.16*size/l)),wide*2.6,0,...tint(shell,.8*n4))} // it ends in a point, and burns where it leaves the hand
 }
 if(lamp&&!remote&&!bare)pen.lamp?.(add(a,sub(z,a),.55),(hot?58:30)*size*crowd*(1+wet),c)
 if(!memory)return
 if(spare){memory.length=0;return}
 remember(memory,time,body,base,tip)
 if(!hot||memory.length<2||d>NEAR)return
 // The arc: light that still hangs where the blade was a moment ago, brightest at the point, gone in an eighth of a second.
 const rows=phone||d>38||n>4?2:4
 for(let k=1;k<memory.length;k++){
  const p=memory[k-1],q=memory[k],turn=acos(clamp(dot(sub(p.z,p.a),sub(q.z,q.a))/((len(sub(p.z,p.a))||1)*(len(sub(q.z,q.a))||1)),-1,1)),steps=clamp(ceil(turn/.2),1,phone?2:5)
  let from=p
  for(let s=1;s<=steps;s++){
   const u=s/steps,to_=s===steps?q:between(p,q,u),age=clamp((time-(p.t+(q.t-p.t)*u))/KEEP),k_=(1-age)*(1-age)*(calm?.4:1)*crowd
   for(let r=0;r<rows;r++){const y=1-r/rows*.62,A=add(add(body,from.a),sub(from.z,from.a),y),B=add(add(body,to_.a),sub(to_.z,to_.a),y);pen.glow(A,B,l*.31/rows*2.1,5,...tint(c,(.62-.30*r/rows)*k_))}
   from=to_}}
}
/** Where blades of two bodies cross: a small star and a lamp, steady while they press. list = [{i,side,base,tip,hue,size,d}]. */
const pairs=new WeakMap()
export function crossings(pen,s,list,time,{calm=false}={}){
 let m=pairs.get(s);if(!m)pairs.set(s,m=new Map())
 const now=new Map()
 for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){const p=list[i],q=list[j];if(p.i===q.i||p.dull&&q.dull)continue
  const dx=p.base[0]-q.base[0],dy=p.base[1]-q.base[1],dz=p.base[2]-q.base[2],span=9*max(p.size,q.size)
  if(dx*dx+dy*dy+dz*dz>span*span)continue
  const x=meet(p.base,p.tip,q.base,q.tip),size=max(p.size,q.size),t=smooth(clamp((.62*size-x.gap)/(.5*size)));if(!(t>0))continue
  const key=p.i<q.i?p.i*64+q.i:q.i*64+p.i,o=now.get(key);if(!o||t>o.t)now.set(key,{t,at:x.at,hue:pure(add(pure(p.hue),pure(q.hue))),size})}
 for(const [k,x] of now)if(!m.has(k))m.set(k,{})
 const seen=[]
 for(const [k,x] of m){const o=now.get(k);if(o){x.at=o.at;x.hue=o.hue;x.size=o.size}
  const b=flare(x,o?o.t:0,time);if(b<.02){if(!o&&time-(x.from??-9)>1)m.delete(k);continue}
  const g=b*(calm?.35:1),w=x.size
  pen.glow(x.at,x.at,1.9*w,0,...tint(x.hue,.75*g));pen.glow(x.at,x.at,.34*w,0,2.6*g,2.5*g,2.35*g)
  for(let i=0;i<4;i++){const u=i*.7854+k,v=[Math.cos(u)*.9,sin(u*1.7+.6),sin(u)*.9];pen.glow(add(x.at,v,-1.1*w*b),add(x.at,v,1.1*w*b),.045*w,7,...tint(add(x.hue,[.5,.5,.5]),.9*g))}
  pen.lamp?.(x.at,150*g*w,x.hue);seen.push({at:x.at,k:b})}
 return seen
}
