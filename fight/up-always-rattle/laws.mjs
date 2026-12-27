// The answers of src/lib.rt, a small rule written in Rattle, as a table. Tested against every pair of bytes.
export const sourceId='a0f9be4b6753598ccdeddff22114dcdc07b13dbbc8dd67d87c4e4e63e7427a08'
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
export const up_state=table([
6,10,1,250,0,0,6,10,1,250,0,0,6,10,1,250,0,0,6,10,1,250,0,0,6,10,1,250,0,0,
6,10,1,250,0,0,6,10,1,250,0,0,6,10,1,250,0,0,2048,5,0,4096,4,0,8192,3,0,16384,2,0,
32768,1,0
])
