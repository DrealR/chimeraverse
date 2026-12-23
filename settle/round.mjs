// Settle It: one question, two sides, one fight. Then the next question.
//
// Rule: the fight never waits. A question comes up over a fight that has already begun, and whoever answers takes that side over.
// Rule: when it is settled, the last word is the line both sides can share.
import {makeCrowd as crowdOf} from './crowd.mjs'
export const CARD=16,AFTER=10 // seconds the question stands large, and seconds the ending stands before the next one
const mix=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return (n^n>>>15)>>>0}
export function makeRounds({questions,newMatch,seed=1,makeCrowd=crowdOf}){
  if(!questions?.length)throw new RangeError('no questions')
  let order=[],n=0,last=null,q,crowd,match,born=0,ended=0,held=null
  const shell=p=>match.s.f[p].out?0:Math.min(1,match.share(p)),hold=()=>held??=match.s?[shell(0),shell(1)]:[0,0]
  // Every question comes once before any comes twice, and never the same one twice in a row.
  const deal=()=>{order=questions.map((v,i)=>[mix(seed*977+n*131+i),v]).sort((a,b)=>a[0]-b[0]).map(e=>e[1]);if(order.length>1&&order[0]===last)order.push(order.shift())}
  function next(now){if(!order.length)deal();last=q=order.shift();n++;crowd=makeCrowd({sides:q.sides});match=newMatch(n);born=now;ended=0;held=null}
  next(0)
  return {
    get question(){return q},get crowd(){return crowd},get match(){return match},get count(){return n},
    say:line=>crowd.say(line),
    step(now){if(match.phase==='over')hold();crowd.step(now,match)}, // once before each step of the fight
    // How much shell a side has left, 0 to 1. The ending keeps the result: the fighters mend at once for the next round.
    left:p=>match.phase==='over'?hold()[p]:shell(p),
    // Once a picture, between two steps. True when a new question and a new fight have been put in place.
    turn(now){if(match.phase!=='over')return false;ended||=now;if(now-ended<AFTER)return false;next(now);return true},
    // What the card says: the question while it is new, the ending once it is settled, otherwise nothing.
    card(now){
      if(match.phase==='over'){const w=match.won;return {kind:'end',head:w===0||w===1?`${q.sides[w].name} wins`:'Nobody wins',line:q.both,side:w===0||w===1?w:null}}
      return now-born<CARD?{kind:'ask',head:q.ask,line:null,side:null}:null
    }
  }
}
