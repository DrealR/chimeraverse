// What somebody says becomes a spell. Known words fill the four places, anything else is kept in their own words, as something new to build.
import {WORDS} from './buttons.mjs'
const LIKE=Object.freeze({
  form:{ball:'blast',blast:'blast',bolt:'blast',beam:'beam',laser:'beam',ray:'beam',wall:'wall',shield:'wall',whip:'whip',rope:'whip',chain:'whip',rain:'rain',storm:'rain',blade:'blade',sword:'blade',knife:'blade',ring:'ring',circle:'ring',fist:'fist',punch:'fist',hand:'fist'},
  nature:{water:'water',wave:'water',ocean:'water',fire:'fire',flame:'fire',burning:'fire',cold:'cold',ice:'cold',frozen:'cold',freeze:'cold',wind:'wind',air:'wind',light:'light',push:'push',pull:'pull',gravity:'pull',shaking:'shaking',shake:'shaking',quake:'shaking',thunder:'shaking'},
  size:{small:'small',little:'small',tiny:'small',big:'big',large:'big',giant:'giant',huge:'giant',massive:'giant',enormous:'giant'},
})
const WAYS=[[/through|pierc/,'goes straight through'],[/comes? back|return/,'comes back to me'],[/split|three/,'splits in three'],[/hold|trap|stuck|stop them/,'holds them still'],[/bounc/,'bounces off everything'],[/follow|chas|hunt/,'follows them']]
export const LONGEST=160
export function hear(text){
  const words=String(text??'').replace(/\s+/g,' ').trim().slice(0,LONGEST),low=words.toLowerCase(),found={}
  for(const w of low.match(/[a-z]+/g)??[])for(const k of Object.keys(LIKE)){const v=Object.hasOwn(LIKE[k],w)?LIKE[k][w]:null;if(v)found[k]??=v}
  const way=WAYS.find(([r])=>r.test(low))?.[1];if(way)found.way=way
  return {words,found,known:Boolean(found.form&&found.nature)}
}
export const missing=()=>Object.entries(LIKE).flatMap(([k,m])=>WORDS[k].filter(w=>!Object.values(m).includes(w))).concat(WORDS.way.filter(w=>!WAYS.some(x=>x[1]===w)))
// Hold to talk. Only speech that stays on this computer: where the browser cannot do that, there is no button, never a quiet way out to a server.
export async function ears({Speech=globalThis.SpeechRecognition??globalThis.webkitSpeechRecognition,lang='en-US'}={}){
  const want={langs:[lang],processLocally:true};if(typeof Speech?.available!=='function')return {state:'none'}
  let state='none';try{state=await Speech.available(want)}catch{return {state:'none'}}
  if(state!=='available')return {state:state==='downloadable'||state==='downloading'?state:'none',get:()=>Speech.install(want)}
  return {state,listen({heard,ended}){const r=new Speech();if(!('processLocally' in r)){ended?.('none');return ()=>{}}r.lang=lang;r.processLocally=true;r.continuous=true;r.interimResults=true;r.onresult=e=>heard([...e.results].map(x=>x[0].transcript).join(' ').trim());r.onerror=e=>ended?.(e.error);r.onend=()=>ended?.();r.start();return ()=>r.stop()}}
}
