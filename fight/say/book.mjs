// The book is a local witness. A page is earned by the fight's “speak”
// event, never by parsing a sentence or being told a new name.
import {readWords} from './words.mjs'

const KEY='chimera.say.1',PAGE=5
const notes={
  bend:'Bent a passing word',bent:'Turned by wind',
  cross:'Met another word',steam:'Raised steam',wall:'Met the city',hit:'Moved a body',
  split:'Divided in the air',hold:'Held a body',carry:'Gave light',mend:'Set a plate',
  home:'Came home',tug:'Moved a fragment',hide:'Caught a beam',well:'Fed a well',
  catch:'Caught in a guard',throw:'Thrown back',bat:'Turned by a blow'
}
const effects={
  push:'Flies along your aim',split:'Opens into a fan',grow:'Opens in a widening circle',
  carry:'Waits for an open hand',mend:'Seeks a missing plate',hide:'Veils the space ahead',
  call:'Bends back to you',hold:'Hangs in the air'
}
export const effect=q=>q.root==='wind'&&q.verb==='hold'?'Lifts a passing word':effects[q.verb]
export const amount=J=>J>=1e6?+(J/1e6).toFixed(2)+' MJ':J>=1e3?+(J/1e3).toFixed(1)+' kJ':Math.round(J)+' J'
const paid=J=>Number.isFinite(J)&&J>0&&J<=6e6
const printable=k=>{
  if(typeof k!=='string'||k.length>80)return false
  const a=readWords(k)
  return a&&!a.tiny&&a.key===k
}

// A fresh entry rewrites at most one small sheet. The spine changes only
// when a sheet is added or a name is taught. A damaged leaf can be skipped.
const PER=36
export function makeBook(store){
  const pages=new Map(),names=new Map(),sheets=[]
  let page=0,stamp=0,published=0,latest=null,top=null
  // Physical sheets stay put. The two links let a repeat come to the
  // front and a thumb turn five entries without copying every discovery.
  function remember(k,row){
    const old=pages.get(k)
    if(old){
      if(old.older)pages.get(old.older).newer=old.newer
      if(old.newer)pages.get(old.newer).older=old.older
      else latest=old.older
    }
    if(latest)pages.get(latest).newer=k
    row.newer=null;row.older=latest
    pages.set(k,row)
    latest=top=k;page=0
  }
  const at=i=>KEY+'.'+i
  function load(k){
    try{
      const raw=store?.getItem(k)
      return raw?.length<16384?JSON.parse(raw):null
    }catch{return null}
  }
  const spine=load(KEY),restored=[]
  if(Number.isInteger(spine?.sheets)&&spine.sheets>=0&&spine.sheets<=1600){
    published=spine.sheets
    for(let i=0;i<spine.sheets;i++){
      const list=load(at(i)),keys=[]
      sheets.push(keys)
      for(const r of Array.isArray(list)?list.slice(0,PER):[]){
        if(!Array.isArray(r))continue
        const [k,n,J,met,when]=r
        if(!printable(k)||!Number.isSafeInteger(n)||n<1||!Number.isSafeInteger(when)||when<0)continue
        if(!paid(J))continue
        keys.push(k);stamp=Math.max(stamp,when)
        restored.push([k,{n,J,met:typeof met==='string'&&Object.hasOwn(notes,met)?met:null,when,sheet:i}])
      }
    }
    restored.sort((a,b)=>a[1].when-b[1].when)
    for(const [key,row] of restored)remember(key,row)
    for(const r of Array.isArray(spine.names)?spine.names.slice(-64):[]){
      if(!Array.isArray(r))continue
      const [word,key,who]=r
      if(typeof word==='string'&&readWords(word)?.unknown===word&&printable(key)&&typeof who==='string'&&who.length<64)names.set(word,{key,who})
    }
  }
  function save(i){
    try{
      if(!store)return false
      if(i!==undefined)store.setItem(at(i),JSON.stringify(sheets[i].map(k=>{
        const p=pages.get(k)
        return [k,p.n,p.J,p.met,p.when]
      })))
      if(i===undefined||published!==sheets.length){
        store.setItem(KEY,JSON.stringify({sheets:sheets.length,names:Array.from(names,([k,p])=>[k,p.key,p.who])}))
        published=sheets.length
      }
      return true
    }catch{return false}
  }
  function enter(k){
    if(!sheets.length||sheets.at(-1).length>=PER)sheets.push([])
    sheets.at(-1).push(k)
    return sheets.length-1
  }
  return {
    get found(){return pages.size},
    get latest(){return latest},
    has:key=>pages.has(key),
    recall:word=>names.get(word),
    teach(word,key,who){
      if(names.size>=64&&!names.has(word))names.delete(names.keys().next().value)
      names.set(word,{key,who})
      return save()
    },
    forget(){
      const count=sheets.length
      pages.clear();names.clear();latest=top=null;page=stamp=published=sheets.length=0
      try{
        store?.removeItem(KEY)
        for(let i=0;i<count;i++)store?.removeItem(at(i))
        return true
      }catch{return false}
    },
    hear(e){
      if(e.tiny||!e.key)return
      const had=pages.get(e.key)
      if(e.part==='speak'&&paid(e.energy)&&printable(e.key)){
        const sheet=had?.sheet??enter(e.key)
        remember(e.key,{J:e.energy,n:(had?.n??0)+1,met:had?.met??null,when:++stamp,sheet})
        save(sheet)
      }else if(had&&Object.hasOwn(notes,e.part)&&had.met!==e.part){
        had.met=e.part
        save(had.sheet)
      }
    },
    leaf(turn=0,from=page){
      const count=Math.max(1,Math.ceil(pages.size/PAGE))
      const dest=Math.max(0,Math.min(count-1,turn?from+turn:0))
      if(dest<Math.abs(page-dest)){top=latest;page=0}
      const way=dest>page?'older':'newer'
      for(let i=0;i<PAGE*Math.abs(dest-page);i++)top=pages.get(top)[way]
      page=dest
      const rows=[]
      for(let key=top;key&&rows.length<PAGE;){
        const p=pages.get(key),aliases=[]
        for(const [word,v] of names)if(v.key===key)aliases.push({word,who:v.who})
        rows.push({names:aliases,key,root:key.split(' ')[0],detail:notes[p.met]??effect(readWords(key)),size:amount(p.J),n:p.n})
        key=p.older
      }
      return {page,count,rows}
    }
  }
}
