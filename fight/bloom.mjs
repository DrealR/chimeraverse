// Two beams meet head on. In our world light is solid, so neither passes through.
// Rule: nothing is lost. All they carried leaves as one thin sheet, open like a flower, and it leans over whoever is losing.
// Energy: a + b goes out. Push along the line they met on: a - b = (a + b) × cos(turn). So the two powers alone set the shape.
// Even beams open flat. A far stronger one folds the flower shut round the other. Two water jets do the same.
const ok=v=>Number.isFinite(v)&&v>=0,dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2]
const unit=v=>{const l=Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)?Math.hypot(...v):0;if(!(l>0))throw new RangeError('Say which way the first beam points.');return v.map(x=>x/l)}
const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]]
/** a and b: joules a second in each beam. way: the way the first one points. lean: 1 the first goes straight on, 0 an even flower, -1 the second does. */
export function bloom(a,b,way=[1,0,0]){
  if(!ok(a)||!ok(b)||!Number.isFinite(a+b))throw new RangeError('A beam carries nothing or more, never less.')
  const all=a+b,lean=all>0?(a-b)/all:0;return {power:all,lean,turn:Math.acos(lean),way:unit(way)}
}
/** The sheet as n equal pieces: the way each one goes and what it carries. */
export function petals(f,n=24){
  if(!Number.isInteger(n)||n<3||n>4096)throw new RangeError('Between 3 and 4096 petals.')
  const z=f.way,x=unit(cross(z,Math.abs(z[1])<.9?[0,1,0]:[1,0,0])),y=cross(z,x),out=Math.sin(f.turn)
  return Array.from({length:n},(_,i)=>{const t=(i+.5)/n*2*Math.PI,c=Math.cos(t)*out,s=Math.sin(t)*out;return {way:z.map((v,k)=>v*f.lean+x[k]*c+y[k]*s),power:f.power/n}})
}
/** How bright one metre of its edge is, `far` metres out. The same light goes round a longer rim, so it thins as it opens. */
export function rim(f,far,wide=1){if(!(far>=0&&wide>0))throw new RangeError('Start somewhere real.');return f.power/(2*Math.PI*Math.max(wide,far*Math.sin(f.turn)))}
/** What the sheet lights up. A body in its path catches the share of the rim it covers. */
export function caught(f,at,body,size){
  const d=body.map((v,i)=>v-at[i]),far=Math.hypot(...d);if(!(far>0&&size>0))return 0
  const off=Math.abs(Math.acos(Math.max(-1,Math.min(1,dot(d,f.way)/far)))-f.turn)*far;if(off>size)return 0
  return Math.min(f.power,rim(f,far,size)*2*Math.sqrt(size*size-off*off))
}
