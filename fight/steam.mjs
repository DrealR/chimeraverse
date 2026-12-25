// What a beam leaves in the air: the water and dust along its way, boiled and thrown aside. Not the light itself.
//
// Rule: it is there as long as the beam's energy says, thick at the hands, thinner further out.
// Rule: nothing of it is lost. A puff spreads with the root of its age, and what it holds is laid over a larger and larger ball, so it thins as it grows.
// Rule: it goes where the air goes. It is thrown aside first, then it is wind, and hot air rises.
// Mass: the grain in each puff (light.mjs, kind 10), lit from the scene's own sun.
import {flower,way as along} from './sheet.mjs'
import {under} from './aura.mjs'
const {sqrt,min,max,hypot,exp,sin,cos,floor}=Math
export const MOST=150,LIVES=8,GAP=4.5,THICK=2.2e5 // puffs in the air, s a puff can be seen for, m between two along the way, J that hide a whole square metre
export const WIND=[5,0,2]                          // m/s, the breeze off the sea
export const HEELS=6                               // m. No higher than this over something and the heels raise its dust
const rnd=n=>{const v=sin(n*127.1+3.7)*43758.5453;return v-floor(v)}
// How much of what is behind a puff it hides, 0 to 1: what it holds over the room it takes, and gently gone at the end.
export const veil=p=>min(.8,p.holds/THICK/(p.size*p.size))*min(1,p.age*8)*min(1,(LIVES-p.age)/2.5)
export function makeSteam({most=MOST}={}){
  let puffs=[],n=0;const left=new Map()
  const put=(x,v,wide,holds)=>{if(!(holds>0)||![...x,...v].every(Number.isFinite))return;puffs.push({x,v,born:wide,size:wide,holds,age:0,seed:rnd(n++)});if(puffs.length>most)puffs=puffs.slice(-most)}
  // One piece of a beam that has passed: x, the way it went, how far from the hands (m), how much it carried here (J).
  const leave=(x,way,far,joules,wide=1)=>{const k=n,a=rnd(k)*6.283,b=Math.abs(way[1])<.9?[0,1,0]:[1,0,0],p=[way[1]*b[2]-way[2]*b[1],way[2]*b[0]-way[0]*b[2],way[0]*b[1]-way[1]*b[0]],l=hypot(...p),u=p.map(v=>v/l),w=[way[1]*u[2]-way[2]*u[1],way[2]*u[0]-way[0]*u[2],way[0]*u[1]-way[1]*u[0]],o=u.map((v,i)=>v*cos(a)+w[i]*sin(a))
    put(x.map((v,i)=>v+o[i]*wide*.7),o.map((v,i)=>v*(2.5+3*rnd(k+.5))+way[i]*(9+8*rnd(k+.2))*exp(-far/60)),wide*(1+.5*rnd(k+.7)),joules*exp(-far/110))}
  return {
    get puffs(){return puffs},leave,put,
    // The part of a beam that has gone by since the last picture. key: which beam. from, way: its line. head: how far it has come, m. joules: what one metre of it carries.
    follow(key,{from,way,head,joules,wide=1}){let at=left.get(key)??0;if(head<at-GAP)at=0;/* turned back by a guard: a new line */for(let i=0;i<60&&at+GAP<=head;i++,at+=GAP){const far=at+GAP*rnd(n+.31);leave(from.map((v,j)=>v+way[j]*far),way,far,joules*GAP,wide)}left.set(key,at)},
    // A beam that is held boils the air along it as long as it burns, most of it at the hands. watts: what it carries now.
    boil(key,{points,watts,wide=1},dt){const m=points.length;if(m<2||!(dt>0))return;let due=(left.get(key)??0)+dt*18*min(1.5,watts/1.4e7);for(let i=0;i<4&&due>=1;i++,due--){const u=Math.pow(rnd(n+.13),2)*.92,j=min(m-2,floor(u*(m-1))),f=u*(m-1)-j,a=points[j],b=points[j+1],d=b.map((v,k)=>v-a[k]),l=hypot(...d);if(l>1e-6)leave(a.map((v,k)=>v+d[k]*f),d.map(v=>v/l),u*40,8e5,wide)}left.set(key,min(due,1))},
    forget(keys){for(const k of left.keys())if(!keys.has(k))left.delete(k)},
    step(dt,wind=WIND){if(!(dt>0))return;const k=1-exp(-dt*1.6);puffs=puffs.map(p=>{const age=p.age+dt,v=p.v.map((q,i)=>q+(wind[i]+(i===1?1.6*exp(-age/3):0)-q)*k);return {...p,age,v,x:p.x.map((q,i)=>q+v[i]*dt),size:p.born*sqrt(1+age*5)}}).filter(p=>p.age<LIVES)},
    clear(){puffs=[];left.clear()},
  }
}
// Everything the beams of one fight leave in the air, and the light those beams still lay on it. s: the fight. met: its meetings, as the law shows them.
// Rule: whoever the other light drives back leaves a track from the heels: thin in the open air, thick with dust when there is something close under them.
export function makeTrail({most=MOST,wind=WIND}={}){
  const steam=makeSteam({most}),burning=new Map(),slid=new Map();let n=0,due=0
  const lay=(key,a,b,hue)=>burning.set(key,{...(burning.get(key)??{k:0}),a,b,hue,live:true})
  const reach=(x,q)=>{const d=q.b.map((v,i)=>v-q.a[i]),l=d.reduce((n,v)=>n+v*v,0),u=l>0?max(0,min(1,d.reduce((n,v,i)=>n+v*(x[i]-q.a[i]),0)/l)):0;return hypot(...x.map((v,i)=>v-q.a[i]-d[i]*u))}
  return {
    steam,
    step(s,met,dt,{tint}){
      for(const q of burning.values())q.live=false
      const keys=new Set();for(const b of s.beams){if(b.done||!(b.head>0))continue;keys.add(b);const end=b.from.map((v,i)=>v+b.dir[i]*b.head);steam.follow(b,{from:b.from,way:b.dir,head:Math.min(420,b.head),joules:b.energy/150,wide:1.9});lay(b,b.from,end,tint(b.by))}
      for(const q of met){if(q.gone)continue
        for(const l of q.lines){const key='held '+l.id;keys.add(key);steam.boil(key,{points:l.points,watts:l.power,wide:1.7},dt);lay(key,l.points[0],q.at,tint(l.id))}
        for(const l of q.lines){const b=s.f[l.id];if(!b)continue;const away=b.x.map((v,i)=>v-q.at[i]),far=hypot(...away),go=far>1?b.v.reduce((n,v,i)=>n+v*away[i]/far,0):0;if(!(go>2))continue
          const high=s.grid&&!s.aloft?max(0,b.x[1]-under(s.grid,b.x).y):99,near=max(0,1-high/HEELS);let left=min(3,(slid.get(l.id)??0)+go*dt/1.5)
          for(;left>=1;left--,n++)steam.put([b.x[0],b.x[1]-min(1,high),b.x[2]],b.v.map((v,i)=>v*.3+(rnd(n+.3+i*.21)-.5)*(2+9*near)+(i===1?5*near:0)),.55+.7*near,1.1e5+7e5*near);slid.set(l.id,left)}
        // Where the sheet goes out it takes the air and the loose dust with it.
        const f=flower(q);if(!f)continue;due=min(3,due+dt*22*f.light);for(;due>=1;due--){const a=rnd(n+.41)*6.283,m=.25+.6*rnd(n+.77);n++;const z=f.axis,b=Math.abs(z[1])<.9?[0,1,0]:[1,0,0],u=[z[1]*b[2]-z[2]*b[1],z[2]*b[0]-z[0]*b[2],z[0]*b[1]-z[1]*b[0]],g=hypot(...u),x=u.map(v=>v/g),y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]],o=x.map((v,i)=>v*cos(a)+y[i]*sin(a)),[on,off]=along({lean:f.lean,wide:2,open:f.open},f.open*m),to=z.map((v,i)=>v*f.lean+o[i]*sqrt(1-Math.pow(f.lean,2))),at=f.at.map((v,i)=>v+z[i]*on+o[i]*off)
          if(at[1]>.5)steam.put(at,to.map(v=>v*(16+14*rnd(n+.2))),1.3,2.2e5*f.light)}}
      steam.forget(keys);for(const [key,q] of burning){q.k+=((q.live?1:0)-q.k)*(1-exp(-dt*(q.live?14:5)));if(!q.live&&q.k<.02)burning.delete(key)}
      steam.step(dt,wind)
    },
    // The light the beams lay on a place. It fades when they are gone, and is never just out.
    shine(x){const c=[0,0,0];for(const q of burning.values()){const k=.8*q.k/(1+Math.pow((reach(x,q)/5),2));for(let i=0;i<3;i++)c[i]+=q.hue[i]*k}return c},
    clear(){steam.clear();burning.clear();slid.clear()},
  }
}
