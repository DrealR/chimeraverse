// The camera that looks at the light: how much it lets in, and how that becomes a picture.
//
// Rule: one number, the gain, worked out from what the lens really sees. Mass: a dusk that glows, a night you can
// still read, a red wall in the sun that is bright and still red. The film curve is Krzysztof Narkowicz's short fit.
// The shader does the same in daylight.glsl.mjs.
const {min,max,sqrt,floor,hypot,exp,imul}=Math
const three=(c,what)=>{if(!c||c.length!==3)throw new TypeError(what);for(let k=0;k<3;k++)if(!(c[k]>=0&&c[k]<1e9))throw new RangeError(what);return c},some=(x,what)=>{if(!(x>=0&&x<1e9))throw new RangeError(what);return x}
export const bright=c=>c[0]*.2126+c[1]*.7152+c[2]*.0722
export const APART=.19 // how far from its background an edge has to show, where black is 0 and white is 1
// Rule: an edge goes to the lighter side or to the darker one. In between it does nothing, and it takes this much to go from nothing to all of it,
// so no brightness behind somebody turns their edge from pale to black at once. a is the edge itself and b what is behind it, as they show.
// It says how much of the way to b+APART (above 0) or to b-APART (below 0) the edge goes. The shader does the same, daylightAside in daylight.glsl.mjs.
export const TURN=.18
export function aside(a,b){const side=a-b+(.55-b)*.4,k=min(1,Math.abs(side)/TURN),near=max(0,1-Math.abs(a-b)/APART);return near*k*k*(3-2*k)*(side<0?-1:1)}
// Rule: a print is a little harder than the world. Contrast is 1.1 about a middle grey, .18, which stays where it was.
export const HARD=1.1,MIDDLE=.18,LIFT=Math.pow(MIDDLE,(1-HARD))
const curve=x=>{x=LIFT*Math.pow(x,HARD);return x>100?1:min(1,x*(2.51*x+.03)/(x*(2.43*x+.59)+.14))}
export const tone=x=>Math.pow(curve(x),(1/2.2)) // how light a grey shows, 0 to 1
export function untone(v){const y=Math.pow(min(.985,max(0,v)),2.2),a=2.51-2.43*y,b=.03-.59*y;return Math.pow(((-b+sqrt(b*b+.56*a*y))/(2*a*LIFT)),(1/HARD))} // the other way round
// Rule: the brightness goes through the film first and the colour follows, a little stronger, as on a print, so red timber in the sun is red and not salmon. A colour too bright for the screen gives up some brightness, then burns the way film does, each colour on its own, so a lantern goes gold and only the brightest of all go white.
export function shown(c,gain){
  three(c,'color');some(gain,'gain');const l=bright(c)*gain;if(!(l>0))return [0,0,0];const t=curve(l),b=c.map(x=>Math.pow((x*gain),HARD)),k=t/bright(b);for(let i=0;i<3;i++)b[i]*=k;const top=max(b[0],b[1],b[2])
  if(top>1){const w=1-1/(1+(top-1)*(1+.1*l*l));for(let i=0;i<3;i++)b[i]=b[i]/top+max(0,curve(c[i]*gain)-b[i]/top)*w}return b.map(x=>Math.pow(min(1,max(0,x)),(1/2.2)))
}
export function lightness(s){const y=bright(s.map(v=>Math.pow(v,2.2)));return y>.008856?116*Math.cbrt(y)-16:903.3*y} // 0 black, 100 white, the way an eye counts it
const KEY=.13 // how light the middle of the picture is meant to be: a little under a middle grey, so what glows can glow
// Rule: the dark is lifted by the fourth root of how dark it is, so night stays darker than noon. Then it leans toward the people, and away from a glare, twofold at most.
export function expose(meter){
  if(!meter||!Array.isArray(meter.folk)||meter.folk.length>8)throw new TypeError('meter');const mid=max(1e-5,some(meter.mid,'mid')),high=max(mid,some(meter.high,'high'));let gain=KEY*sqrt(sqrt(mid/.4))/mid
  gain*=max(.5,min(1,2.8/(high*gain)));let lean=0;for(const l of meter.folk){const x=max(1e-5,some(l,'folk'))*gain;lean+=x<.16?min(2,.16/x):x>1.1?max(.5,1.1/x):1}return meter.folk.length?gain*lean/meter.folk.length:gain
}
// Rule: what burns past white counts up to six times when it goes into the blur. A lamp here is some 25 times brighter than its wall and a real one is thousands, so its halo is owed to it.
export const FLARE=5
export function flare(c,gain){three(c,'color');const t=max(0,min(1,(max(c[0],c[1],c[2])*some(gain,'gain')-.7)/1.3)),k=1+FLARE*t*t*(3-2*t);return c.map(x=>x*k)}
// Light that spreads inside the lens. `soft` is the same picture blurred wide, with its brightness kept, so nothing is added.
export const SPREAD=.08
export const glare=(sharp,soft)=>sharp.map((x,k)=>x+(soft[k]-x)*SPREAD)
// Grain: light arrives in pieces, and a camera that turns itself up in the dark shows them.
const mixed=h=>{h=imul(h^h>>>16,0x7feb352d);h=imul(h^h>>>15,0x297a2d39);return (h^h>>>15)>>>0}
export function grain(v,x,y,frame,gain){const h=mixed(imul(x,0x1f1f1f1f)^imul(y,0x2c1b3c6d)^imul(frame,0x3d4d51cb)),n=((h&0xffff)+(h>>>16))/65535-1,a=min(.024,.01*sqrt(sqrt(gain)))*2*n;return v.map(s=>min(1,max(0,s+a*sqrt(s)*(1-s))))}

// A line that starts in a wall says nothing, so a camera that brushes one does not flash.
// A camera with an eye that needs a moment. `look` sends 144 lines through the lens and asks each person how much light they stand in.
export function makeCamera(day,start=0){ // `start`: the gain it had before, when a camera is handed a better light
  let gain=start;const c=[0,0,0]
  return {get gain(){return gain},
    look({eye,f,r,fov,wide,folk=[],cut=false},dt=0){
      if(!(fov>.05&&fov<3&&wide>.1&&wide<10&&dt>=0&&dt<1e4&&folk.length<=8))throw new RangeError('lens');const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],b=Math.tan(fov/2),all=[];let sum=0,weigh=0
      for(let j=0;j<9;j++)for(let i=0;i<16;i++){const x=(i+.5)/8-1,y=(j+.5)/4.5-1,d=f.map((v,k)=>v+r[k]*x*b*wide+u[k]*y*b),l=hypot(...d),q=day.inside(eye.map((v,k)=>v+d[k]/l*.35))?-1:min(60,bright(day.mirror(eye,d.map(v=>v/l),c))),w=1.4-x*x*.6-y*y*.6;if(q<0)continue;sum+=sqrt(sqrt(q))*w;weigh+=w;all.push(q)}
      if(!all.length)return gain||=KEY/.4;const back=f.map(v=>-v),paper={color:[1,1,1],rough:1,metal:0,clear:0},want=expose({mid:Math.pow((sum/weigh),2)*Math.pow((sum/weigh),2),high:all.sort((a,b)=>a-b)[floor(all.length*.95)],folk:folk.map(p=>bright(day.light(p,back,f,paper)))})
      if(!gain||cut)gain=want;else gain*=exp(Math.log(want/gain)*(1-exp(-dt*(want<gain?4:1.2))));return gain
    }}
}
