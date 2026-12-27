// What a blow does to the body you see. The rule says who was hit, from where and how hard; this only shows it.
// Whoever is hit bends round the blow within 60 ms and swings back. Whoever is sent tumbles. Whoever strikes leans in and follows through.
const {hypot,min,max,exp,cos,sin,sqrt}=Math
const at=(m,time)=>m?time-m.time:9
export const NONE=Object.freeze({pitch:0,roll:0,shift:Object.freeze([0,0,0]),turn:0,hit:0})
/** s is what the rule wrote down: {time,way,hard,sends}. calm: only half as far, and no tumbling. */
export function lean(f,time,yaw,calm=false){
  const a=at(f.struck,time),b=at(f.swung,time),down=f.down>0;if(a>1.6&&b>.4&&!f.act)return NONE
  let pitch=0,roll=0,turn=0,hit=0;const shift=[0,0,0],fw=[sin(yaw),cos(yaw)],rt=[cos(yaw),-sin(yaw)]
  if(a<1.6){const w=f.struck.way,h=hypot(w[0],w[2])||1e-6,e=a<.06?a/.06:exp(-(a-.06)*5.5)*cos((a-.06)*13),k=min(1.05,.45+.6*f.struck.hard)*(calm?.5:1)*e
    pitch+=k*(w[0]*fw[0]+w[2]*fw[1])/h;roll-=k*(w[0]*rt[0]+w[2]*rt[1])/h;for(let i=0;i<3;i++)shift[i]+=w[i]*.55*k;hit=max(0,e)
    if(f.struck.sends&&!calm&&down)turn=9.5*(1-exp(-a*1.1))/1.1*(w[0]*fw[0]+w[2]*fw[1]>=0?1:-1)}
  const act=f.act?.kind==='strike'?f.act:null
  if(act&&!act.live){const u=min(1,act.age/max(.05,act.ready));pitch-=.34*u*(calm?.5:1)}
  else if(act){pitch+=.42*(calm?.5:1);shift[0]+=fw[0]*.35;shift[2]+=fw[1]*.35}
  if(b<.4){const e=b<.05?1:exp(-(b-.05)*9);pitch+=.5*e*(calm?.5:1);roll+=.3*e*(f.swung.n%2?1:-1)*(calm?.5:1);shift[0]+=fw[0]*.6*e;shift[2]+=fw[1]*.6*e}
  return {pitch,roll,shift,turn,hit}}
/** How far a swing is, for the drawn arm: back while it is wound up, through the other at the blow, and out again. */
export function swing(f,time){const b=at(f.swung,time);if(f.act){const u=min(1,(f.act.age??0)/max(.05,f.act.ready||.33));return f.act.live?.62:u*.5}return b<.26?.72+.28*min(1,b/.2):0}
/** The same for a body that is drawn from joints: every joint goes round the middle. */
export function bendJoints(rig,x,yaw,q,seen=new Set()){
  if(q===NONE)return rig;const p=q.pitch+q.turn,cy=cos(yaw),sy=sin(yaw),cp=cos(p),sp=sin(p),cr=cos(q.roll),sr=sin(q.roll)
  const go=o=>{if(!o||typeof o!=='object'||seen.has(o))return;seen.add(o);if(typeof o.x==='number'&&typeof o.y==='number'&&typeof o.z==='number'){
      let a=o.x-x[0],b=o.y-x[1],c=o.z-x[2],X=a*cy-c*sy,Z=a*sy+c*cy,Y=b,t=X*cr-Y*sr;Y=X*sr+Y*cr;X=t;t=Y*cp-Z*sp;Z=Y*sp+Z*cp;Y=t
      o.x=X*cy+Z*sy+x[0]+q.shift[0];o.y=Y+x[1]+q.shift[1];o.z=-X*sy+Z*cy+x[2]+q.shift[2];return}
    for(const v of Array.isArray(o)?o:Object.values(o))go(v)}
  go(rig);return rig}
