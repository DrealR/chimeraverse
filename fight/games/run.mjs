// The Games without a picture: many matches, one after the other, and what they say about the ways, the world and the law.
//   node fight/games/run.mjs --fights 200 --seed 1 [--many 30] [--hands 6] [--posters posters.json]
//   node fight/games/run.mjs --again "games 30 17 2204"      plays one line again and says what is wrong there
// Nothing here is random but the seed, so any line gives the same answer on any machine.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {writeFileSync,realpathSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {games} from './games.mjs'
import {watch,WRONG,SLOW} from './watch.mjs'
import {sums,posters,table} from './tally.mjs'

// The time of this thread alone: how busy the machine is with other things does not count.
const cpu=()=>(process.threadCpuUsage?.()??process.cpuUsage()).user
// The first seconds of any program are slow, because the machine is still learning it. That is not the law's doing, so each thread plays
// a little of a match nobody counts before its first one.
export const WARM=1200 // steps
let ready=false
const warm=many=>{if(ready)return;ready=true;const g=games({seed:9999,many}),eye=watch(g,{found(){}});while(!g.result&&g.s.tick<WARM){g.step();eye(g.hands)}}
export function fight({seed,many,until=Infinity,look=true}){
  if(look)warm(many)
  const found=[],g=games({seed,many}),eye=look?watch(g,{found:f=>found.push(f)}):null
  let worst=0,at=0,mark=cpu();const start=mark
  try{while(!g.result&&g.s.tick<until){g.step();eye?.(g.hands);if(g.s.tick%120===0){const now=cpu(),ms=(now-mark)/120e3;mark=now;if(ms>worst){worst=ms;at=g.s.tick}}}}
  catch(e){found.push({kind:'crash',what:WRONG.crash,who:-1,tick:g.s.tick,time:g.s.time,line:`games ${many} ${seed} ${g.s.tick+1}`,said:String(e?.stack??e).split('\n').slice(0,2).join(' ').slice(0,200)})}
  if(worst>SLOW)found.push({kind:'slow',what:WRONG.slow,who:-1,tick:at,line:`games ${many} ${seed} ${at}`,ms:+worst.toFixed(2)})
  return {g,found,step:(cpu()-start)/1000/Math.max(1,g.s.tick),worst}
}
// What stays of one match: small enough to keep two hundred of them.
export const brief=({g,found,step,worst},seed)=>({seed,many:g.many,over:g.result?.over??'crash',time:g.s.time,team:g.result?.team??[],step,worst,found,falls:g.falls.map(f=>({i:f.i,by:f.by,way:f.way,at:+f.at.toFixed(2)})),
  bonds:g.news.filter(e=>e.type==='bond').length,parts:g.news.filter(e=>e.type==='part').length,pairs:g.pairs,learned:g.news.filter(e=>e.type==='grow').length,print:g.a.print(),
  people:g.people.map((p,i)=>({first:p.first,body:p.body,temper:p.temper.key,level:g.grow.who[i].level,steps:g.grow.who[i].steps,out:g.tally[i].out,downs:g.tally[i].downs,J:g.tally[i].J,lands:g.tally[i].lands}))})
// One line, played twice from the start. The same print both times, or it does not count.
export function again(line){const [word,many,seed,tick]=String(line).trim().split(/\s+/),n=[many,seed,tick].map(Number)
  if(word!=='games'||!n.every(Number.isInteger))throw new RangeError('A line reads: games <how many> <seed> <tick>')
  const {g,found}=fight({many:n[0],seed:n[1],until:n[2]});return {fault:found.find(f=>f.kind!=='slow')?.kind??found[0]?.kind??null,print:String(g.a.print()),found}}

const flag=(name,or)=>{const i=process.argv.indexOf('--'+name);return i<0?or:process.argv[i+1]}
async function main(){
  const line=flag('again');if(line){const r=again(line);console.log(JSON.stringify({line,fault:r.fault,print:r.print,found:r.found},null,1));process.exitCode=r.fault?1:0;return}
  const fights=+flag('fights',200),seed=+flag('seed',1),many=+flag('many',30),hands=+flag('hands',1),out=[];let next=0
  await Promise.all(Array.from({length:Math.min(hands,fights)},()=>new Promise((ok,no)=>{
    const w=new Worker(fileURLToPath(import.meta.url),{workerData:{many}}),give=()=>next<fights?w.postMessage(seed+next++):w.postMessage(null)
    w.on('message',m=>{out.push(m);if(process.stderr.isTTY)process.stderr.write('.');give()});w.on('error',no);w.on('exit',ok);give()})))
  out.sort((a,b)=>a.seed-b.seed);const all=sums(out);console.log(table(all))
  const file=flag('posters');if(file)writeFileSync(file,JSON.stringify(posters(all,{at:new Date().toISOString()}),null,1)+'\n')
  const keep=flag('keep');if(keep)writeFileSync(keep,JSON.stringify(out))
}
if(!isMainThread&&workerData?.many)parentPort.on('message',seed=>{if(seed===null)return parentPort.close();parentPort.postMessage(brief(fight({seed,many:workerData.many}),seed))})
else if(process.argv[1]&&realpathSync(process.argv[1])===fileURLToPath(import.meta.url))await main()
