// The answers of a small rule written in Rattle, as a table. The written rule is not in this copy, so nothing here replays it.
export const sourceId='bb4b14ea43ef04d64bf7ff7daccbd6a3d487dcc606799dd57498825d3c6e22d6'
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
export const slow=table([
6,0,0,2,1,0,248,0,0,2,1,1,2,1,1,2,1,1,3,1,1,7,3,0,240,0,0,2,2,1,
2,3,0,2,2,1,10,3,0,240,0,0,2,3,-3,2,3,-3,2,3,-3,2,3,-3,2,3,-3,2,3,-3,
2,3,-3,2,3,-3,64752,0,0
])
export const shake=table([
6,0,0,2,1,0,248,0,0,2,1,1,2,1,1,2,1,1,2,1,1,248,0,0,2,2,-2,2,2,-2,
2,2,-2,2,2,-2,65016,0,0
])
export const again=table([
6,0,0,2,1,0,248,0,0,2,1,1,2,1,1,2,1,1,3,1,1,7,3,0,240,0,0,2,2,1,
2,2,1,2,2,1,2,2,1,8,3,0,240,0,0,2,3,-3,2,3,-3,2,3,-3,2,3,-3,2,3,-3,
2,3,-3,2,3,-3,2,3,-3,64752,0,0
])
