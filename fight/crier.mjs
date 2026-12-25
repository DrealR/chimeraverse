// What the voice above the fight gets to hear of, and how much each blow took off. The voice itself and the sums are caller.mjs.
//
// Law: only what really happened gets a line, and the line is over before the next one. A blow is counted once, as the share of
//      the bar over the name it took: the number on a body and the bar say the same thing.
// Rule: other big words on the glass come first. While they stand, the voice says nothing, and what it missed is not said later.
// Mass: the hood and its two eyes (wizard.mjs), which glow while a line is said. It is nobody. It never says who anybody is.
import {LINES,hear,quiet,still,watch,tally} from './caller.mjs'
import {wizard as hood} from './wizard.mjs'
const {max,min,hypot,exp,round}=Math,clamp=(v,a=0,b=1)=>max(a,min(b,v)),good=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),apart=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export const LOW=.2,WORN=.34,HOLDS=.95,MOST=6 // share of the bar that is one more blow, share of the armour a round ends at, s a number stays, and how many at once
const CHASED=1.4,CLOSE=5,LEANS=.42,HEAT=.55,WALL=140,WAITS=.4,MAD=.12 // s after backing off, m a miss may be off by, where a seam leans, how hot, m/s through a wall, s a slow burn may go unsaid, and what a comeback takes
// How much of the bar over the name is left.
export const left=(f,full)=>{const c=f?.armour?.cells;if(!c||!(full>0))return 1;let n=0;for(let i=0;i<c.length;i++)if(c[i]>0)n++;return clamp((n/full-WORN)/(1-WORN))}
// How long a line takes to say, and how far the mouth is open while it is said: up quickly, down slowly, never a flicker.
export const long=say=>.6+String(say).split(/\s+/).length*.2
const LONG=Object.fromEntries(LINES.map(l=>[l.id,long(l.say)]))
export const glow=(q,t)=>{if(!q)return 0;const u=t-q.at,s=q.secs;return u<0||u>s+.5?0:u<.12?u/.12:u<s?1-.35*(u-.12)/s:max(0,.65*(1-(u-s)/.5))}
// One event of the fight, as something he has a line for. Nothing else is worth his breath.
export function worth(e,s){const who=e?.by??-1,to=s?.f?.[e?.to],by=s?.f?.[who]
  switch(e?.type){
    case'ready':return 'start';case'win':return 'end';case'seam-open':return 'clash';case'grab':return to&&by&&to.side!==by.side?'grab':null;case'throw':return 'throw';case'dive':return 'dive';case'tag':return 'tag'
    case'fling':return e.kind?'throw':null;case'join':case'friend':return 'friend';case'two':return 'two';case'tear':case'sunder':return 'open';case'saber-out':return e.why==='let'?null:'lost';case'saber-back':return 'caught'
    case'slam':case'crash':return e.speed>=WALL?'wall':null
    case'miss':{const o=s?.f?.find(f=>by&&f.side!==by.side&&!f.out);return o&&by&&apart(o.x,by.x)<=CLOSE?'close':null}
    default:return null}
}
// share: how much of somebody's bar is left. low: how little of it is one more blow.
export function makeCrier({full=1,share=f=>left(f,full),low:last=LOW,tell=null}={}){
  let voice=quiet(),eyes=still(),line=null,marks=[],now=0,bars=[],owed=[],heard=[],chased=[-9,-9],leant=false,hot=[],low=new Set,both=''
  const say=(id,who=-1)=>{heard=[...heard,{id,who,at:now}].slice(-24)}
  return {
    get line(){return line&&now<line.at+line.secs+.5?line:null},get marks(){return marks},get now(){return now},glow:()=>glow(line,now),
    clear(){line=null;marks=[];heard=[];bars=[];owed=[];low=new Set;voice=quiet();eyes=still();leant=false;hot=[]},
    hear(events,s){for(const e of events??[]){if(!e)continue
      if(e.type==='rush'&&chased.some((t,i)=>i!==e.by&&now-t<CHASED)){say('chase',e.by);chased=[-9,-9]}
      if(e.type==='ready'){low=new Set;bars=[]}
      const id=worth(e,s);if(id)say(id,e.by??-1)}},
    // Once a picture. pair: the two he watches. seam: the light two beams hold between them. heat(i): how hot somebody comes in. busy: other big words are up.
    step(dt,s,{pair=[0,1],seam=null,heat=()=>0,busy=false}={}){
      dt=Number.isFinite(dt)?clamp(dt,0,.25):0;now+=dt;if(!s?.f)return null
      s.f.forEach((f,i)=>{const v=share(f,i),was=bars[i];bars[i]=v;if(was===undefined||!f||f.out)return
        const took=max(0,was-v);if(v>was+.02)owed[i]=null
        if(took>0)owed[i]={took:(owed[i]?.took??0)+took,at:now};else if(owed[i]&&now-owed[i].at>WAITS)owed[i]=null
        if(owed[i]?.took>=.01&&good(f.x)){marks=tally(marks,{who:i,lost:owed[i].took,whole:1,t:now,at:[...f.x]}).slice(-MOST);const foe=[...low].find(k=>k!==i&&s.f[k]&&s.f[k].side!==f.side);if(foe!==undefined&&owed[i].took>=MAD&&!low.has(i))say('turn',foe);owed[i]=null}
        if(s.phase==='fight'&&v>0&&v<=last&&!low.has(i)){low=new Set([...low,i]);say('low',i)}
      });marks=marks.filter(m=>now-m.t<HOLDS)
      const two=pair.map(i=>s.f[i]);if(both!==pair.join()){both=pair.join();eyes=still();hot=[]}if(s.phase==='fight'&&two.every(f=>f&&!f.out&&good(f.x)&&good(f.v))){
        const r=watch(eyes,two.map(f=>({x:f.x,v:f.v,charge:(f.charge||0)/4e7,gather:!!(f.gather??f.gathers),thrown:!!(f.thrown||f.down>0||s.f.some(o=>o?.hold?.to===f.i))})),dt);eyes=r.m;for(const e of r.seen){if(e.id==='back')chased[e.who]=now;say(e.id,pair[e.who])}
        pair.forEach((i,k)=>{const h=heat(i)>=HEAT;if(h&&!hot[k])say('hot',i);hot[k]=heat(i)>.2&&(h||hot[k])})}
      const ends=seam?.lines?.map(l=>s.f[l?.id]?.x).filter(good);if(good(seam?.at)&&ends?.length>1){const a=apart(seam.at,ends[0]),b=apart(seam.at,ends[1]),lean=Math.abs(a-b)/(a+b||1);if(lean>LEANS&&!leant)say('lean');leant=lean>LEANS*.6&&(leant||lean>LEANS)}else leant=false
      if(tell){const q=tell(heard.filter(h=>h.id==='hot'||h.id==='lean'),busy);heard=[];if(!q)return null;line={...q,at:now,secs:max(long(q.say),q.secs)};return line}
      const seen=busy?[]:heard;heard=[];if(!seen.length)return null
      const h=hear(voice,seen,now,id=>LONG[id]??1.2);voice=h.s;if(!h.say)return null
      line={id:h.say.id,say:h.say.say,who:h.say.who,at:now,secs:long(h.say.say)};return line
    },
  }
}
// A number at its body, in pixels: it stands, climbs a little and is gone. Bigger blows, bigger number, within reason.
export function placed(m,now,see,at=m.at){const u=clamp((now-m.t)/HOLDS),p=good(at)?see([at[0],at[1]+1.9+u*1.1,at[2]]):null;if(!p||![p.x,p.y].every(Number.isFinite))return null;return {x:p.x,y:p.y-14*u,text:String(m.shows),px:round(clamp(11+6*m.size,14,27)),show:u<.08?u/.08:1-Math.pow(max(0,(u-.55)/.45),2)}}

// The two of them on the page: one line of words with the hood beside it, and a few numbers that are used again and again.
export function makeBoard({line:box,hurts},doc=globalThis.document){
  const make=(tag,into)=>{const e=doc.createElement(tag);into.append(e);return e},face=make('i',box),words=make('b',box),pool=Array.from({length:MOST},()=>make('b',hurts));face.innerHTML=hood();let said=null,lit=-1;for(const e of pool)e.style.opacity=0;box.style.opacity=0
  return {draw(crier,see,at=()=>null){
    const q=crier?.line,g=q?round(crier.glow()*20)/20:0;if(q&&q!==said)words.textContent=q.say;said=q??null;if(g!==lit){lit=g;face.style.setProperty('--glow',g.toFixed(2));box.style.opacity=min(1,g*1.8).toFixed(2)}
    pool.forEach((e,k)=>{const m=crier?.marks[k],p=m&&placed(m,crier.now,see,at(m.who)??m.at);if(!p){if(e.style.opacity!=='0')e.style.opacity='0';return}if(e.textContent!==p.text)e.textContent=p.text;e.style.fontSize=p.px+'px';e.style.opacity=p.show.toFixed(2);e.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`})
  }}
}
