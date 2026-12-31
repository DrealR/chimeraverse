// Fire from the engines of a machine that is a car or a jet.
//
// Rule: the flame shows the push. What an engine has to give is what the machine really gains, what the air takes from
// it and what the climb costs. More push is a longer, hotter flame. No push is a small blue one that waits.
// Rule: hot gas leaves a nozzle at more pressure than the air has, swells, is pressed together again, and swells again.
// Each time it is pressed together it shines: that is a ring. The gap between rings is .67 of the nozzle times the root
// of the pressure ratio (Prandtl), so the rings walk outward as the engine opens up.
// Mass: a white root, the machine's own colour in the body, and a warm ragged end where the last fuel meets the air.
// It is drawn with the flame and soft light kinds only. Never with the kind of a blade: a line of light is a weapon here.
const {sin,sqrt,hypot,min,max,exp}=Math
const clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,k)=>a+(b-a)*k,soft=u=>{u=clamp(u);return u*u*(3-2*u)}
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const FULL=90        // m/s2 of push at which an engine is wide open
export const OPENS=.09      // s it takes to open up
export const SHUTS=.3       // s it takes to die down
export const GAS=95         // m/s the gas has against the machine, so a turn bends the far end of the flame and not the root
/** How far a body is a car or a jet, 0 to 1. The glow round it steps back by this much, or it would hide the fire. */
export const fold=m=>m?soft(((m.car??0)+(m.wing??0)-.2)/.7):0
/** How far an engine has to open, 0 to 1, from the way it flies. */
export function need({v,gain=[0,0,0],ahead,wing=1}){
 const speed=hypot(...v),air=.0032*speed*speed*(wing?.8:1),climb=9.8*max(0,ahead[1])
 return clamp(.14+(max(0,dot(gain,ahead))+air+climb)/FULL)
}
/** The gap between two rings, in metres, for a nozzle this wide that is open this far. */
export const ringGap=(wide,on)=>.67*wide*sqrt(1+7*on)
/** The flame as pieces of light: from, to, width, kind, red, green, blue, strength. */
export function flame({at,back,on,size=1,thick=1,hue,time=0,seed=0,turn=[0,0,0],many=11,calm=false}){
 const wide=.36*size*thick*(.72+.28*on),wave=calm?0:1
 const flick=1+wave*(.06*sin(time*53+seed*2.3)+.045*sin(time*87+seed*5.1))
 const long=size*(.55+5.1*on*(.45+.55*on))*flick,out=[]
 const across=[back[2],0,-back[0]]
 const spot=u=>{
  const s=u*long,age=s/GAS*3.2,sway=wave*.05*u*u*long*sin(time*41-u*8+seed*1.9)
  const bent=add(turn,back,-dot(turn,back)),most=.34*s,far=.5*age*age,l=hypot(...bent)*far
  return add(add(add(at,back,s),bent,-far*(l>most?most/l:1)),across,sway)
 }
 const n=max(1,many),near=n>4
 let a=at
 for(let i=0;i<n;i++){
  const u=(i+1)/n,m=(i+.5)/n,b=spot(u)
  const swell=1+(near?.2*on*Math.cos(m*long/ringGap(1.35*wide,on)*2*Math.PI):0),e=near?m:min(.96,m+.3/n),shape=(.62+1.15*e)*Math.pow((1-e),.62)*1.5
  // Its own colour, then pale gold, then the last of the fuel. The pale step keeps a cool flame from turning warm at an edge.
  const pale=soft((m-.22)/.4),warm=soft((m-.5)/.5),root=Math.pow((1-m),2.4),k=(.5+.5*on)*(1-.55*m)*(1-Math.pow(m,4))
  const own=[hue[0]*1.35,hue[1]*1.35,hue[2]*1.35],gold=[1.55,1.12,.66],hot=[1.6,.56,.1]
  const c=[0,1,2].map(j=>mix(mix(own[j],gold[j],pale*.8),hot[j],warm*.9)*(1-.45*m*m)+root*[1.15,1.25,1.5][j]*(.45+.55*on))
  out.push([a,b,max(.02,wide*shape*swell),1,...c,min(.92,k)])
  if(near&&m<.24+.4*on)out.push([a,b,max(.014,wide*.42*(1-m)*swell),2,1.5,1.75,2.1,min(.9,k)])
  a=b
 }
 if(near){ // the rings: short, bright, and further apart the harder it pushes
  const gap=ringGap(1.35*wide,on),reach=long*(.3+.4*on)
  for(let j=1;j<=6&&j*gap<reach;j++){
   const fade=(1-j*gap/reach)*soft((on-.3)/.4);if(fade<.03)continue
   const p=spot(j*gap/long),q=add(p,back,wide*.16)
   out.push([p,q,wide*.62*(1-.07*j),0,2.1*fade,2.2*fade,2.5*fade,0])
  }
 }
 const lit=(.5+.75*on)*(near?1:.8)
 out.push([at,add(at,back,.05),wide*(1.7+1.5*on),0,mix(hue[0],1.2,.3)*lit,mix(hue[1],1,.3)*lit,mix(hue[2],1.1,.3)*lit,0])
 return out
}
// What an engine did a moment ago belongs to the picture alone. When the clock runs back or jumps, it starts again
// from the way the machine flies now, so a rewind shows no flame from the future.
const engines=new WeakMap()
export function opened(f,{time,ahead,wing}){
 let e=engines.get(f)
 const dt=e?time-e.time:0
 if(!e||dt<0||dt>.35){e={time,v:[...f.v],gain:[0,0,0],on:need({v:f.v,ahead,wing})};engines.set(f,e);return e}
 if(dt===0)return e
 const k=1-exp(-dt/.06)
 e.gain=e.gain.map((g,j)=>g+(clamp((f.v[j]-e.v[j])/dt,-160,160)-g)*k)
 const want=need({v:f.v,gain:e.gain,ahead,wing})
 e.on+=(want-e.on)*(1-exp(-dt/(want>e.on?OPENS:SHUTS)));e.v=[...f.v];e.time=time
 return e
}
export function burn(view,{f,side=1,from,to,ahead,part=1,wing=1,hue,distance=40,phone=false,calm=false,time=0,size=1}){
 if(typeof view?.glow!=='function')return 0
 const grown=fold({car:part});if(grown<=.01)return 0
 const d=[to[0]-from[0],to[1]-from[1],to[2]-from[2]],l=hypot(...d),back=l>1e-6?d.map(x=>x/l):ahead.map(x=>-x)
 const e=opened(f,{time,ahead,wing}),far=phone?.55:1
 const many=distance<48*far?11:distance<130*far?6:4 // never one bar: another camera may stand right beside it
 const thick=1+.5*soft((distance-40)/260) // from far away a flame thinner than a pixel is no flame
 const list=flame({at:from,back,on:e.on,size:size*grown*(wing>.5?1.45:1.1),thick,hue,time,seed:(f.i??0)*2+(side>0),turn:e.gain,many,calm})
 for(const q of list)view.glow(...q)
 return list.length
}
