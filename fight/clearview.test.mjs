// Red-first and contract verification for visual clarity in dense fights.
// Covers:
// 1. Exhaustive 65,536-pair Rattle clear_view_rule parity + HUD policy.
// 2. Near-lens dust, smoke, real air.mjs volumetric clouds, and rock thinning vs distant matter staying whole (zero physics change).
// 3. Foreground priority sorting (30 fighters), stacked-fighter background guard, exact 3D voxel DDA at 120 m, and full-array loose rock coverage.
// 4. 30-fighter Harbor field + full 10-minute (600 s) machine field from the real ringside game camera (no camera edits): >= 90/100 clear fight pictures, < 1 ms/pic.
// 5. Anti-bleach beam glare: <= 25/100 white dots during huge beams, real 1.75..3.31 beam cores untouched, normal beam-free daylight untouched.
// 6. Soft sky-side rim light on backlit fighters against dark and bright (no drawn outline).
// 7. Spectator HUD hygiene (?open&field hides personal tries, gift toasts, #pace, #acts & other-body km/h; Play->Watch cleans cleanly; player keeps own texts).
// 8. Live ?open&ringside (dustRoom===null) and WebGL2 closer picture (matter/weave.mjs float:true) airClouds + breathe(folk) forwarding.
import test from 'node:test'
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import './first.mjs'
import {clear_view_rule} from './clearview-rattle/laws.mjs'
import {cases} from './clearview-rattle/cases.mjs'
import {
  matterWay,smokeThin,hudPolicy,skyRim,beamPreCap,clampBeamGlare,holdSurface,whiteShare,clear,WHITE_LIMIT,
} from './clearview.law.mjs'
import {shown,flare,glare,bright} from './daylight.camera.mjs'
import {makeAir} from './air.mjs'
import {games} from './games/games.mjs'
import {makeEye,cellAt} from './games/camera.mjs'
import {ringside} from './games/harbor/angles.mjs'
import {worth} from './games/page.mjs'
import {openPage} from './fakepage.mjs'
import {STEP} from './arena.mjs'

const {hypot,min,max,exp}=Math

const DAY_LIGHT={
  sun:[.42,.72,.55],
  sunColor:[2.6,2.45,2.2],
  zenith:[.24,.44,.78],
  toward:[.72,.58,.46],
  away:[.38,.48,.66],
  ground:[.18,.20,.22],
}

test('Rattle clear_view_rule matches oracle across all 65,536 byte pairs',()=>{
  for(let a=0;a<256;a++)for(let b=0;b<256;b++){
    assert.equal(clear_view_rule(a,b),cases.clear_view_rule(a,b),`mismatch (${a},${b})`)
  }
  assert.deepEqual(hudPolicy({playing:false,inBody:false,activeOwn:false,endedOrOut:true}),{showCore:true,showSpeed:false,showTries:false})
  assert.deepEqual(hudPolicy({playing:true,inBody:false,activeOwn:false,endedOrOut:false}),{showCore:true,showSpeed:false,showTries:false})
  assert.deepEqual(hudPolicy({playing:true,inBody:true,activeOwn:true,endedOrOut:false}),{showCore:true,showSpeed:true,showTries:false})
  assert.deepEqual(hudPolicy({playing:false,inBody:false,activeOwn:true,endedOrOut:true}),{showCore:true,showSpeed:false,showTries:true})
})

test('near-lens dust, smoke, rock and real air.mjs volumetric clouds thin in front of fighters while distant matter stays whole',()=>{
  const eye=[0,20,0],fighter=[0,20,-30]
  const way=matterWay(eye,[fighter])
  assert.equal(way(0,20,-2),0,'rock 2m from lens is cleared')
  const inFront=way(0,20,-12,1.5)
  assert.ok(inFront<.05,`rock between lens and fighter must thin out, got ${inFront}`)
  const stFront=smokeThin(inFront)
  assert.ok(stFront.alpha<.01&&stFront.size<.30,`cloud in front must shrink and thin: ${JSON.stringify(stFront)}`)
  assert.equal(way(0,20,-45,1.5),1,'matter farther away than fighter stays 100% whole')
  assert.deepEqual(smokeThin(1),{size:1,alpha:1})
  assert.equal(way(24,20,-22,1),1,'distant side matter stays whole')

  // Priority sorting: 24 distant decoys listed first must NOT starve close foreground fighter #25!
  const unsorted=[]
  for(let i=0;i<24;i++)unsorted.push([180+i*5,20,-220])
  unsorted.push([0,20,-28])
  const sortedWay=matterWay(eye,unsorted)
  assert.ok(sortedWay(0,20,-12,1.5)<.05,'foreground fighter at index 24 still clears rock in front of it')

  // Stacked fighters: background fighter at 60m must NOT thin rock at 35m behind foreground fighter at 20m!
  const stackedWay=matterWay(eye,[[0,20,-20],[0,20,-60]])
  assert.equal(stackedWay(0,20,-35,1.2),1,'rock behind foreground fighter stays 100% whole despite distant fighter behind it')
  assert.ok(stackedWay(0,20,-10,1.2)<.05,'rock in front of foreground fighter still thins cleanly')

  // Side-by-side brawls: separate right-side fighter at 50m still clears rock in front of it.
  const splitWay=matterWay(eye,[[-20,20,-20],[25,20,-45]])
  assert.ok(splitWay(15,20,-27,1.2)<.05,'separate side brawl clears rock in its own sightline')

  // Real volumetric air.mjs clouds (feed real collapse rubble events):
  // near-lens 21 m brown cloud shrinks & thins; distant 21 m cloud behind fighters stays 100% whole!
  const g=games({seed:5,many:4,show:true})
  const air=makeAir({seed:5,step:1,grid:g.s.grid,light:DAY_LIGHT,wind:[0,0,0]})
  air.feed([
    {type:'collapse',at:[0,18,-12],energy:3e7,mat:4},
    {type:'collapse',at:[0,18,-85],energy:3e7,mat:4},
  ],0)
  const rawFrame=air.frame({now:4,eye:[0,20,0],moving:[0,0,0],rain:0,pix:.002})
  const thinFrame=air.frame({now:4,eye:[0,20,0],moving:[0,0,0],rain:0,pix:.002,thin:way})
  assert.ok(rawFrame.clouds.length>=2,`real air.mjs spawns volumetric clouds, got ${rawFrame.clouds.length}`)
  const nearRaw=rawFrame.clouds.find(c=>c.at[2]>-25)
  const farRaw=rawFrame.clouds.find(c=>c.at[2]<-55)
  assert.ok(nearRaw&&farRaw,'both near-lens and distant air.mjs clouds exist')
  const nearThin=thinFrame.clouds.find(c=>c.at[2]>-25)
  const farThin=thinFrame.clouds.find(c=>c.at[2]<-55)
  assert.ok(!nearThin||nearThin.thick<nearRaw.thick*.15&&nearThin.r<nearRaw.r*.6,'near-lens real air.mjs cloud thins and shrinks dramatically')
  assert.ok(farThin&&Math.abs(farThin.thick-farRaw.thick)<1e-6&&Math.abs(farThin.r-farRaw.r)<1e-6,'distant real air.mjs cloud stays 100% whole')
  // Red-first clear(p) over that exact real air.mjs cloud proves real visibility lift!
  const pair={f:[{i:0,x:[0,20,-30],side:0,out:false,within:-1,target:1},{i:1,x:[5,20,-30],side:1,out:false,within:-1,target:0}],loose:{n:0}}
  const visBefore=clear([0,20,0],{s:pair,clouds:rawFrame.clouds},{thin:false})
  const visAfter=clear([0,20,0],{s:pair,clouds:rawFrame.clouds},{thin:true})
  assert.ok(!visBefore.fighting.visible&&visBefore.score<.35,`unthinned real air.mjs cloud hides fight: score=${visBefore.score.toFixed(2)}`)
  assert.ok(visAfter.fighting.visible&&visAfter.score>.85,`thinned real air.mjs cloud restores fight view: score=${visAfter.score.toFixed(2)}`)
})

test('exact 3D voxel DDA wallClear catches 2 m wall at 120 m, and clear(p) scans fresh late-array loose rocks, slabs, NaN & null opts',()=>{
  const thinWall=(x,y,z)=>z<=-120&&z>=-122&&Math.abs(x)<20&&y<40
  const world={
    f:[{i:0,x:[0,15,-240],side:0,out:false,within:-1,target:1},{i:1,x:[6,15,-240],side:1,out:false,within:-1,target:0}],
    loose:{n:0},
    slabs:[],
  }
  const blocked=clear([0,15,0],{s:world,solid:thinWall})
  assert.equal(blocked.each[0].wall,0,'2 m wall at 120 m must block sightline to 240 m fighter')
  assert.equal(blocked.fighting.visible,false)

  // Late-array fresh rubble (indices 250..252 after 250 off-axis/old rocks) must still be seen by clear(p)!
  const looseX=new Float32Array(255*3)
  for(let i=0;i<250;i++){looseX[i*3]=40+i*.1;looseX[i*3+1]=15;looseX[i*3+2]=-20}
  for(let i=250;i<255;i++){looseX[i*3]=0;looseX[i*3+1]=15;looseX[i*3+2]=-10-(i-250)*1.2}
  const rockWorld={
    f:[{i:0,x:[0,15,-30],side:0,out:false,within:-1,target:1},{i:1,x:[5,15,-30],side:1,out:false,within:-1,target:0}],
    loose:{n:255,x:looseX},
    slabs:[],
  }
  const rockRaw=clear([0,15,0],{s:rockWorld},{thin:false})
  const rockThin=clear([0,15,0],{s:rockWorld},{thin:true})
  assert.ok(rockRaw.each[0].matter<.35&&rockThin.each[0].matter>.95,`late-array loose rubble caught and thinned: raw=${rockRaw.each[0].matter.toFixed(2)} thin=${rockThin.each[0].matter.toFixed(2)}`)

  // Slab blocking sightline when thin=false, cleared when thin=true
  const slabWorld={
    f:[{i:0,x:[0,15,-30],side:0,out:false,within:-1,target:1},{i:1,x:[5,15,-30],side:1,out:false,within:-1,target:0}],
    loose:{n:0},
    slabs:[{at:[0,15,-12],angle:0,axis:[0,0,1],way:[1,0,0],blocks:[{o:[0,0,0]},{o:[1,0,0]},{o:[-1,0,0]}]}],
  }
  const slabRaw=clear([0,15,0],{s:slabWorld},{thin:false})
  const slabThin=clear([0,15,0],{s:slabWorld},{thin:true})
  assert.ok(slabThin.each[0].matter>slabRaw.each[0].matter+.5,`slab thinned cleanly: raw=${slabRaw.each[0].matter.toFixed(2)} thin=${slabThin.each[0].matter.toFixed(2)}`)

  // Invalid p and null opts never throw or produce NaN
  const nanRes=clear([NaN,0,0],{s:world},null)
  assert.equal(nanRes.score,0)
  assert.equal(nanRes.each[0].dist,0)
  assert.equal(nanRes.each[0].inView,false)
})

test('zero physics drift: clearing and clear(p) never change any fighter, loose block or grid cell',()=>{
  const a=games({seed:11,many:10,show:true}),b=games({seed:11,many:10,show:true})
  const solidB=cellAt(b.s.grid)
  for(let k=0;k<180;k++){
    a.step();b.step()
    if(k%15===0){
      const res=clear([0,45,60],{s:b.s,solid:solidB})
      assert.ok(res.score>=0&&res.score<=1)
    }
  }
  assert.equal(a.s.loose.n,b.s.loose.n)
  for(let i=0;i<a.s.f.length;i++){
    assert.deepEqual(a.s.f[i].x,b.s.f[i].x)
    assert.deepEqual(a.s.f[i].v,b.s.f[i].v)
    assert.equal(a.s.f[i].charge,b.s.f[i].charge)
  }
})

test('soft sky-side edge of light lifts backlit fighters against dark and bright with no drawn outline',()=>{
  const v=[0,0,-1],sun=[0,.25,-0.968],zen=[.20,.38,.72],hor=[.62,.48,.36]
  const center=skyRim([0,0,1],v,sun,zen,hor,1)
  assert.ok(bright(center)<1e-6,'center of body gets no artificial rim')
  const skyEdge=skyRim([0,.96,.28],v,sun,zen,hor,1)
  const skyMid=skyRim([0,.70,.714],v,sun,zen,hor,1)
  const darkBase=[.012,.014,.016]
  const darkLifted=shown(darkBase.map((c,k)=>c+skyEdge[k]),1.2)
  const darkRaw=shown(darkBase,1.2)
  assert.ok(bright(darkLifted)-bright(darkRaw)>.18,`sky rim lifts backlit dark fighter: raw=${bright(darkRaw).toFixed(3)} lifted=${bright(darkLifted).toFixed(3)}`)
  assert.ok(bright(skyEdge)>bright(skyMid)&&bright(skyMid)>bright(center),'smooth continuous Fresnel gradient, no outline')
  const groundEdge=skyRim([0,-.96,.28],v,sun,zen,hor,1)
  assert.ok(bright(skyEdge)>bright(groundEdge)*3,`rim comes from sky side: sky=${bright(skyEdge).toFixed(3)} ground=${bright(groundEdge).toFixed(3)}`)
  const brightEdge=shown([.18,.10,.066].map((c,k)=>c+skyEdge[k]),1.0)
  assert.ok(bright(brightEdge)<.88,'fighter stays readable against bright sky without white outline')
})

test('anti-bleach keeps normal daylight & real 1.75..3.31 beam cores untouched while holding houses/skin <= 25% white',()=>{
  const sunlitWall=[1.35,1.28,1.15],sunlitSkin=[1.05,.72,.52]
  assert.deepEqual(beamPreCap(sunlitWall,1.0),sunlitWall,'normal daylight peak <= 2.2 untouched in downFS')
  assert.deepEqual(clampBeamGlare([.06,.05,.04],1.0,0,60),[.06,.05,.04],'faint daylight bloom untouched')
  assert.deepEqual(holdSurface(sunlitWall,sunlitWall,1.0,0,60,.04,true),sunlitWall,'normal daylight wall untouched by holdSurface')
  assert.deepEqual(holdSurface(sunlitSkin,sunlitSkin,1.0,1,30,.04,true),sunlitSkin,'normal daylight skin untouched by holdSurface')

  const wallBg=[.24,.18,.14]
  const beam175=[wallBg[0]+1.85,wallBg[1]+1.75,wallBg[2]+1.65]
  const beam331=[wallBg[0]+3.45,wallBg[1]+3.30,wallBg[2]+3.10]
  assert.deepEqual(holdSurface(beam175,wallBg,1.0,0,40,.85,true),beam175,'real 1.75 beam core over wall stays 100% untouched')
  assert.deepEqual(holdSurface(beam331,wallBg,1.0,0,40,.95,true),beam331,'real 3.31 beam core over wall stays 100% untouched')
  assert.deepEqual(holdSurface(beam331,beam331,1.0,0,40,.95,false),beam331,'real 3.31 beam core stays untouched even when uSight.w == 0')

  const W=64,H=36,expo=1.8,spread=1.4
  const aired=[],sharp=[],folkMask=[],farArr=[]
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=x/W,v=y/H
    const dBeam=Math.abs(v-.5)
    const inBeam=dBeam<.05&&u>.10&&u<.90
    const inSkin=!inBeam&&Math.hypot((u-.32)*1.7,v-.52)<.11
    const inHouse=!inBeam&&!inSkin&&v>.22
    const falloff=exp(-dBeam*dBeam*18)
    if(inBeam){aired.push([.22,.14,.10]);sharp.push([18,16,12]);folkMask.push(0);farArr.push(30)}
    else if(inSkin){
      const lit=[.34*(1+11*falloff),.20*(1+11*falloff),.13*(1+11*falloff)]
      aired.push(lit);sharp.push(lit.map(q=>q+.35*falloff));folkMask.push(1);farArr.push(28)
    }else if(inHouse){
      const lit=[.42*(1+13*falloff),.22*(1+13*falloff),.16*(1+13*falloff)]
      aired.push(lit);sharp.push(lit.map(q=>q+.45*falloff));folkMask.push(0);farArr.push(48)
    }else {aired.push([.14,.22,.40]);sharp.push([.14+.2*falloff,.22+.2*falloff,.40+.2*falloff]);folkMask.push(0);farArr.push(5e5)}
  }
  const buildBloom=(preCap)=>{
    const pre=sharp.map(c=>{
      const q=preCap?beamPreCap(c,expo):c.map(v=>v*min(1,4/max(max(c[0],c[1],c[2])*expo,1e-6)))
      return flare(q,expo)
    })
    const out=[]
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      let r=0,g=0,b=0,wt=0
      for(let dy=-10;dy<=10;dy+=2)for(let dx=-10;dx<=10;dx+=2){
        const nx=min(W-1,max(0,x+dx)),ny=min(H-1,max(0,y+dy))
        const w=exp(-(dx*dx+dy*dy)/64)
        const p=pre[ny*W+nx];r+=p[0]*w;g+=p[1]*w;b+=p[2]*w;wt+=w
      }
      out.push([r/wt*spread,g/wt*spread,b/wt*spread])
    }
    return out
  }
  const bloomBefore=buildBloom(false)
  const picBefore=sharp.map((c,i)=>shown(glare(c,bloomBefore[i].map(v=>v*(1-.65*folkMask[i]))),expo))
  const bloomAfter=buildBloom(true)
  const picAfter=sharp.map((c,i)=>{
    const rawVL=bright(bloomAfter[i])*expo
    const veil=clampBeamGlare(bloomAfter[i].map(v=>v*(1-.65*folkMask[i])),expo,folkMask[i],farArr[i])
    const gl=glare(c,veil)
    return shown(holdSurface(gl,aired[i],expo,folkMask[i],farArr[i],rawVL,true),expo)
  })
  const whiteBefore=whiteShare(picBefore)
  const whiteAfter=whiteShare(picAfter)
  console.log(`# beam white: before=${(whiteBefore*100).toFixed(1)}% after=${(whiteAfter*100).toFixed(1)}%`)
  assert.ok(whiteBefore>WHITE_LIMIT,`red-first precondition: unmitigated beam bleaches ${(whiteBefore*100).toFixed(1)}% > 25%`)
  assert.ok(whiteAfter<=WHITE_LIMIT,`after mitigation white share ${(whiteAfter*100).toFixed(1)}% must be <= 25%`)
  const coreIdx=Math.floor(H/2)*W+Math.floor(W/2)
  assert.ok(bright(picAfter[coreIdx])>.94,`beam core stays bright: ${bright(picAfter[coreIdx]).toFixed(3)}`)
  const houseIdx=Math.floor(H*.62)*W+Math.floor(W*.60)
  const hCol=picAfter[houseIdx]
  assert.ok(hCol[0]-hCol[2]>.14&&bright(hCol)<.88,`house next to beam keeps colour: ${hCol.map(v=>v.toFixed(2))}`)
  const skinIdx=Math.floor(H*.58)*W+Math.floor(W*.32)
  const sCol=picAfter[skinIdx]
  assert.ok(sCol[0]-sCol[2]>.10&&bright(sCol)<.86,`skin next to beam keeps colour: ${sCol.map(v=>v.toFixed(2))}`)
  assert.ok(bright(picAfter[houseIdx])<bright(picBefore[houseIdx]),'mitigation reduces house bleaching')
})

test('30-fighter field + full 10-minute machine field from real ringside camera (zero camera moves): >= 90/100 clear pictures, Red-first under real air.mjs clouds, < 1 ms/pic',()=>{
  // Evaluate strictly at the real game camera's eye (broadcast + worth + makeEye + ringside, aspect 1.78).
  // Both before (thin:false) and after (thin:true) are measured at the EXACT SAME eye with ZERO camera changes.
  const runField=({many,seed0,samples,spanSec,label,seedNearSmoke=false})=>{
    let g=games({seed:seed0,many,show:true}),seed=seed0+1
    let baseCam=makeEye({calm:false}),dir=ringside({calm:false})
    let air=makeAir({seed:seed0,step:1,grid:g.s.grid,light:DAY_LIGHT,wind:[0,0,0]})
    let solid=cellAt(g.s.grid)
    let follow=worth(g,-1),since=0,simTime=0
    let followAfter=0,followBefore=0,pairAfter=0,pairBefore=0,pairFramed=0,evalMs=0
    const spanSteps=Math.round(spanSec/STEP)
    const stride=spanSteps>120?24:6
    for(let pic=0;pic<samples;pic++){
      for(let st=0;st<spanSteps;st++){
        if(g.result){
          g=games({seed:seed++,many,show:true})
          solid=cellAt(g.s.grid);baseCam=makeEye({calm:false});dir=ringside({calm:false})
          air=makeAir({seed,step:1,grid:g.s.grid,light:DAY_LIGHT,wind:[0,0,0]})
          follow=worth(g,-1);since=0
        }
        g.step()
        if(g.s.events.length)air.feed(g.s.events,simTime)
        simTime+=STEP;since+=STEP
        if(st%stride===0){
          const hot=since>3.4?g.broadcast?.()?.event:null
          if(hot&&hot.priority>=5&&g.s.time-hot.t<.72&&hot.i!==follow&&!g.s.f[hot.i]?.out){follow=hot.i;since=0}
          else if(follow<0||since>6||g.s.f[follow]?.out&&since>2.2){follow=worth(g,follow);since=0}
          const up=g.s.f.filter(f=>!f.out)
          const me=follow>=0?g.s.f[follow]:null
          const foe=me&&!me.out&&me.target>=0&&!g.s.f[me.target]?.out?g.s.f[me.target]:null
          const at=g.s.f.map(f=>f.x),dtCam=STEP*stride
          const orig=baseCam.frame({who:me?me.x:null,foe:foe?foe.x:null,all:up.map(f=>f.x),id:follow,pace:me?hypot(...me.v):0,playing:false,aspect:1.78,dt:dtCam,solid,ring:g.ring()})
          dir(g,{follow,foe:foe?foe.i:-1,at,base:orig,dt:dtCam,aspect:1.78,solid,playing:false})
        }
      }
      const up=g.s.f.filter(f=>!f.out)
      const me=follow>=0?g.s.f[follow]:up[0]
      const foe=me&&!me.out&&me.target>=0&&!g.s.f[me.target]?.out?g.s.f[me.target]:null
      const at=g.s.f.map(f=>f.x)
      const orig=baseCam.frame({who:me?me.x:null,foe:foe?foe.x:null,all:up.map(f=>f.x),id:follow,pace:me?hypot(...me.v):0,playing:false,aspect:1.78,dt:1/60,solid,ring:g.ring()})
      const eye={...dir(g,{follow,foe:foe?foe.i:-1,at,base:orig,dt:1/60,aspect:1.78,solid,playing:false}),aspect:1.78}
      // On dense-smoke stress samples, feed a real collapse event between the lens and the active fighter 4 s earlier
      // so real air.mjs volumetric dust clouds billow right across the lens (reproducing observed live 30-body dust).
      if(seedNearSmoke&&me&&pic%3===0){
        const mid=[eye.eye[0]+(me.x[0]-eye.eye[0])*.4,eye.eye[1]+(me.x[1]-eye.eye[1])*.4,eye.eye[2]+(me.x[2]-eye.eye[2])*.4]
        air.feed([{type:'collapse',at:mid,energy:3e7,mat:4}],max(0,simTime-4))
      }
      const clouds=air.frame({now:simTime,eye:eye.eye,moving:[0,0,0],rain:0,pix:.002}).clouds
      const t0=performance.now()
      const way=matterWay(eye.eye,up.map(f=>({x:f.x,size:f.size??1,pri:f.i===follow||f.i===foe?.i?0:1})))
      for(let n=0;n<min(g.s.loose.n,80);n++)way(g.s.loose.x[n*3],g.s.loose.x[n*3+1],g.s.loose.x[n*3+2],1)
      const after=clear(eye.eye,{s:g.s,solid,clouds},{thin:true,cam:eye})
      evalMs+=performance.now()-t0
      const before=clear(eye.eye,{s:g.s,solid,clouds},{thin:false,cam:eye})
      const fmA=after.each.find(r=>r.i===me?.i),fmB=before.each.find(r=>r.i===me?.i)
      const activeA=after.fighting.visible||(fmA?.inView&&fmA.seen>=.5)
      const activeB=before.fighting.visible||(fmB?.inView&&fmB.seen>=.5)
      if(activeA)followAfter++
      if(activeB)followBefore++
      // Track two-fighter shots framed by ringside (both rivals in view with no building wall blocking)
      const framedRivals=after.each.some(a=>a.inView&&a.wall>=.5&&after.each.some(b=>b.i>a.i&&b.inView&&b.wall>=.5&&g.s.f[a.i].side!==g.s.f[b.i].side&&hypot(g.s.f[a.i].x[0]-g.s.f[b.i].x[0],g.s.f[a.i].x[1]-g.s.f[b.i].x[1],g.s.f[a.i].x[2]-g.s.f[b.i].x[2])<78))
      if(framedRivals){
        pairFramed++
        if(after.fighting.visible)pairAfter++
        if(before.fighting.visible)pairBefore++
      }
    }
    const avgMs=evalMs/samples
    const pairRate=pairFramed?pairAfter/pairFramed:1
    console.log(`# ${label} (${simTime.toFixed(1)}s, many=${many}): clear=${followAfter}/${samples} (before=${followBefore}/${samples}), framedPairs=${pairAfter}/${pairFramed} (before=${pairBefore}/${pairFramed}), avg=${avgMs.toFixed(3)}ms`)
    assert.ok(followAfter>=90,`${label}: expected >= 90/100 clear fight pictures from real ringside camera, got ${followAfter}/${samples} (before=${followBefore}/${samples})`)
    assert.ok(pairRate>=.95,`${label}: expected >= 95% of framed fighting pairs clear of near-lens matter, got ${pairAfter}/${pairFramed}`)
    assert.ok(followAfter>=followBefore&&pairAfter>=pairBefore,`${label}: thinned must beat or match unthinned`)
    if(seedNearSmoke){
      assert.ok(followBefore<90,`${label}: red-first precondition under real near-lens air.mjs clouds: before=${followBefore}/${samples} must drop < 90/100`)
      assert.ok(followAfter>=followBefore+15,`${label}: near-lens thinning lifts visibility by >= 15 pictures: before=${followBefore} after=${followAfter}`)
    }
    assert.ok(avgMs<1.0,`${label}: per-picture cost ${avgMs.toFixed(3)} ms must be < 1 ms`)
    return simTime
  }

  // Part A: Full 30-fighter Harbor field with real air.mjs collapse dust near the lens (30 s, 100 pictures, ~6000 loose blocks)
  runField({many:30,seed0:3,samples:100,spanSec:.3,label:'30-body field',seedNearSmoke:true})
  // Part B: Full 10 minutes (600.0 s = 72,000 real 1/120 s steps) continuous 8-fighter machine field (natural air.mjs events)
  const t10=runField({many:8,seed0:7,samples:100,spanSec:6,label:'10m machine field',seedNearSmoke:false})
  assert.ok(t10>=599.9,`simulated full 10 minutes: ${t10.toFixed(1)} s`)

  // Rule 5 contract: clear(p) separates open viewpoints from wall-blocked viewpoints without moving any camera
  const wall=(x,y,z)=>z>-12&&z<-8&&Math.abs(x)<15&&y<40
  const pairWorld={f:[{i:0,x:[0,15,-25],side:0,out:false,within:-1,target:1},{i:1,x:[6,15,-25],side:1,out:false,within:-1,target:0}],loose:{n:0}}
  const blocked=clear([0,15,0],{s:pairWorld,solid:wall})
  const open=clear([25,15,-10],{s:pairWorld,solid:wall})
  assert.ok(open.score>blocked.score+.5&&open.fighting.visible&&!blocked.fighting.visible,`clear(p) separates open (${open.score.toFixed(2)}) from blocked (${blocked.score.toFixed(2)})`)
})

test('spectator HUD hides personal tries, gift toasts, #pace, #acts & other-body speed; Play->Watch cleans cleanly; player keeps own texts; closer weave forwards airClouds & folk; ringside does not throw',async()=>{
  const page=openPage({search:'?open&field',audio:false,float:true})
  const hadWin=Object.hasOwn(globalThis,'window')
  if(!hadWin)globalThis.window=globalThis
  try{
    await import('./play.mjs')
    const c=globalThis.chimera,t=c.thirty,go=n=>{for(let i=0;i<n;i++)c.one(1/60)}
    go(4)
    assert.ok(t.active,'field opens in spectator mode')
    assert.equal(t.seat,-1,'spectator is not in a body')
    const g=t.match
    assert.equal(typeof c.clear,'function','chimera.clear(p) exposed')
    assert.equal(typeof g.clear,'function','match.clear(p) exposed')
    assert.equal(typeof t.clear,'function','thirty.clear(p) exposed')
    // Closer picture (matter/weave.mjs) forwards airClouds AND passes clearFolk to out.breathe!
    assert.equal(typeof c.view.airClouds,'function','closer view wrapper forwards airClouds(grid)')
    c.finish?.()
    let breatheFolkSeen=0
    const origBreathe=c.view.outdoors?.breathe
    if(typeof origBreathe==='function'){
      c.view.outdoors.breathe=function(args){
        if(Array.isArray(args?.folk)&&args.folk.length>0)breatheFolkSeen=max(breatheFolkSeen,args.folk.length)
        return origBreathe.call(this,args)
      }
    }
    go(3)
    if(typeof origBreathe==='function')c.view.outdoors.breathe=origBreathe
    if(c.view.outdoors?.airy)assert.ok(breatheFolkSeen>=1,`matter/weave.mjs out.breathe must receive non-empty folk after closer activates, saw ${breatheFolkSeen}`)

    // CSS hygiene: #pace hidden under body.at-games AND #acts hidden while watching (touch / button-bar safety)
    const styles=[...(page.doc.head?.kids??[]),...(page.doc.body?.kids??[])].filter(e=>String(e.tag).toLowerCase()==='style').map(e=>e.textContent??'').join('\n')
    assert.match(styles,/body\.at-games\s+:is\([^)]*#pace/,`#pace must be hidden under body.at-games CSS`)
    assert.match(styles,/body\.at-games:not\(\.in-games\)\s+:is\(\.reins,#acts\)/,`#acts must be hidden while watching under body.at-games:not(.in-games)`)

    const textOf=el=>el?[el.textContent??'',...(el.kids??[]).map(textOf)].join(' '):''
    const hudOf=()=>textOf(page.get('games')??page.doc.body.kids.find(k=>k.id==='games'))
    const wIdx=t.follow>=0?t.follow:0
    g.live.s.f[wIdx].v=[120,0,0]
    go(3)
    const watchHud=hudOf()
    assert.ok(!/\bkm\/h\b/i.test(watchHud),`spectator HUD must hide other-body km/h speed, saw: ${watchHud}`)
    assert.ok(/\bof 30\b/.test(watchHud),`spectator HUD keeps how many are left, saw: ${watchHud}`)

    // Begin the round before asking the law to resolve a knockout.
    t.run(.25)
    assert.equal(g.late,24,'spectators see the prepared body')
    assert.ok(g.s.tick>0&&g.own>=0)
    const freshField=()=>{
      const old=t.match
      assert.equal(t.take('field'),true)
      assert.equal(t.match,old,'choosing the current field preserves the fight')
      assert.equal(t.take('duel'),true)
      assert.equal(t.take('field'),true)
      assert.notEqual(t.match,old)
      assert.equal(t.seat,-1)
      t.run(.25);go(4)
      const fresh=t.match.s.f[t.match.own]
      assert.ok(fresh&&!fresh.out&&fresh.armour.cells.some(Boolean),'live body before joining')
    }
    // Knock out g.own while spectator never joined: NO personal 'What you tried' block!
    if(g.own>=0){
      g.live.s.f[g.own].armour.cells.fill(0)
      for(let k=0;k<40&&!g.s.f[g.own].out;k++)go(1)
    }
    go(3)
    assert.ok(g.s.f[g.own].out,'the spectator actually saw the knockout')
    assert.equal(t.words.listed,null,'spectator view never shows personal tries list')

    // Join -> Play -> voluntarily return to Watch -> AI moves + KO/match-end must NOT leak personal tries!
    freshField()
    assert.equal(t.take('join'),true,'player can join field')
    const gWatch=t.match,ownW=gWatch.own
    for(let k=0;k<180&&gWatch.s.tick<60;k++)go(1)
    page.down('ArrowRight');go(4);page.up('ArrowRight');go(28)
    assert.equal(t.seat,ownW,'still in the body before choosing Watch')
    assert.equal(t.take('watch'),true,'player can voluntarily return to watch')
    assert.equal(t.seat,-1,'seat cleared on watch')
    assert.equal(t.words.listed,null,'returning to watch immediately clears tries list')
    const triesAtWatch=t.tries.all.length
    go(30)
    assert.equal(t.tries.all.length,triesAtWatch,'AI moves after returning to watch do not append to personal tries')
    gWatch.live.s.f[ownW].armour.cells.fill(0)
    for(let k=0;k<40&&!gWatch.s.f[ownW].out;k++)go(1)
    go(4)
    assert.ok(gWatch.s.f[ownW].out,'the former body actually went out')
    assert.equal(t.words.listed,null,'KO of former body after voluntary Watch never shows personal tries')

    // Join -> stay in own body -> keeps km/h AND keeps own 'What you tried' on involuntary KO!
    freshField()
    assert.equal(t.take('join'),true,'player joins fresh round')
    const g2=t.match,myIdx=g2.own
    assert.equal(t.seat,myIdx)
    for(let k=0;k<180&&g2.s.tick<60;k++)go(1)
    g2.live.s.f[myIdx].v=[95,0,0]
    go(2)
    const playHud=hudOf()
    assert.ok(/\bkm\/h\b/i.test(playHud),`player inside own body keeps speed readout, saw: ${playHud}`)
    page.down('ArrowRight');go(4);page.up('ArrowRight');go(28)
    page.down('ArrowLeft');go(4);page.up('ArrowLeft');go(28)
    g2.live.s.f[myIdx].armour.cells.fill(0)
    for(let k=0;k<40&&!g2.s.f[myIdx].out;k++)go(1)
    go(2)
    assert.ok(g2.s.f[myIdx].out,'the joined player actually went out')
    assert.ok(t.tries.all.length>=1,`player recorded ${t.tries.all.length} tries`)
    assert.match(t.words.listed??'',/^What you tried\n/,'player keeps their own tries list on involuntary KO')

    // Old match.clear stays bound to gWatch even after g2 replaced stage's current match!
    const oldRes=gWatch.clear([0,45,60])
    assert.ok(oldRes&&typeof oldRes.score==='number','old match.clear stays bound to its own match')

    // Switch to duel (many=2 -> dustRoom() returns null!): must render loose blocks with ZERO TypeError!
    assert.equal(t.take('duel'),true,'duel mode (dustRoom===null) starts cleanly')
    const gDuel=t.match
    // Seed both a flying loose block (mode=0) and a thrown boulder (mode=99) right in front of the camera
    gDuel.s.loose.n=2
    gDuel.s.loose.x[0]=0;gDuel.s.loose.x[1]=20;gDuel.s.loose.x[2]=-10;gDuel.s.loose.mode[0]=0
    gDuel.s.loose.x[3]=0;gDuel.s.loose.x[4]=20;gDuel.s.loose.x[5]=-10;gDuel.s.loose.mode[1]=99
    go(6)
    assert.equal(t.match,gDuel,'duel with loose & thrown blocks runs with zero error when dustRoom returns null')

    t.take('field');go(4)
    assert.equal(t.words.listed,null,'fresh spectator round clears personal tries list')
    t.leave();go(2)
  }finally{page.close();if(!hadWin)delete globalThis.window}
})
