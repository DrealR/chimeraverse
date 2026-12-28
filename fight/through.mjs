// Fast enough, and a wall is no end. Where a body goes in, the wall comes apart in the shape of the body, and the pieces fly on ahead.
//
//   const ways=throughOf({s,grid,free,steered,strength,r});  ways.meet(f,next,middle,cell,id) → 0 the old rules, 1 it broke, -1 it passes beside you
//
// Rule: speed decides, never a button. Slower than THROUGH.from you bump, slide and climb as ever.
// Rule: what is under your feet holds, and so does the ground of the town. A run along a wall stays a run along a wall.
// Rule: a wall has to be weaker than you: its strength against your weight and speed. Steel wants far more speed than stone.
// Rule: whoever is in, gets out: until THROUGH.stays is over a much smaller speed is enough for the wall on the other side.
// Rule: a fight without the climb says itself who has no say over where they fly (`flung`): there nobody runs through a house, and nobody who was hit bounces off one.
// The pieces take less from you than real ones would. That is a choice, so that running through a house stays a joy.
// Somebody who was knocked away or thrown goes through as well, and there the pieces take what they really take (knock.mjs).
import {KNOCK,struck} from './knock.mjs'
import {sizeOf,tall} from './size.mjs'
export const THROUGH=Object.freeze({
  from:34,on:12,stays:1.3,      // m/s that open a wall, m/s that keep it open, and s after each piece that this holds
  carry:.06,work:.35,           // how much of a piece's weight the body has to take along, and how much of its strength it has to pay
  fly:.5,scatter:9,most:130,    // the share of your speed the pieces get, m/s they spread by, and the most they fly at
  wide:.55,tall:1.6,round:1.1,  // m around the middle of a body that has to fit: across, up and down, and when it dives
  rim:.42,full:150,room:500     // how many of the stones around the hole come along at `full` m/s more than it takes, and places kept free in the air
})
const {min,max,abs,hypot,sqrt}=Math,T=THROUGH
// Is this piece of wall in the way of a body going along d? q: from the body to the middle of the piece, half: half a block.
export function inWay(q,d,half,own=1){
  const along=q[0]*d[0]+q[1]*d[1]+q[2]*d[2];if(along<=0)return false
  const flat=hypot(d[0],d[2]);if(flat<.7)return hypot(q[0]-d[0]*along,q[1]-d[1]*along,q[2]-d[2]*along)<half+T.round*own
  const x=-d[2]/flat,z=d[0]/flat;return abs(q[0]*x+q[2]*z)<half*(abs(x)+abs(z))+T.wide*own&&abs(q[1]-d[1]*along*.5)<half+T.tall*own
}
// Which face of a piece the old rules would push you off: the nearest one with nothing before it. Ahead of you, it would stop you dead, and that for a shoulder.
export function faces(q,d,solid){const k=[0,1,2].sort((a,b)=>abs(q[b])-abs(q[a])).find(k=>!solid(k,-Math.sign(q[k])))??1;return q[k]*d[k]>0&&abs(d[k])>.35}
// What is left of the speed after one piece. weight: of the piece, work: J to break it.
export function after(speed,mass,weight,work){const v=speed*mass/(mass+T.carry*weight);return sqrt(max(0,v*v-2*work*T.work/mass))}
export const rimOf=speed=>T.rim*min(1,max(0,speed-T.from)/T.full)
export function throughOf({s,grid,free,steered,strength,r,half=1,full=()=>false,flung=()=>false}){
  const goes=f=>steered(f)&&!f.out&&!(f.down>0)&&!f.heldBy?.length
  return {
    meet(f,next,m,c,id){
      const thrown=!f.knock&&flung(f,f.through>s.time),hurled=(!!f.knock||thrown)&&!f.heldBy?.length;if(c[1]<1||!hurled&&!goes(f))return 0
      const v=hypot(f.v[0],f.v[1],f.v[2]),inside=f.through>s.time;if(v<(hurled?inside?KNOCK.goes:KNOCK.on:inside?T.on:T.from))return 0
      const q=[m[0]-next[0],m[1]-next[1],m[2]-next[2]],flies=!!s.climb?.wings?.[f.i]&&s.climb.mode[f.i]==='air'||thrown&&!f.onFoot;const own=sizeOf(f),sole=-half-1.2-tall(f);if(!flies&&q[1]<sole)return 0
      const d=f.v.map(x=>x/v);if(!inWay(q,d,half,own))return abs(q[1])<half+1.2*own&&(inside||faces(q,d,(k,to)=>grid.get(c[0]+(k===0?to:0),c[1]+(k===1?to:0),c[2]+(k===2?to:0))))?-1:0
      const {weight,work}=strength(id);if(.5*f.mass*v*v<work*1.5||full())return 0
      const hit=hurled?struck(v,f.mass,weight,work):null;if(hit&&!hit.through)return 0
      const w=hit?hit.speed:after(v,f.mass,weight,work),fly=hit?hit.pieces:min(T.most,v*T.fly),spread=()=>(r()-.5)*T.scatter
      f.v=d.map(x=>x*w);f.p=f.p.map(x=>x*w/v)
      if(!free(...c,d.map((x,k)=>x*fly*(.7+.6*r())+spread()+(k===1?2:0))))return 0
      f.through=s.time+T.stays
      // around the hole the wall is cracked, and some of it comes along
      const share=rimOf(v),a=abs(d[0])>abs(d[2])?[0,0,1]:[1,0,0]
      for(let y=-1;y<=1;y++)for(let k=-1;k<=1;k++){if(!y&&!k)continue
        const [x,h,z]=[c[0]+a[0]*k,c[1]+y,c[2]+a[2]*k];if(h<1||!grid.get(x,h,z)||!flies&&q[1]+y*half*2<sole||r()>=share)continue
        if(!inWay([q[0]+a[0]*k*half*2,q[1]+y*half*2,q[2]+a[2]*k*half*2],d,half,own)&&!full())free(x,h,z,d.map((e,n)=>e*fly*.3*r()+spread()*.6+(n===1?1:0)))
      }
      return 1
    }
  }
}
