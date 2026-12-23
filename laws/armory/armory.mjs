// The weapon maker's power. A drawing becomes a thing you can hold: what it weighs, how it swings, and where it breaks.
// No weapon makes anybody stronger. Every arm gives the same bite; the drawing decides when it lands and how much of it lands.
// Densities and strengths are round textbook values. The arm and the price of shaping are first guesses, to be moved by play.
export const STUFF=Object.freeze({wood:{density:700,strong:8e7},stone:{density:2700,strong:1.5e7},metal:{density:7850,strong:3e8},ice:{density:917,strong:1e6},rubber:{density:1100,strong:1.5e7}})
export const BITE=4.2e5 // joules, the same blow a bare hand has in the arena
const ARM=12,ARC=2,PRICE=5e4,MOST=400,CUTS=256,LONGEST=12 // kg m², radians, joules per kg, points, slices, metres
const no=t=>{throw new RangeError(t)},cross=(a,b)=>a[0]*b[1]-a[1]*b[0],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]
const edges=d=>d.map((p,i)=>[p,d[(i+1)%d.length]]),side=(a,b,c)=>Math.sign(cross(sub(b,a),sub(c,a)))
const crossed=d=>{const e=edges(d),n=e.length;for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){if(i===0&&j===n-1)continue;const [a,b]=e[i],[c,f]=e[j];if(side(a,b,c)!==side(a,b,f)&&side(c,f,a)!==side(c,f,b))return true}return false}
/** The parts of the drawing on a line across `along`, `s` metres out from `from`. */
function slice(d,from,along,s){
  const across=[-along[1],along[0]],hit=[]
  for(const [a,b] of edges(d)){const p=dot(sub(a,from),along)-s,q=dot(sub(b,from),along)-s;if(p<0!==q<0){const t=p/(p-q);hit.push(dot(sub(a,from),across)*(1-t)+dot(sub(b,from),across)*t)}}
  hit.sort((x,y)=>x-y);const parts=[];for(let i=0;i+1<hit.length;i+=2)parts.push([hit[i],hit[i+1]]);return {parts,across}
}
function sums(d,o){let area=0,x=0,y=0,polar=0;for(const [p,q] of edges(d)){const a=sub(p,o),b=sub(q,o),c=cross(a,b);area+=c/2;x+=(a[0]+b[0])*c/6;y+=(a[1]+b[1])*c/6;polar+=c*(dot(a,a)+dot(a,b)+dot(b,b))/12}return {area,mid:[o[0]+x/area,o[1]+y/area],polar}}
const inside=(d,p)=>edges(d).reduce((odd,[a,b])=>a[1]>p[1]!==b[1]>p[1]&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]?!odd:odd,false)
const touches=(d,p)=>edges(d).some(([a,b])=>{const l=sub(b,a),n=dot(l,l),t=n?Math.max(0,Math.min(1,dot(sub(p,a),l)/n)):0;return Math.hypot(p[0]-a[0]-l[0]*t,p[1]-a[1]-l[1]*t)<1e-9})
/** drawing: [[x,y],…] once round the outline, any units. long: metres from end to end. hand: where to hold it, in the drawing's own units. */
export function make(drawing,{stuff='metal',long=2,thick=.08,hand=null}={}){
  const s=Object.hasOwn(STUFF,stuff)?STUFF[stuff]:no('Pick what it is made of: '+Object.keys(STUFF).join(', ')+'.')
  if(!Array.isArray(drawing)||drawing.length<3)no('Draw all the way round the shape.')
  if(drawing.length>MOST)no('That line has too many points. Draw it a little simpler.')
  if(!drawing.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))no('Part of that drawing could not be read.')
  if(!(long>0&&long<=LONGEST&&thick>0&&thick<=1))no(`It can be up to ${LONGEST} metres long and one metre thick.`)
  let far=0,ends=null;for(const a of drawing)for(const b of drawing){const l=Math.hypot(a[0]-b[0],a[1]-b[1]);if(l>far){far=l;ends=[a,b]}}
  if(!far)no('Draw all the way round the shape.')
  const k=long/far,o=drawing[0],d=drawing.map(p=>[(p[0]-o[0])*k,(p[1]-o[1])*k]);if(crossed(d))no('The line crosses itself. Draw round the outside once.')
  if(sums(d,[0,0]).area<0)d.reverse();const whole=sums(d,[0,0]);if(!(whole.area>1e-6))no('It is too thin to be anything yet.')
  let grip
  if(hand){if(!Array.isArray(hand)||!hand.every(Number.isFinite))no('Show where to hold it.');grip=[(hand[0]-o[0])*k,(hand[1]-o[1])*k];if(!inside(d,grip)&&!touches(d,grip))no('There is nothing to hold there.')}
  else{ // the light end, a little way in, in the middle of what is there
    const [a,b]=ends.map(p=>[(p[0]-o[0])*k,(p[1]-o[1])*k]),away=p=>Math.hypot(p[0]-whole.mid[0],p[1]-whole.mid[1]),[from,to]=away(a)>=away(b)?[a,b]:[b,a],along=[(to[0]-from[0])/long,(to[1]-from[1])/long]
    const {parts,across}=slice(d,from,along,long*.12),p=parts.sort((x,y)=>(y[1]-y[0])-(x[1]-x[0]))[0]??no('It is too thin to hold yet.'),m=(p[0]+p[1])/2;grip=[from[0]+along[0]*long*.12+across[0]*m,from[1]+along[1]*long*.12+across[1]*m]
  }
  const mass=whole.area*thick*s.density,turn=sums(d,grip).polar*thick*s.density,tip=d.reduce((t,p)=>Math.hypot(...sub(p,grip))>Math.hypot(...sub(t,grip))?p:t)
  return {stuff,thick,line:d,hand:grip,tip,mass,turn,reach:Math.hypot(...sub(tip,grip)),takes:{stuff,mass},costs:mass*PRICE}
}
/** One full swing. The arm is heavy too, so a feather lands little of the blow and a mountain lands late. */
export function swing(w){const all=w.turn+ARM,pull=BITE/ARC,rate=Math.sqrt(2*BITE/all);return {time:Math.sqrt(2*ARC*all/pull),tip:rate*w.reach,blow:BITE*w.turn/all,arm:BITE*ARM/all}}
/** Where the swing strains it most. Bending along the line from the hand to the tip; above 1, it breaks there. */
export function snap(w){
  const {density,strong}=STUFF[w.stuff],along=sub(w.tip,w.hand).map(v=>v/w.reach),ds=w.reach/CUTS,speeding=BITE/ARC/(w.turn+ARM)
  const wide=Array.from({length:CUTS},(_,i)=>slice(w.line,w.hand,along,(i+.5)*ds).parts.reduce((n,[a,b])=>n+b-a,0));let first=0,second=0,load=0,at=0,beyond=0,out=0
  for(let i=CUTS-1;i>=0;i--){const r=(i+.5)*ds,m=wide[i]*ds*w.thick*density;out+=m;first+=r*m;second+=r*r*m;if(!(wide[i]>0))continue;const bend=speeding*Math.max(0,second-r*first),l=6*bend/(w.thick*Math.pow(wide[i],2))/strong;if(l>load){load=l;at=r;beyond=out}}
  const off=Math.min(beyond,w.mass);return {holds:load<=1,load,at,pieces:load<=1?[{stuff:w.stuff,mass:w.mass}]:[{stuff:w.stuff,mass:w.mass-off},{stuff:w.stuff,mass:off}]}
}
