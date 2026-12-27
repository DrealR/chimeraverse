// Real arms and legs for every machine, made from the machine itself.
// Ra keeps this. A hull is a heap of stiff parts; this finds which parts are an arm or a leg by where they stand,
// turns them round their own shoulder, elbow, hip and knee, and lays the new poses behind the baked ones.
// Nothing here can hit anything: the rules decide, this only shows it.
const {sin,cos,abs,min,max,hypot,PI}=Math
export const BAKED=25
export const NAMES=['glide','sail','cockR','jabR','cockL','jabL','hook','upper','chamber','kick','round','tuck','axe','bent','arched','guard','grab','beam','dash','flying']
export const at=name=>BAKED+NAMES.indexOf(name)
// Angles in radians. raise: forward and up; out: away from the body; bend: elbow or knee. R is +x, L is -x.
// back: lean of the whole upper body (+ is forward); twist: the shoulders turned over the hips.
const A=(raise=0,out=0,bend=0)=>({raise,out,bend}),pose=(R,L,r,l,back=0,twist=0)=>({R,L,r,l,back,twist})
export const SHAPES={
 glide:pose(A(-.55,.55,.35),A(-.35,.65,.5),A(-.35,.08,.35),A(.25,.08,.95),.22,.1),
 sail:pose(A(-.3,.7,.5),A(-.6,.5,.3),A(.3,.08,1),A(-.4,.08,.3),.22,-.1),
 cockR:pose(A(-.75,.35,1.9),A(1.1,.1,1.2),A(-.3,.1,.5),A(.45,.1,.6),-.05,-.6),
 jabR:pose(A(1.62,0,0),A(.4,.3,1.7),A(-.55,.1,.2),A(.6,.1,.5),.3,.62),
 cockL:pose(A(1.1,.1,1.2),A(-.75,.35,1.9),A(.45,.1,.6),A(-.3,.1,.5),-.05,.6),
 jabL:pose(A(.4,.3,1.7),A(1.62,0,0),A(.6,.1,.5),A(-.55,.1,.2),.3,-.62),
 hook:pose(A(1.45,.75,.9),A(.2,.5,1.6),A(-.4,.25,.3),A(.35,.2,.5),.12,.95),
 upper:pose(A(2.75,.1,.25),A(-.3,.4,1.1),A(-.5,.1,.2),A(.9,.1,1.3),-.22,.35),
 chamber:pose(A(.9,.3,1.7),A(.9,.3,1.7),A(1.55,.1,1.9),A(-.15,.1,.3),-.12,.2),
 kick:pose(A(-.5,.6,.8),A(.7,.4,1.4),A(1.72,.05,0),A(-.3,.1,.35),-.42,-.3),
 round:pose(A(-.6,.8,.5),A(.8,.5,1.3),A(.75,1.35,.05),A(-.1,.12,.35),-.3,-.55),
 tuck:pose(A(1.15,.15,1.1),A(1.15,.15,1.1),A(1.95,.1,2.2),A(1.95,.1,2.2),.55,0),
 axe:pose(A(-.7,.7,.3),A(-.5,.7,.3),A(2.5,.05,.05),A(-.35,.1,.2),-.35,0),
 bent:pose(A(1.05,.35,.25),A(1.2,.3,.2),A(.85,.12,.3),A(.65,.12,.25),.7,.12),
 arched:pose(A(-.9,.95,.2),A(-.7,1.05,.3),A(-.6,.2,.7),A(-.35,.25,.9),-.6,-.15),
 guard:pose(A(1.35,-.2,1.75),A(1.45,-.2,1.75),A(.3,.15,.6),A(-.25,.15,.5),.15,0),
 grab:pose(A(1.45,.3,.35),A(1.45,.3,.35),A(-.35,.12,.4),A(.35,.12,.6),.3,0),
 beam:pose(A(1.55,-.22,.12),A(1.55,-.22,.12),A(-.6,.25,.25),A(.55,.25,.7),.18,0),
 dash:pose(A(2.7,.05,.05),A(-.5,.2,.2),A(-.45,.05,.15),A(-.2,.05,.5),.55,.25),
 flying:pose(A(-.8,.5,.6),A(.9,.4,1.5),A(1.6,.05,0),A(.9,.1,2.1),-.2,-.25)
}
export const wide=o=>o.matrix?12:8
/** The middle of every part as it stands, in metres. */
export function parts(o,row=0){
 const w=wide(o),J=o.joints,v=new DataView(o.verts.buffer,o.verts.byteOffset,o.verts.byteLength),n=o.verts.byteLength/18,c=Array.from({length:J},()=>[0,0,0,0]),k=o.matrix?256:4096
 for(let i=0;i<n;i++){const j=v.getUint16(i*18+15,true);if(j>=J)continue;for(let a=0;a<3;a++)c[j][a]+=v.getInt16(i*18+a*2,true)/k;c[j][3]++}
 return c.map((q,j)=>q[3]?put(o,row,j,[q[0]/q[3],q[1]/q[3],q[2]/q[3]]):null)
}
/** Where a point of part j is in the given row. */
export function put(o,row,j,x){
 const w=wide(o),r=o.rows.subarray((row*o.joints+j)*w,(row*o.joints+j+1)*w)
 if(o.matrix)return [0,1,2].map(a=>r[a*4]*x[0]+r[a*4+1]*x[1]+r[a*4+2]*x[2]+r[a*4+3])
 return turned([r[4],r[5],r[6],r[7]],x.map(u=>u*r[3])).map((u,a)=>u+r[a])
}
const turned=([x,y,z,w],v)=>{const a=2*(y*v[2]-z*v[1]),b=2*(z*v[0]-x*v[2]),c=2*(x*v[1]-y*v[0]);return [v[0]+w*a+y*c-z*b,v[1]+w*b+z*a-x*c,v[2]+w*c+x*b-y*a]}
const times=([a,b,c,d],[x,y,z,w])=>[d*x+a*w+b*z-c*y,d*y-a*z+b*w+c*x,d*z+a*y-b*x+c*w,d*w-a*x-b*y-c*z]
const about=(axis,t)=>{const s=sin(t/2);return [axis===0?s:0,axis===1?s:0,axis===2?s:0,cos(t/2)]}
const move=(q,c)=>({q,t:c.map((v,i)=>v-turned(q,c)[i])}),then=(b,a)=>({q:times(b.q,a.q),t:turned(b.q,a.t).map((v,i)=>v+b.t[i])}),STILL={q:[0,0,0,1],t:[0,0,0]}
const mean=l=>l.length?[0,1,2].map(a=>l.reduce((s,p)=>s+p[a],0)/l.length):null
/** Which part belongs to which limb. arm and leg are where they begin, sideways and up. */
export const BODIES={kestrel:{arm:[1.0,1.75],leg:2.05},vesper:{arm:[1.22,1.12],leg:1.95}}
export function sort(p,b){
 if(!p)return null;const x=abs(p[0]),side=p[0]>=0?'R':'L'
 if(p[1]>4.6)return 'top' // a fin over the shoulder belongs to the back, not to the arm under it
 if(x>b.arm[0]&&p[1]>b.arm[1])return 'arm'+side
 if(p[1]<b.leg&&x>.18)return 'leg'+side
 return p[1]>=b.leg?'top':'hip'
}
/** Shoulders, elbows, hips and knees of a hull, found from the hull. */
export function frame(o,name){
 const b=BODIES[name],P=parts(o),J={}
 for(const s of ['R','L']){
  const arm=P.filter(p=>sort(p,b)==='arm'+s),leg=P.filter(p=>sort(p,b)==='leg'+s),hi=max(...arm.map(p=>p[1])),lo=min(...arm.map(p=>p[1]))
  const m=mean(arm),l=mean(leg),sign=s==='R'?1:-1
  J['shoulder'+s]=[sign*(b.arm[0]+.05),hi-.12,m[2]];J['elbow'+s]=[m[0],lo+(hi-lo)*.5,m[2]]
  J['hip'+s]=[sign*min(.6,abs(l[0])),b.leg+.1,l[2]];J['knee'+s]=[l[0],b.leg*.52,l[2]]
 }
 return {...b,...J,waist:[0,b.leg+.15,mean(P.filter(Boolean))[2]]}
}
/** The turn a limb part gets in a shape. */
export function turnOf(kind,p,F,s){
 if(!kind||kind==='hip')return STILL
 const top=then(move(about(1,-s.twist),F.waist),move(about(0,s.back),F.waist))
 if(kind==='top')return top
 const side=kind.at(-1),sign=side==='R'?1:-1,arm=kind[0]==='a',q=arm?s[side]:s[side.toLowerCase()],root=F[(arm?'shoulder':'hip')+side],mid=F[(arm?'elbow':'knee')+side]
 let m=STILL
 if(p[1]<mid[1])m=move(about(0,arm?-q.bend:q.bend),mid) // an elbow folds up, a knee folds back
 m=then(move(times(about(2,sign*q.out),about(0,-q.raise)),root),m)
 return arm?then(top,m):m
}
/** The hull with its new poses behind the baked ones. `body` is the hull it is worn on. */
export function limber(o,name,F){
 if(!BODIES[name]||o.fought)return o
 const w=wide(o),J=o.joints,P=parts(o),b=BODIES[name],base=o.rows.length,rows=new Float32Array(base+NAMES.length*J*w);rows.set(o.rows)
 NAMES.forEach((n,k)=>{for(let j=0;j<J;j++){
  const m=turnOf(sort(P[j],b),P[j],F,SHAPES[n]),r=o.rows.subarray(j*w,j*w+w),out=base+(k*J+j)*w
  if(o.matrix){const c=[0,1,2].map(i=>turned(m.q,[r[i],r[4+i],r[8+i]])),t=turned(m.q,[r[3],r[7],r[11]]).map((v,i)=>v+m.t[i]);for(let a=0;a<3;a++)rows.set([c[0][a],c[1][a],c[2][a],t[a]],out+a*4)}
  else{rows.set(turned(m.q,[r[0],r[1],r[2]]).map((v,i)=>v+m.t[i]),out);rows[out+3]=r[3];rows.set(times(m.q,[r[4],r[5],r[6],r[7]]),out+4)}
 }})
 return {...o,rows,fought:NAMES.length}
}
export const WORN={keel:'kestrel',gantry:'kestrel',manta:'vesper',caldera:'vesper'}
/** Every hull of the cast that has arms and legs, able to fight. */
export function limberAll(all){
 const F={};for(const n of Object.keys(BODIES))if(all[n])F[n]=frame(all[n],n)
 return Object.fromEntries(Object.entries(all).map(([k,o])=>{const n=WORN[k]??k;return [k,F[n]?limber(o,n,F[n]):o]}))
}
