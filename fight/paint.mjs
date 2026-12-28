// Paint: broken edges, strokes, slipped inks, and detail that thins with distance.
// WebGL2 shader pieces and the small pictures they read. No libraries.
//
// Rule: a mark belongs to a place on a surface, so the camera can move and the mark cannot.
// Mass: the hairs of every brush and the chips along every edge, painted once
// into a small picture, so a phone reads the whole of it in one look.
//
// We learned the craft by looking at painted pictures that move, and drew our own marks.
import {dice} from './build.mjs'
import {wall} from './join-field/wall.mjs'
const {floor,ceil,round,abs,min,max,sqrt}=Math // no sin, cos or pow: chips disagree on those, and the paint must be the same bytes everywhere
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,wrap=(x,n)=>((x%n)+n)%n
export const TILE=24 // metres of wall one sheet covers before it comes round again
export const properties=Object.freeze(['colour','shine','rough'])

// ------------------------------------------------------------- the strokes
// Rule: a brush follows the wall's own slow drift, wide strokes go down first, and narrow ones gather
// round the wide ones, so some of a wall is busy and some of it is left to rest. Broad strokes shift
// warm and cool, small ones light and dark: a dark patch the size of a fighter would hide the fighter.
// A stroke's lean is the tangent of half its angle: 0 lies along the wall, 1 stands upright.
const brushes=[{n:150,width:[1.1,1.9],long:[1.7,2.6],light:.1,heat:1},{n:520,width:[.42,.8],long:[1.8,3],light:.92,heat:.7},{n:1100,width:[.13,.28],long:[2.6,4.6],light:1,heat:.5}] // metres, and length as a multiple of width
const LAND=6,smooth=t=>t*t*(3-2*t)
export function scatter(seed=12){
  const r=dice(seed),s=[],land=Array.from({length:LAND*LAND},()=>-.2+.75*r()),at=(i,j)=>land[wrap(i,LAND)+wrap(j,LAND)*LAND]
  const drift=(x,y)=>{const u=x*LAND/TILE,v=y*LAND/TILE,i=floor(u),j=floor(v),a=smooth(u-i),b=smooth(v-j);return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b}
  let wide=[],touch=0,heat=1
  for(const b of brushes){const from=s.length;for(let k=0;k<b.n;k++){
    const near=k&1?s[s.length-1]:wide.length?wide[floor(r()*wide.length)]:null,far=near?near.length*(k&1?.5:.75):0 // a light touch, then a dark one beside it: they buzz up close and cancel from afar
    const x=wrap(near?near.x+(r()+r()-1)*far:r()*TILE,TILE),y=wrap(near?near.y+(r()+r()-1)*far:r()*TILE,TILE)
    const width=b.width[0]+(b.width[1]-b.width[0])*r(),length=width*(b.long[0]+(b.long[1]-b.long[0])*r()),t=k&1?touch:touch=r(),side=k&1?1:-1 // as many up as down, so a wall keeps its own colour
    s.push(Object.freeze({i:s.length,x,y,width,length,lean:drift(x,y)+(r()-.5)*.34,property:t<.6?'colour':t<.8?'shine':'rough',value:side*(.35+.65*r())*(t<.6?b.light:.5+.5*b.light),warm:(heat=k&1?-heat:r()<.5?1:-1)*(.35+.65*r())*b.heat,hair:floor(r()*4294967296)}))
  }wide=s.slice(from)}
  return Object.freeze(s)
}
// An artist's hand on the scatter: the same list with one stroke changed.
export const nudge=(strokes,i,change)=>Object.freeze(strokes.map(q=>q.i===i?Object.freeze({...q,...change,i}):q))
// Rule: a stroke thinner than two and a half pixels is not painted. Going away only ever takes strokes away.
export const LEAST=2.5,alive=(stroke,metres)=>stroke.width>=LEAST*metres

// ------------------------------------------------------------- the sheet
// Mass: twelve hairs to a brush. Each lifts off where it likes, so a stroke ends ragged, and runs dry on the way.
const toBytes=f=>{const b=new Uint8Array(f.length);for(let i=0;i<f.length;i++)b[i]=128+round(clamp(f[i],-1,1)*127);return b} // 128 is no change
const HAIRS=12,own={colour:0,shine:1,rough:2}
function lay(f,n,q){
  const m=TILE/n,e=1+q.lean*q.lean,c=(1-q.lean*q.lean)/e,s=2*q.lean/e,L=q.length,hl=L/2,hw=q.width/2,r=dice(q.hair),lift=new Float64Array(HAIRS),dry=new Float64Array(HAIRS),load=new Float64Array(HAIRS)
  let l0=0,d0=0,p0=0;for(let i=0;i<HAIRS;i++){l0+=lift[i]=r()*.22;d0+=dry[i]=r()*.5;p0+=load[i]=.5+.5*r()}l0/=HAIRS;d0/=HAIRS;p0/=HAIRS
  const fine=clamp(q.width/HAIRS/m-.4),ex=abs(c)*hl+abs(s)*hw+m,ey=abs(s)*hl+abs(c)*hw+m,k=own[q.property],colour=k===0,value=q.value,warm=q.warm
  for(let j=floor((q.y-ey)/m),j1=ceil((q.y+ey)/m);j<=j1;j++){
    const dy=(j+.5)*m-q.y,row=wrap(j,n)*n
    let i0=floor((q.x-ex)/m),i1=ceil((q.x+ex)/m) // only the part of this row the brush can touch
    if(s>.05){i0=max(i0,floor((q.x+(dy*c-hw-m)/s)/m)-1);i1=min(i1,ceil((q.x+(dy*c+hw+m)/s)/m)+1)}
    for(let i=i0;i<=i1;i++){
      const dx=(i+.5)*m-q.x,u=dx*c+dy*s,v=dy*c-dx*s;if(u>hl+m||u<-hl-m)continue
      const tip=u*u/hl/hl,side=clamp((hw*(1-.5*min(1,tip*tip))-abs(v))/m+.5);if(side<=0)continue
      const h=clamp((v/hw*.5+.5)*HAIRS-.5,0,HAIRS-1),a=floor(h),b=min(HAIRS-1,a+1),w=h-a
      const start=l0+(lift[a]+(lift[b]-lift[a])*w-l0)*fine,end=d0+(dry[a]+(dry[b]-dry[a])*w-d0)*fine,ink=p0+(load[a]+(load[b]-load[a])*w-p0)*fine
      const cover=side*clamp((u+hl-start*L*.5)/m+.5)*clamp((hl-end*L*.5-u)/m+.5)*ink*(1-.35*clamp(u/L+.5));if(cover<=0)continue
      const o=(wrap(i,n)+row)*4;f[o+k]+=(value-f[o+k])*cover;if(colour)f[o+3]+=(warm-f[o+3])*cover
    }
  }
}
// Rule: every smaller copy is painted again by hand with the strokes that can still be seen, not shrunk by a machine.
export function sheet(strokes,{size=1024}={}){
  const levels=[];for(let n=size;n>=1;n>>=1){const f=new Float32Array(n*n*4);for(const q of strokes)if(alive(q,TILE/n))lay(f,n,q)
    levels.push({n,data:toBytes(f)})}
  return {size,levels}
}

// ------------------------------------------------------------- broken edges
// Rule: every corner of a building has one line, shared by its two walls. The line wanders off the true edge by at most REACH.
// Seen from both sides it decides where one wall's light stops and the other's starts. Seen from one side it is the outline.
export const REACH=.2 // metres, a tenth of a block
export const RIM=Object.freeze({w:512,h:32}) // 24 m along, and 32 different edges
// Mass: chips laid along an edge like the ends of brush strokes, long ones first. Some of it is left straight.
export function chips(seed=21){
  const r=dice(seed),s=[]
  for(const [n,lo,hi,push] of [[8,.9,1.9,.3],[16,.35,.9,.75],[22,.12,.34,1]])for(let row=0;row<RIM.h;row++)for(let k=0;k<n;k++)s.push(Object.freeze({i:s.length,row,at:r()*TILE,length:lo+(hi-lo)*r(),push:((k+row)&1?1:-1)*(.3+.7*r())*push,slope:(r()-.5)*.7}))
  return Object.freeze(s)
}
// One byte a sample: 128 is the true edge, 1 and 255 are REACH in and out.
export function rim(list){
  const {w,h}=RIM,m=TILE/w,f=new Float32Array(w*h)
  for(const q of list)for(let i=floor((q.at-q.length/2)/m);i<=ceil((q.at+q.length/2)/m);i++){const u=(i+.5)*m-q.at,on=clamp((q.length/2-abs(u))/m+.5);if(on>0){const o=wrap(i,w)+q.row*w;f[o]+=(q.push*(1+q.slope*u/q.length*2)-f[o])*on}}
  return {w,h,data:toBytes(f)}
}
// A face looks along f (+x,-x,+y,-y,+z,-z). Its sides are 0 -U, 1 +U, 2 -V, 3 +V, with U and V as light.mjs has them.
const axes=[[2,1],[0,2],[0,1]],ahead=f=>f&1?-1:1
// Rule: an edge is open where the wall stops and nothing stands in front of the place where it stops. Bits 0 to 3, one a side.
// Rule: an open edge that runs into something, a post into its floor, stops there. Bits 4 to 11: each side's low end, then its high end.
const steps=[] // for each face and side: e steps past the side, n steps out of the wall, r runs along the edge
for(let f=0;f<6;f++)for(let side=0;side<4;side++){const na=f>>1,ea=axes[na][side>>1],v=(k,s)=>[0,0,0].map((_,i)=>i===k?s:0);steps.push([...v(ea,side&1?1:-1),...v(na,ahead(f)),...v(3-na-ea,1)])}
export function openEdges(at,x,y,z,f){ // called for every wall that is rebuilt, so it makes nothing
  let bits=0
  for(let side=0;side<4;side++){const s=steps[f*4+side],X=x+s[0],Y=y+s[1],Z=z+s[2];if(at(X,Y,Z))continue;const nx=s[3],ny=s[4],nz=s[5];if(at(X+nx,Y+ny,Z+nz))continue
    bits|=1<<side
    for(let end=0;end<2;end++){const o=end*2-1,a=s[6]*o,b=s[7]*o,c=s[8]*o;if(at(x+a,y+b,z+c)&&(at(X+a,Y+b,Z+c)||at(x+nx+a,y+ny+b,z+nz+c)||at(X+nx+a,Y+ny+b,Z+nz+c)))bits|=1<<4+side*2+end}}
  return bits
}
// How far this face reaches past its true edge, in metres, `along` metres up or along that edge. Negative: its neighbour reaches over it.
// Rule: over its last metre an edge comes true before it stops (1 its low end, 2 its high end), so no bite opens into the block it stands on.
export function lineAt(rim,cell,f,side,along,stops=0){
  const na=f>>1,ea=axes[na][side>>1],kn=cell[na]+(f&1?0:1),ke=cell[ea]+(side&1),row=(na<ea?kn*7+ke*13:ke*7+kn*13)+(3-na-ea)*5&31
  const u=along/TILE*rim.w-.5,i=floor(u),t=u-i,v=k=>(rim.data[wrap(k,rim.w)+row*rim.w]-128)/127,q=along-floor(along/2)*2,foot=min(stops&1?min(1,q):1,stops&2?min(1,2-q):1)
  return (v(i)+(v(i+1)-v(i))*t)*REACH*(na<ea?1:-1)*foot
}
// Rule: head on to a corner both walls meet at the true edge, and the break eases in as the corner turns.
export const turnShare=turn=>smooth(clamp(abs(turn)/.15))
// Rule: a break under a pixel and a half is not drawn. `metres` is the size of one pixel out there.
export const edgeShare=metres=>1-smooth(clamp((metres*1.5/REACH-.25)/.75))

// ------------------------------------------------------------- where a mark lives
// Rule: paint is found from the place on the wall alone. Nothing here knows where the camera is.
const share=x=>x-floor(x)
export function chart(p,f){ // p in metres inside the city, f as above. Every plane of wall gets its own part of the sheet.
  const [u,v]=axes[f>>1],plane=round(p[f>>1]/2);return [p[u]+share(plane*.37+f*.21)*TILE,p[v]+share(plane*.61+f*.43)*TILE]
}
// What the graphics card does with the sheet: between four dots, and between two copies. Returns colour, shine, rough, warmth from -1 to 1.
export function readSheet(sheet,[x,y],metres){
  let k=0,m=TILE/sheet.size;while(m*2<=metres&&k<sheet.levels.length-1){m*=2;k++}
  const mix=clamp(metres/m-1),one=l=>{const u=x/TILE*l.n-.5,v=y/TILE*l.n-.5,i=floor(u),j=floor(v),a=u-i,b=v-j,d=(i,j,c)=>(l.data[(wrap(i,l.n)+wrap(j,l.n)*l.n)*4+c]-128)/127;return [0,1,2,3].map(c=>(d(i,j,c)*(1-a)+d(i+1,j,c)*a)*(1-b)+(d(i,j+1,c)*(1-a)+d(i+1,j+1,c)*a)*b)}
  const a=one(sheet.levels[k]),b=one(sheet.levels[min(k+1,sheet.levels.length-1)]);return a.map((v,c)=>v+(b[c]-v)*mix)
}

// ------------------------------------------------------------- depth
// Rule: a lens blurs what stands before or behind its subject by how much nearness it lost. Here the inks slip by that much instead.
export const SLIP=.005,LENS=.17 // the most it slips, in picture heights, and how wide the lens is, in metres
export function focus(distances){ // the pair's distances, in metres: they and what stands between them stay true
  const d=distances.filter(v=>Number.isFinite(v)&&v>0);return d.length?[1/(min(...d)*.8),1/(max(...d)*1.25)]:[1e9,0]
}
export const slipAt=(distance,[most,least])=>{const n=1/distance;return min(SLIP,max(0,least-n,n-most)*LENS)}
// The picture is already read nine times along the way it moves. Three looks each now carry one ink, so a slip costs no new look.
export const inks=(i,slipped)=>[0,1,2].map(c=>1+((i%3===c?3:0)-1)*slipped)
// Rule: pattern goes when a pixel is wider than it. `metres` is the size of one pixel out there: 5 cm all there, 16 cm none.
export const keepAt=metres=>1-smooth(clamp((metres-.05)/.11))

// ------------------------------------------------------------- the dials
const usual={stroke:.6,shine:.6,rough:.6,warm:.6,edge:1,thin:.8,slip:.8}
export function dial(want={}){
  if(want===null||typeof want!=='object'||Array.isArray(want))throw new RangeError('paint dials are a plain object')
  const d={...usual};for(const k of Object.keys(want)){const v=want[k];if(!Object.hasOwn(usual,k)||typeof v!=='number'||!(v>=0&&v<=1))throw new RangeError(`paint dial ${k} takes a number from 0 to 1`);d[k]=v}
  return Object.freeze(d)
}
// A world's own hand says how rough its edges are, how much tooth its ground has, how it shines and how far its inks slip.
export const dialOf=hand=>dial({stroke:clamp(.25+.75*hand.grain),shine:clamp(.2+.8*hand.shine),rough:clamp(.2+.8*hand.shine),warm:clamp(.25+.5*hand.grain),edge:clamp(hand.rough),slip:clamp(hand.slip)})

// ------------------------------------------------------------- the shader pieces
const n_=x=>Number.isInteger(x)?x+'.':String(x),lost=(where,line)=>{throw new Error(`Paint cannot find its place in ${where}: ${line}`)}
const swap=(text,where,from,to)=>{const i=text.indexOf(from);if(i<0||text.indexOf(from,i+1)>=0)lost(where,from);return text.slice(0,i)+to+text.slice(i+from.length)}
const share_=`float pTurn(float t){return smoothstep(0.,.15,abs(t));}
float pEdge(float m){return 1.-smoothstep(.25,1.,m*${n_(1.5/REACH)});}
`
export function weave(source,{strokes=false,edges=false,thin=false,slip=false}={}){
  let {faceVS,cubeVS,cellFS,lastFS}=source;const face=(a,b)=>faceVS=swap(faceVS,'faceVS',a,b),cube=(a,b)=>cubeVS=swap(cubeVS,'cubeVS',a,b),cell=(a,b)=>cellFS=swap(cellFS,'cellFS',a,b),last=(a,b)=>lastFS=swap(lastFS,'lastFS',a,b)
  if(strokes||edges){ // which block, which face, which of its sides are open: four bits nothing used before
    face('void main(){',`flat out uvec2 vPk;uniform vec3 uPlain;${edges?share_:''}void main(){vPk=a;`);cube('void main(){','flat out uvec2 vPk;void main(){vPk=uvec2(1u<<31,0u);')
  }
  if(edges){ // the card draws the wall a little wider where its line may hang over the edge
    face('vL=(p-vec3(72.,0.,72.))*max(2.,uDistrictCell)',`
 if(uPlain.x>0.&&uFlip==0.&&(a.x>>27&15u)>0u){vec3 e=(p-vec3(72.,0.,72.))*max(2.,uDistrictCell)+uOff;float far=length(e);if(pEdge(far*uPlain.z)>0.){
  for(int i=0;i<2;i++){float w=i==0?q.x:q.y,o=w>.5?1.:-1.,k=(a.x>>(27+i*2+(w>.5?1:0))&1u)>0u&&dot(e,i==0?U:V)*o>0.?${n_(REACH/2)}:.001; // the other sides lap over by 2 mm, so no crack opens beside a wider card
   p+=(i==0?U:V)*o*k;if(i==0)q.x+=o*k;else q.y+=o*k/(c.y==0.&&f!=2u?2.6:1.);}}} // blocks at the waterline are drawn 1.6 deeper
 vL=(p-vec3(72.,0.,72.))*max(2.,uDistrictCell)`)
  }
  if(strokes||edges||thin){
    cell('void main(){',`${strokes||edges?'flat in uvec2 vPk;':''}uniform vec3 uPlain;${strokes?'uniform sampler2D uSheet;uniform vec4 uBrush;':''}${edges?'uniform sampler2D uRim;'+share_:''}
void main(){`)
    cell('// corners: dark where blocks meet',`// paint
 float pM=length(vP)*uPlain.z,pB=0.,pC=1.,pO=0.;vec3 pN=vNo,pL=N; // pL: the way the wall faces the light. What it mirrors keeps N
${thin?` al=mix(A.rgb*1.01,al,1.-uPlain.y*smoothstep(.05,.16,pM));
`:''}${strokes?` if(uFlip==0.&&uBrush.x+uBrush.y+uBrush.z>0.){float f=dot(max(vNo,0.),vec3(0.,2.,4.))+dot(max(-vNo,0.),vec3(1.,3.,5.)),k=floor(dot(vL,abs(vNo))*.5+.5);
  vec2 s=(vPk.x>>31)>0u?vUv*1.3+fract(vec2(vHash*7.3+f*.31,vHash*3.7+f*.17))*${n_(TILE)}:(abs(vNo.x)>.5?vL.zy:abs(vNo.y)>.5?vL.xz:vL.xy)+fract(vec2(k*.37+f*.21,k*.61+f*.43))*${n_(TILE)};
  vec4 b=(texture(uSheet,s/${n_(TILE)})*255.-128.)/127.;
  pO=min(1.,uBrush.x*1.6)*smoothstep(.12,.42,max(abs(b.r),abs(b.a)));al=mix(al,A.rgb*1.01,pO); // thick paint covers the bricks, thin paint lets them through
  al*=max(0.,1.+uBrush.x*.85*b.r)*(1.+uBrush.w*b.a*vec3(.3,.02,-.32));em*=1.+uBrush.x*.5*b.r; // colour: how light, and how warm
  gloss=clamp(gloss+uBrush.y*b.g*(.16+.34*gloss),0.,1.);pB=uBrush.z*b.b;} // shine, and how tight the shine is
`:''}${edges?` if(uFlip==0.&&uPlain.x>0.&&(vPk.x>>27&15u)>0u){vec3 w=max(fwidth(vL),vec3(1e-5));int na=int(vPk.x>>25&3u);ivec3 at=ivec3(vPk.x&255u,vPk.x>>8&255u,vPk.x>>16&255u);vec3 in_=vL/max(2.,uDistrictCell)+vec3(72.,0.,72.)-vec3(at);
  for(int i=0;i<2;i++){int ea=na==0?(i==0?2:1):na==1?(i==0?0:2):i,run=3-na-ea,s=in_[ea]>.5?1:0;if((vPk.x>>(27+i*2+s)&1u)==0u)continue;float d=(s==1?1.-in_[ea]:in_[ea])*2.;if(d>${n_(REACH+.05)})continue; // in metres of wall, never of vUv, which stretches at the waterline
   vec3 e=vec3(ea==0,ea==1,ea==2)*(s==1?1.:-1.);float turn=dot(V,e),amount=pTurn(turn)*pEdge(pM)*uPlain.x;if(amount<=0.)continue;
   int kn=at[na]+int((vPk.x>>24&1u)==0u),ke=at[ea]+s,row=((na<ea?kn*7+ke*13:ke*7+kn*13)+run*5)&31;
   float line=(textureLod(uRim,vec2(vL[run]/${n_(TILE)},(float(row)+.5)/${n_(RIM.h)}),0.).r*255.-128.)/127.*${n_(REACH)}*(na<ea?1.:-1.)*amount,p=w[ea],z=clamp(in_[run],0.,1.)*2.;uint stop=vPk.y>>(24+(i*2+s)*2)&3u;if((stop&1u)>0u)line*=min(1.,z);if((stop&2u)>0u)line*=min(1.,2.-z);
   if(turn>0.)pC=min(pC,clamp((d+line)/p+.5,0.,1.)); // the outline
   else{float t=clamp((-line-d)/p+.5,0.,1.)*step(line,0.);pL=normalize(mix(pL,e,t));pN=normalize(mix(pN,e,t));} // where one wall's light stops
  }if(pC<=.02)discard;}
`:''} // corners: dark where blocks meet`)
    if(strokes)cell('bev=smoothstep(.465,.5,e)*near;','bev=smoothstep(.465,.5,e)*near*(1.-pO);')
    cell('M.clear=0.;','M.rough=clamp(M.rough*exp2(.5*pB),.03,1.);M.clear=0.;') // a shine spread four times as wide is a wall about 1.4 times as rough
    if(edges){cell('vec2 q=u;float ao','vec2 q=clamp(u,0.,1.);float ao');cell('M.bump=N-normalize(vNo);','M.bump=pL-pN;');cell('c=light(vL,normalize(vNo),V,M);','c=light(vL,normalize(pN),V,M);');cell('(max(dot(N,l),0.)*al','(max(dot(pL,l),0.)*al');cell('oC=vec4(c,uFlip>0.?1.:vGlow.a>.1?0.:1.)','oC=vec4(c,uFlip>0.?1.:vGlow.a>.1?0.:pC)')}
  }
  if(slip){
    last('void main(){','uniform vec4 uInk;\nvoid main(){')
    last('for(int i=0;i<9;i++){float k=(float(i)+jit)/9.-.5;vec4 s=texture(uTex,clamp(uv+vel*k,.001,.999)*uScale);float a=i==4?1.:mix(.15,1.,s.a);c+=daylightReal(s.rgb,40.)*a;w+=a;}c/=w;',
`float pI=1./max(far,uN),pS=min(${n_(SLIP)},max(0.,max(uInk.y-pI,pI-uInk.x))*${n_(LENS)})*uInk.z*(1.-smoothstep(.002,.02,L)),pK=clamp(pS*uRes.y,0.,1.);vec3 pW=vec3(0.);
 for(int i=0;i<9;i++){float k=(float(i)+jit)/9.-.5;int p=i%3;vec2 o=p==0?vec2(-.86,.5):p==2?vec2(.94,.34):vec2(0.);vec4 s=texture(uTex,clamp(uv+vel*k+o*pS/vec2(asp,1.),.001,.999)*uScale);vec3 a=(i==4?1.:mix(.15,1.,s.a))*(1.+(vec3(p==0,p==1,p==2)*3.-1.)*pK);c+=daylightReal(s.rgb,40.)*a;pW+=a;}c/=pW;`)
  }
  return {faceVS,cubeVS,cellFS,lastFS}
}

// ------------------------------------------------------------- what it costs, and the switch
const bytes=(size,edges)=>{let b=edges?RIM.w*RIM.h:0;for(let n=size;n>=1;n>>=1)b+=n*n*4;return b}
const tier=(says,size,pieces)=>Object.freeze({says,size,pieces:Object.freeze(pieces),cost:Object.freeze({bytes:bytes(size,pieces.edges),reads:pieces.strokes?1:0,edgeReads:pieces.edges?2:0,lastReads:0})})
export const tiers=Object.freeze({
  full:tier('strokes, broken edges, thinning and slipped inks',1024,{strokes:true,edges:true,thin:true,slip:true}),
  phone:tier('the same without broken edges, on a sheet half as wide',512,{strokes:true,thin:true,slip:true}),
  thin:tier('no pictures at all: thinning and slipped inks only',0,{thin:true,slip:true}),
  off:tier('today’s shaders, letter for letter',0,{})
})
// Puts the pieces on a graphics card. `gl` is a WebGL2 context. A piece that is off costs nothing: no picture, no line of shader.
export function makePaint(gl,{tier='full',seed=12,dials={}}={}){
  if(!Object.hasOwn(tiers,tier))throw new RangeError(`no paint tier ${tier}`)
  const t=tiers[tier],{pieces}=t;let d=dial(dials),uSheet=null,uRim=null
  const picture=(wrapT,min_)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,min_],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,wrapT]])gl.texParameteri(gl.TEXTURE_2D,k,v);return x}
  if(pieces.strokes){uSheet=picture(gl.REPEAT,gl.LINEAR_MIPMAP_LINEAR);wall(gl,uSheet,seed,t.size,()=>sheet(scatter(seed),{size:t.size}),p=>p.levels.forEach((l,k)=>gl.texImage2D(gl.TEXTURE_2D,k,gl.RGBA8,l.n,l.n,0,gl.RGBA,gl.UNSIGNED_BYTE,l.data)));const e=gl.getExtension('EXT_texture_filter_anisotropic');if(e)gl.texParameteri(gl.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,4)}
  if(pieces.edges){uRim=picture(gl.CLAMP_TO_EDGE,gl.LINEAR);const r=rim(chips(seed+9));gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,r.w,r.h,0,gl.RED,gl.UNSIGNED_BYTE,r.data)}
  return {
    tier,pieces,cost:t.cost,weave:source=>weave(source,pieces),
    get dials(){return d},set(want){d=dial({...d,...want})}, // turn it down, or to nothing, while the game runs
    cell:pixel=>({...(uSheet?{uSheet}:{}),...(uRim?{uRim}:{}),uBrush:[d.stroke,d.shine,d.rough,d.warm],uPlain:[pieces.edges?d.edge:0,d.thin,pixel]}), // pixel: the width of one pixel a metre away
    ink:distances=>{const [a,b]=focus(distances);return {uInk:[a,b,d.slip,0]}},
    outline(on){if(pieces.edges&&d.edge>0)gl[on?'enable':'disable'](gl.SAMPLE_ALPHA_TO_COVERAGE)}, // round the walls only: elsewhere alpha means something else
    free(){for(const x of [uSheet,uRim])if(x)gl.deleteTexture(x);uSheet=uRim=null}
  }
}
