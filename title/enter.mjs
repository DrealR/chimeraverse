// The one door, without a page: when a press goes through, which place the game is in, and what counts as a press on a controller.
//
// Rule: a press is never lost. Pressed before the world is there, it goes down as soon as it is.
// Rule: a button that is still down from before is no press.
export const CITY='fight/index.html?enter',LATE=45 // s: after so long you go down anyway, so that what is wrong can be read
const FIGHT=/[?&](?:train|family|crowd|duel|pad)\b/,DIRS=[12,13,14,15]
const page=at=>new URL(at,'http://x/a/b/').pathname.replace(/\/$/,'/index.html').split('/').slice(-2).join('/')
const asks=at=>[...new URL(at,'http://x/').searchParams].map(q=>q.join('='))
// Which place stands at this address: the city, one of the games, a fight with no name of its own, or null for a page we do not know.
export function placeOf(href,games,city){
  const at=page(href),mine=asks(href),fits=g=>page(g.at)===at&&asks(g.at).every(q=>mine.includes(q))
  if(at!==page(city.at))return games.find(fits)??games.find(g=>page(g.at)===at)??null
  return FIGHT.test(new URL(href,'http://x/').search)?games.find(g=>asks(g.at).length&&fits(g))??{...city,name:'A fight',at:href}:city
}
export function makeDoor(){
  let phase='up',wants=null,since=0 // up: over the city. down: on the way. in: you stand there. wants: who pressed
  return {
    get phase(){return phase},get wants(){return wants!==null},get by(){return wants?.by??null},
    press(by=null){if(phase==='up')wants??={by}},
    // Once a picture. Answers 'down' or 'in' in the moment it happens.
    tick({ready=false,done=false,dt=0}={}){
      if(phase==='up'&&wants&&(ready||(since+=dt)>LATE)){phase='down';return 'down'}
      if(phase==='down'&&done){phase='in';return 'in'}
      return null
    },
    up(){phase='up';wants=null;since=0}
  }
}
// The buttons that went down since the last picture, on every controller. was: a Map this keeps for itself.
export function fresh(was,all=[]){
  const news=[]
  for(const p of all){
    if(!p?.connected)continue;const old=was.get(p.index)??new Set(),now=new Set();p.buttons.forEach((b,k)=>{if(b?.pressed)now.add(k)})
    for(const k of now)if(!old.has(k))news.push({pad:p.index,button:k,way:DIRS.includes(k)});was.set(p.index,now)
  }
  for(const i of was.keys())if(!all.some(p=>p?.connected&&p.index===i))was.delete(i)
  return news
}
