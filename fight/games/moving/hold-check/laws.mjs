// The answers of src/lib.rt, a small rule written in Rattle, as a table. Tested against every pair of bytes.
export const sourceId='87ed75fb71927eb886bfbf8943f4da530b097abd1b630e7882b5632d7d68e9c5'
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
export const linger=table([
200,1,0,56,0,0,200,1,0,56,0,0,200,1,0,56,0,0,200,1,0,56,0,0,200,1,0,56,0,0,
200,1,0,56,0,0,200,1,0,56,0,0,200,1,0,56,0,0,200,1,0,56,0,0,200,1,0,56,0,0,
200,1,0,56,0,0,200,1,0,56,0,0,200,1,0,56,0,0,200,1,0,56,0,0,200,1,0,56,0,0,
200,1,0,56,0,0,200,1,0,56,0,0,200,1,0,56,0,0,200,1,0,56,0,0,200,1,0,56,0,0,
200,1,0,56,0,0,200,1,0,56,0,0,200,1,0,56,0,0,200,1,0,56,0,0,200,1,0,56,0,0,
200,1,0,56,0,0,200,1,0,56,0,0,200,1,0,56,0,0,200,1,0,58168,0,0
])
