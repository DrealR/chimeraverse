// The answers of a small rule written in Rattle, as a table. The written rule is not in this copy, so nothing here replays it.
export const sourceId='bb0a6d4ef8eb2ef2d3046f51645ff53120e2e01fe8be20f47fd09c221d2cfb49'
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
export const ground_open=/* @__PURE__ */ table([
4,0,0,252,255,0,2,20,-20,2,0,0,252,255,0,2,40,-28,2,0,0,252,255,0,2,60,-36,2,12,-12,
64764,255,0
])
export const slam_impact=/* @__PURE__ */ table([
16,0,0,240,255,0,2,0,2,14,3,1,240,255,0,2,0,4,14,6,2,240,255,0,2,0,6,14,9,3,
240,255,0,2,0,8,14,12,4,240,255,0,2,0,10,14,15,5,240,255,0,2,0,12,14,18,6,240,255,0,
2,0,14,14,21,7,240,255,0,2,0,16,14,24,8,240,255,0,2,0,18,14,27,9,240,255,0,2,0,20,
14,30,10,240,255,0,2,0,22,14,33,11,240,255,0,2,0,24,14,36,12,240,255,0,2,0,26,14,39,13,
240,255,0,2,0,28,14,42,14,240,255,0,2,0,30,15,45,15,61679,255,0
])
export const planet_fracture=/* @__PURE__ */ table([
8,0,0,248,255,0,2,0,1,6,1,0,248,255,0,2,1,1,6,2,0,248,255,0,3,1,1,5,3,0,
64760,255,0
])
