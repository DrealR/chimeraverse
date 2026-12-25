// The name of the move, small, beside whoever did it.
//
// Rule: it is there in the same picture as the move and gone in under a second. In the practice room it stays, and says what the move does.
// Rule: a move that is held grows on the screen as it grows in the hand.
// Rule: one name to a fighter. A new one takes its place without the light going out, so however fast somebody hits, nothing flashes.
// Rule: over the other one only the moves worth knowing about, and never a button. Those are not your buttons.
// Rule: however many are fighting, there is one name besides yours. It stands under the sign that says who they are, and nobody outside the picture gets one.
// Mass: in tag.page.mjs, which only draws what this says.
const {max,min,exp}=Math,clamp=(v,a=0,b=1)=>max(a,min(b,v))
export const LIFE=Object.freeze({fight:.85,practice:3.4,held:.5}) // s from the move until nothing is left of its name
export const GROWS=.4            // how much bigger a name gets on a move held to the end
const IN=.07,OUT=.25,POP=.12,AGAIN=.36,KEEP=.4,OTHERS=2 // s to come, s to go, a small jump on arrival, s between two jumps, s a big name is safe from a small one, and the size of a move that is shown over the other one
export function makeTags({practice=false,calm=false}={}){
  let tags=new Map,popped={}
  const THEIRS='theirs',key=q=>q.mine||q.lead?q.who:THEIRS,put=q=>{tags=new Map(tags).set(key(q),q)},real=q=>q&&Number.isInteger(q.who)&&q.who>=0&&typeof q.move?.name==='string'
  const begin=(q,life,k)=>{const was=tags.get(key(q)),other=!!was&&was.who!==q.who,same=!other&&was?.move.id===q.move.id
    if(was&&!same&&(other||was.move.big>q.move.big)&&was.age<KEEP)return
    const jump=!same||k===undefined,pop=k===undefined&&jump&&(popped[q.who]??9)>AGAIN;if(pop)popped={...popped,[q.who]:0}
    put({who:q.who,mine:!!q.mine,lead:!!q.lead,move:q.move,mark:q.mine?q.mark??(same?was.mark:null):null,side:(other?null:was?.side)??(q.side===-1?-1:1),age:0,life,k:k??(same?was.k:0),pop:pop?1:was?.pop??0,show:was?.show??0,size:was?.size??1,since:was?.since??0})}
  return {
    // A move came out. {who, move, mine, lead, mark, side}. lead: the one the picture follows, also when nobody plays
    came(q){if(!real(q)||!q.mine&&q.move.big<OTHERS)return;begin(q,practice&&q.mine?LIFE.practice:LIFE.fight)},
    // It is still being held. k: how far it has grown, 0 to 1. Call it every picture for as long as that is so.
    hold(who,q){if(!q||!real({...q,who})||!q.mine&&q.move.big<OTHERS)return;begin({...q,who},LIFE.held,clamp(Number.isFinite(q.k)?q.k:0))},
    step(dt){dt=Number.isFinite(dt)?clamp(dt,0,.25):0;const next=new Map
      for(const [who,q] of tags){const age=q.age+dt,show=age<q.life-OUT?min(1,q.show+dt/IN):min(q.show,max(0,(q.life-age)/OUT)),pop=max(0,q.pop-dt/.2),to=calm?1:1+GROWS*q.k+POP*pop
        if(age<q.life)next.set(who,{...q,age,show,pop,size:q.size+(to-q.size)*(1-exp(-dt/.035)),since:q.since+dt})}
      tags=next;popped=Object.fromEntries(Object.entries(popped).map(([k,v])=>[k,v+dt]))},
    look(){return [...tags.values()].map(q=>({who:q.who,mine:q.mine,id:q.move.id,name:q.move.name,does:practice&&q.mine?q.move.does:'',mark:q.mark,big:q.move.big,k:q.k,show:q.show,size:q.size,rise:calm?0:min(1,q.since*3),side:q.side}))},
    practice(on){practice=!!on},get slow(){return practice},clear(){tags=new Map;popped={}}
  }
}
// Where it stands: beside the body, or over the head on a narrow screen, on the side it was born on, and whole inside the picture. p: the body in pixels. box: the picture and what is taken above and below.
const BESIDE=30,EDGE=10
export function place(p,{wide,tall,side=1,theirs=false,over=false},box){
  if(!p||![p.x,p.y,wide,tall].every(Number.isFinite)||theirs&&(p.x<0||p.y<0||p.x>box.wide||p.y>box.tall))return null
  const x=over&&!theirs?p.x-wide/2:side>0?p.x+BESIDE:p.x-BESIDE-wide,y=theirs?p.y+4:over?p.y-tall-6:p.y-tall*.9,yy=clamp(y,box.top??EDGE,max(box.top??EDGE,box.tall-(box.bottom??EDGE)-tall))
  const c=box.column,right=c&&yy+tall>c.top&&yy<c.end?min(box.wide,c.x):box.wide // the buttons at the side, for as long as they are there
  return {x:clamp(x,EDGE,max(EDGE,right-wide-EDGE)),y:yy}
}
