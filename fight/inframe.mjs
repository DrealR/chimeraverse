// Law of the frame: where the lens may be while the body it follows is fast. No clock, no page.
// slip: how far the lens is from its place. arm: from the body to that place. speed: how fast the body really goes, m/s, the way that carries it included.
export const FRAME=Object.freeze({from:60,full:180,side:.22,near:.35,back:2.5}) // m/s, m/s, and shares of the arm: to the side of the line of sight, towards the body, away from it
const len=a=>Math.hypot(a[0],a[1],a[2]),clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export function inFrame(slip,arm,speed){
  const l=len(arm),t=clamp((speed-FRAME.from)/(FRAME.full-FRAME.from),0,1),k=t*t*(3-2*t);if(!(l>1e-6)||!(k>0))return slip
  const u=arm.map(q=>q/l),on=slip[0]*u[0]+slip[1]*u[1]+slip[2]*u[2],back=clamp(on,-FRAME.near*l,FRAME.back*l),side=slip.map((q,i)=>q-u[i]*on),most=FRAME.side*(l+back),s=len(side),c=s>most?most/s:1
  return slip.map((q,i)=>q+(u[i]*back+side[i]*c-q)*k)
}
