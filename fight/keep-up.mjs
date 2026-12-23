// How rich a picture this machine can hold, found by watching how long each one takes. No clock of its own: the page tells it.
//
// Rule: smooth comes before pretty. When it falls behind it gives up a few dots first, then the carved shapes, then more dots.
// Rule: both pictures stand in one light (outdoors.mjs), so going from one to the other changes the shapes and never the hour.
// Rule: half the work that saves no time means the screen itself ticks slowly. Then everything comes back.
export const LOOKS=Object.freeze(['blocks','built','lit'])
// Pictures read for one dot of each look. The middle one was counted in the middle of a fight; the other two are that count
// and a guess for the shared light and air, and wait for a real card. The ladder never stands on 'built': it has no bounced light.
const READS={wide:[40,36,85],hand:[28,29,57]},SMALLER=[1,.86,.74,.64,.55,.5]
export const work=({look,scale},phone=false)=>READS[phone?'hand':'wide'][look]*scale*scale
// Rule: people keep their fine skin as long as anything else can go: every closer look, then dots. From here on the first picture draws the simpler one.
export const plain=({look,scale})=>look===0&&scale<.8
const rung=(look,scale)=>Object.freeze({look,scale}),blocks=SMALLER.map(s=>rung(0,s))
const closer={wide:[1,.86,.74].map(s=>rung(2,s)),hand:[.8,.72].map(s=>rung(2,s)),held:SMALLER.map(s=>rung(2,s))}
const LATE=.021,WAIT=40,LONG=.25 // a frame later than this is slow, this many slow ones move us, and one longer than this was a nap, unless the two before it were as long

// phone: a small screen in a hand, whose budget is forty reads for each dot of its whole picture, so the carved shapes start there with fewer dots.
// held: somebody's hand is on the dial, so the look is theirs and only dots are given up.
export function makeKeepUp({phone=false,held=false}={}){
  let list=blocks,k=0,limit=LATE,slow=0,well=0,quick=0,rest=10,tried=false,skip=0,naps=0,sum=0,n=0,took=[]
  const go=j=>{k=j;slow=well=sum=n=0;skip=2;return true}
  return {
    get at(){return list[k]},get limit(){return limit},
    // The closer picture is ready. A machine that already had to shrink the blocks stays where it is and may climb later.
    arrive(){const near=closer[held?'held':phone?'hand':'wide'];if(list!==blocks)return;list=held?near:[...near,...blocks];took=[];go(k>1&&!held?near.length+k:0)},
    lose(){list=blocks;took=[];go(0)},
    // One frame took `raw` seconds. moving: the picture is still turning into another one. True when `at` has changed.
    step(raw,moving=false){
      if(!(typeof raw==='number'&&raw>=0))throw new RangeError('seconds');naps=raw>LONG?naps+1:0;if(naps>0&&naps<3)return false;if(skip>0){skip--;return false}
      sum+=raw;n++;quick=raw<=LATE?quick+raw:0;if(quick>3)limit=LATE
      if(raw>limit){slow+=raw*60;well=0}else{slow=Math.max(0,slow-raw*30);well+=raw;if(tried&&well>30)tried=false}
      if(slow>WAIT){
        slow=0;const each=sum/n,now=work(list[k],phone);if(!moving)took[k]=each
        const same=moving?-1:list.findIndex((r,j)=>j<k&&took[j]&&work(r,phone)>=2*now&&each>=took[j]*.95);if(same>=0){limit=Math.max(limit,each*1.15);return go(same)}
        if(k===list.length-1)return false;if(tried){rest=Math.min(300,rest*2);tried=false}
        let j=k+1;if(each>3*LATE)while(j<list.length-1&&work(list[j],phone)>now*1.4*LATE/each)j++
        return go(j)}
      if(well>rest&&k>0){tried=true;return go(k-1)}
      return false}
  }
}
