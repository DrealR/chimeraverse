// The clear screen. The fight has the whole window. The chat lies over it like a sheet of glass, words are there while they
// are news, and the lens can be opened wider.
//
// Rule: opening the chat, closing it and typing never change the size of the picture and never move anybody.
// Rule: a line somebody asked for always shows. A line about the fight shows only when none has shown for a while.
// Rule: body.alone is the picture with the controls hidden. While it stands, nothing in this file changes what is seen.
// Mass: none. It draws nothing and holds nothing of the fight.
export const STILL=5,NEWS=5,RESTS=10,EDGE=1.6,MOST=1.3 // s without a hand, s a changed word stays, s between two lines about the fight, how much longer than wide a face may get at the edge, how much wider at most
const {max,min,sqrt,exp}=Math,SHELF='chimera.wide'
// How much further the lens may open. A flat picture stretches what is off the middle by 1/cos of the angle, so the edge
// that is furthest out decides. Where the lens is that wide already it is left as it is.
const REACH=sqrt(EDGE*EDGE-1)
export const wider=({tx,ty})=>{const far=max(tx,ty);return far>0&&far<1/0?max(1,min(MOST,REACH/far)):1}
// How long a line stands: as long as it takes to read it.
export const reads=text=>max(3.5,min(9,1.2+String(text??'').split(/\s+/).length*.32))
export function makeGlass({body,get,store=null}){
  let open=false,now=0,stirred=0,until=-1,rested=-1e9,wanted=false,wide=false,lens=1;const last=new Map
  try{wide=store?.getItem(SHELF)==='1'}catch{} // a device that keeps nothing starts with the usual lens
  body.classList.add('glass')
  const put=(e,c,on)=>{if(e&&e.classList.contains(c)!==on)e.classList.toggle(c,on)}
  const show=()=>{put(body,'talk',open);get('talkto')?.setAttribute('aria-expanded',open)}
  const g={
    get open(){return open},get wide(){return wide},get still(){return now-stirred>STILL&&!open},get busy(){return until>now&&wanted},
    talk(on){open=!!on;stirred=now;if(open)until=-1;show();const l=get('line');open?l?.focus?.():l?.blur?.();return open},
    toggle(){return g.talk(!open)},
    stir(){stirred=now},
    // A new line. asked: somebody is waiting for it.
    said(text,asked=true){if(open||!text||!asked&&now-rested<RESTS)return false;const s=reads(text);until=now+s;rested=until;wanted=!!asked;return true},
    // Somebody else speaks now. A line about the fight goes; a line somebody asked for stays until it is read.
    yield(){if(until>now&&!wanted){until=now;rested=now}return until<=now},
    broaden(on=!wide){wide=!!on;try{store?.setItem(SHELF,wide?'1':'0')}catch{}show();return wide},
    // far: on the way between two worlds the numbers change all the time, and they are the news. hands: thumbs need their buttons.
    step(dt,{far=false,hands=false}={}){
      now+=dt;lens+=((wide?1:0)-lens)*(1-exp(-dt*5))
      for(const n of ['mid','mode']){const e=get(n);if(!e)continue;const t=e.textContent,w=last.get(n);if(!w||w.t!==t)last.set(n,{t,at:now});put(e,'fresh',far&&n==='mid'||now-last.get(n).at<NEWS)}
      put(get('whisper'),'fresh',now<until);put(body,'still',g.still);put(body,'hands',!!hands);put(body,'far',!!far)
    },
    broad:o=>1+(wider(o)-1)*lens,
  }
  lens=wide?1:0;show();return g
}
