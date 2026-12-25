// Whom do you mean? The one nearest to where you look, at once, and they stay the one until you leave them.
//
// Rule: it only says who. It turns nothing, pulls nothing and aims nothing.
// Rule: one law for everybody. A person's look comes from the lens and the dot, a machine's from its eyes (glances.mjs), and both ask here.
// Rule: state in, state out, and the state is plain numbers, so a fight that goes back takes it along. No clock, no page, no chance.
//
// The two questions themselves belong to the look-lock laws beside this file, which are brought over as they are:
//   who is nearest to the look        target.mjs, snap
//   does a held one stay held         rattle/laws.mjs, lock_hold (a fifth of a second behind a wall)
// This file is what the game needs round them:
//   - snap weighs 45 m of distance like one degree of look, so of two in one line the near one would win with the dot on the far one. Here everybody is
//     handed over at the same distance, and only the look counts.
//   - a held one stays held there to 105 degrees, which is behind your shoulder. Without a lock (R3) it ends here just outside the picture.
//   - snap forgets whom you had, so between two who stand close it would flicker. Here the other one has to be nearer by a little, and the one you just
//     left by a little more, for a moment.
import {makeTargetLock} from './target.mjs'
import {lock_hold} from './rattle/laws.mjs'
const {hypot,acos,min,max,ceil,abs,PI}=Math
export const SIGHT=230                    // m from the body: as far as a move finds somebody (freelook.mjs has the same)
export const TAKES=35.5,CLOSE=10,ARM=40   // degrees off the look in which somebody new is taken, and how many more right beside you, going out to ARM metres
export const LEAVES=50                    // degrees off the look at which they are let go. A wide picture ends at 46
export const NEARER=.5,BACK=3,JUST=.45    // degrees another one has to be nearer. Degrees for the one just left, and for how long, s
export const RESTS=3                      // degrees while your hand rests: whoever flies past does not take over, whoever really stands where you look does
export const HIDES=.2                     // s behind a wall: look-lock's own 24 of 120
const DEG=180/PI,FLAT=20,sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],fine=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)

// on: whom you mean, -1 nobody. lost: ticks they have been out of sight. left: whom you meant before, since: s ago.
export const fresh=()=>({on:-1,lost:0,left:-1,since:9})

// Is there open air from a to b. solid(p). The first and the last metre and a half belong to the two themselves.
export function open(a,b,solid,step=.9){
  const d=sub(b,a),l=hypot(...d),n=ceil(l/step);for(let i=1;i<n;i++){const t=i/n;if(l*t<1.5)continue;if(l*(1-t)<1.5)break;if(solid([a[0]+d[0]*t,a[1]+d[1]*t,a[2]+d[2]*t]))return false}return true
}

// eye, d: where the look starts and where it goes. x: the body that looks. all: [{i,x,friend,out}].
// frame {f,r,ty,tx}: the picture, if there is one. Somebody new has to be inside it. holds: whom the hands hold. round: how round the world is, 1/(2R), because the picture
// draws who is far away lower than the fight has them. keeps: locked on (R3). hand: the thumb itself is turning the look.
export function mean(s,{eye,d,x,all=[],solid=null,dt=0,frame=null,holds=-1,round=0,keeps=false,hand=true}){
  if(!fine(eye)||!fine(d)||!fine(x)||hypot(...d)<1e-6)return s
  const far=hypot(...d),g=d.map(v=>v/far),seen=[]
  for(const f of all){
    if(f.friend||f.out||f.i===holds||!fine(f.x))continue;const near=hypot(...sub(f.x,x));if(near>=SIGHT)continue
    const v=sub(f.x,eye);if(round)v[1]-=round*(v[0]*v[0]+v[2]*v[2]);const l=hypot(...v);if(l<1e-3)continue
    seen.push({i:f.i,x:f.x,v,l,near,off:acos(max(-1,min(1,dot(v,g)/l)))*DEG,wide:CLOSE*max(0,1-near/ARM)})
  }
  const clear=new Map,sees=q=>{if(!solid)return true;if(!clear.has(q.i))clear.set(q.i,open(eye,q.x,solid)||open(eye,[q.x[0],q.x[1]+1.2,q.x[2]],solid));return clear.get(q.i)}
  const inside=q=>{if(!frame)return true;const z=dot(q.v,frame.f);if(z<=0)return false;const a=dot(q.v,frame.r),b=q.l*q.l-z*z-a*a;return abs(a)<=z*frame.tx&&b<=Math.pow((z*frame.ty),2)}
  let {on,lost,left,since}=s;since=min(9,since+dt)
  // does the one they mean stay the one
  let held=on>=0?seen.find(q=>q.i===on)??null:null
  if(held){
    lost=sees(held)||solid&&open(x,held.x,solid)?0:min(255,lost+max(1,Math.round(dt*120)))
    if(!keeps&&(held.off>LEAVES+held.wide||lock_hold(min(180,ceil(held.off)),lost)!==1))held=null
  }
  if(!held){if(on>=0){left=-1;since=9}on=-1;lost=0}
  // and who is nearest to the look
  const near=seen.filter(q=>q.off<=TAKES+q.wide&&inside(q)&&(q===held||sees(q)))
  if(near.length&&(!keeps||hand)){
    const got=makeTargetLock().snap({eye:[0,0,0],lookDir:g,tick:0,candidates:near.map(q=>({id:String(q.i),pos:q.v.map(v=>v/q.l*FLAT)}))}),to=got.ok?near.find(q=>String(q.i)===got.targetId):null
    if(to&&to!==held){
      if(held){
        const apart=acos(max(-1,min(1,dot(held.v,to.v)/held.l/to.l)))*DEG,needs=!hand?RESTS:to.i===left&&since<JUST?min(BACK,apart*.6):min(NEARER,apart*.25)
        if(held.off-to.off>needs){left=on;since=0;on=to.i;lost=0}
      }else if(!keeps||on<0){on=to.i;lost=0}
    }
  }
  return {on,lost,left,since}
}
// What a press says of whom, u the press and m the answer above as {target} or {aim}. An open hand names nobody, it takes whoever or whatever is in front of you.
// With nobody meant, the hand and the throw go where you look.
export function says({aim,target,...u},m){if(u.grab)return m?.aim?{...u,aim:m.aim}:u;return {...u,...m,...(u.throw===true&&m?.aim?{throw:[...m.aim]}:null)}}
