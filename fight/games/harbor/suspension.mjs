// The humanoid centre rides above the street. Lower just the transforming
// chassis so that the tyres, after the rig pivot, meet the surviving slab.
// Keep all impulses, launch height and flight in the authoritative frame.
export function axle(grid,x,car,scale){
 if(!grid.district||!(car>0))return x
 const {cell,X,Z}=grid,h=x[1]-cell
 if(h<0||h>5.5)return x
 const a=Math.floor(x[0]/cell+X/2),b=Math.floor(x[2]/cell+Z/2)
 if(!grid.get(a,0,b)||grid.get(a,1,b))return x
 const amount=Math.min(1,car)*Math.min(1,(5.5-h)/2)
 return [x[0],x[1]+(.72*scale-h)*amount,x[2]]
}

const history=new WeakMap(),{sin,cos,hypot,atan2,min,max,exp,PI,floor}=Math
const limit=x=>max(-1,min(1,x)),turn=(a,b)=>atan2(sin(b-a),cos(b-a))
export function motion(f,x,t,grid,m,kind=0){
  let b=history.get(f)
  if(b?.t===t)return b
  const [vx,vy,vz]=f.v,speed=hypot(vx,vz),wing=m?.wing??0,car=m?.car??0
  const driven=wing+car>.25&&speed>.42,angle=driven?atan2(vx,vz):atan2(f.face[0],f.face[2])
  let ground=f.onFoot?x[1]-2.05:null
  if(grid?.district){
    const c=grid.cell,j=floor(x[1]/c)-1
    ground=j>=0&&j<grid.Y&&grid.get(floor(x[0]/c)+grid.X/2,j,floor(x[2]/c)+grid.Z/2)?(j+1)*c:null
  }
  const air=ground==null||x[1]-ground>=3.16||Math.abs(vy)>=7||!!m?.hover
  const hurt=!!(f.out||f.down>.05||f.heldBy?.length||f.within>=0)
  const walk=!air&&!hurt&&wing+car<=.025&&speed>=1
  const reset=!b||t<b.t||t-b.t>.28||hypot(...x.map((v,i)=>v-b.at[i]))>max(28,hypot(...f.v)*(t-b.t)*1.8+7)
  if(reset){
    b={at:x.slice(),t,yaw:angle,footYaw:angle,gait:0,flight:+air,foot:+walk,load:0,bank:0,lean:0,hit:0,brace:0,reach:0,pitch:0,roll:0,vx,vy,vz}
    history.set(f,b)
  }
  const dt=min(.15,t-b.t),ease=(a,z,rate=23)=>a+(z-a)*(1-exp(-rate*dt))
  const bend=turn(b.yaw,angle),rate=wing?6.5:car>.35?4.8:f.act?.live?21:12
  b.yaw+=limit(ease(0,bend,f.act?.live?38:15)/(dt*rate||1))*dt*rate
  b.footYaw+=ease(0,turn(b.footYaw,b.yaw),9)
  b.load=!air&&b.flight>.45&&b.vy< -3?limit(-b.vy*.035):b.load*exp(-10*dt)
  b.vx=ease(b.vx,vx);b.vy=ease(b.vy,vy);b.vz=ease(b.vz,vz)
  b.flight=ease(b.flight,+air);b.foot=ease(b.foot,+walk);b.hit=ease(b.hit,+hurt);b.brace=ease(b.brace,+(f.guard>=0))
  const slip=(vx*cos(b.yaw)-vz*sin(b.yaw))/max(speed,6)
  b.bank=ease(b.bank,limit(bend*2+slip*.43),9);b.lean=ease(b.lean,limit(slip*.77+b.bank*.54))
  if(walk)b.gait=(b.gait+2*PI*min(dt*(m?3.7:3.18),hypot(x[0]-b.at[0],x[2]-b.at[2])/[5.22,5.22,4.82,5.65][kind%4]))%(4*PI)
  b.pulse=sin(3.4*t+f.i*2.29)
  const q=f.act,u=q?min(1,(q.age??0)/max(.02,q.ready??.28)):0
  b.reach=ease(b.reach,q?.live?1:.82*u*u*(3-2*u),q?.live?48:q?23:15)
  b.pitch=ease(b.pitch,-wing*atan2(b.vy,max(.8,speed))+(1-car-wing)*(.09*limit(speed/8)-.085*limit(b.vy/17)+.085*b.load+.018*b.pulse))
  b.roll=ease(b.roll,-b.bank*(.19+.44*wing-.135*car))
  return Object.assign(b,{t,dt,reset,walk,floor:ground,at:x.slice()})
}
export function movingFrame(b,f,m,frameAt){
  if(m.wing+m.car>.0001||b.reach>.018)return frameAt(m,b.reach,-1,false,false)
  if(b.brace>.06)return [0,23,b.brace]
  if(b.flight>.08)return [0,24,min(1,b.flight*(.85+.097*b.pulse-.087*limit(b.vy/16)))]
  if(b.foot<.045)return [0,0,0]
  const row=frameAt(m,0,b.gait/(2*PI),false,false)
  return b.foot>.91?row:[0,row[row[2]<.5?0:1],b.foot]
}
export function sole(a,b){
  a.footStep=b.walk&&!b.reset&&b.flight<=.25?b.dt:0
  a.rig.feet.forEach(({ankle:p},i)=>{
    const side=i?'R':'L',pin='pin'+side,key=side.toLowerCase()
    const planted=!!a.footStep&&cos(b.gait+i*PI)<-.035
    if(planted&&!a[pin]){a[key+'x']=p.x;a[key+'z']=p.z}
    a[pin]=planted
    for(const axis of ['x','y','z'])a['prior'+side+axis]=p[axis]
  })
}
export function centreOf([x,y,z],pivot,pitch,yaw,roll,lift=0){
  const side=pivot*sin(roll),front=pivot*cos(roll)*sin(pitch)
  return [x+side*cos(yaw)-front*sin(yaw),y+lift+pivot*(1-cos(roll)*cos(pitch)),z-side*sin(yaw)-front*cos(yaw)]
}
