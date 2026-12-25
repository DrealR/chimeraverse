import {keep as keep_} from './kept.mjs'
// A rival who reads the room. It never lets you win. It gives you time.
//
//   s.minds[1]=room('wizard',{side:1,seed:7})
//
// One number, 0 to 5, says how it meets a person. It drops one when the rival takes a round and
// climbs one when you take a round. The number picks which level of practice it plays at
// (minds.mjs: harder means wiser, never faster) and how long it waits after it has staggered you.
// A long way ahead it waits half as long again. Behind, it waits half as long. Every blow it does
// throw is thrown in earnest: nothing here softens one, bends one wide or drops a guard.
// It fights where you can see it: from further off than SEEN it comes to you, and holds its light
// until it is there. When nothing lands on anyone for LONELY seconds it comes to you. Against another machine it plays its best, gives no time and fires from anywhere.
//
// After it has beaten a person it is the kind rival of ease.mjs until that person wins a round: every
// tell is twice as long (arena.mjs), and its beam stays away for a while after each one. With
// somebody new the beam rests as long. Meanwhile it comes in with its quick cut instead.
//
// It comes with you from world to world. In each it may take up another of the five ways to fight.
//
// Rule: everything below. Mass: none, this file has no picture of its own.
import {mind,TOP,styles,draw} from './minds.mjs'
import {mild,HOLD,LULL} from './ease.mjs'
export const START=1,REST=Object.freeze([3.2,2.2,1.4,.8,.35,0]) // where it begins with someone new, and seconds of rest after your brace, by number
export const BEAM=Object.freeze([LULL,LULL,LULL/2,LULL/4,0,0]) // s it rests its beam after each one, by number. A beam comes from far off, and it is what a newcomer does not see
export const STRONG=3 // from this number up it bears on you and hardens its fist. Below it, newcomers won 12 of 30 rounds without those two and 6 of 28 with them
export const LONELY=3,ARM=12 // seconds in which nothing lands on anyone before it comes to you, and how near it then comes, in m
export const SEEN=110 // m: further than this a body is a few dots, and a blow from there comes out of nowhere
const AHEAD=.25,MATCH=.5, // s: how far ahead it looks to match your speed
  share=f=>{const c=f.armour.cells;let n=0;for(let k=0;k<c.length;k++)if(c[k])n++;return n/c.length}
export function room(name,{side=1,seed=1,start=START,make=mind}={}){
  const schools=new Map(),at=(w,as=name)=>{const wits=schools.get(as)??schools.set(as,[]).get(as);return wits[w]??=make(as,{side,seed:seed+w,wisdom:w})};let level=start,wins=null,now=TOP,shone=null,landed=0,worn=-1
  function think(s,seat=side){
    const o=s.f[1-seat],person=s.minds[1-seat]===false,mine=s.wins[seat],theirs=s.wins[1-seat]
    // Rounds with a person in them are the ones it learns from.
    if(wins&&person)level=Math.max(0,Math.min(TOP,level-Math.max(0,mine-wins[0])+Math.max(0,theirs-wins[1])))
    wins=[mine,theirs];now=person?level:TOP;let out=at(now)(s,seat);if(!person)return out
    const soft=mild(s,seat)
    if(s.f[seat].draw)shone=s.time;const put=soft?LULL:BEAM[level],kept=shone!==null&&s.time<shone+put&&s.time>=shone;out={...out,...(kept&&{kept}),...(level<STRONG&&{light:true})} // light: arena.mjs lets it neither bear on you nor harden a fist. kept: charge.mjs reads it, so light it has just drawn in does not go out as one more beam
    const d=o.x.map((v,k)=>v-s.f[seat].x[k]),far=Math.hypot(...d);if(far>SEEN)out={...out,move:d.map(v=>v/far),boost:true,power:null}
    // Nothing has landed on anyone for a while: it comes to you, and matches your speed so it does not fly past.
    const me=s.f[seat],left=share(me),yours=share(o);if(left+yours!==worn||o.down>0||me.down>0||s.phase!=='fight'||s.time<landed){landed=s.time;worn=left+yours}
    if(s.time-landed>LONELY&&far>ARM){const to=d.map((v,k)=>v+(o.v[k]-me.v[k])*MATCH),l=Math.hypot(...to);out={...out,move:to.map(v=>v/Math.max(l,10)),boost:l>40}}
    const lead=left-yours,rest=Math.max(soft?HOLD:0,REST[level]*(lead>AHEAD?1.5:lead<-AHEAD?.5:1))
    if(s.time<(o.braced??-9)+rest)return {...out,stroke:null,power:null}
    if(out.power==='beam'){if(kept)return {...out,power:null,stroke:out.stroke??draw(styles[name].draws.flick,95)};shone=s.time}
    return out
  }
  // Another way of fighting, and still the same rival: what it learned about you stays.
  think.as=to=>{at(level,to);name=to}
  think.ready=names=>{for(const n of names)for(let w=0;w<=TOP;w++)at(w,n)} // every mind it may ever need (one-world/)
  Object.defineProperties(think,{who:{get:()=>name},level:{get:()=>level},wisdom:{get:()=>now},choice:{get:()=>at(now).choice}});return  keep_(think,()=>({set:[name,side,seed,start,make,level,wins,now,shone,landed,worn],held:[schools]}),v_=>{[name,side,seed,start,make,level,wins,now,shone,landed,worn]=v_})
}
