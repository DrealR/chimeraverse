import {keep as keep_} from './kept.mjs'
// The lives on the page: whose hands these are, what this device keeps, and when the world speaks.
//
//   const P=paths({cities,store});  P.sit(city,body);  P.step(city,hands);  for(const n of P.news(city))…  P.rise()
//
// Rule: everything here. Mass: none, this file has no picture.
import {life,say,door} from './awaken.mjs'
import {card,draft,write as put,tell as read} from './awaken.law.mjs'
import {world} from './awaken.world.mjs'
export function paths({cities,store=null}){
  const mine=new Map(),laws=[],heard=new Map();let seat=null // your lives by name, the laws written here, the rules already told, and where you sit
  const worlds=cities.map((a,k)=>world({arena:a,hush:i=>quiet(k,i)}))
  // A rival’s awakening waits for yours. It is their own, from their own path. They only keep it quiet around somebody asleep.
  const quiet=(k,i)=>!!seat&&seat.k===k&&cities[k].s.f[i].side!==cities[k].s.f[seat.i].side&&!worlds[k].awake[seat.i].awake
  const now=()=>seat?worlds[seat.k].lives[seat.i]:null,name=()=>now()?.name,rules=(k,i)=>worlds[k].awake[i].rules
  // What this device keeps. A shelf that is shut, torn or strange is an empty one.
  const shelf=(f,none)=>{try{return f()}catch{return none}}
  const open=()=>{const old=shelf(()=>JSON.parse(store?.get()??'null'),null)
  for(const l of Array.isArray(old?.lives)?old.lives:[])shelf(()=>{const v=life(l);mine.set(v.name,v)})
  for(const c of Array.isArray(old?.laws)?old.laws:[])shelf(()=>hold(card(c)))}
  if(!store?.later)open() // later: whoever made it opens the shelf, once
  function hold(c){for(const w of worlds)w.hold(c);laws.push(c)}
  function drop(by){const n=laws.findIndex(c=>c.by===by);if(n<0)return false;for(const w of worlds)w.drop(n);laws.splice(n,1);return true}
  function keep(){
    if(seat)mine.set(name(),now());const lives=[...mine.values()].filter(l=>l.path.length)
    if(lives.length||laws.length)shelf(()=>store?.set(JSON.stringify({v:1,lives,laws})))
  }
  // Take this body’s hands. Your own path comes with you, and the one that was there waits.
  function sit(k,i){if(seat?.k===k&&seat.i===i)return;rise();const l=mine.get(cities[k].s.f[i].name);seat={k,i,theirs:worlds[k].live(i,l)};heard.set(name(),rules(k,i).length)}
  function rise(){if(!seat)return;const {k,i,theirs}=seat,n=name();mine.set(n,worlds[k].live(i,theirs));seat=null;keep()}
  // The fight goes to another world, and everybody’s path goes with it.
  function move(k,j){if(k===j)return;const at=seat?.k===k?seat.i:-1;rise();cities[k].s.f.forEach((f,i)=>worlds[j].live(i,worlds[k].live(i,null)));if(at>=0)sit(j,at)}
  // What the world has learned since you last asked. Yours comes first.
  function news(k){
    if(seat?.k!==k)return[];const out=[],f=cities[k].s.f
    for(const i of [seat.i,...f.map(o=>o.i).filter(i=>i!==seat.i)]){if(quiet(k,i))continue
      const q=rules(k,i),key=(i===seat.i?'':'them ')+f[i].name,n=heard.get(key)??0;if(q.length<=n)continue
      heard.set(key,q.length);out.push({i,name:f[i].name,yours:i===seat.i,first:n===0,says:q.slice(n).map(say).join(' ')})}
    return out
  }
  // One law each. A newer one stands in for the older one.
  function write(){
    const l=now();if(!l)return {why:'Nobody is flying. Take the hands first'}
    try{const c=put(l,draft(l));drop(l.name);hold(c);keep();return {law:c,says:read(c)}}catch(e){return {why:e.message}}
  }
  const back=()=>{const was=!!seat&&drop(name());if(was){store&&shelf(()=>store.drop());keep()}return was}
  function forget(){laws.splice(0).forEach(()=>{for(const w of worlds)w.drop(0)});mine.clear();shelf(()=>store?.drop());if(seat){worlds[seat.k].live(seat.i,null);heard.set(name(),0)}}
  const stays='It stays on this device. Say “forget my path” and it is gone.'
  function tell(){
    const l=now();if(!l)return 'Nobody is flying. Touch a control, and your path starts.'
    if(!l.path.length)return 'Nothing yet. When something opens in front of you, what you do about it is a step on your path. '+stays
    const w=worlds[seat.k].awake[seat.i],n=l.path.length+(l.path.length===1?' moment':' moments')
    if(!w.awake)return `${n} on your path, and the world has not learned what you always do. It takes a habit of your own, kept long enough. ${stays}`
    return `${n} on your path. ${w.rules.map(say).join(' ')} ${door(l).open?'Your last door is open. Say “write my law”, and it holds for everybody here.':'Your last door is still shut. It opens after a long road, or after a fall you gave for a friend.'} ${stays}`
  }
  return  keep_({worlds,open,sit,rise,move,step:(k,u)=>worlds[k].step(u),life:now,quiet,news,write,back,forget,keep,tell,get laws(){return laws}},()=>({set:[cities,store,seat],held:[mine,laws,heard,worlds,stays]}),v_=>{[cities,store,seat]=v_})
}
