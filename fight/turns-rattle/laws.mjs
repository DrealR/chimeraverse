// The answers of a small rule written in Rattle, as a table. The written rule is not in this copy, so nothing here replays it.
export const sourceId='4882079df2ec1e1e02435230c0c29626c6b25f4443337dc8e81123ad8b316d89'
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
export const turn=table([
3,0,0,2,1,-1,2,0,0,2,1,-1,2,0,0,2,1,-1,2,0,0,2,1,-1,239,0,0,4,1,0,
4,2,0,4,1,0,20,2,0,224,0,0,8,2,0,8,0,0,8,2,0,65000,0,0
])
