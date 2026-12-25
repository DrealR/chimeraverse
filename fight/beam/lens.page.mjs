// The lens while light leaves you: it comes down behind your shoulder and looks along the beam, so you see where it goes and what it meets.
//
//   wants(f,beams,time)          how much of that this moment asks for, 0 to 1. Pure
//   hold(i,q,{x,dt,want,solid})  the lens q {eye,f,r} of body i, nearer. The way it looks is never touched: the stick means what it always meant
//
// Rule: it only moves, and it moves like a weight: there in a quarter of a second, back in two thirds. No cut.
// Rule: it never stands in a wall. With a wall at the right shoulder it takes the left one.
const {min,max,exp,hypot}=Math
export const SHOULDER=Object.freeze({side:1.95,up:1.15,back:5.4}) // m from the body
export const HANDS=.12                                             // how full the hands are when it starts to come
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],soft=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
export function wants(f,beams,time){
  if(!f||f.out||f.down>0)return 0
  if(f.pour)return f.pour.all?1:.8
  if(f.wind||f.going)return f.going?1:soft((f.load-HANDS)/.3)
  let last=0;for(const b of beams??[])if(b.by===f.i&&!b.last){const big=b.loaded>0||b.piece?1:.45,age=time-b.born;if(!b.done)last=max(last,big*(1-soft((age-.7)/.5)));else if(b.done<.5&&age<1.6)last=max(last,big*.8)} // until you have seen what it did
  return last
}
// The way from a to b is free for the lens, or how far of it is, 0 to 1.
function free(a,b,solid){const d=sub(b,a),l=hypot(...d),n=max(1,Math.ceil(l/.45));for(let i=1;i<=n;i++)if(solid(add(a,d,i/n)))return max(0,(i-1.4)/n);return 1}
export function makeLens({calm=false}={}){
  const seats=new Map
  return {
    hold(i,q,{x,dt,want=0,solid=()=>false,far=60}){
      const s=seats.get(i)??{k:0,v:0,side:1,room:1};seats.set(i,s);if(hypot(...sub(q.eye,x))>far)want=0 // seen from high up it stays there
      const w=want>s.k?(calm?6:11):(calm?3:4.2),e=s.k-want,m=(s.v+w*e)*dt,g=exp(-w*dt);s.v=(s.v-w*m)*g;s.k=min(1,max(0,want+(e+m)*g)) // a weight on a spring, and no bounce
      if(s.k<.002){s.k=0;s.v=0;return null}
      const u=[q.r[1]*q.f[2]-q.r[2]*q.f[1],q.r[2]*q.f[0]-q.r[0]*q.f[2],q.r[0]*q.f[1]-q.r[1]*q.f[0]],head=add(x,[0,1,0],.8),at=side=>add(add(add(x,q.r,SHOULDER.side*side),u,SHOULDER.up),q.f,-SHOULDER.back)
      const right=free(head,at(1),solid),left=right<.85?free(head,at(-1),solid):0,to=right<.85&&left>right+.15?-1:1;s.side+=(to-s.side)*(1-exp(-dt*7))
      const goal=at(s.side),open=free(head,goal,solid);s.room=open<s.room?open:s.room+(open-s.room)*(1-exp(-dt*4));const stand=add(head,sub(goal,head),max(.12,s.room)),eye=add(q.eye,sub(stand,q.eye),soft(s.k))
      return solid(eye)?null:{eye}
    },
    of:i=>seats.get(i)?.k??0,forget:()=>seats.clear()
  }
}
