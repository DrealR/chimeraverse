// Estimate the area reached by the existing lights for this spectator.
// Never clip the original beam volume, the pressure sheet or a nearby blast.
// Test the reflected image as well when the eye can see the water.
export function span(a,b){
 if(!a||!b)return a??b
 const x=Math.min(a[0],b[0]),y=Math.min(a[1],b[1])
 return [x,y,Math.max(a[0]+a[2],b[0]+b[2])-x,Math.max(a[1]+a[3],b[1]+b[3])-y]
}
export function reflection(mirror,p){return [p[0],2*mirror-p[1],p[2]]}
const flip=d=>[d[0],-d[1],d[2]]
export function rayBox(q,bag,box){
 const round=Math.max(26+19*q.w,q.S.more[1]*4)
 let rect=box({...q,round},bag)
 if(bag.sea<-.05){
   const from=reflection(bag.sea,q.from),dir=flip(q.dir)
   rect=span(rect,box({...q,from,dir,round:round+.16*Math.hypot(...from)},bag))
 }
 return rect
}
export function crestBox(p,r,bag,box){
 const round=Math.max(38,8*r+18)
 const rect=box(p,round,bag)
 if(bag.sea>=-.05||!Number.isFinite(bag.sea))return rect
 const mirror=reflection(bag.sea,p)
 return span(rect,box(mirror,round+.12*Math.hypot(...mirror),bag))
}
// Hold at most three refraction targets for the main picture and the two
// common relay sizes. Returning to a size keeps its allocation, never its contents.
export function heatGlass(own,gl,w,h){
 const cache=own.lenses??=new Map()
 const key=w+'x'+h
 let slot=cache.get(key)
 if(slot)cache.delete(key)
 else{
   if(cache.size>=3){
     const [old,q]=cache.entries().next().value
     if(q.t)gl.deleteTexture(q.t)
     cache.delete(old)
   }
   slot={t:null,w:0,h:0}
 }
 cache.set(key,slot)
 return slot
}
