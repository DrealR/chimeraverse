// Fly round the world and it turns back.
//
// Rule: every full lap in the air winds the planet up by ten seconds. They count from before you set off, because what you want undone was before that.
// Rule: nothing turns by itself. Fast flying is also just flying, so you say it, with the button that always means back.
// Rule: everything goes back but you. You keep your place, your speed and your light. That is what the laps were for.
// Rule: if somebody had you in their hands at that moment, or you were down, you go back with the rest: there is nothing to stay out of.
// No page and no clock in here. It counts the steps of the fight.
export const LAP=10,STAYS=8,TURNS=2.4,RATE=120 // s a lap is worth, s it stays wound after you let go, s the turning takes on the screen, steps in a second
export function makeTurnback(){
  let from=null,laps=0,full=null,left=0,last=null
  const clear=()=>{from=null;laps=0;left=0}
  return {clear,
    // Once a picture. gone: m of this run, full: laps ever, flies: in the air. Back comes how many laps are wound, the moment one more is.
    step({tick,gone,full:n,flies,dt}){
      if(last!==null&&tick<last){clear();full=n;last=tick;return 0} // time went back by itself: this run is another one
      last=tick;let more=0
      if(gone>0&&(from===null||laps>0&&left<STAYS)){if(from===null||left<STAYS){from=tick;laps=0}left=STAYS}
      if(full!==null&&n>full&&flies&&from!==null){laps+=n-full;more=laps}
      full=n;if(gone>0)left=STAYS;else if(from!==null&&(left-=dt)<=0)clear()
      return more
    },
    get laps(){return laps},get ready(){return laps>0},
    // s to go back from now: the whole run, and ten for each lap.
    seconds:tick=>laps>0?(tick-from)/RATE+laps*LAP:0}
}
// How far the turning is, 0 to 1, after t seconds: it starts heavy, runs, and comes to rest.
export const turned=t=>{const k=Math.max(0,Math.min(1,t/TURNS));return k*k*k*(10-15*k+6*k*k)}
// The light goes round with it, backwards. Never more than two days, so the sky does not flicker.
export const sunAt=(k,laps)=>-2*Math.PI*Math.min(2,laps)*k
// v turned by a about the unit axis u.
export const spin=(v,u,a)=>{const c=Math.cos(a),s=Math.sin(a),d=(v[0]*u[0]+v[1]*u[1]+v[2]*u[2])*(1-c);return [v[0]*c+(u[1]*v[2]-u[2]*v[1])*s+u[0]*d,v[1]*c+(u[2]*v[0]-u[0]*v[2])*s+u[1]*d,v[2]*c+(u[0]*v[1]-u[1]*v[0])*s+u[2]*d]}
export function sunTurned(sun,up,a){
  if(!a)return sun;let u=[up[1]*sun[2]-up[2]*sun[1],up[2]*sun[0]-up[0]*sun[2],up[0]*sun[1]-up[1]*sun[0]];const l=Math.hypot(...u);if(l<1e-6)return sun
  return spin(sun,u.map(v=>v/l),a)
}
// One place both the page and the picture look at: how far it is turned now, and where the heart stands because of it.
export const sky={turn:0,heart:null}
// The planet turning is the light going round it: the heart, seen from this world. at: the middle of the world.
export function heartTurned(heart,eye,at,a=0){
  if(!a)return heart;const d=heart.at.map((v,k)=>v-at[k]),up=eye.map((v,k)=>v-at[k]),l=Math.hypot(...up)||1,far=Math.hypot(...d)||1,to=sunTurned(d.map(v=>v/far),up.map(v=>v/l),a)
  return {...heart,at:to.map((v,k)=>at[k]+v*far)}
}
// What stays: your place, speed and light. Whatever hangs on you comes along.
export const keep=(s,i)=>{const f=s.f[i];return {x:[...f.x],v:[...f.v],face:[...f.face],charge:f.charge,air:s.climb?.mode?.[i]==='air',inside:!!s.climb?.inside?.[i]}}
export function stay(a,i,me){
  const s=a.s,f=s.f[i];if(f.out||f.down>0||f.hold||f.heldBy?.length||!!s.climb?.inside?.[i]!==me.inside)return false
  const by=me.x.map((v,k)=>v-f.x[k]),add=x=>x.map((v,k)=>v+by[k]);f.x=[...me.x];f.v=[...me.v];f.face=[...me.face];f.charge=me.charge;f.was=null;if(f.trail)f.trail=[]
  for(const c of f.chips??[])c.x=add(c.x);for(const b of s.beams??[])if(b.by===i)b.from=add(b.from);if(me.air)a.climb?.()?.fly?.(i);return true
}
