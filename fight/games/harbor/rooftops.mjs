// The same address book the field uses, with a mast fastened only to
// actual roof cells. A struck support takes its whole ornament with it.
import {district} from './breakwater-blocks.mjs'
import {foot} from './bearing/laws.mjs'

const sites=district().towers.filter(t=>Math.abs(t.i)<=5&&t.j>=-5&&t.j<=2&&(t.i||t.j))
export const CAP=96, STEP=8
const ports=['spark','lantern','bell','breakwater']
export const districtRoof=g=>g?.district===true&&g.quarters===1&&g.cell===8&&ports.includes(g.town)

export function survey(g){
 if(!districtRoof(g))return []
 const map=[],c=g.cell
 for(const t of sites){
   const {x,z,w,d,seed,id}=t
   let top=2,nearest=Infinity,cx,cz
   // Most streets are low. A tower's first column raises the lower
   // bound for the rest. Ties go to the most central surviving tip.
   for(let i=0;i<w;i++)for(let k=0;k<d;k++){
     const X=x+i+g.X/2,Z=z+k+g.Z/2
     const delta=Math.pow((i+.5-w/2),2)+Math.pow((k+.5-d/2),2)
     for(let y=g.Y-1;y>=top;y--){
       if(!g.get(X,y,Z))continue
       if((y>top||delta<nearest)&&foot(g.get(X,y,Z),g.get(X,y-1,Z))){
         cx=X;cz=Z;top=y;nearest=delta
       }
       break
     }
   }
   if(cx===undefined||top<3)continue
   const at=(top+1)*c
   // A full town crest on civic towers, smaller versions over the
   // different workshops. Let the original stepping stay visible.
   const landmark=g.landmarks?.find(p=>p.i===t.i&&p.j===t.j)
   const weight=landmark?.role==='spire'?1.14:landmark?.role==='super'?.96:
     landmark?.82:((seed>>>18)%4===0?.77:.34+((seed>>>14)%6)*.046)
   const radius=Math.min(33,Math.max(10,Math.min(w,d)*c*.49)*weight,at*.31)
   const turn=((seed>>>7)%4)*Math.PI*.5+((seed>>>16)%7-3)*.065
   const lift=.85+((seed>>>19)%7)*.056
   map.push({cx,cz,y:top,id,seat:g.at(cx,top,cz),below:g.at(cx,top-1,cz),
     pose:[(cx+.5-g.X/2)*c,at,(cz+.5-g.Z/2)*c,radius,
       Math.cos(turn),Math.sin(turn),lift,(seed>>>11)%31]})
 }
 if(map.length>CAP)throw RangeError('More towers than surveyed addresses')
 return map
}

const surveys=new WeakMap()
export function skyline(g){
 if(!districtRoof(g))return []
 let p=surveys.get(g)
 if(!p||p.cells!==g.cells||p.landmarks!==g.landmarks||p.town!==g.town){
   p={cells:g.cells,landmarks:g.landmarks,town:g.town,roofs:survey(g)}
   surveys.set(g,p)
 }
 return p.roofs
}

// One tiny pose per surviving building. Culling includes the full
// silhouette, its curved tips and its reversed height in the water.
export function visible(g,off,vp,mirror,out,curve=null){
 if(!districtRoof(g)||Math.hypot(...off)>4500)return 0
 let n=0
 for(const r of skyline(g)){
   if(!foot(g.cells[r.seat],g.cells[r.below]))continue
   const a=r.pose
   if(vp){
     const x=a[0]+off[0],z=a[2]+off[2]
     const y=(mirror?-a[1]-.7:a[1])+off[1]-(curve?.drop(x,z)??0)
     const w=vp[3]*x+vp[7]*y+vp[11]*z+vp[15],radius=a[3]*4.6
     if(w< -radius)continue
     const u=vp[0]*x+vp[4]*y+vp[8]*z+vp[12],v=vp[1]*x+vp[5]*y+vp[9]*z+vp[13]
     if(Math.abs(u)>w+radius*(1+Math.hypot(vp[0],vp[4],vp[8]))||
        Math.abs(v)>w+radius*(1+Math.hypot(vp[1],vp[5],vp[9])))continue
   }
   if((n+1)*STEP>out.length)break
   out.set(a,n++*STEP)
 }
 return n
}
