// The eight visitors, sewn: however many pieces a person wears, they go to the screen in one draw.
// Every piece keeps its own frame, so nothing about how they move or what they wear changes here.
// Each has three weights. A lighter one leaves out only rows and columns the eye cannot tell are gone.
import {marks,armorVisible} from '../wreck/look.mjs'
import {TINY} from './figures.mjs'
const {hypot,max,min,abs,sqrt,floor}=Math
export const SEATS=128,ROW=SEATS*16
/** How far, in metres, the lighter cloth may lie from the full one: near (nothing left out), middle, far. About a pixel where each is used. */
export const EASE=[0,.0125,.034]
const NEAR=17,FAR=37 // metres from the eye
/** near 0, middle 1, far 2. A little slack, so nobody flickers on the line. */
export function weight(lod,distance,last=1){
 if(lod===0)return 0
 if(distance<NEAR+(last===0?2:0))return 0
 return distance>FAR-(last===2?2:0)?2:1
}
// Cloth that lies on something else: its inner face is never seen, so nobody carries it.
const LINED=new Set(['shirt','hoodcape','mantle','ends','lining'])
// Eyes and stripes are small and everybody looks at them, so they are kept finer.
const FINE=new Map([...['man','lady','mask','gaunt','old','eyes','irises','pupils','lids','lashes','brows','fine','thick','lips','tash','apeeyes','apeirises'].map(k=>[k,.4]),['ape',1],['tiger',.9],['pelt',1.25],['scales',1.15]])
/** A lighter copy of a mould. `size` is how large it is stamped along its own three axes; `from` holds the lines a heavier copy kept. */
export function lighten(form,size,ease,lined=false,from=null){
 const {vertices:v}=form,grids=form.grids??[{o:0,nu:form.rings,nv:v.length/7/form.rings,ring:true,fan:true}],out=[],ix=[],kept=[]
 const n=v.length/7,P=new Float32Array(n*3),shade=new Float32Array(n)
 for(let i=0;i<n;i++){P[i*3]=v[i*7]*size[0];P[i*3+1]=v[i*7+1]*size[1];P[i*3+2]=v[i*7+2]*size[2];shade[i]=v[i*7+6]*.6}
 const gone=form.under
 const far=(m,p,q)=>{ // how badly the straight line from p to q misses m, in place and in shade
   if(gone&&gone[m]&&gone[p]&&gone[q])return 0
   const a=p*3,b=q*3,c=m*3,bx=P[b]-P[a],by=P[b+1]-P[a+1],bz=P[b+2]-P[a+2],cx=P[c]-P[a],cy=P[c+1]-P[a+1],cz=P[c+2]-P[a+2]
   const l=bx*bx+by*by+bz*bz,t=l>0?max(0,min(1,(bx*cx+by*cy+bz*cz)/l)):0,x=cx-t*bx,y=cy-t*by,z=cz-t*bz,u=cx-bx,w=cy-by,r=cz-bz
   const tone=abs(shade[m]-(shade[p]+(shade[q]-shade[p])*t))
   return sqrt(max(x*x+y*y+z*z,tone*tone*min(cx*cx+cy*cy+cz*cz,u*u+w*w+r*r)))
 }
 // Drop the line that is missed least, again and again, until the next one would show.
 const pick=(n,wrap,least,across,o,step,side,start)=>{
   const keep=start?[...start]:Array.from({length:n},(_,i)=>i),skip=max(1,across.length/18),look=[];for(let i=0;i<across.length;i+=skip)look.push(across[floor(i)]);if(look.at(-1)!==across.at(-1))look.push(across.at(-1))
   const cost=k=>{
     if(!wrap&&(k===0||k===keep.length-1))return Infinity
     const p=keep[(k-1+keep.length)%keep.length],q=keep[(k+1)%keep.length];let worst=0
     for(let m=(p+1)%n;m!==q;m=(m+1)%n)for(const c of look){const base=o+c*side,e=far(base+m*step,base+p*step,base+q*step);if(e>worst){if(e>ease)return Infinity;worst=e}}
     return worst
   }
   const price=keep.map((_,k)=>cost(k))
   while(keep.length>least){
     let k=0;for(let i=1;i<price.length;i++)if(price[i]<price[k])k=i
     if(!(price[k]<=ease))break
     keep.splice(k,1);price.splice(k,1)
     const a=(k-1+keep.length)%keep.length,b=k%keep.length;price[a]=cost(a);price[b]=cost(b)
   }
   return keep
 }
 const nearest=(n,keep,wrap)=>{const to=new Int32Array(n);let j=0;for(let i=0;i<n;i++){while(j<keep.length-1&&abs(keep[j+1]-i)<=abs(keep[j]-i))j++;to[i]=wrap&&keep[0]+n-i<abs(keep[j]-i)?0:wrap&&i+n-keep.at(-1)<abs(keep[j]-i)?keep.length-1:j}return to}
 for(const [turn,g] of grids.entries()){
   if(g.inner&&lined){kept.push(null);continue}
   const {o,nu,nv}=g,all=Array.from({length:nv},(_,j)=>j),wide=Array.from({length:nu},(_,i)=>i),old=from?.[turn],twin=g.inner&&kept.at(-1)
   const cols=!ease?wide:twin?twin[0]:pick(nu,g.ring,g.ring?3:2,all,o,1,nu,old?.[0]),rows=!ease?all:twin?twin[1]:pick(nv,false,2,cols,o,nu,1,old?.[1]),w=cols.length,first=out.length
   kept.push([cols,rows])
   const hid=[]
   for(const j of rows)for(const i of cols){const k=o+j*nu+i;hid.push(gone?.[k]??0);out.push(ease?[v[k*7],v[k*7+1],v[k*7+2],0,0,0,0,0]:Array.from(v.subarray(k*7,k*7+7)))}
   if(ease){
     // Shade and slope are the mean of everything that was left out, so the picture keeps its light.
     const ci=nearest(nu,cols,g.ring),rj=nearest(nv,rows,false)
     for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const p=out[first+rj[j]*w+ci[i]],k=(o+j*nu+i)*7;p[3]+=v[k+3];p[4]+=v[k+4];p[5]+=v[k+5];p[6]+=v[k+6];p[7]++}
     for(let p=first;p<out.length;p++){const q=out[p],l=hypot(q[3],q[4],q[5]);if(l>1e-6){q[3]/=l;q[4]/=l;q[5]/=l}else{q[3]=0;q[4]=1;q[5]=0}q[6]/=q[7]}
   }
   // What lies under the skin on every corner is never seen.
   const face=(a,b,c)=>{if(hid[a-first]&&hid[b-first]&&(hid[c-first]??1))return;g.flip?ix.push(a,c,b):ix.push(a,b,c)}
   for(let j=1;j<rows.length;j++)for(let i=g.ring?0:1;i<w;i++){
     const a=first+(j-1)*w+(g.ring?i:i-1),b=first+(j-1)*w+(g.ring?(i+1)%w:i);face(a,b,a+w);face(b,b+w,a+w)}
   if(g.fan){const e=first+(rows.length-1)*w;for(let i=1;i<w-1;i++){face(first,first+i+1,first+i);face(e,e+i,e+i+1)}}
   if(g.caps)for(const [n,up] of [[0,false],[1,true]]){
     const m=out.length,k=g.caps[n]*7,e=first+(up?rows.length-1:0)*w;out.push(Array.from(v.subarray(k,k+7)))
     for(let i=0;i<w;i++)up?face(e+i,e+(i+1)%w,m):face(e+(i+1)%w,e+i,m)
   }
 }
 return {points:out,ix,kept}
}
/** Every piece somebody wears, as it was stamped: which mould, the how-many-eth of it, and how large. */
export function pieces(bins){
 const all=[]
 for(const [key,b] of bins)for(let i=0;i<b.n;i++){const k=i*16,d=b.data;all.push({key,size:[0,4,8].map(r=>hypot(d[k+r],d[k+r+1],d[k+r+2]))})}
 return all
}
/** One mesh from many pieces. Twenty bytes a corner: place, slope, which piece, shade. */
export function sew(...all){const work=sewing(...all);for(let step;;)if((step=work.next()).done)return step.value}
/** The same work, one piece at a time, so it can be spread over many pictures. */
export function* sewing(all,forms,ease,from=null){
 if(all.length>SEATS)all=all.slice(0,SEATS)
 const seats=new Map(),made=new Map(),parts=[];let corners=0,n=0
 for(const [seat,{key,size}] of all.entries()){
   if(!seats.has(key))seats.set(key,[]);seats.get(key).push(seat)
   const name=key+size.map(x=>x.toFixed(2));if(!made.has(name))made.set(name,lighten(forms(key),size,ease*(FINE.get(key)??1),LINED.has(key),from?.get(name)?.kept))
   const p=made.get(name);parts.push([seat,p]);corners+=p.points.length;n+=p.ix.length;yield
 }
 const data=new ArrayBuffer(corners*20),f=new Float32Array(data),b=new Int8Array(data),indices=corners>65535?new Uint32Array(n):new Uint16Array(n);let c=0,k=0
 for(const [seat,{points,ix}] of parts){
   for(const i of ix)indices[k++]=i+c
   for(const p of points){const a=c*5;f[a]=p[0];f[a+1]=p[1];f[a+2]=p[2];f[a+4]=p[6];for(let i=0;i<3;i++)b[c*20+12+i]=Math.round(p[3+i]*127);b[c*20+15]=seat;c++}
 }
 return {seats,data,indices,corners,made}
}
/** Take one body's stamps out of the shared bins and lay them on that body's own seats. Anything without a seat stays behind and is drawn as before. */
export function seat(bins,before,seats,rows,at,far=false){
 for(const [key,b] of bins){
   const from=before.get(key)??0;if(b.n<=from)continue
   const own=seats.get(key);let n=from
   for(let i=from;i<b.n;i++){
     const to=own?.[i-from]
     if(to!==undefined)rows.set(b.data.subarray(i*16,i*16+16),at+to*16)
     else if(!(far&&TINY.has(key))){if(n!==i)b.data.copyWithin(n*16,i*16,i*16+16);n++}
   }
   b.n=n
 }
}
/** The drawing side. `kit` brings the shop's own shaders, moulds and way of dressing. */
export function troupe(gl,{vertex,fragment,make,forms,stamps,dress}){
 const p=gl.createProgram(),u={}
 make(gl,p,gl.VERTEX_SHADER,vertex);make(gl,p,gl.FRAGMENT_SHADER,fragment);gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 for(const name of ['vp','off','sun','mirror','jit'])u[name]=gl.getUniformLocation(p,name)
 gl.uniformBlockBinding(p,gl.getUniformBlockIndex(p,'Seats'),0)
 const meshes=new Map(),last=new WeakMap(),jobs=[],once=new Map(),form=key=>{if(!once.has(key))once.set(key,forms[key]());return once.get(key)},buffer=gl.createBuffer();let rows=new Float32Array(ROW*8),room=0,here=[]
 function load({data,indices,seats}){
   const vao=gl.createVertexArray();gl.bindVertexArray(vao)
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
   gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0)
   gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,20,12)
   gl.enableVertexAttribArray(2);gl.vertexAttribIPointer(2,1,gl.UNSIGNED_BYTE,20,15)
   gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,1,gl.FLOAT,false,20,16)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
   gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null)
   return {vao,seats,n:indices.length,kind:indices instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT}
 }
 /** On first sight a visitor is measured whole and awake. The sewing is then spread over the next pictures; until it is done they are drawn piece by piece. */
 function meet(a,time){
   const id=a.legend.id+(a.gear?'+':'');if(meshes.has(id))return meshes.get(id)
   meshes.set(id,null)
   jobs.push(function*(){
     const worn=[0,1,2].map(k=>{const ink=stamps();dress(ink,{...a,alive:true,gone:false,broken:[]},time,k,false);return pieces(ink.bins)}),set=[];let heavier=null
     yield
     for(const k of [0,1,2]){const m=yield* sewing(worn[k],form,EASE[k],heavier);if(k)heavier=m.made;yield;set.push(load(m));yield}
     meshes.set(id,set)
   }());return null
 }
 /** Sew for about `ms` thousandths of a second, never less than one piece. */
 function work(ms){
   if(!jobs.length)return
   const end=performance.now()+ms
   do{if(jobs[0].next().done){jobs.shift();if(!jobs.length)once.clear()}}while(jobs.length&&performance.now()<end)
 }
 return {
   reset(){here=[];work(1.5)},
   settle(){work(Infinity)},
   get busy(){return jobs.length>0},
   take(bins,before,body){
     const a=body.rush,set=meet(a,body.time);if(!set)return
     const k=weight(body.lod,body.distance??0,last.get(a)),mesh=set[k],at=here.length*ROW;last.set(a,k)
     if(at+ROW>rows.length){const more=new Float32Array(rows.length*2);more.set(rows);rows=more}
     rows.fill(0,at,at+ROW);seat(bins,before,mesh.seats,rows,at,k===2);here.push({body,mesh})
   },
   send(){
     if(!here.length)return
     gl.bindBuffer(gl.UNIFORM_BUFFER,buffer)
     if(room<rows.length){gl.bufferData(gl.UNIFORM_BUFFER,rows.byteLength,gl.DYNAMIC_DRAW);room=rows.length}
     gl.bufferSubData(gl.UNIFORM_BUFFER,0,rows,0,here.length*ROW);gl.bindBuffer(gl.UNIFORM_BUFFER,null)
   },
   draw(VP,off,E,mirror,jit){
     let n=0
     here.forEach(({body,mesh},i)=>{
       if(!armorVisible(body,VP,off,mirror))return
       if(!n++){gl.useProgram(p);gl.uniformMatrix4fv(u.vp,false,VP);gl.uniform3fv(u.off,off);gl.uniform3fv(u.sun,E.uSun);gl.uniform1f(u.mirror,+mirror);gl.uniform2f(u.jit,jit?.[0]??0,jit?.[1]??0)}
       gl.bindBufferRange(gl.UNIFORM_BUFFER,0,buffer,i*ROW*4,ROW*4);gl.bindVertexArray(mesh.vao);gl.drawElements(gl.TRIANGLES,mesh.n,mesh.kind,0)
     })
     if(n){gl.bindVertexArray(null);gl.bindBufferBase(gl.UNIFORM_BUFFER,0,null)}
     return n
   },
   marks
 }
}
