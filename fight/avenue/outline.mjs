// Smooth-city outline helpers for Spark City's avenue so early smooth-city
// crowns and canal crossings match the avenue's exact geometry from frame 1.
const {max}=Math

// Draw Spark City's avenue crossings (s = 29, 38, 49, 59 at yDeck = 6.0 m top, with grounded abutments).
export function outlineCrossings(t,a,c,open,avenue){
  for(const cr of avenue.crossings){
    const d=cr.sCell
    const end=(v,y)=>[144+2*(a*d-c*v),y,144+2*(c*d+a*v)]
    // t.bar takes half-extents (w, h): center y = 5.0, h = 1.0 -> [4.0, 6.0] flush with crosswalk stripes at 6.04 m
    t.bar(end(-6.6,5.0),end(6.6,5.0),3.7,1.0)
    // Stepped ramps & grounded abutments connecting quay (y = 2.0) -> ramp (y = 4.0) -> bridge (y = 6.0)
    for(const side of [-1,1]){
      const [ax,,az]=end(side*5.8,0)
      t.bar([ax,2.0,az],[ax,5.0,az],1.5,3.7,[a,0,c])
      const [rx,,rz]=end(side*7.4,0)
      t.bar([rx,2.0,rz],[rx,4.0,rz],1.5,3.7,[a,0,c])
    }
  }
}

// Draw one avenue tower's exact shaft setback and crown silhouette in smooth-city's outline pass.
export function outlineTower({t,C,paint,join,roof,band,ring},tower){
  const x=tower.cx*2+1,z=tower.cz*2+1,R=2*tower.w+1,H=2*tower.h
  const cBase=2*tower.crownBase,bronze=C[4],light=.42
  const {crown,style}=tower

  if(crown==='market'){
    paint('stone',C.sand,light)
    const top=join(band(R,1.98),band(R,cBase))
    paint('roof')
    roof(join(top,band(1,H,.16,R)))
    return
  }

  // Shaft with exact setback height matching towerHalfWidth
  const hasSetback=crown!=='dome'
  const setY=hasSetback?Math.ceil(tower.crownBase*(crown==='stepped'?.65:.72))*2:cBase
  const R2=max(5,R-2)
  const wallKin=style==='glass'?'glass':style==='steel'?'glass':'stone'
  const wallCol=style==='glass'?C.glass:style==='steel'?C.metal:style==='arcade'?C.sand:C.stone

  paint('stone',style==='arcade'?C.sand:C.stone,light)
  let a=join(band(R,1.98,.06),band(R,8,.06))
  paint('metal',bronze)
  a=join(a,band(R,8.4,.06))
  paint(wallKin,wallCol,light)
  if(hasSetback&&setY>9&&setY<cBase){
    a=join(a,band(R,setY,.06))
    paint('metal',bronze)
    a=join(a,band(R2,setY+.6,.06))
    paint(wallKin,wallCol,light)
    a=join(a,band(R2,cBase,.06))
  }else{
    a=join(a,band(R,cBase,.06))
  }

  // Exact crown matching raiseTower's 6 silhouettes
  if(crown==='dome'){
    roof(a)
    paint('metal',bronze)
    t.lathe([x,cBase,z],[[R,0],[R*.96,.4],[R*.92,.6]],{sides:12})
    paint('dome',C[12])
    const r=R-.6
    t.lathe([x,cBase+.6,z],[[r,0],[.92*r,.38*r],[.71*r,.71*r],[.38*r,.92*r],[0,r]],{sides:12,soft:true})
    paint('beacon')
    t.lathe([x,cBase+.6+r,z],[[.7,0],[.5,1.6],[0,3.0]],{sides:8})
  }else if(crown==='stepped'){
    roof(a)
    paint('stone',C.stone,light)
    const p1=join(band(R2,cBase,.08),band(R2,cBase+5,.08))
    paint('metal',bronze)
    roof(join(p1,band(max(2.5,R2-2.2),cBase+6,.10)))
    paint('stone',C.sand,light)
    const p2=join(band(max(2.4,R2-2.6),cBase+6,.12),band(max(2.4,R2-2.6),H-1.2,.12))
    paint('metal',bronze)
    roof(join(p2,band(1.6,H,.16)))
  }else if(crown==='twinFin'){
    roof(a)
    paint('metal',bronze)
    const finOff=max(2.2,R2-1.2)
    for(const side of [-1,1]){
      const q=x+side*finOff
      roof(join(ring(q,z,1.1,cBase,.14,R2),ring(q,z,.75,H,.14,max(2.2,R2-1.4))))
    }
  }else if(crown==='slanted'){
    paint('glass',C.glass,light)
    roof(join(a,ring(x-1.4,z-1.4,1.6,H,.18)))
  }else{
    // spire
    roof(a)
    paint('metal',C.metal)
    const sp=join(band(max(2.2,R2-2),cBase,.18),band(1.2,H-3.5,.35))
    roof(sp)
    paint('beacon')
    t.lathe([x,H-3.5,z],[[1.1,0],[.85,1.8],[0,3.5]],{sides:6})
  }
}
