// The street lends the wall its 120 Hz clock and takes it along when time turns back.
import {keeps} from './keeps.mjs'
import {edition} from './edition.mjs'
import {blank,step,needs} from './law.mjs'
import {voices,hoursOf} from './sight.mjs'
import {observe,watch} from './events.mjs'
import {aim,attend,sameLook} from './reader.mjs'
import {makePicture} from './picture.mjs'
import {handle,buttonName} from './glass.mjs'

export function makeTalkwall({gl,town,folks,room,girls,touch,calm,spot,shared=()=>false,rigs=()=>[],rain=()=>false,doc=document}){
  const life=folks.lives[0],hours=hoursOf(life),picture=makePicture(doc,{gl,calm})
  const {S}=life,street=town.tick
  const words=handle(doc,touch),film=keeps(room.past)
  S.wall=edition(blank(life.town.seed))
  S.bells=watch(life)
  S.outside={rain:rain(),roof:[]}
  S.look=null

  // Only the settled sisters have a fixed address. Copy it, never refer to a
  // pose in the picture from the rule. The diary keeps only changes.
  function outside(on){
    if(room.busy||room.still)return
    const roof=on&&girls?.phase==='stay'&&!girls.at?.air?girls.spot:null
    const wet=rain(),was=S.outside
    if(wet===was.rain&&(roof?roof.every((p,i)=>p.every((x,k)=>x===was.roof[i]?.[k])):!was.roof.length))return
    S.outside={rain:wet,roof:roof?.map(p=>[...p])??[]}
    film.changed()
  }
  // Record just the change of attention. No stream of camera positions, and
  // the picture cannot make an offer or move light while time is stopped.
  function look(at){
    if(room.busy||room.still)return
    // A closed street might not take another step for a long time.
    // No half-held action may wait for a reader who has walked away.
    if(!at&&S.wall.reading)S.wall=edition({...S.wall,reading:null})
    else if(sameLook(at,S.look))return
    S.look=at;film.changed()
  }
  function reading(s){
    const p=s.f[S.look?.by]
    const hasMate=p&&s.f.some(o=>o!==p&&o.side===p.side&&!o.out&&o.within<0)
    const busy=s.phase!=='fight'||!p||!s.flown?.[p.i]
    const {state,payment}=attend(S.wall,{tick:s.tick,grid:s.grid,person:p,look:S.look,busy,shared:shared(),hasMate})
    S.wall=edition(state)
    if(payment){
      p.charge=payment.charge
      s.atom.home+=payment.home
    }
  }

  town.tick=s=>{
    const result=street(s)
    if(folks.on&&!s.aloft){
      const {tick,time,grid}=s,before=S.wall.next,cast=film.recall(tick,S)
      const {next,stories}=observe(S.bells,{s,folk:life,rain:S.outside.rain})
      S.bells=next
      if(stories.length||needs(S.wall,tick)){
        const list=voices(life,s,hours,S.outside.roof)
        const scene={bodies:s.f,beams:s.beams,slabs:s.slabs,spot,rigs:rigs(),rain:S.outside.rain,cast}
        S.wall=edition(step(S.wall,{tick,time,grid,stories,voices:list,scene}))
      }
      if(S.look||S.wall.reading)reading(s)
      film.keep(tick,S,before)
    }else look(null)
    return result
  }
  return {
    get state(){return S.wall},
    paint:picture.stats,
    show(view,s,on,me,pad){
      const here=on&&folks.on&&!s.aloft&&s.grid===town.grid
      outside(here)
      if(S.chats?.[me])me=-1
      if(!here||me<0)look(null)
      if(!here){picture.hide();words(null);return}
      // Both pictures set this drawing place afresh before the light of the beams.
      const first=view.old??view,then=first.beams
      first.beams=bag=>{
        if(me>=0)look(aim(S.wall,s.tick,s.grid,s.f[me],bag))
        const button=buttonName(pad,touch)
        const page=picture.draw(bag,S.wall,s.tick,s.grid,button)
        then?.(bag)
        const allow=!pad&&me>=0&&S.wall.reading?.open!=null&&!S.wall.reading.why&&!room.still
        page?.paint()
        words(page?.amount>.45?page.spot:null,allow&&page?.amount>.94,me>=0&&!!S.look)
      }
    }
  }
}
