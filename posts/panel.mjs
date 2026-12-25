// Where you paste a post. It wears the colours of the page it stands on, and thumbs, keys and a controller all reach it.
//
// Rule: what is pasted is text. It goes into fields and onto a canvas, and never into the page as markup. It is kept only by the button that says so, and only on this device.
import {plan as draw} from './plan.mjs'
import {flatten} from './picture.mjs'
import {samples} from './samples.mjs'
import {sheet,shelf} from './keep.mjs'
const REPLIES=6,BIGGEST=40_000_000,LONG=4000
const css=`
#postsheet{position:fixed;z-index:3;right:12px;top:max(12px,env(safe-area-inset-top));bottom:max(12px,env(safe-area-inset-bottom));width:min(420px,calc(100vw - 24px));height:fit-content;max-height:calc(100dvh - 24px);display:flex;flex-direction:column;border-radius:20px;background:#2a2024f5;color:var(--ink,#f7efe6);box-shadow:inset 0 0 0 1px #f7efe633,0 14px 44px #0008;font:16px/1.4 system-ui,-apple-system,sans-serif;touch-action:pan-y}
#postsheet[hidden],#postsheet [hidden]{display:none!important}
#postsheet header{display:flex;align-items:center;gap:8px;padding:8px 8px 0 18px}#postsheet h2{flex:1;margin:0;font:400 21px/1.15 var(--place,Georgia,serif)}
#postsheet .in{display:flex;flex-direction:column;gap:10px;padding:4px 18px 10px;overflow-y:auto;overscroll-behavior:contain;min-height:0;scrollbar-width:thin;scrollbar-color:#6b5860 transparent}
#postsheet p{margin:0;font-size:14px;color:var(--soft,#d5c6c1)}#postsheet .says{color:var(--ink,#f7efe6);min-height:20px}
#postsheet textarea{display:block;width:100%;box-sizing:border-box;border:0;border-radius:14px;padding:10px 14px;background:#46373d;color:inherit;font:inherit;resize:none;outline:none}#postsheet textarea.post{height:112px;flex:none}#postsheet textarea.reply{min-height:46px;height:46px;max-height:94px;flex:none;field-sizing:content}@supports(field-sizing:content){#postsheet textarea.reply{height:auto}}
#postsheet textarea::placeholder{color:var(--soft,#d5c6c1);opacity:.85}
#postsheet button{font:inherit;font-size:15px;color:inherit;border:0;border-radius:12px;min-height:44px;padding:4px 14px;background:#46373d;box-shadow:inset 0 0 0 1px #ffffff24;cursor:pointer;-webkit-tap-highlight-color:transparent}
#postsheet header button{background:none;box-shadow:none;min-width:44px}
#postsheet :is(textarea,button):focus-visible,#postsheet[data-pad] :focus{outline:2px solid #ffd9a0;outline-offset:-2px}
#postsheet .row{display:flex;flex:none;gap:8px;align-items:center}#postsheet .row>button{flex:1 1 auto}#postsheet .roll{overflow-x:auto;scrollbar-width:none;margin:0 -18px;padding:0 18px}#postsheet .roll button{flex:none;border-radius:22px;font-size:14px}
#postsheet .map{display:flex;gap:12px;align-items:center;flex:none}#postsheet canvas{width:112px;height:112px;border-radius:16px;flex:none;background:#1b1417}#postsheet .map div{display:grid;gap:4px;min-width:0}#postsheet .map b{font:400 20px/1.15 var(--place,Georgia,serif);overflow-wrap:anywhere}
#postsheet .go{display:flex;gap:8px;flex:none;padding:8px 18px 14px}#postsheet .go button{flex:1;background:var(--ink,#f7efe6);color:#241b1f;font-weight:600;min-height:50px;font-size:17px}#postsheet .go button[aria-disabled=true]{opacity:.45}
#postsheet .ready{display:grid;gap:8px}#postsheet .ready button{text-align:left;padding:10px 14px;border-radius:14px}
#postsheet img{display:block;height:44px;max-width:90px;object-fit:cover;border-radius:10px}
#postveil{position:fixed;inset:0;z-index:2;display:grid;place-content:center;gap:6px;text-align:center;padding:24px;color:#fff8ec;text-shadow:0 1px 14px #0009,0 0 3px #0007;opacity:0;pointer-events:none;transition:opacity .28s}#postveil.on{opacity:1}#postveil b{font:400 clamp(34px,7vw,62px)/1.05 var(--place,Georgia,serif)}#postveil span{font:16px/1.4 system-ui,sans-serif}
@media(min-width:760px){#postsheet .roll{flex-wrap:wrap;margin:0;padding:0}}
@media(max-width:759px){#postsheet{left:0;right:0;bottom:0;top:auto;width:auto;max-height:min(86dvh,calc(100dvh - 40px));border-radius:20px 20px 0 0}#postsheet .go{padding-bottom:max(14px,env(safe-area-inset-bottom))}#postsheet canvas{width:92px;height:92px}#postsheet textarea.post{height:96px}}
@media(prefers-reduced-motion:reduce){#postveil{transition:none!important}}@media(forced-colors:active){#postsheet,#postsheet button,#postsheet textarea{border:1px solid}}`
const LEAD='Paste the words, press the button, and stand in it. Nothing leaves this page.',DRAFT='Write a line for Mo. It grows here at once, as a draft. Nothing is posted anywhere.'
const KIND={question:'a question',joke:'a joke',list:'a list',cheer:'good news',talk:'a thought',hush:'a quiet one'}
const px=c=>{const f=v=>Math.round(255*Math.min(1,Math.pow(Math.max(0,v),1/2.2)));return `rgb(${f(c[0])} ${f(c[1])} ${f(c[2])})`}
// The town from above, small: streets, houses, water.
export function chart(g,p,size){
  g.clearRect(0,0,size,size);if(!p?.houses)return;const [a,b,c,d]=p.box,m=Math.max(c-a,d-b)+8,k=size/m,X=x=>(x-(a+c)/2+m/2)*k,Z=z=>(z-(b+d)/2+m/2)*k
  g.fillStyle=px(p.paints[45].slice(0,3).map(v=>v*.7));g.fillRect(0,0,size,size);g.lineCap=g.lineJoin='round'
  for(const s of p.streets){g.strokeStyle=px(p.paints[61]);g.lineWidth=Math.max(1.5,s.half*2*k);g.beginPath();s.pts.forEach(([x,z],i)=>i?g.lineTo(X(x),Z(z)):g.moveTo(X(x),Z(z)));g.stroke()}
  if(p.pool){g.fillStyle=px(p.paints[60]);g.beginPath();g.arc(X(p.pool.x),Z(p.pool.z),p.pool.r*k,0,7);g.fill()}
  for(const h of p.houses){g.fillStyle=px(p.paints[h.paint]);g.beginPath();g.arc(X(h.x),Z(h.z),Math.max(1.5,h.r*k),0,7);g.fill()}
}
export function makePanel({doc=document,build,now,peace,back,homes=[],go:away_=()=>{}}){
  const win=doc.defaultView??globalThis,el=(t,o={},...kids)=>{const e=Object.assign(doc.createElement(t),o);e.append(...kids);return e}
  if(!doc.getElementById('post-look')){const s=el('style',{id:'post-look',textContent:css});(doc.head??doc.body).append(s)}
  let picture=null,shown=null,last=null,due=0,plan=null,from=null
  const words=el('textarea',{className:'post',maxLength:LONG,placeholder:'Paste the words of a post',spellcheck:false,ariaLabel:'The words of the post'}),says=el('p',{className:'says',role:'status'}),replies=el('div',{style:'display:grid;gap:8px'})
  const more=el('button',{type:'button',textContent:'Add a reply',onclick:()=>{reply('').focus();change()}}),pick=el('input',{type:'file',accept:'image/*',hidden:true}),photo=el('button',{type:'button',textContent:'Add a picture',onclick:()=>{if(picture){picture=null;hang();change()}else pick.click()}})
  const map=el('canvas',{width:224,height:224,ariaHidden:'true'}),name=el('b',{textContent:''}),what=el('p'),card=el('div',{className:'map',hidden:true},map,el('div',{},name,what))
  const go=el('button',{type:'button',textContent:'Make this world',onclick:()=>void make()}),tries=el('div',{className:'row roll'}),kept=el('div',{className:'row roll',hidden:true}),live=el('div',{className:'row',hidden:true}),calm=el('button',{type:'button',onclick:()=>{peace(!now().peace);live_();shut()}}),home=el('button',{type:'button',textContent:'Back to where I was',onclick:()=>{shut();back?.()}}),keep=el('button',{type:'button',textContent:'Keep on this device',onclick:()=>{const t=now();if(!t)return;says.textContent=shelf.put(t)?'Kept on this device. It is in no other place.':'This device would not keep it.';shelf_()}})
  live.append(home,calm,keep)
  const places=el('div',{className:'row'},...homes.map(h=>el('button',{type:'button',textContent:h.name,onclick:()=>{shut();away_(h.id)}}))),grew=el('p',{className:'grew',hidden:true}),ready=el('div',{className:'ready',hidden:true}),lead=el('p',{textContent:LEAD}),title=el('h2',{textContent:'Make a world from a post'});places.hidden=!homes.length
  for(const s of samples)tries.append(el('button',{type:'button',textContent:`Sample: ${s.name.toLowerCase()}`,onclick:()=>fill(s,`This one is a sample. We wrote it.`)}))
  const box=el('section',{id:'postsheet',hidden:true,ariaLabel:'Make a world from a post'},el('header',{},title,el('button',{type:'button',textContent:'Close',onclick:()=>shut()})),
    el('div',{className:'in'},lead,places,live,grew,words,says,ready,tries,replies,el('div',{className:'row'},more,photo,pick),card,kept),el('div',{className:'go'},go))
  doc.body.append(box);const veil=el('div',{id:'postveil',ariaHidden:'true'},el('b'),el('span'));doc.body.append(veil)
  function reply(text){const t=el('textarea',{className:'reply',maxLength:LONG,value:text,placeholder:'A reply',spellcheck:false,ariaLabel:'A reply'});replies.append(t);t.addEventListener('input',change);more.hidden=replies.childElementCount>=REPLIES;return t}
  const read=()=>({text:words.value,replies:[...replies.children].map(t=>t.value).filter(t=>t.trim()),picture})
  function fill(s,note=''){words.value=s.post;replies.replaceChildren();for(const r of s.replies??[])reply(r);more.hidden=replies.childElementCount>=REPLIES;picture=s.picture??null;hang();change();says.textContent=note}
  function hang(){photo.textContent=picture?'Take the picture out':'Add a picture';from?.remove();from=null;if(picture?.url){from=el('img',{src:picture.url,alt:'Your picture'});photo.before(from)}}
  function look(){due=0;const r=read();if(!r.text.trim()){plan=null;card.hidden=true;go.setAttribute('aria-disabled','true');return}
    plan=draw(r.text,{replies:r.replies,picture:r.picture});const good=!!plan.houses;card.hidden=!good||!!now()?.home?.grow;go.setAttribute('aria-disabled',String(!good));if(!good){says.textContent=plan.says;return}
    const g=map.getContext('2d');chart(g,plan,224);name.textContent=plan.name;what.textContent=`${KIND[plan.kind]}, ${plan.houses.length} houses${plan.cut?'. The first 1000 letters make the town':''}`}
  function change(){says.textContent='';clearTimeout(due);due=setTimeout(look,220)}
  async function make(){const r=read();if(!r.text.trim()){says.textContent='Paste the words of a post first, or try a sample.';words.focus();return}clearTimeout(due);const draft=!!now()?.home?.grow,out=await build(r.text,{replies:r.replies,picture:r.picture});if(out?.says)says.textContent=out.says;else if(draft){words.value='';plan=null;card.hidden=true}}
  async function take(file){
    if(!file)return;if(!/^image\//.test(file.type)||file.size>BIGGEST){says.textContent='That one is not a picture I can open.';return}
    let bits;try{bits=await win.createImageBitmap(file,{imageOrientation:'from-image'})}catch{says.textContent='That one is not a picture I can open.';return}
    const k=Math.min(1,256/Math.max(bits.width,bits.height)),w=Math.max(1,Math.round(bits.width*k)),h=Math.max(1,Math.round(bits.height*k)),c=el('canvas',{width:w,height:h}),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(bits,0,0,w,h);bits.close?.();const flat=flatten(g.getImageData(0,0,w,h).data,w,h);if(!flat){says.textContent='I could not see anything in that picture.';return}
    picture={...flat,url:c.toDataURL('image/jpeg',.7)};hang();change()
  }
  function live_(){const t=now(),h=t?.home,g=!!h?.grow;live.hidden=!t;title.textContent=h?.id?t.name:'Make a world from a post';lead.textContent=g?DRAFT:LEAD;words.placeholder=g?'One line for Mo':'Paste the words of a post';go.textContent=g?'Grow it here':'Make this world';tries.hidden=g;if(more.parentElement)more.parentElement.hidden=g;ready.hidden=!h?.drafts?.length;ready.replaceChildren(...(h?.drafts??[]).map(d=>el('button',{type:'button',textContent:d.text,onclick:()=>{words.value=d.text;change();void make()}})))
    const f=h?.from;grew.hidden=!f;if(f)grew.textContent=`Grown from this${f.origin?' (it came from '+f.origin+')':''}: “${f.text}”${f.draft?' A draft.':''}`
    if(t){calm.hidden=!t.modes;calm.textContent=t.peace?'Fight here':'Just look';keep.hidden=!!t.sample}}
  function shelf_(){const all=shelf.all();kept.hidden=!all.length;kept.replaceChildren(...all.flatMap((t,i)=>[el('button',{type:'button',textContent:t.name,onclick:()=>fill(t,'Kept on this device.')}),el('button',{type:'button',textContent:'Forget it',ariaLabel:`Forget ${t.name}`,onclick:()=>{shelf.drop(i);shelf_()}})]))}
  words.addEventListener('input',change);pick.addEventListener('change',()=>{const f=pick.files[0];pick.value='';void take(f)})
  box.addEventListener('paste',e=>{const f=[...e.clipboardData?.files??[]].find(f=>/^image\//.test(f.type));if(f){e.preventDefault();void take(f)}})
  // What is typed here belongs to the words. The game never hears of it.
  for(const k of ['keydown','keyup','keypress'])box.addEventListener(k,e=>{e.stopPropagation();if(k!=='keydown')return;if(e.key==='Escape'){e.preventDefault();shut()}else if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();void make()}})
  for(const k of ['pointerdown','wheel','contextmenu'])box.addEventListener(k,e=>e.stopPropagation(),{passive:true})
  function open(note=''){last=doc.activeElement;box.hidden=false;live_();shelf_();look();says.textContent=note;if(!box.dataset.pad&&!win.matchMedia?.('(pointer: coarse)').matches)words.focus({preventScroll:true})}
  function shut(){if(box.hidden)return;box.hidden=true;delete box.dataset.pad;if(box.contains(doc.activeElement)||doc.activeElement===doc.body)last?.isConnected&&last!==doc.body?last.focus?.({preventScroll:true}):doc.activeElement?.blur?.();if(doc.activeElement?.tagName==='BUTTON')doc.activeElement.blur()}
  const stops=()=>[...box.querySelectorAll('button,textarea')].filter(e=>e.offsetParent&&!e.closest('[hidden]'))
  return {open,shut,fill,make,take,get shown(){return !box.hidden},get plan(){return plan},el:box,
    // A controller: the cross walks, ✕ presses, ○ closes.
    walk(way){box.dataset.pad='1';const s=stops(),i=s.indexOf(doc.activeElement);const e=s[i<0?(way>0?0:s.length-1):(i+way+s.length)%s.length];e?.focus();e?.scrollIntoView?.({block:'nearest'})},press(){box.dataset.pad='1';const e=doc.activeElement;if(box.contains(e)&&e.tagName==='BUTTON')e.click();else this.walk(1)},
    curtain(p){if(!p){veil.classList.remove('on');return}const [up,down]=[p.sky.sky,p.sky.glow];veil.style.background=`linear-gradient(${px(up)},${px(down.map(v=>v*.7))})`;veil.children[0].textContent=p.name;veil.children[1].textContent=p.houses?(p.home?p.says:`${p.houses.length} houses, from ${KIND[p.kind]}`):'';veil.classList.add('on')}}
}
