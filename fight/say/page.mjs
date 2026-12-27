// One leaf in the chat, written only from the book. No locked slots or
// clues to forms that haven't happened. All text goes through textContent.
import {ROOTS,VERBS,MARKS} from './words.mjs'
import {price} from './law.mjs'
import {amount,effect} from './book.mjs'

const css=`
#talk .say-aside {display:none}
#chat.asks #talk {grid-template-columns:minmax(0,1fr) auto auto}
#chat.asks #line {min-width:0}
#chat.asks #talk button.say-aside {display:block;min-height:44px;padding:0 12px;color:#cffff1;background:#162e2bea;box-shadow:inset 0 0 0 1px #a2f8e372;font-size:14px}
#chat.asks #talk button.say-aside:focus-visible {outline:2px solid #ffdaa6;outline-offset:2px}
#tries .say-cue {box-shadow:inset 0 0 0 1px #a2f8e372;color:#cbfff0}
#log .say-leaf {flex:none;display:grid;gap:0;color:var(--ink);line-height:1.35;border-block:1px solid #ffc77e66;padding-block:10px 5px}
.say-leaf h3 {display:flex;justify-content:space-between;align-items:baseline;color:#ffdaa6;font:400 21px/1.25 var(--place);margin:0 0 6px}
.say-leaf small {font:400 13px/1.4 system-ui,sans-serif;color:var(--soft);font-variant-numeric:tabular-nums}
.say-leaf ol {padding:0;margin:0;list-style:none}
.say-leaf li {min-width:0;display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:3px 9px;align-items:center;padding:9px 0;border-top:1px solid #ffc77e26}
.say-leaf .say-ink {width:28px;height:32px;grid-row:1/3;align-self:start;fill:none;stroke:currentColor;stroke-linecap:round;stroke-width:1.5}
.say-leaf b {font-weight:500;letter-spacing:.01em;overflow-wrap:anywhere}
.say-leaf footer {display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px}
.say-leaf button {min-height:44px;min-width:62px;padding:0 11px;border:0;border-radius:12px;background:var(--field);font-size:14px;color:inherit}
.say-leaf p {font-size:15px;padding-bottom:8px}
.say-leaf li>button {grid-row:1/3;grid-column:3}
.say-leaf .say-name {display:flex;align-items:center;gap:6px;justify-content:space-between;grid-column:2/-1;color:#ffdaa6;font-size:14px;overflow-wrap:anywhere}
.say-leaf .say-name button {flex:none;color:#baf3dd}
.say-leaf .say-answer {display:flex;flex-wrap:wrap;gap:7px;margin-block:5px}
.say-leaf .say-answer button {overflow-wrap:anywhere;color:#cbfff0}
.say-leaf .say-answer button:last-child {color:var(--soft)}
.say-leaf button {box-shadow:inset 0 0 0 1px #f7efe62d}
.say-leaf button:hover,.say-leaf button:focus-visible {background:var(--bubble);color:#cbfff0}
.say-leaf .say-examples {display:flex;flex-wrap:wrap;gap:6px;padding:2px 0 10px}
.say-leaf .say-examples button {color:#cbfff0}
.say-leaf h3.say-make {margin-top:12px}
.say-leaf .say-line {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 6px;align-items:stretch}
.say-line button {min-width:0;padding:0 4px;overflow-wrap:anywhere}
.say-line [data-part] {font-weight:600}
.say-line [data-part]::after {content:"";display:inline-block;border:solid currentColor;border-width:1.5px 1.5px 0 0;width:5px;height:5px;transform:rotate(45deg);vertical-align:2px;margin-left:7px}
.say-line [aria-pressed=true] {background:#204940;color:#ceffeb;box-shadow:inset 0 -3px #9ef2d2}
.say-line output {display:block;grid-column:1/-1;overflow-wrap:anywhere;font-size:14px;line-height:18px}
.say-line output small {display:block;line-height:17px;color:#f6e9dc;text-shadow:0 1px 3px #160f12}
.say-line output b {display:block;color:#ffdaa6}
.say-line .say-speak {grid-column:span 2;background:#baf3dd;color:#16342c;font-weight:600}
.say-line .say-speak:is(:hover,:focus-visible) {color:#14342b;background:#e1fff3}
.say-leaf button:focus-visible {outline:2px solid #ffdaa6;outline-offset:1px}
/* A pad leaves only 74 px above the alphabet on a 720p screen. Fold it
   while choosing words. Focusing the text line or a key opens it again.
   Hidden keys must also be out of the game's directional walk. */
body.pad.talk #chat:has(#log>.say-leaf:last-child,#log>.say-leaf:focus-within):not(:has(#talk:focus-within,#padkeys:focus-within)) #padkeys {
  visibility:hidden;height:0;min-height:0;margin-bottom:0;overflow:hidden
}
@media(prefers-reduced-motion:no-preference){
  body.pad.talk #chat:has(.say-leaf) #padkeys {
    interpolate-size:allow-keywords;transition:height .15s ease-out,margin-bottom .15s ease-out
  }
}
/* Leave enough room to see the roots and the price together while
   drafting. Keep the usual height for talking and watching the fight. */
@media(max-width:759px){
  body.glass.talk:not(.alone) #chat:not(.asks,.tells):has(#log>.say-leaf:last-child .say-line) {
    min-height:min(93dvh,calc(420px + var(--keys,0px)))
  }
}
@media(max-width:759px) and (prefers-reduced-motion:no-preference){
  body.glass.talk:not(.alone) #chat:not(.asks,.tells):has(.say-line) {
    transition:opacity .16s,transform .16s,min-height .16s ease-out
  }
}
@media(max-width:759px) and (max-height:700px){
  body.glass.talk:not(.alone) #chat {grid-template-rows:auto minmax(0,1fr) auto auto;height:min(90dvh,max(52dvh,308px))}
  body.glass.talk:not(.alone) #tries {display:flex;padding-block:1px 5px}
}
`
const ink={
  water:['#76deff','M14 3 C12 11 4 15 5 21 C6 33 24 31 23 20 Q22 16 14 3 M9 21 Q9 25 14 26'],
  fire:['#ffab75','M14 29 C-1 25 10 11 10 10 Q10 14 14 15 Q17 10 14 3 C28 16 24 26 17 28 C20 22 16 19 15 18 Q15 22 11 23'],
  stone:['#efc087','M5 13 L12 5 20 8 24 20 17 28 7 25 5 13 12 16 20 8 M12 16 L17 28'],
  wind:['#9ef2d2','M3 13 C11 16 23 13 21 8 Q20 4 16 7 M2 17 C12 22 25 13 25 19 M6 22 C13 23 20 22 18 27 Q16 30 13 27'],
  light:['#ffed97','M14 2 Q15 15 25 16 Q15 17 14 30 Q13 17 3 16 Q13 15 14 2 M21 7 L23 5 M6 26 L8 24'],
  dark:['#d4acff','M19 4 C4 6 11 27 23 22 C13 36 0 24 5 12 Q8 4 19 4 M19 10 Q19 15 24 15 Q19 15 19 19 Q19 15 15 15 Q19 15 19 10'],
  sound:['#ffb3d8','M12 11 Q8 16 12 21 M17 8 Q24 16 17 24 M8 5 Q-1 16 8 27 M21 3 Q31 16 21 29 M14 15 L14 17'],
  time:['#abd2ff','M6 4 Q5 10 14 16 Q23 22 22 28 L6 28 Q5 22 14 16 Q23 10 22 4 Z M10 8 Q14 10 18 8 M11 25 L14 23 17 25'],
  seed:['#c0ed8c','M12 29 Q13 16 21 9 M15 19 Q11 6 25 4 Q25 17 15 19 M13 23 Q3 22 3 12 Q12 12 13 23'],
  thread:['#ffc6b0','M4 25 C-2 12 28 21 22 8 C16 -3 7 11 14 16 C29 29 2 35 6 21 C10 10 23 23 25 12']
}
const el=(name,text,cls)=>{
  const n=document.createElement(name)
  if(cls)n.className=cls
  if(text)n.textContent=text
  return n
}
function seal(root){
  const [color,d]=ink[root]
  if(!document.createElementNS)return el('span','','say-ink')
  const svg=k=>document.createElementNS('http://www.w3.org/2000/svg',k)
  const icon=svg('svg'),path=svg('path')
  icon.setAttribute('class','say-ink');icon.setAttribute('viewBox','0 0 28 32')
  icon.setAttribute('aria-hidden','true');icon.style.color=color
  path.setAttribute('d',d);icon.append(path)
  return icon
}
// A held Enter repeats the browser's default click. Leave all other
// keys alone, including the first native activation and focus movement.
function once(e){
  if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault()
}
function press(text,on){
  const b=el('button',text)
  b.type='button'
  b.addEventListener('keydown',once)
  b.addEventListener('click',on)
  return b
}
export function welcome(send,toLine){
  const tries=document.getElementById('tries')
  if(!tries)return
  document.head?.append(el('style',css))
  const choose=text=>{toLine?.();send(text)}
  const cues=['Wind push','My words','Word help'].map(text=>{
    const b=press(text,()=>choose(text))
    b.dataset.say=text
    return b
  })
  cues[0].className='say-cue'
  tries.prepend(...cues)
  // A nearby worker keeps the three replies. Leave the conversation
  // explicitly before showing any pages or sending a word to the street.
  if(toLine){
    const b=press('Word help',()=>{
      choose('Word help')
      // The previous button is hidden. Keep the same free choice under
      // the thumb, away from both the draft and the Wind push button.
      cues[2].focus()
    })
    b.className='say-aside'
    document.getElementById('talk')?.append(b)
  }
  return cues[0]
}
// An editable sentence in the same reply. Choosing a word is free. The
// one Speak press still goes through the ordinary reader and order queue.
function sentence(send,speaker){
  const line=el('div','','say-line'),marks=new Set()
  const form={root:'wind',second:null,verb:'push',marks:[]}
  let who,quoted,key
  const label=k=>k?k[0].toUpperCase()+k.slice(1):'+ Root'
  const parts=['root','second','verb']
  const words=parts.map(part=>{
    const b=press('',()=>{
      const list=part==='verb'?VERBS:part==='root'?ROOTS:[null,...ROOTS.filter(v=>v!==form.root)]
      form[part]=list[(list.indexOf(form[part])+1)%list.length]
      if(form.root===form.second)form.second=null
      write()
    })
    b.dataset.part=part
    return b
  })
  const accents=MARKS.map(k=>press(label(k),()=>{
    if(marks.has(k))marks.delete(k)
    else marks.add(k)
    write()
  }))
  const out=el('output'),say=press('Speak',()=>{
    const f=speaker(),cost=price(f,form)
    if(!cost||who!==f||cost>quoted){write(cost?'Light changed. Check again.':'');return}
    send('say '+key)
  })
  say.className='say-speak'
  out.setAttribute('aria-live','polite')
  out.setAttribute('aria-atomic','true')
  function write(hint=''){
    for(const [i,k] of parts.entries()){
      const b=words[i],value=form[k]
      b.textContent=label(value)
      b.style.color=ink[value]?.[0]??(value?'#cbfff0':'var(--soft)')
      b.setAttribute('aria-label',['Change root','Change second root','Change movement'][i]+', '+(value??'none'))
    }
    for(const [i,k] of MARKS.entries())accents[i].setAttribute('aria-pressed',String(marks.has(k)))
    form.marks=MARKS.filter(k=>marks.has(k))
    key=[form.root,form.second,form.verb,...form.marks].filter(Boolean).join(' ')
    who=speaker()
    quoted=price(who,form)
    const cost=quoted?'About '+amount(quoted):who?'Gather light first':'Wait until you land'
    const info=el('small',cost+' · '+(hint||effect(form)))
    out.replaceChildren(el('b',key),info)
    say.setAttribute('aria-label','Speak '+key+'. '+cost)
  }
  line.append(...words,...accents,out,say,press('Let it fade',()=>send('let it fade')))
  write()
  return line
}

export function lesson({put,note,send,speaker,tip}){
  const form='Start with fire, water, stone, wind, light, dark, sound, time, thread or seed. Ask it to push, hold, grow, split, carry, hide, mend or call.'
  const how='Try soft, sharp, slow, wide, many or last. A new pair shines. Repeat it and it thins.'
  const guard='Guard to catch. Lean to aim and release to return it. Keep guarding to let it fade. Say “no” to recall your own word.'
  const read='“My words” keeps what you discover.'+(speaker?' '+(tip||'Find a free Chimera nearby.')+' Try “/say velora”. You can teach it or say “no”.':'')
  if(!put||!send)return note([form,how,'Try “water split wide”.',guard,read].join(' '))
  const leaf=el('article','','say-leaf'),tries=el('div','','say-examples')
  for(const text of ['Water split wide','Seed grow','Fire hold'])tries.append(press(text,()=>send(text)))
  leaf.append(el('h3','Speak with light'))
  if(speaker)leaf.append(el('p','A new pair shines. An echo thins. Try wind hold wide to lift a flame.'))
  else leaf.append(el('p',form),el('p',how))
  leaf.append(tries,el('p',guard),el('small',read))
  if(speaker)leaf.append(el('h3','Make your own','say-make'),
    el('p','Change a root, add another or change the motion. Tap the accents you want.'),
    sentence(send,speaker))
  put(leaf)
  // The chat aligns a long reply at its first line on the next frame.
  // Keep the safe exit directly above Word help when this is still last.
  if(speaker)globalThis.requestAnimationFrame?.(()=>{
    const log=leaf.parentNode
    if(log?.lastChild===leaf)log.scrollTop=log.scrollHeight
  })
}

export function questionLine({text,latest,put,choose}){
  const line=el('article','','say-leaf'),options=el('div','','say-answer')
  const choices=[latest??'wind push',latest==='seed grow'?'water split':'seed grow']
  for(const key of choices){
    const label=key[0].toUpperCase()+key.slice(1)
    const b=press(label,()=>choose(key))
    b.setAttribute('aria-label','Teach '+key)
    options.append(b)
  }
  options.append(press('No thanks',()=>choose(null)))
  line.append(el('p',text),options)
  put(line)
  return ()=>options.remove()
}

export function showLeaf(book,turn,{put,note,send},from,open){
  const {rows,count,page}=book.leaf(turn,from)
  const empty='The first word you shape will land here.'
  if(!put)return note('My words · '+(rows.map(x=>[x.key,...x.names.map(n=>'“'+n.word+'” with '+n.who)].join(' · ')+' · '+x.detail+' · '+x.size).join(' / ')||empty))
  const leaf=open??el('article','','say-leaf'),title=el('h3','My words'),lines=el('ol')
  title.append(el('small',count>1?(page+1)+' / '+count:book.found===1?'1 discovery':book.found+' discoveries'))
  leaf.replaceChildren(title)
  if(!rows.length)leaf.append(el('p',empty))
  for(const r of rows){
    const row=el('li')
    row.append(seal(r.root),el('b',r.key),el('small',r.detail+' · '+r.size+(r.n>1?' · ×'+r.n:'')))
    if(send){
      const again=press('Speak',()=>{if(book.has(r.key))send('say '+r.key)})
      again.setAttribute('aria-label','Speak '+r.key)
      row.append(again)
    }
    for(const {word,who} of r.names){
      const name=el('div','','say-name')
      name.append(el('span','“'+word+'”'))
      if(send){
        const ask=press('Ask '+who,()=>{
          const current=book.recall(word)
          if(current?.key===r.key&&current.who===who&&book.has(r.key))send('/'+who+' '+word)
        })
        ask.setAttribute('aria-label','Ask '+who+' to speak '+word)
        name.append(ask)
      }
      row.append(name)
    }
    lines.append(row)
  }
  leaf.append(lines)
  let next
  if(count>1){
    const foot=el('footer')
    for(const [label,n] of [['Newer words',-1],['Older words',1]])if(page+n>=0&&page+n<count){
      const b=press(label,()=>showLeaf(book,n,{put,note,send},page,leaf))
      foot.append(b)
      if(!next||n===turn)next=b
    }
    leaf.append(foot)
  }
  if(!open)put(leaf)
  else{
    // Leave the reader at the same spot in chat with a page-turn under
    // their thumb. A second press can never land on a paid word by surprise.
    next?.focus({preventScroll:true})
    next?.scrollIntoView?.({block:'nearest',inline:'nearest'})
  }
}
