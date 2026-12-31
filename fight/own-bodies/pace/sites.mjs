// A shock is given one sorted [x,y,z,d] list when it is born. Its cursor,
// energy and place remain on the usual tape. Only a complete visit can
// reuse a list and only if every cell still matches the previous record.
// A cell's ink is the previous tape value, not the delayed one on screen.
export function sameSites(cells,previous){
 if(!Array.isArray(cells)||cells.length!==previous.length||cells.length<8)return false
 for(let i=0;i<cells.length;i++){
   const cell=cells[i],t=previous[i]
   if(!t||!cell||cell!==t.src)return false
   const names=t.keys,a=t.was
   if(names?.length!==4||names[0]!=='x'||names[1]!=='y'||names[2]!=='z'||names[3]!=='d'
     ||cell.x!==a[0]||cell.y!==a[1]||cell.z!==a[2]||cell.d!==a[3])return false
   let j=0
   for(const name in cell)if(names[j++]!==name)return false
   if(j!==4)return false
 }
 return true
}
