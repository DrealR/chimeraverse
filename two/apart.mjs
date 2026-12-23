// Two marks on the glass that would cover each other slide apart, along one axis, by just enough.
//   makeApart(need, reach, axis)   need: px between them along the axis; reach: how near they are across it before it matters
// When one passes the other their marks go round each other, so nothing jumps and nothing is covered.
export function makeApart(need,reach,axis){
  const other=1-axis;let side=-1,up=1
  return (a,b)=>{const d=a[axis]-b[axis],e=Math.abs(a[other]-b[other]),want=d<0?-1:1;if(Math.abs(d)>=need||e>=reach){side=want;return [a,b]}
    side+=(want-side)*(Math.abs(d)>need*.35?.1:0) // one goes round the other, over a few pictures
    const k=Math.min(1,(reach-e)/(reach*.5)),push=(side*Math.max(need,Math.abs(d))-d)/2*k,round=(1-side*side)*need*.5*k,p=[...a],q=[...b];p[axis]+=push;q[axis]-=push;if(1-side*side<.05)up=a[other]<=b[other]?1:-1;p[other]-=round*up;q[other]+=round*up;return [p,q]}
}
// A word gives way, downward, to the other player's mark. `drop`: from the word's place to its middle.
export function clearOf(word,mark,{drop=56,half=76,need=42}={}){
  const dx=Math.abs(word[0]-mark[0]),d=word[1]+drop-mark[1];if(dx>=half||d<=-need||d>=need)return word
  return [word[0],word[1]+(need-d)*Math.min(1,(half-dx)/20,(d+need)/14)]
}
