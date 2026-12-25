// What a post says, taken as text and nothing else.
//
//   read(text) -> {kind, words, lines, seed, text, says, cut, dropped:{names,links}}
//   kind: 'question' 'joke' 'list' 'cheer' 'talk' are places. 'hush' is a quiet place with no words in it.
//         'link' and 'none' are no place yet, and `says` is the line to show.
//   word: {text, filler, weight 0-255, caps, number, pause 0-6, mark, joined, line, sentence, part}
//   agree(reply, post) -> 0-255. 128 is neither, more is with it, less is against it.
//
// Rule: everything here. It never runs, opens, keeps or sends anything. The same words give the same answer everywhere,
//       so there is no clock, no dice and nothing that a browser words in its own way.
import {hurts} from './quiet.mjs'
export const MOST=1000,WIDE=14 // letters of a post that are read, and letters that stand on one line of a sign
const BOUND=MOST*12
const HTML=/<\/?[a-z!][^<>\n]{0,300}>/gi,ANSI=/\u001b\[[0-9;]{0,12}[A-Za-z]/g,UNSEEN=/[\p{Cc}\p{Cf}\p{Co}\p{Cs}]/gu
const MAIL=/[\p{L}\p{N}_.+-]{1,64}@[\p{L}\p{N}-]{1,63}(?:\.[\p{L}\p{N}-]{1,63}){1,4}/gu,NAME=/(?<!@)@+[\p{L}\p{N}_]{1,40}/gu
const LINKS=[/\b(?:https?|ftp):\/+\S*/gi,/\bwww\.\S+/gi,/(?<![\p{L}\p{N}@.-])(?:[a-z0-9-]{1,63}\.){1,4}[a-z]{2,12}\/\S*/giu,/(?<![\p{L}\p{N}@.-])[a-z0-9-]{1,63}\.(?:com|org|net|io|co|ai|dev|app|gg|ly|xyz|tv)(?![\p{L}\p{N}])/giu]
const COUNTS=/^[\d.,]+\s?[KMB]?\s+(?:views?|likes?|reposts?|retweets?|quotes?|bookmarks?|replies|reply|comments?|shares?)$/i,WHEN=/^\d{1,2}[:.]\d{2}\s?(?:am|pm)?\s*·.{0,60}$/i,CHROME=/^(?:replying to\b.*|show more|show this thread|translate post|quote|last edited.*)$/i
export function clean(raw){
  const dropped={names:0,links:0};let s=typeof raw==='string'?raw:'',cut=s.length>BOUND
  s=s.slice(0,BOUND).replace(ANSI,'').normalize('NFKC').slice(0,BOUND*2).replace(/\r\n?|[\u2028\u2029\u0085\u000b\u000c]/g,'\n').replace(/\t/g,' ').replace(UNSEEN,c=>c==='\n'?c:'').replace(/(\p{M}{2})\p{M}+/gu,'$1').replace(HTML,' ')
  // A post copied off a page brings its writer's name, the time and the counters along. None of that is the post.
  let lines=s.split('\n').map(l=>l.trim()).filter(Boolean)
  const by=lines.findIndex((l,i)=>i<3&&/^@[\p{L}\p{N}_]{1,40}(?:\s*·.{0,40})?$/u.test(l)),beside=lines.findIndex((l,i)=>i<2&&/^.{1,60}\s@[\p{L}\p{N}_]{1,40}\s*·\s*\S.{0,24}$/u.test(l))
  if(by>=0){const named=by>0&&lines[by-1].length<=50;dropped.names+=named?2:1;lines=lines.filter((_,i)=>i!==by&&!(named&&i===by-1))}
  else if(beside>=0){dropped.names+=2;lines=lines.filter((_,i)=>i!==beside)}
  lines=lines.filter(l=>!COUNTS.test(l)&&!WHEN.test(l)&&!CHROME.test(l))
  s=lines.join('\n').replace(MAIL,()=>(dropped.names++,' '));for(const l of LINKS)s=s.replace(l,()=>(dropped.links++,' '));s=s.replace(NAME,()=>(dropped.names++,' '))
  s=s.split('\n').map(l=>l.replace(/\s+/g,' ').replace(/ ([,.;])/g,'$1').trim()).filter(Boolean).join('\n')
  if(s.length>MOST){cut=true;const t=s.slice(0,MOST),at=Math.max(t.lastIndexOf(' '),t.lastIndexOf('\n'));s=(at>MOST*.6?t.slice(0,at):t).replace(/[\ud800-\udbff]$/,'')}
  return {text:s,cut,dropped}
}
// The small words that hold the others together. They light the street.
const small=new Set(('a an the and or but nor so yet if then than that this these those there here it its is am are was were be been being do does did done has have had having will would shall should can could may might must not no i me my mine we us our ours you your yours he him his she her hers they them their theirs who whom whose which what when where why how of to in on at by for from with without into onto over under about as up down out off again just very too also only own same all any both each few more most other some such because until while during before after above below between through im ive id ill youre youve youd youll hes shes theyre weve were wed well dont doesnt didnt isnt arent wasnt werent wont wouldnt cant couldnt shouldnt lets one '
  +'el la los las un una unos unas y o de del al en con por para que es son se su sus lo le les mi tu si no ni como mas pero '
  +'le les des du et ou au aux est sont ce cette ces je il elle nous vous ils elles ne pas qui dans sur pour par avec '
  +'der die das den dem ein eine einen und oder ist sind war nicht ich du er sie es wir ihr zu im am auf mit von für '
  +'os as um uma e em no na nos nas do da dos das não ').split(' ').filter(Boolean))
const CAST=/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]+$/u,JOINED=/[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\p{Script=Tibetan}]/u
const TOKEN=/(\p{N}+(?:[.,]\p{N}+)+)|([\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’-][\p{L}\p{N}][\p{L}\p{M}\p{N}]*)*)|(\p{Extended_Pictographic})|(\n)|([.,;:!?¿¡؟،؛…、。，—–]+| -+ )/gu
const ITEM=/^(?:(\d{1,2})[.):]\s*(?=\S)|([-*•·▪➤→✅☑]|\p{Extended_Pictographic})\s+)/u
const bare=t=>t.toLowerCase().replace(/[’'-]/g,'')
const fnv=(s,h=2166136261)=>{for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
const cutUp=(t,n,most=99)=>{const c=[...t],o=[];for(let i=0;i<c.length&&o.length<most;i+=n)o.push(c.slice(i,i+n).join(''));return o}
const LAUGH=/(?:^|[^\p{L}])(?:(?:ha|he|ja){2,}h?|lol|lmao|rofl|jk)(?![\p{L}])|[😂🤣😆😹]/iu
const SETUP=/^(?:why (?:did|was|were|cant|can't|don't|dont) .{4,90}\?|knock[, ]+knock|what do you call .{3,90}\?|what did .{3,60} say to .{3,60}\?|how many .{3,60} does it take .{3,60}\?|did you hear (?:about|the one) |whats? (?:is )?the difference between .{3,90}\?)/i
const nothing=(kind,says,c)=>({kind,says,words:[],lines:[],seed:0,cut:c.cut,dropped:c.dropped})
export function read(raw){
  const c=clean(raw),{text}=c
  if(!/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(text))return c.dropped.links?nothing('link','That is a link. Copy the words of the post and paste them here, and the town grows from them.',c):nothing('none','Paste the words of a post first.',c)
  if(hurts(text))return {...nothing('hush','This one is a quiet garden. Its words stay off the signs.',c),seed:fnv('hush')^fnv(text.replace(/\s+/g,' '))}
  const rows=text.split('\n').map(l=>{const m=ITEM.exec(l),rest=m?l.slice(m[0].length):l;return m&&/[\p{L}\p{N}]/u.test(rest)?{mark:m[1]??'•',text:rest}:{mark:null,text:l}}),items=rows.filter(r=>r.mark).length
  const words=[],lines=[];let sentence=0,asks=0,bangs=0,ended=0,lastEnd=null
  rows.forEach((row,line)=>{lines.push({mark:row.mark,from:words.length});let open=false
    const last=()=>words[words.length-1],end=(p,mark)=>{const w=last();if(!w||w.line!==line||w.pause>=p)return;w.pause=p;if(mark)w.mark=mark;if(p>=3&&open){open=false;sentence++;ended++;lastEnd=mark;if(mark==='?')asks++;if(mark==='!')bangs++}}
    for(const m of row.text.matchAll(TOKEN)){
      if(m[5]!==undefined){const t=m[5];if(/[?؟]/.test(t))end(3,'?');else if(/!/.test(t))end(3,'!');else if(/…|\.\./.test(t))end(4,'…');else if(/[.。]/.test(t))end(3,'.');else if(/[;:—–؛]| -/.test(t))end(2,null);else if(/[,、，،]/.test(t))end(1,null);continue}
      const t=m[1]??m[2]??m[3],cast=CAST.test(t),bits=cast?cutUp(t,4):[...t].length>WIDE?cutUp(t,WIDE,4):[t];open=true
      bits.forEach((b,i)=>words.push({text:b,filler:false,weight:0,caps:false,number:null,pause:0,mark:null,joined:JOINED.test(b),line,sentence,part:cast?0:i,face:m[3]!==undefined}))
    }
    if(row.text)end(line===rows.length-1?6:5,null)})
  if(!words.length)return nothing('none','Paste the words of a post first.',c)
  const lastWord=words[words.length-1];if(lastWord.pause<3)lastWord.pause=6
  // How much each word carries.
  const lettered=words.filter(w=>/\p{Lu}|\p{Ll}/u.test(w.text)),up=w=>[...w.text].length>1&&w.text===w.text.toUpperCase()&&w.text!==w.text.toLowerCase(),shouted=lettered.filter(up).length,all=shouted>lettered.length*.6&&lettered.length>3,times=new Map()
  for(const w of words)times.set(bare(w.text),(times.get(bare(w.text))??0)+1)
  const carries=w=>w.caps||w.face||w.number!==null||w.part>0||!small.has(bare(w.text))&&!(/^\p{Script=Latin}+$/u.test(w.text)&&[...w.text].length<2)
  for(const w of words){w.caps=!all&&up(w);const n=/^\p{Nd}+(?:,\p{Nd}{3})*(?:\.\p{Nd}+)?$/u.test(w.text)?Number(w.text.replace(/,/g,'')):NaN;if(Number.isFinite(n))w.number=n;w.filler=!carries(w)}
  if(words.every(w=>w.filler))for(const w of words)w.filler=[...w.text].length<Math.max(...words.map(q=>[...q.text].length)) // only small words: the longest of them are the post
  const heavy=words.filter(w=>!w.filler),tail=new Map();for(const w of heavy)tail.set(w.sentence,w)
  for(const w of words)w.weight=w.filler?10:Math.min(255,60+Math.min(60,[...w.text].length*8)+(w.caps?70:0)+(w.number!==null?30:0)+(tail.get(w.sentence)===w?30:0)+(w.mark==='!'?40:w.mark==='?'?20:0)+(w===heavy[heavy.length-1]?20:0)+(times.get(bare(w.text))>1?25:0))
  const short=lines.length>=4&&words.length/lines.length<=6
  const kind=items>=2||short?'list':LAUGH.test(text)||SETUP.test(text)&&ended>=2&&words.length<=45?'joke':bangs>=Math.max(1,ended/2)&&(bangs>=2||shouted>=2)&&lastEnd!=='?'?'cheer':lastEnd==='?'||asks>=Math.max(1,ended/2)?'question':'talk'
  lines.forEach((l,i)=>{l.to=lines[i+1]?.from??words.length})
  const seed=fnv(kind+'|'+words.map(w=>w.text+'/'+w.pause+(w.mark??'')).join(' ')+'|'+lines.map(l=>l.from+(l.mark??'')).join())
  return {kind,says:'',words,lines,seed,text,cut:c.cut,dropped:c.dropped}
}
const WITH=new Set('yes yeah yep yup agree agreed agrees true truth exactly right correct same love loved good great absolutely definitely indeed perfect beautiful totally certainly sí si oui ja sim 👍 ❤ 💯 🙌 👏'.split(' ')),AGAINST=new Set('no nope wrong false disagree disagreed never bad terrible nonsense hate untrue incorrect doubt silly rubbish however actually nein non não 👎 🙄'.split(' ')),NOT=new Set('not dont doesnt didnt isnt arent wasnt cant couldnt wont wouldnt hardly'.split(' '))
export function agree(reply){
  let s=0,flip=0;const w=(reply?.words??[]).map(q=>bare(q.text))
  w.forEach((t,i)=>{if(NOT.has(t)){flip=3;return}const v=WITH.has(t)?1:AGAINST.has(t)?-1:0;if(v){s+=v*(flip>0&&!(t==='agree'&&w[i+1]==='more')?-1:1)}flip--})
  return 128+Math.round(127*s/(1+Math.abs(s)))
}
// How many of the words that carry it a reply shares with the post.
export function shares(reply,post){const own=new Set((post?.words??[]).filter(w=>!w.filler).map(w=>bare(w.text)));return new Set((reply?.words??[]).filter(w=>!w.filler&&own.has(bare(w.text))).map(w=>bare(w.text))).size}
