// Many random stories: windows come, go, sleep and hide while the way between them is bad. At the end it has to be one world.
//   node storm.test.mjs          sixty stories     node storm.test.mjs 1 400     as many as you like
import test from 'node:test'
import assert from 'node:assert/strict'
import {room,IDS} from './rig.mjs'
const FROM=+process.argv[2]||1,TO=+process.argv[3]||60,ROUGH=[{late:[1,1],lose:0,twice:0},{late:[1,40],lose:.03,twice:.1},{late:[1,120],lose:.1,twice:.2}]
export function story(seed){
  let x=seed*7919|0;const d=n=>{x=Math.imul(x^x>>>15,2246822519)+1013904223|0;x^=x>>>13;return (x>>>0)%n}
  const rough=seed%3,r=room({seed,...ROUGH[rough]}),told=[],a=r.open(IDS[0]);a.peer.share([0],0);r.go(.5);let k=1
  const alive=()=>r.all.filter(w=>w.open&&['in','keeper'].includes(w.peer.state()))
  for(let i=0;i<14;i++){
    const what=d(7),l=alive(),w=l[d(l.length)];told.push([what,w?.id,Math.round(r.net.now())])
    if(what<2&&r.all.filter(q=>q.open).length<5){const n=r.open('window'+String(k++).padStart(3,'0'));for(let j=0;j<5&&!r.join(n,1);j++);}
    else if(what===2&&l.filter(q=>q.shown).length>1&&w.shown)w.close(d(2)===1)
    else if(what===3&&w.shown)w.hide()
    else if(what===4&&!w.shown)w.show()
    else if(what===5&&w.shown){const hear=w.peer.hear;w.shown=false;w.peer.hear=()=>{};r.go(d(6));w.peer.hear=hear;w.shown=true} // asleep: it neither hears nor says anything
    r.go(d(4)+.3)
  }
  for(const w of r.all)if(w.open&&!w.shown)w.show();Object.assign(r.net,ROUGH[0]);for(const w of r.all)if(w.open&&!['in','keeper'].includes(w.peer.state()))r.join(w);r.go(7)
  const e=r.even(),open=r.all.filter(w=>w.open).length,lines=new Set(alive().map(w=>JSON.stringify(w.peer.line()))).size
  return {rough,ok:e.keepers===1&&e.windows===open&&r.agree()&&e.spread<=8&&lines===1,undone:alive().reduce((n,w)=>n+w.peer.view().undone,0),even:e,told}
}
test(`stories ${FROM} to ${TO} all end as one world, and between tabs no step is ever undone`,()=>{
  const undone=[0,0,0];for(let seed=FROM;seed<=TO;seed++){const s=story(seed);undone[s.rough]+=s.undone;assert.ok(s.ok,`story ${seed}: ${JSON.stringify(s.even)} ${JSON.stringify(s.told)}`)}
  console.log('steps undone, by how bad the way was',undone);assert.equal(undone[0],0)
})
