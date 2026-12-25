// The last minute of a fight, kept so that anybody can go back into it.
//
//   const past=makePast({step,now,roots,skip});  past.note(hands);  step(hands);  …  past.to(now()-600)
//
// Rule: a copy of the whole fight every two seconds at most, sooner when the steps are hard work, and what everybody's hands asked for in every step between. Going back
// means taking the last copy before that moment and living the steps again with the very same hands. The rules have one
// answer for the same hands, so it is that moment and not one like it. No page, no clock and no dice.
// Rule: a word that came in from outside (a new power, a wish that is being made) is written down with the step it came in at, like a press.
import {makeDiary} from './diary.mjs'
export const RATE=120,EVERY=2*RATE,LONG=60*RATE,FIVE=5*RATE // steps in a second, between two copies, that are kept, and in one tap
export const SOON=60,FEW=12,EASY=12,HARD=40 // steps between two copies when living them again would take longer than EASY, or than HARD (ms)
const flat=(a,b)=>{ // two hands that ask for the same thing
  if(Object.is(a,b))return true;if(a===null||b===null||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false
  const k=Object.keys(a);if(k.length!==Object.keys(b).length)return false;for(const n of k)if(!Object.hasOwn(b,n)||!flat(a[n],b[n]))return false;return true}
const own=v=>v===null||typeof v!=='object'?v:Array.isArray(v)?v.map(own):Object.fromEntries(Object.entries(v).filter(([,x])=>typeof x!=='function').map(([k,x])=>[k,own(x)]))

// step(hands) lives one step of the fight. now() is its own step count. roots() is where the fight is, skip() what is not part of it.
export function makePast({step,now,roots,skip,every=EVERY,long=LONG}){
  const book=makeDiary();let copies=[],asked=[],words=[],first=0,due=true,last=null,effort=0 // copies: the steps they were made at. asked[k] is what the hands wanted in step first+k. effort: ms these steps took since the last copy
  const take=()=>{const t=now();while(copies.length>1&&copies[1]<=t-long)copies.shift();if(copies.at(-1)!==t)copies.push(t);book.note(roots(),t,{skip:skip?.(),oldest:copies[0]});due=false;effort=0}
  const ripe=n=>n>=every||effort>=EASY&&n>=SOON||effort>=HARD&&n>=FEW
  const trim=()=>{const from=copies[0]??now();if(from>first){asked.splice(0,from-first);first=from;while(words.length&&words[0].t<first)words.shift()}}
  const q={
    // Before every step: what each one is about to do. A copy is made when one is due.
    note(hands,news=null){
      const t=now();if(!copies.length||t!==first+asked.length){book.clear();copies=[];asked=[];words=[];first=t;due=true;last=null} // this is another fight, or one that was moved from outside: the past begins here
      if(due||ripe(t-copies.at(-1))){take();trim()}
      if(!last||!flat(last,hands))last=own(hands);asked.push(last);if(news?.length)words.push({t,news});return last
    },
    // Something reached into the fight that was nobody's hands. The next step begins with a new copy, so it is part of the past too.
    touched(){due=true},
    // How long the last step took, for whoever has a clock. So any moment is only a short way from a copy, on a slow device too.
    spent(ms){effort+=ms},
    forget(){book.clear();copies=[];asked=[];words=[];last=null;due=true},
    get oldest(){return copies[0]??now()},get newest(){return first+asked.length},get length(){return copies.length?first+asked.length-copies[0]:0},
    hands:t=>asked[t-first]??null,words:t=>words.find(w=>w.t===t)?.news??null,get weight(){return book.weight},get copies(){return copies.length},
    // Put the last copy before that moment back. Then `live` goes the rest of the way, as many steps at a time as you like.
    // Everything after that moment is still known until somebody plays on (`cut`).
    seek(t){const goal=Math.max(q.oldest,Math.min(q.newest,Math.round(t)));let k=copies.length-1;while(k>0&&copies[k]>goal)k--;if(k<0)return null;const at=now();if(!(at<=goal&&at>=copies[k]&&at>first&&q.steady))book.back(copies[k]);q.steady=true;return goal},
    steady:false, // true while nothing but `seek` and `live` has moved this fight since the last copy was put back
    live(goal,most=Infinity){let n=0;goal=Math.min(goal,q.newest);while(now()<goal&&n<most){const t=now();step(asked[t-first],words.length?q.words(t):null);n++}return now()>=goal},
    to(t){const goal=q.seek(t);if(goal===null)return null;q.live(goal);return goal},
    // Play on from here: what came after this moment did not happen. What it was is handed back, so it can be kept beside the new way.
    cut(){const t=now(),gone={from:t,asked:asked.slice(t-first),words:words.filter(w=>w.t>=t)};asked.length=t-first;words=words.filter(w=>w.t<t);while(copies.length&&copies.at(-1)>t)copies.pop();book.drop(t);last=asked.at(-1)??null;q.steady=false;return gone}
  }
  return q
}
