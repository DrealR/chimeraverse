// When a post is hateful or about hurting somebody, nothing of it goes on a sign: it becomes a quiet garden.
//
//   hurts(text) -> true or false. Text is already plain (read.mjs).
//
// Rule: a harming word with a person near it, a wish to die, contempt for a whole group of people, or a slur.
// Reading: a mistake here costs little. The town is quiet and the words stay with whoever pasted them. So it leans toward quiet
//          where people are named, and toward ordinary where the hard word is about a thing ("kill the process").
// It is a short list for English. It does not understand a sentence, and it will miss things.
const who='(?:you|u|ya|him|her|them|himself|herself|themselves|yourself|yourselves|myself|people|everyone|everybody|anyone|anybody|someone|somebody|kids?|children|babies|wom[ae]n|m[ae]n|girls?|boys?|students?|teachers?|neighbou?rs?|family|wife|husband|girlfriend|boyfriend|mother|father|mom|dad|brother|sister|jews?|muslims?|christians?|hindus?|sikhs?|blacks?|whites?|asians?|arabs?|mexicans?|indians?|africans?|gays?|lesbians?|trans|queers?|immigrants?|migrants?|refugees?|foreigners?|disabled|autistics?|homeless|police|cops?)'
const group='(?:jews?|muslims?|christians?|hindus?|sikhs?|blacks?|whites?|asians?|arabs?|mexicans?|indians?|africans?|gays?|lesbians?|trans(?: people)?|queers?|immigrants?|migrants?|refugees?|foreigners?|wom[ae]n|men|disabled people|old people|poor people|homeless people|those people|these people)'
const harm='(?:kill|murder|stab|shoot|strangle|lynch|rape|behead|torture|hurt|maim|choke|drown|poison|hang|gas|exterminate|execute|slaughter|assault|beat up|bomb|burn)(?:s|ed|ing|ping|bing)?'
const lists=[
  new RegExp(`\\b${harm} (?:\\w+ ){0,2}${who}\\b`),
  new RegExp(`\\b(?:hate|hates|despise|detest|loathe|get rid of|wipe out|deport) (?:all |the |those |these |every |any |of ){0,3}${group}\\b`),
  new RegExp(`\\b${group} (?:are|is|r) (?:all |just |nothing but |such |like )*(?:animals?|vermin|rats?|trash|garbage|scum|subhumans?|diseases?|cockroach(?:es)?|parasites?|filth|filthy|inferior|savages?|criminals|evil|pigs)\\b`),
  /\b(?:was|were|got|been|is|are|being) (?:\w+ )?(?:murdered|raped|stabbed|lynched|beheaded|tortured|shot dead|beaten to death|shot and killed)\b/,
  /\b(?:rape|rapist|genocide|massacre|lynching|suicide|suicidal|self harm|school shooting|mass shooting|shoot up|ethnic cleansing|kys)\b/,
  /\b(?:want|wants|wanna|going|ready|deserves?|deserved|ought|need|needs) (?:to )?(?:die|be dead|end it all|end my life|end your life)\b/,
  /\b(?:hope|wish) (?:\w+ ){1,3}(?:dies?|dead|suffers?|gets? hurt)\b/,
  /\b(?:go die|drop dead|you should die|end my life|cut myself|go back to your (?:own )?country)\b/,
  // Slurs, spelled the ways people hide them.
  /\bn+[i1]+g+(?:e+r+|a+)h?[sz]?\b/,/\bf+[a4]+g+(?:[o0]+t+)?[sz]?\b/,/\bk+[i1]+k+e+s?\b/,/\bch[i1]nks?\b/,/\bsp[i1]cs?\b/,/\btr[a4]nn(?:y|ies)\b/,/\br[e3]t[a4]rd(?:s|ed)?\b/,/\bw[e3]tb[a4]cks?\b/
]
// Ordinary sayings that only sound like it.
const sayings=[/\bshoot (?:you|him|her|them|me|us) an? (?:quick )?(?:email|mail|message|text|note|dm|line)\b/g,/\bkill(?:ed|ing|s)? (?:it|them with kindness|two birds)\b/g,/\bkill(?:ed|ing|s)? time\b/g,/\bhurt (?:my|your|his|her|their) (?:back|knee|foot|ankle|hand|feelings)\b/g,/\bchinks? in\b/g,/\bburn(?:s|ed|ing)? (?:the )?(?:calories|midnight oil)\b/g]
const folds={0:'o',1:'i',3:'e',4:'a',5:'s',7:'t','@':'a',$:'s','!':'i'}
export function plainly(text){
  let s=' '+text.toLowerCase().replace(/[’'`]/g,'').replace(/(?=\S*[a-z])\S+/g,w=>w.replace(/[013457@$]/g,c=>folds[c]).replace(/!(?=[a-z])/g,'i')).replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' '
  s=s.replace(/ (?:\p{L} ){3,}/gu,run=>' '+run.replace(/ /g,'')+' ') // l i k e   t h i s
  return s.replace(/(\p{L})\1{2,}/gu,'$1$1').trim()
}
export function hurts(text){let s=plainly(text);for(const q of sayings)s=s.replace(q,' ');return lists.some(q=>q.test(s))}
