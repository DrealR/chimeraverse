// Pretend windows around the order law, with a world that is one number: it remembers everything that ever happened to it, in order.
import {makePeer} from './law.mjs'
import {pretend} from './pretend.mjs'
const mix=(h,t)=>{for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);return h>>>0}
export function toy({calm=()=>true}={}){let h=2166136261,n=0;return {get n(){return n},live(s){h=mix(h,JSON.stringify([s.hands,s.words]));n++},copy:()=>calm(n)?{world:{h,n},sum:h}:null,put(w,sum){if(!Number.isInteger(w.h)||w.h!==sum)return false;h=w.h;n=w.n;return true},sum:()=>h,spoil(){h=mix(h,'spoiled')}}}
export const IDS=['aaaaaa1','bbbbbb2','cccccc3','dddddd4','eeeeee5']
export function room({every=1,...opts}={}){ // every: how often the worlds are compared, in steps
  const net=pretend(opts),all=[],truth=new Map(),wrong=[]
  // press(tick): what this one does. A window lives 2 steps a picture, 60 pictures a second.
  function open(id,{press=t=>({move:[Math.sin(t/9+id.charCodeAt(0)),0,1],...(t%40===7?{power:'beam'}:null)}),world=toy(),birth='same',per=2}={}){
    const way=net.end(),w={id,world,shown:true,open:true,did:[],sums:new Map,said:[],press,k:0,per}
    w.peer=makePeer({id,birth,bodies:2,send:m=>way.send(m),world:{copy:()=>world.copy(),put:(c,s)=>world.put(c,s),sum:()=>world.sum(),nudge(){w.turn()}},say:(what,more)=>w.said.push([what,more])})
    w.turn=()=>{w.k++;const mine=w.peer.seats();w.peer.tick(net.now(),[0,1].map(b=>mine.includes(b)?press(w.k):null),w.wish?.splice(0)??[]);let s;while((s=w.peer.take())){world.live(s);w.did.push(s);w.peer.lived();if(s.n%every)continue;const h=world.sum();w.sums.set(s.n,h);if(!w.free){if(truth.has(s.n)&&truth.get(s.n)!==h)wrong.push([id,s.n]);else truth.set(s.n,h)}}}
    w.wish=[];way.on(m=>{if(w.open)w.peer.hear(m,net.now())})
    w.picture=()=>{if(!w.open||!w.shown)return;for(let i=0;i<w.per;i++)w.turn();w.peer.flush(net.now())}
    w.hide=()=>{w.shown=false;w.peer.hide(true,net.now())};w.show=()=>{w.shown=true;w.peer.hide(false,net.now())}
    w.close=(quiet=false)=>{if(!quiet)w.peer.leave(net.now());w.open=false;way.close();const far=Math.max(0,...all.filter(q=>q.open).map(q=>q.peer.n()));for(const k of truth.keys())if(k>far)truth.delete(k)} // what only a closed window saw is nobody's any more // quiet: it is simply gone, without a word
    all.push(w);return w
  }
  const go=(seconds,each)=>{for(let i=0;i<seconds*60;i++){net.go(1000/60);for(const w of all)w.picture();each?.(i)}}
  const join=(w,seconds=1.5)=>{w.peer.look(net.now());go(.2);const o=w.peer.offers()[0];if(!o)return false;w.peer.join(o.w,net.now());go(seconds);return ['in','keeper'].includes(w.peer.state())}
  // Everybody who is in: how far they are, and whether the same step means the same world.
  const even=()=>{const live=all.filter(w=>w.open&&['in','keeper'].includes(w.peer.state()));return {wrong:wrong.length,spread:Math.max(...live.map(w=>w.peer.n()))-Math.min(...live.map(w=>w.peer.n())),keepers:live.filter(w=>w.peer.state()==='keeper').length,windows:live.length}}
  // At the last step that all of them have lived: is it the same world?
  const agree=()=>{const live=all.filter(w=>w.open&&['in','keeper'].includes(w.peer.state())),n=Math.floor(Math.min(...live.map(w=>w.peer.n()))/every)*every;return new Set(live.map(w=>w.sums.get(n))).size===1}
  return {net,open,go,join,even,agree,all,truth,wrong}
}
