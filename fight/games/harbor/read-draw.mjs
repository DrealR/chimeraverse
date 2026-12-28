// The Games Keeper. The Breakwater locals read a raised hand. The target
// of the attack is private. Look at the body, wait and risk guessing wrong.
// All we return are ordinary controls. Only the arena can create a connection.
import {remember,guided} from '../../join-field/hands.mjs'
import {answer_beam} from './counter-rule/laws.mjs'
const loose=f=>f&&!f.out&&!(f.within>=0)&&!(f.down>0)&&!f.step&&!f.hold&&!f.heldBy.length&&!f.upFrozen
const dot=(a,x,y,z)=>a[0]*x+a[1]*y+a[2]*z
// Follow every crossed cell, including a diagonal sliver. Coordinates in the
// city are aligned with whole CELLs even on the negative side of the origin.
export function sight(a,b,solid,cell){
  const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],next=[],stride=[],at=[]
  for(let j=0;j<3;j++){
    const edge=cell*Math.floor(a[j]/cell)
    at[j]=edge+cell/2
    next[j]=d[j]?(edge+(d[j]>0?cell:0)-a[j])/d[j]:Infinity
    stride[j]=d[j]?Math.abs(cell/d[j]):Infinity
  }
  for(let n=0;n<512;n++){
    if(solid(at[0],at[1],at[2]))return false
    const t=Math.min(next[0],next[1],next[2])
    if(t>=1)return !solid(b[0],b[1],b[2])
    for(let j=0;j<3;j++)if(next[j]===t){at[j]+=Math.sign(d[j])*cell;next[j]+=stride[j]}
  }
  return false
}
function lane(s,f,o,solid,cell){
  const [a,b,c]=f.x,x=o.x[0]-a,y=o.x[1]-b,z=o.x[2]-c,d=Math.hypot(x,y,z)
  if(!(d>=18&&d<=175)||dot(f.face,x,y,z)<d*.37||dot(o.face,x,y,z)>-d*.66)return false
  if(!sight(f.x,o.x,solid,cell))return false
  for(const other of s.f){
    if(other===f||other===o||other.out||other.within>=0)continue
    const i=other.x[0]-a,j=other.x[1]-b,k=other.x[2]-c,t=(x*i+y*j+z*k)/(d*d)
    if(t>0&&t<1&&Math.pow((i-x*t),2)+Math.pow((j-y*t),2)+Math.pow((k-z*t),2)<16)return false
  }
  return true
}
export function readDraw(people,solid,cell,price,known){
  const locals=people.flatMap((p,i)=>p.pilot==='Breakwater'&&!p.own?[{i,style:(p.model??0)%3,seen:null,count:0,reply:null}]:[])
  return remember((s,u,who)=>{
    for(const m of locals){
      const {i,style}=m,f=s.f[i],button=u[i]
      if(guided(who,i)||s.phase!=='fight'||!loose(f)||!button||f.act||f.grip||f.guard>=0){
        m.reply=m.seen=null;m.count=0;continue
      }
      if(f.seam){
        m.reply=m.seen=null;m.count=0
        const life=s.time-f.seam.born
        if(f.charge>=1e6&&life<1.2+style*.36){
          u[i]={...button,stroke:null,guard:false,boost:false,power:null,move:[0,0,0],grab:false,gather:false,lean:1,brace:true}
        }
        continue
      }
      if(f.draw){
        m.seen=null;m.count=0
        if(m.reply===f.draw.at&&s.f[m.reply]&&!s.f[m.reply].out&&s.f[m.reply].side!==f.side){
          u[i]={...button,target:m.reply,stroke:null,power:null,guard:false,boost:false,grab:false,move:[0,0,0]}
        }
        continue
      }
      m.reply=null
      const o=s.f[f.target]
      if(!o?.draw||o.out||o.side===f.side||o.within>=0||f.charge<price+style*1e6||!lane(s,f,o,solid,cell)){
        m.seen=null;m.count=0;continue
      }
      if(o.draw!==m.seen){m.count=0;m.seen=o.draw}
      if(!answer_beam(style,Math.min(255,++m.count)))continue
      const answer=known(i,{...button,target:o.i,move:[0,0,0],boost:false,stroke:null,power:'beam',guard:false,grab:false,gather:false,answer:true})
      if(answer.power==='beam'){u[i]=answer;m.reply=o.i}
    }
  },locals)
}
