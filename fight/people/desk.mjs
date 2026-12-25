// Talking to somebody who is really building this. The talk button and the chat are the ones that are there: beside one of them the chat is theirs, everywhere else it is as before.
//
// Rule: what you say is a wish. It is kept as plain words, with who it was for and in which version, and nothing here or on the server carries it out.
// Rule: it is kept on this computer only. Where no such server answers, it stays in this browser, and the chat says so.
// Rule: a line that begins with / is for the game, also here.
export const MOST_WORDS=400,KEEPS=40,EVERY=20 // letters in a wish, wishes a browser keeps, s between two looks at the list
const SHELF='chimera.said',TOLD='chimera.told'
export const clean=s=>String(s??'').replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g,' ').replace(/\s+/g,' ').trim().slice(0,MOST_WORDS)
const CSS=`#tell{display:none;flex-direction:column;gap:7px;padding:4px 14px 10px}#chat.tells #tell{display:flex}#chat.tells #tries{display:none}#tell p{margin:0;font:400 14px/1.4 inherit;opacity:.85}#tell button{border:0;border-radius:16px;background:#453439c9;color:inherit;padding:8px 14px;min-height:40px;font:500 14px/1.25 inherit;text-align:left;cursor:pointer}#tell button:last-child{align-self:flex-start;min-height:32px;padding:5px 12px;background:none;opacity:.75}@media(max-height:519px){#tell{padding-bottom:6px;gap:5px}#tell button{min-height:34px;padding:5px 12px}}`
// folks: the street (page.mjs). at: where you are. by: which body is yours. home: does the server of this computer stand behind the page?
export function makeDesk({folks,at,by,note,you,doc=globalThis.document,store=null,get=(...a)=>fetch(...a),home=()=>typeof globalThis.chimeraKeep==='function',version='',now=()=>new Date().toISOString()}){
  let to=null,row=null,last=-1e9,busy=false,was='';const load=k=>{try{const v=JSON.parse(store?.getItem(k)??'[]');return Array.isArray(v)?v:[]}catch{return []}},save=(k,v)=>{try{store?.setItem(k,JSON.stringify(v.slice(-KEEPS)));return !!store}catch{return false}}
  const chat=()=>doc.getElementById('chat'),line=()=>doc.getElementById('line'),tell=()=>{if(row)return row;const css=doc.createElement('style');css.textContent=CSS;doc.head?.append(css);row=doc.createElement('div');row.id='tell';const talk=doc.getElementById('talk');talk.before(row);return row}
  // What is really being built just now. The server of this computer may have a newer list than the version you play.
  async function read(){
    for(const url of [...home()?['/__work.json']:[],new URL('../work.json',import.meta.url).href]){let v;try{const r=await get(url,{cache:'no-store'});if(!r.ok)continue;v=await r.json()}catch{continue}if(v===null)continue
      const odd=folks.build(v,load(TOLD));if(odd.length&&odd.join()!==was){was=odd.join();console.warn('Left out of the list of work:',odd.join(' | '))}if(folks.jobs.length)return true}
    return false
  }
  async function keep(said){
    if(home())try{const r=await get('/__keep',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({kind:'said',...said})});if(r.ok)return 'home'}catch{/* then it stays here */}
    return save(SHELF,[...load(SHELF),said])?'here':'lost'
  }
  function close(){if(!to)return;to=null;folks.life?.talk.end();const c=chat(),l=line();c?.classList.remove('tells');if(l&&l.dataset.was!==undefined)l.placeholder=l.dataset.was}
  function answers(list){const r=tell();r.replaceChildren();for(const [text,go,say] of list){const b=doc.createElement('button');b.type='button';b.textContent=text;if(say)b.dataset.say=text;b.addEventListener('click',go);r.append(b)}}
  const desk={
    get to(){return to?.job??null},close,read,
    board:()=>!!home(), // somebody reads it
    // Something somebody could not do for you (ask.mjs). It is kept the same way, as plain words. Gives: home, here or lost.
    wish(id,words){const w=clean(words);return w?keep({t:now(),id,words:w,place:at().map(v=>Math.round(v*10)/10),version:String(version).slice(0,40)}):Promise.resolve('lost')},
    // The chat opens or shuts. Beside somebody who builds it is theirs.
    open(on){
      if(!on||!folks.on||!folks.life?.talk){close();return false}const q=folks.life.talk(by(),at());if(!q){close();return false}
      to=q;const c=chat(),l=line();note(q.p.name+': '+q.line);c?.classList.add('tells');if(l){l.dataset.was??=l.placeholder;l.placeholder='Tell '+q.p.name+' something'}
      answers([...q.job.say.map(s=>[s,()=>desk.heard(s),true]),['Talk to the game instead',()=>close(),false]]);return true
    },
    // Something was said. True: it was for whoever stands before you.
    heard(text){
      if(!to||String(text).trim().startsWith('/'))return false;const words=clean(text);if(!words)return true
      const {job,p}=to,said={t:now(),id:job.id,words,place:at().map(v=>Math.round(v*10)/10),version:String(version).slice(0,40)};you(words);folks.life.talk.heard();answers([['Talk to the game instead',()=>close(),false]]);const l=line();if(l)l.placeholder='Anything else for '+p.name+'?'
      desk.last=keep(said).then(w=>{note(w==='home'?`${p.name} keeps it. Whoever really builds this reads it.`:w==='here'?`${p.name} keeps it, in this browser only. Nobody else can read it from here.`:'This browser keeps nothing, so it is not kept.');return w});return true
    },
    // Once in each picture. time: s
    step(time,on=true){
      if(to&&(!folks.life?.S.talk||!on))close() // they left, or you did
      if(time-last>EVERY&&!busy&&on){last=time;busy=true;read().finally(()=>{busy=false})
        const old=load(TOLD),more=(folks.life?.S.work??[]).filter(w=>w.told).map(w=>w.id+':'+w.told).filter(k=>!old.includes(k));if(more.length)save(TOLD,[...old,...more])}
    }
  }
  return desk
}
