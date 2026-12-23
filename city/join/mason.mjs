// What a mason, a smith and a carpenter add to a wall: things too fine for a block of two metres. They stand on the wall that holds them and go when it goes.
//
// Rule: every piece is a line swept through the city: a coping along the quay, a drum round a pillar, a beam from here to there. None leaves the half metre.
// Mass: chamfers, collars, bolts and wear. No stone is quite in line with the next.
import {noise} from '../skin/dress.mjs'
import {nearest} from '../skin/plan.mjs'
import {makeStore,makeTools,join,COPE} from './bench.mjs'
import {makeCranes} from './crane.mjs'
const {min,max,hypot}=Math
// The profile of a coping, walked from the pavement to the wall below: outwards, and up.
const PROFILE=[[-.54,-.02],[-.54,.040],[-.012,.078],[.052,.026],[.066,-.215],[.008,-.268]]
export function makeMason(M,look){
  const s=makeStore(),tool=makeTools(s),foot=[0,0,0],solid=n=>M.body[n]!==0,air=n=>!M.body[n],{p}=M.g,S=M.S,mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),pier=mix(look[30].slice(0,3),look[6].slice(0,3),.55),pale=mix(pier,[.50,.475,.43],.45)
  function cope(f){
    const c=M.coping?.get(f);if(!c)return;const a=c.a*3,b=c.b*3,A=[p[a]*S,p[a+1]*S,p[a+2]*S],B=[p[b]*S,p[b+1]*S,p[b+2]*S],tx=B[0]-A[0],ty=B[1]-A[1],tz=B[2]-A[2],L=hypot(tx,ty,tz),t=[tx/L,ty/L,tz/L],n=c.n,r=k=>noise(f,k,13)-.5,out=r(1)*.022,up=r(2)*.026,tip=r(3)*.018,gap=min(.007,L*.05)
    Object.assign(s.paint,{rgb:mix(pale,pier,.35+.5*(r(4)+.5)),kin:COPE,lit:0,rose:0,ends:1,own:(noise(f,5,1)*255)|0,sees:.92})
    // where the wall already leans out as far as it may, the stone keeps back
    const back=[0,1].map(e=>{const P=e?B:A,m=e?c.w:c.m;let k=0;for(let r=0;r<6;r++){let o=0;for(const q of PROFILE)if(q[0]>-.1)o=max(o,nearest(M,(P[0]+m[0]*(q[0]+out-k))/S,(P[1]+q[1]+up)/S,(P[2]+m[1]*(q[0]+out-k))/S,solid,air,foot)*S-.475);if(o<=0)break;k+=o+.01}return k})
    const deep=[0,1].map(e=>{const P=e?B:A,m=e?c.w:c.m;let k=1;for(;k>.3;k-=.1)if(nearest(M,(P[0]-m[0]*.54*k)/S,(P[1]+.04)/S,(P[2]-m[1]*.54*k)/S,solid,air,foot)*S<.47)break;return k})
    const at=(e,q)=>{const P=e?B:A,m=e?c.w:c.m,g=e?-gap:gap,o=q[0]>-.1?q[0]+out-back[e]:q[0]*deep[e];return [P[0]+m[0]*o+t[0]*g,P[1]+q[1]+up+(e?tip:-tip)+t[1]*g,P[2]+m[1]*o+t[2]*g]},rows=PROFILE.length;let v=0
    for(const e of [0,1])for(const q of PROFILE){const P=at(e,q);if(nearest(M,P[0]/S,P[1]/S,P[2]/S,solid,air,foot)*S>.5)return} // three in a city would stand out where a bridge meets its bank: there is none there
    for(let k=0;k<rows-1;k++){const q=PROFILE[k],w=PROFILE[k+1],d=hypot(w[0]-q[0],w[1]-q[1]),o_=(q[1]-w[1])/d,u_=(w[0]-q[0])/d;tool.face([at(0,q),at(1,q),at(1,w),at(0,w)],[n[0]*o_,u_,n[1]*o_],[[0,v],[L,v],[L,v+d],[0,v+d]],L,1);v+=d}
    for(const e of [0,1])tool.face(PROFILE.map(q=>at(e,q)),t.map(v=>e?v:-v),PROFILE.map(()=>[e?L:0,.5]),L,1)
  }
  const cranes=makeCranes(M,s,tool,look)
  return {cope,cranes,wall:(o,list,part)=>join(o,s,list,part,cope),things:(o,list)=>list.length?join(o,s,[],null,null,()=>cranes.draw(list)):o}
}
