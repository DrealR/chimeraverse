// The answers of src/lib.rt, a small rule written in Rattle, as a table. Tested against every pair of bytes.
export const sourceId='06f2ce9031dd860de68ff524092d5094091751195076d00bc8d7dce6acc03210'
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
export const walking=table([
259,0,0,253,1,0,65024,0,0
])
