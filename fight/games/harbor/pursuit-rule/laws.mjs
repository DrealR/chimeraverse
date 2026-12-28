// The answers of src/lib.rt, a small rule written in Rattle, as a table. Tested against every pair of bytes.
export const sourceId='f0ef53cf650cb8481fd21816e842ad21b28aa5b1e130ca98e87248be3e6f6606'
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
export const may_pursue=table([
768,0,0,2,1,-1,254,0,0,2,1,-1,254,0,0,2,1,-1,254,0,0,2,1,-1,254,0,0,2,1,-1,
254,0,0,2,1,-1,254,0,0,2,1,-1,254,0,0,2,1,-1,254,0,0,2,1,-1,254,0,0,2,1,-1,
254,0,0,2,1,-1,254,0,0,2,1,-1,254,0,0,2,1,-1,254,0,0,2,1,-1,254,0,0,2,1,-1,
254,0,0,2,1,-1,254,0,0,2,1,-1,254,0,0,2,1,-1,254,0,0,2,1,-1,254,0,0,2,1,-1,
254,0,0,2,1,-1,254,0,0,2,1,-1,254,0,0,2,1,-1,254,0,0,2,1,-1,254,0,0,2,1,-1,
254,0,0,2,1,-1,254,0,0,2,1,-1,58110,0,0
])
