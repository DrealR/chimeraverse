// The answers of src/lib.rt, a small rule written in Rattle, as a table. Tested against every pair of bytes.
export const sourceId='42c5a60ae539751157f7392e3ffec3103f884cb71c596b2505afdf440da18372'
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
export const steady_sample=table([
13825,0,0,34,1,0,222,0,0,34,1,0,222,0,0,34,1,0,222,0,0,34,1,0,222,0,0,34,1,0,
222,0,0,34,1,0,222,0,0,34,1,0,222,0,0,34,1,0,222,0,0,34,1,0,222,0,0,34,1,0,
222,0,0,34,1,0,222,0,0,34,1,0,222,0,0,34,1,0,48605,0,0
])
