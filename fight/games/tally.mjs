// What many matches say together: who wins, with what, what is never used, and which promise was broken where.
import {KEYS,FIRST,BODIES} from './ways.mjs'
import {TEMPERS} from './cast.mjs'
const round=(v,k=2)=>+v.toFixed(k),mean=l=>l.length?l.reduce((a,b)=>a+b,0)/l.length:0,mid=l=>{const a=[...l].sort((x,y)=>x-y);return a[Math.floor(a.length/2)]??0}
export const WIDEST=1.5 // a way that wins more than this many times its fair share is too strong, and one that wins less than its opposite is too weak
export const ENOUGH=50 // matches it takes before a win too few, or something that never happened, means anything
export const TOGETHER={held:'one holds and the other strikes',caught:'one throws and the other catches',blow:'two blows land as one',beam:'two beams that join'}

// wins: of every match one whole win, split between those who are left. fair: how much of the cast they were.
// place: 0 the first to fall, 1 the last one up. It says more than a win, because every one of the thirty has one.
function share(all,of,keys){
  const rows=keys.map(k=>({key:k,wins:0,fair:0,place:[],n:0,downs:0})),by=Object.fromEntries(rows.map(r=>[r.key,r]))
  for(const m of all){const order=m.people.map((p,i)=>i).sort((a,b)=>(m.people[a].out??1e9)-(m.people[b].out??1e9)),rank=[];order.forEach((i,k)=>rank[i]=k/(order.length-1))
    const up=m.team;m.people.forEach((p,i)=>{const r=by[of(p)];r.n++;r.fair+=1/m.people.length;r.place.push(up.includes(i)?1-(up.length-1)/2/(order.length-1):rank[i]);r.downs+=p.downs;if(up.includes(i))r.wins+=1/up.length})}
  const n=all.length||1;return rows.map(r=>({key:r.key,wins:round(r.wins/n,3),fair:round(r.fair/n,3),times:round(r.wins/(r.fair||1)),place:round(mean(r.place),3),downs:round(r.downs/(r.n||1))}))
}
export function sums(all){
  const ended=all.filter(m=>m.over!=='crash'),ways=KEYS.map(k=>{let J=0,lands=0,downs=0,know=0,users=0;for(const m of ended){m.people.forEach(p=>{J+=p.J[k]??0;lands+=p.lands[k]??0;if(p.level[k])know++;if(p.lands[k])users++});downs+=m.falls.filter(f=>f.way===k).length}
    const n=ended.length||1;return {key:k,know:round(know/n,1),users:round(users/n,1),lands:round(lands/n,1),each:round(lands/(know||1),1),MJ:round(J/n/1e6,1),downs:round(downs/n,1)}})
  const faults={};for(const m of all)for(const f of m.found){const k=faults[f.kind]??={kind:f.kind,what:f.what,matches:0,lines:[],first:f};k.matches++;if(k.lines.length<5)k.lines.push(f.line)}
  return {fights:all.length,many:all[0]?.many??0,seeds:[all[0]?.seed,all.at(-1)?.seed],time:{mid:round(mid(all.map(m=>m.time)),1),low:round(Math.min(...all.map(m=>m.time)),1),high:round(Math.max(...all.map(m=>m.time)),1)},
    over:all.reduce((o,m)=>({...o,[m.over]:(o[m.over]??0)+1}),{}),teams:all.reduce((o,m)=>({...o,[m.team.length]:(o[m.team.length]??0)+1}),{}),step:{mean:round(mean(all.map(m=>m.step))),worst:round(Math.max(...all.map(m=>m.worst)))},
    bonds:round(mean(all.map(m=>m.bonds)),1),parts:round(mean(all.map(m=>m.parts)),1),learned:round(mean(all.map(m=>m.learned)),1),pairs:all.reduce((o,m)=>{for(const [k,v] of Object.entries(m.pairs??{}))o[k]=round((o[k]??0)+v/all.length,2);return o},{}),
    first:share(ended,p=>p.first,FIRST),body:share(ended,p=>p.body,Object.keys(BODIES)),temper:share(ended,p=>p.temper,TEMPERS.map(t=>t.key)),ways,faults:Object.values(faults)}
}
const pad=(v,n)=>String(v).padEnd(n)
export function table(a){
  const rows=(name,l)=>[`${pad(name,9)}${Object.keys(l[0]).slice(1).map(k=>pad(k,8)).join('')}`,...l.map(r=>`${pad(r.key,9)}${Object.values(r).slice(1).map(v=>pad(v,8)).join('')}`)].join('\n')
  const top=[...a.first].sort((p,q)=>q.times-p.times)[0]
  return [`${a.fights} matches of ${a.many}, seeds ${a.seeds.join(' to ')}. They last ${a.time.low} / ${a.time.mid} / ${a.time.high} s. Ends: ${JSON.stringify(a.over)}, left standing: ${JSON.stringify(a.teams)}`,
    `The law takes ${a.step.mean} ms of one core for a step, ${a.step.worst} ms in the hardest second. In a match: ${a.bonds} bonds, ${a.parts} partings, ${a.learned} things learned, together ${JSON.stringify(a.pairs)}`,
    `Fair is 1. The strongest first way is ${top.key} with ${top.times} times its share.`,rows('first',a.first),rows('body',a.body),rows('temper',a.temper),rows('way',a.ways),
    a.faults.length?a.faults.map(f=>`BROKEN ${f.kind} in ${f.matches}: ${f.what}. ${f.lines.join(' | ')} ${JSON.stringify({...f.first,line:undefined,what:undefined,kind:undefined}).slice(0,220)}`).join('\n'):'No promise was broken.'].join('\n')
}
// The same as posters for a wall. Its own form, so they can hang there without a change.
export function posters(a,{at,by='the Games'}={}){
  const make=(id,title,kind,what,check)=>({id:'games-'+id,title,kind,what,cost:{minutesPerDay:0,waiting:0},seen:{by:'the Games',at,from:'fight/games/run.mjs'},postedBy:by,check,checks:{green:0,all:1},sides:[],takenBy:[],state:'open',moved:0,push:0,left:null})
  const list=a.faults.map(f=>make(f.kind,f.what[0].toUpperCase()+f.what.slice(1),f.kind==='slow'?'slow':f.kind==='long'||f.kind==='quiet'||f.kind==='stuck'?'waiting':'broken',`In ${f.matches} of ${a.fights} matches of ${a.many}. First seen: ${f.lines[0]}`,`node fight/games/run.mjs --again "${f.lines[0]}"`))
  for(const r of a.first)if(r.times>WIDEST)list.push(make('strong-'+r.key,`${r.key} wins too much`,'broken',`It wins ${r.times} times its fair share over ${a.fights} matches.`,`node fight/games/run.mjs --fights ${a.fights} --seed ${a.seeds[0]} --many ${a.many}`))
  const again=`node fight/games/run.mjs --fights ${a.fights} --seed ${a.seeds[0]} --many ${a.many}`
  if(a.fights>=ENOUGH){
    for(const r of a.first)if(r.times<1/WIDEST)list.push(make('weak-'+r.key,`${r.key} wins too little`,'broken',`It wins ${r.times} times its fair share over ${a.fights} matches.`,again))
    for(const w of a.ways)if(w.know<=1&&w.lands<1)list.push(make('unused-'+w.key,`Hardly anybody ever gets to ${w.key}`,'unknown',`${w.know} of ${a.many} learn it, and it lands ${w.lands} times a match.`,again))
    for(const [k,what] of Object.entries(TOGETHER))if(!((a.pairs[k]??0)>=.05))list.push(make('never-'+k,`Together, but never: ${what}`,'unknown',`Seen ${a.pairs[k]??0} times a match over ${a.fights} matches.`,again))
  }
  for(const w of a.ways)if(w.know>1&&w.each<1)list.push(make('unused-'+w.key,`${w.key} is hardly ever used`,'unknown',`Those who know it land it ${w.each} times a match.`,`node fight/games/run.mjs --fights ${a.fights} --seed ${a.seeds[0]} --many ${a.many}`))
  return list
}
