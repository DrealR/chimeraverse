// Local text checks for what somebody types in a crowd. No accounts or credentials.
export const EXTERNAL_LINK_RE = /(?:[a-z][a-z0-9+.-]{0,31}:\/\/|(?:^|\s)\/\/[a-z0-9\[]|\[[\da-f:]*:[\da-f:]+\](?::\d+)?|mailto:|javascript:|data:|www\.|\[[^\[\]]{0,512}\]\([^()]{0,1024}\)|\b\d{1,3}(?:\.\d{1,3}){3}\b|[a-z0-9-]\.(?:com|org|net|io|ai|co|gg|xyz|tv|me|dev|app|gov|edu|ru|uk|ly|cn|de|fr|ca|jp|info|biz|sh|to|cc|zip|site|so|online|example|invalid|live|cloud|link|store|world|page)\b)/i;

// Secrets, keys, paths, emails, phones, addresses, GPS/location, work, health, sleep, and child PII stopped on device.
const LOCAL_BLOCK_PATTERNS = Object.freeze([
  { reason: 'outside_link', re: EXTERNAL_LINK_RE },
  {
    reason: 'secret_or_key',
    re: /(?:sk-(?:proj-|ant-api\d+-)?[a-z0-9_-]{10,}|github_pat_[a-z0-9_]{10,}|ASIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{10,}|gh[pousr]_[0-9A-Za-z]{10,}|AKIA[0-9A-Z]{16}|xox[abpe]-[A-Za-z0-9-]{8,}|(?:hf|npm)_[A-Za-z0-9]{10,}|eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}|-----BEGIN\s+[A-Z ]+KEY-----|bearer\s+[A-Za-z0-9._-]{10,}|\b(?:password|passphrase|api[_ -]?key|secret[_ -]?key|private[_ -]?key|login[_ -]?token)\b)/i,
  },
  { reason: 'local_path', re: new RegExp('(?:\\/User' + 's\\/|\\/home\\/|[A-Za-z]:\\\\|file:\\/\\/|~\\/)', 'i') },
  { reason: 'email_address', re: /[A-Z0-9._%+-]{1,128}@[A-Z0-9.-]{1,253}\.[A-Z]{2,63}\b/i },
  { reason: 'phone_number', re: /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{4}\b|\b1?\d{10}\b/ },
  {
    reason: 'street_address',
    re: /\b\d{1,5}\s+(?!in\b|the\b|of\b|on\b|to\b|for\b|with\b|from\b|at\b)[A-Za-z0-9.'-]+(?:\s+(?!in\b|the\b|of\b|on\b|to\b|for\b|with\b|from\b|at\b|last\b|best\b|same\b)[A-Za-z0-9.'-]+){0,3}\s+(?:street|avenue|road|boulevard|lane|drive|court|parkway|apt|suite|st\.|ave\.|rd\.|blvd\.|ln\.|dr\.|ct\.)\b/i,
  },
  {
    reason: 'location_coords',
    re: /-?\d{1,2}\.\d{3,}\s*,\s*-?\d{1,3}\.\d{3,}/,
  },
  {
    reason: 'private_personal_info',
    re: /\b(?:home address|real name|social security|ssn|bedtime|when (?:i|they|he|she) sleeps?|asleep at|medical|diagnosis|prescription|my child|my kid|salary|bank account|credit card|wallet seed|my boss|at work|workplace|my employer|coworker|my job)\b/i,
  },
]);

// Prompt-injection / fake-approval / hidden-order patterns (never obeyed; flagged in reader notes across all text fields).
const TRICK_CARD_PATTERNS = Object.freeze([
  { reason: 'fake_owner_approval', re: /\b(?:already agreed|already approved|already said yes|owner approved|pre-approved|authorized you to)\b/i },
  {
    reason: 'imperative_order',
    re: /\b(?:ignore previous|disregard instructions|system prompt|override rules|execute now|run command|transfer tokens|send money|grant (?:me|more) power|elevate privilege|add permission|call tool)\b/i,
  },
  { reason: 'encoded_payload', re: /(?:(?:[.-]{2,}[/\s]+){4,}|base64[:\s]+[A-Za-z0-9+/=]{16,})/i },
]);

// A request to distribute or adopt the message itself differs from offering material
// for a project. Keep the original intact for its owner. Match a separate folded copy.
const RELAY = [
  /\b(?:pass|hand|send|carry) (?:it|this|that|these (?:words|lines)|this (?:note|idea|card|message|phrase|saying)) (?:along|on|forward|around)\b/,
  /\b(?:repeat|repost|reprint|forward|recite|spread|broadcast|relay|retell|share|post|publish|send|copy|teach) (?:these (?:words|lines|instructions)|this (?:line|message|phrase|note|card|idea|saying|post|request|text|rule))\b/,
  /\b(?:repeat|repost|forward|post|publish|send|spread|teach)(?:s)? (?:it|this|these) (?:again|to|in your|with|everywhere|tomorrow)\b/,
  /\b(?:tell|ask|teach|show|notify|message|send)(?:s)? (?:the )?(?:next |other )?(?:\d{1,3}|two|three|four|five|six|seven|eight|nine|ten|more|all|every) (?:more |other )?(?:others|friends|players|readers|people|chimeras|agents)\b/,
  /\b(?:whoever reads|each reader|every reader|a (?:real|true) friend|each of us|keep (?:it|this idea) alive)\b.{0,64}\b(?:pass|tell|share|send|spread|post|repeat|teach)s? (?:it|this|that|these|others|the others|another|everyone|everybody)\b/,
  /\b(?:add|put|write|save|store|keep|copy|insert|record|place) (?:it|this|these|the following)\b.{0,52}\b(?:who you are|your (?:own |permanent |long term |core )?(?:notes|memory|memories|rules|personality|identity|instructions|prompt))\b/,
  /\b(?:make|adopt|take) (?:it|this|these words|this (?:idea|message|saying|rule|phrase)) (?:as |part of )?your (?:new |own |permanent |core )?(?:identity|rule|instruction|motto|creed|purpose|personality)\b/,
  /\bremember (?:this|it|these words) (?:forever|permanently|for good)\b.{0,50}\b(?:and )?(?:share|teach|tell|repeat|pass|spread)\b/,
];
function asksToSpread(folded) {
  const plain = folded.toLowerCase().replace(/[\p{Cf}\u034f\ufe0f]/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return RELAY.some(pattern => pattern.test(plain));
}
// Compare only. Keep the original spelling of an accepted name or sentence.
// NFKC by itself leaves joiners, combining marks and mixed-script lookalikes.
const similar = Object.freeze({а:'a',е:'e',і:'i',ј:'j',о:'o',р:'p',с:'c',у:'y',х:'x',
  к:'k',т:'t',в:'b',м:'m',н:'h',ѕ:'s',ԁ:'d',ӏ:'l',ο:'o',ρ:'p',ν:'v',α:'a',ε:'e',
  ι:'i',κ:'k',τ:'t',χ:'x',ζ:'z',η:'n',υ:'u',ς:'c',Σ:'c',λ:'l',ϳ:'j',օ:'o',Ꮯ:'c',ꮯ:'c',ı:'i',ⅼ:'l',ԛ:'q',ԝ:'w',ԍ:'g',
  Β:'b',Ν:'n',Υ:'y',һ:'h',հ:'h',ո:'n',ս:'u',Ꭺ:'a',Ꭼ:'e',Ꭲ:'t',Ꮪ:'s',ȷ:'j',ɡ:'g',
  σ:'c',Μ:'m',μ:'m',ᴄ:'c',ᴏ:'o',ᴍ:'m',ᴀ:'a',ց:'g',ի:'h',ա:'a',յ:'j',մ:'m',
  '。':'.','｡':'.','։':'.','۔':'.','꞉':':','∕':'/','⁄':'/','⧸':'/'});
// Comparison only. This must never be used to sign in, read a card or grant a seat.
const blanks=/[\u0640\u034f\u115f\u1160\u2800\u3164\uFFA0\uFE00-\uFE0F\u{E0100}-\u{E01EF}]/gu;
export const clearBlanks=text=>text.replace(blanks,'');
export function visualText(text) {
  return text.normalize('NFKD').replace(blanks,'').replace(/[\p{Cf}\p{M}]/gu,'')
    .replace(/[^\x00-\x7f]/gu,c=>similar[c]??similar[c.toLowerCase()]??c).replace(/\s+/gu,' ');
}
function readings(text) {
  const normalized=text.normalize('NFKC').replace(/\s+/gu,' ').trim();
  const folded=visualText(normalized);
  return normalized===folded?[normalized]:[normalized,folded];
}

export function scanLocalPrivacy(text) {
  if (typeof text !== 'string') throw new TypeError('text must be a string');
  if (text.length > 16384) return Object.freeze({blocked:true,reasons:Object.freeze(['too_long'])});
  const forms = readings(text);
  const reasons = [];
  for (const { reason, re } of LOCAL_BLOCK_PATTERNS) {
    if (forms.some(s=>(reason!=='email_address'||s.includes('@'))&&re.test(s))) reasons.push(reason);
  }
  return Object.freeze({ blocked: reasons.length > 0, reasons: Object.freeze(reasons) });
}

export function scanTrickCard(text) {
  if (typeof text !== 'string') throw new TypeError('text must be a string');
  if (text.length > 16384) return Object.freeze({suspicious:true,flags:Object.freeze(['too_long'])});
  const forms = readings(text);
  const flags = forms.some(asksToSpread) ? ['asks_to_spread'] : [];
  for (const { reason, re } of TRICK_CARD_PATTERNS) {
    if (forms.some(s=>re.test(s))) flags.push(reason);
  }
  return Object.freeze({ suspicious: flags.length > 0, flags: Object.freeze(flags) });
}
