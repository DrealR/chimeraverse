// Everything in a fight keeps a diary: what it was, and since when.
//
//   const book=makeDiary();  book.note([fight],120,{skip});  …the fight goes on…  book.note([fight],180);  book.back(120)
//
// Rule: a fight is a web of a few thousand things, and between two looks most of them did not move. So nothing is written down
// twice. Whoever looks the same as last time gets no new line, and whatever hangs on them is known already (`kids`).
// Rule: nothing is ever swapped for a new one (kept.mjs). Going back means every thing gets its own line of that moment, in place.
// Rule: what cannot change (a frozen thing, a rule without a memory) has no line, and only what hangs on it is looked at.
// Lines are never changed once they are written, so many moments share them. No page, no clock and no dice.
import {writers} from './kept.mjs'
const PAGE=1024,LIST=1,THING=2,MAP=3,SET=4,ROW=5,LONG=6,NOTHING=Object.freeze([]),NEVER=-Infinity
const plain=o=>{const p=Object.getPrototypeOf(o);return p===Object.prototype||p===null}
const web=v=>v!==null&&(typeof v==='object'||typeof v==='function')
const same=(a,b)=>{const n=a.length;if(n!==b.length)return false;for(let i=0;i<n;i++)if(!Object.is(a[i],b[i]))return false;return true}
const wide=o=>o.byteOffset%4===0&&o.byteLength%4===0?new Uint32Array(o.buffer,o.byteOffset,o.byteLength>>2):null
// Bits, not numbers, so −0 and 0 are two different things. Sixteen words at a time: that many differences are one question.
function flat(a,b,at){
  const n=a.length,m=n&~15;let i=0
  for(;i<m;i+=16){const j=at+i
    if(((a[i]^b[j])|(a[i+1]^b[j+1])|(a[i+2]^b[j+2])|(a[i+3]^b[j+3])|(a[i+4]^b[j+4])|(a[i+5]^b[j+5])|(a[i+6]^b[j+6])|(a[i+7]^b[j+7])|(a[i+8]^b[j+8])|(a[i+9]^b[j+9])|(a[i+10]^b[j+10])|(a[i+11]^b[j+11])|(a[i+12]^b[j+12])|(a[i+13]^b[j+13])|(a[i+14]^b[j+14])|(a[i+15]^b[j+15]))!==0)return false}
  for(;i<n;i++)if(a[i]!==b[at+i])return false
  return true
}
// A page with nothing on it. Most of a long list is that: the air over a town. It is not kept, only that there is nothing (0), and it is looked at alone.
function bare(b,at,n){
  const m=at+(n&~15);let j=at
  for(;j<m;j+=16)if((b[j]|b[j+1]|b[j+2]|b[j+3]|b[j+4]|b[j+5]|b[j+6]|b[j+7]|b[j+8]|b[j+9]|b[j+10]|b[j+11]|b[j+12]|b[j+13]|b[j+14]|b[j+15])!==0)return false
  for(;j<at+n;j++)if(b[j]!==0)return false
  return true
}
const thing=(o,keys,v)=>{let i=0;const n=keys.length;for(const k in o){if(i>=n||k!==keys[i]||!Object.is(o[k],v[i]))return false;i++}return i===n} // a plain thing, without making a list of its names

// Where two long lists of the same length are not the same.
export function unlike(a,b){
  const out=[],n=a.length,x=wide(a),y=wide(b),each=x&&y?64/a.BYTES_PER_ELEMENT:n||1
  for(let i=0;i<n;i+=each){if(x&&y&&i+each<=n){const j=i/each*16;if(flat(x.subarray(j,j+16),y,j))continue}for(let k=i;k<Math.min(n,i+each);k++)if(a[k]!==b[k])out.push(k)}
  return out
}

export function makeDiary(){
  let all=new Map(),gone=[],turn=0,todo=[],count=0,turn_=0 // turn_: the moment of this look. all: what is part of the fight now. gone: [{last,list}], what is not any more, by the last moment it was seen in
  // e: one thing. line: how it is, since the moment t. was: the lines before that, [t,line,t,line…], or null. kids: what hangs on it now. turn: the last walk that came by. last: the last moment it was part of the fight.
  const know=o=>{let e=all.get(o);if(!e){e={o,t:NEVER,line:null,was:null,kids:NOTHING,turn:0,last:NEVER,born:turn_,fixed:false};all.set(o,e)}return e}
  const go=e=>{if(e.turn!==turn){e.turn=turn;todo.push(e)}}
  const hang=(list,skip,more)=>{let kids=null;for(const l of more?[list,...more]:[list])for(let i=0;i<l.length;i++){const v=l[i];if(web(v)&&!skip?.has(v))(kids??=[]).push(know(v))}return kids??NOTHING}
  // A line, or the last one when nothing is different. Null: this cannot change.
  function look(e,was,skip){
    const o=e.o,shown=writers(o)
    if(shown)return hides(e,o,shown,was,skip)
    if(typeof o==='function'){e.fixed=true;return null}
    if(Array.isArray(o)){
      if(was!==null&&was!==undefined&&same(was.v,o)&&!was.gaps)return was
      e.kids=hang(o,skip);if(Object.isFrozen(o)){e.fixed=true;return null}
      return {kind:LIST,v:o.slice(),gaps:o.includes(undefined)&&Object.keys(o).length!==o.length}
    }
    if(ArrayBuffer.isView(o))return row(o,was)
    if(o instanceof Map){if(was&&pairs(o,was.v))return was;const v=[...o].flat();e.kids=hang(v,skip);return {kind:MAP,v}}
    if(o instanceof Set){if(was&&ones(o,was.v))return was;const v=[...o];e.kids=hang(v,skip);return {kind:SET,v}}
    if(was&&thing(o,was.keys,was.v))return was
    if(!plain(o)){e.fixed=true;return null}
    const keys=Object.keys(o),v=new Array(keys.length);for(let i=0;i<keys.length;i++)v[i]=o[keys[i]]
    e.kids=hang(v,skip);if(Object.isFrozen(o)){e.fixed=true;return null}
    return {kind:THING,keys:was&&same(was.keys,keys)?was.keys:keys,v}
  }
  const pairs=(o,v)=>{if(o.size*2!==v.length)return false;let i=0;for(const [a,b] of o){if(!Object.is(a,v[i])||!Object.is(b,v[i+1]))return false;i+=2}return true}
  const ones=(o,v)=>{if(o.size!==v.length)return false;let i=0;for(const a of o)if(!Object.is(a,v[i++]))return false;return true}
  // Something that remembers inside its own function (kept.mjs `keep`): what it says, and beside it what one can see.
  function hides(e,o,shown,was,skip){
    const says=shown.map(h=>h.read()),told=says.map(t=>t.set),held=says.map(t=>t.held);let line=null,sees=NOTHING
    if(typeof o==='object'){
      const mine=was??null
      if(Array.isArray(o)){sees=o;line=Object.isFrozen(o)?null:mine?.kind===LIST&&!mine.gaps&&same(mine.v,o)?mine:{kind:LIST,v:o.slice(),gaps:o.includes(undefined)&&Object.keys(o).length!==o.length}}
      else if(ArrayBuffer.isView(o))line=row(o,mine)
      else if(o instanceof Map){sees=[...o].flat();line=mine&&same(mine.v,sees)?mine:{kind:MAP,v:sees}}
      else if(o instanceof Set){sees=[...o];line=mine&&same(mine.v,sees)?mine:{kind:SET,v:sees}}
      else if(plain(o)){const keys=Object.keys(o).filter(k=>'value' in Object.getOwnPropertyDescriptor(o,k));sees=keys.map(k=>o[k]);line=Object.isFrozen(o)?null:mine?.keys&&same(mine.keys,keys)&&same(mine.v,sees)?mine:{kind:THING,keys,v:sees}} // what a maker hands out may work its answer out when asked
    }
    const like=(a,b)=>!!a&&a.length===b.length&&b.every((l,i)=>same(a[i],l))
    if(was&&(line===was||line===null&&was.kind===0)&&like(was.told,told)&&like(was.held,held)&&(line||same(was.sees,sees)))return was
    e.kids=hang(sees,skip,[...told,...held]);return {...line??{kind:0},told,held,sees:line?null:sees}
  }
  function row(o,was){
    const words=wide(o)
    if(o.length<=PAGE){if(was?.kind===ROW&&was.v.length===o.length&&(words?flat(words,wide(was.v),0):same(was.v,o)))return was;return {kind:ROW,v:o.slice()}}
    const n=Math.ceil(o.length/PAGE),v=new Array(n),old=was?.kind===LONG?was.v:null,size=o.BYTES_PER_ELEMENT;let every=!!old
    for(let p=0;p<n;p++){const from=p*PAGE,to=Math.min(o.length,from+PAGE),at=from*size/4,m=(to-from)*size/4,q=old?.[p];
      if(q===0?bare(words,at,m):q&&(words?flat(q.words,words,at):same(q.list,o.subarray(from,to)))){v[p]=q;continue}
      every=false;if(q!==0&&words&&bare(words,at,m)){v[p]=0;continue}const list=o.slice(from,to);v[p]={list,words:words?wide(list):null}}
    return every?was:{kind:LONG,v}
  }
  const put=(o,l)=>{
    if(l.told)writers(o).forEach((h,i)=>h.write(l.told[i]))
    const v=l.v;switch(l.kind){
      case LIST:{const n=v.length;if(l.gaps){o.length=0;for(const i of Object.keys(v))o[i]=v[i];o.length=n}else{if(o.length>n)o.length=n;for(let i=0;i<n;i++)o[i]=v[i]}break}
      case ROW:o.set(v);break
      case LONG:for(let p=0;p<v.length;p++)if(v[p]===0)o.fill(0,p*PAGE,Math.min(o.length,(p+1)*PAGE));else o.set(v[p].list,p*PAGE);break
      case MAP:o.clear();for(let i=0;i<v.length;i+=2)o.set(v[i],v[i+1]);break
      case SET:o.clear();for(const x of v)o.add(x);break
      case THING:{if(!l.told&&thing(o,l.keys,v))break;const now=Object.keys(o);if(l.keys.length!==now.length||l.told||!same(l.keys,now)){const mine=new Set(l.keys);for(const k of now)if(!mine.has(k)&&'value' in Object.getOwnPropertyDescriptor(o,k))delete o[k];if(!l.told&&!same(l.keys,Object.keys(o)))for(const k of l.keys)delete o[k]}for(let i=0;i<l.keys.length;i++)o[l.keys[i]]=v[i]}
    }
  }
  const at=(e,t)=>{if(e.t<=t)return e.line;const w=e.was;if(w)for(let i=w.length-2;i>=0;i-=2)if(w[i]<=t)return w[i+1];return null}
  return {
    // How everything is at moment t. Moments come in order. The same one again takes the place of what was written for it.
    note(roots,t,{skip=null,oldest=NEVER}={}){
      turn++;turn_=t;todo=[];count=0;for(const o of roots)if(web(o)&&!skip?.has(o))go(know(o))
      while(todo.length){
        const e=todo.pop();count++;e.last=t
        if(!e.fixed){const was=e.line,l=look(e,was,skip)
          if(l!==null&&l!==was){if(was&&e.t!==t)(e.was??=[]).push(e.t,was);e.t=t;e.line=l}
          const w=e.was;if(w){let k=0;while(k<w.length&&(k+2<w.length?w[k+2]:e.t)<=oldest)k+=2;if(k===w.length)e.was=null;else if(k)w.splice(0,k)}
        }
        const kids=e.kids;for(let i=0;i<kids.length;i++)if(kids[i].turn!==turn)go(kids[i])
      }
      if(count<all.size){const was=new Map();for(const e of all.values())if(e.turn!==turn){all.delete(e.o);if(e.last>=oldest&&e.last>NEVER){const l=was.get(e.last);if(l)l.push(e);else was.set(e.last,[e])}}for(const [last,list] of was)gone.push({last,list});gone.sort((a,b)=>a.last-b.last)}
      let k=0;while(k<gone.length&&gone[k].last<oldest)k++;if(k)gone.splice(0,k) // nobody can go back to a moment they were in
      return count
    },
    back(t){
      const set=e=>{if(!e.fixed&&e.last>=t){const l=at(e,t);if(l)put(e.o,l)}}
      for(const q of gone)if(q.last>=t)for(const e of q.list)set(e);for(const e of all.values())set(e)
    },
    // What came after t did not happen.
    drop(t){
      const cut=e=>{while(e.line&&e.t>t){const w=e.was;if(!w){e.line=null;break}e.line=w.pop();e.t=w.pop();if(!w.length)e.was=null}if(e.last>t)e.last=e.line||e.born<=t?t:NEVER;return e.line!==null||e.fixed&&e.born<=t}
      for(const e of all.values())if(!cut(e))all.delete(e.o)
      while(gone.length&&gone.at(-1).last>t)for(const e of gone.pop().list)if(cut(e)&&!all.has(e.o))all.set(e.o,e)
    },
    clear(){all=new Map();gone=[]},
    get size(){return gone.reduce((n,q)=>n+q.list.length,all.size)},get now(){return all.size},
    // How many bytes it holds, counting a shared line once.
    get weight(){const seen=new Set();let n=0;for(const e of [...gone.flatMap(q=>q.list),...all.values()]){n+=130+(e.was?.length??0)*8;for(const l of [e.line,...(e.was??[]).filter(q=>typeof q==='object')]){if(!l||seen.has(l))continue;seen.add(l);n+=48;if(l.kind===ROW)n+=l.v.byteLength;else if(l.kind===LONG){n+=l.v.length*8;for(const p of l.v)if(p&&!seen.has(p)){seen.add(p);n+=p.list.byteLength+200}}else if(l.v)n+=l.v.length*8+(l.keys&&!seen.has(l.keys)?(seen.add(l.keys),l.keys.length*8):0);if(l.told)for(const q of l.told)n+=q.length*8+16}}return n}
  }
}
