// Reusable die set. A jig carries a physical coordinate frame, not Euler
// rotations. Every shell, pin and light remains attached in any camera view.
import {figures} from '../books/figure-dies.mjs'
const {sin,cos,PI,abs,max,min,sqrt,sign,pow}=Math
const TAU=PI*2
function die(rows,n=14,round=1,ridge=0,facet=0){
  const points=[],uv=[],shade=[],indices=[]
  const f=x=>sign(x)*pow(abs(x),round)
  // Each row is height, width, depth, centre drift, tint, forward rake.
  for(let j=0;j<rows.length;j++){
    const [y,w,d=w,z=0,tone=1,rake=0]=rows[j]
    for(let i=0;i<n;i++){
       const ang=i/n*TAU,u=sin(ang),v=cos(ang)
       const k=Math.pow(max(0,v),(12*round))
       const dim=tone*(1+facet*cos(ang*4))*(v<0?.91:1)
       points.push(.5*w*f(u),y+rake*v,z+.5*d*(f(v)+ridge*k))
       shade.push(dim,dim,dim);uv.push(i/n,j/(rows.length-1))
       if(j>0){
          const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n
          indices.push(a,b,a+n,b,b+n,a+n)
       }
    }
  }
  const end=(rows.length-1)*n
  for(let i=1;i<n-1;i++)indices.push(0,i+1,i,end,end+i,end+i+1)
  // The same weighted vertex normals used by the original round dies.
  const vertices=new Float32Array(points.length/3*7)
  for(let a=0;a<points.length;a+=3){
     const k=a/3*7
     vertices[k]=points[a];vertices[k+1]=points[a+1];vertices[k+2]=points[a+2];vertices[k+6]=shade[a]
  }
  for(let k=0;k<indices.length;k+=3){
    const a=7*indices[k],b=7*indices[k+1],c=7*indices[k+2]
    const x=vertices[b]-vertices[a],y=vertices[b+1]-vertices[a+1],z=vertices[b+2]-vertices[a+2]
    const u=vertices[c]-vertices[a],v=vertices[c+1]-vertices[a+1],w=vertices[c+2]-vertices[a+2]
    for(const n of [a,b,c]){vertices[n+3]+=y*w-z*v;vertices[n+4]+=z*u-x*w;vertices[n+5]+=x*v-y*u}
  }
  for(let i=3;i<vertices.length;i+=7){
    const inv=1/(Math.hypot(vertices[i],vertices[i+1],vertices[i+2])||1)
    vertices[i]*=inv;vertices[i+1]*=inv;vertices[i+2]*=inv
  }
  return {vertices,indices:new Uint16Array(indices),rings:n}
}
export const machines={
 beam:()=>die([[-.5,1],[.5,1]],8,.17),
 petal:()=>die([[-.5,.61,.64,-.012,.51,.034],[-.481,.87,.81,0,.79,.026],[-.396,1,.974,0,1,.007],
    [-.18,.974,1,.03,1.07],[.23,.801,.854,.024,.98,-.033],[.404,.694,.761,.02,1.11,-.052],[.46,.483,.527,.022,.76,-.04]],14,.812,.102,.067),
 shield:()=>die([[-.48,.25,.29,0,.63,.07],[-.403,.65,.64,0,.973,.055],[-.216,.871,.897,0,1],
    [.23,1,1,0,1,.03],[.413,.928,.91,0,1.12,.054],[.48,.731,.721,0,.74,.025]],16,.691,.134,.033),
 flange:()=>die([[-.5,.931,.932,0,.683],[-.45,1,1,0,1.131],[.435,1,1],[.5,.921,.921,0,.923]],12,.618,.01),
 cap:()=>die([[-.498,.735,.68,0,.741],[-.37,.97,.947,0,1.108],[-.13,1,1,0,1],
    [.265,.923,.942,0,.97],[.43,.7,.75,0,1],[.492,.43,.5,0,1.132]],18,.708,.062,.069),
 pearl:()=>die(Array.from({length:10},(_,i)=>{const a=(i/9-.5)*PI;return [.5*sin(a),max(.02,cos(a))]}),16),
 axle:()=>die([[-.5,.858],[-.448,1],[.421,1],[.5,.884]],16),
 pin:()=>die([[-.5,1],[.5,1]],8),
 seal:()=>die([[-.5,.705],[-.43,1],[.429,1],[.5,.722]],10,.56),
 lens:()=>die([[-.5,.72,.78,0,.9],[-.25,1,1],[.33,.982,.997],[.5,.81,.86]],12,.604,.065),
 fast:()=>die([[-.5,.781,.826],[.12,1,1],[.5,.66,.677]],7,.794),
 prism:()=>die([[-.5,1],[.49,1],[.5,.66]],8),
 thorn:()=>die([[-.5,1,1,0,.784],[-.34,.973,.923],[.19,.47,.613,0,1.11],[.5,.07,.11]],9,.61,.166,.08)
}
export const forms={...machines,...figures} // people: faces, hair, cloth and what they carry. No name may be used twice.
