// A photo from the two real game canvases. Leave the game HUD in the
// two windows. Read the fighter's name from each window for the print.
import {meet,samePicture,bothNamed} from './pair.mjs'

const $=id=>document.getElementById(id)
const now=()=>performance.now()
const frame=()=>new Promise(done=>requestAnimationFrame(done))
const seconds=ms=>(ms/1000).toFixed(2)+' s'
const progress=words=>{$('report').textContent=words}
const show=(id,words)=>{$(id).textContent=words}
const here=$('keeper').contentWindow,there=$('visitor').contentWindow
const keep=()=>here.chimera,visit=()=>there.chimera

async function photo() {
  const query=new URLSearchParams(location.search)
  const hands=query.has('friends')?{i:Number(query.get('friends')),against:query.has('against')}:null
  if(hands)show('numbers','Two hands in a single fight.')
  const marked=(a,b)=>[here,there].every(w=>bothNamed(w.document,
    w.chimera.view.gl.canvas.getBoundingClientRect(),[a.seat,b.seat],a.match.people))
  const seen=await meet({keep,visit,progress,now,next:frame,hands,marked,
    start:src=>{$('visitor').src=src;show('there','Opening the invitation')},
    opened:()=>there.performance.timeOrigin-performance.timeOrigin})
  const together=seen.first===seen.keeperFirst
  const result='First picture in '+seconds(seen.ms)+' at step '+seen.first.toLocaleString('en')+
    (together?' in both views':' · Keeper observed at '+seen.keeperFirst.toLocaleString('en'))
  const mark='Step '+seen.step.toLocaleString('en')+'   ·   Both fields '+seen.sum
  const people=[here,there].map(w=>w.document.querySelector('#field-edge .pilot')?.textContent)
  if(!people.every(label=>label?.includes(seen.name)))throw Error('The fighter’s name did not reach both windows.')
  show('here',people[0])
  show('there',people[1])
  progress(result)
  $('report').dataset.passed=String(seen.ms<=5000&&together)
  show('numbers',mark)
  const card=document.createElement('canvas'),ctx=card.getContext('2d')
  const width=1280,height=Math.round(width*$('keeper').clientHeight/$('keeper').clientWidth)
  card.width=width*2+6;card.height=height+176
  ctx.fillStyle='#0d151d';ctx.fillRect(0,0,card.width,card.height)
  for(const [i,world] of [keep(),visit()].entries()) {
    // Copy in the very call which drew it. A WebGL canvas may discard
    // its back buffer at the end of this turn.
    world.thirty.frame(0)
    const x=i*(width+6)
    const sky=world.view.gl.canvas
    ctx.drawImage(sky,x,94,width,height)
    if(hands){
      // Use the very same text positions the two browsers just laid
      // out. The canvas itself has the coats but no DOM lettering.
      const rect=sky.getBoundingClientRect(),scale=width/rect.width
      ctx.save()
      ctx.translate(x,94);ctx.scale(scale,scale)
      ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.shadowBlur=3;ctx.shadowColor='#071520'
      for(const mark of sky.ownerDocument.querySelectorAll('#field-names span')){
        const box=mark.getBoundingClientRect(),css=sky.ownerDocument.defaultView.getComputedStyle(mark)
        ctx.globalAlpha=Number(css.opacity);ctx.fillStyle=css.color
        ctx.font=css.fontWeight+' '+css.fontSize+' system-ui'
        ctx.fillText(mark.textContent,box.left+box.width/2-rect.left,box.top+box.height/2-rect.top)
      }
      ctx.restore()
    }
    ctx.textAlign='left'
    ctx.fillStyle='#adbbc1';ctx.font='600 24px system-ui'
    ctx.fillText(i?'VISITOR':'KEEPER',x+30,58)
    ctx.fillStyle=i?'#9eecd8':'#f0dcc0';ctx.font='34px Georgia'
    ctx.textAlign='right'
    ctx.fillText(people[i],x+width-30,59,width-260)
  }
  if(hands&&!marked(keep().thirty,visit().thirty))throw Error('Both names must be over their fighters.')
  const check=samePicture(keep().thirty,visit().thirty)
  if(check.step!==seen.step||check.sum!==seen.sum)throw Error('The picture moved during the reading.')
  ctx.fillStyle='#fff5e5';ctx.font='500 27px system-ui'
  ctx.fillText(mark,card.width-30,height+147)
  ctx.textAlign='left'
  ctx.fillText(result,30,height+147)
  console.info('Chimera field',JSON.stringify(seen))
  const image=await new Promise(done=>card.toBlob(done,'image/png'))
  if(!image)throw Error('The two views could not be saved.')
  const file=URL.createObjectURL(image)
  $('save').href=file
  $('save').hidden=false
  window.addEventListener('pagehide',()=>URL.revokeObjectURL(file),{once:true})
}
photo().catch(error=>{
  $('report').dataset.passed='false'
  progress(error.message)
  show('numbers','The photograph did not finish.')
  console.error(error)
})
