// The answers of a small rule written in Rattle, as a table. The written rule is not in this copy, so nothing here replays it.
export const sourceId='1c999edab0d2bead837d2c4181bb245bec5575c16454626b937e0c2901c7686f'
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
export const rise_clear=table([
256,0,0,2,1,-1,254,0,0,2,1,0,254,0,0,3,1,0,253,0,0,4,1,0,252,0,0,5,1,0,
251,0,0,6,1,0,250,0,0,7,1,0,249,0,0,8,1,0,248,0,0,9,1,0,247,0,0,10,1,0,
246,0,0,11,1,0,245,0,0,12,1,0,244,0,0,13,1,0,243,0,0,14,1,0,242,0,0,15,1,0,
241,0,0,16,1,0,240,0,0,17,1,0,239,0,0,18,1,0,238,0,0,19,1,0,237,0,0,20,1,0,
236,0,0,21,1,0,235,0,0,22,1,0,234,0,0,23,1,0,233,0,0,24,1,0,232,0,0,25,1,0,
231,0,0,26,1,0,230,0,0,27,1,0,229,0,0,28,1,0,228,0,0,29,1,0,227,0,0,30,1,0,
226,0,0,31,1,0,225,0,0,32,1,0,224,0,0,33,1,0,223,0,0,34,1,0,222,0,0,35,1,0,
221,0,0,36,1,0,220,0,0,37,1,0,219,0,0,38,1,0,218,0,0,39,1,0,217,0,0,40,1,0,
216,0,0,41,1,0,215,0,0,42,1,0,54742,0,0
])
