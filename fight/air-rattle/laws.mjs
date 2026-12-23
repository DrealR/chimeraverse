// The answers of src/lib.rt, a small rule written in Rattle, as a table. Tested against every pair of bytes.
export const sourceId='cf71ccff44644b007d8c31fbec536a2afe50becac85ea7adf757e9de0b41a59d'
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
export const painter=table([
256,0,0,1024,1,0,2,0,1,48,1,0,206,3,0,2,0,1,48,1,0,206,3,0,2,0,1,48,1,0,
206,3,0,2,0,2,254,2,0,2,0,2,254,2,0,2,0,2,254,2,0,2,0,2,254,2,0,62464,0,0
])
