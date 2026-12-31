// Ra • keep the fighter's last reach. A hull is made once at the fall.
// The joints stay on a single dark frame. Paint flies with its own guards,
// each cold handle is one object. The old break law still flies the metal.
import {emblems} from '../books/emblems.mjs'
import {salvage} from './seams/laws.mjs'
import {breakUp,turn,poseInto,lot} from '../wreck/law.mjs'
import {drawPilot,suits} from '../harbor/rush-body.mjs'
import {aim} from '../harbor/rush-frames.mjs'
const {max,min,hypot,atan2,PI,cos,sin,abs}=Math
const xyz=p=>[p.x,p.y,p.z],minus=(v,p)=>v.map((x,k)=>x-p[k])
const at=r=>[r[3],r[7],r[11]]
const shift=(row,base)=>minus(at(row),base)
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const shape=(r,i)=>[r[i],r[i+1],r[i+2]]
const len=(r,i)=>hypot(...shape(r,i))
const cold=Object.freeze({shell:0xafd3e3,shade:0x1c3956,mask:0xe5ffff,rim:0x47b1cd,lit:0x62f5ff,eye:0xaaffff})
// Only Mica's first suit wears the ice blue and white from the exhibition.
// Tournament visitors, painted chassis, and Mica II retain their own looks.
export const glacial=(name,kit)=>name==='Mica'&&kit.kind==='rush'&&kit.index===2&&!kit.suit?cold:kit.suit
function anchors(r){
 const list=[['helmet',xyz(r.top)],['belt',xyz(r.belt)]]
 for(const [i,arm] of r.arms.entries()){
   list.push(['shoulder'+i,xyz(arm.base)],['cuff'+i,mix(xyz(arm.joint),xyz(arm.hand),.63)])
 }
 for(const [i,leg] of r.feet.entries()){
   list.push(['thigh'+i,mix(xyz(leg.hip),xyz(leg.knee),.51)],['shin'+i,mix(xyz(leg.knee),xyz(leg.ankle),.5)],['boot'+i,xyz(leg.ankle)])
 }
 return list
}
function panel(row,r,points){
 const p=at(row)
 let best=.55*r.scale,tag='chest'+(p[0]<r.chest.x?'A':'B')
 for(const [name,c] of points){
   const d=hypot(...minus(p,c))
   if(d<best){best=d;tag=name}
 }
 return tag
}
// 'dress' supplies the very same hilt geometry seen in the hand. The
// projection is already off. Never copy a loose saber from the arena.
export function rememberSuit(a,f,stamps,dress){
 if(!a?.alive||!Number.isFinite(a.time)||!f.out)return null
 const r=a.rig,ink=stamps(),points=anchors(r),rows=[]
 const held=+(!a.gone&&(!f.arms||f.arms.holds.some(i=>i>=0)))
 const size=r.scale,spine=minus(xyz(r.top),mix(...r.feet.map(leg=>xyz(leg.ankle)),.5))
 let tool='',tied=''
 const mark=(key,...args)=>{
   const before=ink.bins.get(key)?.n??0
   ink.stamp(key,...args)
   const b=ink.bins.get(key)
   if(!b||b.n===before)return
   const row=b.data.slice(before*16,b.n*16)
   const coat=row[15],kind=salvage(tool?3:coat===0?2:1,held)
   if(!kind)return
   const tag=tied|| (kind===3?tool:kind===2?panel(row,r,points):'frame')
   if(tool&&key==='seal'){
     const paint=(a.suit??suits[a.kind]).rim
     for(let k=0;k<3;k++)row[12+k]=((paint>>>(16-k*8))&255)/255
   }
   if(coat>=3){
     // No heat, jets or working eyes after the loss.
     row[15]=2
     for(let j=12;j<15;j++)row[j]*=.13
   }
   rows.push({key,row,tag,wide:max(len(row,0),len(row,4),len(row,8))/size})
 }
 const h={stamp:mark,bar(p,q,w,c,finish='chrome',d=w,key='pin'){
   const b=aim(p,q)
   mark(key,finish,c,b,w,b.d,d)
 }}
 if(a.legend)tied='frame' // a person falls as a person, never in pieces
 drawPilot(h,a,a.time,{lod:1,mid:true,empty:true})
 tied=''
 if(held&&!a.legend){
   for(const [i,b] of r.beams.entries()){
     if(!b.lit||a.lone&&i)continue
     if(a.kind!==1&&f.arms&&i<2&&f.arms.holds[i]<0&&r.beams.length>1)continue
     tool='grip'+(a.kind===1?0:i)
     dress(h,{...a,legend:null,rig:{...r,beams:[{...b,open:0,live:false}]}},a.time,1,true)
   }
   if(a.kind===1&&!a.bare&&r.beams.every(b=>b.lit)){
     tool='grip0'
     const [one,two]=r.beams,p=a.suit??suits[a.kind]
     h.bar(one.base,two.base,.145*size,0x24313d,'chrome')
     const g=aim(one.base,two.base)
     for(const s of [-1,1])mark('flange','chrome',p.rim,g,.2*size,.18*size,.2*size,0,s*g.d*.28)
   }
 }
 if(a.legend){
   tool=''
   // The arena owns the physical saber. These are the pilot's visible
   // insignia, never new weapon pickups or a second score.
   h.tie=name=>{tied='kept-'+name}
   emblems(h,{...a,moon:false},a.time,1)
 }
 return rows.length?{rows,spine,size,front:[sin(r.angle),0,cos(r.angle)]}:null
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const norm=v=>{const d=hypot(...v)||1;return v.map(x=>x/d)}
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
function support(rows,p,u,base){
 let depth=.02
 for(const {row:r} of rows){
   const y=u[0]*(r[3]-base[0]-p.c[0])+u[1]*(r[7]-base[1]-p.c[1])+u[2]*(r[11]-base[2]-p.c[2])
   const e=i=>r[i]*u[0]+r[i+1]*u[1]+r[i+2]*u[2]
   depth=max(depth,.5*hypot(e(0),e(4),e(8))-y)
 }
 return depth
}
// Rest on a broad face, never balance the whole machine on a fingertip.
// The spine lies along the roof. Among rolls, prefer the lowest centre
// of mass with a small bias toward the visor facing up. Only at the hit.
function settle(p,v,rows,base,front){
 const l=p.legs.at(-1),spine=norm(v)
 const side=norm(cross(spine,abs(spine[2])>.95?[1,0,0]:[0,0,1])),along=cross(spine,side)
 let low=Infinity,up
 for(let j=0;j<24;j++){
   const a=PI*j/12,u=along.map((x,i)=>x*cos(a)+side[i]*sin(a))
   const score=support(rows,p,u,base)-.14*dot(u,front)
   if(score<low){low=score;up=u}
 }
 const h=hypot(up[0],up[2])
 p.axis=h>1e-6?[-up[2]/h,0,up[0]/h]:[1,0,0]
 const goal=atan2(h,up[1]),angle=goal+2*PI*Math.round((l.a-goal)/(2*PI))
 if(abs(l.a)>.001){
   const k=angle/l.a
   p.rate*=k
   for(const b of p.legs)b.a*=k
 }
}
function land(p,rows,base,floor){
 const l=p.legs.at(-1),q=[...p.axis.map(x=>-x*sin(l.a/2)),cos(l.a/2)]
 const bottom=support(rows,p,turn(q,[0,1,0]),base)
 const dy=bottom-(l.x[1]-floor(l.x[0],l.x[1]+.03,l.x[2]))
 p.restLift=min(2.2,max(-.39,dy))
}
export function scatter(m,frame){
 const {rows,spine}=frame
 const own=rows.map(({row})=>shift(row,m.base))
 const labels=rows.map(({tag},i)=>tag==='frame'||tag.startsWith('grip')||tag.startsWith('kept-')||lot(m.how.id,i,42)>.15?tag:null)
 const w=m.wreck=breakUp({...m.how,own,at:own,floor:m.floor,clusters:labels})
 m.big=w.named.frame
 m.plates=rows
 m.savedSuit=true
 m.data=new Float32Array(own.length*8)
 const byPiece=w.pieces.map(()=>[])
 rows.forEach((r,i)=>byPiece[w.of[i]].push(r))
 if(m.big)settle(m.big,spine,byPiece[m.big.k],m.base,frame.front)
 for(const p of w.pieces)land(p,byPiece[p.k],m.base,m.floor)
 return w
}
function batch(bins,key){
 let b=bins.get(key)
 if(!b)bins.set(key,b={n:0,data:new Float32Array(32*16)})
 if(b.n>=2048)return null
 if(b.n*16>=b.data.length){
   const a=new Float32Array(b.data.length*2);a.set(b.data);b.data=a
 }
 return b
}
// Draw the same pieces on the station, in the water and on a phone.
// Cache the rotation by solved time so no camera advances the fall.
export function printSuit(bins,{m,t},simple=false){
 if(!m?.savedSuit)return false
 const w=m.wreck
 const time=min(max(t,0),w.still)
 if(m.stampAt!==time){
   poseInto(w,time,w.of,m.data)
   m.stampAt=time
 }
 for(let j=0;j<m.plates.length;j++){
   const {key,row,tag,wide}=m.plates[j]
   if(simple&&wide<.245&&!tag.startsWith('grip')&&!tag.startsWith('kept-'))continue
   const b=batch(bins,key)
   if(!b)continue
   const e=j*8,q=m.data.subarray(e,e+4),d=b.data,k=b.n++*16
   d.set(row,k)
   for(const r of [0,4,8])d.set(turn(q,shape(row,r)),k+r)
   const pos=turn(q,shift(row,m.base))
   for(let i=0;i<3;i++)d[k+4*i+3]=pos[i]+m.data[e+4+i]+m.base[i]
 }
 return true
}
