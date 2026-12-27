// The answers of src/lib.rt, a small rule written in Rattle, as a table. Tested against every pair of bytes.
export const sourceId='a12c1df41dba344259198aa41fff862d6edcfd5a7c578d82604400b78a05b17b'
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
export const clear_view_rule=table([
2,3,-1,2,3,-2,4,0,0,4,3,0,244,0,0,3,1,0,2,3,-2,2,1,0,2,3,-2,2,1,0,
2,3,2,2,5,0,2,7,-7,65263,0,0
])
