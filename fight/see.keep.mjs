// The last ten seconds of presses with how the fight stood, for finding faults. Pure.
//
// Rule: only numbers and words from our own short lists ever leave. No name, no chat line, no sentence: what is not on a list is dropped.
export const SECONDS=10,MOST=60000 // characters: the page's keeping place takes no more than 65536 bytes
const CODES=['none','round','down','hand','light','busy','far','nothing','mend','full','locked'],PHASES=['fight','slow','mend','over','wait','ko']
const MOVES=['jump','dodge','quick','heavy','force','grab','guard','beam','sheet','menu','boost','run','lock','give','ask','tag','join','chat','step','blade','hurl','well','pull','push','bear','view','world','wish','mend','before','after','charge','rise','drop','wind','out','chase','blast','parry','slow','hold','again','small','big','myself','move']
const ACTS=['strike','grab','beam','cast','step','throw','hurl','well','pull','push','guard','mend']
const n=(v,d=2)=>Number.isFinite(v)?+v.toFixed(d):0,list=(v,ok,most)=>Array.isArray(v)?v.filter(ok).slice(0,most):[],one=(v,all)=>all.includes(v)?v:null
const vec=(v,d)=>Array.isArray(v)?v.slice(0,3).map(x=>n(x,d)):[0,0,0]
const body=f=>({x:vec(f?.x,1),v:vec(f?.v,1),charge:n(f?.charge,0),down:n(f?.down),guard:n(f?.guard),hold:n(f?.hold,0),act:one(f?.act,ACTS)})
function clean(i){
  if(i.kind==='state')return {t:n(i.t),kind:'state',tick:n(i.tick,0),round:n(i.round,0),phase:one(i.phase,PHASES),f:list(i.f,x=>!!x,6).map(body)}
  return {t:n(i.t),kind:'press',p:n(i.p,0),move:one(i.move,MOVES),buttons:list(i.buttons,b=>Number.isInteger(b)&&b>=0&&b<18,8),stick:list(i.stick,Number.isFinite,4).map(x=>n(x)),ms:n(i.ms,0),came:i.came===true,code:one(i.code,CODES)??'none'}
}
// Each thing is made safe as it goes in, so nothing unsafe is ever even held.
export function note(ring,item){const next=clean(item),out=ring.filter(q=>q.t>=next.t-SECONDS&&q.t<=next.t);out.push(next);return out}
export const faultAt=text=>{const s=String(text??''),kind=/\b([A-Z][a-zA-Z]{0,20}Error)\b/.exec(s)?.[1]??'Error',at=/([\w.-]+\.mjs:\d+)/.exec(s)?.[1];return at?`${kind} ${at}`:kind}
export function moment(ring,{t,build='',here=0,players=1,fault=''}){
  let items=ring.filter(q=>q.t>=t-SECONDS)
  const head={t:n(t),build:/^[0-9a-z-]{1,40}$/.test(build)?build:'',here:n(here,0),players:n(players,0),fault:fault?faultAt(fault):''}
  while(JSON.stringify(items).length>MOST-400)items=items.slice(Math.ceil(items.length/8))
  return {...head,items}
}
