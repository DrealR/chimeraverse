// Turns faces into what the card draws. The same hand dresses a whole wall and a torn one, so the two always meet.
// One point is 32 bytes:
//   0 place, 3 floats, metres      12 facing, 3 signed bytes      15 how open to the sky
//   16 colour                      19 what it is (KIN)            20 windows lit, rose floors, a wall with ends, a number of its own
//   24 address on its wall in centimetres: how far along, how long the wall is, how far up, how tall it is
import {CORNER,DIRS,TUBE} from './law.mjs'
import {KIN,ALONG,kinOf,nearest} from './plan.mjs'
import {knotAt} from './tear.mjs'
export const STRIDE=32
const {floor,abs,min,max,sqrt,hypot}=Math
const ROUND=(()=>{const o=[],n=26;for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,r=sqrt(1-y*y),a=i*2.399963;o.push([Math.cos(a)*r,y,Math.sin(a)*r])}return o})()
export const noise=(a,b,c)=>{let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+0x7f4a7c15,0xc2b2ae35)^Math.imul(c+0x165667b1,0x27d4eb2f);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);h^=h>>>15;return (h>>>0)/4294967296}
// Small things turned on a lathe: [how wide, how high] in cells, from the foot up. A third number is the kind of the ring that starts there.
const TURNED={
  cask:[[0,0],[.30,0],[.345,.14],[.352,.15,4],[.368,.24],[.36,.24,10],[.385,.42],[.36,.60],[.368,.60,4],[.352,.69],[.345,.69,10],[.30,.84],[.27,.84],[.265,.80],[0,.80]],
  bollard:[[0,0],[.36,0],[.34,.08],[.25,.14],[.22,.48],[.33,.56],[.35,.66],[.30,.76],[.16,.82],[0,.83]],
  post:[[0,0],[.33,0],[.33,.09],[.22,.14],[.12,.26],[.10,.36],[.17,.40],[.17,.44],[.12,.47],[.24,.56],[.29,.68],[.24,.80],[.12,.88],[.05,.94],[0,1]]
}
// A bell, from the lip to the crown: [how wide, how high] in cells. The outside, the inside, and where the plate begins at 1.
const TURN24=Array.from({length:25},(_,i)=>[Math.cos((i%24+.5)*Math.PI/12),Math.sin((i%24+.5)*Math.PI/12)]) // one table, so that two slices meet on the very same numbers
const EIGHT=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]
const BELL={0:[[1.30,0],[1.45,0],[1.47,.07],[1.41,.15],[1.36,.22],[1.375,.25],[1.355,.31],[1.31,.33],[1.20,.48],[1.08,.76],[1.01,1],[.88,1],[.94,.74],[1.06,.44],[1.20,.18]],1:[[.88,1],[1.01,1],[.97,1.18],[1.0,1.21],[.985,1.28],[.95,1.30],[.90,1.5],[.80,1.70],[.62,1.86],[.40,1.93],[.40,1.80],[.58,1.73],[.72,1.58],[.80,1.40]],
  crown:[[0,1.80],[.40,1.80],[.40,1.93],[.20,1.97],[.17,2],[0,2]],clapper:[[0,-.16],[.12,-.13],[.19,-.02],[.19,.08],[.10,.19],[.055,.26],[.055,1.8],[0,1.8]],hang:[[0,0],[.16,0],[.16,.07],[.085,.12],[.085,.88],[.16,.93],[.16,1],[0,1]]}
const tables=new WeakMap()
export const colours=look=>{let t=tables.get(look);if(t)return t;const c=i=>look[i].slice(0,3),mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),grey=[.36,.345,.33]
  t={glass:c(1),paper:c(3),stone:c(6),sand:c(14),metal:mix(c(13),c(5),.35),roof:c(10),lantern:c(19),pier:mix(c(30),c(6),.55),4:c(4),12:c(12),20:c(20),beacon:c(29),grey,wood:mix(c(2),c(10),.12),plaster:[.52,.47,.41]};tables.set(look,t);return t}

export function makeDress(M,look){
  const {g,X,Y,Z,S,ny,cur}=M,{F,V,face,fcell,fdir,p,N,first,fan}=g,C=colours(look),sharp=.80,fine=.010
  const open=new Float32Array(V).fill(-1)
  const sky=(px,py,pz,x,y,z)=>{ // how much of the sky and the street a point sees, from the cells around it
    let hit=0,all=0;px+=x*.55;py+=y*.55;pz+=z*.55
    for(const d of ROUND){const c=d[0]*x+d[1]*y+d[2]*z;if(c<=.15)continue;all+=c;let w=1;for(const r of [1,2.1,3.7]){const a=floor(px+d[0]*r),b=floor(py+d[1]*r),e=floor(pz+d[2]*r);if(b<0||a>=0&&e>=0&&a<X&&e<Z&&b<Y&&cur[a+X*e+ny*b]){w=r<1.5?0:r<3?.35:.65;break}}hit+=c*w}return all?hit/all:1}
  const skyOf=v=>{if(open[v]>=0)return open[v];let x=0,y=0,z=0;for(let e=first[v];e<first[v+1];e++){const f=fan[e]*3;x+=N[f];y+=N[f+1];z+=N[f+2]}const l=1/(hypot(x,y,z)||1);return open[v]=sky(p[v*3],p[v*3+1],p[v*3+2],x*l,y*l,z*l)}
  const cn=new Float32Array(F*12),done=new Uint8Array(F)
  const corners=f=>{if(done[f])return;done[f]=1;const o=f*3,a=N[o],b=N[o+1],c=N[o+2],t=M.turn[f];for(let k=0;k<4;k++){const v=face[f*4+k],q=f*12+k*3;if(t&&M.set[v]){const m=M.skirt[f]*(M.cls[v]===2?-1:1),x=M.way[v*3],y=M.way[v*3+1]+m,z=M.way[v*3+2],l=1/hypot(x,y,z);cn[q]=x*l;cn[q+1]=y*l;cn[q+2]=z*l;continue}
    let x=0,y=0,z=0;for(let e=first[v];e<first[v+1];e++){const h=fan[e]*3;if(a*N[h]+b*N[h+1]+c*N[h+2]<sharp)continue;x+=N[h];y+=N[h+1];z+=N[h+2]}const l=1/(hypot(x,y,z)||1);cn[q]=x*l;cn[q+1]=y*l;cn[q+2]=z*l}}
  // The middle of an edge, on the curve that both its ends ask for. Both squares beside it get the same answer, to the last bit, so nothing gapes.
  const O=[0,0,0];let bent=0
  const middle=(v,w)=>{if(v>w){const t=v;v=w;w=t}const a=v*3,b=w*3,dx=p[b]-p[a],dy=p[b+1]-p[a+1],dz=p[b+2]-p[a+2];let x=0,y=0,z=0,n=0
    for(let e=first[v];e<first[v+1];e++){const h=fan[e];if(M.turn[h]===255)continue;let i=-1,j=-1;for(let q=0;q<4;q++){const u=face[h*4+q];if(u===v)i=q;else if(u===w)j=q}if(i<0||j<0||(i-j&3)===2)continue;corners(h);const A=h*12+i*3,B=h*12+j*3,s=dx*cn[A]+dy*cn[A+1]+dz*cn[A+2],t=dx*cn[B]+dy*cn[B+1]+dz*cn[B+2];x+=t*cn[B]-s*cn[A];y+=t*cn[B+1]-s*cn[A+1];z+=t*cn[B+2]-s*cn[A+2];n++}
    n=.125/(n||1);x*=n;y*=n;z*=n;bent=hypot(x,y,z);const m=.18/(bent||1);if(m<1){x*=m;y*=m;z*=m}O[0]=(p[a]+p[b])/2+x;O[1]=(p[a+1]+p[b+1])/2+(p[a+1]===0&&p[b+1]===0?0:y);O[2]=(p[a+2]+p[b+2])/2+z;return bent>fine}

  // No drawn point may be further than half a metre from the real wall, the ones between the corners included. The finished wall is held to the
  // finished city and a torn edge to what stands now.
  const lim=TUBE/S*.996,foot=[0,0,0],whole=[i=>M.body[i]!==0,i=>M.body[i]===0],now=[i=>cur[i]!==0,i=>cur[i]===0]
  const hold=(P,o,[solid,air])=>{const d=nearest(M,P[o],P[o+1],P[o+2],solid,air,foot);if(d>lim&&d<9){const k=lim/d;for(let j=0;j<3;j++)P[o+j]=foot[j]+(P[o+j]-foot[j])*k}return P}
  // The points an edge needs between its ends, told from the edge alone: [part of the way, x, y, z, along]. On a turning wall they lie on
  // the true curve of its corner.
  const lie=[],G=[]
  const edgeOf=(v,w)=>{edge_(v,w);for(const e of lie)hold(e,1,whole);return lie}
  const edge_=(v,w)=>{lie.length=0;if(v===w)return lie;const t=M.of[v],y=g.home[v*3+1];if(t&&t===M.of[w]&&M.cls[v]===M.cls[w]){if(y!==g.home[w*3+1]||!M.bend[v]&&!M.bend[w]&&(M.along[v]*4/M.towers[t-1].round|0)===(M.along[w]*4/M.towers[t-1].round|0))return lie
      const flip=v>w;if(flip){const s=v;v=w;w=s}const T=M.towers[t-1];let a=M.along[v]/T.round,b=M.along[w]/T.round;if(b-a>.5)b--;else if(a-b>.5)b++;const n=max(2,min(5,Math.ceil(abs(b-a)*T.round/.55)))
      for(let i=1;i<n;i++){const q=i/n;let f=a+(b-a)*q;f-=floor(f);const k=min(3,floor(f*4));M.lay(T,y,0,0,M.cls[v]===2,G,[k,(f*4-k-.5)*2],M.foot[v]&&M.foot[w]);lie.push([q,G[0]+M.rest[v*3]*(1-q)+M.rest[w*3]*q,p[v*3+1]*(1-q)+p[w*3+1]*q,G[1]+M.rest[v*3+2]*(1-q)+M.rest[w*3+2]*q,(a+(b-a)*q)*T.round])}
      if(flip){lie.reverse();for(const e of lie)e[0]=1-e[0]}return lie}
    if(middle(v,w))lie.push([.5,O[0],O[1],O[2],-1]);return lie}
  // Some walls have a rule of their own for the address: a slanted crown is one sheet, and the walls under it are measured down from its edge.
  const rule=(r,x,y,z)=>(r[0]*x+r[1]*y+r[2]*z+r[3])*S,up=(L,x,y,z)=>{let v=-1e9;for(const r of L.v)v=max(v,rule(r,x,y,z));return v+(L.from??0)}
  const onWall=(t,x,y,z,inn,near)=>{const T=M.towers[t-1];M.lay(T,y,x,z,inn,G);let u=G[6]*T.round;if(u-near>T.round/2)u-=T.round;else if(near-u>T.round/2)u+=T.round;return u}

  // list: numbers of faces, or [cell, side] for a face that was not there before. part: tell where each face's corners start and end
  return function dress(list,{part=null,knobs=[],rods=[]}={}){
    let room=max(256,list.length*3),out=new ArrayBuffer(room*STRIDE),f32=new Float32Array(out),i8=new Int8Array(out),u8=new Uint8Array(out),u16=new Uint16Array(out),i32=new Int32Array(out),n=0,index=new Uint32Array(list.length*18+256),q=0
    const head=new Map(),rgb=[0,0,0],T={kin:0,lit:0,rose:0,ends:0,own:0}
    const put=(key,x,y,z,nx,ny_,nz,sees,u,W,v,H)=>{
      if(n>=room){room*=2;const B=new ArrayBuffer(room*STRIDE);new Uint8Array(B).set(u8);out=B;f32=new Float32Array(B);i8=new Int8Array(B);u8=new Uint8Array(B);u16=new Uint16Array(B);i32=new Int32Array(B)}
      const w=n*8,b=n*STRIDE,s=n*16;i8[b+12]=nx*127;i8[b+13]=ny_*127;i8[b+14]=nz*127;u8[b+15]=sees*255;u8[b+16]=min(255,sqrt(rgb[0])*255);u8[b+17]=min(255,sqrt(rgb[1])*255);u8[b+18]=min(255,sqrt(rgb[2])*255);u8[b+19]=T.kin;u8[b+20]=T.lit*255;u8[b+21]=T.rose*255;u8[b+22]=T.ends*255;u8[b+23]=T.own
      const cm=(v)=>v<0?0:v>655?65535:Math.round(v*100);u16[s+12]=cm(u);u16[s+13]=cm(W);u16[s+14]=cm(v);u16[s+15]=cm(H);f32[w]=x*S;f32[w+1]=y*S;f32[w+2]=z*S
      if(key!==null){const h=head.get(key);if(h!==undefined)for(const i of h)if(i32[i*8+3]===i32[w+3]&&i32[i*8+4]===i32[w+4]&&i32[i*8+5]===i32[w+5]&&i32[i*8+6]===i32[w+6]&&i32[i*8+7]===i32[w+7])return i;if(h)h.push(n);else head.set(key,[n])}return n++}
    const tri=(a,b,c)=>{if(q+3>index.length){const a=new Uint32Array(index.length*2);a.set(index);index=a}index[q++]=a;index[q++]=b;index[q++]=c}
    const mark=[0,0,0,0],ring=[],px=[0,0,0,0],py=[0,0,0,0],pz=[0,0,0,0],see=[0,0,0,0],uu=[0,0,0,0],vv=[0,0,0,0],kn=[null,null,null,null],vt=[0,0,0,0],cq=[0,1,2,3] // vt: the point at each corner, cq: which corner of the square that is
    // a point beside a torn corner is worked out once and remembered with that corner, so both its sides get the same answer whenever they ask
    const kept=(K,other,j,make)=>{const m=K.near??=new Map();let l=m.get(other);if(!l)m.set(other,l=[]);return l[j]??=hold(make(),0,now)}
    // the ragged line between two torn points: the same whichever side asks
    const rough=(A,B,i)=>{const o=A.key<B.key?1:0,L=o?A:B,R=o?B:A,j=o?i:4-i,t=j/4,ex=R.x-L.x,ey=R.y-L.y,ez=R.z-L.z,h=noise(L.key,R.key,j)-.5,k=noise(R.key,L.key,j+9)-.5;let x=0,y=0,z=0
      if(L.w&&R.w&&L.w[0]*R.w[0]+L.w[1]*R.w[1]+L.w[2]*R.w[2]>.6){const w=L.w;x=ey*w[2]-ez*w[1];y=ez*w[0]-ex*w[2];z=ex*w[1]-ey*w[0];const l=1/(hypot(x,y,z)||1);x*=l*h*.30;y*=l*h*.30;z*=l*h*.30}else{x=h*.14;y=k*.14;z=(noise(L.key,j,R.key)-.5)*.14}
      const wet=L.hy===0&&R.hy===0 // an edge that stands in the water stays on the water
      const P=kept(L,R,j,()=>[L.x+ex*t+x+ex*k*.12,wet?0:L.y+ey*t+y+ey*k*.12,L.z+ez*t+z+ez*k*.12]);if(wet)P[1]=0;return P}
    for(let e=0;e<list.length;e++){
      const it=list[e],cut=typeof it!=='number',f=cut?-1:it,i=cut?it[0]:fcell[f],d=cut?it[1]:fdir[f],start=q,x=i%X,z=floor(i/X)%Z,y=floor(i/ny),house=M.homes[M.house[i]],W_=DIRS[d]
      let turn=cut?0:M.turn[f];const inn=!cut&&M.room[f]===1,sheet=cut||!M.sheets.size?undefined:M.sheets.get(f),slope=sheet?.slope===true,wall=d!==2&&d!==3||turn===255
      if(cut){const k=M.kinds(i);T.kin=KIN.cut;const c=k===2||k===5?C.wood:k===3?C.sand:C.grey,s=.85+.3*noise(i,d,3);for(let j=0;j<3;j++)rgb[j]=c[j]*s;T.lit=k===2||k===5?1:0;T.rose=0;T.ends=0;T.own=M.house[i]&255}
      else{const k=M.kin[f],id=M.body[i];T.kin=inn?KIN.room:k;T.own=M.house[i]&255;T.lit=house?house.lit:.4;T.rose=k===7?M.loose[i%ny]:k===2||k===3||k===4&&wall?M.bare[f]:house&&k===1?house.rose:0;T.ends=turn||k===KIN.strip?0:1;if(slope){T.rose=(sheet.rim+.5)/255;T.ends=(sheet.sill+.5)/255}
        const c=inn?C.plaster:k===1||k===KIN.slope?C.glass:k===2?C.paper:k===3?C.stone:k===4||k===12?C.metal:k===5?C.roof:k===7?C.pier:k===8||k===KIN.strip?C[M.metal[f]||id]:C.beacon;for(let j=0;j<3;j++)rgb[j]=k===3&&!inn&&house?c[j]+(C.sand[j]-c[j])*house.sand:c[j]}
      // where its four corners are
      let torn=false,U=0,H=0,tw=0;if(!cut)corners(f)
      let c4=4;for(let k=0;k<4;k++){cq[k]=k;vt[k]=cut?0:face[f*4+k]}
      // A ledge that meets the wall above and the wall below at one corner has a point for each. The one of the wall above comes first where the edge before it runs along that wall.
      const two=cut?undefined:M.twins.get(f);if(two){c4=0;for(let k=0;k<4;k++){const v=face[f*4+k],w=two[k],K=w<0?null:M.torn.get(v);if(w<0||K&&K.key>=0){cq[c4]=k;vt[c4++]=v;continue}const A=CORNER[2][k+3&3],B=CORNER[2][k],a=x+(A[0]+B[0])/2-.5,b=z+(A[2]+B[2])/2-.5,j=2*a-x+X*(2*b-z+Z*(y+1)),above=M.body[j]!==0;cq[c4]=k;vt[c4++]=above?w:v;cq[c4]=k;vt[c4++]=above?v:w}}
      for(let k=0;k<c4;k++){let K=cut?knotAt(M,i,d,k):M.torn.get(vt[k])??null;if(K&&!cut&&K.key>=0)K=knotAt(M,i,d,cq[k])??K;kn[k]=K;if(K){torn=true;px[k]=K.x;py[k]=K.y;pz[k]=K.z;see[k]=K.sky??=sky(K.x,K.y,K.z,K.w?.6*K.w[0]:0,.5,K.w?.6*K.w[2]:0)}else{const v=vt[k];px[k]=p[v*3];py[k]=p[v*3+1];pz[k]=p[v*3+2];see[k]=skyOf(v)}}
      if(cut){for(let k=0;k<4;k++){uu[k]=kn[k].deep;vv[k]=0}U=2}
      else if(wall&&turn&&M.towers.length){const id=turn===255?M.turnOf(f):turn,t=M.towers[id-1];tw=id;U=t?t.round:2;H=t?t.n*S:2;let lo=1e9,hi=-1e9;for(let k=0;k<4;k++){const v=face[f*4+k];uu[k]=M.along[v];if(kn[k]&&t)uu[k]=onWall(id,px[k],py[k],pz[k],inn,uu[k]);lo=min(lo,uu[k]);hi=max(hi,uu[k]);vv[k]=(py[k]-(t?t.y0:y))*S}if(hi-lo>U/2)for(let k=0;k<4;k++)if(uu[k]<U/2)uu[k]+=U;for(let k=0;k<4;k++)if(lo<0&&hi-lo<=U/2)uu[k]+=U}
      else if(sheet){U=sheet.W;H=sheet.H;for(let k=0;k<c4;k++){uu[k]=rule(sheet.u,px[k],py[k],pz[k]);vv[k]=up(sheet,px[k],py[k],pz[k])}}
      else if(wall){const B=ALONG[d];U=M.aw[f]*S;H=M.ah[f]*S;for(let k=0;k<4;k++){uu[k]=(M.au[f]+(B[0]?B[0]>0?px[k]-x:x+1-px[k]:B[2]>0?pz[k]-z:z+1-pz[k]))*S;vv[k]=(M.av[f]+py[k]-y)*S}}
      else for(let k=0;k<4;k++){uu[k]=vv[k]=0}
      // walk round it, taking in the points its edges need
      ring.length=0;let mx=0,my=0,mz=0,any=c4!==4,nx=0,ny_=0,nz=0,ms=0,mu=0,mv=0
      for(let k=0;k<c4;k++){const j=(k+1)%c4,A=kn[k],B=kn[j];let a=W_[0],b=W_[1],c=W_[2],a2=a,b2=b,c2=c;if(!cut){const o=f*12+cq[k]*3,r=f*12+cq[j]*3;a=cn[o];b=cn[o+1];c=cn[o+2];a2=cn[r];b2=cn[r+1];c2=cn[r+2]}
        mx+=px[k]/c4;my+=py[k]/c4;mz+=pz[k]/c4;nx+=a;ny_+=b;nz+=c;ms+=see[k]/c4;mu+=uu[k]/c4;mv+=vv[k]/c4
        mark[k]=ring.length;ring.push(put(A?'k'+A.key:vt[k],px[k],py[k],pz[k],a,b,c,see[k],uu[k],U,vv[k],H))
        if(A&&B){any=true;for(let r=1;r<4;r++){const P=rough(A,B,r),t=r/4,lu=uu[k]+(uu[j]-uu[k])*t;ring.push(put(null,P[0],P[1],P[2],a+(a2-a)*t,b+(b2-b)*t,c+(c2-c)*t,see[k]+(see[j]-see[k])*t,sheet?rule(sheet.u,P[0],P[1],P[2]):tw?onWall(tw,P[0],P[1],P[2],inn,lu):at(uu,k,j,t,P,px,py,pz),U,sheet?up(sheet,P[0],P[1],P[2]):vv[k]+(vv[j]-vv[k])*t+(P[1]-(py[k]+(py[j]-py[k])*t))*S*(cut?0:1),H))}}
        else if(!cut){const v=vt[k],w=vt[j],l=edgeOf(v,w),K=A??B;for(let e_=0;e_<l.length;e_++){const e=l[e_];any=true;const q=e[0];let X_=e[1],Y_=e[2],Z_=e[3],lu=uu[k]+(uu[j]-uu[k])*q;if(K){const s=(A?v:w)*3,m=A?1-q:q;X_+=(K.x-p[s])*m;Y_+=(K.y-p[s+1])*m;Z_+=(K.z-p[s+2])*m;const P=kept(K,A?w:v,v<w?e_:l.length-1-e_,()=>[X_,Y_,Z_]);X_=P[0];Y_=P[1];Z_=P[2];if(tw)lu=onWall(tw,X_,Y_,Z_,inn,lu)}
          const x_=a+(a2-a)*q,y_=b+(b2-b)*q,z_=c+(c2-c)*q,s=1/(hypot(x_,y_,z_)||1);if(e[4]<0){mx+=(X_-(px[k]+px[j])/2)/2;my+=(Y_-(py[k]+py[j])/2)/2;mz+=(Z_-(pz[k]+pz[j])/2)/2}
          ring.push(put(torn?null:(v<w?v*262144+w:w*262144+v)*8+(v<w?e_:l.length-1-e_)+1e9,X_,Y_,Z_,x_*s,y_*s,z_*s,see[k]+(see[j]-see[k])*q,sheet?rule(sheet.u,X_,Y_,Z_):lu,U,sheet?up(sheet,X_,Y_,Z_):vv[k]+(vv[j]-vv[k])*q,H))}}}
      if(any&&tw&&!torn&&turn!==255){ // a strip from its foot to its head
        const h0=g.home[face[f*4]*3+1]===g.home[face[f*4+1]*3+1]?0:1,m=ring.length,A=[],B=[];for(let i=mark[h0];;i=(i+1)%m){A.push(ring[i]);if(i===mark[h0+1&3])break}for(let i=mark[h0+2&3];;i=(i+1)%m){B.push(ring[i]);if(i===mark[h0+3&3])break}B.reverse()
        let i=0,j=0;while(i<A.length-1||j<B.length-1){if(j===B.length-1||i<A.length-1&&(i+1)/(A.length-1)<=(j+1)/(B.length-1)){tri(A[i],A[i+1],B[j]);i++}else{tri(A[i],B[j+1],B[j]);j++}}}
      else if(!any){const s=(a,b)=>Math.pow((px[a]-px[b]),2)+Math.pow((py[a]-py[b]),2)+Math.pow((pz[a]-pz[b]),2);if(s(0,2)<=s(1,3)){tri(ring[0],ring[1],ring[2]);tri(ring[0],ring[2],ring[3])}else{tri(ring[1],ring[2],ring[3]);tri(ring[1],ring[3],ring[0])}}
      else{const l=1/(hypot(nx,ny_,nz)||1);if(cut){const h=noise(i,d,7);mx-=W_[0]*.12*h;my-=W_[1]*.12*h;mz-=W_[2]*.12*h}
        const m_=hold([mx,my,mz],0,cut||torn?now:whole);mx=m_[0];my=m_[1];mz=m_[2]
        if(tw)mu=onWall(tw,mx,my,mz,inn,mu);else if(sheet){mu=rule(sheet.u,mx,my,mz);mv=up(sheet,mx,my,mz)}const c=put(null,mx,my,mz,nx*l,ny_*l,nz*l,ms,mu,U,mv,H),m=ring.length;for(let k=0;k<m;k++){const a=ring[k],b=ring[(k+1)%m];if(a!==b)tri(c,a,b)}
        if(cut)bars(i,d,mx,my,mz,W_,ms)}
      if(part){part.start[e]=start;part.count[e]=q-start}
    }
    // the bent bars and splinters that stand out of a break
    function bars(i,d,cx,cy,cz,D,sees){const wood=T.lit>.5,k=wood?2:noise(i,d,1)<.72?2:1;const kin=T.kin,was=[...rgb],lit=T.lit;for(let b=0;b<k;b++){const r=s=>noise(i*7+b,d,s)-.5,h=noise(i,b,d+20);if(h<.25)continue
        const s1=D[1]?[1,0,0]:[D[2],0,-D[0]],s2=[D[1]*s1[2]-D[2]*s1[1],D[2]*s1[0]-D[0]*s1[2],D[0]*s1[1]-D[1]*s1[0]],o=r(4)*.7,u=r(5)*.7,l=(.16+.30*h)*(wood?.9:1),w=wood?.03:.013,P=[cx+s1[0]*o+s2[0]*u-D[0]*.05,cy+s1[1]*o+s2[1]*u-D[1]*.05,cz+s1[2]*o+s2[2]*u-D[2]*.05]
        T.kin=KIN.cut;T.lit=wood?1:0;T.rose=1;const c=wood?[.30,.17,.09]:[.16,.09,.055];for(let j=0;j<3;j++)rgb[j]=c[j];let from=null
        for(let s=0;s<3;s++){const t=s/2,sag=wood?0:-.10*t*t*(1+h),X_=P[0]+D[0]*l*t+(s1[0]*r(6)+s2[0]*r(7))*.25*t*t,Y_=P[1]+D[1]*l*t+(s1[1]*r(6)+s2[1]*r(7))*.25*t*t+sag,Z_=P[2]+D[2]*l*t+(s1[2]*r(6)+s2[2]*r(7))*.25*t*t,w_=wood?w*(1-t*.8):w,q4=[]
          for(let c=0;c<4;c++){const a=c===0?1:c===2?-1:0,b=c===1?1:c===3?-1:0,nx=s1[0]*a+s2[0]*b,ny_=s1[1]*a+s2[1]*b,nz=s1[2]*a+s2[2]*b;q4.push(put(null,X_+nx*w_,Y_+ny_*w_,Z_+nz*w_,nx,ny_,nz,sees,0,2,0,0))}
          if(from)for(let c=0;c<4;c++){const e=c+1&3;tri(from[c],from[e],q4[e]);tri(from[c],q4[e],q4[c])}from=q4}
        tri(from[0],from[1],from[2]);tri(from[0],from[2],from[3])}
      T.kin=kin;T.rose=0;T.lit=lit;for(let j=0;j<3;j++)rgb[j]=was[j]}
    // a thin straight bar of steel from one place to another, closed at both ends
    const stick=(A,B,w)=>{const d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],l=1/hypot(...d),D=d.map(v=>v*l),s=abs(D[1])>.9?[1,0,0]:[0,1,0],o=D[0]*s[0]+D[1]*s[1]+D[2]*s[2],e=s.map((v,k)=>v-D[k]*o),m=1/hypot(...e),U=e.map(v=>v*m),W=[D[1]*U[2]-D[2]*U[1],D[2]*U[0]-D[0]*U[2],D[0]*U[1]-D[1]*U[0]],k0=n
      for(const P of [A,B])for(let q=0;q<4;q++){const c=q===0?1:q===2?-1:0,g_=q===1?1:q===3?-1:0,N_=U.map((v,k)=>v*c+W[k]*g_);put(null,P[0]+N_[0]*w,P[1]+N_[1]*w,P[2]+N_[2]*w,...N_,.9,0,0,0,0)}
      for(let q=0;q<4;q++){const r=q+1&3;tri(k0+q,k0+r,k0+4+q);tri(k0+r,k0+4+r,k0+4+q)}tri(k0,k0+2,k0+1);tri(k0,k0+3,k0+2);tri(k0+4,k0+5,k0+6);tri(k0+4,k0+6,k0+7)}
    // One cell of a lattice mast. Bars run from leg to leg; each cell draws its half, and a shorter stump where the next leg is gone.
    const mast=(i,m)=>{const x=i%X-m.dx+.5,z=floor(i/X)%Z-m.dz+.5,y=floor(i/ny),live=j=>M.masts.has(j)&&!!M.grid.cells[j],odd=y&1,at=(P,Q,t)=>P.map((v,k)=>v+(Q[k]-v)*t),LEG=.075,BAR=.042;T.kin=KIN.metal;T.lit=T.rose=T.ends=T.own=0;for(let j=0;j<3;j++)rgb[j]=C.metal[j]
      if(m.part==='leg'){const o=i-m.dx-m.dz*X,{dx,dz}=m,h=m.last?.93:1,p=(out,side,v)=>[x+dx*out-dz*side,y+v,z+dz*out+dx*side],A=(t,v)=>p(1.29,.29*t,v) // two legs a cell, near its outer corners
        stick(A(1,0),A(1,h),.05);stick(A(-1,0),A(-1,h),.05);stick(A(-1,h),A(1,h),.032);stick(A(odd?1:-1,0),A(odd?-1:1,h),.032)
        for(const t of [1,-1]){const there=live(o-dz*t+dx*t*X),up=(t>0)===!!odd,to=(P,Q,e)=>stick(P,at(P,Q,there?1:.4+.4*noise(i,t+3,e)),.032);to(A(t,h),p(.66,.66*t,h),1);to(A(t,up?0:h),p(.66,.66*t,h/2),2) // the bars to the next pair meet halfway
          if(m.last&&live(o))stick(A(t,h),p(.40,.40*t,1.10),.04)}return}
      if(m.part==='core'){const arms=[1,-1,X,-X].filter(s=>live(i+s)).length;if(arms===4)return}
      const n_=m.n??1,k=m.k??0,w=v=>.40-.07*(k+v)/n_,p=(a,b,v)=>[x+a*w(v),y+v,z+b*w(v)],low=m.part==='spike'&&!k?.05:0,Q=[[1,1],[-1,1],[-1,-1],[1,-1]]
      for(let q=0;q<4;q++){const [a,b]=Q[q],[c,d]=Q[q+1&3];stick(p(a,b,low),p(a,b,1),.055);stick(p(a,b,1),p(c,d,1),.032);if(low)stick(p(a,b,low),p(c,d,low),.045);if((q+y)&1)stick(p(a,b,low),p(c,d,1),.032);else stick(p(a,b,1),p(c,d,low),.032)}}
    // masts and lattices
    for(const i of rods){const lattice=M.masts?.get(i);if(lattice){mast(i,lattice);continue}const id=M.was[i],x=i%X+.5,z=floor(i/X)%Z+.5,y=floor(i/ny)+.5,steel=id===5,wood=id===2,now=M.grid.cells,has=s=>now[i+s]&&(M.isRod.has(i+s)),R=steel?.26:.25;const k9=kinOf[id];T.kin=steel?KIN.metal:k9===8?KIN.dome:k9===3?KIN.pier:KIN.roof;T.lit=0;T.rose=0;T.ends=0;T.own=0;const c=steel?C.metal:wood?C.wood:C[id]??(k9===3?C.stone:C.roof);for(let j=0;j<3;j++)rgb[j]=c[j]
      const pole=(a,b,w,D,ends)=>{const s=D[1]?[1,0,0]:[0,1,0],t=[D[1]*s[2]-D[2]*s[1],D[2]*s[0]-D[0]*s[2],D[0]*s[1]-D[1]*s[0]],n8=8,k0=n;for(let e=0;e<2;e++)for(let q=0;q<=n8;q++){const g_=q/n8*2*Math.PI,cs=Math.cos(g_),sn=Math.sin(g_),nx=s[0]*cs+t[0]*sn,ny_=s[1]*cs+t[1]*sn,nz=s[2]*cs+t[2]*sn,o=e?b:a;put(null,x+D[0]*o+nx*w,y+D[1]*o+ny_*w,z+D[2]*o+nz*w,nx,ny_,nz,.85,0,0,0,0)}
        for(let q=0;q<n8;q++){const A=k0+q,B=A+n8+1;tri(A,A+1,B);tri(A+1,B+1,B)}
        for(const e of ends){const k1=n,o=e?b:a,sg=e?1:-1;for(let q=0;q<n8;q++){const g_=q/n8*2*Math.PI,cs=Math.cos(g_),sn=Math.sin(g_);put(null,x+D[0]*o+(s[0]*cs+t[0]*sn)*w,y+D[1]*o+(s[1]*cs+t[1]*sn)*w,z+D[2]*o+(s[2]*cs+t[2]*sn)*w,D[0]*sg,D[1]*sg,D[2]*sg,.85,0,0,0,0)}for(let q=1;q<n8-1;q++)e?tri(k1,k1+q,k1+q+1):tri(k1,k1+q+1,k1+q)}}
      const up=has(ny)||now[i+ny],dn=now[i-ny],post=has(ny)||has(-ny)||!!dn;if(post)pole(dn?-.5:-R,up?.5:R,R,[0,1,0],[...(dn?[]:[0]),...(up?[]:[1])]);if(wood)pole(.30,.42,R*1.55,[0,1,0],[0,1]);else if(!steel&&!has(-ny))pole(-.5,-.36,R*1.5,[0,1,0],[1])
      if(steel)for(const [s,D] of [[1,[1,0,0]],[-1,[-1,0,0]],[X,[0,0,1]],[-X,[0,0,-1]]])if(M.isRod.has(i+s)&&M.was[i+s]===5)pole(post?.1:0,.5,.25,D,now[i+s]?[]:[1])}
    // lamps and knobs: a small round thing in the middle of its cell
    // One slice of a bell. A side is only there once the slice beyond it is gone, so nothing hidden shines through and what a hit leaves still has a thickness.
    const slice=(x,y,z,L,from=0,m=12,met=()=>false,seed=0)=>{const round=m===12,to=from+m,a=L.length,edge=(k,g)=>{const [r0,h0]=L[k],[r1,h1]=L[(k+1)%a],l=1/(hypot(r1-r0,h1-h0)||1),nr=(h1-h0)*l,nh=(r0-r1)*l;return [g[0]*nr,nh,g[1]*nr]},P=(k,s)=>{k%=a;let [r,h]=L[k],[c,e]=g(s);if(!round&&!(h===1&&met(0))){const bare=s===0&&!met(-1)||s===m&&!met(1);if(bare){const t=(noise(seed,k,s)-.5)*.30,p=Math.cos(t),q=Math.sin(t);[c,e]=[c*p-e*q,e*p+c*q]}if(h===1&&(bare||s>0&&s<m))h+=(noise(seed,k,s+9)-.5)*.36}return [x+c*r,y+h,z+e*r]},g=s=>TURN24[(round?s*2:from+s+24)%24]
      for(let k=0;k<a;k++){if(!L[k][0]&&!L[(k+1)%a][0]||L[k][1]===1&&L[(k+1)%a][1]===1&&met(0))continue;const k0=n;for(let s=0;s<=m;s++)for(let e=0;e<2;e++)put(null,...P(k+e,s),...edge(k,g(s)),.9,0,0,0,0);for(let s=0;s<m;s++){const A=k0+s*2;tri(A,A+1,A+2);tri(A+2,A+1,A+3)}}
      if(!round)for(const [q_,sg] of [[from,1],[to,-1]]){if(met(-sg))continue;const q=TURN24[(q_+24)%24],k0=n,N=[q[1]*sg,0,-q[0]*sg];for(let k=0;k<a;k++)put(null,...P(k,sg>0?0:m),...N,.9,0,0,0,0);let i=0,j=a-1;while(i+1<j)if(L[i+1][1]<=L[j-1][1]){tri3(k0+i,k0+i+1,k0+j,sg);i++}else{tri3(k0+i,k0+j-1,k0+j,sg);j--}}}
    const tri3=(a,b,c,s)=>s>0?tri(a,c,b):tri(a,b,c)
    const NU=12,NV=8;for(const i of knobs){const id=M.was[i],bell=M.bells?.get(i);if(bell){const {dx,dz,level}=bell,o=i-dx-dz*X-level*ny,live=j=>M.bells.has(j)&&!!M.grid.cells[j],x=i%X-dx+.5,z=floor(i/X)%Z-dz+.5,y=floor(i/ny);T.kin=KIN.metal;T.lit=0;T.rose=1;T.ends=0;T.own=0;for(let j=0;j<3;j++)rgb[j]=C[20][j]
        if(level>1)slice(x,y,z,BELL.hang);else if(dx||dz){const e=Math.round(Math.atan2(dz,dx)/Math.PI*4)+8;slice(x,y-level,z,BELL[level],e*3-26,3,s=>{const [a,b]=s?EIGHT[(e+s)%8]:[dx,dz];return live(o+a+b*X+(s?level:1-level)*ny)},i)}else{slice(x,y-1,z,BELL.crown);slice(x,y-1,z,BELL.clapper)}continue}
      const x=i%X+.5,z=floor(i/X)%Z+.5,y=floor(i/ny)+.5,shape=id===19||id===29||id===10&&y>2&&!M.was[i-ny]?null:y<2?(id===2||id===10?'cask':'bollard'):y<4&&(id===10||M.body[i-ny]===0)&&M.was[i-ny]?'cask':y<4?'post':null
      if(shape){const L=TURNED[shape],turn=noise(i,2,5)*6.28,k0=kinOf[id]===8?KIN.dome:shape==='cask'?KIN.cut:KIN.metal,c=shape==='cask'?C.wood:C[id]??(kinOf[id]===3?C.stone:C.metal);T.lit=shape==='cask'?1:0;T.rose=0;T.ends=0;T.own=noise(i,1,1)*255;T.kin=k0
        const way=L.slice(1).map((b,k)=>{const a=L[k],l=1/hypot(b[1]-a[1],b[0]-a[0]);return [(b[1]-a[1])*l,(a[0]-b[0])*l]}),mix=(a,b)=>{if(!b||a[0]*b[0]+a[1]*b[1]<.6)return a;const x=a[0]+b[0],y=a[1]+b[1],l=1/hypot(x,y);return [x*l,y*l]}
        for(let k=0;k<L.length-1;k++){if(L[k][2])T.kin=L[k][2];const steel=T.kin===KIN.metal;for(let j=0;j<3;j++)rgb[j]=steel?C.metal[j]:c[j];const s=n;for(let e=0;e<2;e++){const m=mix(way[k],way[k+(e?1:-1)]),[r,h]=L[k+e];for(let a=0;a<=NU;a++){const g_=a/NU*2*Math.PI+turn,cs=Math.cos(g_),sn=Math.sin(g_);put(null,x+cs*r,y-.5+h,z+sn*r,cs*m[0],m[1],sn*m[0],.45+.45*h,0,0,0,0)}}for(let a=0;a<NU;a++){const A=s+a,B=A+NU+1;tri(A,B,A+1);tri(A+1,B,B+1)}}
        continue}
      const lamp=id===19||id===10&&y<4,R=lamp?.36:id===29?.44:.27,H=lamp?.44:R,up=lamp?(cur[i+ny]?.05:-.04):cur[i-ny]?-.5+R+.06:0,k0=n;T.kin=lamp?KIN.lantern:id===29?KIN.beacon:KIN.roof;T.lit=1;T.rose=0;T.ends=0;T.own=noise(i,1,1)*255;const c=lamp?C.lantern:id===29?C.beacon:C.roof;for(let j=0;j<3;j++)rgb[j]=c[j]
      for(let b=0;b<=NV;b++)for(let a=0;a<=NU;a++){const t=b/NV*Math.PI,s=a/NU*2*Math.PI,r=Math.pow(Math.sin(t),(lamp?.7:1)),nx=Math.cos(s)*Math.sin(t),ny_=-Math.cos(t),nz=Math.sin(s)*Math.sin(t);put(null,x+Math.cos(s)*r*R,y+up-Math.cos(t)*H,z+Math.sin(s)*r*R,nx,ny_,nz,.8,a/NU*2.4,2.4,b/NV*1.8,1.8)}
      for(let b=0;b<NV;b++)for(let a=0;a<NU;a++){const A=k0+b*(NU+1)+a,B=A+NU+1;tri(A,B,A+1);tri(A+1,B,B+1)}}
    return {data:new Uint8Array(out,0,n*STRIDE),index:index.subarray(0,q),squares:list.length,points:n}
    function at(uu,k,j,t,P,px,py,pz){const u=uu[k]+(uu[j]-uu[k])*t,ex=px[j]-px[k],ey=py[j]-py[k],ez=pz[j]-pz[k];const h=hypot(ex,ez);if(h<.05)return u;const s=((P[0]-px[k])*ex+(P[2]-pz[k])*ez)/(h*h);return uu[k]+(uu[j]-uu[k])*s}
  }
}
