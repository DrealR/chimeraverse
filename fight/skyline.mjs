// The skyline of three worlds. Near you, blocks that break. Out past where
// anyone can fly, the same towns go on, drawn coarser the further they are,
// until a street is a string of lights and a house is a blob of colour.
//
// Rule: one shape is asked again at every distance, detail is spent by how
// large it looks, a window is lit because someone is home, and each landmark
// keeps a street open so you can find it from the middle.
// Mass: arcades, eaves, belfries, quays, cords, cranes, and people at work.
//
// Only + - * / and square roots here, which every machine rounds the same way.
// No sine from the machine, no clock, no random: the same input, the same town.
import {makeGrid} from './law.mjs'
import {dice,hash,noise} from './build.mjs'
import {worlds} from './voyage.mjs'
import {CELL,X,Y,Z,paints} from './city.mjs'
const {floor,abs,max,min,sqrt,round}=Math,P=paints
import {lively} from './people/on.mjs'
import {paving,SQUARE} from './square.mjs' // flat ground in the middle
export const DAY=480,EYE=4,REACH=232 // seconds in a day, metres to the eye of someone on a boat, metres no fighter gets past
const toward=(x,z)=>{const l=sqrt(x*x+z*z);return Object.freeze([x/l,z/l])}

// --- who is home
// Rule: the star never sets on these towns, so everyone keeps their own hours.
export function person(seed,i){const r=k=>hash(i,k,seed),out=.28+.10*r(2);return {from:r(1),out,bed:out+.10+.14*r(3),sleep:.24+.08*r(4)}}
export function state(p,t){let u=t/DAY-p.from;u-=floor(u);return u<p.out?'out':u>=p.bed&&u<p.bed+p.sleep?'asleep':'home'}
export const homesLit=(homes,t)=>homes.reduce((n,h)=>n+(state(h.who,t)==='home'),0)
// Turn the lamps on and off to match. Only the paint changes. A broken window stays broken.
export function tend(grid,homes,t,touch=null){
  let n=0;for(const h of homes){const on=state(h.who,t)==='home',want=on?h.on:h.off,was=on?h.off:h.on;for(const i of h.cells)if(grid.cells[i]===was){grid.cells[i]=want;touch?.(i);n++}}
  return n
}

// --- where the landmarks stand. toward: the way there from the middle. open: half the width of its street, in blocks.
const mark=(key,name,x,z,far,tall,open)=>Object.freeze({key,name,toward:toward(x,z),far,tall,open})
export const landmarks=Object.freeze({
  spark:Object.freeze([mark('gap','The Spark Gap',.361,-.933,720,270,9),mark('wheel','The Tide Wheel',.985,.17,560,190,5),mark('spires','The Five Spires',-.42,.91,640,262,5),mark('screw','The Long Stair',-.92,-.39,800,280,5)]),
  lantern:Object.freeze([mark('arch','The Low Arch',-.995,.098,560,200,8),mark('keeper','The Keeper',.5,-.866,520,245,5),mark('tree','The Lantern Tree',.766,.643,620,230,5),mark('nine','The Nine Roofs',-.26,.966,740,262,5)]),
  bell:Object.freeze([mark('fork','The Tuning Fork',.617,.787,700,300,8),mark('great','The Great Bell',-.766,.643,600,240,5),mark('organ','The Tide Organ',-.819,-.574,760,270,5),mark('fan','The Fan Shell',.819,-.574,560,215,5)])
})
// How far a point is outside the nearest landmark's street. Below zero is in the street.
const beside=(key,x,z)=>{let b=1e9;for(const m of landmarks[key]){const [a,c]=m.toward;if(x*a+z*c>0)b=min(b,abs(x*c-z*a)-m.open)}return b}

// Who works at what, and how many it takes.
const trades={spark:['lift','lift','haul','weld','sell','haul','sweep','weld','haul','sell','sweep','sell','haul','weld','sweep','sell'],lantern:['lift','lift','haul','hang','sell','haul','sweep','hang','haul','sell','sweep','hang','haul','sell','sweep','hang'],bell:['lift','lift','haul','cast','ring','haul','sweep','ring','haul','cast','sweep','ring','haul','cast','sweep','ring']}
const crews={lift:2,haul:3,weld:2,sell:2,sweep:1,hang:2,cast:2,ring:1}
export const crew=(b,t)=>b.jobs.flatMap(j=>j.crew).map(([p,q])=>state(b.homes[p].who,t)==='out'?p:q)

// --- near: blocks that break
export function near(key,seed=1){
  if(!Object.hasOwn(landmarks,key))throw new RangeError('no such world')
  if(!Number.isFinite(seed))throw new RangeError('seed')
  const g=makeGrid(X,Y,Z,CELL),r=dice(seed),flats=new Map(),stood=[],jobs=[],cords=[],mx=X/2,mz=Z/2
  const put=(x,y,z,v)=>{if(v&&x>=0&&z>=0&&x<X&&z<Z&&y>=0&&y<Y-3)g.set(x,y,z,v)}
  const flat=(k,x,y,z,on,off)=>{if(hash(k,7,seed)>.55)return off;let h=flats.get(k);if(!h)flats.set(k,h={who:null,on,off,cells:[]});h.cells.push(g.at(x,y,z));return off}
  // Rule: a building is a shell with floors. inside() says where it is. Walls, floors and what meets the sky are blocks, so it can be cut, and what is above the cut comes down.
  const raise=(cx,cz,w,h,inside,paint,floors=5)=>{
    const n=2*w+3,v=new Uint8Array(n*n*(h+2)),at=(x,y,z)=>x+w+1+n*(z+w+1+n*(y+1))
    for(let y=0;y<h;y++)for(let z=-w;z<=w;z++)for(let x=-w;x<=w;x++)if(inside(x,y,z))v[at(x,y,z)]=1
    for(let y=0;y<h;y++)for(let z=-w;z<=w;z++)for(let x=-w;x<=w;x++){if(!v[at(x,y,z)])continue
      const wall=!(v[at(x+1,y,z)]&&v[at(x-1,y,z)]&&v[at(x,y,z+1)]&&v[at(x,y,z-1)]),lid=y>0&&!(v[at(x,y+1,z)]&&v[at(x,y-1,z)])
      let hold=false;if(y>0&&!wall&&!lid)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(!v[at(x+a,y+1,z+b)]||!v[at(x+a,y-1,z+b)])hold=true // where it steps in, a course under the narrower wall carries it
      if(wall||lid||hold||y%floors===0)put(cx+x,y,cz+z,paint(x,y,z,wall,lid,cx+x,cz+z))}
  }
  const fits=(x,z,w)=>{for(const [a,b] of [[0,0],[w,w],[w,-w],[-w,w],[-w,-w]]){const u=x+a-mx,v=z+b-mz,d=u*u+v*v;if(d<23*23||d>71*71||beside(key,u,v)<0)return false}return stood.every(s=>max(abs(s[0]-x),abs(s[1]-z))>s[2]+w+1)}
  const pier=(cx,cz,w)=>{for(let z=-w-1;z<=w+1;z++)for(let x=-w-1;x<=w+1;x++)if(!g.get(cx+x,0,cz+z))put(cx+x,0,cz+z,P.pier)}
  // which face of a building a block is on, and how far along it
  const face=(x,z)=>abs(x)>=abs(z)?(x>0?[0,z]:[1,z]):(z>0?[2,x]:[3,x])
  const bay=(id,x,y,z,tall,wide)=>{const [f,u]=face(x,z);return id*65536+floor(y/tall)*256+f*32+floor((u+15)/wide)}
  let id=0
  const style={
    spark:{ // a harbour town that grew upward: stone arcades, glass shafts, crowns
      row(cx,cz,w,h,n){const top=h-w,pale=n>.5;raise(cx,cz,w,h,(x,y,z)=>max(abs(x),abs(z))<=w&&(y<top||(n>.25?abs(x):abs(z))<=w-(y-top)),(x,y,z,wall,lid,X_,Z_)=>{
        if(y>=top)return wall||lid?P.cedarRed:P.cedarDark;if(!wall)return P.sand;if(y<1)return P.stone;if(max(abs(x),abs(z))===w&&min(abs(x),abs(z))===w)return P.sand
        const c=x+z+30;return y<3?(c%3?flat(bay(id,x,0,z,3,3),X_,y,Z_,P.slot,shut):P.stone):y%3&&c%2?flat(bay(id,x,y,z,3,3),X_,y,Z_,P.slot,shut):y%6===5?P.bronze:pale?P.sand:P.stone},4)},
      tall(cx,cz,w,h,n,m){const kind=floor(n*4),cut=.5+.3*m,q=y=>y<4?w:y<h*cut?w-1:y<h*.86?max(1,w-2):max(1,w-3),plan=(x,z,a)=>kind===1?min(abs(x),abs(z))<=a*.5&&max(abs(x),abs(z))<=a:kind===2?abs(x)+abs(z)<=a*1.5&&max(abs(x),abs(z))<=a:max(abs(x),abs(z))<=a
        const crown=h-(kind===3?9:6);raise(cx,cz,w,h,(x,y,z)=>y<crown?plan(x,z,q(y)):kind===3?abs(x)===max(1,w-3)&&abs(z)<=max(1,w-3):kind===0?plan(x,z,max(1,w-3))&&x+z<=(h-y)*.9-2:abs(x)+abs(z)<=(y>crown+2?0:1),(x,y,z,wall,lid,X_,Z_)=>{
          if(y<4)return !wall?P.sand:y===3?P.bronze:(x+z+30)%4===0?P.stone:flat(bay(id,x,0,z,4,4),X_,y,Z_,P.slot,shut)
          if(y>=crown)return kind===3?P.bronze:y===h-1&&kind?P.beacon:kind?P.steel:P.glassEdge
          if(!wall)return P.glassDeep;if(lid)return P.bronze
          const a=q(y),edge=abs(x)+abs(z)>=a*(kind===2?1.5:2)-.6;if(edge)return m>.5?P.glassEdge:P.steel;if(y%10===9)return P.steel
          return flat(bay(id,x,y,z,m>.3?3:4,3),X_,y,Z_,P.glassWarm,P.glassDeep)})}
    },
    lantern:{ // cedar and paper on stilts, wide roofs, a light at every corner
      row(cx,cz,w,h,n){const floors_=h>10?2:1,s=5,top=3+floors_*s;raise(cx,cz,w+1,top+4,(x,y,z)=>{const d=max(abs(x),abs(z));if(y<2)return d===w&&(abs(x)===abs(z)||x*z===0);if(y===2)return d<=w+1;const k=y-3,t=floor(k/s);if(t>=floors_)return d<=w-1-(y-top)&&d>=0;const q=w-1-t;return k%s===s-1?d<=q+2:d<=q},(x,y,z,wall,lid,X_,Z_)=>{
        if(y<3)return P.cedarDark;const k=y-3,d=max(abs(x),abs(z));if(y>=top||k%s===s-1)return P.cedarRed;if(!wall)return P.cedarDark;const q=w-1-floor(k/s);return abs(x)===q&&abs(z)===q||k%s===0?P.cedarDark:flat(bay(id,x,k,z,s,3),X_,y,Z_,P.paperLit,P.paperDim)},s)
        for(const a of [-1,1])for(const b of [-1,1])put(cx+a*(w+1),2+s-1,cz+b*(w+1),P.lantern)},
      tall(cx,cz,w,h,n,m){const step=n>.55?7:6,tiers=max(2,floor((h-5)/step)),wide=t=>max(1,w-1-floor(t*(w-1)/(tiers+1))),top=3+tiers*step
        raise(cx,cz,w+1,top+7,(x,y,z)=>{const d=max(abs(x),abs(z));if(y<2)return d<=w&&(abs(x)%w===0&&abs(z)%w===0||d===0||d===w&&x*z===0);if(y===2)return d<=w+1;if(y>=top)return y<top+2?d<=1:d===0;const t=floor((y-3)/step),k=(y-3)%step,q=wide(t);return k===step-1?d<=q+2:k===0&&t?d<=q||abs(x)===wide(t-1)+2&&abs(z)===wide(t-1)+2:d<=q},(x,y,z,wall,lid,X_,Z_)=>{
          if(y<3)return P.cedarDark;if(y>=top)return y===top+6?P.lantern:P.cedarRed;const t=floor((y-3)/step),k=(y-3)%step,q=wide(t),d=max(abs(x),abs(z));if(k===step-1||d>q)return P.cedarRed;if(!wall)return P.cedarDark
          return abs(x)===q&&abs(z)===q||k===0||m>.6&&k===3?P.cedarDark:flat(bay(id,x,y-3,z,step,3),X_,y,Z_,P.paperLit,P.paperDim)},step)
        for(let t=0;t<tiers;t++)for(const a of [-1,1])for(const b of [-1,1]){const q=wide(t)+2;put(cx+a*q,3+t*step+step-2,cz+b*q,P.lantern)}}
    },
    bell:{ // stone drums and domes, open belfries, everything that can ring
      row(cx,cz,w,h,n){const top=h-w-1;raise(cx,cz,w,h,(x,y,z)=>y<top?max(abs(x),abs(z))<=w:x*x+z*z+(y-top)*(y-top)<=(w+.4)*(w+.4),(x,y,z,wall,lid,X_,Z_)=>{
        if(y>=top)return n>.5?P.patina:P.bronze;if(!wall)return P.sand;const e=min(abs(x),abs(z))===w,c=x+z+32;if(y===0||e)return P.stone;if(y===top-1)return P.bronze;if(y<4)return c%4<2&&y<3?0:P.stone;return y%4===1||y%4===2?c%3?flat(bay(id,x,y,z,4,3),X_,y,Z_,P.slot,shut):P.sand:P.sand},4)},
      tall(cx,cz,w,h,n,m){
        if(n<.42){const top=h-w-3;raise(cx,cz,w,h,(x,y,z)=>{const d=x*x+z*z;return y<top?d<=Math.pow((w+.4-(y>top*.55?1:0)+(y%12===11?1:0)),2)&&max(abs(x),abs(z))<=w:y<h-2?d+(y-top)*(y-top)<=(w-.2)*(w-.2):d===0},(x,y,z,wall,lid,X_,Z_)=>{ // a drum under a dome
          if(y>=top)return y>=h-2?P.bell:m>.5?P.patina:P.bronze;if(!wall)return P.sand;if(y%12===11)return P.bronze;if(y<2)return P.stone;const c=x*3+z*5+90;return y%6>1&&y%6<5&&c%4?flat(bay(id,x,y,z,6,3),X_,y,Z_,P.slot,shut):P.stone},6)}
        else if(n<.74){const a=max(2,w-2),top=h-12;raise(cx,cz,a+1,h,(x,y,z)=>{const d=max(abs(x),abs(z));return y<top?d<=a+(y<3||y%14===13?1:0):y<top+7?abs(x)===a&&abs(z)===a||x===0&&z===0&&y>top+3||y===top+3&&d<=1||y===top+2&&d<=1&&d>0:y===top+7?d<=a+1:abs(x)+abs(z)<=a+1-(y-top-7)},(x,y,z,wall,lid,X_,Z_)=>{ // a tower with an open top, and its bell
          if(y>=top&&y<top+7)return max(abs(x),abs(z))<a?P.bell:P.stone;if(y>=top+7)return P.patina;if(y%14===13)return P.bronze;if(!wall)return P.sand;return y>3&&y%7>1&&y%7<5&&abs(face(x,z)[1])<=1?flat(bay(id,x,y,z,7,3),X_,y,Z_,P.slot,shut):P.stone},7)}
        else{const steps=4,part=floor(h*.62/steps);raise(cx,cz,w,part*steps+1,(x,y,z)=>max(abs(x),abs(z))<=w-floor(y/part)&&y<part*steps||y===part*steps&&x*x+z*z<=2,(x,y,z,wall,lid,X_,Z_)=>{ // terraces
          if(y===part*steps)return P.bell;if(!wall)return P.sand;const k=y%part,c=x+z+32;return k===part-1?P.patina:k===0?P.stone:c%4===0?P.sand:flat(bay(id,x,y,z,part,4),X_,y,Z_,P.slot,shut)},part)}}
    }
  }[key]
  const stand=(x,z,w,h,row)=>{id++;const n=r(),m=r();pier(x,z,w);style[row?'row':'tall'](x,z,w,min(h,Y-6),n,m);stood.push([x,z,w,min(h,Y-6),row,n,m])}
  // Rows first, along both sides of every street, so the streets have walls.
  for(const m of landmarks[key]){const [a,c]=m.toward,k=abs(a)+abs(c)
    for(const s of [-1,1])for(let d=27;d<66;){const w=2+floor(r()*2),o=m.open+w*k+1.2,x=round(mx+a*d-c*s*o),z=round(mz+c*d+a*s*o),h=9+floor(r()*7);if(fits(x,z,w)){stand(x,z,w,h,true);d+=w*2+2}else d++}}
  // Then the town behind them, highest near the middle.
  for(let j=0;j<11;j++)for(let i=0;i<11;i++){
    const jx=r(),jz=r(),n=r(),m=r();let done=false
    for(let w=n<.2?4:5;w>=3&&!done;w--)for(const [a,b] of [[0,0],[2,0],[-2,0],[0,2],[0,-2],[3,3],[-3,-3],[3,-3],[-3,3]]){const x=12+i*12+a+round((jx-.5)*2),z=12+j*12+b+round((jz-.5)*2);if(!fits(x,z,w))continue
      const d=sqrt((x-mx)*(x-mx)+(z-mz)*(z-mz));stand(x,z,w,floor((26+48*m)*(d<46?1:.72)),false);done=true;break}
  }
  // And small places in the gaps, because nobody leaves a gap for long.
  for(let k=0;k<700;k++){const x=4+floor(r()*(X-8)),z=4+floor(r()*(Z-8)),w=2+floor(r()*2),h=10+floor(r()*16);if(fits(x,z,w))stand(x,z,w,h,k%3>0)}
  // Streets: a canal with a quay on each side, and bridges low enough to see over.
  const deck=key==='lantern'?P.cedarDark:P.pier,rail=key==='lantern'?P.lantern:key==='bell'?P.bell:P.bronze
  for(let z=0;z<Z;z++)for(let x=0;x<X;x++){const u=x+.5-mx,v=z+.5-mz,d=u*u+v*v
    if(d<30*30&&!g.get(x,0,z)){const f=paving(key,u,v,landmarks[key],seed);if(f)g.set(x,0,z,f)}
    if(d>13.2*13.2&&d<15*15&&!g.get(x,0,z)&&hash(floor(u/4),floor(v/4),seed)<.72)g.set(x,0,z,P.pier) // low steps ring the open water
    for(const m of landmarks[key]){const [a,c]=m.toward,s=u*a+v*c,o=abs(u*c-v*a);if(s<20||s>70)continue
      if(o>=m.open-3&&o<m.open+2.5&&!g.get(x,0,z))g.set(x,0,z,deck)
      for(const b of [38,58])if(abs(s-b)<1.6&&o<m.open){if(!g.get(x,2,z))g.set(x,2,z,deck);if(o>=m.open-2){if(!g.get(x,0,z))g.set(x,0,z,deck);if(!g.get(x,1,z))g.set(x,1,z,deck)}if(abs(s-b)>=.9&&o<m.open-2&&floor(o)%4===1)put(x,3,z,rail)}}}
  // Rule: work happens on the quays, where the boats come in. Whatever is as large as a block is a block, and breaks. Mass: cranes, stalls, frames, cargo.
  const wants=trades[key].slice()
  for(const k of [24,30,46,52,65])for(let i=0;i<4;i++)for(const side of [1,-1]){
    const m=landmarks[key][i],[a,c]=m.toward,o=m.open-1.5,n=[c*side,-a*side],at=[(a*k-n[0]*o)*CELL,CELL,(c*k-n[1]*o)*CELL],cell=(al,ac)=>[floor((at[0]+a*al+n[0]*ac)/CELL+mx),floor((at[2]+c*al+n[1]*ac)/CELL+mz)]
    let free=wants.length>0;for(let al=-7;al<=7&&free;al+=1)for(const ac of [-1.4,0,1.4]){const [x,z]=cell(al,ac);if(!g.get(x,0,z)||g.get(x,1,z)||g.get(x,2,z)||g.get(x,3,z))free=false}
    if(!free)continue
    const w=wants.findIndex(t=>t!=='lift'||i===0);if(w<0)continue
    const kind=wants.splice(w,1)[0],[wood,metal]=key==='spark'?[P.cedarRed,P.steel]:key==='lantern'?[P.cedarDark,P.cedarRed]:[P.stone,P.bronze],set=(al,y,ac,v)=>{const [x,z]=cell(al,ac);put(x,y,z,v)}
    let tip=null
    if(kind==='lift'){const [x,z]=cell(0,-1);for(let y=1;y<10;y++)put(x,y,z,metal);for(let r=-3;r<=8;r+=.5){const [u,v]=cell(0,r);if(!g.get(u,10,v))put(u,10,v,r<-2?P.slab:metal);if(r===8)tip=[u,10,v]}}
    if(kind==='haul')for(const e of [-7,7]){set(e,1,-1,wood);set(e,1,1,P.cedarDark);if(e>0)set(e,2,-1,wood)}
    if(kind==='weld')for(const e of [-3,-1,1]){set(e,1,-1,P.slab);if(e<0)set(e,2,-1,metal)}
    if(kind==='sell')for(let e=-3;e<=3;e+=1){if(abs(e)===3)set(e,1,-1,P.cedarDark);set(e,2,-1,key==='bell'?P.patina:P.cedarRed)}
    if(kind==='cast'){set(-3,1,-1,P.slot);set(-3,2,-1,P.stone);set(-3,3,-1,P.stone)}
    if(kind==='ring'||kind==='hang')for(let e=-3;e<=3;e+=1){if(abs(e)===3){set(e,1,-1,wood);set(e,2,-1,wood)}set(e,3,-1,metal)}
    jobs.push({kind,at,along:[a,c],over:n,tip,crew:new Array(crews[kind]).fill(0).map(()=>[])})
  }
  // Cords cross the streets from wall to wall, with a light on each.
  for(let i=0;i<4;i++){const m=landmarks[key][i],[a,c]=m.toward;for(const k of [27,34,42,49,56,63]){let ends=[];for(const side of [1,-1])for(let o=m.open;o<m.open+7;o+=.5){const x=floor(mx+a*k-c*side*o),z=floor(mz+c*k+a*side*o),y=5+floor(hash(i,k,seed)*3);if(g.get(x,y,z)){ends.push([x,y,z]);break}}if(ends.length===2)cords.push({ends,sag:1.6+2*hash(k,i,seed)})}}
  // Nothing hangs in the air: whatever the ground does not hold was never built.
  const held=new Uint8Array(g.cells.length),q=[];for(let z=0;z<Z;z++)for(let x=0;x<X;x++)if(g.get(x,0,z)){const i=g.at(x,0,z);held[i]=1;q.push(i)}
  const A=X,B=X*Z;while(q.length){const i=q.pop(),x=i%A,z=floor(i/A)%Z,y=floor(i/B);for(const n of [x+1<X?i+1:-1,x?i-1:-1,z+1<Z?i+A:-1,z?i-A:-1,y+1<Y?i+B:-1,y?i-B:-1])if(n>=0&&g.cells[n]&&!held[n]){held[n]=1;q.push(n)}}
  for(let i=0;i<g.cells.length;i++)if(!held[i])g.cells[i]=0
  const homes=[];for(const h of flats.values()){h.cells=h.cells.filter(i=>g.cells[i]===h.off);if(!h.cells.length)continue;h.who=person(seed,homes.length);homes.push(h)}
  // Rule: every spot is kept by two neighbours, half a day each. While one works, their window is dark.
  const taken=new Set();for(const [j,job] of jobs.entries())for(const [n,spot] of job.crew.entries())for(const half of [0,.5]){
    let best=-1,near_=1e18;for(let i=0;i<homes.length;i++){if(taken.has(i))continue;const q=homes[i].cells[0],x=(q%X+.5-mx)*CELL-job.at[0],z=(floor(q/X)%Z+.5-mz)*CELL-job.at[2],y=floor(q/(X*Z))*CELL,d=x*x+z*z+y*y;if(d<near_){near_=d;best=i}}
    let from=hash(j,n,seed+5)+half;from-=floor(from);taken.add(best);spot.push(best);homes[best].who={from,out:.5,bed:.64,sleep:.25}}
  tend(g,homes,0);g.free=SQUARE.free // cells round the middle where nothing is parked: that is where people run
  return {key,seed,grid:g,homes,jobs,cords,stood}
}

// --- far: paints no near block uses. [colour, shine, light it gives, pattern], as in the view's own table.
const rock=7,leaf=15,plaster=23,coat=31,coat2=39,sail=47,hood=55,shut=38,skin=46,skin2=54,skin3=62
// Far walls: two colours for each world, each with its lamps on or off. Plain, because a pattern smaller than a dot of the screen only shimmers.
const blobs={spark:[[8,16],[24,32]],lantern:[[40,33],[41,18]],bell:[[26,34],[42,27]]}
export const look=Object.freeze({
  [rock]:[.20,.19,.20,.10,0,0,0,0],[leaf]:[.055,.13,.085,.05,0,0,0,0],[plaster]:[.74,.68,.60,.12,0,0,0,0],
  [shut]:[.085,.075,.075,.35,0,0,0,3],[skin]:[.56,.36,.24,.2,0,0,0,0],[skin2]:[.30,.17,.11,.2,0,0,0,0],[skin3]:[.12,.075,.06,.25,0,0,0,0],
  [coat]:[.50,.26,.07,.1,0,0,0,0],[coat2]:[.10,.24,.34,.1,0,0,0,0],[sail]:[.78,.66,.50,.05,.05,.035,.02,0],[hood]:[.80,.62,.30,.1,0,0,0,0],
  8:[.42,.36,.31,.08,0,0,0,0],16:[.46,.36,.26,.08,.62,.33,.12,0],24:[.10,.19,.24,.5,0,0,0,0],32:[.16,.18,.18,.5,.70,.40,.16,0],
  40:[.27,.15,.10,.08,0,0,0,0],33:[.42,.24,.12,.08,.85,.42,.14,0],41:[.44,.38,.32,.08,0,0,0,0],18:[.50,.36,.24,.08,.72,.42,.18,0],
  26:[.50,.42,.31,.08,0,0,0,0],34:[.54,.42,.27,.08,.60,.36,.13,0],42:[.21,.34,.30,.2,0,0,0,0],27:[.30,.34,.24,.2,.55,.38,.15,0]
})

// --- landmarks
// A smooth turn made of plain arithmetic: within a thousandth of a sine.
export const swing=u=>{u-=floor(u);const h=u<.5?u*2:u*2-1,y=4*h*(1-h);return (u<.5?1:-1)*y*(.775+.225*y)}
const rod=(u,v,a,b,c,d)=>{const x=c-a,y=d-b,t=max(0,min(1,((u-a)*x+(v-b)*y)/(x*x+y*y))),p=u-a-x*t,q=v-b-y*t;return sqrt(p*p+q*q)} // how far from a bar
const around=(u,z)=>{const t=u/(abs(u)+abs(z)+1e-9);return (z>0?1-t:3+t)/4} // the way round, 0 to 1, without an angle
const lamp=(u,v,p,k=0)=>hash(floor(u/10),floor(v/10),k)<p
// Rule: a landmark is one question, what is here?, asked at u across, v up and z toward the town, in metres. Mass: the bands, windows and roofs in the answer.
const shapes={
  spark:[
    {U:160,D:30,f(u,v,z){const a=abs(u);if(v<16)return a>84&&a<158&&abs(z)<26?v>11?P.bronze:P.stone:0;if(v>270)return 0;const k=v/270,x=122-94*k*k*k,t=17-11*k,e=x-a;if(abs(e)>t||abs(z)>t*.9)return 0;return v>258?P.bell:e>t-5&&v>40?P.strip:v%50<6?P.bronze:P.steel}},
    {U:108,D:34,broad:1.15,f(u,v,z){if(v<11)return abs(u)<100&&abs(z)<32?P.stone:0;if(abs(z)>14&&abs(z)<26&&min(rod(u,v,-58,0,0,98),rod(u,v,58,0,0,98))<6)return P.cedarDark;const h=v-46;return u>70&&z<12?(h<0?(lamp(u,v,.4)?P.slot:P.sand):h<22-abs(u-88)?P.cedarRed:0):0},
     turn:{at:[0,98],f(u,v,z){const y=v-98,r=sqrt(u*u+y*y);if(abs(z)>10||r>92)return 0;let bar=99;for(let i=0;i<6;i++)bar=min(bar,abs(u*swing(i/12)-y*swing(i/12+.25)));if(r>80)return bar<11?P.bronze:0;if(r>69)return P.cedarRed;return r<13?P.bronze:bar<4&&abs(z)<8?P.cedarDark:0}}},
    {U:124,D:62,f(u,v,z){const hill=66*(1-u*u/14400-z*z/3700)+(noise(u/17,z/17,3)-.5)*20;for(const [x,y,h,w] of [[0,0,262,15],[-34,12,196,11],[38,8,212,11],[-74,4,140,10],[76,-4,152,10]]){const a=max(abs(u-x),abs(z-y)),top=h*.72;if(a<=w*(v<top?1:max(.45,(h-v)/(h-top)))+(v>top&&v<top+6?4:0)&&v<h&&v>hill-20)return v>h-9?P.bell:v>top?P.patina:a>w-5&&abs(u-x)<4&&v%26<15?P.slot:v%44<5?P.bronze:P.sand}
      if(v<hill)return v>hill-9&&v>10?(lamp(u,v,.35,1)?P.slot:lamp(u,v,.6,2)?P.cedarRed:P.stone):rock;return 0}},
    {U:72,D:72,f(u,v,z){const r=sqrt(u*u+z*z),k=v/280,big=30+40*k*k;if(v>262)return r<10?P.paperLit:0;if(r<13+(v<20?14:0))return lamp(u+z,v,.35)?P.glassWarm:P.glassDeep;let w=around(u,z)-v/58;w-=floor(w);return r<big&&w<.34?w<.12?P.stone:r>big-8?P.strip:P.bronze:0}}
  ],
  lantern:[
    {U:138,D:34,broad:1.3,f(u,v,z){const n=(noise(u/19+9,v/19,5)-.5)*.34,o=u*u/16900+v*v/29600,i=u*u/6200+v*v/14400;if(o<1+n&&i>1+n*.5&&abs(z)<25+n*30)return o>.94+n&&v>70&&hash(floor(u/10),floor(z/10),4)<.5?leaf:rock
      const h=v-168;if(h<0||h>32)return 0;const q=26-9*floor(h/12);return h%12>7?max(abs(u),abs(z)*1.4)<q+7?P.cedarRed:0:max(abs(u),abs(z)*1.4)<q-2?lamp(u,v,.6)?P.paperLit:P.cedarDark:0}},
    {U:104,D:52,f(u,v,z){const r=sqrt(u*u+z*z);if(v>=80){if(v<204){const q=17-.045*(v-80);return r<q?(v-80)%46<16?P.cedarRed:plaster:0}if(v<210)return r<20?P.bronze:0;if(v<227)return r<10?P.lantern:0;return r<16*(245-v)/18?P.patina:0}
      const hill=88*(1-(u+14)*(u+14)/8100-z*z/2600)+(noise(u/15,z/15,8)-.5)*26;if(v<hill)return v>hill-6&&hash(floor(u/10),floor(z/10),6)<.4?leaf:rock;const h=v-46;return abs(u+58)<15&&abs(z-10)<12&&h>-20&&h<24-abs(u+58)?h>9?P.cedarRed:lamp(u,v,.6)?P.paperLit:plaster:0}},
    {U:112,D:48,f(u,v,z){const x=24*swing(v/330),r=sqrt((u-x)*(u-x)+z*z);if(v<178&&r<13-.035*v+(v<22?(22-v)*.9:0))return P.cedarDark
      for(const [a,b,w,h] of [[4,214,66,17],[-66,168,42,14],[70,152,42,14],[-46,110,30,11],[48,96,28,10]]){const e=(u-a)*(u-a)/(w*w)+(v-b)*(v-b)/(h*h)+z*z/(w*w*.45);if(e<1+(noise(u/13+a,v/13+z/13,2)-.5)*.5&&v>b-h*.55)return leaf;if(abs(z)<5&&rod(u,v,x*.6,b-42,a,b-4)<4.5)return P.cedarDark;if(b>100&&abs(z)<8&&v>b-h-20&&v<b-h-7){const c=(u-a)/22+20.5;if(abs(u-a)<w*.86&&c-floor(c)>.62)return P.lantern}}return 0}},
    {U:62,D:62,f(u,v,z){const d=max(abs(u),abs(z));if(v<14)return d<58?P.stone:0;if(v>230)return d<(v<237?10:7)?v>255?P.lantern:P.bronze:0;const t=floor((v-14)/24),h=(v-14)%24,q=47-3.7*t;if(h>16)return d<q+9-(h-16)*.5?P.cedarRed:0;if(h>11&&abs(u)>q+2&&abs(z)>q+2&&d<q+11)return P.lantern;return d<q-7?lamp(u+z,v,.55)?P.paperLit:h<5?P.cedarDark:P.paperDim:0}}
  ],
  bell:[
    {U:102,D:42,f(u,v,z){const r=sqrt(u*u+z*z);if(v<30)return r<40-v*.75?v%12<5?P.bronze:P.stone:0;if(abs(z)>12)return 0;if(v<82&&abs(u)<13)return P.bronze;const y=v-174,q=sqrt(u*u+y*y);if(y<0)return q>72&&q<100?P.bronze:0;return abs(abs(u)-86)<14?v>286?P.bell:v%42<5?P.patina:P.bronze:0}},
    {U:124,D:40,broad:1.3,f(u,v,z){if(v<10)return abs(u)>84&&abs(z)<38?P.stone:0;if(v>216)return abs(u)<66-(v-216)*2&&abs(z)<34-(v-216)?P.patina:0;if(v>202)return abs(u)<58&&abs(z)<30?P.bronze:0;return abs(z)>16&&abs(z)<31&&min(rod(u,v,-114,0,-34,212),rod(u,v,114,0,34,212))<8?v%36<5?P.bronze:P.stone:0},
     turn:{at:[0,202],f(u,v,z){const h=202-v,r=sqrt(u*u+z*z),t=h/112;if(h<0)return 0;if(r<5&&t<1.05)return P.bronze;if(r<12&&t>1&&t<1.12)return P.bell;if(t>1)return 0;const q=t<.1?8:17+13*t+18*t*t*t*t;return r<q&&(t<.2||r>q-7)?t>.86&&t<.93?P.bronze:P.bell:0}}},
    {U:136,D:26,f(u,v,z){if(v<26)return abs(u)<132&&abs(z)<24?v>20?P.bronze:lamp(u,v,.3)?P.slot:P.stone:0;const i=floor((u+130)/29);if(i<0||i>8)return 0;const x=u+130-29*i-14.5,h=270*(1-.105*i+.0025*i*i),r=sqrt(x*x+z*z);if(v>74&&v<82&&abs(z)<8)return P.patina;if(r>11.5||v>h)return 0;return v>44&&v<58&&z>3?P.slot:v>h-7?P.bell:i%2?P.patina:P.bronze}},
    {U:208,D:42,broad:1.4,f(u,v,z){if(v<10)return abs(u)<70&&abs(z)<34?P.stone:0;const d=(u/(abs(u)+v)+1)*4.5,i=floor(d),e=(d-i)*2-1,r=sqrt(u*u+v*v),lip=214*(1-.13*e*e);if(r>lip||i<0||i>8||abs(u)>v*2.6)return 0;const y=z+34*r*r/46000-10-9*(1-e*e);if(abs(y)>8)return 0;return abs(e)>.8&&r>50&&r<184?P.slot:r>lip-9?P.bell:floor(r/34)%2?P.patina:P.sand}}
  ]
}
const kept=new Map(),half=(v,nx,ny,nz,few)=>{ // one cube for every eight, there when enough of them are, in the paint most of them had
  const mx=nx/2,mz=nz/2,my=ny/2,w=new Uint8Array(mx*my*mz),seen=new Uint8Array(64);for(let y=0;y<my;y++)for(let z=0;z<mz;z++)for(let x=0;x<mx;x++){seen.fill(0);let n=0,best=0;for(let j=0;j<8;j++){const id=v[x*2+(j&1)+nx*(z*2+(j>>1&1)+nz*(y*2+(j>>2)))];if(id){n++;if(++seen[id]>seen[best]||!best)best=id}}if(n>=few)w[x+mx*(z+mz*y)]=best}
  return [w,mx,my,mz]}
// Levels 0 to 3. Each level's cubes are twice as large. The first is a hundredth of the way there, and leaves out what only someone behind it could see.
export function model(key,i,level=0){
  const name=key+i+':'+level,had=kept.get(name);if(had)return had
  const m=landmarks[key]?.[i],shape=shapes[key]?.[i];if(!m||!shape||![0,1,2,3].includes(level))throw new RangeError('no such landmark')
  const step=round(m.far/50*(shape.broad??1))/4,out=[0,1,2,3].map(()=>[])
  for(const [part,f,at] of [[0,shape.f,[0,0]],...(shape.turn?[[1,shape.turn.f,shape.turn.at]]:[])]){
    let nx=32*Math.ceil(shape.U/16/step),nz=32*Math.ceil(shape.D/16/step),ny=16*Math.ceil((m.tall+5)/16/step),v=new Uint8Array(nx*ny*nz)
    for(let y=0;y<ny;y++)for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){const a=(x+.5-nx/2)*step,b=(z+.5-nz/2)*step;if(abs(a)<=shape.U&&abs(b)<=shape.D&&(y+.5)*step<=m.tall)v[x+nx*(z+nz*y)]=f(a,(y+.5)*step,b)}
    for(let k=0;k<4;k++){[v,nx,ny,nz]=half(v,nx,ny,nz,k<2?3:2);const s=step*(2<<k),get=(x,y,z)=>x<0||z<0||y<0||x>=nx||z>=nz||y>=ny?0:v[x+nx*(z+nz*y)]
      for(let y=0;y<ny;y++)for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){const id=get(x,y,z);if(!id||get(x+1,y,z)&&get(x-1,y,z)&&get(x,y+1,z)&&get(x,y,z+1)&&(!k||part?get(x,y,z-1):true))continue;out[k].push({u:(x+.5-nx/2)*s,v:(y+.5)*s,z:(z+.5-nz/2)*s,s,id,part,at})}}
  }
  out.forEach((o,k)=>kept.set(key+i+':'+k,o));return out[level]
}
// Rule: the world is round, so a tower far off leans away and sinks from the feet up.
const globe=Object.fromEntries(worlds.map(w=>[w.key,w]))
export function ground(R,x,z){const y=sqrt(max(1,R*R-x*x-z*z)),n=[x/R,y/R,z/R],k=sqrt(2+2*n[1]);return {at:[x,y-R,z],up:n,lean:[n[2]/k,0,-n[0]/k,(1+n[1])/k]}}
const both=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]]
const carry=(q,x,y,z)=>{const [a,b,c,w]=q,i=2*(b*z-c*y),j=2*(c*x-a*z),k=2*(a*y-b*x);return [x+w*i+b*k-c*j,y+w*j+c*i-a*k,z+w*k+a*j-b*i]}
const facing=(a,c)=>{const w=sqrt(max(0,(1-c)/2));return w>1e-6?[0,-a/(2*w),0,w]:[0,1,0,0]} // turned so its front looks back at the middle
export function frameOf(key,i){const m=landmarks[key][i],[a,c]=m.toward,e=ground(globe[key].R,a*m.far,c*m.far),q=both(e.lean,facing(a,c));return {foot:e.at,q,right:carry(q,1,0,0),up:carry(q,0,1,0),front:carry(q,0,0,1)}}
// Rule: tidewater turns the wheel at the tide's own speed. A hung bell swings once in 2 pi root(length / gravity).
const TIDE=4.6,ROPE=74,TAU=6.283185307179586
export function motion(key,i,t,calm=false){
  if(calm||!shapes[key]?.[i]?.turn)return 0
  if(key==='spark')return t*TIDE/92
  return .085*swing(t/(TAU*sqrt(ROPE/(9.80665*globe[key].gravity))))
}

// --- the town beyond: more than anyone could walk, and only as much of it as you can see
export const budget=Object.freeze({desktop:Object.freeze({cubes:9000,glows:1600,sharp:90,town:7600}),phone:Object.freeze({cubes:4500,glows:700,sharp:55,town:3600})})
const mid=(a,b)=>toward(a[0]+b[0],a[1]+b[1]),turned=(d,h)=>{const k=1+h*h,c=(1-h*h)/k,s=2*h/k;return [d[0]*c-d[1]*s,d[0]*s+d[1]*c]}
// Rule: each town has a plan you can read from orbit. Spark City is eight canals from one harbour, Lantern Reach is chains of small islands, Bell Deep is rings.
function plan(key,seed){
  const r=dice(seed+77),lots=[],lamps=[],lm=landmarks[key]
  const lot=(x,z,w,h,kind,dir)=>{
    const d=sqrt(x*x+z*z);if(d-w*.7<REACH+6||d>3100)return
    for(const m of lm){const [a,c]=m.toward,s=x*a+z*c,o=abs(x*c-z*a);if(s>0&&s<=m.far+60&&o<=m.open*CELL+w*.7+1)return;const u=x-a*m.far,v=z-c*m.far;if(u*u+v*v<190*190)return;if(s>0&&s<=m.far&&o<112)h=min(h,s*m.tall/m.far*.5)}
    lots.push({x,z,w,h:max(h,w*.6),kind,tone:r(),dir,far:d,ready:false,bake:null})}
  const lamp_=(x,z)=>{const d=sqrt(x*x+z*z);if(d>REACH&&d<3100)lamps.push([x,z])}
  if(key==='spark'){
    const by=[lm[0],lm[1],lm[2],lm[3]].map(m=>m.toward),rays=by.flatMap((d,i)=>[d,mid(d,by[(i+1)%4])])
    rays.forEach((d,i)=>{const open=i%2?15:lm[i/2].open*CELL
      for(const side of [1,-1])for(let s=246;s<3000;){const w=20+s*.0035+r()*8,hub=max(0,1-abs(s-780)/520)+.7*max(0,1-abs(s-1900)/500),m=r(),h=16+r()*20+(i%2?150:80)*hub*m*m
        const o=side*(open+w*.7+2);lot(d[0]*s-d[1]*o,d[1]*s+d[0]*o,w,h,h>52?1+floor(r()*2):0,d)
        if(r()<.62&&s>300){const w2=18+r()*10,o2=side*(open+w*1.4+w2*.7+10),m2=r();lot(d[0]*s-d[1]*o2,d[1]*s+d[0]*o2,w2,14+r()*18+70*hub*m2*m2,r()<.2?1:0,d)}
        s+=w*1.32+(r()<.12?26:0)}
      for(let s=238;s<3000;s+=31)for(const side of [1,-1])lamp_(d[0]*s-d[1]*side*open,d[1]*s+d[0]*side*open)})
  }else if(key==='lantern'){
    for(let k=0;k<6;k++){let d=turned([1,0],[0,.27,.58,1,1.8,4.2][k]+.05),x=d[0]*330,z=d[1]*330;d=turned(d,.35)
      for(let i=0;i<15;i++){const big=.75+r()*.6;let n=0
        for(const [a,b] of [[0,0],[1,.2],[-.8,.7],[.1,-1],[-.6,-.7],[.7,1]]){const w=17+r()*11,u=x+a*37*big+(r()-.5)*8,v=z+b*37*big+(r()-.5)*8,m=r(),kind=n===2||n===5&&r()<.6?3:m>.6?1:0;n++;lot(u,v,w,kind===3?16+r()*34:kind===1?30+38*r():13+r()*9,kind,toward(u,v));if(n%2)lamp_(u+a*12,v+b*12)}
        const s=128+r()*46;for(let q=1;q<4;q++)lamp_(x+d[0]*s*q/4,z+d[1]*s*q/4)
        x+=d[0]*s;z+=d[1]*s;d=turned(d,.10+(r()-.5)*.22);const l=sqrt(d[0]*d[0]+d[1]*d[1]);d=[d[0]/l,d[1]/l]}}
  }else for(const [i,R] of [330,560,860,1240,1700,2250].entries()){
    let d=[1,0];const gate=turned([1,0],.2+i*.31),steps=floor(6.283*R/(27+R*.007))
    for(let k=0;k<steps;k++){const a=k/steps,c=[swing(a+.25),swing(a)],l=sqrt(c[0]*c[0]+c[1]*c[1]);d=[c[0]/l,c[1]/l]
      if(abs(d[0]*gate[1]-d[1]*gate[0])<26/R)continue // two water gates in every ring
      const w=18+R*.005+r()*6,m=r(),q=r(),tower=q>.9;lot(d[0]*R,d[1]*R,w,tower?58+60*m:15+22*m,tower?1:q>.72?2:0,d);const busy=.6*swing(a*(5+i)+i*.37)+.4*swing(a*(13+2*i)+i*.71) // Rule: two slow waves round the ring say where people settled, up to three houses deep
      if(R>400)for(let deep=1;deep<3;deep++){const b=r(),e=r(),g=r();if(busy>(deep<2?.18:.52)&&b<.72){const out=R+deep*(w*1.25+9)+6*e;lot(d[0]*out,d[1]*out,w*(.72+.24*g),(13+16*e)*(1+.5*max(0,busy)),g<.3?2:0,d)}}
      if(k%2===0)lamp_(d[0]*(R-w*.75-3),d[1]*(R-w*.75-3))}
  }
  const near_=(a,b)=>a.far-b.far||a.x-b.x||a.z-b.z
  return {lots:lots.sort(near_),lamps:lamps.map(([x,z],i)=>({x,z,rank:i%8===0?3:i%4===0?2:i%2===0?1:0}))}
}
// How wide a building is at this part of its height, 0 to 1. The same answer serves one cube or six across.
const waist={
  spark:[(k,y,h,w)=>y>h-w*.5?max(.2,(h-y)/(w*.5)):1,k=>k<.5?1:k<.84?.76:.5,k=>k<.3?1:k<.93?.7:.34],
  lantern:[(k,y,h,w,roof)=>roof?1.08-.3*k:.78-.3*k,(k,y,h,w,roof)=>(roof?1.1:.76)*(1-.55*k),null,k=>1-.5*k],
  bell:[(k,y,h,w)=>{const t=max(0,(y-h+w*.5)/(w*.5));return sqrt(max(.06,1-t*t))},k=>k>.86?.62:k>.7?.86:.72,k=>1-.24*floor(k*3.99)]
}
// One building in n cubes across, or at 0 a single blob standing in the sea. Rule: only what meets the air is kept, and three or more across leave out the back, which nobody in the middle sees.
function bake(key,seed,L,index,R,n){
  const dot=n===0;if(dot)n=1
  const s=L.w/n,k=max(1,round(L.h/s)),g=ground(R,L.x,L.z),q=both(g.lean,facing(L.dir[0],L.dir[1])),q45=both(q,[0,.3826834323650898,0,.9238795325112867]),round_=key==='bell'&&L.kind!==1,f=waist[key][L.kind],pos=[],on=[],off=[],who=[],mark=[],turn=[]
  const roofed=j=>key==='lantern'&&L.kind<2&&(j%(n>3?3:2)===(n>3?2:1)||j===k-1),width=j=>f((j+.5)/k,(j+.5)*s,k*s,L.w,roofed(j)),solid=(a,j,b)=>{if(a<0||b<0||a>=n||b>=n||j<0||j>=k)return false;const u=abs((a+.5)/n*2-1),v=abs((b+.5)/n*2-1),w=width(j);return max(u,v)<=w&&(!round_||n<3||u+v<=w*1.5)}
  const put=(u,v,z,size,a,b,t=0)=>{const p=carry(q,u,v,z),i=pos.length/4,h=hash(index*64+i,n,seed);pos.push(g.at[0]+p[0],g.at[1]+p[1],g.at[2]+p[2],size);on.push(a);off.push(b);turn.push(t);mark.push(floor(h*256));const m=a===b?null:person(seed+index,floor(i/(n>3?3:1)));who.push(m?m.from:0,m?m.out:0,m?m.bed:0,m?m.sleep:0)}
  // Rule: each stands on its own piece of ground, 2.6 m out of the water. At one cube across the yard round it is less than a dot.
  const wide=L.w*(n===1?1.04:1.24);put(0,2.6-wide/2,0,wide,key==='spark'?P.pier:key==='lantern'?rock:P.stone,key==='spark'?P.pier:key==='lantern'?rock:P.stone)
  const blob=blobs[key][L.tone<.62?0:1],pale=L.tone>.4
  if(dot){pos.length=on.length=off.length=who.length=mark.length=turn.length=0;const c=L.kind===3?[leaf,leaf]:blob,a=L.w*1.12;for(let j=0;j<(L.h>L.w*2?3:L.h>L.w*1.1?2:1);j++)put(0,a*(j+.2),0,a,c[0],c[1])}
  else{
  const paint=(a,j,b)=>{const y=(j+.5)*s,h=k*s,edge=a===0||a===n-1?b===0||b===n-1:false
    if(key==='spark'){if(!L.kind)return y>h-L.w*.5?[P.cedarRed]:n<2?blob:edge||(a+b+j)%4===3?[pale?plaster:P.sand]:[P.slot,shut]
      if(j===k-1&&n>1)return [P.bell];if(n<2)return blob;if(edge)return [L.kind===1?P.glassEdge:P.steel];return j===0?[P.slot,shut]:[P.glassWarm,P.glassDeep]}
    if(key==='lantern'){if(L.kind===3)return [y>h*.45&&(n<2||hash(a*7+j,b*5+index,seed)<.8)?leaf:rock];if(roofed(j))return [P.cedarRed];return n<2?blob:edge&&n>3?[P.cedarDark]:[P.paperLit,P.paperDim]}
    if(L.kind===0&&y>h-L.w*.5)return [L.tone<.5?P.patina:P.bronze];if(L.kind===1&&y>h*.86)return [j===k-1?P.bell:P.patina];if(n<2)return blob;if(L.kind===2&&(j===k-1||n>2&&width(j)>width(j+1)))return [P.patina];return edge?[P.sand]:(a+b+j)%3===0?[L.tone<.62?P.stone:P.sand]:[P.slot,shut]}
  if(n===1)for(let y=0;y<k*s*.96&&pos.length<120;){const j=min(k-1,floor(y/s)),c=paint(0,j,0),size=s*min(1.08,max(.42,width(j)))*(round_?.84:1);put(0,y+size/2,0,size,c[0],c[1]??c[0]);if(round_)put(0,y+size/2,0,size,c[0],c[1]??c[0],1);y+=size}
  else for(let j=0;j<k;j++)for(let b=0;b<n;b++)for(let a=0;a<n;a++){if(!solid(a,j,b)||solid(a+1,j,b)&&solid(a-1,j,b)&&solid(a,j+1,b)&&solid(a,j,b+1)&&(n>2||solid(a,j,b-1)))continue;const c=paint(a,j,b);put(((a+.5)/n-.5)*L.w,(j+.5)*s,((b+.5)/n-.5)*L.w,s*(roofed(j)&&n>1?1.12:1),c[0],c[1]??c[0])}
  }
  return {n:on.length,pos:Float32Array.from(pos),on:Uint8Array.from(on),off:Uint8Array.from(off),turn:Uint8Array.from(turn),mark:Uint8Array.from(mark),who:Float32Array.from(who),q,q45}
}
const finite=(a,n,cap=1e7)=>Array.isArray(a)&&a.length===n&&a.every(v=>Number.isFinite(v)&&abs(v)<=cap)
const up=[0,1,0],lit={[P.slot]:1,[P.glassWarm]:1,[P.paperLit]:1},dimmed={[P.slot]:shut,[P.glassWarm]:P.glassDeep,[P.paperLit]:P.paperDim}

export function skyline(town,{phone=false,calm=false}={}){
  if(!town||typeof town.key!=='string'||!Object.hasOwn(landmarks,town.key)||!Array.isArray(town.homes)||!Array.isArray(town.jobs)||!town.grid)throw new TypeError('skyline needs what near() made')
  const {key,seed}=town,w=globe[key],R=w.R,G=9.80665*w.gravity,B=phone?budget.phone:budget.desktop,lm=landmarks[key],{lots,lamps}=plan(key,seed),most=6,mx=X/2,mz=Z/2
  for(const l of lamps)l.at=(e=>[e.at[0],e.at[1]+5,e.at[2]])(ground(R,l.x,l.z))
  const stood=lm.map(()=>null);let next=0
  // The largest number of cubes across that anyone in the middle could make use of.
  const finest=L=>max(2,min(most,floor(L.w*B.sharp*1.15/max(30,L.far-150))))
  const raise=i=>{const f=frameOf(key,i);stood[i]=[0,1,2,3].map(level=>{const all=model(key,i,level),still=all.filter(c=>!c.part);return {f,n:all.length,turn:all.filter(c=>c.part),ids:still.map(c=>c.id),size:still.map(c=>c.s),pos:still.map(c=>{const p=carry(f.q,c.u,c.v,c.z);return [f.foot[0]+p[0],f.foot[1]+p[1],f.foot[2]+p[2]]}),who:all.map((c,j)=>lit[c.id]?person(seed+901+i,floor(j/3)):null),mark:all.map((c,j)=>floor(hash(j,i,seed)*256))}})}
  // Rule: the nearest first, a few at a time. Nothing here looks at a clock, so the caller decides how much one frame can carry.
  function work(n){
    if(typeof n!=='number'||!(n>=0))throw new RangeError('work needs a count')
    let done=0;for(;done<floor(min(n,1e6))&&next<lm.length+lots.length;done++,next++){if(next<lm.length){raise(next);continue}const L=lots[next-lm.length],top=finest(L);L.bake=[];for(let k=0;k<=top;k++)L.bake[k]=bake(key,seed,L,next,R,k);L.ready=true}
    return done
  }
  for(const L of lots){const g=ground(R,L.x,L.z);L.at=[g.at[0]+g.up[0]*L.h*.5,g.at[1]+g.up[1]*L.h*.5,g.at[2]+g.up[2]*L.h*.5];L.wide=sqrt(L.h*L.h*.25+L.w*L.w*.9);L.jig=.86+.28*hash(floor(L.x),floor(L.z),seed)}
  const guess=(L,n)=>{const k=max(1,round(L.h*n/L.w));return n===0?(L.h>L.w*2?3:L.h>L.w*1.1?2:1):n===1?1+k*(key==='bell'?2:1):n===2?1+4*k:1+.68*(k*(3*n-2)+n*n)}

  // --- far traffic. Rule: boats keep to the canals and the rings, and a few fly over. Each is one stroke of paint the way it is going, and keeps its size in the eye.
  const lanes=[],N=200,ld=dice(seed+5),hue={spark:[[1.5,.75,.24],[.25,1.0,1.1],[1.4,.35,.42]],lantern:[[1.7,.62,.16],[1.5,.95,.35],[.75,.5,1.3]],bell:[[1.5,.95,.32],[.35,1.05,.75],[1.2,1.05,.8]]}[key]
  const rays=lm.map(m=>m.toward).flatMap((d,i,a)=>[d,mid(d,a[(i+1)%4])])
  for(let i=0;i<N;i++){const flies=i%4===3,v=flies?13+6*ld():5+6*ld(),h=flies?45+110*ld():3;lanes.push(key==='spark'?{ray:rays[i%8],side:ld()<.5?1:-1,v,h,from:ld()*2300,off:3+ld()*7,c:hue[floor(ld()*3)]}:{r:key==='bell'?[300,530,825,1200,1655,2200][i%6]-12*ld():280+2000*ld()*ld(),side:key==='bell'?(i%2?1:-1):ld()<.5?1:-1,v,h,from:ld(),c:hue[floor(ld()*3)]})}
  // A road starts again when it ends. `lap` is the time that says which trip a car is on, so a look a moment ahead stays on the trip it is on now.
  const traffic=(t,lap=t)=>lanes.map(l=>{let x,z;if(l.ray){const go=t=>(l.from+l.side*l.v*t)/2300,s=260+2300*(go(t)-floor(go(lap)));x=l.ray[0]*s-l.ray[1]*l.off*l.side;z=l.ray[1]*s+l.ray[0]*l.off*l.side}else{const a=l.from+l.side*l.v*t/(TAU*l.r);x=l.r*swing(a+.25);z=l.r*swing(a)}const g=ground(R,x,z);return [g.at[0]+g.up[0]*l.h,g.at[1]+g.up[1]*l.h,g.at[2]+g.up[2]*l.h]})

  // --- people at work. Where each one is, by the time alone.
  const zig=(t,span,v)=>{let u=t*v/(2*span);u-=floor(u);return u<.5?[u*2*span,1]:[(2-u*2)*span,-1]}
  const hands=t=>{const out=[],on=crew(town,t);let n=0
    for(const [j,b] of town.jobs.entries())for(let i=0;i<b.crew.length;i++){const h=on[n++],[a,c]=b.along,q=b.over;let al=0,ac=0,face=[q[0],q[1]],step=0,load=false
      if(b.kind==='haul'){const [s,way]=zig(t+i*4.1+j,11,1.35);al=s-5.5;ac=way*.75*min(1,min(s,11-s));face=[a*way,c*way];step=t*1.9+i*.37;load=way>0}
      else if(b.kind==='sweep'){const [s,way]=zig(t+j*3,12,.35);al=s-6;face=[a*way,c*way];step=t*.7}
      else if(b.kind==='lift'){al=i?3.2:-1.6;ac=i?1.2:.4;if(i)face=[-a,-c]}
      else if(b.kind==='weld'){al=i?3.2:-1;ac=i?.6:.8;face=[-q[0],-q[1]]}
      else if(b.kind==='sell'){al=i?1.2:0;ac=i?1.3:-1.6;if(i)face=[-q[0],-q[1]]}
      else if(b.kind==='cast'){al=i?1.6:-.8;ac=.5;face=i?[-a,-c]:[a,c]}
      else if(b.kind==='hang'){al=i?2:-1.2;ac=.8;face=[-q[0],-q[1]]}
      else{al=1.5;ac=.3;face=[-a,-c]}
      out.push({job:j,kind:b.kind,i,home:h,at:[b.at[0]+a*al+q[0]*ac,b.at[1],b.at[2]+c*al+q[1]*ac],face,step,load})}
    return out}
  // Rule: a hung load swings once in 2 pi root(rope / gravity), so the same crane is slower in Bell Deep.
  const loads=t=>town.jobs.filter(b=>b.kind==='lift').map((b,i)=>{const rope=10.5;return {job:b,rope,lean:calm?0:.055*swing(t/(TAU*sqrt(rope/G))+i*.31)}})

  // Everything is in metres from the middle of town. The view adds where the town is.
  function draw(view,o={}){
    const {eye,f=null,wide=1.1,time=0,grid=town.grid,bodies=[]}=o
    if(!finite(eye,3)||f!==null&&!finite(f,3,2)||!Number.isFinite(wide)||!(wide>0)||!Number.isFinite(time)||abs(time)>1e9||!Array.isArray(bodies)||bodies.length>64||!bodies.every(b=>finite(b,3)))throw new RangeError('skyline.draw was given a number it cannot use')
    let cubes=0,glows=0,rise=o.level?1/(2*R):0;const [ex,ey,ez]=eye,I=[0,0,0,1]
    const cube=(x,y,z,s,q,id,hash_=128,heat=0)=>{if(cubes>=B.cubes)return;cubes++;view.cube(x,y+rise*(x*x+z*z),z,s,q[0],q[1],q[2],q[3],id,heat,hash_,0)}
    const glow=(a,b,w,kind,c,k,opaque=0)=>{if(glows>=B.glows)return;glows++;if(rise){a=[a[0],a[1]+rise*(a[0]*a[0]+a[2]*a[2]),a[2]];b=[b[0],b[1]+rise*(b[0]*b[0]+b[2]*b[2]),b[2]]}view.glow(a,b,w,kind,c[0]*k,c[1]*k,c[2]*k,opaque)}
    // Rule: past the curve of the world there is nothing to draw. The horizon is root(2 R h + h h) away, theirs and yours together.
    const lift=o.level?max(0,ey):max(0,sqrt(ex*ex+(ey+R)*(ey+R)+ez*ez)-R),mine=sqrt(lift*(2*R+lift)),over=h=>mine+sqrt(h*(2*R+h))
    const turns=min(.5,wide/TAU),cw=swing(turns+.25),sw=swing(turns),fl=f?sqrt(f[0]*f[0]+f[1]*f[1]+f[2]*f[2])||1:1
    const cone=(x,y,z,r)=>{if(!f)return true;const d=x*x+y*y+z*z;if(d<=r*r)return true;const a=(x*f[0]+y*f[1]+z*f[2])/fl;return sqrt(max(0,d-a*a))*cw-a*sw<=r}
    const seen=(p,r)=>cone(p[0]-ex,p[1]-ey,p[2]-ez,r)||ey<260&&cone(p[0]-ex,-p[1]-ey,p[2]-ez,r) // or its reflection is
    const gone=(p,h)=>{const x=p[0]-ex,y=p[1]-ey,z=p[2]-ez,d=sqrt(x*x+y*y+z*z);return d>over(h)?-1:d},day=time/DAY,home=(who,j)=>{let u=day-who[j];u-=floor(u);return u>=who[j+1]&&!(u>=who[j+2]&&u<who[j+2]+who[j+3])}

    const worn=view.far?.(key,i=>motion(key,i,time,calm))===true // ?city=smooth: the far houses and the landmarks have a skin (../city/join)
    // Landmarks first. They are how you know where you are.
    for(let i=0;i<4&&!worn;i++){const S=stood[i];if(!S)continue;const m=lm[i],F=S[0].f,c=[F.foot[0]+F.up[0]*m.tall*.5,F.foot[1]+F.up[1]*m.tall*.5,F.foot[2]+F.up[2]*m.tall*.5],d=gone(c,m.tall);if(d<0||!seen(c,m.tall*.75))continue
      const z=d/m.far,level=min(3,(z<1.8?0:z<13?1:z<26?2:3)+(phone&&z<6?1:0)),A=S[level],still=A.pos.length;let a=0
      const dress=(id,k)=>{const p=A.who[k];if(!p)return id;let u=day-p.from;u-=floor(u);return u>=p.out-.12&&!(u>=p.bed&&u<p.bed+p.sleep)?id:dimmed[id]}
      const all=model(key,i,level);for(let k=0;k<all.length;k++)if(!all[k].part){const p=A.pos[a];cube(p[0],p[1],p[2],A.size[a],F.q,dress(A.ids[a],k),A.mark[k]);a++}
      if(A.turn.length){const by_=motion(key,i,time,calm)/TAU,co=swing(by_+.25),si=swing(by_),l=sqrt(co*co+si*si),C=co/l,Si=si/l,h2=sqrt(max(0,(1+C)/2)),half_=h2>1e-6?Si/(2*h2):1,q=both(F.q,[0,0,half_,h2]);for(const [k,c] of A.turn.entries()){const u=c.u-c.at[0],v=c.v-c.at[1],p=carry(F.q,c.at[0]+u*C-v*Si,c.at[1]+u*Si+v*C,c.z);cube(F.foot[0]+p[0],F.foot[1]+p[1],F.foot[2]+p[2],c.s,q,c.id,A.mark[still+k])}}}

    // The streets where you are.
    const rose=rise;rise=0;const life=o.life===false?0:streets(cube,glow,eye,time,grid,bodies,I,seen);rise=rose

    // Then the town, nearest first. Rule: a cube is about as wide as the smallest thing worth looking at from here.
    // How fine depends on where you stand and never on which way you look, so nothing changes when you turn your head.
    const inside=ex*ex+ez*ez<REACH*REACH,pick=(L,d,A)=>{const n=L.w*A*L.jig/max(d,1);return n<.42?0:max(1,min(inside?finest(L):2,floor(n)))}
    let all=0;const show=[];for(const L of worn?[]:lots){const d=gone(L.at,L.h);if(d<0)continue;all+=guess(L,pick(L,d,B.sharp));if(L.ready&&seen(L.at,L.wide))show.push([L,d])}
    const A=B.sharp*min(1,sqrt(B.town*(1-.5*min(1,lift/700))/max(1,all))) // from high up the whole town is in view at once
    for(const [L,d] of show){const b=L.bake[pick(L,d,A)],p=b.pos;for(let i=0;i<b.n;i++)cube(p[i*4],p[i*4+1],p[i*4+2],p[i*4+3],b.turn[i]?b.q45:b.q,b.on[i]===b.off[i]||home(b.who,i*4)?b.on[i]:b.off[i],b.mark[i])}

    if(next>0||worn){
      // Lamps. Rule: far away every second, fourth and eighth one is enough. Together they are a line.
      const warm=key==='lantern'?[1.6,.55,.16]:key==='bell'?[1.3,.86,.34]:[1.35,.72,.28]
      for(const l of lamps){const d=gone(l.at,8);if(d<0||d>(phone?420:800)*(1<<l.rank)||!seen(l.at,6))continue;glow(l.at,l.at,max(2.2,d*.0042),0,warm,.75)}
      const cars=traffic(time),ahead=traffic(time+.1,time);for(let i=0;i<N;i+=phone?2:1){const p=cars[i],d=gone(p,lanes[i].h);if(d<0||!seen(p,8))continue;const w=d*.0052,e=ahead[i];glow(p,[p[0]+(e[0]-p[0])*w*1.5,p[1]+(e[1]-p[1])*w*1.5,p[2]+(e[2]-p[2])*w*1.5],w,2,lanes[i].c,1.5,.86);glow(p,p,w*.8,0,lanes[i].c,.8)}
      lights(glow,time,gone,seen)
    }
    return {cubes,glows,life,sharp:A}
  }

  // One light of its own for some landmarks.
  function lights(glow,t,gone,seen){
    const F=i=>stood[i]?.[0].f??frameOf(key,i),put=(f,u,v,z)=>{const p=carry(f.q,u,v,z);return [f.foot[0]+p[0],f.foot[1]+p[1],f.foot[2]+p[2]]}
    if(key==='spark'&&F(0)){const f=F(0),k=calm?0:floor(t*2.2),pts=[];for(let i=0;i<=7;i++){const u=-28+8*i,e=i===0||i===7?0:1;pts.push(put(f,u,262+e*(hash(i,k,seed)-.5)*17+e*7,0))}for(let i=0;i<7;i++)glow(pts[i],pts[i+1],3.2,1,[.75,1.35,2.5],1.1);glow(put(f,0,264,0),put(f,0,264,0),46,0,[.5,.9,1.8],.5)} // the arc jumps to a new path about twice a second and never goes dark
    if(key==='lantern'){
      if(F(1)){const f=F(1),a=calm?.62:t/16,c=[swing(a+.25),swing(a)],o=put(f,0,218,0);for(const s of [1,-1]){const e=put(f,c[0]*520*s,206,c[1]*520*s);glow(o,e,15,1,[1.5,.95,.45],.16)}glow(o,o,40,0,[1.8,.9,.35],.7)} // one turn in sixteen seconds
      for(let i=0;i<(phone?28:56);i++){const h0=hash(i,3,seed),a=hash(i,1,seed),r=250+620*hash(i,2,seed);let u=h0+(calm?0:t*1.1/230);u-=floor(u);const g=ground(R,r*swing(a+.25)+9*swing(u*3+h0),r*swing(a)),p=[g.at[0],g.at[1]+8+230*u,g.at[2]],d=gone(p,240);if(d>=0&&seen(p,6))glow(p,p,max(3,d*.0052),0,[1.9,.72,.2],.9*min(1,min(u,1-u)*9))}} // paper lanterns, let go one at a time
    if(key==='bell'&&F(2)){const f=F(2);for(let i=0;i<9;i++)for(let k=0;k<2;k++){let u=hash(i,k,seed)+(calm?0:t/11);u-=floor(u);const h=270*(1-.105*i+.0025*i*i),x=-130+29*i+14.5,p=put(f,x+u*16,h+6+u*52,0);glow(p,p,10+26*u,2,[.52,.56,.54],.55*(1-u),.35*(1-u))}} // breath from the pipes
  }

  // Rule: people stand on blocks. No block, no one there. When a fighter comes near they go in.
  function streets(cube,glow,eye,t,grid,bodies,I,seen){
    const at=(p,y)=>grid.get(floor(p[0]/CELL+mx),y,floor(p[2]/CELL+mz)),safe=p=>{let k=1;for(const b of bodies){const x=b[0]-p[0],y=b[1]-p[1],z=b[2]-p[2],d=sqrt(x*x+y*y+z*z);k=min(k,(d-22)/14)}return k},far=phone?85:150
    let shown=0;const who=hands(t),here=new Uint8Array(town.jobs.length)
    for(const h of who){const b=town.jobs[h.job],e=(x,y,z)=>{const u=x-eye[0],v=y-eye[1],w=z-eye[2];return sqrt(u*u+v*v+w*w)};let p=h.at;const k=safe(p);if(k<=0)continue
      if(k<1){const run=(1-k)*9;p=[p[0]-b.over[0]*run*.35,p[1],p[2]-b.over[1]*run*.35]}
      if(!at(p,0)||at(p,1))continue;const d=e(...p);if(d>far||!seen(p,3))continue
      here[h.job]=1;shown++;if(lively.on)continue;const [fx,fz]=h.face,q=facing(-fx,-fz),c=hash(h.home,1,seed),c2=hash(h.home,2,seed),body=c<.36?coat:c<.72?coat2:sail,face=c2<.34?skin:c2<.67?skin2:skin3,hat=c2*7%1<.55?hood:P.cedarRed,st=h.step?swing(h.step):0,y=p[1],m=floor(c*200)
      const S=(u,v,s,id,l=0)=>cube(p[0]+fx*u-fz*l,y+v,p[2]+fz*u+fx*l,s,q,id,m),busy=calm?.5:.5+.5*swing(t*.31+c),out=h.load?.5:h.step?0:.34,reach=h.load?.98:h.step?.86:h.kind==='sweep'?.95:.95+.32*busy
      // Mass: boots, a long coat, sleeves, a face, a hat. One leg goes out as the other comes back, and the arms go the other way.
      if(d<70)for(const l of [-1,1]){S(.24*st*l,.14,.27,P.cedarDark,l*.17);S(.12*st*l,.43,.31,P.cedarDark,l*.17);S(.05+out*.4-.1*st*l,1.24,.23,body,l*.36);S(out-.24*st*l,reach,.21,face,l*(h.step&&!h.load?.36:.27))}
      else S(0,.3,.56,P.cedarDark)
      S(0,.8,.5,body);S(0,1.16,.56,body);S(.02,1.58,.35,face);S(-.05,1.76,.38,hat);if(d<70)S(.1,1.68,.3,hat)
      if(h.load)S(.62,1.08,.6,P.cedarRed)
      if(h.kind==='sweep'){const w=calm?0:.16*swing(t*.55);for(let i=0;i<4;i++)S(.36+.13*i,1.05-.26*i,.11,P.cedarDark,w*i/3);S(.86,.12,.26,P.sand,w)}
      if(h.kind==='hang'&&!h.i)for(let i=1;i<5;i++)S(.36+.05*i,1+.6*i,i===4?.7:.11,i===4?P.lantern:P.cedarDark)
      if((h.kind==='sell'||h.kind==='cast')&&h.i)S(.5,reach+.2,.26,P.bell)}
    const tool=(b,al,ac,v,s,id,m=90)=>cube(b.at[0]+b.along[0]*al+b.over[0]*ac,b.at[1]+v,b.at[2]+b.along[1]*al+b.over[1]*ac,s,facing(b.over[0],b.over[1]),id,m),spot=(b,al,ac,v)=>[b.at[0]+b.along[0]*al+b.over[0]*ac,b.at[1]+v,b.at[2]+b.along[1]*al+b.over[1]*ac]
    for(const [j,b] of town.jobs.entries()){if(!here[j])continue
      if(b.kind==='sell'){for(let i=-1;i<=1;i++){tool(b,i*1.05,-.6,.5,1,P.cedarDark);tool(b,i*.8,-.6,1.16,.36,i===0?P.bell:i<0?leaf:P.cedarRed)}const p=spot(b,0,-.5,2.5);glow(p,p,2.4,0,[1.5,.85,.34],.8);const s=spot(b,.6,-.7,2+.25*(calm?0:swing(t*.13)));if(key==='lantern')glow(s,s,1.7,2,[.6,.55,.5],.3,.3)}
      if(b.kind==='weld'){const p=spot(b,-1,-.55,1.05),k=calm?.8:.55+.45*swing(t*2.3+j*.4);glow(p,p,1.5,0,[1.1,1.7,2.6],k);if(!calm)for(let i=0;i<3;i++){let u=t*1.4+i/3;u-=floor(u);const s=spot(b,-1+(i-1)*.7*u,-.5+.9*u,1.05-u*u);glow(s,s,.18,0,[2.2,1.2,.4],1)}}
      if(b.kind==='cast'){const p=spot(b,-1.9,-.7,1.5),e=spot(b,-.2,-.5,.35),k=calm?.9:.9+.1*swing(t*.7+j);tool(b,-.2,-.5,.3,.9,P.stone);glow(p,e,.34,1,[2.8,1.0,.24],k);glow(e,e,2.6,0,[2.4,.8,.2],k*.7)}
      if(b.kind==='ring'||b.kind==='hang'){const a=calm||b.kind==='hang'?0:.42*swing(t/(TAU*sqrt(1.5/G))+j*.3);if(at(spot(b,0,-1,0),3))for(const x of b.kind==='ring'?[0]:[-1.8,0,1.8]){tool(b,x+a*.8,-1,3.75,.22,P.cedarDark);tool(b,x+a*1.7,-1,2.95,b.kind==='ring'?1.15:.95,b.kind==='ring'?P.bell:P.lantern)}}
    }
    for(const l of loads(t)){const b=l.job;if(!b.tip||!grid.get(...b.tip))continue;const x=(b.tip[0]+.5-mx)*CELL,y=b.tip[1]*CELL,z=(b.tip[2]+.5-mz)*CELL;if(!seen([x,y-5,z],8))continue;const [a,c]=b.along,s=l.lean,k=1-s*s/2,p=v=>[x+a*v*s,y-v*k,z+c*v*s];glow(p(0),p(l.rope-1.6),.16,4,[.5,.4,.3],.8,1);const q=p(l.rope);cube(q[0],q[1],q[2],1.9,facing(a,c),key==='bell'?P.bell:key==='lantern'?P.paperLit:P.cedarRed);cube(...p(l.rope-1.25),1.25,facing(a,c),key==='spark'?P.cedarDark:P.bronze)}
    // A cord holds only while both walls do.
    for(const [i,k] of town.cords.entries()){const [a,b]=k.ends;if(!grid.get(...a)||!grid.get(...b))continue;const A=[(a[0]+.5-mx)*CELL,(a[1]+.5)*CELL,(a[2]+.5-mz)*CELL],D=[(b[0]+.5-mx)*CELL,(b[1]+.5)*CELL,(b[2]+.5-mz)*CELL],p=u=>[A[0]+(D[0]-A[0])*u,A[1]+(D[1]-A[1])*u-k.sag*4*u*(1-u),A[2]+(D[2]-A[2])*u];if(!seen(p(.5),16))continue
      const n=phone?4:6;let was=A;for(let j=1;j<=n;j++){const q=p(j/n);glow(was,q,.09,4,[.25,.2,.16],.6,1);was=q;if(j<n)cube(q[0],q[1]-.75,q[2],1.25,I,key==='lantern'?P.lantern:key==='bell'?P.bell:(i+j)%2?P.strip:sail)}}
    return shown
  }
  return {lots,draw,work,traffic,hands,loads,get left(){return lm.length+lots.length-next}}
}
// Where to stand for a picture of each place. yaw 0 looks toward -z.
const spots={
  spark:{street:{at:[13,5,-26],yaw:.37,tilt:.17,fov:62},roof:{at:[-60,150,96],yaw:.42,tilt:-.16,fov:62},orbit:{at:[-1500,3600,3400],yaw:.42,tilt:-.78,fov:58}},
  lantern:{street:{at:[-10,5,8],yaw:-1.6,tilt:.17,fov:62},roof:{at:[96,150,50],yaw:-1.2,tilt:-.16,fov:62},orbit:{at:[-1500,3600,3400],yaw:.42,tilt:-.78,fov:58}},
  bell:{street:{at:[21,5,18],yaw:2.46,tilt:.19,fov:62},roof:{at:[-60,150,-96],yaw:2.6,tilt:-.16,fov:62},orbit:{at:[-1500,3600,3400],yaw:.42,tilt:-.78,fov:58}}
}
export function stand(key,shot){if(!Object.hasOwn(spots,key)||!Object.hasOwn(spots[key],shot))throw new RangeError('no such place to stand');return spots[key][shot]}
