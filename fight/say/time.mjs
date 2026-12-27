// node game/fight/say/time.mjs base|game [speak]
// Time the same walk through the real page, with fakepage's finite-number WebGL sink.
// Includes 120 Hz fight, the world's clock, camera, geometry, UI and draw submission.
// No GPU rasterization. A browser look is a separate check.
import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
const [tree,voice]=process.argv.slice(2)
assert.ok(tree==='base'||tree==='game')
const root=new URL('../../../'+tree+'/fight/',import.meta.url)
await import(new URL('first.mjs',root))
const {openPage}=await import(new URL('fakepage.mjs',root))
const page=openPage({search:'?open',audio:false})
await import(new URL('play.mjs',root))
const C=globalThis.chimera
const one=()=>C.one(1/60)
for(let i=0;i<180;i++)one()
const cpu=process.threadCpuUsage?.bind(process)??process.cpuUsage.bind(process)
const times=[],batch=[],compute=[],lines=['wind push wide','water split slow many','seed grow last','fire hold soft wide','thread call many']
let words=0
for(let b=0;b<10;b++){
  const used=cpu(),t=performance.now()
  for(let k=0;k<90;k++){
    const start=performance.now()
    if(voice&&k===0){
      C.arena.s.f[0].charge=32e6
      C.send(lines[b%lines.length])
    }
    one()
    times.push(performance.now()-start)
    if(C.arena.s.say?.air?.length)words++
  }
  batch.push((performance.now()-t)/90)
  const load=cpu(used)
  compute.push((load.user+load.system)/90000)
}
times.sort((a,b)=>a-b)
const ms=n=>+n.toFixed(4)
console.log(JSON.stringify({tree,mode:voice?'speak':'still',frames:times.length,voicedFrames:words,mean:ms(batch.reduce((a,b)=>a+b)/batch.length),median:ms(times[450]),p95:ms(times[855]),cpuMean:ms(compute.reduce((a,b)=>a+b)/compute.length),batches:batch.map(ms),cpuBatches:compute.map(ms),glows:page.seen.mostAirs}))
page.close()
