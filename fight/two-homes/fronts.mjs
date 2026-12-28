// Deji · a reading of the same crossing. The picture has no clock,
// authority over a pilot, or claim on a world where two crews meet.
import {ports} from './ports.mjs'
import {roads} from './keeps.mjs'
import {homeSide} from './accord.mjs'
import {dispatch} from './atlas.mjs'
const order=ports.map(p=>p.u).sort((a,b)=>a-b)
export function stationX(u,stations=order){
 if(u<=stations[0])return 0
 for(let k=1;k<stations.length;k++)if(u<=stations[k]){
   const lo=stations[k-1]
   return (k-1+(u-lo)/(stations[k]-lo))/(stations.length-1)
 }
 return 1
}
export function fronts(s){
 const seat=s.fighters[s.seat],crew=seat?.side??-1
 // The ring belongs to the passenger. A carrier can move before the
 // passenger's cached pose catches up, so use the reciprocal handoff.
 let mark=seat,ride='',beacon=null
 if(seat?.state==='carried'){
   const id=seat.carriedBy,lantern=id< -1
   const host=lantern?s.stats.day?.arks?.[-2-id]:s.fighters[id]
   const held=host?.state==='up'&&host.carryingBody===seat.i&&
     (lantern?host.built&&host.side===-2-id:host.i===id)
   mark=held?host:null
   if(held){
     ride=lantern?'Lantern ride to '+s.planets[host.side].name:(host.name||'A pilot')+' is carrying you'
     if(lantern&&host.zone==='space')beacon={u:host.u,lat:host.spaceLat??0,alt:host.spaceAlt??0,side:host.side}
   }
 }else if(seat?.state==='down'&&seat.zone==='space'){
   beacon={u:seat.u,lat:seat.spaceLat??0,alt:seat.spaceAlt??0,side:crew,down:true}
 }
 const worlds=s.planets.map((p,i)=>({
   i,name:p.name,up:[0,0],down:[0,0],broken:p.broken===true,
   heart:i>1?null:p.heartAlive?Math.round(p.heartHp*100):0,lit:i<2&&p.heartAlive
 }))
 const flights=[],adrift=[],ships=[],haul=s.stats.day?.routes?.haul
 const cargo=new Map()
 for(const lot of haul?.lots??[]){
   const parcel=lot.unit
   if(parcel?.where==='held')cargo.set(parcel.ids[0],lot.origin)
   if(parcel?.where==='drift'){
     const [u,lat,alt]=parcel.sail
     adrift.push({u,lat,alt,load:lot.origin})
   }
 }
 for(const ship of s.ships??[]){
   if(ship.built&&!ship.destroyed&&ship.zone==='space'){
     ships.push({u:ship.u,side:ship.side,lat:ship.spaceLat??0,alt:ship.spaceAlt??0,
       mine:seat?.state==='aboard'&&seat.shipId===ship.id})
   }
 }
 for(const f of s.fighters){
   // Passengers and rescued pilots ride with someone. They are neither
   // separate ships nor defenders on the last world they visited.
   if(f.zone==='planet'){
     const w=worlds[f.planet]
     if(w&&(f.state==='up'||f.state==='down'))w[f.state][f.side]++
   }else if(f.zone==='space'&&f.state==='up'){
     flights.push({i:f.i,side:f.side,u:f.u,lat:f.spaceLat??0,alt:f.spaceAlt??0,
       load:cargo.get(f.i)??-1,mine:f===mark})
   }
 }
 const paths=roads(haul,s.time).map(t=>({home:t.home,origin:t.origin,glow:t.glow,path:t.path.map(v=>v.slice())}))
 const shore=mark?.zone==='planet'&&(mark.state==='up'||mark.state==='down')?mark.planet:-1
 const rescue=dispatch(s,seat)
 return {worlds,flights,ships,adrift,paths,shore,beacon,ride,rescue,birth:seat?homeSide(seat.i):-1,crew}
}

export function standing(view,i){
 const w=view.worlds[i]
 if(w.broken)return 'Broken'
 if(w.heart!==null&&!w.lit)return 'Heart dark'
 if(w.up[0]&&w.up[1])return 'Both crews'
 if(w.heart!==null)return 'Heart '+w.heart+'%'
 if(w.up[0])return 'Spark only'
 if(w.up[1])return 'Reach only'
 return 'No pilots up'
}

export function whereNext(view){
 if(view.ride)return view.ride
 if(view.beacon?.down)return 'You’re down between worlds'
 if(view.rescue)return view.rescue.notice
 const {worlds,flights,crew}=view
 const count=w=>crew<0?w.down[0]+w.down[1]:w.down[crew]
 const w=worlds.find(p=>!p.broken&&count(p))
 if(w)return w.name+' · '+count(w)+(crew<0?' down':' of yours down')+' · Lift needed'
 if(view.adrift.length)return ports[view.adrift[0].load].treasure+' adrift'
 const carrier=flights.find(f=>f.load>=0&&f.side===crew)??flights.find(f=>f.load>=0)
 if(carrier)return ports[carrier.load].treasure+' → '+worlds[carrier.side].name
 const here=worlds.find(p=>!p.broken&&p.up[0]&&p.up[1])
 if(here)return 'Both crews at '+here.name
 return flights.length||view.ships.length?flights.length+' flying · '+view.ships.length+(view.ships.length===1?' ship':' ships'):'No flights'
}

// One reading of the sky. Equal space between named stops, with linear
// progress inside each leg. Vertical offsets come from the actual crossings.
const ink=['#87eee8','#ffc087']
const seas=['#278da8','#ba5c61','#766eaa','#c8733e','#338d76']
const rims=['#aaf9ff','#ffe092','#c2d2ff','#ffe290','#b3ffd3']
const tags=['Spark','Reach','Cinder','Wells','Mothwake']
const PI=Math.PI
export function portray(ctx,frame,width,height){
 const g=ctx,w=width,h=height,edge=w*.094,space=w-2*edge
 const x=u=>edge+space*stationX(u)
 const y=u=>h*(.55-.24*Math.sin(PI*stationX(u)))
 const arc=(x,y,r,a,b,style,fat=1)=>{
   g.beginPath();g.arc(x,y,r,a,b);g.lineWidth=fat;g.strokeStyle=style;g.stroke()
 }
 const bead=(x,y,r,c)=>{
   g.beginPath();g.arc(x,y,r,0,2*PI);g.fillStyle=c;g.fill()
 }
 const knot=(u,lat,alt)=>[x(u),y(u)-Math.max(-h*.19,Math.min(h*.19,lat*.24+alt*.26))]
 const line=(a,b,c,d,color,size)=>{
   g.beginPath();g.moveTo(a,b);g.lineTo(c,d)
   g.strokeStyle=color;g.lineWidth=size;g.stroke()
 }
 const parcel=(a,b)=>{
   g.save();g.translate(a,b);g.rotate(PI/4)
   g.fillStyle='#ffeeb2';g.fillRect(-3,-3,6,6)
   g.strokeStyle='#694617';g.lineWidth=1;g.strokeRect(-3,-3,6,6);g.restore()
 }
 g.save()
 g.clearRect(0,0,w,h)
 g.lineCap='round'
 for(let i=1;i<69;i++)bead((i*i*41.13)%w,(i*71.51)%h,i%4===1?.85:.45,i%5?'#bbd9ed68':'#ffe4b699')
 g.setLineDash([1.8,4])
 g.beginPath()
 for(let i=0;i<=48;i++){
   const r=i/48
   const b=h*(.55-.24*Math.sin(r*PI))
   if(i===0)g.moveTo(edge,b)
   else g.lineTo(edge+space*r,b)
 }
 g.strokeStyle='#acd1e458';g.lineWidth=1;g.stroke()
 g.setLineDash([])
 for(const t of frame.paths){
   g.beginPath()
   for(const [j,v] of t.path.entries()){
     const [a,b]=knot(...v)
     if(j===0)g.moveTo(a,b)
     else g.lineTo(a,b)
   }
   g.globalAlpha=.14+.7*t.glow/180
   g.strokeStyle=ink[t.home];g.lineWidth=.8+t.glow/83;g.stroke()
 }
 g.globalAlpha=1
 for(const {i,up,broken,down} of frame.worlds){
   const u=ports[i].u,a=x(u),b=y(u),r=(i<2?15:11)*Math.min(1,w/350)
   const size=up[0]+up[1],blue=size?2*PI*up[0]/size:0,start=-PI/2
   if(broken)g.globalAlpha=.55
   const rim=rims[i]??'#eeedee'
   const veil=g.createRadialGradient(a,b,r*.8,a,b,r*2)
   veil.addColorStop(0,rim+'33');veil.addColorStop(.57,rim+'0e');veil.addColorStop(1,rim+'00')
   bead(a,b,r*2,veil)
   const light=g.createRadialGradient(a-r*.47,b-r*.69,0,a-r*.27,b-r*.32,r*1.32)
   light.addColorStop(0,rim);light.addColorStop(.51,seas[i]??'#426b80');light.addColorStop(.98,'#08182c')
   bead(a,b,r,light)
   g.save();g.beginPath();g.arc(a,b,r,0,PI*2);g.clip()
   g.translate(a,b);g.rotate(-.36+i*.17)
   for(let j=0;j<4;j++){
     const m=(j-2)*r*.36
     g.beginPath();g.moveTo(-r,m)
     g.bezierCurveTo(-.4*r,m+4,.15*r,m-4,r,m+((i+j)%4))
     g.strokeStyle=j%2?'#fff7c540':'#00234758';g.lineWidth=.8+j*.44;g.stroke()
   }
   // Canyon rims, ice shelves and the living canopy use the same stop order
   // as the pilot's compass. No random draw while scrubbing a crossing.
   if(i===3||i===2){
     for(let j=0;j<6;j++){
       const px=r*(-1+j*.34),py=r*(.15+.24*Math.sin(j*(i+1)))
       g.fillStyle=i===3?'#ffd17457':'#daf0ff6e'
       g.fillRect(px,py,r*(i===3?.24:.09),r*.45)
     }
   }
   if(i===4)for(let j=0;j<20;j++){
     const a=j*2.4,d=.77*r*Math.sqrt(j/20)
     bead(d*Math.cos(a),d*Math.sin(a),j%3?.65:1.1,j%3?'#8cedb174':'#ffde998e')
   }
   if(i<2)for(let j=0;j<9;j++)bead(r*((j*17)%13-6)/8,r*(.32+.16*Math.sin(j*4)),j%3?.45:.82,'#ffeaab')
   if(broken){line(-3,-r,1,-2,'#05152b',3);line(1,-2,-1,r,'#05152b',2)}
   g.restore()
   arc(a,b,r,0,2*PI,rim+'99',.8)
   if(up[0])arc(a,b,r+4,start+.042,start+blue-.042,ink[0],2.2)
   if(up[1])arc(a,b,r+4,start+blue+.042,start+2*PI-.042,ink[1],2.2)
   if(i===frame.shore){
     for(const phi of [0,PI]){
       arc(a,b,r+7.4,phi-.49,phi+.49,'#fff2c9',1.9)
     }
   }
   if(down[0]+down[1]){
     const sy=b-r-9
     line(a-3,sy,a+3,sy,'#ffb5ba',1.8);line(a,sy-3,a,sy+3,'#ffb5ba',1.8)
   }
   g.fillStyle='#e4ecf0';g.font='600 11px system-ui, sans-serif';g.textAlign='center'
   g.fillText(tags[i]??ports[i].name,a,b+r+19,w*.177)
   g.globalAlpha=1
 }
 for(const ship of frame.ships){
   const [a,b]=knot(ship.u,ship.lat,ship.alt)
   g.beginPath();g.moveTo(a,b-5);g.lineTo(a+5,b+3);g.lineTo(a,b+1);g.lineTo(a-5,b+3);g.closePath()
   g.fillStyle=ink[ship.side];g.fill()
   g.strokeStyle='#061a2e';g.lineWidth=1;g.stroke()
   if(ship.mine)arc(a,b,7,0,PI*2,'#fff6d3',1)
 }
 // The leader carries the mark even when partners share a single position.
 const loads=[],mine=[]
 for(const f of frame.flights){
   const [a,b]=knot(f.u,f.lat,f.alt)
   bead(a,b,3.1,'#09162f');bead(a,b,2.1,ink[f.side])
   if(f.load>=0)loads.push([a,b])
   if(f.mine)mine.push([a,b])
 }
 for(const [a,b] of loads)parcel(a,b)
 for(const [a,b] of mine)arc(a,b,6,0,2*PI,'#fff6d3',1.2)
 for(const f of frame.adrift)parcel(...knot(f.u,f.lat,f.alt))
 if(frame.rescue?.star){
   const {u,lat,alt}=frame.rescue.star,[a,b]=knot(u,lat,alt)
   g.beginPath()
   for(let i=0;i<8;i++){
     const angle=i*PI/4,r=i%2?2.6:8
     const px=a+r*Math.cos(angle),py=b+r*Math.sin(angle)
     if(i===0)g.moveTo(px,py)
     else g.lineTo(px,py)
   }
   g.closePath();g.fillStyle='#ffcd65';g.fill()
   g.strokeStyle='#112332';g.lineWidth=1.3;g.stroke()
   bead(a,b,2.3,'#fff9d6')
 }
 // A separate mark only when no existing flight can hold the ring.
 if(frame.beacon){
   const {u,lat,alt,down,side}=frame.beacon,[a,b]=knot(u,lat,alt)
   bead(a,b,6,'#071629')
   arc(a,b,7,0,2*PI,'#fff6d3',1.4)
   if(down){
     line(a-3,b,a+3,b,'#ffb5ba',2);line(a,b-3,a,b+3,'#ffb5ba',2)
   }else{
     arc(a,b,3.8,0,2*PI,ink[side],1.7)
     bead(a,b,1.9,'#fff4bf')
   }
 }
 g.restore()
}
