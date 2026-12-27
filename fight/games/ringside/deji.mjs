// Deji is the visitor in the first duel. One plan, read fresh ten times a second from what anybody could see on the screen.
// No memory, no luck but the fight's own seed: the same picture always gets the same answer.
export const name='Deji'
export const tip="Fly straight at them and swing early, because your speed is the punch, and every guard and every fancy curve only cost me rounds."
export const meta=Object.freeze({controller:'Direct rush'})

const {hypot,min,max,sin,floor}=Math,FULL=4e7,BEAM=14e6,WELL=11e6
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(...a)
const unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,0,0]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const has=x=>Array.isArray(x)?x.length>0:x!==null&&x!==undefined&&x!==false&&x!==-1
const vec=v=>Array.isArray(v)&&v.length>=3&&v.every(Number.isFinite)?v.slice(0,3):[0,0,0],num=(x,or=0)=>Number.isFinite(x)?x:or
const rest=Object.freeze({move:[0,0,0],boost:false,guard:false,gather:false,grab:false,power:null,stroke:null})
// A number from 0 to 1 that belongs to this seed and this slice of time.
const chance=(seed,k)=>{let h=(num(seed)*2654435761+k*40503)>>>0;h=Math.imul(h^h>>>15,2246822519)>>>0;return ((h^h>>>13)>>>0)/4294967296}

export function decide(q){
  const m=q?.me,o=q?.foe;if(!m||!o)return {...rest,move:[0,0,0]}
  const out={...rest},t=num(q.time),x=vec(m.x),v=vec(m.v),y=vec(o.x),w=vec(o.v),light=num(m.charge),d=sub(y,x),far=len(d),n=unit(d),rel=sub(w,v),nears=-dot(rel,n)
  const slot=floor(t/1.4),dice=chance(q.seed,slot),turn=chance(q.seed,floor(t/2.6)+977)<.5?1:-1,side=unit(cross([0,1,0],n)),open=num(o.stagger)>0||num(o.down)>0
  const go=(a,boost=false)=>{const u=unit(a);if(x[1]<9&&u[1]<0)u[1]=.25;if(x[1]>230&&u[1]>0)u[1]=-.2;out.move=unit(u);out.boost=boost;return out}
  // Where they will be when I get there.
  const speed=max(60,len(v),nears),when=min(1.2,far/speed),meet=unit(sub(add(y,w,when),x))

  if(num(m.down)>0)return go(add(n.map(a=>-a),side,turn),true)                                   // down: away, and to the side
  if(has(m.heldBy)){out.stroke='next';return go(add(n.map(a=>-a),[0,1,0],.5),true)}               // held: push out of it, up and away
  if(has(m.holding)){const drop=t%1.9<1.35;out.grab=drop;return go(drop?[n[0]*.3,x[1]>14?-1:.4,n[2]*.3]:[0,-1,0],true)} // I hold them: down with both of us, then let go
  if(num(m.stagger)>.12){out.guard=far<24;return go(add(side.map(a=>a*turn),n,-.7),true)}

  const swings=far<20&&nears>45,rich=light>BEAM+6e6
  if(open&&far<150){                                                                              // the opening: everything goes in
    if(far<26){if(dice<0)out.grab=true;else out.stroke='next'}
    return go(meet,true)
  }
  if(swings&&!open&&dice<0){out.guard=true;if(far<9&&nears<70){out.guard=false;out.stroke='next'}return go(add(side.map(a=>a*turn),n,.25),false)}
  if(far<30){                                                                                     // close: hit, take hold, never stand still
    if(dice<0)out.grab=true;else out.stroke='next'
    return go(add(meet,side,0*turn),true)
  }
  if(far>38&&far<230&&light>BEAM+3e6&&abs(dot(unit(w),n))>.72&&dice<.5){out.power='beam';return go(side.map(a=>a*turn),false)}  // they fly along my line: they cannot step out of it
  if(far>24&&far<130&&light>WELL+16e6&&dice>.86){out.power='well';return go(side.map(a=>a*turn),true)}
  if(light<9e6&&far>70){out.gather=true;return go(add(side.map(a=>a*turn),[0,1,0],.25*sin(t*1.7)),nears>90)}                      // poor and far: fill up on a curve
  if(!rich&&far>150){out.gather=true;return go(add(side.map(a=>a*turn),n,.35),false)}
  return go(add(meet,add(side.map(a=>a*turn),[0,.35,0]),far>60?0.1:.06),true)                     // in on a curve, faster and faster
}
function abs(a){return a<0?-a:a}
