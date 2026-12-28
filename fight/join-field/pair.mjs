// A local view for checking two pages. It uses the same invitation a
// player copies, and asks both games to hold only for the photograph.
export function samePicture(a,b) {
  const x=a.sharing,y=b.sharing
  if(!x?.owner||y?.owner!==false||!x.ready||!y.ready||!x.painted||!y.painted)
    throw Error('Both windows need to see the field first.')
  if(x.step!==y.step)throw Error('The two views are still a step apart.')
  const name=b.match.people[b.seat]?.name
  if(!name||name!==a.match.people[b.seat]?.name||!x.names.includes(name)||!y.names.includes(name))
    throw Error('There is no common hand in the two views.')
  const sum=a.sharedSum()
  if(!Number.isInteger(sum)||sum!==b.sharedSum())throw Error('The whole fields disagree.')
  if(a.seat>=0){
    const keeper=a.match.people[a.seat]?.name
    if(a.seat===b.seat||!keeper||keeper!==b.match.people[a.seat]?.name||
        [x,y].some(p=>p.names.filter(v=>v===keeper).length<(keeper===name?2:1)))
      throw Error('Both hands must be in both views.')
    return {step:x.step,sum,name,keeper}
  }
  return {step:x.step,sum,name}
}

// The name on the rail can be right while the coat is off screen,
// fading behind a wall or sharing its space with another word.
export function bothNamed(doc,glass,seats,people){
  const marks=[...doc.querySelectorAll('#field-names span')],boxes=[]
  for(const i of seats){
    const label=marks.find(m=>m.dataset.seat===String(i)),name=people[i]?.name
    if(!name||!label||![name,name+' · '+(i+1)].includes(label.textContent))return false
    const css=doc.defaultView.getComputedStyle(label)
    if(css.visibility!=='visible'||!(Number(css.opacity)>.8))return false
    const b=label.getBoundingClientRect()
    if(b.left<glass.left||b.right>glass.right||b.top<glass.top||b.bottom>glass.bottom||
       !(b.right>b.left&&b.bottom>b.top))return false
    if(boxes.some(q=>b.left<q.right&&b.right>q.left&&b.top<q.bottom&&b.bottom>q.top))return false
    boxes.push(b)
  }
  return true
}

export async function meet({keep,visit,start,now,opened,progress,next,hands=null,marked}){
  const until=async(f,limit=60000)=>{
    const end=now()+limit
    while(!f()){
      if(now()>end)throw Error('The other window did not reach the field in time.')
      await next()
    }
  }
  progress('Waiting for the first blow')
  await until(()=>keep()?.thirty?.active&&keep().thirty.match.s.tick>0)
  const c=keep(),a=c.thirty
  progress(hands?'Finding the first hand':'Living forty seconds in the field')
  c.hold(true)
  const left=(hands?120:4800)-a.match.s.tick
  if(left>0)c.run(left/120)
  const link=await a.share()
  if(!link)throw Error('The keeper could not open a door.')
  if(hands){
    if(!a.match.s.f[hands.i]||a.match.s.f[hands.i].out)throw Error('Choose a standing keeper.')
    a.to(hands.i)
    if(!a.take('join'))throw Error('The keeper could not take a hand.')
    c.run(.15)
    if(a.seat!==hands.i)throw Error('No agreed place for the keeper.')
  }
  c.hold(false)
  progress('Following the invitation')
  const before=now()
  start(link)
  await until(()=>{
    const s=visit()?.thirty?.sharing
    if(s?.warning)throw Error(s.warning)
    return s?.painted
  })
  const d=visit(),b=d.thirty
  const ms=opened()+b.sharing.firstMs-before
  const first=b.sharing.firstStep??b.sharing.step,keeperFirst=a.sharing.step
  const fighters=a.match.s.f
  const wanted=[22,24,10,...fighters.map(f=>f.i)].find(i=>fighters[i]&&!fighters[i].out&&!b.match.s.f[i]?.out)
  if(wanted===undefined)throw Error('The last fighter just fell. Try another round.')
  if(hands){
    if(!b.key({code:hands.against?'Digit2':'Digit1'}))throw Error('There is no free place on that side.')
  }else{
    b.to(wanted)
    if(!b.take('join'))throw Error('The visitor could not take a fighter.')
  }
  await until(()=>b.seat>=0&&a.sharing.names.includes(b.match.people[b.seat].name))
  if(hands){
    if(a.seat!==hands.i)throw Error('The keeper left their fighter.')
    for(const g of [a,b])if(!g.key({code:'Semicolon'}))throw Error('The other hand was lost.')
  }else a.to(b.seat)
  const name=b.match.people[b.seat].name
  progress('Both eyes on '+name)
  const stop=a.sharing.step+72
  await until(()=>{
    if(a.sharing.step<stop)return false
    if(!hands||!marked||marked(a,b))return true
    if(a.sharing.step>stop+156)throw Error('Both names did not come into sight in time.')
    return false
  })
  c.hold(true)
  await until(()=>b.sharing.step===a.sharing.step)
  d.hold(true)
  const picture=samePicture(a,b)
  if(hands&&!picture.keeper)throw Error('The keeper let go before the picture.')
  if(hands&&marked&&!marked(a,b))throw Error('Both names must still be in sight.')
  return {...picture,ms,first,keeperFirst}
}
