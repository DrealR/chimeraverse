// A witness has to see both the deed and anyone the sentence would name.
// A reply may come from one earshot away. Nothing overheard can be relayed.
import {AIR} from '../people/law.mjs'
import {RATE} from '../past.mjs'
import {WALLS,intact} from './walls.mjs'
import {script} from './lines.mjs'
import {point,square,saw} from './sight.mjs'

const EAR=18
const same=(a,b)=>a.id===b.id&&a.name===b.name
export const willing=w=>w&&w.id!=null&&script[w.name]&&point(w.eye)&&!w.out&&!w.inside&&!w.human&&
  !w.asleep&&w.awake!==false&&w.willing!==false
const party=(w,event)=>w.fighter!=null&&w.fighter===event.by||w.name===event.who||w.name===event.other||
  event.subjects?.some(a=>a.id===w.id||a.name===w.name)
export function eyesFor({grid,voices},event){
  const list=[]
  for(const w of voices){
    if(!willing(w)||party(w,event)||!saw(grid,w,event.at,event.reach)||
      event.subjects?.some(q=>!saw(grid,w,q.x,event.reach)))continue
    list.push({id:w.id,name:w.name,eye:[...w.eye]})
  }
  return list
}

// A heard line is not a licence to tell it again. Only the first-hand lines
// leave the speaker’s lips. Light on the glass cannot teach a passer-by the story.
export const inEarshot=(grid,speaker,listener)=>willing(listener)&&saw(grid,listener,speaker.eye,EAR)
export function speak(t,l,w,{voices,grid,tick,time}){
  if(!l.saw)return []
  const calls=[]
  for(const v of voices){
    if(!v||same(w,v)||party(v,t.story)||!inEarshot(grid,w,v))continue
    const delay=Math.sqrt(square(w.eye,v.eye))/AIR
    calls.push({id:v.id,name:v.name,source:w.id,from:w.name,at:[...w.eye],line:l.id,
      spoke:tick,due:tick+Math.max(1,Math.ceil(delay*RATE)),when:time+delay})
  }
  return calls
}
export const attending=(c,tick,time)=>c.due<=tick&&c.when<=time+1e-8
export function listen(t,ctx){
  if(!t.calls.length)return t
  const {tick,time,voices,grid}=ctx
  let heard=null,calls=null
  for(const c of t.calls){
    if(!attending(c,tick,time))continue
    calls??=t.calls.filter(a=>!attending(a,tick,time))
    const w=voices.find(v=>same(v,c))
    if(!willing(w)||!saw(grid,w,c.at,EAR))continue
    heard??=[...t.heard]
    heard.push({id:w.id,name:w.name,source:c.source,from:c.from,spoke:c.spoke,heard:tick,line:c.line})
  }
  return calls?{...t,calls,heard:heard??t.heard}:t
}

// Once they know the story, let them answer either a voice they heard or
// words visible on a face they can actually read. The proof stays on the line.
export function proof(t,w,parent,grid,onWall){
  const eye=t.eyes.find(v=>same(v,w))
  const ear=t.heard.find(v=>same(v,w)&&v.line===parent.id)
  if(!eye&&!ear)return null
  if(!ear){
    if(!onWall)return null
    const wall=WALLS[t.wall],dx=w.eye[0]-wall.at[0],dz=w.eye[2]-wall.at[2]
    if(wall.face[0]*dx+wall.face[1]*dz<1||!intact(grid,wall)||!saw(grid,w,wall.at,52)||!saw(grid,w,onWall,52))return null
  }
  return eye?{saw:true,source:w.id}:{saw:false,source:ear.source,from:ear.from,spoke:ear.spoke,heard:ear.heard}
}
