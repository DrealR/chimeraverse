// Light through a world of blocks, on the processor. The same seeded steps
// give the same picture. Two grids share one rule: fine blocks near the
// viewer and the same blocks eight times larger behind them.
const {floor,sqrt,exp,abs,min,max,sin,cos,PI,pow}=Math
export const B=8
export function bricks(g){
  const X=Math.ceil(g.X/B),Y=Math.ceil(g.Y/B),Z=Math.ceil(g.Z/B),b=new Uint8Array(new SharedArrayBuffer(X*Y*Z))
  for(let y=0;y<g.Y;y++)for(let z=0;z<g.Z;z++){const r=g.X*(z+g.Z*y),q=X*((z>>3)+Z*(y>>3));for(let x=0;x<g.X;x++)if(g.cells[r+x])b[q+(x>>3)]=1}
  return {b,X,Y,Z}
}
export function tracer(world){
  const {fine,far,paints,look,lights,beams=[]}=world,{sun,sky,water,fog}=look
  let seed=1
  const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
  const H={t:0,id:0,nx:0,ny:0,nz:0,x:0,y:0,z:0,far:false}
  // Cell walk with whole empty bricks skipped in one step.
  function march(g,ox,oy,oz,dx,dy,dz,end,pass){
    const c=g.cell,X=g.X,Y=g.Y,Z=g.Z,cells=g.cells,k=g.bricks,bb=k.b,bX=k.X,bZ=k.Z
    const px=(ox-g.x0)/c,py=(oy-g.y0)/c,pz=(oz-g.z0)/c,ix=1/dx,iy=1/dy,iz=1/dz
    let t0=0,t1=end/c,ax=-1
    let a=(0-px)*ix,b=(X-px)*ix,lo=min(a,b),hi=max(a,b);if(lo>t0){t0=lo;ax=0}if(hi<t1)t1=hi
    a=(0-py)*iy;b=(Y-py)*iy;lo=min(a,b);hi=max(a,b);if(lo>t0){t0=lo;ax=1}if(hi<t1)t1=hi
    a=(0-pz)*iz;b=(Z-pz)*iz;lo=min(a,b);hi=max(a,b);if(lo>t0){t0=lo;ax=2}if(hi<t1)t1=hi
    if(!(t0<t1))return false
    let t=t0
    const sx=dx>0?1:-1,sy=dy>0?1:-1,sz=dz>0?1:-1,ux=abs(ix),uy=abs(iy),uz=abs(iz)
    let x,y,z,mx,my,mz
    const seat=()=>{
      const e=t+1e-4
      x=floor(px+dx*e);y=floor(py+dy*e);z=floor(pz+dz*e)
      mx=((dx>0?x+1:x)-px)*ix;my=((dy>0?y+1:y)-py)*iy;mz=((dz>0?z+1:z)-pz)*iz
    }
    seat()
    for(let n=0;n<4000;n++){
      if(x<0||y<0||z<0||x>=X||y>=Y||z>=Z||t>=t1)return false
      const qx=x>>3,qy=y>>3,qz=z>>3
      if(!bb[qx+bX*(qz+bZ*qy)]){
        const ex=((dx>0?qx+1:qx)*8-px)*ix,ey=((dy>0?qy+1:qy)*8-py)*iy,ez=((dz>0?qz+1:qz)*8-pz)*iz
        if(ex<=ey&&ex<=ez){t=ex;ax=0}else if(ey<=ez){t=ey;ax=1}else{t=ez;ax=2}
        seat();continue
      }
      const id=cells[x+X*(z+Z*y)]
      if(id&&!(pass&&paints[id].glass)){
        H.t=t*c;H.id=id;H.x=x;H.y=y;H.z=z;H.far=g===far
        H.nx=ax===0?-sx:0;H.ny=ax===1?-sy:0;H.nz=ax===2?-sz:0
        if(ax<0)H.ny=1
        return true
      }
      if(mx<=my&&mx<=mz){t=mx;mx+=ux;x+=sx;ax=0}else if(my<=mz){t=my;my+=uy;y+=sy;ax=1}else{t=mz;mz+=uz;z+=sz;ax=2}
    }
    return false
  }
  const fix=d=>abs(d)<1e-7?(d<0?-1e-7:1e-7):d
  function hit(ox,oy,oz,dx,dy,dz,end=900,pass=false){
    dx=fix(dx);dy=fix(dy);dz=fix(dz)
    if(march(fine,ox,oy,oz,dx,dy,dz,end,pass))return true
    return march(far,ox,oy,oz,dx,dy,dz,end,pass)
  }
  const S=[0,0,0]
  function skyAt(dx,dy,dz,disc=true){
    const h=max(0,dy),u=pow(h,.52),a=sky.low,b=sky.mid,c=sky.high
    const s=max(0,dx*sun.x+dy*sun.y+dz*sun.z),w=pow(s,7)*.55*(1-u*.6)+pow(s,48)*.75
    const k=min(1,u*2),q=max(0,min(1,u*2-1))
    for(let i=0;i<3;i++){
      const base=(a[i]+(b[i]-a[i])*k)*(1-q)+c[i]*q
      S[i]=base+sky.glow[i]*w+(disc&&s>.9994?sun.c[i]*4:0)
    }
    return S
  }
  function litBy(x,y,z,nx,ny,nz,out,alb){
    // Ask the lights that matter here, then test one of them for shadow.
    const G=lights.grid,gx=floor((x-fine.x0)/4),gy=floor(y/4),gz=floor((z-fine.z0)/4)
    if(gx<0||gy<0||gz<0||gx>=G.X||gy>=G.Y||gz>=G.Z)return
    const list=G.cells[gx+G.X*(gz+G.Z*gy)];if(!list.length)return
    let sum=0,pick=null,pw=0,pd=0
    for(const l of list){
      const lx=l.x-x,ly=l.y-y,lz=l.z-z,d2=lx*lx+ly*ly+lz*lz+.05,c=(lx*nx+ly*ny+lz*nz)/sqrt(d2)
      if(c<=0)continue
      const w=l.p*c/d2;sum+=w
      if(rnd()*sum<w){pick=l;pw=w;pd=sqrt(d2)}
    }
    if(!pick)return
    const j=pick.r*.7,lx=pick.x+(rnd()-.5)*j-x,ly=pick.y+(rnd()-.5)*j-y,lz=pick.z+(rnd()-.5)*j-z,d=sqrt(lx*lx+ly*ly+lz*lz)
    if(d>pick.r*1.25&&hit(x+nx*.02,y+ny*.02,z+nz*.02,lx/d,ly/d,lz/d,d-pick.r*1.15,true))return
    for(let i=0;i<3;i++)out[i]+=alb[i]*pick.c[i]/pick.p*sum
  }
  const grain=(x,y,z)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,2147483647-19)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
  function shade(ox,oy,oz,dx,dy,dz,out,depth){
    if(!hit(ox,oy,oz,dx,dy,dz)){
      const s=skyAt(dx,dy,dz);out[0]=s[0];out[1]=s[1];out[2]=s[2];return 1e9
    }
    const t=H.t,p=paints[H.id],nx=H.nx,ny=H.ny,nz=H.nz,isFar=H.far
    const x=ox+dx*t,y=oy+dy*t,z=oz+dz*t,gr=grain(H.x,H.y,H.z)
    const v=1+(gr-.5)*p.vary,alb=[p.c[0]*v,p.c[1]*v,p.c[2]*v]
    let r=p.e[0]*v,g=p.e[1]*v,b=p.e[2]*v
    const e=isFar?.3:.02,X=x+nx*e,Y=y+ny*e,Z=z+nz*e
    const q=[0,0,0]
    if(p.glass&&depth<4){
      const f=.06+.94*pow(1-abs(dx*nx+dy*ny+dz*nz),4),u=rnd()
      if(u<f+.1){
        const d=2*(dx*nx+dy*ny+dz*nz),a=.03
        shade(X,Y,Z,dx-d*nx+(rnd()-.5)*a,dy-d*ny+(rnd()-.5)*a,dz-d*nz+(rnd()-.5)*a,q,depth+2)
        return finish(q[0]*.95+r,q[1]*.95+g,q[2]*.95+b)
      }
      if(u<.86){
        // Light bends a little on its way through, then carries on.
        const ex=dx+(rnd()-.5)*.018,ey=dy+(rnd()-.5)*.018,ez=dz+(rnd()-.5)*.018
        const T=throughGlass(x,y,z,ex,ey,ez,q,depth)
        return finish(q[0]*alb[0]*T+r,q[1]*alb[1]*T+g,q[2]*alb[2]*T+b)
      }
    }
    if(p.metal&&depth<3&&rnd()<p.metal){
      const d=2*(dx*nx+dy*ny+dz*nz),a=p.rough
      let rx=dx-d*nx+(rnd()-.5)*a,ry=dy-d*ny+(rnd()-.5)*a,rz=dz-d*nz+(rnd()-.5)*a
      const l=sqrt(rx*rx+ry*ry+rz*rz);rx/=l;ry/=l;rz/=l
      shade(X,Y,Z,rx,ry,rz,q,depth+1)
      const k=1.55
      return finish(q[0]*alb[0]*k+r,q[1]*alb[1]*k+g,q[2]*alb[2]*k+b)
    }
    const lx=sun.x+(rnd()-.5)*sun.soft,ly=sun.y+(rnd()-.5)*sun.soft,lz=sun.z+(rnd()-.5)*sun.soft,nl=nx*lx+ny*ly+nz*lz
    if(nl>0&&!hit(X,Y,Z,lx,ly,lz,400,true)){r+=alb[0]*sun.c[0]*nl;g+=alb[1]*sun.c[1]*nl;b+=alb[2]*sun.c[2]*nl}
    // One bounced ray stands in for the whole sky, and for its absence.
    const a=2*PI*rnd(),w=rnd(),s=sqrt(w),n=sqrt(1-w),cx=cos(a)*s,cz=sin(a)*s
    let wx,wy,wz
    if(ny){wx=cx;wy=n*ny;wz=cz}else if(nx){wx=n*nx;wy=cx;wz=cz}else{wx=cx;wy=cz;wz=n*nz}
    if(!hit(X,Y,Z,wx,wy,wz,isFar?70:11,true)){const m=skyAt(wx,abs(wy),wz,false),k=look.ambient;r+=alb[0]*m[0]*k;g+=alb[1]*m[1]*k;b+=alb[2]*m[2]*k}
    else{const o=paints[H.id],k=.3*look.ambient;r+=alb[0]*(o.c[0]*sky.mid[0]*k+min(3,o.e[0])*.25);g+=alb[1]*(o.c[1]*sky.mid[1]*k+min(3,o.e[1])*.25);b+=alb[2]*(o.c[2]*sky.mid[2]*k+min(3,o.e[2])*.25)}
    if(!isFar){q[0]=q[1]=q[2]=0;litBy(X,Y,Z,nx,ny,nz,q,alb);r+=q[0];g+=q[1];b+=q[2]}
    return finish(r,g,b)
    function finish(r,g,b){
      const f=1-exp(-pow(t/fog.reach,1.35)),m=skyAt(dx,.02+abs(dy)*.4,dz,false)
      out[0]=r+(m[0]*fog.tint-r)*f;out[1]=g+(m[1]*fog.tint-g)*f;out[2]=b+(m[2]*fog.tint-b)*f
      return t
    }
  }
  function throughGlass(x,y,z,dx,dy,dz,q,depth){
    // Step past this pane, then look again.
    const e=fine.cell*1.05
    const l=sqrt(dx*dx+dy*dy+dz*dz);dx/=l;dy/=l;dz/=l
    shade(x+dx*e,y+dy*e,z+dz*e,dx,dy,dz,q,depth+.34)
    return .93
  }
  const wave=(x,z,d)=>{
    let u=0,v=0
    for(const [kx,kz,a,o] of water.waves){const s=a*cos(kx*x+kz*z+o)/(1+d*.012*(abs(kx)+abs(kz)));u+=kx*s;v+=kz*s}
    return [u,v]
  }
  // One sample. Returns distance, and 1e9 where only the open sky was seen.
  function see(ox,oy,oz,dx,dy,dz,out){
    const tw=dy<-1e-5?-oy/dy:1e9
    let t
    if(tw<1e9&&!hit(ox,oy,oz,fix(dx),fix(dy),fix(dz),tw,false)){
      const x=ox+dx*tw,z=oz+dz*tw,[u,v]=wave(x,z,tw),j=water.rough
      let nx=-u+(rnd()-.5)*j,ny=1,nz=-v+(rnd()-.5)*j*1.6;const l=sqrt(nx*nx+1+nz*nz);nx/=l;ny/=l;nz/=l
      const c=-(dx*nx+dy*ny+dz*nz),f=.02+.98*pow(1-max(0,min(1,c)),5)
      let rx=dx+2*c*nx,ry=dy+2*c*ny,rz=dz+2*c*nz;ry=max(.004,abs(ry))
      const q=[0,0,0];shade(x,.01,z,rx,ry,rz,q,1)
      const g=1-exp(-pow(tw/(fog.reach*1.6),1.6)),m=skyAt(dx,.015,dz,false),k=.16+.84*f
      const s=[m[0],m[1],m[2]]
      for(let i=0;i<3;i++){const a=water.deep[i]+q[i]*k;out[i]=a+(s[i]*fog.tint-a)*g}
      t=tw
    }else t=shade(ox,oy,oz,dx,dy,dz,out,0)
    // Beams glow where the view passes close to their axis.
    for(const b of beams){
      const wx=ox-b.x,wy=oy-b.y,wz=oz-b.z,q=dx*b.dx+dy*b.dy+dz*b.dz,d1=dx*wx+dy*wy+dz*wz,d2=b.dx*wx+b.dy*wy+b.dz*wz,den=1-q*q
      if(den<1e-4)continue
      const s=max(0,min(b.len,(d2-q*d1)/den)),r=max(0,min(t,q*s-d1))
      const ex=ox+dx*r-b.x-b.dx*s,ey=oy+dy*r-b.y-b.dy*s,ez=oz+dz*r-b.z-b.dz*s,w=b.r+b.spread*s
      const k=exp(-(ex*ex+ey*ey+ez*ez)/(w*w))*b.k*pow(1-s/b.len,1.4)/sqrt(den)/(1+b.spread*s*.6)
      out[0]+=b.c[0]*k;out[1]+=b.c[1]*k;out[2]+=b.c[2]*k
    }
    return t
  }
  return {see,skyAt,seed:n=>{seed=n|0},rnd,hit,H}
}
// Which lights reach each four-metre room.
export function gatherLights(fine,paints){
  const found=new Map(),{X,Y,Z,cell}=fine
  for(let y=0;y<Y;y++)for(let z=0;z<Z;z++)for(let x=0;x<X;x++){
    const id=fine.cells[x+X*(z+Z*y)];if(!id)continue
    const p=paints[id];if(p.e[0]+p.e[1]+p.e[2]<.6)continue
    const k=(x>>3)+'|'+(y>>3)+'|'+(z>>3);let l=found.get(k);if(!l)found.set(k,l={n:0,x:0,y:0,z:0,c:[0,0,0]})
    l.n++;l.x+=x;l.y+=y;l.z+=z;for(let i=0;i<3;i++)l.c[i]+=p.e[i]
  }
  const list=[...found.values()].map(l=>{
    const a=cell*cell*Math.pow(l.n,2/3)*1.4,c=l.c.map(v=>v/l.n*a/PI)
    return {x:fine.x0+(l.x/l.n+.5)*cell,y:fine.y0+(l.y/l.n+.5)*cell,z:fine.z0+(l.z/l.n+.5)*cell,r:Math.cbrt(l.n)*cell*.9,c,p:c[0]+c[1]+c[2]}
  })
  const G={X:Math.ceil(X*cell/4),Y:Math.ceil(Y*cell/4),Z:Math.ceil(Z*cell/4),cells:[]}
  for(let y=0;y<G.Y;y++)for(let z=0;z<G.Z;z++)for(let x=0;x<G.X;x++){
    const cx=fine.x0+x*4+2,cy=y*4+2,cz=fine.z0+z*4+2
    G.cells.push(list.map(l=>[l.p/(Math.pow((l.x-cx),2)+Math.pow((l.y-cy),2)+Math.pow((l.z-cz),2)+3),l]).sort((a,b)=>b[0]-a[0]).slice(0,14).map(a=>a[1]))
  }
  return {list,grid:G}
}
