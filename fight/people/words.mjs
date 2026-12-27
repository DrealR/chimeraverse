// What you say to somebody in the street, turned into one of a few acts. No model, no guess: a sentence is an act only when every word of it is understood. Anything else is a wish.
//
//   hear("let's do a 2v2",names) → {act:FIGHT,sides:[2,2],…}      hear('take me to Lantern Reach') → {act:GO,place:{world:1,…}}      hear('make the beam blue') → {act:WISH}
//
// Rule: words of politeness at both ends are taken off first. What is left has to be one whole phrase of the lists below, from its first letter to its last.
// Rule: "the fight is too slow" has the word fight in it and is a wish about the game. Nobody is challenged by accident.
// Pure: text in, one act out.
export const WISH=0,FIGHT=1,STOP=2,GO=3,WHO=4,WHAT=5,YES=6,NO=7,HELLO=8,FOLLOW=9,BYE=10,ABLE=11,ACTS=Object.freeze(['wish','fight','stop','go','who','what','yes','no','hello','follow','bye','able'])
export const MOST=3 // so many on one side
// world: which of the worlds it is. here: a place in the town you stand in. Neither: it is not there yet, and whoever you ask says so.
export const PLACES=Object.freeze([
  {id:'spark-city',name:'Spark City',world:0,say:/^(the )?(spark ?city|spark|city|town)$|^(back )?home$/},
  {id:'lantern-reach',name:'Lantern Reach',world:1,say:/^(the )?(lantern ?reach|lanterns?|reach)$/},
  {id:'bell-deep',name:'Bell Deep',world:2,say:/^(the )?(bell ?deep|bells?|deep)$/},
  {id:'harbour',name:'the harbour',here:true,say:/^(the )?(harbou?r|water|sea|quay|docks?|pier)$/},
  {id:'breakwater',name:'Breakwater',say:/^(the )?break ?water( city)?$/},
  {id:'own-world',name:'your own world',say:/^((my|our|your|his|her|their)( own)?|[a-z]+(?:'s|s'))( little)? (world|planet|home|place|city|town)$/}
].map(Object.freeze))
export const place=id=>PLACES.find(p=>p.id===id)??null
const SOON=/^(this|that|the|some|a|another|an other|other|a new|new|any)? ?(place|places|world|worlds|somewhere|somewhere else|anywhere|there|city|cities)$/
const HEAD=/^(hey|hi|hello|yo|ok|okay|so|and|well|um|uh|please|now|then|bro|man|dude|friend|buddy|can you|could you|can we|could we|can i|could i|may i|will you|would you|do you want to|you want to|i want to|want to|i want|i would like to|i would like|we want to|we want|i need to|let me|lets|let us|how about|what about|shall we|should we|just|maybe we|do|have|go for|a|an|me and you|come and)\s+/
const TAIL=/\s+(please|now|right now|then|ok|okay|bro|man|dude|my friend|friend|buddy|here|right here|today|tonight|too|for a bit|for fun|real quick|quick|quickly|yes)$/
const N='(\\d+)',ME='(?:me|you|us|them|with you|with me|with us|against you|against me|against them|against each other|each other|together)'
const any=l=>new RegExp('^(?:'+l+')$')
const SAID=[ // whole phrases, before anything is taken off
  [YES,any("(?:yes|yeah|yep|yup|ya|sure|ok|okay|of course|lets go|lets do it|lets do this|do it|fine|deal|i am in|bring it|bring it on|ready|i am ready|agreed|alright|all right|why not)(?: please| sure| bro| man| ok| lets go)?")],
  [NO,any("(?:no|nope|nah|never|not now|not today|not yet|later|maybe later|no way|another time|i am good|no thanks|no thank you|(?:i )?(?:do not|dont) want to(?: fight| spar)?(?: you)?|(?:do not|dont) fight(?: me)?)(?: thanks| thank you| bro| man| please)?")],
  [STOP,any("stop|stop (?:it|this|that|now|fighting|the fight|sparring)|enough|that is enough|i give up|give up|peace|truce|halt|time ?out|quit|end it|end the fight|no more|no more fighting|calm down|leave me alone|i am done|i am out|i want to stop|let us stop|lets stop|stay|stay here|lets stay|lets stay here|i stay here|i want to stay|i want to stay here")],
  [WHO,any("who (?:is|are|else is|all is)(?: all)? (?:here|there|around|out|in (?:the|this) (?:city|town))|who lives here|(?:is )?(?:anybody|anyone|somebody|someone) (?:here|there|around)|how many(?: people)? are (?:you|here|there)|how many people live here")],
  [WHAT,any("what (?:are|is) (?:you|that|this|it|your work|the work)(?: (?:building|making|doing|working on|up to))?(?: here)?|what do you (?:do|build|make)(?: here)?|show me (?:what you are (?:building|making)|your work)|tell me (?:about your work|what you are (?:building|making))|what is new")],
  [FOLLOW,any("follow(?: me| us)?|come|(?:come|walk|stay|stick|run) (?:along )?with (?:me|us)|come (?:along|on along)|join (?:me|us)|tag along")],
  [BYE,any("(?:good ?)?bye(?: bye)?|(?:i will )?see (?:you|ya)(?: later| around| soon| tomorrow| again)?|cya|good night|take care|farewell|so long|until next time|i (?:have to|must|should|got to|gotta|need to) go(?: now)?|(?:got to|gotta) go|never ?mind|nothing")],
  [ABLE,any("help|what can (?:you|i|we) (?:do|say|ask|ask you|tell you|say to you)(?: here)?|what do you (?:understand|know)|what are my options")],
  [HELLO,any("hi|hello|hey|yo|hi there|hello there|hey there|good (?:morning|evening|day)|how are you|what is up|sup|greetings|thanks|thank you")]]
const FIGHTS=[ // [phrase, how many on each side]. n: the numbers that were said
  [any(`(?:fight|spar|sparring|duel|battle|brawl|box|scrap|sparring match|fighting|play fight)(?: ${ME})?`),()=>[1,1]],[any(`(?:fight|spar|duel|battle|match|round|bout|scrap|rumble)(?: ${ME})?`),()=>[1,1]],
  [any('i challenge you(?: to a (?:fight|duel|spar))?|challenge you|square up|take you on|throw hands|test me|show me what you (?:got|have)'),()=>[1,1]],
  [any(`(?:(?:fight|spar|battle|match|play)(?: ${ME})? )?${N} (?:against|on|to) ${N}(?: of you| of them)?(?: (?:fight|spar|duel|battle|match|me|round))?`),n=>[n[0],n[1]]],
  [any(`(?:(?:fight|spar|battle) )?${N} of us against ${N}(?: of (?:you|them))?`),n=>[n[0],n[1]]],[any(`(?:(?:fight|spar|battle) )?${N} of us(?: against (?:them|you|you all))?`),n=>[n[0],n[0]]],
  [any(`(?:(?:fight|spar|battle) )?(?:me and you|you and me|me and my friend|us 2|the 2 of us|we 2) against (?:them|you|${N} of (?:you|them))`),n=>[2,n[0]??2]],[any(`(?:(?:fight|spar) )?(?:me|i|just me) against ${N}(?: of (?:you|them))?`),n=>[1,n[0]]],[any('doubles'),()=>[2,2]],[any('triples'),()=>[3,3]]]
const AGAIN=any(`again|once more|1 more(?: time| round)?|another(?: 1| round| fight)|rematch|(?:fight|spar)(?: ${ME})? again|1 more fight`)
const TO='(?:take|bring|lead|fly|walk|guide|get|show) (?:me|us)(?: the way)?(?: (?:back|over|up|down))?(?: to| into)?|(?:go|fly|walk|travel|head|move|run|visit)(?: (?:back|over|up|down))?(?: to| into)?|(?:the )?way to|where is|where are|where can i find|how do (?:i|we) get to|to'
const TOLD=new RegExp(`^(?:${TO}) (.+)$`),FAR=/^(?:(?:take|bring|lead|fly|walk|guide|get) (?:me|us)|go|fly|walk|travel|head|move)(?: (?:back|over|up|down))? (?:to|into) /
const ALONG=/^(?:follow|come with|walk with) (?:me|us) (?:to|into|back to|over to) (.+)$/ // "come with me to the harbour": you go and they come along. To another world it is a journey, like any other
// The same words in one spelling.
const plain=t=>t.toLowerCase().replace(/[\u2018\u2019`´]/g,"'").replace(/<[^>]*>/g,' \u0001 ').replace(/[.,!?;:"()\u201c\u201d…]+/g,' ').replace(/\blet's\b/g,'lets').replace(/\bdon't\b/g,'dont').replace(/\bi'm\b|\bim\b/g,'i am').replace(/\bi'd\b/g,'i would').replace(/\b(who|what|where|that|it)'s\b/g,'$1 is').replace(/\b(whos|whats|wheres|thats)\b/g,w=>w.slice(0,-1)+' is').replace(/\byou're\b|\bur\b/g,'you are').replace(/\bwanna\b/g,'want to').replace(/\bgonna\b/g,'going to').replace(/\bu\b/g,'you')
  .replace(/\bone\b/g,'1').replace(/\btwo\b/g,'2').replace(/\bthree\b/g,'3').replace(/\bfour\b/g,'4').replace(/\bfive\b/g,'5').replace(/\b(\d) ?(?:vs|versus|v|x) ?(\d)\b/g,'$1 against $2').replace(/\b(\d) ?(?:vs|v)\b(?! ?\d)/g,'$1 against $1').replace(/\b(?:vs|versus)\b/g,'against').replace(/\s+/g,' ').trim()
export const clean=(s,most=400)=>String(s??'').replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g,' ').replace(/\s+/g,' ').trim().slice(0,most)
const LONGEST=90 // letters. Whoever says more than this has an idea and no errand
// names: whoever is here and can be called by name. homes: [{id,name}], worlds that somebody's words grew into, and yours is the one called "Your …". Gives back {act,words,sides,most,again,place,to,who}. to: the words for a place nobody knows. most: more were asked for than there is room for.
export function hear(text,names=[],homes=[]){
  const words=clean(typeof text==='string'?text:''),out={act:WISH,words,sides:[1,1],most:false,again:false,place:null,to:'',who:''};if(!words||words.length>LONGEST)return out
  const home=s=>{const g=s.replace(/^the /,''),own=/^(?:my|our|your)(?: own)?(?: little)? (?:world|planet|home|place|earth|town|city)$/.test(g),of=/^([a-z]+'s) (?:\w+ )?(?:world|planet|home|place|earth|town|moon)$/.exec(g)?.[1];return homes.find(q=>{const n=plain(q.name);return n===g||own&&n.startsWith('your ')||of&&n.startsWith(of+' ')||n.replace(/^[a-z]+'s /,'')===g})??null}
  let t=plain(words);const called=names.map(n=>[plain(n),n]).sort((a,b)=>b[0].length-a[0].length),match=s=>{for(const [act,r] of SAID)if(r.test(s))return act;return -1}
  // Their name at the beginning or the end only says whom you mean.
  const bare=s=>{for(const [n] of called){if(s.startsWith(n+' '))s=s.slice(n.length+1);if(s.endsWith(' '+n)&&/^(hey|hi|hello|yo|ok|okay|good \w+|thanks|thank you|stop|yes|no|bye|goodbye|see you|follow me|come with me)( |$)/.test(s))s=s.slice(0,-n.length-1)}return s.trim()}
  t=bare(t);const first=match(t);if(first>=0)return {...out,act:first}
  for(let k=0;k<8;k++){
    const act=match(t);if(k&&act>=0&&act!==HELLO)return {...out,act}
    if(AGAIN.test(t))return {...out,act:FIGHT,again:true}
    for(const [r,many] of FIGHTS){const m=r.exec(t);if(!m)continue;const [a,b]=many(m.slice(1).filter(v=>v!==undefined).map(Number));if(!(a>0&&b>0))return out;return {...out,act:FIGHT,sides:[Math.min(MOST,a),Math.min(MOST,b)],most:a>MOST||b>MOST}}
    for(const [n,name] of called)for(const v of ['fight ','fight with ','fight against ','spar with ','duel ','challenge '])if(t===v+n)return {...out,act:FIGHT,who:name}
    const along=ALONG.exec(t)?.[1];if(along){const far=PLACES.find(p=>p.say.test(along));if(far&&(far.world!==undefined||!far.here))return {...out,act:GO,place:far,to:far.name};if(along.split(' ').length<=4)return {...out,act:FOLLOW}}
    const q=TOLD.exec(t),goal=(q?q[1]:t).trim(),grown=home(goal),known=PLACES.find(p=>p.say.test(goal)),who=called.find(([n])=>n===goal)
    if(grown&&(q||plain(grown.name)===goal))return {...out,act:GO,place:{id:'home',name:grown.name,home:grown.id},to:grown.name}
    if(known&&(q||known.world!==undefined||known.door||known.id==='breakwater'))return {...out,act:GO,place:known,to:known.id==='own-world'?(/([\w'\u2019]+(?: own)?(?: little)? \w+)$/.exec(words.replace(/[.!?\s]+$/,''))?.[1]??''):known.name}
    if(q&&who)return {...out,act:GO,who:who[1]};if((q||/world|place|somewhere|anywhere/.test(goal))&&SOON.test(goal))return {...out,act:GO}
    const less=t.replace(HEAD,'');if(less!==t){t=bare(less);continue}const cut=t.replace(TAIL,'');if(cut!==t){t=cut;continue}
    return FAR.test(t)&&goal.split(' ').length<=4&&/^[a-z0-9' -]+$/.test(goal)?{...out,act:GO,to:goal}:out // somewhere nobody has heard of
  }
  return out
}
