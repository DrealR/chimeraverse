// The public line in the game is the only input. Only the canonical words
// travel with the hands. A question belongs to these two people, right here.
import {fold,spoken,passingRemark} from './words.mjs'
import {makeBook,amount,effect} from './book.mjs'
import {body} from '../clash.mjs'
import {makeSpeech} from './flight.mjs'
import {drawWords} from './light.mjs'
import {showLeaf,welcome,lesson,questionLine} from './page.mjs'
import {gap} from './paths.mjs'
import {mouth} from './law.mjs'
import {pane,neighbour,here} from './crossing.mjs'
import {CELL,X,Z} from '../city.mjs'

const leaves=new Map([['book',0],['wordbook',0],['word book',0],['my book',0],['my words',0],['older words',1],['newer words',-1]])
const refusals=new Set(['no','nope','no thanks','no thank you','let it fade','quiet words',
  'no gracias','non','non merci','nein','nein danke','nao','nao obrigado','nao obrigada','いいえ','不要','不要了'])
const reply=line=>line.replace(/[,.!?。！、，\s]+/gu,' ').trim()
const reason={empty:'Gather a little light before you speak.',busy:'Wait until you have your feet or wings again.',
  soon:'Give that breath a moment.',full:'The air is full. Let one word land.'}
const EARSHOT=40
function nearby(s,me,o,range=EARSHOT){
  const f=s.f[me]
  if(!here(o)||!here(f)||o===f||s.f[o.i]!==o||!neighbour(s.minds[o.i])||s.flown[o.i]||
     o.shut||o.down>0||s.phase!=='fight'||s.climb?.mood==='fight'||gap(o.x,f.x)>range)return false
  // A tiny voice can cross open air. Check again when the answer comes.
  const solid=([x,y,z])=>s.grid.get(Math.floor(x/CELL)+X/2,Math.floor(y/CELL),Math.floor(z/CELL)+Z/2)
  return !pane(mouth(f),mouth(o),solid)
}
// The same unobstructed view as a rival uses to read a threat (64 m).
// Someone I can see just beyond earshot has not heard my word.
function listener(s,me){
  let who,metres=64
  for(const o of s.f)if(nearby(s,me,o,metres)){
    const d=gap(o.x,s.f[me].x)
    if(!who||d<metres){who=o;metres=d}
  }
  if(!who)return {tip:'Stand within '+EARSHOT+' m of a free Chimera, with clear air between you.'}
  const heard=metres<=EARSHOT
  const tip=who.name+' is about '+Math.ceil(metres)+' m away. '+(heard?'Stay':'Move')+' within '+EARSHOT+' m.'
  return {tip,who:heard?who:null}
}
const definition=/^(it|that|[\p{L}\p{M}]{1,24})\s+(?:means|significa|veut dire|heisst|=)\s+(.+)$/u
const title=text=>fold(text.trim()).replace(/[!.]+$/u,'')
const help=/^(word help|help with words|how to speak|how do words work\??)$/
const order=k=>({say:k,seconds:0})
const deniedMove=(text,m)=>m.kind==='move'&&(passingRemark(text)||/\b(no|never|not|dont|cancel|stop|nobody)\b/.test(fold(text))&&
  /\b(fire|water|stone|wind|light|dark|sound|time|thread|seed)\b/.test(fold(text)))

// Prepare the first cue once, while the street loads. Price two examples
// with the real reader, flight and pen so their first use is off the fight
// clock. No live body, orders, log, storage or renderer is connected here.
let firstHint
function windHint(text){
  if(firstHint)return firstHint
  function example(charge){
    const f=[0,1].map(i=>({...body({mass:90}),i,x:[0,8,4*i],v:[0,0,0],face:[0,0,i?-1:1],
      target:1-i,heldBy:[],guard:i?0:-1,down:0,charge}))
    const s={f,minds:[false,true],phase:'fight',time:0,tick:0,wells:[],total:{paid:0,heat:0}}
    const u=[{},{guard:true}],v=makeVoice({ask:a=>{u[0]=a},note:()=>{}})
    const speech=makeSpeech({s,solid:()=>0,water:()=>null,pals:()=>false,say:(_,at,e)=>v.hear(e,0,s)})
    v.send(text,{kind:'none'},{s,me:0})
    speech.step(1/120,u)
    const wind=s.say?.air[0]
    if(!wind)return
    const puppets=[{kind:'oro',head:{at:wind.x,q:[0,0,0,1]}}]
    drawWords({glow(){}},s.say,{puppets})
    u[0]={}
    for(let k=0;k<18&&wind.heldBy<0;k++){
      s.tick++;s.time+=1/120
      speech.hands(u,o=>s.minds[o.i])
      speech.step(1/120,u)
    }
    return {cost:s.total.paid,percent:100*s.total.paid/charge,wind}
  }
  const small=example(8e6),full=example(50e6)
  if(!small||!full)return text
  const answer=small.wind.heldBy===1&&full.wind.heldBy===1?' Guard can catch it.':''
  firstHint=effect(small.wind.form)+'. Costs '+small.percent+'% of your light, up to '+amount(full.cost)+'.'+answer
  return firstHint
}

export function makeVoice({note,ask,put,store,queued,speaker}){
  const book=makeBook(store)
  let pending=null,question=null,lastSteam=-1,first=null,send=null,toLine=null
  function close(){question?.finish?.();question=null}
  function offer(q,o,s){
    close()
    const token={}
    question={...q,o,at:s.time,token}
    const text=o.name+' heard a small breath. “What does '+q.word+' mean?”'
    if(!put||!send)return note(text+' Try “it means wind push” or say “no”.')
    // A press belongs to one question. Old buttons cannot teach the next
    // neighbour, even when the same word is heard twice.
    question.finish=questionLine({text:text+' Choose a meaning, or type “it means wind push”.',
      latest:book.latest,put,choose:key=>{
        if(question?.token===token)send(key?'it means '+key:'No thanks')
      }})
  }
  function answer(match,s,me,outside){
    const q=question
    if(q&&!outside&&(s!==q.s||q.me!==me||q.from!==s.f[me]||s.time<q.at||s.time-q.at>30||!nearby(s,me,q.o))){
      close()
      note('That question has passed. Say the sound nearby to ask again.')
      return
    }
    if(outside||!q||!['it','that',q.word].includes(match[1])){
      note('Teach one sound when someone nearby asks about it.')
      return
    }
    const form=spoken(match[2])
    if(!form||form.tiny){note('Try a shape you know, or say “no”.');return}
    const kept=book.teach(q.word,form.key,q.o.name)
    const call='/'+q.o.name.toLowerCase()+' '+q.word
    note(q.o.name+' will remember “'+q.word+'” as “'+form.key+'”'+(kept?' on this device.':' for this walk.')+
      ' Try “'+call+'” to hear it back.')
    close()
  }
  return {
    welcome(write,open){
      send=write;toLine=open;first=welcome(write,open)
      if(first){
        first.title=windHint(first.textContent)
        first.setAttribute('aria-description',first.title)
      }
    },
    pad(){
      if(first?.getBoundingClientRect().height&&document.activeElement===document.getElementById('line'))first.focus()
    },
    // The first caption promises “my words”. That phrase must never
    // get filed as a wish for a worker. Leave all three replies, bare
    // names, ordinary conversation and refusals with the person there.
    direct(text){
      if(!toLine||typeof text!=='string'||text.length>400)return false
      const line=title(text),meaning=question&&definition.exec(line)
      const answer=meaning&&['it','that',question.word].includes(meaning[1])
      if(!answer&&!leaves.has(line)&&line!=='forget my words'&&!help.test(line)&&!/^\/say(?:\s|$)/u.test(line)){
        // Beside a worker, “wind push” is for the air. “Change wind
        // push” is for the worker. Bare roots and unfamiliar names stay
        // with the listener unless I address the air first.
        const q=spoken(text)
        if(!q?.explicit&&!(q?.saidVerb&&q.key===line.replace(/\s+/gu,' ')))return false
      }
      toLine()
      return true
    },
    queue(list,a){
      if(a.say==='no'){
        for(let k=list.length-1;k>=0;k--)if(list[k].say)list.splice(k,1)
        list.unshift(a)
        return true
      }
      if(list.length>=6){note('Give your other orders a moment.');return false}
      list.push(a)
      return true
    },
    order(text,m,local=true,who){
      if(deniedMove(text,m))return null
      const form=local&&spoken(text,m)
      if(!form)return m.act??null
      const name=form.tiny&&who&&book.recall(form.unknown)
      if(form.tiny&&(!name||name.who!==who))return null
      // A requested demonstration can answer the person who asked.
      // Carry their seat on the order, never a private name or a point.
      const a=order(name?name.key:form.key),by=speaker?.()?.i
      if(Number.isInteger(by))a.mate=by
      return a
    },
    send(text,m,{s,me,outside=false,trip=false,shared=false}){
      const line=title(text)
      if(outside&&line==='/say')return true
      if(line==='/say'||help.test(line)){
        const local=!shared&&!outside&&!trip
        lesson({put,note,send,speaker:local&&(speaker??(()=>s.f[me])),tip:local&&listener(s,me).tip})
        return true
      }
      const match=definition.exec(line)
      if(leaves.has(line)||line==='forget my words'||match){
        if(shared||outside){note('Only the person here can open or change this book.');return true}
        if(match){if(!trip)answer(match,s,me,outside);else note('Wait until you land.');return true}
        if(line==='forget my words'){
          pending=null;close()
          note(book.forget()?'Your pages and taught names are gone from this device.':'This walk’s pages are clear. I could not reach the shelf on this device.')
        }else showLeaf(book,leaves.get(line),{put,note,send})
        return true
      }
      const answerLine=reply(line)
      if(refusals.has(answerLine)){
        if(shared||trip||outside)return false
        const asked=!!question
        if(asked)note('No need to tell anyone.')
        close()
        // A polite refusal belongs to the question. A direct “no” or
        // “let it fade” still recalls the player's other words.
        if(asked&&!['no','let it fade','quiet words'].includes(answerLine))return true
        if(!pending&&!queued?.()&&!s.say?.air.some(q=>q.heldBy===me||q.by===me&&q.heldBy<0)){
          if(!asked&&line==='let it fade'){note('Your hands are clear.');return true}
          return asked
        }
        pending=null
        ask(order('no'))
        return true
      }
      if(deniedMove(text,m)){note('I left that one alone.');return true}
      const form=spoken(text,m)
      if(!form)return false
      if(trip||shared){
        note(trip?'The air will carry a word when you land.':'Words stay on your own street for now.')
        return true
      }
      const learned=form.tiny&&!outside&&book.recall(form.unknown)
      if(learned)note(learned.who+' remembers “'+form.unknown+'” as “'+learned.key+'”.')
      if(pending&&(pending.s!==s||pending.me!==me||s.time-pending.at>4||s.time<pending.at))pending=null
      const tiny=form.tiny&&!learned
      if(tiny&&pending){note('Let the first little breath out.');return true}
      const waiting=tiny&&!outside?{s,me,from:s.f[me],word:form.unknown,at:s.time}:null
      if(ask(order(learned?.key??form.key))!==false&&waiting)pending=waiting
      return true
    },
    hear(e,me,s){
      if((e.origin??e.by)===me)book.hear(e)
      if(e.otherOrigin===me&&e.otherKey)book.hear({...e,key:e.otherKey,part:e.part==='bend'?'bent':e.part})
      if(e.by!==me&&e.to!==me)return
      if(e.by===me){
        if(e.part==='refuse'){if(e.tiny)pending=null;note(reason[e.why]);return}
        if(e.part==='speak'){
          if(e.tiny){
            const q=pending
            pending=null
            const heard=q?.s===s&&q.me===me&&q.from===s.f[me]&&s.time>=q.at&&s.time-q.at<=4?listener(s,me):null
            if(heard?.who)return offer(q,heard.who,s)
            return note('A small curl of breath. '+amount(e.energy)+'.'+(heard?' '+heard.tip:''))
          }
          const more=e.echo?' The echo is thinner.':e.fresh?' A new pair shines.':''
          note('“'+e.key+'” · '+amount(e.energy)+'.'+more+(book.found===1&&!e.echo?' Say “my words” to read it back.':''))
          return
        }
        if(e.part==='catch')note('You caught it. Lean to aim. Release Guard to send it back, or hold until it fades.')
        if(e.part==='bend')note('Your wind turned a passing word.')
        if(e.part==='carry')note(s.f[e.to].name+' took '+amount(e.energy)+' from the air.')
        if(e.part==='mend')note('A lost plate found its way back.')
      }
      if(e.part==='steam'&&s.time-lastSteam>.5){
        lastSteam=s.time
        note('Steam rose. '+amount(e.energy)+' boiled '+Math.round(e.kilos*1000)+' g of water.')
      }
    }
  }
}
