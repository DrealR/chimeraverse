// Free practice as people see it: the name of a move beside your body, your last presses along the bottom, the chain, what you found and one thing you have not.
// What counts is in padplay.mjs. Whoever teaches in a place of their own can use both: makePlay(), makePlayShow(), and paint it once a picture.
import {glyph,drawing,light} from './padview.mjs'
import {COMBOS,keysOf,partner,LINK} from './padplay.mjs'
const doc=globalThis.document,LEAN=Object.freeze({up:'stick up',down:'stick down',side:'stick to the side'})
const CSS=`
.padplay{position:absolute;inset:0;z-index:5;pointer-events:none;color:var(--ink)}.padplay p{margin:0}
.padplay .move{position:absolute;left:0;top:0;max-width:240px;padding:8px 13px;border-radius:13px;background:#1b1417d9;opacity:0}.padplay .move.on{opacity:1}.padplay .move b{display:block;font:400 21px/1.15 var(--place)}.padplay .move span{color:var(--soft);font-size:14px;line-height:1.3}
.padplay .side{position:absolute;left:18px;top:18px;width:min(286px,calc(100% - 36px));padding:14px 17px;border-radius:17px;background:#1b1417d9;display:grid;gap:7px}.padplay .side h2{margin:0;font:400 21px/1.15 var(--place)}.padplay .side p{color:var(--soft);font-size:14px;line-height:1.4}.padplay .side .keys{color:var(--ink)}
.padplay .low{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);display:grid;justify-items:center;gap:8px;max-width:calc(100% - 36px)}.padplay .chain{font:400 25px/1.15 var(--place);min-height:1.2em;text-shadow:0 1px 8px #000b}.padplay .chain.new{color:var(--aster)}
.padplay .row{display:flex;gap:6px;min-height:34px;padding:6px 12px;border-radius:13px;background:#1b1417b3}.padplay .row:empty{visibility:hidden}.padplay .keys{display:flex;flex-wrap:wrap;gap:5px 9px;align-items:center}.padplay .keys span{display:inline-flex;gap:4px;align-items:center}
.padplay .mini{position:absolute;right:18px;bottom:18px;width:190px;opacity:.94}.padplay .mini .draw{width:100%;height:auto}
.practising :is(#util,#low,#caption,#mark,#stray,#padkeys){visibility:hidden}
@media(max-width:759px){.padplay .mini{width:112px;bottom:74px;right:10px}.padplay .side{left:10px;top:10px;padding:10px 13px}.padplay .low{bottom:10px}}
`
const plain=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
// The buttons of one combo, as signs.
export const drawnKeys=(c,kind)=>keysOf(c).map(q=>`<span>${q.keys.map(k=>glyph(k,kind)).join('')}${q.lean?`<small>${LEAN[q.lean]}</small>`:''}</span>`).join('')
export function makePlayShow({root,marks=id=>[],title='Practice'}){
  const el=(tag,cls)=>{const e=doc.createElement(tag);if(cls)e.className=cls;return e},box=el('div','padplay'),style=el('style'),name=el('p','move'),side=el('div','side'),low=el('div','low'),chain=el('p','chain'),row=el('div','row keys'),mini=el('div','mini');let kind='',was={},fresh=0
  style.textContent=CSS;doc.head.append(style);low.append(chain,row);box.append(side,name,low,mini);root.append(box);doc.body.classList.add('practising');chain.setAttribute('aria-live','polite')
  const put=(key,e,html)=>{if(was[key]===html)return;was[key]=html;e.innerHTML=html} // the page is touched only when a word changes
  return {
    get text(){return Object.values(was).join('\n').replace(/<svg.*?<\/svg>/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()},
    // at: where your body is in the picture, in pixels, or null. speed: how fast the fight goes. news: a combo found in this picture.
    paint(play,{at=null,live=null,kind:k='play',speed=1,news=null,dt=1/60,wide=1280,tall=720}={}){
      if(k!==kind){kind=k;was={};mini.innerHTML=drawing(kind)}light(mini,live)
      const s=play.shown;put('move',name,s?`<b>${plain(s.name)}</b><span>${plain(s.line)}</span>`:was.move??'');name.classList.toggle('on',!!s&&!!at)
      if(at){const x=Math.min(wide-256,Math.max(12,at.x+46)),y=Math.min(tall-170,Math.max(12,at.y-52));name.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`}
      if(news)fresh=1.6;else fresh=Math.max(0,fresh-dt);const c=play.chain;chain.classList.toggle('new',fresh>0);put('chain',chain,c?`${c.name?plain(c.name)+' · ':''}${c.count} in a row${c.hits>1?`, ${c.hits} hits`:''}`:'')
      put('row',row,play.row.map(q=>marks(q.id).map(b=>glyph(b,kind)).join('')).filter(Boolean).map(h=>`<span>${h}</span>`).join(''))
      const n=play.found.length,next=play.next;put('side',side,`<h2>${plain(title)}</h2><p>Press anything. The one in front of you holds still.</p><p>${n?`Found ${n} of ${COMBOS.length}: ${play.found.map(q=>plain(q.name)).join(', ')}.`:`${COMBOS.length} combos to find.`}</p>${next?`<p>Not found yet: ${plain(next.name)}</p><p class="keys">${drawnKeys(next,kind)}</p>`:'<p>You found them all.</p>'}<p class="keys">${glyph(9,kind)} every move, end${speed===null?'':` · ${glyph(12,kind)}${glyph(13,kind)} speed ${Math.round(speed*100)}%`}</p>`)
    },
    remove(){box.remove();style.remove();doc.body.classList.remove('practising')},
  }
}
// The partner: holds still, gets up whole by themselves, and comes back when they flew off, to a place you stood on yourself, so never into a wall.
// law: the fight. you, them: the two bodies. settle: gives both their blades back. placed: tells the page that a body jumped.
export function makePartner({settle=()=>{},placed=()=>{}}={}){
  let first=null,trail=[],looked=0
  const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
  return {
    tick(s,you,them,quiet,dt){
      s.minds[them.i]=false;if(s.phase!=='fight')return null;first??=them.armour.cells.slice()
      if(!trail.length||len(trail.at(-1),you.x)>5){trail.push([...you.x]);if(trail.length>24)trail.shift()}
      if((looked-=dt)>0||quiet<LINK||you.hold||them.hold||them.heldBy?.length||you.heldBy?.length)return null;looked=.4
      let whole=0;first.forEach((v,i)=>{if(them.armour.cells[i]===v)whole++});const need=partner({down:them.down,far:len(you.x,them.x),whole:whole/first.length,quiet});if(!need)return null
      first.forEach((v,i)=>{them.armour.cells[i]=v});them.chips.length=0;them.down=0;them.sore=0;them.charge=4e7
      if(need==='back'){const spot=trail.findLast(x=>len(x,you.x)>4&&len(x,you.x)<40)??[you.x[0],you.x[1]+3,you.x[2]];settle();them.x=[...spot];them.v=[0,0,0];them.p=[0,0,0];placed()}
      return need
    }
  }
}
