// What a beam looks like while it is wound up, when it leaves, while it pours, where it lands and where it meets another. It is handed plain numbers and lays light through the game's pen (stage.mjs).
// It decides nothing and keeps nothing: the same moment is the same picture, for one player or for two.
//
// Our look: slime and light. A clear skin with lumps in it, a bright core, and two threads of light wound round it that run out with it.
// Where two beams meet, thin blades turn and cut both lights into slices.
import {LOAD,styleOf} from './pour.law.mjs'
import {drawSparks} from './ray.light.mjs'
import {ofPour,tailOf} from './one-width/one-width.mjs'
const {min,max,sin,cos,hypot,sqrt,exp,PI,floor,round,abs,pow}=Math,TAU=2*PI
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,0,1]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const clip=(v,a=0,b=1)=>max(a,min(b,v)),lit=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t),ease=t=>t*t*(3-2*t),frac=v=>v-floor(v),odd=n=>frac(sin(n*127.1+3.7)*43758.5453)
const PALE=[1.7,1.7,1.65],frame=d=>{const u=unit(cross(d,abs(d[1])<.9?[0,1,0]:[1,0,0]));return [u,cross(u,d)]}
const across=([u,v],a)=>u.map((x,k)=>x*cos(a)+v[k]*sin(a))
export const WHITE=.95 // the least of the three colours a wide light may have, so it is always coloured and never a white picture
const wideness=J=>.08+1.0*pow(clip(J/LOAD),.75) // m, how big the thing in the hands is

// ---- loading. arms: for each arm, chest, shoulder, elbow, palm. grains: {u 0..1 down the arm, arm}.
export function drawLoad(pen,{core,face,arms,joules,grains=[],hue,eye,time=0,calm=false,full=false,style=styleOf('wave'),winds=false,shake=0}){
  const k=clip(joules/LOAD);if(k<=0)return
  const t=calm?0:time,small=style.from==='hands'?1:.42,r=wideness(joules)*small,f=unit(face),side=frame(f),far=len(sub(core,eye)),pulse=calm?1:1+.05*sin(t*9)
  pen.glow(core,core,max(1.2+3.6*k,far*.046*(.75+.5*k))*pulse,0,...lit(hue,.35+.75*k)) // big enough to be found from the other side of the arena
  pen.lamp(core,70+380*k,hue);pen.lamp(add(core,[0,-1.6,0]),200*k*k,hue) // it lights whoever holds it, and what is under them
  if(winds&&arms[0]){ // the light leaves the chest: a glow there that beats and gets smaller, and a stream of it over each shoulder
    const c=add(arms[0][0],f,.28),left=1-k,beat=calm?1:.8+.2*sin(t*13);pen.glow(c,c,(.28+.75*left)*beat,0,...lit(hue,.5+1.1*left));pen.glow(c,c,.10+.16*left,8,...lit(mix(hue,PALE,.5),1.2),.8*left+.1)
    for(const a of arms){if(!a)continue;const n=a.length-1;for(let j=0;j<(calm?2:4);j++){const u=calm?.3+.4*j:frac(t*2.1+j/4),v=u*n,i=min(n-1,floor(v)),q=add(a[i],sub(a[i+1],a[i]),v-i);pen.glow(q,q,.34+.3*sin(PI*u),0,...lit(hue,(.5+.9*(1-k))*sin(PI*u)));pen.glow(add(q,sub(a[i+1],a[i]),-.16),q,.13,7,...lit(mix(hue,PALE,.35),2.4*sin(PI*u)))}}
  }
  if(shake>0&&!calm)for(let i=0;i<9;i++){const u=frac(t*(3+odd(i))+odd(i+4)),c=floor(t*(3+odd(i))+odd(i+4)),e=unit(add(across(side,TAU*odd(i*3+c*7)),f,odd(i+c)-.5));pen.glow(add(core,e,r*(.9+u)),add(core,e,r*(1.2+2.2*u)*(1+shake)),.03+far*.0008,7,...lit(mix(hue,PALE,.4),(1-u)*(1.2+1.6*shake)))} // it wants out
  for(const a of arms){ // the way it comes: the light under the skin of the arm, and the grains that run in it
    if(!a)continue;for(let i=1;i<a.length;i++)pen.glow(a[i-1],a[i],.34,0,...lit(hue,.16+.22*k))
    const p=a.at(-1),n=5;if(small===1){let was=p;for(let i=1;i<=n;i++){const u=i/n,q=add(p,sub(core,p),u),w=(1-u)*u*.9*(1-.6*k),z=i<n?add(q,across(side,odd(i+floor(t*18))*TAU),w):core;pen.glow(was,z,.03+.05*k,4,...lit(mix(hue,PALE,.45),1.3+.9*k));was=z}} // a thread from each palm
  }
  for(const g of grains){const a=arms[g.arm]??arms[0];if(!a)continue;const n=a.length-1,at=u=>{const v=clip(u)*n,i=min(n-1,floor(v));return add(a[i],sub(a[i+1],a[i]),v-i)},p=at(g.u),q=at(g.u-.14),b=.6+.8*sin(PI*g.u)
    pen.glow(q,p,.12,7,...lit(hue,2.2*b));pen.glow(p,p,.085,8,...lit(mix(hue,PALE,.5),1.5*b),1);pen.glow(p,p,.5,0,...lit(hue,.5*b))}
  // the thing itself: a drop of clear slime with the light in its middle, longer to the front as it fills
  const long=r*(.25+1.5*k),a=add(core,f,-long*.45),z=add(core,f,long*.75),wob=calm?0:.05*r
  pen.glow(add(a,side[0],wob*sin(t*7)),add(z,side[1],wob*sin(t*8.3)),r,8,...lit(hue,.55+.35*k),.38);pen.glow(a,z,r*.55,8,...lit(mix(hue,PALE,.35),1.0+.6*k),.9)
  const n=5+floor(6*k);for(let i=0;i<n;i++){const d=unit(add(across(side,t*1.6+i*TAU/n),f,.5*sin(t*2.3+i*2.1))),w=r*(1.5+.5*sin(i*2.7+t*5));pen.glow(add(core,d,r*.7),add(core,d,w),.035+.03*k,7,...lit(mix(hue,PALE,.35),1.4+k))}
  if(k>.35){const s=(k-.35)/.65,w=max(1.5,far*.035)*s;for(let i=0;i<6;i++){const d=across(side,t*.35+i*PI/3),l=calm?1:.75+.5*sin(t*6+i*2.4);pen.glow(add(core,d,r),add(core,d,r+w*l*(i%2?1.7:1)),.028+.0009*far,7,...lit(mix(hue,PALE,.25),1.7*s))}} // long thin rays, so it reads as a light and not as a ball
  if(full)pen.glow(core,core,r*(1.65+(calm?0:.12*sin(t*12))),3,...lit(mix(hue,PALE,.4),1.5)) // full: a ring stands round it
}

// Two threads of light wound round a line, on their way along it.
function coil(pen,{P,side,width,from,to,turn,t,eye,light}){
  const n=24;for(let h=0;h<2;h++){let was=null;for(let i=0;i<=n;i++){const s=from+pow(i/n,1.35)*(to-from),q=add(P(s),across(side,(s-t*44)*turn+h*PI),width(s));if(was)pen.glow(was,q,.045+.0009*len(sub(q,eye)),7,...lit(light,1-.6*i/n));was=q}}
}
// ---- pouring. from the palms along dir for `far` metres. flow: 1 while loaded light goes through it, thin after that. over: s since it stopped.
export function drawPour(pen,{from,dir,far,flow,style,hue,eye,time=0,age=1,calm=false,over=0,stop=false}){
  const gone=clip(over/.22);if(gone>=1||!(far>.5))return
  const t=calm?0:time,d=unit(dir),side=frame(d),k=1-gone,long=min(far,420),slim=style.wide+(style.wide<.5?.10:0),wide=ofPour(flow,slim,long),start=tailOf(long*gone*.9,long,wide),P=s=>add(from,d,s)
  if(pen.light){ // round, and it lights the world (ray.light.mjs)
    const full=flow>.62,w=(.75+1.15*pow(flow,1.15))*slim,z=P(long),tip=len(sub(z,eye)),seen=.3+.7*clip((tip-5)/30)
    pen.light({kind:full?'full':'held',from,dir:d,a:start,b:long,w,r:wide,hue,k,open:min(1,(style.from==='hands'?.62:.12)/w),head:!stop&&!over&&long<419})
    drawSparks(pen,{from,dir:d,a:start+1,b:long,w:wide,hue,eye,time:t,n:calm?6:full?26:15,k})
    pen.glow(from,from,(.55+1.15*flow)*(style.from==='hands'?1.7:.8),0,...lit(hue,.7*k));pen.lamp(from,(26+36*flow)*k,hue);pen.lamp(z,(50+80*flow)*k*seen,hue);return
  }
  const width=s=>min(wide,.16+s),rough=s=>calm?1:1+.11*sin(s*.55-t*52)+.07*sin(s*1.7-t*118+1),stops=[0,.5,1.2,2.4,4,6,8.5,11.5,15,19,24,30,38,50,70,110,200,420].filter(s=>s<long-.4);stops.push(long)
  const near=min(...[0,.25,.5,1].map(u=>len(sub(P(long*u),eye)))),tip=len(sub(P(long),eye)),seen=.3+.7*clip((tip-5)/30),bar=(a,b,u,v,c,k)=>pen.glow(P(a),P(b),max(u,v),u<v-1e-6?8-(1-max(.02,u/v))/2:u>v+1e-6?min(8.49,8+(1-max(.02,v/u))/2):8,...c,k)
  for(let i=1;i<stops.length;i++){const a=max(start,stops[i-1]),b=stops[i];if(b<=a)continue
    bar(a,b,width(a)*1.12*rough(a),width(b)*1.12*rough(b),lit(hue,.7*k),.42) // the skin: rough, and it runs forward
    bar(a,b,width(a)*.44,width(b)*.44,lit(mix(hue,PALE,.72),1.75*k),1)} // the core: smooth and bright
  pen.glow(P(start+min(2,long*.3)),P(long),max(1.7*wide,near*.03),0,...lit(hue,.42*k*seen)) // the light round it, wide enough to be seen from far away
  // lumps in the slime, on their way out: this is what you see it pour by
  const lumps=calm?0:7,step=max(9,long/6);for(let i=0;i<lumps;i++){const s=(t*95+i*step)%(lumps*step);if(s<2||s>long-1||s<start)continue;const w=width(s)*(1.32+.16*sin(i*2.4));pen.glow(P(s-1.1),P(s+1.1),w,8,...lit(hue,.95*k),.55)}
  // light wound round it, running out with it: tight when little goes through, long and fast when it is full
  coil(pen,{P,side,width:s=>width(s)*(1.2+.12*flow),from:start,to:min(long,44),turn:.75-.3*flow,t,eye,light:lit(mix(hue,PALE,.35),(1.5+.9*flow)*k)})
  pen.glow(from,from,(.5+.9*flow)*(style.from==='hands'?1.6:.8),0,...lit(hue,.9*k));pen.lamp(from,(140+420*flow)*k,hue)
  const z=P(long);pen.glow(z,z,max(1.6*wide+.6,near*.012),0,...lit(hue,k*seen));pen.lamp(z,(180+560*flow)*k*seen,hue)
}
// A thrown beam that carried loaded light: the skin and the blades on top of the game's own beam.
export function drawHeavy(pen,b,{hue,time=0,calm=false,eye}){
  const more=(b.big??1)-1;if(!(more>.08)||b.piece||b.done>.4||pen.light)return // drawBeam has drawn it whole
  const t=calm?0:time,d=b.dir,side=frame(d),k=clip(more/1.4),fade=b.done?1-b.done/.4:1,z=add(b.from,d,b.head),back=min(b.head,46),wide=(1.1+1.5*k)*(b.how?.wide??1),P=s=>add(z,d,-s)
  pen.glow(P(back),z,wide*1.25,8.35,...lit(hue,.55*fade),.4)
  coil(pen,{P,side,width:s=>wide*(1.45-.5*s/max(1,back)),from:0,to:back,turn:.5,t,eye:eye??z,light:lit(mix(hue,PALE,.3),2.0*fade)})
  pen.glow(z,z,max(3.4*wide,eye?len(sub(z,eye))*.05:0),0,...lit(hue,.7*fade))
}

// ---- where two beams meet. axis runs from one to two. push: W from each. lean: which way it is going, -1 to 1. end: 0 to 1, how soon it is over. a, b: the hands on both sides.
export function drawFront(pen,{at,axis,one,two,push,lean=0,end=0,a=null,b=null,loser=null,eye,time=0,age=9,calm=false}){
  const t=calm?0:time,all=push[0]+push[1],hard=clip(all/5.5e7,.12,1),x=unit(axis),side=frame(x),far=len(sub(at,eye)),young=ease(clip(age/.4)),shake=calm?0:end*end*.5
  const p=shake?add(at,[sin(t*71)*shake,sin(t*83)*shake,sin(t*97)*shake]):at,heart=(1.0+1.9*hard)*(1+.7*end)*young,won=push[0]>=push[1]?one:two
  pen.glow(p,p,max(heart*4.2,far*(.07+.05*hard))*young,0,...lit(mix(one,two,push[1]/max(1,all)),.55+.45*hard))
  // The harder somebody pushes, the bigger the lumps that run up their beam into it: you see who feeds it.
  if(!calm)for(const [h,hue,w,sign] of [[a,one,push[0],1],[b,two,push[1],-1]]){if(!h)continue;const d=sub(p,h),l=len(d),u=unit(d),q=clip(w/2.9e7,.05,1.2);if(l<4)continue;for(let i=0;i<5;i++){const s=frac(t*(.55+1.5*q)+i/5)*l;if(s<2||s>l-1)continue;const c=add(h,u,s);pen.glow(add(c,u,-.9-q),add(c,u,.9+q),.5+1.75*q,8,...lit(hue,.95),.5)}
    pen.glow(add(p,u,-min(l*.6,16)),p,(1.2+3.2*q),0,...lit(hue,.35+.5*q))}
  // Light and sparks thrown off it, straight out to the sides and a little toward whoever is losing.
  const n=calm?12:14+floor(30*hard);for(let i=0;i<n;i++){const rate=.9+.8*odd(i),v=calm?.3+.5*odd(i+40):t*rate+odd(i+9),u=frac(v),c=calm?0:floor(v),e=across(side,TAU*odd(i*3+c*17)),d=unit(add(e,x,lean*.3+(odd(i+c)-.5)*.35)),R=(7+22*hard)*(.5+.7*odd(i*5+c)),s0=heart*.8+R*(1-pow(1-u,2)),l=(1.2+4.5*hard)*(1-u)+.3,dip=[0,-5*u*u,0],hue=i&1?one:two
    pen.glow(add(add(p,d,s0),dip),add(add(p,d,s0+l),dip),.10+.0011*far+.08*hard,7,...lit(mix(hue,PALE,.25*(1-u)),(1.4+2.6*hard)*(1-u)))}
  const drops=calm?4:6+floor(8*hard);for(let i=0;i<drops;i++){const v=calm?.4:t*(.6+.4*odd(i+70))+odd(i+80),u=frac(v),c=calm?0:floor(v),e=across(side,TAU*odd(i*7+c*13+5)),q=add(add(p,e,heart+(5+11*hard)*u),[0,(3+4*odd(i+c))*u-15*u*u,0]);pen.glow(q,add(q,e,.35),(.16+.4*odd(i+90))*(1-u*.6),8,...lit(i&1?one:two,1.2*(1-u*.5)),.75)} // drops of slime
  // The mirror: thin blades that turn in the place where they meet, and cut both lights into slices.
  const m=9;for(let i=0;i<m;i++){const q=across(side,t*(1.6+2.4*hard)+i*PI/m),w=(2.2+4.8*hard)*young*(i%2?1:.72);pen.glow(add(p,q,-w),add(p,q,w),.05+.0008*far,4,...lit(mix(i%2?one:two,PALE,.4),1.2+1.1*hard))}
  pen.glow(p,p,heart,8,...lit(mix(won,PALE,.55),1.2+.5*hard),1);pen.lamp(p,500+900*hard,won)
  // The end, before it comes: rings close onto whoever it will hit, one, then two, then three.
  if(end>.12){const c=loser??p,rings=1+(end>.5)+(end>.8);for(let i=0;i<rings;i++){const u=calm?.5:frac(t*(1+1.6*end)+i/rings),r=(3+(calm?5:13)*(1-u))*(1.25-.5*end);pen.glow(c,c,max(r,far*.02*(1.4-u)),3,...lit(mix(won,PALE,.3),(.5+1.5*end)*(.35+.65*u)))}}
}

// ---- a hit. Light and slime thrown wide, sized to the picture and not to the place, coloured, and at most three times a second.
const LIFE=.85,JOIN=.34
export {LIFE as SWELL_LIFE}
export const swellOf=({at,way=[0,1,0],energy=0,time=0,by=-1})=>({at:[...at],way:unit(way),k:clip(sqrt(energy/8e7),.25,1),born:time,by})
// The ray may have turned or bounced after it left the hand. Keep its
// direction at the actual collision, including on a moving receiver.
export function contactSwell(e,time,ray=null){
  const way=ray??(e.from?sub(e.at,e.from):[0,1,0])
  return swellOf({at:e.at,way,energy:max(e.energy??0,e.type==='burn'?2e7:6e7),time,by:e.by??-1})
}
export function joins(list,hit,time){ // true: a new one begins. Else it feeds the one that is already there.
  const last=list.at(-1),lately=list.filter(h=>time-h.born<1&&time>=h.born).length
  if(last&&time>=last.born&&(time-last.born<JOIN||lately>=3)){last.k=max(last.k,hit.k*.9);return false}
  list.push(hit);while(list.length>8)list.shift();return true
}
export function drawSwells(pen,list,{hue,eye,time=0,calm=false,limit=Infinity}){
  for(const h of list){const t=(time-h.born)/LIFE;if(!(t>=0&&t<1))continue
    // A shared field has more than one observer. Do not let the
    // primary camera enlarge motes on a different, much closer feed.
    const c=hue(h.by),far=min(limit<Infinity?42:Infinity,max(4,len(sub(h.at,eye)))),soft=calm?.45:1,out=1-pow(1-t,3),fade=pow(1-t,1.6),R=min(limit,max(5+13*h.k,far*(.30+.26*h.k)))*(.45+.75*out)*(calm?.7:1),toward=limit<Infinity?h.at:add(h.at,unit(sub(eye,h.at)),min(3,far*.2)),side=frame(h.way),near=clip((far-5)/30),tone=lit(c,(.95*h.k+.2)*fade*soft*(.38+.62*near)),low=min(...tone),cap=low>WHITE*.6?WHITE*.6/low:1
    pen.glow(toward,toward,min(R*1.25,far*(.62+.9*near)),0,...lit(tone,cap));pen.shell(h.at,R*.62*out+.5,c,(.55+.6*h.k)*fade*soft*(.5+.5*near));pen.lamp(h.at,(170+300*h.k)*fade*soft*(.35+.65*near),c)
    if(!calm)pen.sheet?.({at:h.at,axis:h.way,lean:.35,wide:1+R*.06,open:R*.95*out+1,fold:0,light:(.7+.8*h.k)*fade,one:c,two:c}) // a crown, as when something falls into water
    const n=calm?8:20;for(let i=0;i<n;i++){const e=unit(add(across(side,TAU*(i+.5*odd(i+h.born*7))/n),h.way,.15+.7*odd(i*3))),a=R*(.12+.95*out*(.6+.5*odd(i+31))),l=R*.34*(1-t);pen.glow(add(h.at,e,a),add(h.at,e,a+l),.08+far*.0035,7,...lit(mix(c,PALE,.3),3.0*fade*soft))}
    const d=calm?5:13;for(let i=0;i<d;i++){const e=unit(add(across(side,TAU*odd(i*5+h.born*3)),h.way,.8*odd(i+3))),s=R*(.9*odd(i+11)+.25)*out,q=add(add(h.at,e,s),[0,(t-1.7*t*t)*R*.35,0]);pen.glow(q,add(q,e,.3+far*.004),(.12+far*.0075*odd(i+17))*(1-.5*t),8,...lit(c,1.25*(1-.4*t)),.7)}
  }
}

// ---- the moment it leaves. The air in front of the hands opens like a flower and a ring runs out of it. age: s since it left.
export function drawLeave(pen,{from,dir,age,k,hue,eye,time=0,calm=false}){
  const t=age/.5;if(!(t>=0&&t<1))return
  const d=unit(dir),side=frame(d),out=1-pow(1-t,3),fade=pow(1-t,1.7),far=len(sub(from,eye)),R=(1.5+9*k)*(.25+out),m=calm?.5:1,p=add(from,d,1+3.5*out*k)
  pen.sheet?.({at:p,axis:d,lean:-.55,wide:.6+R*.25,open:R*1.15,fold:0,light:(.6+1.0*k)*fade*m,one:hue,two:mix(hue,PALE,.4)})
  pen.shell(from,R*1.35,mix(hue,[1,1.05,1.2],.5),(.35+.5*k)*fade*m);pen.glow(from,from,max(2.4+4*k,far*.06)*(1-.4*t),0,...lit(hue,1.2*fade*m));pen.lamp(from,(110+300*k)*fade*m,hue)
  const n=calm?8:18;for(let i=0;i<n;i++){const e=unit(add(across(side,TAU*(i+.4*odd(i))/n),d,-.55-.5*odd(i+7))),a=R*(.35+.9*out*(.6+.4*odd(i+3)));pen.glow(add(from,e,a),add(from,e,a+R*.5*(1-t)),.05+far*.0016,7,...lit(mix(hue,PALE,.3),2.4*fade*m))}
}
// ---- where it lands, for as long as it does: light thrown back along the line and off to the sides, drops, and a spot that stays hot.
export function drawLands(pen,{at,dir,flow,hue,eye,time=0,calm=false,k=1}){
  const t=calm?0:time,d=unit(dir),side=frame(d),far=len(sub(at,eye)),near=clip((far-5)/30),R=(3+6.5*flow)*k,n=calm?10:20 // whoever it lands on still sees their own body and the way out
  pen.glow(at,at,max(min(R*1.25,far*(.45+near)),far*.055),0,...lit(hue,(.5+.45*flow)*k*(.45+.55*near)));pen.lamp(at,(130+300*flow)*k*(.35+.65*near),hue);pen.shell(at,R*(.55+(calm?0:.05*sin(t*40))),hue,.35*k*(.4+.6*near))
  for(let i=0;i<n;i++){const v=calm?.35+.3*odd(i):t*(2.2+odd(i))+odd(i+9),u=frac(v),c=calm?0:floor(v),e=unit(add(across(side,TAU*odd(i*3+c*11)),d,-.2-.9*odd(i+c))),s=R*(.15+1.5*(1-pow(1-u,2)));pen.glow(add(at,e,s),add(at,e,s+R*.35*(1-u)+.2),.06+.0013*far,7,...lit(mix(hue,PALE,.35),(1.6+1.6*flow)*(1-u)*k))}
  if(!calm)pen.sheet?.({at,axis:lit(d,-1),lean:.45,wide:1+R*.15,open:R*1.1,fold:0,light:(.4+.4*flow)*k,one:hue,two:hue})
}
// What it heated goes from pale through orange to a dull red, and is out in a few seconds. k: 1 to 0.
// Light that hit nobody, lying on the ground in grains. It dims as it goes, and runs to whoever takes it in.
export function drawLies(pen,{at,J,age,life,hue,eye,time,calm,to=null}){
  const k=Math.pow(min(1,J/6e6),.5)*min(1,(life-age)/1.5)*min(1,age*5+.2),far=len(sub(eye,at)),n=round((calm?10:22)*k)+4,wide=1.1+1.7*k;if(!(k>.02))return
  pen.glow(at,at,1.6+2.4*k,0,...lit(hue,.30*k));pen.lamp(add(at,[0,.8,0]),260*k,hue)
  for(let i=0;i<n;i++){const a=TAU*odd(i*7+1),r=wide*sqrt(odd(i*3+2)),beat=calm?1:.65+.35*sin(time*(2+3*odd(i))+i),up=calm?.12:.12+.5*frac(time*(.12+.1*odd(i+9))+odd(i+5))*odd(i+3);let q=add(at,[cos(a)*r,up,sin(a)*r])
    if(to){const u=frac(time*1.6+odd(i+11));q=add(q,sub(to,q),u*u)}
    pen.glow(q,q,.05+far*.0011,7,...lit(mix(hue,PALE,.45),2.2*k*beat));if(i%3===0)pen.glow(q,q,.34,0,...lit(hue,.5*k*beat))}
}
export function drawHot(pen,{at,k,size,eye}){
  if(!(k>.02))return;const c=k>.5?mix([1.7,.62,.12],[1.8,1.5,1.0],(k-.5)*2):mix([.35,.03,.01],[1.7,.62,.12],k*2),p=add(at,unit(sub(eye,at)),1.2)
  pen.glow(p,p,size,0,...lit(c,.75*k));pen.glow(p,p,size*.42,0,...lit(c,1.1*k))
}
