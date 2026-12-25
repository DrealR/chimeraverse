// The page: draws the controller, lights what you press, keeps what you change in this browser and nowhere else.
import {BUTTONS,MODES,SLOTS,WORDS,changes,count,key,said,spell} from './buttons.mjs'
import {ears,hear} from './say.mjs'
const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg',KEEP='chimera-every-button'
let edits={};try{edits=JSON.parse(localStorage.getItem(KEEP))??{}}catch{}
const keep=()=>{try{localStorage.setItem(KEEP,JSON.stringify(edits))}catch{$('told').textContent='This browser keeps nothing. Copy before you close the page.'}}
let mode='fight',pick={size:'giant',form:'whip',nature:'water',way:'comes back to me'},lit=new Set(),own=''
const el=(t,o={},...k)=>{const e=Object.assign(document.createElement(t),o);e.append(...k);return e},sv=(t,a,text)=>{const e=document.createElementNS(NS,t);for(const [k,v] of Object.entries(a))e.setAttribute(k,v);if(text)e.textContent=text;return e}
// ---- the controller. Places in the picture's own units.
const PART={l2:['rect',112,18,104,36],l1:['rect',104,62,120,26],r2:['rect',424,18,104,36],r1:['rect',416,62,120,26],create:['rect',206,104,18,34],options:['rect',416,104,18,34],touch:['rect',236,98,168,86],triangle:['circle',500,140,21],circle:['circle',544,184,21],cross:['circle',500,228,21],square:['circle',456,184,21],ls:['circle',232,254,40],rs:['circle',408,254,40]}
const pad=$('pad');pad.append(sv('path',{class:'body',d:'M150 84 C96 88 74 128 62 196 C46 282 34 372 74 398 C116 422 150 366 178 316 C190 300 206 304 232 306 L408 306 C434 304 450 300 462 316 C490 366 524 422 566 398 C606 372 594 282 578 196 C566 128 544 88 490 84 Z'}))
for(const [id,[kind,x,y,w,h]] of Object.entries(PART)){const g=kind==='rect'?sv('rect',{x,y,width:w,height:h,rx:9}):sv('circle',{cx:x,cy:y,r:w});g.classList.add('part');g.dataset.part=id;const c=kind==='rect'?[x+w/2,y+h/2]:[x,y],q=BUTTONS.find(b=>b.id===id);pad.append(g,sv('text',{x:c[0],y:c[1]},['create','options'].includes(id)?' ':id==='touch'?'Touchpad':q.glyph))}
const dp=sv('path',{class:'part',d:'M128 146 h24 v26 h26 v24 h-26 v26 h-24 v-26 h-26 v-24 h26 Z'});dp.dataset.part='dpad';pad.append(dp)
// ---- the cards
const cards=new Map(),lines=new Map()
function write(q,at){
  const s=el('span',{contentEditable:'plaintext-only',spellcheck:false,textContent:said(edits,mode,q.id,at)});if(s.contentEditable!=='plaintext-only')s.contentEditable='true'
  const k=key(mode,q.id,at),was=q.modes[mode]?.[at]??'';s.setAttribute('role','textbox');s.setAttribute('aria-label',`${q.glyph} ${at?'held':'tap'}`);s.classList.toggle('mine',k in edits)
  s.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();s.blur()}};s.onblur=()=>{const t=s.textContent.trim().slice(0,160);if(t===was)delete edits[k];else edits[k]=t;s.textContent=t;s.classList.toggle('mine',k in edits);keep();draw()}
  return s
}
function paint(){
  $('modes').replaceChildren(...MODES.map(([id,name])=>{const x=el('button',{type:'button',textContent:name,onclick:()=>{mode=id;paint()}});x.setAttribute('aria-pressed',id===mode);return x}))
  for(const side of ['left','right'])$(side).replaceChildren(...BUTTONS.filter(q=>q.side===side).map(q=>{const m=q.modes[mode],c=el('div',{className:`card ${m?.[2]??'open'}${m||[0,1].some(at=>key(mode,q.id,at) in edits)?'':' off'}`},el('b',{textContent:q.glyph,className:q.glyph.length>3?'long':''}),el('p',{},el('i',{textContent:'tap'}),write(q,0)),el('p',{},el('i',{textContent:'hold'}),write(q,1)));c.onpointerenter=()=>show(q.id,true);c.onpointerleave=()=>show(q.id,false);cards.set(q.id,c);return c}))
  draw()
}
function show(id,on){cards.get(id)?.classList.toggle('on',on);lines.get(id)?.classList.toggle('on',on);pad.querySelector(`[data-part=${id}]`)?.classList.toggle('on',on)}
function draw(){
  const box=$('board').getBoundingClientRect(),svg=$('lines');svg.replaceChildren();lines.clear()
  for(const q of BUTTONS){const c=cards.get(q.id).getBoundingClientRect(),p=pad.querySelector(`[data-part=${q.id}]`).getBoundingClientRect(),left=q.side==='left',x=(left?c.right:c.left)-box.left,y=c.top+c.height/2-box.top,X=(left?p.left:p.right)-box.left,Y=p.top+p.height/2-box.top,m=(x+X)/2,l=sv('path',{d:`M${x} ${y} C${m} ${y} ${m} ${Y} ${X} ${Y}`});svg.append(l);lines.set(q.id,l)}
}
// ---- spells
function words(){
  $('many').textContent=`The three buttons are only the powers you carry right now. These words alone make ${count().toLocaleString('en')} spells, and each one can go on a button.`
  $('words').replaceChildren(...['size','form','nature','way'].map(k=>el('div',{},...WORDS[k].map(w=>{const x=el('button',{type:'button',textContent:w,onclick:()=>{pick={...pick,[k]:w};own='';$('own').value='';$('heard').textContent='';words()}});x.setAttribute('aria-pressed',pick[k]===w);return x}))))
  const now=()=>own||spell(pick);$('sentence').textContent=now()
  $('slots').replaceChildren(el('small',{textContent:'Put it on L2 and'}),...SLOTS.map(id=>{const g=BUTTONS.find(q=>q.id===id).glyph;return el('button',{type:'button',textContent:g,ariaLabel:`R2 and ${id}`,onclick:()=>{edits[key('powers',id,0)]=now();keep();mode='powers';paint();$('board').scrollIntoView({behavior:'smooth'})}})}))
}
function take(text){const h=hear(text);if(!h.words){own='';$('heard').textContent=''}else if(h.known){pick={...pick,...h.found};own='';$('heard').textContent='The game knows these words.'}else{own=h.words;$('heard').textContent='New. Put it on a button, and somebody can build it.'}words()}
$('own').oninput=e=>take(e.target.value)
// ---- hold to talk: only while the button is down, and only speech that stays on this computer
let hush=null;const talk=$('talk'),quiet=()=>{hush?.();hush=null;talk.classList.remove('on')}
ears().then(e=>{if(e.state==='none')return;talk.hidden=false
  if(e.state!=='available'){talk.textContent='Get speech for this computer';$('heard').textContent='To say it: press once. Your browser fetches a speech file, and your words stay on this computer.';talk.onclick=async()=>{talk.disabled=true;$('heard').textContent='Your browser is getting it.';try{const ok=await e.get();$('heard').textContent=ok?'Ready. Reload this page.':'It did not come. You can type instead.'}catch{$('heard').textContent='It did not come. You can type instead.'}talk.disabled=false};return}
  talk.onpointerdown=v=>{v.preventDefault();quiet();talk.classList.add('on');hush=e.listen({heard:t=>{$('own').value=t;take(t)},ended:x=>{talk.classList.remove('on');if(x&&x!=='aborted')$('heard').textContent=x==='not-allowed'?'The browser may not use the microphone here.':'Nothing heard. Hold and try again.'}})}
  for(const n of ['pointerup','pointercancel','pointerleave'])talk.addEventListener(n,quiet)
  talk.onkeydown=v=>{if((v.key===' '||v.key==='Enter')&&!v.repeat)talk.onpointerdown(v)};talk.onkeyup=quiet})
addEventListener('blur',quiet)
$('ideas').value=edits.ideas??'';$('ideas').oninput=e=>{edits.ideas=e.target.value;keep()}
$('copy').onclick=async()=>{const l=changes(edits);if(!l.length){$('told').textContent='Nothing changed yet.';return}
  try{await navigator.clipboard.writeText(l.join('\n'));$('told').textContent=`Copied ${l.length}. Paste it to whoever builds.`}catch{$('ideas').value=l.join('\n');$('ideas').select();$('told').textContent='Copy the marked text.'}}
let sure=0;$('undo').onclick=e=>{if(performance.now()-sure>4000){sure=performance.now();e.target.textContent='Press again to undo all';setTimeout(()=>{e.target.textContent='Undo all changes'},4000);return}edits={};keep();$('ideas').value='';e.target.textContent='Undo all changes';paint()}
// ---- the real controller in your hands
function look(){
  const now=new Set();for(const g of navigator.getGamepads?.()??[]){if(!g?.connected)continue;for(const q of BUTTONS)if(q.keys.some(k=>g.buttons[k]?.pressed||g.buttons[k]?.value>.3))now.add(q.id);const far=(a,z)=>Math.hypot(g.axes[a]??0,g.axes[z]??0)>.45;if(g.mapping==='standard'){if(far(0,1))now.add('ls');if(far(2,3))now.add('rs')}}
  for(const id of now)if(!lit.has(id))show(id,true);for(const id of lit)if(!now.has(id))show(id,false);lit=now;requestAnimationFrame(look)
}
paint();words();look();addEventListener('resize',draw);document.fonts?.ready.then(draw)
