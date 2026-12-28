// One path for the way in and the way out. Keep it above the borrowed
// shoulders, in the street's axes. Let perspective do the foreshortening.
// A turn of the lens cannot turn the descent into an overhead label.
const {min,max,sin,cos,PI}=Math
const cream=[1,.92,.66],leaf=[.19,1.26,1.04],honey=[1,.64,.31]
const fade=x=>x*x*(3-2*x)

export function passage(ink,p,i,d,t,direction,near) {
  if(t<=0||t>=1||!near)return
  // The curve bends in a different direction for each coat. Two fine
  // strands turn about it, drawing together into one point at the head.
  const height=2+min(175,.52*d),width=.08+.005*d
  const phase=2.4*i,x=cos(phase),z=sin(phase)
  const strength=near*Math.pow((4*t*(1-t)),2)
  function arc(q,side){
    const v=1-fade(q),bow=height*v*(.22+.1*sin(v*PI))
    const angle=phase+v*5.5
    return [p[0]+x*bow+side*cos(angle),p[1]+.42+height*v,p[2]+z*bow+side*sin(angle)]
  }
  const head=arc(t,0)
  for(const s of [-1,1]){
    let a=head
    for(let j=1;j<=7;j++){
      const r=j/7,q=max(0,min(1,t-direction*.26*r))
      if(q===0&&direction>0||q===1&&direction<0)break
      const b=arc(q,s*width*r*(4-2*r))
      ink.line(a,b,width*(1-.68*r),s<0?leaf:honey,strength*Math.pow((1.12-r),2))
      a=b
    }
  }
  ink.bead(head,1.5*width,cream,1.46*strength)
}

// These enter the game's existing eight-lamp selection. Keep the hand
// softer than either of the two ordinary 30-unit fighter lights.
export function warm(lamps,p,amount){
  if(lamps&&amount>0)lamps.push({at:[p[0],p[1]+.8,p[2]],power:13*amount,color:honey})
}
