// Mei · Letters in the wind. The arch really removes city cells. The same
// openings serve an explorer, a ray, the collision law and the falling wall.
import {arch} from './arches/laws.mjs'
const {abs,min,max,floor,round,ceil}=Math
export const quarters=Object.freeze({
 spark:{port:'Spark City',name:'Forklight',style:'split antennae',letter:'The two tips carry the same signal. Listen in the gap.'},
 lantern:{port:'Lantern Reach',name:'The Fold',style:'lantern houses',letter:'When a story goes missing, a house leaves a light for it.'},
 bell:{port:'Bell Deep',name:'The Hollow Choir',style:'bell chambers',letter:'The bells went quiet. A voice in the opening can start them again.'},
 breakwater:{port:'Breakwater City',name:'The Sail Loft',style:'raked sails',letter:'The tide brought pages ashore. Follow the copper roofs to their readers.'}
})
// Tiers share a spine. End walls never overhang the street. Even the
// smallest house has two full-height shoulders to hold up the lintel.
export function buildLot(town,t,tile,P,finish,cell){
 const {w,d,x,z,h,seed}=t
 const [glass,trim,frame]=finish
 const across=!!(seed&16)
 const span=across?d:w,depth=across?w:d
 const W=floor(span/2),D=floor(depth/2)
 const base=max(5,round(h*(town==='bell'?1.32:town==='spark'?1.03:town==='lantern'?.84:1)))
 const family=(seed>>>11)%3
 const cut=(seed>>>3)%5<2
 const floorY=base>=10&&(seed&1)?floor(base*.38):1
 const bridge=floorY+3
 const cap=max(cut?bridge+2:4,base)
 const hilt=town==='lantern'?P.lantern:town==='bell'?P.bell:town==='spark'?P.strip:P.patina
 let height=0,count=0
 const stamp=(a,b,y,id)=>{
    tile(x+(across?b:a),y,z+(across?a:b),id)
    height=max(y,height);count++
 }
 for(let a=0;a<span;a++)for(let b=0;b<depth;b++){
   const A=min(a,span-1-a),B=min(b,depth-1-b)
   const da=abs(2*a+1-span),db=abs(2*b+1-depth)
   const edge=min(A,B),corner=!A&&!B,mid=a===W&&b===D
   const offset=(seed&8)?span-1-a:a
   let heightY=cap
   if(town==='spark'){
     // An inhabited bridge beneath two separate radio masts.
     heightY+=a===1||a===span-2?2+family:0
     if(A===0||B===0)heightY-=min(floor(cap*.25),4)
     if(da<2)heightY-=max(2,floor(cap*.29))
     if(a===1&&b===D)heightY+=4
     if(a===span-2&&b===D)heightY+=2
   }else if(town==='breakwater'){
     // The rake follows the prevailing wind. A bank of light at
     // the leading edge runs up the highest sail, then down to the sea.
     const slope=min(ceil(.48*cap),span+1)
     heightY-=floor(slope*offset/(span-1))
     if(!B)heightY-=2
     if(offset===1&&b===D)heightY+=4
     if(family===1&&B>=2&&A>=2)heightY+=2
   }else if(town==='bell'){
     // Copper cupola on a square belfry. A cluster of small
     // turrets catches the sun. The top lantern rests on the dome.
     heightY+=corner?1+family:edge?max(0,5-floor(Math.hypot(da,db)*.9)):0
     if(mid)heightY+=2
   }else{
     const tier=family+3
     heightY+=min(2,edge)*tier-(corner?1:0)
     if(mid)heightY+=3
   }
   heightY=max(cut?bridge:3,heightY)
   for(let y=1;y<=heightY;y++){
     if(cut&&y>=floorY&&arch(da,y-floorY))continue
     const roof=y===heightY
     let id=glass
     if(town==='lantern'){
       const tier=family+3,level=(y+1)%tier
       // Wide eaves with a real air gap and columns under the corners.
       const over=edge===0&&level!==0&&y>2&&!corner
       if(over&&(!cut||y>bridge||y<floorY-1)&&!roof)continue
       id=level===0?P.cedarDark:corner?level===1?P.lantern:P.cedarRed:
          level===1?P.bronze:(a+b+y)%7===0?P.paperLit:P.glassRose
       if(roof)id=mid?P.lantern:corner?P.bronze:P.cedarDark
     }else if(town==='bell'){
       const tower=!edge&&(A===0?db:da)<2
       // The stone lintel frames a deep recessed bell chamber.
       if(tower&&y>=cap-1&&y<cap&&(!cut||y>bridge))continue
       id=y>cap?y>cap+3?P.bell:P.patina:corner?P.sand:y%5===0?P.bronze:
          tower?P.glassDeep:(a+b)%3===1?P.stone:P.sand
       if(roof)id=mid?P.bell:P.bronze
     }else if(town==='spark'){
       const fin=a===1||a===span-2
       id=corner?P.steel:fin&&B===0?P.glassEdge:
          (y+family)%6===0?P.screen:edge>0?P.glassDeep:glass
       if(roof)id=fin&&b===D?P.strip:fin?P.slab:P.steel
       else if(fin&&b===D&&y>cap+1)id=P.steel
     }else{
       id=offset===1&&b===D&&y>cap?P.steel:corner?P.bronze:
          (y+family)%6===0?P.pier:!B?P.glassDeep:!A?P.glassEdge:glass
       if(roof)id=offset===1&&b===D?P.beacon:P.patina
     }
     if(y===1)id=frame
     if(cut){
       // Copper rail, dark pier, then a short illuminated lintel. The
       // street itself stays open. Looking through it shows the sky.
       if(da<=2&&y===floorY-1)id=trim
       if(da>=3&&da<=4&&y>=floorY&&y<bridge)id=!B&&y===floorY?hilt:P.pier
       if(da<=2&&y===bridge)id=!B?hilt:P.bronze
     }
     stamp(a,b,y,id)
   }
 }
 const centre=[(x+w/2)*cell,(floorY+1)*cell,(z+d/2)*cell]
 return {height:(height+1)*cell,count,
   passage:cut?{id:t.id,centre,axis:across?0:2,half:depth*cell/2,span:span%2?3*cell:2*cell}:null}
}
// A stepped skyline can lose a corner, but not the support under a higher
// level. Look back down the column from above, carrying its required base.
export function shape(landmark,town,P){
 const {t,floors,beacon}=landmark
 const columns=new Map()
 for(let n=floors.length-1;n>=0;n--){
   const {x,z,w,d,y,band}=floors[n],k=y/floors.length
   for(let i=0;i<w;i++)for(let j=0;j<d;j++){
     const a=x+i,b=z+j,key=a+256*b
     const A=min(i,w-1-i),B=min(j,d-1-j),corner=!A&&!B
     let keep=true
     if(w>=3&&d>=3&&band!=='plinth'){
       if(town==='lantern')keep=!corner||y%6===0
       if(town==='spark')keep=A>0||B>0&&k<.72||i===0&&k<.66
       if(town==='bell')keep=!corner||k<.5
       if(town==='breakwater')keep=k<.55||((t.seed&1)?i:w-1-i)>0
     }
     if(keep&&!columns.has(key))columns.set(key,y)
   }
 }
 return (x,y,z,id)=>{
   if(y>(columns.get(x+z*256)??0))return 0
   const corner=(x===t.x||x===t.x+t.w-1)&&(z===t.z||z===t.z+t.d-1)
   if(y===floors.length||id===P.beacon||floors[y-1].band==='spire')return id
   if(town==='lantern')return y%6===0?P.cedarRed:corner&&y%6===5?P.lantern:id
   if(town==='spark')return (x===t.x+1||x===t.x+t.w-2)&&y%9===0?P.strip:id
   if(town==='bell')return y%10===0?P.bronze:corner?P.sand:id
   return beacon&&y%12===0?P.cedarRed:id
 }
}
