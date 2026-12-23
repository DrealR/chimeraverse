// The picture holds its breath after a last blow. A lens that hurries through a street of lit windows makes every one of them beat, and the last dash of a round
// is the fastest of all. So at the blow the calm camera stands still and time all but stops. Then the lens drifts, and it catches up when the round is over.
// The director keeps his own pace: he cuts instead of chasing.
export const HOLD=.6,FAINT=.1,DRIFT=.15,WAKE=2,FULL=.85
const {exp,min,max}=Math,ease=v=>{const t=min(1,max(0,v));return t*t*(3-2*t)}
export function makeHush(){
  let t=-1,lens=1
  return{
    step(real,slow){t=slow?t<0?0:t+real:-1
      if(slow&&t<HOLD)lens=0;else{const goal=slow?DRIFT:1;lens+=(goal-lens)*(1-exp(-real*1.6))}},
    get time(){return t<0?1:FAINT+(FULL-FAINT)*ease((t-HOLD)/WAKE)},
    get lens(){return lens}
  }
}
// A dark well fills the picture, and its law may end it between two pictures. The eye may not be shown that: it shrinks away over this long, where it was.
export const LINGER=.6,AWAY=14,BACK=1.6 // how fast it gives way, and comes back
// A well that hurries across the picture, or stands there all at once, turns every place it takes light, dark and light again. So a new one opens from a point,
// and the faster one goes, the smaller it is drawn: half its size at SWIFT radians a second, as the lens sees it. It shrinks at once and grows in its own time.
export const SWIFT=3.5,SHY=18,BOLD=3,POINT=.05
const swept=(from,to,dt)=>Math.acos(min(1,from.reduce((n,v,i)=>n+v*to[i],0)))/max(dt,1e-4)
export function makeLinger(){
  let kept=[]
  // room: how large a well may be drawn at a place (clearing.mjs). It gives way fast and comes back slowly, so somebody who flies past behind it does not make it blink.
  // see: which way a place lies from the lens, along the picture's own three axes, one long. What comes back in ease is the part of its drawn size its hurry leaves it. cut: the picture is a new one, and nothing hurried.
  return (now,dt,room=(at,size)=>size,see=null,cut=false)=>{
    const old=[...kept],next=now.map(w=>{let k=-1,near=40;old.forEach((q,i)=>{const d=Math.hypot(...q.at.map((v,j)=>v-w.at[j]));if(d<near){near=d;k=i}});const was=k<0?null:old.splice(k,1)[0];return fall(was,w,dt)})
    kept=[...next,...old.map(q=>fall(q,null,dt)).filter(q=>q.a>0&&q.size>.05)]
    for(const q of kept){const want=q.size>0?room(q.at,q.size)/q.size:1;q.share=q.was===undefined?want:q.was+(want-q.was)*(1-exp(-dt*(want<q.was?AWAY:BACK)));q.now.show=q.size*q.share
      if(see)q.way=see(q.at);const goal=q.way&&q.wayWas&&!cut?1/(1+Math.pow((swept(q.wayWas,q.way,dt)/SWIFT),2)):1,e=q.easeWas??(see&&!cut?POINT:1);q.now.ease=q.ease=e+(goal-e)*(1-exp(-dt*(goal<e?SHY:BOLD)))}
    return kept.map(q=>q.now)
  }
}
// Growing is as quick as its law. Shrinking takes LINGER from the largest it has been.
function fall(was,w,dt){
  const top=was&&was.a>(w?.a??0)?was.top:{size:w?.size??0,a:w?.a??0,g:w?.g??0},k=dt/LINGER,to=n=>max(w?.[n]??0,(was?.[n]??0)-top[n]*k),q={at:w?.at??was.at,size:to('size'),a:to('a'),g:to('g'),top,was:was?.share,wayWas:was?.way,easeWas:was?.ease}
  q.now={...(w??was.now),at:q.at,size:q.size,a:q.a,...(q.g?{g:q.g}:{g:0})};return q
}
