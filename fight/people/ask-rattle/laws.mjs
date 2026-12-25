// The answers of src/lib.rt, a small rule written in Rattle, as a table. Tested against every pair of bytes.
export const sourceId='819c24d8bed00b49ce9643ab5c2a5c71b83f3b4d61a7b9df613b6e67489fddf9'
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
export const reply=table([
256,0,0,8,6,0,8,1,0,8,6,0,8,1,0,8,5,0,8,1,0,8,6,0,8,1,0,192,2,0,
8,1,0,24,4,0,8,1,0,24,4,0,8,1,0,24,4,0,8,1,0,24,4,0,8,1,0,24,4,0,
8,1,0,24,4,0,8,1,0,24,4,0,8,1,0,24,4,0,4,3,0,2,6,0,2,1,0,4,3,0,
2,6,0,2,1,0,4,3,0,2,6,0,2,1,0,4,3,0,2,6,0,2,1,0,4,3,0,2,6,0,
2,1,0,4,3,0,2,6,0,2,1,0,4,3,0,2,6,0,2,1,0,4,3,0,2,6,0,2,1,0,
192,2,0,528,1,0,16,6,0,16,1,0,16,6,0,16,1,0,16,2,0,16,1,0,16,2,0,16,1,0,
16,2,0,16,1,0,16,2,0,16,1,0,16,2,0,16,1,0,16,2,0,16,1,0,16,4,0,16,1,0,
16,4,0,16,1,0,16,4,0,16,1,0,16,4,0,16,1,0,16,4,0,16,1,0,16,4,0,16,1,0,
16,4,0,16,1,0,16,4,0,256,1,0,8,6,0,8,1,0,8,6,0,8,1,0,8,5,0,8,1,0,
8,6,0,8,1,0,192,2,0,256,4,0,256,1,0,62464,0,0
])
export const touch=table([
56,2,0,200,0,0,56,1,0,65224,0,0
])
export const over=table([
768,0,0,2,1,0,254,0,0,2,1,0,254,0,0,3,1,0,253,0,0,3,1,0,253,0,0,63744,1,0
])
