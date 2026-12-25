// Who to look at when nobody is playing: whoever has the most happening, for long enough to follow it.
// Rule: everything that happens gives a little to whoever did it and whoever it was done to, and it fades by half every two seconds. The picture stays with somebody for a while,
// leaves early only when they are gone, and changes only for somebody with clearly more. A person who chose somebody keeps them. It never says how to look, only at whom.
export const LOOK=Object.freeze({half:2,stay:4,chosen:14,gone:1.2,more:1.5,least:2})
const WORTH=Object.freeze({hit:3,clash:3,own:4,throw:4,slam:5,dive:3,draw:2,beam:3,burn:1,topple:2,hurl:3,sonic:1.5,guard:1,win:6,wish:.2}),real=v=>Number.isInteger(v)&&v>=0
export function makeWatch(n){
  const heat=new Float64Array(n);let at=0,on=-1,since=-1/0,until=-1/0,lost=null
  const here=f=>!!f&&!f.out&&!(f.within>=0)
  return {
    // Somebody chose this one with their own hand.
    choose(i,t){on=i;since=t;until=t+LOOK.chosen;lost=null},
    hear(events,t){const k=1/(1+Math.max(0,t-at)*Math.LN2/LOOK.half);at=t;for(let i=0;i<n;i++)heat[i]*=k;for(const e of events){const w=WORTH[e.type];if(!w)continue;if(real(e.by)&&e.by<n)heat[e.by]+=w;if(real(e.to)&&e.to<n&&e.to!==e.by)heat[e.to]+=w*.7}},
    // The body to look at now. `now` is the one being looked at.
    pick(f,now,t){
      if(now!==on){on=now;since=t;lost=null}
      let best=-1;for(let i=0;i<n;i++)if(here(f[i])&&(best<0||heat[i]>heat[best]))best=i
      if(best<0||best===on)return on
      if(!here(f[on])){lost??=t;if(t-lost<LOOK.gone)return on}else{lost=null;if(t<until||t-since<LOOK.stay||heat[best]<LOOK.least||heat[best]<heat[on]*LOOK.more)return on}
      on=best;since=t;until=-1/0;lost=null;return on
    },
    heat:i=>heat[i]
  }
}
