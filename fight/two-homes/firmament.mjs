// Use the city's ray, water, ring and crack programs for every sky. The
// ordinary four-world shader is left intact. A wider variant is compiled
// once on entry, on cards with room for the extra fragment uniforms.
const limits=new WeakMap(),maps=new Map()
export function capacity(gl,count){
 if(!gl?.getParameter||count<=4)return count
 if(!limits.has(gl)){
   const n=gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS)
   limits.set(gl,Math.max(4,Math.min(8,Math.floor(((n||224)-45)/64))))
 }
 return Math.min(count,limits.get(gl))
}
const rows='C|Sky|Gl|Sea|Land|SunAt|W|Pole|RingOn|Far|Kb|Kx|Kh|Ko|Kc'
export function widen(source,n){
 if(n===4)return source
 if(!Number.isInteger(n)||n<5||n>8)throw RangeError('Sky size')
 let width=0,plates=0,pass=0
 const shader=source.replace(new RegExp('\\bu('+rows+')\\[4\\]','g'),(_,name)=>{
   width++;return 'u'+name+'['+n+']'
 }).replace(/uK([pq])\[(\d+)\]/g,(whole,key,size)=>{
   if(+size<8||+size%4!==0)return whole
   plates++;return 'uK'+key+'['+(n*size/4)+']'
 }).replace('for(int i=0;i<4;i++){ // the furthest world first',()=>{
    pass++;return 'for(int i=0;i<'+n+';i++){ // the furthest world first'
 })
 if(width!==15||plates!==2||pass!==1)throw Error('Changed sky uniform layout')
 return shader
}
export function uniforms(planetOf,order,worlds,eye){
 const n=order.length
 if(n===4)return planetOf(order,worlds,eye)
 // planetOf has four scratch slots, indexed in far-to-near order. Pack
 // only active damage. The common unbroken case needs one zero array.
 const groups=[]
 for(let j=0;j<n;j+=4)groups.push(planetOf(order.slice(j,j+4),worlds,eye))
 if(groups.every(v=>!v.uKx)){
   if(!maps.has(n))maps.set(n,{uKb:new Float32Array(n*4)})
   return maps.get(n)
 }
 const out={}
 groups.forEach((values,k)=>{
   for(const [name,row] of Object.entries(values)){
     const width=row.length/4
     const dest=out[name]??=new Float32Array(n*width)
     dest.set(row.subarray(0,Math.min(n-k*4,4)*width),k*4*width)
   }
 })
 return out
}
export function sphereSet(gl,s,cam,original){
 const all=s.planets
 if(!s.stats.day||all.length<4)return {
   sky:s.stats.day?[original[0],original[1],all[2].spec,original[3]]:original,
   slots:all.map(p=>p.worldIndex),city:cam.city,extra:[]}
 const m=capacity(gl,all.length)
 const d=p=>p.index===cam.planetIndex?-Infinity:Math.hypot(...p.at.map((x,i)=>x-cam.eye[i]))-p.R
 const outer=all.slice(3)
 if(m<all.length)outer.sort((a,b)=>d(a)-d(b)||a.index-b.index)
 const seen=[...all.slice(0,3),...outer.slice(0,m-3)]
 const slots=all.map(p=>seen.indexOf(p))
 return {sky:seen.map(p=>p.spec),slots,
   city:cam.city<0?cam.city:slots[cam.planetIndex],extra:outer.slice(m-3)}
}
// On a small card the distant moon still gets a sphere, equatorial belt
// and its own light. The near one always gets the full treatment.
export function outlying(view,ink,extra,base){
 for(const p of extra){
   if(p.broken)continue
   const c=p.at.map((v,i)=>v-base[i]),r=p.R
   const w=p.spec
   ink.bead(c,r*1.62,w.land,.83)
   view.shell?.(c,r,w.glow,.48)
   for(let k=-1;k<=1;k++){
     const h=r*k*.33,f=.96*Math.sqrt(r*r-h*h)
     ink.curve(t=>[c[0]+f*Math.sin(t*Math.PI*2),c[1]+h,c[2]+f*Math.cos(t*Math.PI*2)],24,r*.035,w.glow,.42)
   }
 }
}
