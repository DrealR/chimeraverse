// The eight visitors as people: a face, hair, hands and the clothes of their own book.
// Sources are the first editions and the art of their time. No machine part is used on them.
// Only the picture is made here. Reach, timing and hits stay with the arena.
import {frame,at,tilt,shift,link} from '../harbor/rush-frames.mjs'
const {sin,cos,PI,hypot,max,min}=Math
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=(v,or=[0,1,0])=>{const l=hypot(...v);return l>1e-5?v.map(x=>x/l):or}
const minus=(p,q)=>[p.x-q.x,p.y-q.y,p.z-q.z]
/** A frame from its up and, as near as it can be, its front. */
export function basis(p,up,front){
 const y=unit(up);let z=front.map((v,i)=>v-dot(front,y)*y[i])
 if(hypot(...z)<1e-3){const q=Math.abs(y[1])<.9?[0,1,0]:[1,0,0];z=q.map((v,i)=>v-dot(q,y)*y[i])}
 z=unit(z);const x=cross(y,z)
 return {x:p.x,y:p.y,z:p.z,xx:x[0],xy:x[1],xz:x[2],yx:y[0],yy:y[1],yz:y[2],zx:z[0],zy:z[1],zz:z[2]}
}
const ahead=g=>[g.zx,g.zy,g.zz],up=g=>[g.yx,g.yy,g.yz],aside=g=>[g.xx,g.xy,g.xz]
/** Where loose cloth and long hair point: down, and away from the way the body moves, never through the body. */
export function fall(a,front,time,weight=1){
 const v=[a.visualVX??0,a.vy??0,a.visualVZ??0],k=.042/weight,d=[-v[0]*k,-1-v[1]*k*.7,-v[2]*k],c=dot(d,front)
 if(c>-.08)for(let i=0;i<3;i++)d[i]-=front[i]*(c+.08)
 if(!a.calm){d[0]+=.03*sin(time*2.3+a.id);d[2]+=.03*sin(time*1.9+a.id*2)}
 return unit(d,[0,-1,0])
}
export const turnHead=(a,r,s)=>tilt(frame(r.top.x,r.top.y+.05*s,r.top.z,(a.yaw??r.angle??0)+(a.lookYaw??0)),(a.lookPitch??0)*.8+.02,0,(r.lean??0)*.09)
// In a blow the thing in the hand lies on the arena's own line. At rest nothing can land, so it is
// carried up and out to the side, clear of the face.
const pairOf=a=>a.kind===1
function ease(a){
 const t=a.time??0,want=a.act||a.rig.beams?.[0]?.live?0:1,dt=max(0,min(.1,t-(a.restAt??t)))
 if(a.rest===undefined)a.rest=want
 a.restAt=t;return a.rest+=max(-dt*9,min(dt*2.6,want-a.rest))
}
function outward(a,i,lift=.86,wide=.5,lead=.3){const y=a.rig.angle??a.yaw??0,q=i?-1:1;return unit([cos(y)*q*wide+sin(y)*lead,lift,-sin(y)*q*wide+cos(y)*lead])}
/** The line of what hand i holds: where it starts, which way it points and how far it reaches. */
export function line(a,i){
 const r=a.rig,b=r.beams?.[i],p=r.arms[i].hand,yaw=r.angle??a.yaw??0
 let v=b?.tip&&b?.base?minus(b.tip,b.base):[sin(yaw)*.5,.8,cos(yaw)*.5];v=unit(v)
 const far=b?.tip?hypot(...minus(b.tip,p)):1.9*(r.scale??1)
 if(i&&SIDE.has(a.legend.id))v=outward(a,1,.9,.42,.12)
 else if(!pairOf(a)){const k=ease(a),q=outward(a,i);v=unit(v.map((x,j)=>x*(1-k)+q[j]*k))}
 return {p,v,far}
}
const SIDE=new Set(['nemo','creature'])
/** The light of the fight, in the hand it belongs to. The Monkey King's staff is no light: only its path glows. */
export function wield(a,i){
 const id=a.legend.id
 if(id==='monkey'){const b=a.rig.beams[i];return {base:[b.base.x,b.base.y,b.base.z],tip:[b.tip.x,b.tip.y,b.tip.z],bare:!a.lone}}
 if(i)return null
 const {p,v,far}=line(a,0),s=a.rig.scale??1,from={achilles:.8,beowulf:.32}[id]??.2,to=(q)=>[p.x+v[0]*q,p.y+v[1]*q,p.z+v[2]*q]
 return {base:to(from*s),tip:to(far),bare:false}
}
/** The hand and what it holds: y runs along the shaft, z leads out over the knuckles. */
export function grip(a,i){
 const r=a.rig,m=r.arms[i],yaw=r.angle??a.yaw??0,fwd=[sin(yaw),0,cos(yaw)]
 const along=line(a,i).v
 return basis(m.hand,hypot(...along)>1e-4?along:[0,1,0],m.joint?minus(m.hand,m.joint):fwd)
}
const ink=0x15151c,night=0x1a1a22,white=0xf6f1e4,gold=0xe9b23c,bronze=0xc98a3c,iron=0x8b939c,leather=0x6a4024
// Broad in the shoulder, deep in the chest, narrow in the waist, with big hands and feet.
const FIGHTER={bulk:1.2,waist:1.02,arm:1.36,leg:1.34,foot:1.3,neck:1.4,pull:.03}
export const looks={
 monkey:{skull:'ape',size:.76,fur:0x94591c,skin:0xf0b894,body:'scales',cloth:0xe9a018,shine:'enamel',sleeve:'furarm',sleeves:0x74441a,yoke:0xc4281f,cuffs:[0xffc62e,'bracer',1.12,'chrome'],hands:0x74441a,legs:['trouser',0xa8241c],shins:['gaiter',0xf4ead2],feet:['boot',0x2a2430],skirts:[['skirt',0xa8241c,.98,1.06],['tiger',0xf59a2c,.74,1.2]],sash:0xd42a1e,belt:1.5,...FIGHTER},
 beowulf:{...FIGHTER,skull:'man',size:.72,skin:0xe2ab88,hair:0xb0622a,eye:0x3f6d8c,brow:'thick',body:'mail',cloth:0x9aa4ad,shine:'chrome',sleeve:'sleeve',sleeves:0x7c2f27,cuffs:[leather,'fore',1.18],hands:0xe2ab88,legs:['trouser',0x4c4436],shins:['gaiter',0xa8976c],feet:['boot',0x4a3020],skirts:[['skirt',0x7c2f27,.86,1.0],['links',0x9aa4ad,.66,1.1,'chrome']],sash:leather,cape:['pelt',0x5a4230,1.62]},
 achilles:{...FIGHTER,skull:'man',size:.69,skin:0xd99f76,hair:0xc89038,eye:0x355a78,brow:'brows',body:'plate',cloth:0x9c5519,shine:'chrome',sleeve:'upper',sleeves:0xd99f76,cuffs:[0xd99f76,'fore'],hands:0xd99f76,legs:['thigh',0xd99f76],shins:['greave',0xa8621e,'chrome'],feet:['foot',0xd99f76],skirts:[['skirt',0xb32222,.86,1.16],['strips',0x7a3e1c,.68,1.3]],cape:['cloak',0xb01f24,1.95]},
 robin:{arm:1.12,leg:1.1,pull:.14,skull:'man',size:.7,skin:0xe6b290,hair:0x7a4a22,eye:0x3e6a3c,brow:'brows',body:'chest',cloth:0x2f8a3c,sleeve:'sleeve',sleeves:0x2f8a3c,cuffs:[leather,'fore',1.15],hands:0xe6b290,legs:['thigh',0x7d5a34],shins:['straight',0x6a4024],feet:['boot',0x5a3620],skirts:[['skirt',0x2f8a3c,.7,1.06]],sash:0x54321c},
 scheherazade:{leg:.62,skull:'lady',size:.66,skin:0xd89a70,hair:0x1c1518,eye:0x4a2a18,brow:'fine',body:'bust',cloth:0x8a2f8f,sleeve:'upper',sleeves:0x8a2f8f,cuffs:[0x9d3aa3,'cuff',1.25],hands:0xd89a70,legs:['trouser',0x7a2a80],shins:['trouser',0x7a2a80],feet:['boot',0xc23a5a],skirts:[['robe',0x8a2f8f,1.74,1.16]],sash:gold,slim:.86,arm:.82},
 nemo:{bulk:1.06,arm:1.14,leg:1.12,pull:.14,skull:'man',size:.7,skin:0xd9a583,hair:0x1f1a1c,eye:0x1c1c22,brow:'thick',body:'coat',cloth:0x20365c,sleeve:'sleeve',sleeves:0x20365c,cuffs:[0x20365c,'straight',1.12],hands:0xd9a583,legs:['trouser',0x1a2742],shins:['straight',0x23201f],feet:['boot',0x1c191a],skirts:[['skirt',0x20365c,.8,1.12]]},
 creature:{skull:'gaunt',size:.76,flesh:'flex',skin:0x8c957f,hair:0x121014,eye:0xb0a66c,brow:'thick',body:'bare',cloth:0x87907a,sleeve:'upper',sleeves:0x808974,cuffs:[0x808974,'fore',1.0],hands:0x7b8470,legs:['trouser',0x3a3d46],shins:['shin',0x7b8470],feet:['foot',0x7b8470],skirts:[['rags',0x6b4a30,.78,1.04]],sash:0x2c2018,cape:['shreds',0x37322f,2.2],bulk:1.22,arm:1.24,leg:1.22,pull:.1},
 count:{skull:'old',size:.72,flesh:'flex',skin:0xe6d8ca,hair:0xd3d6dc,eye:0xc81a14,brow:'thick',body:'coat',cloth:0x363644,sleeve:'sleeve',sleeves:0x363644,cuffs:[0x363644,'straight',1.05],hands:0xe6d8ca,legs:['trouser',0x2c2c38],shins:['trouser',0x2c2c38],feet:['boot',0x17171d],skirts:[['skirt',0x363644,.98,1.06]],cape:['bat',0x282836,2.5],arm:1.06,leg:1.06,pull:.14}
}
// What nobody can see from forty metres off is not drawn there.
export const TINY=new Set(['irises','pupils','apeirises','lids','lips','fangs','teeth','lashes','drop','hoops','badge','buttons','knot','seam','stitch','sandal','sash'])
export function drawFigure(h,a,time,kit={}){
 const L=looks[a.legend.id],r=a.rig,s=r.scale,far=kit.lod>1,near=!kit.lod
 const put=(shape,m,c,g,w=1,l=w,d=w,x=0,y=0,z=0)=>{if(!far||!TINY.has(shape))h.stamp(shape,m,c,g,s*w,s*l,s*d,s*x,s*y,s*z)}
 const move=(g,x,y,z)=>shift(g,x*s,y*s,z*s),wide=L.bulk??L.slim??1,thick=L.leg??wide,skinny=L.arm??wide,waist=L.waist??wide
 // The trunk stands on the belt and reaches the shoulders the arms are hung from.
 const trunk=link(r.belt,r.chest,r.angle,0),tall=(trunk.d/s)/.969,face=ahead(trunk)
 const flesh=L.flesh??'skin',skinned=c=>c===L.skin||c===L.hands?flesh:'flex'
 put(L.body,L.shine??(L.body==='bare'?flesh:'flex'),L.cloth,trunk,wide,tall,wide)
 const hips=a.glide?.shell?.belt??frame(r.belt.x,r.belt.y,r.belt.z,a.yaw)
 if(L.sash)put('sash','flex',L.sash,trunk,waist*1.03,L.belt??1,waist*1.05,0,.06,0)
 // Neck and head.
 const head=turnHead(a,r,s),nape=link(at(trunk,0,1.0*s*tall,-.02*s),head,r.angle,.4)
 put('nape',L.fur?'flex':flesh,L.fur??L.skin,nape,L.skull==='lady'?.72:.98*(L.neck??wide),min(.62,nape.d/s*.9),L.skull==='lady'?.72:.98*(L.neck??wide))
 drawHead(put,L,a,head,far,near,time,trunk,h,s)
 // Legs, then the cloth over them.
 const knees=[]
 for(let j=0;j<2;j++){
   const l=r.feet[j],yaw=a.footYaw??a.yaw,thigh=link(l.knee,l.hip,yaw),shin=link(l.ankle,l.knee,yaw)
   put(L.legs[0],skinned(L.legs[1]),L.legs[1],thigh,thick,thigh.d/s*1.04,thick)
   put('pearl','flex',L.legs[1],frame(l.knee.x,l.knee.y,l.knee.z,yaw),.235*thick,.25*thick,.25*thick)
   put(L.shins[0],L.shins[2]??'flex',L.shins[1],shin,thick,shin.d/s*1.02,thick)
   const heel=frame(l.ankle.x,l.ankle.y,l.ankle.z,l.soleYaw??yaw),shoe=tilt(heel,max(0,min(.7,((l.ankle.y-l.toe.y)/s-.10)*2.2)),0,0)
   put(L.feet[0],skinned(L.feet[1]),L.feet[1],shoe,1.08*(L.foot??wide))
   if(L.feet[0]==='foot'&&a.legend.id==='achilles')put('sandal','flex',leather,shoe,1.1*(L.foot??1))
   knees.push({k:minus(l.knee,r.belt),n:minus(l.ankle,r.belt)})
 }
 const f=ahead(hips),order=dot(knees[0].k,f)>=dot(knees[1].k,f)?[0,1]:[1,0]
 put('sash','flex',L.skirts[0][1],trunk,1.07*waist,2.6,1.1*waist,0,-.13,0)
 for(const [shape,color,long,girth,shine] of L.skirts)for(const side of [0,1]){
   const lead=knees[order[side]],rest=knees[order[1-side]],q=long>1.2?.55:0
   const way=[0,1,2].map(i=>(lead.k[i]*(1-q)+lead.n[i]*q)*.68+(rest.k[i]*(1-q)+rest.n[i]*q)*.32),z=side?f.map(x=>-x):f
   put(shape,shine??'flex',color,move(basis(r.belt,way.map(x=>-x),z),0,.09,0),girth*waist,long,girth*waist)
 }
 // Arms and closed hands.
 for(let i=0;i<min(2,r.arms.length);i++){
   const m=r.arms[i];if(a.broken?.[i])continue
   const below=link(m.hand,m.joint,r.angle),[tint,shape,fat=1,shine]=L.cuffs,pull=L.pull??.2
   const root=at(trunk,(i?-1:1)*.1*wide,1.06*s*tall,-.02*s),seat={x:m.base.x*(1-pull)+root.x*pull,y:m.base.y*.8+root.y*.2-.05*s,z:m.base.z*(1-pull)+root.z*pull},top=link(m.joint,seat,r.angle),yoke=link(seat,root,r.angle),worn=L.sleeves??L.cloth,feel=skinned(worn)
   put('slope',L.yoke?'flex':feel,L.yoke??worn,yoke,skinny,yoke.d/s*1.02,skinny)
   put('pearl',L.yoke?'flex':feel,L.yoke??worn,frame(seat.x,seat.y,seat.z,r.angle),.264*skinny,.264*skinny,.27*skinny)
   if(L.yoke)put('capsleeve','flex',L.yoke,top,skinny,top.d/s*1.02,skinny)
   put(L.sleeve,feel,worn,top,skinny,top.d/s*1.04,skinny)
   put('pearl',feel,worn,frame(m.joint.x,m.joint.y,m.joint.z,r.angle),(L.sleeve==='upper'?.185:.222)*skinny,.2*skinny,(L.sleeve==='upper'?.185:.222)*skinny)
   if(fat>1.1&&shape!=='cuff'||shape==='cuff')put(L.fur?'furfore':'fore',skinned(L.hands),L.hands,below,.92*skinny,below.d/s,.92*skinny)
   put(shape,shine??skinned(tint),tint,below,fat*skinny,below.d/s*(shape==='cuff'?.98:.94),fat*skinny,0,.02,0)
   put('fist',L.fur?'flex':flesh,L.hands,grip(a,i),1.16*skinny)
   if(a.legend.id==='count')put('axle','flex',0xf6f3ea,below,.25,.085,.25,0,-.36*below.d/s,0) // a white cuff at the wrist
   if(a.legend.id==='creature'){put('stitch','flex',0x4a1f1a,top,skinny*1.02,1,skinny*1.02,0,(i?-.08:.12)*1,0);put('stitch','flex',0x4a1f1a,below,skinny*.82,1,skinny*.82,0,-.26,0)}
 }
 dressUp(put,move,L,a,r,s,trunk,hips,far,near,tall,wide,time)
 if(L.cape){
   const [shape,color,long]=L.cape,way=fall(a,face,time,1.1),hook=at(trunk,0,1.09*s*tall,-.02*s)
   const g=basis(hook,way.map((x,i)=>-x*.86+up(trunk)[i]*.14),face),W=(L.pull<.1?1.14:1.06)*wide
   put(shape,'flex',color,g,W,long,W*1.02)
   if(shape==='bat'){put('lining','flex',0xb0161a,g,W,long,W*1.02);put('facing','flex',0xb0161a,g,W,long,W*1.02);put('edging','chrome',0xa7b0bc,g,W,long,W*1.02)}
 }
}
function drawHead(put,L,a,g,far,near,time,trunk,h,s){
 const id=a.legend.id,k=L.size,on=(shape,c,m='flex',grow=1)=>put(shape,m,c,g,k*grow)
 if(L.skull==='ape'){
   on('ape',L.fur);on('mask',L.skin,'skin');on('apeears',L.skin,'skin');on('tufts',0xb47a30)
   on('apeeyes',0xffe27a);on('apeirises',ink)
   on('fillet',0xffc62e,'chrome');on('knot',0xffc62e,'chrome');on('plumes',0xd3241c);return
 }
  const flesh=L.flesh??'skin'
 on(L.skull,L.skin,flesh)
 if(id!=='achilles')on(id==='count'?'points':'ears',L.skin,flesh)
 if(!a.alive)on('eyes',L.skin,flesh)
 else if(far)on('eyes',0x4a3630)
 else{on('eyes',id==='count'?0xf3dcd2:id==='creature'?0xe8dca8:white);on('irises',L.eye);on('pupils',ink,'enamel')}
 on('lids',{scheherazade:0xb8784e,creature:0x565f4b,count:0xa99a92}[id]??L.skin,flesh)
 on(L.brow,id==='creature'?ink:id==='count'?0x82868f:L.hair)
 on('lips',{creature:0x17120f,count:0x9c2a2c,scheherazade:0xb0303c}[id]??0xb06a58)
 const way=fall(a,ahead(trunk),time,1.6),hung=()=>basis(g,way.map((x,i)=>-x*.8+up(g)[i]*.2),ahead(g))
 switch(id){
 case 'beowulf':on('short',L.hair);on('great',L.hair);on('tash',L.hair,'flex',1.03);put('curtain','flex',L.hair,hung(),k*.98,k*.8,k*.98);on('helm',0x9aa2aa,'chrome');put('boar','chrome',0xe0a63a,shift(g,0,-.27*k*s,.02*s),k*1.5);break
 case 'achilles':on('corinth',0xb06a22,'chrome');on('ridge',0x8a5a26,'chrome');on('crest',0xc4242a);put('curtain','flex',L.hair,hung(),k*.86,k*.62,k*.86);break
 case 'robin':on('short',L.hair);on('trim',L.hair);on('tash',L.hair,'flex',1.0);on('bycocket',0x1f7a34);put('feather','flex',0xd8291f,tilt(shift(g,.34*k*s,.36*k*s,.02*s),-.12,0,-.26),k*1.05);break
 case 'scheherazade':on('lashes',ink);on('parted',L.hair);on('locks',L.hair);on('veil',0x1fa3a0);put('curtain','flex',0x1fa3a0,hung(),k*1.2,k*2.0,k*1.2);on('diadem',gold,'chrome');on('crescent',0xffd45a,'chrome');on('drop',0xc8202c,'enamel');on('hoops',gold,'chrome');break
 case 'nemo':on('short',L.hair);on('beard',L.hair);on('tash',L.hair,'flex',1.03);on('kepi',0x182a4a);on('badge',0xffc940,'chrome');break
 case 'creature':on('teeth',white);on('wild',L.hair);on('locks',L.hair,'flex',1.06);put('curtain','flex',L.hair,hung(),k*1.12,k*1.5,k*1.12);break
 case 'count':on('fangs',white);on('swept',L.hair);on('long',L.hair,'flex',1.0);break
 }
}
function dressUp(put,move,L,a,r,s,trunk,hips,far,near,tall,wide,time){
 switch(a.legend.id){
 case 'monkey':put('collar','flex',0xc4281f,trunk,1.3,tall,1.3);put('ends','flex',0xd42a1e,trunk,1.3,.95,1.2,0,.06,.06);put('tail','flex',L.fur,hips,1.2,1.05,1.05);break
 case 'beowulf':put('ruff','flex',0x4a3524,trunk,1.2,tall*1.05,1.2);put('seal','chrome',gold,trunk,.2,.16,.09,0,.06,.27);break
 case 'robin':put('hoodcape','flex',0x1d5c2c,move(trunk,0,1.2*tall,0),1.0,1.05,1.3);put('seal','chrome',gold,trunk,.17,.14,.09,0,.06,.27);break
 case 'scheherazade':for(const [q,y] of [[.17,1.1],[.235,1.04]])put('hoop','chrome',gold,tilt(move(trunk,0,y*tall,.0),PI/2-.28,0,0),q,q*.86,.5);put('ends','flex',gold,trunk,.9,1.1,.96,0,.06,.02);break
 case 'nemo':put('buttons','chrome',gold,trunk,1,tall,1.12);put('collar','flex',0x182a4a,trunk,1,tall,1);break
 case 'creature':put('seam','flex',0x3c1a16,trunk,wide,tall,wide*1.02);put('mantle','flex',0x6b4f38,move(trunk,0,1.17*tall,-.03),1.34,1.25,1.4);break
 case 'count':put('collar','flex',0xf2efe6,trunk,1.02,tall,1.02);put('shirt','flex',0xf6f3ea,trunk,1,tall,1.12);break
 }
}
/** What they carry. Each thing lies on the arena's own line, so what you see is what lands. */
export function drawProps(h,a,time,lod=1){
 const r=a.rig,s=r.scale||1,yaw=r.angle??a.yaw??0,id=a.legend.id,near=lod<2
 const put=(shape,m,c,g,w=1,l=w,d=w,x=0,y=0,z=0)=>h.stamp(shape,m,c,g,s*w,s*l,s*d,s*x,s*y,s*z)
 const body=r.neck?link(r.belt,r.chest,yaw):frame(r.chest.x,r.chest.y,r.chest.z,yaw),chest={...body,x:r.chest.x,y:r.chest.y,z:r.chest.z}
 const right=grip(a,0),left=grip(a,1),reach=(i,or)=>{const b=r.beams?.[i],p=r.arms[i].hand;return b?.tip?max(.6,hypot(b.tip.x-p.x,b.tip.y-p.y,b.tip.z-p.z)/s):or}
 // A plain old hilt. The blade itself is the light of the fight.
 const hilt=(tint,wood,cross,long=.24)=>{rod(right,-long,.12,.07,wood);put('cap','chrome',tint,right,cross,.07,.1,0,.15,0);put('pearl','chrome',tint,right,.12,.12,.12,0,-long-.04,0)}
 const tie=name=>h.tie?.(name),rod=(g,from,to,w,c,m='flex',shape='axle',d=w)=>put(shape,m,c,g,w,to-from,d,0,(from+to)/2,0)
 const free=!a.gone&&!a.gear // the hilt of a blade of light. With a table of things (kit.mjs) own-things.mjs draws what came in its place
 const kept=!a.gear||!!a.ware?.kept&&a.ware.seat===a.id // what they carried before the table stays as it is, in the same hand
 switch(id){
 case 'monkey':{
   if(a.gone||!kept)break
   tie('staff')
   const R=reach(0,1.7),B=reach(1,1.7)+.52,low=-B,high=R
   rod(right,low,high,.15,0xc8281c)
   for(const [p,q] of [[high-.7,high],[low,low+.7]])rod(right,p,q,.21,0xffc62e,'chrome')
   for(const y of [high-.76,high-.02,low+.76,low+.02])put('flange','chrome',0xffe08a,right,.28,.09,.28,0,y,0)
   break
 }
 case 'beowulf':{
   tie('shield')
   const back=tilt(shift(chest,0,-.18*s,-.78*s),0,PI,.2)
   put('planks','flex',0x8f2a24,back,.66,.66,1);put('hoop','chrome',iron,back,.66,.66,1);put('pearl','chrome',0xb7bec5,back,.3,.3,.24,0,0,.08)
   if(near)for(let i=0;i<4;i++)put('beam','flex',gold,tilt(shift(back,0,0,.055*s),0,0,i*PI/4),.07,1.12,.02)
   if(!free)break
   tie('sword')
   put('cap','chrome',gold,right,.62,.13,.17,0,.27,0);rod(right,-.62,.24,.095,0x5a3420);put('cap','chrome',gold,right,.27,.16,.15,0,-.68,0);put('pearl','chrome',gold,right,.15,.16,.13,0,-.78,0)
   break
 }
 case 'achilles':{
   tie('shield')
   // The shield of the poem: ring inside ring, with the sun at the middle.
   const out=unit(ahead(chest).map((v,i)=>v*.9-aside(chest)[i]*.62+up(chest)[i]*.05)),mid=at(left,0,0,0),g=shift(basis(mid,up(chest),out),0,-.02*s,.16*s)
   put('dish','chrome',0xd9963a,g,.86,.86,.9);put('hoop','chrome',0xf0be5a,g,.85,.85,1.2)
   put('dish','chrome',0x7f2320,g,.66,.66,.7,0,0,.05);put('dish','chrome',0xe6ab4a,g,.5,.5,.6,0,0,.085);put('star','chrome',0xffdf8a,g,.44,.44,1,0,0,.2)
   if(!free)break
   tie('spear')
   rod(right,-1.45,.92,.082,0x7a4a26);rod(right,.86,1.42,.26,0xf0c46a,'chrome','leaf',.3);put('flange','chrome',bronze,right,.13,.14,.13,0,.88,0);rod(right,-1.62,-1.4,.09,bronze,'chrome')
   break
 }
 case 'robin':{
   tie('bow')
   const g=basis(r.arms[1].hand,up(chest).map((v,i)=>v*.97-aside(chest)[i]*.1+ahead(chest)[i]*.12),unit(ahead(chest).map((v,i)=>v*.75-aside(chest)[i]*.66)))
   put('bow','flex',0xb87732,g,1.25,1.5,1.05,0,0,-.27)
   h.bar(at(g,0,-1.42*s,-.215*s),at(g,0,1.42*s,-.215*s),.018*s,0xf4ecd2,'flex',.018*s,'pin')
   tie('quiver')
   const q=tilt(shift(chest,.1*s,-.02*s,-.46*s),.1,0,-.42)
   put('quiver','flex',0x7a4826,q,1.15,1.05,1.15);put('fletch','flex',0xf3ead6,q,1.15,1.05,1.15)
   if(!free)break
   tie('sword')
   hilt(iron,0x5a3420,.44)
   break
 }
 case 'scheherazade':{
   if(!kept)break // it lies on the floor
   tie('book')
   const g=shift(basis(r.arms[1].hand,[.0+ahead(chest)[0]*-.55,.8,ahead(chest)[2]*-.55],ahead(chest)),0,.15*s,.06*s)
   put('volume','flex',0x7a1f2c,g,1.25);put('pages','flex',0xfff4d6,g,1.25);put('beam','chrome',gold,g,.05,.05,.72,0,-.015,0)
   if(!free)break
   tie('sword')
   hilt(gold,0xfff0d0,.34)
   break
 }
 case 'nemo':{
   if(free){
     tie('sword')
     hilt(gold,0x23201f,.4)
   }
   // The black flag he plants at the Pole, with his gold N.
   tie('flag')
   const R=1.95,out=unit(fall(a,ahead(chest),time,.8).map((v,i)=>v*.75-aside(chest)[i]*.8)),y=up(left),x=unit(out.map((v,i)=>v-dot(out,y)*y[i]),aside(left)),z=cross(x,y)
   rod(left,-.7,R+.1,.075,0x8a5a30);rod(left,R+.05,R+.4,.17,gold,'chrome','leaf',.3)
   const flag=shift({x:left.x,y:left.y,z:left.z,xx:x[0],xy:x[1],xz:x[2],yx:y[0],yy:y[1],yz:y[2],zx:z[0],zy:z[1],zz:z[2]},.03*s,(R-.5)*s,0)
   put('flag','flex',0x17171f,flag,1.12);put('letterN','flex',0xffc42e,flag,1.12)
   break
 }
 case 'creature':{
   if(!a.gone&&kept){
     // The first fire he found, carried on a branch.
     tie('brand')
     const R=1.75
     rod(left,-.45,R-.05,.17,0x4a3524,'flex','branch',.17);put('twigs','flex',0x4a3524,left,1.1,R*.8,1.1,0,R*.4,0)
     put('flame','beacon',0xff5412,left,.5,.98,.5,0,R-.16,0);put('flame','beacon',0xffa81e,left,.52,.46,.52,0,R-.16,0)
   }
   if(free){tie('sword');hilt(0x5b5148,0x3a2a1c,.3)}
   break
 }
 case 'count':{
   // The antique silver lamp from the door, and an old straight sword.
   tie('lamp')
   const g=shift(basis(r.arms[1].hand,[0,1,0],ahead(chest)),0,.06*s,.2*s)
   put('lamp','chrome',0xd4dbe2,g,1.12);put('flame','beacon',0xffb03a,g,.13,.26,.13,0,.2,.47)
   if(!free)break
   tie('sword')
   hilt(0xb9c0c8,0x1c1c22,.5)
   break
 }
 }
}
