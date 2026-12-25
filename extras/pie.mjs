// The form lives on the same fighter. Pieces are baked once on a small lattice.
// The camera transforms them as a body so depth, reflections and occlusion work.
const baked=[]
const meat=[[0,.75],[-.51,.44],[.50,.30],[.58,-.28],[-.54,-.28],[.02,.05],[.03,-.67]]
for(let y=-12;y<=12;y++)for(let x=-12;x<=12;x++){
  const u=x/12,v=y/12,r=Math.hypot(u,v)
  if(r>1.02)continue
  const seed=((x+13)*241+(y+13)*17)%29
  const rim=r>.856,red=meat.some(([a,b])=>Math.hypot(u-a,v-b)<.185)
  const herb=!rim&&!red&&seed===4
  const id=rim?seed<6?72:73:red?74:herb?75:seed<8?76:77
  baked.push([u,v,rim?.092:red?.058:.018,id,seed])
  if(rim||red)baked.push([u,v,-.045,rim?72:73,seed])
}
export function pie(view,pos,eye,scale,t){
  const dx=eye[0]-pos[0],dy=eye[1]-pos[1],dz=eye[2]-pos[2]
  const yaw=Math.atan2(dx,dz)+Math.sin(t*2.7)*.44
  const tilt=-Math.atan2(dy,Math.hypot(dx,dz))+.26*Math.cos(t*2.1)
  const spin=t*1.42,ca=Math.cos(yaw),sa=Math.sin(yaw),cb=Math.cos(tilt),sb=Math.sin(tilt),cs=Math.cos(spin),ss=Math.sin(spin)
  const a=Math.cos(yaw/2),b=Math.sin(yaw/2),c=Math.cos(tilt/2),d=Math.sin(tilt/2),e=Math.cos(spin/2),f=Math.sin(spin/2)
  const q=[a*d*e+b*c*f,b*c*e-a*d*f,a*c*f-b*d*e,a*c*e+b*d*f]
  const size=2.32*scale
  for(const [u,v,w,id,seed]of baked){
    const x=u*cs-v*ss,y=u*ss+v*cs,z=y*sb+w*cb
    view.cube(pos[0]+size*(x*ca+z*sa),pos[1]+size*(y*cb-w*sb),pos[2]+size*(z*ca-x*sa),size*.09,...q,id,0,124+seed,11)
  }
}
