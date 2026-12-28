// The force a fighter really gathers, as something you can see: how strong the fire round a body is,
// how light falls in towards it, and which stones leave the ground. Pure numbers, no picture, no dice that forget:
// the same fight gives the same fire. Nothing here changes the fight.
const {hypot,min,max,exp,sqrt,sin,cos,PI,floor}=Math
export const G=9.81,STONES=9,MOTES=16,REACH=7 // metres a second squared, stones and motes round one body, metres from which light falls in
const step=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
/** A number between 0 and 1 that belongs to one fighter, one piece and one round of that piece. */
export const own=(i,k,n=0)=>{const x=sin(i*127.1+k*311.7+n*74.7)*43758.5453;return x-floor(x)}
/** How much somebody is really giving: gathering light most, a drawn beam as it fills, a live blow and fast flight less. */
export function effort({gather=false,draw=0,live=false,speed=0,share=1}){
 const work=max(gather?.9:0,draw>0?.6+.4*min(1,draw):0,live?.5:0,.45*step(80,190,speed))
 return work*(.55+.45*step(0,.5,share))
}
/** The fire follows the effort through two soft steps, so it can neither start nor stop inside one picture. */
export function follow(q,want,dt){
 const d=max(0,min(.1,dt)),up=want>q.p,k=1-exp(-d/(up?.11:.32)),lead=q.lead+(want-q.lead)*k
 return {lead,p:q.p+(lead-q.p)*(1-exp(-d/(up?.13:.38)))}
}
export const rest=()=>({lead:0,p:0})
/** Light falling in. It obeys one pull, k/r², so it starts slow and arrives fast. age 0 to 1 is its way from REACH to the body. */
export function fall(age){ // free fall from rest: r = cos²(a), time = (a + sin a cos a)·2/π. Solved for a by halving, twenty times is exact enough to draw.
 const t=max(0,min(1,age));let lo=0,hi=PI/2;for(let n=0;n<20;n++){const a=(lo+hi)/2;(a+sin(a)*cos(a))*2/PI<t?lo=a:hi=a}
 return Math.pow(cos((lo+hi)/2),2)
}
/** Where one mote is, measured from the body. It comes in on its own slightly bent way. */
export function mote(i,k,time,p){
 const beat=.75+.5*own(i,k),turn=time/beat+own(i,k,1),n=floor(turn),age=turn-n,r=.55+(REACH-.55)*fall(age),a=own(i,k,n+2)*2*PI+(1-r/REACH)*1.1,up=own(i,k,n+3)*1.7-.6,flat=sqrt(max(0,1-up*up/2.6))
 return {at:[cos(a)*flat*r,up*r*.62,sin(a)*flat*r],r,light:p*step(0,.18,age)*step(1,.93,age)}
}
/** One stone. pull is how hard the body lifts, in units of weight. Below one it stays where it lies. */
export const lift=(p,r)=>2.3*p/(1+Math.pow((r/4),2))
export function stone(i,k){const a=own(i,k,11)*2*PI,r=1.3+3.1*sqrt(own(i,k,12));return {a,r,size:.07+.15*Math.pow(own(i,k,13),2),top:.7+2*own(i,k,14),h:0,v:0,seen:0,spin:0}}
export function carry(q,p,dt,ground=true){
 const d=max(0,min(.05,dt)),pull=ground?lift(p,q.r):0,near=max(0,1-q.h/q.top)
 let v=q.v+(pull>1?G*(pull*near-1)-q.v*2.2:-G)*d,h=q.h+v*d
 if(h<=0){h=0;v=v<-1.2?-v*.24:0}
 return {...q,h,v,seen:max(0,min(1,q.seen+(h>.02?4:-1.6)*d)),spin:q.spin+(h>0?(.8+own(q.a,3)*2.2)*d:0),a:q.a+(h>.05?.32*p*d:0)}
}
