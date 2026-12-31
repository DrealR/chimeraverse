// Mei · the lantern a visitor carries, and the things of their own book (figures.mjs). All distances
// are measured on the existing rig. A broken body loses them.
import {frame,tilt,shift} from '../harbor/rush-frames.mjs'
import {drawProps,grip} from './figures.mjs'
import {hold} from './own-things.mjs'
const {sin,cos}=Math,ivory=0xfff5cd
export function emblems(h,a,t,lod=1){
 const hero=a.legend,r=a.rig
 if(!hero||!a.alive||!r?.top||a.broken?.[0])return
 const s=r.scale||1,yaw=r.angle??a.yaw??0,detail=lod<2
 const head=tilt(frame(r.top.x,r.top.y,r.top.z,(a.yaw??yaw)+(a.lookYaw??0)),a.lookPitch??0)
 const mount=(b,x,y,z,rx=0,ry=0,rz=0)=>tilt(shift(b,x*s,y*s,z*s),rx,ry,rz)
 const put=(shape,b,w,y,d,c,finish='enamel')=>h.stamp(shape,finish,c,b,s*w,s*y,s*d)
 const pearl=(b,x,y,z,w,c)=>put('pearl',mount(b,x,y,z),w,w,w,c,'beacon')
 // A lantern follows the legend who carries a moon. Two six-winged
 // makers circle it on tilted planes. On a distant body a single bead
 // keeps the same trail. The canopy always clears the fighter's eyes.
 if(a.moon){
    const t0=a.calm?0:t
    const pivot=mount(head,-1.15,1.052+.089*sin(t0*2),-.567,0,t0*.69,.21)
    put('pearl',pivot,.491,.491,.491,0xffea96,'beacon')
    if(detail){
      for(const side of [-1,1]){
        const root=mount(pivot,side*.592,.14*sin(t0*3+side),.051*side,0,.63*side,.16*cos(t0*1.3))
        pearl(root,0,0,0,.096,0xffb350)
        for(const d of [-1,1])for(let j=0;j<3;j++){
          const fold=.51*sin(t0*6+side*.7-d*.31)
          const base=tilt(root,.16+.17*j,fold*d,d*(.55+j*.53+.29*fold))
          put('petal',mount(base,0,.124,0),.082,.349-j*.046,.042,j===1?0x4ef4ec:ivory,'filament')
        }
      }
    }
 }
 drawProps(h,a,t,lod) // what the visitor of this book carries
 if(a.gear)hold(h,a,grip(a,0))
}
