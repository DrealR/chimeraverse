// The few words of the shader language that JavaScript lacks, so matter.law.mjs can be the shader text itself.
// `world` holds what a frame gives: the weather, the way the noon sun lies, the noise picture and the past of every place.
export const vec2=(x,y=x)=>({x,y}),vec3=(x,y=x,z=x)=>({x,y,z}),vec4=(x,y=x,z=x,w=x)=>({x,y,z,w,r:x,g:y,b:z,a:w})
export const clamp=(x,a,b)=>Math.min(Math.max(x,a),b),fract=x=>x-Math.floor(x)
export const smoothstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
export const mix=(a,b,t)=>typeof a==='number'?a*(1-t)+b*t:vec3(a.x*(1-t)+b.x*t,a.y*(1-t)+b.y*t,a.z*(1-t)+b.z*t)
export const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z
export const normalize=a=>{const l=Math.sqrt(dot(a,a));return vec3(a.x/l,a.y/l,a.z/l)}
export const world={wet:0,step:2,south:vec3(0,0,1),roles:new Map(),reads:0,noise:()=>vec4(.5),past:()=>vec4(0)}
export const mtRole=part=>world.roles.get(part)??0,mtStep=()=>world.step,mtRain=()=>world.wet,mtSouth=()=>world.south
export const mtPast=p=>{world.reads++;return world.past(p)}
export const noiseAt=(p,px)=>{world.reads++;return world.noise(p,px)}
// The integer hash every law shares, 0 to 1.
const mul=Math.imul,mixh=h=>{h^=h>>>16;h=mul(h,0x7feb352d);h^=h>>>15;h=mul(h,0x846ca68b);return h^h>>>16}
export const mtToss=(a,b,c)=>(mixh(mul(a,73856093)^mixh(mul(b,19349663)^mixh(mul(c,83492791)+0x9e3779b9|0)))>>>8)/16777216
