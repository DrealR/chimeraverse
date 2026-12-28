// Who is beaten falls all the way, and the picture goes with them until they lie still.
// It only says whom to look at. The fall itself is the fight's own: the same weight, the same walls, the same ground.
const {hypot,max,min,sqrt}=Math
export const STILL=2.5,LIES=.6,AFTER=1.2,LONGEST=8,HIGH=14,NEW=.6 // m/s that counts as still, seconds of that to be sure, seconds to take it in, the longest look, a fall worth a cut, seconds a defeat is news
// Follow the first half of the fall, then show the next quarter beside the fight.
// Nobody knows at the blow how long a fall will be. So the picture leaves as soon as it has seen as much as is still to come.
export const SHARE=.5,SIDE=.25,WEIGHT=17,SETTLES=2.6,GLANCE=.5,ACTION=5 // of today's whole look, m/s2 as the fight's own bodies fall, seconds from the first stone to the last look, the shortest look, seconds the action keeps the main picture before somebody else's fall may take it
/** Seconds this fall still wants, from its height, its climb and how long it has lain still. */
/** The same for loose armour: it falls as a stone does, and the sea takes it without a rest. */
export const armour=(y,climb,sea)=>(climb+sqrt(climb*climb+2*9.81*max(0,y)))/9.81+(sea?0:AFTER)
export const ahead=(y,climb,speed,still)=>speed<STILL?max(0,LIES-still)+AFTER:(climb+sqrt(climb*climb+2*WEIGHT*max(0,y)))/WEIGHT+SETTLES
export function makeFalls(landfall=null){
 let game=null,known=new Set(),q=null,turned=-1,side=null,back=-Infinity;const gone=new Set()
 const seenHalf=(o,g,f,t)=>{const m=o.flightMark,past=t-o.at;let rest
  if(m){const dt=t-(o.mt??t),climb=dt>0?(m.at[1]-o.my)/dt:0;o.mt=t;o.my=m.at[1];rest=m.over?0:m.rest>0?max(0,AFTER-m.rest):armour(m.at[1],climb,m.sea)}else rest=ahead(f.x[1],f.v[1],hypot(...f.v),o.still)
  return past>=GLANCE&&past>=min(LONGEST,past+rest)*SHARE}
 const lies=(o,f,t)=>{o.still=hypot(...f.v)<STILL?o.still+max(0,t-(o.last??t)):0;o.last=t}
 const start=(g,i)=>{q={i,at:g.s.time,still:0,landed:-1,top:g.s.f[i].x[1],low:g.s.f[i].x[1]}}
 return {
  /** Who the small picture at the side shows, or -1. */
  get aside(){return side?.i??-1},get asideMark(){return side?.flightMark??null},
  /** The main picture has seen enough of this one. */
  gone:i=>gone.has(i),
  get mark(){return q?.flightMark??null},get held(){return q?.i??-1},get landed(){return !!q&&q.landed>=0},
  /** Once a picture. Gives the fighter to stay with, or -1. The person at the screen always wins: whoever turns away is free. */
  watch(g,{follow=-1,auto=false,playing=false,busy=false}={}){
   if(g!==game){game=g;known=new Set(g.s.f.filter(f=>f.out&&g.s.time-(g.tally?.[f.i]?.out??-9)>NEW).map(f=>f.i));q=side=null;back=-Infinity;gone.clear()}
   let next=-1,score=-1,small=-1,least=-1;const t=g.s.time
   for(const f of g.s.f){
    if(!f.out){known.delete(f.i);gone.delete(f.i);continue}if(known.has(f.i))continue;known.add(f.i)
    if(f.within>=0||playing)continue
    const mine=f.i===follow,part=follow>=0&&(g.tally?.[f.i]?.by===follow||g.s.f[follow]?.target===f.i),high=f.x[1]
    const s=mine?3e3:auto&&high>HIGH?(part?2e3:0)+high:-1;if(!mine&&(busy||t-back<ACTION)){if(s>least){least=s;small=f.i}}else if(s>score){score=s;next=f.i}
   }
   if(q){
    const f=g.s.f[q.i];if(!f?.out||g.result||playing||follow!==q.i&&follow!==turned){turned=-1;q=null}
    else{turned=-1;q.low=min(q.low,f.x[1]);lies(q,f,t)
     if(q.landed<0&&q.still>=LIES)q.landed=t
     q.flightMark=landfall?.(g,q.i,auto)??null
     if(seenHalf(q,g,f,t)){gone.add(q.i);side={...q,until:t+(t-q.at)*SIDE/SHARE};back=t;q=null}}
   }
   if(small>=0&&!side&&!g.result)side={i:small,at:t,still:0,until:Infinity} // a clash is on the main picture: this one is told at the side from its first moment
   if(side){const f=g.s.f[side.i];if(!f?.out||g.result||playing||t>side.until)side=null
    else{side.flightMark=landfall?.(g,side.i,auto)??null;if(side.until===Infinity){lies(side,f,t);if(seenHalf(side,g,f,t))side.until=t+(t-side.at)*SIDE/SHARE}}}
   if(!q&&next>=0&&!g.result){start(g,next);turned=follow} // turned: for one picture the page still looks where it looked
   return q?.i??-1}
 }
}
