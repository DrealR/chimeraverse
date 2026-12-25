// The moment your own gift happens, so that nobody overlooks it: the picture slows for a breath, the camera steps back to hold everybody who belongs to it,
// each one has a name over the head and shows how much light is in it, and the light bar at the top shows the shares.
// Rule: this is about how it is shown. The fight has decided everything already, step by step, and none of its steps is changed or left out.
// Rule: only your own gift slows the picture, and less when you have seen it often. With several people at one screen it slows for nobody.
import {IN,BORN,LIGHT,MANNER} from './more.mjs'
import {OWNS,THROW} from './own.mjs'
const {min,max,exp,sin,PI,abs}=Math,add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],times=(c,k)=>c.map(v=>v*k),ease=k=>{k=min(1,max(0,k));return k*k*(3-2*k)}
export const SLOW=.2,BACK=.35      // how fast the fight runs in the moment, and s: how long it takes to run as always again
export const LASTS=[.62,.62,.62,.3] // s of real time, the first times and from then on
export const ROOM=[1.6,1.4]         // how much more of the place there is: in the moment, and for as long as they are out
export const APART=[84,44]         // px: names nearer to each other than this are not both shown
export const LIFT=40                // px: over somebody else there is a name already, so it stands above that one
export const NAMED=4,GIVEN=2.6      // s: how long the names of the two are bright, and how long what somebody got stays over them
// How fast it runs `t` real seconds into a moment of `lasts` s.
export const paceAt=(t,lasts)=>t<0||!(lasts>0)||t>=lasts+BACK?1:t<lasts?SLOW:SLOW+(1-SLOW)*ease((t-lasts)/BACK)
// What stands over whom because of one event: [who, name, word, seconds, whether their light is shown].
export function saysOver(e,{me,mine,who=[]}){
  if(e.type!=='own'||e.part!=='does'&&e.part!=='caught')return []
  const by=who[e.by]??'',M=e.kind==='throw'?THROW:OWNS[e.kind],yours=mine&&e.by===me,to=e.to>=0&&e.to!==e.by
  if(!M)return [];if(e.part==='caught')return e.kind==='ra'?[[e.to,who[e.to]??'','cannot look',GIVEN,false]]:[]
  if(e.kind==='oro')return to?[[e.by,M.name,'',GIVEN,true],[e.to,who[e.to]??'',`light from ${yours?'you':by}`,GIVEN,true]]:[[e.by,M.name,yours?'it is in your next blow':'it is in the next blow',GIVEN,true]]
  return [[e.by,M.name,'',GIVEN,true]]
}
// The light bar cut into who has it: from and to, both as a share of a full one. Together they are what you had.
export const sharesOf=(charge,two,full)=>{let at=min(1,charge/full);return two.filter(t=>t.stage!==IN&&t.J>0).map(t=>{const a=at;at=min(1,at+t.J/full);return [a,at-a]})}
const CSS=`.gifttag{position:absolute;left:0;top:0;z-index:1;pointer-events:none;text-align:center;color:#f7efe6;font:400 19px/1.05 var(--place);text-shadow:0 1px 4px #000d,0 0 14px #000a;opacity:0;transition:opacity .22s;white-space:nowrap}.gifttag small{display:block;font:400 14px/1.2 system-ui,sans-serif;opacity:.9}.gifttag small:empty{display:none}
.gifttag u{display:block;width:64px;height:4px;margin:4px auto 0;border-radius:2px;background:#0b0d1299;overflow:hidden}.gifttag i{display:block;height:100%;transform-origin:0 50%;background:var(--of,#f2c078)}.outside .gifttag,body.stilled .gifttag{display:none}
.bar.giftcut{transform:scaleY(2.2)}.bar{transition:transform .2s}
.giftshare{position:absolute!important;top:0;bottom:0;left:0;width:100%!important;height:auto!important;transform-origin:0 50%;opacity:.72;box-shadow:inset 0 0 0 99px #ffffff3d}`
export function makeGiftShow({document:doc=globalThis.document,calm=false}={}){
  let t=-1,lasts=0,open=false,sole=false,cuts=['',''],seen=0,out=0,room=1,began=-1,clock=0,said=[],pool=null,shares=null;const born=new Map()
  const start=()=>{lasts=LASTS[min(seen,LASTS.length-1)];seen++;t=0}
  function build(){
    if(pool||!doc?.createElement||!doc.getElementById('stage'))return pool
    const style=doc.createElement('style');style.textContent=CSS;doc.head?.append(style)
    pool=Array.from({length:6},()=>{const el=doc.createElement('div');el.className='gifttag';el.setAttribute('aria-hidden','true');doc.getElementById('stage').append(el);return {el,was:'',lit:''}})
    shares=[0,1].map(n=>{const bar=doc.getElementById('gas'+n)?.parentNode;if(!bar?.append)return [];if(bar.style)bar.style.position='relative';return [0,1].map(()=>{const i=doc.createElement('i');i.className='giftshare';i.style.opacity=0;bar.append(i);return {el:i,was:''}})})
    return pool
  }
  const tag=(p,{at,name,word,share,bright,color})=>{
    const text=`${name}|${word}|${share===null}`;if(p.was!==text){p.was=text;p.el.innerHTML=`${plain(name)}<small>${plain(word)}</small>${share===null?'':`<u><i></i></u>`}`;p.bar=p.el.querySelector?.('i')??null;p.lit=''}
    if(p.bar&&share!==null){const v=share.toFixed(3);if(v!==p.lit){p.lit=v;p.bar.style.transform=`scaleX(${v})`}}
    p.el.style.setProperty?.('--of',color);p.el.style.opacity=bright;p.el.style.transform=`translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px) translate(-50%,-100%)`
  }
  const it={
    get time(){return t<0?1:paceAt(t,lasts)},get room(){return room},get on(){return t>=0},
    // One thing that happened. alone: one person at this screen.
    hear(e,{me,mine,who,alone=true}){
      const split=e.type==='more'&&e.part==='split';if(split)born.set(e.by,clock)
      sole=mine&&alone;if(sole&&e.by===me&&(split||e.type==='own'&&e.part==='does'))start()
      for(const [i,name,word,secs,lit] of saysOver(e,{me,mine,who})){said=said.filter(q=>q.i!==i);said.push({i,name,word,until:clock+secs,lit})}
    },
    // Whether the names over them say it already, so that no line has to go across the picture.
    tells:(e,me)=>open&&sole&&e.by===me&&e.type==='more'&&e.part==='split',
    // real: seconds on the wall since the last picture. out: whether two of yours are out now.
    step(real,out_){if(!(real>0))return;clock+=real;out=out_;if(t>=0){t+=real;if(t>=lasts+BACK)t=-1}
      const to=t>=0?ROOM[0]:out?ROOM[1]:1;room+=(to-room)*(1-exp(-real*(to>room?7:1.6)));if(abs(room-1)<.001&&to===1)room=1;said=said.filter(q=>q.until>clock)},
    // The light that goes over from you into each of them, while they step out.
    draw(pen,{s,at,hue}){
      const S=s.twins;if(!S)return;for(let i=0;i<S.length;i++){const q=S[i];if(!q.gift)continue;for(const n of q.two){if(n.stage!==BORN)continue
        const X=at(i),x=add(add(n.x,s.f[i].x,-1),X),u=min(1,n.t/.55),w=sin(u*PI),c=hue(i),a=add(X,[0,.55,0]),b=add(x,[0,.55,0]);if(!(w>.01))continue
        pen.glow(a,b,.34,5,...times(c,.9*w));pen.glow(x,x,2.4,0,...times(c,.55*w));for(let j=0;j<4;j++){const k=(u*1.6+j*.25)%1,p=add(add(a,sub(b,a),k),[0,.5*sin(k*PI),0]);pen.glow(p,p,.42,0,...times(c,1.5*w*sin(k*PI)))}
        pen.lamp?.(x,30*w,c)}}
    },
    // Names, words and bars. see: a place in the world on the glass, or null. at(i): the middle of a body in the picture. pairs: whose bars the two at the top are.
    paint({s,me,mine,free,see,at,who=[],full,color=()=>'#f2c078',pairs=[]}){
      open=!!free
      if(!pool&&!(said.length||s.twins?.some(q=>q.gift&&q.two.some(n=>n.stage!==IN))))return 0
      if(!build())return 0
      const list=[]
      if(free){
        for(let i=0;i<(s.twins?.length??0);i++){const q=s.twins[i];if(!q.gift||s.f[i].out||!q.two.some(n=>n.stage!==IN))continue
          const age=clock-(born.get(i)??-99),X=at(i),yours=mine&&i===me;if(!X)continue
          // Whoever fights them is told nothing about which one is real: over the others’ two there is no name.
          if(!yours&&mine)continue
          if(age<NAMED)list.push({x:add(X,[0,3.1,0]),name:yours?'You':who[i]??'',word:yours?'press again, and they come home':'',share:min(1,s.f[i].charge/full),bright:1,color:color(i)})
          for(const n of q.two){if(n.stage===IN||n.stage===LIGHT)continue;const M=MANNER[n.k];list.push({x:add(n.stage===BORN?add(add(n.x,s.f[i].x,-1),X):n.x,[0,3.1,0]),name:M.name,word:age<NAMED?M.says:'',share:min(1,n.J/full),bright:age<NAMED?1:.62,color:color(i)})}}
        for(const q of said){const f=s.f[q.i],X=f&&!f.out&&at(q.i);if(X)list.push({lift:mine&&q.i!==me?LIFT:0,x:add(X,[0,3.1,0]),name:q.name,word:q.word,share:q.lit?min(1,f.charge/full):null,bright:min(1,(q.until-clock)*3),color:color(q.i)})}
      }
      let k=0,shown=0;const put=[];for(const q of list){const p=pool[k];if(!p)break;const at_=see(q.x);if(!at_)continue;const on={x:at_.x,y:at_.y-(q.lift??0)};const over=put.some(o=>abs(o.x-on.x)<APART[0]&&abs(o.y-on.y)<APART[1]);tag(p,{...q,at:on,bright:over?0:q.bright});k++;if(!over){put.push(on);shown++}}
      for(;k<pool.length;k++)if(pool[k].el.style.opacity!==0)pool[k].el.style.opacity=0
      pairs.forEach((i,n)=>{const L=s.twins?.[i]?.gift&&!(mine&&i!==me)?sharesOf(s.f[i].charge,s.twins[i].two,full):[];const c=L.length?'1':'';if(c!==cuts[n]){cuts[n]=c;doc.getElementById('gas'+n)?.parentNode?.classList?.toggle('giftcut',!!c)}(shares[n]??[]).forEach((e,j)=>{const v=L[j],text=v?v.map(z=>z.toFixed(3)).join():'';if(e.was===text)return;e.was=text;e.el.style.opacity=v?.72:0;if(v)e.el.style.transform=`translateX(${(v[0]*100+.6).toFixed(2)}%) scaleX(${max(0,v[1]-.006).toFixed(3)})`})})
      return shown
    },
    clear(){t=-1;said=[];born.clear()},
  }
  return it
}
const plain=t=>String(t).replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`)
