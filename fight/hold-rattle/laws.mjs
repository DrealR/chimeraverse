// The answers of src/lib.rt, a small rule written in Rattle, as a table. Tested against every pair of bytes.
export const sourceId='31197b6cce7fad46c00b9b7349bc555957cb17f8e39fca467cdd71bbc44d6e62'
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
export const hold_can_sustain=table([
258,0,0,2,1,-1,254,0,0,2,1,-1,254,0,0,2,1,-1,64764,0,0
])
export const hold_next=table([
2,0,1,254,0,0,3,1,0,2,2,0,2,3,-3,249,0,0,2,2,0,2,3,0,2,2,1,250,0,0,
3,3,0,2,0,0,2,3,-3,64761,0,0
])
