// Fills the empty chair. When one person has sat down and nobody else has for five seconds, the game's own controller
// (rival.mjs) sits beside them. It hands the page a gamepad like any other, so the page needs no rule for it.
// A second real controller sends it away.
import {decide,fresh,pad,TAP} from './rival.mjs'
const WAIT=5,AT=7,TURN=Math.PI // seconds before it sits down, the place of its controller, and which way the picture looks
const real=navigator.getGamepads.bind(navigator)
let mem=fresh(),since=null,taps={}
const leave=()=>{since=null;mem=fresh();taps={};return null}
function ours(people,taken){
  const page=globalThis.CHIMERA_TWO,now=performance.now()/1000;if(!page||taken||people.length>1)return leave()
  const chairs=page.chairs,me=chairs.indexOf('pad:'+AT);if(me<0&&(chairs[0]===null||chairs[1]!==null))return leave()
  since??=now;if(me<0&&now-since<WAIT)return null
  const idle={go:[0,0],held:{},press:null};if(me<0)return pad({...idle,held:{guard:Math.floor(now*2)%2===0}},0,AT) // a press on any button takes the chair
  const m=page.match;if(page.state!=='fight'||!m||page.demo||m.phase!=='fight'){mem=fresh();taps={};return pad(idle,0,AT)}
  const f=m.s.f,r=decide({now,me:f[me],you:m.duel?f[1-me]:f[m.aim(me)]??f[1-me]},mem,Math.random);mem=r.mem
  if(r.want.press)taps[r.want.press]=now+TAP;for(const k in taps)if(taps[k]<now)delete taps[k]
  return pad({...r.want,press:null},TURN,AT,taps)
}
navigator.getGamepads=()=>{const all=[...real()],g=ours(all.filter(p=>p?.connected),!!all[AT]);while(all.length<=AT)all.push(null);if(!all[AT])all[AT]=g;return all}
