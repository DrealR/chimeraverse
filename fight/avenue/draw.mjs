// Smooth WebGL2 renderer for Spark City's avenue: flush stacked shop signs
// with aspect-matched horizontal marquees & vertical stacked-letter blades,
// mounting brackets, striped shopfront awnings, ground-floor shop doorways
// & lit display windows, sculpted octagonal quay street lanterns, crosswalk
// markings, turned bronze bollards, harbour beacons, coloured instanced
// canal skiffs (with sloped prow & foam wakes) & beveled octagonal sky-trams,
// and real 3D room interiors (ground-floor shops + varied upper workshops,
// parlours & libraries, stairwell openings, dual-rail stairs, 3-sided bronze
// stairwell guard rails, furniture, lamps) revealed when a wall breaks.
//
// Rule: zero cell fallback, zero downloads, zero per-frame allocations.
//       Intact towers pay 0 interior draw calls; a breach reveals its rooms at once.
//       Shares worldBend curvature (layers.gate.mjs), local fight lamps (uLamp/uLampC),
//       rain wetness (uRain), and atmospheric distance haze with the rest of the city.
import {FIELD,NOBODY} from '../gaze/law.mjs'
import {AXIS,RIGHT,fillTrafficInstances,brokenTowers,signIntact,awningIntact,doorwayIntact} from './law.mjs'
const {abs,cos,sin,hypot,min,max,floor,PI}=Math

const HEAD='#version 300 es\nprecision highp float;\n'

export const SOLID_VS=HEAD+`
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNorm;
layout(location=2) in vec4 aCol;
layout(location=3) in vec4 aIPos; // xyz world pos, w scale
layout(location=4) in vec4 aIDir; // xy forward (fx,fz), z fade, w glowMul
layout(location=5) in vec4 aICol; // rgb per-vehicle hull/body livery tint, a tintMix
uniform mat4 uVP;
uniform vec3 uOff;
uniform float uFlip,uSea,uInst;
out vec3 vNorm,vCol,vWorldPos,vEye;
out float vGlow,vFade;
void main(){
  vec3 p=aPos,n=aNorm,col=aCol.rgb;
  float fade=1.,gm=1.,glow=aCol.a;
  if(uInst>.5){
    vec2 f=aIDir.xy;
    float l=max(length(f),1e-5);f/=l;
    // Right-handed basis [r, up, f] with det = +1: r = cross(up, f) = (f.y, 0, -f.x)
    vec2 r=vec2(f.y,-f.x);
    p=aIPos.xyz+vec3(r.x*aPos.x+f.x*aPos.z,aPos.y,r.y*aPos.x+f.y*aPos.z)*aIPos.w;
    n=normalize(vec3(r.x*aNorm.x+f.x*aNorm.z,aNorm.y,r.y*aNorm.x+f.y*aNorm.z));
    fade=aIDir.z;gm=aIDir.w;
    // Negative aCol.a marks hull/body surfaces that take the per-vehicle livery colour cleanly.
    if(glow<-.5){col*=aICol.rgb;glow=0.;}
  }else if(glow<0.){
    glow=0.;
  }
  vWorldPos=p;
  vNorm=n;
  vCol=col;
  vGlow=glow*gm;
  vFade=fade;
  vec3 e=p+uOff;
  vEye=e;
  if(uFlip>.5)e.y=2.*uSea-e.y;
  gl_Position=uVP*vec4(e,1.);
}
`

const SOLID_FS=HEAD+`
uniform vec3 uSun,uSunCol,uZen,uHorA,uHorB,uGnd;
uniform vec4 uLamp[8];
uniform vec3 uLampC[8];
uniform float uFlip,uTime,uCalm,uRain;
in vec3 vNorm,vCol,vWorldPos,vEye;
in float vGlow,vFade;
${FIELD}
out vec4 oC;
void main(){
  if(uFlip>.5&&vWorldPos.y<-.36)discard;
  if(vFade<.01)discard;
  vec3 n=normalize(vNorm);
  float dist=length(vEye);
  vec3 V=vEye/max(dist,1e-4);
  vec3 r=reflect(V,n);
  // Subtle directional AO & rain wetness darkening + wet specular sheen
  float ao=mix(.68,1.,n.y*.5+.5);
  float wet=clamp(uRain,0.,1.)*smoothstep(-.2,.5,n.y);
  vec3 al=vCol*(1.-.22*wet);
  float nl=max(0.,dot(n,uSun));
  vec3 amb=mix(uGnd*.45+vec3(.07,.065,.06),uZen*.65+uHorA*.28,n.y*.5+.5)*ao;
  float gloss=mix(.18,.78,wet);
  float spec=pow(max(0.,dot(r,uSun)),mix(18.,46.,wet))*gloss*.38;
  float fr=pow(1.-clamp(dot(-V,n),0.,1.),4.)*wet*.35;
  vec3 skyRef=mix(uHorB,uZen,clamp(r.y,0.,1.));
  vec3 lit=al*(amb+uSunCol*nl*.72)+uSunCol*spec+skyRef*fr;
  // Local fighter energy lamps (exact same attenuation as view.mjs/light.mjs)
  for(int i=0;i<8;i++){
    if(uLamp[i].w<=0.)continue;
    vec3 l=uLamp[i].xyz-vWorldPos;
    float d2=dot(l,l);
    l*=inversesqrt(max(d2,1e-4));
    float at=uLamp[i].w/(d2+16.);
    lit+=uLampC[i]*at*(max(dot(n,l),0.)*al+pow(max(dot(r,l),0.),30.)*gloss*.6+al*.06)*mix(.55,1.,ao);
  }
  float breath=1.+.07*sin(uTime*1.5)*(1.-uCalm);
  lit+=vCol*vGlow*breath*(1.+1.3*gazed(vWorldPos));
  // Gentle atmospheric horizon haze for far beacons, signs, and trams
  float haze=clamp((1.-exp(-dist*mix(.00042,.0011,clamp(uRain,0.,1.))))*.65,0.,.72);
  vec3 hazeCol=mix(uHorB,uHorA,max(0.,dot(V,uSun))*.5+.5)*.65+uZen*.22;
  lit=mix(lit,hazeCol,haze*(1.-min(.85,vGlow*.35)));
  oC=vec4(clamp(lit*vFade,0.,6e4),1.);
}
`

const SIGN_VS=HEAD+`
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNorm;
layout(location=2) in vec2 aUv;
layout(location=3) in vec4 aGlow; // rgb tint, a signIndex
uniform mat4 uVP;
uniform vec3 uOff;
uniform float uFlip,uSea;
out vec3 vNorm,vGlow,vWorldPos,vEye;
out vec2 vUv;
flat out int vIdx;
void main(){
  vWorldPos=aPos;
  vNorm=aNorm;
  vUv=aUv;
  vGlow=aGlow.rgb;
  vIdx=int(aGlow.a+.5);
  vec3 e=aPos+uOff;
  vEye=e;
  if(uFlip>.5)e.y=2.*uSea-e.y;
  gl_Position=uVP*vec4(e,1.);
}
`

const SIGN_FS=HEAD+`
uniform sampler2D uAtlas;
uniform vec3 uSun,uSunCol,uZen,uHorA,uHorB,uGnd;
uniform vec4 uLamp[8];
uniform vec3 uLampC[8];
uniform float uFlip,uTime,uCalm,uRain;
uniform float uSignOn[32];
in vec3 vNorm,vGlow,vWorldPos,vEye;
${FIELD}
in vec2 vUv;
flat in int vIdx;
out vec4 oC;
void main(){
  if(uFlip>.5&&vWorldPos.y<-.36)discard;
  float on=uSignOn[clamp(vIdx,0,31)];
  if(on<.01)discard;
  vec4 tex=texture(uAtlas,vUv);
  vec3 n=normalize(vNorm);
  float dist=length(vEye);
  vec3 V=vEye/max(dist,1e-4);
  vec3 r=reflect(V,n);
  float nl=max(0.,dot(n,uSun));
  vec3 amb=mix(uGnd*.35+vec3(.04),uZen*.55+uHorA*.22,n.y*.5+.5);
  float pulse=1.+.05*sin(uTime*1.3+float(vIdx)*.9)*(1.-uCalm);
  vec3 base=tex.rgb*tex.rgb;
  vec3 lit=base*(amb+uSunCol*nl*.45)+base*vGlow*(.45+.95*tex.a)*on*pulse*(1.+.8*gazed(vWorldPos));
  // Local fight beams/lamps reflect off wet acrylic signboard faces
  float gloss=mix(.25,.82,clamp(uRain,0.,1.));
  for(int i=0;i<8;i++){
    if(uLamp[i].w<=0.)continue;
    vec3 l=uLamp[i].xyz-vWorldPos;
    float d2=dot(l,l);
    l*=inversesqrt(max(d2,1e-4));
    float at=uLamp[i].w/(d2+16.);
    lit+=uLampC[i]*at*(max(dot(n,l),0.)*base*.6+pow(max(dot(r,l),0.),28.)*gloss*.5);
  }
  float haze=clamp((1.-exp(-dist*mix(.00038,.00095,clamp(uRain,0.,1.))))*.55,0.,.65);
  vec3 hazeCol=mix(uHorB,uHorA,max(0.,dot(V,uSun))*.5+.5)*.6+uZen*.2;
  lit=mix(lit,hazeCol,haze*(1.-.65*on));
  oC=vec4(clamp(lit,0.,6e4),1.);
}
`

// Geometry builder: 10 floats per solid vertex (pos3, norm3, col3, glow1).
const facingOut=(a,b,c,n)=>{
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2]
  return (uy*vz-uz*vy)*n[0]+(uz*vx-ux*vz)*n[1]+(ux*vy-uy*vx)*n[2]>=0
}
function solidBuilder(){
  const v=[],ix=[]
  const quad=(a,b,c,d,n,col,glow=0)=>{
    const k=v.length/10
    for(const p of [a,b,c,d])v.push(p[0],p[1],p[2],n[0],n[1],n[2],col[0],col[1],col[2],glow)
    if(facingOut(a,b,c,n))ix.push(k,k+1,k+2,k,k+2,k+3)
    else ix.push(k,k+2,k+1,k,k+3,k+2)
  }
  const tri=(a,b,c,n,col,glow=0)=>{
    const k=v.length/10
    for(const p of [a,b,c])v.push(p[0],p[1],p[2],n[0],n[1],n[2],col[0],col[1],col[2],glow)
    if(facingOut(a,b,c,n))ix.push(k,k+1,k+2)
    else ix.push(k,k+2,k+1)
  }
  const box=(x0,y0,z0,x1,y1,z1,col,glow=0)=>{
    quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],col,glow)
    quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],col,glow)
    quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],col,glow)
    quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],col,glow)
    quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],col,glow)
    quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0],col,glow)
  }
  // Vertical tapered N-sided prism (octagonal lanterns, bollards, beacons, round stools, lamps).
  const prism=(cx,cz,y0,y1,r0,r1,sides,col,glow=0,capTop=true,capBot=false)=>{
    const ring=(y,r)=>Array.from({length:sides},(_,i)=>{
      const a=(i+.5)*2*PI/sides
      return [cx+cos(a)*r,y,cz+sin(a)*r]
    })
    const bot=ring(y0,r0),top=ring(y1,r1)
    const dy=y1-y0,dr=r0-r1,nl=hypot(dy,dr)||1
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides,a=(i+1)*2*PI/sides
      const n=[cos(a)*dy/nl,dr/nl,sin(a)*dy/nl]
      if(r1>1e-4)quad(bot[i],bot[j],top[j],top[i],n,col,glow)
      else tri(bot[i],bot[j],[cx,y1,cz],n,col,glow)
    }
    if(capTop&&r1>1e-4){
      for(let i=1;i+1<sides;i++)tri(top[0],top[i+1],top[i],[0,1,0],col,glow)
    }
    if(capBot&&r0>1e-4){
      for(let i=1;i+1<sides;i++)tri(bot[0],bot[i],bot[i+1],[0,-1,0],col,glow)
    }
  }
  // Horizontal extruded beveled tube along Z (sleek octagonal sky-tram fuselage, chined skiff hull, helm cabin).
  // Automatically determines profile winding via signed 2D area so BOTH CW and CCW profiles ALWAYS yield outward normals!
  const tubeZ=(z0,z1,profile0,profile1,col,glow=0,cap0=false,cap1=false)=>{
    const n=profile0.length,dz=z1-z0
    let area2=0
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      area2+=profile0[i][0]*profile0[j][1]-profile0[j][0]*profile0[i][1]
      area2+=profile1[i][0]*profile1[j][1]-profile1[j][0]*profile1[i][1]
    }
    const sgn=area2>=0?1:-1
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      const [ax,ay]=profile0[i],[bx,by]=profile0[j]
      const [cx,cy]=profile1[i],[dx,dy]=profile1[j]
      const ex=bx-ax,ey=by-ay
      const nx=sgn*ey,ny=sgn*(-ex)
      const ml=hypot(nx,ny)||1
      const mx0=(ax+bx)*.5,my0=(ay+by)*.5,mx1=(cx+dx)*.5,my1=(cy+dy)*.5
      const dr=((mx1-mx0)*(nx/ml)+(my1-my0)*(ny/ml))
      const nl=hypot(dz,dr)||1
      const norm=[(nx/ml)*abs(dz)/nl,(ny/ml)*abs(dz)/nl,-dr*(dz>=0?1:-1)/nl]
      quad([ax,ay,z0],[bx,by,z0],[dx,dy,z1],[cx,cy,z1],norm,col,glow)
    }
    if(cap0){
      for(let i=1;i+1<n;i++)tri([profile0[0][0],profile0[0][1],z0],[profile0[i][0],profile0[i][1],z0],[profile0[i+1][0],profile0[i+1][1],z0],[0,0,-1],col,glow)
    }
    if(cap1){
      for(let i=1;i+1<n;i++)tri([profile1[0][0],profile1[0][1],z1],[profile1[i+1][0],profile1[i+1][1],z1],[profile1[i][0],profile1[i][1],z1],[0,0,1],col,glow)
    }
  }
  // Oriented box centered at C with half-extents (hs along axis A, hy along Y, ho along right R).
  const obox=(C,hs,hy,ho,col,glow=0)=>{
    const pt=(ds,dy,do_)=>[C[0]+AXIS[0]*ds+RIGHT[0]*do_,C[1]+dy,C[2]+AXIS[1]*ds+RIGHT[1]*do_]
    const pA=[AXIS[0],0,AXIS[1]],nA=[-AXIS[0],0,-AXIS[1]]
    const pR=[RIGHT[0],0,RIGHT[1]],nR=[-RIGHT[0],0,-RIGHT[1]]
    quad(pt(hs,-hy,-ho),pt(hs,-hy,ho),pt(hs,hy,ho),pt(hs,hy,-ho),pA,col,glow)
    quad(pt(-hs,-hy,ho),pt(-hs,-hy,-ho),pt(-hs,hy,-ho),pt(-hs,hy,ho),nA,col,glow)
    quad(pt(-hs,-hy,ho),pt(hs,-hy,ho),pt(hs,hy,ho),pt(-hs,hy,ho),pR,col,glow)
    quad(pt(hs,-hy,-ho),pt(-hs,-hy,-ho),pt(-hs,hy,-ho),pt(hs,hy,-ho),nR,col,glow)
    quad(pt(-hs,hy,-ho),pt(hs,hy,-ho),pt(hs,hy,ho),pt(-hs,hy,ho),[0,1,0],col,glow)
    quad(pt(-hs,-hy,ho),pt(hs,-hy,ho),pt(hs,-hy,-ho),pt(-hs,-hy,-ho),[0,-1,0],col,glow)
  }
  // Sloped 3D beam from point A to point B with half-width hx along X and half-thickness ht perpendicular in YZ.
  const slopedBar=(A,B,hx,ht,col,glow=0)=>{
    const dy=B[1]-A[1],dz=B[2]-A[2],l=hypot(dy,dz)||1
    const ny=dz/l,nz=-dy/l
    const up=[0,abs(ny),ny>=0?nz:-nz]
    const nUp=[0,up[1],up[2]],nDn=[0,-up[1],-up[2]]
    const pt=(P,sx,su)=>[P[0]+sx*hx,P[1]+su*ht*up[1],P[2]+su*ht*up[2]]
    quad(pt(A,-1,1),pt(A,1,1),pt(B,1,1),pt(B,-1,1),nUp,col,glow)
    quad(pt(A,1,-1),pt(A,-1,-1),pt(B,-1,-1),pt(B,1,-1),nDn,col,glow)
    quad(pt(A,1,-1),pt(B,1,-1),pt(B,1,1),pt(A,1,1),[1,0,0],col,glow)
    quad(pt(B,-1,-1),pt(A,-1,-1),pt(A,-1,1),pt(B,-1,1),[-1,0,0],col,glow)
    const dir=[0,dy/l,dz/l],ndir=[0,-dy/l,-dz/l]
    quad(pt(B,-1,-1),pt(B,1,-1),pt(B,1,1),pt(B,-1,1),dir,col,glow)
    quad(pt(A,1,-1),pt(A,-1,-1),pt(A,-1,1),pt(A,1,1),ndir,col,glow)
  }
  return {quad,tri,box,prism,tubeZ,obox,slopedBar,done:()=>({data:new Float32Array(v),index:v.length/10<65536?new Uint16Array(ix):new Uint32Array(ix)})}
}

// Build sculpted canal skiff mesh (local: +Z forward, +X right, +Y up, strictly inside y in [-0.34, +1.72]).
// At world y = 0.06 m, the keel sits submerged at -0.28 m in the canal water and the foam wake skims at +0.04 m.
// Hull uses glow = -1 so SOLID_VS multiplies by per-vehicle livery colour aICol.rgb!
export function makeSkiffMesh(){
  const b=solidBuilder()
  const hull=[.92,.92,.92],trim=[.78,.54,.26],deck=[.46,.32,.20],cabin=[.22,.26,.32],lamp=[1.0,.84,.46],tail=[.96,.28,.18],wake=[.68,.88,.96],iron=[.18,.20,.24]
  const p=(x,y,z)=>[x,y,z]
  // Beveled chine hull cross-sections: stern -> midships -> bow prow (keel submerged cleanly in water)
  const stern=[[-.56,.26],[.56,.26],[.64,-.06],[.42,-.32],[-.42,-.32],[-.64,-.06]]
  const mid=[[-.74,.30],[.74,.30],[.80,-.04],[.54,-.34],[-.54,-.34],[-.80,-.04]]
  const bow=[[-.04,.34],[.04,.34],[.06,.04],[.03,-.16],[-.03,-.16],[-.06,.04]]
  b.tubeZ(-1.62,.95,stern,mid,hull,-1,true,false)
  b.tubeZ(.95,2.20,mid,bow,hull,-1,false,true)
  // Raised cedar gunwale + deck inlay (non-degenerate bow triangle)
  b.quad(p(-.54,.27,-1.56),p(.54,.27,-1.56),p(.70,.31,.92),p(-.70,.31,.92),[0,1,0],deck,0)
  b.tri(p(-.70,.31,.92),p(.70,.31,.92),p(0,.35,2.12),[0,1,0],trim,0)
  // Tapered helm cabin with chamfered roof & recessed warm cabin windows
  const cabA=[[-.52,.32],[.52,.32],[.44,.94],[-.44,.94]]
  const cabB=[[-.50,.32],[.50,.32],[.40,.88],[-.40,.88]]
  b.tubeZ(-.98,.58,cabA,cabB,cabin,0,true,true)
  b.box(-.53,.50,-.74,.53,.78,.42,lamp,1.25)
  // Slender lantern mast aft + glowing masthead lantern (top at +1.70 <= yMax = 1.72)
  b.prism(0,-.82,.90,1.52,.04,.025,6,iron,0,true,false)
  b.prism(0,-.82,1.50,1.70,.09,.08,6,lamp,1.9,true,true)
  // Bow headlamp & stern tail light
  b.prism(0,1.94,.28,.44,.14,.10,6,lamp,2.2,true,false)
  b.box(-.34,.26,-1.68,.34,.40,-1.58,tail,1.6)
  // Layered V-shaped canal foam wake skimming right at the waterline (local y = -0.02 -> world y = +0.04 m)
  b.quad(p(-.58,-.02,-1.58),p(-.28,-.02,-1.58),p(-1.18,-.02,-4.0),p(-1.46,-.02,-4.0),[0,1,0],wake,.48)
  b.quad(p(.28,-.02,-1.58),p(.58,-.02,-1.58),p(1.46,-.02,-4.0),p(1.18,-.02,-4.0),[0,1,0],wake,.48)
  b.quad(p(-.22,-.03,-1.60),p(.22,-.03,-1.60),p(.36,-.03,-3.1),p(-.36,-.03,-3.1),[0,1,0],wake,.28)
  return b.done()
}

// Build streamlined beveled octagonal sky-tram mesh (local: +Z forward, +X right, +Y up, strictly inside y in [-0.66, +0.84]).
// Main fuselage uses glow = -1 so SOLID_VS multiplies by per-vehicle livery colour aICol.rgb!
export function makeTramMesh(){
  const b=solidBuilder()
  const body=[.94,.94,.94],roof=[.20,.22,.27],win=[.44,.96,1.0],nose=[1.0,.90,.64],rear=[1.0,.34,.24],bronze=[.62,.44,.22]
  // Octagonal cross-section: wide middle, tapered aerodynamic nose and tail cones
  const oct=(rx,ry)=>[
    [-rx*.62,ry],[rx*.62,ry],[rx,ry*.48],[rx,-ry*.48],
    [rx*.62,-ry],[-rx*.62,-ry],[-rx,-ry*.48],[-rx,ry*.48]
  ]
  const mid=oct(.90,.62),cap=oct(.46,.32)
  b.tubeZ(-2.05,2.05,mid,mid,body,-1,false,false)
  b.tubeZ(2.05,2.82,mid,cap,body,-1,false,true)
  b.tubeZ(-2.82,-2.05,cap,mid,body,-1,true,false)
  // Streamlined roof spine (top at +0.82 <= yMax = 0.84) & twin bronze stabilizer fins (bottom at -0.66 = yMin)
  const spine=oct(.46,.16).map(([x,y])=>[x,y+.66])
  const spineTip=oct(.22,.09).map(([x,y])=>[x,y+.62])
  b.tubeZ(-1.65,1.65,spine,spine,roof,0,false,false)
  b.tubeZ(1.65,2.15,spine,spineTip,roof,0,false,true)
  b.tubeZ(-2.15,-1.65,spineTip,spine,roof,0,true,false)
  b.box(-.68,-.66,-1.4,-.56,-.52,1.2,bronze,0)
  b.box(.56,-.66,-1.4,.68,-.52,1.2,bronze,0)
  // Recessed glowing side window ribbon + panoramic front windscreen
  b.box(-.92,-.06,-1.70,.92,.30,1.68,win,1.45)
  b.quad([-.52,.04,2.52],[.52,.04,2.52],[.38,.28,2.78],[-.38,.28,2.78],[0,.45,.89],win,1.6)
  // Nose headlamp + twin glowing thruster rings aft
  b.box(-.36,-.12,2.78,.36,.08,2.86,nose,2.4)
  b.prism(-.30,-2.84,-.12,.14,.16,.16,6,rear,2.1,true,true)
  b.prism(.30,-2.84,-.12,.14,.16,.16,6,rear,2.1,true,true)
  return b.done()
}

// Build baked static street fixtures (permanent quay pieces: sculpted octagonal quay street lanterns,
// canal-aligned physical 3D market stalls, crosswalk stripes, turned bronze bollards, harbour beacons).
function makeStaticSolid(avenue){
  const b=solidBuilder()
  const iron=[.14,.15,.18],bronze=[.56,.38,.20],wood=[.38,.24,.13],woodDark=[.24,.15,.09],ivory=[.88,.84,.72],glowWarm=[1.0,.74,.34],crate=[.62,.44,.24],ceramic=[.26,.54,.58]

  // 1. Sculpted octagonal quay street lanterns along both canal sidewalks.
  for(const ln of avenue.lanterns??[]){
    const [x,y,z]=ln.at
    b.prism(x,z,y,y+.36,.24,.18,8,bronze,0,true,false)
    b.prism(x,z,y+.36,y+2.92,.09,.065,8,iron,0,true,false)
    b.prism(x,z,y+2.88,y+3.02,.15,.11,8,bronze,0,true,true)
    b.prism(x,z,y+3.02,y+3.48,.16,.21,6,ln.color,1.95,true,true)
    b.prism(x,z,y+3.48,y+3.72,.26,.04,6,bronze,0,true,false)
  }

  // 2. Physical canal-aligned 3D quay market stalls (turned cedar posts, striped cloth canopy,
  //    sales counter, stacked crates & ceramic jars, warm hanging stall lantern).
  for(const st of avenue.stalls??[]){
    const pt=(ds,dy,do_)=>[st.at[0]+AXIS[0]*ds+RIGHT[0]*do_,st.y+dy,st.at[2]+AXIS[1]*ds+RIGHT[1]*do_]
    const hs=st.hs,ho=st.ho,hFront=2.36,hBack=2.12
    const faceSign=-st.side // toward the canal
    // 4 turned cedar corner posts
    for(const ds of [-hs+.12,hs-.12])for(const do_ of [-ho+.12,ho-.12]){
      const hPost=(do_*faceSign>0)?hFront:hBack
      const [px,,pz]=pt(ds,0,do_)
      b.prism(px,pz,st.y,st.y+hPost,.065,.055,6,woodDark,0,true,false)
    }
    // Striped sloped cloth canopy roof (6 stripes along avenue axis)
    const nS=6,dStep=(2*hs)/nS
    const dyRoof=hFront-hBack,dSpan=2*ho,rl=hypot(dyRoof,dSpan)||1
    const nTop=[-RIGHT[0]*faceSign*dyRoof/rl,dSpan/rl,-RIGHT[1]*faceSign*dyRoof/rl]
    const nBot=[-nTop[0],-nTop[1],-nTop[2]]
    const oF=faceSign*ho,oB=-faceSign*ho
    for(let k=0;k<nS;k++){
      const sa=-hs+k*dStep,sb=sa+dStep,col=k%2===0?st.colorA:st.colorB
      b.quad(pt(sa,hBack,oB),pt(sa,hFront,oF),pt(sb,hFront,oF),pt(sb,hBack,oB),nTop,col,0)
      b.quad(pt(sb,hBack-.03,oB),pt(sb,hFront-.03,oF),pt(sa,hFront-.03,oF),pt(sa,hBack-.03,oB),nBot,col,0)
      // Front valance flap facing the canal
      b.quad(pt(sa,hFront-.22,oF),pt(sb,hFront-.22,oF),pt(sb,hFront,oF),pt(sa,hFront,oF),[RIGHT[0]*faceSign,0,RIGHT[1]*faceSign],col,0)
    }
    // Timber sales counter + goods crates & ceramic jars + warm hanging stall lantern
    b.obox(pt(0,.46,faceSign*.14),hs-.18,.44,ho*.46,wood,0)
    b.obox(pt(0,.93,faceSign*.14),hs-.12,.05,ho*.54,woodDark,0)
    b.obox(pt(-.65,1.12,faceSign*.12),.26,.15,.22,crate,0)
    b.obox(pt(.55,1.10,faceSign*.16),.22,.13,.20,st.colorA,0)
    const [jx,,jz]=pt(0,0,faceSign*.16)
    b.prism(jx,jz,st.y+.98,st.y+1.30,.12,.09,8,ceramic,0,true,false)
    const [lx,,lz]=pt(0,0,faceSign*.30)
    b.prism(lx,lz,st.y+hFront-.44,st.y+hFront-.14,.11,.13,6,st.glow,1.75,true,true)
  }

  // 3. Crosswalk stripes + sculpted octagonal bronze bollards at every crossing.
  for(const c of avenue.crossings){
    for(const st of c.stripes){
      b.obox(st.at,st.w*.5,.03,st.l*.5,ivory,.35)
    }
    for(const bl of c.bollards){
      const [bx,by,bz]=bl.at
      b.prism(bx,bz,by,by+.16,.22,.19,8,iron,0,true,false)
      b.prism(bx,bz,by+.16,by+.78,.17,.15,8,bronze,0,true,false)
      b.prism(bx,bz,by+.78,by+1.00,.14,.14,8,glowWarm,1.85,true,false)
      b.prism(bx,bz,by+1.00,by+1.10,.16,.04,8,bronze,0,true,false)
    }
  }

  // 4. Tapered octagonal harbour channel beacons framing The Spark Gap sightline.
  for(const bc of avenue.beacons){
    const [bx,by,bz]=bc.at
    b.prism(bx,bz,by-2.4,by+.10,.52,.36,8,iron,0,true,false)
    b.prism(bx,bz,by+.10,by+.26,.44,.40,8,bronze,0,true,true)
    b.prism(bx,bz,by+.26,by+1.04,.34,.34,8,bc.color,2.15,true,false)
    b.prism(bx,bz,by+1.04,by+1.44,.42,.05,8,bronze,0,true,false)
  }
  return b.done()
}

// Build dynamic wall-attached facade geometry (sign housings + brackets, striped shopfront awnings,
// and 3D bronze-framed recessed shopfront porticos). Rebuilt ONLY at startup and on dirty(grid)
// wall-break/rewind events so broken walls NEVER leave floating doors, awnings, or sign brackets!
export function makeFacadeSolid(avenue,grid=null){
  const b=solidBuilder()
  const iron=[.14,.15,.18],bronze=[.56,.38,.20],wood=[.32,.19,.11],woodTrim=[.22,.13,.08],stone=[.42,.38,.33],glowWarm=[1.0,.74,.34]

  // 1. Intact flush sign housings (using exact s.housingBox) & wall mounting brackets.
  for(const s of avenue.signs){
    if(grid&&!signIntact(s,grid))continue
    const [hx0,hy0,hz0,hx1,hy1,hz1]=s.housingBox??s.box
    const [bx0,by0,bz0,bx1,by1,bz1]=s.box
    const padX=s.kind==='marquee'?0:.08,padZ=s.kind==='marquee'?.08:0
    b.box(bx0-padX,by0-.10,bz0-padZ,bx1+padX,by1+.10,bz1+padZ,iron,0)
    // Bronze crown & foot bezels matching s.housingBox exactly
    b.box(hx0,by1+.06,hz0,hx1,hy1,hz1,bronze,0)
    b.box(hx0,hy0,hz0,hx1,by0-.06,hz1,bronze,0)
    for(const br of s.brackets??[]){
      b.box(br[0],br[1],br[2],br[3],br[4],br[5],iron,0)
    }
  }

  // 2. Intact striped ground-floor shopfront awnings.
  for(const aw of avenue.awnings??[]){
    if(grid&&!awningIntact(aw,grid))continue
    const stripes=8,dz=(aw.z1-aw.z0)/stripes
    const xA=aw.xFace+aw.xDir*.04,xB=aw.xFace+aw.xDir*aw.reach
    const ny=aw.reach,nx=aw.xDir*(aw.yWall-aw.yTip),nl=hypot(nx,ny)||1
    const nTop=[nx/nl,ny/nl,0],nBot=[-nx/nl,-ny/nl,0]
    for(let k=0;k<stripes;k++){
      const za=aw.z0+k*dz,zb=za+dz,col=k%2===0?aw.colorA:aw.colorB
      b.quad([xA,aw.yWall,za],[xB,aw.yTip,za],[xB,aw.yTip,zb],[xA,aw.yWall,zb],nTop,col,0)
      b.quad([xA,aw.yWall-.04,zb],[xB,aw.yTip-.04,zb],[xB,aw.yTip-.04,za],[xA,aw.yWall-.04,za],nBot,col,0)
      b.quad([xB,aw.yTip-.26,za],[xB,aw.yTip-.26,zb],[xB,aw.yTip,zb],[xB,aw.yTip,za],[aw.xDir,0,0],col,0)
    }
    for(const z of [aw.z0+.18,aw.z1-.18]){
      b.box(min(xA,xB),aw.yTip-.08,z-.045,max(xA,xB),aw.yTip,z+.045,iron,0)
    }
  }

  // 3. Intact 3D bronze-framed recessed shopfront porticos (0.48 m deep pilasters & cornice framing
  //    set-back oak double doors, 3-pane glowing transom, and recessed mullioned display bays).
  for(const dw of avenue.doorways??[]){
    if(grid&&!doorwayIntact(dw,grid))continue
    const d=dw.xDir,xf=dw.xFace,zm=dw.zMid,hs=dw.halfSpan
    const spanX=(a,c)=>[min(xf+d*a,xf+d*c),max(xf+d*a,xf+d*c)]
    const [p0,p1]=spanX(.04,.52)   // full 0.48 m projecting bronze/stone portico pilasters & cornice
    const [r0,r1]=spanX(.04,.16)   // deeply recessed oak door leaves & glowing glass set 0.36 m back inside the bay
    const [m0,m1]=spanX(.04,.34)   // mid-depth bronze mullions & window sills
    // Stepped stone threshold plinth & projecting bronze cornice entablature
    b.box(p0,dw.y0,zm-hs,p1,dw.y0+.16,zm+hs,stone,0)
    b.box(p0,dw.y1-.18,zm-hs,p1,dw.y1,zm+hs,bronze,0)
    // Outer & inner projecting bronze pilasters (creates deep 3D recessed alcoves!)
    for(const zPos of [zm-hs+.14,zm-.96,zm+.96,zm+hs-.14]){
      b.box(p0,dw.y0+.16,zPos-.12,p1,dw.y1-.18,zPos+.12,bronze,0)
    }
    // Recessed double oak shop doors with center stile, brass kickplate & twin vertical pull handles
    b.box(r0,dw.y0+.16,zm-.84,r1,dw.y1-.56,zm+.84,wood,0)
    b.box(r0,dw.y0+.16,zm-.04,r1,dw.y1-.56,zm+.04,woodTrim,0)
    const [k0,k1]=spanX(.12,.22)
    b.box(k0,dw.y0+.16,zm-.80,k1,dw.y0+.34,zm+.80,bronze,0)
    b.box(k0,dw.y0+.96,zm-.18,k1,dw.y0+1.34,zm-.11,bronze,0)
    b.box(k0,dw.y0+.96,zm+.11,k1,dw.y0+1.34,zm+.18,bronze,0)
    // Glowing 3-pane transom above doors
    b.box(r0,dw.y1-.54,zm-.82,r1,dw.y1-.20,zm+.82,glowWarm,1.25)
    for(const dz of [-.28,.28])b.box(m0,dw.y1-.56,zm+dz-.03,m1,dw.y1-.18,zm+dz+.03,bronze,0)
    // Flanking recessed illuminated shop display windows with deep sills & cross mullions
    for(const sgn of [-1,1]){
      const wz0=min(zm+sgn*1.08,zm+sgn*(hs-.26)),wz1=max(zm+sgn*1.08,zm+sgn*(hs-.26))
      const wMid=(wz0+wz1)*.5
      // Lower shopfront stallriser panel + projecting display sill
      b.box(m0,dw.y0+.16,wz0,m1,dw.y0+.58,wz1,woodTrim,0)
      b.box(p0,dw.y0+.54,wz0-.04,p1,dw.y0+.64,wz1+.04,stone,0)
      // Recessed glowing display glass & bronze cross-mullion
      b.box(r0,dw.y0+.64,wz0,r1,dw.y1-.22,wz1,glowWarm,1.08)
      b.box(m0,dw.y0+.64,wMid-.03,m1,dw.y1-.22,wMid+.03,bronze,0)
      b.box(m0,dw.y0+1.36,wz0,m1,dw.y0+1.42,wz1,bronze,0)
    }
  }
  return b.done()
}

// Build baked 3D interior rooms mesh for ONE tower (ground-floor shop + varied upper rooms:
// floors with stairwell cutouts, stepped stairs with DUAL sloped bronze handrails & grounded
// balusters, 3-sided stairwell safety guard rails, counters/benches/tables/chairs/stools/shelves, lamps).
function makeTowerRoomMesh(roomData){
  const b=solidBuilder()
  const wood=[.44,.28,.16],woodDark=[.28,.18,.11],bronze=[.56,.38,.19],fabric=[.24,.44,.48],book=[.64,.26,.18],jade=[.22,.56,.44],brass=[.78,.60,.26]
  for(const fl of roomData.floors){
    const [x0,y0,z0,x1,y1,z1]=fl.box
    b.box(x0,y0,z0,x1,y1,z1,fl.tone,0)
  }
  // 3-sided bronze stairwell guard rails around arriving stairwell openings
  for(const gd of roomData.guards??[]){
    const [x0,y0,z0,x1,y1,z1]=gd.box
    const alongZ=(z1-z0)>=(x1-x0)
    // Top cap rail + mid safety bar
    b.box(x0,y1-.07,z0,x1,y1,z1,bronze,0)
    b.box(x0+.01,y0+.46,z0+.01,x1-.01,y0+.51,z1-.01,bronze,0)
    // Grounded vertical posts spaced neatly along the rail
    const posts=alongZ?max(2,floor((z1-z0)/.9)+1):max(2,floor((x1-x0)/.9)+1)
    for(let k=0;k<posts;k++){
      const u=posts>1?k/(posts-1):.5
      const px=alongZ?(x0+x1)*.5:x0+.04+(x1-x0-.08)*u
      const pz=alongZ?z0+.04+(z1-z0-.08)*u:(z0+z1)*.5
      b.box(px-.032,y0,pz-.032,px+.032,y1-.06,pz+.032,bronze,0)
    }
  }
  // Stepped staircases with DUAL sloped bronze handrails & grounded vertical balusters on BOTH sides
  for(const st of roomData.stairs){
    for(const [x0,y0,z0,x1,y1,z1] of st.treads){
      b.box(x0,y0,z0,x1,y1,z1,woodDark,0)
    }
    const [sx0,sy0,sz0,sx1,sy1,sz1]=st.box
    const zBot=st.flip?sz1:sz0,zTop=st.flip?sz0:sz1
    const railH=.92
    for(const rx of [sx0+.05,sx1-.05]){
      for(const u of [0,.33,.67,1]){
        const pz=zBot+(zTop-zBot)*u
        const py=sy0+(sy1-sy0)*u
        b.box(rx-.032,py,pz-.032,rx+.032,py+railH,pz+.032,bronze,0)
      }
      b.slopedBar([rx,sy0+railH,zBot],[rx,sy1+railH,zTop],.042,.042,bronze,0)
    }
  }
  // Varied interior furniture by kind (counter, bench, table, chair, stool, shelf)
  for(const f of roomData.furniture){
    const [x0,y0,z0,x1,y1,z1]=f.box
    if(f.kind==='counter'){
      // Ground-floor shop counter: solid paneled base, overhanging wood countertop, brass footrail & display jar
      b.box(x0+.08,y0,z0+.08,x1-.08,y1-.12,z1-.08,woodDark,0)
      b.box(x0,y1-.12,z0,x1,y1,z1,wood,0)
      b.box(x0+.04,y0+.16,z0+.10,x1-.04,y0+.22,z1-.10,brass,0)
    }else if(f.kind==='bench'){
      // Workshop bench: thick timber slab + sturdy trestle legs + lower stretcher shelf
      b.box(x0,y1-.12,z0,x1,y1,z1,wood,0)
      b.box(x0+.12,y0+.26,z0+.16,x1-.12,y0+.34,z1-.16,woodDark,0)
      const lw=.12
      for(const lx of [x0+.08,x1-lw-.08])for(const lz of [z0+.08,z1-lw-.08]){
        b.box(lx,y0,lz,lx+lw,y1-.12,lz+lw,woodDark,0)
      }
    }else if(f.kind==='stool'){
      // Turned round-top shop/workshop stool
      const cx=(x0+x1)*.5,cz=(z0+z1)*.5,r=min(x1-x0,z1-z0)*.48
      b.prism(cx,cz,y1-.08,y1,r,r*.96,8,wood,0,true,true)
      b.prism(cx,cz,y0,y1-.08,r*.38,r*.24,6,woodDark,0,false,false)
    }else if(f.kind==='table'){
      b.box(x0,y1-.10,z0,x1,y1,z1,wood,0)
      const lw=.10
      for(const lx of [x0+.06,x1-lw-.06])for(const lz of [z0+.06,z1-lw-.06]){
        b.box(lx,y0,lz,lx+lw,y1-.10,lz+lw,woodDark,0)
      }
    }else if(f.kind==='chair'){
      const sy=y0+.46
      b.box(x0,sy-.06,z0,x1,sy,z1,fabric,0)
      b.box(x0,sy,z0,x1,y1,z0+.08,wood,0)
      const lw=.07
      for(const lx of [x0+.04,x1-lw-.04])for(const lz of [z0+.04,z1-lw-.04]){
        b.box(lx,y0,lz,lx+lw,sy-.06,lz+lw,woodDark,0)
      }
    }else if(f.kind==='shelf'){
      b.box(x1-.06,y0,z0,x1,y1,z1,woodDark,0)
      b.box(x0,y0,z0,x1,y1,z0+.07,wood,0)
      b.box(x0,y0,z1-.07,x1,y1,z1,wood,0)
      for(let k=0;k<4;k++){
        const sy=y0+.12+k*((y1-y0-.22)/3)
        b.box(x0,sy,z0+.07,x1-.06,sy+.07,z1-.07,wood,0)
        if(k<3)b.box(x0+.08,sy+.07,z0+.22,x1-.12,sy+.34,z1-.22,k===0?book:k===1?jade:fabric,0)
      }
    }else if(f.kind==='clock'){
      // TIDE CLOCKS: tall grandfather pendulum clock case with glowing brass dial & pendulum
      const cx=(x0+x1)*.5,cz=(z0+z1)*.5,hw=(x1-x0)*.34
      b.box(cx-hw,y0,z0+.06,cx+hw,y1-.46,z1-.06,woodDark,0)
      b.box(cx-hw*1.12,y1-.46,z0+.02,cx+hw*1.12,y1,z1-.02,wood,0)
      b.prism(cx,cz,y1-.38,y1-.08,hw*.65,hw*.65,8,[1.0,.90,.62],.95,true,true)
      b.box(cx-.04,y0+.32,z1-.10,cx+.04,y1-.52,z1-.02,brass,0)
    }else if(f.kind==='press'){
      // LANTERN PRESS: iron screw printing press + stacked ivory paper reams
      const cx=(x0+x1)*.5,cz=(z0+z1)*.5
      b.box(x0+.06,y0,z0+.06,x1-.06,y0+.76,z1-.06,woodDark,0)
      b.box(x0+.14,y0+.76,z0+.14,cx,y0+1.04,z1-.14,[.92,.88,.78],0)
      b.prism(cx+.22,cz,y0+.76,y1-.08,.12,.10,8,bronze,0,true,false)
      b.box(x0+.10,y1-.16,z0+.22,x1-.10,y1-.06,z1-.22,[.22,.24,.28],0)
    }else if(f.kind==='urn'){
      // SALT & TEA: copper samovar tea urn & tea-tin rack
      const cx=(x0+x1)*.5,cz=(z0+z1)*.5
      b.box(x0+.04,y0,z0+.06,x1-.04,y0+.72,z1-.06,wood,0)
      b.prism(cx-.18,cz,y0+.72,y1-.04,.24,.18,8,brass,0,true,false)
      b.prism(cx+.28,cz,y0+.72,y0+1.16,.14,.14,6,jade,0,true,false)
    }else if(f.kind==='anvil'){
      // BELL REPAIR: timber stump, forged iron anvil & hanging brass bell
      const cx=(x0+x1)*.5,cz=(z0+z1)*.5
      b.prism(cx-.18,cz,y0,y0+.62,.28,.24,8,woodDark,0,true,false)
      b.box(cx-.44,y0+.62,z0+.18,cx+.14,y0+.92,z1-.18,[.22,.24,.28],0)
      b.prism(cx+.32,cz,y0+.30,y0+.90,.24,.10,8,brass,0,true,false)
    }else if(f.kind==='oven'){
      // SPARK BAKERY: brick hearth oven with warm glowing fire-mouth & chimney hood
      const cx=(x0+x1)*.5,cz=(z0+z1)*.5
      b.box(x0+.04,y0,z0+.04,x1-.04,y0+1.35,z1-.04,[.52,.28,.20],0)
      b.box(cx-.28,y0+.74,z1-.12,cx+.28,y0+1.18,z1-.01,[1.45,.66,.22],1.85)
      b.prism(cx,cz,y0+1.35,y1,.36,.20,8,[.36,.32,.30],0,true,false)
    }else if(f.kind==='chimes'){
      // WIND CHIMES: arched wooden stand with 5 hanging brass chime tubes
      b.box(x0+.06,y0,z0+.22,x0+.14,y1-.06,z1-.22,wood,0)
      b.box(x1-.14,y0,z0+.22,x1-.06,y1-.06,z1-.22,wood,0)
      b.box(x0+.04,y1-.12,z0+.20,x1-.04,y1-.04,z1-.20,woodDark,0)
      const cz=(z0+z1)*.5
      for(let k=0;k<5;k++){
        const px=x0+.24+(x1-x0-.48)*(k/4),len=.45+.10*(k%3)
        b.prism(px,cz,y1-.12-len,y1-.12,.032,.032,6,brass,.25,true,true)
      }
    }else if(f.kind==='loom'){
      // IRON & SILK: tall timber weaving loom with colourful suspended silk warp
      b.box(x0+.06,y0,z0+.10,x0+.16,y1,z1-.10,woodDark,0)
      b.box(x1-.16,y0,z0+.10,x1-.06,y1,z1-.10,woodDark,0)
      b.box(x0+.06,y1-.14,z0+.10,x1-.06,y1,z1-.10,wood,0)
      b.box(x0+.18,y0+.36,z0+.28,x1-.18,y1-.28,z1-.28,fabric,0)
      b.box(x0+.18,y0+.84,z0+.24,x1-.18,y0+.98,z1-.24,book,0)
    }else if(f.kind==='coil'){
      // SAIL & CORD: twin timber cable drums wound with hemp rope
      const cz=(z0+z1)*.5,r=min((x1-x0)*.22,(z1-z0)*.44)
      b.prism(x0+r+.08,cz,y0,y0+.82,r,r,8,[.74,.62,.40],0,true,false)
      b.prism(x1-r-.08,cz,y0,y0+.66,r*.88,r*.88,8,[.68,.56,.36],0,true,false)
    }else{
      // SUNDIAL BOOKS / HARBOUR POST: pigeonhole cubbies & stacked books/parcels
      b.box(x0+.04,y0,z0+.04,x1-.04,y1,z0+.12,woodDark,0)
      for(let k=0;k<3;k++){
        const sy=y0+.10+k*((y1-y0-.22)/2)
        b.box(x0+.04,sy,z0+.12,x1-.04,sy+.07,z1-.04,wood,0)
        if(k<2)b.box(x0+.14,sy+.07,z0+.16,x1-.14,sy+.36,z1-.12,k===0?book:jade,0)
      }
    }
  }
  // Sculpted octagonal pendant ceiling lamps with bronze canopy shades
  for(const l of roomData.lamps){
    const [x0,y0,z0,x1,y1,z1]=l.box
    const cx=(x0+x1)*.5,cz=(z0+z1)*.5,r=(x1-x0)*.48
    b.prism(cx,cz,y0,y1-.06,r*.78,r*.92,8,l.color,1.95,true,true)
    b.prism(cx,cz,y1-.06,y1+.06,r*1.02,r*.35,8,bronze,0,true,false)
  }
  return b.done()
}

// Two-zone aspect-matched 1024x1024 sign atlas layout (shared by makeSignFaces AND buildSignAtlas):
//   - Top zone (y in [0, 400]):      3 cols x 4 rows = 12 wide horizontal marquee slots (340 x 100 px -> 3.40:1)
//   - Bottom zone (y in [400, 1024]): 10 cols x 2 rows = 20 tall vertical blade slots (102 x 312 px -> 1:3.06)
const ATLAS_W=1024,ATLAS_H=1024
const M_COLS=3,M_ROWS=4,M_W=340,M_H=100
const B_COLS=10,B_ROWS=2,B_W=102,B_H=312,B_Y0=400

export function signAtlasLayout(signs){
  let mi=0,bi=0
  return signs.map(s=>{
    if(s.kind==='marquee'){
      const col=mi%M_COLS,row=floor(mi/M_COLS);mi++
      const x=col*M_W,y=row*M_H,w=M_W,h=M_H
      return {x,y,w,h,uv:[(x+3)/ATLAS_W,(y+3)/ATLAS_H,(x+w-3)/ATLAS_W,(y+h-3)/ATLAS_H]}
    }else{
      const col=bi%B_COLS,row=floor(bi/B_COLS);bi++
      const x=col*B_W,y=B_Y0+row*B_H,w=B_W,h=B_H
      return {x,y,w,h,uv:[(x+3)/ATLAS_W,(y+3)/ATLAS_H,(x+w-3)/ATLAS_W,(y+h-3)/ATLAS_H]}
    }
  })
}

// Pure layout splitter for vertical blade signs: NEVER mashes multi-word names together!
// - "WORD1 & WORD2" -> two clean columns [WORD1], [WORD2] plus centred '&' badge.
// - "WORD1 WORD2 WORD3" -> colA gets WORD1 + '·' + WORD2 (distinct words with visible divider), colB gets WORD3.
// - "WORD1 WORD2" -> colA = WORD1, colB = WORD2.
// - "WORD1" -> single centred column.
export function bladeColumns(text){
  const words=String(text).trim().split(/\s+/).filter(Boolean)
  if(words.length===3&&words[1]==='&'){
    return {cols:[[...words[0]],[...words[2]]],badge:'&'}
  }
  if(words.length>=3){
    return {cols:[[...words[0],'·',...words[1]],[...words.slice(2).join('·')]],badge:null}
  }
  if(words.length===2){
    return {cols:[[...words[0]],[...words[1]]],badge:null}
  }
  return {cols:[[...(words[0]??'')]],badge:null}
}

// Build baked glowing sign faces mesh (12 floats per vertex: pos3, norm3, uv2, glow3, idx1).
// Every quad strictly enforces viewer-right u-tangent = cross([0,1,0], outwardNormal) so NO sign is ever mirrored!
export function makeSignFaces(avenue){
  const v=[],ix=[]
  const slots=signAtlasLayout(avenue.signs)
  const quad=(a,b,c,d,n,uv,glow,idx)=>{
    const k=v.length/12
    const [u0,v0,u1,v1]=uv
    // a = bottom-left (u0,v1), b = bottom-right (u1,v1), c = top-right (u1,v0), d = top-left (u0,v0)
    const pts=[[a,u0,v1],[b,u1,v1],[c,u1,v0],[d,u0,v0]]
    for(const [p,uu,vv] of pts)v.push(p[0],p[1],p[2],n[0],n[1],n[2],uu,vv,glow[0],glow[1],glow[2],idx)
    if(facingOut(a,b,c,n))ix.push(k,k+1,k+2,k,k+2,k+3)
    else ix.push(k,k+2,k+1,k,k+3,k+2)
  }
  avenue.signs.forEach((s,i)=>{
    if(i>=32)return
    const uv=slots[i].uv
    const [bx0,by0,bz0,bx1,by1,bz1]=s.box
    if(s.kind==='marquee'){
      const n=[s.xDir,0,0]
      const xFace=s.xDir>0?bx1+.02:bx0-.02
      const zL=s.xDir<0?bz0:bz1,zR=s.xDir<0?bz1:bz0
      quad([xFace,by0,zL],[xFace,by0,zR],[xFace,by1,zR],[xFace,by1,zL],n,uv,s.palette.glow,i)
    }else{
      const zFront=bz1+.02,zBack=bz0-.02
      quad([bx0,by0,zFront],[bx1,by0,zFront],[bx1,by1,zFront],[bx0,by1,zFront],[0,0,1],uv,s.palette.glow,i)
      quad([bx1,by0,zBack],[bx0,by0,zBack],[bx0,by1,zBack],[bx1,by1,zBack],[0,0,-1],uv,s.palette.glow,i)
    }
  })
  return {data:new Float32Array(v),index:new Uint16Array(ix)}
}

// Render the aspect-matched procedural shop-sign texture atlas onto a 2D canvas once at startup.
function buildSignAtlas(gl,avenue,doc=globalThis.document){
  const slots=signAtlasLayout(avenue.signs)
  const tex=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D,tex)
  let uploaded=false
  if(doc?.createElement){
    try{
      const c=doc.createElement('canvas')
      c.width=ATLAS_W;c.height=ATLAS_H
      const g=c.getContext?.('2d')
      if(g&&typeof g.fillRect==='function'){
        g.fillStyle='#0c1014';g.fillRect(0,0,ATLAS_W,ATLAS_H)
        const rgb=a=>`rgb(${a.map(x=>min(255,max(0,floor(x*255)))).join(',')})`
        avenue.signs.forEach((s,i)=>{
          if(i>=32)return
          const {x,y,w,h}=slots[i],p=s.palette
          // Signboard background + glowing inner neon frame
          g.fillStyle=rgb(p.bg);g.fillRect(x+2,y+2,w-4,h-4)
          g.strokeStyle=rgb(p.trim);g.lineWidth=4;g.strokeRect(x+7,y+7,w-14,h-14)
          g.textAlign='center';g.textBaseline='middle'
          if(s.kind==='marquee'){
            // Wide horizontal marquee (340 x 100 px): crisp unstretched 1-line bold shop title + side badges
            g.fillStyle=rgb(p.trim)
            g.fillRect(x+16,y+16,8,h-32)
            g.fillRect(x+w-24,y+16,8,h-32)
            g.fillStyle=rgb(p.ink)
            g.font='800 34px system-ui,-apple-system,sans-serif'
            g.fillText(s.text,x+w*.5,y+h*.52,w-64)
          }else{
            // Tall vertical blade (102 x 312 px): spacious stacked vertical typography with clean gutter
            g.fillStyle=rgb(p.trim)
            g.fillRect(x+14,y+14,w-28,7)
            g.fillRect(x+14,y+h-21,w-28,7)
            const {cols,badge}=bladeColumns(s.text)
            const topY=y+(badge?56:32),botY=y+h-30
            if(badge){
              // Bright accent ampersand emblem cleanly above the two columns
              g.fillStyle=rgb(p.trim)
              g.font='900 22px system-ui,-apple-system,sans-serif'
              g.fillText(badge,x+w*.5,y+38,w-32)
            }
            const drawCol=(glyphs,cx,maxPx,colMaxW)=>{
              const step=(botY-topY)/max(1,glyphs.length)
              const px=min(maxPx,max(14,floor(step*.78)))
              g.font=`800 ${px}px system-ui,-apple-system,sans-serif`
              for(let k=0;k<glyphs.length;k++){
                const ch=glyphs[k]
                g.fillStyle=ch==='·'?rgb(p.trim):rgb(p.ink)
                g.fillText(ch,cx,topY+step*(k+.5),colMaxW)
              }
            }
            if(cols.length>=2){
              // Wide center-to-center spacing (47 px) with <= 21 px font gives a generous >= 26 px gutter
              drawCol(cols[0],x+w*.27,21,w*.34)
              drawCol(cols[1],x+w*.73,21,w*.34)
            }else{
              drawCol(cols[0],x+w*.5,26,w*.62)
            }
          }
        })
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c)
        gl.generateMipmap(gl.TEXTURE_2D)
        uploaded=true
      }
    }catch{}
  }
  if(!uploaded){
    const fallback=new Uint8Array(16).fill(255)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,2,2,0,gl.RGBA,gl.UNSIGNED_BYTE,fallback)
  }
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,uploaded?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  const aniso=gl.getExtension?.('EXT_texture_filter_anisotropic')
  if(aniso)gl.texParameterf?.(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,4)
  return tex
}

function submit(gl,vs,fs){
  const p=gl.createProgram()
  for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)
  }
  gl.linkProgram(p)
  return p
}

function sendPair(gl){
  return [submit(gl,SOLID_VS,SOLID_FS),submit(gl,SIGN_VS,SIGN_FS)]
}

// Start both programs together. Give the browser a turn while either
// is pending. One slow link must not delay submission of its neighbour.
export function startAvenue(gl){
  const ext=gl.getExtension?.('KHR_parallel_shader_compile')
  if(!ext)return null
  const pair=sendPair(gl)
  gl.flush()
  return (function*(){
    for(;;){
      if(gl.isContextLost?.())throw Error('The picture went away while the avenue was being made. Reload the page.')
      const busy=pair.map(p=>!gl.getProgramParameter(p,ext.COMPLETION_STATUS_KHR))
      if(!busy.some(Boolean))return pair
      yield 'pending'
    }
  })()
}

function finish(gl,p){
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))return null
  const u={}
  for(const k of ['uVP','uOff','uFlip','uSea','uInst','uSun','uSunCol','uZen','uHorA','uHorB','uGnd','uTime','uCalm','uRain','uLamp','uLampC','uAtlas','uSignOn','uGaze']){
    u[k]=gl.getUniformLocation(p,k)
  }
  return {p,u}
}

export function makeAvenueDraw(gl,avenue,{calm=false,doc=globalThis.document,prepared=null}={}){
  const pair=prepared??sendPair(gl)
  const [solidP,signP]=pair.map(p=>finish(gl,p))
  if(!solidP||!signP){for(const p of pair)gl.deleteProgram?.(p);return null}

  const uploadSolid=({data,index},instBuf=null)=>{
    const vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,40,0)
    gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,40,12)
    gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.FLOAT,false,40,24)
    if(instBuf){
      gl.bindBuffer(gl.ARRAY_BUFFER,instBuf)
      gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.FLOAT,false,48,0);gl.vertexAttribDivisor(3,1)
      gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,4,gl.FLOAT,false,48,16);gl.vertexAttribDivisor(4,1)
      gl.enableVertexAttribArray(5);gl.vertexAttribPointer(5,4,gl.FLOAT,false,48,32);gl.vertexAttribDivisor(5,1)
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW)
    gl.bindVertexArray(null)
    return {vao,vb,ib,n:index.length,type:index instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT}
  }

  const uploadSigns=({data,index})=>{
    const vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,48,0)
    gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,48,12)
    gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.FLOAT,false,48,24)
    gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.FLOAT,false,48,32)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW)
    gl.bindVertexArray(null)
    return {vao,vb,ib,n:index.length,type:gl.UNSIGNED_SHORT}
  }

  // Exact-sized instance buffers allocated ONCE: zero per-frame allocations & minimal GPU upload!
  const INST_FLOATS=12
  const skiffCount=avenue.traffic.skiffs.length
  const tramCount=avenue.traffic.trams.length
  const skiffInstBuf=gl.createBuffer(),tramInstBuf=gl.createBuffer()
  const skiffData=new Float32Array(max(1,skiffCount)*INST_FLOATS)
  const tramData=new Float32Array(max(1,tramCount)*INST_FLOATS)
  const skiffBytes=new Uint8Array(skiffData.buffer)
  const tramBytes=new Uint8Array(tramData.buffer)
  gl.bindBuffer(gl.ARRAY_BUFFER,skiffInstBuf);gl.bufferData(gl.ARRAY_BUFFER,skiffData.byteLength,gl.DYNAMIC_DRAW)
  gl.bindBuffer(gl.ARRAY_BUFFER,tramInstBuf);gl.bufferData(gl.ARRAY_BUFFER,tramData.byteLength,gl.DYNAMIC_DRAW)

  const staticMesh=uploadSolid(makeStaticSolid(avenue))
  let facadeMesh=uploadSolid(makeFacadeSolid(avenue,null))
  const signMesh=uploadSigns(makeSignFaces(avenue))
  const skiffMesh=uploadSolid(makeSkiffMesh(),skiffInstBuf)
  const tramMesh=uploadSolid(makeTramMesh(),tramInstBuf)
  const atlas=buildSignAtlas(gl,avenue,doc)

  // Bake each tower's 3D interior room mesh once; drawn ONLY when that tower's walls are broken.
  const roomMeshes=new Map()
  for(const t of avenue.towers){
    const r=avenue.rooms.get(t.id)
    if(r)roomMeshes.set(t.id,uploadSolid(makeTowerRoomMesh(r)))
  }

  const signOn=new Float32Array(32).fill(1)
  const zeroLamps=new Float32Array(32),zeroLampC=new Float32Array(24)
  const envScratch={folk:null,waves:null}
  let brokenList=[],initialized=false,lastTrafficTime=-1
  const stats={draws:0,brokenTowers:0,skiffs:0,trams:0,gridScans:0,intactSigns:avenue.signs.length,intactAwnings:avenue.awnings?.length??0,intactDoorways:avenue.doorways?.length??0}

  function refreshGrid(grid){
    if(!grid)return
    stats.gridScans++
    brokenList=brokenTowers(avenue,grid)
    stats.brokenTowers=brokenList.length
    let intactS=0,intactA=0,intactD=0
    for(let i=0;i<avenue.signs.length&&i<32;i++){
      const ok=signIntact(avenue.signs[i],grid)
      signOn[i]=ok?1:0
      if(ok)intactS++
    }
    for(const aw of avenue.awnings??[])if(awningIntact(aw,grid))intactA++
    for(const dw of avenue.doorways??[])if(doorwayIntact(dw,grid))intactD++
    // Rebuild wall-attached facade mesh ONLY when intact attachment counts change (never on idle frames)
    if(intactS!==stats.intactSigns||intactA!==stats.intactAwnings||intactD!==stats.intactDoorways){
      gl.deleteVertexArray(facadeMesh.vao);gl.deleteBuffer(facadeMesh.vb);gl.deleteBuffer(facadeMesh.ib)
      facadeMesh=uploadSolid(makeFacadeSolid(avenue,grid))
      stats.intactSigns=intactS;stats.intactAwnings=intactA;stats.intactDoorways=intactD
    }
  }

  function bindSky(u,sky,VP,off,flip,time,lamps,lampC,rain){
    gl.uniformMatrix4fv(u.uVP,false,VP)
    gl.uniform3fv(u.uOff,off)
    gl.uniform1f(u.uFlip,flip?1:0)
    gl.uniform1f(u.uSea,off[1]-.35)
    gl.uniform3fv(u.uSun,sky.uSun)
    gl.uniform3fv(u.uSunCol,sky.uSunCol)
    gl.uniform3fv(u.uZen,sky.uZen)
    gl.uniform3fv(u.uHorA,sky.uHorA)
    gl.uniform3fv(u.uHorB,sky.uHorB)
    gl.uniform3fv(u.uGnd,sky.uGnd)
    gl.uniform1f(u.uTime,time)
    gl.uniform1f(u.uCalm,calm?1:0)
    if(u.uRain)gl.uniform1f(u.uRain,rain||0)
  if(u.uGaze)gl.uniform4fv(u.uGaze,sky.uGaze??NOBODY)
    if(u.uLamp)gl.uniform4fv(u.uLamp,lamps??zeroLamps)
    if(u.uLampC)gl.uniform3fv(u.uLampC,lampC??zeroLampC)
  }

  function draw(kind,{VP,off,sky,time=0,city=0,grid=null,lamps=null,lampC=null,rain=0,folk=null,waves=null}){
    if(city!==0)return
    const flip=kind==='mirror'
    // Scan grid ONCE at startup, thereafter ONLY on dirty(grid) when walls break or rewind!
    if(!initialized&&grid){initialized=true;refreshGrid(grid)}
    let draws=0

    // 1. Static street fixtures (lanterns, physical quay market stalls, crosswalks, bollards, beacons)
    gl.useProgram(solidP.p)
    bindSky(solidP.u,sky,VP,off,flip,time,lamps,lampC,rain)
    gl.uniform1f(solidP.u.uInst,0)
    gl.bindVertexArray(staticMesh.vao)
    gl.drawElements(gl.TRIANGLES,staticMesh.n,staticMesh.type,0);draws++

    // Intact wall-attached facade attachments (sign housings, brackets, awnings, 3D shopfront porticos)
    if(facadeMesh.n){
      gl.bindVertexArray(facadeMesh.vao)
      gl.drawElements(gl.TRIANGLES,facadeMesh.n,facadeMesh.type,0);draws++
    }

    // Broken-tower interiors (0 draw calls while all walls stand!)
    for(let i=0;i<brokenList.length;i++){
      const rm=roomMeshes.get(brokenList[i].tower.id)
      if(!rm||!rm.n)continue
      gl.bindVertexArray(rm.vao)
      gl.drawElements(gl.TRIANGLES,rm.n,rm.type,0);draws++
    }

    // 2. Instanced traffic (canal skiffs & avenue sky-trams, zero per-frame allocations & bufferSubData upload!)
    const uploadTraffic=lastTrafficTime!==time
    let ns=stats.skiffs,nt=stats.trams
    if(uploadTraffic){
      lastTrafficTime=time
      envScratch.folk=folk;envScratch.waves=waves
      const counts=fillTrafficInstances(avenue,time,calm,skiffData,tramData,INST_FLOATS,envScratch)
      ns=counts.skiffs;nt=counts.trams
      stats.skiffs=ns;stats.trams=nt
      if(ns){gl.bindBuffer(gl.ARRAY_BUFFER,skiffInstBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,skiffBytes)}
      if(nt){gl.bindBuffer(gl.ARRAY_BUFFER,tramInstBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,tramBytes)}
    }
    gl.uniform1f(solidP.u.uInst,1)
    if(ns){
      gl.bindVertexArray(skiffMesh.vao)
      gl.drawElementsInstanced(gl.TRIANGLES,skiffMesh.n,skiffMesh.type,0,ns);draws++
    }
    if(nt){
      gl.bindVertexArray(tramMesh.vao)
      gl.drawElementsInstanced(gl.TRIANGLES,tramMesh.n,tramMesh.type,0,nt);draws++
    }

    // 3. Glowing double-sided shop sign faces (discarded cleanly when host wall breaks)
    gl.useProgram(signP.p)
    bindSky(signP.u,sky,VP,off,flip,time,lamps,lampC,rain)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D,atlas)
    gl.uniform1i(signP.u.uAtlas,0)
    gl.uniform1fv(signP.u.uSignOn,signOn)
    gl.bindVertexArray(signMesh.vao)
    gl.drawElements(gl.TRIANGLES,signMesh.n,signMesh.type,0);draws++

    gl.bindVertexArray(null)
    if(!flip){stats.draws=draws;stats.skiffs=ns;stats.trams=nt}
  }

  function dirty(grid){initialized=true;refreshGrid(grid)}

  function end(){
    for(const m of [staticMesh,facadeMesh,signMesh,skiffMesh,tramMesh,...roomMeshes.values()]){
      gl.deleteVertexArray(m.vao);gl.deleteBuffer(m.vb);gl.deleteBuffer(m.ib)
    }
    gl.deleteBuffer(skiffInstBuf);gl.deleteBuffer(tramInstBuf)
    gl.deleteTexture(atlas)
    gl.deleteProgram(solidP.p);gl.deleteProgram(signP.p)
  }

  return {draw,dirty,stats,end}
}
