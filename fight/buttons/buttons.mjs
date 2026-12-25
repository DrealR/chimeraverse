// Every button and what it does, as one big page two people can stand in front of and change. Words only: the game reads padmap.mjs, never this.
// state: now = works in the game today. building = agreed, not in the game yet. open = still being decided.
export const STATES=Object.freeze({now:'In the game',building:'Being built',open:'Not decided yet'})
export const MODES=Object.freeze([['fight','Fighting'],['powers','Your powers (L2 held)'],['carry','Holding somebody']])
const b=(id,side,glyph,keys,modes)=>Object.freeze({id,side,glyph,keys,modes})
// one line: [when you tap it, when you hold it, state]
export const BUTTONS=Object.freeze([
  b('l2','left','L2',[6],{fight:['Charge','Fills you with light. Stand still or hang there','now'],powers:['','You are holding it now','now']}),
  b('l1','left','L1',[4],{fight:['Block. At the last moment: parry','The block stays up. With ✕: flash step','now']}),
  b('create','left','Create',[8],{fight:['Back five seconds','Runs backwards','now']}),
  b('touch','left','Touchpad',[17],{fight:['Chat, or make a wish','Say a spell','open']}),
  b('dpad','left','✚',[12,13,14,15],{fight:['↑ give light  ↓ call for light  ← trade places  → become one','','now'],powers:['← → your next three powers  ↑ blade out or away  ↓ camera','','building']}),
  b('ls','left','L',[10],{fight:['Push: move. Click: run, and the gears come by themselves','','now']}),
  b('r2','right','R2',[7],{fight:['Grab them','Today also your second moves: □ throw the city, △ gravity well, ✕ step behind them, ○ blade','now'],powers:['A long hand pulls them to you','Let go: pushes them away','building'],carry:['','Swings them. Let go: throw where you lean','building']}),
  b('r1','right','R1',[5],{fight:['Quick blast','The beam keeps pouring. In a clash: push','now'],powers:['','The big beam. Your light runs into your hands, you can fly. Let go: out','now']}),
  b('options','right','Options',[9],{fight:['Pause','','now']}),
  b('triangle','right','△',[3],{fight:['Heavy hit. ↑ lifts, ↓ slams, sideways sends them far','Winds up. Breaks a block','now'],powers:['Power 2. Today: gravity well','Bigger: more of your light goes in','building'],carry:['Slam them down','','building']}),
  b('circle','right','○',[1],{fight:['Dodge. Being hit: break free. In the air, standing still: drop','','now'],powers:['Still dodge, always','','building']}),
  b('square','right','□',[2],{fight:['Light hit. Tap, tap, tap','','now'],powers:['Power 1. Today: throw the city','Bigger: more of your light goes in','building'],carry:['Hit them','','building']}),
  b('cross','right','✕',[0],{fight:['Jump','Climb. While moving: boost','now'],powers:['Power 3. Today: step behind them','Bigger: more of your light goes in','building'],carry:['Leap up with them','','building']}),
  b('rs','right','R',[11],{fight:['Push: look. Click: lock on. Click again: let go','','now']}),
])
export const SLOTS=Object.freeze(['square','triangle','cross'])
// A spell is words. These few already make a crowd; the last column is what L2 does to all of them.
export const WORDS=Object.freeze({
  form:['blast','beam','wall','whip','rain','blade','ring','fist'],
  nature:['water','fire','cold','wind','light','push','pull','shaking'],
  way:['goes straight through','comes back to me','splits in three','holds them still','bounces off everything','follows them'],
  size:['small','big','giant'],
})
export const count=(w=WORDS)=>Object.values(w).reduce((n,l)=>n*l.length,1)
export const spell=({form,nature,way,size})=>`A ${size} ${form} of ${nature} that ${way}`
export const key=(mode,id,at)=>`${mode}/${id}/${at}`
export const said=(edits,mode,id,at)=>edits[key(mode,id,at)]??BUTTONS.find(q=>q.id===id)?.modes[mode]?.[at]??''
// Everything somebody changed, as lines a person can read out or paste.
export function changes(edits){
  const out=[];for(const [mode,title] of MODES)for(const q of BUTTONS)for(const at of [0,1]){const was=q.modes[mode]?.[at]??'',now=edits[key(mode,q.id,at)];if(now===undefined||now===was)continue
    out.push(`${title} · ${q.glyph} ${at?'held':'tap'}: ${now||'nothing'}${was?` (was: ${was})`:''}`)}
  if(edits.ideas?.trim())out.push('Ideas: '+edits.ideas.trim());return out
}
