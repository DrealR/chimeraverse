// What speed looks like: the line at your feet that fills up until the next gear is there, the light you leave behind, and the row in Options.
// It reads what the law says (s.climb.gear and the speed itself) and decides nothing.
const {min,max,hypot}=Math,sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(...a),smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const KEY='chimera.gears',GOLD=[1,.72,.3]
export function makeGears({calm=false,few=1,store=null,me=()=>0,say=()=>{},chime=()=>{},felt=()=>false}){
  const read=()=>{try{return store?.getItem(KEY)!=='manual'}catch{return true}},paths=new Map;let auto=read(),told=false
  const set=v=>{auto=!!v;try{store?.setItem(KEY,auto?'automatic':'manual')}catch{};say(auto?'Gears change by themselves':'Click for every gear, right when it opens',2.4)}
  // Every wish of your own hands says how you like your gears. The law remembers it, so a replay does too.
  const ask=o=>({auto,...o}) // a second player says it for themselves
  function hear(e){
    if(e.by!==me())return false
    if(e.type==='opened'){if(!auto)chime([659.26],.02,.05,.35);if(!auto&&!told){told=true;say(felt()?'Now: click again for more speed':'Now: tap the run key again for more speed',2.2)}return true}
    if(e.type==='gear'){chime(e.gear>=3?[293.66,440,880]:[293.66,440],.05,e.how==='late'?.03:.06,.6);return true}
    return e.type==='early'
  }
  // How fast somebody is, as gears see it: 0 at a walk, 1 at the top of the last one.
  const going=(s,f)=>{const g=s.climb?.gear?.[f.i];return g&&g.gear?min(1,max(0,(g.speed/g.walk-1)/4.6)):0}
  function draw(view,s,at,eye,tint=()=>[1,1,1]){
    const t=s.time
    for(const f of s.f){
      const g=s.climb?.gear?.[f.i];let p=paths.get(f.i);if(!p)paths.set(f.i,p=[])
      if(!g?.gear&&!p.length)continue
      const x=at(f.i),hue=tint(f.i),k=going(s,f),long=smooth(.75,1,k),old=p.at(-1),foot=[x[0],x[1]-(f.onFoot?2:.3),x[2]]
      if(old&&len(sub(foot,old.x))>60||p.length&&t<old.t)p.length=0 // another place: no line across the sky
      if(k>.32&&(!old||len(sub(foot,old.x))>2.4))p.push({x:foot,t,k,long})
      while(p.length&&t-p[0].t>.35+2.1*p[0].long||p.length>90*few)p.shift()
      const far=len(sub(x,eye));if(far>500)continue
      // the line of light behind: short at a sprint, long at a streak
      for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],age=1-min(1,(t-a.t)/(.35+2.1*a.long));if(age>.02){const w=smooth(.32,.8,a.k)*age;view.glow(a.x,b.x,(.10+.22*a.long*age)*(f.onFoot?.35:1),0,...hue.map((c,j)=>(c*.55+GOLD[j]*.45)*(.5+1.2*a.long)*w))}}
      if(p.length&&k>.32)view.glow(p.at(-1).x,foot,(.12+.2*long)*(f.onFoot?.35:1),0,...hue.map((c,j)=>(c*.55+GOLD[j]*.45)*(.5+1.2*long)*smooth(.32,.8,k)))
      if(f.i!==me()||!g?.gear||!g.of||g.gear>=g.of)continue
      // two short lines at your feet: they reach further as the next gear comes near, and shine once it is there
      const v=hypot(f.v[0],f.v[2]);if(v<4)continue;const n=[f.v[0]/v,0,f.v[2]/v],r=[-n[2],0,n[0]],l=.6+2.6*g.near,b=g.open?1.5:.12+.4*g.near*g.near
      for(const q of [-1,1]){const a=[foot[0]+r[0]*q*1.1+n[0]*.6,foot[1]+.1,foot[2]+r[2]*q*1.1+n[2]*.6];view.glow(a,[a[0]-n[0]*l,a[1],a[2]-n[2]*l],g.open?.1:.055,0,...GOLD.map(c=>c*b))}
    }
  }
  return {ask,hear,draw,going,option:{id:'gears',name:'Automatic gears',on:()=>auto,flip:()=>set(!auto)},get auto(){return auto}}
}
