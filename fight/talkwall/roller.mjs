// The same press used on the page. Only the little cut of the scene comes
// here. Send back the finished ink, ready to lay on the sheet in one pass.
import {press,PW,PH} from './etch.mjs'
const canvas=new OffscreenCanvas(PW,PH)
const cut=press({createElement:()=>canvas})
globalThis.onmessage=({data})=>{
  cut.draw(data)
  const image=canvas.getContext('2d').getImageData(0,0,PW,PH)
  postMessage(image,[image.data.buffer])
}
