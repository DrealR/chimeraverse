// Coming in hot: whoever flies fast enough burns the air in front of them, and leaves it burning behind.
//
// Rule: air that is squeezed is hot. It heats with the square of the speed and with the thickness of the air. A body takes the heat up quickly and lets it go
//       slowly, so first there is a streak of fire, and then the person inside it, still glowing, with the smoke coming off them.
// Mass: the streak is the road just flown, in embers that go out in the order they were lit. The drops that come off have a weight and fall.
const {hypot,exp,min,max,sin}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],fine=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),clamp=v=>max(0,min(1,v))
export const SCORCH=240,FULL=620 // m/s in thick air: where it begins, and where it is as hot as it gets
export const LIGHTS=.13,COOLS=.6,ROAD=.55,STEP_=3,MOST=48 // s to take the heat up, s to lose most of it, s an ember lasts, m between two, and how many
export const wanted=(speed,thick=1)=>Number.isFinite(speed)&&Number.isFinite(thick)?clamp(clamp(thick)*(speed*speed-SCORCH*SCORCH)/(FULL*FULL-SCORCH*SCORCH)):0
// The colour of something that hot: a dull red, then orange, then nearly white.
export const ember=k=>{k=clamp(k);const r=.9+2.1*k;return [r,.14+1.5*k*(.35+.65*k),.034*r+.85*k*k*k]}
export function makeHot(){
  let k=0,road=[],owed=0
  return {
    get k(){return k},get road(){return road},clear(){k=0;road=[];owed=0},
    step(x,v,dt,{thick=1}={}){
      if(!fine(x)||!fine(v))return k
      dt=Number.isFinite(dt)?clamp(dt):0;const goal=wanted(hypot(...v),thick);k+=(goal-k)*(1-exp(-dt/(goal>k?LIGHTS:COOLS)));if(k<.004&&!goal)k=0
      const last=road.at(-1);if(last&&hypot(x[0]-last.p[0],x[1]-last.p[1],x[2]-last.p[2])>220)road=[] // they were set down somewhere else. No fire goes along
      road=road.map(e=>({...e,age:e.age+dt})).filter(e=>e.age<ROAD);const far=road.at(-1);if(goal>.02&&k>.03&&(!far||hypot(x[0]-far.p[0],x[1]-far.p[1],x[2]-far.p[2])>STEP_)){road.push({p:[...x],k:min(k,goal*1.4),age:0});if(road.length>MOST)road.shift()}
      return k
    },
    // How many drops come off in this stretch of time. The rest is kept for the next one, so it is the same at any picture rate.
    drops(dt,rate=70){owed+=max(0,min(.1,dt||0))*rate*k;const n=owed|0;owed-=n;return n},
  }
}
// Draw it. x: where they are drawn. pen: glow, shell and lamp. out: spark and puff, and r for chance.
export function drawHot(pen,hot,x,v,{time=0,i=0,dt=0,out=null,calm=false,gain=1,size=1}={}){ // gain: a lens that has to hold two people sees less of it
  const k=hot.k,bright=(e,m)=>e.map(z=>z*m*gain);if(k<.02&&!hot.road.length)return
  const sp=hypot(...v),d=sp>1?v.map(c=>c/sp):[0,1,0],c=ember(k),run=clamp((sp-SCORCH*.7)/SCORCH),n=1+(calm?0:.1*sin(time*17+i*3)),R=hot.road
  // the road behind: a hot thread in a wide soft glow, thin and red where it is oldest
  for(let j=0;j<R.length;j++){const a=R[j],b=R[j+1]?.p??x,u=1-a.age/ROAD,q=a.k*u*u,e=ember(q);if(q<.015)continue;pen.glow(a.p,b,(.5+1.5*u)*size,0,...bright(e,q*.75));pen.glow(a.p,b,(.1+.5*u)*size,1,...bright(e,min(1,q*1.5)))}
  if(k<.02)return
  if(run>.02){pen.shell(add(x,d,.5*size),2.1*n*size,c,1.35*k*run*gain);pen.glow(add(x,d,1.2*size),add(x,d,-9*n*size),1.5*size,0,...bright(c,.8*k*run))} // the air they push in front of them
  pen.glow(x,x,(2.2+.5*run)*size,0,...bright(c,.42*k)) // and the glow that stays on them
  pen.lamp?.(x,360*k*gain,c)
  if(!out)return
  for(let m=hot.drops(dt);m-->0;){const s=out.any(1);out.spark(add(x,s,1.1*size),add(add(v.map(z=>z*.55),d,-30*run),s,9),.45+.5*out.r(),.045,c.map(z=>z*1.1),1.4,9)}
  if(run<.6&&out.r()<dt*26*k)out.puff(add(x,out.any(.8)),[v[0]*.15,2.2,v[2]*.15],.7,2.6,1.1,[.5,.47,.45],.16*k)
}
