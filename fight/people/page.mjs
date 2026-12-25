// Between the law of the street and the page: whom to draw, whose words stand on the glass, and which voices are heard. It changes nothing in the fight and nothing in the law.
import {makeFolk,EVERY,COUNT,MOODS} from './law.mjs'
import {LINES,words} from './lines.mjs'
import {pose,ease,wears,REST,WIDE} from './pose.mjs'
import {show,hide,MOST} from './body.mjs'
import {makeChoir} from './choir.mjs'
import {lively} from './on.mjs'
import {glowing} from './glow.mjs'
import {readWork} from './jobs.mjs'
import {bench} from './bench.mjs'
import {signOf,placed,beside as stepAside,said as pageSays,WORDS,clear} from './sign.mjs'
const {hypot,min,max,floor,exp,atan2,sin,cos,PI,abs,round}=Math
export const SEEN=190,NEAR=34,FURTHER=80,SAID=2.4,TOLD=4.8 // m that somebody is drawn at all, with every piece, with fewer; and how long words stand, s: said to anybody, said to you
const hash=(i,k)=>{let h=Math.imul(i|0,374761393)+Math.imul(k|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296},soft=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
const CSS=`.said{position:absolute;left:0;top:0;z-index:2;pointer-events:none;white-space:nowrap;font:400 17px/1.15 var(--place,Georgia,serif);letter-spacing:.01em;color:#fff6e6;text-shadow:0 1px 3px #000e,0 0 14px #000b;opacity:0;will-change:transform,opacity}.said i{font-style:normal;display:block;font-size:.72em;opacity:.78;letter-spacing:.05em}.said i:empty{display:none}.there{position:absolute;left:0;top:0;z-index:2;pointer-events:none;white-space:nowrap;font:400 14px/1 var(--place,Georgia,serif);color:#ffe9bf;text-shadow:0 1px 3px #000e,0 0 12px #000b;opacity:0;will-change:transform,opacity}.by{position:absolute;left:0;top:0;z-index:2;pointer-events:none;white-space:nowrap;font:400 17px/1.2 var(--place,Georgia,serif);color:#fff6e6;text-align:center;text-shadow:0 1px 3px #000e,0 0 12px #000b;opacity:0;will-change:transform,opacity}.by i{margin-right:.45em;font:700 17px/1.2 system-ui,sans-serif;color:#ffd98a}.picks{position:absolute;left:0;top:0;z-index:3;display:none;gap:3px;justify-items:start;pointer-events:none;opacity:0;will-change:transform,opacity}.picks button{display:flex;align-items:center;gap:9px;margin:0;padding:3px 8px;min-height:0;border:0;border-radius:8px;background:none;color:#fff6e6;font:400 20px/1.2 var(--place,Georgia,serif);white-space:nowrap;text-align:left;text-shadow:0 1px 3px #000e,0 0 14px #000c;cursor:pointer;pointer-events:auto;touch-action:manipulation}.picks button i{min-width:19px;text-align:center;font:600 16px/1 system-ui,sans-serif;color:#ffd98a}.picks button:hover,.picks button:focus-visible{color:#ffd98a;outline:none}.picks button[hidden]{display:none}@media(pointer:coarse){.by{padding:12px 10px;cursor:pointer;touch-action:manipulation}.picks button{min-height:42px;font-size:17px}.picks i:empty{display:none}}@media(max-width:699px),(max-height:429px){.picks button{font-size:17px}}.there::before{content:'';display:block;width:11px;height:11px;margin:0 auto 5px;border:2px solid #ffd98a;border-radius:50%;box-shadow:0 0 10px #ffb84a99}`

export function makePeople({towns,seeds=[],phone=false,calm=false,ears=null,here=()=>0,doc=globalThis.document}){
  const count=phone?36:COUNT,lives=towns.map((t,i)=>makeFolk({town:t.near,seed:(seeds[i]??i)+77,count})),choir=makeChoir({ears})
  // The street lives in the same step in which the windows are lit, also when the last seconds are lived again.
  towns.forEach((t,i)=>{const was=t.tick.bind(t);t.tick=s=>{const r=was(s);if(on)lives[i].tick(s);return r}})
  const glows=[];let on=true,shown=-1,time=0,turn=0,last=-1,frame=null;const skins=lives.map(l=>l.S.people.map((p,i)=>({q:[...REST],x:p.x,y:p.y,z:p.z,face:p.face,sun:1,mouth:0,up:0,side:0,act:'stand',wx:0,wz:0,style:wears(k=>hash(i*31+k,l.S.people.length+k),p),brow:0,sh:1})))
  // ---- words on the glass
  const glass=[];let css=null
  const layer=n=>{if(glass[n])return glass[n];const stage=doc?.getElementById?.(n?'stage2':'stage');if(!stage)return null;if(!css){css=doc.createElement('style');css.textContent=CSS;doc.head?.append(css)}
    return glass[n]={stage,w:0,h:0,at:-1,words:Array.from({length:4},()=>{const e=doc.createElement('div');e.className='said';const i=doc.createElement('i'),b=doc.createElement('span');e.append(i,b);stage.append(e);return {e,i,b,k:-1,o:0,x:0,y:0,who:-1}}),there:(()=>{const e=doc.createElement('div');e.className='there';stage.append(e);return {e,o:0,x:0,y:0,text:''}})(),by:(()=>{const e=doc.createElement('div'),b=doc.createElement('span'),i=doc.createElement('i');e.className='by';e.append(i,b);stage.append(e);const m={e,b,i,o:0,who:'',text:'',at:null,taken:[],looked:-99,tap:false};e.addEventListener?.('click',()=>{if(m.tap&&m.o>.3)api.calls?.()});return m})(),picks:Array.from({length:2},()=>{const e=doc.createElement('div');e.className='picks';const g={e,by:-1,o:0,x:0,y:0,text:'',rows:Array.from({length:3},(_,k)=>{const b=doc.createElement('button'),i=doc.createElement('i'),t=doc.createElement('span');b.type='button';b.append(i,t);b.addEventListener?.('click',()=>{b.blur?.();if(g.by>=0&&g.o>.3)api.picked?.(g.by,k)});e.append(b);return {b,i,t}})};stage.append(e);return g})}}
  const taps=(m,on)=>{if(m.tap!==on){m.tap=on;m.e.style.pointerEvents=on?'auto':'none'}} // on glass the line is the button itself; with a mouse a click is a blow
  const wipe=g=>{if(g?.by.o){g.by.o=0;g.by.e.style.opacity='0';taps(g.by,false)}for(const p of g?.picks??[])if(p.o){p.o=0;p.by=-1;p.e.style.opacity='0';p.e.style.display='none'}if(g?.there.o){g.there.o=0;g.there.e.style.opacity='0'}if(g)for(const w of g.words)if(w.o){w.o=0;w.k=-1;w.e.style.opacity='0'}}
  const project=(b,p)=>{const m=b.VP,x=p[0]+b.off[0],y=p[1]+b.off[1],z=p[2]+b.off[2],w=m[3]*x+m[7]*y+m[11]*z+m[15];return {x:(m[0]*x+m[4]*y+m[8]*z+m[12])/w,y:(m[1]*x+m[5]*y+m[9]*z+m[13])/w,w}}
  const covered=(a,b,solid)=>{const v=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=hypot(...v);for(let s=3;s<l-1.5;s+=1.6)if(solid([a[0]+v[0]*s/l,a[1]+v[1]*s/l,a[2]+v[2]*s/l]))return true;return false}
  // Whose head it is, and where. Townspeople speak for themselves, the two big ones and the sisters are only shown here (ask.mjs, S.aloud).
  const body=(f,i)=>f.two?f.at[i]:f.at[i===f.me?0:1]
  function mouth(f,k,i){
    if(k==='p'){const p=f.skins[i],q=f.life.S.people[i];return p&&!q.inside?{x:p.x,y:p.y,z:p.z,up:2.75*q.tall,name:q.name}:null}
    const x=k==='f'?body(f,i):f.life.S.sisters[i];return x?{x:x[0],y:x[1]-2,z:x[2],up:k==='f'?5.3:4.6,name:''}:null
  }
  let pics=[]
  // Rule: at most three on one picture (two where the picture is small), never over a fighter, never over each other, never where the page speaks itself.
  function place(b){
    const f=frame;if(!f)return;let n=pics.findIndex(o=>hypot(o[0]-b.off[0],o[1]-b.off[1],o[2]-b.off[2])<1e-5);if(n<0){pics.push([...b.off]);n=pics.length-1}
    const which=f.two?(n===0?1:0):0;if(!f.two&&n>0)return;const g=layer(which);if(!g)return;if(!f.two)wipe(glass[1])
    if(g.at<0||turn-g.at>40){g.w=g.stage.clientWidth;g.h=g.stage.clientHeight;g.at=turn}
    const {S}=f.life,W=g.w,H=g.h,small=W<700||H<430,most=small?2:3,boxes=[]
    for(const x of f.at){const a=project(b,x),t=project(b,[x[0],x[1]+1,x[2]]);if(a.w<.5)continue;const m=abs(t.y-a.y)*H/2,X=(a.x+1)*W/2,Y=(1-a.y)*H/2;boxes.push([X-2.3*m-10,Y-3.4*m-12,X+2.3*m+10,Y+3*m+8])}
    const eye=[-b.off[0],-b.off[1],-b.off[2]];lines(g,b,f,which,W,H,small,boxes);const live=[...S.said,...S.aloud.map(q=>({...q,who:q.k+q.i,of:[q.k,q.i],k:5000+q.n,long:1}))].sort((a,b)=>a.t-b.t).slice(-most);let used=0
    if(live.length&&(turn-(g.read??-99)>3||turn<g.read)){g.read=turn;g.hints=pageSays(doc,g.stage,WORDS)}const hints=live.length?g.hints??[]:[] // what the page itself shows there: nobody speaks over a hint
    for(const w of g.words){w.keep=false;if(w.o>.05&&w.box&&!live.some(q=>q.k===w.k&&q.who===w.who&&q.t===w.t))boxes.push(w.box)}
    for(const q of live){
      const p=q.of?mouth(f,...q.of):f.skins[q.who],who=q.of?{inside:!p,tall:p?p.up/2.75:1,name:q.name}:S.people[q.who],age=S.time+f.part*.1-q.t,lasts=q.lasts?q.lasts-.2:q.long?TOLD:SAID,text=q.text??words(q.k,S.people[q.to]?.name??'',q.n);if(!p||who.inside||age<0||age>lasts)continue
      const head=[p.x,p.y+2.75*who.tall,p.z],d=hypot(head[0]-eye[0],head[1]-eye[1],head[2]-eye[2]);if(d>(q.long?190:95)||d<(q.long?.6:2.2))continue
      const a=project(b,head);if(q.long){if(a.w<.5){a.x=a.x>0?-.9:.9;a.y=.1}a.x=max(-.96,min(.96,a.x));a.y=max(-.5,min(.62,a.y))}else if(a.w<.5||abs(a.x)>.98||abs(a.y)>.98)continue // what is said to you stays on the picture, also when they stand beside it
      let slot=g.words.find(w=>w.k===q.k&&w.who===q.who&&w.t===q.t)??g.words.find(w=>!w.keep&&(w.o<.02||w.k<0));if(!slot)continue
      if(slot.k!==q.k||slot.who!==q.who||slot.t!==q.t){slot.k=q.k;slot.who=q.who;slot.t=q.t;slot.o=0;slot.fresh=true;slot.hid=false;slot.i.textContent=q.long?who.name:'';slot.b.textContent=text}
      if(slot.fresh||!((turn+used)%7))slot.hid=!q.long&&!!f.solid&&covered(eye,[p.x,p.y+1.9*who.tall,p.z],f.solid)
      const size=q.long?small?18:21:(small?14:17)*max(.74,min(1.12,1.2-d/170)),one=text.length*size*.46+8,wide=q.text?min(one,small?270:430,W*.7):one,tall=q.text?size*(1.2*Math.ceil(one/wide*1.08)+1):size*1.3;let x=(a.x+1)*W/2,y=(1-a.y)*H/2-6,ok=!slot.hid
      x=max(wide/2+8,min(W-wide/2-8,x))
      const over=r=>x+wide/2>r[0]&&x-wide/2<r[2]&&y>r[1]&&y-tall<r[3];if(slot.fresh)slot.lift=0;y-=slot.lift
      for(const r of boxes)if(over(r)){if(r[4]){if(slot.fresh){slot.lift+=y-r[1]+2;y=r[1]-2}else ok=false;continue} // a new line stands above one that is there already
        const left=r[0]-wide/2-4,right=r[2]+wide/2+4,go=x<(r[0]+r[2])/2?left:right;if(go>wide/2+6&&go<W-wide/2-6)x=go;else ok=false}
      if(hints.some(over)){const to=clear({x,y,wide,tall},hints,H);if(to===null)ok=false;else y=to}
      if(boxes.some(over))ok=false
      if(y<max(H*.17,q.text?tall+6:0)||y>H*.80)ok=false
      if(q.long&&!ok){y=min(H*.74,max(H*.24,q.text?tall+8:0,y));ok=!boxes.some(r=>r[4]&&over(r))&&!hints.some(over)}
      if(ok)boxes.push(slot.box=[x-wide/2-20,y-tall-14,x+wide/2+20,y+12,1]) // a little room, so that two who run towards each other fade before they touch
      const want=ok?soft(age/.16)*soft((lasts-age)/.5):0;slot.o=ok?min(want,slot.o+.12):max(0,slot.o-.12);if(slot.fresh){slot.x=x;slot.y=y}else{slot.x+=(x-slot.x)*.55;slot.y+=(y-slot.y)*.55}
      slot.fresh=false;slot.keep=true;used++;const st=slot.e.style;st.whiteSpace=q.text?'normal':'nowrap';st.width=q.text?wide.toFixed(0)+'px':'auto';st.textAlign=q.text?'center':'left';st.opacity=slot.o.toFixed(3);st.fontSize=size.toFixed(1)+'px';st.transform=`translate(${slot.x.toFixed(1)}px,${(slot.y-age*3).toFixed(1)}px) translate(-50%,-100%)`
    }
    mark(g,b,f,which,W,H);beside(g,b,f,which,W,H,boxes)
    for(const w of g.words)if(!w.keep&&w.o>0){w.o=max(0,w.o-.12);w.e.style.opacity=w.o.toFixed(3);if(!w.o)w.k=-1}
  }
  // Where somebody waits for you: a small ring, a name and how far it is. At the rim of the picture when they are not on it.
  function mark(g,b,f,which,W,H){
    const {S}=f.life,m=g.there,w=S.wish,p=w&&f.skins[w.j],me=f.at[f.two?which:0],want=w?.phase==='open'&&p&&me?1:0;let far=0
    if(want){const q=project(b,[p.x,p.y+(w.kind==='sea'?3.1:3)*1,p.z]);let x=q.x,y=q.y;if(q.w<.3){x=-x;y=-y;const l=max(abs(x),abs(y),1e-6);x/=l;y=y/l*.5}
      const X=max(54,min(W-54,(x+1)*W/2)),Y=max(H*.16,min(H*.74,(1-y)*H/2));far=hypot(p.x-me[0],p.y-me[1],p.z-me[2]);if(m.o<.03){m.x=X;m.y=Y}else{m.x+=(X-m.x)*.5;m.y+=(Y-m.y)*.5}
      const text=S.people[w.j].name+' · '+round(far)+' m';if(text!==m.text)m.e.textContent=m.text=text}
    m.o+=((want&&far>7?.95:0)-m.o)*.12;if(m.o<.02&&!want){if(m.o){m.o=0;m.e.style.opacity='0'}return}
    m.e.style.opacity=m.o.toFixed(3);m.e.style.transform=`translate(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px) translate(-50%,-100%)`
  }
  // The three lines over the head of whoever you talk to. They stand in the world like everything that is said, and on a controller three buttons are theirs.
  function lines(g,b,f,which,W,H,small,boxes){
    const {S}=f.life,ask=f.life.ask,who=f.two?[which]:[0,1],coarse=f.touch
    g.picks.forEach((m,n)=>{const by=who[n]??-1,c=by>=0?S.chats[by]:null,l=c?ask.picks(by):[],p=l.length?mouth(f,c.k,c.i):null,signs=f.signs?.(by)??['1','2','3']
      if(p){const text=l.join('|')+signs.join();if(m.text!==text||m.by!==by){m.text=text;m.by=by;m.wide=0;m.looked=-99;m.rows.forEach((r,k)=>{r.b.hidden=k>=l.length;r.t.textContent=l[k]??'';r.i.textContent=signs[k]??''})}
        const a=project(b,[p.x,p.y+p.up,p.z]);if(a.w<.5){a.x=a.x>0?-.7:.7;a.y=.1}const row=coarse?45:small?27:30,tall=row*l.length,wide=m.wide||46+max(...l.map(t=>t.length))*(small?8.2:9.6);let x=(max(-.94,min(.94,a.x))+1)*W/2,y=(1-max(-.4,min(.9,a.y)))*H/2-10
        if(turn-(m.looked??-99)>(m.o<1?2:11)||turn<m.looked){m.looked=turn;m.taken=pageSays(doc,g.stage,WORDS);const w=m.o>.03?m.e.offsetWidth:0;if(w>20)m.wide=w} // what the page says there itself: a hint, a button, the line you type in. And how wide the lines really are
        const at=stepAside({x,y,wide:wide+2,tall:tall+6},[...boxes,...m.taken],{W,H,top:H*.13,low:H*.78,was:m.o<.03?null:m.to});m.to=at;({x,y}=at)
        if(m.o<.03){m.x=x;m.y=y;m.e.style.display='grid'}else{m.x+=(x-m.x)*.35;m.y+=(y-m.y)*.35}boxes.push([m.x-wide/2-16,m.y-tall-6,m.x+wide/2+16,m.y+8,1])
        m.e.style.transform=`translate(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px) translate(-50%,-100%)`}
      const to=p?1:0;if(!to&&m.o===0)return;m.o=calm||abs(to-m.o)<.13?to:m.o+(to>m.o?.13:-.13);m.e.style.opacity=m.o.toFixed(3);if(!m.o){m.by=-1;m.text='';m.e.style.display='none'}
    })
  }
  // Where the bodies of those who play stand in the picture: from the hair to the shoes.
  const bodies=(b,f,W,H)=>f.at.flatMap(x=>{const a=project(b,x),t=project(b,[x[0],x[1]+1,x[2]]);if(a.w<.5)return [];const m=abs(t.y-a.y)*H/2,X=(a.x+1)*W/2,Y=(1-a.y)*H/2;return [[X-1.3*m,Y-2.3*m,X+1.3*m,Y+2.1*m]]})
  // Beside somebody you could talk to: one short line, the button you have for it and their name. Only while you walk or stand, nobody is in the middle of something, and no other word stands there (sign.mjs).
  function beside(g,b,f,which,W,H,boxes){
    const {S}=f.life,m=g.by,by=f.two?which:f.me??0,at=body(f,by),press=f.press2?f.press2(by):by===(f.me??0)?f.press:null,me=S.bodies.find(q=>q.i===by),slow=me&&hypot(...me.v)<5.5
    const typing=by===(f.me??0)&&!!doc.body?.classList?.contains?.('talk'),c=press&&at&&slow&&!typing&&S.calm&&!S.chats[by]&&!(S.spar&&S.spar.by===by)&&!(S.lead?.by===by)?f.life.ask.near(by,6.5):null,p_=c?.k==='p'?S.people[c.i]:null,want=c&&!(p_&&S.wish?.phase==='open'&&S.wish.j===c.i)&&!S.said.some(s=>c.k==='p'&&s.who===c.i)&&!(p_&&p_.path.length&&p_.act==='run'),id=want?c.k+c.i:''
    if(want&&m.who!==id&&m.o<.05){m.who=id;m.c=[c.k,c.i];m.at=null}if(want&&m.who===id){const [button,rest]=signOf(f.life.ask.name(c),press,f.touch);if(m.text!==button+rest){m.text=button+rest;m.i.textContent=button;m.b.textContent=rest}}
    const p=m.who?mouth(f,...m.c):null;let spot=null;if(p&&(want||m.o>.02)){if(turn-m.looked>11||turn<m.looked){m.looked=turn;m.taken=pageSays(doc,g.stage,WORDS)}const a=project(b,[p.x,p.y+p.up+.1,p.z]);if(a.w>=.5&&abs(a.x)<.97&&a.y<.94&&a.y>-.86)spot=placed({x:(a.x+1)*W/2,y:(1-a.y)*H/2-4,wide:m.text.length*8.4+20,tall:f.touch?46:22},[...boxes.filter(r=>r[4]),...m.taken,...g.there.o>.02?[[g.there.x-70,g.there.y-36,g.there.x+70,g.there.y+4]]:[]],W,H,bodies(b,f,W,H))}
    const on=want&&m.who===id&&!!spot;m.o=calm?+on:m.o+((on?1:0)-m.o)*(on?.16:.34);if(m.o<.03&&!on){if(m.o||m.who){m.o=0;m.who='';m.at=null;m.e.style.opacity='0'}taps(m,false);return}
    taps(m,!!f.touch&&on)
    if(spot){m.at=m.at&&m.o>.05?[spot.x,m.at[1]+(spot.y-m.at[1])*(abs(spot.y-m.at[1])>30?1:.4)]:[spot.x,spot.y];m.e.style.transform=`translate(${m.at[0].toFixed(1)}px,${m.at[1].toFixed(1)}px) translate(-50%,-100%)`}m.e.style.opacity=m.o.toFixed(3)
  }
  show.seen=place
  // ---- voices: what changed since the last look
  let acts=[],before=0,feet=0
  function voices(life,ear,dt){
    const {S}=life;if(!choir.warm()||!ear)return;if(S.time<before-.01||S.time>before+1){acts=[];choir.drop()}const fresh=S.time!==before;before=S.time
    if(fresh){let started=0;for(const p of S.people){const was=acts[p.i];acts[p.i]=p.inside?'inside':p.act;if(was===undefined||was===acts[p.i]||p.inside)continue;const at=[p.x,p.y+1.8*p.tall,p.z],k=p.i,high=p.small?1.32:.93+.16*hash(p.i,5)
        if(p.act==='flinch'){started++;if(hash(p.i,S.n)<.5)choir.sing('gasp',k,at,ear,.7,high,.05*hash(p.i,9))}else if(p.act==='duck'||p.act==='pulled')choir.sing('gasp',k,at,ear,.85,high)
        else if(p.act==='run'&&was!=='duck'&&hash(p.i,S.n)<.4)choir.sing(hash(p.i,8)<.5?'oh':'call',k,at,ear,.75,high,.1*hash(p.i,3));else if(p.act==='fetch')choir.sing('call',k,at,ear,1,high);else if(p.act==='cheer'&&hash(p.i,S.n)<.35)choir.sing('hey',k,at,ear,.7,high);else if(p.act==='wave'&&hash(p.i,S.n)<.12)choir.sing('hey',k,at,ear,.5,high)}
      if(started>6){let x=0,y=0,z=0,n=0;for(const p of S.people)if(p.act==='flinch'){x+=p.x;y+=p.y;z+=p.z;n++}choir.sing('many',S.n&1,[x/n,y/n+2,z/n],ear,min(1.1,.4+n*.04),1)}}
    // Running feet: one step for each stride of the nearest three.
    feet-=dt;if(feet<=0){const run=S.people.filter(p=>!p.inside&&p.speed>4).map(p=>[hypot(p.x-ear.x[0],p.y-ear.x[1],p.z-ear.x[2]),p]).sort((a,b)=>a[0]-b[0]).slice(0,3);feet=run.length?.16/run.length*(run.length>1?1.4:1)+.03*hash(turn,2):.12;if(run.length){const [d,p]=run[turn%run.length];if(d<60)choir.sing('feet',turn,[p.x,p.y,p.z],ear,.55,.85+.4*hash(turn,4))}}
  }
  const order=[],rows=show.rows,lit=new Map,things=[];let jobs=null
  const api={
    get on(){return on},set(v){on=!!v;lively.on=on&&shown>=0;if(!on)api.rest()},get life(){return lives[here()]},
    // Who is on the street in this picture, and where they are drawn. null: nobody is shown.
    get seen(){return on&&shown>=0&&frame?{skins:frame.skins,people:frame.life.S.people,work:frame.life.S.work??[]}:null},lives,choir,MOODS,LINES,
    picked:null, // the page puts in here what a tap on one of the three lines does
    calls:null, // and here what a tap on the line over somebody does
    // The light of a friendly fight: a small spark where somebody was touched, a cooler one where a guard held it.
    glow(view,off=[0,0,0]){const S=frame?.life.S,T=S?.spar;if(!T)return;for(const h of T.hits){const age=S.time+frame.part*.1-h.t;if(age<0||age>.42)continue;const k=Math.pow((1-age/.42),2),x=[h.x+off[0],h.y+off[1],h.z+off[2]],c=h.hard?[1.6,1.15,.55]:[.55,.8,1.2];view.glow(x,x,(h.hard?.75:.45)*(1+age*2.4),0,...c.map(v=>v*k));if(h.hard&&!calm)for(let i=0;i<7;i++){const u=i/7*2*PI+hash(i,h.x*10|0)*1.4,d=.35+age*(5+3*hash(i,3)),y=(hash(i,h.z*10|0)-.3)*2*age*3,p=[x[0]+cos(u)*d,x[1]+y-4*age*age,x[2]+sin(u)*d];view.glow(p,p,.09,0,...c.map(v=>v*k*1.5))}}},
    // The people who are really building this, as the file says it. Gives back what of the file could not be used. known: answers that were brought before.
    build(v,known=[]){const {jobs:list,odd}=readWork(v),text=JSON.stringify(list);if(jobs?.text!==text)jobs={list,text,v:(jobs?.v??0)+1,known};return odd},get jobs(){return jobs?.list??[]},
    // Everything of the street that has to be set back when the last seconds are lived again.
    held:()=>[lives[here()].S],
    rest(){if(shown<0&&!show.on)return;shown=-1;lively.on=false;hide();frame=null;glass.forEach(wipe);acts=[]},
    // One picture. o: {on,city,s,dt,eye,look,clear,two,at,sun,solid,sisters,ear,lag}
    frame(o){
      if(!on||!o.on||show.dead||!lives[o.city]?.S.people.length){api.rest();return}
      const life=lives[o.city],{S}=life;life.guests(o.two?[0,1]:[o.me??0]);if(jobs&&o.city===0&&o.at[0])life.jobs(jobs.list,jobs.v,o.at[0],jobs.known);const mine=skins[o.city],fresh=shown!==o.city;shown=o.city;lively.on=true;if(fresh||!(turn%900))glows[o.city]=glowing(life.town.grid);const warm=glows[o.city];turn++;const dt=max(0,min(.1,o.dt||0));time+=dt;pics=[];show.stats={draws:0,people:0,triangles:0}
      if(o.sisters&&!(turn%120))life.beside(o.sisters)
      const part=min(1,((S.n%EVERY)+(o.lag??0))/EVERY),back=S.time<last-.01;last=S.time;order.length=0
      const wind=calm?.12:.35+.2*sin(time*.37),W=[wind*cos(time*.05+1),wind*sin(time*.05+1)]
      // Somebody who gathers light near them: coats and scarves blow away from there.
      const full=(o.s.f??[]).filter(f=>f.gather||f.last).map(f=>[f.x,14*min(1,(f.charge??0)/4e7)]),gust=q=>{let x=W[0],z=W[1];for(const [a,k] of full){const dx=q.x-a[0],dz=q.z-a[2],d=hypot(dx,q.y-a[1],dz)+4,m=min(1.9,k/d*2.2);x+=dx/d*m;z+=dz/d*m}return [x,z]}
      for(const p of S.people){const q=mine[p.i],jump=fresh||back||hypot(p.x-q.x,p.z-q.z)>9
        if(p.inside){q.sh=max(0,q.sh-dt*5);if(q.sh<=0){q.x=p.x;q.y=p.y;q.z=p.z;q.wasIn=true;continue}}else q.sh=min(1,q.sh+dt*(q.wasIn?3:9))
        if(!p.inside&&q.sh>=1)q.wasIn=false
        const on_=p.act==='cling'&&S.wish?o.at[o.two?S.wish.by:0]:null,w_=on_?o.s.f[S.wish.by]?.face??[0,0,1]:null,wl=on_?hypot(w_[0],w_[2])||1:1 // on your back, and exactly there
        if(on_)p.face=atan2(w_[0],w_[2])
        const x=on_?on_[0]-w_[0]/wl*.62:p.ox+(p.x-p.ox)*part,y=on_?on_[1]-.55:p.oy+(p.y-p.oy)*part,z=on_?on_[2]-w_[2]/wl*.62:p.oz+(p.z-p.oz)*part,vx=dt>0&&!jump?(x-q.x)/dt:0,vz=dt>0&&!jump?(z-q.z)/dt:0,k=1-exp(-dt*5)
        q.wx+=(max(-9,min(9,vx))-q.wx)*k;q.wz+=(max(-9,min(9,vz))-q.wz)*k;q.x=x;q.y=y;q.z=z;let d=p.face-q.face;d-=2*PI*round(d/(2*PI));q.face+=d*(jump?1:1-exp(-dt*11));q.act=p.act;ease(q.q,p.act,jump?9:dt)
        const e=hypot(x-o.eye[0],y+1.2-o.eye[1],z-o.eye[2]);if(e>SEEN||!o.two&&o.look&&(x-o.eye[0])*o.look[0]+(y-o.eye[1])*o.look[1]+(z-o.eye[2])*o.look[2]<-6)continue
        q.k=q.sh*min(1,(SEEN-e)/20,max(0,(e-1.1)/1.3))*(o.clear&&!on_&&S.visit?.i!==p.i?o.clear(x,y+1.2,z):1); // nobody fills the picture
        if(q.k<.02)continue;q.far=e;order.push(p)}
      order.sort((a,b)=>mine[a.i].far-mine[b.i].far||a.i-b.i);things.length=0;for(const w of S.work){const e=hypot(w.px-o.eye[0],w.y+1-o.eye[1],w.pz-o.eye[2]);if(e<130&&(o.two||!o.look||(w.px-o.eye[0])*o.look[0]+(w.y+1-o.eye[1])*o.look[1]+(w.pz-o.eye[2])*o.look[2]>-4)&&life.work.has(w.id))things.push({w,far:e})}
      things.sort((a,b)=>a.far-b.far);if(things.length>6)things.length=6;if(order.length>MOST-2*things.length)order.length=MOST-2*things.length
      const all=[...order.map(p=>({p,far:mine[p.i].far})),...things].sort((a,b)=>a.far-b.far);let row=0
      const talking=new Map(S.said.map(q=>[q.who,q.lasts&&S.time-q.t<q.lasts*.65?(S.time-q.t)%1.45:S.time-q.t]));show.many=[0,0,0]
      all.forEach(it=>{const n=row,lod=it.far<NEAR&&n<14?0:it.far<FURTHER?1:2;if(it.w){it.n=n;row+=2;show.many[lod]+=2;return}row++;const p=it.p,q=mine[p.i];show.many[lod]++
        const looks=p.look>0||p.act==='point'||p.act==='look',dx=p.lx-q.x,dz=p.lz-q.z,l=hypot(dx,dz);let up=0,side=0;if(looks&&l+abs(p.ly)>.1){up=atan2(p.ly-q.y-2,max(1,l));side=atan2(dx,dz)-q.face;side-=2*PI*round(side/(2*PI));if(abs(side)>2.2)side=up=0}
        const k=1-exp(-dt*9),blinks=(time*(.8+.4*hash(p.i,61))+9*hash(p.i,62))%3.7;q.brow+=((p.mood===3?1:p.mood===2?.9:p.mood===4?-.7:p.mood===1?.35:0)-q.brow)*k;q.up+=(up-q.up)*k;q.side+=(side-q.side)*k
        if(o.sun&&o.solid&&(!((turn+p.i)%9)||fresh)){let lit=o.sun[1]>.02?1:0;for(let s=1.5;lit&&s<46;s+=2)if(o.solid([q.x+o.sun[0]*s,q.y+1.6+o.sun[1]*s,q.z+o.sun[2]*s]))lit=0;q.light=lit;if(fresh)q.sun=lit}q.sun+=((q.light??1)-q.sun)*(1-exp(-dt*7))
        const age=talking.get(p.i),open=age>=0&&age<1.5?.35+.65*abs(sin(age*11)):p.act==='flinch'||p.act==='duck'?.8:p.act==='run'?.45:p.act==='freeze'?.3:0;q.mouth+=(open-q.mouth)*(1-exp(-dt*18))
        pose({x:q.x,y:q.y,z:q.z,face:q.face,tall:p.tall,small:p.small,gait:p.gait-p.speed*.1*(1-part),speed:hypot(q.wx,q.wz),q:q.q,act:p.act,seed:hash(p.i,77),style:q.style,aim:[q.up,q.side],warm:warm(q.x,q.z),blink:blinks<.13?sin(blinks/.13*PI):0,brow:q.brow,wind:gust(q),drag:[q.wx*.16,q.wz*.16],shown:q.k,sun:q.sun,mouth:q.mouth},calm?time*.5:time,rows,n*WIDE*4);const h=n*WIDE*4+84;q.hand=[rows[h],rows[h+1],rows[h+2]];q.seen=turn})
      // What they are making. Its light is out while it is disturbed, low while nobody is at it.
      for(const {w,n} of things){const j=life.work.get(w.id),p=S.people[w.i],q=mine[w.i],here_=!p.inside&&hypot(p.x-w.x,p.z-w.z)<2.4,k=lit.get(w.id)??{lit:0,sh:0};lit.set(w.id,k);const to=S.time<w.off?0:here_?1:.55;k.lit+=(to-k.lit)*(1-exp(-dt*(to<k.lit?11:2.4)));k.sh=min(1,k.sh+dt*2)
        bench({x:w.px,y:w.y,z:w.pz,face:w.face,tool:j.tool,state:j.state,seed:hash(w.i,77),shown:k.sh*min(1,(130-hypot(w.px-o.eye[0],w.y-o.eye[1],w.pz-o.eye[2]))/14),sun:q.sun,lit:k.lit,hand:here_&&q.seen===turn&&S.time>=w.off&&j.state==='building'&&S.talk?.i!==w.i?q.hand:null},calm?time*.5:time,rows,n*WIDE*4)}
      show.from=[0,show.many[0],show.many[0]+show.many[1]];show.n=row;show.frame++;show.on=row>0;show.stats.people=order.length
      frame={life,skins:mine,at:o.at,two:!!o.two,me:o.me??0,solid:o.solid,part,press:o.press,press2:o.press2,signs:o.signs,touch:!!o.touch};voices(life,o.ear,dt)
    }}
  return api
}
