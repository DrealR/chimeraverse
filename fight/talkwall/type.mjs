// All sizes in the drawing are in the same units as the enamel. Set type
// once when the words change, including a balanced break for the longer lines.
import {rowAt,WALLS} from './walls.mjs'
import {W,H} from './enamel.mjs'

export const COLS=4,ROWS=3
export const slot=t=>t.slot??t.id%(COLS*ROWS)
const WALLNAME=i=>WALLS[i]?.name??'Spark City'
const centre=(n,i)=>rowAt(n,i)*H
const cream=[1,.94,.76,1],mint=[.29,.82,.69,1],gold=[1,.61,.23,1],white=[1,1,1,1]
const {min,max,abs,floor}=Math
const span=(font,text,spacing=0)=>{
  let width=0
  for(const ch of text)width+=(font.get(ch)??font.get('?')).w+spacing
  return width
}
export function split(font,text,wide,size){
  const total=span(font,text)
  if(total*size<=wide*44)return [text]
  let best=Infinity,cut=0,width=0
  for(let i=0;i<text.length;i++){
    const g=font.get(text[i])??font.get('?')
    if(text[i]===' '){
      const gap=abs(total-g.w-2*width)
      if(gap<best){cut=i;best=gap}
    }
    width+=g.w
  }
  return cut?[text.slice(0,cut),text.slice(cut+1)]:[text]
}

export function compose({marks},wall,list,options={}){
  const data=[]
  let born=-1e7,gone=1e8,group=0,stretch=1,lineNo=0
  const rect=(x,y,w,h,uv,color,art=0)=>data.push(x/W,y/H,w/W,h/H,...uv,...color,born,gone,group,art)
  const text=(line,x,y,size,ink,font=0,wide=740,left=false,spacing=0)=>{
    const f=marks[font],width=span(f,line,spacing),k=min(size/44,wide/width)
    let u=x-(left?0:width*k*.5)
    if(options.impression){
      data.push({line,x:u,y,k,ink,font,stretch,born,lineNo})
      return
    }
    for(const ch of line){
      const g=f.get(ch)??f.get('?')
      if(ch!==' ')rect(u-k*g.left,y-g.up*k/stretch,g.width*k,g.height*k/stretch,g.uv,ink)
      u+=(g.w+spacing)*k
    }
  }
  function say(line,x,y,size,wide,reply=false){
    const f=marks[1],parts=split(f,line,wide,size)
    const s=min(size,wide*44/max(...parts.map(t=>span(f,t))),reply&&parts.length>1?27*stretch:99)
    if(reply&&parts.length>1)y+=5
    let v=y-(parts.length-1)*s*.53/stretch
    for(const row of parts){text(row,x,v,s,cream,1,wide,true);v+=s*1.06/stretch}
  }
  function print(t,x,y,width){
    if(!t.print)return
    if(options.impression){
      data.push({print:t.print,x,y,width,height:width*2/(3*stretch),born,lineNo})
      return
    }
    const j=slot(t)
    rect(x,y,width,width*2/(3*stretch),[j%COLS/COLS,floor(j/COLS)/ROWS,1/COLS,1/ROWS],white,1)
  }

  function edition(list){
  group=3
  text('Spark City',448,157,53,cream,1)
  const live=!!list.length,hint=wall.high?'Hover to read':'LOOK AT A LINE'
  text(wall.name.toUpperCase()+(live?'   ·   '+hint:''),448,194,live?25:22,gold,0,624,false,live?1:6)
  if(!list.length){
    text('The wall is quiet.',448,366,51,mint,2)
    text('Jump where someone can see.',448,437,38,cream,1)
  }
  for(const [i,t] of list.entries()){
    const l=t.lines[0],alone=list.length===1,y=centre(list.length,i)
    const width=alone?287:190,x=78+width,wide=823-x
    born=t.born;gone=t.gone;group=i+1
    print(t,60,y-width/3,width)
    group=4+i;text('✦',x-17,y-(alone?43:35),39,gold);group=i+1
    const size=alone?38:33,base=y-(alone?36:26)
    text(l.name,x,base,size,mint,0,wide,true)
    say(l.text,x,y+(alone?33:31),alone?46:39,wide)
    // Keep the source on the very line it travelled with. A face that
    // already has the story must still wait for its own light to arrive.
    const here=WALLS.indexOf(wall),arrived=t.spark?.arrival[here]
    if(arrived!=null||wall.high){
      born=arrived??t.born
      const start=x+span(marks[0],l.name)*size/44+24
      const from=t.spark?.wall===here?'Sent by spark':'From '+WALLNAME(t.spark?.wall??t.wall)
      text((t.spark?'✦  ':'·  ')+from,start,base,alone?29:27,t.spark?gold:mint,0,823-start,true)
    }
  }
  group=3;born=-1e7;gone=1e8
  text('✦',448,684,41,gold)
  }
  if(!options.impression)edition(list)

  const {detail:t,button='V',why}=options
  if(t){
    stretch=options.stretch??1
    group=6;born=t.born;gone=t.gone
    const large=stretch>1,root=t.lines[0],more=t.lines.length-1
    const width=large?232:238,x=76+width
    text(WALLNAME(t.wall),448,158,large?49:43,cream,2)
    print(t,61,243-width/3/stretch,width)
    text(root.name+'  ·  saw it',x,201,large?35:29,mint,0,499,true)
    say(root.text,x,large?263:264,large?45:40,820-x)
    lineNo=4
    if(!more)text(t.ended?'That’s where it ends.':'Just one voice so far.',448,459,large?45:37,mint,2)
    for(let j=1;j<=more;j++){
      const l=t.lines[j],y=350+(j-1)*91
      lineNo=j;born=l.tick
      const name=l.name+' to '+l.to+'   ·   '+(l.saw?'saw it':'heard it')
      text(name,86,y,large?33:24,l.role==='stand'||l.role==='peace'?gold:mint,0,720,true)
      say(l.text,86,y+40,large?41:33,724,true)
    }
    if(t.ended&&more&&more<3){
      lineNo=4;born=t.ended
      text('✦   That’s where it ends.   ✦',448,more===1?510:566,large?34:27,mint,2)
    }
    born=t.born
    const prompt={
      sent:'Your spark crossed the city.',carried:'A spark carried this story.',empty:'Not enough light for a spark.',
      quiet:t.ended?'Let this one rest.':'Give them a moment.',
      friend:'Your friend has first call on Give.',
      busy:'The line stays here.',late:'The last light is fading.'
    }[why]
    group=7;lineNo=5
    const moving=why==='travelling'
    if(!moving)text(prompt??(button==='Give'?'Hold here to send a spark':'Hold '+button+' to send a spark'),448,632,large?39:31,gold,0,625)
    text(why&&!moving?'Turn away to close':'Across Spark City  ·  20 kJ',448,671,large?34:26,cream,1,515)
  }
  if(options.impression)return data
  // A pair of lights travels along the two copper edges. There is a
  // single such journey for an offer, at its actual arrival on each wall.
  group=9;born=-1e7;gone=1e8;stretch=1
  text('✦',127,628,44,gold)
  group=10;text('✦',769,628,44,gold)
  return new Float32Array(data)
}
