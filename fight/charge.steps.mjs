// How far along somebody's gathering is, as four steps an eye can count from across the room: a quarter, half, three quarters, full.
// Rule: the step comes from the light they hold and from nothing else. It goes up at the mark and comes down a little under it, so it never flickers.
//       Each step up is one short beat. Same light in, same steps out: no clock and no chance in here.
export const MARKS=Object.freeze([.25,.5,.75,.985]),SLACK=.04,BEAT=.24 // shares of what a body holds, how far under a mark a step is lost, s a beat lasts
export const stepOf=(share,was=0)=>{let n=0;for(let k=0;k<4;k++)if(share>=MARKS[k]-(k<was?SLACK:0))n=k+1;return n}
// What each step looks like, in metres on a body three and a half metres tall. Rule: no step may be mistaken for the one beside it, so each reaches at least half as far again.
export const LOOKS=Object.freeze([
  {tongue:.34,skin:.050,core:.10,grain:5.2,threads:3, ring:0,  stones:0, dark:.05},
  {tongue:.95,skin:.085,core:.16,grain:4.2,threads:5, ring:1.7,stones:6, dark:.10},
  {tongue:2.1,skin:.125,core:.22,grain:3.3,threads:7, ring:2.6,stones:11,dark:.16},
  {tongue:3.9,skin:.170,core:.29,grain:2.6,threads:9, ring:3.7,stones:18,dark:.23},
  {tongue:6.6,skin:.230,core:.42,grain:2.0,threads:12,ring:5.2,stones:28,dark:.32},
].map(Object.freeze))
const mix=(a,b,t)=>Object.fromEntries(Object.keys(a).map(k=>[k,a[k]+(b[k]-a[k])*t]))
export const lookAt=level=>{const l=Math.min(4,Math.max(0,level)),k=Math.min(3,Math.floor(l));return mix(LOOKS[k],LOOKS[k+1],l-k)}
// One memory for each body. level runs after the step in about a tenth of a second, so a step is a move and not a cut.
export function makeSteps(){
  const all=new Map
  return {
    at(id,share,dt){
      let m=all.get(id);if(!m)all.set(id,m={step:stepOf(share),level:0,beat:0,from:0,fresh:true});if(m.fresh){m.level=m.step;m.fresh=false}
      const n=stepOf(share,m.step);m.beat=Math.max(0,m.beat-dt/BEAT);if(n>m.step){m.beat=1;m.from=n}m.step=n;m.level+=(n-m.level)*(1-Math.exp(-dt*14));if(Math.abs(n-m.level)<.002)m.level=n;return m
    },
    drop(id){all.delete(id)},get size(){return all.size},
  }
}
