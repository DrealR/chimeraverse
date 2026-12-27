// How a beam flies past a well, and into one. Pure: the same numbers in, the same numbers out. The well's own law is ../well.law.mjs.
//
//   passes(b, ds, wells, time)   moves one beam of the fight by ds metres, and turns it on the way
//   into(p, wells, time)         the well that light at p can not come out of again, or null
//   feeds(w, J)                  what a well weighs with J more light in it. Nothing is lost: it was paid for, and it weighs
//   wayOf({x,d,far,wells,time})  the whole bow from a hand, for the picture. Null where it is straight
//
// Rule: light falls twice as hard as a stone (Einstein, 1915; seen in 1919). Past a well of weight m, b metres from its middle, it turns by 4Gm/(C²b).
// Rule: everything else asks a beam for `from + dir·head`, so that stays true. `head` is the way it has flown, along the bow.
import {goes} from './aim.law.mjs'
import {C,G,PRICE,FULL,turnAt,caught,weightOf,lives,heartOf} from '../well.law.mjs'
const {min,max,hypot,ceil,atan2}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:[0,0,1]}
export const HEAVIEST=2*FULL/PRICE        // all the light of two bodies. More than that and it would take the town
export const turned=(a,b)=>{const c=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];return atan2(len(c),dot(a,b))}
export const bendOf=(m,b)=>4*G*m/(C*C*b)  // rad
export const into=(p,wells,time)=>wells.find(w=>caught([w],p,time))??null
const nearest=(wells,p)=>{let l=1e9;for(const w of wells)l=min(l,len(sub(w.at,p)));return l}
// Close to the middle it turns fast, so the steps get shorter there.
const nearStep=(wells,p)=>{let h=1e9;for(const w of wells){const rs=heartOf(w.m??1);if(!(rs>1e-9))continue;const r=len(sub(w.at,p));h=min(h,r<rs*6?max(.015*rs,r*.035):max(.05*rs,r*.25))}return h}
// Half the way, the turn, the other half, with live adaptive substeps so coarse ds never tunnels through a small hole.
export function passes(b,ds,wells,time){
  const k=b.free?b.k:0;if(!wells.length)return k||b.free?goes(b,ds,k):add(b.from,b.dir,b.head+=ds)
  let p=add(b.from,b.dir,b.head),left=ds,guard=0
  while(left>1e-9&&guard++<2048){const h=min(left,nearStep(wells,p));left-=h;goes(b,h/2,k);p=add(b.from,b.dir,b.head);const d=turnAt(wells,p,b.dir,h,time);b.from=add(p,d,-b.head);b.dir=d;p=goes(b,h/2,k);if(into(p,wells,time))break}
  return p
}
export function feeds(w,J){
  const addJ=max(0,Number.isFinite(J)?J:0)
  w.fed=(w.fed??0)+addJ
  w.J=(w.J??PRICE*(w.m??1))+addJ;const m=max(w.m??1,min(HEAVIEST,weightOf(w.J)));w.m=m;w.life=max(w.life,lives(m));return m
}
// ---- the bow, for the picture
export const WIDE=60  // m from a well of weight 1: past that it turns by less than a degree, and nobody sees it
export function wayOf({x,d,far,wells,time}){
  d=unit(d);if(!(far>1)||!wells.some(w=>{const q=sub(w.at,x),t=min(far,max(0,dot(q,d)));return len(sub(q,d.map(v=>v*t)))<WIDE*(w.m??1)}))return null
  const S=[0],P=[[...x]],D=[d];let p=[...x],u=d,s=0
  while(s<far-1e-6&&P.length<1200){const ns=nearStep(wells,p),h=min(far-s,ns>12?min(16,ns):min(4,ns));p=add(p,u,h/2);u=turnAt(wells,p,u,h,time);p=add(p,u,h/2);s+=h;S.push(s);P.push(p);D.push(u);if(into(p,wells,time))break}
  let all=0;const T=[0];for(let i=1;i<D.length;i++)T.push(all+=turned(D[i-1],D[i]));if(all<.012)return null
  const at=s=>{if(s<=0)return {p:add(x,d,s),d};let a=0,b=S.length-1;if(s>=S[b])return {p:add(P[b],D[b],s-S[b]),d:D[b]};while(b-a>1){const m=a+b>>1;S[m]<=s?a=m:b=m}const f=(s-S[a])/(S[b]-S[a]);return {p:add(P[a],sub(P[b],P[a]),f),d:unit(add(D[a],sub(D[b],D[a]),f))}}
  // Straight pieces that lie on it: as many as it needs, and each turns by as much as the next.
  const long=S.at(-1),n=all>1.6?min(10,4+ceil((all-1.6)/.35)):min(4,1+ceil(all/.13)),cutsAt=[0];for(let i=1;i<n;i++){const want=all*(i-.5)/(n-1);let j=T.findIndex(t=>t>=want);cutsAt.push(S[j<0?S.length-1:j])}cutsAt.push(long)
  const pieces=[];for(let i=0;i<n;i++){const a=cutsAt[i],b=cutsAt[i+1];if(!(b-a>.05))continue;const p=at(a).p,q=at(b).p;pieces.push({a,b,p,d:unit(sub(q,p))})}
  return {at,all,long,pieces}
}
export {C,G,heartOf}
