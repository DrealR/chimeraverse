// The answers of a small rule written in Rattle, as a table. The written rule is not in this copy, so nothing here replays it.
export const sourceId='b96549972797255344dbcc8f224e33a74b27c7c47552148764132b4d68d6241a'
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
export const opens=table([
1024,0,0,2,1,-1,254,0,0,2,1,0,254,0,0,3,1,0,2,0,0,2,1,-1,249,0,0,4,1,0,
2,0,1,250,0,0,6,1,0,250,0,0,6,1,0,250,0,0,6,1,0,250,0,0,6,1,0,250,0,0,
6,1,0,62458,0,0
])
export const takes=table([
2,0,1,23,1,0,232,0,0,24,1,0,232,0,0,24,1,0,232,0,0,24,1,0,232,0,0,24,1,0,
232,0,0,24,1,0,232,0,0,24,1,0,232,0,0,24,1,0,232,0,0,24,1,0,232,0,0,24,1,0,
232,0,0,24,1,0,232,0,0,24,1,0,62695,0,0
])
