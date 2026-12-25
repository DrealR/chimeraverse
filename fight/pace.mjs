// How fast you are going. It comes when you are fast, and when you slow down your top speed stays a moment.
// Straight on at full boost the way carries you round the world. Then it says how far round you are, and how long the lap took.
export const FROM=30,UNDER=20,STAYS=3,TICK=.1,LAP=3 // m/s it comes at and goes at; s the top stays; s between two numbers, so they can be read; s a lap time stays
export const words=v=>{const k=Math.max(0,v)*3.6,p=k<100?1:Math.pow(10,(Math.floor(Math.log10(k))-2));return Math.round(Math.round(k/p)*p).toLocaleString('en-US')+' km/h'}
export const secs=t=>(Math.round(t*10)/10).toFixed(1)+' s'
export function makePace({best=0,quick=0}={}){
  let on=false,top=0,slow=0,next=0,out={on:false,now:'',note:'',fresh:false},record=best,had=best,beat=false
  let count=null,lapBest=quick,shown=null // the lap: its law (laps.mjs) counts it by the game's own clock, so a pause or slow time is fair
  const lap=(full,took)=>{
    if(count!==null&&full>count&&took>0){const better=lapBest>0&&took<lapBest-.05;shown={t:took,best:lapBest,better,left:LAP};if(!lapBest||took<lapBest)lapBest=took}
    count=full
  }
  return {get best(){return record},get quick(){return lapBest},
    step({v,light=0,dt,gone=0,round=0,full=0,took=0}){
      if(!Number.isFinite(v)||!(dt>=0))return out
      lap(full,took)
      if(!on&&v>=FROM){on=true;top=0;next=0;beat=false;had=record}
      if(!on)return out.on?(out={...out,on:false}):out
      top=Math.max(top,v);slow=v<UNDER?slow+dt:0
      if(v>record){record=v;beat=had>0&&v>had*1.001}
      if(shown&&(shown.left-=dt)<=0){shown=null;next=0}
      if(slow>=STAYS&&!shown){on=false;slow=0;return out={...out,on:false}}
      if((next-=dt)<=0||shown&&shown.left>LAP-dt*1.5){next=TICK
        const far=round>0?Math.floor(gone%round/round*100):0
        out=shown?{on:true,now:secs(shown.t),note:'Around the world'+(shown.better?' · your fastest':shown.best?` · best ${secs(shown.best)}`:''),fresh:shown.better}
          :slow>0?{on:true,now:words(top),note:beat?'Your new best':'Top speed',fresh:beat}
          :{on:true,now:words(v),note:far>=5?`${far}% around the world`:`Top ${words(top)}${light>=.1?` · ${Math.round(light*100)}% of light`:''}`,fresh:false}}
      return out
    }}
}
