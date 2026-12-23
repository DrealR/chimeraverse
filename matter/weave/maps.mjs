// What the picture's light needs to know about the blocks, kept up to date as they break.
//
//  near    one 32-bit word for each block: bits 0-5 its id, bits 6-31 which of its 26 neighbours are solid
//  state   0 never a block, 1 a block that stands where it was built, 2 one that is gone, 3 one that no plan explains
//  lots    three rows of four numbers for each building plan (see plan.mjs), and in the last column how high the blocks go in the strip past the last lots
//  glow    a 4 m picture of the light that leaves every surface, and how full that place is
import {X,Y,Z} from '../../fight/city.mjs'
import {whole} from '../little.mjs'
import {growPlan,lotOf,onQuay,LOTS,PITCH,EDGE,KINDS} from './plan.mjs'
const {floor,max,min,abs}=Math
export const N=X*Y*Z,GX=X/2,GY=Y/2,GZ=Z/2
export const bitOf=(dx,dy,dz)=>{const k=(dx+1)+3*((dz+1)+3*(dy+1));return 6+(k>13?k-1:k)}
const around=[];for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(dx||dy||dz)around.push([dx,dy,dz,1<<bitOf(-dx,-dy,-dz)])
const reach=p=>p.kind===KINDS.timber?p.w+2:p.w+1

export const makeMaps=cells=>whole(growMaps(cells))
export function* growMaps(live){
  let cells=live.slice() // the city as it stood when this began
  const near=new Uint32Array(N),state=new Uint8Array(N),was=new Uint8Array(N),plan=yield* growPlan(cells),lots=new Float32Array((LOTS+1)*3*LOTS*4)
  const out=new Uint8Array(N),laid=new Set(),laidIn=new Int32Array(LOTS*LOTS),lost=new Int32Array(LOTS*LOTS),odd=new Int32Array(LOTS*LOTS),lean=Array.from({length:LOTS*LOTS},()=>[])
  const put=(x,y,z,on)=>{for(const [dx,dy,dz,b] of around){const a=x+dx,c=z+dz,d=y+dy;if(a<0||c<0||d<0||a>=X||c>=Z||d>=Y)continue;const i=a+X*(c+Z*d);if(on)near[i]|=b;else near[i]&=~b}}
  const covers=(p,x,y,z)=>!!p&&y<p.top&&abs(x-p.cx)<=reach(p)&&abs(z-p.cz)<=reach(p)
  // A wide roof can lean over into the next lot, and a stone foot can stand in it. That lot then draws them all, two guests at most.
  yield;for(let l=0;l<LOTS*LOTS;l++){if(l%8===7)yield;const i=l%LOTS,j=floor(l/LOTS),guests=[],X0=EDGE+i*PITCH,Z0=EDGE+j*PITCH;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const m=i+a,n=j+b;if((!a&&!b)||m<0||n<0||m>=LOTS||n>=LOTS)continue;const p=plan[m+LOTS*n];if(!p)continue;const r=reach(p);let over=0
    for(let y=0;y<p.top;y++)for(let z=max(Z0,p.cz-r);z<=min(Z0+PITCH-1,p.cz+r);z++)for(let x=max(X0,p.cx-r);x<=min(X0+PITCH-1,p.cx+r);x++)if(cells[x+X*(z+Z*y)]&&!covers(plan[l],x,y,z))over++
    if(over)guests.push([over,m+LOTS*n])}
    lean[l]=guests.sort((p,q)=>q[0]-p[0]).slice(0,2).map(v=>v[1])}
  // The landing round the water passes through several lots. An empty one draws it, and so does one with room for a guest.
  const quays=new Uint8Array(LOTS*LOTS);let arc=-1;for(let z=0;z<Z;z++)for(let x=0;x<X;x++)if(onQuay(x,z)){const l=lotOf(x,z);if(l>=0){quays[l]=1;if(!plan[l])arc=l}}
  if(arc<0)quays.fill(0);else for(let l=0;l<LOTS*LOTS;l++)if(quays[l]&&plan[l]){if(lean[l].length<2)lean[l].push(arc);else quays[l]=0}
  // Past the last lot stands only what the lot beside it leans out.
  const near_=v=>max(0,min(LOTS-1,floor((v-EDGE)/PITCH))),home=(x,z)=>near_(x)+LOTS*near_(z)
  const planned=(x,y,z)=>{const l=home(x,z);return covers(plan[l],x,y,z)||lotOf(x,z)>=0&&(lean[l].some(m=>covers(plan[m],x,y,z))||y===0&&quays[l]===1&&onQuay(x,z))}
  for(let i=0,y=0;y<Y;y++){yield;for(let z=0;z<Z;z++)for(let x=0;x<X;x++,i++){const id=cells[i];if(!id)continue;was[i]=1;near[i]|=id;put(x,y,z,true);const known=planned(x,y,z);state[i]=known?1:3;if(!known)odd[home(x,z)]++}}
  const topOf=l=>{const i=l%LOTS,j=floor(l/LOTS);for(let y=Y-1;y>=0;y--)for(let z=0;z<PITCH;z++)for(let x=0;x<PITCH;x++)if(cells[EDGE+i*PITCH+x+X*(EDGE+j*PITCH+z+Z*y)])return y+1;return 0}
  // Past the last lots stands a strip no plan explains. Its height rides in the spare column: west, east, north, south beside lot j, and the four corners a row below.
  const past=(a,b)=>{const x0=max(0,EDGE+a*PITCH),x1=min(X,EDGE+a*PITCH+PITCH),z0=max(0,EDGE+b*PITCH),z1=min(Z,EDGE+b*PITCH+PITCH);for(let y=Y-1;y>=0;y--)for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++)if(cells[x+X*(z+Z*y)])return y*2+4;return -9}
  const strip=(a,b)=>{const p=a<0||a>=LOTS,q=b<0||b>=LOTS,row=p&&q?1:3*(p?b:a),k=p&&q?(a<0?0:1)+(b<0?0:2):p?a<0?0:1:b<0?2:3;lots[(LOTS+(LOTS+1)*row)*4+k]=past(a,b)}
  yield;for(let k=-1;k<=LOTS;k++)for(const s of [-1,LOTS]){strip(s,k);strip(k,s)}
  const line=l=>{const p=plan[l],k=l%LOTS+(LOTS+1)*3*floor(l/LOTS),t=topOf(l),row=(m,v)=>lots.set(v,(k+(LOTS+1)*m)*4)
    row(0,p?[(p.cx+.5-X/2)*2,(p.cz+.5-Z/2)*2,p.kind,p.w]:quays[l]?[0,0,KINDS.quay,16]:[0,0,0,0]);row(1,p?[p.h,p.twist,p.shrink,p.extra]:[1,0,0,0]);row(2,[t?t*2+2:-9,odd[l]||lost[l]||laidIn[l]?1:0,(lean[l][0]??-1)+1+128*((lean[l][1]??-1)+1),p?p.top*2+2:quays[l]?4:0])}
  const mend=l=>{line(l);const i=l%LOTS,j=floor(l/LOTS);for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const m=i+a,n=j+b;if(m<0||n<0||m>=LOTS||n>=LOTS)strip(m,n)}}
  for(let l=0;l<LOTS*LOTS;l++){if(l%8===0)yield;line(l)}
  const loose=new Set();for(let i=0;i<N;i++)if(state[i]===3)loose.add(i)
  out.set(state);cells=live
  const self={near,state,was,out,lots,plan,lean,loose,lost,odd,W:LOTS+1,H:3*LOTS,
    // Cells whose block lies there in pieces. The pieces are drawn instead, so the ray must not meet the whole block. Says which cells changed.
    lay(cellsNow){const t=[],lotsNow=new Set(),put_=(i,on)=>{const l=home(i%X,floor(i/X)%Z);if(on)laid.add(i);else laid.delete(i);out[i]=on?2:state[i];laidIn[l]+=on?1:-1;lotsNow.add(l);t.push(i)};for(const i of laid)if(!cellsNow.has(i))put_(i,false);for(const i of cellsNow.keys())if(!laid.has(i))put_(i,true);for(const l of lotsNow)line(l);return t},
    // Some blocks came or went. Says which part of the pictures changed.
    change(list){let x0=X,y0=Y,z0=Z,x1=-1,y1=-1,z1=-1;const again=new Set();for(const i of list){const id=cells[i],before=near[i]&63;if(id===before)continue;const x=i%X,z=floor(i/X)%Z,y=floor(i/(X*Z)),l=home(x,z);near[i]=(near[i]&~63|id)>>>0;if(!!id!==!!before)put(x,y,z,!!id)
        const s=id?was[i]&&planned(x,y,z)?1:3:was[i]&&planned(x,y,z)?2:0,o=state[i];state[i]=s;if(s===3)loose.add(i);else loose.delete(i);out[i]=laid.has(i)?2:s;lost[l]+=(s===2)-(o===2);odd[l]+=(s===3)-(o===3);again.add(l)
        x0=min(x0,x-1);x1=max(x1,x+1);y0=min(y0,y-1);y1=max(y1,y+1);z0=min(z0,z-1);z1=max(z1,z+1)}
      if(x1<0)return null;for(const l of again)mend(l);return {x0:max(0,x0),x1:min(X-1,x1),y0:max(0,y0),y1:min(Y-1,y1),z0:max(0,z0),z1:min(Z-1,z1),lots:again}}
  }
  return self
}

// Rule: light that lands leaves again, wearing the colour of what it touched.
export const makeGlow=(...a)=>whole(growGlow(...a))
export function* growGlow(live,look,sun,sunCol,sky){
  let cells=live.slice()
  const out=new Float32Array(GX*GY*GZ*4),inside=new Uint8Array(N),dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],at=(x,y,z)=>x<0||z<0||y<0||x>=X||y>=Y||z>=Z?0:cells[x+X*(z+Z*y)]
  const most=max(abs(sun[0]),abs(sun[1]),abs(sun[2]))||1,st=sun.map(v=>v/most),open=(x,y,z)=>{if(sun[1]<=0)return 0;let a=x+.5+st[0]*1.3,b=y+.5+st[1]*1.3,c=z+.5+st[2]*1.3;for(let k=0;k<90;k++){if(b>=Y||a<0||c<0||a>=X||c>=Z)return 1;if(cells[floor(a)+X*(floor(c)+Z*floor(b))])return 0;a+=st[0];b+=st[1];c+=st[2]}return 1}
  // Between the first and the last wall in both directions is a room, and rooms are dark.
  const rooms=(x0,x1,y0,y1,z0,z1)=>{for(let y=y0;y<=y1;y++){const lx=[],hx=[],lz=[],hz=[];for(let z=z0;z<=z1;z++){lx[z]=99999;hx[z]=-1}for(let x=x0;x<=x1;x++){lz[x]=99999;hz[x]=-1}for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)if(cells[x+X*(z+Z*y)]){lx[z]=min(lx[z],x);hx[z]=x;lz[x]=min(lz[x],z);hz[x]=z}
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)inside[x+X*(z+Z*y)]=x>=lx[z]&&x<=hx[z]&&z>=lz[x]&&z<=hz[x]?1:0}}
  const tiles=(x0,x1,z0,z1,y0,y1)=>{for(let j=floor(z0/PITCH-.5);j<=floor(z1/PITCH-.5);j++)for(let i=floor(x0/PITCH-.5);i<=floor(x1/PITCH-.5);i++)rooms(max(0,EDGE+i*PITCH),min(X-1,EDGE+i*PITCH+PITCH-1),y0,y1,max(0,EDGE+j*PITCH),min(Z-1,EDGE+j*PITCH+PITCH-1))}
  const one=(gx,gy,gz)=>{let r=0,g=0,b=0,a=0;for(let k=0;k<8;k++){const x=gx*2+(k&1),y=gy*2+(k>>1&1),z=gz*2+(k>>2),i=x+X*(z+Z*y),id=cells[i];if(!id){if(inside[i])a++;continue}a++;let n=0,l=0;for(const d of dirs)if(!at(x+d[0],y+d[1],z+d[2])&&!(y===0&&d[1]<0)){n++;l+=max(0,d[0]*sun[0]+d[1]*sun[1]+d[2]*sun[2])}if(!n)continue
      const m=look[id];if(!m)continue;if(l>0)l*=open(x,y,z)/n*1.6;r+=m[0]*(l*sunCol[0]+sky[0]*.45)+m[4]*.6;g+=m[1]*(l*sunCol[1]+sky[1]*.45)+m[5]*.6;b+=m[2]*(l*sunCol[2]+sky[2]*.45)+m[6]*.6}
    const j=(gx+GX*(gz+GZ*gy))*4;out[j]=r/8;out[j+1]=g/8;out[j+2]=b/8;out[j+3]=a/8}
  const all=(x0,x1,y0,y1,z0,z1)=>{for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)one(x,y,z)}
  for(let y=0;y<Y;y+=8){yield;tiles(0,X-1,0,Z-1,y,y+7)}for(let y=0;y<GY;y++){yield;all(0,GX-1,y,y,0,GZ-1)}cells=live
  return {data:out,inside,change(b){const f=(v,k)=>max(0,min(k-1,floor(v/2)));tiles(b.x0,b.x1,b.z0,b.z1,b.y0,b.y1);const r=[f(b.x0,GX),f(b.x1,GX),f(b.y0,GY),f(b.y1,GY),f(b.z0,GZ),f(b.z1,GZ)];all(...r);return r}}
}
