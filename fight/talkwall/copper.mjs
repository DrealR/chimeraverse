// Same curves as the large impression, cut once into coloured triangles.
// The card can fill the many dark inches between the letters without a lookup.
import {W,H,rim} from './enamel.mjs'
import {hash} from '../build.mjs'
const {cos,sin,PI,floor,min,max}=Math
const lerp=(a,b,k)=>a+(b-a)*k
const linear=color=>[16,8,0].map(n=>Math.pow(((color>>n&255)/255),2))
const cream=0xffefc7,mint=0x80dbc0,amber=0xffbf70
function glaze(...colors){
  const tones=colors.map(linear)
  return y=>{
    const u=max(0,min(1,y/H))*(tones.length-1),i=min(floor(u),tones.length-2)
    return tones[i].map((a,j)=>lerp(a,tones[i+1][j],u-i))
  }
}
function contour(d){
  const p=[]
  function curve(b,c,e,f,x,y){
    const [u,v]=p.at(-1),wide=Math.abs(x-u)
    const count=wide>300?7:wide>220?4:5
    for(let i=1;i<=count;i++){
      const t=i/count,r=1-t,l=r*r*r,m=3*t*r*r,n=3*r*t*t,k=t*t*t
      p.push([l*u+m*b+n*e+k*x,l*v+m*c+n*f+k*y])
    }
  }
  rim({
    beginPath(){},moveTo(x,y){p.push([x,y])},
    lineTo(x,y){
      const [u,v]=p.at(-1)
      for(let i=1;i<=2;i++)p.push([lerp(u,x,i/2),lerp(v,y,i/2)])
    },
    bezierCurveTo:curve,
    quadraticCurveTo(a,b,x,y){
      const [u,v]=p.at(-1)
      curve((u+2*a)/3,(v+2*b)/3,(x+2*a)/3,(y+2*b)/3,x,y)
    },
    closePath(){p.pop()}
  },d)
  return p
}

export function copper(){
  const points=[],faces=[]
  function mark(x,y,col){
    const color=typeof col==='function'?col(y):linear(col)
    return points.push(x/W,y/H,...color)/5-1
  }
  function band(a,b,c,d){faces.push(a,b,d,a,d,c)}
  function ribbon(n,at,color){
    let u,v
    for(let i=0;i<=n;i++){
      const [x,y,dx,dy]=at(i/n)
      const a=mark(x,y,color),b=mark(x+dx,y+dy,color)
      if(i)band(u,v,a,b)
      u=a;v=b
    }
  }
  function star(x,y,r,ratio,ink){
    const a=mark(x,y,ink)
    for(let j=0;j<8;j++){
      const d=j%2?r*.25:r
      mark(x+cos(j*PI/4)*d*ratio,y+sin(j*PI/4)*d,ink)
      faces.push(a,a+1+j,a+1+(j+1)%8)
    }
  }
  const deep=glaze(0x286770,0x0c3544,0x0a2337,0x0c2c3d,0x164d55)
  const bronze=glaze(0xffdfa4,0xc07137,0x904c32,0xffb96c,0xffeeb8,0xcf763f,0xffc376)
  let last,outline
  for(const [d,tone] of [[-4,0x281820],[3,0x281820],[6,cream],[14,bronze],
    [18,0x361f23],[24,0x5aada1],[27,deep]]){
    outline=contour(d)
    const next=outline.map(([x,y])=>mark(x,y,tone))
    if(last)for(let i=0;i<next.length;i++){
      const j=(i+1)%next.length
      band(last[i],last[j],next[i],next[j])
    }
    last=next
  }
  const centre=mark(W/2,H/2,0x081a2b)
  for(let i=0;i<last.length;i++)faces.push(centre,last[i],last[(i+1)%last.length])
  function base(x){
    let y=0
    for(let i=1;i<outline.length;i++){
      const [u,v]=outline[i-1],[a,b]=outline[i]
      if(u>x&&x>=a)y=max(y,lerp(v,b,(u-x)/(u-a)))
    }
    return y
  }

  star(448,74,29,.61,cream)
  for(const side of [-1,1]){
    const at=x=>448+side*(448-x)
    // The three feathers curve back to a common hinge.
    for(let i=0;i<3;i++)ribbon(4,t=>{
      const x=lerp(345+19*i,437,t)
      const y=lerp(63+17*i,103+6*i,t)-sin(t*PI)*5
      return [at(x),y,0,(14-2*i)*sin(t*PI)]
    },[cream,amber,mint][i])
    for(let j=0;j<2;j++)ribbon(8,t=>{
      const r=1-t,p=r*r*r,q=3*r*r*t,s=3*t*t*r,u=t*t*t
      const x=53*p+65*q+182*s+296*u
      const y=226*p+95*q+163*s+96*u+j*(14-7*t)
      return [at(x),y,side*r*(j?2.4:3.1),j?1.8:2.8]
    },j?0x5eaba0:amber)
    for(const [x,y,r] of [[88,166,14],[166,129,9],[271,112,6]])star(at(x),y,r,.72,cream)
    for(const y of [223,389,552]){
      const u=at(24)
      band(mark(u-6,y,amber),mark(u,y-9,cream),mark(u,y+9,cream),mark(u+6,y,amber))
    }
  }
  for(let i=0;i<4;i++)ribbon(11,t=>{
    const x=64+t*(W-128),y=604+20*i+sin((t-.29)*PI*1.6)*32
    return [x,min(base(x)-8,y),0,2.3]
  },0x266063)

  for(const side of [-1,1])for(let i=0;i<11;i++){
    const x=69+i*20,u=side<0?x:W-x,b=base(u)-3
    const y=558+hash(i,side)*33+i*10,h=10+hash(i,7)*20
    if(y>b-7)continue
    const a=mark(u-9,b-5,0x194758),c=mark(u-9,y,0x55817e),d=mark(u,y-h,0x4d8286)
    const e=mark(u+9,y,0x123044),f=mark(u+9,b-5,0x0a2438)
    faces.push(c,d,e);band(a,c,f,e)
    for(let j=0;j<3;j++){
      const v=y+5+j*11
      if(v>b-10||hash(i,j,side)>.55)continue
      const a=mark(u-2,v,amber),c=mark(u+2,v,cream),d=mark(u-2,v+6,amber),e=mark(u+2,v+6,amber)
      band(a,c,d,e)
    }
  }
  return {points:new Float32Array(points),faces:new Uint16Array(faces)}
}
