// A picture, laid flat. What is left of it is what it says about a place: its colours, its top, its foot, and where it is bright.
//
//   flatten(pixels, w, h) -> {colors:[6 x [r,g,b]], top, foot, near, tint:[32x32 rgb], light:[32x32]} or null
//
// Rule: the picture lies on the ground the way it hangs on a wall. Up is far away, left is left, bright is high.
//       Nothing finer than a 32nd of it is kept, so nobody's face can be read from the ground or from the air.
const S=32,{round,floor,min,max,hypot}=Math
export const lin=v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)
export function flatten(px,w,h){
  if(!px||!(w>0)||!(h>0)||px.length<w*h*4)return null
  const sum=new Float64Array(S*S*3),n=new Float64Array(S*S);let seen=0
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const x0=floor(x*w/S),x1=max(x0+1,floor((x+1)*w/S)),y0=floor(y*h/S),y1=max(y0+1,floor((y+1)*h/S)),i=y*S+x,sx=max(1,floor((x1-x0)/8)),sy=max(1,floor((y1-y0)/8))
    for(let b=y0;b<min(h,y1);b+=sy)for(let a=x0;a<min(w,x1);a+=sx){const j=(b*w+a)*4,o=px[j+3]/255;if(o<.05)continue;for(let k=0;k<3;k++)sum[i*3+k]+=lin(px[j+k]/255)*o;n[i]+=o}
    if(n[i]){seen++;for(let k=0;k<3;k++)sum[i*3+k]/=n[i]}}
  if(!seen)return null
  const mean=[0,1,2].map(k=>{let t=0;for(let i=0;i<S*S;i++)if(n[i])t+=sum[i*3+k];return t/seen})
  for(let i=0;i<S*S;i++)if(!n[i])for(let k=0;k<3;k++)sum[i*3+k]=mean[k]
  // Softened once, so that it is land and not a print.
  const tint=new Float64Array(S*S*3);for(let y=0;y<S;y++)for(let x=0;x<S;x++)for(let k=0;k<3;k++){let t=0,q=0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const u=x+a,v=y+b;if(u<0||v<0||u>=S||v>=S)continue;const g=(2-(a?1:0))*(2-(b?1:0));t+=sum[(v*S+u)*3+k]*g;q+=g}tint[(y*S+x)*3+k]=t/q}
  const strip=(a,b)=>[0,1,2].map(k=>{let t=0,q=0;for(let y=a;y<b;y++)for(let x=0;x<S;x++){t+=tint[(y*S+x)*3+k];q++}return t/q}),bright=c=>.2126*c[0]+.7152*c[1]+.0722*c[2]
  // The six colours furthest from each other, the commonest first.
  const at=i=>[tint[i*3],tint[i*3+1],tint[i*3+2]].map(v=>Math.cbrt(v)),far=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),mids=[mean.map(v=>Math.cbrt(v))]
  while(mids.length<6){let best=0,most=-1;for(let i=0;i<S*S;i++){const c=at(i),d=min(...mids.map(m=>far(c,m)));if(d>most+1e-12){most=d;best=i}}mids.push(at(best))}
  let count=[];for(let turn=0;turn<6;turn++){const t=mids.map(()=>[0,0,0,0]);for(let i=0;i<S*S;i++){const c=at(i);let k=0,d=9;mids.forEach((m,j)=>{const e=far(c,m);if(e<d-1e-12){d=e;k=j}});for(let j=0;j<3;j++)t[k][j]+=c[j];t[k][3]++}t.forEach((q,k)=>{if(q[3])mids[k]=[q[0]/q[3],q[1]/q[3],q[2]/q[3]]});count=t.map(q=>q[3])}
  const order=mids.map((_,k)=>k).sort((a,b)=>count[b]-count[a]||a-b),keep=c=>c.map(v=>round(v*1e4)/1e4)
  const lights=[];for(let i=0;i<S*S;i++)lights.push(Math.sqrt(bright([tint[i*3],tint[i*3+1],tint[i*3+2]])));const lo=min(...lights),hi=max(...lights)
  return {colors:order.map(k=>keep(mids[k].map(v=>v*v*v))),top:keep(strip(0,8)),near:keep(strip(13,19)),foot:keep(strip(24,32)),tint:keep([...tint]),light:lights.map(v=>hi-lo<.04?0:round((v-lo)/(hi-lo)*100)/100)}
}
