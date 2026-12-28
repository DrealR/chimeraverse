import {keep} from '../kept.mjs'
// Who stands with whom. Nobody is told: each one keeps a small account of what the others did to it and for it, and asks for company
// when that account, its wounds and what their ways could do together say so. It takes a yes from both, and either can go.
//
// Rule: a side is a word the arena already reads every step. A group always wears the number of one of its own.
import {KEYS} from './ways.mjs'
const {min,max}=Math
export const BRIGHT=130 // m from which two who both know light can find each other: a line of light is seen across the city
export const MOST=3,NEAR=55,WANT=.5,WAIT=4,TRUCE=1.8 // the most who stand together, m, how much it takes to ask, s an open hand waits, s nobody strikes after a parting
export const PEACE=.3 // what two have to owe each other before they end a match with open hands
const STRIKES=['cut','ram','beam','stone']
// What two could do together that neither can alone.
export function fit(a,b){
  const has=(l,k)=>l.includes(k),either=(p,q)=>has(a,p)&&q.some(k=>has(b,k))||has(b,p)&&q.some(k=>has(a,k))
  return max(has(a,'beam')&&has(b,'beam')?.38:0,either('hold',STRIKES)?.3:0,has(a,'hold')&&has(b,'hold')?.25:0,either('push',['ram','cut','hold'])?.2:0,either('well',['beam','stone','ram'])?.2:0)
}
export function bonds({s,temper,ways,left,news=()=>{},seat=()=>-1}){
  const n=s.f.length,trust=new Float32Array(n*n),hands=new Map(),apart=new Map(),alone=new Float32Array(n),at=(i,j)=>i*n+j,pair=(i,j)=>min(i,j)*n+max(i,j)
  const team=i=>s.f.filter(f=>f.side===s.f[i].side&&!f.out).map(f=>f.i),mates=i=>team(i).filter(j=>j!==i),many=i=>{const side=s.f[i].side;let c=0;for(const f of s.f)if(f.side===side&&!f.out)c++;return c} // how many, without making a list of them
  const add=(i,j,v)=>{if(i!==j&&i>=0&&j>=0)trust[at(i,j)]=max(-1,min(1,trust[at(i,j)]+v))}
  const far=(i,j)=>{const a=s.f[i].x,b=s.f[j].x;return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])}
  const both=(i,j)=>ways(i).includes('beam')&&ways(j).includes('beam'),reach=(i,j)=>both(i,j)?BRIGHT:NEAR
  // What happened between them. `for_`: whoever had trouble with the one who was struck owes the striker something.
  function struck(by,to,k=1){add(to,by,-.12*k);for(const f of s.f)if(f.i!==by&&f.i!==to&&!f.out&&(f.hurtBy===to||f.heldBy.includes(to)||s.f[to].target===f.i&&far(f.i,to)<70))add(f.i,by,f.heldBy.includes(to)?.3:.07*k)}
  function fell(to,by){if(by>=0)for(const f of s.f)if(f.i!==by&&!f.out&&(f.hurtBy===to||trust[at(f.i,to)]<-.15))add(f.i,by,.2)}
  // How much i would like j at its side now.
  function wish(i,j){
    const a=s.f[i],b=s.f[j],mood=temper[i],same=a.hurtBy>=0&&a.hurtBy===b.hurtBy||a.target===b.target&&a.target>=0
    return trust[at(i,j)]+fit(ways(i),ways(j))+.35*(1-left(a))+.12*left(b)+(same?.15:0)-(mood.alone?.6:0)+(mood.warm??0)-.12*(many(i)+many(j)-2)
  }
  const may=(i,j)=>i!==j&&!s.f[i].out&&!s.f[j].out&&s.f[i].side!==s.f[j].side&&many(i)+many(j)<=MOST&&!(apart.get(pair(i,j))>s.time)&&s.f[i].hold?.to!==j&&s.f[j].hold?.to!==i&&(!all(i,j)||trust[at(i,j)]>PEACE&&trust[at(j,i)]>PEACE)
  // If this were the last handshake of the match, both must have earned it.
  const all=(i,j)=>s.f.every(f=>f.out||f.side===s.f[i].side||f.side===s.f[j].side)
  function join(i,j){const side=s.f[i].side,all=team(j);for(const k of all)s.f[k].side=side;for(const [k,h] of hands)if(h.from===i||h.from===j||h.to===i||h.to===j)hands.delete(k)
    for(const a of team(i))for(const b of team(i))if(a!==b){trust[at(a,b)]=max(.25,trust[at(a,b)])}alone[i]=alone[j]=0
    for(const k of [i,j])s.f[k].target=-1;news({type:'bond',by:i,to:j,team:team(i)})}
  // One goes. The others keep a number that belongs to one of them.
  function leave(i,why){const old=mates(i);if(!old.length)return false;const f=s.f[i],taken=new Set(s.f.filter(o=>o!==f&&!o.out&&o.side!==f.side).map(o=>o.side))
    if(f.side===i){for(const o of s.f)if(o!==f&&o.side===i)o.side=old[0]}else f.side=taken.has(i)?free(taken,f.side):i
    for(const j of old){apart.set(pair(i,j),s.time+12);add(j,i,-.4)}alone[i]=0;truce.set(i,s.time+TRUCE);news({type:'part',by:i,from:old,why});return true}
  const free=(taken,not)=>{for(let k=0;k<n;k++)if(k!==not&&!taken.has(k))return k;return not}
  const truce=new Map(),calm=(i,j)=>max(truce.get(i)??0,truce.get(j)??0)>s.time&&(apart.get(pair(i,j))??0)>s.time
  const ask=(i,j)=>{if(!may(i,j))return false;const back=hands.get(j*n+i);if(back){join(j,i);return true}if(!hands.has(i*n+j)){hands.set(i*n+j,{from:i,to:j,until:s.time+WAIT});news({type:'hand',by:i,to:j})}return true}
  // Four times a second, a few at a time: open a hand, take one, or go.
  function look(i){
    const f=s.f[i];if(f.out||i===seat(i))return
    for(const [k,h] of hands)if(h.to===i&&may(i,h.from)&&far(i,h.from)<reach(i,h.from)*1.6&&wish(i,h.from)>WANT-.08){hands.delete(k);join(h.from,i);return}
    const old=mates(i)
    if(old.length){
      const trouble=f.heldBy.some(k=>s.f[k].side!==f.side)||f.down>.2,by=f.heldBy[0]??f.hurtBy
      if(trouble&&by>=0&&!s.f[by].out&&!old.some(j=>s.f[j].target===by||s.f[j].down>0||s.f[j].heldBy.length)){alone[i]+=.25;for(const j of old)add(i,j,-.045)}
      for(const j of old)if(trust[at(i,j)]<-.05){leave(i,'left alone');return}
      const here=s.f.filter(o=>!o.out).length;if(temper[i].proud&&here<=6&&here>old.length+1&&left(f)>.8&&old.every(j=>left(s.f[j])<left(f)-.12)){leave(i,'stronger alone');return}
    }
    if(old.length+1>=MOST)return
    let best=-1,most=WANT;for(const o of s.f)if(o.i!==i&&!o.out&&far(i,o.i)<reach(i,o.i)&&may(i,o.i)){const w=wish(i,o.i);if(w>most){most=w;best=o.i}}
    if(best>=0)ask(i,best)
  }
  function step(){for(const [k,h] of hands)if(s.time>h.until||s.f[h.from].out||s.f[h.to].out)hands.delete(k)
    if(s.phase!=='fight')return;for(const f of s.f)if((s.tick+f.i*7)%30===0)look(f.i)
    if(s.tick%120===0)for(let k=0;k<trust.length;k++)trust[k]*=.985}
  keep(step,()=>({set:[],held:[trust,hands,apart,alone,truce]}),()=>{})
  return {trust:(i,j)=>trust[at(i,j)],struck,fell,wish,may,ask,join,leave,calm,step,team,mates,
    get open(){return [...hands.values()]},offers:i=>[...hands.values()].filter(h=>h.to===i&&may(i,h.from)).map(h=>h.from),teams(){const m=new Map();for(const f of s.f)if(!f.out)m.set(f.side,[...m.get(f.side)??[],f.i]);return [...m.values()]}}
}
