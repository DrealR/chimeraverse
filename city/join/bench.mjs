// The workbench: corners in the skin's own 32 bytes (../skin/dress.mjs), and the three shapes everything here is made of: a flat face, a turned thing, a bar.
import {STRIDE} from '../skin/dress.mjs'
const {min,hypot,sqrt,round,cos,sin,PI}=Math
export const COPE=64,DRUM=65,IRON=66,WOOD=67,LAMP=68 // the skin counts up from 1 (../skin/plan.mjs KIN), what is made here from 64
// A place to put corners: the same 32 bytes as the skin (../skin/dress.mjs), in metres.
export function makeStore(){
  let room=2048,out=new ArrayBuffer(room*STRIDE),f32=new Float32Array(out),i8=new Int8Array(out),u8=new Uint8Array(out),u16=new Uint16Array(out),n=0,index=[]
  const paint={rgb:[1,1,1],kin:0,lit:0,rose:0,ends:0,own:0,sees:.9},cm=v=>v<0?0:v>655?65535:round(v*100)
  return {paint,get n(){return n},index,clear(){n=0;index.length=0},
    put(x,y,z,nx,ny,nz,u=0,W=0,v=0,H=0){if(n>=room){room*=2;const B=new ArrayBuffer(room*STRIDE);new Uint8Array(B).set(u8);out=B;f32=new Float32Array(B);i8=new Int8Array(B);u8=new Uint8Array(B);u16=new Uint16Array(B)}
      const b=n*STRIDE,w=n*8,s=n*16,c=paint.rgb;f32[w]=x;f32[w+1]=y;f32[w+2]=z;i8[b+12]=nx*127;i8[b+13]=ny*127;i8[b+14]=nz*127;u8[b+15]=paint.sees*255;for(let k=0;k<3;k++)u8[b+16+k]=min(255,sqrt(c[k])*255);u8[b+19]=paint.kin;u8[b+20]=paint.lit*255;u8[b+21]=paint.rose*255;u8[b+22]=paint.ends*255;u8[b+23]=paint.own;u16[s+12]=cm(u);u16[s+13]=cm(W);u16[s+14]=cm(v);u16[s+15]=cm(H);return n++},
    tri(a,b,c){index.push(a,b,c)},bytes(){return new Uint8Array(out,0,n*STRIDE)}}
}
// The skin's own piece with more laid on top. extra(list item) puts what belongs to that square into the store, and it is drawn and taken away with the square.
export function join(o,s,list,part,extra,after){
  s.clear();const more=[];let all=0
  if(extra)for(let j=0;j<list.length;j++){const a=s.index.length;extra(list[j]);if(s.index.length>a){more[j]=[a,s.index.length];all++}}
  const tail=s.index.length;after?.();if(!s.index.length)return o
  const data=new Uint8Array(o.data.length+s.n*STRIDE),index=new Uint32Array(o.index.length+s.index.length);data.set(o.data);data.set(s.bytes(),o.data.length);let q=0
  if(all){for(let j=0;j<list.length;j++){const a=part.start[j],b=a+part.count[j],m=more[j],from=q;index.set(o.index.subarray(a,b),q);q+=b-a;if(m)for(let i=m[0];i<m[1];i++)index[q++]=s.index[i]+o.points;part.start[j]=from;part.count[j]=q-from}}
  else{index.set(o.index);q=o.index.length}
  for(let i=tail;i<s.index.length;i++)index[q++]=s.index[i]+o.points
  return {data,index,squares:o.squares,points:o.points+s.n}
}
// Three shapes. Which way a face looks is read from its normal, so none can be hung inside out.
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=v=>{const l=hypot(...v)||1;return [v[0]/l,v[1]/l,v[2]/l]}
export function makeTools(s){
  const turn=(a,b,c,A,B,C,N)=>{if(dot(cross(sub(B,A),sub(C,A)),N)<0)s.tri(a,c,b);else s.tri(a,b,c)}
  // p: corners in order round. n: one normal, or one each. at: where each stands on its face, [along, up], in metres. size: how big that face is.
  const face=(p,n,at,W=1,H=1)=>{const own=Array.isArray(n[0]),i=p.map((q,k)=>{const m=own?n[k]:n;return s.put(q[0],q[1],q[2],m[0],m[1],m[2],at[k][0],W,at[k][1],H)});for(let k=1;k+1<p.length;k++)turn(i[0],i[k],i[k+1],p[0],p[k],p[k+1],own?n[k]:n)}
  // A bar from A to B. up: which way its height stands. w, h: half of each.
  const bar=(A,B,w,h,up=[0,1,0])=>{const d=sub(B,A),L=hypot(...d),t=unit(d),side=unit(cross(t,up)),top=cross(side,t),at=(e,a,b)=>{const P=e?B:A;return [0,1,2].map(k=>P[k]+side[k]*w*a+top[k]*h*b)}
    for(const [n,a,b,size] of [[side,0,0,h],[side,1,0,h],[top,0,1,w],[top,1,1,w]]){const g=a?-1:1,N=n.map(v=>v*g),q=b?[[0,-1,g],[1,-1,g],[1,1,g],[0,1,g]]:[[0,g,-1],[1,g,-1],[1,g,1],[0,g,1]];face(q.map(([e,x,y])=>at(e,x,y)),N,[[0,0],[L,0],[L,size*2],[0,size*2]],L,size*2)}
    for(const e of [0,1])face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>at(e,x,y)),t.map(v=>e?v:-v),[[0,0],[w*2,0],[w*2,h*2],[0,h*2]],w*2,h*2)}
  // Something turned on a wheel. rows: [how far out, how far along]. axis: which way it stands. soft: rounded from row to row, not only around.
  const lathe=(C,rows,{sides=16,axis=[0,1,0],spin=0,soft=false,v0=0,H=1,shape=null}={})=>{const y=unit(axis),x=unit(Math.abs(y[1])>.9?[1,0,0]:cross([0,1,0],y)),z=cross(x,y),dir=k=>{const a=spin+k/sides*2*PI,c=cos(a),d=sin(a);return [0,1,2].map(j=>x[j]*c+z[j]*d)},R=Math.max(...rows.map(r=>r[0])),W=2*PI*R,slope=k=>{const a=rows[k],b=rows[k+1],l=hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[1]-a[1])/l,-(b[0]-a[0])/l]},P=(d,r)=>[0,1,2].map(j=>C[j]+d[j]*r[0]+y[j]*r[1])
    for(let k=0;k+1<rows.length;k++){if(rows[k][0]===rows[k+1][0]&&rows[k][1]===rows[k+1][1])continue;const m=slope(k),m0=soft&&k?unit([m[0]+slope(k-1)[0],m[1]+slope(k-1)[1],0]):m,m1=soft&&k+2<rows.length?unit([m[0]+slope(k+1)[0],m[1]+slope(k+1)[1],0]):m
      for(let q=0;q<sides;q++){const a=dir(q),b=dir(q+1),c=shape==='flat'?unit([0,1,2].map(j=>a[j]+b[j])):null,n=(d,m)=>unit([0,1,2].map(j=>(c??d)[j]*m[0]+y[j]*m[1])),u=q/sides*W,w=(q+1)/sides*W,h=v0+rows[k][1],g=v0+rows[k+1][1],p=[P(a,rows[k]),P(b,rows[k]),P(b,rows[k+1]),P(a,rows[k+1])],N=[n(a,m0),n(b,m0),n(b,m1),n(a,m1)],at=[[u,h],[w,h],[w,g],[u,g]],keep=rows[k][0]===0?[0,2,3]:rows[k+1][0]===0?[0,1,2]:[0,1,2,3];face(keep.map(i=>p[i]),keep.map(i=>N[i]),keep.map(i=>at[i]),W,H)}}}
  return {face,bar,lathe}
}
export {unit,cross,sub}
