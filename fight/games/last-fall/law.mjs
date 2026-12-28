// Who is beaten falls all the way, and the picture goes with them until they lie still.
// It only says whom to look at. The fall itself is the fight's own: the same weight, the same walls, the same ground.
const {hypot}=Math
export const STILL=2.5,LIES=.6,AFTER=1.2,LONGEST=8,HIGH=14,NEW=.6 // m/s that counts as still, seconds of that to be sure, seconds to take it in, the longest look, a fall worth a cut, seconds a defeat is news
export function makeFalls(landfall=null){
 let game=null,known=new Set(),q=null,turned=-1
 const start=(g,i)=>{q={i,at:g.s.time,still:0,landed:-1,top:g.s.f[i].x[1],low:g.s.f[i].x[1]}}
 return {
  get mark(){return q?.flightMark??null},get held(){return q?.i??-1},get landed(){return !!q&&q.landed>=0},
  /** Once a picture. Gives the fighter to stay with, or -1. The person at the screen always wins: whoever turns away is free. */
  watch(g,{follow=-1,auto=false,playing=false}={}){
   if(g!==game){game=g;known=new Set(g.s.f.filter(f=>f.out&&g.s.time-(g.tally?.[f.i]?.out??-9)>NEW).map(f=>f.i));q=null}
   let next=-1,score=-1;const t=g.s.time
   for(const f of g.s.f){
    if(!f.out){known.delete(f.i);continue}if(known.has(f.i))continue;known.add(f.i)
    if(f.within>=0||playing)continue
    const mine=f.i===follow,part=follow>=0&&(g.tally?.[f.i]?.by===follow||g.s.f[follow]?.target===f.i),high=f.x[1]
    const s=mine?3e3:auto&&high>HIGH?(part?2e3:0)+high:-1;if(s>score){score=s;next=f.i}
   }
   if(q){
    const f=g.s.f[q.i];if(!f?.out||g.result||playing||follow!==q.i&&follow!==turned){turned=-1;q=null}
    else{turned=-1;q.low=Math.min(q.low,f.x[1]);q.still=hypot(...f.v)<STILL?q.still+Math.max(0,t-(q.last??t)):0;q.last=t
     if(q.landed<0&&q.still>=LIES)q.landed=t
     q.flightMark=landfall?.(g,q.i,auto)??null
     if(t-q.at>LONGEST||(q.flightMark?q.flightMark.over:q.landed>=0&&t-q.landed>AFTER))q=null}
   }
   if(!q&&next>=0&&!g.result){start(g,next);turned=follow} // turned: for one picture the page still looks where it looked
   return q?.i??-1}
 }
}
