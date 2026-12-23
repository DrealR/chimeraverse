// One continuous skin over the city's cells. The cells keep the weight and the breaking. This reads them and grows what they
// would be: flat where a wall is flat, sharp where two walls meet, curved where it curves, and never a stair.
//
// The law, in four moves:
//   1. every face of a cell that touches the air becomes a square of cloth, sewn to its neighbours (two cells that touch only along an edge are sewn together, so a slanted wall is one wall and not a string of beads)
//      Whole planes (a wall, a roof, a ledge) are told apart from the treads of a stair and stay exactly where they are
//   2. the cloth is pulled tight, but no point may leave a tube half a metre around the real walls
//   3. neighbouring squares agree which way they face, and only with those that nearly agree already: a stair melts into one slope, a corner stays a corner
//   4. the points move until the squares face the way they agreed, still inside the tube
// Every move looks at next-door squares only, so a hole changes the skin around the hole and nowhere else.
export const TUBE=.5      // metres. No point of the skin is further than this from a real wall
export const REACH=8      // cells. Further than this from a broken cell the skin does not move
const {floor,ceil,abs,min,max,sqrt,hypot,exp,imul}=Math

// The four corners of each face, going round so that the outside sees them turn left.
export const DIRS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]
export const CORNER=[[[1,0,0],[1,1,0],[1,1,1],[1,0,1]],[[0,0,1],[0,1,1],[0,1,0],[0,0,0]],[[0,1,0],[0,1,1],[1,1,1],[1,1,0]],[[0,0,1],[0,0,0],[1,0,0],[1,0,1]],[[1,0,1],[1,1,1],[0,1,1],[0,0,1]],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]
// Around a corner of the grid lie eight cells. The air among them falls into groups that touch face to face, and each group gets its own point of the skin.
export const GROUP=new Uint8Array(256*8)
for(let m=0;m<256;m++){const seen=new Int8Array(8).fill(-1);let n=0;for(let i=0;i<8;i++){if(m>>i&1||seen[i]>=0)continue;const q=[i];seen[i]=n;while(q.length){const a=q.pop();for(const b of [a^1,a^2,a^4])if(!(m>>b&1)&&seen[b]<0){seen[b]=n;q.push(b)}}n++}for(let i=0;i<8;i++)GROUP[m*8+i]=max(0,seen[i])}

let stamp=null // corner of the window -> point. Kept between calls and wiped by hand, because wiping all of it costs more than the work
export function grow(grid,box=null,{pull=6,agree=9,move=14,keen=.36,tube=TUBE,soft=()=>false,hard=()=>false,laid=()=>false}={}){
  const {X,Y,Z,cells}=grid,S=grid.cell??2
  const inner=box??[0,0,0,X,Y,Z],A=box?REACH:0
  const x0=max(0,inner[0]-A),y0=max(0,inner[1]-A),z0=max(0,inner[2]-A),x1=min(X,inner[3]+A),y1=min(Y,inner[4]+A),z1=min(Z,inner[5]+A)
  const full=(x,y,z)=>y<0?1:x<0||z<0||x>=X||z>=Z||y>=Y?0:cells[x+X*(z+Z*y)]?1:0
  // ---- 1. sew
  const VX=x1-x0+1,VZ=z1-z0+1,VY=y1-y0+1,need=VX*VY*VZ*4
  if(!stamp||stamp.length<need)stamp=new Int32Array(need)
  const map=stamp,used=[];let F=0,V=0,capF=4096,capV=4096
  let face=new Int32Array(capF*4),fcell=new Int32Array(capF),fdir=new Uint8Array(capF),home=new Float32Array(capV*3)
  const ny=X*Z
  try{for(let y=y0;y<y1;y++)for(let z=z0;z<z1;z++)for(let x=x0,i=x0+X*(z+Z*y);x<x1;x++,i++){
    if(!cells[i])continue
    for(let d=0;d<6;d++){
      const D=DIRS[d],ax=x+D[0],ay=y+D[1],az=z+D[2];if(ay<0)continue
      if(ax>=0&&az>=0&&ax<X&&az<Z&&ay<Y&&cells[ax+X*az+ny*ay])continue
      if(F>=capF){capF*=2;const a=new Int32Array(capF*4);a.set(face);face=a;const b=new Int32Array(capF);b.set(fcell);fcell=b;const c=new Uint8Array(capF);c.set(fdir);fdir=c}
      fcell[F]=i;fdir[F]=d
      for(let k=0;k<4;k++){
        const C=CORNER[d][k],vx=x+C[0],vy=y+C[1],vz=z+C[2];let m=0
        for(let q=0;q<8;q++)if(full(vx-1+(q&1),vy-1+(q>>1&1),vz-1+(q>>2)))m|=1<<q
        const g=GROUP[m*8+((ax-vx+1)|(ay-vy+1)<<1|(az-vz+1)<<2)],key=(vx-x0+VX*(vz-z0+VZ*(vy-y0)))*4+g
        let v=map[key];if(!v){if(V>=capV){capV*=2;const a=new Float32Array(capV*3);a.set(home);home=a}
          home[V*3]=vx;home[V*3+1]=vy;home[V*3+2]=vz;used.push(key);v=map[key]=++V}
        face[F*4+k]=v-1
      }
      F++
    }
  }}finally{for(let i=0;i<used.length;i++)map[used[i]]=0} // whatever happens, the next one starts clean
  // who touches each point
  const first=new Int32Array(V+1);for(let i=0;i<F*4;i++)first[face[i]+1]++;for(let v=0;v<V;v++)first[v+1]+=first[v]
  const at=first.slice(0,V),fan=new Int32Array(F*4);for(let f=0;f<F;f++)for(let k=0;k<4;k++)fan[at[face[f*4+k]]++]=f
  // hard(cell): is it glass or steel? A rise of two cells or more with that in it is a wall (one storey of glass under its roof is one too): what lies at its foot is a ledge and what ends at its top is a roof, neither is a tread.
  // Is this face part of a real plane, or one tread of a stair? Walk along it both ways to where it ends and look at what follows.
  // A stair goes up a short riser and on in the same direction. A corner, a ledge or the rim of a plate does not.
  const solid=(x,y,z)=>y<0||x>=0&&z>=0&&x<X&&z<Z&&y<Y&&cells[x+X*(z+Z*y)]!==0
  let runL=0,runS=0,runD=9,runC=false,runG=false // how long, how many of its ends are a stair, how deep the least of those steps is, does it end against something that rises, does it stand on the ground
  const wall=(x,y,z,s)=>x>=0&&z>=0&&x<X&&z<Z&&y+s>=0&&y+s<Y&&solid(x,y+s,z)&&(hard(x+X*(z+Z*y))||hard(x+X*(z+Z*(y+s))))
  const walk=(x,y,z,N_,B)=>{
    runL=1;runS=0;runD=9;runC=runG=false
    for(let s=-1;s<2;s+=2){const bx=B[0]*s,by=B[1]*s,bz=B[2]*s;let k=1
      for(;k<9;k++){const a=x+bx*k,b=y+by*k,c=z+bz*k;if(!solid(a,b,c)||solid(a+N_[0],b+N_[1],c+N_[2]))break;runL++}
      if(k===9)continue
      const a=x+bx*k,b=y+by*k,c=z+bz*k,e=a-bx,f=b-by,g=c-bz
      if(!solid(a,b,c)){let j=1;while(j<4&&solid(e-N_[0]*j,f-N_[1]*j,g-N_[2]*j)&&!solid(a-N_[0]*j,b-N_[1]*j,c-N_[2]*j))j++;if(j<3&&solid(a-N_[0]*j,b-N_[1]*j,c-N_[2]*j)&&!(j>1&&N_[1]&&wall(e,f-N_[1],g,0))){runS++;if(j<runD)runD=j}}
      else{if(N_[1]&&wall(a,b+N_[1],c,N_[1])&&!solid(e,f+2*N_[1],g))continue // the foot of a wall
        runC=true;if(b===0&&by<0){runG=true;continue} // it stands on the ground, and the ground is no step of it
        let j=1;while(j<4&&solid(a+N_[0]*j,b+N_[1]*j,c+N_[2]*j)&&!solid(e+N_[0]*j,f+N_[1]*j,g+N_[2]*j))j++;if(j<4&&!solid(a+N_[0]*j,b+N_[1]*j,c+N_[2]*j)){runS++;if(j<runD)runD=j}}
    }
  }
  const wide=(x,y,z,d)=>{ // does a level patch hold ten squares or more?
    const s=d===2?1:-1,q=[x,z],seen=new Set([x+X*z]);for(let i=0;i<q.length&&q.length<20;i+=2)for(let k=0;k<4;k++){const a=q[i]+(k===0)-(k===1),c=q[i+1]+(k===2)-(k===3);if(seen.has(a+X*c)||!solid(a,y,c)||solid(a,y+s,c)||a<0||c<0||a>=X||c>=Z)continue;seen.add(a+X*c);q.push(a,c)}return q.length>=20}
  const true_=new Uint8Array(F),pin=new Uint8Array(V) // pin: one bit for each direction a point may not move in
  for(let f=0;f<F;f++){
    const i=fcell[f],d=fdir[f],x=i%X,z=floor(i/X)%Z,y=floor(i/ny),N_=DIRS[d];let ok
    if(d===2&&y===0||d!==3&&laid(i,d))ok=true // the ground is level, whatever stands on it and wherever it ends. laid(cell, side): so is a roof that was laid, and its edge is upright
    else if(d===2||d===3){walk(x,y,z,N_,DIRS[0]);ok=!runS;if(ok){let c=runC;walk(x,y,z,N_,DIRS[4]);ok=!runS&&(!(c||runC)||wide(x,y,z,d))}}
    else{walk(x,y,z,N_,DIRS[d<2?4:0]);const l=runL;ok=l>1?!runS||l>8:!runC&&(solid(x-N_[0],y,z-N_[2])?runS<2||runD>1:!runS&&!soft(i)&&(solid(x,y-1,z)||solid(x,y+1,z))) // one square deep is still flat when it is the side of an opening, or of a post: nothing rises at either end, as it would on a stair
      ;if(ok){walk(x,y,z,N_,DIRS[2]);ok=runL>3||!runS||runL>1&&(wall(x,y,z,1)||wall(x,y,z,-1))||runG&&(runL>1||solid(x,y+1,z))}} // what stands on the ground two high or more stands upright, whatever it carries
    if(ok){true_[f]=1;for(let k=0;k<4;k++)pin[face[f*4+k]]|=1<<(d>>1)}
  }
  // An edge of the window is an open edge: points there have no full fan and stay where they are. The water's edge may slide along the water.
  const p=new Float32Array(home.subarray(0,V*3)),q=new Float32Array(V*3),mid=new Float32Array(F*3),n=new Float32Array(F*3),n2=new Float32Array(F*3)
  const held=new Uint8Array(V);if(box)for(let v=0;v<V;v++){const x=home[v*3],y=home[v*3+1],z=home[v*3+2];if(x===x0&&x0>0||x===x1&&x1<X||z===z0&&z0>0||z===z1&&z1<Z||y===y0&&y0>0||y===y1&&y1<Y)held[v]=1}
  const T=tube/S,mids=()=>{for(let f=0;f<F;f++){const a=face[f*4]*3,b=face[f*4+1]*3,c=face[f*4+2]*3,d=face[f*4+3]*3;for(let k=0;k<3;k++)mid[f*3+k]=(p[a+k]+p[b+k]+p[c+k]+p[d+k])*.25}}
  // Put a point back into the tube: the nearest of the real faces it belongs to says how far is too far.
  const BX=.46
  const tie=v=>{
    const o=v*3;let x=p[o]-home[o],y=p[o+1]-home[o+1],z=p[o+2]-home[o+2];x=x>BX?BX:x<-BX?-BX:x;y=y>BX?BX:y<-BX?-BX:y;z=z>BX?BX:z<-BX?-BX:z;if(home[o+1]===0)y=0;const u=pin[v];if(u){if(u&1)x=0;if(u&2)y=0;if(u&4)z=0}
    let best=1e9,bx=0,by=0,bz=0
    for(let e=first[v];e<first[v+1];e++){
      const f=fan[e],d=fdir[f],i=fcell[f],cx=i%X-home[o],cz=floor(i/X)%Z-home[o+2],cy=floor(i/ny)-home[o+1],a=d>>1,s=d&1?0:1
      let lx=cx,hx=cx+1,ly=cy,hy=cy+1,lz=cz,hz=cz+1;if(a===0)lx=hx=cx+s;else if(a===1)ly=hy=cy+s;else lz=hz=cz+s
      const qx=x<lx?lx:x>hx?hx:x,qy=y<ly?ly:y>hy?hy:y,qz=z<lz?lz:z>hz?hz:z,g=Math.pow((x-qx),2)+Math.pow((y-qy),2)+Math.pow((z-qz),2)
      if(g<best){best=g;bx=qx;by=qy;bz=qz}
    }
    if(best>T*T){const k=T/sqrt(best);x=bx+(x-bx)*k;y=by+(y-by)*k;z=bz+(z-bz)*k}
    if(u){if(u&1)x=0;if(u&2)y=0;if(u&4)z=0}p[o]=home[o]+x;p[o+1]=home[o+1]+y;p[o+2]=home[o+2]+z
  }
  // ---- 2. pull tight
  for(let r=0;r<pull;r++){
    mids()
    for(let v=0;v<V;v++){if(held[v])continue;if(pin[v]===7)continue;let a=0,b=0,c=0,m=0;const e=first[v+1];for(let i=first[v];i<e;i++){if(true_[fan[i]])continue;const f=fan[i]*3;a+=mid[f];b+=mid[f+1];c+=mid[f+2];m++}
      if(!m)continue;const w=1/m,o=v*3;p[o]=p[o]*.25+a*w*.75;p[o+1]=p[o+1]*.25+b*w*.75;p[o+2]=p[o+2]*.25+c*w*.75;tie(v)}
  }
  // ---- 3. agree which way to face
  const faceWay=out=>{for(let f=0;f<F;f++){const a=face[f*4]*3,b=face[f*4+1]*3,c=face[f*4+2]*3,d=face[f*4+3]*3
    const ux=p[c]-p[a],uy=p[c+1]-p[a+1],uz=p[c+2]-p[a+2],vx=p[d]-p[b],vy=p[d+1]-p[b+1],vz=p[d+2]-p[b+2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=hypot(x,y,z)
    if(true_[f]){const D=DIRS[fdir[f]];x=D[0];y=D[1];z=D[2]}else if(l>1e-6){x/=l;y/=l;z/=l}else{const D=DIRS[fdir[f]];x=D[0];y=D[1];z=D[2]}out[f*3]=x;out[f*3+1]=y;out[f*3+2]=z}}
  faceWay(n);let N=n,M=n2;const K=1/(2*keen*keen)
  for(let r=0;r<agree;r++){
    for(let f=0;f<F;f++){const o=f*3,nx=N[o],ny_=N[o+1],nz=N[o+2];if(true_[f]){M[o]=nx;M[o+1]=ny_;M[o+2]=nz;continue}let x=0,y=0,z=0
      for(let k=0;k<4;k++){const v=face[f*4+k];for(let e=first[v];e<first[v+1];e++){const g=fan[e]*3,gx=N[g],gy=N[g+1],gz=N[g+2],d=2-2*(nx*gx+ny_*gy+nz*gz),t=d*K,w=t>6?0:1/((1+t*.5)*(1+t*.5));x+=gx*w;y+=gy*w;z+=gz*w}}
      const l=1/(sqrt(x*x+y*y+z*z)||1);M[o]=x*l;M[o+1]=y*l;M[o+2]=z*l}
    const s=N;N=M;M=s
  }
  // ---- 4. move until they do
  for(let r=0;r<move;r++){
    mids()
    for(let v=0;v<V;v++){if(held[v]||pin[v]===7)continue;const o=v*3,X_=p[o],Y_=p[o+1],Z_=p[o+2];let x=0,y=0,z=0,a=0,b=0,c=0;const s=first[v],e=first[v+1]
      for(let i=s;i<e;i++){const f=fan[i]*3,dx=mid[f]-X_,dy=mid[f+1]-Y_,dz=mid[f+2]-Z_,d=N[f]*dx+N[f+1]*dy+N[f+2]*dz;x+=N[f]*d;y+=N[f+1]*d;z+=N[f+2]*d;a+=dx;b+=dy;c+=dz}
      const w=1/(e-s);p[o]=X_+x*w+a*w*.04;p[o+1]=Y_+y*w+b*w*.04;p[o+2]=Z_+z*w+c*w*.04;tie(v)}
  }
  // ---- 5. what stands is plumb: a wall that rises from the ground, or four high without a step, moves as one from its foot to its top. Not a dome or a roof (soft).
  const up=new Int32Array(V).fill(-1),low=new Uint8Array(V).fill(1);for(let f=0;f<F;f++){const d=fdir[f];if(d===2||d===3||soft(fcell[f]))continue;for(let k=0;k<4;k++){const a=face[f*4+k],b=face[f*4+(k+1&3)];if(home[b*3+1]===home[a*3+1]+1){up[a]=b;low[b]=0}else if(home[a*3+1]===home[b*3+1]+1){up[b]=a;low[a]=0}}}
  const plumb=new Uint8Array(V);for(let v=0;v<V;v++){if(!low[v]||up[v]<0)continue;let c=0,x=0,z=0,free=true;for(let w=v;w>=0;w=up[w]){c++;x+=p[w*3]-home[w*3];z+=p[w*3+2]-home[w*3+2];if(held[w])free=false}if(!free||c<5&&home[v*3+1]>1)continue
    x/=c;z/=c;for(let w=v;w>=0;w=up[w]){p[w*3]=home[w*3]+x;p[w*3+2]=home[w*3+2]+z;tie(w);plumb[w]=1}}
  for(let f=0;f<F;f++){if(true_[f]||fdir[f]===2||fdir[f]===3)continue;let all=true;for(let k=0;k<4;k++)if(!plumb[face[f*4+k]])all=false;const l=hypot(N[f*3],N[f*3+2]);if(all&&l>.3){N[f*3]/=l;N[f*3+1]=0;N[f*3+2]/=l}}
  return {F,V,face:face.subarray(0,F*4),fcell:fcell.subarray(0,F),fdir:fdir.subarray(0,F),p,home,N,first,fan,S,flat:true_}
}
