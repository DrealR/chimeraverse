import {lights} from './fireflies.mjs'
import {sphereSet,outlying} from './firmament.mjs'
import {drawSquare,showGift} from './models.mjs'
import {drawStand} from './sentinel.mjs'
import {worlds} from '../voyage.mjs'
import {homeSide,COUNT,bearing} from './sky.mjs'
// WebGL2 stage for Two Homes:
//   - Renders real 144x80x144 voxel ground patches via view.mjs (mined blocks genuinely vanish!)
//   - Renders both round worlds & 22-wedge planetary fracture via planet/planet.glsl.mjs
//   - Renders articulated posed Chimeras via games/far.mjs (no placeholder stacked cubes!)
//   - Renders cohesive multi-part ships, golden cradle sanctuaries, engine plumes, beams, sparks,
//     shockwave shells, and capped light flashes (<= 3 bright flashes/s, zero in calm mode).
//
// Rule: everything here reads the law and draws. Leaving it out changes no gram and no joule.
import {feed as feedBroken} from '../planet/planet.glsl.mjs'
import {inks,IVORY,WARN} from '../games/signs.mjs'
import {makeFar,FEET} from '../games/far.mjs'
import {reach as sparkReach} from '../games/sparks.mjs'
import {hide as hideDragon} from '../dragon/draw.mjs'
import {horizon} from './horizon.mjs'
import {away} from './silk.mjs'
import {makeAttire} from './attire.mjs'
import {hide as hideFolk,show} from '../people/body.mjs'
import {paints} from '../city.mjs'
import {BODY_GLOW_RANGE} from './law.mjs'

const {sin,cos,hypot,min,max,abs,PI,exp,sqrt}=Math
const SIDE_HUE=Object.freeze([
  [0.24,1.35,1.45], // Side 0 (Spark City): luminous teal
  [1.75,0.68,0.24], // Side 1 (Lantern Reach): warm ember gold
])
const CRADLE_HUE=Object.freeze([1.55,1.28,0.52])
const subOut=(out,a,b)=>{out[0]=a[0]-b[0];out[1]=a[1]-b[1];out[2]=a[2]-b[2];return out}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const dist3=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const BRIGHT_CAP=3

// Quaternion aligning local +X axis along unit horizontal vector (fx, fz).
function yawQuat(fx,fz){
  const a=Math.atan2(-fz,fx)*0.5
  return [0,sin(a),0,cos(a)]
}

export function makeStage({phone=false,calm=false}={}){
  const beams=[]    // live weapon beams: {from, toPos, hue, age, life, width}
  const bursts=[]   // live combat sparks & shockwaves: {at, hue, age, life, R, hot, kind}
  const brightAt=[] // timestamps of bright flashes in the last 1.0 s (strict <= 3/s cap)
  const initializedGrids=new WeakSet()
  const brokenList=[null,null,null,null]
  const archPt=[0,0,0],archAhead=[0,0,0],archTail=[0,0,0],tmpA=[0,0,0],tmpB=[0,0,0]
  let farDraw=null,farSeed=-1,farWorld=null
  // Reusable proxy array for games/far.mjs (zero per-frame allocation for posed Chimeras!)
  const farProxies=Array.from({length:COUNT},(_,i)=>({
    i,
    at:[0,0,0],
    shown:1,
    f:{v:[0,0,0],face:[0,0,1],out:false,guard:-1,act:null,draw:null,seam:null,hold:null,heldBy:[],down:0,gather:false}
  }))
  const farActive=[]
  const attire=makeAttire({phone,calm})

  function reset(){
    attire.reset()
    beams.length=0
    bursts.length=0
    brightAt.length=0
    hideFolk()
  }

  function hear(events,simTime=0,s){
    if(!events?.length)return
    while(brightAt.length&&simTime-brightAt[0]>1.0)brightAt.shift()
    const maxBursts=phone?14:28
    for(let i=0;i<events.length;i++){
      const e=events[i]
      if(e.type==='beam'&&e.from&&e.toPos){
        const hue=e.by>=0?SIDE_HUE[s?.fighters[e.by]?.side??homeSide(e.by)]:IVORY
        beams.push({from:e.from,toPos:e.toPos,hue,age:0,life:0.32,width:e.zone==='space'?0.85:0.34})
        if(beams.length>20)beams.shift()
      }else if(e.type==='ship-hit'&&e.from&&e.toPos){
        const hue=e.by>=0?SIDE_HUE[s?.fighters[e.by]?.side??homeSide(e.by)]:CRADLE_HUE
        beams.push({from:e.from,toPos:e.toPos,hue,age:0,life:0.36,width:0.95})
        if(beams.length>20)beams.shift()
      }
      if(!e.at)continue
      let R=0,life=0.35,hue=IVORY,heavy=false
      if(e.type==='hit'){R=sparkReach(e.energy??3.8e6);life=0.28;hue=e.by>=0?SIDE_HUE[s?.fighters[e.by]?.side??homeSide(e.by)]:IVORY;heavy=true}
      else if(e.type==='arrow-hit'){R=2.2;life=.23;hue=[.58,1,.27]}
      else if(e.type==='arrow-miss'){R=.54;life=.16;hue=[.58,.76,.22]}
      else if(e.type==='beam'){R=sparkReach(e.energy??3.5e6)*1.15;life=0.34;hue=e.by>=0?SIDE_HUE[s?.fighters[e.by]?.side??homeSide(e.by)]:IVORY;heavy=true}
      else if(e.type==='ship-hit'){R=max(5.5,sparkReach(e.energy??3.5e6)*1.6);life=0.42;hue=CRADLE_HUE;heavy=true}
      else if(e.type==='ship-destroyed'){R=max(11.0,sparkReach(e.energy??1.2e7)*1.4);life=0.75;hue=WARN;heavy=true}
      else if(e.type==='mid-air-clash'){R=max(8.5,sparkReach(e.energy??8e6)*1.3);life=0.55;hue=IVORY;heavy=true}
      else if(e.type==='down'){R=sparkReach(e.energy??4e6)*1.2;life=0.45;hue=SIDE_HUE[e.side??0];heavy=false}
      else if(e.type==='revive'){R=sparkReach(e.joules??1e7)*1.25;life=0.65;hue=SIDE_HUE[e.side??0];heavy=true}
      else if(e.type==='delivered'){R=min(5,1.2+Math.cbrt(e.stoneKg+e.metalKg)*.32);life=.48;hue=SIDE_HUE[e.side];heavy=false}
      else if(e.type==='lantern-built'){R=8;life=.92;hue=CRADLE_HUE;heavy=false}
      else if(e.type==='mined'){R=2.2;life=0.30;hue=e.kind==='light'?IVORY:[0.78,0.74,0.66];heavy=false}
      else if(e.type==='launch-ship'){R=max(7.5,sparkReach(e.energy??6e6)*1.3);life=0.55;hue=SIDE_HUE[e.side??0];heavy=false}
      else if(e.type==='heart-dark'||e.type==='planet-broken'){R=18.0;life=0.95;hue=WARN;heavy=true}
      else continue

      const hot=heavy&&!calm&&brightAt.length<BRIGHT_CAP
      if(hot)brightAt.push(simTime)
      bursts.push({at:e.at,hue,age:0,life,R,hot,kind:e.type})
      if(bursts.length>maxBursts)bursts.shift()
    }
  }

  function ensureFar(seed,s){
    if(!farDraw||farSeed!==seed||s!==farWorld){
      farWorld=s
      farSeed=seed
      farDraw=makeFar({seed,many:COUNT,hue:i=>SIDE_HUE[s.fighters[i]?.side??homeSide(i)]})
    }
  }

  function ensureGridMeshed(view,p){
    if(!p||p.broken||!p.grid)return
    if(!initializedGrids.has(p.grid)){
      initializedGrids.add(p.grid)
      view.dawn?.(p.grid,max(0,p.worldIndex))
    }
    if(p.dirty&&p.dirty.size>0){
      view.mark?.(p.grid,p.dirty) // view.mjs mark() empties the set once the touched chunks are queued
    }
    view.work?.(p.grid,phone?8:18)
  }

  // Build the ground of every whole planet a few chunks a frame from the first frame of a match, instead of the whole
  // 144x80x144 island in one frame (that stalled every match start). Returns true once every island is built.
  const meshDone=new WeakSet()
  const MESH_PER_FRAME=phone?4:6
  function prepare(view,s){
    let all=true
    for(let k=0;k<s.planets.length;k++){
      const p=s.planets[k]
      if(!p||p.broken||!p.grid||meshDone.has(p.grid))continue
      if(!initializedGrids.has(p.grid)){
        initializedGrids.add(p.grid)
        view.dawn?.(p.grid,max(0,p.worldIndex))
      }
      const n=view.work?.(p.grid,MESH_PER_FRAME)
      if(typeof n!=='number'||n<MESH_PER_FRAME)meshDone.add(p.grid)
      else all=false
    }
    return all
  }

  function drawHeart(view,ink,p,base,time,lamps){
    const at=sub([p.top[0]+p.heartAt[0],p.top[1]+p.heartAt[1],p.top[2]+p.heartAt[2]],base)
    const hue=SIDE_HUE[p.owner>=0?p.owner:0]
    const pulse=calm?1:0.86+0.14*sin(time*2.2)
    // A crystal made of light over the real voxel bronze plinth: an eight-faced star of glowing edges, no block.
    const spin=calm?0:time*0.45
    if(p.heartAlive){
      const cs=cos(spin),sn=sin(spin),cy=at[1]+5.2,r=1.6,hgt=2.3
      const e0=[at[0]+cs*r,cy,at[2]+sn*r],e1=[at[0]-sn*r,cy,at[2]+cs*r],e2=[at[0]-cs*r,cy,at[2]-sn*r],e3=[at[0]+sn*r,cy,at[2]-cs*r]
      const top=[at[0],cy+hgt,at[2]],bot=[at[0],cy-hgt,at[2]]
      const k8=(0.45+0.55*p.heartHp)
      const cr=hue[0]*1.3*k8,cg=hue[1]*1.3*k8,cb=hue[2]*1.3*k8
      for(const e of [e0,e1,e2,e3]){view.glow(top,e,0.09,4,cr,cg,cb);view.glow(bot,e,0.09,4,cr,cg,cb)}
      view.glow(e0,e1,0.07,4,cr,cg,cb);view.glow(e1,e2,0.07,4,cr,cg,cb);view.glow(e2,e3,0.07,4,cr,cg,cb);view.glow(e3,e0,0.07,4,cr,cg,cb)
    }
    if(p.heartAlive){
      const k=(0.45+0.55*p.heartHp)*pulse
      ink.bead([at[0],at[1]+6.6,at[2]],1.5*k,hue,1.5*k)
      ink.line([at[0],at[1]+2.2,at[2]],[at[0],at[1]+20*p.heartHp+5,at[2]],0.42,hue,0.95*k)
      view.shell([at[0],at[1]+6.4,at[2]],2.6*k,hue,0.35*k)
      const n=phone?12:20
      ink.curve(u=>[at[0]+cos(u*2*PI)*8.2,at[1]+1.8,at[2]+sin(u*2*PI)*8.2],n,0.14,hue,0.85*k)
      ink.curve(u=>[at[0]+cos(u*2*PI+(calm?0:time*0.5))*4.6,at[1]+6.4+sin(u*4*PI)*0.55,at[2]+sin(u*2*PI+(calm?0:time*0.5))*4.6],n,0.10,IVORY,0.85*k)
      lamps.push({at:[at[0],at[1]+8,at[2]],power:220*k,color:hue})
    }
    // 20-second Planet Break Warning beacon!
    if(p.breaking){
      const w=min(1,p.breaking.elapsed/p.breaking.warn)
      const beat=calm?1:0.65+0.35*sin(time*4.5) // <= 2.25 Hz
      ink.line([at[0],at[1]+2,at[2]],[at[0],at[1]+110+w*200,at[2]],1.3+w*1.9,WARN,1.75*beat)
      ink.curve(u=>[at[0]+cos(u*2*PI)*(12+w*38),at[1]+3.5,at[2]+sin(u*2*PI)*(12+w*38)],20,0.36,WARN,1.35*beat)
      view.shell([at[0],at[1]+6,at[2]],8+w*16,WARN,0.55*beat)
      lamps.push({at:[at[0],at[1]+16,at[2]],power:460*beat,color:WARN})
    }
  }

  // Light crystals live in the real voxel grid (`p.grid`), so here we add subtle light glints on crystal veins only!
  function drawCrystalGlints(ink,p,base,eyeLocal){
    const step=phone?2:1
    for(let n=0;n<p.nodes.length;n+=step){
      const nd=p.nodes[n]
      if(nd.mined||nd.kind!=='light')continue
      const at=sub([p.top[0]+nd.localPos[0],p.top[1]+nd.localPos[1]+1.3,p.top[2]+nd.localPos[2]],base)
      if(dist3(at,eyeLocal)>130)continue
      ink.bead(at,0.42,p.owner===0?SIDE_HUE[0]:IVORY,0.9)
    }
  }

  // Cohesive multi-part starship aligned with its real flight heading (not disconnected cubes!)
  // Read the road by its age. Only a real delivery draws a trace.
  function drawLanes(view,ink,s,cam,base,eye,lamps){
    const d=s.stats.day
    if(!d)return
    for(const r of d.arks){
      const tint=SIDE_HUE[r.side],point=sub(r.worldPos,base)
      const hoist=r.carryingBody>=0
      if(cam.overview){
        let force=0
        for(const t of d.trails)if(t.to===r.side)force+=max(0,1-(s.time-t.at)/180)
        if(force>0){
          const travel=u=>{
            const a=s.arch.sample(.5+(r.side-.5)*u)
            a[1]+=(r.side?1:-1)*(540+sin(PI*u)*980)
            return sub(a,base)
          }
          ink.curve(travel,phone?14:22,75+min(120,force*35),tint,min(.89,.28*force))
          if(!calm){
            for(let n=0;n<min(4,Math.ceil(force));n++){
              const a=(s.time*.105+n*.31)%1
              ink.bead(travel(a),215,tint,1.3*sin(PI*a)*min(1,force))
            }
          }
        }
        if(!r.built||r.target<0)continue
        ink.bead(point,545,tint,1.7)
        const span=hoist?1340:890
        ink.curve(u=>[point[0]+span*cos(2*PI*u),point[1]+span*sin(2*PI*u),point[2]],16,110,CRADLE_HUE,1.6)
        continue
      }
      if(!r.built||dist3(point,eye)>740)continue
      const [x,y,z]=point
      const pulse=calm?0:.12*sin(s.time*1.6)
      const strength=min(1,r.charge/1e7)
      const spin=calm?0:s.time*.48
      const lamp=[x,y+1.6+pulse,z]
      view.cube(x,y+.43,z,1.1,0,0,0,1,paints.steel,18,12,8)
      for(let j=0;j<4;j++){
        const a=spin+PI*(.5*j+.25),u=cos(a),v=sin(a)
        const wing=[x+u*2.15,y+.89+pulse,z+v*2.15]
        const bottom=[x+u*1.06,y-.88,z+v*1.06]
        view.cube(...wing,.69,0,sin(-a*.5),0,cos(-a*.5),paints.glassWarm,27,6*j,8)
        ink.line(lamp,wing,.105,CRADLE_HUE,.72)
        ink.line(wing,bottom,.065,tint,.81)
        ink.bead(bottom,.14,tint,.92)
      }
      ink.bead(lamp,.58+.38*strength,CRADLE_HUE,.68+strength)
      ink.curve(u=>[x+cos(u*2*PI)*1.5,y-.62,z+sin(u*2*PI)*1.5],20,.088,tint,.92)
      // The old color and the new color share one lantern. The open
      // arches are separate while there's a choice. They wind around the
      // passenger only once they accept, and disappear at the dock.
      const call=d.welcome?.calls[r.side]
      if(call&&dist3(point,eye)<105){
        const from=SIDE_HUE[homeSide(call.i)],travel=!!call.yes
        const light=travel?.88:.64, radius=travel?2.85:3.45
        for(let j=0;j<2;j++){
          const dye=j?tint:from,way=j?1:-1
          const path=u=>{
            const a=spin*way*.44+PI*j+u*PI*(travel?1.75:.79)
            return [x+radius*cos(a),y+(travel?-1+4.9*u:.08+2.85*sin(u*PI)),z+radius*sin(a)]
          }
          ink.curve(path,phone?10:18,.079,dye,light)
          ink.bead(path(travel?.98:Math.min(1,(s.time-call.at)/14)),.19,dye,1.16)
        }
      }
      if(hoist)view.shell([x,y+2.4,z],2.48,tint,.14)
      lamps.push({at:lamp,power:15+42*strength,color:tint})
    }
    if(cam.overview)return
    for(const q of d.fall){
      const point=sub(q.at,base)
      if(dist3(point,eye)>240)continue
      const [x,y,z]=point
      view.cube(x,y+.51,z,1,0,.38,0,.925,q.metalKg?paints.steel:paints.slab,12,4,8)
      ink.bead([x,y+1.3,z],.19,CRADLE_HUE,1.3)
    }
  }

  function drawShip(view,ink,s,sh,base,time,overview,lamps){
    if(sh.destroyed)return
    const at=sub(sh.worldPos,base)
    const hue=SIDE_HUE[sh.side]
    if(overview){
      const scale=sh.hasCradle?940:700
      ink.bead(at,scale,hue,2.2)
      if(sh.hasCradle){
        ink.bead(at,scale*0.58,CRADLE_HUE,2.5)
        ink.curve(u=>[at[0]+cos(u*2*PI)*scale*1.9,at[1]+sin(u*2*PI)*scale*1.9,at[2]],14,130,CRADLE_HUE,1.25)
      }
      if(sh.zone==='space'){
        const tailU=max(0,min(1,sh.u-bearing(sh)*.055))
        s.arch.sample(tailU,sh.spaceLat,sh.spaceAlt,archTail)
        subOut(tmpA,archTail,base)
        ink.line(at,tmpA,scale*0.48,hue,1.25)
      }
      return
    }

    // Real heading vector (tangent along the voyage arch in space, or oriented outward on planet)
    let fx=1,fy=0,fz=0
    if(sh.zone==='space'){
      const du=bearing(sh)*.008
      s.arch.sample(sh.u+du,sh.spaceLat,sh.spaceAlt,archAhead)
      const dx=archAhead[0]-sh.worldPos[0],dy=archAhead[1]-sh.worldPos[1],dz=archAhead[2]-sh.worldPos[2]
      const l=hypot(dx,dy,dz)||1
      fx=dx/l;fy=dy/l;fz=dz/l
    }else{
      fx=sh.side===0?0.85:-0.85;fz=sh.side===0?-0.52:0.52
    }
    const hl=hypot(fx,fz)||1,rx=-fz/hl,rz=fx/hl
    const q=yawQuat(fx,fz)
    const prog=sh.built?1:max(0.15,sh.progress)
    const hullLen=sh.hasCradle?13.5:10.4
    const bodyW=sh.hasCradle?2.65:2.1

    // Overlapping tapered fuselage spine (flag=8 keeps crisp starship plates even with smooth-city active!)
    const segs=max(3,Math.round(prog*9))
    for(let r=0;r<segs;r++){
      const u=(r/(9-1))-0.5
      const taper=1-abs(u)*1.18
      const sz=max(0.95,bodyW*taper)
      const px=at[0]+fx*u*hullLen,py=at[1]+fy*u*hullLen+0.35*taper,pz=at[2]+fz*u*hullLen
      const mat=r===0||r===segs-1?paints.glassEdge:(r%2===0?paints.steel:paints.slab)
      view.cube(px,py,pz,sz,q[0],q[1],q[2],q[3],mat,sh.built?24:8,r*23,8)
    }
    // Dorsal bridge & side outrigger nacelles once frame passes 40%
    if(prog>0.38){
      view.cube(at[0]+fx*1.4,at[1]+1.55,at[2]+fz*1.4,bodyW*0.62,q[0],q[1],q[2],q[3],paints.glassWarm,sh.built?85:20,77,8)
      const wingSpan=sh.hasCradle?4.4:3.4
      for(const side of [-1,1]){
        const nx=at[0]-fx*1.8+rx*side*wingSpan,ny=at[1]+0.25,nz=at[2]-fz*1.8+rz*side*wingSpan
        view.cube(nx,ny,nz,1.15,q[0],q[1],q[2],q[3],paints.steel,sh.built?38:12,side>0?11:22,8)
        // Swept glowing light-wing ribs joining fuselage to nacelle
        ink.line([at[0]+fx*2.2,at[1]+0.3,at[2]+fz*2.2],[nx,ny,nz],0.24,hue,1.25)
        ink.line([at[0]-fx*hullLen*0.42,at[1]+0.1,at[2]-fz*hullLen*0.42],[nx,ny,nz],0.18,hue,1.0)
        if(sh.zone==='space'){
          // Twin nacelle ion plumes!
          const tx=nx-fx*14,ty=ny-fy*14,tz=nz-fz*14
          view.glow([nx,ny,nz],[tx,ty,tz],0.58,4,hue[0]*1.8,hue[1]*1.8,hue[2]*1.8)
          view.glow([nx,ny,nz],[nx-fx*6,ny-fy*6,nz-fz*6],0.22,6,2.1,2.0,1.9)
        }
      }
      // Luminous keel spine
      ink.line([at[0]-fx*hullLen*0.55,at[1]-0.2,at[2]-fz*hullLen*0.55],[at[0]+fx*hullLen*0.58,at[1]+0.1,at[2]+fz*hullLen*0.58],0.26,hue,1.25)
    }
    // Golden Cradle Sanctuary dome & ring inside a Cradle Ship!
    if(sh.hasCradle&&prog>0.55){
      const n=phone?12:18
      ink.curve(u=>[at[0]+cos(u*2*PI)*4.0,at[1]+1.8,at[2]+sin(u*2*PI)*4.0],n,0.18,CRADLE_HUE,1.45)
      view.shell([at[0],at[1]+1.5,at[2]],4.2,CRADLE_HUE,0.28)
    }
    // Main engine plasma drive & hull glow in space
    if(sh.zone==='space'){
      const tail=[at[0]-fx*22,at[1]-fy*22,at[2]-fz*22]
      view.glow([at[0]-fx*hullLen*0.5,at[1],at[2]-fz*hullLen*0.5],tail,1.05,5,hue[0]*1.7,hue[1]*1.7,hue[2]*1.7)
      lamps.push({at,power:150,color:hue})
    }
  }

  function drawFighters(view,ink,s,cam,base,eyeLocal,viewerSide,dt){
    farActive.length=0
    const overview=cam.overview
    const inSpace=cam.inSpace

    for(let i=0;i<s.fighters.length;i++){
      const f=s.fighters[i]
      if(f.state==='aboard')continue
      const at=sub(f.worldPos,base)
      const hue=SIDE_HUE[f.side]

      if(overview){
        if(f.zone!=='space'||f.state!=='up')continue
        ink.bead(at,380,hue,1.75)
        const tailU=max(0,min(1,f.u-bearing(f)*.026))
        s.arch.sample(tailU,f.spaceLat,f.spaceAlt,archTail)
        subOut(tmpA,archTail,base)
        ink.line(at,tmpA,160,hue,0.95)
        continue
      }

      const dEye=dist3(at,eyeLocal)
      if(dEye>700)continue

      if(!inSpace){
        // Real articulated posed Chimeras via games/far.mjs (soles flush with voxel ground via FEET=2.2!)
        const p=farProxies[i]
        const stanceY=f.state==='down'||f.state==='carried'?1.15:FEET
        p.at[0]=at[0];p.at[1]=at[1]+stanceY;p.at[2]=at[2]
        p.shown=1
        const pf=p.f
        pf.v[0]=f.v[0];pf.v[1]=f.v[1];pf.v[2]=f.v[2]
        pf.face[0]=f.face[0];pf.face[1]=0;pf.face[2]=f.face[2]
        pf.out=f.state==='down'||f.state==='carried'
        pf.guard=f.guarding?f.guardAge:-1
        pf.act=f.strikeAnim>0?{kind:'strike',live:true,age:0.1,ready:0.1}:f.carryingBody>=0?{kind:'grab',live:false,age:0,ready:0.1}:null
        pf.hold=f.carryingBody>=0?{to:f.carryingBody}:null
        pf.down=f.stagger>0?f.stagger:0
        pf.gather=f.gathering||f.siphoning||f.breaking
        farActive.push(p)
      }else if(f.state==='up'){
        // In open space (where people/body.mjs pass isn't invoked by view.mjs), render sleek glowing flight silhouettes & wakes!
        const dir=bearing(f)
        s.arch.sample(f.u+dir*0.004,f.spaceLat,f.spaceAlt,archAhead)
        const dx=archAhead[0]-f.worldPos[0],dy=archAhead[1]-f.worldPos[1],dz=archAhead[2]-f.worldPos[2]
        const l=hypot(dx,dy,dz)||1,ux=dx/l,uy=dy/l,uz=dz/l
        ink.bead(at,0.95,hue,1.5)
        ink.bead(at,0.42,IVORY,1.8)
        view.glow(at,[at[0]-ux*14,at[1]-uy*14,at[2]-uz*14],0.55,5,hue[0]*1.5,hue[1]*1.5,hue[2]*1.5)
        view.glow(at,[at[0]-ux*7,at[1]-uy*7,at[2]-uz*7],0.16,6,1.8,1.8,1.9)
      }else{
        // Downed body adrift in space
        ink.bead(at,0.75,hue,0.85)
      }

      // Faint 300 m glow for downed teammates (visible to own side or spectator!)
      if(f.state==='down'&&(viewerSide<0||viewerSide===f.side)&&dEye<=BODY_GLOW_RANGE){
        const fade=max(0,1-dEye/BODY_GLOW_RANGE)
        const pulse=calm?0.65:0.45+0.35*sin(s.time*2.6+f.i)
        ink.bead([at[0],at[1]+1.1,at[2]],0.62,hue,0.65*fade*pulse)
        ink.curve(u=>[at[0]+cos(u*2*PI)*2.0,at[1]+0.6,at[2]+sin(u*2*PI)*2.0],12,0.07,hue,0.45*fade*pulse)
      }

      if(f.state==='up'){
        // Guard barrier shell (smooth translucent sphere, never blocky)
        if(f.guarding){
          const fresh=max(0,1-f.guardAge/0.12)
          view.shell([at[0],at[1]+1.4,at[2]],2.3,hue,0.38+0.6*fresh)
        }
        // Gathering / overload aura ring
        if(f.vessel||f.gathering||f.door>0.08){
          const auraR=f.vessel?2.8:1.55+f.door*0.4
          const k=f.vessel?1.8:0.75+0.55*f.door
          ink.curve(u=>[at[0]+cos(u*2*PI)*auraR,at[1]+0.4,at[2]+sin(u*2*PI)*auraR],12,0.08,f.vessel?IVORY:hue,k)
        }
        // Subtle side-identification ground ring so two teams read clearly at a glance
        if(!inSpace&&dEye<180){
          ink.curve(u=>[at[0]+cos(u*2*PI)*1.15,at[1]+0.15,at[2]+sin(u*2*PI)*1.15],10,0.05,hue,0.62)
        }
        // Carried stone or metal crate rides cleanly beside the miner (flag=8 keeps crisp metal/stone crate)
        if(f.carry.metalKg>0||f.carry.stoneKg>0){
          const cx=at[0]-f.face[2]*1.05,cy=at[1]+1.25,cz=at[2]+f.face[0]*1.05
          view.cube(cx,cy,cz,0.68,0,0.2,0,0.98,f.carry.metalKg>0?paints.steel:paints.stone,14,f.i,8)
        }
        // Subtle luminous tether when carrying a fallen mate home (reads clearly from director camera!)
        if(f.carryingBody>=0){
          const held=s.fighters[f.carryingBody]
          if(held){
            const hAt=sub(held.worldPos,base)
            const bondHue=held.side===f.side?hue:WARN
            ink.line([at[0],at[1]+1.6,at[2]],[hAt[0],hAt[1]+0.4,hAt[2]],0.14,bondHue,1.15)
          }
        }
        // Active siphon or planet-break channel beam into the Heart
        if((f.siphoning||f.breaking)&&f.zone==='planet'){
          const p=s.planets[f.planet]
          const hAt=sub([p.top[0]+p.heartAt[0],p.top[1]+p.heartAt[1]+5.5,p.top[2]+p.heartAt[2]],base)
          const a=[at[0],at[1]+1.6,at[2]]
          view.glow(a,hAt,f.breaking?0.85:0.36,4,f.breaking?WARN[0]*1.8:hue[0]*1.5,f.breaking?WARN[1]*1.8:hue[1]*1.5,f.breaking?WARN[2]*1.8:hue[2]*1.5)
          view.glow(a,hAt,f.breaking?0.24:0.10,6,2.2,2.1,1.9)
        }
      }
    }

    if(!inSpace&&!overview&&farActive.length>0){
      ensureFar(s.seed,s)
      farDraw(farActive,s.time,dt)
      attire.wear(show,farActive,s,ink,base,eyeLocal)
    }else{
      hideFolk()
    }
  }

  function drawCombatFX(view,ink,base,eyeLocal,lamps,dt,overview){
    // Live weapon beams (multi-layer plasma + white-hot core)
    for(let i=beams.length-1;i>=0;i--){
      const b=beams[i]
      b.age+=dt
      if(b.age>=b.life){beams.splice(i,1);continue}
      const k=1-b.age/b.life
      subOut(tmpA,b.from,base);subOut(tmpB,b.toPos,base)
      const wScale=overview?340:1
      const flare=calm?0.45:1 // calm: beams stay a soft line, no bright head
      view.glow(tmpA,tmpB,b.width*wScale*(1.4+0.6*k),4,b.hue[0]*2.2*k*flare,b.hue[1]*2.2*k*flare,b.hue[2]*2.2*k*flare)
      if(!calm)view.glow(tmpA,tmpB,b.width*wScale*0.35*k,6,2.4*k,2.3*k,2.1*k)
      ink.bead(tmpB,b.width*wScale*1.8*k,b.hue,1.8*k*flare)
    }

    // Live combat sparks, shockwave rings, and capped bright flashes (<= 3/s, 0 in calm!)
    for(let i=bursts.length-1;i>=0;i--){
      const b=bursts[i]
      b.age+=dt
      if(b.age>=b.life){bursts.splice(i,1);continue}
      const u=b.age/b.life,k=(1-u)*(1-u)
      const at=sub(b.at,base)
      if(overview){
        // Mid-air clashes & ship explosions glow brightly between the two worlds in overview mode!
        if(b.kind!=='mid-air-clash'&&b.kind!=='ship-destroyed'&&b.kind!=='ship-hit'&&b.kind!=='planet-broken')continue
        const R=b.R*135*(0.35+0.65*u)
        ink.bead(at,R*0.65,b.hue,1.9*k)
        ink.curve(q=>[at[0]+cos(q*2*PI)*R,at[1]+sin(q*2*PI)*R,at[2]],14,R*0.09,b.hot?IVORY:b.hue,1.4*k)
        continue
      }
      const d=dist3(at,eyeLocal)
      if(d>900)continue
      const R=b.R*(0.28+0.72*(1-(1-u)*(1-u)*(1-u)))
      // Only a capped bright burst (at most three a second, none in calm) flares, rings and throws rays.
      // Everything else is a soft glow that swells and fades: no flash.
      if(!b.hot){
        view.glow(at,at,R*0.8,0,b.hue[0]*k*0.35,b.hue[1]*k*0.35,b.hue[2]*k*0.35)
        continue
      }
      view.glow(at,at,R*1.1,0,b.hue[0]*k*0.65,b.hue[1]*k*0.65,b.hue[2]*k*0.65)
      view.glow(at,at,R*0.6*(1-u),0,1.7*k,1.45*k,1.1*k)
      lamps.push({at,power:min(380,R*32)*k,color:b.hue})
      if(b.R>=3.5){
        view.shell(at,R,b.hue,0.55*k)
      }
      // Radial spark streaks
      const rays=phone?4:7
      for(let r=0;r<rays;r++){
        const a=r/rays*2*PI+b.R*1.7
        const elev=sin(r*2.3)*0.5
        const vx=cos(a),vy=elev,vz=sin(a)
        const p0=[at[0]+vx*R*0.45,at[1]+vy*R*0.45,at[2]+vz*R*0.45]
        const p1=[at[0]+vx*R*(1.0+0.55*u),at[1]+vy*R*(1.0+0.55*u),at[2]+vz*R*(1.0+0.55*u)]
        view.glow(p0,p1,0.11*(1-u)*sqrt(b.R),7,b.hue[0]*1.9*k,b.hue[1]*1.9*k,b.hue[2]*1.9*k)
      }
    }
  }

  // The street renderer knows the home cities only. A landing has its
  // own sun and grid, even when a small card reuses an existing sky slot.
  // Let the voxel renderer own those frames, from meshing to the last pass.
  function draw(view,s,cam,dt){
    const first=view.old??view,town=first.smooth
    if(!town||!s.stats.day||cam.planetIndex<2)return paint(view,s,cam,dt)
    // The street can still be holding pieces from its previous frame.
    town.prepare?.({grid:null})
    first.smooth=null
    try{return paint(view,s,cam,dt)}
    finally{first.smooth=town}
  }

  function paint(view,s,cam,dt){
    hideDragon()
    // Feed real planet-break states to planet.glsl.mjs so broken planets shatter into 22 glowing wedges!
    const dome=sphereSet(view.gl,s,cam,worlds)
    brokenList.length=dome.sky.length
    brokenList.fill(null)
    for(let k=0;k<s.planets.length;k++){
      const p=s.planets[k]
      if(dome.slots[k]>=0&&p.crack)brokenList[dome.slots[k]]=p.crack
    }
    feedBroken(brokenList,by=>by>=0&&s.fighters[by]?SIDE_HUE[s.fighters[by].side]:[1.5,0.7,0.3])

    // Ensure active planet's real voxel grid is meshed & updated when mined!
    const activePlanet=!cam.inSpace&&!cam.overview&&cam.planetIndex>=0?s.planets[cam.planetIndex]:null
    if(activePlanet&&!activePlanet.broken){
      ensureGridMeshed(view,activePlanet)
    }

    view.begin()
    const ink=inks(view)
    const lamps=[]
    const base=cam.base??[0,0,0]
    const eyeLocal=sub(cam.eye,base)
    if(dome.extra.length)outlying(view,ink,dome.extra,base)
    const viewerSide=s.seat>=0?s.fighters[s.seat].side:-1

    if(cam.overview){
      // Luminous corridor arch between both worlds + hearts from orbit
      const steps=phone?18:30
      ink.curve(u=>{
        s.arch.sample(u,0,0,archPt)
        return [archPt[0]-base[0],archPt[1]-base[1],archPt[2]-base[2]]
      },steps,95,[0.55,0.72,0.95],0.28)
      for(let k=0;k<s.planets.length;k++){
        const p=s.planets[k]
        if(p.heartAlive&&!p.broken){
          const hAt=sub([p.top[0],p.top[1]+260,p.top[2]],base)
          ink.bead(hAt,950,SIDE_HUE[p.owner>=0?p.owner:0],1.5)
        }
      }
    }else{
      for(let k=0;k<s.planets.length;k++){
        const p=s.planets[k]
        if(p.broken)continue
        if(dist3(cam.eye,p.top)>2500)continue
        drawHeart(view,ink,p,base,s.time,lamps)
        if(dist3(cam.eye,p.top)<260)showGift(ink,s,p,base,SIDE_HUE,calm,phone)
        drawCrystalGlints(ink,p,base,eyeLocal)
        // Shipyard pad beacon ring
        const yAt=sub([p.top[0]+p.yardAt[0],p.top[1]+p.yardAt[1],p.top[2]+p.yardAt[2]],base)
        ink.curve(u=>[yAt[0]+cos(u*2*PI)*9.8,yAt[1]+0.4,yAt[2]+sin(u*2*PI)*9.8],16,0.13,SIDE_HUE[p.owner>=0?p.owner:0],0.62)
      }
    }

    // Draw cohesive multi-part ships
    for(let k=0;k<s.ships.length;k++){
      drawShip(view,ink,s,s.ships[k],base,s.time,cam.overview,lamps)
    }

    // Draw articulated Chimeras (via makeFar on planets, glowing flight silhouettes in space)
    drawLanes(view,ink,s,cam,base,eyeLocal,lamps)
    lights(view,ink,s,cam,base,calm,phone,paints)
    drawSquare(view,ink,s,cam,base,lamps,calm,phone,paints)
    drawStand(view,ink,s,cam,base,lamps,calm,phone,SIDE_HUE)
    drawFighters(view,ink,s,cam,base,eyeLocal,viewerSide,dt)

    // Draw spilled light motes (on planets and in open space!)
    if(!cam.overview){
      for(let m=0;m<s.motes.length;m++){
        const mt=s.motes[m]
        if(mt.zone==='planet'){
          const p=s.planets[mt.planet]
          const at=sub([p.top[0]+mt.localPos[0],p.top[1]+mt.localPos[1]+1.0,p.top[2]+mt.localPos[2]],base)
          if(dist3(at,eyeLocal)<180)ink.bead(at,0.45,IVORY,1.2)
        }else if(cam.inSpace){
          s.arch.sample(mt.u,mt.spaceLat??0,mt.spaceAlt??0,archPt)
          const at=sub(archPt,base)
          if(dist3(at,eyeLocal)<350)ink.bead(at,0.65,IVORY,1.3)
        }
      }
    }

    // Draw live beams, sparks, shockwave shells, and capped bright flashes!
    drawCombatFX(view,ink,base,eyeLocal,lamps,dt,cam.overview)

    away(view,show,show.on&&activePlanet?attire.sheet:null,()=>view.draw({
      inSpace:cam.inSpace,
      worlds:dome.sky,
      eye:cam.eye,
      base,
      f:cam.f,
      r:cam.r,
      fov:cam.fov,
      time:s.time,
      city:dome.city,
      grid:activePlanet&&!activePlanet.broken?activePlanet.grid:null,
      lamps,
      calm,
      crisp:true,
      blur:0,
      inside:!cam.inSpace,
    }),horizon(view.gl,activePlanet,phone),dome.sky!==worlds)
  }

  return {hear,draw,reset,prepare}
}
