// The answers of a small rule written in Rattle, as a table. The written rule is not in this copy, so nothing here replays it.
export const sourceId='3bddfc46dc45d669f776d41c7610419f441012c1402df066dfb3a2787dcce7ac'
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
export const world_hour=table([
257,0,0,2,1,-1,254,0,0,2,2,-2,254,0,0,2,3,-3,64765,0,0
])
export const turn_compose=table([
2,0,2,2,3,-3,252,0,0,3,1,1,253,0,0,3,1,1,253,0,0,3,1,1,64765,0,0
])
