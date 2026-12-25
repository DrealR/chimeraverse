// The answers of a small rule written in Rattle, as a table. The written rule is not in this copy, so nothing here replays it.
export const sourceId='4c30eebd7c3ea1710a21c1faf49ae5e7f1458b1f4e263fee0ab8ec6f2e47bba3'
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
export const knockback_wall=/* @__PURE__ */ table([
2,255,-255,14,0,0,241,255,0,2,1,-1,13,0,0,241,255,0,2,1,0,13,0,0,241,255,0,2,2,-1,
2,1,-1,11,0,0,241,255,0,2,2,0,2,1,0,11,0,0,241,255,0,3,2,0,2,1,0,10,0,0,
241,255,0,4,2,0,2,1,0,9,0,0,241,255,0,2,3,-1,3,2,0,2,1,0,8,0,0,241,255,0,
2,3,0,4,2,0,2,1,0,7,0,0,241,255,0,3,3,0,4,2,0,2,1,0,6,0,0,241,255,0,
4,3,0,4,2,0,2,1,0,5,0,0,241,255,0,5,3,0,4,2,0,2,1,0,4,0,0,241,255,0,
6,3,0,4,2,0,2,1,0,3,0,0,241,255,0,7,3,0,4,2,0,2,1,0,2,0,0,241,255,0,
8,3,0,4,2,0,2,1,0,2,0,255,240,255,0,9,3,0,4,2,0,2,1,0,61680,255,0
])
export const show_camera=/* @__PURE__ */ table([
2,0,0,254,255,0,2,0,0,254,255,0,2,0,0,254,255,0,2,0,0,254,255,0,2,1,0,254,255,0,
2,1,0,254,255,0,2,1,0,254,255,0,2,1,0,254,255,0,2,1,0,254,255,0,2,2,0,254,255,0,
2,2,0,254,255,0,2,2,0,254,255,0,2,2,0,254,255,0,2,3,-1,254,255,0,2,3,-1,254,255,0,
2,3,-1,61694,255,0
])
export const artifact_reuse=/* @__PURE__ */ table([
7,0,0,249,255,0,3,0,1,4,2,0,249,255,0,5,0,1,2,4,0,249,255,0,7,0,1,64761,255,0
])
