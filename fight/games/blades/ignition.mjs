// Ra keeps the blade. Stop on the picture that shows the verdict, even if
// the underlying field wakes up again before the end of the ceremony.
import {coming,kindle} from './light.mjs'
import {hilt} from './hilt-check/laws.mjs'

export function extension(b){
  return b?.lit && Number.isFinite(b.open) && b.open>.03 ? Math.min(1,b.open) : 0
}

export function lightHands(r,f,g){
  const t=g.s.time
  const stop=+!!g.result | (+!!f.out<<1) | (+!!g.flight?.coasting<<2) |
    (+!!g.bell<<3) | (+!Number.isFinite(t)<<4)
  const rewind=Number.isFinite(r.ignitionAt)&&t<r.ignitionAt
  r.ignitionAt=t
  if(stop||rewind)r.need=-Infinity
  if(!stop&&(f.act?.tip>0||f.guard>=0||coming(f,g.s.f)))r.need=t+.4
  const ready=!(f.down>.35||f.seam)
  for(let k=0;k<r.beams.length;k++){
    const b=r.beams[k]
    const next=hilt(stop|(+!b.lit<<5),+(ready&&(!!b.live||t<(r.need??-Infinity))))
    if(!next||rewind){
      b.fire=undefined
      if(b.arc)b.arc.length=0
    }
    b.open=next?kindle(b.fire??={},next===2,t,Math.min(k,4)):0
    if(!extension(b)&&b.arc)b.arc.length=0
  }
  return r
}
