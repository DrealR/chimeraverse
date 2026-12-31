// Written before the rule, as lists of what should happen. Not copied from its body.
export const cases={
  // cost counts half milliseconds. A side draw of a quarter of the gap or less is small, over three tenths is large.
  beside:(cost,gap)=>[
    [!cost,0],
    [gap<=19,0],
    [2*cost<=gap,2],
    [cost<=3*Math.trunc(gap/5),1],
    [true,0]].find(([when])=>when)[1],
  tired:(was,room)=>({0:Math.min(8,was+1),1:was})[room]??0,
  strain:(was,bad)=>bad?Math.min(1,was)+1:0
}
