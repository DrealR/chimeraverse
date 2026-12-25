// Seconds are moved, never made.
//
// Whoever is slowed gives up seconds, and whoever slowed them holds these in the hand. Given to something, it runs ahead by just as much.
// Rule: a grain only ever goes from one to another (rattle: moved, stays), so the sum of all is nothing before and after, like the light.
// Rule: a hand holds thirty seconds. What it cannot hold stays with them: a full hand slows nobody.
// Rule: the hand knows whose they are. What nobody used goes home.
// Everybody's second counts the same. All the loose stones in one place together are like one more body. Light has no clock, so it gives none.
// Mass: plain whole numbers, 360 to a second, three to a step of the fight. No page, no clock on the wall, no dice.
import {moved,stays} from './seconds-rattle/laws.mjs'
const {min,floor}=Math
export const GRAIN=360,HAND=30*GRAIN,WALL=-2,LOOSE=-1,BYTE=255
/** n bodies. own: how far each is ahead of the world, below nothing if it is behind. hand: what each holds. lent: whose that is, the stones last. late, owed: the same for an echo (echo.law.mjs). */
export const books=n=>({n,own:Array(n).fill(0),hand:Array(n).fill(0),lent:Array(n*(n+1)).fill(0),late:Array(n).fill(0),owed:Array(n*(n+1)).fill(0),loose:0,wall:0})
export const sum=b=>{let k=b.loose+b.wall;for(let i=0;i<b.n;i++)k+=b.own[i]+b.hand[i]+b.late[i];return k}
export const held=(b,i)=>b.hand[i]
export const room=(b,i)=>HAND-b.hand[i]-b.late[i]
const gets=(b,to,n)=>{if(to===WALL)b.wall+=n;else if(to===LOOSE)b.loose+=n;else b.own[to]+=n}
const from=(b,by,who)=>by*(b.n+1)+(who===LOOSE?b.n:who)
/** `who` gives n grains to the hand of `by`. Comes back: how many it took. */
export function lend(b,by,who,n){
  if(!Number.isInteger(n)||n<0||n>BYTE)throw new RangeError('whole grains, no more than a byte of them');if(who===by)throw new RangeError('nobody lends to themselves')
  const k=moved(min(BYTE,room(b,by)),n);if(!k)return 0
  gets(b,who,-k);b.hand[by]+=k;b.lent[from(b,by,who)]+=k;return k
}
/** Up to n grains go from the hand of `by` to somebody or something. The first that were lent go first. Comes back: how many. */
export function give(b,by,to,n){
  let left=min(floor(n),b.hand[by]),all=0
  for(let q=by*(b.n+1);left>0&&q<(by+1)*(b.n+1);)if(!b.lent[q])q++;else{const have=min(BYTE,b.lent[q]),k=moved(have,min(BYTE,left));b.lent[q]+=stays(have,k)-have;b.hand[by]-=k;gets(b,to,k);left-=k;all+=k}
  return all
}
/** What nobody used goes back to whom it came from. */
export function home(b,by){for(let k=0;k<=b.n;k++){const q=by*(b.n+1)+k,n=b.lent[q];if(n){gets(b,k===b.n?LOOSE:k,n);b.lent[q]=0;b.hand[by]-=n}}}
