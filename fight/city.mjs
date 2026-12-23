// One city, four quarters, one for each world: glass, cedar and paper, bronze
// and stone, steel. A block's low three bits say what it is made of. The rest
// say how it is painted.
import {makeGrid} from './law.mjs'
import {dice,hash} from './build.mjs'
export const CELL=2,X=144,Y=80,Z=144
export const tint=(mat,paint)=>mat|paint<<3
const {floor,abs,max,min,hypot,sin,cos,PI,round}=Math
const [glass,cedar,paper,bronze,steel,stone]=[1,2,3,4,5,6]
// [colour, light it gives]. The view reads this table, so rules and picture agree.
export const paints={
  glassDeep:tint(glass,0),glassEdge:tint(glass,1),glassWarm:tint(glass,2),glassRose:tint(glass,3),
  cedarDark:tint(cedar,0),cedarRed:tint(cedar,1),paperDim:tint(paper,0),paperLit:tint(paper,1),lantern:tint(paper,2),
  bronze:tint(bronze,0),patina:tint(bronze,1),bell:tint(bronze,2),stone:tint(stone,0),sand:tint(stone,1),slot:tint(stone,2),pier:tint(stone,3),
  steel:tint(steel,0),slab:tint(steel,1),screen:tint(steel,2),beacon:tint(steel,3),strip:tint(steel,4)
}
// What the cast is painted with. A wall's number sits in a cell and is read back six bits wide, and the far town
// shares those numbers, so all of them end before GRID. A body is loose cubes and never a cell: its paints begin at
// GRID, and no wall can take one. PAINTS is how many the picture's table holds. The low three bits still speak on a
// figure: 2 is light, 3 or 4 is dark.
export const GRID=64,PAINTS=128
export const coats=Object.freeze({
  wizard:Object.freeze({main:88,trim:90,light:91,deep:92}),
  ra:Object.freeze({main:96,trim:97,light:98,deep:99}),
  chai:Object.freeze({main:104,trim:105,light:106,deep:107}),
  mei:Object.freeze({main:108,trim:109,light:110,deep:111}),
  aster:Object.freeze({main:112,trim:113,light:114,pale:115,dark:116,deep:117}),
  oro:Object.freeze({main:120,trim:121,light:122,dark:123,deep:124,pale:125}),
  eyes:Object.freeze({plate:126}) // the soot everybody's eyes sit on
})
// The four paints each fighter of a duel is dressed in, and the colours of the chips that fly off them.
export const wears=Object.freeze([['aster','pale'],['oro','dark']].map(([who,last])=>Object.freeze(['main','trim','light',last].map(part=>coats[who][part]))))
const P=paints
export function city(seed=1,kind='four'){
  const g=makeGrid(X,Y,Z,CELL),r=dice(seed)
  const box=(x0,x1,y0,y1,z0,z1,p)=>{for(let y=max(0,y0);y<=min(Y-3,y1);y++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const v=p(x,y,z);if(v)g.set(x,y,z,v)}}
  if(kind==='sky')return g // nothing at all: the place between worlds
  if(kind==='wall'){box(62,81,0,40,69,74,(x,y,z)=>x===62||x===81||z===69||z===74||y%8===0?(y<2?P.stone:P.glassDeep):0);return g}
  const pier=(cx,cz,w)=>box(cx-w-1,cx+w+1,0,1,cz-w-1,cz+w+1,(x,y,z)=>y===0||max(abs(x-cx),abs(z-cz))<=w?P.pier:0)
  // A tower is a shell with floors, so it can be cut, and what is above the cut comes down.
  const tower=(cx,cz,w,h,skin,floors=5,twist=0,shrink=0)=>{
    pier(cx,cz,w)
    // Where the tower steps in, one full floor carries the narrower part.
    const wide=y=>max(1.4,w*(1-shrink*floor(max(2,y)/h*4)/4))
    for(let y=2;y<h;y++){
      const k=y/h,q=wide(y-1),ledge=wide(y)<q||y>2&&wide(y-1)<wide(y-2),a=twist*k,c=cos(a),s=sin(a)
      for(let dz=-w-1;dz<=w+1;dz++)for(let dx=-w-1;dx<=w+1;dx++){
        const u=abs(dx*c+dz*s),v=abs(dz*c-dx*s),d=max(u,v);if(d>q+.4)continue
        const wall=d>q-.62;if(!wall&&!ledge&&(y-2)%floors&&y!==h-1)continue
        const id=skin(dx*c+dz*s,y,dz*c-dx*s,wall,q,k);if(id)g.set(cx+dx,y,cz+dz,id)
      }
    }
  }
  const lots=[];for(let j=0;j<11;j++)for(let i=0;i<11;i++)lots.push([12+i*12,12+j*12])
  for(const [lx,lz] of lots){
    const cx=lx+round((r()-.5)*3),cz=lz+round((r()-.5)*3),dx=cx-X/2,dz=cz-Z/2,away=hypot(dx,dz),n=r(),m=r(),t=r()
    if(away<21||away>66||n<.13)continue // open water in the middle, room for two people and a camera
    const tall=(.5+.5*n)*(away<44?1:.62),seedling=floor(r()*1e6),lit=(a,b,p)=>hash(floor(a),floor(b),seedling)<p
    if(dx>=0&&dz<0){ // glass
      const w=2+floor(m*3),h=floor(18+48*tall),band=6+floor(t*5)
      tower(cx,cz,w,h,(u,y,v,wall,q)=>!wall?P.glassDeep:abs(abs(u)-abs(v))<.6&&abs(u)>q-.8?P.glassEdge:lit((u+v)*.7,y/2,.2)?P.glassWarm:y%band===0&&t>.5?P.glassRose:P.glassDeep,5,(t-.5)*1.5,.45*m)
    }else if(dx<0&&dz<0){ // cedar and paper
      const w=3+floor(m*2),tiers=2+floor(tall*4.2),step=7;pier(cx,cz,w)
      for(let k=0;k<tiers;k++){
        const q=max(2,w-floor(k*.55)),y0=2+k*step
        box(cx-q,cx+q,y0,y0+step-2,cz-q,cz+q,(x,y,z)=>{const u=abs(x-cx),v=abs(z-cz),d=max(u,v);if(d<q)return y===y0?P.cedarDark:0;return min(u,v)===q||(x+z)%3===0?P.cedarDark:lit(x+z,y0,.62)?P.paperLit:P.paperDim})
        box(cx-q-2,cx+q+2,y0+step-1,y0+step-1,cz-q-2,cz+q+2,()=>P.cedarRed)
        for(const s of [-1,1])for(const e of [-1,1]){g.set(cx+s*(q+2),y0+step,cz+e*(q+2),P.cedarRed);g.set(cx+s*(q+2),y0+step-2,cz+e*(q+2),P.lantern)}
      }
      const top=2+tiers*step;box(cx-1,cx+1,top,top+1,cz-1,cz+1,()=>P.cedarRed);box(cx,cx,top+2,top+6,cz,cz,()=>P.cedarDark);g.set(cx,top+7,cz,P.lantern)
    }else if(dx<0){ // bronze and stone
      const w=3+floor(m*2),h=floor(12+32*tall);tower(cx,cz,w,h,(u,y,v,wall)=>!wall?P.sand:y%6===5?P.bronze:lit(u+v,y/3,.13)&&y%6>1&&y%6<4?P.slot:lit(u*.4,y*.2,.5)?P.sand:P.stone,6,0,.28)
      const q=max(2,round(w*.75));for(let y=0;y<=q+1;y++)for(let z=-q;z<=q;z++)for(let x=-q;x<=q;x++){const d=hypot(x,y,z);if(d<=q+.35&&d>q-1)g.set(cx+x,h+y,cz+z,t>.5?P.patina:P.bronze)}
      box(cx,cx,h+q,h+q+3,cz,cz,()=>P.bell)
    }else{ // steel
      const w=2+floor(m*3),h=floor(20+44*tall),face=t>.62
      tower(cx,cz,w,h,(u,y,v,wall,q)=>!wall?P.slab:face&&y>h*.45&&y<h*.8&&v<0&&abs(u)<q-.7?P.screen:abs(u)>q-.6&&abs(v)>q-.6?P.steel:y%5===2&&lit(u+v,y,.72)?P.strip:P.slab,5,0,.2)
      box(cx-1,cx+1,h,h+7,cz-1,cz+1,(x,y,z)=>(x-cx)*(z-cz)||y%3===0&&(x!==cx||z!==cz)?P.steel:x===cx&&z===cz?P.steel:0);g.set(cx,h+8,cz,P.beacon)
    }
  }
  // Low stone steps ring the open water in the middle.
  for(let z=0;z<Z;z++)for(let x=0;x<X;x++){const d=hypot(x-X/2+.5,z-Z/2+.5);if(d>13.2&&d<15&&!g.get(x,0,z)&&floor(Math.atan2(z-Z/2,x-X/2)/PI*12+24)%3)g.set(x,0,z,P.pier)}
  return g
}
