// alive@1: the glue. One desk for one match hears what happened and offers one line. As films do it: the line stands in one place, low and in the
// middle, with the speaker's name in front, from its first picture to its last, whatever the camera does. It reads the match and writes nothing back.
import {begin,note,pick,remember,lasts,SHOW,SILENCE} from './law.mjs'
import {LINES} from './voices.mjs'
import {hits} from '../feat-line/place.mjs'
import {GAP} from '../feat-line/law.mjs'
import {STORY_GAP} from '../stories/law.mjs'
import {sceneAt} from '../moving/exchange-scene.mjs'
import {label,legend} from '../books/company.mjs'
import {cellAt} from '../camera.mjs'
export {remember}

const {hypot,min,max,round}=Math
const STALE=.25   // s of match time a glass is still the glass, as in the feat line
const FADE=.15    // s in which a line comes, and in which it goes
const FACEWAIT=1  // s a line waits while a face is where it would stand
const EDGE=8      // px kept free at the edge
export const SIZES=Object.freeze({phone:Object.freeze([22,22]),page:Object.freeze([28,28]),air:Object.freeze([36,36])})
export const ink=`
#feat-line.voice b,#feat-line.voice i{font:760 28px/1.08 ui-rounded,system-ui,sans-serif;letter-spacing:0;color:#fff2cb;margin:0}
#feat-line.voice b::before{content:attr(data-who);font-size:.62em;color:var(--who,#b1ffe9);margin-right:.45em}
@media(max-width:600px),(max-height:510px){#feat-line.voice b,#feat-line.voice i{font-size:22px}}
`
const fin=v=>typeof v==='number'&&Number.isFinite(v)
const pixels=(q,w,h)=>q&&q.w>.45&&fin(q.x)&&fin(q.y)?[(q.x+1)*w/2,(1-q.y)*h/2]:null

// Where the lens stands, read back from how it draws: three small steps from a place give the three planes that meet in the eye. null: cannot be told.
export function eyeOf(project,p,d=8){
  const q=x=>{const r=project(x);return [r.x*r.w,r.y*r.w,r.w]},o=q(p)
  const m=[0,1,2].map(k=>{const x=[...p];x[k]+=d;const r=q(x);return r.map((v,j)=>(v-o[j])/d)}),[a,b,c]=m
  const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2]
  const det=dot(a,cross(b,c));if(!fin(det)||Math.abs(det)<1e-9)return null
  const n=o.map(v=>-v),e=[dot(n,cross(b,c))/det,dot(a,cross(n,c))/det,dot(a,cross(b,n))/det]
  return e.every(fin)?p.map((v,k)=>v+e[k]):null
}
// Is there stone between the two? The first and the last metre and a half do not count.
export function open(solid,eye,at){
  const d=hypot(at[0]-eye[0],at[1]-eye[1],at[2]-eye[2])
  for(let k=1.5;k<d-1.5;k+=.75)if(solid(eye[0]+(at[0]-eye[0])*k/d,eye[1]+(at[1]-eye[1])*k/d,eye[2]+(at[2]-eye[2])*k/d))return false
  return true
}
// The one place of a spoken line: in the middle and low, over whatever lies along the foot of the picture and beside the card at the lower left.
export function spot({w,h,box,blocks=[]}){
  const gap=max(6,8*w/1280),wide=min(box.w,w-2*EDGE)
  const beside=blocks.filter(b=>b.bottom>h/2&&b.left<w/4&&b.right<w/2).map(b=>b.right+gap)
  const left=max(EDGE,min(max(w/2-wide/2,...beside),w-EDGE-wide))
  let top=h*.86-box.h
  for(let n=0;n<8;n++){
    const r={left,top,right:left+wide,bottom:top+box.h},met=blocks.filter(b=>hits(r,null,b))
    if(!met.length)break
    top=min(...met.map(b=>b.top))-gap-box.h
  }
  return {left,top:max(EDGE,top),box:{w:wide,h:box.h}}
}
export const boxOf=(c,size)=>({w:max(c.name.length*size*.37+size*.3+c.big.length*size*.6,c.small.length*size*.6)+4,h:size*2.13+4})

export function makeVoice({memory=remember(),table=LINES,doc=globalThis.document,stage=null}={}){
  let desk=begin(),g=null,t=NaN,read=0,played=new Set(),aria=null,told,fault=null
  const cams=new Map()   // one for each glass: the page, each picture of the stream
  const lens=id=>{let c=cams.get(id);if(!c)cams.set(id,c={id,at:-Infinity,glass:null,quiet:false,from:-Infinity,on:null,since:-Infinity,spot:null});return c}
  // The feat line tells what it has just looked through, and whether something else has that glass now.
  function glass(id,q){const c=lens(id);c.glass=q;c.at=q.t}
  function quiet(id,on,now){const c=lens(id);if(on&&!c.quiet)c.from=now;c.quiet=!!on}
  // In the picture: on it, and no stone between. That is all the picture is asked, and only before the line starts.
  function sight(c,i){
    const {project,at,w,h}=c.glass??{};if(typeof project!=='function'||typeof at!=='function')return false
    const p=at(i);if(!Array.isArray(p))return false
    const a=pixels(project(p),w,h)
    if(!a||a[0]<0||a[0]>w||a[1]<0||a[1]>h)return false
    const eye=g.s.grid?.get?eyeOf(project,p):null
    return !eye||open(cellAt(g.s.grid),eye,p)
  }
  // Seats a person has held in this round. They stay silent until its end.
  function hands(m){
    const tape=Array.isArray(m.tape)?m.tape:[];if(tape.length<read)read=0
    for(;read<tape.length;read++){const i=tape[read]?.[1];if(i>=0)played.add(i)}
    if(m.seat>=0)played.add(m.seat)
  }
  const there=i=>{const f=g.s.f[i];return !!f&&!f.out&&!(f.within>=0)&&!f.heldBy?.length}
  const can=(i,l)=>{const p=g.people?.[i];return i!==15&&there(i)&&!(g.s.f[i].down>0)&&!played.has(i)&&!p?.own&&label(p)===l.name}
  // The last blow may fall at any moment: two crews, and one of them is down to one.
  function last(s){const n=new Map();for(const f of s.f)if(!f.out)n.set(f.side,(n.get(f.side)??0)+1);return n.size<2||n.size===2&&min(...n.values())===1}
  const staged=m=>{for(let i=0;i<30;i++)if(sceneAt(m,i))return true;return false}
  // Once a step, after the feat line has heard it. other: glass -> {card, last} of the feat line there.
  function hear(m,other=()=>null){
    try{
      const s=m?.s;if(m?.many!==30||!s||!Array.isArray(s.f)||!fin(s.time))return
      const was=t;g=m;t=s.time
      if(t>was&&t-was<1)memory.clock+=t-was
      hands(m)
      if(!m.result)desk=note(desk,t,s.events,table)
      if(!desk.heard.length&&!desk.card)return
      const free=[...cams.values()].filter(c=>{const o=other(c.id);return t-c.at<=STALE&&t>=c.at-1e-6&&!c.quiet&&t-c.from>=STORY_GAP&&!o?.card&&!(t-(o?.last??-Infinity)<GAP)})
      const air=[...cams.values()].some(c=>c.id!=='page'&&t-c.at<=STALE)
      let takes=[]
      // With the stream on, its pictures are the ones people see. The page alone is nobody's glass then.
      const seen=i=>{const l=free.filter(c=>sight(c,i));if(!l.length||air&&l.every(c=>c.id==='page'))return false;takes=l;return true}
      const before=desk.card
      desk=pick(desk,{t,shut:!!(m.result||m.flight||m.bell||staged(m)),hold:last(s),can,gone:i=>!there(i),seen,memory},table)
      const c=desk.card
      if(c&&c.key!==before?.key){
        memory.lines[c.id]=memory.seats[c.by]=memory.clock
        for(const k of takes)Object.assign(k,{on:c.key,since:t,spot:null})
      }
    }catch(e){fault??=e} // the match goes on without a voice; whoever looks here finds out why
  }
  const card=(id,now)=>{const c=desk.card,k=cams.get(id);return c&&k?.on===c.key&&now>=c.t&&now<c.until&&!g?.result&&!g?.flight?c:null}
  // The feat line keeps still on this glass while a voice stands and as long after it as after one of its own.
  const busy=(id,now)=>{const k=cams.get(id);return !!k&&now>=k.since&&now-k.since<SHOW+SILENCE}
  // And the radio story, for as long as it rests after one of its own.
  const speaks=(id,now=t)=>{const k=cams.get(id);return !!k&&now>=k.since&&now-k.since<STORY_GAP}
  // The place is chosen once, at the line's first picture, and kept to its last. No body and no camera moves it or takes it away. Only a face is
  // kept free, and only before the line starts: it waits, and after FACEWAIT it is not said on this glass.
  function stand(id,c,{w,h,blocks=[],faces=[],size,now}){
    const k=cams.get(id);if(!k||!(w>0&&h>0))return null
    const px=size??SIZES.air[0]*w/1280
    if(k.spot?.key!==c.key){
      const s=spot({w,h,box:boxOf(c,px),blocks}),r={left:s.left,top:s.top,right:s.left+s.box.w,bottom:s.top+s.box.h}
      if((typeof faces==='function'?faces():faces).some(f=>hits(r,f))){if(now-c.t>FACEWAIT)k.on=null;return null}
      const from=now-c.t<.1?c.t:now
      k.spot={key:c.key,from,to:from===c.t?c.until:from+lasts(c.say),...s}
      // A line that started late still stands its whole length.
      if(desk.card?.key===c.key&&k.spot.to>desk.card.until)desk=Object.freeze({...desk,card:Object.freeze({...desk.card,until:k.spot.to})})
    }
    const {left,top,box,from,to}=k.spot
    const alpha=max(0,min(1,(now-from)/FADE,(min(to,c.until)-now)/FADE))
    if(!(alpha>0))return null
    return {left,top,box,size:px,side:'middle',alpha,tint:legend(g?.people?.[c.by])?.tint??'#b1ffe9'}
  }
  // On the stream: the name small in front of the first row, then the words, each with a dark edge.
  function write(pen,c,p){
    const px=p.size,less=round(px*.62),gap=px*.3,mid=p.left+p.box.w/2
    const font=n=>'780 '+n+'px system-ui, sans-serif',wide=(s,n)=>{pen.font=font(n);return min(pen.measureText(s).width,p.box.w)}
    const word=(s,n,colour,x,y,most)=>{
      pen.font=font(n)
      if(pen.strokeText){pen.strokeStyle='rgba(0,18,28,.92)';pen.lineWidth=5;pen.strokeText(s,x,y,most)}
      pen.fillStyle=colour;pen.fillText(s,x,y,most)
    }
    pen.save?.()
    try{
      pen.globalAlpha=p.alpha;pen.textAlign='left';pen.textBaseline='top';pen.lineJoin='round'
      const a=wide(c.name,less),b=wide(c.big,px),d=wide(c.small,px),x=mid-(a+gap+b)/2
      word(c.name,less,p.tint,x,p.top+(px-less)*.75,a)
      word(c.big,px,'#fff2cb',x+a+gap,p.top,b)
      word(c.small,px,'#fff2cb',mid-d/2,p.top+px*1.05+2,d)
    }finally{pen.restore?.()}
  }
  // The same words for whoever has the screen read to them, one at a time, with the name, because they cannot see beside whom it stands.
  // The element is there from the first picture on: a reader only hears what changes in one that it knows.
  function tell(c){
    const key=c?.key??null;if(!doc||key===told)return
    if(!aria){
      aria=doc.createElement('div');aria.id='voice-said';aria.setAttribute?.('role','status');aria.setAttribute?.('aria-live','polite')
      Object.assign(aria.style,{position:'absolute',width:'1px',height:'1px',overflow:'hidden',clipPath:'inset(50%)',whiteSpace:'nowrap'})
      ;(stage??doc.getElementById?.('stage'))?.append(aria)}
    told=key;aria.textContent=c?c.name+': '+c.say:''
  }
  return {hear,glass,quiet,card,busy,speaks,stand,write,tell,ink,sizes:SIZES,
    leave(){aria?.remove?.();aria=null;told=undefined;cams.clear()},
    get desk(){return desk},get memory(){return memory},get played(){return played},get fault(){return fault}}
}
