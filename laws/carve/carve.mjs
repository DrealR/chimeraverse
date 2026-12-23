// A few flat drawings make a solid thing, and a solid thing can be lifted apart to show how it is made.
//
// The method is Daniel White's sprite stacking (MIT, credited in THIRD-PARTY.md): a cell stays only
// where every drawing covers it. This is our own small version. None of that code was run or copied.
//
// Rule: what comes back always holds the whole thing, never less. What no drawing can see, like the inside of a cup, comes back filled.
// Rule: a drawing from the back has the same outline as the one from the front, turned round. It adds colour, never shape.
//
// A thing is {X,Y,Z,cells}, cells one byte each, x first, then z, then y, with y up. A drawing is one byte for each square.
export const at=(t,x,y,z)=>t.cells[x+t.X*(z+t.Z*y)]
export const make=(X,Y,Z,f=()=>0)=>{const t={X,Y,Z,cells:new Uint8Array(X*Y*Z)};for(let y=0;y<Y;y++)for(let z=0;z<Z;z++)for(let x=0;x<X;x++)t.cells[x+X*(z+Z*y)]=f(x,y,z)?1:0;return t}
export function draw(t){
  const top=new Uint8Array(t.X*t.Z),side=new Uint8Array(t.Z*t.Y),front=new Uint8Array(t.X*t.Y),back=new Uint8Array(t.X*t.Y)
  for(let y=0;y<t.Y;y++)for(let z=0;z<t.Z;z++)for(let x=0;x<t.X;x++)if(at(t,x,y,z)){top[x+t.X*z]=1;side[z+t.Z*y]=1;front[x+t.X*y]=1;back[t.X-1-x+t.X*y]=1}
  return {X:t.X,Y:t.Y,Z:t.Z,top,side,front,back}
}
export const carve=d=>make(d.X,d.Y,d.Z,(x,y,z)=>d.top[x+d.X*z]&&d.side[z+d.Z*y]&&d.front[x+d.X*y]&&(!d.back||d.back[d.X-1-x+d.X*y]))
// What the drawings could not say: cells that came back though they were never there.
export const extra=(t,back=carve(draw(t)))=>back.cells.reduce((n,c,i)=>n+(c&&!t.cells[i]?1:0),0)
// How high each layer is lifted, open from 0 (one solid thing) to 1 (a gap of `gap` layers between each two). The lowest stays where it is.
export const lift=(Y,open,gap=2.5)=>{const k=Math.max(0,Math.min(1,Number.isFinite(open)?open:0));return Array.from({length:Y},(_,y)=>y*(1+gap*k))}
