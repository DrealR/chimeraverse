// The answers of a small rule written in Rattle, as a table. The written rule is not in this copy, so nothing here replays it.
export const sourceId='a6102f8682a6a6b9bc9f51cfa48494f0d7b39b53a74c04abbb10d8d286b47e43'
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
export const reverse_needed=table([
256,0,0,100,1,0,156,0,0,138,1,0,64886,0,0
])
