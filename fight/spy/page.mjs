// The looking glass on the page: a press looks twice as close, and says who that is, what they do, and how much light they carry.
// Which of them are in the glass and how much it knows about each is the law's (look-lock/glass.mjs). What it says and where is say.mjs. This file only turns the lens and writes.
//
// Rule: it changes the picture and nothing else. No press of the fight is taken away while it is up, and the world never hears of it.
// Rule: the middle of the glass is the dot, so whatever you look at stays in the middle however close you go, and never your own back.
// Rule: your own body steps out of the picture while it is up (close). Its shadow and its mirror in the water stay.
// Rule: nobody is seen through a wall. Whoever is hidden from your eyes and from the lens is not in the glass.
// Rule: with less motion wanted it does not fly closer. It is there at once.
// Mass: one ring, four lines.
import {makeLookingGlass} from '../look-lock/glass.mjs'
import {open} from '../look-lock/mean.mjs'
import {next,words,place,far} from './say.mjs'
export const EASE=.07,EVERY=.25,TELLS=2.4,SLIP=80 // s for the lens. s between two readings. s for which it says what the next press does. m/s: faster than that and nobody walked there, the world was laid out anew
const WIDE=244,TALL=76,ROUND=.46 // points a line may take up, and how much of the lesser side the glass is
const {abs,exp,hypot,log2,max,min,floor}=Math,add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>add(a,b,-1),fine=p=>!!p&&Number.isFinite(p[0]+p[1]+p[2])

// What people in the street are doing, in the word you would use. What is not here is told from how they move.
export const DOING=Object.freeze({fish:'fishing',sweep:'sweeping',talk:'talking',wave:'waving',play:'playing',sit:'sitting',fetch:'fetching help',lead:'showing the way',led:'being led away',flinch:'startled',freeze:'too scared to move',duck:'ducking',peek:'looking out',cheer:'cheering',pulled:'jumping aside',tell:'telling a story'})
const DRAGON={circle:'circling',come:'coming down',sink:'coming down',stand:'resting on its feet',sleep:'asleep',crouch:'about to leap',leap:'leaping up'}
const UNDER=[1,2,3,4,4.6] // m below the middle of a body: with nothing at any of these, nobody stands
export const SISTERS=Object.freeze(['Chai','Mei','Ra'])
// Everybody there is, in one list the law can read. at(i): where fighter i is drawn. about(job): what a worker says about their work.
export function around({s,me,who=[],at,solid=null,folks=null,sisters=null,dragon=null,about=()=>''}){
  const out=[]
  for(const q of s?.f??[]){if(q.i===me||q.out)continue;const x=at(q.i);if(fine(x))out.push({id:'f'+q.i,name:String(who[q.i]??q.name??'Somebody'),kind:'fighter',x,v:q.v,light:max(0,q.charge||0),mass:q.mass||80,air:!!solid&&!UNDER.some(h=>solid([x[0],x[1]-h,x[2]])),doing:q.down>0?'knocked out':q.guard>=0?'blocking':'',half:.45,more:''})}
  for(const [i,p] of (folks?.people??[]).entries()){const k=folks.skins?.[i];if(p.inside||!k||!fine([k.x,k.y,k.z]))continue;const w=folks.work?.find(w=>w.i===i),j=w&&folks.jobs?.find(j=>j.id===w.id);out.push({id:'p'+i,name:p.name||'Somebody',kind:'person',x:[k.x,k.y+1.1*(p.tall??1),k.z],doing:DOING[p.act]??'',half:.35,more:j?about(j):''})}
  for(const [i,x] of (sisters??[]).entries())if(fine(x))out.push({id:'s'+i,name:SISTERS[i]??'A sister',kind:'sister',x,doing:'watching over the city',half:.4,more:''})
  if(dragon&&fine(dragon.x))out.push({id:'dragon',name:'The dragon',kind:'dragon',x:dragon.x,v:dragon.v,doing:DRAGON[dragon.act]??'',half:5,more:''})
  return out
}

const CSS=`body.spying #clearline{visibility:hidden}.spy{position:absolute;inset:0;overflow:hidden;pointer-events:none;opacity:0;z-index:4;font:600 13px/17px system-ui,sans-serif;color:#fff}
.spy .rim{position:absolute;left:50%;top:50%;box-sizing:border-box;border:1.5px solid #ffffffb8;border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 0 200vmax #04081080,inset 0 0 42px #04081059,0 0 14px #bfe6ff59}
.spy .step{position:absolute;left:50%;transform:translateX(-50%);white-space:nowrap;padding:3px 11px;border-radius:12px;background:#060a14b3;letter-spacing:.02em}.spy .step i{font-style:normal;font-weight:500;opacity:.82}
.spy .line{position:absolute;left:0;top:0;box-sizing:border-box;width:${WIDE}px;max-height:${TALL}px;padding:3px 9px 4px;border-radius:9px;background:#060a14a8;font-weight:500;font-size:12px;line-height:16px;visibility:hidden}
.spy .line b{display:block;font-size:14px;line-height:18px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.spy .line span,.spy .line em{display:block;font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.spy .line em{color:#ffe2a0;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.spy .line.first{background:#060a14cc}
.spy .tie{position:absolute;left:0;top:0;height:1.5px;width:1px;transform-origin:0 50%;background:#ffffffc2;visibility:hidden}
html.arriving .spy,body.outside .spy,body.alone .spy,body.reins-free .spy{opacity:0!important}`
// The first sentence of what somebody has to say. The rest you hear when you walk up.
export const first=text=>/^.*?[.!?](?=\s|$)/.exec(text??'')?.[0]??text??''
export function makeSpy(stage,{doc=globalThis.document,most=4,button=']'}={}){
  const law=makeLookingGlass({open:true});let want=1,k=0,zoom=1,turn=0,since=9,read=9,cards=[],old=new Map,sees=new Map,ui=null,shown=-1,said='',last=null
  const live=!!stage?.append&&!!doc?.createElement
  function build(){
    const el=(c,to,tag='div')=>{const e=doc.createElement(tag);e.className=c;to.append(e);return e},css=doc.createElement('style');css.textContent=CSS;doc.head?.append?.(css)
    const root=el('spy',stage);root.setAttribute?.('aria-hidden','true');const rim=el('rim',root),step=el('step',root),ties=[],lines=[]
    for(let i=0;i<most;i++)ties.push(el('tie',root));for(let i=0;i<most;i++){const box=el('line',root),name=el('',box,'b'),line=el('',box,'span'),strong=el('',box,'em');lines.push({box,name,line,strong,was:''})}
    return ui={root,rim,step,ties,lines,size:0}
  }
  // Hidden from your eyes and from the lens. Two of them are asked again in a picture, the ones asked longest ago first.
  function look(list,eye,head,solid,now){
    let n=0;for(const q of [...list].sort((a,b)=>(sees.get(a.id)?.at??-1)-(sees.get(b.id)?.at??-1))){const w=sees.get(q.id);if(w&&(n>=2||now-w.at<.2))continue;n++;const clear=p=>!!p&&open(p,q.x,solid,max(.9,hypot(...sub(q.x,p))/500));sees.set(q.id,{at:now,ok:clear(head)||clear(eye)})}
  }
  return {
    press(with_){if(with_)button=with_;want=next(want);since=0;read=9;return want},away(){const was=want>1;want=1;return was},
    get zoom(){return zoom},get want(){return want},get turn(){return turn},get close(){return want>1&&turn>.3},get on(){return want>1},get cards(){return cards},get last(){return last}, // last: the eye and the makings of the list of the latest picture, for tests and pictures
    // Where the dot stands on the glass, when it stood at v in the plain picture.
    dot:v=>v*(1-turn)*zoom,
    // One picture on. f, r: where the lens looks and what is right of it. up: the dot over the middle, as a tangent. may: is there anything to look at now. Gives back where it looks.
    step(dt,{f,r=null,up=0,may=true,calm=false}){
      if(!may)want=1;const to=log2(want);k=calm?to:k+(to-k)*(1-exp(-max(0,dt)/EASE));if(abs(to-k)<.004)k=to;zoom=Math.pow(2,k);turn=min(1,k);since+=max(0,dt)
      if(!k||!up||!r)return f
      const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],q=add(f,u,up*turn),l=hypot(...q);return q.map(v=>v/l)
    },
    // list: everybody there is (around). see(x): where that is on the glass, or null. you: {x,light,mass,speed}. solid(p): is there something at p.
    draw({dt=0,list=()=>[],eye,f,you={},see,solid=()=>false,W=1280,H=720,ty=.3,now=0}){
      last={eye,list,you};const o=min(1,k*1.4);if(!live)return;if(!o){if(shown>0){shown=0;doc.body?.classList?.remove('spying');ui.root.style.opacity=0;for(const l of ui.lines)l.box.style.visibility='hidden';for(const t of ui.ties)t.style.visibility='hidden';old.clear();sees.clear();cards=[]}return}
      ui??build();if(o!==shown){shown=o;ui.root.style.opacity=o.toFixed(3);doc.body?.classList?.add('spying')}
      const R=floor(min(W,H)*ROUND);if(R!==ui.size){ui.size=R;ui.rim.style.width=ui.rim.style.height=2*R+'px'}ui.step.style.top=floor(H/2+R-15)+'px'
      const text=want<=1?'':want+'×'+(since<TELLS?`|${button}: ${next(want)>1?next(want)+'×':'away'}`:'');if(text!==said){said=text;const [a,b]=text.split('|');ui.step.textContent=a+(b?'  ·  '+b:'');ui.step.style.visibility=text?'visible':'hidden'}
      const all=list(),by=new Map(all.map(q=>[q.id,q]));read+=max(0,dt)
      if(want>1&&(read>=EVERY||!cards.length)){
        const gap=now-(old.at??now);for(const q of all)if(!q.v){const p=old.get(q.id),v=p&&gap>.05&&gap<1?sub(q.x,p).map(w=>w/gap):[0,0,0];q.v=hypot(...v)<SLIP?v:[0,0,0]}
        if(read>=EVERY){read=0;old=new Map(all.map(q=>[q.id,[...q.x]]));old.at=now}
        law.open({zoom:want});const seen=law.scan({eye:[...eye],lookDir:[...f],selfId:null,entities:all.slice(0,512).map(q=>({id:q.id,name:q.name.slice(0,64),kind:q.kind,pos:[...q.x],vel:fine(q.v)?[...q.v]:[0,0,0],activity:(q.doing||'idle').slice(0,32),light:q.light??0}))})
        const mine=((you.light??0)+.5*(you.mass??80)*Math.pow((you.speed??0),2))/1e6
        cards=seen.detected.map(c=>{const q=by.get(c.id),speed=hypot(...q.v),near=c.tier>=3,said=c.tier>=2?words({name:q.name,kind:q.kind,doing:q.doing,motion:c.motion,speed,air:q.air,distance:c.distance,light:q.light??0,mass:q.mass??80},mine):{name:q.name,line:far(c.distance),strong:''};return {id:c.id,half:q.half??.4,name:said.name,line:said.line,strong:near?said.strong||first(q.more):''}})
        for(const id of sees.keys())if(!by.has(id))sees.delete(id)
      }
      if(want>1)look(cards.map(c=>by.get(c.id)).filter(Boolean),eye,you.x,solid,now)
      const at=cards.flatMap(c=>{const q=by.get(c.id),p=q&&sees.get(c.id)?.ok?see(q.x):null;if(!p||hypot(p.x-W/2,p.y-H/2)>R*.97)return[];return [{...c,x:p.x,y:p.y,half:min(R*.5,c.half/max(1,hypot(...sub(q.x,eye)))/ty*H/2)}]}),laid=place(at,{W,H,wide:WIDE,tall:TALL})
      for(const [i,l] of ui.lines.entries()){
        const q=want>1?laid[i]:null,t=ui.ties[i],v=q?'visible':'hidden';if(l.box.style.visibility!==v)l.box.style.visibility=t.style.visibility=v;if(!q)continue
        const is=[q.name,q.line,q.strong,q.first].join('|');if(is!==l.was){l.was=is;l.name.textContent=q.name;l.line.textContent=q.line;l.strong.textContent=q.strong;l.box.classList?.toggle('first',q.first)}
        l.box.style.transform=`translate(${q.lx.toFixed(1)}px,${q.ly.toFixed(1)}px)`
        const right=q.lx>q.x,x0=q.x+(right?q.half:-q.half),x1=right?q.lx:q.lx+WIDE,y1=q.ly+14,L=hypot(x1-x0,y1-q.y);t.style.width=L.toFixed(1)+'px';t.style.transform=`translate(${x0.toFixed(1)}px,${q.y.toFixed(1)}px) rotate(${Math.atan2(y1-q.y,x1-x0).toFixed(4)}rad)`
      }
    }
  }
}
