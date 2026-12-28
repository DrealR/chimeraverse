// Mei keeps the eight visitors. Each is a pilot of a real tournament suit.
// The identity sent to a second player stays byte-for-byte the same.
import {moon_phase} from './moon-rule/laws.mjs'
import {STORIES} from './volumes.mjs'
const roles=[
 ['Julep II','creature'],['Spark II','scheherazade'],['Cobalt II','beowulf'],['Torch II','achilles'],
 ['Skip II','nemo'],['Monarch II','robin'],['Latch II','monkey'],['Silk II','count']
]
export const lineup=Object.freeze(roles.map(([uniform,id],n)=>{
 const h=STORIES.find(q=>q.id===id)
 if(!h||!h.source||!h.price)throw Error('Missing book or price for '+id)
 return Object.freeze({...h,uniform,i:22+n})
}))
const players=new WeakMap(),rounds=new WeakMap()
export function meet(g,book=[],last=null){
 if(!g||!g.show||g.many!==30||g.flight||g.people?.length!==30||g.s?.f?.length!==30)return
 const previous=rounds.get(g)
 if(previous&&previous.round===g.bout)return
 const roles=[]
 for(const h of lineup){
   const p=g.people[h.i]
   if(p?.pilot!=='Breakwater'||p.name!==h.uniform||p.own||p.shade||p.chassis)continue
   players.set(p,h);roles.push(h)
 }
 rounds.set(g,{round:g.bout,roles:Object.freeze(roles),heard:new Set(),page:null,gifts:[],book,last,bearer:null})
}
export const legend=p=>players.get(p)??null
export const label=p=>legend(p)?.name??p?.name??''
// A shared seat is reserved by its old suit name. Always repeat that
// name on entry and after an interrupted connection.
export function introduction(p,shared){
 const h=legend(p)
 return h&&shared?h.name+' ('+p.name+')':label(p)
}
const none=Object.freeze([])
export const castList=g=>rounds.get(g)?.roles??none
const away=(g,h)=>{
 const f=g?.s?.f[h.i]
 return !f||!!g.result||!!g.flight||f.out||f.within>=0||legend(g.people[h.i])!==h
}
export const leaf=g=>castList(g).map(h=>({...h,out:!!away(g,h)}))
export function openBook(g,id){
 const h=castList(g).find(x=>x.id===id)
 return !h||away(g,h)?-1:h.i
}

// Chai keeps the Meme Factory. The patterns refer to the common grain catalogue.
// No captions, images, sounds, chat or names arrive from a stranger. Only a
// contact signed by the game can turn the page. A defender owns the parry.
const shape=(family,action,a,b,rank,reply=false)=>Object.freeze({family,action,lines:Object.freeze([a,b]),rank,reply})
export const signs=Object.freeze({
 clash:shape('pointing-twins','Clash','After you.','No, after you.',7),
 'seam-open':shape('joined-pair','Beam clash','Two flashlights.','One very long battery.',9),
 'seam-reached':shape('two-colour-coat','Beam hit','Asked for a little sunshine.','Got the whole morning.',6),
 spring:shape('last-hit-parry','Parry','Express delivery.','Return to sender.',8,true),
 soak:shape('calm-sip','Block','Quiet please.','I’m wearing the library.',4,true),
 hit:shape('doubt-button','Hit','Knock knock.','That was the doorbell.',2),
 burn:shape('fire-fine','Beam hit','Found my reading light.','It has a range setting?',5),
 pelt:shape('flip-landing','Debris hit','Special delivery.','Some assembly required.',7),
 grab:shape('frozen-room','Grab','Group picture.','Nobody move.',4),
 fling:shape('space-loop','Throw','Window seat, please.','Window sold separately.',8),
 slam:shape('tuck-bow','Slam','And for my next trick…','A floor inspection.',8),
 dive:shape('box-diver','Dive','Who ordered the ground?','It’s here early.',7),
 more:shape('thousand-hands','Echo hit','I came alone.','We can explain.',6),
 'saber-out':shape('wandering-eye','Disarm','Hands free.','A little too free.',6)
})
export const latest=g=>rounds.get(g)?.page??null
export const archive=g=>rounds.get(g)?.gifts.slice()??[]
const seat=i=>Number.isSafeInteger(i)&&i>=0&&i<30
export function collect(g,events){
 const v=rounds.get(g)
 if(!v||!v.roles.length||v.round!==g.bout||g.flight||!Number.isSafeInteger(g.s.tick)||g.s.tick<0||!Number.isFinite(g.s.time)||g.s.time<0)return
 for(const e of events){
   if(!e||!Object.hasOwn(signs,e.type)||v.heard.has(e.type)||!seat(e.by)||!seat(e.to)||e.by===e.to||e.type==='more'&&e.part!=='hit')continue
   const kind=signs[e.type],speaker=kind.reply?e.to:e.by
   const hero=legend(g.people[speaker])??legend(g.people[speaker===e.by?e.to:e.by])
   if(!hero)continue
   v.heard.add(e.type)
   const n=moon_phase(v.heard.size,0)
   // Keep the actual upper/lower and left/right order at this contact.
   // Coarse bearings only. This card never contains a custom name.
   const one=g.s.f[e.by]?.x,two=g.s.f[e.to]?.x
   const across=two&&one?[two[0]-one[0],two[1]-one[1],two[2]-one[2]]:null
   const silhouette=across&&across.every(Number.isFinite)?
      Object.freeze({dir:(across[0]||across[2])<0?-1:1,
        rise:Math.round(18*Math.sin(Math.atan2(across[1],Math.hypot(across[0],across[2])))),
        meters:Math.round(Math.hypot(...across))}):null
   const card=Object.freeze({silhouette,round:g.bout,seed:g.seed,world:g.course,tick:g.s.tick,seconds:Math.round(g.s.time*10)/10,
     hero:hero.id,name:hero.name,partner:legend(g.people[hero.i===e.by?e.to:e.by])?.id??null,lead:hero.i===e.by,tint:hero.tint,by:e.by,to:e.to,type:e.type,action:e.type==='clash'&&e.fist?'Fist clash':kind.action,
     family:kind.family,lines:kind.lines,rank:kind.rank,feathers:n,moon:n===8})
   v.gifts.push(card)
   // A different event can win a round. Another camera reading a page cannot.
   const rank=c=>c.rank*4+((g.bout+Object.keys(signs).indexOf(c.type)*5)%13)
   const best=!v.page||rank(card)>rank(v.page)?card:v.page
   v.page=best===card?card:Object.freeze({...best,feathers:n,moon:n===8})
 }
}
export const keepsake=g=>rounds.get(g)?.last??null
// Only a moon made on this field or brought through the last crossing
// may follow a pilot. The attendant is a guest of the picture alone.
export function phase(g){
 const v=rounds.get(g)
 return v?moon_phase(v.heard.size,v.last?.moon===true?1:0):0
}
export function giveMoon(g,id){
 const v=rounds.get(g),i=openBook(g,id)
 if(!v||i<0||phase(g)!==8)return false
 v.bearer=v.bearer===i?null:i
 return true
}
export function carrying(g){
 const v=rounds.get(g)
 if(!v||g.flight)return -1
 if(v.bearer!=null)return v.bearer
 const story=v.page?.moon?v.page:v.last?.moon?v.last:null
 if(!story)return -1
 const h=v.roles.find(q=>q.id===story.hero)
 return h&&!away(g,h)?h.i:-1
}
export function progress(g,id){
 const h=castList(g).find(p=>p.id===id)
 if(!h)return null
 const i=h.i,level=g.grow?.who?.[i]?.level??{},score=g.tally?.[i]?.downs??0
 const past=rounds.get(g).book.filter(x=>x.fighters?.[i]?.name===h.name&&x.clean&&!(x.seed===g.seed&&x.round===g.bout))
 const moves=Object.entries(level).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1])
 const friends=new Set()
 for(const q of [...archive(g),...(rounds.get(g).last?[rounds.get(g).last]:[])]){
   const j=q.by===i?q.to:q.to===i?q.by:-1
   const p=castList(g).find(v=>v.i===j)
   if(p)friends.add(p.name)
 }
 return {level:Math.max(1,...Object.values(level)),moves,score,met:[...friends],
    rounds:past.length,wins:past.filter(r=>r.winners?.includes(i)).length,
    peak:Math.max(1,...past.map(r=>r.fighters[i].level||1),...Object.values(level))}
}
