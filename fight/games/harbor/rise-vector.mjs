// Metres, seconds, +Y up. Independent of Three and of display refresh.
export const V=(x=0,y=0,z=0)=>({x,y,z})
export const UP=V(0,1,0)
export const add=(a,b)=>V(a.x+b.x,a.y+b.y,a.z+b.z)
export const sub=(a,b)=>V(a.x-b.x,a.y-b.y,a.z-b.z)
export const mul=(a,s)=>V(a.x*s,a.y*s,a.z*s)
export const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z
export const cross=(a,b)=>V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x)
export const size=a=>Math.sqrt(dot(a,a))
export const unit=(a,fallback=V())=>{const d=size(a);return d>1e-8?mul(a,1/d):fallback}
export const clip=(v,n)=>{const d=size(v);return d>n?mul(v,n/d):v}
export const move=(a,b,k)=>V(a.x+b.x*k,a.y+b.y*k,a.z+b.z*k)
export const mix=(a,b,t)=>move(a,sub(b,a),t)
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const ease=t=>(t=clamp(t),t*t*(3-2*t))
export const lerp=(a,b,x)=>a+(b-a)*x
export const approach=(a,b,r)=>a+clamp(b-a,-r,r)
export const turn=a=>a-2*Math.PI*Math.floor((a+Math.PI)/(2*Math.PI))
export const approachAngle=(a,b,r)=>a+clamp(turn(b-a),-r,r)
export const flat=v=>V(v.x,0,v.z)
export const side=d=>unit(V(d.z,0,-d.x),V(1))
export const yaw=d=>Math.atan2(d.x,d.z)
export const forward=a=>V(Math.sin(a),0,Math.cos(a))
export function hash(n){
 n=Math.imul(n^(n>>>16),0x7feb352d)
 n=Math.imul(n^(n>>>15),0x846ca68b)
 return (n^(n>>>16))>>>0
}
export function random(a){
 a.rng=hash(a.rng+0x9e3779b9)
 return a.rng/4294967296
}
export function raySphere(o,dir,c,r){
 const delta=sub(c,o),along=dot(delta,dir)
 const d=r*r-dot(delta,delta)+along*along
 if(d<0)return Infinity
 const half=Math.sqrt(d)
 return along+half<0?Infinity:Math.max(0,along-half)
}
// Resolve a swept sphere pair at its first common point. The normal is
// from the moving fist to the receiving part. A separating miss stays a miss.
export function touch(a,b,c,d,ra,rb){
 const gap=sub(c,a),step=sub(sub(b,a),sub(d,c))
 const travel=size(step),wide=ra+rb
 let u=0
 if(dot(gap,gap)>wide*wide){
    if(travel<1e-8)return null
    u=raySphere(V(),mul(step,1/travel),gap,wide)/travel
    if(u>1)return null
 }
 const p=mix(a,b,u),q=mix(c,d,u),n=unit(sub(q,p),UP)
 const k=clamp((size(sub(q,p))+ra-rb)*.5,0,ra)
 return {p:move(p,n,k),n,u,hand:p,shell:q}
}
