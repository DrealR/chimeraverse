// Chai. The same addresses hold the masonry, its reflection and the water.
// A local eye already curves the world about itself. From space the radius
// here is positive and the pole below the city is the point of contact.
import {waterfront} from './facing/laws.mjs'
export const towns=Object.freeze(['breakwater','spark','lantern','bell'])
export function aPort(g){
 return g?.district===true&&g.quarters===1&&g.cell===8&&g.X===144&&g.Z===144&&
   g.pier?.length===20736&&g.docks?.length===20736&&g.cells?.length>=41472&&towns.includes(g.town)
}
const enabled=!/[?&]waterfront=0\b/.test(globalThis.location?.search??'')
export function coastRadius(g,r,inside){
 return enabled&&aPort(g)&&Number.isFinite(r)&&r>1024?(inside?-1:r):0
}
// Rational form keeps the tiny drop near the middle on a single precision GPU.
export function tideDrop(r,x,z){
 const d=x*x+z*z
 return r>0?d/(r+Math.sqrt(Math.max(0,r*r-d))):0
}
export function skylineCurve(usual,r,off){
 return r>0?{drop:(x,z)=>tideDrop(r,x-off[0],z-off[2])}:usual
}
export const shoreVS=`
uniform highp float uHarbor;
float coastDrop(vec2 address){
 if(uHarbor<=0.)return 0.;
 float d=dot(address,address);
 return d/(uHarbor+sqrt(max(0.,uHarbor*uHarbor-d)));
}
`
// quay = 1 on the island, 2 along a pier, 0 when either side changed.
// Inspect the clean pier as well as the current supports so a crater never
// sprouts a garden. Do not flatten the first and last column into neighbours.
const sides=[[0,1],[1,0],[0,-1],[-1,0]]
export function survey(g){
 if(!aPort(g))return []
 const list=[],{X,Z,cells,pier,docks,cell:c}=g
 for(let i=0;i<X*Z;i++){
   if(!pier[i]||!cells[i])continue
   const ix=i%X,iz=Math.floor(i/X)
   for(let side=0;side<4;side++){
     const [nx,nz]=sides[side],cx=ix+nx,cz=iz+nz
     if(cx<0||cz<0||cx>=X||cz>=Z)continue
     const j=cx+X*cz
     if(pier[j])continue
     const facts=+!!pier[i]+2*!!cells[i]+4*!pier[j]+8*!cells[j]
     const quay=waterfront(docks[i],facts)
     if(!quay)continue
     const x=(ix-X/2+.5+nx*.5)*c,z=(iz-Z/2+.5+nz*.5)*c
     const bare=!cells[i+X*Z],lane=cells[i]===13
     list.push({i,j,x,z,nx,nz,quay,bare,lane,side,seed:(i+1)*4+side})
   }
 }
 return list
}
// One fade per water pixel over the *living* edge. Each texel represents
// a two-metre square. An exact distance to the exposed segment is stored
// in eighths of a metre. No square in this map becomes a floor.
export const SIZE=576
// Bake the four possible eight-metre segments once. The centre of every
// segment falls exactly between texels, even at a corner. Separate ranges
// along and across preserve a sharp end to each pier.
function stencil(nx,nz){
 const w=16+2*Math.abs(nz),h=16+2*Math.abs(nx),map=new Uint8Array(w*h*4)
 let p=0
 for(let j=-h;j<h;j++)for(let i=-w;i<w;i++){
   const dx=2*i+1,dz=2*j+1,run=Math.max(0,Math.abs(dx*nz-dz*nx)-4),across=dx*nx+dz*nz
   map[p++]=across< -10?255:Math.min(255,Math.round(8*Math.sqrt(across*across+run*run)))
 }
 return {w,h,map}
}
const stamps=sides.map(s=>stencil(...s))
export function soundings(bays,old=null){
 let left=0,right=SIZE,top=0,bottom=SIZE
 if(old){
   // Only a new or missing edge moves the tide. A tree lost above an
   // intact quay does not move the foam. Repaint the affected rectangle
   // from every intersecting bank, so the second-closest edge wins too.
   const now=new Set(bays.map(b=>b.seed)),was=new Set(old.bays.map(b=>b.seed))
   left=top=SIZE;right=bottom=0
   function include(b){
     const i=(b.x+576)/2,j=(b.z+576)/2
     left=Math.min(left,i-18);right=Math.max(right,i+18)
     top=Math.min(top,j-18);bottom=Math.max(bottom,j+18)
   }
   for(const b of old.bays)if(!now.has(b.seed))include(b)
   for(const b of bays)if(!was.has(b.seed))include(b)
   if(left>=right)return old.depth
   left=Math.max(0,left);top=Math.max(0,top)
   right=Math.min(SIZE,right);bottom=Math.min(SIZE,bottom)
 }
 const field=old?old.depth.slice():new Uint8Array(SIZE*SIZE)
 for(let j=top;j<bottom;j++)field.fill(255,j*SIZE+left,j*SIZE+right)
 for(const b of bays){
   const {w,h,map}=stamps[b.side??sides.findIndex(([x,z])=>x===b.nx&&z===b.nz)]
   const x=(b.x+576)/2-w,y=(b.z+576)/2-h
   const a=Math.max(left,x),end=Math.min(right,x+2*w)
   if(a>=end)continue
   const stop=Math.min(bottom,y+2*h)
   for(let j=Math.max(top,y);j<stop;j++){
     let k=j*SIZE+a,l=(j-y)*2*w+(a-x)
     for(let i=a;i<end;i++,k++,l++)if(map[l]<field[k])field[k]=map[l]
   }
 }
 return field
}
// The mirror pass is deliberately off during a large fight. Bake the actual
// skyline at one texel per street cell. R is the highest surviving floor,
// G is the fraction of the sky obscured locally, in two soft footprints.
// 128 KiB on the card. The CPU keeps nine 64 KiB filter levels. The two metres of foam do not set the scale of the bay.
export const PORT=256
const edge=56
function top(g,k,ceil){
 const n=g.X*g.Z
 let y=ceil
 while(y&&!g.cells[k+(y-1)*n])y--
 return y
}
function blur(a,b,r,x0,y0,x1,y1){
 // A box filter reads r extra neighbours to either side. The output is
 // transposed. Keep its other rows, untouched by this edit, for later.
 const w=PORT
 for(let row=y0;row<y1;row++){
   const base=row*w
   let q=0
   for(let j=Math.max(0,x0-r);j<Math.min(w,x0+r);j++)q+=a[base+j]
   for(let i=x0;i<x1;i++){
     if(i+r<w)q+=a[base+i+r]
     if(i>x0&&i>r)q-=a[base+i-r-1]
     b[i*w+row]=Math.round(q/(2*r+1))
   }
 }
}
// Keep each pass so a single broken pile only widens its own shadow.
// The full rebuild and incremental path round after exactly the same pass.
function reach(p){
 let {left:x0,right:x1,top:y0,bottom:y1}=p
 const {bytes,levels}=p
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const k=y*PORT+x
   levels[0][k]=bytes[2*k]?255:0
 }
 for(let i=0;i<8;i++){
   const r=i<4?4:13
   x0=Math.max(0,x0-r);x1=Math.min(PORT,x1+r)
   blur(levels[i],levels[i+1],r,x0,y0,x1,y1)
   const lo=x0,hi=x1
   x0=y0;x1=y1;y0=lo;y1=hi
 }
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const k=y*PORT+x
   bytes[2*k+1]=Math.round(.57*levels[4][k]+.43*levels[8][k])
 }
 p.left=p.top=PORT;p.right=p.bottom=0
}
const address=(g,k)=>((k%g.X+edge)+(Math.floor(k/g.X)+edge)*PORT)*2
export function harborSky(g){
 const n=g.X*g.Z,ceil=Math.floor(g.cells.length/n),map=()=>new Uint8Array(PORT*PORT)
 if(ceil>255)throw RangeError('Street height does not fit the harbor map')
 const p={bytes:new Uint8Array(PORT*PORT*2),levels:Array.from({length:9},map),left:0,right:PORT,top:0,bottom:PORT,
         version:1,touched:false,area:false}
 for(let k=0;k<n;k++)if(g.pier[k]||g.cells[k])p.bytes[address(g,k)]=top(g,k,ceil)
 reach(p)
 return p
}
export function amendSky(p,g,i){
 const n=g.X*g.Z,k=i%n,y=Math.floor(i/n)+1
 if(i<0||i>=g.cells.length)return
 const j=address(g,k),was=p.bytes[j]
 if(y<was||(!g.pier[k]&&!g.cells[k]&&!was))return
 const h=g.cells[i]?y:y===was?top(g,k,was-1):was
 if(h===was)return
 p.bytes[j]=h;p.touched=true
 if(!h||!was){
   const x=(j/2)%PORT,y=Math.floor(j/(2*PORT))
   p.left=Math.min(p.left,x);p.right=Math.max(p.right,x+1)
   p.top=Math.min(p.top,y);p.bottom=Math.max(p.bottom,y+1)
   p.area=true
 }
}
export function finishSky(p){
 if(p.area)reach(p)
 if(p.touched)p.version++
 p.area=p.touched=false
 return p
}
// The interpolated sea never borrows a photograph or a second sky. The
// darkest narrow line is at the wall. A pale, broken line rides the waves
// just outside it and a much broader band varies with the reflecting sky.
export const tideFS=`
uniform highp sampler2D uTideMap;
uniform highp float uEstuary;
uniform highp sampler2D uRidge;
// A ray leaving the river meets real occupied columns in the city grid.
// It does not replace the full mirror when that pass is active. The largest
// steps are softly broken up by the wave slopes rather than made into bands.
float overWater(vec2 x,vec2 v,float up,float run,float spread){
 float h=textureLod(uRidge,(x+v*run)/2048.+.5,0.).r*2040.;
 return smoothstep(-spread,spread,h-up*run-2.6)*smoothstep(.5,6.,h);
}
vec3 river(vec3 base,vec2 pos,vec2 wave,float span,float tick,vec3 lit,vec3 ray,vec3 sun,float mirror){
 float extent=max(abs(pos.x),abs(pos.y));
 if(uEstuary<.5||extent>970.||span>25.)return base;
 float cover=textureLod(uRidge,pos/2048.+.5,0.).g;
 float day=smoothstep(.0,.32,dot(lit,vec3(.2126,.7152,.0722)));
 float rim=(1.-smoothstep(713.,970.,extent))*(1.-smoothstep(13.,25.,span));
 float shore=smoothstep(.003,.543,cover);
 vec2 drift=pos+wave*6.;
 float breakUp=sin(dot(drift,vec2(.21,.54))+.51*tick)*.52+sin(dot(drift,vec2(.091,-.31))-.67*tick)*.31;
 float len=max(.08,length(ray.xz)),glance=clamp(abs(ray.y)/len,.04,7.);
 vec2 dir=ray.xz/len;
 vec2 side=vec2(-dir.y,dir.x);
 vec2 wav=wave*.29+side*(breakUp*(.025+.029*glance));
 vec2 sight=dir+wav;
 float h=0.,shade=0.,reach=7.8;
 float nudge=1.+.125*breakUp;
 float vertical=max(.04,glance+.17*wave.x);
 if(mirror<.999){
   for(int i=0;i<10;i++){
     float stepTo=reach*nudge;
     float block=overWater(pos,sight,vertical,stepTo,2.+.13*reach);
     h=max(h,block*(1.-smoothstep(122.,492.,stepTo)));
     reach=reach*1.46+3.6;
   }
 }
 if(sun.y>.01&&cover>.002){
   float beam=max(.06,length(sun.xz)),pitch=sun.y/beam;
   vec2 axis=sun.xz/beam;
   reach=6.;
   for(int i=0;i<6;i++){
     shade=max(shade,overWater(pos,axis,pitch,reach,3.+.15*reach));
     reach=reach*1.71+5.;
   }
   shade*=day*smoothstep(.013,.161,cover);
 }
 vec3 deep=base*vec3(.27,.53,.58)+vec3(.003,.027,.03)*day;
 float penumbra=clamp(.84*shore+.22*shade,0.,1.);
 vec3 body=mix(base,deep,rim*penumbra);
 float reflected=h*(1.-mirror)*rim*(.43+.21*(1.-min(1.,glance))+.12*breakUp);
 vec3 dark=body*vec3(.18,.30,.36)+vec3(.036,.038,.031)*day;
 return mix(body,dark,reflected);
}
vec3 atTheBank(vec3 base,vec2 pos,vec2 wave,float span,float tick,vec3 lit){
 if(uEstuary<.5||max(abs(pos.x),abs(pos.y))>568.||span>34.)return base;
 float dist=textureLod(uTideMap,pos/1152.+.5,0.).r*31.875;
 if(dist>31.)return base;
 float light=smoothstep(.0,.30,dot(lit,vec3(.2126,.7152,.0722)));
 vec2 drift=pos+wave*2.8;
 float curl=sin(dot(drift,vec2(.56,.38))+.92*tick)*.37+sin(dot(drift,vec2(-.15,.23))-.71*tick)*.29;
 float width=clamp(span,.12,8.);
 float stain=(1.-smoothstep(2.,30.,dist+2.*curl))*(1.-smoothstep(9.,34.,span));
 float fringe=(1.-smoothstep(.2,1.58+width,abs(dist-2.28+curl)))/(1.+.44*width);
 vec3 shallow=base*vec3(.62,1.01,.89)+vec3(.018,.068,.047)*light;
 vec3 water=mix(base,shallow,stain*(.80+.16*curl));
 water*=1.-.31*(1.-smoothstep(1.,4.6+width,dist))*(1.-smoothstep(3.,11.,span));
 vec3 foam=vec3(.32,.58,.56)*(.12+.78*light);
 return mix(water,foam,fringe*(.24+.38*smoothstep(-.38,.38,curl))*(1.-smoothstep(3.,13.,span)));
}
`
export const quayFS=`
// The open sky pass includes cloud scatter. Finish the water here, on its
// own side of the depth test, so reflected towers survive that scatter. In
// the air, match the local curvature used by the kerb and the street faces.
uniform vec3 uQuayEye,uQuayF,uQuayR,uQuayU,uSun,uSunCol;
uniform float uQuayRadius,uQuayTick,uQuayPix,uQuayMirror;
vec3 harborWater(vec3 source,float depth,vec2 v){
 if(uEstuary<.5||depth<1./7100.||uQuayEye.y<.01)return source;
 vec3 d=uQuayF+v.x*uQuayR+v.y*uQuayU;
 float t=1./depth;
 float inside=step(uQuayRadius,0.);
 if(inside>.5){
   float a=dot(d.xz,d.xz)/-uQuayRadius;
   float det=d.y*d.y-2.*a*uQuayEye.y;
   if(d.y>=-.0001||det<=0.)return source;
   t=2.*uQuayEye.y/(-d.y+sqrt(det));
 }
 vec3 p=uQuayEye+d*t;
 float dist=length(p.xz);
 if(dist>1560.||(inside<.5&&abs(p.y)>371.))return source;
 vec3 ray=normalize(d);
 float span=t*uQuayPix/max(.32,sqrt(abs(ray.y)));
 if(span>=27.)return source;
 float tFar=1.-smoothstep(2600.,4750.,t);
 float amount=mix(1.,smoothstep(155.,510.,t),inside)*(1.-smoothstep(13.,27.,span))*tFar;
 if(amount<.001)return source;
 float tick=uQuayTick;
 // The broad troughs are metres apart. Suppress their finer detail as
 // soon as one water pixel spans a crest and a trough together.
 float swell=sin(dot(p.xz,vec2(.056,.087))-.61*tick);
 float longWave=sin(dot(p.xz,vec2(-.123,.023))+.73*tick+.77*swell);
 vec2 wave=vec2(sin(dot(p.xz,vec2(.164,.377))+.63*tick+longWave),cos(dot(p.xz,vec2(-.236,.105))-.78*tick+swell))*.058;
 float sharp=1.-smoothstep(2.1,11.3,span);
 wave=wave*sharp+vec2(swell,longWave)*.024;
 float run=dot(p.xz,vec2(.232,.912))+.79*swell+2.*longWave+.91*tick;
 float chop=(sin(run)+.55*sin(2.7*run+longWave+tick))*(1.-smoothstep(1.,5.2,span));
 float bed=(1.-smoothstep(536.,1535.,dist));
 vec3 bay=source*vec3(.53,.76,.80)+.039*vec3(.08,.51,.54)*clamp(uSunCol,vec3(0.),vec3(1.));
 bay*=1.+.017*longWave+.008*swell+.041*chop;
 vec3 body=mix(source,bay,bed*.74);
 vec3 sea=river(body,p.xz,wave,span,tick,uSunCol,ray,uSun,uQuayMirror);
 sea=atTheBank(sea,p.xz,wave,span,tick,uSunCol);
 return mix(source,sea,amount);
}
`
