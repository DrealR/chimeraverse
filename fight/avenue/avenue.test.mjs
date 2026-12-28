import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BLOCK_SPECS,buildBlock,validateBlock,planAvenue,applyAvenue,towerHalfWidth,
  trafficAt,fillTrafficInstances,brokenTowers,signIntact,awningIntact,doorwayIntact,
  auditHiddenPieces,worldAt,cellOf,soOf
} from './law.mjs'
import {makeAvenueDraw,makeSignFaces,signAtlasLayout,bladeColumns,SOLID_VS,makeSkiffMesh,makeTramMesh,makeFacadeSolid} from './draw.mjs'
import {makeAvenuePage} from './page.mjs'
import {makeTown,ROUND} from '../town.mjs'
import {crew} from '../skyline.mjs'
import {STEP} from '../arena.mjs'
import {worlds} from '../voyage.mjs'
import {look} from '../view.mjs'
import {fakeGL} from '../fakepage.mjs'
import {makeCloth} from '../../city/join/cloth.mjs'
import {outline} from '../smooth-city/outline.mjs'
import {earlyRooms} from '../smooth-city/rooms.mjs'
import {coast} from '../smooth-city/coast.mjs'
import {KIN} from '../../city/skin/plan.mjs'

// Build Spark City with the avenue ONCE for fast, deterministic tests (each test clones cells before mutating).
const sharedTown=makeTown(worlds[0])
const sharedAvenue=applyAvenue(sharedTown)
const pristineCells=sharedTown.grid.cells.slice()
const restoreGrid=()=>{sharedTown.grid.cells.set(pristineCells)}

test('Block 1 alone passes every avenue rule, Block 2 passes the exact same checks, and signs read right-way-round without mashed words',()=>{
  const b1=buildBlock(BLOCK_SPECS[0],4,0)
  const v1=validateBlock(b1,[])
  assert.equal(v1.ok,true,'Block 1 errors: '+v1.errors.join('; '))
  assert.ok(b1.towers.length>=6,'Block 1 has 6 varied towers')

  const b2=buildBlock(BLOCK_SPECS[1],4,b1.towers.length)
  const v2=validateBlock(b2,[b1])
  assert.equal(v2.ok,true,'Block 2 errors: '+v2.errors.join('; '))
  assert.ok(b2.towers.length>=4,'Block 2 adds harbour-gate towers')

  const plan=planAvenue({blocks:2,seed:4})
  assert.equal(plan.blocks.length,2)
  assert.equal(plan.towers.length,b1.towers.length+b2.towers.length)
  assert.ok(plan.signs.length>=24&&plan.signs.length<=32,'stacked shop signs across all 10 towers')
  assert.equal(plan.doorways.length,plan.towers.length,'every tower has a ground-floor shop doorway under its awning')
  for(const t of plan.towers){
    const ts=plan.signs.filter(s=>s.towerId===t.id)
    assert.ok(ts.length>=2,`${t.id} carries stacked shop signs`)
  }

  // Every shop name is unique and original to Spark City.
  const names=new Set(plan.signs.map(s=>s.text))
  assert.equal(names.size,plan.signs.length,'all shop names are distinct')

  // Vertical blade typography NEVER mashes words together (e.g. no 'MILLCAFE' or '&WIRE').
  for(const s of plan.signs.filter(sg=>sg.kind==='blade')){
    const lay=bladeColumns(s.text)
    assert.ok(lay.cols.length>=1&&lay.cols.length<=2,`${s.id}: 1-2 blade columns`)
    const joined=lay.cols.map(c=>c.join(''))
    for(const col of joined){
      assert.ok(!col.includes('MILLCAFE'),`${s.id}: words mashed (${col})`)
      assert.ok(!col.startsWith('&'),`${s.id}: ampersand stuck to word (${col})`)
    }
    if(s.text.includes(' & ')){
      assert.equal(lay.badge,'&',`${s.id}: ampersand gets dedicated centred badge`)
    }
  }

  // Every marquee and blade sign quad is strictly right-reading (u-tangent == cross(up, normal)) and upright.
  const mesh=makeSignFaces(plan),d=mesh.data
  const quads=d.length/(12*4)
  assert.ok(quads>=plan.signs.length,'all sign faces generated')
  for(let q=0;q<quads;q++){
    const o=q*48
    const ax=d[o],ay=d[o+1],az=d[o+2],nx=d[o+3],ny=d[o+4],nz=d[o+5]
    const bx=d[o+12],by=d[o+13],bz=d[o+14]
    const dx=d[o+36],dy=d[o+37],dz=d[o+38]
    const ux=bx-ax,uy=by-ay,uz=bz-az,ul=Math.hypot(ux,uy,uz)||1
    const dotRight=(ux/ul)*nz+(uz/ul)*(-nx)
    assert.ok(dotRight>.99,`sign quad ${q} is mirrored (dotRight=${dotRight.toFixed(3)})`)
    assert.ok(dy-ay>.5,`sign quad ${q} is inverted vertically`)
    assert.equal(ny,0)
  }

  // Atlas cells match sign aspect ratios (wide horizontal marquees, tall vertical blades).
  const slots=signAtlasLayout(plan.signs)
  plan.signs.forEach((s,i)=>{
    const sl=slots[i]
    if(s.kind==='marquee')assert.ok(sl.w/sl.h>2.5,`marquee ${s.id} atlas slot must be wide`)
    else assert.ok(sl.h/sl.w>2.5,`blade ${s.id} atlas slot must be tall`)
  })
})

test('applyAvenue integrates with Spark City, updates avenue windows, keeps quay life & cords, passes strict audit, and syncs smooth-city outline',()=>{
  restoreGrid()
  const town=sharedTown,avenue=sharedAvenue,g=town.grid
  assert.equal(town.avenue,avenue)
  assert.equal(town.near.avenue,avenue)

  // Every tower cell is grounded (no floating blocks anywhere in the avenue corridor).
  for(const t of avenue.towers){
    let grounded=0
    for(let dx=-t.w;dx<=t.w;dx++)for(let dz=-t.w;dz<=t.w;dz++){
      if(g.get(t.cx+dx,0,t.cz+dz))grounded++
    }
    assert.ok(grounded>0,`${t.id} stands on solid ground at y=0`)
    assert.ok(t.wallCells.length>100,`${t.id} recorded its exterior wall cells`)
  }

  // Day/night window updates via town.tick(s) actively toggle new avenue tower windows.
  const aveWallSet=new Set(avenue.towers.flatMap(t=>t.wallCells))
  const sTick={grid:g,tick:0,time:0,dirty:new Set()}
  let aveFlips=0
  for(let i=1;i<=ROUND*80;i++){
    sTick.tick=i;sTick.time=i*STEP
    town.tick(sTick)
    for(const idx of sTick.dirty){
      assert.ok(g.cells[idx]>0,'toggled window cell remains solid')
      if(aveWallSet.has(idx))aveFlips++
    }
    sTick.dirty.clear()
  }
  assert.ok(aveFlips>20,`avenue tower windows actively update over time (${aveFlips} flips)`)
  restoreGrid()

  // Quay jobs are grounded, never inside towers, have distinct valid homes, and include lively avenue vendors/sweepers.
  let aveJobs=0
  const usedHomes=new Set()
  for(const job of town.near.jobs){
    const [jx,,jz]=cellOf(job.at[0],0,job.at[2])
    assert.ok(g.get(jx,0,jz)&&!g.get(jx,1,jz),`job ${job.kind} grounded cleanly on quay`)
    if(job.tip)assert.ok(g.get(job.tip[0],job.tip[1],job.tip[2]),`crane tip intact`)
    const [sm,om]=soOf(job.at[0],job.at[2])
    if(sm>=48&&sm<=136&&Math.abs(om)<=20)aveJobs++
    for(const spot of job.crew)for(const hi of spot){
      assert.ok(town.near.homes[hi],'valid remapped crew home index')
      assert.equal(usedHomes.has(hi),false,'no double-booked crew home index')
      usedHomes.add(hi)
    }
  }
  assert.ok(aveJobs>=3,`harbour avenue keeps lively quay vendors & sweepers (${aveJobs} jobs)`)
  const activeCrew=crew(town.near,30)
  for(const hi of activeCrew)assert.ok(town.near.homes[hi],'active crew home valid')

  // Festoon light cords are anchored cleanly into solid walls.
  assert.ok(town.near.cords.length>=3,'festoon light cords hang between solid walls')
  for(const cord of town.near.cords){
    const [a,b]=cord.ends
    assert.ok(g.get(a[0],a[1],a[2])&&g.get(b[0],b[1],b[2]),'every cord endpoint is anchored in solid wall')
  }

  // Harbour sightline past the avenue stays completely open toward The Spark Gap.
  for(let s=50;s<=136;s+=4){
    for(const o of [-8,0,8]){
      const [wx,wy,wz]=worldAt(s,14,o)
      const [gx,gy,gz]=cellOf(wx,wy,wz)
      if(gx>=0&&gx<g.X&&gz>=0&&gz<g.Z){
        assert.equal(g.get(gx,gy,gz),0,`harbour view blocked at s=${s}, o=${o}`)
      }
    }
  }
  for(const lot of town.sky.lots){
    const sm=lot.x*avenue.axis[0]+lot.z*avenue.axis[1]
    const om=lot.x*avenue.right[0]+lot.z*avenue.right[1]
    if(sm>140&&sm<720){
      assert.ok(Math.abs(om)>=avenue.open*2+lot.w*.6-1e-3,`far-land lot intrudes on harbour view at s=${sm}, o=${om}`)
    }
  }

  // Physical canal-aligned quay market stalls exist, sit grounded, and stay >= 3 m clear of quay lanterns.
  assert.ok(avenue.stalls.length>=3,`physical quay market stalls built (${avenue.stalls.length})`)
  for(const st of avenue.stalls){
    for(const ln of avenue.lanterns){
      assert.ok(Math.hypot(st.at[0]-ln.at[0],st.at[2]-ln.at[2])>=3.0,`${st.id} clear of ${ln.id}`)
    }
  }

  // Strict dense hidden-piece audit (padded sign housings, brackets, awnings, doorways, lanterns, stalls, beacons,
  // crosswalks, bollards, ground shops + upper rooms/floors/stairs/treads/dual handrails/
  // guard rails/furniture/lamps, and full 28 s traffic loop + wave/fighter displacement stress).
  const audit=auditHiddenPieces(avenue,g)
  assert.equal(audit.hiddenCount,0,'hidden pieces: '+JSON.stringify(audit.violations.slice(0,8)))
  assert.ok(audit.checkedCount>800,`audited ${audit.checkedCount} pieces`)

  // smooth-city (outline + earlyRooms + coast) wears the avenue cleanly with matching crowns & crossings.
  const first=outline(town.near,look)
  first.inside=earlyRooms(town.near)
  first.far=coast(town,look,true)
  assert.ok(first.data.length>0&&first.index.length>0,'smooth-city outline built avenue towers & crossings')
  assert.ok(first.inside.data.length>0&&first.inside.index.length>0,'smooth-city built ready inner rooms')
  assert.ok(first.far.parts.length>0&&first.far.triangles>0,'far-land coast built around the harbour')
  let domeVerts=0
  for(let o=19;o<first.data.length;o+=32)if(first.data[o]===KIN.dome)domeVerts++
  assert.ok(domeVerts>0,'smooth-city outline renders avenue dome crowns')
})

test('breaking ground-floor shop or upper walls exposes real furnished rooms, accessible setback stairwells, shop props, and drops broken facade attachments cleanly',()=>{
  restoreGrid()
  const town=sharedTown,avenue=sharedAvenue,g=town.grid
  assert.equal(brokenTowers(avenue,g).length,0,'all towers start whole')

  // 1. Verify ground-floor shops (y = 2-10 m) exist behind every awning with shop-specific signature props,
  //    AND verify EVERY arriving stairwell (including q = 2 setback storeys!) has an unobstructed exit landing!
  const shopPropsSeen=new Set()
  for(const t of avenue.towers){
    const r=avenue.rooms.get(t.id)
    assert.ok(r.floors.some(fl=>fl.storey===0&&fl.theme==='shop'),`${t.id}: ground-floor shop floor exists`)
    assert.ok(r.stairs.some(st=>st.storey===0&&st.rails.length===2),`${t.id}: ground-to-storey-1 dual-rail stair exists`)
    assert.ok(r.furniture.some(f=>f.storey===0&&f.kind==='counter'),`${t.id}: ground-floor shop counter exists`)
    const sig=r.furniture.find(f=>f.storey===0&&f.kind===t.shopProp)
    assert.ok(sig,`${t.id}: ground-floor shop has its own signature ${t.shopProp} fixture`)
    shopPropsSeen.add(sig.kind)
    assert.ok(r.guards.length>=1,`${t.id}: stairwell guard rails protect upper stairwell openings`)
    // Upper storeys vary themes (not copy-pasted identical rooms)
    const kinds=new Set(r.furniture.map(f=>f.kind))
    assert.ok(kinds.size>=4,`${t.id}: varied furniture kinds across storeys (${[...kinds].join(',')})`)

    // Every arriving stair landing MUST have >= 1.0 m clear landing + unblocked east exit on setback storeys!
    const [x0,,z0,x1,,z1]=t.box
    for(const st of r.stairs){
      const arrStorey=st.storey+1
      const arrY=(arrStorey*4+1)*2
      const qArr=towerHalfWidth(t,arrStorey*4+1)
      const iz0=z0+(t.w-qArr)*2+2.30,iz1=z1-((t.w-qArr)*2+2.30)
      if(st.flip){
        // Arrives at north end: landing depth >= 1.0 m between north wall (iz0) and top tread (st.box[2])
        assert.ok(st.box[2]-iz0>=1.0,`${t.id} storey ${arrStorey}: north stair exit trapped (${(st.box[2]-iz0).toFixed(2)} m)`)
        // East guard rail MUST NOT block the north arrival landing doorway (z in [iz0, st.box[2]])
        const eastG=r.guards.find(gd=>gd.storey===arrStorey&&gd.side==='east')
        if(eastG&&st.usesNorthLanding){
          assert.ok(eastG.box[2]>=iz0+1.15,`${t.id} storey ${arrStorey}: east guard rail seals north landing`)
        }
      }else{
        // Arrives at south end: landing depth >= 1.0 m between top tread (st.box[5]) and south wall (iz1)
        assert.ok(iz1-st.box[5]>=1.0,`${t.id} storey ${arrStorey}: south stair exit trapped (${(iz1-st.box[5]).toFixed(2)} m)`)
      }
    }
  }
  assert.equal(shopPropsSeen.size,avenue.towers.length,'every one of the 10 shops has a distinct signature interior prop')

  // 2. Crop a real 32x64x32 sub-grid centered on tower b1-w2 (index 1) so makeCloth + mend runs fast (< 0.3 s).
  const t=avenue.towers[1]
  const subX=32,subY=64,subZ=32,ox=t.cx-16,oz=t.cz-16
  const subCells=new Uint8Array(subX*subY*subZ)
  for(let y=0;y<subY;y++)for(let z=0;z<subZ;z++)for(let x=0;x<subX;x++){
    subCells[x+subX*(z+subZ*y)]=g.get(ox+x,y,oz+z)
  }
  const cloth=makeCloth({X:subX,Y:subY,Z:subZ,cells:subCells,look})
  const built=cloth.all(true)
  assert.ok(built.layers.length>0,'smooth-city cloth built avenue tower cleanly')

  // Break both an upper wall on b1-w2 (y = 22 m) AND a ground-floor shop wall on b1-w1 (y = 4.4 m).
  const intactFacade=makeFacadeSolid(avenue,g)
  const fakeArena={s:{grid:g,dirty:new Set()}}
  const {gl}=fakeGL()
  const page=makeAvenuePage({town,view:{gl},arena:()=>fakeArena})
  const hitUpper=page.breakWall(1,22,5.2)
  assert.ok(hitUpper.removed>10,'upper breach removed exterior wall cells')
  assert.equal(hitUpper.tower,'b1-w2')

  // smooth-city mends the exact breached cells of b1-w2 with KIN.room linings (never falls back to cells).
  const subChanged=[]
  for(const idx of fakeArena.s.dirty){
    const gx=idx%g.X,gz=Math.floor(idx/g.X)%g.Z,gy=Math.floor(idx/(g.X*g.Z))
    const lx=gx-ox,lz=gz-oz
    if(lx>=0&&lx<subX&&lz>=0&&lz<subZ&&gy>=0&&gy<subY)subChanged.push(lx+subX*(lz+subZ*gy))
  }
  const mend=cloth.mend(subChanged,subChanged.map(()=>0))
  assert.ok(mend.layers.some(p=>p.index.some(v=>p.data[v*32+19]===KIN.room)),'smooth-city lined the breached room')

  // Ground-floor breach behind b1-w1's striped awning drops its portico doorway & awning cleanly (no floating doors!).
  const hitShop=page.breakWall(0,4.4,3.6)
  assert.ok(hitShop.removed>4,'ground-floor shop breach removed wall cells behind awning')
  assert.equal(doorwayIntact(avenue.doorways[0],g),false,'broken ground-floor shop drops portico doorway cleanly')
  assert.equal(awningIntact(avenue.awnings[0],g),false,'broken ground-floor shop drops striped awning cleanly')
  const brokenFacade=makeFacadeSolid(avenue,g)
  assert.ok(brokenFacade.index.length<intactFacade.index.length,'broken facade attachments are removed from geometry')

  const broken=brokenTowers(avenue,g)
  assert.equal(broken.length,2,'both upper-breached and shop-breached towers report broken')

  // Break a sign's mounting wall and verify signIntact detects the loss cleanly.
  const s0=avenue.signs.find(sg=>sg.towerId==='b1-w2')
  assert.ok(s0)
  const [sx,sy,sz]=cellOf(s0.wallAt[0],s0.wallAt[1],s0.wallAt[2])
  g.set(sx,sy,sz,0)
  assert.equal(signIntact(s0,g),false,'destroyed sign mount drops its signboard & brackets immediately')
  restoreGrid()
})

test('instanced vehicles have right-handed basis, outward winding/normals, waterline draft, wave/fighter physics, bufferSubData uploads, and zero idle grid scans',()=>{
  restoreGrid()
  const town=sharedTown,avenue=sharedAvenue,g=town.grid

  // 1. Verify SOLID_VS uses right-handed instance basis det = +1 (r = cross(up, f) = (f.y, -f.x)).
  assert.ok(SOLID_VS.includes('vec2 r=vec2(f.y,-f.x);'),'SOLID_VS builds right-handed instance frame')
  assert.equal(SOLID_VS.includes('vec2 r=vec2(-f.y,f.x);'),false,'no mirrored left-handed instance basis')

  // 2. Verify EVERY triangle in makeSkiffMesh() & makeTramMesh() has outward CCW winding matching its normal,
  //    non-inverted hull/fuselage normals, and vertex Y bounds matching law.mjs single-source-of-truth [yMin, yMax]!
  const checkMesh=(mesh,spec,label)=>{
    const {data,index}=mesh
    let yLo=Infinity,yHi=-Infinity
    for(let i=0;i<data.length;i+=10){
      yLo=Math.min(yLo,data[i+1]);yHi=Math.max(yHi,data[i+1])
    }
    assert.ok(yLo>=spec.yMin-1e-3&&yHi<=spec.yMax+1e-3,`${label}: mesh Y [${yLo.toFixed(2)},${yHi.toFixed(2)}] fits law [${spec.yMin},${spec.yMax}]`)
    for(let t=0;t<index.length;t+=3){
      const ia=index[t]*10,ib=index[t+1]*10,ic=index[t+2]*10
      const ax=data[ia],ay=data[ia+1],az=data[ia+2]
      const bx=data[ib],by=data[ib+1],bz=data[ib+2]
      const cx=data[ic],cy=data[ic+1],cz=data[ic+2]
      const nx=data[ia+3],ny=data[ia+4],nz=data[ia+5]
      const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az
      const gx=uy*vz-uz*vy,gy=uz*vx-ux*vz,gz=ux*vy-uy*vx
      const area=Math.hypot(gx,gy,gz)
      if(area<1e-6)continue
      assert.ok(gx*nx+gy*ny+gz*nz>0,`${label} tri ${t/3} wound inside-out relative to its normal`)
      // Check hull/body triangles (glow = -1) have normals pointing OUTWARD from centerline (x=0, y=0)
      if(data[ia+9]<-.5&&Math.abs(nz)<.95){
        const mx=(ax+bx+cx)/3,my=(ay+by+cy)/3
        assert.ok(mx*nx+my*ny>0,`${label} hull tri ${t/3} has inward normal (${nx.toFixed(2)},${ny.toFixed(2)}) at (${mx.toFixed(2)},${my.toFixed(2)})`)
      }
    }
  }
  const skSpec=avenue.traffic.skiffs[0],trSpec=avenue.traffic.trams[0]
  checkMesh(makeSkiffMesh(),skSpec,'skiff')
  checkMesh(makeTramMesh(),trSpec,'tram')
  // Skiff waterline draft: keel submerged below y = 0, wake skimming flush near water surface y = 0.04 m.
  assert.ok(skSpec.y+skSpec.yMin<-.20,'skiff keel sits submerged in canal water')
  assert.ok(skSpec.y-.02>=0&&skSpec.y-.02<=.08,'skiff foam wake skims right at the canal waterline')

  const t0=trafficAt(avenue,0,false)
  const t5=trafficAt(avenue,5,false)
  assert.ok(t0.some(v=>v.kind==='skiff'),'canal skiffs run along the avenue water')
  assert.ok(t0.some(v=>v.kind==='tram'),'sky-trams run cleanly along the avenue lanes')
  assert.notDeepEqual(t0[0].at,t5[0].at,'traffic advances smoothly over time')

  // Distinct per-vehicle colours exist on both skiffs and trams.
  const skiffPalette=new Set(t0.filter(v=>v.kind==='skiff').map(v=>v.color.join(',')))
  const tramPalette=new Set(t0.filter(v=>v.kind==='tram').map(v=>v.color.join(',')))
  assert.ok(skiffPalette.size>=3,'varied skiff hull liveries')
  assert.ok(tramPalette.size>=2,'varied tram body liveries')

  // Physics responsiveness: a nearby fighter & sea wave heave/sway the closest skiff cleanly within safe bounds.
  const firstSkiff=t5.find(v=>v.kind==='skiff')
  const reacted=trafficAt(avenue,5,false,{
    folk:[[firstSkiff.at[0]+3,firstSkiff.at[1]+2,firstSkiff.at[2]+1]],
    waves:[{at:[firstSkiff.at[0],0,firstSkiff.at[2]],r:1.0,a:1.0}]
  })
  const rs=reacted.find(v=>v.id===firstSkiff.id)
  assert.ok(rs.at[1]>firstSkiff.at[1]+.08,'water wave heaves skiff vertically')
  assert.ok(rs.glowMul>1.1,'passing fighter flares vehicle warning glow')

  // Zero-allocation fillTrafficInstances writes exact positions matching trafficAt.
  const skBuf=new Float32Array(avenue.traffic.skiffs.length*12)
  const trBuf=new Float32Array(avenue.traffic.trams.length*12)
  const counts=fillTrafficInstances(avenue,5,false,skBuf,trBuf,12)
  assert.equal(counts.skiffs,avenue.traffic.skiffs.length)
  assert.equal(counts.trams,avenue.traffic.trams.length)
  assert.ok(Math.abs(skBuf[0]-firstSkiff.at[0])<1e-4&&Math.abs(skBuf[2]-firstSkiff.at[2])<1e-4)

  // Calm mode slows traffic gently without stopping or producing NaNs.
  const tc=trafficAt(avenue,5,true)
  assert.equal(tc.length,t5.length)
  for(const v of tc){
    assert.ok(v.at.every(Number.isFinite),'finite traffic position')
    assert.ok(v.heading.every(Number.isFinite),'finite traffic heading')
  }

  const {gl,seen}=fakeGL()
  const draw=makeAvenueDraw(gl,avenue,{calm:false})
  const sky={uSun:[.4,.6,-.7],uSunCol:[2,1.8,1.5],uZen:[.15,.35,.7],uHorA:[.7,.5,.3],uHorB:[.3,.4,.6],uGnd:[.05,.12,.16]}
  const VP=new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1])

  // Render 25 frames intact: only ONE initial grid scan (zero polling scans!), 5 draw calls (static + facade + skiffs + trams + signs).
  for(let f=0;f<25;f++){
    draw.draw('mirror',{VP,off:[0,-10,0],sky,time:f*.016,city:0,grid:g,rain:.5})
    draw.draw('main',{VP,off:[0,-10,0],sky,time:f*.016,city:0,grid:g,rain:.5})
  }
  assert.equal(draw.stats.brokenTowers,0)
  assert.equal(draw.stats.draws,5)
  assert.equal(draw.stats.gridScans,1,'zero redundant grid scans while walls are intact')
  assert.equal(seen.airs,0,'bufferSubData never clobbers fakepage seen.airs counter')

  // Break one wall + call dirty(g): renderer scans once and adds 1 room draw call for that tower only.
  const t=avenue.towers[1]
  for(const idx of t.wallCells.slice(0,12))g.cells[idx]=0
  draw.dirty(g)
  draw.draw('main',{VP,off:[0,-10,0],sky,time:2.4,city:0,grid:g})
  assert.equal(draw.stats.brokenTowers,1)
  assert.equal(draw.stats.draws,6)
  assert.equal(draw.stats.gridScans,2)
  draw.end()
  restoreGrid()
})
