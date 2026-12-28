// Spark City's main avenue: pure, deterministic layout and rules.
//
// Rule: every block is built and checked by the same law—Block 1 first, then
//       every later block through the identical validator. Towers vary clearly
//       in height and crown, keep the harbour view open at the end, hold real
//       breakable ground-floor shops and varied upper rooms (floors, stairwell
//       openings, dual-rail stairs, guard rails, furniture, lamps), carry
//       stacked shop signs of our own names flush to their walls, and cross
//       the canal on stepped ramps people walk over.
// Mass: none here. This file never touches WebGL or the DOM.
import {CELL,X,Y,Z,paints} from '../city.mjs'
import {landmarks,person,tend} from '../skyline.mjs'
import {hash} from '../build.mjs'
const {floor,abs,max,min,sqrt,round,hypot,sin,cos,exp,PI}=Math
const P=paints,SHUT=38,ROUND=120 // dark window paint & window-update period from skyline/town
const MX=X/2,MZ=Z/2

// Axis of Spark City's main harbour avenue (The Spark Gap, landmarks.spark[0]).
const RAW_A=landmarks.spark[0].toward
const AL=sqrt(RAW_A[0]*RAW_A[0]+RAW_A[1]*RAW_A[1])
export const AXIS=Object.freeze([RAW_A[0]/AL,RAW_A[1]/AL])
export const RIGHT=Object.freeze([-AXIS[1],AXIS[0]]) // right (+o) when looking down the avenue toward the harbour
export const OPEN=landmarks.spark[0].open // 9 cells = 18 m half-width (36 m street)
export const FLOOR_CELLS=4 // 8 m per structural floor in the breakable grid
export const FLOOR_M=FLOOR_CELLS*CELL

// Convert (s metres along avenue, y metres up, o metres right) <-> world metres centered at (0,0,0).
export const worldAt=(s,y,o)=>[AXIS[0]*s+RIGHT[0]*o,y,AXIS[1]*s+RIGHT[1]*o]
export const soOf=(x,z)=>[x*AXIS[0]+z*AXIS[1],x*RIGHT[0]+z*RIGHT[1]]
export const cellOf=(x,y,z)=>[floor(x/CELL+MX),floor(y/CELL),floor(z/CELL+MZ)]
export const centerOfCell=(cx,cy,cz)=>[(cx+.5-MX)*CELL,(cy+.5)*CELL,(cz+.5-MZ)*CELL]

// Distance outside the nearest Spark City landmark sightline (negative = intruding).
const besideSpark=(u,v)=>{
  let b=1e9
  for(const m of landmarks.spark){
    const [a,c]=m.toward
    if(u*a+v*c>0)b=min(b,abs(u*c-v*a)-m.open)
  }
  return b
}

// Original Spark City shop names and colour palettes (no borrowed names).
const PALETTES=Object.freeze([
  Object.freeze({bg:[.08,.18,.22],trim:[.28,.86,.88],ink:[.96,.98,1.0],glow:[.30,1.25,1.30]}), // harbour teal
  Object.freeze({bg:[.22,.10,.06],trim:[.98,.58,.24],ink:[1.0,.95,.84],glow:[1.45,.78,.28]}), // kiln amber
  Object.freeze({bg:[.18,.07,.11],trim:[.96,.38,.50],ink:[1.0,.92,.94],glow:[1.35,.42,.58]}), // lantern rose
  Object.freeze({bg:[.10,.17,.12],trim:[.42,.88,.58],ink:[.94,1.0,.94],glow:[.45,1.20,.72]}), // jade brass
  Object.freeze({bg:[.16,.14,.08],trim:[.96,.80,.36],ink:[1.0,.98,.90],glow:[1.40,1.05,.40]}), // sundial gold
  Object.freeze({bg:[.09,.12,.22],trim:[.46,.72,1.0],ink:[.94,.97,1.0],glow:[.52,.92,1.45]})  // night ferry blue
])

// Block blueprints: Block 1 first (the harbour-mouth heart of the avenue),
// Block 2 built and validated by the exact same rules.
export const BLOCK_SPECS=Object.freeze([
  Object.freeze({
    id:'block-1',
    sRange:Object.freeze([24,48]),
    crossings:Object.freeze([29,38]),
    towers:Object.freeze([
      Object.freeze({id:'b1-w1',side:-1,s:25,w:3,h:26,crown:'stepped',style:'arcade',shopProp:'clock',shops:Object.freeze(['TIDE CLOCKS','WARM KILN','COPPER NOODLE'])}),
      Object.freeze({id:'b1-w2',side:-1,s:35,w:4,h:50,crown:'slanted',style:'glass',shopProp:'press',shops:Object.freeze(['LANTERN PRESS','GLASS FOUNDRY','SKY RIGGING'])}),
      Object.freeze({id:'b1-w3',side:-1,s:46,w:3,h:36,crown:'dome',style:'stone',shopProp:'urn',shops:Object.freeze(['SALT & TEA','HARBOUR MAPS','BRASS & WIRE'])}),
      Object.freeze({id:'b1-e1',side:1,s:25,w:3,h:42,crown:'twinFin',style:'glass',shopProp:'anvil',shops:Object.freeze(['BELL REPAIR','AMBER OPTICS','NIGHT FERRY'])}),
      Object.freeze({id:'b1-e2',side:1,s:35,w:4,h:22,crown:'market',style:'arcade',shopProp:'oven',shops:Object.freeze(['SPARK BAKERY','TIDE MILL CAFE','ROOF GARDEN'])}),
      Object.freeze({id:'b1-e3',side:1,s:46,w:3,h:56,crown:'spire',style:'steel',shopProp:'books',shops:Object.freeze(['SUNDIAL BOOKS','QUAY TAILOR','LIGHT WORKS'])})
    ])
  }),
  Object.freeze({
    id:'block-2',
    sRange:Object.freeze([49,68]),
    crossings:Object.freeze([49,59]),
    towers:Object.freeze([
      Object.freeze({id:'b2-w1',side:-1,s:55,w:3,h:46,crown:'twinFin',style:'glass',shopProp:'chimes',shops:Object.freeze(['WIND CHIMES','CLOUD TEA','STAR COMPASS'])}),
      Object.freeze({id:'b2-w2',side:-1,s:64,w:3,h:28,crown:'dome',style:'stone',shopProp:'cubbies',shops:Object.freeze(['HARBOUR POST','CEDAR CASK','DEEP CHART'])}),
      Object.freeze({id:'b2-e1',side:1,s:56,w:4,h:32,crown:'slanted',style:'glass',shopProp:'loom',shops:Object.freeze(['IRON & SILK','SPINDLE LOOM','STONE & INK'])}),
      Object.freeze({id:'b2-e2',side:1,s:66,w:3,h:48,crown:'spire',style:'steel',shopProp:'coil',shops:Object.freeze(['SAIL & CORD','GLOW GLASS','NORTH QUAY'])})
    ])
  })
])

// Project a grid square of half-width w onto the avenue normal R.
const PROJ=abs(RIGHT[0])+abs(RIGHT[1])

export function towerHalfWidth(t,yCell){
  const {w,crown,crownBase:cBase}=t
  if(crown==='market'||crown==='dome')return w
  if(crown==='stepped')return yCell<4?w:yCell<cBase*.65?w:max(2,w-1)
  return yCell<4?w:yCell<cBase*.72?w:max(2,w-1)
}

function towerGeometry(spec,seed,index){
  const oCells=spec.side*(11.4+spec.w*PROJ)
  const u=AXIS[0]*spec.s+RIGHT[0]*oCells
  const v=AXIS[1]*spec.s+RIGHT[1]*oCells
  const cx=round(MX+u),cz=round(MZ+v)
  const h=min(spec.h,Y-6),w=spec.w
  // World-space bounding box of the tower footprint (metres, centered at 0,0).
  const xMin=(cx-w-MX)*CELL,xMax=(cx+w+1-MX)*CELL
  const zMin=(cz-w-MZ)*CELL,zMax=(cz+w+1-MZ)*CELL
  const hM=h*CELL
  // Exact avenue-facing wall plane in avenue coordinates (sM, oM).
  let oWall=spec.side*1e9,sMin=1e9,sMax=-1e9
  for(const [px,pz] of [[xMin,zMin],[xMax,zMin],[xMin,zMax],[xMax,zMax]]){
    const [sm,om]=soOf(px,pz)
    if(spec.side>0)oWall=min(oWall,om);else oWall=max(oWall,om)
    sMin=min(sMin,sm);sMax=max(sMax,sm)
  }
  const sCenter=(sMin+sMax)*.5
  const crownBase=h-(spec.crown==='spire'?8:spec.crown==='dome'?w+2:spec.crown==='market'?w:6)
  // Avenue-facing facade of the axis-aligned tower: x = xMin for East (side=+1), x = xMax for West (side=-1).
  const xWall=spec.side>0?xMin:xMax
  const zMid=(zMin+zMax)*.5
  return {
    ...spec,index,cx,cz,w,h,hM,crownBase,
    box:[xMin,0,zMin,xMax,hM,zMax],
    xWall,zMid,sCenter,oWall,
    wallCells:[] // populated when raised into grid
  }
}

// Compute mounting bracket AABBs for a sign (used by both draw.mjs and auditHiddenPieces).
function bracketsForSign(s){
  const [bx0,by0,bz0,bx1,by1,bz1]=s.box
  const xInner=s.xDir>0?bx0:bx1
  const sx0=min(s.xFace,xInner),sx1=max(s.xFace,xInner)
  const hy=(by1-by0)*.5
  const out=[]
  if(s.kind==='marquee'){
    const zOff=(bz1-bz0)*.34
    for(const dz of [-zOff,zOff])for(const dy of [-hy*.58,hy*.58]){
      out.push([sx0,s.y+dy-.08,s.at[2]+dz-.08,sx1,s.y+dy+.08,s.at[2]+dz+.08])
    }
  }else{
    for(const dy of [-hy*.62,hy*.62]){
      out.push([sx0,s.y+dy-.09,s.at[2]-.09,sx1,s.y+dy+.09,s.at[2]+.09])
    }
  }
  return out
}

// Compute exact outer housing + bronze bezel AABB for a sign (shared by draw.mjs and auditHiddenPieces).
function housingBoxForSign(s){
  const [bx0,by0,bz0,bx1,by1,bz1]=s.box
  const padX=s.kind==='marquee'?.02:.10
  const padZ=s.kind==='marquee'?.10:.02
  return [bx0-padX,by0-.14,bz0-padZ,bx1+padX,by1+.14,bz1+padZ]
}

// Compute the stacked signs for a tower, mounted FLUSH to its actual avenue-facing facade
// (x = xMin for East towers facing -X, x = xMax for West towers facing +X) with varied
// elevation and staggered blade Z-offsets so the canyon reads organically, never copy-pasted.
function signsForTower(t){
  const out=[],side=t.side,xDir=-side // outward normal into the avenue (-1 East->West, +1 West->East)
  const [x0,,z0,x1,,z1]=t.box
  const zMid=t.zMid,wallSpan=z1-z0
  const crownM=t.crownBase*CELL
  const setbackM=t.crown==='market'||t.crown==='dome'
    ?crownM
    :Math.ceil(t.crownBase*(t.crown==='stepped'?.65:.72))*CELL
  const palA=PALETTES[(t.index*2)%PALETTES.length]
  const palB=PALETTES[(t.index*2+1)%PALETTES.length]
  const palC=PALETTES[(t.index*2+3)%PALETTES.length]

  const facadeX=yMid=>{
    const q=towerHalfWidth(t,floor(yMid/CELL))
    return side>0?x0+(t.w-q)*CELL:x1-(t.w-q)*CELL
  }

  // Per-tower rhythmic stagger (deterministic from tower index & style)
  const marqueeY=t.style==='arcade'?8.2:t.style==='stone'?8.55:t.style==='steel'?8.8:9.0
  const bladeFlip=t.index%2===0?1:-1
  const zSpread=min(wallSpan*.5-1.6,2.35+(t.index%3)*.45)

  // 1. Lower shopfront marquee sign (horizontal, mounted flush & parallel to the facade above the awning).
  {
    const y=marqueeY,width=min(6.0+(t.index%3)*.35,wallSpan-4.4),height=1.75,thick=.38,clear=.28
    const xFace=facadeX(y),xCenter=xFace+xDir*(clear+thick*.5)
    const at=[xCenter,y,zMid]
    const wallAt=[xFace-xDir*.6,y,zMid] // 0.6 m inside the solid exterior wall cell
    const [sm,om]=soOf(at[0],at[2])
    const box=[xCenter-thick*.5,y-height*.5,zMid-width*.5,xCenter+thick*.5,y+height*.5,zMid+width*.5]
    const sign={
      id:`${t.id}-s0`,towerId:t.id,kind:'marquee',text:t.shops[0],palette:palA,
      side,xDir,xFace,s:sm,y,o:om,oWall:side*abs(t.oWall),
      width,height,thick,clear,dir:xDir,at,wallAt,box,housingBox:null,brackets:[]
    }
    sign.housingBox=housingBoxForSign(sign)
    sign.brackets=bracketsForSign(sign)
    out.push(sign)
  }
  // 2. Mid stacked vertical blade sign (projects straight out from facade along xDir, double-sided +/-Z).
  if(crownM>=32){
    const hSign=min(9.2,max(6.4,(setbackM-14)*.38))
    const yBoost=(t.index%3)*1.1
    const yMid=min(setbackM-hSign*.5-1.4,13.2+yBoost+hSign*.5)
    const zPos=zMid-bladeFlip*zSpread,proj=2.55,thick=.38,clear=.46
    const xFace=facadeX(yMid),xCenter=xFace+xDir*(clear+proj*.5)
    const at=[xCenter,yMid,zPos]
    const wallAt=[xFace-xDir*.6,yMid,zPos]
    const [sm,om]=soOf(at[0],at[2])
    const box=[xCenter-proj*.5,yMid-hSign*.5,zPos-thick*.5,xCenter+proj*.5,yMid+hSign*.5,zPos+thick*.5]
    const sign={
      id:`${t.id}-s1`,towerId:t.id,kind:'blade',text:t.shops[1],palette:palB,
      side,xDir,xFace,s:sm,y:yMid,o:om,oWall:side*abs(t.oWall),
      width:proj,height:hSign,thick,clear,dir:xDir,at,wallAt,box,housingBox:null,brackets:[]
    }
    sign.housingBox=housingBoxForSign(sign)
    sign.brackets=bracketsForSign(sign)
    out.push(sign)
  }
  // 3. Upper stacked vertical blade sign (higher up on taller towers, offset opposite side along Z).
  if(crownM>=44){
    const hSign=min(10.0,max(6.8,(setbackM-24)*.34))
    const yMid=min(setbackM-hSign*.5-1.4,26.6+((t.index+1)%3)*.9+hSign*.5)
    if(yMid-hSign*.5>=22.0){
      const zPos=zMid+bladeFlip*zSpread,proj=2.70,thick=.40,clear=.46
      const xFace=facadeX(yMid),xCenter=xFace+xDir*(clear+proj*.5)
      const at=[xCenter,yMid,zPos]
      const wallAt=[xFace-xDir*.6,yMid,zPos]
      const [sm,om]=soOf(at[0],at[2])
      const box=[xCenter-proj*.5,yMid-hSign*.5,zPos-thick*.5,xCenter+proj*.5,yMid+hSign*.5,zPos+thick*.5]
      const sign={
        id:`${t.id}-s2`,towerId:t.id,kind:'blade',text:t.shops[2],palette:palC,
        side,xDir,xFace,s:sm,y:yMid,o:om,oWall:side*abs(t.oWall),
        width:proj,height:hSign,thick,clear,dir:xDir,at,wallAt,box,housingBox:null,brackets:[]
      }
      sign.housingBox=housingBoxForSign(sign)
      sign.brackets=bracketsForSign(sign)
      out.push(sign)
    }
  }
  return out
}

// Ground-floor striped shopfront awning mounted flush below the marquee over the quay sidewalk.
// Carries wallAt so draw.mjs drops the awning cleanly when the wall behind it breaks.
function awningForTower(t){
  const [x0,,z0,x1,,z1]=t.box,xDir=-t.side,xFace=t.xWall
  const span=min(8.4,z1-z0-4.2),reach=1.55,yWall=4.95,yTip=4.42
  const pal=PALETTES[(t.index*2)%PALETTES.length]
  const xMin=min(xFace+xDir*.06,xFace+xDir*reach),xMax=max(xFace+xDir*.06,xFace+xDir*reach)
  return {
    id:`${t.id}-awning`,towerId:t.id,side:t.side,xDir,xFace,
    wallAt:[xFace-xDir*.6,yWall,t.zMid],
    z0:t.zMid-span*.5,z1:t.zMid+span*.5,yWall,yTip,reach,
    colorA:pal.trim,colorB:[.94,.90,.82],
    box:[xMin,yTip-.28,t.zMid-span*.5,xMax,yWall+.06,t.zMid+span*.5]
  }
}

// Ground-floor 3D bronze-framed recessed shopfront portico & lit display bay under the awning.
// Vanishes cleanly when the ground-floor wall behind it breaks so the real shop interior opens unobstructed.
function doorwayForTower(t){
  const xDir=-t.side,xFace=t.xWall,zMid=t.zMid
  const halfSpan=2.70,y0=2.02,y1=4.22,depth=.48
  const xA=xFace+xDir*.04,xB=xFace+xDir*(.04+depth)
  const pal=PALETTES[(t.index*2)%PALETTES.length]
  return {
    id:`${t.id}-door`,towerId:t.id,side:t.side,xDir,xFace,depth,
    wallAt:[xFace-xDir*.6,(y0+y1)*.5,zMid],
    zMid,halfSpan,y0,y1,trim:pal.trim,glow:pal.glow,
    box:[min(xA,xB),y0,zMid-halfSpan,max(xA,xB),y1,zMid+halfSpan]
  }
}

// Shared stairwell cell locator used by BOTH raiseTower (cuts slab opening) and roomsForTower (builds stair).
// A stair connects storey at ySlabCell (including ground-floor shop at y=0!) up to nextSlabCell = ySlabCell + FLOOR_CELLS
// whenever nextSlabCell <= crownBase - FLOOR_CELLS.
function stairCutForSlab(t,nextSlabCell){
  const maxFloorCell=t.crownBase-FLOOR_CELLS
  if(nextSlabCell<FLOOR_CELLS||nextSlabCell>maxFloorCell||nextSlabCell%FLOOR_CELLS!==0)return null
  const prevSlabCell=nextSlabCell-FLOOR_CELLS
  const q=min(
    towerHalfWidth(t,prevSlabCell+1),
    towerHalfWidth(t,prevSlabCell+FLOOR_CELLS-1),
    towerHalfWidth(t,nextSlabCell+1),
    towerHalfWidth(t,nextSlabCell+FLOOR_CELLS-1)
  )
  if(q<2)return null
  const dx=-(q-1)
  return {dx,dz0:-1,dz1:0,q}
}

// Compute real interior rooms for EVERY storey — starting from the ground-floor shop (y = 2.0 m,
// right behind the awning!) all the way up to the topmost storey below the crown. Includes floor
// decks with stairwell openings, stepped staircases with dual handrails, 3-sided bronze stairwell
// guard rails around arriving openings, varied shop/workshop/parlour/library furniture, and lamps.
function roomsForTower(t){
  const [x0,,z0,x1,,z1]=t.box
  const floors=[],stairs=[],guards=[],furniture=[],lamps=[]
  const maxFloorCell=t.crownBase-FLOOR_CELLS
  const roomH=(FLOOR_CELLS-1)*CELL // 6 m of clear air between structural floor slabs
  const ROOM_THEMES=['shop','workshop','parlour','library']
  let storey=0

  for(let ySlabCell=0;ySlabCell<=maxFloorCell;ySlabCell+=FLOOR_CELLS,storey++){
    const y=(ySlabCell+1)*CELL // top surface of structural floor slab (2 m ground shop, 10 m, 18 m, 26 m...)
    const qFloor=min(towerHalfWidth(t,ySlabCell+1),towerHalfWidth(t,ySlabCell+FLOOR_CELLS-1))
    const stepIn=(t.w-qFloor)*CELL
    const inset=stepIn+CELL+.30 // exterior wall (2 m) + setback + 0.30 m interior clearance
    const ix0=x0+inset,ix1=x1-inset,iz0=z0+inset,iz1=z1-inset
    const iw=ix1-ix0,id=iz1-iz0
    if(iw<4||id<4)continue

    const theme=storey===0?'shop':ROOM_THEMES[1+((storey+t.index)%3)]
    const tone=storey===0?[.46,.36,.24]:storey%2?[.42,.34,.25]:[.36,.30,.24]
    const cutHere=stairCutForSlab(t,ySlabCell) // opening from stair arriving from storey - 1
    const cutUp=stairCutForSlab(t,ySlabCell+FLOOR_CELLS) // opening for stair ascending to storey + 1

    // Build floor deck pieces around any stairwell opening arriving at this storey (so decks never cover stairs).
    // On tight setback storeys (qFloor === 2, where hz0 sits against the north wall), add a 1.15 m flat north
    // landing platform inside the shaft when an odd flight arrives at north (arrFlip = true), and leave a 1.25 m
    // open doorway in the east guard rail so climbers ALWAYS step off cleanly into the room—never trapped!
    if(cutHere){
      const hx0=(t.cx+cutHere.dx-MX)*CELL,hx1=hx0+CELL
      const hz0=(t.cz+cutHere.dz0-MZ)*CELL,hz1=(t.cz+cutHere.dz1+1-MZ)*CELL
      const pushDeck=(a,b,c,d)=>{if(b-a>.25&&d-c>.25)floors.push({storey,theme,box:[a,y+.02,c,b,y+.22,d],tone})}
      const arrFlip=(storey-1)%2===1 // true => stair arrives at north end; false => arrives at south end
      const tightNorth=hz0-iz0<.85
      const northLandEnd=tightNorth?iz0+1.15:hz0
      // Main room deck to the right of the stairwell
      pushDeck(max(ix0,hx1+.04),ix1,iz0,iz1)
      // Optional narrow strip to the left of the stairwell
      pushDeck(ix0,min(ix1,hx0-.04),iz0,iz1)
      // Landing strips fore and aft of the stairwell
      if(tightNorth&&arrFlip){
        // Real 1.15 m flat north landing bridging into the shaft with wide-open east exit onto the room deck
        pushDeck(max(ix0,hx0+.04),min(ix1,hx1+.04),iz0,northLandEnd)
      }else{
        pushDeck(max(ix0,hx0-.04),min(ix1,hx1+.04),iz0,min(iz1,hz0-.04))
      }
      pushDeck(max(ix0,hx0-.04),min(ix1,hx1+.04),max(iz0,hz1+.04),iz1)

      // Bronze safety guard rails around open drop edges of the arriving stairwell hole
      // (leaving the stair's exit landing wide open into the room, and skipping edges flush against solid walls).
      const gy0=y+.22,gy1=y+1.14
      const gxLo=max(ix0+.04,hx0+.04),gxHi=min(ix1-.04,hx1+.06)
      const gzLo=tightNorth&&arrFlip?northLandEnd+.10:max(iz0+.04,hz0)
      const gzHi=min(iz1-.04,hz1)
      // +X side guard rail (faces the open room; leaves northLandEnd+.10 doorway completely open on tightNorth arrFlip)
      if(hx1+.12<ix1&&gzHi-gzLo>.5){
        guards.push({storey,side:'east',box:[hx1+.02,gy0,gzLo,hx1+.10,gy1,gzHi]})
      }
      // -X side guard rail (only when walkable floor strip exists to the left of the hole)
      if(hx0-ix0>.35&&gzHi-gzLo>.5){
        guards.push({storey,side:'west',box:[hx0-.10,gy0,gzLo,hx0-.02,gy1,gzHi]})
      }
      // Far-Z guard rail (opposite the arriving top landing; only when open floor exists past that edge)
      if(arrFlip){
        // Arrives at north -> guard the +Z end (hz1)
        if(iz1-hz1>.25&&gxHi-gxLo>.4){
          guards.push({storey,side:'south',box:[gxLo,gy0,hz1+.02,gxHi,gy1,hz1+.10]})
        }
      }else{
        // Arrives at south (hz1) -> guard the -Z end (hz0)
        if(hz0-iz0>.25&&gxHi-gxLo>.4){
          guards.push({storey,side:'north',box:[gxLo,gy0,hz0-.10,gxHi,gy1,hz0-.02]})
        }
      }
    }else{
      floors.push({storey,theme,box:[ix0,y+.02,iz0,ix1,y+.22,iz1],tone})
    }

    let stairRightX=ix0
    if(cutHere){
      const hx1=(t.cx+cutHere.dx-MX+1)*CELL
      stairRightX=max(stairRightX,hx1)
    }

    // Stair flight ascending to storey + 1 ONLY when a real storey exists above (never pierces roof/crown).
    if(cutUp){
      const wx0=(t.cx+cutUp.dx-MX)*CELL,wx1=wx0+CELL
      const wz0=(t.cz+cutUp.dz0-MZ)*CELL,wz1=(t.cz+cutUp.dz1+1-MZ)*CELL
      const flip=storey%2===1
      // Check whether either this storey or the destination storey is a tight q=2 setback shaft
      // so the flight starts/terminates cleanly at the 1.15 m north landing deck (never colliding with deck or wall).
      const nextQ=min(towerHalfWidth(t,ySlabCell+FLOOR_CELLS+1),towerHalfWidth(t,ySlabCell+2*FLOOR_CELLS-1))
      const nextIz0=z0+(t.w-nextQ)*CELL+CELL+.30
      const usesNorthLanding=(wz0-nextIz0<.85&&flip)||(wz0-iz0<.85&&!flip&&cutHere&&(storey-1)%2===1)
      const sx0=wx0+.25,sx1=wx1-.25 // 1.50 m wide, strictly inside the 2 m stairwell cell
      const sz0=usesNorthLanding?max(iz0,nextIz0)+1.17:wz0+.18
      const sz1=wz1-.18
      const yStart=y+.22,yEnd=y+FLOOR_M+.02
      const steps=12,rise=(yEnd-yStart)/steps,run=(sz1-sz0)/steps
      const treads=[]
      for(let k=0;k<steps;k++){
        const a=flip?sz1-(k+1)*run:sz0+k*run
        const b=a+run
        const ty=yStart+k*rise
        treads.push([sx0,ty,a,sx1,ty+rise*.92,b])
      }
      // Dual handrail bounding boxes (both -X and +X sides of the stair flight, strictly inside stairwell opening)
      const railH=.92
      const rails=[
        [sx0,yStart,sz0,sx0+.10,min(t.crownBase*CELL-.05,yEnd+railH),sz1],
        [sx1-.10,yStart,sz0,sx1,min(t.crownBase*CELL-.05,yEnd+railH),sz1]
      ]
      stairs.push({storey,box:[sx0,yStart,sz0,sx1,yEnd,sz1],treads,rails,flip,usesNorthLanding})
      stairRightX=max(stairRightX,wx1)
    }

    // Furniture zone: strictly to the right of any stairwell (x >= stairRightX + 0.35 m).
    const fx0=max(ix0+.30,stairRightX+.35),fx1=ix1-.30,fz0=iz0+.35,fz1=iz1-.35
    const fw=fx1-fx0,fd=fz1-fz0
    const ceilY=min(y+roomH,(t.crownBase-1)*CELL)
    if(fw>=2.0&&fd>=2.6){
      const mx=(fx0+fx1)*.5,mz=(fz0+fz1)*.5
      if(theme==='shop'){
        // Ground-floor shopfront: wooden service counter + stools + shop-specific craft prop + stocked shelves + twin pendant lamps
        const cw=min(1.10,fw*.28),cd=min(3.5,fd*.52),ch=1.02
        const cx=t.side>0?fx0+cw*.5+.45:fx1-cw*.5-.45 // positioned clearly inside shop behind the street facade
        furniture.push({kind:'counter',storey,box:[cx-cw*.5,y+.22,mz-cd*.5,cx+cw*.5,y+.22+ch,mz+cd*.5]})
        // 3 shop stools facing the counter (with >= 0.30 m clearance)
        const stoolSide=t.side>0?1:-1
        const stx=cx+stoolSide*(cw*.5+.52)
        if(stx-.26>fx0&&stx+.26<fx1){
          for(const dz of [-cd*.32,0,cd*.32]){
            if(mz+dz-.26>fz0&&mz+dz+.26<fz1){
              furniture.push({kind:'stool',storey,box:[stx-.24,y+.22,mz+dz-.24,stx+.24,y+.22+.68,mz+dz+.24]})
            }
          }
        }
        // Shop-specific signature craft fixture along the north wall (clock, press, tea urn, anvil, bakery oven, etc.)
        const propKind=t.shopProp??'books'
        const pw=min(1.35,fw*.36),pd=.78,ph=propKind==='clock'||propKind==='oven'||propKind==='loom'?2.25:1.45
        const px=t.side>0?fx1-pw-.15:fx0+.15
        if(fz0+pd+.30<mz-cd*.5&&px>=fx0&&px+pw<=fx1){
          furniture.push({kind:propKind,storey,box:[px,y+.22,fz0,px+pw,y+.22+ph,fz0+pd]})
        }
        // Merchandise wall shelf on the far interior wall opposite the counter
        const sw=.56,sd=min(3.2,fd*.48),sh=2.35
        const sxShelf=t.side>0?fx1-sw:fx0
        if(t.side>0?(sxShelf>stx+.45):(sxShelf+sw<stx-.45)){
          const szLo=max(fz0+pd+.35,mz-sd*.5)
          const szHi=min(fz1-.10,szLo+sd)
          if(szHi-szLo>=1.4){
            furniture.push({kind:'shelf',storey,box:[sxShelf,y+.22,szLo,sxShelf+sw,y+.22+sh,szHi]})
          }
        }
        // Warm twin shop pendant lamps
        const ly=ceilY-.58
        for(const dz of [-min(1.5,fd*.22),min(1.5,fd*.22)]){
          lamps.push({storey,at:[mx,ly,mz+dz],box:[mx-.34,ly-.20,mz+dz-.34,mx+.34,ly+.20,mz+dz+.34],color:[1.45,.94,.46]})
        }
      }else if(theme==='workshop'){
        // Studio/workshop: long workbench along Z + two stools + back tool shelf
        const bw=min(1.55,fw*.44),bd=min(3.2,fd*.52),bh=.90
        furniture.push({kind:'bench',storey,box:[mx-bw*.5,y+.22,mz-bd*.5,mx+bw*.5,y+.22+bh,mz+bd*.5]})
        const stx=mx-bw*.5-.52
        if(stx-.25>fx0){
          for(const dz of [-bd*.28,bd*.28]){
            furniture.push({kind:'stool',storey,box:[stx-.24,y+.22,mz+dz-.24,stx+.24,y+.22+.66,mz+dz+.24]})
          }
        }
        const sw=.55,sd=min(2.6,fd*.48),sh=2.25
        if(fx1-sw>mx+bw*.5+.28){
          furniture.push({kind:'shelf',storey,box:[fx1-sw,y+.22,mz-sd*.5,fx1,y+.22+sh,mz+sd*.5]})
        }
        const ly=ceilY-.52
        lamps.push({storey,at:[mx,ly,mz],box:[mx-.38,ly-.18,mz-.38,mx+.38,ly+.18,mz+.38],color:[1.22,.96,.68]})
      }else if(theme==='library'){
        // Study/library: writing desk + chair + twin tall bookcases along the far wall
        const dw=min(1.75,fw*.44),dd=min(1.05,fd*.24),dh=.82
        furniture.push({kind:'table',storey,box:[mx-dw*.5,y+.22,mz-dd*.5,mx+dw*.5,y+.22+dh,mz+dd*.5]})
        const cw=.58,cd=.58,ch=.92
        if(mz-dd*.5-.26-cd>fz0){
          furniture.push({kind:'chair',storey,box:[mx-cw*.5,y+.22,mz-dd*.5-.26-cd,mx+cw*.5,y+.22+ch,mz-dd*.5-.26]})
        }
        const sw=.55,sh=2.35
        if(fx1-sw>mx+dw*.5+.28&&fd>=4.2){
          const sd=min(1.6,fd*.28)
          furniture.push({kind:'shelf',storey,box:[fx1-sw,y+.22,fz0+.20,fx1,y+.22+sh,fz0+.20+sd]})
          furniture.push({kind:'shelf',storey,box:[fx1-sw,y+.22,fz1-.20-sd,fx1,y+.22+sh,fz1-.20]})
        }else if(fx1-sw>mx+dw*.5+.28){
          const sd=min(2.2,fd*.50)
          furniture.push({kind:'shelf',storey,box:[fx1-sw,y+.22,mz-sd*.5,fx1,y+.22+sh,mz+sd*.5]})
        }
        const ly=ceilY-.52
        lamps.push({storey,at:[mx,ly,mz],box:[mx-.34,ly-.18,mz-.34,mx+.34,ly+.18,mz+.34],color:[1.38,.86,.42]})
      }else{
        // Parlour/dining: wide table + flanking chairs + display sideboard
        const tw=min(2.1,fw*.50),td=min(1.25,fd*.30),th=.86
        furniture.push({kind:'table',storey,box:[mx-tw*.5,y+.22,mz-td*.5,mx+tw*.5,y+.22+th,mz+td*.5]})
        const cw=.58,cd=.58,ch=.92
        if(mz-td*.5-.25-cd>fz0){
          furniture.push({kind:'chair',storey,box:[mx-cw*.5,y+.22,mz-td*.5-.25-cd,mx+cw*.5,y+.22+ch,mz-td*.5-.25]})
        }
        if(mz+td*.5+.25+cd<fz1){
          furniture.push({kind:'chair',storey,box:[mx-cw*.5,y+.22,mz+td*.5+.25,mx+cw*.5,y+.22+ch,mz+td*.5+.25+cd]})
        }
        const sw=.55,sd=min(2.2,fd*.52),sh=2.25
        if(fx1-sw>mx+tw*.5+.28){
          furniture.push({kind:'shelf',storey,box:[fx1-sw,y+.22,mz-sd*.5,fx1,y+.22+sh,mz+sd*.5]})
        }
        const ly=ceilY-.52
        lamps.push({storey,at:[mx,ly,mz],box:[mx-.35,ly-.18,mz-.35,mx+.35,ly+.18,mz+.35],color:[1.30,.90,.48]})
      }
    }
  }
  return {floors,stairs,guards,furniture,lamps}
}

// Build one crossing (stepped walkable bridge + crosswalk stripes + 4 bollards).
function crossingAt(sCell,blockId){
  const sM=sCell*CELL,yDeck=3*CELL // y=6.0 m top of bridge deck (y=2 cell top)
  const stripes=[]
  for(let k=-6;k<=6;k+=2){
    const oM=k*1.2
    const at=worldAt(sM,yDeck+.04,oM)
    stripes.push({s:sM,y:yDeck+.04,o:oM,w:2.6,l:.72,at,box:aabbAt(at,.55,.03,.55)})
  }
  const bollards=[]
  for(const side of [-1,1])for(const ds of [-2.1,2.1]){
    const oM=side*5.6*CELL,sPos=sM+ds
    const at=worldAt(sPos,yDeck,oM)
    bollards.push({s:sPos,y:yDeck,o:oM,at,box:aabbAt(worldAt(sPos,yDeck+.55,oM),.32,.55,.32)})
  }
  return {id:`${blockId}-x${sCell}`,sCell,sM,yDeck,stripes,bollards}
}

// Quay street lanterns lining both sidewalks between crossings (warm light reflected in the canal).
function lanternsForBlock(spec){
  const out=[],s0=spec.sRange[0]*CELL+4,s1=spec.sRange[1]*CELL-2
  const crossM=spec.crossings.map(c=>c*CELL)
  for(let sM=s0;sM<=s1;sM+=13){
    if(crossM.some(cm=>abs(sM-cm)<6.2))continue
    for(const side of [-1,1]){
      const oM=side*13.4,yBase=CELL // rests directly on quay top (y = 2.0 m)
      const at=worldAt(sM,yBase,oM)
      out.push({
        id:`${spec.id}-l-${round(sM)}-${side>0?'e':'w'}`,
        side,s:sM,o:oM,y:yBase,at,
        box:aabbAt([at[0],yBase+1.8,at[2]],.24,1.75,.24),
        color:side<0?[1.38,.86,.38]:[1.24,.94,.52]
      })
    }
  }
  return out
}

// Physical canal-aligned quay market stalls (cedar posts, striped cloth canopy, goods counter, warm lamp)
// placed cleanly midway between crossings and >= 4 m from every quay street lantern.
function stallsForBlock(spec){
  const spots=spec.id==='block-1'
    ?[[68.8,-1,0,'Spiced Tea & Cakes'],[84.0,1,1,'Harbour Lanterns']]
    :[[108.0,1,2,'Tide Charts & Cord']]
  const out=[]
  for(const [sM,side,ci,label] of spots){
    const oM=side*17.4,yBase=CELL
    const at=worldAt(sM,yBase,oM)
    const pal=PALETTES[(ci*2+1)%PALETTES.length]
    // Oriented stall footprint: 2.8 m along avenue (s), 1.5 m across quay (o), 2.55 m tall
    const hs=1.4,ho=.75
    const ex=abs(AXIS[0])*hs+abs(RIGHT[0])*ho
    const ez=abs(AXIS[1])*hs+abs(RIGHT[1])*ho
    out.push({
      id:`${spec.id}-stall-${round(sM)}`,
      blockId:spec.id,side,s:sM,o:oM,y:yBase,at,label,
      hs,ho,height:2.55,
      colorA:pal.trim,colorB:[.94,.89,.80],glow:pal.glow,
      box:[at[0]-ex,yBase+.02,at[2]-ez,at[0]+ex,yBase+2.55,at[2]+ez]
    })
  }
  return out
}

const aabbAt=([x,y,z],hx,hy,hz)=>[x-hx,y-hy,z-hz,x+hx,y+hy,z+hz]
const boxesOverlap=(a,b,eps=1e-3)=>a[0]<b[3]-eps&&a[3]>b[0]+eps&&a[1]<b[4]-eps&&a[4]>b[1]+eps&&a[2]<b[5]-eps&&a[5]>b[2]+eps

// Build one block from its spec (pure).
export function buildBlock(spec,seed=4,startIndex=0){
  const towers=spec.towers.map((ts,k)=>towerGeometry(ts,seed,startIndex+k))
  const signs=towers.flatMap(t=>signsForTower(t))
  const awnings=towers.map(t=>awningForTower(t))
  const doorways=towers.map(t=>doorwayForTower(t))
  const lanterns=lanternsForBlock(spec)
  const stalls=stallsForBlock(spec)
  const rooms=new Map()
  for(const t of towers)rooms.set(t.id,roomsForTower(t))
  const crossings=spec.crossings.map(s=>crossingAt(s,spec.id))
  return {id:spec.id,sRange:spec.sRange,towers,signs,awnings,doorways,lanterns,stalls,rooms,crossings}
}

// Validate a single block against EVERY rule (used for Block 1 AND every later block).
export function validateBlock(block,prevBlocks=[]){
  const errors=[]
  const prevTowers=prevBlocks.flatMap(b=>b.towers)
  const prevSigns=prevBlocks.flatMap(b=>b.signs)
  const allTowers=[...prevTowers,...block.towers]
  const heights=new Set(block.towers.map(t=>t.h))
  const crowns=new Set(block.towers.map(t=>t.crown))
  if(heights.size<min(4,block.towers.length))errors.push(`${block.id}: fewer than 4 distinct heights`)
  if(crowns.size<min(4,block.towers.length))errors.push(`${block.id}: fewer than 4 distinct crowns`)

  // Adjacent towers on the same side must differ clearly in height (>= 8 m).
  for(const side of [-1,1]){
    const row=block.towers.filter(t=>t.side===side).sort((a,b)=>a.s-b.s)
    for(let i=1;i<row.length;i++){
      if(abs(row[i].hM-row[i-1].hM)<8)errors.push(`${block.id}: ${row[i-1].id} and ${row[i].id} heights too close`)
    }
  }

  for(const t of block.towers){
    // Grid bounds (including 1-cell pier)
    if(t.cx-t.w-1<1||t.cx+t.w+1>=X-1||t.cz-t.w-1<1||t.cz+t.w+1>=Z-1)errors.push(`${t.id}: out of grid bounds`)
    // Clear of central square & all 4 landmark sightlines
    for(const [dx,dz] of [[0,0],[t.w,t.w],[t.w,-t.w],[-t.w,t.w],[-t.w,-t.w]]){
      const u=t.cx+dx-MX,v=t.cz+dz-MZ
      if(u*u+v*v<23*23)errors.push(`${t.id}: intrudes on central square`)
      if(besideSpark(u,v)<0)errors.push(`${t.id}: intrudes on landmark sightline`)
    }
    // Non-overlapping with all other towers (at least 1 empty cell gap)
    for(const o of allTowers){
      if(o===t)continue
      if(max(abs(o.cx-t.cx),abs(o.cz-t.cz))<=o.w+t.w+1)errors.push(`${t.id}: overlaps ${o.id}`)
    }
    // Interior rooms check: ground-floor shop + upper storeys, stairs, guard rails, furniture strictly inside cavity
    const r=block.rooms.get(t.id)
    if(!r||r.floors.length<3||r.stairs.length<2||r.furniture.length<5)errors.push(`${t.id}: missing ground shop/rooms/stairs/furniture`)
    if(r){
      if(!r.floors.some(fl=>fl.storey===0))errors.push(`${t.id}: missing ground-floor shop floor`)
      if(!r.stairs.some(st=>st.storey===0))errors.push(`${t.id}: missing ground-to-storey-1 staircase`)
      if(!r.furniture.some(f=>f.storey===0))errors.push(`${t.id}: missing ground-floor shop furniture`)
      const [x0,,z0,x1,,z1]=t.box
      const inCavity=b=>{
        const yCell=floor(b[1]/CELL),q=min(towerHalfWidth(t,yCell),towerHalfWidth(t,floor((b[4]-.05)/CELL)))
        const wallInset=(t.w-q)*CELL+CELL+.1
        return b[0]>=x0+wallInset&&b[3]<=x1-wallInset&&b[2]>=z0+wallInset&&b[5]<=z1-wallInset&&b[1]>=CELL&&b[4]<=t.crownBase*CELL
      }
      for(const f of r.furniture)if(!inCavity(f.box))errors.push(`${t.id}: furniture ${f.kind} outside cavity`)
      for(const gd of r.guards)if(!inCavity(gd.box))errors.push(`${t.id}: stairwell guard rail outside cavity`)
      for(const st of r.stairs){
        if(!inCavity(st.box))errors.push(`${t.id}: stair outside cavity`)
        for(const tr of st.treads)if(!inCavity(tr))errors.push(`${t.id}: stair tread outside cavity or pierces crown`)
        for(const rl of st.rails??[])if(!inCavity(rl))errors.push(`${t.id}: stair handrail outside cavity`)
      }
      for(let i=0;i<r.furniture.length;i++){
        for(let j=i+1;j<r.furniture.length;j++){
          if(boxesOverlap(r.furniture[i].box,r.furniture[j].box))errors.push(`${t.id}: furniture overlap`)
        }
        for(const st of r.stairs){
          if(boxesOverlap(r.furniture[i].box,st.box))errors.push(`${t.id}: furniture hits stair`)
        }
        for(const gd of r.guards){
          if(boxesOverlap(r.furniture[i].box,gd.box))errors.push(`${t.id}: furniture hits guard rail`)
        }
      }
    }
  }

  // Stacked signs check: unique shop names, flush within tower facade span, clear of center flight lane & each other
  const names=new Set(prevSigns.map(s=>s.text))
  const towerById=new Map(allTowers.map(t=>[t.id,t]))
  for(const s of block.signs){
    if(!s.text||names.has(s.text))errors.push(`${s.id}: duplicate or empty shop name "${s.text}"`)
    names.add(s.text)
    const host=towerById.get(s.towerId)
    const hBox=s.housingBox??s.box
    if(host){
      if(hBox[2]<host.box[2]+.35||hBox[5]>host.box[5]-.35)errors.push(`${s.id}: sign housing overhangs tower Z ends`)
      if(boxesOverlap(hBox,host.box))errors.push(`${s.id}: sign housing clips into host tower`)
    }
    const innerEdge=abs(s.o)-(s.kind==='blade'?s.width*.5+.10:s.thick*.5+.02)
    if(innerEdge<11.0)errors.push(`${s.id}: sign enters central flight lane (${innerEdge.toFixed(1)} m)`)
  }
  const allSigns=[...prevSigns,...block.signs]
  for(let i=0;i<block.signs.length;i++){
    const a=block.signs[i]
    for(const b of allSigns){
      if(a===b)continue
      if(boxesOverlap(a.housingBox??a.box,b.housingBox??b.box,-.3))errors.push(`${a.id}: overlaps sign ${b.id}`)
    }
  }
  return {ok:errors.length===0,errors}
}

// Build convoy-spaced traffic lanes along the avenue (canal skiffs + elevated sky-trams).
// Every vehicle in the same lane shares one lane speed and evenly spaced phases so vehicles
// NEVER overtake or clip through one another at any time t.
// yMin/yMax are the single source of truth shared by draw.mjs and auditHiddenPieces.
function makeTrafficLanes(seed=4){
  const skiffs=[],trams=[]
  const skiffColors=[[.78,.28,.16],[.18,.54,.58],[.76,.58,.22],[.28,.40,.64],[.68,.32,.40]]
  const tramColors=[[.24,.72,.76],[.90,.50,.22],[.40,.68,.46],[.78,.36,.52]]
  // 10 canal skiffs: 5 outbound (o = +4.4 m, dir = +1) & 5 inbound (o = -4.4 m, dir = -1)
  // Hull sits cleanly IN the y = 0 canal water (y = 0.06 m, keel at -0.28 m, wake skimming at +0.04 m, mast top at +1.78 m).
  for(const [laneIdx,dir] of [[0,1],[1,-1]]){
    const count=5,o=dir*4.4,speed=dir>0?6.0:6.6
    const basePhase=hash(laneIdx,12,seed)
    for(let k=0;k<count;k++){
      const i=laneIdx*count+k
      const phase=(basePhase+k/count+(hash(i,13,seed)-.5)*.06+1)%1
      skiffs.push({
        id:`skiff-${i}`,kind:'skiff',lane:laneIdx,dir,o,y:.06,speed,phase,
        sMin:38,sMax:196,length:4.4,width:1.65,yMin:-.34,yMax:1.72,height:2.06,
        color:skiffColors[i%skiffColors.length]
      })
    }
  }
  // 8 sky-trams across 4 distinct lanes (y = 28 m and y = 44 m, o = ±6.4 m, well inside the clear canyon)
  // Span s = 14..220 m so trams stay fully opaque through the entire avenue and fade far over open water.
  const tramLanes=[[28,6.4,1,14.0],[28,-6.4,-1,15.0],[44,6.4,1,16.5],[44,-6.4,-1,17.5]]
  tramLanes.forEach(([y,o,dir,speed],laneIdx)=>{
    const count=2,basePhase=hash(laneIdx,22,seed)
    for(let k=0;k<count;k++){
      const i=laneIdx*count+k
      const phase=(basePhase+k/count+(hash(i,23,seed)-.5)*.08+1)%1
      trams.push({
        id:`tram-${i}`,kind:'tram',lane:laneIdx,dir,o,y,speed,phase,
        sMin:14,sMax:220,length:5.72,width:1.9,yMin:-.66,yMax:.84,height:1.50,
        color:tramColors[i%tramColors.length]
      })
    }
  })
  return {skiffs,trams}
}

// Compute bounded physical response (wave heave + fighter slipstream sway/glow) for one vehicle.
// Strictly bounded so vehicles respond organically to combat waves & fly-bys without clipping piers or neighbours.
function trafficReaction(l,x,y,z,time,calm,folk,waves){
  let heave=0,sway=0,glowMul=1
  if(calm)return [0,0,1]
  // Water shock waves heave canal skiffs vertically on the crest
  if(l.kind==='skiff'&&waves&&waves.length){
    for(let i=0;i<waves.length;i++){
      const w=waves[i]
      if(!w||!(w.a>0))continue
      const dx=x-w.at[0],dz=z-w.at[2],r=hypot(dx,dz)
      const ring=sqrt(max(0,w.r*w.r-w.at[1]*w.at[1]))
      const q=exp(-((r-ring)/4.0)*((r-ring)/4.0))*w.a
      heave+=q*.28
    }
  }
  // Passing fighters push skiffs & trams gently sideways in their slipstream and brighten warning lamps
  if(folk&&folk.length){
    for(let i=0;i<folk.length;i++){
      const f=folk[i]
      if(!f)continue
      const dx=x-f[0],dy=y-f[1],dz=z-f[2]
      const d=hypot(dx,dy,dz)
      if(d<26&&d>1e-3){
        const k=(1-d/26)*(1-d/26)
        const lat=(dx*RIGHT[0]+dz*RIGHT[1])/d
        sway+=lat*k*(l.kind==='skiff'?.55:.85)
        heave+=(dy/d)*k*(l.kind==='skiff'?.08:.45)
        glowMul+=k*.9
      }
    }
  }
  const hLo=l.kind==='skiff'?-.06:-.45,hHi=l.kind==='skiff'?.32:.55
  return [max(hLo,min(hHi,heave)),max(-.75,min(.75,sway)),min(2.2,glowMul)]
}

// Pure deterministic traffic positions at any clock time (seconds).
// Optional `env = {folk, waves}` adds bounded physical response to passing fighters and water shockwaves.
export function trafficAt(avenue,time=0,calm=false,env=null){
  const t=calm?time*.25:time,out=[]
  const folk=env?.folk??null,waves=env?.waves??null
  const groups=[avenue.traffic.skiffs,avenue.traffic.trams]
  for(let g=0;g<2;g++){
    const arr=groups[g]
    for(let i=0;i<arr.length;i++){
      const l=arr[i]
      const span=l.sMax-l.sMin
      let u=(l.phase+l.dir*l.speed*t/span)%1
      if(u<0)u+=1
      const s=l.sMin+u*span
      const bob=l.kind==='skiff'&&!calm?sin(time*2.1+l.phase*19)*.05:0
      const bx=AXIS[0]*s+RIGHT[0]*l.o,by=l.y+bob,bz=AXIS[1]*s+RIGHT[1]*l.o
      const [heave,sway,glowMul]=folk||waves?trafficReaction(l,bx,by,bz,time,calm,folk,waves):[0,0,1]
      const oNow=l.o+sway
      const at=[AXIS[0]*s+RIGHT[0]*oNow,by+heave,AXIS[1]*s+RIGHT[1]*oNow]
      const heading=[AXIS[0]*l.dir,0,AXIS[1]*l.dir]
      const edge=l.kind==='skiff'?6:10
      const fade=min(1,min((s-l.sMin)/edge,(l.sMax-s)/edge))
      out.push({...l,s,o:oNow,at,heading,fade,glowMul})
    }
  }
  return out
}

// Zero-allocation instance buffer writer for avenue/draw.mjs (writes exact 12-float strides directly).
export function fillTrafficInstances(avenue,time,calm,skiffBuf,tramBuf,stride=12,env=null){
  const t=calm?time*.25:time
  const folk=env?.folk??null,waves=env?.waves??null
  const write=(arr,buf)=>{
    const n=arr.length
    for(let i=0;i<n;i++){
      const l=arr[i],span=l.sMax-l.sMin
      let u=(l.phase+l.dir*l.speed*t/span)%1
      if(u<0)u+=1
      const s=l.sMin+u*span
      const bob=l.kind==='skiff'&&!calm?sin(time*2.1+l.phase*19)*.05:0
      let bx=AXIS[0]*s+RIGHT[0]*l.o,by=l.y+bob,bz=AXIS[1]*s+RIGHT[1]*l.o,glowMul=1
      if(!calm&&(folk?.length||waves?.length)){
        const [heave,sway,gm]=trafficReaction(l,bx,by,bz,time,calm,folk,waves)
        bx+=RIGHT[0]*sway;bz+=RIGHT[1]*sway;by+=heave;glowMul=gm
      }
      const edge=l.kind==='skiff'?6:10
      const fade=min(1,min((s-l.sMin)/edge,(l.sMax-s)/edge))
      const col=l.color,o=i*stride
      buf[o]=bx;buf[o+1]=by;buf[o+2]=bz;buf[o+3]=1
      buf[o+4]=AXIS[0]*l.dir;buf[o+5]=AXIS[1]*l.dir;buf[o+6]=fade;buf[o+7]=glowMul
      buf[o+8]=col[0];buf[o+9]=col[1];buf[o+10]=col[2];buf[o+11]=1
    }
    return n
  }
  return {skiffs:write(avenue.traffic.skiffs,skiffBuf),trams:write(avenue.traffic.trams,tramBuf)}
}

// Build the full avenue specification (Block 1 first, then Block 2 passing the exact same checks).
export function planAvenue({blocks=2,seed=4}={}){
  const chosen=BLOCK_SPECS.slice(0,max(1,min(BLOCK_SPECS.length,blocks)))
  const built=[],checks=[]
  let idx=0
  for(const spec of chosen){
    const b=buildBlock(spec,seed,idx)
    const v=validateBlock(b,built)
    if(!v.ok)throw new Error('avenue block check failed: '+v.errors.join('; '))
    built.push(b);checks.push(v);idx+=b.towers.length
  }
  const towers=built.flatMap(b=>b.towers)
  const signs=built.flatMap(b=>b.signs)
  const awnings=built.flatMap(b=>b.awnings)
  const doorways=built.flatMap(b=>b.doorways)
  const lanterns=built.flatMap(b=>b.lanterns)
  const stalls=built.flatMap(b=>b.stalls)
  const crossings=built.flatMap(b=>b.crossings)
  const rooms=new Map()
  for(const b of built)for(const [k,v] of b.rooms)rooms.set(k,v)
  // Harbour channel beacons guiding the eye from the avenue end out to The Spark Gap
  // Positioned in open harbour water past the quay ends (s > 140 m, |o| = 11.4 m) clear of quays & skiffs.
  const beacons=[]
  for(const side of [-1,1])for(const sM of [144,166,190]){
    const oM=side*11.4
    const at=worldAt(sM,2.8,oM)
    beacons.push({
      id:`beacon-${round(sM)}-${side>0?'e':'w'}`,
      s:sM,o:oM,y:2.8,at,
      box:aabbAt([at[0],at[1]-.25,at[2]],.46,2.1,.46),
      color:side<0?[1.35,.72,.24]:[.30,1.15,1.25]
    })
  }
  return {
    key:'spark',seed,axis:AXIS,right:RIGHT,open:OPEN,
    blocks:built,checks,towers,signs,awnings,doorways,lanterns,stalls,crossings,rooms,beacons,
    traffic:makeTrafficLanes(seed)
  }
}

// Raise one avenue tower into the breakable Spark City voxel grid, with real floors,
// clean stairwell openings (starting right at the ground-floor shop!), lit windows, and distinct crown.
function raiseTower(grid,t,flats,seed,buildingId){
  const {cx,cz,w,h,crown,style}=t
  const put=(x,y,z,v)=>{if(v&&x>=0&&z>=0&&x<X&&z<Z&&y>=0&&y<Y-3)grid.set(x,y,z,v)}
  const face=(x,z)=>abs(x)>=abs(z)?(x>0?[0,z]:[1,z]):(z>0?[2,x]:[3,x])
  const bay=(x,y,z,tall,wide)=>{const [f,u]=face(x,z);return buildingId*65536+floor(y/tall)*256+f*32+floor((u+15)/wide)}
  const flat=(k,x,y,z,on,off)=>{
    if(hash(k,7,seed)>.62)return off
    let h_=flats.get(k);if(!h_)flats.set(k,h_={who:null,on,off,cells:[]})
    h_.cells.push(grid.at(x,y,z));return off
  }

  // Pier foundation
  for(let dz=-w-1;dz<=w+1;dz++)for(let dx=-w-1;dx<=w+1;dx++){
    const gx=cx+dx,gz=cz+dz
    if(gx>=0&&gz>=0&&gx<X&&gz<Z&&!grid.get(gx,0,gz))put(gx,0,gz,P.pier)
  }

  const cBase=t.crownBase
  const widthAt=y=>towerHalfWidth(t,y)
  const inside=(dx,y,dz)=>{
    const q=widthAt(y)
    if(y<cBase){
      return max(abs(dx),abs(dz))<=q
    }
    if(crown==='market'){
      const dy=y-cBase
      return max(abs(dx),abs(dz))<=w&&abs(dx)<=max(0,w-dy)
    }
    if(crown==='dome'){
      const dy=y-cBase,r=w-.2
      return dx*dx+dz*dz+dy*dy<=r*r||(y>=h-2&&dx===0&&dz===0)
    }
    if(crown==='twinFin'){
      const q2=max(2,w-1)
      return abs(dx)===q2&&abs(dz)<=q2
    }
    if(crown==='slanted'){
      const q2=max(2,w-1)
      return max(abs(dx),abs(dz))<=q2&&dx+dz<=(h-y)*.95-1
    }
    if(crown==='spire'){
      const dy=y-cBase
      if(dy<2)return max(abs(dx),abs(dz))<=max(1,w-2)
      if(dy<5)return abs(dx)+abs(dz)<=1
      return dx===0&&dz===0
    }
    // stepped parapet + terrace
    const q2=max(2,w-1)
    return y<cBase+3?max(abs(dx),abs(dz))<=q2&&(max(abs(dx),abs(dz))===q2||y===cBase):max(abs(dx),abs(dz))<=1
  }

  const n=2*w+3,vol=new Uint8Array(n*n*(h+2)),idx=(x,y,z)=>x+w+1+n*(z+w+1+n*(y+1))
  for(let y=0;y<h;y++)for(let dz=-w;dz<=w;dz++)for(let dx=-w;dx<=w;dx++)if(inside(dx,y,dz))vol[idx(dx,y,dz)]=1

  t.wallCells=[]
  for(let y=0;y<h;y++){
    const cut=stairCutForSlab(t,y)
    for(let dz=-w;dz<=w;dz++)for(let dx=-w;dx<=w;dx++){
      if(!vol[idx(dx,y,dz)])continue
      const wall=!(vol[idx(dx+1,y,dz)]&&vol[idx(dx-1,y,dz)]&&vol[idx(dx,y,dz+1)]&&vol[idx(dx,y,dz-1)])
      const lid=y>0&&!(vol[idx(dx,y+1,dz)]&&vol[idx(dx,y-1,dz)])
      let hold=false
      if(y>0&&!wall&&!lid)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(!vol[idx(dx+a,y+1,dz+b)]||!vol[idx(dx+a,y-1,dz+b)])hold=true
      let isFloor=y%FLOOR_CELLS===0
      // Cut clean stairwell opening through interior structural floor slabs (including y=4 above ground shop).
      if(isFloor&&cut&&!wall&&!lid&&!hold&&dx===cut.dx&&dz>=cut.dz0&&dz<=cut.dz1)isFloor=false
      if(!(wall||lid||hold||isFloor))continue

      const gx=cx+dx,gz=cz+dz
      let id=0
      if(y===0)id=P.pier
      else if(y>=cBase){
        if(crown==='market')id=wall||lid?P.cedarRed:P.cedarDark
        else if(crown==='dome')id=y>=h-2?P.bell:P.patina
        else if(crown==='twinFin')id=P.bronze
        else if(crown==='slanted')id=wall?P.glassEdge:P.glassDeep
        else if(crown==='spire')id=y===h-1?P.beacon:P.steel
        else id=y===h-1?P.bronze:P.stone
      }else if(!wall){
        id=style==='arcade'||style==='stone'?P.sand:P.glassDeep
      }else if(lid){
        id=P.bronze
      }else if(y<4){
        id=y===3?P.bronze:(dx+dz+30)%3===0?P.stone:flat(bay(dx,0,dz,4,3),gx,y,gz,P.slot,SHUT)
      }else if(style==='glass'){
        const q=widthAt(y),corner=abs(dx)===q&&abs(dz)===q
        id=corner?P.glassEdge:y%8===7?P.steel:flat(bay(dx,y,dz,3,3),gx,y,gz,P.glassWarm,P.glassDeep)
      }else if(style==='steel'){
        const q=widthAt(y),corner=abs(dx)===q&&abs(dz)===q
        id=corner?P.steel:y%4===2?flat(bay(dx,y,dz,4,3),gx,y,gz,P.glassWarm,P.slab):P.slab
      }else{
        // arcade / stone
        const c=dx+dz+30
        id=y%4&&c%2?flat(bay(dx,y,dz,4,3),gx,y,gz,P.slot,SHUT):y%8===7?P.bronze:style==='arcade'?P.sand:P.stone
      }
      if(id){
        put(gx,y,gz,id)
        if(wall&&y>=1&&y<cBase)t.wallCells.push(grid.at(gx,y,gz))
      }
    }
  }
}

// Clear old generic skyline buildings inside the avenue strip, raise our validated
// avenue blocks into Spark City's town, add stepped crossings, populate avenue quay
// stalls/sweepers & high festoon cords without orphaning props, and rebuild live
// day/night window rounds so avenue towers light up and dim properly.
export function applyAvenue(town,{blocks=2}={}){
  if(!town?.near||town.near.key!=='spark')return null
  const seed=town.near.seed??4,grid=town.near.grid
  const avenue=planAvenue({blocks,seed})
  const sLo=avenue.blocks[0].sRange[0]-1,sHi=avenue.blocks.at(-1).sRange[1]+1
  const inLotZone=(sCell,oCell)=>sCell>=sLo-3&&sCell<=sHi+3&&abs(oCell)<=24
  const inClearedQuay=(sCell,oCell)=>sCell>=sLo&&sCell<=sHi&&abs(oCell)<OPEN+2.5

  // 1. Remove old generic skyline lots overlapping the avenue strip or colliding with any avenue tower footprint.
  const keepStood=[],clearLots=[]
  for(const lot of town.near.stood){
    const [lx,lz,lw]=lot
    const u=lx-MX,v=lz-MZ,s=u*AXIS[0]+v*AXIS[1],o=abs(u*RIGHT[0]+v*RIGHT[1])
    const hitsTower=avenue.towers.some(t=>max(abs(t.cx-lx),abs(t.cz-lz))<=t.w+lw+2)
    if(inLotZone(s,o)||hitsTower)clearLots.push(lot)
    else keepStood.push(lot)
  }
  for(const [lx,lz,lw,lh] of clearLots){
    for(let y=1;y<=min(Y-2,lh+8);y++)for(let dz=-lw-1;dz<=lw+1;dz++)for(let dx=-lw-1;dx<=lw+1;dx++){
      const gx=lx+dx,gz=lz+dz
      if(gx>=0&&gz>=0&&gx<X&&gz<Z)grid.set(gx,y,gz,0)
    }
  }

  // 2. Ensure the avenue quays (o in [6, 11.5]) and canal (o < 6) are cleanly paved and open,
  //    and add stepped walkable crossings at every block's crossing positions.
  const crossSet=avenue.crossings.map(c=>c.sCell)
  for(let z=1;z<Z-1;z++)for(let x=1;x<X-1;x++){
    const u=x+.5-MX,v=z+.5-MZ,s=u*AXIS[0]+v*AXIS[1],o=abs(u*RIGHT[0]+v*RIGHT[1])
    if(s<sLo||s>sHi)continue
    if(o<OPEN+2.5){
      for(let y=1;y<Y-2;y++)grid.set(x,y,z,0) // clear canal & quay air cleanly
      if(o>=OPEN-3)grid.set(x,0,z,P.pier) // solid quay sidewalks
      else grid.set(x,0,z,0) // open water canal
    }
    // Crossings: open-water span y=2 (o < 5.1), grounded pier abutment y=0,1,2 (o in [5.1, 6.6)),
    // stepped ramp y=0,1 (o in [6.6, 8.2)) so people walk seamlessly quay(1) -> ramp(2) -> bridge(3).
    for(const sc of crossSet){
      const ds=abs(s-sc)
      if(ds<1.85&&o<OPEN+1.5){
        if(o<5.1){
          grid.set(x,2,z,P.pier)
        }else if(o<6.6){
          grid.set(x,0,z,P.pier);grid.set(x,1,z,P.pier);grid.set(x,2,z,P.pier)
        }else if(o<8.2){
          grid.set(x,0,z,P.pier);grid.set(x,1,z,P.pier)
        }else{
          grid.set(x,0,z,P.pier)
        }
      }
    }
  }

  // 3. Raise every validated avenue tower into the breakable grid and stood list.
  const flats=new Map()
  let bId=900
  const crownN={slanted:.12,spire:.38,stepped:.62,twinFin:.88,dome:.62,market:.40}
  for(const t of avenue.towers){
    raiseTower(grid,t,flats,seed,++bId)
    const isRow=t.crown==='market'
    keepStood.push([t.cx,t.cz,t.w,t.h,isRow,crownN[t.crown]??.35,.55])
  }

  // 4. Support flood-fill from y=0 so ZERO cells hang in midair.
  const held=new Uint8Array(grid.cells.length),q=[]
  for(let z=0;z<Z;z++)for(let x=0;x<X;x++)if(grid.get(x,0,z)){const i=grid.at(x,0,z);held[i]=1;q.push(i)}
  const ny=X*Z
  while(q.length){
    const i=q.pop(),x=i%X,z=floor(i/X)%Z,y=floor(i/ny)
    for(const n of [x+1<X?i+1:-1,x?i-1:-1,z+1<Z?i+X:-1,z?i-X:-1,y+1<Y?i+ny:-1,y?i-ny:-1]){
      if(n>=0&&grid.cells[n]&&!held[n]){held[n]=1;q.push(n)}
    }
  }
  for(let i=0;i<grid.cells.length;i++)if(!held[i])grid.cells[i]=0

  // 5. Update stood & homes cleanly (filtering out homes inside cleared corridor/towers,
  //    appending avenue lit windows, and remapping surviving job crews).
  town.near.stood.length=0
  for(const s of keepStood)town.near.stood.push(s)

  const avenueCellSet=new Set()
  for(const h of flats.values())for(const idx of h.cells)avenueCellSet.add(idx)

  const oldHomes=town.near.homes.slice()
  const oldToNew=new Map()
  const newHomes=[]
  for(let oi=0;oi<oldHomes.length;oi++){
    const h=oldHomes[oi]
    h.cells=h.cells.filter(i=>!avenueCellSet.has(i)&&(grid.cells[i]===h.on||grid.cells[i]===h.off))
    if(h.cells.length){
      oldToNew.set(oi,newHomes.length)
      newHomes.push(h)
    }
  }
  for(const h of flats.values()){
    h.cells=h.cells.filter(i=>grid.cells[i]===h.off)
    if(!h.cells.length)continue
    h.who=person(seed+31,newHomes.length)
    newHomes.push(h)
  }
  town.near.homes.length=0
  for(const h of newHomes)town.near.homes.push(h)

  // 6. Preserve non-displaced jobs (no orphaning outside o < OPEN + 2.5!), add lively avenue
  //    quay vendors & sweepers between crossings, and remap crew homes cleanly without double-booking.
  if(Array.isArray(town.near.jobs)){
    const keepJobs=[]
    const hitsAveTower=(jx,jz)=>avenue.towers.some(t=>max(abs(t.cx-jx),abs(t.cz-jz))<=t.w+2)
    for(const job of town.near.jobs){
      const [sm,om]=soOf(job.at[0],job.at[2])
      const sCell=sm/CELL,oCell=om/CELL
      const [jx,,jz]=cellOf(job.at[0],0,job.at[2])
      const grounded=!!grid.get(jx,0,jz)&&!grid.get(jx,1,jz)
      const tipOk=!job.tip||!!grid.get(job.tip[0],job.tip[1],job.tip[2])
      if(!inClearedQuay(sCell,oCell)&&!hitsAveTower(jx,jz)&&grounded&&tipOk){
        keepJobs.push(job)
      }
    }
    // Add active avenue quay vendors (one-to-one with physical avenue.stalls!) and street sweepers well clear of lanterns.
    for(const st of avenue.stalls){
      const [jx,,jz]=cellOf(st.at[0],0,st.at[2])
      if(grid.get(jx,0,jz)&&!grid.get(jx,1,jz)&&!hitsAveTower(jx,jz)){
        const over=[-RIGHT[0]*st.side,-RIGHT[1]*st.side] // vendor faces out toward the canal
        keepJobs.push({kind:'sell',at:[...st.at],along:[AXIS[0],AXIS[1]],over,tip:null,crew:[[-1,-1],[-1,-1]]})
      }
    }
    const sweepSpots=[[123.0,-1]] // 5 m clear of crossing (118 m) and lantern (128 m)
    for(const [sM,side] of sweepSpots){
      const at=worldAt(sM,CELL,side*17.4)
      const [jx,,jz]=cellOf(at[0],0,at[2])
      if(grid.get(jx,0,jz)&&!grid.get(jx,1,jz)&&!hitsAveTower(jx,jz)){
        const over=[-RIGHT[0]*side,-RIGHT[1]*side]
        keepJobs.push({kind:'sweep',at,along:[AXIS[0],AXIS[1]],over,tip:null,crew:[[-1,-1]]})
      }
    }
    const taken=new Set()
    for(const job of keepJobs){
      for(const spot of job.crew){
        for(let k=0;k<spot.length;k++){
          const mapped=oldToNew.get(spot[k])
          if(mapped!==undefined&&!taken.has(mapped)){spot[k]=mapped;taken.add(mapped)}
          else spot[k]=-1
        }
      }
    }
    const validJobs=[]
    for(let j=0;j<keepJobs.length;j++){
      const job=keepJobs[j]
      let ok=true
      for(let n=0;n<job.crew.length&&ok;n++){
        const spot=job.crew[n]
        for(let k=0;k<spot.length;k++){
          if(spot[k]>=0)continue
          let best=-1,bestD=1e18
          for(let hi=0;hi<newHomes.length;hi++){
            if(taken.has(hi))continue
            const c=newHomes[hi].cells[0]
            const hx=(c%X+.5-MX)*CELL-job.at[0],hz=(floor(c/X)%Z+.5-MZ)*CELL-job.at[2],hy=floor(c/ny)*CELL
            const d=hx*hx+hz*hz+hy*hy
            if(d<bestD){bestD=d;best=hi}
          }
          if(best<0){ok=false;break}
          taken.add(best)
          spot[k]=best
          let from=hash(j,n,seed+5)+(k*.5);from-=floor(from)
          newHomes[best].who={from,out:.5,bed:.64,sleep:.25}
        }
      }
      if(ok)validJobs.push(job)
    }
    town.near.jobs.length=0
    for(const job of validJobs)town.near.jobs.push(job)
  }

  // Keep valid non-avenue cords whose wall endpoints still stand, and add high festoon light cords across the avenue!
  if(Array.isArray(town.near.cords)){
    const keepCords=[]
    for(const cord of town.near.cords){
      const [a,b]=cord.ends
      if(!grid.get(a[0],a[1],a[2])||!grid.get(b[0],b[1],b[2]))continue
      const [ax,,az]=centerOfCell(a[0],a[1],a[2])
      const [bx,,bz]=centerOfCell(b[0],b[1],b[2])
      const [sa,oa]=soOf(ax,az),[sb,ob]=soOf(bx,bz)
      if(inClearedQuay(sa/CELL,oa/CELL)||inClearedQuay(sb/CELL,ob/CELL))continue
      // Also drop old cords spanning across the cleared avenue canyon
      if(sa/CELL>=sLo&&sa/CELL<=sHi&&sb/CELL>=sLo&&sb/CELL<=sHi&&oa*ob<0)continue
      keepCords.push(cord)
    }
    // Add 3 high festoon lantern cords anchored solidly between opposite avenue towers (y = 9 cells = 19 m,
    // clear above the 10-13 m street flight pass and well below the 28 m sky-tram lanes).
    const pairIds=[['b1-w1','b1-e1'],['b1-w2','b1-e2'],['b2-w1','b2-e1']]
    const byId=new Map(avenue.towers.map(t=>[t.id,t]))
    for(const [wId,eId] of pairIds){
      const wt=byId.get(wId),et=byId.get(eId)
      if(!wt||!et)continue
      const yC=9
      const a=[wt.cx+wt.w,yC,wt.cz],b=[et.cx-et.w,yC,et.cz]
      if(grid.get(a[0],a[1],a[2])&&grid.get(b[0],b[1],b[2])){
        keepCords.push({ends:[a,b],sag:1.6})
      }
    }
    town.near.cords.length=0
    for(const cord of keepCords)town.near.cords.push(cord)
  }

  // 7. Tend windows now and refresh town.tick so day/night window updates cover every avenue tower.
  tend(grid,town.near.homes,0)
  const rounds=Array.from({length:ROUND},(_,k)=>town.near.homes.filter((_,i)=>i%ROUND===k))
  town.tick=s=>tend(s.grid,rounds[s.tick%ROUND],s.time,i=>s.dirty.add(i))

  // 8. Far-land harbour view guarantee: ensure no far lot intrudes into the avenue's harbour mouth sightline.
  if(town.sky?.lots){
    for(let i=town.sky.lots.length-1;i>=0;i--){
      const L=town.sky.lots[i],[sm,om]=soOf(L.x,L.z)
      if(sm>140&&sm<720&&abs(om)<OPEN*CELL+L.w*.6)town.sky.lots.splice(i,1)
    }
  }

  town.near.avenue=avenue
  town.avenue=avenue
  return avenue
}

// Check which avenue towers currently have any broken wall cells in the live grid.
export function brokenTowers(avenue,grid){
  const out=[]
  if(!avenue||!grid)return out
  const cells=grid.cells
  for(const t of avenue.towers){
    let missing=0
    for(let i=0;i<t.wallCells.length;i++)if(!cells[t.wallCells[i]])missing++
    if(missing>0)out.push({tower:t,missing})
  }
  return out
}

// Check whether a specific sign's host tower wall behind it is still standing.
export function signIntact(sign,grid){
  if(!grid)return true
  const [cx,cy,cz]=cellOf(sign.wallAt[0],sign.wallAt[1],sign.wallAt[2])
  // Require direct anchor cell (not a 3x3 distant neighbour) so breaking the wall right behind a sign drops it cleanly.
  return !!grid.get(cx,cy,cz)
}

// Check whether a tower's awning anchor wall is still intact along its span.
export function awningIntact(aw,grid){
  if(!grid)return true
  const wx=aw.wallAt[0],wy=aw.wallAt[1]
  for(const z of [aw.z0+1.2,(aw.z0+aw.z1)*.5,aw.z1-1.2]){
    const [cx,cy,cz]=cellOf(wx,wy,z)
    if(!grid.get(cx,cy,cz))return false
  }
  return true
}

// Check whether a tower's ground-floor shopfront wall behind the portico/doorway is still intact.
export function doorwayIntact(dw,grid){
  if(!grid)return true
  const wx=dw.wallAt[0],wy=dw.wallAt[1]
  for(const dz of [-1.2,0,1.2]){
    const [cx,cy,cz]=cellOf(wx,wy,dw.zMid+dz)
    if(!grid.get(cx,cy,cz))return false
  }
  return true
}

// Exact dense voxel occupancy test: checks EVERY voxel cell intersecting the inset box
// (impossible to step over a 2 m solid voxel regardless of box length).
function boxHitsSolid(box,grid,pad=.03){
  if(!grid)return false
  const [x0,y0,z0,x1,y1,z1]=box
  const ax0=min(x0+pad,(x0+x1)*.5),ax1=max(x1-pad,(x0+x1)*.5)
  const ay0=min(y0+pad,(y0+y1)*.5),ay1=max(y1-pad,(y0+y1)*.5)
  const az0=min(z0+pad,(z0+z1)*.5),az1=max(z1-pad,(z0+z1)*.5)
  const [cx0,cy0,cz0]=cellOf(ax0,ay0,az0)
  const [cx1,cy1,cz1]=cellOf(ax1,ay1,az1)
  for(let cy=max(0,cy0);cy<=min(Y-1,cy1);cy++){
    for(let cz=max(0,cz0);cz<=min(Z-1,cz1);cz++){
      for(let cx=max(0,cx0);cx<=min(X-1,cx1);cx++){
        if(grid.get(cx,cy,cz))return true
      }
    }
  }
  return false
}

// Exact oriented vehicle hull vs axis-aligned box test (uses true [yMin, yMax] and rotated hull footprint).
function orientedVehicleHitsBox(v,box){
  const hl=v.length*.5,hw=v.width*.5
  const vy0=v.at[1]+(v.yMin??-v.height*.5),vy1=v.at[1]+(v.yMax??v.height*.5)
  if(vy1<=box[1]||vy0>=box[4])return false
  const [fx,,fz]=v.heading,rx=-fz,rz=fx
  // First reject by exact tight AABB of the rotated hull
  const ex=abs(fx)*hl+abs(rx)*hw,ez=abs(fz)*hl+abs(rz)*hw
  if(v.at[0]+ex<=box[0]||v.at[0]-ex>=box[3]||v.at[2]+ez<=box[2]||v.at[2]-ez>=box[5])return false
  // Separating-axis test on the vehicle's own local (f, r) axes against the AABB
  const bx=(box[0]+box[3])*.5-v.at[0],bz=(box[2]+box[5])*.5-v.at[2]
  const bhx=(box[3]-box[0])*.5,bhz=(box[5]-box[2])*.5
  const projF=abs(bx*fx+bz*fz),extF=abs(fx)*bhx+abs(fz)*bhz+hl
  if(projF>=extF)return false
  const projR=abs(bx*rx+bz*rz),extR=abs(rx)*bhx+abs(rz)*bhz+hw
  return projR<extR
}

// Audit every avenue piece (sign housings, brackets, awnings, doorways, lanterns, stalls, beacons,
// crosswalks, bollards, ground + upper rooms/floors/stairs/treads/handrails/guard-rails/
// furniture/lamps, and full-loop undisturbed + wave/fighter-displaced traffic) for pieces hidden inside others.
export function auditHiddenPieces(avenue,grid,{times=[0,2,4,6,8,10,12,14,16,18,20,22,24,26,28]}={}){
  const violations=[]
  let checked=0
  const cellSolid=(x,y,z)=>{
    if(!grid)return false
    const [cx,cy,cz]=cellOf(x,y,z)
    if(cx<0||cx>=X||cy<0||cy>=Y||cz<0||cz>=Z)return false
    return !!grid.get(cx,cy,cz)
  }

  // 1. Signs (including full padded iron/bronze bezel housingBox) & brackets.
  for(const s of avenue.signs){
    checked++
    const hBox=s.housingBox??s.box
    if(boxHitsSolid(hBox,grid,.02))violations.push({kind:'sign-in-wall',id:s.id})
    if(grid&&!signIntact(s,grid))violations.push({kind:'sign-floating-bracket',id:s.id})
    for(let bi=0;bi<(s.brackets?.length??0);bi++){
      checked++
      if(boxHitsSolid(s.brackets[bi],grid,.03))violations.push({kind:'bracket-in-wall',id:`${s.id}-b${bi}`})
    }
  }
  for(let i=0;i<avenue.signs.length;i++)for(let j=i+1;j<avenue.signs.length;j++){
    const a=avenue.signs[i],b=avenue.signs[j]
    if(boxesOverlap(a.housingBox??a.box,b.housingBox??b.box))violations.push({kind:'sign-overlap',id:`${a.id}/${b.id}`})
  }

  // 2. Awnings, shopfront doorways, street lanterns, quay market stalls, and harbour beacons.
  for(const aw of avenue.awnings??[]){
    checked++
    if(boxHitsSolid(aw.box,grid,.02))violations.push({kind:'awning-in-wall',id:aw.id})
  }
  for(const dw of avenue.doorways??[]){
    checked++
    if(boxHitsSolid(dw.box,grid,.015))violations.push({kind:'doorway-in-wall',id:dw.id})
  }
  for(const ln of avenue.lanterns??[]){
    checked++
    if(boxHitsSolid(ln.box,grid,.02))violations.push({kind:'lantern-in-solid',id:ln.id})
    if(grid&&!cellSolid(ln.at[0],ln.y-.5,ln.at[2]))violations.push({kind:'lantern-floating',id:ln.id})
  }
  for(const st of avenue.stalls??[]){
    checked++
    if(boxHitsSolid(st.box,grid,.03))violations.push({kind:'stall-in-solid',id:st.id})
    if(grid&&!cellSolid(st.at[0],st.y-.5,st.at[2]))violations.push({kind:'stall-floating',id:st.id})
    for(const ln of avenue.lanterns??[]){
      if(hypot(st.at[0]-ln.at[0],st.at[2]-ln.at[2])<3.0)violations.push({kind:'stall-too-close-lantern',id:`${st.id}/${ln.id}`})
    }
    for(const aw of avenue.awnings??[]){
      if(boxesOverlap(st.box,aw.box))violations.push({kind:'stall-hits-awning',id:`${st.id}/${aw.id}`})
    }
    for(const dw of avenue.doorways??[]){
      if(boxesOverlap(st.box,dw.box))violations.push({kind:'stall-hits-doorway',id:`${st.id}/${dw.id}`})
    }
    for(const t of avenue.towers){
      if(boxesOverlap(st.box,t.box))violations.push({kind:'stall-in-tower',id:`${st.id}/${t.id}`})
    }
  }
  for(const bc of avenue.beacons??[]){
    checked++
    if(bc.box&&boxHitsSolid(bc.box,grid,.02))violations.push({kind:'beacon-in-solid',id:bc.id})
  }

  // 3. Interior rooms (ground shop + all upper storeys): floors, stairs (EVERY tread + BOTH handrails!),
  //    stairwell guard rails, furniture, and lamps checked against live grid + cavity + siblings.
  for(const t of avenue.towers){
    const r=avenue.rooms.get(t.id)
    if(!r)continue
    const [x0,,z0,x1,,z1]=t.box
    const inCavity=b=>{
      const yCell=floor(b[1]/CELL),q=min(towerHalfWidth(t,yCell),towerHalfWidth(t,floor((b[4]-.05)/CELL)))
      const inset=(t.w-q)*CELL+CELL+.1
      return b[0]>=x0+inset&&b[3]<=x1-inset&&b[2]>=z0+inset&&b[5]<=z1-inset&&b[1]>=CELL&&b[4]<=t.crownBase*CELL
    }
    for(const fl of r.floors){
      checked++
      if(boxHitsSolid(fl.box,grid,.02))violations.push({kind:'floor-in-voxel',id:`${t.id}-f${fl.storey}`})
    }
    for(const gd of r.guards??[]){
      checked++
      if(!inCavity(gd.box))violations.push({kind:'guard-outside-cavity',id:`${t.id}-g${gd.storey}-${gd.side}`})
      if(boxHitsSolid(gd.box,grid,.02))violations.push({kind:'guard-in-voxel',id:`${t.id}-g${gd.storey}-${gd.side}`})
    }
    for(const st of r.stairs){
      checked++
      if(st.box[4]>t.crownBase*CELL)violations.push({kind:'stair-pierces-crown',id:`${t.id}-st${st.storey}`})
      for(let k=0;k<st.treads.length;k++){
        checked++
        const tr=st.treads[k]
        if(tr[4]>t.crownBase*CELL)violations.push({kind:'tread-pierces-crown',id:`${t.id}-st${st.storey}-t${k}`})
        if(boxHitsSolid(tr,grid,.02))violations.push({kind:'stair-in-voxel',id:`${t.id}-st${st.storey}-t${k}`})
      }
      for(let k=0;k<(st.rails?.length??0);k++){
        checked++
        if(boxHitsSolid(st.rails[k],grid,.02))violations.push({kind:'handrail-in-voxel',id:`${t.id}-st${st.storey}-r${k}`})
      }
      for(const fl of r.floors){
        if(boxesOverlap(st.box,fl.box))violations.push({kind:'stair-in-floor',id:`${t.id}-st${st.storey}`})
      }
    }
    for(const f of r.furniture){
      checked++
      if(!inCavity(f.box))violations.push({kind:'furniture-in-wall',id:`${t.id}-${f.kind}-${f.storey}`})
      if(boxHitsSolid(f.box,grid,.02))violations.push({kind:'furniture-in-voxel',id:`${t.id}-${f.kind}-${f.storey}`})
    }
    for(const l of r.lamps){
      checked++
      if(!inCavity(l.box))violations.push({kind:'lamp-outside-cavity',id:`${t.id}-lamp-${l.storey}`})
      if(boxHitsSolid(l.box,grid,.02))violations.push({kind:'lamp-in-voxel',id:`${t.id}-lamp-${l.storey}`})
      for(const fl of r.floors)if(boxesOverlap(l.box,fl.box))violations.push({kind:'lamp-in-floor',id:`${t.id}-lamp-${l.storey}`})
      for(const st of r.stairs)if(boxesOverlap(l.box,st.box))violations.push({kind:'lamp-in-stair',id:`${t.id}-lamp-${l.storey}`})
      for(const gd of r.guards??[])if(boxesOverlap(l.box,gd.box))violations.push({kind:'lamp-in-guard',id:`${t.id}-lamp-${l.storey}`})
      for(const f of r.furniture)if(boxesOverlap(l.box,f.box))violations.push({kind:'lamp-in-furniture',id:`${t.id}-lamp-${l.storey}`})
    }
    for(let i=0;i<r.furniture.length;i++){
      for(let j=i+1;j<r.furniture.length;j++){
        if(boxesOverlap(r.furniture[i].box,r.furniture[j].box))violations.push({kind:'furniture-overlap',id:t.id})
      }
      for(const st of r.stairs){
        if(boxesOverlap(r.furniture[i].box,st.box))violations.push({kind:'furniture-in-stair',id:t.id})
      }
      for(const gd of r.guards??[]){
        if(boxesOverlap(r.furniture[i].box,gd.box))violations.push({kind:'furniture-in-guard',id:t.id})
      }
    }
  }

  // 4. Crossing bollards & crosswalk stripes must sit cleanly on decks and never inside solid blocks.
  for(const c of avenue.crossings){
    for(const b of c.bollards){
      checked++
      for(const t of avenue.towers)if(boxesOverlap(b.box,t.box))violations.push({kind:'bollard-in-tower',id:c.id})
      if(boxHitsSolid(b.box,grid,.02))violations.push({kind:'bollard-in-solid',id:c.id})
    }
    for(const st of c.stripes){
      checked++
      if(st.box&&boxHitsSolid(st.box,grid,.01))violations.push({kind:'stripe-in-solid',id:c.id})
      if(grid&&!cellSolid(st.at[0],st.y-.4,st.at[2]))violations.push({kind:'stripe-floating',id:c.id})
    }
  }

  // 5. Traffic vehicles across the full 28 s skiff loop period — BOTH undisturbed AND under worst-case
  //    wave heave & fighter slipstream displacement! Uses true [yMin, yMax] bounds (including skiff mast).
  const checkTrafficList=(list,tag)=>{
    for(let i=0;i<list.length;i++){
      const v=list[i]
      checked++
      const hl=v.length*.5,hw=v.width*.5
      const yLo=max(.08,v.at[1]+(v.yMin??-v.height*.5)),yHi=v.at[1]+(v.yMax??v.height*.5)
      const [fx,,fz]=v.heading,rx=-fz,rz=fx
      let hitSolid=false
      for(const dl of [-hl,0,hl])for(const dw of [-hw,hw])for(const py of [yLo,yHi]){
        const px=v.at[0]+fx*dl+rx*dw,pz=v.at[2]+fz*dl+rz*dw
        if(cellSolid(px,py,pz)){hitSolid=true;break}
      }
      if(hitSolid)violations.push({kind:'traffic-in-solid',id:`${v.id}@${tag}`})
      // Vehicle vs vehicle
      for(let j=i+1;j<list.length;j++){
        const u=list[j]
        const vy0=v.at[1]+(v.yMin??-v.height*.5),vy1=v.at[1]+(v.yMax??v.height*.5)
        const uy0=u.at[1]+(u.yMin??-u.height*.5),uy1=u.at[1]+(u.yMax??u.height*.5)
        if(vy0<uy1&&vy1>uy0&&abs(v.o-u.o)<(v.width+u.width)*.5&&abs(v.s-u.s)<(v.length+u.length)*.5){
          violations.push({kind:'traffic-overlap',id:`${v.id}/${u.id}@${tag}`})
        }
      }
      // Oriented vehicle hull vs sign housing
      for(const s of avenue.signs){
        if(orientedVehicleHitsBox(v,s.housingBox??s.box)){
          violations.push({kind:'traffic-in-sign',id:`${v.id}/${s.id}@${tag}`})
        }
      }
    }
  }
  for(const time of times){
    checkTrafficList(trafficAt(avenue,time,false),`${time}`)
  }
  // Stress check with active sea shockwaves + nearby fighters pushing skiffs & trams at max bounded displacement
  const stressEnv={
    folk:[worldAt(68,5,0),worldAt(96,28,0),worldAt(110,44,0)],
    waves:[{at:worldAt(76,0,0),r:4.5,a:1.8},{at:worldAt(98,0,0),r:4.5,a:1.8}]
  }
  for(const time of [0,7,14,21]){
    checkTrafficList(trafficAt(avenue,time,false,stressEnv),`${time}-stress`)
  }
  return {hiddenCount:violations.length,violations,checkedCount:checked}
}
