// How big a blow looks, from the joules and metres a second the fight wrote down. No page, no clock, no dice.
//
// Each rule stands on one real thing. (a choice) marks what is not nature.
//  bowl     Half of the blow digs a bowl in the sea, and lifting that water out is what stops it: pi/4 rho g R^4 (ink.mjs, air.mjs, the same rule the sea's own rings run on).
//  crown    While the bowl opens its rim throws water up, the first of it fastest. It leaves at the speed that climbs three bowls (ink.mjs), and then it only falls. That bends the curtain.
//  column   The bowl falls shut from all sides at once and there is one way left: up. (a choice) four and a half bowls high.
//  ball     Air let go under water opens a hole, and the sea shuts it in .915 R sqrt(rho/p) (Rayleigh, 1917): deeper is faster. (a choice) it is .45 of what the blast reaches.
//  hold     (a choice) the picture stands still for .05 to .1 s in water and up to .2 s on stone. Nobody's hands wait: only what is drawn.
//  squash   A body is mostly water: it gets shorter the way it was hit and wider the other two, and keeps its size.
export const FALL=9.8*1.7,WATER=1000
const {min,max,exp,sqrt,sin,cos,log10,abs,PI}=Math,clamp=(v,a=0,b=1)=>min(b,max(a,v)),fine=v=>Number.isFinite(v)?v:0
export const moving=(v,mass=400)=>.5*mass*Math.pow(fine(v),2)
export const bowl=J=>J>0?Math.pow((4*.5*J/(PI*WATER*FALL)),.25):0
export const LEAST=3e4 // J: under this a body only gets wet
// Everything one entry makes, in metres and seconds.
export function crestOf(J){
  const R=bowl(fine(J));if(!(J>LEAST))return null
  const open=.95*sqrt(R/FALL),tall=3*R,jet=4.5*R,shut=1.9*open,rise=sqrt(2*FALL*jet)
  return {J,R,open,tall,jet,shut,rise,up:sqrt(2*FALL*tall),lifted:2/3*PI*Math.pow(R,3),life:max(shut+2*rise/FALL,open+2.2*sqrt(2*tall/FALL))}
}
// A bit of the rim that left at share q of the throwing (0 the first, 1 the last), at age t of the entry.
export const THROWS=1.15,SLOWS=.8
export function rimAt(c,q,t){const from=q*THROWS*c.open,a=t-from;if(a<0)return {y:0,out:0,age:0};const u=c.up*(1-SLOWS*Math.pow(q,.7));return {y:.95*u*a-.5*FALL*a*a,out:c.R*(.42+.58*sin(PI/2*min(1,from/c.open)))+.3*u*a/(1+.35*a),age:a}}
// How high the column stands. 0: there is none, not yet or not any more.
// Somebody who leaves the water pulls a rope of it up behind them. It follows, thins and falls back.
export function pulledAt(c,t){return t<=0?0:max(0,1.15*c.tall*(1-exp(-6*t))-.5*FALL*Math.pow(max(0,t-.35),2)*1.6)}
export function columnAt(c,t){const a=t-c.shut;return a<=0?0:max(0,c.rise*a-.5*FALL*a*a)}
export function holdOf(J,on='water',calm=false){if(calm||!(J>1.2e5))return 0;return on==='water'?.05+.05*clamp(J/5e6):.05+.15*clamp(sqrt(J/3.2e7))}
export const touches=(y,vy)=>y>0&&vy<-1?y/-vy:Infinity
export const streaks=(v,y,low=60)=>v<50||!(y<low*2)?0:clamp((v-50)/110)*clamp(2-y/low)
export function ballOf(reach,deep){const R=.30*reach,p=101325+WATER*FALL*max(0,deep);return {R,open:.12,shut:.915*R*sqrt(WATER/p)}}
export function ballAt(b,t){if(t<=0)return 0;if(t<b.open)return b.R*sin(PI/2*t/b.open);const u=(t-b.open)/b.shut;return u>=1?0:b.R*Math.pow((1-u*u),.4)}
// A push on the lens, as a weight on a spring: metres out along the way it was thrown.
export function throwOf(R,far,x=0,v=null){v??=min(26,9*R/(1+far/14));return {x,v,step(dt){let X=x,V=v;const n=max(1,Math.ceil(dt*240));for(let i=0;i<n;i++){V+=(-15*15*X-2*.42*15*V)*dt/n;X+=V*dt/n}return throwOf(R,far,X,V)}}}
export function squash(J,t){const k=.36*clamp(sqrt(max(0,fine(J))/6e6)),along=1-k*exp(-t*7)*cos(t*24);return {along,across:1/sqrt(along)}}
// What a hand feels of one event. strong: the heavy side, for thuds. weak: the light side, for spray. ms: how long. Read only: whoever drives the controller asks (README, Rumble).
const level=J=>J>2e5?clamp(log10(J/2e5)/log10(250)):0
export function shakeOf(e,me){
  if(!e||me<0)return null;const by=e.by===me,to=e.to===me;if(!by&&!to)return null
  const q=(J,strong,weak,ms)=>{const l=level(J);return l>0?{strong:clamp(strong*(.25+.75*l)),weak:clamp(weak*(.25+.75*l)),ms:Math.round(ms*(.5+.5*l))}:null}
  if(e.type==='splash')return q(moving(e.speed),.8,.45,260)
  if(e.type==='surface')return q(moving(e.speed),.12,.7,240)
  if(e.type==='slam'||e.type==='dive'||e.type==='floored')return q(e.energy>0?e.energy:moving(e.speed),to||e.type==='floored'?1:.65,.3,320)
  if(e.type==='blast')return q(e.energy,by?.7:1,.5,380)
  if(e.type==='skip')return q(moving(e.speed),.3,.6,120)
  return null
}
