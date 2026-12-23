// The past of every place: how much rain has reached it, how much sun, how many hands, how much fire. Four bytes a cell, one read a pixel.
//
// Rule: each number is worked out from the city as it was built, by asking what stands in the way. Nothing here is noise.
// Rain, sun and hands are counted once. A wall that falls today does not change the years behind it. Only soot is added after that.
import {CELL,X as CX,Y as CY,Z as CZ} from '../fight/city.mjs'
import {whole} from './little.mjs'
import {FIRE} from './matter.text.mjs'
import {mtCaught,mtRunning} from './matter.law.mjs'
import {settle,wash} from './matter-rattle/laws.mjs'
export const RAIN=0,SUN=1,HANDS=2,SOOT=3
export const SOUTH=Object.freeze([.5547,-.832]),WIND=Object.freeze([.196,-.981]) // the city's own noon sun in its first world. The wind comes from a little beside it. Chosen
export const DARK=64      // how many steps of a byte cover a place once over with soot
const {floor,ceil,min,max,abs,sqrt,exp,round,PI,SQRT1_2}=Math
const FAR=24,WIDE=10      // how many cells a ray looks, and how many cells soot flies
const no=why=>{throw new RangeError(why)}
const real=(v,name,lo,hi)=>typeof v==='number'&&v>=lo&&v<=hi?v:no(`${name}: a number from ${lo} to ${hi}`)
function way(v,name){if(!Array.isArray(v)||v.length!==2)no(name+': two numbers');const a=real(v[0],name,-1e6,1e6),b=real(v[1],name,-1e6,1e6),l=sqrt(a*a+b*b);if(l<1e-6)no(name+': no direction');return [a/l,b/l]}

// Rule: the sun on the day as long as the night, 35 degrees from the equator, each hour from nine to three.
const hours=[[1,0],[.9659,.2588],[.9659,-.2588],[.866,.5],[.866,-.5],[SQRT1_2,SQRT1_2],[SQRT1_2,-SQRT1_2]]
const suns=([sx,sz])=>hours.map(([c,s])=>({d:[.574*c*sx-s*sz,.819*c,.574*c*sz+s*sx],w:1}))
// Rule: rain leans with the wind. Eight bearings, a calm lean and a hard one (as fast sideways as down). The bearing it mostly comes from brings five times the far one.
const eight=[[1,0],[SQRT1_2,SQRT1_2],[0,1],[-SQRT1_2,SQRT1_2],[-1,0],[-SQRT1_2,-SQRT1_2],[0,-1],[SQRT1_2,-SQRT1_2]]
const rains=wind=>eight.flatMap(([a,b])=>[.35,1].map(lean=>({d:[a*lean,1,b*lean],w:.25+.5*(1+a*wind[0]+b*wind[1])*.5})))

export const makePast=(...a)=>whole(growPast(...a))
export function* growPast({cells,X=CX,Y=CY,Z=CZ},{south=SOUTH,wind=WIND}={}){
  if(!(cells instanceof Uint8Array))no('cells: one byte a block')
  for(const [v,n] of [[X,'X'],[Y,'Y'],[Z,'Z']])if(!Number.isInteger(v)||v<1||v>255)no(n+': a whole number from 1 to 255')
  const N=X*Y*Z;if(cells.length!==N)no('cells: '+N+' of them')
  cells=cells.slice() // the city as it stood when this began, however long it takes
  south=way(south,'south');wind=way(wind,'wind')
  const data=new Uint8Array(N*4),sooty=new Set(),step=[[1,0,0,1],[-1,0,0,-1],[0,0,1,X],[0,0,-1,-X],[0,1,0,X*Z],[0,-1,0,-X*Z]]
  const inside=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<X&&y<Y&&z<Z
  // Does anything stand between this cell and the sky, looking that way.
  const paths=list=>list.map(({d,w})=>{const l=max(abs(d[0]),abs(d[1]),abs(d[2]));const o=[];for(let k=1;k<=FAR;k++)for(const v of d)o.push(floor(v/l*k+.5));return {d,w,o:Int32Array.from(o)}})
  const open=(x,y,z,o)=>{for(let k=0;k<o.length;k+=3){const a=x+o[k],b=y+o[k+1],c=z+o[k+2];if(a<0||c<0||b<0||a>=X||b>=Y||c>=Z)return 1;if(cells[a+X*(c+Z*b)])return 0}return 1}
  const S=paths(suns(south)),W=paths(rains(wind))
  // What each way brings to a face that looks along each of the six steps.
  const gets=list=>step.map(([a,b,c])=>list.map(({d,w})=>w*max(0,a*d[0]+b*d[1]+c*d[2]))),sunOn=gets(S),rainOn=gets(W),sum=a=>a.reduce((p,q)=>p+q,0)
  const sunAll=sunOn.map(sum),rainAll=rainOn.map(sum),most=max(rainAll[0],rainAll[1],rainAll[2],rainAll[3])
  // How far down its own wall each block sits: 0 at the top, 1 at the foot.
  const down=new Float32Array(N);for(let z=0;z<Z;z++){if(z%16===0)yield;for(let x=0;x<X;x++)for(let y=Y-1;y>=0;y--){if(!cells[x+X*(z+Z*y)])continue;let foot=y;while(foot>0&&cells[x+X*(z+Z*(foot-1))])foot--;for(let q=y;q>=foot;q--)down[x+X*(z+Z*q)]=(y-q+.5)/(y-foot+1);y=foot}}
  // Hands: every floor a person can stand on, joined where the step is one block or less. A place many can reach is touched more.
  const stand=i=>!cells[i]&&i>=X*Z&&cells[i-X*Z]>0,group=new Int32Array(N),sizes=[0]
  for(let i=X*Z;i<N;i++){if(i%200000===0)yield;if(!group[i]&&stand(i)){const g=sizes.length,walk=[i];group[i]=g;for(let k=0;k<walk.length;k++){if(k%2000===1999)yield;const j=walk[k],x=j%X,z=floor(j/X)%Z,y=floor(j/(X*Z));for(let s=0;s<4;s++)for(let u=-1;u<2;u++){const a=x+step[s][0],b=y+u,c=z+step[s][2];if(!inside(a,b,c))continue;const q=a+X*(c+Z*b);if(!group[q]&&stand(q)){group[q]=g;walk.push(q)}}}sizes.push(walk.length)}}
  const known=new Uint8Array(N),lit=new Uint8Array(S.length),wet=new Uint8Array(W.length),byte=v=>round(255*min(1,max(0,v)))
  // Which sides of a block does each bit of air touch.
  const faces=new Uint8Array(N),ox=Int32Array.from(step,p=>p[0]),oy=Int32Array.from(step,p=>p[1]),oz=Int32Array.from(step,p=>p[2]),by=Int32Array.from(step,p=>p[3])
  for(let y=0,i=0;y<Y;y++){if(y%8===0)yield;for(let z=0;z<Z;z++)for(let x=0;x<X;x++,i++)if(cells[i])for(let s=0;s<6;s++)if(inside(x+ox[s],y+oy[s],z+oz[s])&&!cells[i+by[s]])faces[i+by[s]]|=1<<s}
  let line=[]
  for(let i=0;i<N;i++){
    if(!faces[i])continue;const x=i%X,z=floor(i/X)%Z,y=floor(i/(X*Z));known[i]=1;line.push(i);if(line.length%400===0)yield
    for(let k=0;k<S.length;k++)lit[k]=open(x,y,z,S[k].o);for(let k=0;k<W.length;k++)wet[k]=open(x,y,z,W[k].o)
    let sun=0,sunMost=0,sky=0,skyMost=0,rain=0,count=0
    for(let s=0;s<6;s++){if(!(faces[i]>>s&1))continue
      for(let k=0;k<S.length;k++)sun+=lit[k]*sunOn[s][k];sunMost+=sunAll[s]
      let r=0;for(let k=0;k<W.length;k++)r+=wet[k]*rainOn[s][k];sky+=r;skyMost+=rainAll[s]
      if(s===4){rain+=r/rainAll[4];count++}else if(s<4){rain+=r/most*mtRunning(down[i-step[s][3]]);count++}
    }
    const j=i*4;data[j+RAIN]=byte(count?rain/count:0);data[j+SUN]=byte(sunMost>1e-9?sun/sunMost:skyMost>1e-9?sky/skyMost:0);data[j+HANDS]=group[i]?byte(1-exp(-sizes[group[i]]/24)):0
  }
  // A picture is read between cells, so the cells beside the ones that count carry their mean.
  const near=new Uint8Array(N),total=new Float32Array(N*3)
  function* spread(from,solid,mark){
    const next=[];let n=0;for(const i of from){if(n++%9000===0)yield;const x=i%X,z=floor(i/X)%Z,y=floor(i/(X*Z));for(let s=0;s<6;s++){const j=i+by[s];if(!inside(x+ox[s],y+oy[s],z+oz[s])||known[j]||(cells[j]>0)!==solid)continue;if(!near[j]++)next.push(j);for(let k=0;k<3;k++)total[j*3+k]+=data[i*4+k]}}
    for(const j of next){if(n++%30000===0)yield;known[j]=mark;for(let k=0;k<3;k++)data[j*4+k]=round(total[j*3+k]/near[j])}
    return next
  }
  yield* spread(line,true,2);line=yield* spread(line,false,2);yield* spread(line,false,3)
  let owed=0
  return {
    data,X,Y,Z,cell:CELL,
    // Fire: soot flies out from it in straight lines and lands on what it can see. Returns the box of cells that changed, or null.
    burn(now,at,energy){
      if(!(now instanceof Uint8Array)||now.length!==N)no('cells: '+N+' of them');if(!Array.isArray(at)||at.length!==3)no('at: three numbers');at.forEach(v=>real(v,'at',-1e9,1e9));real(energy,'joules',0,1e10)
      const o=[at[0]/CELL+X/2,at[1]/CELL,at[2]/CELL+Z/2],k=DARK*FIRE.black*FIRE.soot*energy/FIRE.fuel/(4*PI),far=min(WIDE,floor(sqrt(k/.5)/CELL));if(far<1||o[0]<-far||o[1]<-far||o[2]<-far||o[0]>X+far||o[1]>Y+far||o[2]>Z+far)return null
      const c=o.map(floor),lo=[0,1,2].map(q=>max(0,c[q]-far)),hi=[X,Y,Z].map((v,q)=>min(v-1,c[q]+far)),B={x0:X,y0:Y,z0:Z,x1:-1,y1:-1,z1:-1}
      const mark=(i,x,y,z,v)=>{if(v===data[i*4+SOOT])return;data[i*4+SOOT]=v;sooty.add(i);B.x0=min(B.x0,x);B.x1=max(B.x1,x);B.y0=min(B.y0,y);B.y1=max(B.y1,y);B.z0=min(B.z0,z);B.z1=max(B.z1,z)}
      for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++)for(let x=lo[0];x<=hi[0];x++){
        const i=x+X*(z+Z*y);if(now[i])continue
        const d=[x+.5-o[0],y+.5-o[1],z+.5-o[2]],r2=(d[0]*d[0]+d[1]*d[1]+d[2]*d[2])*CELL*CELL,more=min(255,round(k/max(1,r2)));if(!more)continue
        const n=ceil(2*max(abs(d[0]),abs(d[1]),abs(d[2])));let seen=1;for(let q=1;q<n&&seen;q++){const a=floor(o[0]+d[0]*q/n),b=floor(o[1]+d[1]*q/n),e=floor(o[2]+d[2]*q/n);if(inside(a,b,e)&&now[a+X*(e+Z*b)]&&(a!==c[0]||b!==c[1]||e!==c[2]))seen=0}
        if(seen)mark(i,x,y,z,settle(data[i*4+SOOT],more))
      }
      if(B.x1<0)return null
      const b={...B};for(let y=max(0,b.y0-1);y<=min(Y-1,b.y1+1);y++)for(let z=max(0,b.z0-1);z<=min(Z-1,b.z1+1);z++)for(let x=max(0,b.x0-1);x<=min(X-1,b.x1+1);x++){const i=x+X*(z+Z*y);if(!now[i])continue;let n=0,s=0;for(const [p,q,r,o_] of step)if(inside(x+p,y+q,z+r)&&!now[i+o_]){n++;s+=data[(i+o_)*4+SOOT]}if(n)mark(i,x,y,z,max(data[i*4+SOOT],round(s/n)))}
      return B
    },
    // Rain: millimetres that have fallen since the last call. Four steps of soot for every ten where the rain reaches, chosen so that a storm shows.
    rain(mm){
      real(mm,'rain',0,1e5);owed+=mm;if(owed<10||!sooty.size)return null;const B={x0:X,y0:Y,z0:Z,x1:-1,y1:-1,z1:-1},k=owed*.4/255;owed=0
      for(const i of sooty){const was=data[i*4+SOOT],now=wash(was,min(255,floor(data[i*4+RAIN]*k)));if(now===was)continue;data[i*4+SOOT]=now;if(!now)sooty.delete(i);const x=i%X,z=floor(i/X)%Z,y=floor(i/(X*Z));B.x0=min(B.x0,x);B.x1=max(B.x1,x);B.y0=min(B.y0,y);B.y1=max(B.y1,y);B.z0=min(B.z0,z);B.z1=max(B.z1,z)}
      return B.x1<0?null:B
    }
  }
}
