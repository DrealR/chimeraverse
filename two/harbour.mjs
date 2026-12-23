// Breakwater: a harbour city made of the same blocks as every other city of the game.
//
// Rule: the plan of the first Breakwater. A block of houses every thirty blocks, each with its own width and height, some of
//       them still being built (growth.mjs), and the broad roof of the Rain Court in the middle. Every wall, floor and pier is a block
//       of the law, so what is hit here breaks as it does anywhere else.
// Mass: the houses are shells with floors in them. A window is lit or dark. Nothing in here has a picture of its own.
import {CELL,X,Y,Z,paints as P} from '../fight/city.mjs'
import {makeGrid} from '../fight/law.mjs'
import {dice} from '../fight/build.mjs'
import {HOUSES,TOP,STOREY,houseAt,roll} from './growth.mjs'
export {HOUSES}
const {floor,max,min,abs,hypot,round}=Math
export const SHORE=54 // the quay begins at this row. Before it is water.
export const light=Object.freeze([22,24,12]) // the lamp at the end of the mole
const centres={x:[14,43,72,101,130],z:[72,102,131]}
// Six ways a house is dressed: wall, band, frame, what a dark window is, what a lit one is.
const dress=[
  {wall:P.stone,band:P.slab,trim:P.bronze,dark:P.slot,lit:P.glassWarm},
  {wall:P.sand,band:P.stone,trim:P.patina,dark:P.glassDeep,lit:P.paperLit},
  {wall:P.cedarRed,band:P.cedarDark,trim:P.bronze,dark:P.slot,lit:P.paperLit},
  {wall:P.glassDeep,band:P.steel,trim:P.steel,dark:P.glassEdge,lit:P.glassWarm},
  {wall:P.slab,band:P.stone,trim:P.bell,dark:P.glassDeep,lit:P.glassWarm},
  {wall:P.stone,band:P.sand,trim:P.patina,dark:P.slot,lit:P.glassRose}
]
export const FIRST=14939040 // the piece of work this city stands at when nobody says another
export function harbour({seed=751,step=FIRST}={}){
  const g=makeGrid(X,Y,Z,CELL),put=g.set,r=dice(seed)
  const box=(x0,x1,y0,y1,z0,z1,p)=>{for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)put(x,y,z,typeof p==='function'?p(x,y,z):p)}
  // The quay: one floor of stone and planks, with a lip of stone along the water.
  box(0,X-1,0,0,SHORE,Z-1,(x,y,z)=>z<SHORE+2?P.stone:x%30<2||(z-SHORE)%30<2?P.slab:P.pier)
  // A house: walls one block thick, a floor every fifth block, a set-back near the top and a crown. While it is being built
  // its last storey is a bare frame, and a crane stands on it.
  function house(cx,cz,{w,d,h,full,done,theme,top,n}){
    const c=dress[theme];let x0=cx-floor(w/2),x1=x0+w-1,z0=cz-floor(d/2),z1=z0+d-1
    const back=full>34?floor(full*.62):full>22?floor(full*.72):999
    for(let y=1;y<=h;y++){
      if(y===back){x0+=2;x1-=2;z0+=2;z1-=2}
      const floor_=y%5===0||y===h||y===back,bare=!done&&y>h-STOREY
      for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
        const ex=x===x0||x===x1,ez=z===z0||z===z1;if(!ex&&!ez){if(floor_)put(x,y,z,y===h?c.band:P.slab);continue}
        const corner=ex&&ez,u=ex?z:x,lit=roll(n*977+floor(y/5)*131+floor(u/2)*17+(ex?1:0))%100
        if(bare){if(corner||u%4===0||floor_)put(x,y,z,floor_&&!corner?P.pier:P.steel);continue}
        put(x,y,z,corner?c.trim:floor_?c.band:y%5===1||u%3===0?c.wall:lit<38?c.lit:c.dark)
      }
    }
    if(!done){ // the crane: a mast on the corner, an arm across the roof, and the next load
      const mx=x0+2,mz=z0+2,y=h+9,far=min(X-2,x1+3);for(let i=1;i<=11;i++)put(mx,h+i,mz,i===11?P.beacon:P.steel);for(let x=max(1,mx-3);x<=far;x++)put(x,y,mz,P.steel);for(let i=1;i<=3;i++)put(far-1,y-i,mz,P.slot);box(far-2,far,y-5,y-4,mz-1,mz+1,P.cedarRed);return}
    // The crown, one of three.
    const k=top;if(k===0){for(let i=1;i<=3&&x1-x0>i*2+1;i++)box(x0+i,x1-i,h+i,h+i,z0+i,z1-i,(x,y,z)=>x===x0+i||x===x1-i||z===z0+i||z===z1-i||i===3?c.trim:0)}
    else if(k===1){const m=round((x0+x1)/2),q=round((z0+z1)/2);for(let i=1;i<=min(8,Y-h-2);i++)put(m,h+i,q,i===min(8,Y-h-2)?P.beacon:P.steel)}
    else for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)if((x===x0||x===x1||z===z0||z===z1)&&(x+z)%2===0)put(x,h+1,z,c.trim)
  }
  let plot=0;centres.x.forEach((cx,i)=>centres.z.forEach((cz,j)=>{
    const a=i-2,b=j-1;if(a===0&&b===0)return court(cx,cz)
    house(cx,cz,houseAt(plot++,step,{seed,limit:abs(a)+abs(b)===1?a?40:32:TOP}))
  }))
  // The Rain Court: the broad roof everybody meets on. A pool, four lit gates and a low wall.
  function court(cx,cz){
    const h=26,q=11;for(let y=1;y<=h;y++)for(let z=cz-q;z<=cz+q;z++)for(let x=cx-q;x<=cx+q;x++){
      const ex=abs(x-cx)===q,ez=abs(z-cz)===q,top=y===h
      if(top)put(x,y,z,hypot(x-cx,z-cz)<5?P.glassDeep:hypot(x-cx,z-cz)<6.2?P.bronze:(x+z)%7===0?P.sand:P.stone)
      else if(ex||ez){const u=ex?z-cz:x-cx;put(x,y,z,abs(u)<3&&y<9?0:ex&&ez?P.bronze:y%6===0?P.sand:u%4===0?P.stone:roll(y*31+u*7+(ex?3:0))%100<52&&y%6>2?P.paperLit:P.sand)}
      else if(y%6===0)put(x,y,z,P.slab)
    }
    for(const [sx,sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){box(cx+sx*q,cx+sx*q,h+1,h+5,cz+sz*q,cz+sz*q,P.bronze);put(cx+sx*q,h+6,cz+sz*q,P.lantern)}
  }
  // The breakwater itself: a curved wall of stone across the bay, open in the middle for the boats.
  for(let x=8;x<X-6;x++){if(abs(x-78)<9)continue;const u=(x-76)/68,z=round(10+14*u*u);box(x,x,0,2,z,z+3,(a,y)=>y===2&&a%5===0?P.sand:P.stone);if(x%12===0){put(x,3,z,P.bronze);put(x,4,z,P.lantern)}}
  // Its light: white stone, a gallery, and a lamp you can see from the last street.
  {const [lx,ly,lz]=light;for(let y=0;y<=ly+3;y++)for(let z=lz-5;z<=lz+5;z++)for(let x=lx-5;x<=lx+5;x++){const d=hypot(x-lx,z-lz),R=y<3?5:y<ly-2?3.4-y*.03:y<ly?4.2:y<ly+2?2.3:max(0,3-(y-ly-1));if(d>R)continue
    put(x,y,z,y>=ly&&y<ly+2?(d<1?P.beacon:P.paperLit):y>=ly+2?P.patina:y===ly-2||y===ly-1?P.bronze:floor(y/4)%2?P.cedarRed:P.sand)}}
  // Piers, sheds, cranes and boats.
  for(const [n,x] of [[0,30],[1,58],[2,96],[3,122]]){
    const long=17+n%2*5,z0=SHORE-long;for(let z=z0;z<SHORE;z++)for(let q=-2;q<=2;q++)put(x+q,1,z,P.pier);for(let z=z0;z<SHORE;z+=5)for(const q of [-2,2])put(x+q,0,z,P.cedarDark)
    for(let z=z0+1;z<SHORE;z+=8)for(const q of [-2,2]){put(x+q,2,z,P.cedarDark);put(x+q,3,z,P.lantern)}
    boat(x+(n%2?7:-7),SHORE-9-n*2,n);if(n!==1)boat(x+(n%2?-7:7),SHORE-15,n+4)
  }
  function boat(x,z,n){ // it lies along the pier: a hull, a deck, a cabin with a light in it, a mast
    const L=7;for(let k=-L;k<=L;k++){const w=abs(k)>5?0:abs(k)>3?1:2;for(let q=-w;q<=w;q++){put(x+q,0,z+k,P.cedarDark);if(abs(q)===w)put(x+q,1,z+k,n%2?P.cedarRed:P.patina);else put(x+q,1,z+k,P.pier)}}
    for(let k=1;k<=4;k++)for(let q=-1;q<=1;q++){put(x+q,2,z+k,k===1||k===4||q?n%3?P.paperLit:P.glassWarm:0);put(x+q,3,z+k,P.cedarDark)}
    for(let y=2;y<=11;y++)put(x,y,z-2,P.bronze);put(x,12,z-2,P.lantern);for(let q=-2;q<=2;q++)put(x+q,8,z-2,P.bronze)
  }
  for(const x of [44,84,112]){ // a crane on four legs, its arm out over the water
    const z=SHORE+4;for(const a of [0,5])for(const b of [0,5])box(x+a,x+a,1,17,z+b,z+b,P.steel);box(x,x+5,18,18,z,z+5,P.steel);box(x+2,x+3,19,21,z+2,z+4,P.screen)
    for(let k=-17;k<=9;k++){put(x+2,19,z+k,P.steel);put(x+3,19,z+k,P.steel)}for(let y=20;y<=25;y++)put(x+2,y,z,P.steel);put(x+2,26,z,P.beacon);for(let y=12;y<19;y++)put(x+2,y,z-15,P.slot);box(x+1,x+3,9,11,z-16,z-14,P.cedarRed)
  }
  for(let n=0;n<9;n++){const x=4+n*16,z=SHORE+3+floor(r()*2);if([44,84,112].some(c=>x+7>c-2&&x<c+8))continue;const h=3+n%2;for(let y=1;y<=h+2;y++)for(let a=0;a<8;a++)for(let b=0;b<8;b++){const roof=y>h,in_=roof?a>=y-h&&a<8-(y-h):true;if(!in_)continue;const edge=a===0||a===7||b===0||b===7;if(roof)put(x+a,y,z+b,P.patina);else if(edge)put(x+a,y,z+b,b===0&&a>2&&a<5&&y<3?P.paperLit:n%3?P.cedarRed:P.cedarDark)}}
  // What nothing holds up is not there.
  const {cells}=g,held=new Uint8Array(cells.length),line=new Int32Array(cells.length),W=X*Z;let n=0
  for(let i=0;i<W;i++)if(cells[i]){held[i]=1;line[n++]=i}
  for(let k=0;k<n;k++){const i=line[k],x=i%X,z=(i/X|0)%Z,y=i/W|0,go=j=>{if(cells[j]&&!held[j]){held[j]=1;line[n++]=j}};if(x)go(i-1);if(x<X-1)go(i+1);if(z)go(i-X);if(z<Z-1)go(i+X);if(y)go(i-W);if(y<Y-1)go(i+W)}
  for(let i=0;i<cells.length;i++)if(!held[i])cells[i]=0
  return g
}
// Where the crews stand when a chapter opens: two loose rows over the water, facing each other across the piers' end.
export function starts(n){
  if(!Number.isSafeInteger(n)||n<2||n>40)throw new RangeError('Two to forty bodies.')
  return Array.from({length:n},(_,i)=>{const side=i%2?1:-1,k=i>>1,row=k%2,col=k>>2,left=(k>>1)%2?1:-1;return [side*(26+row*9+(col>2?22:0)),64+row*11+k%3*7,-64+left*(5+(col%3)*13)]})
}
