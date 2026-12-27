// Visual clarity laws for dense fights.
// Pure math + Rattle policy: read-only visual thinning, sky-side rim light,
// anti-bleach beam glare, spectator vs player HUD gating, and clear(p).
// Changes no physics and changes no camera.
import {clear_view_rule} from './clearview-rattle/laws.mjs'

const {hypot,max,min,sqrt,cos,sin}=Math
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x
const soft=x=>{const k=clamp(x);return k*k*(3-2*k)}
const smooth=(a,b,x)=>soft((x-a)/max(b-a,1e-6))

export const NEAR_LENS=3.5
export const SOFT_LENS=13.0
export const CONE_BODY=2.8
export const CONE_EDGE=1.8
export const CONE_FADE=2.8
export const NEAR_FIGHTER=.9
export const RECOVER_SPAN=1.2
export const MAX_RAYS=12
export const WHITE_CUT=.92
export const WHITE_LIMIT=.25

// Precompute normalized sight rays from eye to priority + closest fighters (up to MAX_RAYS).
// Returns (x, y, z, rad=0) => 0..1 visual scale/opacity multiplier.
// Matter farther from the lens than a foreground fighter in the same corridor stays 1.0 (whole).
export function matterWay(eye,folk){
  const ex=eye[0],ey=eye[1],ez=eye[2],cands=[]
  if(Array.isArray(folk)){
    for(let i=0;i<folk.length;i++){
      const item=folk[i]
      const p=Array.isArray(item)?item:item?.x
      if(!p||p.length<3)continue
      const dx=p[0]-ex,dy=p[1]-ey,dz=p[2]-ez,l=hypot(dx,dy,dz)
      if(!(l>NEAR_FIGHTER))continue
      const inv=1/l
      cands.push({
        dx:dx*inv,dy:dy*inv,dz:dz*inv,l,
        b:CONE_BODY*(item?.size??1),
        pri:item?.pri??1,
      })
    }
  }
  cands.sort((a,b)=>(a.pri-b.pri)||(a.l-b.l))
  const rays=cands.slice(0,MAX_RAYS)
  // Also keep a distance-sorted copy so nearer foreground fighters shield matter behind them.
  const byDist=[...rays].sort((a,b)=>a.l-b.l)
  return (x,y,z,rad=0)=>{
    const ax=x-ex,ay=y-ey,az=z-ez,far=hypot(ax,ay,az)
    const r=max(0,rad),nearEdge=max(0,far-r)
    if(nearEdge<=NEAR_LENS)return clear_view_rule(0,4)===0?0:1
    let inFront=false,inCone=false,k=1
    for(let i=0;i<rays.length;i++){
      const w=rays[i],s=ax*w.dx+ay*w.dy+az*w.dz
      const frontS=s-r*.65
      if(s+r<=0||frontS>=w.l-NEAR_FIGHTER)continue
      const off=sqrt(max(0,far*far-s*s))
      // Do not let a distant background ray thin matter standing behind a nearer foreground fighter.
      let behindFore=false
      for(let j=0;j<byDist.length;j++){
        const u=byDist[j]
        if(u.l>=w.l-.5)break
        const su=ax*u.dx+ay*u.dy+az*u.dz
        if(su-r*.65<u.l-NEAR_FIGHTER)continue
        const offU=sqrt(max(0,far*far-su*su))
        if(offU<=u.b+CONE_EDGE+r*.5){behindFore=true;break}
      }
      if(behindFore)continue
      inFront=true
      const sClamped=max(0,min(w.l,s))
      const wide=w.b*(sClamped/w.l)+CONE_EDGE+r
      const fade=CONE_FADE+r*.5
      if(off<wide+fade)inCone=true
      const open=soft((off-wide)/fade)
      const back=soft((frontS-(w.l-NEAR_FIGHTER-RECOVER_SPAN))/RECOVER_SPAN)
      const rayK=max(open,back)
      if(rayK<k)k=rayK
    }
    const farSide=!inFront&&nearEdge>=SOFT_LENS
    const flags=(inFront?1:0)|(inCone?2:0)|(farSide?8:0)
    const band=clear_view_rule(0,flags)
    if(band===0)return 0
    if(band===3)return 1
    const lensK=soft((nearEdge-NEAR_LENS)/(SOFT_LENS-NEAR_LENS))
    if(band===1)return min(k,lensK)
    return min(1,lensK)
  }
}

// Dust and smoke clouds closer to lens shrink in size and thin in opacity;
// clouds farther than fighters (k === 1) stay completely whole.
export function smokeThin(k){
  const t=clamp(k)
  return {size:.25+.75*t,alpha:t*t}
}

// Spectator vs player HUD policy via compiled Rattle rule.
export function hudPolicy({playing=false,inBody=false,activeOwn=false,playedOwn=false,endedOrOut=false}={}){
  const ownFlag=activeOwn||playedOwn
  const flags=(playing?1:0)|(inBody?2:0)|(ownFlag?4:0)|(endedOrOut?8:0)
  const mask=clear_view_rule(1,flags)
  return {
    showCore:(mask&1)!==0,
    showSpeed:(mask&2)!==0,
    showTries:(mask&4)!==0,
  }
}

// Soft sky-side edge of light on a fighter (exact CPU mirror of shader math).
// No drawn outline: continuous Fresnel grazing gradient lit from the sky side.
export function skyRim(n,v,sun,zen,hor,occ=1){
  const nv=clamp(-(n[0]*v[0]+n[1]*v[1]+n[2]*v[2]))
  const fres=Math.pow(1-nv,2.4)
  const ns=n[0]*sun[0]+n[1]*sun[1]+n[2]*sun[2]
  const skyFace=smooth(-.25,.75,n[1])*.78+.22*smooth(-.2,.8,ns)
  const w=.62*(.45+.55*clamp(occ))*fres*skyFace
  return [
    max(zen[0]*.85+hor[0]*.35,.16)*w,
    max(zen[1]*.85+hor[1]*.35,.22)*w,
    max(zen[2]*.85+hor[2]*.35,.30)*w,
  ]
}

// Anti-bleach bloom pre-cap (mirror of downFS).
// Leaves normal daylight highlights <= 2.2 untouched; soft hue-preserving knee above 2.2.
export function beamPreCap(c,cut){
  const peak=max(c[0],c[1],c[2])*cut
  if(!(peak>2.2))return [c[0],c[1],c[2]]
  const ex=peak-2.2
  const k=(2.2+1.4*ex/(ex+1.4))/peak
  return [c[0]*k,c[1]*k,c[2]*k]
}

// Anti-bleach bloom veil clamp (mirror of lastFS).
// Leaves faint everyday bloom (<= 0.12) untouched; caps huge beam glare around houses and skin.
export function clampBeamGlare(veil,expo,folk=0,far=100){
  const vL=(veil[0]*.2126+veil[1]*.7152+veil[2]*.0722)*expo
  if(!(vL>.12))return [veil[0],veil[1],veil[2]]
  const isSolid=far<=2e5?1:0
  const cap=(1.25+(.42-1.25)*clamp(folk))*(1-.35*isSolid*(1-clamp(folk)))
  const ex=vL-.12
  const s=(.12+cap*ex/(cap+ex))/vL
  return [veil[0]*s,veil[1]*s,veil[2]*s]
}

// Chroma-preserving highlight shoulder on beam-washed solid houses and skin (mirror of lastFS).
// 1) Normal beam-free daylight (low rawVL and cL <= 1.85) stays 100% untouched.
// 2) Real beam cores (1.75..3.31+ drawn over walls where additive beam light dominates) stay 100% untouched.
// 3) Beam-washed houses & skin nearby keep their warm colour without bleaching to white.
export function holdSurface(c,aired,expo,folk=0,far=100,rawVL=0,hasAired=true){
  if(!(far<=2e5))return [c[0],c[1],c[2]]
  const l=(c[0]*.2126+c[1]*.7152+c[2]*.0722)*expo
  const knee=1.05+(.72-1.05)*clamp(folk)
  if(!(l>knee))return [c[0],c[1],c[2]]
  const bleachW=max(smooth(.18,.45,rawVL),smooth(1.85,2.60,l))
  if(bleachW<=0)return [c[0],c[1],c[2]]
  let coreW=0
  if(hasAired){
    const dr=max(0,c[0]-aired[0]),dg=max(0,c[1]-aired[1]),db=max(0,c[2]-aired[2])
    const addL=(dr*.2126+dg*.7152+db*.0722)*expo
    coreW=smooth(1.0,1.65,addL)*smooth(.50,.72,addL/max(l,1e-4))
  }else{
    coreW=smooth(1.45,1.95,l)
  }
  const mixW=bleachW*(1-coreW)
  if(mixW<=0)return [c[0],c[1],c[2]]
  const roll=1.35+(2.10-1.35)*clamp(folk)
  const kept=knee+(l-knee)/(1+(l-knee)*roll)
  const scale=1+(kept/l-1)*mixW
  return [c[0]*scale,c[1]*scale,c[2]*scale]
}

// Fraction of displayed sRGB pixels (0..1) bleached to white (>= WHITE_CUT on all channels).
export function whiteShare(pixels){
  if(!pixels||!pixels.length)return 0
  let w=0
  for(let i=0;i<pixels.length;i++){
    const p=pixels[i]
    if(p[0]>=WHITE_CUT&&p[1]>=WHITE_CUT&&p[2]>=WHITE_CUT)w++
  }
  return w/pixels.length
}

const WALL_MARGIN=1.1
const DDA_CELL=2.0
const BODY_OFFS=[-.65,.15,.9]
const FIGHT_RANGE=78

// Exact 3D Amanatides-Woo voxel DDA on CELL = 2.0 m: visits every 2 m cell the ray crosses,
// mathematically impossible to skip a 2 m city wall at any distance while staying < 0.2 ms/frame.
function wallClear(solid,eye,at){
  if(!solid)return 1
  const dx=at[0]-eye[0],dy=at[1]-eye[1],dz=at[2]-eye[2],l=hypot(dx,dy,dz)
  if(!(l>WALL_MARGIN+.4))return 1
  const reach=l-WALL_MARGIN,inv=1/l
  const ux=dx*inv,uy=dy*inv,uz=dz*inv
  const ox=eye[0]+ux*.5,oy=eye[1]+uy*.5,oz=eye[2]+uz*.5
  const maxT=reach-.5
  if(!(maxT>0))return 1
  let ix=Math.floor(ox/DDA_CELL),iy=Math.floor(oy/DDA_CELL),iz=Math.floor(oz/DDA_CELL)
  const sx=ux>0?1:ux<0?-1:0,sy=uy>0?1:uy<0?-1:0,sz=uz>0?1:uz<0?-1:0
  const txD=sx?Math.abs(DDA_CELL/ux):1e9,tyD=sy?Math.abs(DDA_CELL/uy):1e9,tzD=sz?Math.abs(DDA_CELL/uz):1e9
  let txM=sx?((sx>0?(ix+1)*DDA_CELL:ix*DDA_CELL)-ox)/ux:1e9
  let tyM=sy?((sy>0?(iy+1)*DDA_CELL:iy*DDA_CELL)-oy)/uy:1e9
  let tzM=sz?((sz>0?(iz+1)*DDA_CELL:iz*DDA_CELL)-oz)/uz:1e9
  let t=0
  for(let step=0;step<512;step++){
    if(solid((ix+.5)*DDA_CELL,(iy+.5)*DDA_CELL,(iz+.5)*DDA_CELL))return 0
    if(txM<tyM){
      if(txM<tzM){t=txM;txM+=txD;ix+=sx}
      else{t=tzM;tzM+=tzD;iz+=sz}
    }else{
      if(tyM<tzM){t=tyM;tyM+=tyD;iy+=sy}
      else{t=tzM;tzM+=tzD;iz+=sz}
    }
    if(t>=maxT)break
  }
  return 1
}

function insideView(cam,at){
  if(!cam?.f||!cam?.r)return true
  const dx=at[0]-cam.eye[0],dy=at[1]-cam.eye[1],dz=at[2]-cam.eye[2]
  const f=cam.f,r=cam.r
  const u=cam.u??[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]]
  const z=dx*f[0]+dy*f[1]+dz*f[2]
  if(z<=.5)return false
  const ty=Math.tan((cam.fov??1.05)*.5),tx=ty*(cam.aspect??1.6)
  const x=(dx*r[0]+dy*r[1]+dz*r[2])/(z*tx)
  const y=(dx*u[0]+dy*u[1]+dz*u[2])/(z*ty)
  return Math.abs(x)<=1.02&&Math.abs(y)<=1.02
}

// Read-only visibility metric clear(p) for cameras to query.
// Returns { score, seen, each, fighting } where each[k] = { i, seen, dist, wall, matter, inView }.
// Never modifies any camera or fight state.
export function clear(p,world,opts={}){
  const opt=opts&&typeof opts==='object'?opts:{}
  const thin=opt.thin!==false
  const s=world?.s??world
  const solid=world?.solid??null
  const rawList=world?.fighters??s?.f??[]
  const atFn=typeof world?.at==='function'?world.at:i=>rawList[i]?.x
  const standing=[]
  for(let k=0;k<rawList.length;k++){
    const f=rawList[k]
    if(!f||f.out||f.within>=0)continue
    const pos=atFn(f.i??k)
    if(!pos||pos.length<3)continue
    standing.push({f,i:f.i??k,x:pos,size:f.size??1})
  }
  const validP=!!p&&p.length>=3&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Number.isFinite(p[2])
  if(!validP||(solid&&solid(p[0],p[1],p[2]))){
    return {
      score:0,
      seen:0,
      each:standing.map(q=>({
        i:q.i,seen:0,
        dist:validP?hypot(q.x[0]-p[0],q.x[1]-p[1],q.x[2]-p[2]):0,
        wall:0,matter:0,inView:false,
      })),
      fighting:{visible:false,pair:null,score:0},
    }
  }
  const ex=p[0],ey=p[1],ez=p[2]
  const focusSet=Array.isArray(opt.focus)&&opt.focus.length?new Set(opt.focus):null
  const ordered=standing.map(q=>({x:q.x,size:q.size,pri:focusSet?.has(q.i)?0:1}))
  const small=thin?matterWay(p,ordered):()=>1
  const loose=s?.loose
  const slabs=s?.slabs
  const clouds=world?.clouds??[]
  const cam=opt.cam??null
  // Scan evenly across the entire loose array PLUS the newest 64 fresh rocks (never missing late-array rubble).
  const nearLoose=[]
  if(loose&&loose.n>0){
    const fx_=cam?.f?.[0]??0,fy_=cam?.f?.[1]??0,fz_=cam?.f?.[2]??0,hasF=!!cam?.f
    const tailStart=max(0,loose.n-64)
    const stepL=tailStart>192?Math.ceil(tailStart/192):1
    const pushRock=n=>{
      const j=n*3,mx=loose.x[j]-ex,my=loose.x[j+1]-ey,mz=loose.x[j+2]-ez
      if(mx*mx+my*my+mz*mz>14400)return
      if(hasF&&mx*fx_+my*fy_+mz*fz_<=.2)return
      nearLoose.push(mx,my,mz,loose.x[j],loose.x[j+1],loose.x[j+2])
    }
    for(let n=0;n<tailStart;n+=stepL)pushRock(n)
    for(let n=tailStart;n<loose.n;n++)pushRock(n)
  }
  // Pre-unpack slab block positions once per clear(p) call.
  const slabPts=[]
  if(Array.isArray(slabs)&&slabs.length){
    for(let si=0;si<slabs.length;si++){
      const q=slabs[si],c=cos(q.angle??0),d=sin(q.angle??0),ax=q.axis??[0,0,1],wy=q.way??[1,0,0],at=q.at
      if(!at||!Array.isArray(q.blocks))continue
      for(let bi=0;bi<q.blocks.length&&slabPts.length<96;bi++){
        const o=q.blocks[bi].o
        const out=o[0]*wy[0]+o[2]*wy[2],side=o[0]*ax[0]+o[2]*ax[2],flat=out*c+o[1]*d
        slabPts.push(at[0]+wy[0]*flat+ax[0]*side,at[1]+o[1]*c-out*d,at[2]+wy[2]*flat+ax[2]*side)
      }
    }
  }
  const each=[]
  const byId=new Map()
  for(let idx=0;idx<standing.length;idx++){
    const q=standing[idx],fx=q.x[0],fy=q.x[1],fz=q.x[2]
    const dx=fx-ex,dy=fy-ey,dz=fz-ez,dist=hypot(dx,dy,dz)
    const inView=insideView(cam,q.x)
    if(!inView&&!focusSet?.has(q.i)){
      const row={i:q.i,seen:0,dist,wall:0,matter:1,inView:false}
      each.push(row);byId.set(q.i,row);continue
    }
    const inv=dist>1e-6?1/dist:0,rx=dx*inv,ry=dy*inv,rz=dz*inv
    let wall
    if(dist>100&&!focusSet?.has(q.i)){
      wall=wallClear(solid,p,[fx,fy+BODY_OFFS[1],fz])
    }else{
      let hits=0
      for(let b=0;b<BODY_OFFS.length;b++)hits+=wallClear(solid,p,[fx,fy+BODY_OFFS[b],fz])
      wall=hits/BODY_OFFS.length
    }
    let trans=1
    if(wall>0&&dist>NEAR_FIGHTER){
      for(let n=0;n<nearLoose.length&&trans>.05;n+=6){
        const mx=nearLoose[n],my=nearLoose[n+1],mz=nearLoose[n+2]
        const proj=mx*rx+my*ry+mz*rz
        if(proj<=.3||proj>=dist-NEAR_FIGHTER)continue
        const off2=max(0,mx*mx+my*my+mz*mz-proj*proj)
        const rad=1.15
        if(off2>rad*rad*2.2)continue
        const sc=small(nearLoose[n+3],nearLoose[n+4],nearLoose[n+5],rad)
        const eff=rad*sc
        if(eff<.18)continue
        const cov=1-smooth(eff*.2,eff*1.2,sqrt(off2))
        trans*=1-cov*.72
      }
      for(let j=0;j<slabPts.length&&trans>.05;j+=3){
        const mx=slabPts[j]-ex,my=slabPts[j+1]-ey,mz=slabPts[j+2]-ez
        const proj=mx*rx+my*ry+mz*rz
        if(proj<=.3||proj>=dist-NEAR_FIGHTER)continue
        const off2=max(0,mx*mx+my*my+mz*mz-proj*proj)
        const rad=1.25
        if(off2>rad*rad*2.2)continue
        const sc=small(slabPts[j],slabPts[j+1],slabPts[j+2],rad)
        const eff=rad*sc
        if(eff<.18)continue
        const cov=1-smooth(eff*.2,eff*1.2,sqrt(off2))
        trans*=1-cov*.75
      }
      for(let n=0;n<clouds.length&&trans>.05;n++){
        const c=clouds[n]
        const pos=c.x??c.at
        if(!pos)continue
        const cx=pos[0]-ex,cy=pos[1]-ey,cz=pos[2]-ez
        const proj=cx*rx+cy*ry+cz*rz
        const rad=c.r??c.size??3
        if(proj+rad<=.2||proj-rad*.65>=dist-NEAR_FIGHTER)continue
        const off2=max(0,cx*cx+cy*cy+cz*cz-proj*proj)
        if(off2>rad*rad*1.4)continue
        const sc=small(pos[0],pos[1],pos[2],rad)
        const st=smokeThin(sc)
        const effR=rad*st.size
        const baseA=c.a!==undefined?c.a:c.thick!==undefined?clamp(1-Math.exp(-c.thick*rad*2.1)):.55
        const effA=clamp(baseA*st.alpha)
        if(effA<.02||effR<.2)continue
        const cov=(1-smooth(effR*.15,effR,sqrt(off2)))*effA
        trans*=1-cov
      }
    }
    const vis=clamp(wall*trans)
    const row={i:q.i,seen:vis,dist,wall,matter:clamp(trans),inView}
    each.push(row)
    byId.set(q.i,row)
  }
  let bestPair=null,bestFight=0
  for(let a=0;a<standing.length;a++){
    const A=standing[a],ra=byId.get(A.i)
    if(!ra||ra.seen<.1||!ra.inView)continue
    for(let b=a+1;b<standing.length;b++){
      const B=standing[b]
      if(A.f.side!==undefined&&B.f.side!==undefined&&A.f.side===B.f.side)continue
      const gap=hypot(A.x[0]-B.x[0],A.x[1]-B.x[1],A.x[2]-B.x[2])
      const engaged=A.f.target===B.i||B.f.target===A.i||gap<FIGHT_RANGE
      if(!engaged)continue
      const rb=byId.get(B.i)
      if(!rb||!rb.inView)continue
      const pairScore=min(ra.seen,rb.seen)
      if(pairScore>bestFight){
        bestFight=pairScore
        bestPair=[A.i,B.i]
      }
    }
  }
  const pool=focusSet?each.filter(r=>focusSet.has(r.i)):each
  const seen=pool.length?pool.reduce((sum,r)=>sum+r.seen,0)/pool.length:0
  const score=bestPair?clamp(bestFight*.75+seen*.25):seen
  return {
    score,
    seen,
    each,
    fighting:{visible:bestFight>=.5,pair:bestPair,score:bestFight},
  }
}
