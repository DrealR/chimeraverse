// What a typed chat line means: a side, a move, both, or talk (null).
//
// Rule: only lines made of side, move and small filler words are orders; everything else is talk.
// Rule: side words win over move words. Lookups use Maps so Object.prototype keys mean nothing.
export const MOVES=Object.freeze(['strike','grab','beam','hurl','well','guard','dodge','up','down','left','right','near','away','spin','fast'])
const FILLERS=new Set(['please','now','go','him','her','them','the','lets','bro','again'])
const BAD=/[<>{}\\/@]|https?:|www\.|[a-z0-9]\.[a-z]/i
const BAD_HASH=/\S#|#(?![1-9]\d*(?:\s|$|[!?.,:;]))/
// Strip Latin/general combining marks and Arabic harakat, leaving Devanagari vowel signs and Japanese dakuten intact.
const MARKS=/[\u0300-\u036f\u064b-\u065f\u0670\u1ab0-\u1aff\u1dc0-\u1dff\u20d0-\u20ff\ufe00-\ufe0f\ufe20-\ufe2f]/g

function clean(s){
  let t=s.replace(/[\t\n\r]/g,' ').replace(/[\p{Cc}\p{Cf}]/gu,'')
  t=t.normalize('NFKD').replace(MARKS,'').normalize('NFC').toLowerCase()
  t=t.replace(/['’]/g,'').replace(/\p{Extended_Pictographic}/gu,' ').replace(/[^\p{L}\p{M}\p{N}\s]/gu,' ')
  t=t.replace(/(\p{L})\1{2,}/gu,'$1').trim()
  if(!t)return []
  const raw=t.split(/\s+/),out=[]
  // Join runs of two or more single spaced letters (e.g. "A T T A C K" -> "attack"), keeping lone letters like "a".
  for(let i=0;i<raw.length;){
    if(/^\p{L}$/u.test(raw[i])){
      let j=i+1;while(j<raw.length&&/^\p{L}$/u.test(raw[j]))j++
      if(j-i>=2){out.push(raw.slice(i,j).join('').replace(/(\p{L})\1{2,}/gu,'$1'));i=j;continue}
    }
    out.push(raw[i++])
  }
  return out
}

const RAW_WORDS=[
  ['strike',[
    'strike','hit','attack','punch','kick','smash','slash','swing','bash','jab','smack','beat','slap',
    'ataca','atacar','ataque','golpea','golpear','golpe','pega','pegar',
    'bate','bater','golpeia','soco',
    'frappe','frapper','attaque','attaquer','tape','taper','coup',
    'angriff','angreifen','schlag','schlagen','hau','treffen',
    'attacca','attaccare','attacco','colpisci','colpire','colpo','pugno',
    '攻撃','こうげき','殴る','なぐる','打つ','うつ','アタック',
    '攻击','打','击','擊','揍','出拳',
    '공격','때려','쳐','타격',
    'हमला','मारो','मार','प्रहार','वार',
    'هجوم','هاجم','اضرب','ضربة',
    'атака','атакуй','бей','удар','ударь'
  ]],
  ['grab',[
    'grab','catch','throw','toss','seize','hold','grapple','snatch','chuck','fling','yeet',
    'agarra','agarrar','atrapa','atrapar','coge','lanza','tirar',
    'segura','joga','jogar',
    'attrape','attraper','saisis','saisir','prends','choppe','lance',
    'greif','greifen','pack','packen','fang','fangen','werfen','wurf',
    'afferra','afferrare','prendi','prendere','acchiappa','lancia',
    '掴む','つかむ','つかめ','投げ','なげ','投げる','キャッチ',
    '抓','抓住','擒','扔','摔','抱',
    '잡아','잡기','던져','던지기',
    'पकड़ो','पकड़','पकडो','पकड','फेंको',
    'امسك','أمسك','قبض','ارمي','رمي',
    'хватай','захват','схвати','бросай','бросок','лови'
  ]],
  ['beam',[
    'beam','laser','fire the beam','fire beam','shoot','blast','ray','zap','fire','pew','energy beam','shoot beam','shoot laser','fire laser',
    'rayo','láser','dispara','disparar','haz',
    'raio','feixe','atira',
    'rayon','faisceau','tire','tirer',
    'strahl','schuss','schieß','schießen','feuer',
    'raggio','spara','sparare','fascio',
    'ビーム','レーザー','光線','こうせん','撃て','うて',
    '激光','射线','射線','光束','发射','發射','炮',
    '빔','레이저','광선','쏴','발사',
    'किरण','लेजर','बीम','दागो',
    'شعاع','ليزر','اطلق','أطلق',
    'луч','лазер','стреляй','выстрел','огонь'
  ]],
  ['hurl',[
    'hurl','throw a car','throw car','rubble','debris','rock','boulder','car','throw rock','throw rubble','throw debris','lob','heave','stone','chunk',
    'arroja','arrojar','escombros','piedra','roca','coche',
    'arremessa','arremessar','entulho','pedra','rocha','carro',
    'projette','projeter','débris','rocher','pierre','voiture','balance',
    'schleuder','schleudern','trümmer','fels','stein','auto',
    'scaglia','scagliare','macerie','roccia','pietra',
    '瓦礫','がれき','岩','いわ','車','くるま','ぶつけろ','投げつけろ',
    '投掷','投擲','碎石','瓦砾','石头','石頭','砸',
    '집어던져','돌','바위','잔해','투척',
    'पत्थर','मलबा','उछालो','गाड़ी','गाडी',
    'اقذف','قذف','حطام','صخرة','حجر',
    'швыряй','метни','обломки','камень','скала','машина'
  ]],
  ['well',[
    'well','gravity','black hole','gravity well','pull','vortex','singularity','suck','collapse','crush','implode','sink',
    'gravedad','agujero negro','pozo','vórtice','atrae',
    'gravidade','buraco negro','poço','puxa',
    'gravité','trou noir','puits','attire',
    'schwerkraft','gravitation','schwarzes loch','strudel','sog',
    'gravità','buco nero','pozzo','vortice','attira',
    '重力','じゅうりょく','ブラックホール','渦','うず','引き寄せ',
    '引力','黑洞','漩涡','漩渦','吸',
    '중력','블랙홀','소용돌이','끌어당겨',
    'गुरुत्व','गुरुत्वाकर्षण','ब्लैक होल','भंवर','खींचो',
    'جاذبية','ثقب اسود','ثقب أسود','دوامة','اسحب',
    'гравитация','черная дыра','чёрная дыра','воронка','притяжение','тяни'
  ]],
  ['guard',[
    'guard','block','shield','defend','protect','parry','cover','brace','armor','armour','defense','defence','ward',
    'bloquea','bloquear','bloqueo','defiende','defender','defensa','escudo','guardia','protege',
    'bloqueia','defende','defesa','guarda',
    'défends','défendre','défense','bloque','bloquer','bouclier','garde','protège',
    'blocken','abwehr','abwehren','schild','verteidige','verteidigen','schutz','decke',
    'blocca','bloccare','difendi','difendere','difesa','scudo','para','proteggi',
    '防御','ぼうぎょ','ガード','守る','まもる','守れ','まもれ','盾','たて','ブロック',
    '防禦','防守','格挡','格擋','挡','擋','护盾','護盾','保护','保護',
    '방어','막아','가드','방패','수비',
    'रक्षा','बचाव','रोको','ढाल','गार्ड','ब्लॉक',
    'دفاع','دافع','درع','صد','حماية','احمي',
    'защита','защищайся','блок','щит','прикройся','оборона'
  ]],
  ['dodge',[
    'dodge','roll','sidestep','side step','evade','duck','blink','warp','dash aside','step','swerve','weave','slip','juke',
    'esquiva','esquivar','evade','rueda','desvía',
    'desvia','desviar','rola',
    'esquive','esquiver','évite','évader','roulade',
    'ausweichen','weich aus','weiche aus','rolle','rollen',
    'schiva','schivare','evita','rotola',
    '回避','かいひ','避けろ','よけろ','よける','かわす','かわせ','ドッジ',
    '闪避','閃避','躲','躲避','闪','閃','翻滚','翻滾',
    '회피','피해','구르기','닷지',
    'बचो','बच','चकमा','हटो','डोज',
    'تفادى','تفادي','راوغ','مراوغة','تجنب',
    'уклонись','уклонение','увернись','кувырок','перекат'
  ]],
  ['up',[
    'up','fly','fly up','jump','rise','climb','ascend','higher','high','lift','soar','hover','sky','upward','upwards','go up',
    'arriba','sube','subir','vuela','volar','salta','saltar','alto',
    'cima','para cima','sobe','voa','voar','pula',
    'haut','monte','monter','vole','voler','saute','sauter',
    'hoch','oben','flieg','fliegen','spring','springen','steig','rauf',
    'su','sali','salire','vola','volare','saltare',
    '上','うえ','飛べ','とべ','飛ぶ','とぶ','ジャンプ','上がれ',
    '向上','飞','飛','跳','升','起飞','起飛','高',
    '위','위로','올라가','날아','점프','뛰어',
    'ऊपर','उपर','उड़ो','उडो','कूदो','उठो',
    'فوق','اعلى','أعلى','للاعلى','للأعلى','طر','اطير','اقفز',
    'вверх','наверх','лети','взлетай','прыгай','выше'
  ]],
  ['down',[
    'down','dive','drop','fall','descend','lower','low','plunge','swoop','sink down','downward','downwards','go down','land','ground',
    'abajo','baja','bajar','cae','caer','desciende','picada',
    'baixo','para baixo','desce','descer','cai','cair','mergulha',
    'bas','descends','descendre','plonge','plonger','tombe','tomber',
    'runter','unten','abwärts','fallen','sturz','tauch',
    'giù','basso','scendi','scendere','cadi','cadere','tuffati',
    '下','した','降りろ','おりろ','落ちろ','おちろ','下がれ','ダイブ',
    '向下','降','落','降落','俯冲','俯衝','低',
    '아래','아래로','내려가','밑','밑으로','하강',
    'नीचे','उतरो','गिरो','गोता',
    'تحت','اسفل','أسفل','للاسفل','للأسفل','انزل','اهبط',
    'вниз','опустись','снижайся','падай','пикируй','ниже'
  ]],
  ['left',[
    'left','go left','move left','port','west','leftward','leftwards',
    'izquierda','izq','a la izquierda',
    'esquerda','esq','a esquerda',
    'gauche','a gauche',
    'links','nach links',
    'sinistra','a sinistra',
    '左','ひだり','レフト',
    '向左','左边','左邊','往左',
    '왼쪽','좌','좌측',
    'बाएं','बाएँ','बायें','बाया','बायाँ',
    'يسار','شمال','ليسار','لليسار',
    'влево','налево','лево'
  ]],
  ['right',[
    'right','go right','move right','starboard','east','rightward','rightwards',
    'derecha','der','a la derecha',
    'direita','dir','a direita',
    'droite','a droite',
    'rechts','nach rechts',
    'destra','a destra',
    '右','みぎ','ライト',
    '向右','右边','右邊','往右',
    '오른쪽','우','우측',
    'दाएं','दाएँ','दायें','दाया','दायाँ',
    'يمين','ليمين','لليمين',
    'вправо','направо','право'
  ]],
  ['near',[
    'near','closer','close','chase','get him','get her','get them','approach','advance','move in','close in','come closer','push','press','charge','forward','in',
    'acércate','acercarse','cerca','persigue','avanza','adelante',
    'perto','aproxima','aproxime','persegue','avança','frente',
    'approche','approcher','près','poursuis','avance','avancer',
    'näher','nah','ran','verfolge','vorwärts','vor',
    'vicino','avvicinati','insegui','avanti',
    '近づけ','ちかづけ','近く','ちかく','追え','おえ','前','まえ','詰めろ',
    '靠近','接近','近','追','追击','追擊','上前','前进','前進',
    '가까이','다가가','추격','쫓아','앞으로','접근',
    'पास','नजदीक','करीब','पीछा','आगे',
    'اقترب','قريب','تقدم','لاحق','طارد',
    'ближе','подойди','догони','вперед','вперёд','сближение'
  ]],
  ['away',[
    'away','back off','run','run away','fly away','retreat','flee','escape','back','back up','pull back','get away','fall back','leave','bail','kite','out','go back',
    'huye','huir','escapa','escapar','atrás','retrocede','aléjate','lejos',
    'foge','fugir','recua','afasta','longe','trás',
    'fuis','fuir','recule','reculer','éloigne','loin','arrière','échappe',
    'weg','zurück','flieh','fliehen','rückzug','abstand','hau ab',
    'scappa','scappare','fuggi','fuggire','indietro','allontanati','lontano',
    '逃げろ','にげろ','逃げる','にげる','離れろ','はなれろ','後ろ','うしろ','引け',
    '逃','逃跑','退','后退','後退','撤退','远离','遠離','跑',
    '도망','도망쳐','물러나','뒤로','멀어져','후퇴',
    'भागो','भाग','दूर','पीछे','हट जाओ',
    'اهرب','هروب','ابتعد','تراجع','للخلف','بعيد',
    'беги','убегай','назад','отступи','отступай','прочь','улетай'
  ]],
  ['spin',[
    'spin','spin attack','whirl','twirl','whirlwind','tornado','cyclone','flurry','barrage','combo','fury','rampage','spinner','rotate',
    'gira','girar','giro','remolino','torbellino',
    'redemoinho',
    'tourne','tourner','tourbillon','tornade','vrille',
    'dreh','drehen','wirbel','wirbelwind',
    'girare','mulinello',
    '回転','かいてん','スピン','回れ','まわれ','竜巻','連撃',
    '旋转','旋轉','转','轉','旋风','旋風','连击','連擊',
    '회전','돌아','스핀','연타','회오리',
    'घूमो','घूम','चक्कर','बवंडर','स्पिन',
    'دوران','در','لف','اعصار','إعصار',
    'крутись','вращайся','вихрь','вертушка','комбо','кружись'
  ]],
  ['fast',[
    'fast','faster','speed','boost','rush','dash','sprint','quick','quicker','zoom','turbo','hurry','blitz','sonic','hyper','accelerate','speed up','full speed','circle','orbit',
    'rápido','rapidez','velocidad','acelera','impulso','prisa',
    'velocidade','depressa',
    'vite','rapide','vitesse','accélère','fonce',
    'schnell','schneller','tempo','gas','ras',
    'veloce','velocità','accelera','scatta','corri',
    '速く','はやく','早く','スピード','ブースト','ダッシュ','加速','かそく',
    '快','速度','冲刺','衝刺','疾驰','疾馳','极速','極速',
    '빨리','빠르게','속도','부스트','가속','질주','대시',
    'तेज','तेज़','जल्दी','रफ्तार','गति','बूस्ट',
    'سريع','بسرعة','سرعة','اسرع','أسرع','اندفع',
    'быстро','быстрее','скорость','ускорься','рывок','турбо','гони'
  ]]
]

const MOVE_MAP=new Map
let MAX_MOVE=1
for(const [move,list] of RAW_WORDS){
  for(const w of list){
    const parts=clean(w)
    if(!parts.length)continue
    const key=parts.join(' ')
    if(parts.length>MAX_MOVE)MAX_MOVE=parts.length
    if(!MOVE_MAP.has(key))MOVE_MAP.set(key,move)
  }
}

const sideCache=new WeakMap
function sideTable(sides){
  if(!Array.isArray(sides)||!sides.length)return {map:null,max:0}
  const hit=sideCache.get(sides)
  if(hit)return hit
  const map=new Map
  let max=1
  const add=(phrase,idx)=>{
    const parts=clean(phrase)
    if(!parts.length)return
    const key=parts.join(' ')
    if(parts.length>max)max=parts.length
    if(!map.has(key))map.set(key,idx)
  }
  for(let i=0;i<sides.length;i++){
    const s=sides[i]
    if(!s||typeof s!=='object')continue
    const n=String(i+1)
    add(n,i);add('team '+n,i)
    if(typeof s.name==='string')add(s.name,i)
    if(Array.isArray(s.says))for(const w of s.says)if(typeof w==='string')add(w,i)
  }
  const entry={map,max}
  sideCache.set(sides,entry)
  return entry
}

function matchAt(tokens,i,map,maxLen){
  const limit=Math.min(maxLen,tokens.length-i)
  for(let len=limit;len>=1;len--){
    const key=len===1?tokens[i]:tokens.slice(i,i+len).join(' ')
    const v=map.get(key)
    if(v!==undefined)return [v,len]
  }
  return null
}

export function read(text,sides){
  if(typeof text!=='string'||!text.length||text.length>80)return null
  if(BAD.test(text)||BAD_HASH.test(text))return null
  const tokens=clean(text)
  if(!tokens.length)return null
  const {map:sMap,max:sMax}=sideTable(sides)
  let side=null,move=null
  for(let i=0;i<tokens.length;){
    if(sMap){
      const hit=matchAt(tokens,i,sMap,sMax)
      if(hit){
        if(side!==null&&side!==hit[0])return null
        side=hit[0];i+=hit[1];continue
      }
    }
    const mHit=matchAt(tokens,i,MOVE_MAP,MAX_MOVE)
    if(mHit){
      if(move!==null&&move!==mHit[0])return null
      move=mHit[0];i+=mHit[1];continue
    }
    if(FILLERS.has(tokens[i])){i++;continue}
    return null
  }
  if(side===null&&move===null)return null
  if(side!==null&&move!==null)return {side,move}
  return side!==null?{side}:{move}
}
