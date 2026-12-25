// A post in, a town out. Numbers and words only: pour.mjs makes the blocks, soft.mjs and letters.mjs the picture.
//
//   plan(text, {replies:[text], picture:flatten(...)}) -> {kind, name, says, houses, lamps, signs, streets, paints, sky, tint, arrive, corner, ...}
//
// Rule. What the post is decides the shape of the place:
//   question  a street bent into a question mark, and its last word across the water on the dot
//   joke      a ring of leaning towers in a bowl, and what it was all about in the middle
//   list      steps up a hill, one for each thing
//   cheer     a star of spires round the tallest
//   talk      one street that climbs to the word that carries it
//   hush      a round garden and still water, with no words
// Each word that carries the post is a house: as wide as the word is long, as tall as it weighs. The small words light the street between them.
// A comma is a narrow gap, a full stop a wide one. So whoever walks the street from its start reads the post.
// Units are blocks of two metres on a floor of 144 x 144 until `signs`, `arrive` and `corner`, which are metres from the middle.
import {read,agree,shares} from './read.mjs'
import {lean} from './rattle/laws.mjs'
export const X=144,Y=80,Z=144
export const IDS=Object.freeze({house:Object.freeze([50,51,58,59,35,43]),chief:28,against:36,jam:44,land:45,land2:53,street:61,shore:52,deep:60,lit:49,lamp:57})
const MOSTREPLIES=6,EDGE=61,HALF=3,{PI,cos,sin,hypot,min,max,round,floor,ceil,abs,sqrt,atan2}=Math
const say=v=>round(v*1000)/1000+0 // never the zero with a minus
const dice=seed=>{let a=seed>>>0;return ()=>{a=a+0x6D2B79F5>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
// ---- colour: an even wheel (OKLCH), out as light
export const wheel=(l,c,h)=>{const a=c*cos(h*PI/180),b=c*sin(h*PI/180),L=Math.pow((l+.3963377774*a+.2158037573*b),3),M=Math.pow((l-.1055613458*a-.0638541728*b),3),S=Math.pow((l-.0894841775*a-1.2914855480*b),3);return [4.0767416621*L-3.3077115913*M+.2309699292*S,-1.2684380046*L+2.6097574011*M-.3413193965*S,-.0041960863*L-.7034186147*M+1.7076147010*S].map(v=>round(min(1,max(.004,v))*1e4)/1e4)}
const MOODS={ // houses: lightness, colour, how far round the wheel they spread. ground: the same with its own turn. air: over you, along the edge, sea, far land, cloud, and how high the sun is
  question:{l:.66,c:.135,wide:95,at:250,sway:70,ground:[.42,.075,28],street:[.70,.06],sky:[.10,.13,.42],glow:[.92,.36,.60],sea:[.015,.04,.13],cloud:.38,sun:.13,lit:2.2},
  joke:{l:.80,c:.155,wide:330,at:20,sway:180,ground:[.74,.125,150],street:[.90,.05],sky:[.16,.46,.84],glow:[1,.74,.40],sea:[.015,.24,.27],cloud:.45,sun:.52,lit:.8},
  list:{l:.88,c:.075,wide:150,at:80,sway:90,ground:[.70,.115,60],street:[.93,.03],sky:[.26,.50,.74],glow:[1,.90,.64],sea:[.02,.19,.17],cloud:.55,sun:.66,lit:.7},
  cheer:{l:.75,c:.165,wide:110,at:50,sway:50,ground:[.66,.10,330],street:[.86,.07],sky:[.36,.25,.55],glow:[1,.44,.16],sea:[.10,.055,.13],cloud:.5,sun:.18,lit:1.8},
  talk:{l:.77,c:.095,wide:60,at:200,sway:180,ground:[.60,.085,110],street:[.84,.04],sky:[.15,.36,.68],glow:[1,.62,.31],sea:[.012,.11,.17],cloud:.42,sun:.32,lit:1.1},
  hush:{l:.80,c:.03,wide:40,at:170,sway:60,ground:[.70,.04,330],street:[.84,.02],sky:[.30,.36,.43],glow:[.80,.72,.68],sea:[.05,.10,.12],cloud:.8,sun:.16,lit:.9}}
function colours(kind,seed,picture){
  const m=MOODS[kind],r=dice(seed^0x5eed),h0=m.at+(r()*2-1)*m.sway,gh=h0+m.ground[2]+(r()*2-1)*25,P={},six=[0,1,2,3,4,5].map(k=>wheel(m.l+(k%2?.045:-.03),m.c*(k%3===2?.8:1),h0+(k/5-.5)*m.wide+(r()-.5)*8))
  let house=six,chief=wheel(min(.86,m.l+.06),m.c*1.25,h0+180),against=wheel(max(.4,m.l-.24),m.c*1.1,h0+150),land=wheel(...m.ground.slice(0,2),gh),land2=wheel(m.ground[0]+.07,m.ground[1]*.85,gh+24),street=wheel(...m.street,h0+40),sky=[...m.sky],glow=[...m.glow],sea=[...m.sea]
  if(picture){ // its own colours, lifted to where a wall can be read
    const lift=(c,to)=>{const b=max(.004,.2126*c[0]+.7152*c[1]+.0722*c[2]),k=min(to/b,60),q=c.map(v=>v*k),t=max(...q);return q.map(v=>round(min(.95,max(.006,t>.95?v/t*.95:v))*1e4)/1e4)},mixed=(a,b,t)=>a.map((v,k)=>v*(1-t)+b[k]*t),top=max(.05,...picture.top)
    house=picture.colors.map((c,k)=>lift(c,.34+.07*(k%3)));chief=lift(picture.colors[picture.colors.length-1],.5);against=lift(picture.colors[3],.13);land=lift(picture.foot,max(.10,min(.42,.2126*picture.foot[0]+.7152*picture.foot[1]+.0722*picture.foot[2])));land2=lift(picture.near,.3);street=mixed(lift(picture.near,.6),[.75,.72,.66],.45)
    sky=picture.top.map(v=>round(v/top*.74*1e4)/1e4);glow=mixed(lift(picture.near,.62),[1,.6,.34],.35).map(v=>round(v*1e4)/1e4);sea=picture.foot.map(v=>round(min(.3,max(.008,v*.42))*1e4)/1e4)
  }else{const k=(r()-.5)*.16;sky[0]=max(.03,sky[0]+k);sky[2]=max(.1,sky[2]-k)}
  const paint=(id,c,gloss=.35,e=0,kind_=0)=>{P[id]=[...c,gloss,...c.map(v=>round(v*e*1e4)/1e4),kind_]}
  IDS.house.forEach((id,k)=>paint(id,house[k]));paint(IDS.chief,chief,.5,.06);paint(IDS.against,against,.4);paint(IDS.jam,house[2].map((v,k)=>round(min(1,v*.5+[.5,.16,.12][k])*1e4)/1e4),.7,.22);paint(IDS.land,land,.15);paint(IDS.land2,land2,.15);paint(IDS.street,street,.2);paint(IDS.shore,land2.map((v,k)=>round((v*.4+[.80,.68,.50][k]*.6)*1e4)/1e4),.2);paint(IDS.deep,land.map(v=>round(v*.55*1e4)/1e4),.1)
  const warm=[1,.80,.50];paint(IDS.lit,warm,.6,m.lit);paint(IDS.lamp,house[1].map((v,k)=>round((v*.45+warm[k]*.55)*1e4)/1e4),.6,m.lit*1.25)
  return {paints:P,sky:{sky,glow,sea,land:land.map(v=>round(v*.6*1e4)/1e4),cloud:m.cloud,sun:picture?round((.16+.5*sqrt(max(0,.2126*picture.top[0]+.7152*picture.top[1]+.0722*picture.top[2])))*100)/100:m.sun},ink:(.2126*house[0][0]+.7152*house[0][1]+.0722*house[0][2])>.2?'dark':'light'}
}
// ---- letters
export const wide=ch=>/[.,:;!|'’ilIjtfr1()·]/.test(ch)?.58:/[mwMW…—]/.test(ch)?1.28:/\p{Lu}/u.test(ch)?1.1:/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Extended_Pictographic}]/u.test(ch)?1.35:.94
export const PITCH=.66 // of a letter's height, for a letter of plain width
export const span=(t,size)=>[...t].reduce((n,c)=>n+wide(c),0)*PITCH*size
const marks={1:',',2:' –',3:'.',4:'…'},shown=w=>w.text+(w.mark==='.'||w.mark==='…'||w.mark==='!'||w.mark==='?'?w.mark:w.pause===1?',':'')
// ---- the walk: a line, asked by how far along it you are
function line(pts,step=1){
  const gone=[0];for(let i=1;i<pts.length;i++)gone.push(gone[i-1]+hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));const L=gone[gone.length-1]
  const at=d=>{d=min(L,max(0,d));let a=0,b=pts.length-1;while(b-a>1){const c=a+b>>1;gone[c]<=d?a=c:b=c}const w=gone[b]-gone[a],t=w>0?(d-gone[a])/w:0,p=pts[a],q=pts[b],l=max(1e-9,hypot(q[0]-p[0],q[1]-p[1]));return {x:p[0]+(q[0]-p[0])*t,z:p[1]+(q[1]-p[1])*t,tx:(q[0]-p[0])/l,tz:(q[1]-p[1])/l}}
  const even=[];for(let d=0;d<L+step*.5;d+=step){const q=at(d);even.push([say(q.x),say(q.z)])}return {L,at,even}
}
const arc=(r,from,to,cx=0,cz=0,n=60)=>Array.from({length:n+1},(_,i)=>{const a=(from+(to-from)*i/n)*PI/180;return [cx+r*cos(a),cz-r*sin(a)]})
const bend=(a,b,c,d,n=24)=>Array.from({length:n+1},(_,i)=>{const t=i/n,q=1-t;return [0,1].map(k=>q*q*q*a[k]+3*q*q*t*b[k]+3*q*t*t*c[k]+t*t*t*d[k])})
function avenue(L){ // short: one long bend. Longer: it goes back and forth up the hill
  if(L<=112){const pts=[];for(let i=0;i<=60;i++){const t=i/60;pts.push([sin(t*PI*2)*min(9,L*.09),L/2-L*t])}return line(pts)}
  const S=27;let n=2;while(n<4&&(L-(n-1)*S*PI/2)/n>86)n++;const w=min(92,(L-(n-1)*S*PI/2)/n)/2,pts=[];for(let i=0;i<n;i++){const z=(n-1)*S/2-i*S,s=i%2?1:-1;for(let k=0;k<=30;k++)pts.push([s*w*(1-k/15),z+sin(k/30*PI)*-2.5]);if(i<n-1)for(let k=1;k<16;k++){const a=k/16*PI;pts.push([-s*(w+sin(a)*S/2),z-S/2+cos(a)*S/2])}}return line(pts)
}
function hook(L){const r=min(33,max(13,L/5.35)),a=arc(r,196,-48),e=a[a.length-1],k=r*.62,d=[sin(-48*PI/180),cos(-48*PI/180)],q=bend(e,[e[0]+d[0]*k,e[1]+d[1]*k],[0,r*.86],[0,r*1.55]);return {...line([...a,...q.slice(1)]),r}}
const ring=L=>{const r=min(45,max(14,L/(2*PI*.93)));return {...line(arc(r,-104,-436,0,0,120)),r}}
// ---- the words as things to put down
function things(words,most,run=false){ // run: the rows of the post no longer matter, only the order
  const heavy=words.map((w,i)=>({w,i})).filter(q=>!q.w.filler&&!q.w.part).sort((a,b)=>b.w.weight-a.w.weight||a.i-b.i).slice(0,most),up=new Set(heavy.map(q=>q.i)),out=[];let lamp=null
  words.forEach((w,i)=>{const t=shown(w)
    if(up.has(i)){out.push({house:true,rows:[t],word:w.text,w,weight:w.weight,pause:w.pause,line:w.line,sentence:w.sentence});lamp=null;return}
    const last=out[out.length-1];if(w.part&&last?.house&&up.has(i-w.part)){last.rows.push(t);last.pause=w.pause;return}
    if(lamp&&(run||lamp.line===w.line&&lamp.pause===0)&&[...lamp.rows[0]].length+t.length<13){lamp.rows[0]+=' '+t;lamp.pause=w.pause;return}
    lamp={house:false,rows:[t],pause:w.pause,line:w.line,sentence:w.sentence,weight:10};out.push(lamp)})
  return out
}
const FORM={question:{tall:1,fat:1},joke:{tall:.95,fat:1.05},list:{tall:.42,fat:1},cheer:{tall:1.35,fat:.86},talk:{tall:.95,fat:1}}
function shape(t,kind,chief,along=0){ // how big a word is
  const f=FORM[kind],n=t.w.number,size=chief?5:t.weight>175?3.2:2.5,W=max(...t.rows.map(r=>span(r,size))),r=min(chief?7:5,max(chief?4:2,round(W/4*.62*f.fat)))
  let h=3+(t.weight-60)/195*13;if(kind==='talk')h*=.72+.5*along;h*=f.tall;if(n!==null&&n>0)h=max(2,min(26,n<=26?n:16+Math.log10(n)*2));if(chief)h=kind==='list'?max(h,9):kind==='cheer'?max(h*1.25,25):max(h*1.15,kind==='question'?14:17)
  return {size,r,h:min(chief?32:26,max(kind==='list'?3:4,round(h)))}
}
// Put them down along a line, in order, on both sides. Nothing may stand in the street or in something else. Gives nothing back if the line is too short.
function lay(list,walk,{taken,sides=[1,-1],kind,chiefs,turn=0,street,tight=0,from=1.5}){
  const reach={1:from,'-1':from},put=[];let d=from,k=turn;const all=[...street,...walk.even]
  const clear=(x,z,r)=>taken.every(q=>hypot(q.x-x,q.z-z)>=q.r+r+1)&&put.every(q=>hypot(q.x-x,q.z-z)>=q.r+r+(q.lamp||r<2?.4:1))&&all.every(p=>hypot(p[0]-x,p[1]-z)>=r+(r<2?HALF-1:HALF))
  for(const t of list){
    const s=t.house?shape(t,kind,chiefs?.has(t),d/walk.L):{r:1,size:1.15,h:3},tries=[];let done=null
    for(let more=0;more<26&&!done;more+=2)for(const side of t.house?[sides[k%sides.length],...sides.filter(v=>v!==sides[k%sides.length])]:[sides[(k+1)%sides.length]]){
      const e=max(reach[side]+(t.house?s.r:1),d)+more;if(e>walk.L)continue;const p=walk.at(e),o=HALF+s.r+(t.house?1:-.2);for(const out of t.house?[0,2]:[0]){const x=p.x-p.tz*side*(o+out),z=p.z+p.tx*side*(o+out);if(!clear(x,z,s.r))continue;tries.push({e:e+out*2+(side===sides[k%sides.length]?0:1.5),side,x,z,p,at:e})}
      if(tries.length){tries.sort((a,b)=>a.e-b.e);done=tries[0]}}
    if(!done)return null
    const gap=[1,2,3,5,4,6,2][t.pause]*(tight?.6:1);put.push({...t,...s,lamp:!t.house,x:done.x,z:done.z,tx:done.p.tx,tz:done.p.tz,d:done.at,side:done.side});reach[done.side]=done.at+s.r+(t.house?gap:.6);d=done.at+(t.house?1.6:1.2)+(t.pause>=3?gap*.5:0);if(t.house)k++}
  return {put,end:d}
}
function placed(kind,post,most,tight,r,run){ // one try at the whole town, or nothing if it does not fit
  const list=things(post.words,most,run),homes=list.filter(t=>t.house);if(!homes.length)return null
  const best=q=>q.reduce((a,b)=>b.weight>a.weight?b:a),guess=list.reduce((n,t)=>n+(t.house?shape(t,kind,false,.5).r+2.2:1.5)+(t.pause>=3?2.5:0),10)*(tight?.85:1)
  if(kind==='list'){
    const rows=post.lines.map((l,i)=>({mark:l.mark,list:list.filter(t=>t.line===i)})).filter(q=>q.list.length),put=[],streets=[],chief=best(homes);let z=0,h=0
    if(rows.length>9)return null
    rows.forEach((row,i)=>{const deep=max(2,...row.list.map(t=>t.house?shape(t,kind,t===chief).r:1)),line_=[];let x=0;z-=deep+1.5
      if(row.mark){const n={house:true,number:true,rows:[row.mark==='•'?'•':row.mark],word:'',weight:90,x:0,z,r:3,h:4,size:4,row:i};n.x=3;x=8;line_.push(n)}
      for(const t of row.list){const s=t.house?shape(t,kind,t===chief):{r:1,size:1.25,h:3},w=max(s.r,max(...t.rows.map(q=>span(q,s.size)))/4*(t.house?.96:1.02));x+=w;line_.push({...t,...s,lamp:!t.house,x,z:z+(t.house?0:min(2,deep-1)),row:i});x+=w+(t.pause===1?1.6:.9)}
      for(const q of line_){q.x-=x/2;q.base=h;q.tx=0;q.tz=-1;q.d=q.x;put.push(q)}
      const front=z+deep+HALF+.5,half=max(8,x/2+3);streets.push({pts:line([[-half,front],[half,front]]).even,half:HALF,h:i?h-1:0,row:i});z-=deep+HALF*2+1;h+=2;if(half>EDGE)z=-1e4})
    if(z<-1e3||abs(z)>EDGE*2)return null
    // One stair goes up through all of them, on the right.
    const side=max(...put.map(q=>q.x+q.r))+6,first=streets[0].pts[0][1];if(side>EDGE-3)return null
    streets.forEach((s,i)=>{s.pts=line([[s.pts[0][0],s.pts[0][1]],[side,s.pts[0][1]]]).even});streets.push({pts:line([[side,first],[side,streets[rows.length-1].pts[0][1]]]).even,half:HALF-.5,h:null})
    return {put,streets,chief:put.findIndex(q=>q.w===chief.w)}
  }
  if(kind==='cheer'){
    const chief=best(homes),n=max(5,min(8,post.lines.length+new Set(list.map(t=>t.sentence)).size+2)),share=list.reduce((a,t)=>a+(t.house?7:2),0)/n,rays=[[]];let load=0
    const at=list.indexOf(chief);list.forEach((t,i)=>{if(t===chief)return;const w=t.house?7:2;if(load+w*.5>share&&rays.length<n){rays.push([]);load=0}rays[rays.length-1].push(t);load+=w})
    const big=shape(chief,kind,true),put=[{...chief,...big,x:0,z:0,tx:0,tz:-1,d:0}],streets=[{pts:arc(big.r+HALF+1.5,-90,-450).map(p=>p.map(say)),half:HALF,h:6}],taken=[{x:0,z:0,r:big.r}],spin=(r()-.5)*24
    for(let i=0;i<n;i++){const a=(-90+spin-360/n*(i+.0))*PI/180,ux=cos(a),uz=-sin(a),in_=big.r+HALF*2+3,want=(rays[i]??[]).reduce((q,t)=>q+(t.house?shape(t,kind).r*1.3+2.6:1.6),8);let ok=null
      for(let long=max(16,want*.8);long<=EDGE-in_-2&&!ok;long+=4){const walk=line([[ux*in_,uz*in_],[ux*(in_+long),uz*(in_+long)]]);const got=lay(rays[i]??[],walk,{taken:[...taken,...put.slice(1)],kind,street:[],tight,turn:i});if(got)ok={got,walk}}
      if(!ok)return null;for(const q of ok.got.put){const near=1-min(1,q.d/max(1,ok.walk.L));if(!q.lamp)q.h=min(28,round(q.h*(.8+.65*near)));put.push({...q,ray:i})}streets.push({pts:line([[ux*(big.r+3),uz*(big.r+3)],[ux*(in_+ok.walk.L),uz*(in_+ok.walk.L)]]).even,half:HALF-.5,h:null,fall:true})}
    return {put,streets,chief:0,order:(a,b)=>list.findIndex(t=>t.w===a.w&&t.rows===a.rows)-list.findIndex(t=>t.w===b.w&&t.rows===b.rows)}
  }
  // One street. The word it was all about stands apart: at the end, on the dot, or in the middle.
  const body=[...list];let chief,tail=[]
  const laugh=/^(?:(?:ha|he|ja){2,}h?|lol|lmao|rofl|jk)\W*$/i,real=homes.filter(t=>!laugh.test(t.word)&&!/\p{Extended_Pictographic}/u.test(t.word)),pool=real.length?real:homes,end=pool.filter(t=>t.sentence===pool[pool.length-1].sentence)
  chief=kind==='question'?pool[pool.length-1]:kind==='joke'?best(end):best(pool.slice(-max(1,ceil(pool.length*.45))))
  const at=body.indexOf(chief);if(kind==='question')tail=body.splice(at);else body.splice(at,1)
  const mk=kind==='question'?hook:kind==='joke'?ring:avenue,cap=kind==='question'?176:kind==='joke'?262:330,big=shape(chief,kind,true,1)
  for(let L=max(kind==='talk'?38:60,guess);L<=cap;L*=1.09){
    const walk=mk(L),taken=[],last=walk.even[walk.even.length-1];let cx,cz
    if(kind==='joke'){cx=0;cz=0;if(walk.r<big.r+HALF*2+2)continue}else if(kind==='question'){cx=0;cz=last[1]+big.r+11}else{const p=walk.at(walk.L),g=big.r+HALF+1;cx=p.x+p.tx*g;cz=p.z+p.tz*g}
    taken.push({x:cx,z:cz,r:big.r+(kind==='joke'?0:1)})
    const got=lay(body,walk,{taken,kind,street:[],tight,sides:kind==='joke'?[1]:[1,-1]});if(!got)continue
    if(kind==='joke')for(const q of got.put)if(q.lamp){const l=hypot(q.x,q.z),k=(walk.r-HALF-.6)/l;q.x*=k;q.z*=k}
    const streets=[{pts:walk.even,half:HALF,h:null}],put=[...got.put,{...chief,...big,x:cx,z:cz,tx:0,tz:-1,d:walk.L}]
    if(kind==='question')tail.slice(1).forEach((t,i)=>{const a=(-60+i*34)*PI/180,R=big.r+3.4;put.push({...t,r:t.house?2:1,h:t.house?5:3,size:t.house?2.2:1.15,lamp:!t.house,x:cx+sin(a)*R*(t.house?1.7:1),z:cz+cos(a)*R*(t.house?1.7:1),tx:0,tz:-1,d:walk.L+i})})
    if(kind==='joke'){const g=[];for(let q=big.r+2;q<=walk.r;q++)g.push([0,q]);streets.push({pts:g,half:HALF-.5,h:null})}
    return {put,streets,chief:put.findIndex(q=>q.w===chief.w),walk,order:(a,b)=>list.findIndex(t=>t.rows===a.rows)-list.findIndex(t=>t.rows===b.rows)}
  }
  return null
}
const NAMES={question:'Bend',joke:'Ring',list:'Steps',cheer:'Star',talk:'Street'}
export function plan(text,{replies=[],picture=null}={}){
  const post=read(text),{kind,seed}=post;if(kind==='none'||kind==='link')return {kind,says:post.says}
  const r=dice(seed),C=colours(kind,seed,picture),facts={kind,seed,says:post.says,cut:post.cut};let got=null
  if(kind==='hush'){
    const put=[],n=9+floor(r()*5),R=21+r()*5;for(let i=0;i<n;i++){const a=(i+.5*r())/n*2*PI,q=3+floor(r()*3);put.push({rows:[],word:'',weight:60,mound:true,x:cos(a)*(R+q),z:sin(a)*(R+q),r:q,h:2+floor(r()*4),tx:0,tz:-1,d:i,size:2})}for(let i=0;i<7;i++){const a=i/7*2*PI+.2;put.push({rows:[],lamp:true,x:cos(a)*(R-6),z:sin(a)*(R-6),r:1,h:2,tx:0,tz:-1,d:i,size:1})}
    got={put:put.filter((p,i)=>put.every((q,j)=>j>=i||hypot(p.x-q.x,p.z-q.z)>=p.r+q.r+1)),streets:[{pts:arc(R-2.5,-90,-450).map(p=>p.map(say)),half:HALF,h:0}],chief:0,pool:{x:0,z:0,r:R-9}}
  }else for(const [most,tight] of [[40,0],[34,1],[28,1],[22,1],[17,1],[12,1],[8,1],[5,1],[3,1],[1,1]]){got=placed(kind,post,most,tight,r);if(got)break}
  let form=kind
  if(!got)for(const other of ['talk','joke'])for(const most of [24,14,7,2]){got??=placed(other,post,most,1,r,true);if(got){form=other;break}}
  const {put,streets}=got,chief=got.chief
  // How high the ground is under each of them.
  const all=streets.flatMap(s=>s.pts),rise=form==='talk'?min(8,max(2,round((got.walk?.L??40)/26))):0,L=got.walk?.L??1
  const lie=(q,x,z)=>form==='talk'?round(rise*min(1,(q.d??0)/L)):form==='question'?1:form==='joke'?round(min(3,max(0,(hypot(x,z)-10)/9))):form==='cheer'?round(max(0,6-hypot(x,z)/8)):0
  for(const q of put)q.base??=lie(q,q.x,q.z)
  // ---- the answers: they stand near the word that carries it, further off the less they have to do with it
  const answers=kind==='hush'?[]:replies.filter(t=>typeof t==='string').slice(0,40).map(t=>({post:read(t)})).filter(a=>!['none','link'].includes(a.post.kind)).slice(0,MOSTREPLIES),c0=put[chief]
  let mid=[0,0];for(const p of all){mid[0]+=p[0]/all.length;mid[1]+=p[1]/all.length}
  const out0=form==='joke'?PI/2:atan2(c0.z-mid[1],c0.x-mid[0]+1e-9)
  answers.forEach((a,i)=>{const quiet=a.post.kind==='hush',with_=quiet?128:agree(a.post),near=shares(a.post,post),heavy=quiet?[]:a.post.words.filter(w=>!w.filler),keep=new Set([...heavy].sort((p,q)=>q.weight-p.weight||a.post.words.indexOf(p)-a.post.words.indexOf(q)).slice(0,3)),rows=heavy.filter(w=>keep.has(w)).map(shown)
    const size=2.1,W=max(4,...rows.map(t=>span(t,size))),q={reply:i,with:with_,rows,word:'',weight:100,size,r:min(5,max(3,round(W/4*.6))),h:min(16,9+floor(a.post.words.length/4)),tx:0,tz:-1,d:0}
    const taken=put.map(p=>({x:p.x,z:p.z,r:p.r}));let spot=null,path=null
    for(let far=c0.r+q.r+7-min(3,near);far<c0.r+q.r+40&&!spot;far+=3)for(const da of [.55,-.55,1.15,-1.15,0,1.75,-1.75,2.35,-2.35,PI]){const x=c0.x+cos(out0+da)*far,z=c0.z+sin(out0+da)*far;if(taken.every(p=>hypot(p.x-x,p.z-z)>=p.r+q.r+2)&&all.every(p=>hypot(p[0]-x,p[1]-z)>=q.r+HALF)){
      const l=hypot(x-c0.x,z-c0.z),ux=(x-c0.x)/l,uz=(z-c0.z)/l,way=line([[c0.x+ux*(c0.r+1.6),c0.z+uz*(c0.r+1.6)],[x-ux*(q.r+1.6),z-uz*(q.r+1.6)]]).even,free=way.every(p=>taken.every(o=>(o.x===c0.x&&o.z===c0.z)||hypot(o.x-p[0],o.z-p[1])>=o.r+2))
      if(free||far>c0.r+q.r+24){spot=[x,z];path=free?way:null;break}}}
    if(!spot)return;[q.x,q.z]=spot;q.base=c0.base;if(path)streets.push({pts:path,half:2,h:c0.base});put.push(q)})
  // ---- into the middle of the floor
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;const skirt=q=>q.r+5;for(const q of put){x0=min(x0,q.x-skirt(q));x1=max(x1,q.x+skirt(q));z0=min(z0,q.z-skirt(q));z1=max(z1,q.z+skirt(q))}for(const p of all){x0=min(x0,p[0]-7);x1=max(x1,p[0]+7);z0=min(z0,p[1]-7);z1=max(z1,p[1]+7)}
  const dx=round(X/2-(x0+x1)/2),dz=round(Z/2-(z0+z1)/2),fits=q=>q.x+dx-q.r>4&&q.x+dx+q.r<X-5&&q.z+dz-q.r>4&&q.z+dz+q.r<Z-5
  const kept=put.filter(q=>q.reply===undefined||fits(q)),metre=(x,z)=>[say((x-X/2+.5)*2),say((z-Z/2+.5)*2)]
  const houses=[],lamps=[],signs=[],sorted=got.order?[...kept.filter(q=>q.reply===undefined)].sort(got.order).concat(kept.filter(q=>q.reply!==undefined)):kept;let n=0,head=0
  for(const q of sorted){
    const x=round(q.x+dx),z=round(q.z+dz),base=q.base;if(q.lamp){lamps.push({x,z,base,h:q.h,cap:q.pause>=3?2:1})}
    else{const wob=form==='joke'&&q.reply===undefined&&!q.mound?.55+r()*.9:0,turn=r()*2*PI,toward=[put[chief].x-q.x,put[chief].z-q.z],l=max(1e-9,hypot(...toward)),shift=Array.from({length:q.h+1},(_,j)=>{if(q.reply!==undefined){const s=(lean(q.with,j)-128)/8;return [say(toward[0]/l*s),say(toward[1]/l*s)]}const s=wob*sin(j*.55+turn)-wob*sin(turn);return [say(s*cos(turn)),say(s*sin(turn))]})
      const isChief=q===put[chief]&&kind!=='hush';if(isChief)head=houses.length
      houses.push({x,z,r:q.r,h:q.h,base,word:q.word,form:q.mound?'mound':form==='cheer'?'spire':form==='joke'?'stack':q.r>=4&&q.h<=6?'dome':q.h>q.r*3?'stack':'drop',paint:isChief?IDS.chief:q.reply!==undefined?(q.with<112?IDS.against:q.with>144?IDS.chief:IDS.house[(n+3)%6]):IDS.house[form==='list'?(q.row??0)%6:n%6],shift,lit:q.weight>95||isChief,...(q.reply!==undefined?{reply:q.reply,with:q.with}:null)});n++}
    if(!q.rows.length)continue
    // A sign stands across the street, so it reads for whoever walks up it and for whoever walks back. Where the street runs sideways it turns half toward the one who flies in.
    let nx=-q.tx,nz=-q.tz;if(nz<0){nx=-nx;nz=-nz}nz+=q.lamp?.75:1.15;const l=hypot(nx,nz),big_=q===put[chief]&&kind!=='hush',k=q.lamp?null:houses[houses.length-1],top=q.lamp?base+1+q.h+1:base+1+q.h,s=k?k.shift[k.shift.length-1]:[0,0],[mx,mz]=metre(x+s[0],z+s[1]),rows=q.rows
    signs.push({of:q.reply!==undefined?'reply':q.number?'number':'post',weight:say((q.weight??(q.lamp?40:128))/255),rows,at:k&&big_?[say(mx+nx/l*(q.r+1.6)*2),say((base+1)*2+min(q.h*2*.5,7.5)),say(mz+nz/l*(q.r+1.6)*2)]:[mx,say(top*2+1.5),mz],face:[say(nx/l),say(nz/l)],...(k&&big_?{heart:[mx,say((base+1)*2+min(q.h*2*.5,7.5)),mz],out:(q.r+1.6)*2}:null),size:q.size,house:k?houses.length-1:-1,lamp:q.lamp?lamps.length-1:-1})
    if(k&&q.h>=9&&!q.number&&!big_)signs.push({of:'door',rows:rows.slice(0,1),at:[...((f)=>{const [a,b]=metre(x+k.shift[2][0]+f[0]*(q.r+.75),z+k.shift[2][1]+f[1]*(q.r+.75));return [a,say((base+1)*2+4.2),b]})([nx/l,nz/l])],face:[say(nx/l),say(nz/l)],size:min(1.7,q.size*.6),house:houses.length-1,lamp:-1})
  }
  const C1=houses[head]??houses[0],ways=streets.map(s=>({pts:s.pts.map(([x,z])=>[say(x+dx),say(z+dz)]),half:s.half,h:s.h}))
  ways.forEach((s,i)=>{const from=streets[i];s.hs=from.pts.map(([x,z],j)=>s.h!==null?s.h:form==='list'?null:lie({d:j},x,z))
    if(form==='list'&&s.h===null){const rows=streets.filter(q=>q.row!==undefined).map(q=>[q.pts[0][1],q.h]);s.hs=from.pts.map(([,z])=>{let h=rows[0][1];for(let k=1;k<rows.length;k++){const [za,ha]=rows[k-1],[zb,hb]=rows[k];if(z<=za&&z>=zb)h=ha+(hb-ha)*(za-z)/(za-zb)}return round(h)})}delete s.h})
  const box=[x0+dx,z0+dz,x1+dx,z1+dz].map(v=>round(v)),face=max(...[box[2]-box[0],box[3]-box[1]]),big=read(text).words.find(w=>w.text&&houses[head]?.word===w.text)
  const S=32,tint=picture?[...picture.tint]:(()=>{const q=dice(seed^0x71e7),g=Array.from({length:81},()=>q()),a=C.paints[IDS.land],b=C.paints[IDS.land2],o=[];for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/S*7.99,v=y/S*7.99,i=floor(u),j=floor(v),f=u-i,e=v-j,t=(g[j*9+i]*(1-f)+g[j*9+i+1]*f)*(1-e)+(g[j*9+9+i]*(1-f)+g[j*9+10+i]*f)*e;for(let k=0;k<3;k++)o.push(round((a[k]*(1-t)+b[k]*t)*1e4)/1e4)}return o})()
    const foe=houses.map((h,i)=>({h,i})).filter(q=>q.h.reply!==undefined).sort((a,b)=>a.h.with-b.h.with)[0],off=foe?foe.h:null,corner=off?{reply:off.reply,at:[...((m)=>[m[0],(off.base+1)*2+1.2,m[1]])(metre(off.x+(C1.x-off.x)/max(1,hypot(C1.x-off.x,C1.z-off.z))*(off.r+3.5),off.z+(C1.z-off.z)/max(1,hypot(C1.x-off.x,C1.z-off.z))*(off.r+3.5)))].map(say)}:null
  // You come in from the side across from the corner, so the whole town lies between you and the one who waits. Nobody there: from the open end of the road.
  const heart=[box[0]+box[2]-X,box[1]+box[3]-Z],[ox,oz]=corner?[heart[0]-corner.at[0],heart[1]-corner.at[2]]:[0,0],ol=hypot(ox,oz),[wx,wz]=ol>6?[ox/ol,oz/ol]:[0,1],edge=min((box[2]-box[0])/max(1e-6,abs(wx)),(box[3]-box[1])/max(1e-6,abs(wz)))+max(8,face*.22),keep=v=>say(max(-138,min(138,v)))
  const arrive={at:[keep(heart[0]+wx*edge),say(min(118,max(40,face*.72))),keep(heart[1]+wz*edge)],look:[say(heart[0]),4,say(heart[1])]}
  const name=kind==='hush'?'Quiet Garden':`${(w=>w.length?w[0].toUpperCase()+w.slice(1):'')([...(C1?.word||'This')].slice(0,16).join('').replace(/[’'-]\p{Ll}*$/u,''))} ${NAMES[kind]}`
  return {...facts,form,name,houses,lamps,signs,streets:ways,chief:head,box,pool:got.pool?{x:got.pool.x+dx,z:got.pool.z+dz,r:got.pool.r}:null,paints:C.paints,sky:C.sky,ink:C.ink,tint,light:picture?[...picture.light]:null,arrive,corner:corner??null}
}
