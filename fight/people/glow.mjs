// What the lanterns and windows of a street lend to whoever stands in it. Every glowing block of the lowest floors gives a little, less with the square of the way.
// It is counted once for a whole town, in squares of four metres, and read softly between them.
import {paints as P} from '../city.mjs'
const {floor,min,max}=Math,TILE=2,REACH=4,GIVES=new Map([[P.lantern,3],[P.paperLit,1],[P.slot,.9],[P.glassWarm,.9],[P.glassRose,.5],[P.paperDim,.08]])
export function glowing(g){
  const X=g.X/TILE|0,Z=g.Z/TILE|0,w=new Float32Array(X*Z),size=g.X*g.Z
  for(let y=1;y<min(g.Y,9);y++){const high=1/(1+Math.pow(((y-1.5)/3),2));for(let c=0;c<size;c++){const k=GIVES.get(g.cells[c+size*y]);if(!k)continue;const a=(c%g.X)/TILE|0,b=(c/g.X|0)/TILE|0
    for(let i=max(0,a-REACH);i<=min(X-1,a+REACH);i++)for(let j=max(0,b-REACH);j<=min(Z-1,b+REACH);j++)w[j*X+i]+=k*high/(14+16*(Math.pow((i-a),2)+Math.pow((j-b),2)))}}
  const at=(i,j)=>w[max(0,min(Z-1,j))*X+max(0,min(X-1,i))]
  return (x,z)=>{const u=x/(2*TILE)+X/2-.5,v=z/(2*TILE)+Z/2-.5,i=floor(u),j=floor(v),a=u-i,b=v-j,t=(at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b;return .34*t/(1+.55*t)}
}
