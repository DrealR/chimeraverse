import {signed,pending,MAX_CREW,homeSide} from './accord.mjs'
import {makeForum} from './forum.mjs'
// The view of an actual person, in this sky, at this tick.
import {JOBS} from './pilots.mjs'
import {price} from './lessons.mjs'
export function makeCrew({nav,root,add,button,say,attr,press,show,open,command}){
 let target=-1,side=-1,model=null,picked=-1,home=-1,viewing=-1
 const entry=button(nav,'Crew',()=>{open();toggle(sheet.hidden)})
 const sheet=add(root,'section','over crew')
 attr(sheet,'aria-label','Meet the crew')
 const top=add(sheet,'div','who'),stamp=add(top,'span','kicker','Crew')
 button(top,'Close',()=>toggle(false))
 const worlds=add(sheet,'div','bank')
 const choose=i=>{side=i;target=-1;sync()}
 const tabs=[0,1].map(i=>button(worlds,'',()=>choose(i)))
 const forum=makeForum({sheet,add,say,attr,press,show,button,command})
 const circle=add(sheet,'div','stars')
 const pilots=Array.from({length:MAX_CREW},(_,j)=>button(circle,'',()=>{
   target=model.sides[side].roster[j]?.id??-1;sync()
 }))
 const hero=add(sheet,'div','folio')
 const person=add(hero,'div','who'),title=add(person,'b','title small'),badge=add(person,'span','signal')
 const status=add(hero,'div','dim')
 const origin=add(hero,'div','tip')
 const role=add(hero,'div','oath')
 const cost=add(hero,'strong'),act=add(hero,'div','tip'),debt=add(hero,'div','dim')
 const rail=add(hero,'div','rail')
 const play=button(rail,'Play',()=>{const i=target;toggle(false);command('seat',i)},'main')
 const follow=button(rail,'Follow',()=>{const i=target;toggle(false);command('follow',i)})
 const jobs=add(sheet,'div','assign')
 const note=add(jobs,'div','dim')
 const options=add(jobs,'div','options')
 const wishes=['auto',...JOBS].map(id=>[id,button(options,id==='auto'?'Own call':id[0].toUpperCase()+id.slice(1),()=>command('wish',{id:target,job:id}))])
 const where=add(sheet,'div','dim'),links=add(sheet,'div','dim'),record=add(sheet,'div','dim')
 sheet.hidden=true
 function toggle(showing){
   show(sheet,showing);press(entry,showing)
   if(showing){side=-1;target=-1;sync()}
 }
 function sync(){
   if(sheet.hidden||!model)return
   const s=model,at=s.fighters[s.seat]||s.fighters[picked]
   if(side<0)side=at?.side??(viewing>=0?viewing:home<0?0:home)
   if(target>=0&&s.fighters[target]?.side!==side)side=s.fighters[target].side
   if(target<0)target=at?.side===side?at.i:s.fighters.find(f=>f.side===side&&f.hero)?.i??s.sides[side].roster[0].id
   for(let i=0;i<2;i++){say(tabs[i],s.sides[i].name+(s.stats.day?.welcome?.visits.length?' · '+s.sides[i].roster.length:''));press(tabs[i],i===side)}
   forum(s,side)
   for(let j=0;j<pilots.length;j++){
     const f=s.fighters[s.sides[side].roster[j]?.id],b=pilots[j]
      show(b,!!f)
      if(!f)continue
     say(b,(signed(s,f.i)?'⇄  ':f.hero?'✦  ':'')+f.name)
     press(b,f.i===target);attr(b,'data-up',f.state)
     if(b.style)b.style.borderLeftColor=f.hero?.tint??'#82929e88'
   }
   const f=s.fighters[target],h=f.hero,r=s.sides[side].roster[f.slot]
   const birth=homeSide(f.i),mine=home<0||home===birth,up=f.state==='up'||f.state==='aboard'
   const p=s.lessons?.person(target)
   say(stamp,home<0?'Two Homes':mine?'Born on '+s.planets[birth].name:'Across the water')
   say(title,f.name);say(badge,p?'Level '+p.level:'')
   say(status,(f.state==='up'?f.zone==='space'?'Crossing':s.planets[f.planet].name:f.state==='down'?'Waiting for rescue':f.state==='carried'?'Being carried':'Aboard')+'  ·  '+
     (target===s.seat?'In your hands':r.job)+'  ·  '+(f.charge/1e6).toFixed(1)+' MJ')
   if(hero.style)hero.style.borderColor=h?.tint??'#617786'
   for(const el of [cost,act,debt,where,role])show(el,!!h)
   if(h){
     say(role,'“'+h.wish+' '+h.doubt+'”')
     say(cost,h.gift+'   ·   '+price(h))
     say(act,h.use);say(debt,h.debt)
     say(where,h.book+'  /  '+h.year+'  ·  '+h.land+'. Teacher — '+h.teacher+'. A bond with '+h.bond+'.')
   }
   const call=pending(s,f.i),stay=signed(s,f.i)
   show(origin,!!call||!!stay)
   if(call||stay){
     const now=s.planets[(call||stay).host].name
     say(origin,'Born on '+s.planets[birth].name+'  ·  '+(call?
       (call.yes?'On board for ':'A place offered by ')+now:
       'Serving '+now+' after '+stay.wait+' s down. '+(stay.lit?'You brought the light back. ':'')+
       'Return to your first heart in the evening with empty hands.'+(stay.lit?'':' If it goes dark, bring 16 MJ.')))
   }
   show(play,mine&&(up||!!call)&&f.i!==s.seat)
   say(play,(call&&!call.yes?'Answer as ':'Play as ')+f.name)
   say(follow,f.i===s.seat?'Watch me':'Follow')
   const send=s.fighters[s.seat]?.side===f.side&&s.seat>=0&&target!==s.seat&&f.state==='up'&&f.zone==='planet'&&f.planet===side
   show(jobs,send)
   if(send){
     const what=r.wish?r.accepted?'Agreed to '+r.wish.job+'.':'Declined — '+r.refusedWhy+'.':'Ask for a job. They can say no.'
     say(note,what)
     for(const [id,b] of wishes)press(b,id===(r.wish?.job??'auto'))
   }
   if(p){
     const people=p.visits.slice(0,3).map(a=>a.name+' ×'+a.n).join('  ·  ')
     say(links,people?'Met here   /   '+people:'No encounters in this sky yet.')
     say(record,(p.best?'Most practiced   /   '+(p.best==='gift'&&h?h.gift:p.best)+' ×'+p.count:'First steps')+
       '  ·  '+p.saved+' rescued  ·  '+p.wins+' wins')
   }
 }
 // Update a visible sheet at most six times per second, even on a 120 Hz screen.
 let next=-1
 return {toggle,get up(){return !sheet.hidden},paint(s,focus,here,town,visible=-1){
   attr(entry,'data-vote',!!town)
    if(s!==model||s.result){next=-1;toggle(false)}
    model=s;home=here;picked=focus;viewing=visible
    show(entry,!s.result&&s.sky!=null)
    if(sheet.hidden||s.tick<next)return
    next=s.tick+20;sync()
 }}
}
