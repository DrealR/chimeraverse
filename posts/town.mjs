// A post becomes a town in the game you are in: the plan, the ground, the letters, the skin and your place in its street.
//
// Rule: the page of the fight keeps its own state. This file asks it for a few things (where they are, to lay the ground, to put you down, to speak) and owns everything else.
// Rule: there is one place kept for towns, made when the page starts. A new town is laid on the ground of the old one, so no fight, no path and no list of worlds changes under anybody.
// Rule: nothing here opens a line to anywhere. The words stay in this page until it closes.
import {plan as draw,X,Y,Z} from './plan.mjs'
import {pour} from './pour.mjs'
import {letters} from './letters.mjs'
import {arrive} from './arrive.mjs'
import {makeGrid} from '../fight/law.mjs'
import {forget as dark} from '../fight/outdoors.mjs'
import {raise,lower,postWorld,onward,told} from './world.mjs'
import {wear as dress} from './skin.mjs'
import {made} from './slime/tints.mjs'
import {makeSigns} from './signs.mjs'
import {makePanel} from './panel.mjs'
import {makePads} from './pads.mjs'
import {began,hands,still} from './peace.mjs'
import {samples} from './samples.mjs'
import {acted,risen,NEAR} from './laugh.mjs'
import {homePlan,ties,light as path,grow as grown_,LONG} from './homes/home.mjs'
import {HOMES,MAP} from './homes/all.mjs'
export {postWorld,onward,told}
export const PATIENCE=2600 // ms: the longest anyone waits behind the curtain for the skin. After that it goes on being put on while you look
const now=()=>performance.now(),END=36 // metres from the middle of a thing at which its path of light is there
// The ground kept for a town, before there is one. Its letters move in the same step as the windows of the other cities.
let live=null
export const emptyTown=()=>{const grid=makeGrid(X,Y,Z,2);return {grid,near:{grid,homes:[],jobs:[]},left:0,tick(s){live?.(s)},build(){},draw(){}}}
export const LINK='A link on its own has no words in it for me, and I never go and look. Paste the words of the post, and I make a world from them.'
export const SHARED='While you share your world a post cannot become a town yet. Press “Stop sharing” first.'
const link=/^\s*(?:https?:\/\/|www\.|(?:x|twitter)\.com\/)\S+\s*$/i,ask=/\b(?:post ?town|(?:paste|bring|use) (?:a|an|the|my|this) (?:post|tweet)|(?:make|build|grow) (?:me )?(?:a|the|my) (?:town|world) (?:from|of|out of) (?:a|an|the|my|this) (?:post|tweet)|(?:town|world) (?:from|of|out of) (?:a|an|the|my|this) (?:post|tweet))\b/i
const going=/^\s*(?:(?:take|fly|bring) (?:me|us) |go |let'?s go )?(?:to )?(your earth|my earth|my home|reemy'?s (?:earth|home)|mo'?s moon|the moon)[.! ]*$/i
const homeward=/^\s*(?:(?:take|bring) (?:me|us) )?back (?:to (?:the |my )?(?:city|where i was)|home)[.! ]*$/i
const fight=/^\s*(?:let'?s |lets |ok |now |please )*(?:fight|start|begin|fight me|fight here|fight now|start the fight)[.! ]*$/i,quiet=/^\s*(?:please |ok |let'?s |lets )*(?:just look|just looking|look around|peace|stop fighting|no fight(?:ing)?|don'?t fight|let me look)(?: around| here| please)?[.! ]*$/i
// open: the game's own open world, where nobody has to fight. Without it (?duel) this file keeps the peace itself.
export function makePosts({slot,me,phone=false,calm=false,open:roams=false,turn,game}){
  const homes={...HOMES};let near_=null,shine=0,beam=[],told_='';let view=null,skin=null,signs=null,it=null,peace=false,since=0,was=-1,busy=false,waiting=null,last=null;const times={},pads=makePads(),before=[]
  const here=()=>game.here()===slot&&!game.away()&&!!it
  live=s=>{if(it)it.letters.step(s.grid,last===null?0:Math.max(0,s.time-last));last=s.time}
  // The sheet is made the first time somebody wants it, so a game without posts pays nothing for it.
  let made_=null;const page_=()=>made_??=makePanel({build:(t,o)=>here()&&it.world?.grow?plant(t,(({text,...q})=>q)(it.world.drafts?.find(d=>d.text===t.trim())??{})):build(t,o),peace:v=>calmly(v,true),back:()=>back(),homes:Object.values(homes).map(w=>({id:w.id,name:w.name})),go:id=>void go(id),now:()=>here()?{...it.from,name:it.plan.name,sample:it.sample||!!it.world,peace,modes:!roams,home:it.world?{id:it.world.id,line:it.world.line,grow:!!it.world.grow,drafts:(it.world.drafts??[]).filter(d=>!it.world.posts.some(p=>p.text===d.text)),from:closest()}:null}:null})
  const panel={get shown(){return !!made_?.shown},get plan(){return made_?.plan??null},get el(){return page_().el},open:n=>page_().open(n),fill:(s,n)=>page_().fill(s,n),make:()=>page_().make(),take:f=>page_().take(f),shut:()=>made_?.shut(),walk:w=>made_?.walk(w),press:()=>made_?.press(),curtain:p=>p?page_().curtain(p):made_?.curtain(null)}
  // ---- the picture
  function wear(v){view=v;skin=dress(v,{phone,calm});signs=makeSigns(v.gl,document,calm);(v.old??v).words=o=>{if(it&&postWorld.up&&game.here()===slot||it&&game.away()&&game.near?.()===slot)signs.draw(o,postWorld.top.map((q,k)=>q-game.base()[k]+o.off[k]))};if(it){paint(it.plan);letter(it.letters);void skin.take(it.grid)}}
  const letter=L=>{try{signs.set(L)}catch(e){console.warn('The signs stay dark:',e.message)}} // a town with no signs is still a town
  function paint(p){for(const [id,c] of Object.entries(p.paints))view.look[id]=[...c];made.clear();skin.paint(p.paints)}
  // The card lets go of the old walls. The next picture makes the new ones.
  function free(grid){skin?.forget(grid);dark(grid);const s=view?.faces?.get?.(grid);if(!s)return;const gl=view.gl;for(const c of s.chunks??[]){if(!c)continue;c.vao&&gl.deleteVertexArray(c.vao);c.buf&&gl.deleteBuffer(c.buf)}view.faces.delete(grid)}
  // ---- a town. First all of the law in one go (the ground, the world, where everybody stands), then the picture of it.
  function stand(p,{from,world=null,to,land=0}){
    const poured=pour(p,makeGrid),grid=game.ground(poured.cells),L=letters(p,grid),stood=it;raise(p);const way=arrive(p,grid,{stand:game.stand?.()??1.5,to,sun:[postWorld.sun[0],postWorld.sun[2]]});game.told();last=null
    if(!game.enter({slot,...way})){if(stood){game.ground(pour(stood.plan,makeGrid).cells);raise(stood.plan)}else lower();game.told();return false}
    it={plan:p,grid,letters:L,way,from,world,land,ties:world?ties(world,homes):[],sample:samples.some(q=>q.post===from.post)};since=0;was=slot;near_=null;shine=0;beam=[];return true
  }
  async function lay(p,o,told){
    if(busy)return {says:'One moment. The last one is still growing.'};if(!game.inside())return {says:'Come in first. Hold the pin, and then press this again.'}
    if(game.shared())return {says:SHARED}
    if(game.away()){waiting=()=>lay(p,o,told);panel.shut();game.note(`We are between worlds. ${p.name} grows as soon as we land.`);return null}
    const t0=now();busy=true;const back_=view;try{
      panel.shut();panel.curtain(p);await turn();await turn();const t1=now()
      if(game.away()){waiting=()=>lay(p,o,told);return null} // they left in that very moment
      if(!stand(p,o))return {says:'That did not work. Try once more.'}
      const t2=now(),{grid,letters:L}=it;free(grid);paint(p);const ready=skin.take(grid,it.way.at[0].filter((_,k)=>k!==1).map((v,k)=>v/2+(k?Z:X)/2));letter(L);try{view.dawn(grid,slot)}catch(e){console.warn('The town goes without its own daylight:',e.message)}
      const t3=now();await Promise.race([ready,new Promise(go=>setTimeout(go,PATIENCE))]);if(back_!==view){void skin.take(grid);paint(p)}
      if(!roams)calmly(true);button();const t4=now();Object.assign(times,{curtain:t1-t0,ground:t2-t1,picture:t3-t2,skin:t4-t3,total:t4-t0,kind:p.kind,houses:p.houses.length,letters:L.n})
      told?.();return null
    }catch(e){console.error('The town did not grow:',e);return {says:'That town did not grow. Try once more.'}}finally{busy=false;await turn();panel.curtain(null)}
  }
  async function build(text,{replies=[],picture=null}={}){
    const p=acted(draw(text,{replies,picture}),text);if(!p.houses)return {says:p.kind==='link'?LINK:p.says}
    return lay(p,{from:{post:text.slice(0,4000),replies,picture}},()=>{
      const i=before.findIndex(b=>b.name===p.name);if(i>=0)before.splice(i,1);before.unshift({name:p.name,...it.from});before.length=Math.min(before.length,8)
      game.caption(p.name,2.8);game.note(roams?`${p.name}. ${p.says} Nobody has to fight here.`:`${p.name}. ${p.says} ${p.corner?`${game.rival()} is waiting at the corner of a reply.`:`${game.rival()} is waiting in the middle of it.`} Nobody fights until you want to: hit first, or say “fight”.`)})
  }
  // ---- a home: a world of somebody's posts. world: the object of homes/all.mjs, or one that somebody else made in the same shape.
  function visit(world,{post=null,land=0,note:line}={}){
    // Another thing in the world that you stand in: nothing has to grow, you are put down before it.
    if(here()&&it.world===world&&it.land===land&&!busy&&!game.shared()){const n=post?it.plan.things.findIndex(t=>t.id===post):0,way=arrive(it.plan,it.grid,{stand:game.stand?.()??1.5,to:Math.max(0,n)});if(game.enter({slot,...way})){near_=null;shine=0;if(line)game.note(line);return Promise.resolve(null)}}
    homes[world.id]=world;const p=homePlan(world,{land,at:MAP[world.id]??null}),n=post?p.things.findIndex(t=>t.id===post):-1
    return lay(p,{from:{post:'',replies:[],picture:null},world,to:n<0?0:n,land},()=>{game.caption(world.name,2.8);game.note(line??`${world.line??''} ${p.things.length?'Walk up to a thing and its words come out.':'Write a line, and something grows.'}`.trim())}).then(r=>{if(r?.says)game.note(r.says);return r})
  }
  const go=(id,o)=>homes[id]?visit(homes[id],o):Promise.resolve({says:'There is no such place yet.'})
  // A line typed on a ground that grows: a draft. It stands here at once, and it is posted nowhere.
  async function plant(text,more={}){const w=it?.world;if(!here()||!w?.grow)return {says:'Nothing grows here from a line. Go to Mo’s Moon for that.'};const g=grown_(w,text,more);if(!g.world)return {says:g.says};return visit(g.world,{post:g.id,note:'It grew. This is a draft: it stands only here, and nothing was posted.'})}
  // The thing you stand next to, and what it grew from.
  function closest(){const x=game.self?.();if(!it?.world||!x)return null;let b=null,d=1e9;for(const t of it.plan.things){const q=Math.hypot(t.heart[0]-x[0],t.heart[2]-x[2]);if(q<d){d=q;b=t}}return b?{thing:b.thing,text:b.post.text,draft:!!b.post.draft,day:b.post.day,origin:b.post.from??null,metres:d}:null}
  // The path of light from one post to the one that it answers. It is only there for whoever stands at its end, or is on it.
  // Laughs go up from whatever is funny while you stand by it. Stay a moment, and its light stays on: more than a shout ever gets.
  const lit=new Map;let still_=0
  function laughs(v,time,dt){
    const x=here()&&!busy?game.self?.():null,list=x?it.plan.things?.filter(t=>t.post?.laugh):null;if(!list?.length){still_=0;return}
    let close=null,d=NEAR;for(const t of list){const q=Math.hypot(t.heart[0]-x[0],t.heart[2]-x[2]),k=it.plan.name+t.id,on=lit.get(k)??0;if(q<d){d=q;close=k}if(on>0&&q<90)for(const b of risen(t.heart,time,on*(q<NEAR?1:.5),calm))v.glow(b.at,b.at,b.r,0,...b.c)}
    if(!close){still_=0;return}const was=lit.get(close)??0,now_=Math.min(1,was+dt/1.6);lit.set(close,now_);if(was<1&&now_>=1&&!still_){still_=1;game.note('That one got a laugh. Its light stays on.')}
  }
  function light(v,time,dt=.016){laughs(v,time,dt);tied(v,time,dt)}
  function tied(v,time,dt){
    if(!here()||!it.ties?.length||busy){shine=0;return}const x=game.self?.();if(!x)return
    let best=null,d=1e9;for(const t of it.ties){const h=it.plan.things[t.thing]?.heart;if(!h)continue;const q=Math.hypot(h[0]-x[0],h[2]-x[2]);if(q<d){d=q;best=t}}
    if(best&&best!==near_&&(shine<=0||!near_)&&d<END){near_=best;beam=path(it.plan.things[best.thing].heart,MAP[it.world.id],MAP[best.home])}
    let on=near_&&best===near_&&d<END,far=0;if(near_&&beam.length){let m=1e9;beam.forEach((p,i)=>{const q=Math.hypot(p[0]-x[0],p[1]-x[1],p[2]-x[2]);if(q<m){m=q;far=i/(beam.length-1)}});if(m<18)on=true;if(m<11&&far>.45){const t=near_;near_=null;shine=0;void go(t.home,{post:t.post});return}}
    shine=calm?(on?1:0):Math.max(0,Math.min(1,shine+(on?dt/.9:-dt/.6)));if(on&&shine>0&&told_!==it.world.id+near_.thing){told_=it.world.id+near_.thing;game.note(`This one is tied to ${near_.name}. Fly along the light, or press “Follow the light”.`)}
    button();if(shine<=0){near_=on?near_:null;return}
    const n=beam.length-1,show=Math.ceil(n*shine);for(let i=0;i<show;i++){const u=i/n,q=(.55+.45*Math.sin(calm?u*9:u*26-time*5))*shine*(1-u*.35),w=.16+.5*u;v.glow(beam[i],beam[i+1],w,5,1.5*q,1.15*q,.62*q);v.glow(beam[i],beam[i+1],.05+.05*u,6,1.8*q,1.7*q,1.4*q)}
    for(let k=0;k<3;k++){const u=calm?(k+.5)/3:(time*.16+k/3)%1,i=Math.min(n-1,Math.floor(u*n)),f=u*n-i,p=beam[i].map((c,q)=>c+(beam[i+1][q]-c)*f);if(u<shine)v.glow(p,p,1.5+u*1.5,0,1.3*shine,.95*shine,.45*shine)}
  }
  const follow=()=>{if(near_&&shine>0){const t=near_;near_=null;shine=0;void go(t.home,{post:t.post});return true}return false}
  // The way back: you stand where you stood when you pressed the button.
  function back(){if(!here()||busy)return false;if(game.shared())return false;const ok=game.home();if(ok)button();return ok}
  function calmly(v,said=false){peace=v;button();if(said&&here())game.note(v?'Just looking, then. Say “fight” when you want one.':`Then we fight. ${game.rival()} comes for you.`)}
  // ---- its buttons beside the others
  const make=(o)=>Object.assign(document.createElement('button'),{type:'button',...o}),util=document.getElementById('util'),open=make({id:'postbutton',textContent:'World from a post',title:'"'}),mode=make({id:'postmode',hidden:true}),away=make({id:'posthome',hidden:true,textContent:'Back to the city'}),along=make({id:'postfollow',hidden:true,textContent:'Follow the light'});along.onclick=()=>{along.blur?.();follow()};open.onclick=()=>show();mode.onclick=()=>calmly(!peace,true);away.onclick=()=>{away.blur?.();back()};util?.append(open,away,along,mode)
  const tries=document.getElementById('tries');if(tries){const b=make({textContent:'Paste a post'});b.dataset.say='Paste a post';tries.prepend(b)}
  function button(){const h=here(),l=h&&!!near_&&shine>0;if(away.hidden===h)away.hidden=!h;if(along.hidden===l)along.hidden=!l;if(roams)return;if(mode.hidden===h)mode.hidden=!h;const t=peace?'Fight here':'Just look';if(mode.textContent!==t)mode.textContent=t}
  const show=(note='')=>{if(!game.inside())return false;game.quiet?.();skin?.warm();panel.open(note);return true}
  addEventListener('keydown',e=>{if(e.code!=='Quote'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.target instanceof HTMLElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;if(show())e.preventDefault()})
  // In a world made of words you are a visitor: no bars, no score, no row of buttons. They are back the moment somebody fights.
  let calling=null;const visitor=v=>{if(v===calling)return;calling=v;document.body.classList.toggle('visitor',v)}
  document.head?.append(Object.assign(document.createElement('style'),{textContent:'body.visitor :is(#top,#acts,#free,#mark,#stray,.reins-row,.reins-sheet){visibility:hidden!important;pointer-events:none!important}body.visitor :is(#giftcard,#padbars,.gifttag){display:none!important}body .padpage{align-content:safe center}'}))
  const api={
    wear,build,times,panel,before,back,get here(){return here()},get it(){return it},get peace(){return peace},get busy(){return busy},get signs(){return signs},get skin(){return skin},fight:()=>calmly(false,true),look:()=>calmly(true,true),open:show,
    // The lines this block has on the pause page of a controller: [id, name, value, what a press does].
    rows:shut=>[...(near_&&shine>0?[['postfollow','Follow the light to '+near_.name,'',()=>{shut();follow()}]]:[]),...Object.values(homes).filter(w=>HOMES[w.id]).map(w=>['home-'+w.id,w.name,'',()=>{shut();void go(w.id)}]),['post',here()&&it.world?.grow?'Write a line that grows here':'Make a world from a post','',()=>{shut();show()}],...(here()?[['posthome','Back to the city','',()=>{shut();back()}]]:[])],
    // Homes: the list, going to one, standing in one that somebody else made, a line that grows where you are, and the one you are in.
    get homes(){return Object.values(homes).map(w=>({id:w.id,name:w.name,posts:w.posts.length}))},go,visit,grow:plant,follow,light,get home(){return here()&&it.world?{world:it.world,things:it.plan.things.map(({all,...t})=>t),ties:it.ties}:null},
    // The nearer picture is made of the same card, so it asks the same skin.
    meet(v){if(v&&skin&&v!==view)v.smooth=skin},
    // The same town as it was on the first day, for whoever has to look ahead.
    fresh:()=>it?pour(it.plan,makeGrid):makeGrid(X,Y,Z,2),
    // What everybody does this step. While the sheet is open your own body waits for you.
    hands(u,s){const h=game.here();if(h!==was){was=h;since=0;if(!roams&&h===slot&&it)calmly(true);else button()}
      if(waiting&&!game.away()&&!busy){const w=waiting;waiting=null;void w()}
      visitor(h&&s.climb?.mood!=='fight')
      if(roams){if(!panel.shown&&!busy)return u;const o=[...u];o[me()]={...still,move:[0,0,0]};return o}
      if(panel.shown||busy)return s.f.map((f,i)=>i!==me()&&u[i]||{...still,move:[0,0,0]});if(!here())return u;since+=1/60;if(!peace)return u;if(began(s.events,me())){calmly(false);game.caption('Then we fight',1.4);return u}return hands(u,s,it.plan,since,{me:me(),calm})},
    // Words that mean this place. Returns what to answer, or nothing.
    hear(text,outside=false){
      if(link.test(text)){if(!outside)show(LINK);return outside?'Only the person at this screen can bring a post.':LINK}
      if(ask.test(text)){if(outside)return 'Only the person at this screen can bring a post.';show('');return 'Paste the words of the post, and press the button.'}
      if(!outside&&going.test(text)){const m=/moon/i.test(text)?'mo':'reemy';void go(m);return `To ${homes[m].name}.`}
      if(!outside&&here()&&homeward.test(text)){back();return 'Back where you were.'}
      if(roams)return ''
      if(here()&&fight.test(text)&&peace){calmly(false);return `Then we fight. ${game.rival()} comes for you.`}
      if(here()&&quiet.test(text)&&!peace){calmly(true);return 'Just looking, then. Say “fight” when you want one.'}
      return ''
    },
    pads(list){const open=panel.shown;for(const w of pads.step(list,open)){if(w==='shut')panel.shut();else if(w==='press')panel.press();else panel.walk(w==='next'?1:-1)}return pads.mask(list,open||panel.shown)}
  }
  globalThis.chimeraPosts=api;return api
}
