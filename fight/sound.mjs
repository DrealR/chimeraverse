// Every sound is made by the thing that broke. Its size, stiffness and weight
// set the pitch, its damping sets how long it rings, and the distance sets how
// late you hear it. All of it leans toward one key, so a fight stays music.
//
// Rule: pitch, decay, delay and Doppler come from the law. Mass: many small
// pieces, each with its own size, laid close together where the ear rests.
import {materials} from './law.mjs'
import {AIR} from './clash.mjs'
import {dice} from './build.mjs'
export const RATE=48000,BEAT=60/96
const {PI,sin,cos,exp,log,log2,log10,max,min,abs,sqrt,floor,round,ceil,tanh}=Math,TAU=2*PI
const clamp=(x,a,b)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t

// How thick a broken piece is, how much it damps itself, how it rings.
const bar=[1,2.757,5.404,8.933],bell=[.5,1,1.19,1.5,2,2.74,3.01,4.07]
export const pieces=Object.freeze({
  glass: {thick:.012,loss:.0012,modes:bar, from:.09,to:.4, pull:1,  noise:.12},
  cedar: {thick:.04, loss:.012, modes:bar, from:.5, to:1.4,pull:.35,noise:.5},
  paper: {thick:.002,loss:.3,   modes:[1], from:.2, to:.5, pull:0,  noise:1},
  bronze:{thick:.05, loss:.0006,modes:bell,from:.5, to:1.3,pull:1,  noise:.08},
  steel: {thick:.012,loss:.0009,modes:bar, from:.3, to:.75,pull:.8, noise:.15},
  stone: {thick:.12, loss:.016, modes:bar, from:.8, to:2,  pull:.1, noise:.8},
  ice:   {thick:.05, loss:.006, modes:bar, from:.3, to:.8, pull:.6, noise:.3}
})
const named=[];for(const [k,m] of Object.entries(materials))named[m.id]=k
export const matName=id=>typeof id==='string'&&pieces[id]?id:named[id]??'stone'

// D minor pentatonic. A pitch leans to the nearest note by the pull it is given.
const scale=[0,3,5,7,10],D=73.416
export function tune(hz,pull=1){
  if(!(hz>0))return hz
  const n=12*log2(hz/D),o=floor(n/12);let best=1e9
  for(const k of [-1,0,1])for(const s of scale){const c=(o+k)*12+s;if(abs(c-n)<abs(best-n))best=c}
  return D*Math.pow(2,(n+(best-n)*pull)/12)
}
// The lowest note of a free bar: thickness over length squared, times the
// speed of sound in the stuff itself.
export const pitch=(mat,length)=>{const m=materials[mat],p=pieces[mat];return 1.028*p.thick/(length*length)*sqrt(m.young/m.density)}
export const ringTime=(mat,hz)=>clamp(1/(PI*hz*pieces[mat].loss),.004,5)

// --- small tools that write into a list of samples
const blank=seconds=>new Float32Array(ceil(seconds*RATE))
function tone(out,at,hz,decay,gain){ // one damped note, starting from silence
  if(hz>RATE*.45||hz<8)return
  const w=TAU*hz/RATE,k=exp(-1/(decay*RATE)),a=2*k*cos(w),b=-k*k,from=floor(at*RATE),to=min(out.length,from+ceil(decay*7*RATE));let y1=0,y2=-sin(w)/k*gain
  // y[n] = gain * k^n * sin(w n), by recurrence
  y2=gain*sin(-2*w)/(k*k);y1=gain*sin(-w)/k
  for(let i=max(0,from);i<to;i++){const y=a*y1+b*y2;y2=y1;y1=y;out[i]+=y}
}
function drop(out,at,from,to,fall,decay,gain){ // a low body: the pitch falls as the push spreads
  let ph=0;const s=floor(at*RATE),e=min(out.length,s+ceil(decay*6*RATE))
  for(let i=s;i<e;i++){const t=(i-s)/RATE,hz=to+(from-to)*exp(-t/fall);ph+=TAU*hz/RATE;out[i]+=sin(ph)*gain*exp(-t/decay)*min(1,t*700)}
}
function hiss(out,at,seconds,r,{hz,q=.8,gain=1,shape,kind='band'}){ // noise through a filter that can move
  const s=floor(at*RATE),n=min(out.length-s,ceil(seconds*RATE));let x1=0,x2=0,g=0
  for(let i=0;i<n;i++){const u=i/n,t=i/RATE
    if(!(i&15)){const turn=PI*clamp(typeof hz==='function'?hz(u,t):hz,20,RATE*.44)/RATE;g=sin(turn)/cos(turn)}
    const k=1/q,a=1/(1+g*(g+k)),v3=(r()*2-1)-x2,v1=a*x1+a*g*v3,v2=x2+g*v1;x1=2*v1-x1;x2=2*v2-x2
    const y=kind==='low'?v2:kind==='high'?v3-k*v1:v1*k
    out[s+i]+=y*gain*(shape?shape(u,t):exp(-5*u))
  }
}
function crack(out,at,width,gain){ // a pressure wave: up at once, down in a line, back at once
  const s=floor(at*RATE),n=max(3,floor(width*RATE));for(let i=0;i<n&&s+i<out.length;i++)out[s+i]+=gain*(1-2*i/n)
}
function piece(out,at,mat,length,gain,r){ // one broken piece meets something
  const p=pieces[mat],base=tune(pitch(mat,length),p.pull),lean=.35+.65*r()
  p.modes.forEach((m,i)=>{const hz=base*m*(1+(r()-.5)*.006);tone(out,at,hz,ringTime(mat,hz),gain*Math.pow(lean,i)/(1+i*.6))})
  if(p.noise)hiss(out,at,.004+.03*p.noise,r,{hz:clamp(base*2.2,240,7000),q:.7,gain:gain*p.noise*1.4,shape:u=>Math.pow(1-u,3)})
}
function pour(out,at,mat,count,spread,gain,r,big=0){ // many pieces, close at first, then fewer
  const p=pieces[mat];for(let i=0;i<count;i++){const t=at+spread*-log(1-r()*.985)/3.2,size=mix(p.from,p.to,Math.pow(r(),big?.5:1.7))*(1+big*r());if(t<out.length/RATE-.01)piece(out,t,mat,size,gain*(.3+.7*Math.pow(r(),2))*exp(-(t-at)/spread*.8),r)}
}
function swell(out,at,seconds,notes,gain,shape){ // notes that arrive like breath, with no strike in them
  const s=floor(at*RATE),n=min(out.length-s,floor(seconds*RATE));notes.forEach((hz,k)=>{for(const d of [.9985,1.0015]){const w=TAU*hz*d/RATE;for(let i=0;i<n;i++)out[s+i]+=sin(w*i)*gain/(1+k*.35)*shape(i/n)}})
}
function finish(out,drive=1,peak=.92){ // warm the peaks, remove the standing push, close softly
  let x=0,y=0,top=0;const k=exp(-TAU*17/RATE);for(let i=0;i<out.length;i++){const v=out[i];y=k*(y+v-x);x=v;out[i]=y;top=max(top,abs(y))}
  if(!top)return out
  const g=drive/top;let q=0,lean=0;for(let i=0;i<out.length;i++){out[i]=tanh(out[i]*g*1.2);lean+=out[i]}
  lean/=out.length;for(let i=0;i<out.length;i++){out[i]-=lean;q=max(q,abs(out[i]))}
  const n=out.length,end=min(n,floor(.03*RATE));const open=20;for(let i=0;i<n;i++){out[i]*=peak/q;if(i<open)out[i]*=i/open;if(i>=n-end)out[i]*=(n-1-i)/end};return out
}
const heavy=E=>clamp((log10(1+max(0,E))-4)/3.6,0,1) // 10 kJ is a tap here, 40 MJ is everything
const chord=[1,1.5,1.7818,2,2.3784,3] // D, A, C, D, F, A

const makers={
  swing({speed=120},r){const o=blank(.42),f=.2*speed/.045;hiss(o,0,.4,r,{hz:u=>f*(.35+1.5*sin(PI*min(1,u*1.25))),q:2.6,shape:u=>Math.pow(sin(PI*u),2)});hiss(o,.05,.3,r,{hz:f*.3,q:1.2,gain:.5,shape:u=>Math.pow(sin(PI*u),3)});return finish(o,.9)},
  rush({speed=200},r){const o=blank(.7);hiss(o,0,.7,r,{hz:u=>180+speed*7*u*u,q:1.1,shape:u=>Math.pow(u,1.6)*(1-u)*5});drop(o,.02,70,130,.3,.25,.5);return finish(o,1.1)},
  hit({energy=5e6},r){const h=heavy(energy),o=blank(.7+.9*h);crack(o,0,.0016+.002*h,1);drop(o,0,mix(260,170,h),mix(68,36.7,h),.035+.03*h,.16+.32*h,1.7);hiss(o,0,.09,r,{hz:u=>5200*(1-u)+500,q:.6,gain:.9});pour(o,.004,'steel',5+floor(9*h),.12,.13,r);hiss(o,.03,.5+.8*h,r,{hz:u=>420-300*u,kind:'low',gain:.55*h,shape:u=>Math.pow((1-u),2)});return finish(o,1.7)},
  spring({energy=2e6},r){const o=blank(2.6);crack(o,0,.0009,.7);chord.forEach((c,i)=>{const hz=293.66*c;tone(o,i*.007,hz,1.5-.14*i,.42/(1+i*.25));tone(o,i*.007,hz*2.003,.8,.16);tone(o,.012*i,hz*4.02,.3,.07)});hiss(o,0,.25,r,{hz:u=>2500+6500*u,q:3,gain:.4});drop(o,0,220,73.4,.05,.3,.7);return finish(o,1.1)},
  soak({energy=3e6},r){const h=heavy(energy),o=blank(.7);drop(o,0,150,49,.05,.16+.1*h,1.4);hiss(o,0,.14,r,{hz:380,kind:'low',gain:1.2});piece(o,.002,'bronze',.72,.35,r);return finish(o,1.3)},
  clash({speed=180},r){const o=blank(2.2);crack(o,0,.0012,1);for(let i=0;i<4;i++)piece(o,i*.004,'steel',.34+.13*i,.5,r);piece(o,.002,'bronze',.6,.4,r);hiss(o,0,.35,r,{hz:u=>8200-4200*u,q:.8,gain:.7,kind:'high'});for(let i=0;i<26;i++)tone(o,.02+.5*Math.pow(r(),2),2400+5200*r(),.02,.12*r());drop(o,0,300,73.4,.03,.22,1.1);return finish(o,1.5)},
  // The guard's own three notes, let go all at once, and glass under them.
  sunder({energy=4e6},r){const h=heavy(energy),o=blank(1.8);crack(o,0,.0014,1.1);[146.83,220,293.66].forEach((hz,i)=>{tone(o,.004*i,hz*2,.5,.3);tone(o,.004*i,hz*4.02,.22,.16)});for(let i=0;i<9;i++)piece(o,.006+.16*r()*r(),'glass',.12+.25*r(),.3,r);drop(o,0,260,55,.05,.3+.2*h,1.3);hiss(o,0,.5,r,{hz:u=>7600-5200*u,q:.9,gain:.6,kind:'high'});return finish(o,1.4)},
  guard(_,r){const o=blank(.5);[146.83,220,293.66].forEach((hz,i)=>tone(o,i*.018,hz,.13,.5));hiss(o,0,.2,r,{hz:u=>500+2600*u,q:4,gain:.35,shape:u=>sin(PI*u)});return finish(o,.8)},
  miss(_,r){const o=blank(.5);hiss(o,0,.5,r,{hz:u=>900-650*u,q:1.4,shape:u=>sin(PI*u)});return finish(o,.7)},
  break({mat='glass',speed=160},r){const h=clamp(speed/500,0,1),o=blank(mat==='bronze'?2.6:1.5);crack(o,0,.0014,.6);pour(o,0,mat,18+floor(46*h),.28+.3*h,.3,r);drop(o,0,190,55,.03,.12+.14*h,.55+.5*h);hiss(o,0,.16,r,{hz:mat==='glass'?6200:mat==='stone'?620:1900,q:.6,gain:.55});return finish(o,1.35)},
  pelt({mat='stone'},r){const o=blank(.4);piece(o,0,mat,pieces[mat].from*1.2,.7,r);drop(o,0,170,82,.02,.06,.7);return finish(o,1)},
  land({mat='stone',speed=40},r){const o=blank(.9);piece(o,0,mat,pieces[mat].to,.7,r);piece(o,.05+.05*r(),mat,pieces[mat].from*1.5,.3,r);drop(o,0,110+speed*.4,50,.03,.09,.8);return finish(o,1)},
  crash({mat='stone',speed=150},r){const o=blank(1.9);crack(o,0,.002,.8);drop(o,0,140,34,.06,.36,1.5);pour(o,.01,mat,40,.5,.28,r);hiss(o,0,.7,r,{hz:u=>900-700*u,kind:'low',gain:1});return finish(o,1.6)},
  crumble({mat='stone',blocks=20},r){const n=clamp(blocks,4,90),o=blank(2.4);pour(o,0,mat,20+floor(n*.7),.9,.26,r,.6);hiss(o,0,2.2,r,{hz:u=>260-160*u,kind:'low',gain:1.1,shape:u=>min(1,u*20)*Math.pow(1-u,1.5)});return finish(o,1.4)},
  groan({mat='steel',blocks=600},r){ // it sticks, then slips, faster and faster, until it lets go
    const o=blank(2.6),low=clamp(900/sqrt(max(80,blocks)),18,70);let t=.02;const base=tune(mat==='steel'?146.8:mat==='bronze'?110:mat==='glass'?587:82.4,.8)
    while(t<2.4){const u=t/2.4,g=(.25+.75*u)*(.6+.4*r());tone(o,t,base*(1+.5*u*u)*(1+(r()-.5)*.02),.05+.05*r(),.4*g);tone(o,t,base*2.76*(1+.4*u),.03,.18*g);if(mat==='stone'||mat==='cedar')hiss(o,t,.03,r,{hz:mat==='cedar'?1500:420,q:1.5,gain:.8*g});t+=(.075-.058*u)*(.5+r())}
    drop(o,0,low,low*1.3,2,1.6,.7);return finish(o,1.2)},
  topple({mat='stone',tall=60},r){const o=blank(3.6),hz=clamp(1500/tall,20,48);drop(o,0,hz*1.5,hz,1,2.2,1.1);hiss(o,0,3.5,r,{hz:u=>90+500*u*u,kind:'low',gain:1.6,shape:u=>Math.pow(u,1.3)*Math.pow(1-u,.4)*2});pour(o,.2,mat,46,1.6,.2,r,.4);return finish(o,1.3)},
  boom({energy=1e6},r){const h=heavy(energy),o=blank(1.6+2.6*h);crack(o,0,.003+.015*h,1.1);crack(o,.005+.02*h,.003+.013*h,.5);drop(o,.002,mix(120,72,h),mix(44,24,h),.09+.12*h,.3+.7*h,1.8);hiss(o,0,1.4+2.4*h,r,{hz:u=>mix(2600,900,h)*Math.pow(1-u,3)+60,kind:'low',gain:1.3,shape:u=>Math.pow(1-u,2.2)});for(let i=0;i<5;i++)hiss(o,.12+.5*r()+.3*i*h,.5,r,{hz:90+90*r(),kind:'low',gain:.7*(1-i*.15),shape:u=>sin(PI*u)});return finish(o,1.9)},
  sonic({speed=360},r){const o=blank(2.4);crack(o,0,.007,1.2);crack(o,.034,.007,1);drop(o,0,95,30,.05,.32,1);hiss(o,.03,2.2,r,{hz:u=>1900*Math.pow((1-u),2)+70,kind:'low',gain:1,shape:u=>Math.pow(1-u,2.6)});return finish(o,1.8)},
  splash({speed=80},r){const h=clamp(speed/300,0,1),o=blank(2.2);hiss(o,0,1.4+.6*h,r,{hz:u=>3600*(1-u)+500,q:.5,gain:1,shape:u=>min(1,u*40)*Math.pow((1-u),2)});drop(o,0,120,42,.04,.2,1);for(let i=0;i<70;i++){const t=.05+1.8*Math.pow(r(),1.5),rad=.002+.012*r()*r(),hz=3.26/rad;const s=floor(t*RATE);let ph=0;for(let k=0;k<RATE*.05&&s+k<o.length;k++){const q=k/RATE;ph+=TAU*hz*(1+q*6)/RATE;o[s+k]+=sin(ph)*exp(-q*70)*.1}};return finish(o,1.2)},
  beam(_,r){const o=blank(1.5);let a=0,b=0,c=0;for(let i=0;i<o.length;i++){const t=i/RATE,u=t/1.5,hz=146.83*(1+.004*sin(TAU*7*t));a=(a+hz/RATE)%1;b=(b+hz*1.5/RATE)%1;c=(c+hz*2.01/RATE)%1;o[i]+=((a+b+c)*2/3-1)*.5*min(1,t*60)*Math.pow(1-u,1.2)}
    hiss(o,0,1.4,r,{hz:u=>7600*Math.pow((1-u),2)+400,q:1.6,gain:.8});drop(o,0,900,73.4,.045,.5,1);return finish(o,1.5)},
  mirror(_,r){const o=blank(1.8);chord.forEach((k,i)=>{tone(o,.035*i,587.33*k,.7,.34);tone(o,.035*i,1174.7*k,.35,.12)});hiss(o,0,.4,r,{hz:u=>9000-6000*u,q:3,gain:.35});return finish(o,1)},
  burn(_,r){const o=blank(1.3);drop(o,0,210,46,.05,.3,1.2);for(let i=0;i<120;i++){const t=1.1*Math.pow(r(),2);hiss(o,t,.004+.012*r(),r,{hz:900+4200*r(),q:1.4,gain:.8*(1-t/1.2)})}hiss(o,0,1.1,r,{hz:700,kind:'low',gain:.5});return finish(o,1.5)},
  well(_,r){ // five octaves sliding down together: it falls and never arrives
    const o=blank(3),ph=new Float64Array(6);for(let i=0;i<o.length;i++){const t=i/RATE,s=(t*.55)%1;let v=0;for(let k=0;k<6;k++){const x=k+1-s,hz=18.354*Math.pow(2,x);ph[k]+=TAU*hz/RATE;v+=sin(ph[k])*exp(-(Math.pow((x-2.6),2))/2.4)}o[i]+=v*.5*min(1,t*3)*min(1,(3-t)*4)*(1+.25*sin(TAU*t*3.2*(1+t*.4)))}
    hiss(o,0,3,r,{hz:u=>240+900*u*u,q:2.4,gain:.5,shape:u=>sin(PI*u)});return finish(o,1.3)},
  collapse(_,r){const o=blank(3.4);hiss(o,0,.42,r,{hz:u=>300+5200*u*u,q:1,gain:1,shape:u=>Math.pow(u,3)});drop(o,.42,130,22,.12,1.1,2);crack(o,.42,.016,1.3);hiss(o,.42,2.8,r,{hz:u=>3000*Math.pow(1-u,3)+60,kind:'low',gain:1.4,shape:u=>Math.pow((1-u),2)});return finish(o,1.9)},
  hurl({mat='stone'},r){const o=blank(1.5);drop(o,0,36.7,73.4,.5,.6,1.3);pour(o,.05,matName(mat),26,.5,.26,r,.4);hiss(o,0,1.2,r,{hz:u=>200+1100*u,q:1.3,gain:.7,shape:u=>u*(1-u)*4});return finish(o,1.3)},
  throw({mat='stone'},r){const o=blank(.6);hiss(o,0,.55,r,{hz:u=>1700-1300*u,q:1.6,shape:u=>sin(PI*Math.pow(u,.6))});drop(o,0,120,60,.05,.1,.6);return finish(o,1)},
  step(_,r){const o=blank(.8);hiss(o,0,.5,r,{hz:u=>800+8800*u*u,q:1.4,gain:.9,shape:u=>Math.pow(u,4)});for(const [i,k] of chord.entries())tone(o,.5+.004*i,1174.7*k,.07,.2);crack(o,.5,.001,.5);return finish(o,1)},
  arrive(_,r){const o=blank(.7);crack(o,0,.0024,.7);drop(o,0,330,73.4,.03,.16,1);hiss(o,0,.4,r,{hz:u=>5200*(1-u)+300,q:1.2,gain:.6});return finish(o,1.2)},
  win(_,r){const o=blank(5);[73.416,110,146.83,174.61,220,293.66,440].forEach((hz,i)=>{for(const d of [.997,1,1.004])tone(o,.02+i*.05,hz*d,2.4-.18*i,.2)});for(let i=0;i<3;i++)piece(o,.02+i*.21,'bronze',.86-.12*i,.5,r);drop(o,0,140,36.7,.1,.9,1.2);return finish(o,1.3)},
  mend({mat='glass'},r){const o=blank(3.2),names=['glass','bronze','steel','glass'];for(let i=0;i<64;i++){const u=i/64,m=names[floor(r()*4)],hz=tune(220*Math.pow(2,u*3+.4*r()),1);tone(o,2.7*Math.pow(u,.8),hz,.05+.35*u,.16+.1*u);if(i%8===0)piece(o,2.7*Math.pow(u,.8),m,.5-.3*u,.1,r)}hiss(o,0,3,r,{hz:u=>300+4800*u*u,q:2,gain:.25,shape:u=>Math.pow(u,2)*Math.pow(1-u,.3)});return finish(o,1)},
  ready(_,r){const o=blank(1.6);[293.66,440,587.33].forEach((hz,i)=>tone(o,i*BEAT/4,hz,.4,.4));return finish(o,.9)},
  // Light held between two people. It is made of the notes they push with, so it can agree.
  draw(_,r){const o=blank(.55);hiss(o,0,.5,r,{hz:u=>500+5200*u*u,q:2.2,gain:.7,shape:u=>Math.pow(u,1.7)*min(1,(1-u)*9)});swell(o,0,.5,[146.83,220,293.66],.4,u=>u*u*min(1,(1-u)*8));return finish(o,.9)},
  // Light drawn in from the Super Atom: a long breath in, then the breath held.
  gather(_,r){const o=blank(2.2);swell(o,0,2.1,[36.708,73.416,110,146.83],.5,u=>Math.pow(u,1.4)*min(1,(1-u)*7));hiss(o,0,2.1,r,{hz:u=>160+2600*Math.pow(u,2.2),q:1.8,gain:.45,shape:u=>Math.pow(u,1.6)*min(1,(1-u)*7)});for(let i=0;i<18;i++){const t=1.9*sqrt(r());hiss(o,t,.006+.01*r(),r,{hz:2200+4600*r(),q:2,gain:.35*t})}return finish(o,1)},
  brink(_,r){const o=blank(2.4);hiss(o,0,.22,r,{hz:u=>4200*Math.pow((1-u),2)+200,q:.9,gain:.6,shape:u=>Math.pow((1-u),2)});for(const [hz,g] of [[587.33,.3],[880,.22],[1174.66,.16],[1760,.07]])for(const d of [.9985,1.0015])tone(o,.05,hz*d,2.1,g);return finish(o,.7)},
  crackle(_,r){const o=blank(.9);let t=0;for(let i=0;i<16&&t<.28;i++){crack(o,t,.0006+.0012*r(),.5+.5*r());hiss(o,t,.012+.02*r(),r,{hz:2600+5200*r(),q:1,gain:.6});t+=.006+.03*r()}hiss(o,.02,.8,r,{hz:u=>3200*Math.pow((1-u),2)+160,q:.8,gain:.5,shape:u=>Math.pow((1-u),2)});drop(o,0,240,73.4,.03,.12,.5);return finish(o,1.4)},
  tremor(_,r){const o=blank(1.9);drop(o,0,73.4,36.7,.09,.5,1.4);hiss(o,0,1.6,r,{hz:u=>240*(1-u)+50,kind:'low',gain:1,shape:u=>min(1,u*12)*Math.pow((1-u),2)});for(let i=0;i<14;i++)piece(o,.06+1.1*Math.pow(r(),1.6),'stone',.05+.1*r(),.10,r);return finish(o,1.3)},
  'seam-open'(_,r){const o=blank(2.6);crack(o,0,.004,1);drop(o,0,520,73.4,.05,.5,1.3);[146.83,220,293.66,440].forEach((hz,i)=>{for(const d of [.996,1.004])tone(o,.01+i*.02,hz*d,1.3-.2*i,.3)});hiss(o,0,1.8,r,{hz:u=>6800*Math.pow((1-u),2)+500,q:.9,gain:.7,shape:u=>Math.pow((1-u),2)});return finish(o,1.4)},
  'seam-join'(_,r){const o=blank(1.5);[293.66,440,587.33].forEach((hz,i)=>{tone(o,i*BEAT/8,hz,.7,.4);tone(o,i*BEAT/8,hz*2,.3,.12)});hiss(o,0,.4,r,{hz:u=>1200+3000*u,q:3,gain:.3,shape:u=>sin(PI*u)});return finish(o,.9)},
  'seam-leave'(_,r){const o=blank(1);[440,293.66].forEach((hz,i)=>tone(o,i*BEAT/8,hz,.35,.4));hiss(o,0,.6,r,{hz:u=>2400*(1-u)+300,q:1.4,gain:.35,shape:u=>Math.pow((1-u),2)});return finish(o,.8)},
  'seam-overheat'(_,r){const o=blank(1.1);for(let i=0;i<90;i++)hiss(o,.9*Math.pow(r(),1.4),.004+.01*r(),r,{hz:1600+5200*r(),q:1.6,gain:.7});tone(o,0,311.13,.4,.35);tone(o,.09,293.66,.4,.35);hiss(o,0,1,r,{hz:u=>1800+2600*u,q:1.2,gain:.4});return finish(o,1.2)},
  'seam-cool'(_,r){const o=blank(1.2);hiss(o,0,1.1,r,{hz:u=>3800*Math.pow((1-u),2)+250,q:.9,gain:.7,shape:u=>min(1,u*14)*Math.pow((1-u),2)});tone(o,.05,220,.5,.35);return finish(o,.8)},
  'seam-warning'(_,r){const o=blank(1.5);let t=0;for(let i=0;t<1.35;i++){const g=.3+.5*t;tone(o,t,146.83,.10,g);tone(o,t,155.56,.10,g*.8);tone(o,t,293.66*(1+t*.02),.06,g*.4);t+=.17-.075*t}hiss(o,0,1.4,r,{hz:u=>300+2400*u*u,q:1.4,gain:.35,shape:u=>u*min(1,(1-u)*12)});return finish(o,1.2)},
  'seam-together'(_,r){const o=blank(3.6);swell(o,0,3.4,[73.416,146.83,220,293.66,349.23,440,587.33],.3,u=>Math.pow(sin(PI*Math.pow(u,.7)),2));hiss(o,.2,3,r,{hz:u=>900+5200*u,q:3,gain:.16,shape:u=>Math.pow(sin(PI*u),2)});return finish(o,.8)},
  'seam-reached'(_,r){const o=blank(2.6);crack(o,0,.008,1.2);drop(o,0,300,36.7,.09,.6,1.8);for(let i=0;i<90;i++)hiss(o,.05+1.2*Math.pow(r(),2),.004+.012*r(),r,{hz:900+4200*r(),q:1.4,gain:.6});hiss(o,0,2.2,r,{hz:u=>4200*Math.pow(1-u,3)+90,kind:'low',gain:1.1,shape:u=>Math.pow((1-u),2)});return finish(o,1.8)},
  'seam-burst'(_,r){const o=blank(3.2);hiss(o,0,.12,r,{hz:u=>900+6000*u,q:1,gain:.8,shape:u=>u*u});crack(o,.12,.014,1.4);drop(o,.12,170,27.5,.1,.9,1.9);pour(o,.13,'glass',46,.9,.2,r);hiss(o,.12,2.7,r,{hz:u=>5200*Math.pow(1-u,3)+70,kind:'low',gain:1.2,shape:u=>Math.pow((1-u),2)});return finish(o,1.8)},
  'seam-away'(_,r){const o=blank(4.6);[146.83,220,293.66,349.23,440,587.33,880].forEach((hz,i)=>{for(const d of [.998,1.002])tone(o,.02+i*BEAT/6,hz*d,1.6-.12*i,.24)});hiss(o,0,3.4,r,{hz:u=>400+7600*Math.pow(u,1.5),q:1.8,gain:.4,shape:u=>min(1,u*8)*Math.pow(1-u,1.5)});drop(o,0,73.4,146.8,.6,.8,.7);return finish(o,1.1)},
  'seam-fade'(_,r){const o=blank(1.4);hiss(o,0,1.3,r,{hz:u=>2200*(1-u)+180,q:1,gain:.6,shape:u=>min(1,u*10)*Math.pow((1-u),2)});tone(o,0,146.83,.6,.35);tone(o,0,220,.4,.2);return finish(o,.8)},
  // Two on one side. Every one of these is made of two notes, because it takes two.
  bond(_,r){const o=blank(2.6);for(let i=0;i<2;i++){const s=floor(.02*RATE);let ph=0;for(let k=0;k<2.4*RATE;k++){const t=k/RATE,hz=(i?440:293.66)*(1+(i?.03:-.03)*exp(-t*2.2));ph+=TAU*hz/RATE;o[s+k]+=sin(ph)*.35*min(1,t*30)*exp(-t*1.5)}}for(const hz of [587.33,880])tone(o,.55,hz,.7,.12);hiss(o,0,1.2,r,{hz:2600,q:3,gain:.08});return finish(o,.8)},
  give(_,r){const o=blank(1.8);[293.66,440,587.33,880].forEach((hz,i)=>{tone(o,.02+i*BEAT/6,hz,.5,.3);tone(o,.02+i*BEAT/6,hz*2,.22,.1)});hiss(o,0,1.6,r,{hz:u=>700+4200*u,q:3,gain:.35,shape:u=>sin(PI*u)});swell(o,0,1.6,[146.83,220],.3,u=>Math.pow(sin(PI*u),2));return finish(o,.9)},
  wish(_,r){const o=blank(.9);tone(o,0,440,.18,.45);tone(o,BEAT/4,587.33,.35,.45);tone(o,BEAT/4,1174.7,.15,.12);return finish(o,.8)},
  alone(_,r){const o=blank(.9);tone(o,0,293.66,.16,.45);tone(o,.09,261.63,.28,.4);hiss(o,0,.4,r,{hz:u=>900*(1-u)+150,q:1.2,gain:.25,shape:u=>Math.pow((1-u),2)});return finish(o,.7)},
  ask(_,r){const o=blank(3);swell(o,0,2.9,[146.83,220,293.66,440],.42,u=>min(1,u*3)*Math.pow(1-u,.8));swell(o,.3,2.5,[587.33,880],.12,u=>Math.pow(sin(PI*u),2));hiss(o,0,2.8,r,{hz:u=>500+3200*u,q:2.4,gain:.22,shape:u=>sin(PI*u)});return finish(o,.9)},
  gift(_,r){const o=blank(1.1);for(let i=0;i<7;i++){const t=.01+.34*r(),hz=tune(880*Math.pow(2,1.6*r()),1);tone(o,t,hz,.12+.2*r(),.22);tone(o,t,hz*2.76,.05,.05)}return finish(o,.8)},
  scatter(_,r){const o=blank(2.4);for(let i=0;i<34;i++){const u=i/34;tone(o,.02+1.7*Math.pow(u,.8),tune(1760*Math.pow(2,-2.6*u+.5*r()),1),.10+.12*r(),.22*(1-.6*u))}hiss(o,0,2,r,{hz:u=>5200*Math.pow((1-u),2)+300,q:1.6,gain:.3,shape:u=>min(1,u*12)*(1-u)});return finish(o,.9)},
  release(_,r){const o=blank(3.6);hiss(o,0,.16,r,{hz:u=>600+7000*u,q:1,gain:.8,shape:u=>u*u});crack(o,.16,.010,1.2);drop(o,.16,440,36.7,.10,.8,1.9);for(const hz of [146.83,220,293.66,369.99,440,587.33])for(const d of [.997,1.003])tone(o,.17,hz*d,1.3,.2);hiss(o,.16,3,r,{hz:u=>7600*Math.pow((1-u),2)+200,q:.9,gain:.9,shape:u=>min(1,u*30)*Math.pow(1-u,1.8)});return finish(o,1.7)},
  tag(_,r){const o=blank(1);hiss(o,0,.34,r,{hz:u=>500+6500*u*u,q:1.6,gain:.8,shape:u=>Math.pow(u,2)*min(1,(1-u)*8)});hiss(o,.05,.6,r,{hz:u=>6200*Math.pow((1-u),2)+400,q:1.6,gain:.6,shape:u=>min(1,u*14)*Math.pow((1-u),2)});crack(o,.32,.001,.6);crack(o,.38,.001,.6);tone(o,.32,587.33,.2,.4);tone(o,.38,880,.25,.4);return finish(o,1)},
  pair(_,r){const o=blank(2.4);crack(o,0,.005,1);drop(o,0,300,73.4,.05,.5,1.5);for(const hz of [146.83,220,293.66,440,587.33])tone(o,.004,hz,1,.32);hiss(o,0,1.6,r,{hz:u=>6000*Math.pow((1-u),2)+300,q:1,gain:.55,shape:u=>Math.pow((1-u),2)});return finish(o,1.5)},
  join(_,r){const o=blank(2.6);for(const [a,b] of [[110,146.83],[220,146.83],[440,293.66]]){let ph=0;for(let k=0;k<2.4*RATE;k++){const t=k/RATE,u=min(1,t/.7),hz=a+(b-a)*u*u*(3-2*u);ph+=TAU*hz/RATE;o[k]+=sin(ph)*.32*min(1,t*12)*exp(-max(0,t-.7)*1.7)}}drop(o,.7,220,73.4,.05,.6,1.3);crack(o,.7,.003,.6);hiss(o,0,.72,r,{hz:u=>400+5000*u*u,q:2,gain:.4,shape:u=>u*u});return finish(o,1.2)},
  part(_,r){const o=blank(1.8);for(const [a,b] of [[146.83,110],[146.83,220],[293.66,440]]){let ph=0;for(let k=0;k<1.7*RATE;k++){const t=k/RATE,u=min(1,t/.4),hz=a+(b-a)*u;ph+=TAU*hz/RATE;o[k]+=sin(ph)*.32*min(1,t*60)*exp(-t*2.4)}}hiss(o,0,.7,r,{hz:u=>1200+4000*u,q:1.4,gain:.35,shape:u=>Math.pow((1-u),2)});return finish(o,.9)},
  set(_,r){const o=blank(.8);piece(o,0,'stone',.45,.6,r);tone(o,.012,587.33,.16,.3);tone(o,.03,880,.2,.22);drop(o,0,160,73.4,.02,.06,.5);return finish(o,1)},
  spill(_,r){const o=blank(1);for(let i=0;i<9;i++){const u=i/9;tone(o,.01+.4*u*u+.05*r(),tune(1174.7*Math.pow(2,-1.4*u),1),.10,.26*(1-.5*u))}return finish(o,.8)},
  pick(_,r){const o=blank(.7);tone(o,0,587.33,.08,.4);tone(o,.07,880,.16,.42);tone(o,.07,1760,.08,.12);return finish(o,.8)},
  pact(_,r){const o=blank(2.6);for(const hz of [73.416,77.78,103.83])for(const d of [.996,1.004])tone(o,.01,hz*d,1.1,.4);drop(o,0,180,36.7,.12,.7,1.1);hiss(o,0,2.2,r,{hz:u=>240+500*u,kind:'low',gain:.6,shape:u=>sin(PI*u)});for(let i=0;i<4;i++)crack(o,.25+.13*i,.001,.3);return finish(o,1.3)},
  unbound(_,r){const o=blank(2.6);crack(o,0,.0014,1);tone(o,0,1760,.03,.4);for(const hz of [146.83,220,293.66,440,587.33])tone(o,.05,hz,1.2,.26);hiss(o,0,1.6,r,{hz:u=>1500+5000*u,q:2,gain:.25,shape:u=>min(1,u*20)*Math.pow((1-u),2)});return finish(o,1.1)},
  fall({mat='stone',blocks=20},r){return makers.crumble({mat,blocks},r)},
  // A saber on its own. It leaves the hand with a snap and turns away through the air, its note sinking with every turn.
  'saber-out'(_,r){const o=blank(1.5);crack(o,0,.0012,.8);[587.33,880,1174.7].forEach((hz,i)=>tone(o,.004*i,hz,.5-.1*i,.42/(1+i*.4)));for(let i=0;i<7;i++){const t=.09+.15*i,u=i/7;hiss(o,t,.13,r,{hz:900-520*u,q:3.2,gain:.75*Math.pow((1-u),1.2),shape:v=>Math.pow(sin(PI*v),2)});tone(o,t+.04,293.66*(1-.38*u),.12,.24*(1-u))}return finish(o,1.05)},
  // A grip on stone: three quick knocks that get closer, and the light in it rings once.
  'saber-land'({speed=20},r){const o=blank(.95),k=clamp(speed/40,.3,1);[0,.12,.19].forEach((t,i)=>{piece(o,t,'bronze',.34-.05*i,.6*k*(1-.32*i),r);drop(o,t,210,110,.012,.05,.7*k*(1-.34*i))});tone(o,.004,440,.42,.24);tone(o,.004,1318.5,.22,.12);hiss(o,0,.05,r,{hz:2300,q:.7,gain:.5*k});return finish(o,.95)},
  // Somebody pulls: one low note that starts from nothing and leans upward.
  'saber-call'(_,r){const o=blank(1.1);swell(o,0,1.05,[146.83,220,293.66],.24,u=>Math.pow(sin(PI*u),1.4));hiss(o,0,1.05,r,{hz:u=>260+1500*u*u,q:4,gain:.4,shape:u=>u*sin(PI*u)});return finish(o,.8)},
  // Home in the hand: a clap of the palm, and the light comes up through its own three notes.
  'saber-back'(_,r){const o=blank(1.3);crack(o,0,.0008,.5);drop(o,0,190,92,.02,.07,1);[293.66,440,587.33,880].forEach((hz,i)=>tone(o,.02+.045*i,hz,.5+.08*i,.34/(1+i*.18)));hiss(o,.02,.34,r,{hz:u=>500+3600*u,q:2.4,gain:.4,shape:u=>sin(PI*u)});return finish(o,.95)},
  // Light going clean through: a thin high line, then the low string that stops. No wet sound in it, ever.
  'hand-off'(_,r){const o=blank(1.2);crack(o,0,.0009,.7);hiss(o,0,.16,r,{hz:u=>6800-4200*u,q:3.5,gain:.6,shape:u=>Math.pow((1-u),2)});tone(o,0,1760,.09,.3);for(const hz of [110,116.54])tone(o,.03,hz,.42,.5);drop(o,.02,130,55,.05,.16,.8);return finish(o,1)}
}
export const voices=Object.freeze(Object.keys(makers))
// One voice, as a plain list of samples. The same words always give the same sound.
export function voice(name,opt={},seed=1){
  if(!Object.hasOwn(makers,name))throw new RangeError('no such voice: '+name)
  return makers[name]({...opt,mat:matName(opt.mat)},dice(seed))
}

// --- from what happened to what you hear, and when
const loud={swing:.3,rush:.4,hit:1,spring:.95,soak:.7,clash:1,guard:.3,sunder:1,miss:.2,break:.7,pelt:.35,land:.3,crash:.85,crumble:.75,groan:.7,topple:.95,fall:.6,boom:1,sonic:.95,splash:.7,beam:.95,mirror:.8,burn:.8,well:.85,collapse:1,hurl:.8,throw:.45,step:.5,arrive:.6,win:.9,mend:.7,ready:.5,
  draw:.55,'seam-open':1,'seam-join':.7,'seam-leave':.4,'seam-overheat':.6,'seam-cool':.4,'seam-warning':.75,'seam-together':.8,'seam-reached':1,'seam-burst':1,'seam-away':.95,'seam-fade':.5,gather:.6,brink:.5,crackle:.55,tremor:.6,
  bond:.5,give:.45,wish:.35,alone:.3,ask:.6,gift:.3,scatter:.6,release:1,tag:.65,pair:1,join:.8,part:.6,set:.4,spill:.3,pick:.35,pact:.8,unbound:.75,'saber-out':.95,'saber-land':.7,'saber-call':.5,'saber-back':.85,'hand-off':.9}
const reach={boom:240,sunder:160,sonic:240,topple:200,collapse:240,win:400,mend:400,ready:900,well:160,beam:180,groan:120,crumble:120,crash:110,draw:120,'seam-open':240,'seam-join':200,'seam-leave':120,'seam-overheat':140,'seam-cool':120,'seam-warning':240,'seam-together':400,'seam-reached':240,'seam-burst':300,'seam-away':400,'seam-fade':160,gather:160,brink:200,crackle:120,tremor:160,
  bond:160,give:120,wish:160,alone:120,ask:240,gift:160,scatter:240,release:400,tag:160,pair:240,join:240,part:200,set:60,spill:60,pick:60,pact:240,unbound:240,'saber-out':200,'saber-land':130,'saber-call':140,'saber-back':200,'hand-off':200}
export const doppler=(toward,you=0)=>clamp((AIR+you)/max(24,AIR-toward),.35,2.6) // it cannot outrun its own sound here, so it stops at the edge
// ear: {x, v, right}. Returns how late, how loud, which side, how dull and how fast to play it.
export function hear(event,ear){
  const d=event.at.map((x,k)=>x-ear.x[k]),far=Math.hypot(...d),n=far>1e-6?d.map(x=>x/far):[0,0,1],name=event.type==='shock'?'boom':event.type==='coming'?'rush':event.type
  if(!Object.hasOwn(makers,name))return null
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],toward=event.v?-dot(event.v,n):0,you=ear.v?dot(ear.v,n):0,R=reach[name]??46
  const size=event.energy?.45+.55*heavy(event.energy):event.blocks?clamp(.35+log10(1+event.blocks)*.22,.35,1):event.speed?clamp(.4+event.speed/420,.4,1):1
  return {name,late:far/AIR,gain:loud[name]*size/(1+Math.pow(far/R,1.35)),side:clamp(ear.right?dot(ear.right,n)*min(1,far/8):0,-1,1),dull:clamp(19000*exp(-far/260)+500,500,19000),play:doppler(toward,you)}
}
// Fifty stones landing at once is one clatter, not fifty clicks.
export function crowd({gap=.055,most=14}={}){
  const last=new Map(),live=[];return (name,mat,now,length=1)=>{
    const key=name+'/'+(mat??''),small=name==='land'||name==='pelt'||name==='throw'||name==='break'||name==='swing'
    while(live.length&&live[0]<now)live.shift()
    if(now-(last.get(key)??-9)<(small?gap*(name==='land'||name==='pelt'?2.4:1):.03)||live.length>=most&&small||live.length>=most*2)return false
    last.set(key,now);live.push(now+min(length,1.2));live.sort((a,b)=>a-b);return true
  }
}
// The world under the fight. Air thins as you climb: the wind and the city
// leave first, then every sound but your own, and the orbit's slow chord comes in.
export function bed({height=0,speed=0,scale=900,pace=1,keep=1}){ // keep: what an ear held tight by someone's light still hears (presence.mjs)
  const air=exp(-max(0,height)/scale),v=clamp(speed/400,0,1.6)
  return {air,wind:keep*.5*air*Math.pow(v,1.4),windHz:180+speed*3.6,city:keep*.2*exp(-max(0,height)/110),orbit:keep*.42*Math.pow(1-air,1.5),muffle:mix(240,19000,Math.pow(air,.6)),engine:keep*(.13+.3*v),engineHz:tune(36.7*(1+v*1.6),.4)*Math.pow(pace,.5)}
}
