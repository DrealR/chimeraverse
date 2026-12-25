// What the looking glass says about somebody, and where it writes it. Pure: no page, no clock, no dice.
//
// Rule: one button. Each press looks twice as close, and the press after the closest puts the glass away.
// Rule: it says only what anybody standing there could see or feel: who, what they do, how far, how fast, how much light they carry.
// Rule: the number is real. It is the light in them and the push of their own weight and speed, in megajoules, the same sum the fight pays with.
// Rule: whoever is nearest to the middle of the glass gets the full line, a few others get one, and no two lines ever lie over each other.
export const STEPS=Object.freeze([1,2,4,8]),MOST=4,NEARLY=1.25
export const next=zoom=>STEPS[(STEPS.indexOf(zoom)+1)%STEPS.length]??STEPS[1]
// How much half a picture sees at this step. ty is the tangent of half the height.
export const narrow=(ty,zoom)=>ty/Math.max(1,zoom)
export const strength=({light=0,mass=80,speed=0})=>(light+.5*mass*speed*speed)/1e6
const near10=v=>Math.round(v/10)*10
export const far=m=>m<100?Math.round(m)+' m':m<995?near10(m)+' m':(m/1000).toFixed(1)+' km'
export const fast=v=>v<1?'':(v*3.6<100?Math.round(v*3.6):near10(v*3.6))+' km/h'
const WAY={approaching:' toward you',receding:' away from you',crossing:'',still:''}
// doing: what the world says they do, when it says anything. air: nothing under their feet.
export function deed({doing='',motion='still',speed=0,air=false}){
  if(doing)return doing[0].toUpperCase()+doing.slice(1)
  if(motion==='still'||speed<1)return air?'Hangs in the air':'Stands still'
  return (air?'Flies':speed<3?'Walks':'Runs')+(WAY[motion]??'')
}
// Against you: a word, because a number alone tells a newcomer nothing.
export function against(they,you){
  if(!(they>0))return 'no light'
  if(!(you>0))return 'stronger than you'
  const r=they/you;return r>=NEARLY?(r>=1.95?`${Math.round(r)} times as strong as you`:'stronger than you'):r<=1/NEARLY?'weaker than you':'as strong as you'
}
export function words(card,you=0){
  const s=strength(card),move=fast(card.speed??0)
  return {name:card.name,line:[deed(card),far(card.distance),move].filter(Boolean).join(' · '),strong:card.kind==='fighter'?`${s.toFixed(1)} MJ, ${against(s,you)}`:''}
}
// Lines on the glass. Each comes in with where its body is, and leaves with where its words go. half: how much of the body there is to either side, so that the words stand beside it and not on it. All in points.
export function place(list,{W,H,wide=190,tall=44,gap=6,top=60,low=120}){
  const c=[W/2,H/2],out=list.filter(q=>Number.isFinite(q.x+q.y)&&q.x>0&&q.x<W&&q.y>0&&q.y<H).map(q=>({...q,off:Math.hypot(q.x-c[0],q.y-c[1])})).sort((a,b)=>a.off-b.off||(a.id<b.id?-1:1)).slice(0,MOST),laid=[]
  for(const q of out){
    const off=16+(q.half??0),side=q.x+off+wide<=W-8?1:-1,lx=Math.max(8,Math.min(W-8-wide,side>0?q.x+off:q.x-off-wide)),want=Math.max(top,Math.min(H-low-tall,q.y-tall/2)),free=y=>y>=top&&y<=H-low-tall&&laid.every(p=>Math.abs(p.lx-lx)>=wide+gap||Math.abs(p.ly-y)>=tall+gap)
    let ly=null;for(let d=0;d<=H&&ly===null;d+=2){if(free(want+d))ly=want+d;else if(free(want-d))ly=want-d}
    if(ly!==null)laid.push({...q,lx,ly,first:!laid.length})
  }
  return laid
}
