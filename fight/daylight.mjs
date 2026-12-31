// Light that walks through the city.
//
// Rule: every answer about light is a straight line through the grid. A line to
// the sun, a line in a mirror, sixteen lines out of every face. Nothing is
// painted on. Mass: the soft edge of a shadow, the red a timber wall lends the
// stone beside it, the gold a window drops on the street at night.
//
// It reads the city and never writes to it. Metres outside, blocks inside.
// Light is counted as the brightness of a white card held at that place, so a
// surface shows its own colour times the light, and nothing needs a pi.
import {look as cityLook} from './view.mjs'
import {whole} from './little.mjs'
import {STEPS,PLACES} from './daylight.steps.mjs'
import {airAlong} from './light.mjs'
export {glsl,lens,make} from './daylight.glsl.mjs'
export {STEPS}
import {stride as jumpFrom} from './daylight-rattle/laws.mjs'
import {APART,bright,tone,untone,aside} from './daylight.camera.mjs'
export {expose,shown,lightness,flare,glare,grain,makeCamera} from './daylight.camera.mjs'
const {floor,abs,min,max,sqrt,hypot,sin,cos,PI,log2,round}=Math
const good=(v,n,what)=>{if(!v||v.length!==n)throw new TypeError(what+' needs '+n+' numbers');for(let i=0;i<n;i++)if(typeof v[i]!=='number'||!Number.isFinite(v[i])||abs(v[i])>1e6)throw new RangeError(what);return Object.freeze(Array.from(v))}

// --- the sky: the same few colours the drawn sky uses, so glass matches the air above it
export function skyOf({sun,sunColor,zenith,toward,away,ground}){
  const s=good(sun,3,'sun'),l=hypot(...s);if(!(l>1e-6))throw new RangeError('sun')
  const k={sun:Object.freeze(s.map(v=>v/l))};for(const [n,v] of Object.entries({sunColor,zenith,toward,away,ground})){k[n]=good(v,3,n);if(k[n].some(x=>x<0))throw new RangeError(n)}
  k.up=k.sun[1]>.005&&k.sunColor.some(x=>x>0);return Object.freeze(k)
}

const step3=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
export function skyAt(k,d,out=[0,0,0]){ // what you see that way, without the sun's own disc
  const s=k.sun,l=max(hypot(d[0],d[2]),1e-4),m=max(hypot(s[0],s[2]),1e-4),w=(d[0]*s[0]+d[2]*s[2])/(l*m)*.5+.5,q=w*w,h=Math.pow(min(1,max(0,d[1])),.42),g=step3(0,-.16,d[1])*.85
  let e=max(0,d[0]*s[0]+d[1]*s[1]+d[2]*s[2]);e*=e;e*=e;const e8=e*e;e=e8*e8*e8*e*.10 // the glow around the sun: a cosine to the 28th
  for(let i=0;i<3;i++){const a=k.away[i]+(k.toward[i]-k.away[i])*q,b=a+(k.zenith[i]-a)*h;out[i]=b+(k.ground[i]-b)*g+k.sunColor[i]*e}
  return out
}

// The sky over one of our worlds, the way fight/view.mjs works it out before it draws. `sun` points at the star, `h` is how high you stand, in metres.
export function skyFor(world,sun,h){
  if(!world?.sky||!world.glow||!world.sea)throw new TypeError('world');if(!(h>=0&&h<1e7))throw new RangeError('height');sun=good(sun,3,'sun');const l=hypot(...sun);if(!(l>1e-6))throw new RangeError('sun')
  const s=sun.map(v=>v/l),y=s[1],flat=[sqrt(max(0,1-y*y)),y,0],hn=max(.6,h),low=.05,wide=sqrt(1-low*low),ask=d=>airAlong(world,hn,d,flat),zenith=ask([0,1,0]),toward=ask([wide,low,0]),away=ask([-wide,low,0]),lit=max(0,min(1,(y+.1)/.32)),warm=max(0,min(1,(y-.05)/.7)),k=warm*warm*(3-2*warm)
  return skyOf({sun:s,sunColor:[1,.94,.84].map((v,i)=>(world.glow[i]+(v-world.glow[i])*k)*3.3*lit),zenith,toward,away,ground:world.sea.map((v,i)=>(v*1.4+zenith[i]*.12)*max(.05,min(1,y*2+.4)))})
}

// --- three numbers of light in 32 bits, the way the graphics card reads them (RGB9_E5)
export function pack(r,g,b){
  const top=max(r,g,b);if(!(top>1e-7))return 0;const e=max(-16,floor(log2(top)))+1;let k=Math.pow(2,(e-9));if(round(top/k)>511)k*=2
  const x=log2(k)+24;if(x>31)return 0xFFFFFFFF;const q=v=>min(511,round(max(0,v)/k));return (q(r)|q(g)<<9|q(b)<<18|x<<27)>>>0
}
const EXP2=Float64Array.from({length:32},(_,e)=>Math.pow(2,e-24))
export function unpack(w,out=[0,0,0]){const k=EXP2[w>>>27];out[0]=(w&511)*k;out[1]=(w>>>9&511)*k;out[2]=(w>>>18&511)*k;return out}

// --- one block, 32 bits. A full block: what it is, and later where its light is kept.
// An empty one: how far you may stride in any direction, how far toward the sun, and whether the sun is already known.
export const FAR=15 // the longest stride, in blocks
const NEXT=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],ALONG=[2,2,0,0,0,0],UPWARD=[1,1,2,2,1,1] // the six faces, and which way is across and up on each
const bits6=(()=>{const n=new Uint8Array(64);for(let i=1;i<64;i++)n[i]=n[i>>1]+(i&1);return n})()
export const WIDE=1024,HIGH=256,ROOMS=WIDE*HIGH // light tiles, two texels by two, on one sheet of 2048 by 512
// Sixteen lines at a time, two hundred and fifty-six in all, spread evenly over the half of the world a face can see.
const LINES=16,ENOUGH=16,rays=(()=>{const n=LINES*ENOUGH,a=new Float64Array(n*5);for(let i=0;i<n;i++){const f=k=>{const v=.5+(i+1)*k;return v-floor(v)},r=sqrt((f(.7548776662466927)+0)),q=f(.5698402909980532)*2*PI;a.set([r*cos(q),r*sin(q),sqrt(max(0,1-r*r))+1e-4,f(.8191725133961645)-.5,f(.6710436067037893)-.5],i*5)}return a})()
const spins=(()=>{const a=new Float64Array(128);for(let i=0;i<64;i++){a[i*2]=cos(i/64*2*PI);a[i*2+1]=sin(i/64*2*PI)}return a})()
// Paper has a lattice over it, a room has corners. The street gets the share the picture shows.
const share=[1,.6,1,.8,1,1,.5,.6]
const ID=255,ROOM=8,REACH=13,KNOWN=21,SIDE=23,SLOT=8,OPEN=26,ASK=0,LIT=1,DARK=2,SHADE=3,SUNBITS=(255<<REACH|3<<KNOWN)>>>0

// `from` is what `keep()` gave for this city, here or on another thread. It is taken over, not copied, so send it and let it go.
export const makeDaylight=(...a)=>whole(growDaylight(...a))
export function* growDaylight(grid,{sky,look=cityLook,bounce=true,disc=.024,margin=.004,from=null,rounds=ENOUGH}={}){
  if(!Number.isInteger(rounds)||rounds<1||rounds>ENOUGH)throw new RangeError('rounds') // how often every face looks around. Sixteen settles it. Five is near, for a third of the work
  const {X,Y,Z}=grid,N=X*Y*Z,size=[X,Y,Z],stride=[1,X*Z,X];if(!(grid.cells?.length===N)||max(X,Y,Z)>255)throw new RangeError('grid')
  if(!(disc>=0&&disc<.2&&margin>=0&&margin<.2))throw new RangeError('disc')
  if(!sky?.sun)throw new TypeError('sky')
  if(from&&!(from.words?.length===N&&from.X===X&&from.Y===Y&&from.Z===Z&&bounce))throw new RangeError('grid: this light was kept for another city')
  let cells=grid.cells.slice() // the city as it stood when this began, however long it takes
  const words=from?.words??new Uint32Array(N),changed=new Uint8Array(Z*Y)
  const put=(i,w)=>{if(words[i]!==w){words[i]=w>>>0;changed[floor(i/X)]=1}}

  // Rule: a stride is one more than the shortest stride next door. If the neighbours are honest, so is it.
  const near=new Int32Array(26);{let n=0;for(let y=-1;y<2;y++)for(let z=-1;z<2;z++)for(let x=-1;x<2;x++)if(x||y||z)near[n++]=x|0}
  const room=i=>words[i]&ID?0:words[i]>>>ROOM&31
  const least=(x,y,z)=>{let r=FAR;for(let b=max(0,y-1),b1=min(Y-1,y+1);b<=b1;b++)for(let c=max(0,z-1),c1=min(Z-1,z+1);c<=c1;c++)for(let a=max(0,x-1),a1=min(X-1,x+1),i=a+X*(c+Z*b);a<=a1;a++,i++)if(a!==x||b!==y||c!==z){const q=room(i);if(q<r)r=q}return r}
  const setRoom=(i,r)=>put(i,words[i]&~(31<<ROOM)|r<<ROOM)
  if(!from){ // twice over the city, there and back
    const d=new Uint8Array(N),row=X,lay=X*Z;for(let i=0;i<N;i++)d[i]=cells[i]?0:FAR
    const pass=function*(back){for(let k=0;k<N;k++){if(k%40000===0)yield;const i=back?N-1-k:k;if(!d[i])continue;const y=floor(i/lay),z=floor(i/row)%Z,x=i%row,s=back?1:-1;let r=d[i]-1
      const look=(a,b,c)=>{if(a>=0&&a<X&&b>=0&&b<Y&&c>=0&&c<Z){const q=d[a+X*(c+Z*b)];if(q<r)r=q}}
      look(x+s,y,z);for(let a=-1;a<2;a++){look(x+a,y,z+s);for(let c=-1;c<2;c++)look(x+a,y+s,z+c)}
      d[i]=r+1}}
    yield* pass(false);yield* pass(true);for(let i=0;i<N;i++)words[i]=cells[i]?cells[i]:d[i]<<ROOM
  }

  // --- where the light of each open face is kept
  const colour=new Float32Array(768),glow=new Float32Array(768);for(const [id,v] of Object.entries(look)){if(!(id>=0&&id<256))throw new RangeError('look');for(let k=0;k<3;k++){colour[id*3+k]=min(.95,max(0,v[k]));glow[id*3+k]=max(0,v[4+k]??0)*(share[v[7]??0]??1)}}
  const tiles=from?.tiles??new Uint32Array(bounce?ROOMS*4:0),held=from?.held??new Float32Array(bounce?ROOMS*3:0),times=from?.times??new Uint8Array(bounce?ROOMS:0),home=from?.home??new Int32Array(bounce?ROOMS:0).fill(-1),fresh=new Uint8Array(bounce?ROOMS:0),inClose=new Uint8Array(bounce?ROOMS:0),inLocal=new Uint8Array(bounce?ROOMS:0),flushMark=new Uint8Array(bounce?ROOMS:0),rows=new Uint8Array(HIGH);let metaVer=1
  const spare=from?.spare??[[],[],[],[],[],[],[]];let used=from?.used??0,soft=[],first=[],firstAt=0,close=[],closeAt=0,localQ=[],localAt=0,level=1,tc=0
  const solid=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<X&&y<Y&&z<Z&&!!(words[x+X*(z+Z*y)]&ID)
  const openOf=(x,y,z)=>{let m=0;for(let f=0;f<6;f++){const d=NEXT[f];if(y+d[1]>=0&&!solid(x+d[0],y+d[1],z+d[2]))m|=1<<f}return m}
  const tileOf=(w,f)=>(w>>>SLOT&0x3FFFF)+bits6[w>>>OPEN&(1<<f)-1]
  const free=(w)=>{const m=w>>>OPEN,n=bits6[m];if(!n)return;const t=w>>>SLOT&0x3FFFF;for(let k=0;k<n;k++)home[t+k]=-1;spare[n].push(t)}
  const take=n=>{for(let k=n;k<7;k++)if(spare[k].length){const t=spare[k].pop();if(k>n)spare[k-n].push(t+n);return t}if(used+n>ROOMS)return -1;used+=n;return used-n}
  const plainSky=[0,1,2,3,4,5].map(()=>[0,0,0])
  const guess=()=>{for(let f=0;f<6;f++){const c=[0,0,0],n=NEXT[f],o=plainSky[f];o.fill(0);for(let i=0;i<64;i++){const r=i*5*4,d=[0,0,0];d[f>>1]=rays[r+2]*n[f>>1];d[ALONG[f]]=rays[r];d[UPWARD[f]]=rays[r+1];skyAt(sky,d,c);for(let k=0;k<3;k++)o[k]+=c[k]/64*.6}}}
  function dress(i){ // a full block keeps a run of tiles, one for each open face. An empty one remembers which sides are walls.
    const w=words[i],x=i%X,y=floor(i/(X*Z)),z=floor(i/X)%Z
    if(!(w&ID)){let m=0;for(let f=0;f<6;f++){const d=NEXT[f];if(solid(x+d[0],y+d[1],z+d[2]))m|=1<<f}put(i,(w&~(63<<SIDE)|m<<SIDE)>>>0);return}
    if(!bounce)return;const m=openOf(x,y,z),was=w>>>OPEN;if(m===was)return
    const old=[];for(let f=0;f<6;f++)if(was>>f&1&&m>>f&1){const t=tileOf(w,f);old[f]=[held[t*3],held[t*3+1],held[t*3+2],times[t]]}
    free(w);let n=bits6[m],t=n?take(n):0,mask=m;if(t<0){t=0;mask=0}
    put(i,(w&ID|t<<SLOT|mask<<OPEN)>>>0);for(let f=0;f<6;f++)if(mask>>f&1){home[t]=i*8+f;const o=old[f]??[...plainSky[f],0];held[t*3]=o[0];held[t*3+1]=o[1];held[t*3+2]=o[2];times[t]=o[3];if(!o[3])first.push(t);soften(t);t++}
  }
  const soften=t=>{if(!fresh[t]){fresh[t]=1;soft.push(t)}}
  const spot=[0,0,0]
  // Rule: each look counts one more than the look before it. The first look saw walls that were still a guess, so it is worth the least.
  function gather(t){ // sixteen lines out of one face. Each brings back the sky, a lamp, or the colour of a lit wall.
    const h=home[t],i=floor(h/8),f=h&7,x=i%X,y=floor(i/(X*Z)),z=floor(i/X)%Z,a=f>>1,sg=f&1?-1:1,u=ALONG[f],v=UPWARD[f],from=times[t]%ENOUGH*LINES,q=(Math.imul(i,374761393)>>>13&63)*2,cs=spins[q],sn=spins[q+1],o=[x+.5,y+.5,z+.5],d=[0,0,0],c=[0,0,0]
    const ou=o[u],ov=o[v];o[a]+=sg*.501;let r=0,g=0,b=0,n=0
    for(let k=0;k<LINES;k++){const e=(from+k)*5,p=rays[e],s=rays[e+1];d[u]=p*cs-s*sn;d[v]=p*sn+s*cs;d[a]=rays[e+2]*sg;o[u]=ou+rays[e+3]*.96;o[v]=ov+rays[e+4]*.96
      const hit=walk(o,d,400);n+=hit.reads;if(!hit.id){skyAt(sky,d,c);r+=c[0];g+=c[1];b+=c[2];continue}
      const id=hit.id*3,hf=hit.axis*2+(d[hit.axis]>0?1:0),j=hit.at,w=words[j],hd=d[hit.axis]>0?-1:1,nl=sky.sun[hit.axis]*hd;let sun=0
      if(sky.up&&nl>0){const back=j+stride[hit.axis]*hd;let known=ASK;const cc=hit.cell[hit.axis]+hd;if(cc>=0&&cc<size[hit.axis])known=words[back]>>>KNOWN&3;if(known)sun=known===LIT?nl:0;else{for(let m=0;m<3;m++)spot[m]=o[m]+d[m]*hit.t;spot[hit.axis]=hit.cell[hit.axis]+(hd>0?1:0)+hd*1e-3;const s2=walk(spot,sky.sun,400,true);n+=s2.reads;sun=s2.id?0:nl}}
      const m=w>>>OPEN&(1<<hf)?tileOf(w,hf)*3:-1
      r+=glow[id]+colour[id]*(sky.sunColor[0]*sun+(m<0?0:held[m]));g+=glow[id+1]+colour[id+1]*(sky.sunColor[1]*sun+(m<0?0:held[m+1]));b+=glow[id+2]+colour[id+2]*(sky.sunColor[2]*sun+(m<0?0:held[m+2]))}
    const k=2/(times[t]+2),l=t*3,old=held[l]+held[l+1]+held[l+2];held[l]+=(r/LINES-held[l])*k;held[l+1]+=(g/LINES-held[l+1])*k;held[l+2]+=(b/LINES-held[l+2])*k;times[t]=min(rounds,times[t]+1)
    if(abs(held[l]+held[l+1]+held[l+2]-old)>old*.004+1e-6)soften(t);return n
  }
  // Rule: a corner is the mean of the faces that meet there on the same side of the same wall. Two faces that share a corner agree on it, so no seam shows.
  function smooth(t){
    const h=home[t];if(h<0)return;const i=floor(h/8),f=h&7,x=i%X,y=floor(i/(X*Z)),z=floor(i/X)%Z,n=NEXT[f],nx=x+n[0],ny=y+n[1],nz=z+n[2],u=ALONG[f],v=UPWARD[f]
    const ux=u===0?1:0,uy=u===1?1:0,uz=u===2?1:0,vx=v===0?1:0,vy=v===1?1:0,vz=v===2?1:0,l=t*3,rowBase=(((t>>>10)*2)*WIDE+(t&WIDE-1))*2,fBit=1<<f
    for(let q=0;q<2;q++){
      const b=q*2-1,bx=x+vx*b,by=y+vy*b,bz=z+vz*b
      const B=bx>=0&&by>=0&&bz>=0&&bx<X&&by<Y&&bz<Z?((words[bx+X*(bz+Z*by)]&ID)&&((words[bx+X*(bz+Z*by)]>>>OPEN)&fBit)?tileOf(words[bx+X*(bz+Z*by)],f)*3:-1):-1
      const cB=!solid(nx+vx*b,ny+vy*b,nz+vz*b),rowOff=rowBase+q*2*WIDE
      for(let p=0;p<2;p++){
        const a=p*2-1,ax=x+ux*a,ay=y+uy*a,az=z+uz*a
        const A=ax>=0&&ay>=0&&az>=0&&ax<X&&ay<Y&&az<Z?((words[ax+X*(az+Z*ay)]&ID)&&((words[ax+X*(az+Z*ay)]>>>OPEN)&fBit)?tileOf(words[ax+X*(az+Z*ay)],f)*3:-1):-1
        let C=-1
        if(cB||!solid(nx+ux*a,ny+uy*a,nz+uz*a)){const cx=ax+vx*b,cy=ay+vy*b,cz=az+vz*b;if(cx>=0&&cy>=0&&cz>=0&&cx<X&&cy<Y&&cz<Z){const wc=words[cx+X*(cz+Z*cy)];if((wc&ID)&&((wc>>>OPEN)&fBit))C=tileOf(wc,f)*3}}
        let k=1,r=held[l],g=held[l+1],s=held[l+2]
        if(A>=0){r+=held[A];g+=held[A+1];s+=held[A+2];k++}
        if(B>=0){r+=held[B];g+=held[B+1];s+=held[B+2];k++}
        if(C>=0){r+=held[C];g+=held[C+1];s+=held[C+2];k++}
        tiles[rowOff+p]=pack(r/k,g/k,s/k)
      }
    }
    rows[t>>>10]=1
  }
  const flush=()=>whole(flushing())
  function* flushing(){ // corners that touch a changed face change with it
    const list=soft;soft=[];let n=0;const all=[]
    for(let idx=0;idx<list.length;idx++){
      const t=list[idx];if(++n%4000===0)yield;fresh[t]=0;const h=home[t];if(h<0)continue
      const i=floor(h/8),f=h&7,x=i%X,y=floor(i/(X*Z)),z=floor(i/X)%Z,u=ALONG[f],v=UPWARD[f]
      const ux=u===0?1:0,uy=u===1?1:0,uz=u===2?1:0,vx=v===0?1:0,vy=v===1?1:0,vz=v===2?1:0,fBit=1<<f
      for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){
        const ex=x+ux*p+vx*q,ey=y+uy*p+vy*q,ez=z+uz*p+vz*q
        if(ex<0||ey<0||ez<0||ex>=X||ey>=Y||ez>=Z)continue
        const w=words[ex+X*(ez+Z*ey)]
        if((w&ID)&&((w>>>OPEN)&fBit)){const id=tileOf(w,f);if(!flushMark[id]){flushMark[id]=1;all.push(id)}}
      }
    }
    for(let idx=0;idx<all.length;idx++){if(++n%3000===0)yield;const t=all[idx];flushMark[t]=0;smooth(t)}
  }

  // --- a line through the city. One read a stride, and no block is ever stepped over.
  const H={id:0,t:0,axis:-1,cell:[0,0,0],at:0,reads:0,out:false}
  function walk(o,d,most=400,sunward=false,given=-1){ // `given` is the first block's word when the caller already has it
    let x=floor(o[0]),y=floor(o[1]),z=floor(o[2]),t=0,axis=-1;H.reads=0;H.id=0;H.out=false;let word=given
    const dx=abs(d[0])<1e-9?1e-9:d[0],dy=abs(d[1])<1e-9?1e-9:d[1],dz=abs(d[2])<1e-9?1e-9:d[2],ix=1/dx,iy=1/dy,iz=1/dz
    for(let n=0;n<600;n++){
      if(x<0&&dx<0||y<0&&dy<0||z<0&&dz<0||x>=X&&dx>0||y>=Y&&dy>0||z>=Z&&dz>0||y>top&&dy>0){H.out=true;break}
      const inside=x>=0&&y>=0&&z>=0&&x<X&&y<Y&&z<Z,i=x+X*(z+Z*y),free=!inside||word>=0;if(!free&&H.reads>=most)break;const w=word>=0?word:inside?words[i]:1<<ROOM;word=-1;if(!free)H.reads++
      if(w&ID&&n){H.id=w&ID;H.at=i;break}
      if(sunward&&!(w&ID)){ // toward the sun a longer stride may be known
        const q=w>>>REACH&255,s=S.a===0?dx:S.a===1?dy:dz;if(q>(w>>>ROOM&31)){
          const c=S.a===0?x:S.a===1?y:z,p=S.a===0?o[0]:S.a===1?o[1]:o[2],to=s>0?c+q:c-q;t=((s>0?to:to+1)-p)/s;axis=S.a
          x=axis===0?to:floor(o[0]+dx*t);y=axis===1?to:floor(o[1]+dy*t);z=axis===2?to:floor(o[2]+dz*t);continue}
      }
      const r=w&ID?1:max(1,w>>>ROOM&31),tx=((dx>0?x+r:x-r+1)-o[0])*ix,ty=((dy>0?y+r:y-r+1)-o[1])*iy,tz=((dz>0?z+r:z-r+1)-o[2])*iz
      if(tx<=ty&&tx<=tz){t=tx;axis=0;const a=floor(o[1]+dy*t),b=floor(o[2]+dz*t);x=dx>0?x+r:x-r;y=min(y+r-1,max(y-r+1,a));z=min(z+r-1,max(z-r+1,b))}
      else if(ty<=tz){t=ty;axis=1;const a=floor(o[0]+dx*t),b=floor(o[2]+dz*t);y=dy>0?y+r:y-r;x=min(x+r-1,max(x-r+1,a));z=min(z+r-1,max(z-r+1,b))}
      else{t=tz;axis=2;const a=floor(o[0]+dx*t),b=floor(o[1]+dy*t);z=dz>0?z+r:z-r;x=min(x+r-1,max(x-r+1,a));y=min(y+r-1,max(y-r+1,b))}
    }
    H.t=t;H.axis=axis;H.cell[0]=x;H.cell[1]=y;H.cell[2]=z;return H
  }

  // --- the sun. Slice the city across the sun's way, and ask of each empty block: can its whole beam get out?
  // Rule: lit when every slice of the beam is empty, dark when one slice is full where the beam comes in. Both are proved.
  // Shade is a street behind several roofs: forty-five lines from the corners of the block to the edge of the sun, and none gets out.
  // That one is counted, not proved, so it has a name of its own. Anything else is asked again, pixel by pixel.
  const rim=(s,i,j)=>{const l=hypot(s[0],s[2]),e=l>1e-3?[s[2]/l,0,-s[0]/l]:[1,0,0],f=[s[1]*e[2]-s[2]*e[1],s[2]*e[0]-s[0]*e[2],s[0]*e[1]-s[1]*e[0]];return s.map((v,k)=>v+i*e[k]+j*f[k])} // a line to a place on the sun's face
  let S=null,top=0;const todo=new Uint8Array(N).fill(1);let soon=[],cursor=0,round=0,grow=[]
  function aim(next){
    if(!next?.sun)throw new TypeError('sky');sky=next;metaVer++;standPool.length=0;stands[0]=stands[1]=stands[2]=null;const held_=from&&!S;if(bounce)guess();if(bounce&&!held_){for(let t=0;t<used;t++)times[t]=min(times[t],1);for(let k=closeAt;k<close.length;k++)inClose[close[k]]=0;close=[];closeAt=0;for(let k=localAt;k<localQ.length;k++)inLocal[localQ[k]]=0;localQ=[];localAt=0;level=1;tc=0}
    if(S&&S.sun[0]*sky.sun[0]+S.sun[1]*sky.sun[1]+S.sun[2]*sky.sun[2]>=1-margin*margin/2)return // the sun has hardly moved: what is known still holds
    const s=sky.sun,a=[0,1,2].reduce((p,q)=>abs(s[q])>abs(s[p])?q:p),u=a===0?1:0,v=a===2?1:2,A=size[a],U=size[u],V=size[v]
    const tau=disc+margin,E=1e-3,q=abs(s[a]),ru=s[u]/q,rv=s[v]/q,eu=tau*(1+abs(ru))/(q-tau),ev=tau*(1+abs(rv))/(q-tau)
    const span=(r,e)=>{const lo=new Int16Array(A+1),hi=new Int16Array(A+1);for(let k=0;k<=A;k++){const s0=max(0,k-1),s1=k+1,m=r-e,n=r+e,p=m>=0?m*s0:m*s1,q=n>=0?n*s1:n*s0;lo[k]=p?floor(p-E):0;hi[k]=q?floor(1+q+E):0}return [lo,hi]}
    const door=(r,e)=>{const lo=new Int16Array(A+1),hi=new Int16Array(A+1);for(let k=1;k<=A;k++){const m=r-e,n=r+e;lo[k]=floor((m>=0?m*(k-1):m*k)-E);hi[k]=floor(1+(n>=0?n*k:n*(k-1))+E)}return [lo,hi]}
    const [ul,uh]=span(ru,eu),[vl,vh]=span(rv,ev),[du,eu1]=door(ru,eu),[dv,ev1]=door(rv,ev)
    S={sun:s,a,u,v,A,U,V,dir:s[a]>0?1:-1,ul,uh,vl,vh,du,eu1,dv,ev1,sum:new Uint16Array(A*(U+1)*(V+1)),stale:new Uint8Array(A).fill(1),edge:[[0,0],[1,0],[-1,0],[0,1],[0,-1]].map(([i,j])=>rim(s,i*disc,j*disc))}
    changed.fill(1);soon=[];cursor=0;round=0;todo.fill(1)
    if(held_){level=from.level;tc=from.tc;rows.fill(1);if(from.round>1){round=2;todo.fill(0)}}else for(let i=0;i<N;i++)if(!(words[i]&ID))words[i]&=~SUNBITS
    top=0;for(let i=N-1;i>=0;i--)if(words[i]&ID){top=floor(i/(X*Z));break}
  }
  function slice(k){const {a,u,v,U,V,sum}=S,W=U+1,o=k*W*(V+1),su=stride[u],sv=stride[v],base=k*stride[a];for(let j=0;j<V;j++){let run=0,i=base+j*sv,at=o+(j+1)*W+1;for(let n=0;n<U;n++,i+=su,at++){if(words[i]&ID)run++;sum[at]=sum[at-W]+run}}S.stale[k]=0}
  function ask(i){ // one block's beam
    const {a,u,v,A,U,V,dir,ul,uh,vl,vh,du,eu1,dv,ev1,sum}=S,c=[i%X,floor(i/(X*Z)),floor(i/X)%Z],ca=c[a],cu=c[u],cv=c[v],W=U+1;let reach=-1,known=ASK,k=0
    for(;;k++){
      const l=ca+dir*k;if(l<0||l>=A||(a===1?l:a===0?cu+ul[k]:cv+vl[k])>top){if(reach<0){reach=k;known=LIT}break}
      const u0=cu+ul[k],u1=cu+uh[k]+1,v0=cv+vl[k],v1=cv+vh[k]+1,p0=max(0,u0),p1=min(U,u1),q0=max(0,v0),q1=min(V,v1);if(p0>=p1||q0>=q1){if(reach<0){reach=k;known=LIT}break}
      const o=l*W*(V+1),n=sum[o+q1*W+p1]-sum[o+q0*W+p1]-sum[o+q1*W+p0]+sum[o+q0*W+p0]
      if(n){if(reach<0)reach=k
        if(k){const a0=cu+du[k],a1=cu+eu1[k]+1,b0=cv+dv[k],b1=cv+ev1[k]+1;if(a0>=0&&b0>=0&&a1<=U&&b1<=V&&sum[o+b1*W+a1]-sum[o+b0*W+a1]-sum[o+b1*W+a0]+sum[o+b0*W+a0]===(a1-a0)*(b1-b0)){known=DARK;break}}}
    }
    put(i,(words[i]&~SUNBITS|min(255,reach)<<REACH|known<<KNOWN)>>>0);if(known!==ASK||!(words[i]>>>SIDE&63))return k+1
    let n=k+1;for(const e of S.edge)for(let m=0;m<9;m++){spot[0]=c[0]+(m===8?.5:m&1?.98:.02);spot[1]=c[1]+(m===8?.5:m&2?.02:.98);spot[2]=c[2]+(m===8?.5:m&4?.98:.02);const h=walk(spot,e,400,true);n+=h.reads;if(!h.id)return n}
    put(i,(words[i]|SHADE<<KNOWN)>>>0);return n
  }
  function forget(lo,hi){ // everyone whose beam passes through this box of blocks has to ask again
    const {a,u,v,A,U,V,dir,ul,uh,vl,vh}=S,deep=hi[a]-lo[a],from=dir>0?hi[a]:lo[a],su=stride[u],sv=stride[v]
    for(let m=0;m<A+deep;m++){const l=from-dir*m;if(l<0||l>=A)break
      const k0=max(0,m-deep),u0=max(0,lo[u]-max(uh[k0],uh[min(A,m)])),u1=min(U-1,hi[u]-min(ul[k0],ul[min(A,m)])),v0=max(0,lo[v]-max(vh[k0],vh[min(A,m)])),v1=min(V-1,hi[v]-min(vl[k0],vl[min(A,m)]));if(u0>u1||v0>v1)continue
      for(let q=v0;q<=v1;q++)for(let p=u0,j=l*stride[a]+p*su+q*sv;p<=u1;p++,j+=su){if(todo[j]===2)continue;todo[j]=2;soon.push(j);const w=words[j];if(!(w&ID)&&w&SUNBITS)put(j,w&~SUNBITS)}}
  }

  // --- blocks that break, blocks that come back. The picture is right at once and quick again a moment later.
  function touch(dirty){
    const boxes=new Map(),ring=new Set()
    for(const i of dirty){
      if(!Number.isInteger(i)||i<0||i>=N)throw new RangeError('block');const id=grid.cells[i],was=words[i]&ID;if(id===was)continue
      const x=i%X,y=floor(i/(X*Z)),z=floor(i/X)%Z
      if(!id){if(bounce)free(words[i]);put(i,1<<ROOM)}else put(i,words[i]&~ID&(was?~0:0)|id)
      const key=x>>4|z>>4<<4|y>>4<<8,b=boxes.get(key);if(!b)boxes.set(key,[[x,y,z],[x,y,z],!!id!==!!was]);else{b[2]||=!!id!==!!was;const c=[x,y,z];for(let k=0;k<3;k++){b[0][k]=min(b[0][k],c[k]);b[1][k]=max(b[1][k],c[k])}}
      if(!!id===!!was)continue
      ring.add(i);for(const d of NEXT)if(x+d[0]>=0&&x+d[0]<X&&y+d[1]>=0&&y+d[1]<Y&&z+d[2]>=0&&z+d[2]<Z)ring.add(i+d[0]+X*(d[2]+Z*d[1]))
      S.stale[S.a===0?x:S.a===1?y:z]=1;if(id)top=max(top,y)
      if(!id)grow.push(i);else{ // a new block shortens every stride that could have crossed it
        let front=[i],r=1;while(front.length&&r<FAR){const next=[];for(const j of front){const a=j%X,b=floor(j/(X*Z)),c=floor(j/X)%Z;for(let q=max(0,b-1);q<=min(Y-1,b+1);q++)for(let e=max(0,c-1);e<=min(Z-1,c+1);e++)for(let w=max(0,a-1);w<=min(X-1,a+1);w++){const n=w+X*(e+Z*q);if(room(n)>r){setRoom(n,r);next.push(n)}}}front=next;r++}
      }
    }
    for(const [lo,hi,moved] of boxes.values())if(moved)forget(lo,hi)
    for(const i of ring)dress(i)
    if(bounce&&boxes.size){ // localized near + mid bounce refresh; converges crater + nearby faces all the way to rounds without whole-city sweep
      metaVer++
      const again=max(1,floor(rounds*.65)),enough=min(6,rounds),R=min(20,8+floor(sqrt(ring.size)/8)),Rfar=min(36,14+floor(sqrt(ring.size)/4))
      for(let si=0;si<standPool.length;si++)standPool[si].lastTime=NaN
      for(const [lo,hi] of boxes.values()){
        const pad=(Rfar+4)*bay,bx0=(lo[0]-X/2)*bay-pad,bx1=(hi[0]-X/2+1)*bay+pad,by0=lo[1]*bay-pad,by1=(hi[1]+1)*bay+pad,bz0=(lo[2]-Z/2)*bay-pad,bz1=(hi[2]-Z/2+1)*bay+pad
        for(let si=standPool.length-1;si>=0;si--){const sp=standPool[si].p;if(sp[0]>=bx0&&sp[0]<=bx1&&sp[1]>=by0&&sp[1]<=by1&&sp[2]>=bz0&&sp[2]<=bz1){const gone=standPool.splice(si,1)[0];for(let slot=0;slot<3;slot++)if(stands[slot]===gone)stands[slot]=null}}
        const y0=max(0,lo[1]-Rfar),y1=min(Y-1,hi[1]+Rfar),z0=max(0,lo[2]-Rfar),z1=min(Z-1,hi[2]+Rfar),x0=max(0,lo[0]-Rfar),x1=min(X-1,hi[0]+Rfar)
        for(let y=y0;y<=y1;y++){const yNear=y>=lo[1]-R&&y<=hi[1]+R
          for(let z=z0;z<=z1;z++){const zNear=yNear&&z>=lo[2]-R&&z<=hi[2]+R
            for(let x=x0,i=x+X*(z+Z*y);x<=x1;x++,i++){const w=words[i];if((w&ID)&&(w>>>OPEN)){
              const isNear=zNear&&x>=lo[0]-R&&x<=hi[0]+R,target=isNear?2:again
              for(let k=0,t=w>>>SLOT&0x3FFFF,n=bits6[w>>>OPEN];k<n;k++){const id=t+k;if(times[id]>target)times[id]=target;if(isNear&&times[id]<enough&&!inClose[id]){inClose[id]=1;close.push(id)}if(times[id]<rounds&&!inLocal[id]){inLocal[id]=1;localQ.push(id)}}
            }}
          }
        }
      }
      if(level<=rounds+1){level=min(level,1);tc=0}
    }
  }
  function work(units=20000){
    if(!(units>0))throw new RangeError('units');let left=units;const enough=min(6,rounds)
    for(let k=0;k<S.A;k++)if(S.stale[k]){slice(k);left-=S.U}
    while(left>0&&grow.length){const i=grow.pop();if(words[i]&ID)continue;const x=i%X,y=floor(i/(X*Z)),z=floor(i/X)%Z,r=jumpFrom(0,least(x,y,z));left-=2
      if(r>room(i)){setRoom(i,r);for(let b=max(0,y-1);b<=min(Y-1,y+1);b++)for(let c=max(0,z-1);c<=min(Z-1,z+1);c++)for(let a=max(0,x-1);a<=min(X-1,x+1);a++){const j=a+X*(c+Z*b),q=room(j);if(q&&q<=r&&q<FAR&&j!==i)grow.push(j)}}}
    if(sky.up){
      while(left>0&&soon.length){const i=soon.pop();if(!todo[i])continue;todo[i]=0;if(!(words[i]&ID))left-=ask(i)}
      while(left>0&&round<1){if(cursor>=N){cursor=0;round++;continue}const i=cursor++;if(!todo[i]||words[i]&ID||room(i)>1)continue;todo[i]=0;left-=ask(i)}
    }
    if(bounce){
      while(left>0&&firstAt<first.length){const t=first[firstAt++];if(home[t]>=0&&!times[t])left-=gather(t)}if(firstAt===first.length&&firstAt){first=[];firstAt=0}
      while(left>0&&closeAt<close.length){const t=close[closeAt++];inClose[t]=0;if(home[t]>=0&&times[t]<enough){left-=gather(t);if(times[t]<enough&&!inClose[t]){inClose[t]=1;close.push(t)}}}if(closeAt===close.length&&closeAt){close=[];closeAt=0}
      while(left>0&&level<2)sweep()
    }
    if(sky.up)while(left>0&&round<2){if(cursor>=N){cursor=0;round++;continue}const i=cursor++;if(!todo[i]||words[i]&ID)continue;todo[i]=0;left-=ask(i)}
    if(bounce){while(left>0&&level<=rounds+1)sweep();while(left>0&&localAt<localQ.length){const t=localQ[localAt++];inLocal[t]=0;if(home[t]>=0&&times[t]<rounds){left-=gather(t);if(times[t]<rounds&&!inLocal[t]){inLocal[t]=1;localQ.push(t)}}}if(localAt===localQ.length&&localAt){localQ=[];localAt=0}if(soft.length)flush()}
    function sweep(){if(tc>=used){tc=0;level++;return}const t=tc++;if(level>rounds){smooth(t);left-=2;return}if(home[t]>=0&&times[t]<level)left-=gather(t);else left-=1/32}
    return grow.length+(sky.up?soon.length+(2-round)*N-cursor:0)+(bounce?first.length-firstAt+close.length-closeAt+localQ.length-localAt+max(0,rounds+2-level)*(used+1)-tc:0)
  }

  // --- questions
  const bay=grid.district?grid.cell:2,toBlocks=p=>[p[0]/bay+X/2,p[1]/bay,p[2]/bay+Z/2]
  const quick=o=>{const x=floor(o[0]),y=floor(o[1]),z=floor(o[2]);if(x<0||y<0||z<0||x>=X||y>=Y||z>=Z)return ASK;const w=words[x+X*(z+Z*y)];return w&ID?ASK:w>>>KNOWN&3}
  // How much of the sun's face a point can see, 0 to 1. The sun is a disc, so a far edge is soft and a near one is sharp.
  function sunAt(p,n,{rays=4,turn=0}={}){
    if(!sky.up)return 0;const o=toBlocks(p).map((v,k)=>v+n[k]*1e-3),q=quick(o);if(q)return q===LIT?1:0
    let seen=0
    for(let k=0;k<rays;k++){const r=disc*sqrt((k+.5)/rays),a=k*2.39996323+turn*2*PI,d=rim(sky.sun,r*cos(a),r*sin(a));if(!walk(o,d,400,true).id)seen++}
    return seen/rays
  }
  // The light kept on the face under a point: sky, lamps and the colour of the walls around it.
  function glowAt(p,n,back=[0,0,0]){
    const o=toBlocks(p),c=o.map((v,k)=>floor(v-n[k]*.01)),t=[0,0,0];back.fill(0);if(!solid(c[0],c[1],c[2]))return back
    const w=words[c[0]+X*(c[2]+Z*c[1])];let all=0
    for(let a=0;a<3;a++){const f=a*2+(n[a]<0?1:0),k=n[a]*n[a];if(k<1e-4||!(w>>>OPEN&(1<<f)))continue;const i=tileOf(w,f),u=min(1,max(0,o[ALONG[f]]-c[ALONG[f]])),v=min(1,max(0,o[UPWARD[f]]-c[UPWARD[f]]));all+=k
      for(let q=0;q<2;q++)for(let p=0;p<2;p++){unpack(tiles[(((i>>>10)*2+q)*WIDE+(i&WIDE-1))*2+p],t);const m=k*(p?u:1-u)*(q?v:1-v);for(let j=0;j<3;j++)back[j]+=t[j]*m}}
    if(all)for(let j=0;j<3;j++)back[j]/=all;return back
  }
  // --- people. They are not in the grid, so they bring their own shape: a few capsules that shade the ground, and a place that knows its light.
  let folk=[];const stands=[null,null,null],standPool=[],STAND_POOL_MAX=12;let standStamp=0
  function bodies(list){
    if(!Array.isArray(list)||list.length>8)throw new RangeError('bodies');folk=list.map(b=>{const a=good(b?.a,3,'body'),e=good(b?.b,3,'body');if(!(b.r>0&&b.r<100))throw new RangeError('body');return Object.freeze({a,b:e,r:b.r})});metaVer++
  }
  // How much of the sun and of the sky the people leave to a point.
  function folkShade(p,n,out){
    let sun=1,open=1;const s=sky.sun;for(const {a,b,r} of folk){
      const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],q=[p[0]-a[0],p[1]-a[1],p[2]-a[2]],ee=e[0]*e[0]+e[1]*e[1]+e[2]*e[2]+1e-6,es=e[0]*s[0]+e[1]*s[1]+e[2]*s[2],qs=q[0]*s[0]+q[1]*s[1]+q[2]*s[2],qe=q[0]*e[0]+q[1]*e[1]+q[2]*e[2]
      const k=min(1,max(0,qe/ee)),h=[e[0]*k-q[0],e[1]*k-q[1],e[2]*k-q[2]],d=sqrt(h[0]*h[0]+h[1]*h[1]+h[2]*h[2]);if(d<r*1.25)continue // its own skin
      open*=1-min(1,r*r/(d*d))*max(0,(h[0]*n[0]+h[1]*n[1]+h[2]*n[2])/d)
      let u=min(1,max(0,(qe-qs*es)/(ee-es*es+1e-5)));const l=max(0,u*es-qs);u=min(1,max(0,(qe+l*es)/ee));const g=[q[0]+s[0]*l-e[0]*u,q[1]+s[1]*l-e[1]*u,q[2]+s[2]*l-e[2]*u],m=sqrt(g[0]*g[0]+g[1]*g[1]+g[2]*g[2])
      if(l>0)sun*=min(1,max(0,.5+.5*(m-r)/(disc*l+.02)))
    }
    out[0]=sun;out[1]=open
  }

  // The light around one person, on six sides. Pooled by proximity so multiple cameras never thrash each other's probes.
  const standO=[0,0,0],standD=[0,0,0],standC=[0,0,0],standE=[0,0,0]
  function stand(k,p,time=NaN){
    if(!(k===0||k===1||k===2))throw new RangeError('stand');p=good(p,3,'stand');standStamp++
    let s=stands[k],bestD=s?hypot(p[0]-s.p[0],p[1]-s.p[1],p[2]-s.p[2]):1e9
    if(bestD>6){s=null;bestD=6;for(let i=0;i<standPool.length;i++){const q=standPool[i];if((k!==0&&q===stands[0])||(k!==1&&q===stands[1])||(k!==2&&q===stands[2]))continue;const d_=hypot(p[0]-q.p[0],p[1]-q.p[1],p[2]-q.p[2]);if(d_<=bestD){bestD=d_;s=q}}}
    const far=!s
    if(!far){
      s.usedAt=standStamp
      const sameTick=Number.isFinite(time)&&s.lastTime===time
      const stillConverged=bestD<.12&&s.n>=8&&((++s.skip)%3!==0)
      if(sameTick||stillConverged){stands[k]=s;metaVer++;return}
    }
    standO[0]=p[0]/bay+X/2;standO[1]=p[1]/bay;standO[2]=p[2]/bay+Z/2
    const cube=far?NEXT.map(()=>[0,0,0]):s.cube,turns=far?4:1;let n=far?0:s.n
    for(let q=0;q<turns;q++,n++)for(let f=0;f<6;f++){
      const a=f>>1,sg=f&1?-1:1,u=ALONG[f],v=UPWARD[f];standE[0]=standE[1]=standE[2]=0
      for(let i=0;i<LINES;i++){const r=(n%ENOUGH*LINES+i)*5;standD[a]=rays[r+2]*sg;standD[u]=rays[r];standD[v]=rays[r+1];most=left=400;meet(standO,standD,0,standE,standC);standE[0]+=standC[0]/LINES;standE[1]+=standC[1]/LINES;standE[2]+=standC[2]/LINES}
      const w=far?1/(q+1):.15;cube[f][0]+=(standE[0]-cube[f][0])*w;cube[f][1]+=(standE[1]-cube[f][1])*w;cube[f][2]+=(standE[2]-cube[f][2])*w
    }
    if(far){
      s={p,cube,n,usedAt:standStamp,lastTime:time,skip:0}
      if(standPool.length>=STAND_POOL_MAX){let oldI=0;for(let i=1;i<standPool.length;i++)if(standPool[i].usedAt<standPool[oldI].usedAt)oldI=i;standPool[oldI]=s}
      else standPool.push(s)
    }else{s.p=p;s.n=n;s.lastTime=time}
    stands[k]=s;metaVer++
  }

  // --- the whole answer. Everything below is done the same way, in the same order, by the shader.
  let left=0,most=0;const read=(x,y,z)=>{if(x<0||y<0||z<0||x>=X||y>=Y||z>=Z||left<1)return 0;left--;return words[x+X*(z+Z*y)]}
  const texel=(t,u,v,out)=>{ // one read: the card blends the four corners by itself
    left--;const i=((t>>>10)*2*WIDE+(t&WIDE-1))*2,c=[0,0,0];out[0]=out[1]=out[2]=0;for(let q=0;q<2;q++)for(let p=0;p<2;p++){unpack(tiles[i+q*2*WIDE+p],c);const m=(p?u:1-u)*(q?v:1-v);out[0]+=c[0]*m;out[1]+=c[1]*m;out[2]+=c[2]*m}return out}
  // The sun a place can see. The first lines go to the edge of the disc: when they agree, the rest are not sent.
  function sunSeen(o,word,known,step,turn){
    if(known===LIT)return 1;if(known>LIT)return 0;let seen=0,sent=0;const c=cos(turn*2*PI),s=sin(turn*2*PI)
    for(let k=0;k<step.first+step.more;k++){
      if(k===step.first&&(seen===0||seen===sent))break;if(left<1)break
      const [a,b]=PLACES[k],h=walk(o,rim(sky.sun,disc*(a*c-b*s),disc*(a*s+b*c)),left,true,word);left-=h.reads;if(h.id)sent++;else if(h.out){sent++;seen++}
    }
    return sent?seen/sent:1
  }
  // What a line meets: the sky, or a wall with its colour, its light and its lamps.
  const wall=[0,0,0],kept=[0,0,0]
  function meet(o,d,word,rest,out){
    const h=walk(o,d,left,false,word);left-=h.reads;if(!h.id){if(h.out)return skyAt(sky,d,out);out[0]=rest[0];out[1]=rest[1];out[2]=rest[2];return out} // the purse ran out on the way
    const id=h.id*3,a=h.axis,hd=d[a]>0?-1:1,f=a*2+(hd<0?1:0),x=h.cell[0],y=h.cell[1],z=h.cell[2],w=words[h.at];let sun=max(0,sky.sun[a]*hd);kept[0]=rest[0];kept[1]=rest[1];kept[2]=rest[2]
    for(let k=0;k<3;k++)spot[k]=o[k]+d[k]*h.t;spot[a]=h.cell[a]+(hd>0?1:0)
    if(left>0&&w>>>OPEN&(1<<f)){const u=ALONG[f],v=UPWARD[f];texel(tileOf(w,f),min(1,max(0,spot[u]-(u?z:x))),min(1,max(0,spot[v]-(v===1?y:z))),kept)}
    if(sky.up&&sun>0){const n=NEXT[f],q=read(x+n[0],y+n[1],z+n[2]),known=q&ID?ASK:q>>>KNOWN&3;spot[a]+=hd*1e-3;if(known>LIT)sun=0;else if(known===ASK){if(left>0){const s=walk(spot,sky.sun,left,true,q||-1);left-=s.reads;sun*=s.id?0:s.out?1:.5}else sun*=.5}}else sun=0
    for(let k=0;k<3;k++)out[k]=glow[id+k]+colour[id+k]*(sky.sunColor[k]*sun+kept[k]);return out
  }
  // Rule: colour times the light that lands, and a mirror's share taken out of it first. What a surface reflects it cannot also soak up.
  // `gain` is the camera's. Without it, nobody's edge is touched.
  function light(p,n,v,m,{step=STEPS.wide,turn=0,gain=0}={}){
    p=good(p,3,'point');n=good(n,3,'normal');v=good(v,3,'view');if(!m)throw new TypeError('matter');const color=good(m.color,3,'color'),lean=good(m.bump??[0,0,0],3,'bump'),own=good(m.glow??[0,0,0],3,'glow'),part=x=>{if(!(x>=0&&x<=1))throw new RangeError('matter');return x},rough=part(m.rough),metal=part(m.metal),clear=part(m.clear)
    if(color.some(x=>x<0||x>1)||own.some(x=>x<0))throw new RangeError('matter');if(!Object.values(STEPS).includes(step))throw new RangeError('step');if(!(gain>=0&&gain<1e9))throw new RangeError('gain');if(!Number.isFinite(turn))throw new RangeError('turn')
    const unit=a=>{const l=hypot(a[0],a[1],a[2]);if(!(l>1e-6))throw new RangeError('direction');return [a[0]/l,a[1]/l,a[2]/l]};n=unit(n);v=unit(v);const b=unit([n[0]+lean[0],n[1]+lean[1],n[2]+lean[2]])
    most=left=step.most;const o=toBlocks(p),c=[floor(o[0]-n[0]*.01),floor(o[1]-n[1]*.01),floor(o[2]-n[2]*.01)],w=read(...c),E=[0,0,0],q=[0,0,0],B=[0,0,0];let word=w,known=ASK,edge=0
    if(w&ID){ // a wall: borrow from the sides that face the same way, the squarest first
      const mask=w>>>OPEN,g=[0,0,0];let all=0,main=-1,big=0;for(let a=0;a<3;a++){const f=a*2+(n[a]<0?1:0);g[a]=mask>>>f&1?n[a]*n[a]:0;if(g[a]>big){big=g[a];main=f}}
      const cut=step.faces===1?big:step.faces===2?big*.12:big*.02
      for(let a=0;a<3;a++)if(g[a]>0&&g[a]>=cut&&(step.faces>1||a===main>>1)){const f=a*2+(n[a]<0?1:0),i=ALONG[f],j=UPWARD[f];texel(tileOf(w,f),min(1,max(0,o[i]-c[i])),min(1,max(0,o[j]-c[j])),q);for(let k=0;k<3;k++)E[k]+=q[k]*g[a];all+=g[a]}
      if(all>0)for(let k=0;k<3;k++)E[k]/=all
      if(main>=0){const a=main>>1,sg=main&1?-1:1,flat=c[a]+(sg>0?1:0),N=NEXT[main],r=read(c[0]+N[0],c[1]+N[1],c[2]+N[2]);known=r&ID?ASK:r>>>KNOWN&3;if(abs(o[a]-flat)<.1){o[a]=flat+sg*1e-3;word=r||-1}} // carved deeper than that, the line starts where the surface is
    }else{ // someone in the open: the nearest place that knows its light
      known=w>>>KNOWN&3;let near=1e9,cube=null;for(const s of stands)if(s){const d=Math.pow((s.p[0]-p[0]),2)+Math.pow((s.p[1]-p[1]),2)+Math.pow((s.p[2]-p[2]),2);if(d<near){near=d;cube=s.cube}}
      for(let a=0;a<3;a++){const f=a*2+(n[a]<0?1:0),e=cube?cube[f]:plainSky[f];for(let k=0;k<3;k++)E[k]+=e[k]*n[a]*n[a]}if(!w)word=-1
      if(gain>0&&near<25){edge=step3(.25,.8,1+n[0]*v[0]+n[1]*v[1]+n[2]*v[2]);if(edge>0)meet(o,v,word,E,B)} // people are not in the grid, so the line goes on to what is behind them
    }
    const s=sky.sun,nl=n[0]*s[0]+n[1]*s[1]+n[2]*s[2]>0?max(0,b[0]*s[0]+b[1]*s[1]+b[2]*s[2]):0,shade=[1,1];if(folk.length)folkShade(p,n,shade);for(let k=0;k<3;k++)E[k]*=shade[1]
    const sun=sky.up&&nl>0&&shade[0]>0?sunSeen(o,word,known,step,turn)*shade[0]:0
    // The mirror's share grows as you look along the surface.
    const nv=min(1,max(0,-(b[0]*v[0]+b[1]*v[1]+b[2]*v[2]))),f5=Math.pow((1-nv),2)*Math.pow((1-nv),2)*(1-nv),coat=clear*(.05+.95*f5),keen=1-step3(.12,.55,rough),R=[E[0],E[1],E[2]],F=[0,0,0],out=[0,0,0]
    const plain=.04+max(0,.96-rough)*f5;for(let k=0;k<3;k++)F[k]=plain+(color[k]+max(0,1-rough-color[k])*f5-plain)*metal
    // Rule: a reflection fades in from the faintest one worth a line, so a wall never shows where the lines stop.
    const share=coat+max(F[0],F[1],F[2])*keen;if(share>step.dull&&left>0){
      const vb=v[0]*b[0]+v[1]*b[1]+v[2]*b[2],r=[v[0]-2*vb*b[0],v[1]-2*vb*b[1],v[2]-2*vb*b[2]],rn=r[0]*n[0]+r[1]*n[1]+r[2]*n[2];let d=r;if(rn<.02)d=unit([r[0]+n[0]*(.02-rn),r[1]+n[1]*(.02-rn),r[2]+n[2]*(.02-rn)]);meet(o,d,word,E,R);const there=min(1,share/step.dull-1);for(let k=0;k<3;k++)R[k]=E[k]+(R[k]-E[k])*there
    }
    let glint=0,gleam=0;if(sun>0){const h=unit([s[0]-v[0],s[1]-v[1],s[2]-v[2]+1e-5]),nh=max(0,b[0]*h[0]+b[1]*h[1]+b[2]*h[2]),lh=max(.05,s[0]*h[0]+s[1]*h[1]+s[2]*h[2]),spot=a=>{a=max(a*a,.0004)+disc*.5;const e=nh*nh*(a*a-1)+1;return min(24,a*a/(e*e)*.25/(lh*lh)*nl*sun)};glint=spot(rough);gleam=clear>0?spot(.02):0}
    for(let k=0;k<3;k++){const S=sky.sunColor[k]*sun*nl,body=(1-plain)*(1-metal)*color[k]*(S+E[k])+F[k]*(E[k]+(R[k]-E[k])*keen+sky.sunColor[k]*glint);out[k]=own[k]+(1-coat)*body+coat*(R[k]+sky.sunColor[k]*gleam)}
    // Rule: an edge that shows as light as what is behind it moves away from it, and only as far as it must.
    if(edge>0){const l=bright(out),a=tone(l*gain),b=tone(bright(B)*gain),go=aside(a,b),miss=edge*abs(go);if(miss>0){const up=go>0,want=untone(up?b+APART:b-APART)/gain,h=up?out.map((x,k)=>x+E[k]*.25+1e-5):out,s=want/max(1e-9,bright(h));for(let k=0;k<3;k++)out[k]+=(h[k]*s-out[k])*miss}}
    return out
  }
  // What a line from a place in the open meets, for a lens or for water.
  const mfO=[0,0,0],mfD=[0,0,0],mfSkyD=[0,0,0],mfRest=[0,0,0]
  function mirrorFast(px,py,pz,dx,dy,dz,stepMost,out){
    mfO[0]=px/bay+X/2;mfO[1]=py/bay;mfO[2]=pz/bay+Z/2;mfD[0]=dx;mfD[1]=dy;mfD[2]=dz
    mfSkyD[0]=dx;mfSkyD[1]=abs(dy);mfSkyD[2]=dz;most=left=stepMost
    return meet(mfO,mfD,0,skyAt(sky,mfSkyD,mfRest),out)
  }
  const insideFast=(px,py,pz)=>solid(floor(px/bay+X/2),floor(py/bay),floor(pz/bay+Z/2))
  function mirror(p,d,{step=STEPS.wide}={}){p=good(p,3,'point');d=good(d,3,'direction');most=left=step.most;return meet(toBlocks(p),d,0,skyAt(sky,[d[0],abs(d[1]),d[2]]),[0,0,0])}
  const gives=id=>[glow[id*3],glow[id*3+1],glow[id*3+2]]
  // Everything that took time to work out, to carry on with somewhere else.
  const keep=()=>{flush();return {X,Y,Z,words,tiles,held,times,home,spare,used,level,tc,round,sun:sky.sun}}
  const missed=()=>{const out=[];for(let i=0;i<N;i++)if(grid.cells[i]!==(words[i]&ID))out.push(i);return out} // blocks that changed while nobody told
  if(from&&!(sky.sun[0]*from.sun[0]+sky.sun[1]*from.sun[1]+sky.sun[2]*from.sun[2]>=1-margin*margin/2))throw new RangeError('sun: this light was kept for another hour')
  yield;aim(sky);if(!from)for(let i=0,n=0;i<N;i++)if(words[i]&ID||room(i)===1){if(n++%3000===0)yield;dress(i)}
  first=[];cells=null;yield* flushing() // After the first picture, Blood can replace the live grid view.
  return {X,Y,Z,bay,words,tiles,rows,look,walk,quick,inside:p=>{const c=toBlocks(p).map(floor);return solid(c[0],c[1],c[2])},insideFast,sunAt,glowAt,gives,light,mirror,mirrorFast,bodies,stand,touch,work,aim,keep,missed,get sky(){return sky},get used(){return used},get spent(){return most-left},
    // For the card: what changed since it last asked, and the few numbers it needs beside the two pictures.
    card:{size,changed,rows,disc,ver:()=>metaVer,paint:()=>{const p=new Uint32Array(128);for(let i=0;i<64;i++){p[i*2]=pack(colour[i*3],colour[i*3+1],colour[i*3+2]);p[i*2+1]=pack(glow[i*3],glow[i*3+1],glow[i*3+2])}return p},folk:()=>folk,stands:()=>stands,plain:plainSky,rim:()=>[rim([0,0,0],0,0),rim(sky.sun,1,0).map((v,k)=>v-sky.sun[k]),rim(sky.sun,0,1).map((v,k)=>v-sky.sun[k])],top:()=>top,main:()=>S.a}}
}
