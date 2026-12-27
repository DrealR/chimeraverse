// The first root is the body. A second lends it a way of touching things.
// The first verb gives the movement. Accents commute. No dice, page or clock.
export const ROOTS=Object.freeze('fire water stone wind light dark sound time thread seed'.split(' '))
export const VERBS=Object.freeze('push hold grow split carry hide mend call'.split(' '))
export const MARKS=Object.freeze('soft sharp slow wide many last'.split(' '))

// Fold spelling at the door. Keep Japanese voicing intact.
export const fold=s=>s.normalize('NFKC').toLowerCase().replace(/\p{Script=Latin}+/gu,w=>w.normalize('NFD').replace(/\p{M}/gu,'')).replace(/['’]/g,'')
const lines={
  fire:'flame flames fuego llama llamas fogo chama feu flamme flammes feuer',
  water:'waters rain river agua aguas lluvia chuva eau leau deau eaux pluie wasser regen',
  stone:'rock rocks stones piedra piedras roca pedra rocha pierre roche stein felsen',
  wind:'air breeze gale viento aire brisa vento ar vent luft windstoß windstoss',
  light:'glow shine luz lume lumière clarté licht',
  dark:'darkness shadow shade oscuridad oscuro sombra trevas escuridão ombre obscurité nuit dunkel dunkelheit schatten',
  sound:'voice song noise sonido voz som son voix klang ton',
  time:'moment tiempo tempo temps zeit',
  thread:'threads string silk hilo seda fio linha fil soie faden seide',
  seed:'seeds sprout semilla semillas semente sementes graine graines samen saat',
  push:'pushes pushing shove blow blows empuja empújalos empujar empuje empurre empurra sopla pousse pousser schieb schiebe stoß',
  hold:'holds holding bind binds pin pins sujeta sostén mantén retén retener segura prenda segure tiens tenir retiens lie halte halten festhalten',
  grow:'grows growing bloom blossom swell crece crezca crecer cultiva brota cresça cresce crescem crescer grandis grandit grandir poussez fleuris wachse wachsen',
  split:'splits divide break apart separar separa parte divida diviser divise sépare fends teile spalte',
  carry:'carries carrying bring bear lleva llévame traer carrega carregue porte porter apporte trage tragen',
  hide:'hides wall walls muro pared parede mur wand mauer protect protege proteger cover veil oculta ocúltame esconde escondez esconda cache cacher voile shield barrier barriere barrera barreira schutz schild schutze verbirg verstecke',
  mend:'mends fix repair heal repara cura restaura conserta conserte cure répare réparer guéris soigne heile repariere',
  call:'calls summon draw beckon llamar convoca atrae chame puxa appelle appeler attire rufe ruf',
  soft:'gently gentle softly suave suavemente leve douceur doucement doux douce sanft leise',
  sharp:'sharply keen bright pointed afilado afilada agudo aguda afiado afiada cortante aigu tranchant tranchante scharf spitz',
  slow:'slowly lento lenta despacio lentamente devagar lent lente lentement langsam',
  wide:'broad broadening widely ancho ancha amplio amplia largo larga largas amplo large élargi weit breit breiten',
  many:'several multiple swarm muchos muchas varias varios muitos muitas várias vários beaucoup plusieurs viele viel',
  last:'lasting lasts linger long enduring dura duradero duradera duradouro persiste dure longtemps durable lang lange bleib'
}
const dictionary=new Map()
for(const key of [...ROOTS,...VERBS,...MARKS]){
  dictionary.set(key,key)
  for(const w of fold(lines[key]).split(' '))if(!dictionary.has(w))dictionary.set(w,key)
}
// At the front of a request “llama” and “chama” can be the verb. After fire they are not another root.
const east=new Map(Object.entries({
  火:'fire',炎:'fire',水:'water',石:'stone',风:'wind',風:'wind',光:'light',暗:'dark',闇:'dark',
  音:'sound',声:'sound',時:'time',时:'time',糸:'thread',线:'thread',線:'thread',种:'seed',種:'seed',
  推:'push',押:'push',留:'hold',止:'hold',縛:'hold',生:'grow',育:'grow',长:'grow',分:'split',裂:'split',
  運:'carry',运:'carry',送:'carry',壁:'hide',墙:'hide',牆:'hide',隠:'hide',藏:'hide',盾:'hide',挡:'hide',擋:'hide',修:'mend',治:'mend',呼:'call',召:'call',
  柔:'soft',轻:'soft',優:'soft',锐:'sharp',鋭:'sharp',慢:'slow',遅:'slow',広:'wide',宽:'wide',寬:'wide',多:'many',久:'last',長:'last'
}))
const quiet=/\b(no|not|dont|never|stop|cancel|nein|nicht|kein|keine|nunca|nao|non|pas|jamais|sans|sin|why|what|how|who|where|when|which|explain|warum|pourquoi|como|donde|help|hello|nope|nah|yes|yep|thanks|okay|ok|sure|hi|afraid|porque)\b|\bne\b.*\bplus\b|\bhold (your|the) fire\b|いや|[?¿？否不别沒没]|ない|ません/u
const speculation=/^(?:(?:is|are|does|do|did|could|should|would|will|can|has|have)\b|i (heard|read|saw|said|wonder|hope)\b|["“‘«「])|\b(nobody|nothing|cannot|cant|wouldnt|shouldnt|wont|quit)\b/u
// Conversation can quote every word in the book without buying one.
// Keep words of thanks and familiar compounds out of the unknown sounds.
const greeting=/^(?:bye|goodbye|hi|hey|hello|thanks|please|hola|gracias|adios|ola|oi|obrigad[oa]|tchau|salut|bonjour|merci|au revoir|hallo|danke|tschuss|guten tag|ja|oui|sim|si|nein|你好啊?|您好|謝謝|谢谢|再[見见]|こんにちは|ありがとう|おやすみ|はい|いいえ|さようなら)[。.!！,，]*$/u
const report=/^(?:(?:he|she|we|they|you|i|somebody|someone)\s+(?:like|love|hate|think|heard|read|see|saw|wrote|thought|said|asked|told|can|could|would|will|did|want to (?:see|hear|learn|know))\b|(?:the|this|that|my|your|his|her|their|our)\s+.*\b(?:is|was|will|can|could|did|would|has|grows|fell|went)\b|(?:je vois|jai vu|vi|veo|vejo|ich sehe|ich sah)\b)|\b(?:said|heard|wrote|fell|went|yesterday)\b/u
const aside=/[“”"«»「」『』]|水曜|火曜|花火|風景|風邪|火[車车]|水果|[吗嗎呢]|什么|什麼|知道|喜[欢歡]|[这這]是|很|看[见見]|[見み]た|です|でした|好き|でしょう/u
const quoted=s=>/^['‘].+['’][.!]?$/u.test(s)
export const passingRemark=(text,s=fold(text.trim()))=>quoted(text.trim())||greeting.test(s)||report.test(s)||aside.test(s)
const polite=/^(?:please|por favor|sil vous plait|bitte)\b[\s,]*|[\s,]+(?:please|por favor|sil vous plait|bitte)[.!]*$/gu
const wish=/^(?:let there be|i (?:want|need)|make(?: it| me)?|give me|dame|da-me|que haya|quiero|necesito|quero|preciso de|(?:fais|donne)-moi|je (?:veux|voudrais)|jaimerais|gib mir|es werde|ich (?:will|mochte))\s/u
const article=/^(?:a gust of|a|an|un|una|um|uma|une|de la|de|du|ein|eine|einen)\s+/u
const little=/\b(?:a little|a bit of|un poco de|um pouco de|un peu de|ein wenig)\b|少し|一[点點]/u
const prefix=/^\/?(?:say|speak|breathe)\s+/u
const tokens=s=>(s.match(/[\p{L}\p{M}]+/gu)??[]).flatMap(w=>/\p{Script=Han}/u.test(w)?[...w].map(c=>east.get(c)).filter(Boolean):[w])
export function readWords(text){
  if(typeof text!=='string'||text.length>400)return null
  const raw=fold(text.trim())
  const explicit=prefix.test(raw),s=raw.replace(prefix,'')
  if(!s||quiet.test(s)||speculation.test(s)||passingRemark(text,s)||/[<>@/=\u0000-\u0008\u202a-\u202e\u2066-\u2069]/u.test(s))return null
  const words=tokens(s),roots=[],accents=new Set()
  if(!words.length&&/^\p{L}[\p{L}\p{M}]{0,23}$/u.test(s))words.push(s)
  if((words[0]==='llama'||words[0]==='chama')&&words.slice(1).some(w=>ROOTS.includes(dictionary.get(w))))words[0]='call'
  let verb=''
  for(const w of words){
    const key=dictionary.get(w)
    if(ROOTS.includes(key)&&roots.length<2&&!roots.includes(key))roots.push(key)
    else if(VERBS.includes(key)&&!verb)verb=key
    else if(MARKS.includes(key))accents.add(key)
  }
  if(!roots.length){
    if(words.length!==1||dictionary.has(words[0])||!/^\p{L}[\p{L}\p{M}]{0,23}[.!]?$/u.test(s))return null
    return {tiny:true,unknown:words[0],root:'breath',verb:'push',marks:[],key:'breath',explicit}
  }
  if(verb==='push'&&/\b(?:fais|faire|fait|faites) pousser\b/.test(s))verb='grow'
  if(little.test(s)){
    const line=s.replace(polite,'')
    if(explicit||wish.test(line)||verb||line.search(little)===0||/一[点點]/u.test(line))accents.add('soft')
  }
  const marks=MARKS.filter(w=>accents.has(w))
  const key=[...roots,...(verb?[verb]:[]),...marks].join(' ')
  return {root:roots[0],second:roots[1]??null,verb:verb||'push',saidVerb:!!verb,marks,key,explicit,tiny:false}
}

// Existing commands, named places and questions keep their place. A clear
// root + verb survives such overlaps as “mend”, “push back” and “sound”.
export function spoken(text,m={kind:'none'}){
  const q=readWords(text)
  if(!q)return null
  if(q.explicit)return q
  if(m.kind==='none'){
    if(q.saidVerb||q.marks.length||q.second||q.tiny)return q
    const s=fold(text.trim()).replace(polite,'')
    return wish.test(s)||tokens(s.replace(article,'')).length===1?q:null
  }
  if(!q.saidVerb)return null
  if(m.kind==='how'&&m.what==='sound')return q
  if(m.kind!=='move'||m.act?.gather||m.act?.act&&m.act.act!=='mend')return null
  return q
}
