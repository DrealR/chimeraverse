// The letters on the signs. Each hangs on one block. When that block is gone it comes loose, falls, and lies where it landed.
// When the block is back, and blocks do come back, the letter flies home. After a while it also goes home to a block close by. A letter is never made or lost after the town is built.
//
//   letters(plan, grid) -> {all:[{ch, home, face, size, wide, along, cell, state, p, q}], n, away, version, step(grid, seconds)}
//   state 0 on its sign · 1 falling · 2 lying · 3 on its way home
import {wide,PITCH,span,X,Y,Z} from './plan.mjs'
import {outOf} from './gaze.mjs'
export const BACK=1.2 // seconds from the ground to the sign
export const REST=20,REACH=3 // seconds a letter lies there before it looks for another block to hang on, and how many blocks away from its own that may be
const {min,max,floor,round,hypot,sin,cos,PI}=Math,JOINED=/[\p{Script=Arabic}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Thai}\p{Script=Syriac}\p{Script=Mongolian}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Myanmar}\p{Script=Khmer}\p{Extended_Pictographic}]/u
const mix=a=>{a=Math.imul(a^a>>>15,0x2c1b3c6d);a=Math.imul(a^a>>>12,0x297a2d39);return ((a^a>>>15)>>>0)/4294967296}
export function letters(plan,grid){
  const all=[];let away=0,version=1,due=0
  const solid=(g,c)=>c>=0&&g.cells[c],near=(x,y,z,most=1e9)=>{ // the closest block at or under a place, in metres
    const a=round(x/2+X/2-.5),b=floor(y/2),c=round(z/2+Z/2-.5);let best=-1,far=1e9;for(let v=min(Y-1,b+1);v>=max(0,b-6);v--)for(let w=-4;w<=4;w++)for(let u=-4;u<=4;u++){const i=a+u,k=c+w;if(i<0||k<0||i>=X||k>=Z)continue;const id=i+X*(k+Z*v);if(!grid.cells[id])continue;const d=(b-v)*(b-v)*1.2+u*u+w*w;if(d<far&&d<=most){far=d;best=id}}return best}
  const hold=(cells,h)=>{let best=-1,far=1e9;for(const i of cells){const x=i%X,r=(i-x)/X,z=r%Z,y=(r-z)/Z,d=Math.pow(((x+.5-X/2)*2-h[0]),2)+Math.pow((y*2+1-h[1]),2)+Math.pow(((z+.5-Z/2)*2-h[2]),2);if(d<far){far=d;best=i}}return best} // the closest block of the thing the words belong to
  const under=a=>[a.home[0],a.home[1]-a.size*.5-.6,a.home[2]]
  plan.signs.forEach((s,sign)=>{const [nx,nz]=s.face,right=[nz,-nx],lift=s.rows.length
    s.rows.forEach((row,r)=>{const whole=JOINED.test(row),bits=whole?row.split(' ').filter(Boolean):[...row],W=span(row,s.size);let a=-W/2
      for(const ch of bits){const w=span(ch,s.size),m=a+w/2;a+=w+(whole?PITCH*s.size*.9:0);if(!ch.trim())continue
        const home=[s.at[0]+right[0]*m,s.at[1]+(lift-1-r)*s.size*1.02+s.size*.5,s.at[2]+right[1]*m]
        all.push({ch,sign,home,p:[...home],face:[nx,nz],size:s.size,wide:w,along:m,cell:s.holds?hold(s.holds,home):near(home[0],home[1]-s.size*.5-.6,home[2]),own:-1,state:0,q:[0,0],v:[0,0,0],w:[0,0],t:0,from:null})}})})
  const floor_=(g,x,y,z)=>{const a=round(x/2+X/2-.5),c=round(z/2+Z/2-.5);if(a<0||c<0||a>=X||c>=Z)return -.3;for(let v=min(Y-1,floor(y/2));v>=0;v--)if(g.cells[a+X*(c+Z*v)])return v*2+2;return -.3}
  const step=(g,seconds)=>{const s=seconds>0?min(.05,seconds):0;if(!s)return;due-=s;const look=due<=0;if(look)due=.1;if(!look&&!away)return
    let moved=false,n=0
    for(let i=0;i<all.length;i++){const a=all[i]
      if(look){if(a.own<0)a.own=a.cell;else if(a.cell!==a.own&&solid(g,a.own))a.cell=a.own;if(a.state===2&&(a.t+=.1)>REST&&!plan.signs[a.sign].holds){a.t=0;const c=near(...under(a),REACH*REACH);if(c>=0)a.cell=c}const there=solid(g,a.cell);if(!there&&a.state===0){const r=mix(i*7919+plan.seed),q=mix(i*104729+plan.seed+1),k=r*2*PI;a.state=1;a.t=0;a.v=[cos(k)*(2+3*q)+a.face[0]*2,3+4*q,sin(k)*(2+3*q)+a.face[1]*2];a.w=[(r-.5)*7,(q-.5)*9]}
        else if(there&&(a.state===2||a.state===1)){a.state=3;a.t=0;a.from=[...a.p,...a.q]}else if(!there&&a.state===3){a.state=1;a.v=[0,0,0]}}
      if(a.state===1){a.v[1]-=16*s;const f=a.size*.12;for(let k=0;k<3;k++)a.p[k]+=a.v[k]*s;a.q[0]+=a.w[0]*s;a.q[1]+=a.w[1]*s;const h=floor_(g,a.p[0],a.p[1]+.8,a.p[2])+f;if(a.p[1]<=h&&a.v[1]<=0){a.p[1]=min(h,a.home[1]);if(a.v[1]<-5){a.v=[a.v[0]*.5,-a.v[1]*.28,a.v[2]*.5];a.w=[a.w[0]*.5,a.w[1]*.5]}else{a.state=2;a.t=0;a.v=[0,0,0];a.q=[-PI/2,a.q[1]%(2*PI)]}}moved=true}
      else if(a.state===3){a.t+=s;const k=min(1,a.t/BACK),e=k*k*(3-2*k),up=sin(k*PI)*2.5;for(let j=0;j<3;j++)a.p[j]=a.from[j]+(a.home[j]-a.from[j])*e+(j===1?up:0);a.q=[a.from[3]*(1-e),a.from[4]*(1-e)];if(k>=1){a.state=0;a.p=[...a.home];a.q=[0,0];a.from=null;a.t=0;a.v=[0,0,0];a.w=[0,0]}moved=true}
      if(a.state)n++}
    if(moved||n!==away)version++;away=n}
  return {all,get n(){return all.length},get away(){return away},get version(){return version},signs:plan.signs,step,
    // The words of a thing come out towards whoever walks up to it. to: [x, z] of that one.
    turn(sign,to){const s=plan.signs[sign],h=s.heart;if(!h)return;const d=[to[0]-h[0],to[1]-h[2]],l=hypot(...d);if(l<.5)return;const n=[d[0]/l,d[1]/l],r=[n[1],-n[0]];const o=outOf(s,...n);s.face=n;s.at=[h[0]+n[0]*o,s.at[1],h[2]+n[1]*o]
      for(const a of all)if(a.sign===sign&&!a.state){a.face=[...n];a.home=[s.at[0]+r[0]*a.along,a.home[1],s.at[2]+r[1]*a.along];a.p=[...a.home]}version++}}
}
