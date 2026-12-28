// Mei · tournament ornaments. All distances are measured on the existing rig.
// The blank stamps are reused by the three lenses. A broken body loses its veil.
import {frame,at,tilt,shift} from '../harbor/rush-frames.mjs'
const {sin,cos,PI}=Math
const bronze=0xbf7337,gold=0xfcc257,ivory=0xfff5cd,sea=0x07787e,ink=0x131633,scarlet=0xaf233a,steel=0x6396b3
export function emblems(h,a,t,lod=1){
 const hero=a.legend,r=a.rig
 if(!hero||!a.alive||!r?.top||a.broken?.[0])return
 const s=r.scale||1,yaw=r.angle??a.yaw??0,detail=lod<2
 const W=p=>frame(p.x,p.y,p.z,yaw)
 const head=tilt(frame(r.top.x,r.top.y,r.top.z,(a.yaw??yaw)+(a.lookYaw??0)),a.lookPitch??0)
 const chest=W(r.chest),back=W(r.belt),fist=W(r.arms[0].hand),off=W(r.arms[1].hand)
 const tint=parseInt(hero.tint.slice(1),16),turn=a.calm?0:sin(t*3.6+a.id),jolt=r.run||0
 const A=(b,x,y,z)=>at(b,x*s,y*s,z*s)
 const mount=(b,x,y,z,rx=0,ry=0,rz=0)=>tilt(shift(b,x*s,y*s,z*s),rx,ry,rz)
 const put=(shape,b,w,y,d,c,finish='enamel')=>h.stamp(shape,finish,c,b,s*w,s*y,s*d)
 const stroke=(b,l,u,w,c,finish='chrome',shape='pin')=>h.bar(A(b,...l),A(b,...u),w*s,c,finish,w*s,shape)
 const pearl=(b,x,y,z,w,c=tint)=>put('pearl',mount(b,x,y,z),w,w,w,c,'beacon')
 const band=(b,y,w,c)=>put('flange',mount(b,0,y,0),w,.115,w,c,'chrome')
 const arc=(b,x,y,z,R,start,end,count,w,c)=>{
   for(let j=0;j<count;j++){
     const L=start+(end-start)*j/count,H=start+(end-start)*(j+1)/count
     stroke(b,[x+cos(L)*R,y+sin(L)*R,z],[x+cos(H)*R,y+sin(H)*R,z],w,c)
   }
 }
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
 const sweep=(x,k)=>.16*x+turn*.085*k+jolt*.32
 switch(hero.id){
 case 'monkey':{
   // Iron staff with gilt ferrules and the paired, streaming crown feathers.
   const pole=mount(fist,.03,0,0,-.27-.47*jolt,0,-.46+.09*turn)
   put('axle',pole,.123,3.46,.123,scarlet)
   for(const q of [-1,1]){
     put('flange',mount(pole,0,1.41*q,0),.185,.55,.185,gold,'chrome')
     pearl(pole,0,q*1.685,0,.142,ivory)
     put('pearl',mount(head,q*.36,0,0),.24,.33,.16,bronze)
     const stem=mount(head,.15*q,.25,-.01,-.45-.3*jolt,0,-.42*q)
     put('petal',mount(stem,0,.48,0),.128,1.04,.12,scarlet)
     if(detail)put('thorn',mount(stem,.07*q,.89,-.24,-1.35-sweep(.5,q)),.125,.72,.093,gold)
   }
   for(const side of [-1,1]){
     put('petal',mount(back,.318*side,.17,-.665,.26+.37*jolt,0,side*.28),.68,1.83,.172,scarlet)
     put('flange',mount(chest,side*.577,.28,0,.26,.23,side*.23),.73,.18,.64,gold,'chrome')
   }
   band(head,.16,.823,gold);pearl(head,0,.18,.416,.147,scarlet)
   break
 }
 case 'robin':{
   // A high recurve bow, strung from tip to tip, and a folded green hat.
   const bow=mount(off,-.11,0,.12,.06,0,.16)
   for(const q of [-1,1]){
     stroke(bow,[0,0,.18],[0,.72*q,.057],.096,bronze)
     stroke(bow,[0,.72*q,.057],[0,1.07*q,-.31],.082,gold)
     stroke(bow,[0,1.07*q,-.31],[0,0,-.38-jolt*.28],.024,ivory,'filament')
   }
   put('flange',mount(head,0,.2,.021,.138,0,-.136),.966,.116,1.03,0x158657)
   put('cap',mount(head,-.06,.36,-.06,-.48,0,.21),.679,.43,.79,0x096746)
   put('petal',mount(head,.32,.56,-.23,-.87,0,-.22),.149,.84,.131,0xe75524)
   if(detail)pearl(head,.26,.25,.29,.119,gold)
   break
 }
 case 'beowulf':{
   const guard=mount(off,-.15,.06,.24,1.36,-.56,.26)
   put('axle',guard,1.35,.14,1.35,bronze)
   put('flange',mount(guard,0,.078,0),1.21,.08,1.21,0x146477)
   put('cap',mount(guard,0,.136,0),.37,.25,.37,gold,'chrome')
   if(detail)for(let i=0;i<8;i++)pearl(guard,.495*sin(i*PI/4),.14,.495*cos(i*PI/4),.079)
   for(const q of [-1,1])put('petal',mount(chest,q*.61,.21,-.06,-.13,0,-q*.72),.6,.78,.73,0x644338)
   band(head,.18,.78,steel)
   break
 }
 case 'achilles':{
   const crest=mount(head,0,.3,.012,.1)
   put('flange',mount(crest,0,.05,-.06,0,0,PI/2),.91,.126,.91,bronze)
   for(let i=-2;i<=2;i++)put('petal',mount(crest,0,.19-.05*i*i,.222*i,.46*i),.17,.48,.31,scarlet)
   put('axle',mount(fist,0,.02,0,-.19,0,-.09),.082,2.834,.082,bronze)
   put('thorn',mount(fist,.148,1.615,-.312,-.19,0,-.09),.26,.61,.172,gold,'chrome')
   for(const q of [-1,1])put('shield',mount(head,q*.307,-.15,.124,.22),.15,.56,.413,gold)
   break
 }
 case 'nemo':{
   // A brass diving crown and two reservoirs. The tide turns the compass.
   const ring=mount(chest,0,.47,-.57,0,0,t*.2*(a.calm?0:1))
   arc(ring,0,0,0,.885,0,2*PI,detail?18:9,.067,gold)
   for(const q of [-1,1]){
     put('cap',mount(chest,q*.31,-.1,-.532),.421,1.24,.454,0x0b3951)
     put('flange',mount(chest,q*.31,.24,-.532),.445,.181,.49,bronze)
     put('thorn',mount(ring,0,q*.779,0,0,0,q<0?PI:0),.194,.644,.142,tint)
   }
   band(head,.181,.943,gold);put('cap',mount(head,0,.31,0),.842,.314,.864,0x112644)
   pearl(head,0,.055,.417,.264)
   break
 }
 case 'scheherazade':{
   // Each leaf opens on a different beat, from the same motion as her hand.
   const book=mount(off,0,.11,.276,.32+.082*turn)
   for(const q of [-1,1]){
     const half=mount(book,.253*q,0,0,0,0,q*(.22+.07*turn))
     put('beam',half,.619,.096,.72,0x472790)
     put('beam',mount(half,0,.066,0),.536,.057,.636,ivory)
     if(detail)for(let j=0;j<3;j++)stroke(half,[-.17,.103,(j-1)*.123],[.16,.103,(j-1)*.123],.022,bronze)
   }
   arc(head,0,.38,-.27,.634,-.46,PI+.48,detail?12:7,.089,gold)
   pearl(head,.055,.83,-.26,.222)
   for(const q of [-1,1])put('petal',mount(chest,q*.49,-.31,-.54,sweep(.6,q),0,-q*.21),.402,1.71,.137,sea)
   break
 }
 case 'creature':{
   // A patched mountain mantle, asymmetric hand stitching and the first fire.
   for(const q of [-1,1])put('shield',mount(chest,q*.574,.153,-.032,-.31,0,q*.64),.746,.94,.69,q>0?0x536244:0x754733)
   put('petal',mount(back,0,.04,-.504,.29+jolt*.21),1.46,1.84,.38,0x4a5030)
   const lamp=mount(fist,.09,.201,.22)
   put('lens',lamp,.387,.521,.387,0xff9637,'beacon')
   for(const q of [-1,1])put('seal',mount(lamp,0,q*.281,0),.482,.125,.442,bronze)
   if(detail)for(let i=0;i<5;i++)stroke(chest,[-.37+.165*i,.4-.085*i,.433],[-.443+.165*i,.247-.085*i,.441],.039,ivory)
   break
 }
 case 'count':{
   for(const q of [-1,1]){
     const wing=mount(chest,.593*q,.286,-.347,-.24,0,-.529*q)
     put('thorn',wing,.62,1.82,.344,scarlet)
     put('thorn',mount(wing,0,0,-.129),.754,1.953,.377,ink)
     for(let i=0;i<(detail?3:1);i++){
       const p=mount(back,(i*.246+.194)*q,-.139,-.682,sweep(1.4,q),0,q*(.13+i*.19))
       put('petal',p,detail?.61:1.17,2.39-.14*i,.16,i===1?scarlet:ink)
     }
   }
   pearl(chest,0,.192,.451,.224,0xd22447)
   break
 }
 }
}
