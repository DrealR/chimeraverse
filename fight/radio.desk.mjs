// The radio's sound: two players on the page's own sound engine, one leaving while the other comes in. What it plays and when is the law's (radio.mjs).
// Rule: it is a guest. A song that will not load is skipped, and when none of them will, the fight goes back to its own music.
import {ride} from './tide.mjs'
import {readList,offered,begin,now,next,pick,kept,fade,leaves,own,follow,CROSS} from './radio.mjs'
import {SCORE,SONG,slider,dip} from './mix.mjs'
const NOTHING='data:audio/wav;base64,UklGRhgBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YfQAAACA'+'gICA'.repeat(81) // thirty thousandths of a second of silence
const {max,min}=Math,LEFT=.97 // a little is left over, so both ways out together stay under full scale
const keep=(k,v)=>{try{localStorage.setItem(k,v)}catch{}},had=k=>{try{return localStorage.getItem(k)}catch{return null}}
export function makeRadio({base=new URL('./music/',import.meta.url),ask=u=>fetch(u).then(r=>r.ok?r.json():null),tell=()=>{}}={}){
  let ctx=null,lists=readList(null),s=begin(lists,null),music=null,score=null,soft=null,decks=[],on=0,turn=1,still=false,shut=true,lost=0,ownNow=1,last=0,asked=null
  const said=()=>tell(api.now)
  const list=()=>asked??=Promise.resolve().then(()=>ask(new URL('songs.json',base))).then(readList,()=>readList(null)).then(l=>{lists=l;s=begin(l,had('chimera_radio'));if(ctx)play();said();return l})
  function build(c,out){
    ctx=c;music=c.createGain();music.gain.value=0;music.connect(out);soft=c.createBiquadFilter();soft.type='lowpass';soft.frequency.value=18000;soft.connect(music)
    score=c.createGain();score.gain.value=SCORE;score.connect(soft);last=c.currentTime
    list();ready();if(lists.his.length||lists.fresh.length)play()
    return score // the fight's own music goes in here
  }
  // A player is made when the first song is wanted, and never without one.
  function deck(url=''){const el=new Audio();el.preload='auto';if(url)el.src=url;const g=ctx.createGain();g.gain.value=0;ctx.createMediaElementSource(el).connect(g);g.connect(soft);const d={el,g,file:'',k:0};el.addEventListener('error',()=>{if(d.file&&d.el.error&&d===decks[on])skip()});el.addEventListener('ended',()=>{if(d.file&&d.el.ended&&d===decks[on])api.next()});return d}
  // A phone lets a player sound only after a touch started it once. So both are started here, inside that touch, on a moment of nothing.
  function ready(){if(typeof Audio!=='function'||!ctx.createMediaElementSource)return;try{while(decks.length<2)decks=[...decks,deck()];for(const d of decks){d.el.src=NOTHING;d.el.play()?.catch?.(()=>{})}}catch{decks=[]}}
  function skip(){const song=now(lists,s);if(!song)return;const n=s.station==='his'?lists.his.length:lists.fresh.length;if(++lost>=n){s=Object.freeze({station:'own',at:0});turn=0;said();return}s=next(lists,s);play();said()}
  function play(){ // the song that is on now goes into the player that is free, and the change begins
    if(!ctx)return;const song=now(lists,s);turn=0;if(!song)return
    if(decks.length<2){s=Object.freeze({station:'own',at:0});return} // it cannot play here, so the fight keeps its own music
    on=1-on
    const url=new URL(song.file,base).href,d=decks[on]
    d.file=song.file;d.k=0;d.g.gain.setTargetAtTime(0,ctx.currentTime,.005)
    d.el.src=url
    d.el.currentTime=0;sync();keep('chimera_radio',kept(lists,s))
  }
  const go=d=>{const p=d.el.play();p?.then?.(()=>{lost=0},e=>{if(e?.name!=='AbortError'&&e?.name!=='NotAllowedError'&&d===decks[on])skip()})}
  const sync=()=>decks.forEach((d,i)=>{if(still||shut)quiet(d);else if(i===on&&now(lists,s)&&d.el.paused)go(d)})
  const quiet=d=>{if(d&&!d.el.paused)d.el.pause()}
  const api={
    build,list,get now(){const q=now(lists,s);return {station:s.station,name:q?.name??'',note:q?.note??'',stations:offered(lists),songs:q?(s.station==='his'?lists.his:lists.fresh).length:0}},
    get tracks(){return (s.station==='fresh'?lists.fresh:lists.his).map(q=>({name:q.name}))},
    get selected(){return s.station==='his'||s.station==='fresh'?s.at:-1},
    choose(at){
      const station=s.station==='fresh'?'fresh':'his'
      if(!Number.isInteger(at)||at<0||at>=lists[station].length)return false
      if(s.station===station&&s.at===at){sync();return true}
      s=Object.freeze({station,at});lost=0;play();keep('chimera_radio',kept(lists,s));said();return true
    },
    get plays(){return !!now(lists,s)},get score(){return ownNow}, // how much of the fight's own music is wanted at this moment
    next(){if(!now(lists,s))return;s=next(lists,s);play();said()},
    pick(station){const q=pick(lists,s,station);if(q===s)return;s=q;play();keep('chimera_radio',kept(lists,s));said()},
    // The page is hidden or the sound is off: the song waits where it is.
    rest(v){still=!!v;sync()},wake(){if(ctx&&!still)sync()},
    // Called every picture. open: how far the world is there yet, 0 on the first page. level: where the Music slider stands. sounding: how much the fight sounds now (mix.mjs).
    step({level,sounding=0,open=1,...state}){
      if(!ctx)return;const t=ctx.currentTime,dt=min(.25,max(0,t-last)),to=(p,v,k)=>p.setTargetAtTime(v,t,k);last=t;if((open<.02)!==shut){shut=open<.02;sync()}
      turn=min(1,turn+dt/CROSS);const [out,into]=fade(turn),song=now(lists,s),mine=own(s.station),f=follow(state),chase=s.station==='his'&&song?ride(state.speed,sounding):null,less=chase?.gain??dip(sounding)
      ownNow=turn===1?mine:mine?max(ownNow,into):min(ownNow,out)
      decks.forEach((d,i)=>{const live=i===on&&!!song;d.k=turn===1?+live:live?max(d.k,into):min(d.k,out);to(d.g.gain,d.k*SONG,.03);if(!live&&turn===1)quiet(d)})
      if(song&&decks[on]&&turn===1&&leaves(song.seconds,decks[on].el.currentTime))api.next()
      to(music.gain,slider(level)*less*f.gain*LEFT*min(1,max(0,open)),chase?.seconds??(less<.999?.03:.22));to(soft.frequency,f.hz,.18)
    }
  }
  return api
}
