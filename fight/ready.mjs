// Something made a piece at a time, finished over as many frames as it needs. Short pieces share a frame until
// `share` milliseconds are gone. A piece that is only waiting gives its frame straight back.
export async function ready(made,turn,{now=()=>performance.now(),share=8}={}){
  for(;;){const end=now()+share;let piece;do{piece=made.next();if(piece.done)return piece.value}while(piece.value!=='pending'&&now()<end);await turn()}
}
