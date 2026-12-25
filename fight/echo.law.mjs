// You, late, inside the world. This is the plain part: how late, how much way that takes, and what it is paid with.
//
// Rule: the delays are a list. The longest of them says how much of your way is kept, so nothing is ever offered that nobody wrote down.
// Rule: an echo stands on held seconds. It borrows them out of your hand. What it stands for goes home to whose it was, what it strikes with
//       goes to who was struck, and what is left comes back into your hand. Grains only move (rattle of seconds: moved, stays).
// Rule: what the echo holds still counts as yours, so nobody holds more than a full hand by letting an echo out.
// Mass: whole numbers and lists. No page, no clock on the wall, no dice.
import {moved,stays} from './seconds-rattle/laws.mjs'
import {later} from './echo-rattle/laws.mjs'
import {LOOSE,BYTE} from './seconds.mjs'
const {min,max,floor,ceil}=Math
/** Whole seconds, the shortest first, no more than five of them and none over a minute. */
export function delays(list=[1,3,10]){
  if(!Array.isArray(list)||!list.length||list.some(d=>!Number.isInteger(d)||d<1||d>60))throw new RangeError('a delay is a whole number of seconds, 1 to 60')
  const all=[...new Set(list)].sort((a,b)=>a-b);if(all.length>5)throw new RangeError('no more than five delays');return Object.freeze(all)
}
export const DELAYS=delays(),LONGEST=DELAYS.at(-1),SLACK=3.5 // s: more way than the longest one needs, for an echo that is slowed
/** How many places of your way must be kept: the longest delay, the way back itself, and the slack. */
export const rowsFor=(list,rate,takes)=>ceil((max(...list)+takes+SLACK)*rate)
/** The first of n places, the newest first, that is not later than t. time(k): when the k-th was written. */
export function newest(n,time,t){let a=0,b=n;while(a<b){const m=(a+b)>>1;if(time(m)>t)a=m+1;else b=m}return a}
/** How long the button is down, s, and how many of the delays there is a way for. 0: a tap so far, else the first, second, third. */
export const chosen=(down,can)=>later(min(BYTE,floor(down*20+1e-9)),min(BYTE,can))
// ---- the books of an echo, in the same books as the hands
const whole=n=>{if(!Number.isInteger(n)||n<0)throw new RangeError('whole grains');return n}
const gets=(b,k,n)=>{if(k===b.n)b.loose+=n;else b.own[k]+=n}
function moves(b,by,n,out,into){let left=min(whole(n),out===b.owed?b.late[by]:b.hand[by]),all=0
  for(let q=by*(b.n+1),end=q+b.n+1;left>0&&q<end;)if(!out[q])q++;else{const have=min(BYTE,out[q]),k=moved(have,min(BYTE,left));out[q]+=stays(have,k)-have;into(q,k);left-=k;all+=k}
  return all}
export const lateIn=(b,by)=>b.late[by]
/** Out of the hand and into the echo. Comes back: how many grains. */
export const borrow=(b,by,n)=>moves(b,by,n,b.lent,(q,k)=>{b.hand[by]-=k;b.late[by]+=k;b.owed[q]+=k})
/** What it stood for: home to whose it was. */
export const pays=(b,by,n)=>moves(b,by,n,b.owed,(q,k)=>{b.late[by]-=k;gets(b,q-by*(b.n+1),k)})
/** What it struck with: to whoever was struck. */
export const gives=(b,by,to,n)=>moves(b,by,n,b.owed,(q,k)=>{b.late[by]-=k;gets(b,to===LOOSE?b.n:to,k)})
/** It is over: what is left is in your hand again. */
export const ends=(b,by)=>moves(b,by,b.late[by],b.owed,(q,k)=>{b.late[by]-=k;b.hand[by]+=k;b.lent[q]+=k})
