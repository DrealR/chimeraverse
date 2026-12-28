// Chai · a resident's reading, their wish, and a count of real voices.
// A reading is sampled once a second per body. A dry second refers to
// less than 9 MJ ready; the first whole share a pilot could give was 1 MJ.
const {max}=Math
const known=i=>Number.isInteger(i)&&i>=0&&i<30
const seat=(i,side,list)=>known(i)&&(list?list.includes(i):(i<10||i>=20&&i<25?0:1)===side)
const proper=list=>list===undefined||Array.isArray(list)&&list.length>=12&&list.length<=18&&
 list.every((i,j)=>known(i)&&(!j||i>list[j-1]))
const need=(ok,why)=>{if(!ok)throw RangeError('Bad '+why)}
const count=(n,hi)=>Number.isSafeInteger(n)&&n>=0&&n<=hi
const shop=(name,stoneKg,metalKg,line,promise)=>Object.freeze({name,stoneKg,metalKg,line,promise})
export const OFFERS=Object.freeze({
 well:shop('Sunwell',108,78,'I ran low on light.','Light for tired pilots near the heart.'),
 beacon:shop('Day lantern',54,157,'I waited away from home.','The rescue lantern can leave before nightfall.'),
 wall:shop('Breakwater',162,157,'I saw a rival at our heart.','A shield slows the drain on our heart.')
})
export const NAMES=Object.freeze(Object.keys(OFFERS))
export const statement=words=>{
 if(typeof words!=='string')throw TypeError('An inscription needs plain words')
 return Array.from(words.replace(/[\u0000-\u001f\u007f-\u009f]/g,' ').trim()).slice(0,96).join('')
}
const choices=(a,b)=>b.witnesses-a.witnesses||b.seconds-a.seconds||a.who-b.who||NAMES.indexOf(a.kind)-NAMES.indexOf(b.kind)
export function propose(sample,built=[]){
 need(sample&&[0,1].includes(sample.side)&&count(sample.day,1e9)&&sample.day>0&&
   count(sample.seconds,600)&&sample.seconds>0&&Array.isArray(sample.rows)&&proper(sample.roll)&&sample.rows.length<=(sample.roll?.length??15),'reading')
 const seen=new Set()
 for(const row of sample.rows){
   need(Array.isArray(row)&&row.length===4&&seat(row[0],sample.side,sample.roll)&&!seen.has(row[0])&&
     [1,2,3].every(j=>count(row[j],sample.seconds)),'witness')
   seen.add(row[0])
 }
 const out=[]
 for(let j=0;j<NAMES.length;j++){
   const kind=NAMES[j]
   if(built.includes(kind))continue
   const days=sample.rows.filter(v=>v[j+1]>0).sort((a,b)=>b[j+1]-a[j+1]||a[0]-b[0])
   if(!days.length)continue
   out.push({kind,who:days[0][0],wait:days[0][j+1],witnesses:days.length,seconds:days.reduce((t,x)=>t+x[j+1],0)})
 }
 return out.sort(choices)
}
export function ledger(sample,built=[],roll){
 need(proper(roll),'dawn crew')
 const cards=propose(sample,built)
 return {day:sample.day+1,side:sample.side,cards,...(roll?{roll:[...roll]}:{}),voters:[],support:null,choice:null,closed:false,built:false}
}
export function ballot(a,id,kind){
 need(!a.closed&&seat(id,a.side,a.roll)&&a.cards.some(w=>w.kind===kind),'vote')
 const prior=a.voters.find(v=>v[0]===id)
 if(prior){if(prior[1]===kind)return false;prior[1]=kind}
 else a.voters.push([id,kind])
 return true
}
export function favor(a,kind){
 need(!a.closed&&a.cards.some(w=>w.kind===kind),'visitor choice')
 if(a.support===kind)return false
 a.support=kind
 return true
}
export function decide(a){
 need(proper(a.roll),'dawn crew')
 const votes=a.cards.map(()=>0),seen=new Set()
 for(const [id,kind] of a.voters){
   const i=a.cards.findIndex(w=>w.kind===kind)
   need(seat(id,a.side,a.roll)&&!seen.has(id)&&i>=0,'count')
   votes[i]++;seen.add(id)
 }
 // Break a tie by how many different people encountered the problem,
 // then by the length of their wait. One visitor can tip an exact tie.
 const high=max(0,...votes)
 const liked=a.cards.findIndex(q=>q.kind===a.support)
 const best=liked>=0&&votes[liked]===high?liked:votes.indexOf(high)
 return {kind:high?a.cards[best].kind:null,votes}
}
export function wants(a,row){
 if(!a||!row||row[0]==null)return null
 let best=0,kind=null
 for(const q of a.cards){
   const weight=row[1+NAMES.indexOf(q.kind)]*(a.roll?.length??15)+q.witnesses
   if(weight>best){best=weight;kind=q.kind}
 }
 return kind
}
