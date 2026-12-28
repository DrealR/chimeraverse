import {sheet,scatter} from '../paint.mjs'
self.onmessage=({data:size})=>{
  if(size!==512&&size!==1024)return
  const paint=sheet(scatter(),{size})
  self.postMessage(paint,paint.levels.map(q=>q.data.buffer))
}
