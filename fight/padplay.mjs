// Free practice, without its picture: what you just did, how long your chain is, which combos you have found, and one you have not.
//
// Rule: a press only says which move was meant. What counts in a chain is what the fight then did, so a button into the air is never a combo.
// Rule: nothing here reads a clock or rolls a die. The page says how much time went by; the same presses in the same fight give the same words.
// Rule: what is kept at the end is a handful of counts. No name, no controller, no time of day.
import {move,buttonsOf} from './padmap.mjs'
export const LINK=1.5,TOLD=1.6,LAST=8 // s of the fight between two of a chain, s a name stays, presses in the row
// What the fight says when it does something. A quick and a heavy blow begin with the same word there, so the press before it tells them apart.
// With a blade in your hand a blow is a `rush` with a tip. Without a tip the same word is the jump after somebody you sent up.
const BLOW=Object.freeze({launch:'up',send:'away',slam:'down',heavy:'down',spike:'down'}),SIGN=Object.freeze({rush:'after',dodge:'dodge',sidestep:'dodge',step:'behind',beam:'blast',grab:'grab',fling:'throw'})
export const didOf=(e,me,heavy=false)=>e.type==='spring'?(e.by!==me&&(e.to??me)===me?'parry':null):e.by!==me?null:e.type==='fist'||e.type==='rush'&&e.tip!==undefined?(heavy?BLOW[e.fist]??'heavy':'quick'):SIGN[e.type]??null
// A blade that is parried does not say whose guard it was, so it is yours unless it says otherwise.
// What a heavy blow is called once you see where it went.
const CALLED=Object.freeze({up:['Launch','Jump now, and you go after them'],away:['Send them far','A blast still catches them'],down:['Slam','Straight down'],after:['After them','Now hit them up there'],parry:['Parry','It goes back to them'],throw:['Throw','The way you leaned']})
// The combos. `did`: what the fight has to show, in this order, with nothing between. `by`: the moves you press for it, so a button that moves takes its sign along.
const combo=(id,name,did,by)=>Object.freeze({id,name,did:Object.freeze(did),by:Object.freeze(by.map(q=>Object.freeze(typeof q==='string'?{id:q,lean:null}:q)))}),leant=(id,lean)=>({id,lean})
export const COMBOS=Object.freeze([
  combo('three','One, two, three',['quick','quick','quick'],['quick','quick','quick']),
  combo('lift','Two and up',['quick','quick','up'],['quick','quick',leant('heavy','up')]),
  combo('after','Up, and after them',['up','after'],[leant('heavy','up'),'jump']),
  combo('sky','Fight in the sky',['up','after','quick','quick'],[leant('heavy','up'),'jump','quick','quick']),
  combo('fall','Up and down again',['up','after','down'],[leant('heavy','up'),'jump',leant('heavy','down')]),
  combo('away','Two and away',['quick','quick','away'],['quick','quick',leant('heavy','side')]),
  combo('more','Away, and one more',['away','blast'],[leant('heavy','side'),'beam']),
  combo('slip','Slip in',['dodge','quick'],[leant('dodge','side'),'quick']),
  combo('behind','From behind',['behind','quick'],['step','quick']),
  combo('answer','Give it back',['parry','quick'],['guard','quick']),
  combo('throw','Throw and blast',['grab','throw','blast'],['grab','beam']),
])
// The buttons of one combo: [{keys:[3],lean:'up'}, …]
export const keysOf=c=>c.by.map(q=>({keys:buttonsOf(q.id),lean:q.lean}))
const ends=(l,did)=>did.length<=l.length&&did.every((d,i)=>l[l.length-did.length+i]===d)
export const endingOf=did=>COMBOS.filter(c=>ends(did,c.did)).sort((a,z)=>z.did.length-a.did.length)[0]??null
// What the partner needs. They get up by themselves, are whole again once you leave them alone, and come back when they flew off.
export const partner=({down=0,far=0,whole=1,quiet=0})=>quiet<LINK?null:far>70?'back':down>0||whole<.995?'heal':null
export function makePlay({cards=()=>({})}={}){
  const count={},found=[],row=[];let shown=null,left=0,did=[],hits=0,quiet=9,named=null,longest=0,all=0,time=0,heavy=false,n=0
  const tell=(id,name,line)=>{shown={id,name,line,n:++n};left=TOLD},over=()=>{did=[];hits=0;named=null}
  return {
    // Which moves went down in this picture. Only what a person can see as one press.
    pressed(ids){for(const id of ids){const m=move(id);if(!m||m.from&&ids.includes(m.from))continue;count[id]=(count[id]??0)+1;if(id==='quick')heavy=false;if(id==='heavy'||id==='wind')heavy=true;row.push({id,n:++n});if(row.length>LAST)row.shift();tell(id,cards()?.[id]??m.name,m.does)}},
    // What one step of the fight did. dt: how long that step was, in the fight's own time.
    saw(events,me,dt=1/60){
      time+=dt;quiet+=dt;let new_=null;if(quiet>LINK&&did.length)over()
      for(const e of events){
        if(e.type==='hit'&&e.by===me){hits++;all++;quiet=0;continue}
        const d=didOf(e,me,heavy);if(!d)continue
        did.push(d);quiet=0;longest=Math.max(longest,did.length);if(CALLED[d])tell(d,...CALLED[d])
        const c=endingOf(did);if(c){named=c;if(!found.includes(c.id)){found.push(c.id);new_=c}}
      }
      return new_},
    // Real time, for what is on the screen.
    tick(dt){left=Math.max(0,left-dt);if(!left)shown=null},
    get shown(){return shown},get row(){return row},get quiet(){return quiet},
    // A chain is two or more. Its name is the last combo it ended in, for as long as it goes on.
    get chain(){return did.length>1?{count:did.length,hits,name:named?.name??''}:null},
    get found(){return COMBOS.filter(c=>found.includes(c.id))},get next(){return COMBOS.find(c=>!found.includes(c.id))??null},
    get kept(){return {v:1,kind:'practice',seconds:Math.round(time),moves:{...count},hits:all,longest,found:[...found]}}
  }
}
