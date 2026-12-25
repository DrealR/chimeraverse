// How a body in the sea holds itself: upright and treading, flat and pulling with each arm, hanging from an edge. Read by pose.mjs; it decides nothing.
// Rule: `f.swim` comes from the law (swim.mjs): how much of you is in, how flat you lie, how many strokes you made, and how far over an edge you are.
// Mass: the angles, chosen for the eye. Limbs hang down at zero, forward is -x.
const {sin,cos,max,min,hypot,PI}=Math,mix=(a,b,k)=>a+(b-a)*k
export function swimIn(aim,SLOT,w,t){
  const set=(n,v)=>{const j=SLOT[n];if(typeof v==='number')aim[j]=v;else for(let i=0;i<3;i++)aim[j+i]=v[i]}
  if(w.haul>0||w.grip){ // hands on the edge, then the arms push down and a knee comes over
    const k=w.haul,ph=w.beat*2*PI
    for(const [n,s] of [['A',1],['B',-1]]){const c=w.grip?s*sin(ph):0;set('arm'+n,[mix(-2.85+.45*c,-.5,k*k),0,-s*mix(.12,.35,k)]);set('fold'+n,mix(.35+.5*max(0,c),1.1,k)*(1-.6*max(0,k-.7)/.3));set('leg'+n,[w.grip?-.45+.5*c:mix(-.15,s>0?-1.6:-.2,k),0,-s*.12]);set('bend'+n,w.grip?.9-.5*c:mix(.35,s>0?1.7:.6,k));set('foot'+n,.4)}
    set('chest',[mix(-.05,.45,k),0,0]);set('neck',[mix(-.5,-.1,k),0,0]);set('twist',0);return
  }
  const lay=w.lay,ph=w.beat*PI,q=t*3.1
  for(const [n,s] of [['A',1],['B',-1]]){
    // still: the arms lie out on the water and stir, the legs tread. Swimming: one arm far ahead while the other pulls through, elbow high on the way back
    const c=cos(ph+(s>0?0:PI)),back=max(0,-sin(ph+(s>0?0:PI))),still=[-.62+.24*sin(q+s),0,-s*(.95+.22*cos(q))],pulls=[-1.35-1.45*c+1.6*back,0,-s*(.12+2.15*back)]
    set('arm'+n,still.map((v,i)=>mix(v,pulls[i],lay)));set('fold'+n,mix(.55+.2*sin(q*1.3+s),.18+.75*back,lay))
    const kick=sin(w.beat*PI*3+(s>0?0:PI));set('leg'+n,[mix(-.55+.38*sin(q*1.5+(s>0?0:PI)),.06+.26*kick,lay),0,-s*mix(.24,.06,lay)]);set('bend'+n,mix(.95+.45*cos(q*1.5+(s>0?0:PI)),.16+.22*max(0,-kick),lay));set('foot'+n,mix(.3,.95,lay))
  }
  set('chest',[mix(.04,-.06,lay),mix(0,-.6*sin(ph),lay),mix(0,.12*sin(ph),lay)]);set('neck',[mix(-.12,-.75,lay),0,0]);set('twist',mix(0,-.3*sin(ph),lay))
}
// Which way the body points: the head leads. Upright when still, flat on the front when quick, along the way down in a dive.
export function swimTip(w,face){
  const f=hypot(face[0],face[2])||1,way=[face[0]/f,0,face[2]/f];if(w.haul>0||w.grip)return {up:[way[0]*.08,1,way[2]*.08],ahead:[way[0],-.08,way[2]]}
  const to=w.low&&w.way?w.way:null,pitch=to?max(-1.35,min(1.35,Math.asin(max(-1,min(1,to[1]))))):0,a=(PI/2-pitch)*w.lay*(w.low?.97:.86),c=cos(a),s=sin(a);return {up:[way[0]*s,c,way[2]*s],ahead:[way[0]*c,-s,way[2]*c]}
}
