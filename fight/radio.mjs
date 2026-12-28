// The small radio of the fight. Which stations there are, which song is on, when the next one comes in, and what the fight does to it.
// No page, no clock, no sound: numbers and words in, numbers and words out.
//
// Rule: with no songs in the folder there is no such station, and nothing is said about it. The fight goes on with its own music.
// Rule: one song leaves while the next one comes in, and together they are never louder than one. The fight's own music steps back in the same way.
// Rule: the fight touches the song lightly. Under water, on the ground or in a slow moment it is a little lower and a little duller, and it is still the song.
// Rule: whoever comes back starts at the song after the one they heard last.
const {min,max,cos,sin,PI,floor}=Math,some=(v,or=0)=>Number.isFinite(v)?v:or,clean=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,n):''
export const STATIONS=Object.freeze(['his','fresh','own','off'])
export const NAMES=Object.freeze({his:'High Tide',fresh:'Reemy’s songs',own:'The fight’s own',off:'Off'})
export const CROSS=4,LIMIT=64 // seconds in which one song gives way to the next, and how many songs a list may have
// The list beside the songs. Somebody may have written it by hand, so a line that is not a song is left out and never stops the rest.
const song=q=>{const file=typeof q?.file==='string'&&/^[a-z0-9][a-z0-9-]{0,60}\.(m4a|mp3)$/.test(q.file)?q.file:'',name=clean(q?.name,40),seconds=some(q?.seconds);return file&&name&&seconds>=20&&seconds<=1200?Object.freeze({file,name,seconds,...(clean(q.note,120)?{note:clean(q.note,120)}:{})}):null}
export function readList(o){const take=v=>Object.freeze((Array.isArray(v)?v:[]).slice(0,LIMIT).map(song).filter(Boolean).filter((q,i,all)=>all.findIndex(p=>p.file===q.file)===i));return Object.freeze({his:take(o?.songs),fresh:take(o?.fresh)})}
const listOf=(lists,station)=>station==='his'||station==='fresh'?lists[station]:[]
export const offered=lists=>STATIONS.filter(s=>s==='own'||s==='off'||listOf(lists,s).length>0)
// What was on last time, if it is still there. Nobody has chosen yet: the songs, when there are any.
export function begin(lists,was){let o=null;try{o=typeof was==='string'?JSON.parse(was):was}catch{}if(o?.station==='his'&&!lists.his.some(q=>q.file===o.last)&&lists.fresh.some(q=>q.file===o.last))o={...o,station:'fresh'}
  const all=offered(lists),station=all.includes(o?.station)?o.station:all[0]
  const list=listOf(lists,station),i=list.findIndex(q=>q.file===o?.last);return Object.freeze({station,at:list.length?(i+1)%list.length:0})}
export const now=(lists,s)=>listOf(lists,s.station)[s.at]??null
export const next=(lists,s)=>{const n=listOf(lists,s.station).length;return Object.freeze({...s,at:n?(s.at+1)%n:0})}
export const pick=(lists,s,station)=>offered(lists).includes(station)&&station!==s.station?Object.freeze({station,at:0}):s
export const kept=(lists,s)=>JSON.stringify({station:s.station,last:now(lists,s)?.file??null})
// t: 0 the old one, 1 the new one. Both together carry the same power all the way.
export const fade=t=>{const k=min(1,max(0,some(t,1)));return [cos(k*PI/2),sin(k*PI/2)]}
export const leaves=(seconds,at)=>some(seconds)>0&&some(at)>=max(seconds*.5,seconds-CROSS) // time for the next one to come in
export const own=station=>station==='own'?1:0 // how much of the fight's own music is wanted
// wet: how much of you is under water, 0 to 1. out: you are off your feet. slow: the moment is slowed.
export function follow({wet=0,out=false,slow=false}={}){const w=min(1,max(0,some(wet))),k=max(w,out?.75:0,slow?.45:0);return {hz:18000*Math.pow(1400/18000,k),gain:Math.pow(10,-3*k/20)}}
// ---- moving about in the panel with a controller: rows of buttons, and rows that slide.
export function walk(rows,at,way){ // rows: how many things stand in each row, 0 for a slider. at: [row, place]. Gives where you are now, and how far a slider moves.
  const n=rows.length;if(!n)return {at:[0,0],slide:0};const r=min(n-1,max(0,floor(some(at?.[0])))),p=min(max(0,rows[r]-1),max(0,floor(some(at?.[1]))))
  if(way==='up'||way==='down'){const q=min(n-1,max(0,r+(way==='up'?-1:1)));return {at:[q,min(max(0,rows[q]-1),p)],slide:0}}
  const d=way==='left'?-1:way==='right'?1:0;return rows[r]?{at:[r,min(rows[r]-1,max(0,p+d))],slide:0}:{at:[r,0],slide:d}}
// The same button is a tap for the game and, held, opens the panel. A tap is handed on when the button comes up, so nothing is lost.
export const HOLD=.4
export function makeHold(){let t=-1;return (down,dt)=>{if(down){if(t===-2)return 'wait';t=t<0?0:t+max(0,some(dt));if(t>=HOLD){t=-2;return 'open'}return 'wait'}const was=t;t=-1;return was>=0?'tap':'idle'}}
