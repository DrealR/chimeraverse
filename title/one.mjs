// One button plays everything. A light walks along the choices and any press takes
// the lit one. A press that comes just after the light moved means the choice the
// person was looking at. A shaking hand counts once.
export const PACES=[700,1200,2000,3200]
export function makeWalk({count,pace=1200,late=250,rest=400}){
  let at=0,since=null,moved=false,last=-Infinity
  return{
    get at(){return at},
    step(now){
      since??=now
      const n=Math.floor((now-since)/pace)
      if(n>0){at=(at+n)%count;since+=n*pace;moved=true}
      return at
    },
    take(now){
      if(now-last<rest)return null
      last=now
      if(moved&&now-since<Math.min(late,pace/2))at=(at-1+count)%count
      since=now;moved=false
      return at
    },
    list(n,now){count=n;at=0;since=now;moved=false},
    speed(ms){pace=ms}
  }
}
// Every word does something. A word the game knows does that. Any other sound picks
// a move by its own letters, so the same sound always does the same thing.
const plain=s=>String(s).normalize('NFKC').toLowerCase().trim()
export function anyWord(text,moves){
  const t=plain(text)
  if(!t)return -1
  const known=moves.findIndex(m=>t.includes(plain(m)))
  if(known>=0)return known
  let h=0
  for(const c of t)h=(h*31+c.codePointAt(0))>>>0
  return h%moves.length
}
