// The street stands in metres from the middle of the same breakable grid as the fight.
import {person,state} from '../skyline.mjs'
import {sizeOf} from '../size.mjs'

const {abs,floor,sign}=Math
export const point=p=>p?.length===3&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Number.isFinite(p[2])
export const square=(a,b)=>Math.pow((a[0]-b[0]),2)+Math.pow((a[1]-b[1]),2)+Math.pow((a[2]-b[2]),2)
// The fight moves the middle of a growing body. The eyes above that
// middle grow with it, for somebody watching and somebody reading alike.
export const eyeOf=f=>[f.x[0],f.x[1]+1.6*sizeOf(f),f.x[2]]

// Visit every cell the segment runs through, including the ends. A long stride can
// skip a corner. Ties cross both faces together so a tangent costs no distance.
export function clear(g,a,b){
  if(!g||!point(a)||!point(b))return false
  const c=g.cell,x=a[0]/c+g.X/2,y=a[1]/c,z=a[2]/c+g.Z/2
  const dx=(b[0]-a[0])/c,dy=(b[1]-a[1])/c,dz=(b[2]-a[2])/c
  let i=floor(x),j=floor(y),k=floor(z)
  const u=floor(b[0]/c+g.X/2),v=floor(b[1]/c),w=floor(b[2]/c+g.Z/2)
  const sx=sign(dx),sy=sign(dy),sz=sign(dz)
  const ax=1/abs(dx),ay=1/abs(dy),az=1/abs(dz)
  let tx=dx===0?Infinity:(i+(dx>0)-x)/dx
  let ty=dy===0?Infinity:(j+(dy>0)-y)/dy
  let tz=dz===0?Infinity:(k+(dz>0)-z)/dz
  // Nobody can see from orbit. Bound even a bad address before walking a ray.
  for(let n=abs(i-u)+abs(j-v)+abs(k-w);n>=0&&n<1024;n--){
    if(g.get(i,j,k))return false
    if(i===u&&j===v&&k===w)return true
    const t=Math.min(i===u?Infinity:tx,j===v?Infinity:ty,k===w?Infinity:tz)
    if(i!==u&&tx===t){i+=sx;tx+=ax}
    if(j!==v&&ty===t){j+=sy;ty+=ay}
    if(k!==w&&tz===t){k+=sz;tz+=az}
  }
  return false
}

export function saw(grid,w,at,reach){
  return !!(w&&!w.inside&&!w.out&&!w.asleep&&w.awake!==false&&point(w.eye)&&point(at)&&
    reach>0&&square(w.eye,at)<=reach*reach&&clear(grid,w.eye,at))
}

// makeFolk chooses a door by the column of a real window. Keep that window’s hours.
export function hoursOf({town,houses}){
  const homes=new Map(),size=town.grid.X*town.grid.Z
  for(const h of town.homes)if(!homes.has(h.cells[0]%size))homes.set(h.cells[0]%size,h.who)
  return houses.map((h,i)=>homes.get(h.c)??person(town.seed,i))
}

export function voices(folk,s,hours=hoursOf(folk),sisters=[]){
  const list=[]
  for(const p of folk.S.people){
    if(p.inside||p.asleep||p.awake===false||p.act==='sleep'||p.act==='cling'||p.act==='float'||
      !p.name||!hours[p.house]||state(hours[p.house],s.time)==='asleep')continue
    list.push({id:'p'+p.i,name:p.name,eye:[p.x,p.y+1.7*p.tall,p.z],mood:p.mood,trade:p.trade,willing:p.willing!==false})
  }
  for(const f of s.f){
    if(!f.name||f.out||f.down>0||f.downed?.part>0||f.within>=0||f.awake===false||f.asleep||!point(f.x))continue
    list.push({id:'f'+f.i,name:f.name,eye:eyeOf(f),fighter:f.i,human:!!(folk.S.guests?.includes(f.i)||s.flown?.[f.i]),willing:f.willing!==false})
  }
  for(const [i,name] of ['Chai','Mei','Ra'].entries()){
    const p=sisters[i]
    if(point(p)&&!list.some(w=>w.name===name))list.push({id:'s'+i,name,eye:[p[0],p[1]+1.6,p[2]]})
  }
  return list
}
