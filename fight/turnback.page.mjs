// The page's part of turning the planet back (turnback.mjs has the rule, timeroom.mjs has the time).
import {makeTurnback,turned,sunAt,keep,stay,sky,TURNS} from './turnback.mjs'
export function makeTurning({room,fight,me,say,button,busy=()=>false,placed=()=>{},calm=false,doc=globalThis.document}){
  const law=makeTurnback();let on=null,tell=0,laps=0
  if(doc?.body?.append){const s=doc.createElement('style');s.textContent='body.turning #backbar{display:none!important}';doc.body.append(s)}
  // The picture draws a body between its last place and this one, so both have to be yours.
  const here=(i,mine)=>{if(stay(fight(),i,mine))placed(i)}
  const end=()=>{on=null;sky.turn=sky.base??0;doc?.body?.classList?.remove('turning')}
  const back=room.back;room.back=w=>on?true:law.ready&&!busy()?begin(w):back.call(room,w)
  function begin(w=0){
    const s=fight().s,seconds=law.seconds(s.tick),n=law.laps,mine=keep(s,me());if(!room.stop(w,false))return false
    on={t:0,seconds,n,mine,i:me()};law.clear();doc?.body?.classList?.add('turning');say('The planet turns back',TURNS+.6);return true
  }
  return {law,sky,get on(){return !!on},begin,
    // Before the steps are lived again. dt: s this picture took.
    before(dt){
      if(!on)return;if(!room.still){end();return} // somebody took the time in their own hands
      on.t+=Math.min(dt,.05);const k=turned(on.t);room.to(on.seconds*k);sky.turn=(sky.base??0)+(calm?0:sunAt(k,on.n))
    },
    // Right before the picture is drawn: the moment is there, and you are where you were.
    after(dt){
      if(on){here(on.i,on.mine);if(on.t>=TURNS&&!room.busy){const {i,mine,seconds}=on;room.to(seconds);room.go();here(i,mine);room.touched();end();say('Everything went back. You did not.',2.6)}return}
      const s=fight().s,i=me(),c=s.climb;if(!c?.gone)return
      const more=law.step({tick:s.tick,gone:c.gone[i]??0,full:c.full?.[i]??0,flies:c.mode?.[i]==='air',dt});if(more){laps=more;tell=1.1}
      if(tell>0&&(tell-=dt)<=0&&law.ready)say(`${laps>1?`${laps} laps wound up. `:'The planet is wound up. '}${button()}: turn it back`,4)
    }}
}
