// The answers of a small rule written in Rattle, as a table. The written rule is not in this copy, so nothing here replays it.
export const sourceId='2fea152e679afbf56f04b88f5f1f483a1c1633dbee762f8ee8f4b75c1849839f'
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
export const keep_disc=table([
1793,0,0,255,1,0,63488,0,0
])
