// The answers of a small rule written in Rattle, as a table. The written rule is not in this copy, so nothing here replays it.
export const sourceId='6c6274defaed9dfa1da715b84f2570c62e446cd50e5cc2d8e84c174f4aa5d1b7'
function table(spans) {
  const answer=new Uint8Array(65536)
  let j=0
  for(let i=0;i<spans.length;i+=3)
    for(let n=0;n<spans[i];n++)answer[j++]=spans[i+1]+n*spans[i+2]
  if(j!==65536)throw Error('Incomplete Super Atom rule')
  return (a,b)=>{
    if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>255||b>255)throw RangeError('Two bytes required')
    return answer[a*256+b]
  }
}
export const chat_route=table([
256,0,0,3,1,0,253,0,0,2,2,1,2,3,-3,252,0,0,3,4,0,253,0,0,3,4,0,253,0,0,
3,4,0,253,0,0,3,4,0,253,0,0,3,5,0,253,0,0,3,5,0,253,0,0,3,5,0,253,0,0,
3,5,0,62973,0,0
])
export const fusion_gate=table([
256,0,0,2,3,-2,59,1,0,40,2,0,65179,0,0
])
export const seat_continuity=table([
2,0,0,2,4,-1,252,0,0,2,1,0,2,5,-2,252,0,0,2,2,0,3,6,-3,65019,0,0
])
export const action_recovery=table([
2,0,1,3,1,0,252,0,0,2,2,0,2,1,0,252,0,0,3,2,0,2,1,-1,251,0,0,2,3,0,
2,1,4,252,0,0,3,3,0,2,5,-5,251,0,0,2,4,0,2,5,0,64251,0,0
])
export const queue_wait_gate=table([
256,1,0,45,2,0,211,3,0,45,2,0,211,3,0,255,2,0,2,3,-1,254,2,0,2,3,-1,254,2,0,
2,3,-3,63999,0,0
])
