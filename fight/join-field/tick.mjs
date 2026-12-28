let waiting=false
self.onmessage=({data})=>{
  if(waiting||!Number.isFinite(data))return
  waiting=true
  setTimeout(()=>{
    waiting=false
    self.postMessage(1)
  },Math.min(33,Math.max(0,data)))
}
