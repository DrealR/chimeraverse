// What a post turns into: one thing that means it. A light is a lighthouse, a string is a road that rings, a question is a pool without a floor.
//
//   thingOf(text) -> the name of the thing these words grow into
//   grown(name, seed, {text, answered}) -> {cells:[[x, y, z, id]] from the ground up, r, h, heart:[x,y,z]}   in blocks of two metres, from its own middle and its own ground (y 1 is the first block over it)
//
// Rule: grown shapes only. Everything is balls and stems laid into each other, and the skin of the town rounds what is left.
// Rule: pure. The same words give the same thing on every machine.
import {IDS} from '../plan.mjs'
import {read} from '../read.mjs'
const {PI,sin,cos,min,max,round,floor,ceil,hypot,abs}=Math,H=IDS.house
export const PAINT=Object.freeze({red:H[0],orange:H[1],yellow:H[2],green:H[3],blue:H[4],violet:H[5],cream:IDS.chief,dark:IDS.against,wood:IDS.jam,glow:IDS.lit,lamp:IDS.lamp,stone:IDS.shore,road:IDS.street})
const P=PAINT,SIX=[P.red,P.orange,P.yellow,P.green,P.blue,P.violet]
const dice=seed=>{let a=seed>>>0;return ()=>{a=a+0x6D2B79F5>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
export const seedOf=t=>{let n=2166136261;for(const c of String(t))n=Math.imul(n^c.codePointAt(0),16777619)>>>0;return n}
// A small bench to grow things on.
function bench(){
  const m=new Map,put=(x,y,z,id)=>{x=round(x);y=round(y);z=round(z);if(y<1||y>60)return;m.set(`${x},${y},${z}`,[x,y,z,id])},drop=(x,y,z)=>m.delete(`${round(x)},${round(y)},${round(z)}`)
  const ball=(x,y,z,r,id,cut=null)=>{for(let c=floor(y-r);c<=ceil(y+r);c++)for(let b=floor(z-r);b<=ceil(z+r);b++)for(let a=floor(x-r);a<=ceil(x+r);a++){const d=hypot(a-x,c-y,b-z);if(d<=r&&!cut?.(a-x,c-y,b-z,d))put(a,c,b,typeof id==='function'?id(a-x,c-y,b-z):id)}}
  const tube=(p,q,r0,r1,id)=>{const l=hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]),n=max(1,ceil(l*1.6));for(let i=0;i<=n;i++){const t=i/n,r=r0+(r1-r0)*t;ball(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t,max(.55,r),typeof id==='function'?id(t):id)}}
  const disc=(x,y,z,r,id,from=0)=>{for(let b=floor(z-r);b<=ceil(z+r);b++)for(let a=floor(x-r);a<=ceil(x+r);a++){const d=hypot(a-x,b-z);if(d<=r&&d>=from)put(a,y,b,id)}}
  return {m,put,drop,ball,tube,disc,done(r,heart,front){const cells=[...m.values()].sort((a,b)=>a[1]-b[1]||hypot(a[0],a[2])-hypot(b[0],b[2])||a[0]-b[0]||a[2]-b[2]);return {cells,r,h:cells.reduce((n,c)=>max(n,c[1]),0),heart,...(front?{front}:null)}}}
}
export const THINGS=Object.freeze({
  // A tree whose branches are crayons. Nobody asks what they are for.
  crayons({q}){const b=bench();b.tube([0,0,0],[0,8,0],3.1,2.2,P.wood);for(let k=0;k<5;k++){const a=k/5*2*PI+.4;b.tube([cos(a)*2,2.4,sin(a)*2],[cos(a)*6,.6,sin(a)*6],1.4,.8,P.wood)}
    for(let k=0;k<9;k++){const a=k*2.39996+.3,up=k===8?1.5:.62+.13*(k%4),l=k===8?13:9+3*q(),from=[cos(a)*1.2,7+k*.45,sin(a)*1.2],d=[cos(a)*cos(up),sin(up),sin(a)*cos(up)],to=n=>from.map((v,i)=>v+d[i]*n),c=SIX[k%6]
      b.tube(from,to(l),1.75,1.75,t=>t<.16||t>.80&&t<.92?P.cream:c);b.tube(to(l),to(l+3),1.5,.35,c)}return b.done(9,[0,9,0])},
  // The light stands still in the air, because somebody stopped the time.
  lighthouse(){const b=bench();b.ball(0,0,0,5.2,P.stone);b.tube([0,1,0],[0,16,0],3.3,2.1,t=>floor(t*5.99)%2?P.red:P.cream);b.disc(0,17,0,3.3,P.dark);b.ball(0,19.3,0,1.9,P.lamp);b.tube([0,21,0],[0,23.5,0],2.5,.5,P.red);b.tube([2.4,19.3,1.2],[15,17.6,7.6],.7,2.1,P.lamp);return b.done(8,[0,19,0])},
  // It was still ringing when somebody walked on to it.
  string(){const b=bench();for(const s of [-1,1]){b.tube([s*12,0,0],[s*12,9,0],1.7,1.2,P.wood);b.ball(s*12,10.4,0,2.1,P.cream)}
    for(let i=-46;i<=46;i++){const x=i/4,u=(x+11.5)/23,y=1.2+5.6*sin(PI*u)+1.5*sin(4*PI*u)*sin(PI*u);b.put(x,y,0,P.lamp);b.put(x,y,1,P.lamp);b.put(x,y,-1,P.yellow)}return b.done(12,[0,7,0],4)},
  // A star is alone up there. The Earth is hollow and has a door and a light inside.
  earth({q}){const b=bench(),a1=q()*6,a2=q()*6,land=(x,y,z)=>sin(x*.75+a1)+sin(y*.8+a2)+sin(z*.7+a1*2)>.55?P.green:P.blue;b.ball(0,6.4,0,6.6,land,(x,y,z,d)=>d<5.2||z>2.5&&abs(x)<2.1&&y<-1.4);b.disc(0,1,0,4.4,P.green);b.ball(0,8.6,0,1.1,P.lamp);
    for(const [a,h] of [[.3,1],[2.1,.7],[4.2,.9]]){const x=cos(a)*3.4,z=sin(a)*3.4;b.tube([x,12.2,z],[x,13.6+h,z],1.1,1,P.cream);b.tube([x,14.6+h,z],[x,16+h,z],1.5,.4,P.red)}
    b.ball(9,24,-4,1.5,P.lamp);for(let k=0;k<5;k++){const a=k/5*2*PI+PI/2;b.tube([9,24,-4],[9+cos(a)*4,24+sin(a)*4,-4],1.1,.4,P.lamp)}return b.done(8,[0,7,0])},
  // The cloth, the square of light, the one who stood in it, the projector and the fan.
  cloth(){const b=bench(),wave=x=>1.6*sin(x*.55);for(let x=-8;x<=8;x++)for(let y=2;y<=14;y++){const lit=abs(x)<=4&&y>=4&&y<=12;b.put(x,y,wave(x)-3,lit?P.glow:P.cream)}for(const s of [-1,1])b.tube([s*9,0,-3],[s*9,15,-3],1,.8,P.wood);b.tube([-9,15,-3],[9,15,-3],.8,.8,P.wood)
    b.tube([0,1,1],[0,3.4,1],1.2,.8,P.dark);b.ball(0,5,1,1.2,P.dark);b.tube([.8,3.2,1],[2.6,5.2,1],.55,.55,P.dark);b.tube([-.8,3.2,1],[-2.4,2.4,1],.55,.55,P.dark)
    b.ball(-6.5,1.6,6.5,1.5,P.violet);b.ball(-5.6,2,5.2,.8,P.lamp);b.tube([7,0,5],[7,3,5],.6,.6,P.wood);b.ball(7,4.6,5,2.3,P.blue,(x,y,z,d)=>abs(z)>.6||d<1.3&&d>.7);return b.done(9,[0,8,-2])},
  // The first one lies in the ground. The last one floats, and it is a light.
  stones(){const b=bench();for(let k=0;k<8;k++){const a=-2.5+k*.71,r=2.9-k*.15,c=k<2?P.dark:k<4?P.stone:k<6?P.cream:k<7?P.yellow:P.lamp;b.ball(cos(a)*6.4,.2+k*k*.27+k*.35,sin(a)*6.4,r,c)}return b.done(9,[0,6,0])},
  // Nobody finds the floor of it, until somebody answers.
  pool({answered}){const b=bench();for(let i=0;i<40;i++){const a=i/40*2*PI;b.ball(cos(a)*6.6,.6+.5*sin(a*3),sin(a)*6.6,1.35,i%5?P.stone:P.violet)}if(answered)for(let k=0;k<7;k++)b.disc(cos(k*2.4)*k*.75,1,sin(k*2.4)*k*.75,1.3,P.lamp);const t=b.done(8,[0,2,0]);return answered?t:{...t,hole:5.2}},
  // A face in the ground, and laughs that go up from it.
  smile({q}){const b=bench();for(let i=0;i<=30;i++){const a=PI+.32+(PI-.64)*i/30;b.ball(cos(a)*7,8.6+sin(a)*6.6,0,1.5,P.red)}for(const s of [-1,1])b.ball(s*3.2,11.6,0,1.55,P.dark);for(let k=0;k<17;k++){const a=k*1.1,r=3.5+2.6*q();b.ball(cos(a)*r,5+k*1.15,sin(a)*r+3,.75+.75*q(),SIX[k%6])}return b.done(8,[0,6,0])},
  // You can walk under what holds it.
  roots({q}){const b=bench();b.tube([0,6,0],[0,14,0],2.4,1.9,P.wood);for(let k=0;k<6;k++){const a=k/6*2*PI+.25;let was=[0,8,0];for(let i=1;i<=9;i++){const t=i/9,at=[cos(a+t*.35)*t*10,8.6-8.6*t*t*(.86+.14*t)+1.2*sin(t*PI),sin(a+t*.35)*t*10];b.tube(was,at,1.25-t*.4,1.2-t*.4,P.wood);was=at}}
    for(let k=0;k<11;k++){const a=k*2.4,r=k?4.4+1.2*q():0;b.ball(cos(a)*r,15.5+(k%3)*1.7,sin(a)*r,2.9+.7*q(),k%4===3?P.yellow:P.green)}return b.done(10,[0,10,0])},
  // Small and warm, at the end of a way that takes its time.
  friend(){const b=bench();b.ball(0,1.4,-4,4.3,P.orange,(x,y,z)=>z>2.6&&abs(x)<1.2&&y<1.6);b.tube([0,5,-4],[0,8.6,-4],4.4,.6,P.red);b.ball(0,2,-4,1.8,P.lamp);b.ball(-2.6,3.2,-.9,.9,P.glow);b.ball(2.6,3.2,-.9,.9,P.glow);b.tube([2.6,6,-5],[2.6,9.4,-5],.8,.8,P.stone);for(let k=0;k<4;k++)b.ball(3+k*.9,11+k*1.7,-5-k*.4,.8+k*.28,P.cream)
    for(let i=0;i<=26;i++){const t=i/26;b.disc(5.5*sin(t*PI*2.2)*(.35+.65*t),1,t*10,1.05,P.road)}for(const s of [[-4,3],[4.2,5]])b.ball(s[0],1.2,s[1],1,P.green);return b.done(10,[0,4,-3])},
  // It rings early, and it hopes to be wrong.
  bell(){const b=bench();for(const s of [-1,1])b.tube([s*6.6,0,0],[s*4.6,15.5,0],1.6,1.1,P.wood);b.tube([-5.4,15.6,0],[5.4,15.6,0],1.3,1.3,P.wood);b.tube([0,13,0],[0,15,0],.8,.8,P.dark);for(let y=4;y<=13;y++){const t=(y-4)/9,r=t>.86?2.2:4.4-2*Math.sqrt(t)+.8*max(0,.18-t)*5;b.disc(0,y,0,r,P.yellow,t>.86?0:r-1.35)}b.tube([0,5,0],[0,11,0],.55,.55,P.dark);b.ball(0,4,0,1.35,P.red);return b.done(8,[0,9,0])},
  // One wall, one gate, and a fire that belongs to whoever is inside.
  ring(){const b=bench();for(let i=0;i<64;i++){const a=i/64*2*PI,gate=abs(((a-PI/2+3*PI)%(2*PI))-PI)<.34;if(!gate)b.tube([cos(a)*7.4,0,sin(a)*7.4],[cos(a)*7.4,3.6+1.2*sin(a*4),sin(a)*7.4],1.15,.95,i%16<8?P.blue:P.violet)}for(const s of [-1,1])b.tube([s*3,0,7],[s*2.4,6.4,7],1.2,1,P.cream);b.tube([-2.4,7,7],[2.4,7,7],1.1,1.1,P.cream)
    for(let k=0;k<5;k++){const a=k/5*2*PI;b.ball(cos(a)*1.9,.8,sin(a)*1.9,.9,P.wood)}b.tube([0,1,0],[0,4.6,0],1.5,.4,P.lamp);return b.done(9,[0,4,0])},
  // Lanterns in a row. Each one has its light from the one before.
  lamps(){const b=bench();for(let k=0;k<7;k++){const a=-1.35+k*.45,x=sin(a)*8.5,z=-cos(a)*8.5+5.5,h=3.4+k*.55;b.tube([x,0,z],[x,h,z],.75,.6,P.wood);b.ball(x,h+1.3,z,1.15+.1*k,k<6?P.lamp:P.glow);if(k<6){const c=-1.35+(k+1)*.45,n=[sin(c)*8.5,h+1.9,-cos(c)*8.5+5.5];for(let i=1;i<4;i++)b.ball(x+(n[0]-x)*i/4,h+1.5+.8*sin(i/4*PI),z+(n[2]-z)*i/4,.55,P.yellow)}}return b.done(9,[0,5,-3])},
  // One step for each thing on the list, going up.
  steps({n=5}){const b=bench(),m=min(12,max(3,n));for(let k=0;k<m;k++){const a=k*.72,y=1+k*1.5;b.disc(cos(a)*5,round(y),sin(a)*5,2.3,SIX[k%6]);b.tube([cos(a)*5,0,sin(a)*5],[cos(a)*5,y,sin(a)*5],1,.9,P.stone)}b.tube([0,0,0],[0,m*1.5+2,0],1.5,1,P.wood);b.ball(0,m*1.5+3.4,0,1.5,P.lamp);return b.done(8,[0,m,0])},
  // A plan that goes wrong. Two halves of one bridge, both finished, both proud, and they do not meet.
  almost(){const b=bench();for(const [s,top,c] of [[-1,10,P.orange],[1,5.5,P.blue]]){let was=[s*13,0,0];for(let i=1;i<=9;i++){const t=i/9,at=[s*(13-12*t),top*sin(t*PI/2),0];for(const z of [-1.2,1.2])b.tube([was[0],was[1],z],[at[0],at[1],z],1.35,1.3,c);was=at}for(const x of [11,7.5,4])b.tube([s*x,0,0],[s*x,top*sin((13-x)/12*PI/2),0],1.1,.9,P.cream)
      b.tube([s*3.4,top,0],[s*3.4,top+4.2,0],.6,.6,P.wood);b.ball(s*4.8,top+4,0,1.25,P.yellow);b.tube([s*7,top-.4,0],[s*7,top+2,0],1.05,.9,c===P.blue?P.red:P.green);b.ball(s*7,top+3.4,0,1.35,P.wood);b.tube([s*7,top+1.6,0],[s*5,top+3.4,.4],.6,.55,P.wood)}return b.done(13,[0,8,0],4)},
  // What somebody hoped for, and what came. Both of them are swans, and both of them know it.
  twice(){const b=bench(),neck=(x,pts,r,id)=>{for(let i=1;i<pts.length;i++)b.tube([x+pts[i-1][0],pts[i-1][1],pts[i-1][2]],[x+pts[i][0],pts[i][1],pts[i][2]],r,r,id)}
    b.tube([-7,0,0],[-7,2.4,0],4.4,3.6,P.stone);b.ball(-7,5,-.6,3.5,P.cream);b.tube([-7,5.4,-3],[-7,8.6,-5.6],2,.6,P.cream);for(const s of [-1,1])b.tube([-7+s*2.6,5.4,-.4],[-7+s*4.4,9.4,-2.6],1.7,.7,P.cream);neck(-7,[[0,6,1.8],[0,8.6,3.4],[0,11.4,3],[0,13.6,1.8],[0,15,2.4]],1.05,P.cream);b.ball(-7,15.6,2.9,1.6,P.cream);b.tube([-7,15.3,4],[-7,14.9,5.8],.75,.5,P.orange);b.ball(-7,18.2,2.6,.9,P.lamp);b.ball(-7.9,16.2,3.9,.55,P.dark);b.ball(-6.1,16.2,3.9,.55,P.dark)
    b.tube([7,0,0],[7,1.6,0],4.2,3.8,P.stone);b.ball(7.4,3.4,-.6,3,P.cream);b.ball(9.6,3.2,-.4,1.9,P.cream);b.ball(4.9,4.4,-1.4,1.2,P.cream);neck(7,[[0,4.6,1.6],[-.6,7.2,2.4],[-1.8,7.6,3.8],[-2.6,5.2,4.8],[-2.8,3.2,5.2]],1,P.cream);b.ball(4,2.6,5.6,1.9,P.cream);b.tube([3.6,2.2,7.2],[3,1.8,8.4],.8,.6,P.orange);b.ball(4.9,3.8,6.8,.95,P.dark);b.ball(2.8,3.3,6.9,.5,P.dark);b.ball(1.2,.9,8.6,.8,P.lamp);const t=b.done(12,[0,8,-2],5);return {...t,cells:t.cells.map(([x,y,z,id])=>[x,y,z-3,id])}},
  // Certain, and wrong. The branch has been cut on the side of the tree, and nobody has told it.
  certain(){const b=bench();b.tube([-6,0,0],[-6,15,0],2.7,2,P.wood);for(let k=0;k<7;k++){const a=k*2.4,r=k?3.4:0;b.ball(-6+cos(a)*r,16.4+(k%3)*1.4,sin(a)*r,2.8,k%3===2?P.yellow:P.green)}b.tube([-5,9,0],[-2.6,9.2,0],1.5,1.3,P.wood);b.disc(-1.8,9,0,.6,P.lamp);b.tube([.9,9.3,0],[12,10,0],1.3,.8,P.wood);b.ball(10.6,11.6,-.6,1.5,P.green);b.ball(12.4,11,.4,1.4,P.green)
    b.tube([5.6,11,0],[5.6,14,0],1.5,1.2,P.red);b.ball(5.6,16,0,1.9,P.orange);b.ball(4.9,16.5,1.6,.55,P.dark);b.ball(6.4,16.5,1.6,.55,P.dark);b.tube([6.6,13.6,0],[8.6,18.6,0],.75,.65,P.orange);b.tube([4.6,13.2,.4],[1.6,11.6,.6],.7,.65,P.orange);b.tube([1.4,12.4,.6],[-.2,8,.6],.55,.55,P.cream);b.tube([5.2,10.6,.8],[5,7.2,1.6],.85,.75,P.blue);b.tube([6.4,10.6,.8],[6.6,7.4,1.4],.85,.75,P.blue);return b.done(12,[4,10,0],5)},
  // Whatever has no name yet.
  flower({q,n=8}){const b=bench(),h=5+min(9,n*.45),c=floor(q()*6),k=5+floor(q()*4),lean=(q()-.5)*3;b.tube([0,0,0],[lean*.4,h*.55,0],1.15,.85,P.green);b.tube([lean*.4,h*.55,0],[lean,h,0],.85,.8,P.green);b.ball(-1.9,2.2,.6,1.2,P.green);b.ball(2.1,3.4,-.4,1.2,P.green);for(let i=0;i<k;i++){const a=i/k*2*PI;b.ball(lean+cos(a)*2.9,h+1.4+sin(a)*2.9,.3,1.5,SIX[c])}b.ball(lean,h+1.4,.8,1.7,P.lamp);return b.done(5,[lean,h+1,0])}
})
// The first of these that the words hold decides. A question nobody else claims is a pool.
const JOKES=[['twice',/\b(?:expectations?|expected|reality|ordered|what (?:i|we|you) (?:got|wanted)|what came|vs)\b/],['almost',/\b(?:the plan|plans?|went wrong|go wrong|both sides|how hard can it be|almost|to save time|deadline)\b/],['certain',/\b(?:trust me|exactly which|obviously|never wrong|experts?|100 ?%|totally sure|certain(?:ly)?|confident(?:ly)?)\b/]]
const WORDS=[['crayons',/\b(?:crayons?|draw(?:s|ing|n)?|paint(?:s|ing|ed)?|kids?|child(?:ren)?|play(?:s|ing)?)\b/],['string',/\b(?:guitars?|strings?|songs?|music|sing(?:s|ing)?|melod(?:y|ies)|chords?|notes?)\b/],['lamps',/\b(?:pass(?:es|ed)? it on|lanterns?|candles?|torch(?:es)?)\b/],['lighthouse',/\b(?:lights?|lighthouse|shin(?:e|es|ing)|glow(?:s|ing)?|sun|bright)\b/],['stones',/\b(?:heavy|weight|lift(?:s|ing)?|practi[cs]e(?:s|d)?|repetition|stones?|rocks?)\b/],['bell',/\b(?:warnings?|bells?|alarm|listen|wake up|hear)\b/],['ring',/\b(?:boundar(?:y|ies)|walls?|borders?|circle|together|inside)\b/],['friend',/\b(?:friends?|visit|neighbou?rs?|front door|walk(?:s|ed|ing)?|come over)\b/],['roots',/\b(?:trees?|roots?|forest|grow(?:s|n|ing)?|seeds?)\b/],['cloth',/\b(?:movies?|films?|screens?|projector|cloth|cinema)\b/],['earth',/\b(?:earths?|worlds?|planets?|home|moon|stars?)\b/]]
export function thingOf(text){
  const t=String(text??'').toLowerCase(),k=read(String(text??'')).kind;if(k==='joke')return JOKES.find(([,re])=>re.test(t))?.[0]??'smile';if(k==='list')return 'steps'
  if(!/\?\s*$/.test(t))for(const [n,re] of WORDS)if(re.test(t))return n
  if(/\?/.test(t))return 'pool'
  return /\b(?:laugh(?:s|ed|ing)?|haha+|lol|funny)\b/.test(t)?'smile':'flower'
}
export function grown(name,seed,{text='',answered=false}={}){const make=Object.hasOwn(THINGS,name)?THINGS[name]:THINGS.flower,n=(String(text).match(/\S+/g)??[]).length;return make({q:dice(seed),answered,n:name==='steps'?String(text).split(/\n|\s*\d+[.)]\s/).filter(v=>v.trim()).length:n})}
// The thing that the words of a joke name, taken at its word. Nothing, when they name none.
export const literal=text=>{const t=String(text??'').toLowerCase();return (JOKES.find(([,re])=>re.test(t))??WORDS.find(([n,re])=>re.test(t)&&n!=='ring'))?.[0]??null}
// The same thing standing on its head.
export const headlong=g=>{const top=g.h+1;return {...g,cells:g.cells.map(([x,y,z,id])=>[x,top-y,-z,id]).sort((a,b)=>a[1]-b[1]),heart:[g.heart[0],top-g.heart[1],-g.heart[2]]}}
export const NAMES=Object.freeze({crayons:'a tree of crayons',lighthouse:'a lighthouse whose light stands still',string:'a string you can walk on',earth:'an Earth with a door in it',cloth:'the cloth and the blue square',stones:'stones that learn to float',pool:'a pool without a floor',smile:'laughs going up',almost:'a bridge from both sides that does not meet',twice:'two swans, the one that was hoped for and the one that came',certain:'somebody certain, on the wrong side of the cut',roots:'a tree you can walk under',friend:'a friend’s house',bell:'a bell',ring:'a wall with a gate',lamps:'lanterns that pass it on',steps:'steps, one for each',flower:'a flower'})
