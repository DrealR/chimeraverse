// A body in the sea goes on under the water. This says where the sea has to let the look through, and where a body breaks its skin.
//
// Rule: the water is clear by its own law (air/glsl.mjs, airLoses: every metre of water takes its share of the light). The sea only hid the bodies because its own depth lay on top of them. Near a body that depth sinks to below the feet, so the body is drawn, and the law of the water colours it.
// Rule: a body that breaks the skin of the water makes rings and a thin lace of foam. How much is how near its middle is to the water, for everybody the same.
export const MOST=6,HALF=1.35,SINK=4.5,FAR=60
const clip=x=>Math.min(1,Math.max(0,x)),ease=x=>x*x*(3-2*x)
// height: of the middle of a body above the water. Gives how deep the look has to go, and how much of the skin is broken.
export const under=height=>height>HALF*2||height<-SINK?0:Math.min(SINK,Math.max(0,HALF-height)+.9)*ease(clip((HALF*2-height)/HALF))
export const cut=height=>ease(clip(1.25-Math.abs(height+.15)/HALF))
// at: four numbers a body. Where it is on the water (x, z in the frame of the air), how deep to look, how much skin it breaks.
export const wet={at:new Float32Array(MOST*4),n:0,eye:[0,0,0]}
// people: [{at}] in the picture's frame, off: what turns that frame into "from the eye", eye: the eye in the frame of the air.
export function soak(people,off,eye){
  const near=[];for(const p of people){const d=[0,1,2].map(k=>p.at[k]+off[k]),y=d[1]+eye[1],low=under(y),far=Math.hypot(...d);if(low>0&&far<FAR)near.push([d[0]+eye[0],low*ease(clip((FAR-far)/12)),d[2]+eye[2],cut(y),far])}
  near.sort((a,b)=>a[4]-b[4]);wet.n=Math.min(MOST,near.length);wet.eye=[eye[0],eye[1],eye[2]];wet.at.fill(0);for(let i=0;i<wet.n;i++)wet.at.set(near[i].slice(0,4),i*4);return wet
}
// The same for the picture's own depth (light.mjs, layFS): f, r, u are the look, one long along f.
export const sunk=(people,off,eye,f,r,u,on)=>{if(!on){wet.n=0;return {uWetN:0}}const w=soak(people,off,eye);return {uWetN:w.n,uWet:w.at,uWetE:w.eye,uWetF:[...f],uWetR:[...r],uWetU:[...u]}}
