// Planet loader, real 144x80x144 voxel ground deposits (rendered natively by view.mjs),
// persistent scars/history, terrain height queries, and clean extension seams.
//
// Extension seams left clean (not built now):
//   1. Third contested planet: pass 3+ planet specs in `planets` with `role: 'contested'`.
//   2. Peoples with own physics (machines, humans, dragons): pass `kin` profile per side.
//   3. Custom home planet from one small file: pass plain object to `loadPlanetSpec(spec)`.
import {
  worlds,mediumOf,makeGrid,materialOf,lots,dice,
  GRID_X,GRID_Y,GRID_Z,GRID_CELL,paints,CRUISE,BOOST
} from './reuse.mjs'

const {floor,max,min,abs,hypot,cos,sin,PI}=Math

export {GRID_X,GRID_Y,GRID_Z,GRID_CELL}
// Real block mass using arena.mjs's own thin-slab formula: density * cell^2 * 0.02 kg.
export const blockKg=matId=>materialOf(matId&7).density*GRID_CELL*GRID_CELL*0.02
export const STONE_MAT=paints.stone       // low3 = 6 (stone) -> 216 kg per mined block
export const METAL_MAT=paints.steel       // low3 = 5 (steel) -> 628 kg per mined block
export const LIGHT_MAT=paints.glassWarm   // low3 = 1 (glass) -> glowing crystal vein holding LIGHT_VEIN_J
export const HEART_MAT=paints.bronze      // low3 = 4 (bronze) -> heart plinth
export const STONE_BLOCK_KG=blockKg(STONE_MAT)
export const METAL_BLOCK_KG=blockKg(METAL_MAT)
export const LIGHT_VEIN_J=8e6             // 8 MJ per real crystal cell in the ground

// Playable surface cap radius: 420 m so enemy bodies can genuinely be carried & hidden beyond the 300 m teammate glow.
// The middle ~100 m is the island in the real 144x80x144 voxel grid; beyond it is the level sea of the world (seaAt).
export const PLANET_PLAY_RADIUS=420

// Seam 2: Peoples with their own physics (Chimera default; machines/humans/dragons slot in here later).
export function defaultKin(overrides=null){
  const base={
    key:'chimera',
    massScale:1,
    dragScale:1,
    groundSpeed:CRUISE*0.48,   // ~27.8 m/s on foot
    airSpeed:BOOST*0.42,       // ~126 m/s boosted flight
    gatherRate:1,
    buildRate:1,
    canFly:true,
    canBuild:true,
    canCarry:true,
    chargeCapScale:1,
  }
  return Object.freeze(overrides&&typeof overrides==='object'?{...base,...overrides}:base)
}

const finite3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)
const clamp=(x,lo,hi)=>x<lo?lo:x>hi?hi:x

// Seam 3: Load a planet (home or contested) from one small plain file/object.
export function loadPlanetSpec(spec,fallbackIndex=0){
  const base=typeof spec==='number'
    ? worlds[clamp(floor(spec),0,worlds.length-1)]
    : typeof spec==='string'
      ? (worlds.find(w=>w.key===spec||w.name.toLowerCase()===spec.toLowerCase())??worlds[fallbackIndex])
      : worlds[clamp(fallbackIndex,0,worlds.length-1)]
  const raw=spec&&typeof spec==='object'?spec:{}
  const R=Number.isFinite(raw.R)?clamp(raw.R,1200,20000):base.R
  const top=finite3(raw.top)?[...raw.top]:[...base.top]
  const at=finite3(raw.at)?[...raw.at]:[top[0],top[1]-R,top[2]]
  const key=typeof raw.key==='string'&&raw.key.trim()?raw.key.trim().slice(0,32):base.key
  const name=typeof raw.name==='string'&&raw.name.trim()?raw.name.trim().slice(0,40):base.name
  const role=raw.role==='contested'?'contested':'home'
  const gravity=Number.isFinite(raw.gravity)?clamp(raw.gravity,0.25,3.5):base.gravity
  const air=Number.isFinite(raw.air)?clamp(raw.air,200,2500):base.air
  const seed=Number.isSafeInteger(raw.seed)?raw.seed:base.seed
  const heartAt=finite3(raw.heartAt)?[...raw.heartAt]:[0,4,0]
  const yardAt=finite3(raw.yardAt)?[...raw.yardAt]:[34,2,0]
  const heartLightJ=Number.isFinite(raw.heartLightJ)?max(0,raw.heartLightJ):1.6e8
  const deposits={
    stoneBlocks:Number.isSafeInteger(raw.deposits?.stoneBlocks)?clamp(raw.deposits.stoneBlocks,20,300):120,
    metalBlocks:Number.isSafeInteger(raw.deposits?.metalBlocks)?clamp(raw.deposits.metalBlocks,16,240):72,
    lightVeins:Number.isSafeInteger(raw.deposits?.lightVeins)?clamp(raw.deposits.lightVeins,8,120):36,
  }
  const scar=raw.scar&&typeof raw.scar==='object'?Object.freeze({...raw.scar}):null
  const history=Array.isArray(raw.history)?Object.freeze(raw.history.filter(l=>typeof l==='string'&&l.trim()).slice(-16)):Object.freeze([])
  return Object.freeze({
    ...base,key,name,role,top:Object.freeze(top),at:Object.freeze(at),R,gravity,air,seed,
    sea:finite3(raw.sea)?Object.freeze([...raw.sea]):base.sea,
    land:finite3(raw.land)?Object.freeze([...raw.land]):base.land,
    sky:finite3(raw.sky)?Object.freeze([...raw.sky]):base.sky,
    glow:finite3(raw.glow)?Object.freeze([...raw.glow]):base.glow,
    ...(role==='contested'&&fallbackIndex>=3?{cloud:raw.cloud,ring:raw.ring}:{}),
    heartAt:Object.freeze(heartAt),
    yardAt:Object.freeze(yardAt),
    heartLightJ,
    deposits:Object.freeze(deposits),
    scar,
    history,
  })
}

// Convert local grid coordinates (gx, gy, gz) to planet-cap metres relative to planet.top (matches view.mjs).
export const gridToLocal=(gx,gy,gz)=>[
  (gx+0.5-GRID_X/2)*GRID_CELL,
  (gy+0.5)*GRID_CELL,
  (gz+0.5-GRID_Z/2)*GRID_CELL,
]

export const localToGrid=(lx,ly,lz)=>[
  floor(lx/GRID_CELL+GRID_X/2),
  floor(ly/GRID_CELL),
  floor(lz/GRID_CELL+GRID_Z/2),
]

// The sea around the island. Inside a world's air the ground is level under everybody and the sea is at nought wherever
// you go; the world curves away only in the picture (layers.mjs). So off the island you stand on the water at 0 m, no step.
export const seaAt=(p,lx,lz)=>0

// Query the real ground surface Y (in metres) at local (lx, lz): the top of the voxel column, or the level sea.
// Mined holes really lower the terrain; off the island (and outside the voxel patch) it is the same sea, no step.
export function groundHeightAt(p,lx,lz){
  const gx=floor(lx/GRID_CELL+GRID_X/2)
  const gz=floor(lz/GRID_CELL+GRID_Z/2)
  if(gx<0||gx>=GRID_X||gz<0||gz>=GRID_Z)return seaAt(p,lx,lz)
  const g=p.grid
  for(let gy=10;gy>=0;gy--){
    if(g.get(gx,gy,gz)!==0)return (gy+1)*GRID_CELL
  }
  return seaAt(p,lx,lz) // a pit dug to the bottom, or the shore: the water
}

// Build a real 144x80x144 voxel ground patch with terraced stone island, heart sanctuary,
// shipyard apron, stone outcrops, steel veins, and glowing light crystal seams.
// Every mined resource is removed from `grid.cells` so what is taken is genuinely missing afterwards.
export function buildPlanetState(specInput,index,seed=1){
  const spec=loadPlanetSpec(specInput,index)
  const medium=mediumOf(spec)
  const grid=makeGrid(GRID_X,GRID_Y,GRID_Z,GRID_CELL)
  const lot=lots((seed^((index+1)*0x45d9f3b)^spec.seed)>>>0)
  const midX=GRID_X/2,midZ=GRID_Z/2
  const yardGx=floor(midX+spec.yardAt[0]/GRID_CELL)
  const yardGz=floor(midZ+spec.yardAt[2]/GRID_CELL)

  // Sculpted island terrain floor (y=0, radius ~52 cells = 104 m) with outer ring terraces
  const groundPaint=index===1?paints.sand:paints.stone
  for(let z=midZ-54;z<=midZ+54;z++){
    for(let x=midX-54;x<=midX+54;x++){
      const dx=x-midX+0.5,dz=z-midZ+0.5,d=hypot(dx,dz)
      const edge=48+4*sin(dx*0.17+index)+3*cos(dz*0.19-index)
      if(d<edge){
        grid.set(x,0,z,d<10?paints.pier:groundPaint)
        // Raised outer stone rim terrace around the sanctuary bowl
        if(d>34&&d<44&&((x+z)&3)!==0)grid.set(x,1,z,groundPaint)
      }
    }
  }

  // Heart sanctuary plinth at center (stepped bronze & bell monument with four corner sanctuary pillars, non-mineable)
  for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){
    const d=hypot(dx,dz)
    if(d<=3.2)grid.set(midX+dx,1,midZ+dz,paints.pier)
    if(d<=1.8)grid.set(midX+dx,2,midZ+dz,HEART_MAT)
  }
  grid.set(midX,3,midZ,paints.bell)
  for(const sx of [-4,4])for(const sz of [-4,4]){
    grid.set(midX+sx,1,midZ+sz,paints.pier)
    grid.set(midX+sx,2,midZ+sz,HEART_MAT)
    grid.set(midX+sx,3,midZ+sz,HEART_MAT)
    grid.set(midX+sx,4,midZ+sz,index===0?paints.glassEdge:paints.bell)
  }

  // Shipyard deck pad (steel & pier apron with twin launch gantry towers)
  for(let dz=-4;dz<=4;dz++)for(let dx=-4;dx<=4;dx++){
    if(hypot(dx,dz)<=4.5)grid.set(yardGx+dx,0,yardGz+dz,paints.slab)
  }
  const gantrySide=index===0?-4:4
  for(const gzOff of [-4,4]){
    grid.set(yardGx+gantrySide,1,yardGz+gzOff,paints.steel)
    grid.set(yardGx+gantrySide,2,yardGz+gzOff,paints.steel)
    grid.set(yardGx+gantrySide,3,yardGz+gzOff,paints.slab)
    grid.set(yardGx+gantrySide,4,yardGz+gzOff,paints.steel)
    grid.set(yardGx+gantrySide,5,yardGz+gzOff,index===0?paints.strip:paints.beacon)
  }

  // If this planet regrew with a scar, carve a dramatic canyon furrow right through the floor!
  if(spec.scar&&Array.isArray(spec.scar.dir)){
    const [sx,,sz]=spec.scar.dir
    const sl=hypot(sx,sz)||1,ux=sx/sl,uz=sz/sl,px=-uz,pz=ux
    for(let t=-42;t<=42;t++){
      for(let w=-1;w<=1;w++){
        const gx=floor(midX+ux*t+px*w),gz=floor(midZ+uz*t+pz*w)
        if(hypot(gx-midX,gz-midZ)>6&&hypot(gx-yardGx,gz-yardGz)>6){
          grid.set(gx,0,gz,0)
          grid.set(gx,1,gz,0)
        }
      }
    }
  }

  // Mineable deposits: each entry corresponds 1-to-1 with a real cell in `grid.cells`!
  const nodes=[]
  const used=new Set()
  const reserve=(gx,gy,gz)=>{if(grid.inside(gx,gy,gz))used.add(grid.at(gx,gy,gz))}
  for(let dz=-5;dz<=5;dz++)for(let dx=-5;dx<=5;dx++)for(let dy=0;dy<6;dy++){
    reserve(midX+dx,dy,midZ+dz)
    reserve(yardGx+dx,dy,yardGz+dz)
  }

  const lightPaint=index===0?paints.glassEdge:LIGHT_MAT
  function placeCluster(kind,matId,count,ringMin,ringMax,clusters){
    let placed=0
    const centers=[]
    for(let c=0;c<clusters;c++){
      const a=(c/clusters)*2*PI+lot.next()*0.7+(kind==='metal'?1.1:kind==='light'?2.2:0)
      const rad=ringMin+lot.next()*(ringMax-ringMin)
      centers.push([floor(midX+cos(a)*rad),floor(midZ+sin(a)*rad)])
    }
    let guard=0
    while(placed<count&&guard++<count*24){
      const [cx,cz]=centers[placed%centers.length]
      const ox=floor((lot.next()-0.5)*11),oz=floor((lot.next()-0.5)*11)
      const gx=clamp(cx+ox,midX-44,midX+44),gz=clamp(cz+oz,midZ-44,midZ+44)
      if(grid.get(gx,0,gz)===0)continue
      let gy=1
      while(gy<7&&grid.get(gx,gy,gz)!==0)gy++
      if(gy>=7)continue
      const idx=grid.at(gx,gy,gz)
      if(used.has(idx))continue
      used.add(idx)
      grid.set(gx,gy,gz,matId)
      const local=gridToLocal(gx,gy,gz)
      nodes.push({
        id:nodes.length,
        kind,
        mat:matId,
        gx,gy,gz,
        idx,
        localPos:local,
        stoneKg:kind==='stone'?STONE_BLOCK_KG:0,
        metalKg:kind==='metal'?METAL_BLOCK_KG:0,
        lightJ:kind==='light'?LIGHT_VEIN_J:0,
        mined:false,
      })
      placed++
    }
  }

  placeCluster('stone',STONE_MAT,spec.deposits.stoneBlocks,11,36,6)
  placeCluster('metal',METAL_MAT,spec.deposits.metalBlocks,13,38,5)
  placeCluster('light',lightPaint,spec.deposits.lightVeins,12,34,4)

  let groundStoneKg=0,groundMetalKg=0,groundLightJ=0
  for(const n of nodes){
    groundStoneKg+=n.stoneKg
    groundMetalKg+=n.metalKg
    groundLightJ+=n.lightJ
  }

  return {
    index,
    spec,
    key:spec.key,
    name:spec.name,
    role:spec.role,
    owner:spec.role==='home'?index:-1,
    worldIndex:worlds.findIndex(w=>w.key===spec.key),
    top:[...spec.top],
    at:[...spec.at],
    R:spec.R,
    gravity:spec.gravity,
    air:spec.air,
    medium,
    grid,
    dirty:new Set(),
    nodes,
    heartAt:[...spec.heartAt],
    yardAt:[...spec.yardAt],
    heartAlive:spec.role==='home',
    heartHp:1.0,
    heartLightJ:spec.role==='home'?spec.heartLightJ:0,
    stockpile:{stoneKg:0,metalKg:0,lightJ:0},
    groundStoneKg,
    groundMetalKg,
    groundLightJ,
    broken:false,
    breaking:null, // {by, side, elapsed, warn, investedJ, hole, out}
    crack:null,    // planet/crack.mjs state once broken
    scar:spec.scar,
    history:[...spec.history],
  }
}

// Requirement 7: Afterwards, a broken planet grows back as a new one with a scar and one line of history.
export function regrowPlanet(planet,historyLine,seed=1){
  const r=dice((seed^(planet.spec.seed*31)^0x9e3779b1)>>>0)
  const line=typeof historyLine==='string'&&historyLine.trim()
    ? historyLine.trim()
    : `${planet.name} broke and grew back scarred.`
  const hole=planet.crack?.hole??[cos(r()*2*PI),0.3,sin(r()*2*PI)]
  const scar=Object.freeze({
    dir:Object.freeze([hole[0],hole[1],hole[2]]),
    brokenBy:planet.crack?.by??-1,
    depth:0.35+r()*0.35,
    radius:planet.R*0.22,
    atTime:planet.brokenAt??0,
  })
  return loadPlanetSpec({
    key:planet.key,
    name:planet.name,
    role:planet.role,
    top:planet.top,
    R:planet.R,
    gravity:planet.gravity,
    air:planet.air,
    sea:planet.spec.sea,
    land:planet.spec.land,
    sky:planet.spec.sky,
    glow:planet.spec.glow,
    seed:((planet.spec.seed+1+floor(r()*997))>>>0),
    heartAt:planet.heartAt,
    yardAt:planet.yardAt,
    heartLightJ:planet.spec.heartLightJ,
    deposits:planet.spec.deposits,
    scar,
    history:[...planet.history,line],
  },planet.index)
}
