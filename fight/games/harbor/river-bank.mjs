// The quays are made in the frame of each surviving eight metre frontage.
// A course of stone, a tree, a wet timber and the hardware on a pile share
// one instance layout. The last few inches of trim are never a new floor.
import {towns} from './shoreline.mjs'

export const WIDTH=14
const soot=[.035,.047,.054],iron=[.043,.085,.101],brass=[.47,.252,.081],amber=[.93,.478,.075],
 oak=[.193,.105,.052],wet=[.057,.068,.054],chalk=[.63,.609,.537],
 blue=[.057,.187,.211],rust=[.39,.125,.039],lamp=[.96,.52,.16],
 leaf=[.079,.24,.112],leafLow=[.039,.13,.081]
const ports=[
 [[.372,.344,.292],[.151,.171,.161],blue,[.108,.241,.16]],
 [[.377,.392,.398],[.158,.177,.197],rust,[.093,.224,.128]],
 [[.453,.284,.192],[.204,.138,.144],[.433,.106,.041],[.313,.184,.072]],
 [[.485,.417,.306],[.19,.174,.151],[.061,.256,.212],[.129,.213,.114]]
]
const noise=seed=>{
 let s=Math.imul(0x9e3779b1,seed)>>>0
 return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296}
}
// Material is seeded by one unchanging address. Keep the exact instance
// order on a repair, including the lanes at inside corners. Only altered
// frontages need new stonework. No prior bank is retained by the new one.
function stitch(town,bays,old){
 const lookup=new Map(old.runs.map(r=>[r.seed,r])),redo=[]
 for(const b of bays){
   const r=lookup.get(b.seed)
   if(!r||r.quay!==b.quay||r.bare!==b.bare||r.lane!==b.lane)redo.push(b)
 }
 if(redo.length>bays.length/3)return buildBank(town,bays)
 const fresh=buildBank(town,redo),newly=new Set(redo.map(b=>b.seed))
 for(const r of fresh.runs)lookup.set(r.seed,r)
 let a=0,k=0
 for(const b of bays){
   const r=lookup.get(b.seed)
   a+=r.last-r.first;k+=r.end-r.start
 }
 const large=new Float32Array(a),small=new Float32Array(k),runs=[]
 a=k=0
 for(const b of bays){
   const r=lookup.get(b.seed),src=newly.has(b.seed)?fresh:old
   large.set(src.large.subarray(r.first,r.last),a)
   small.set(src.small.subarray(r.start,r.end),k)
   const first=a,start=k
   a+=r.last-r.first;k+=r.end-r.start
   runs.push({x:b.x,z:b.z,seed:b.seed,quay:b.quay,bare:b.bare,lane:b.lane,first,last:a,start,end:k})
 }
 return {large,small,runs}
}
export function buildBank(town,bays,previous=null){
 const place=towns.indexOf(town)
 if(place<0)throw RangeError('Unknown coast')
 const [cap,slate,paint,canopy]=ports[place]
 if(previous&&previous.town===town)return stitch(town,bays,previous)
 const large=new Float32Array(bays.length*WIDTH*15),small=new Float32Array(bays.length*WIDTH*44),runs=[]
 let main=0,detail=0
 for(const b of bays){
   const {x,z,nx,nz,bare,lane,seed}=b,pier=b.quay===2
   const dice=noise(seed+10031*place),start=detail,first=main
   // Along the edge, vertical, seaward. The angle tilts a beam within the face.
   function put(a,h,out,w,t,d,color,material=0,roll=0,light=1,fine=false){
     const dest=fine?small:large
     let k=fine?detail:main
     dest[k++]=x+a*nz+nx*out;dest[k++]=h;dest[k++]=z-a*nx+nz*out
     dest[k++]=w;dest[k++]=t;dest[k++]=d;dest[k++]=nx;dest[k++]=nz
     dest[k++]=Math.cos(roll);dest[k++]=Math.sin(roll)
     dest[k++]=color[0]*light;dest[k++]=color[1]*light;dest[k++]=color[2]*light;dest[k++]=material
     if(fine)detail=k;else main=k
   }
   function fit(a,h,out,w,t,d,color,material=0,roll=0,gain=1){
     put(a,h,out,w,t,d,color,material,roll,gain,true)
   }
   // A narrow overhang at the street. Upper surface kept flush. Split joints
   // and a shadowed drip course below break the old straight eight metre slab.
   put(0,7.69,.158,8,.60,.388,cap,0,0,.90+dice()*.2)
   fit(0,7.29,.077,8,.155,.25,slate)
   // Consecutive cells on the long north and south avenues have seeds
   // 576 apart. A seed alone repeats the same tree along an entire avenue.
   const port=(seed*11+Math.floor((nz*x+nx*z+580)/8)*5+place+1737)%9
   // One ladder every seven bays, with a break in the rails above it.
   // Keep the two ends of a run independent of the number of surviving bays.
   const along=Math.floor((x*nz-z*nx)/8),bay=(along+3*b.side+155+place)%7
   const ladder=pier&&bare&&!lane&&bay===0,station=pier&&bare&&!lane&&bay===3
   if(pier){
     // Heavy fenders, iron bands and bolted diagonal ties. The same volumes
     // are seen at the surface, in the reflection, and by a swimmer.
     put(0,3.06,.06,8,8.56,.101,wet,5,0,.84+dice()*.36)
     put(0,6.89,.17,8,.60,.41,oak)
     put(0,3.21,.165,8,.47,.37,wet)
     for(const i of [-2,2]){
       const high=7.06+dice()*.21
       put(i,(high-7)*.5,.42,.56,7+high,.61,oak,1,0,.91+dice()*.43)
       fit(i,6.47,.43,.63,.27,.68,iron)
       fit(i,4.00,.44,.61,.18,.67,soot)
       fit(i,5.73,.736,.36,.37,.05,iron)
       fit(i,5.73,.775,.13,.13,.055,brass)
     }
     fit(0,4.96,.188,4.71,.26,.29,oak,1,seed%3===0?.71:-.71)
     if(bare&&!lane&&port<=2&&!ladder&&!station){
       fit(0,8.09,-.42,.85,.17,.73,iron)
       fit(0,8.37,-.42,.38,.53,.37,paint)
       fit(0,8.64,-.42,.84,.19,.48,paint)
     }
     if(ladder){
       for(const i of [-.46,.46]){
         fit(i,4.33,.606,.083,9.61,.095,amber,6)
         fit(i,9.081,.33,.111,.115,.655,chalk,6)
         fit(i,8.77,.606,.113,.32,.116,chalk,6)
       }
       for(let k=0;k<18;k++)fit(0,.03+k*.444,.636,.98,.071,.096,k%4===1?chalk:amber,6)
     }else if(station){
       // Enamel life ring on the river side of the handrail.
       for(let j=0;j<12;j++){
         const phase=j*Math.PI/6
         fit(.361*Math.cos(phase),8.625+.361*Math.sin(phase),.214,.211,.107,.122,
           j%3===0?chalk:[.892,.18,.046],0,phase+Math.PI*.5)
       }
     }
   }else{
     // The inclined apron is inside the body's 1.46 m wall clearance.
     // Clinker blocks and fractured riprap taper into green wet stone.
     put(0,1.15,.31,8,4.77,.68,slate,5,0,.8+dice()*.22)
     fit(0,3.59,.225,7.978,.226,.57,cap,1)
     const slots=3+Math.floor(dice()*4)
     for(let j=0;j<slots;j++){
       const a=((j+.5)/slots-.5)*8,h=.66+dice()*.90
       put(a,h*.41,.76,8/slots*(1.16+dice()*.21),h*1.21,.87+dice()*.28,
         dice()<.66?slate:wet,2,(dice()-.5)*.77,.54+dice()*.67)
       fit(a+.23,h*.80,.68,1.24+dice()*.95,.71*h+.28,.78,slate,2,(dice()-.5)*.54,.77+dice()*.52)
     }
     fit(0,5.44,.058,7.963,.23,.173,slate)
     for(const a of [-2.6,2.6])fit(a,4.73,.173,.53,1.12,.32,slate)
     if(bare&&!lane&&dice()<.65){
       for(let k=0;k<5;k++){
         const a=-3.45+k*1.42+dice()*.65
         fit(a,3.75+dice()*.13,.39,1.89,.34+dice()*.44,.76,k%2?leafLow:leaf,3,(dice()-.5)*.23)
       }
     }
   }
   if(bare){
     // Support both ends of every span, including after a neighbour falls.
     // Rails follow the river and stop at the mouth of each street.
     if(!lane){
       const coat=pier?iron:paint
       if(ladder){
         for(const i of [-3.93,-.53,.53,3.93])fit(i,8.54,.086,.09,1.13,.10,coat)
         for(const a of [-2.26,2.26]){
           fit(a,9.137,.083,3.48,.104,.141,oak)
           fit(a,8.57,.083,3.48,.060,.082,iron)
         }
       }else{
         for(const i of [-3.93,-1.31,1.31,3.93])fit(i,8.54,.086,.09,1.13,.10,coat)
         fit(0,9.137,.083,8,.104,.141,pier?oak:iron)
         fit(0,8.75,.083,8,.052,.065,iron)
         fit(0,8.40,.083,8,.052,.065,iron)
       }
     }
     if(!lane&&!ladder&&!station&&(!pier&&port%3===1||pier&&port===4)){
       const h=4.25+dice()*2.73,a=(dice()-.5)*2.56
       // Rooted at the verge. A bent limb, shadow leaves and sunlit crown.
       put(a,8+h*.36,-.47,.255,h*.72,.284,oak)
       fit(a-.34,8+h*.53,-.31,.159,h*.33,.161,oak,0,.54)
       fit(a+.42,8+h*.55,-.31,.171,h*.40,.171,oak,0,-.49)
       put(a,8+h*.80,-.32,4.88,h*.78,4.01,leafLow,3,-.1,.9+dice()*.21)
       put(a-.58,8+h*.97,-.47,4.14,h*.68,3.54,canopy,3,.13,.85+dice()*.3)
       put(a+1.19,8+h*.83,-.51,2.94,h*.53,3.52,canopy,3,-.16,.66+dice()*.21)
       // Bed edging at the grate and a short run of warm park seating
       // on its water side. The centre of the walk stays completely open.
       fit(a,8.06,-.36,1.98,.12,.81,iron)
       fit(a,8.13,-.36,1.76,.04,.68,leafLow)
       for(let k=0;k<9;k++){
         const m=6.2831853*k/9,rr=1.27+dice()*.84
         fit(a+Math.cos(m)*rr,8+h*(.79+dice()*.31),-.39+Math.sin(m)*rr*.81,
          1.43+dice()*1.53,1.36+dice()*1.09,1.51+dice()*.9,
          k%4===1?leaf:canopy,3,(dice()-.5)*.84,.88+dice()*.62)
       }
       const b=a<0?2.18:-2.18
       for(const j of [b-.81,b+.81])fit(j,8.235,-.28,.084,.47,.47,iron)
       for(let k=0;k<3;k++)fit(b,8.495,-.12-.18*k,2.12,.091,.153,oak,1)
       fit(b,8.844,-.052,2.12,.247,.10,oak,1)
     }else if(!lane&&!ladder&&port%4===2){
       const a=pier?-1.7:1.8
       put(a,10.04,.02,.124,4.15,.132,iron)
       fit(a,8.43,.02,.266,.92,.248,iron)
       fit(a,12.02,.02,.91,.11,.227,iron)
       put(a+.31,11.89,.015,.536,.197,.276,lamp,4)
       fit(a,10.94,-.089,.6,.34,.065,paint)
       fit(a,10.97,-.13,.38,.05,.025,chalk)
     }
   }
   if(main-first>15*WIDTH||detail-start>44*WIDTH)throw RangeError('Quay instance count')
   runs.push({x,z,seed,quay:b.quay,bare,lane,first,last:main,start,end:detail})
 }
 return {large:large.slice(0,main),small:small.slice(0,detail),runs}
}
// Skip fine metalwork and seams when they become smaller than one pixel.
// All stones, piles and tree crowns persist past the end of this range.
export function fitBank(bank,off,vp,mirror,curve,dst){
 let n=0
 for(const bay of bank.runs){
   const x=bay.x+off[0],z=bay.z+off[2],y=off[1]+(mirror?-5.7:5)-curve.drop(x,z)
   const d=x*x+y*y+z*z
   if(d>240*240)continue
   const w=vp[3]*x+vp[7]*y+vp[11]*z+vp[15]
   if(w< -14)continue
   if(Math.abs(vp[0]*x+vp[4]*y+vp[8]*z+vp[12])>w+55||
      Math.abs(vp[1]*x+vp[5]*y+vp[9]*z+vp[13])>w+55)continue
   const next=n+bay.end-bay.start
   if(next>dst.length)break
   dst.set(bank.small.subarray(bay.start,bay.end),n)
   n=next
 }
 return n/WIDTH
}
