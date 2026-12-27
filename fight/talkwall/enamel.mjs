// One copper frame and one set of letters for all the walls. Baked once on a
// sheet, then the card can place a whole page without painting another canvas.
import {hash} from '../build.mjs'
export const W=896,H=768
const sheet=1536,PI=Math.PI,round=2*PI
const ivory='#fff3d1',brass='#f7be71',sky='#86e0ca'
export function rim(c,d){
  c.beginPath()
  c.moveTo(112,96+d);c.bezierCurveTo(287,96+d,281,12+d,448,12+d)
  c.bezierCurveTo(615,12+d,609,96+d,784,96+d)
  c.quadraticCurveTo(882-d,96+d,882-d,197)
  c.lineTo(882-d,605)
  c.bezierCurveTo(882-d,695-d,798,717-d,707,717-d)
  c.bezierCurveTo(627,717-d,569,756-d,448,756-d)
  c.bezierCurveTo(327,756-d,269,717-d,189,717-d)
  c.bezierCurveTo(98,717-d,14+d,695-d,14+d,605)
  c.lineTo(14+d,197);c.quadraticCurveTo(14+d,96+d,112,96+d);c.closePath()
}
function enamel(c){
  const path=(fill,stroke,width=1)=>{
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function coin(x,y,r,fill,stroke,width){
    c.beginPath();c.arc(x,y,r,0,round);path(fill,stroke,width)
  }
  function glint(x,y,r,k=1){
    c.beginPath()
    for(let j=0;j<=8;j++){
      const a=PI*j/4,d=j%2?r*.23:r
      c.lineTo(x+Math.cos(a)*d*k,y+Math.sin(a)*d)
    }
    path(ivory)
  }
  function line(x,y,u,v,ink,w=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);path(null,ink,w)
  }
  const glaze=(x,y,u,v,...inks)=>{
    const g=c.createLinearGradient(x,y,u,v)
    inks.forEach((q,i)=>g.addColorStop(i/(inks.length-1),q))
    return g
  }
  const edge=glaze(0,70,0,745,'#ffdfa4','#c07137','#7d4429','#f4a35e','#ffefb8','#cf763f','#ffc376')
  const deep=glaze(0,8,0,746,'#24636b','#0c3544','#0a2337','#0c2c3d','#104550')
  c.lineJoin='round'
  rim(c,0);path('#361f23','#281820',9)
  rim(c,6);path(edge,'#fff1b4',3)
  rim(c,17);path(deep,'#5d3523',6)
  rim(c,24);path(null,'#71cbb9',2)
  rim(c,34);path(null,'#84c8bf80',1.4)
  c.save();rim(c,26);c.clip()
  // Tide lines cut across the foot of the enamel. The middle stays still for ink.
  for(let i=0;i<13;i++){
    c.beginPath();c.moveTo(14,590+i*14)
    c.bezierCurveTo(402,571+i*24,484,759+i*5,882,575+i*13)
    path(null,'#73cdb130',1.8)
  }
  for(let i=0;i<126;i++){
    const x=42+hash(i,2)*816,y=26+hash(i,7)*700
    if(y>161&&y<594&&x>74&&x<820)continue
    coin(x,y,hash(i,9)*1.65+.3,'#ffe7ad95')
  }
  for(const side of [0,1]){
    c.save()
    if(side){c.translate(W,0);c.scale(-1,1)}
    // Turrets in the bronze, little lights in their windows.
    for(let i=0;i<15;i++){
      const x=30+i*19,y=583+hash(i,side)*43+i*8.8,h=13+hash(i,7)*20
      c.beginPath();c.moveTo(x-13,735);c.lineTo(x-10,y);c.lineTo(x-5,y)
      c.quadraticCurveTo(x-3,y-h*.65,x,y-h);c.quadraticCurveTo(x+5,y-h*.6,x+6,y)
      c.lineTo(x+11,y);c.lineTo(x+14,735);path('#092538','#508884',1)
      for(let j=0;j<3;j++)if(hash(i,j,side)>.4)line(x,y+7+j*11,x,y+12+j*11,brass,3)
    }
    for(let i=0;i<4;i++){
      c.beginPath();c.moveTo(52,226+i*9);c.bezierCurveTo(65,95+i*12,182,163+i*5,296,96+i*3)
      path(null,i?'#69bdab99':brass,i?1.6:3)
    }
    glint(88,166,14,.7);glint(166,129,9,.78);glint(271,112,6)
    c.restore()
  }
  c.restore()
  // One open wing, reflected. The small seed in its beak is a spark.
  for(const side of [0,1]){
    c.save();if(side){c.translate(W,0);c.scale(-1,1)}
    for(let i=0;i<3;i++){
      const x=345+i*19,y=63+i*17
      c.beginPath();c.moveTo(437,103+i*6);c.bezierCurveTo(399,78+i*9,391,y,x,y)
      c.bezierCurveTo(377,y+23,406,92+i*11,437,103+i*6)
      path(i===0?ivory:i===1?brass:sky);c.closePath()
    }
    c.restore()
  }
  glint(448,75,29,.61)
  for(const x of [27,W-27])for(const y of [223,389,552]){
    coin(x,y,9,'#422d27',brass,2);coin(x,y,5,edge)
  }
}
const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,!?“”‘’()…•·↳←→↑—+%/-:✦×'
export const fonts=['600 44px system-ui, sans-serif','44px Georgia, serif','italic 44px Georgia, serif']
export function atlas(doc){
  const image=doc.createElement('canvas'),lettersOnly=doc.createElement('canvas')
  image.width=W;image.height=H
  enamel(image.getContext('2d'))
  lettersOnly.width=sheet;lettersOnly.height=1024
  const marks=[],c=lettersOnly.getContext('2d')
  let x=4,y=4
  c.fillStyle='#fff';c.textBaseline='alphabetic'
  for(const font of fonts){
    c.font=font
    const glyphs=new Map()
    for(const ch of letters){
      const m=c.measureText(ch),w=Number.isFinite(m.width)?m.width:24,l=Math.ceil(w)+18
      if(x+l>=sheet){y+=72;x=4}
      if(y+68>lettersOnly.height)throw Error('The letters have run off the copper')
      c.fillText(ch,x+8,y+50)
      // Keep two marks of breathing room for linear filtering. Some cards and
      // the practice page can measure only the advance, so keep their whole cell.
      const pad=n=>Number.isFinite(n)?Math.ceil(n)+2:Infinity
      const left=Math.min(8,pad(m.actualBoundingBoxLeft)),right=Math.min(l-8,pad(m.actualBoundingBoxRight))
      const up=Math.min(50,pad(m.actualBoundingBoxAscent)),down=Math.min(16,pad(m.actualBoundingBoxDescent))
      const uv=[(x+8-left)/sheet,(y+50-up)/lettersOnly.height,(left+right)/sheet,(up+down)/lettersOnly.height]
      glyphs.set(ch,{w,left,up,width:left+right,height:up+down,uv})
      x+=l+4
    }
    marks.push(glyphs)
  }
  return {image,letters:lettersOnly,marks}
}
