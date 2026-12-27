// The town across the water, as one smooth thing. Same houses, same places, same sizes as fight/skyline.mjs keeps them: this only gives them walls,
// roofs and domes in place of cubes. It is made once and never changes: how fine a house is depends on how far it stands from the middle of the
// town, where the fight is, so nothing pops when you move.
//
//   farTown({key,lots,look,seed,phone,mid})  lots: skyline(town).lots   mid: where the middle of the town is, [x,z] in metres (144,144 for the skin)
//     -> {parts:[{data,index,box}], turning:[{...part, i, pin, across}], globe:[x,z,R]}
//
// One point is the skin's own 32 bytes (dress.mjs), so the same paint reads it. Two things differ, both in the vertex shader (light.mjs `bent`):
// places are given on flat ground, height above it as y, and the shader lays them over the round world; and a part of `turning` turns about its pin.
import {ground,landmarks} from '../../fight/skyline.mjs'
import {worlds} from '../../fight/voyage.mjs'
import {KIN} from './plan.mjs'
import {STRIDE,colours,noise} from './dress.mjs'
const {floor,abs,min,max,sqrt,hypot,cos,sin,PI,round}=Math,TAU=2*PI,WAYS=12
const lerp=(a,b,k)=>a+(b-a)*k

// --- clay: rings of points, joined into skin. A ring goes round against the clock seen from its far end, so what it closes in faces out.
function clay(){
  let hold=8192,n=0,m=0,buf=new ArrayBuffer(hold*STRIDE),F=new Float32Array(buf),I=new Int8Array(buf),U=new Uint8Array(buf),W=new Uint16Array(buf),ix=new Uint32Array(hold*3);const at={x:0,z:0,fx:0,fz:1,own:0,lit:0}
  const room=(p,q)=>{if(n+p>hold){while(n+p>hold)hold*=2;const b=new ArrayBuffer(hold*STRIDE);new Uint8Array(b).set(U);buf=b;F=new Float32Array(b);I=new Int8Array(b);U=new Uint8Array(b);W=new Uint16Array(b)}if(m+q>ix.length){const b=new Uint32Array(max(ix.length*2,m+q));b.set(ix);ix=b}}
  const put=(p,a,b,c,open,mat,u=0,w=0,v=0,h=0)=>{const k=n*8,j=n*STRIDE,e=n*16+12,l=127/(hypot(a,b,c)||1),{fx,fz}=at;F[k]=at.x+fz*p[0]+fx*p[2];F[k+1]=p[1];F[k+2]=at.z-fx*p[0]+fz*p[2];I[j+12]=round((fz*a+fx*c)*l);I[j+13]=round(b*l);I[j+14]=round((fz*c-fx*a)*l)
    U[j+15]=round(255*max(0,min(1,open)));U[j+16]=mat.rgb[0];U[j+17]=mat.rgb[1];U[j+18]=mat.rgb[2];U[j+19]=mat.kin;U[j+20]=mat.lit??round(255*at.lit);U[j+21]=mat.rose??0;U[j+22]=mat.ends??255;U[j+23]=at.own;W[e]=round(min(655,u)*100);W[e+1]=round(min(655,w)*100);W[e+2]=round(min(655,v)*100);W[e+3]=round(min(655,h)*100);return n++}
  const tri=(a,b,c)=>{ix[m++]=a;ix[m++]=b;ix[m++]=c}
  // How open a point is to the sky: less of it low between the houses, half of it under an eave.
  const airOf=(h,b)=>(.62+.38*min(1,max(0,h)/16))*(b<-.35?.45:1)
  // around: the sides run into each other, as on a drum. along: so do the rings, as on a dome. wall: it gets an address, so windows can be painted on it.
  function loft(rings,mat,{around=false,along=false,wall=false,open=null}={}){
    const R=rings.length,S=rings[0].length,N=new Float32Array((R-1)*S*3),pick=typeof mat==='function'?mat:()=>mat;room((R-1)*S*4,(R-1)*S*6)
    for(let i=0;i<R-1;i++)for(let j=0;j<S;j++){const a=rings[i][j],b=rings[i][(j+1)%S],c=rings[i+1][(j+1)%S],d=rings[i+1][j],x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2],e=d[0]-b[0],f=d[1]-b[1],g=d[2]-b[2],k=(i*S+j)*3;N[k]=y*g-z*f;N[k+1]=z*e-x*g;N[k+2]=x*f-y*e}
    const low=rings[0][0][1],tall=rings[R-1][0][1]-low,side=[],from=[0];let whole=0;if(wall)for(let j=0;j<S;j++){let l=0;for(const r of rings){const a=r[j],b=r[(j+1)%S];l=max(l,hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]))}side.push(l);from.push(whole+=l)}
    const ids=new Int32Array(R*(S+1)*4).fill(-1),point=(i,j,s,t,face)=>{ // s, t: which side of the seam this corner belongs to, when there is a seam
      const k=((i*(S+1)+j)*2+(around?0:s))*2+(along?0:t);if(ids[k]>=0)return ids[k];let x=0,y=0,z=0;const fi=face/S|0,fj=face%S;for(const e of along?[i-1,i]:[fi])for(const g of around?[j-1,j]:[fj]){if(e<0||e>=R-1)continue;const q=(e*S+(g+S)%S)*3;x+=N[q];y+=N[q+1];z+=N[q+2]}
      const p=rings[i][j%S],mt=pick(fj,fi);return ids[k]=wall?put(p,x,y,z,open??airOf(p[1],y/(hypot(x,y,z)||1)),mt,around?from[j]:s?0:side[fj],around?whole:side[fj],p[1]-low,tall):put(p,x,y,z,open??airOf(p[1],y/(hypot(x,y,z)||1)),mt)}
    const same=(a,b)=>abs(a[0]-b[0])+abs(a[1]-b[1])+abs(a[2]-b[2])<1e-5
    for(let i=0;i<R-1;i++)for(let j=0;j<S;j++){const f=i*S+j,a=rings[i][j],b=rings[i][(j+1)%S],c=rings[i+1][(j+1)%S],d=rings[i+1][j],A=same(a,b)?-1:0,C=same(c,d)?-1:0;if(A&&C)continue;const p=point(i,j,1,1,f),q=point(i,j+1,0,1,f),r=point(i+1,j+1,0,0,f),s=point(i+1,j,1,0,f);if(!A)tri(p,q,r);if(!C)tri(p,r,s)}
  }
  function cap(ring,mat,down=false,open=null){room(ring.length+1,ring.length*3);let x=0,y=0,z=0;for(const p of ring){x+=p[0];y+=p[1];z+=p[2]}const S=ring.length,b=down?-1:1,c=put([x/S,y/S,z/S],0,b,0,open??airOf(y/S,b),mat),k=n;for(const p of ring)put(p,0,b,0,open??airOf(p[1],b),mat);for(let j=0;j<S;j++)down?tri(c,k+(j+1)%S,k+j):tri(c,k+j,k+(j+1)%S)}
  return {at,loft,cap,done(){const data=U.slice(0,n*STRIDE),index=ix.slice(0,m),p=new Float32Array(data.buffer);n=m=0;return {data,index,p}},get size(){return m/3}}
}
// --- plans, seen from above: [across, toward the middle of the town]
const square=(a,b=a,c=0)=>c?[[a,b-c],[a,c-b],[a-c,-b],[c-a,-b],[-a,c-b],[-a,b-c],[c-a,b],[a-c,b]]:[[a,b],[a,-b],[-a,-b],[-a,b]]
const eight=(a,b=a)=>[[a,b],[a,0],[a,-b],[0,-b],[-a,-b],[-a,0],[-a,b],[0,b]]
const ringOf=(r,n,off=0)=>Array.from({length:n},(_,k)=>[cos((k+off)/n*TAU)*r,-sin((k+off)/n*TAU)*r])
const lift=(plan,h,k=1,u=0,z=0)=>plan.map(([a,b],j)=>[a*k+u,typeof h==='function'?h(j):h,b*k+z])
const unit=a=>{const l=hypot(...a)||1;return a.map(v=>v/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
// Rings along a road through the air. sect: the shape it carries, `wide(k)` how large it is at each step.
const along=(road,sect,wide,ref=[0,0,1])=>road.map((c,i)=>{const p=road[max(0,i-1)],q=road[min(road.length-1,i+1)],t=unit([q[0]-p[0],q[1]-p[1],q[2]-p[2]]),d=dot(ref,t),a=unit(ref.map((v,k)=>v-t[k]*d)),b=cross(t,a),w=wide(i/(road.length-1),i),[x,y]=Array.isArray(w)?w:[w,w];return sect.map(([u,v])=>[0,1,2].map(k=>c[k]+a[k]*u*x+b[k]*v*y))})
const disc=n=>Array.from({length:n},(_,k)=>[cos(k/n*TAU),sin(k/n*TAU)]),plank=[[1,1],[-1,1],[-1,-1],[1,-1]]

export function farTown({key,lots,look,seed=1,phone=false,mid=[144,144],bands=false}){
  const world=worlds.find(w=>w.key===key);if(!world)throw new RangeError('no such world');const C=colours(look),code=c=>c.map(v=>round(255*sqrt(max(0,min(1,v))))),of=(kin,c,o={})=>({kin,rgb:code(c),...o})
  const M={stone:of(KIN.stone,C.stone),plaster:of(KIN.stone,C.plaster),sand:of(KIN.stone,C.sand),floor:of(KIN.stone,C.stone),plain:of(KIN.stone,C.stone,{rose:255}),glass:of(KIN.glass,C.glass),drum:of(KIN.glass,C.glass,{ends:0}),steel:of(KIN.metal,C.metal),bronze:of(KIN.dome,C[4]),patina:of(KIN.dome,C[12]),bell:of(KIN.dome,C[20]),roof:of(KIN.roof,C.roof),paper:of(KIN.paper,C.paper),
    wood:of(KIN.cut,[.2,.1,.05],{lit:255,rose:0,ends:0}),leaf:of(KIN.cut,[.085,.19,.095],{lit:255,rose:255}),leaf2:of(KIN.cut,[.17,.21,.075],{lit:255,rose:255}),rock:of(KIN.cut,[.27,.255,.25],{lit:255,rose:255}),lamp:of(KIN.lantern,C.lantern,{lit:255}),beacon:of(KIN.beacon,C.beacon),screen:of(KIN.screen,C.metal),pier:of(KIN.pier,C.pier),lath:of(KIN.cut,C.plaster,{lit:255,rose:255,ends:0}),red:of(KIN.cut,C.roof,{lit:0,rose:255,ends:0})}
  const K=clay(),{loft,cap,at}=K,name=noise(seed,7,3)*1e6|0,rnd=(i,k)=>noise(i+name,k,seed)
  // --- small words
  const prism=(plan,h0,h1,mat,top=mat,o={})=>{const r=lift(plan,h1,o.taper??1,o.u,o.z);loft([lift(plan,h0,1,o.u,o.z),r],mat,{wall:true,...o});if(top)cap(r,top)}
  const lathe=(u,z,way,n,mat,o={})=>{const c=ringOf(1,n);let from=0;for(let i=1;i<=way.length;i++)if(i===way.length||way[i][2]){const l=way.slice(from,i+(i<way.length?1:0));if(l.length>1)loft(l.map(([r,h])=>lift(c,h,r,u,z)),way[from][2]??mat,{around:true,along:true,...o});from=i}} // a third word in a step starts a new skin there
  const pole=(a,b,r,mat,n=6,r1=r)=>loft(along([a,b],disc(n),k=>lerp(r,r1,k),abs(b[1]-a[1])<.1*hypot(b[0]-a[0],b[2]-a[2])?[0,1,0]:[0,0,1]),mat,{around:true})
  const ball=(u,h,z,r,mat,n=8,ry=r)=>lathe(u,z,Array.from({length:n/2+1},(_,i)=>[sin(i/(n/2)*PI)*r,h-cos(i/(n/2)*PI)*ry]),n,mat,{open:.9})
  const cloud=(u,h,z,a,b,c,s,mat,n=10,rows=5)=>loft(Array.from({length:rows+1},(_,i)=>{const t=i/rows*PI;return Array.from({length:n},(_,k)=>{const g=k/n*TAU,e=1+.12*sin(2*g+s*1.7+i*.5)+.09*sin(3*g+s*2.9-i*.8)+.05*sin(5*g+s*4.1),y=-cos(t);return [u+cos(g)*sin(t)*a*e,h+(y<0?y*.55:y)*b,z-sin(g)*sin(t)*c*e]})}),mat,{around:true,along:true})
  // A roof with straight hips: soffit, edge, slopes to a ridge.
  const hip=(a,b,h0,h1,out,mat=M.roof,u=0,z=0,far=false)=>{const s=square(a,b),e=square(a+out,b+out),r=square(max(.05,a-b),max(.05,b-a));loft(far?[lift(s,h0-.1,1,u,z),lift(e,h0,1,u,z),lift(r,h1,1,u,z)]:[lift(s,h0-.1,1,u,z),lift(e,h0-.1,1,u,z),lift(e,h0+.35,1,u,z),lift(r,h1,1,u,z)],mat)}
  // A roof that hangs: low in the middle of each side, lifted at the corners, drawn in to what stands on it.
  const sweep=(a,h0,out,up,h1,b,fine=0,mat=M.roof)=>{const s=eight(a),e=eight(a+out),lip=d=>j=>h0+d+(j&1?0:up);loft(fine===2?[lift(s,h0+.25),lift(e,lip(.38))]:[lift(s,h0+.25),lift(e,lip(0)),lift(e,lip(.38))],mat,{open:.75});const m=k=>eight(lerp(a+out,b,k)),rows=fine===2?[1]:fine?[.55,1]:[.35,.7,1];loft([lift(e,lip(.38)),...rows.map(k=>lift(m(k),j=>lerp(h0+.38+(j&1?0:up),h1,k*k*.55+k*.45)))],mat,{along:true})}
  const spire=(u,z,h0,h1,r,mat,fine,tip=M.bell)=>lathe(u,z,[[r,h0],[r*.42,lerp(h0,h1,.28)],[r*.20,lerp(h0,h1,.6)],[.12,h1]],fine?8:5,mat)
  const mast=(u,z,h0,h1,light=true)=>{pole([u,h0,z],[u,h1,z],.42,M.steel,5,.16);if(light)ball(u,h1+.3,z,.75,M.beacon,6)}
  // The ground each stands on, 2.6 m out of the water: cut stone, or in Lantern Reach a rock.
  const quay=(w,fine,i,drum=false)=>{if(key==='lantern'){const n=fine>1?7:11,q=Array.from({length:n},(_,k)=>{const r=w*(.60+.13*rnd(i,k+20));return [cos(k/n*TAU)*r,-sin(k/n*TAU)*r]});loft([lift(q,-6,1.16),lift(q,.4,1.03),lift(q,2,.96)],M.rock,{around:true,along:true});cap(lift(q,2.6,.86),M.rock);loft([lift(q,2,.96),lift(q,2.6,.86)],M.rock,{around:true})}
    else{const q=drum?ringOf(w*.60,fine>1?phone?6:8:fine?12:16):square(w*.62,w*.62,fine>1?0:w*.05);if(fine>1)prism(q,-4,2.6,M.pier,M.floor,{around:drum});else{loft([lift(q,-6),lift(q,2.35)],M.pier,{wall:true,around:drum});const t=lift(q,2.6,.985);loft([lift(q,2.35),t],M.floor,{around:drum});cap(t,M.floor)}}}

  // --- the houses. fine: 0 near, 1 further, 2 far. Everything stays inside the width and the height the town keeps for it.
  const houses={
    spark(L,i,fine){const w=L.w,h=L.h,r=k=>rnd(i,k)
      if(!L.kind){at.lit=.16+.4*r(1);const two=fine<2&&w>21&&r(2)<.75,wall=[M.stone,M.plaster,M.sand][floor(r(3)*3)],n=two?2:1,a=w/2/n*.94,b=w/2*(two?.80:.90)
        for(let k=0;k<n;k++){const u=two?(k-.5)*w*.94:0,rise=min(a,b)*(.72+.25*r(6+k)),top=max(7,h*(k===(r(4)<.5?0:1)||!two?1:.70+.18*r(5))-rise);at.own=noise(i,k,9)*255|0;prism(square(a,b),2.6,top,two&&k?[M.plaster,M.sand,M.stone][floor(r(8)*3)]:wall,null,{u});hip(a,b,top,top+rise,.7,M.roof,u,0,fine>1)
          if(!fine){const c=lift(square(.8),top+rise*.45,1,u+a*.4,-b*.2);loft([c,lift(square(.8),top+rise+1.4,1,u+a*.4,-b*.2)],M.stone);cap(lift(square(.95),top+rise+1.4,1,u+a*.4,-b*.2),M.stone)}}
        return}
      at.lit=.22+.38*r(1);const glass=L.kind===1,round_=glass&&r(2)<.30,steps=glass?[[0,.5,1],[.5,.84,.76],[.84,1,.5]]:[[0,.3,1],[.3,.93,.7],[.93,1,.34]],n=fine>1?8:fine?12:16,cut=w*(fine>1?0:.07+.05*r(3)),face=glass?round_?M.drum:M.glass:M.steel,wall=fine>1||round_?face:j=>j&1?M.steel:face
      prism(round_?ringOf(w*.52,n):square(w*.5,w*.5,cut),2.6,8.2,M.stone,M.floor,{around:round_});for(const [a,b,k] of steps){const r_=w*.5*k*.96,h0=max(8.2,h*a),h1=h*b,plan=round_?ringOf(r_,n):square(r_,r_,cut*k),last=b===1;if(h1-h0<(last?1:2.6))continue
        prism(plan,h0,h1-(last?0:1.5),wall,null,{around:round_});if(!last){const e=round_?ringOf(r_*1.03,n):square(r_*1.03,r_*1.03,cut*k);loft([lift(plan,h1-1.6),lift(e,h1-1.2),lift(e,h1)],M.bronze,{around:round_});cap(lift(e,h1),M.floor)}
        else{const t=lift(plan,h1+r_*.32,.62);loft([lift(plan,h1,1.04),t],glass?M.patina:M.bronze,{around:round_});cap(t,M.bronze);if(fine<2&&h>58)mast(0,0,h1+r_*.3,h1+r_*.3+7+h*.07,true)}}
    },
    lantern(L,i,fine){const w=L.w,h=L.h,r=k=>rnd(i,k)
      if(L.kind===3){const n=fine>1?7:10,m=fine>1?3:5,stone=Array.from({length:m+1},(_,q)=>{const t=q/m;return Array.from({length:n},(_,k)=>{const g=k/n*TAU,e=w*.5*(1-.45*t)*(.92+.10*sin(2*g+i*1.9+t*2)+.07*sin(3*g+i*.7-t*3));return [cos(g)*e,lerp(-3,h*.62,t),-sin(g)*e]})});loft(stone,M.rock,{around:true,along:true});cap(stone[m],M.leaf)
        const c=fine>1?phone?1:2:fine?4:6;for(let k=0;k<c;k++){const g=k*2.4+r(9)*6,o=k?w*.24:0,e=w*(k?.20+.08*r(20+k):.30),y=h*(k?.58+.22*r(30+k):.82);cloud(cos(g)*o,y,sin(g)*o,e,h*(k?.10:.16)+1.5,e,i+k,k%3===1?M.leaf2:M.leaf,fine>1?6:9,fine>1?3:4)}return}
      at.lit=.35+.4*r(1);const tall=L.kind===1,half=k=>w*.5*(tall?.76*(1-.55*k):.80-.26*k),out=k=>w*.5*(tall?1.12*(1-.55*k):1.10-.3*k),crown=min(h*.34,3.2+w*(tall?.14:.24)),n=max(1,round((h-2.6-crown)/(fine>1?phone?13:9:tall?6:5.4))),s=(h-2.6-crown)/n
      for(let k=0;k<n;k++){const y=2.6+s*k,a=half((y+s*.4)/h),b=k<n-1?half((y+s*1.4)/h):.25,e=out((y+s)/h),top=k===n-1,lid=y+s*(fine>1?.72:.70);prism(square(a),y-(k?.6:0),lid+.3,M.paper,null);sweep(a,lid,max(1,e-a),fine>1?.3:.55+.03*w,top?h-crown*.30:y+s+.15,b,fine)
        if(!fine)for(const [p,q] of [[1,1],[-1,1]])ball(p*e*.96,lid-.75,q*e*.96,.55,M.lamp,6,.68)}
      spire(0,0,h-crown*.34,h+1.5,.75,M.bronze,!fine)},
    bell(L,i,fine){const w=L.w,h=L.h,r=k=>rnd(i,k),n=fine>1?phone?6:8:fine?12:18,rows=fine>1?[0,.55,1]:fine?[0,.35,.7,1]:[0,.2,.4,.6,.8,1],flat=r(2)<.3,drum=(k,off=0)=>flat?ringOf(k,8,.5):ringOf(k,n),o={around:!flat};at.lit=.16+.36*r(1)
      const dome=(rad,h0,tall,mat)=>{loft(rows.map(t=>lift(drum(rad),h0+tall*sin(t*PI/2),max(.02,cos(t*PI/2)))),mat,{around:!flat,along:true});if(!fine)lathe(0,0,[[.55,h0+tall-.2],[.3,h0+tall+.7],[.75,h0+tall+1.3],[.3,h0+tall+1.9],[.06,h0+tall+3.2]],6,M.bell)},ledge=(rad,h0,d,mat)=>{const a=drum(rad),b=drum(rad+.55);loft([lift(a,h0-.3),lift(b,h0),lift(b,h0+d)],mat,o);cap(lift(b,h0+d),M.floor)},wall=[M.stone,M.sand,M.plaster][floor(r(3)*3)]
      if(L.kind===0){const rad=w*.47,top=max(6.5,h-w*.44);prism(drum(rad),2.6,top,wall,null,o);if(fine<2)ledge(rad,top-.2,.9,wall);dome(rad*(fine<2?.92:1),top+(fine<2?.6:0),h-top-.6,L.tone<.5?M.patina:M.bronze)}
      else if(L.kind===1){const a=w*.36,b=w*.42,c=fine>1?0:a*.16,y1=h*.70,y2=h*.86;prism(square(a,a,c),2.6,y1,wall,null);const e=square(b,b,fine>1?0:c*1.2);loft([lift(square(a,a,c),y1-.8),lift(e,y1+.4),lift(e,y1+1.5)],M.bronze);cap(lift(e,y1+1.5),M.floor)
        if(fine>1)prism(square(b*.80),y1+1.5,y2+.3,M.wood,null);else{for(const [p,q] of [[1,1],[1,-1],[-1,-1],[-1,1]])prism(square(b*.13),y1+1.5,y2+.3,M.pier,null,{u:p*b*.78,z:q*b*.78});const t=y2-.4,d=(y2-y1)*.62;lathe(0,0,[[b*.50,t-d],[b*.40,t-d*.8],[b*.27,t-d*.35],[b*.20,t-d*.08],[0,t]],fine?8:14,M.bell)}
        const s=eight(b*.9),x=eight(b*1.16);loft([lift(s,y2+.3),lift(x,j=>y2-.1+(j&1?0:.7)),lift(x,j=>y2+.5+(j&1?0:.7))],M.patina);loft([lift(x,j=>y2+.5+(j&1?0:.7)),lift(eight(b*.55),lerp(y2,h,.36)),lift(eight(b*.2),lerp(y2,h,.72)),lift(eight(.1),h)],M.patina,{along:true})}
      else{const m=4;for(let k=0;k<m;k++){const rad=w*.48*(1-.24*k),h0=max(2.6,h*k/m),h1=h*(k+1)/m;if(h1-h0<1)continue;prism(drum(rad),h0,h1-(k<m-1&&fine<2?.9:0),wall,fine>1&&k<m-1?M.floor:null,o);if(k<m-1&&fine>1)continue;if(k<m-1){const e=drum(rad+.45);loft([lift(drum(rad),h1-1.2),lift(e,h1-.9),lift(e,h1)],M.patina,o);cap(lift(e,h1),M.floor)}else dome(rad*1.06,h1-.5,rad*.62,M.patina)}}}
  }

  // --- the great things that tell you where you are. The same questions as in skyline.mjs, answered with curves.
  const cottage=(u,z,h0,a,b,h1,roof,wall=M.plaster)=>{prism(square(a,b),h0,h1,wall,null,{u,z});hip(a,b,h1,h1+roof,1,M.roof,u,z)}
  const N8=phone?8:12,steps=n=>Array.from({length:n+1},(_,i)=>i/n)
  const great={
    spark:[
      ()=>{for(const s of [-1,1]){const x=121*s;prism(square(37,26,3),-8,11,M.plain,null,{u:x});prism(square(38,27,3),11,16,M.bronze,M.floor,{u:x}) // two horns that nearly meet, and between them the arc
          const mid_=k=>122-94*k*k*k,t=k=>17-11*k,road=steps(phone?16:26).map(k=>[s*mid_(k*.955),270*k*.955,0]),sect=[[1,.55],[.55,1],[-.55,1],[-1,.55],[-1,-.55],[-.55,-1],[.55,-1],[1,-.55]];loft(along(road,sect,k=>[t(k)*.9,t(k)]),M.steel,{along:true})
          for(let v=50;v<255;v+=50){const k=v/270,d=.016;loft(along([k-d,k+d].map(q=>[s*mid_(q),270*q,0]),sect,()=>[t(k)*.9+1.2,t(k)+1.2]),M.bronze)}
          const lit=steps(phone?12:20).map(k=>{const q=.17+.76*k;return [s*(mid_(q)-t(q)*1.02),270*q,0]});loft(along(lit,plank,()=>[2.2,.5]),M.screen,{wall:true})
          const q=.955,e=[s*mid_(q),270*q,0];ball(e[0],e[1]+3,0,8.5,M.bell,phone?8:12,9)}},
      ()=>{prism(square(100,32,3),-6,11,M.pier,M.floor);for(const z of [-20,20]){for(const s of [-1,1])pole([58*s,8,z],[0,98,z],4.6,M.wood,8,3.6);pole([-34,48,z],[34,48,z],2.6,M.wood,6);ball(0,98,z*.98,8,M.bronze,10)} // the mill
        at.lit=.45;prism(square(18,15),11,46,M.sand,null,{u:88,z:-6});hip(18,15,46,66,2.2,M.roof,88,-6);prism(square(9,12),11,30,M.plaster,null,{u:-86,z:0});hip(9,12,30,40,1.4,M.roof,-86,0)},
      ()=>{hill(120,58,(u,z)=>66*(1-u*u/14400-z*z/3700),M.rock,3);at.lit=.4;for(let k=0;k<(phone?22:40);k++){const u=(noise(k,1,5)-.5)*196,z=(noise(k,2,5)-.18)*62,h=66*(1-u*u/14400-z*z/3700);if(h<9)continue;at.own=noise(k,8,1)*255|0;cottage(u,z,h-9,4+3*noise(k,3,5),4+2*noise(k,4,5),h+4+5*noise(k,5,5),3.6,[M.stone,M.plaster,M.sand][k%3])}
        for(const [i,[x,y,h,w]] of [[0,0,262,15],[-34,12,196,11],[38,8,212,11],[-74,4,140,10],[76,-4,152,10]].entries()){at.own=i*40+9;at.lit=.35;const top=h*.72,p=square(w,w,w*.22),q=square(w+3,w+3,w*.26);prism(p,10,top,M.sand,null,{u:x,z:y});loft([lift(p,top-3,1,x,y),lift(q,top,1,x,y),lift(q,top+5,1,x,y)],M.bronze);cap(lift(q,top+5,1,x,y),M.floor);const s=square(w*.92,w*.92,w*.24);loft([[1,top+5],[.86,lerp(top,h,.25)],[.56,lerp(top,h,.55)],[.26,lerp(top,h,.82)],[.04,h]].map(([k,y_])=>lift(s,y_,k,x,y)),M.patina,{along:true});ball(x,h+1,y,2,M.bell,8,3)}},
      ()=>{prism(ringOf(40,24),-6,6,M.pier,M.floor,{around:true});at.lit=.62;prism(ringOf(28,20),6,20,M.plain,M.floor,{around:true});prism(ringOf(13,16),20,262,M.drum,null,{around:true}) // a stair for giants, wound round a tower of glass
        const turns=258/58,n=phone?70:120,big=v=>30+40*Math.pow((v/280),2),rows=steps(n).map(k=>{const v=8+k*250,g=(v/58-.17)*TAU,r=big(v),a=[cos(g),sin(g)],p=(r_,y)=>[a[0]*r_,v+y,-a[1]*r_];return [p(11,-7),p(r-1,-3.4),p(r,-2.4),p(r,2.4),p(r-1,3.4),p(11,7)]});loft(rows.map(r=>[...r].reverse()),j=>j===2?M.screen:j===1||j===3?M.bell:M.bronze,{along:true})
        lathe(0,0,[[15,258],[17,262,M.bell],[17,265],[10,266,M.lamp],[10,276],[6,281,M.bell],[.5,290]],16,M.bronze)}
    ],
    lantern:[
      ()=>{const n=phone?18:30,m=12;loft(steps(n).map((k,i)=>{const g=k*PI,o=[130*cos(g),172*sin(g)],q=[78.7*cos(g),120*sin(g)],c=[(o[0]+q[0])/2,(o[1]+q[1])/2],e=hypot(o[0]-q[0],o[1]-q[1])/2,d=unit([o[0]-q[0],o[1]-q[1],0]);return Array.from({length:m},(_,j)=>{const a=j/m*TAU,w_=k*PI*130/9,b=1+.09*sin(w_*.42+a*2)+.07*sin(w_*.95-a*3+1)+.03*sin(w_*1.7+a*5),r=cos(a)*e*b,z=sin(a)*(26+3*sin(w_*.55+a*2)+2*sin(w_*1.2-a));return [c[0]+d[0]*r,c[1]+d[1]*r-(k===0||k===1?10:0),z]}).reverse()}),M.rock,{around:true,along:true})
        for(let k=0;k<(phone?16:28);k++){const g=.5+noise(k,1,8)*2.15,u=128*cos(g),v=171*sin(g);if(abs(u)<30)continue;const e=11+11*noise(k,2,8);cloud(u,v+1,(noise(k,3,8)-.5)*34,e,e*.55,e*.95,k,k%3?M.leaf:M.leaf2,8,4)}for(const s of [-1,1])cloud(s*104,8,8,24,16,20,s+9,M.rock,9,4)
        pagoda(0,0,162,[[25,13],[18,12],[12,11]],8,20)},
      ()=>{hill(100,50,(u,z)=>88*(1-Math.pow((u+14),2)/8100-z*z/2600),M.rock,8);for(let k=0;k<(phone?10:18);k++){const u=-14+(noise(k,1,3)-.5)*150,z=(noise(k,2,3)-.25)*62,h=88*(1-Math.pow((u+14),2)/8100-z*z/2600);if(h<12||hypot(u,z)<24||hypot(u+58,z-10)<20)continue;const e=7+6*noise(k,4,3);cloud(u,h+3,z,e,e*.7,e,k,k%2?M.leaf:M.leaf2,8,4)}
        const R=v=>17-.045*(v-80);lathe(0,0,[[23,70,M.lath],[19,84],[R(96),96,M.red],[R(112),112,M.lath],[R(142),142,M.red],[R(158),158,M.lath],[R(188),188,M.red],[R(204),204],[17,205,M.bronze],[20,207],[20,211],[10,212,M.lamp],[10,227],[17,226,M.patina],[15,230],[7,238],[1,245],[.3,252]],phone?14:20,M.lath);at.lit=.6;prism(square(14,11),40,58,M.plaster,null,{u:-58,z:10});hip(14,11,58,70,2,M.roof,-58,10)},
      ()=>{const x=v=>{const u=v/330,s=sin(u*TAU);return 24*s};loft(along(steps(phone?12:20).map(k=>[x(k*182),k*182-4,0]),disc(N8),(k,i)=>{const v=k*182;return (13-.035*v+(v<30?(30-v)*.55:0))*(.92+.16*noise(i,2,2))}),M.wood,{around:true,along:true});cloud(0,4,0,46,13,38,3,M.rock,12,4)
        for(const [i,[a,b,w,h]] of [[4,214,66,17],[-66,168,42,14],[70,152,42,14],[-46,110,30,11],[48,96,28,10]].entries()){const y=b-42,p=[x(y),y,0],q=[lerp(p[0],a,.55),b-22,0],e=[a,b-3,0];loft(along([p,q,e],disc(6),k=>5.4-3*k),M.wood,{around:true,along:true});const m=phone?4:8;cloud(a,b,0,w*.74,h*1.1,w*.52,i+2,M.leaf,12,5);for(let k=0;k<m;k++){const g=k/m*TAU+i;cloud(a+cos(g)*w*.58,b+h*(.1+.45*noise(k,i,6))-3,sin(g)*w*.36,w*(.30+.13*noise(k,i,7)),h*.72,w*.30,i*9+k,k%3?M.leaf:M.leaf2,8,4)}
          if(b>100)for(let k=-2;k<=2;k++){const u=a+k*w*.36,l=7+6*noise(k+3,i,2);pole([u,b-h*.3,3],[u,b-h*.5-l,3],.3,M.wood,4);ball(u,b-h*.5-l-2.6,3,2.4,M.lamp,8,3)}}},
      ()=>{prism(square(58,58,6),-6,9,M.pier,null);prism(square(55,55,6),9,14,M.plain,M.floor);pagoda(0,0,14,Array.from({length:9},(_,t)=>[47-3.7*t-7,24]),16,34)}
    ],
    bell:[
      ()=>{lathe(0,0,[[44,-6,M.stone],[40,0],[33,9],[33,10,M.bronze],[31,14],[29,15,M.stone],[22,26],[22,27,M.bronze],[17,30]],phone?16:24,M.stone);const sect=[[1,.7],[.7,1],[-.7,1],[-1,.7],[-1,-.7],[-.7,-1],[.7,-1],[1,-.7]];loft(along([[0,26,0],[0,50,0],[0,80,0],[0,92,0]],sect,k=>[11.4,13+7*k*k*k]),M.bronze,{along:true}) // a tuning fork
        const road=[[-86,298,0],[-86,256,0],[-86,214,0],...steps(phone?14:24).map(k=>{const g=PI+k*PI;return [86*cos(g),174+86*sin(g),0]}),[86,214,0],[86,256,0],[86,298,0]];const r=along(road,sect,()=>[12,14]);loft(r,M.bronze,{along:true})
        for(const s of [-1,1]){for(const v of [186,228,270])loft(along([[86*s,v,0],[86*s,v+7,0]],sect,()=>[13.2,15.2]),M.patina);const p=ringOf(1,12);loft([[8,291.8],[17,292],[17,297],[13,303],[5,308],[.2,309]].map(([k,h])=>lift(p,h,k,86*s,0)),M.bell,{around:true,along:true})}},
      ()=>{for(const s of [-1,1]){prism(square(20,38,3),-6,7,M.pier,null,{u:104*s});prism(square(21,39,3),7,10,M.plain,M.floor,{u:104*s});for(const z of [-23.5,23.5]){loft(along(steps(6).map(k=>[s*lerp(114,34,k),212*k,z]),plank,()=>[7,8]),M.stone,{along:true});for(let v=36;v<200;v+=36){const k=v/212;loft(along([k-.018,k+.018].map(q=>[s*lerp(114,34,q),212*q,z]),plank,()=>[8.1,9.1]),M.bronze)}}pole([s*70,116,-23.5],[s*70,116,23.5],3.6,M.bronze,6)}
        prism(square(58,30,3),202,216,M.bronze,null);const e=[66,36];loft([lift(square(56,29),216),lift(square(...e),215.4),lift(square(...e),217),lift(square(50,20),222),lift(square(40,8),230),lift(square(36,.3),236)],M.patina)},
      ()=>{at.lit=.45;prism(square(132,24,2),-6,20,M.plain,null);prism(square(133,25,2),20,26,M.bronze,M.floor);for(let i=0;i<9;i++){const h=270*(1-.105*i+.0025*i*i),u=-115.5+29*i,m=i%2?M.patina:M.bronze;lathe(u,0,[[13,24,M.bell],[13,29],[10.6,31,m],[10.6,h-9],[10.9,h-7,M.bell],[13,h-1.5],[13,h],[9.5,h],[9.5,h-7]],phone?12:18,m) // an organ for the wind
          const y=51;loft([lift(square(6,.1),y-7,1,u,10.7),lift(square(5.4,2.4),y-3,1,u,10.2)],M.bell);cap(lift(square(6.2,1.2),y-6.8,1,u,10.6),M.wood)}prism(square(124,3.4),75,81,M.patina,M.patina,{z:12})},
      ()=>{prism(square(70,34,3),-6,10,M.plain,M.floor);const n=phone?28:52,m=phone?6:10,c0=-.70,pt=(i,j,back)=>{const c=lerp(c0,-c0,i/n),d=(c+1)*4.5,e=(d-floor(d))*2-1,a=c,u=a,v=1-abs(a),l=hypot(u,v),lip=214*(1-.13*e*e),r=lerp(9,lip,j/m),z=-34*r*r/46000+10+9*(1-e*e)*min(1,r/60);return [u/l*r,v/l*r+3,z+(back?-6.5:6.5)*(1-.45*j/m)]} // a shell, open to the town
        const row=back=>Array.from({length:n+1},(_,i)=>Array.from({length:m+1},(_,j)=>pt(i,j,back))),A=row(false),B=row(true);loft(Array.from({length:n+1},(_,i)=>[...B[i],...[...A[i]].reverse()]),j=>j===m?M.bell:j<m?M.bronze:(j-m-1)%4===3?M.bronze:M.patina,{along:true})
        lathe(0,20,[[20,8,M.bronze],[17,14],[9,20],[.2,23]],16,M.bronze)
        for(let i=1;i<8;i++){const c=i/4.5-1+0;if(abs(c)>.7)continue;const v=1-abs(c),l=hypot(c,v),road=steps(6).map(k=>{const r=lerp(52,184,k);return [c/l*r,v/l*r+3,-34*r*r/46000+10+6.5*(1-.45*r/214)+.8]});loft(along(road,plank,()=>[.7,1.5]),M.lamp,{along:true})}}
    ]
  }
  function hill(a,b,f,mat,s){const n=phone?18:28,rows=phone?6:9;loft([...steps(rows)].map(k=>Array.from({length:n},(_,j)=>{const g=j/n*TAU,r=(1-k)*(1+.05*sin(3*g+s)+.035*sin(5*g+s*2+k*3)),u=cos(g)*a*r,z=-sin(g)*b*r,h=k===0?-6:max(-2,f(u,z)+(1-k)*(3.2*sin(4*g+k*7+s)+2.2*sin(7*g-k*9+s*3)));return [u,h,z]})),mat,{around:true,along:true})}
  function pagoda(u,z,h0,tiers,roof,crown){let y=h0;at.lit=.6;const X=at.x,Z=at.z;at.x+=at.fz*u+at.fx*z;at.z+=at.fz*z-at.fx*u;for(const [t,[a,s]] of tiers.entries()){const last=t===tiers.length-1,b=last?a*.35:tiers[t+1][0],lid=y+s*.66;at.own=t*23+7;prism(square(a),y-.8,lid+.6,M.paper,null);sweep(a,lid,roof*(1-.35*t/tiers.length),2.2,last?y+s+6:y+s+.2,b,0)
      if(!phone||t%2===0)for(const [p,q] of [[1,1],[-1,1],[1,-1],[-1,-1]]){const e=a+roof*(1-.35*t/tiers.length)-1;ball(p*e,lid-1.8,q*e,1.7,M.lamp,8,2.2)}y+=s}
    lathe(0,0,[[tiers.at(-1)[0]*.36,y+5.5],[4,y+9],[2.4,y+crown*.5],[3.6,y+crown*.56],[1.6,y+crown*.64],[.3,y+crown]],10,M.bronze);at.x=X;at.z=Z}
  // What turns: the wheel of the mill, and the great bell with its clapper.
  const turning_={spark:{1:()=>{const o=98,sec=(r0,r1,d)=>steps(phone?32:48).map(k=>{const g=k*TAU;return [[r0,-d],[r0,d],[r1,d],[r1,-d]].map(([r,z])=>[cos(g)*r,o+sin(g)*r,z])});loft(sec(69,80,10),M.red);loft(sec(66.5,69,11),M.bronze);for(let i=0;i<12;i++){const g=i/12*TAU,c=cos(g),s=sin(g);pole([c*8,o+s*8,0],[c*68,o+s*68,0],4.2,M.wood,6,3);const a=[-s,c];loft([80,92].map((r,k)=>[[1,1],[1,-1],[-1,-1],[-1,1]].map(([p,q])=>[c*r+a[0]*p*(k?11:7),o+s*r+a[1]*p*(k?11:7),q*10]).reverse()),M.bronze);cap([[1,1],[1,-1],[-1,-1],[-1,1]].map(([p,q])=>[c*92+a[0]*p*11,o+s*92+a[1]*p*11,q*10]).reverse(),M.bronze)}for(const z of [-1,1])ball(0,o,z*6,13,M.bronze,12,13)}},
    bell:{1:()=>{const p=[[8,202],[8,192],[19,188],[21,180]],q=steps(10).slice(1).map(t=>[17+13*lerp(.12,1,t)+18*Math.pow(lerp(.12,1,t),4),202-112*lerp(.12,1,t)]);lathe(0,0,[[.2,178,M.bronze],[14,176],...q.slice(1).map(([r,h])=>[r-3,h]),...[...q].reverse().map((a,i)=>i?a:[...a,M.bell]),...[...p].reverse(),[.2,203]],phone?18:30,M.bronze);pole([0,190,0],[0,84,0],2.4,M.bronze,8);ball(0,82,0,11,M.bell,12);const e=q.at(-3);lathe(0,0,[[e[0]+.2,e[1]-1],[e[0]+1.4,e[1]],[e[0]+1,e[1]+7],[e[0]-1.2,e[1]+8]],phone?18:30,M.bronze)}}}

  // --- set them out. One heap for each twelfth of the way round, so what is behind you is never sent to the card.
  const R=world.R,parts=[],turning=[],box=p=>{const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=0;i<p.length;i+=8){const x=p[i]-mid[0],z=p[i+2]-mid[1],y=sqrt(max(1,R*R-x*x-z*z)),h=p[i+1],q=[p[i]+x/R*h,-(x*x+z*z)/(R+y)+y/R*h,p[i+2]+z/R*h];for(let k=0;k<3;k++){b[k]=min(b[k],q[k]);b[k+3]=max(b[k+3],q[k])}}return b},finish=(extra={})=>{const {data,index,p}=K.done();if(index.length)return {data,index,box:box(p),...extra}}
  const stand=(x,z,dx,dz)=>{at.x=mid[0]+x;at.z=mid[1]+z;at.fx=-dx;at.fz=-dz},way=(x,z)=>floor((Math.atan2(z,x)/TAU+1)%1*WAYS),near=phone?280:480,mid_=phone?460:900
  const heap=Array.from({length:WAYS*(bands?3:1)},()=>[]);lots.forEach((L,i)=>heap[way(L.x,L.z)+(bands?WAYS*((L.far>510)+(L.far>930)):0)].push(i));const marks=landmarks[key].map((m,i)=>({i,x:m.toward[0]*m.far,z:m.toward[1]*m.far,dir:m.toward}))
  heap.forEach((l,k)=>{for(const m of marks)if(way(m.x,m.z)===k){stand(m.x,m.z,...m.dir);at.own=m.i*50+20;at.lit=.4;great[key][m.i]()}for(const i of l){const L=lots[i],fine=L.far<near?0:L.far<mid_?1:2;stand(L.x,L.z,...L.dir);at.own=noise(i,3,seed)*255|0;quay(L.w,fine,i,key==='bell'&&L.kind!==1);houses[key](L,i,fine)}const p=finish();if(p)parts.push(p)})
  for(const m of marks){const f=turning_[key]?.[m.i];if(!f)continue;stand(m.x,m.z,...m.dir);at.own=7;f();const h=key==='spark'?98:202;turning.push(finish({i:m.i,pin:[at.x,h,at.z],across:[at.fz,-at.fx]}))}
  return {parts,turning,globe:[mid[0],mid[1],R],triangles:[...parts,...turning].reduce((n,p)=>n+p.index.length/3,0)}
}
