// Four bodies that were not sculpted here: Chai, Mei, Ra and Reemy as they already were, their finished dolls hung on the fight's own bones.
// Rule: which bone carries which point, and how a cloth, a skin, a bead and an eye take the light (look.mjs). Mass: every point of the finished dolls.
import chai from './dolls/chai.mjs'
import mei from './dolls/mei.mjs'
import ra from './dolls/ra.mjs'
import reemy from './dolls/reemy.mjs'
import {hatted,put as wrapped} from './wraps/show.mjs'
const DOLLS={chai,mei,ra,reemy},{max,min,abs,hypot}=Math,smooth=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
export const STUFF=Object.freeze(['felt','wool','skin','gloss','gold','glow','glass','ink']) // told to the shader in the last tag
export const DOLL=14 // the material number of everything here. The first fourteen are body.mjs's own.
export const isDoll=kind=>Object.hasOwn(DOLLS,kind)
const read=new Map()
// Unpacks one doll at one level: places, facings, colours, and which piece each point belongs to. Same bytes, same numbers, on every machine.
export function unpack(kind,level){
  const key=kind+level;if(read.has(key))return read.get(key)
  const {n,eyes,groups,counts,pal,data}=DOLLS[kind],text=atob(data),b=new Uint8Array(text.length);for(let i=0;i<b.length;i++)b[i]=text.charCodeAt(i)
  let at=n*10;const num=()=>{let v=0,s=0,c;do{c=b[at++];v|=(c&127)<<s;s+=7}while(c&128);return v}
  let index=null,used=0;for(let l=0;l<=level;l++){index=l===level?new Uint32Array(counts[l]):null;let a=0;for(let t=0;t<counts[l];t+=3){a+=num();const q=a+num(),z=num(),r=q+(z&1?-(z+1>>1):z>>1);if(index){index[t]=a;index[t+1]=q;index[t+2]=r;used=max(used,a,q,r)}}}
  const count=used+1,view=new DataView(b.buffer),pos=new Float64Array(count*3),nor=new Float64Array(count*3),tan=new Float64Array(count*3),group=new Uint8Array(count)
  for(let v=0;v<count;v++){for(let k=0;k<3;k++)pos[v*3+k]=view.getInt16(v*6+k*2,true)/8192
    let x=view.getInt8(n*6+v*2)/127,y=view.getInt8(n*6+v*2+1)/127;const z=1-abs(x)-abs(y);if(z<0){const c=(1-abs(y))*(x<0?-1:1),d=(1-abs(x))*(y<0?-1:1);x=c;y=d}const l=hypot(x,y,z)||1;nor[v*3]=x/l;nor[v*3+1]=y/l;nor[v*3+2]=z/l
    const g=group[v]=b[n*9+v];if(groups[g][1]===6){const p=[pos[v*3],pos[v*3+1],pos[v*3+2],1],e=eyes[p[0]<0?0:1];for(let k=0;k<2;k++)tan[v*3+k]=e[k].reduce((s,q,i)=>s+q*p[i],0)/1.3} // on an eye: where on it, from its middle
    else for(let k=0;k<3;k++)tan[v*3+k]=pal[b[n*8+v]*3+k]/127.5-1}
  const out={pos,nor,tan,index,count,group,groups};read.set(key,out);return out
}
// Hangs it on the bones. J: where the joints are at rest. Arms bend softly at the elbow and legs at the knee and the hip; everything else is one piece with its bone.
export function dress(M,kind,level,{J,SLOTS,T}){
  const g=hatted(kind,level,unpack),A=v=>v<0?'A':'B',mid=J.chest[1]
  const who=(x,y,z,v)=>{const b=g.groups[g.group[v]][0],s=b.at(-1),stem=b.slice(0,-1)
    if(b==='head')return [[SLOTS.head,1]]
    if(b==='guitar')return [[SLOTS.chest,1]]
    if(b==='torso'){const t=smooth(mid-.16,mid+.12,y);return [[SLOTS.chest,t],[SLOTS.pelvis,1-t]]}
    if(b==='leg'){const k=A(x),h=J['hip'+k][1],n=J['knee'+k][1],up=smooth(h-.16,h+.07,y),kn=smooth(n+.13,n-.13,y);return [[SLOTS.pelvis,up],[SLOTS['hip'+k],(1-up)*(1-kn)],[SLOTS['knee'+k],(1-up)*kn]]}
    if(stem==='shoulder'||stem==='elbow'){const e=J['elbow'+s][1],t=smooth(e+.09,e-.09,y);return [[SLOTS['shoulder'+s],1-t],[SLOTS['elbow'+s],t]]}
    return [[SLOTS[stem==='ankle'?'foot'+s:b],1]]}
  M.add('doll',g,{mat:DOLL,who,seed:v=>g.groups[g.group[v]][1],ao:1,shell:true})
  wrapped(M,kind,level,{SLOTS,T,mat:DOLL})
}
// ---- for the shader. What each stuff is made of, in the words look.mjs uses. An eye follows whoever is fought and blinks with the lids of the bones underneath.
export const dollVS=({lid,eye,head})=>`
 if(aTag.x==${DOLL}u&&aTag.w==6u){vec4 H=texelFetch(uBones,ivec2(${head*2+1},uRow),0);int s=r.x<0.?0:1;vec4 E=texelFetch(uBones,ivec2((${eye}+s)*2+1,uRow),0),U=texelFetch(uBones,ivec2((${lid}+s)*2+1,uRow),0);
  vec3 e=H.w*E.xyz-E.w*H.xyz-cross(H.xyz,E.xyz),u=H.w*U.xyz-U.w*H.xyz-cross(H.xyz,U.xyz);e*=sign(dot(H,E));u*=sign(dot(H,U));
  vDoll=vec3(aTan.xy*1.3-vec2(e.y*2.*.36,-e.x*2.*.42),smoothstep(.26,-.12,-2.*u.x));}`
export const dollFS=MAT=>`
 if(doll){vec3 c0=max(vDoll,0.);uint s=vI.z;ao=1.;em=vec3(0.);h_=0.;bump=0.;wet=0.;velvet=0.;clear=0.;metal=0.;thru=0.;al=c0*c0;m=${MAT.sheet}u;
  if(s==0u){rough=.92;velvet=.55;al*=.66*(.88+.24*c.a);}
  else if(s==1u){rough=.84;velvet=.22;al*=.70*(.86+.28*c.a);}
  else if(s==2u){m=${MAT.skin}u;rough=.60;thru=1.;al*=vec3(.62,.75,.82)*(.95+.10*a.r);}
  else if(s==3u){m=${MAT.plate}u;rough=.32;clear=.6;}
  else if(s==4u){m=${MAT.gold}u;rough=.30;metal=.92;al=mix(al,vec3(1.,.70,.30)*max(al.r,.35),.5);}
  else if(s==5u){m=${MAT.light}u;rough=.4;em=al*(.5+1.2*uGlow)*uEmit;al*=.4;}
  else if(s==7u){m=${MAT.boot}u;rough=.46;}
  else if(s>7u&&s<14u){m=s==10u||s==12u?${MAT.boot}u:${MAT.sheet}u;ao=vE.y;rough=s==10u?.62:s==12u?.82:.94;velvet=s==9u?1.1:s==10u||s==12u?0.:.30;metal=s==10u||s==12u?.88:s==11u?.88*smoothstep(.060,.045,al.r+al.g+al.b):0.;
   if(s==13u){vec3 q=vR*1.15;float f1=sin(q.x*7.3+2.1*sin(q.y*6.1+1.3*sin(q.z*5.7)))+sin(q.z*7.9+1.9*sin(q.x*5.3-q.y*4.7)),f2=sin(q.x*6.1-1.7*sin(q.z*7.7+q.y*3.))+sin(q.y*8.3+2.2*sin(q.x*4.9+q.z*4.1)),e=fwidth(f1)+.03,w=fwidth(f2)+.03;vec3 k=mix(vec3(.049,.0258,.0115),vec3(.083,.0525,.0262),smoothstep(-.75+w,-.75-w,f2));k=mix(k,vec3(.0305,.0305,.0142),smoothstep(.80-w,.80+w,f2));al*=mix(k,vec3(.0140,.0129,.0123),smoothstep(.55-e,.55+e,f1));}
   if(s==10u||s==12u)al*=.75+1.8*smoothstep(.55,1.,vE.y/.42);
   al*=.74*(.88+.24*c.a);h_=(c.a*.0005+b.g*.0004)*near;bump=s==10u?0.:1.;}
  else{float side=vR.x<0.?-1.:1.;vec2 q=vDoll.xy,i=(q-vec2(-.121*side,-.022))/vec2(.80,.76);float d=length(i),w=fwidth(d)+.01,iris=smoothstep(1.+w,1.-w,d),pupil=smoothstep(.56+w,.56-w,d);
   m=${MAT.boot}u;rough=.97;/* not the material of a wet eye: these are flat, and a low sun would fill them with white. The shine is painted. */al=vec3(.62,.58,.54)*(1.-.35*smoothstep(.35,1.1,q.y));
   vec3 b0=mix(vec3(.050,.018,.007),vec3(.36,.145,.040),smoothstep(.55,-.95,i.y)*smoothstep(1.,.62,d));b0*=.8+.4*a.g;b0*=mix(1.,.25,smoothstep(.82,1.,d));al=mix(al,b0,iris);al=mix(al,vec3(.006,.004,.004),pupil);
   float g1=smoothstep(.17,.12,length((i-vec2(-.28,.36))*vec2(1.,.85))),g2=smoothstep(.09,.05,length(i-vec2(.30,-.34)));al=mix(al,vec3(.95),max(g1,g2*.55));
   float lid=mix(1.35,-1.15,vDoll.z),shut=smoothstep(lid-.03,lid+.03,q.y+.10*q.x*q.x);if(shut>0.){vec3 sk=uPaint[0].rgb*vec3(.62,.75,.82);al=mix(al,mix(sk,vec3(.02,.01,.012),smoothstep(.13,.05,abs(q.y+.10*q.x*q.x-lid))),shut);if(shut>.5){m=${MAT.skin}u;rough=.5;clear=0.;wet=0.;thru=1.;}}}
 }`
