// The sheet of light where two beams meet, as something that can be drawn. The law is ../bloom/bloom.mjs: which way it leaves, and how bright one metre of its rim is.
//
// Rule: it leaves the place they meet at the law's own angle and goes straight. Only when it is over does it fold shut, round whoever lost.
// Rule: each beam keeps to its own side of the sheet, as two jets of water do. So one face carries one fighter's light, and the other face the other's.
// Mass: the streaks that run outward in it, so that an eye can see which way it goes.
import {bloom,rim} from './bloom.mjs'
const {sin,cos,exp,max,min,acos,abs,hypot}=Math,clip=(v,a=0,b=1)=>max(a,min(b,v)),ease=v=>{const t=clip(v);return t*t*(3-2*t)}
const sub=(a,b)=>a.map((v,i)=>v-b[i]),len=a=>hypot(...a),unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[1,0,0]}
// Where the sheet is, s metres along it from the middle: how far along the first beam's way, and how far out from the line.
// wide: the beams' own half width, where it starts. fold: 0 while they push, 1 when it is shut. open: how far it reaches, m.
export function way({lean,wide=1,open=40,fold=0},s){
  const turn=acos(clip(lean,-1,1)),k=fold*2*turn/max(1,open),to=turn-k*s,skirt=wide*(1-exp(-s/wide))*(1-fold*clip(s/max(1,open)))
  return abs(k)<1e-6?[s*cos(turn),s*sin(turn)+skirt]:[(sin(turn)-sin(to))/k,max(0,(cos(to)-cos(turn))/k+skirt)]
}
// How bright it is there, 1 at the middle: the same light goes round a longer rim.
export const thin=(shape,s)=>{const w=shape.wide??1;return w/max(w,way(shape,s)[1])}
export const sheetGLSL=`
vec2 sheetWay(float lean,float wide,float open,float fold,float s){float t=acos(clamp(lean,-1.,1.)),k=fold*2.*t/max(1.,open),u=t-k*s,q=wide*(1.-exp(-s/wide))*(1.-fold*clamp(s/max(1.,open),0.,1.));
 return abs(k)<1e-6?vec2(s*cos(t),s*sin(t)+q):vec2((sin(t)-sin(u))/k,max(0.,(cos(u)-cos(t))/k+q));}`

// Hands that ran empty: their light is gone and what it had pushed is still there, so the sheet stands as the law's own shares say until it tears.
const empty=(q,which,body)=>{const who=(q.who??[]).filter(which).map(l=>({...l,x:body(l.id)})).filter(l=>l.x),lent=[...new Set(who.map(l=>l.side))].reduce((n,k)=>n+(q.share?.[k]??0),0);return lent>.02&&lent<.98?who.map(l=>({id:l.id,side:l.side,power:0,lent,points:[l.x]})):[]}
export const REACH=46,OPENS=.5   // m it opens to in a full clash; s until it stands
export const FOLD=.34,QUIET=.12  // s it takes to shut round whoever lost, and then the beat with nothing in it before the hit
export const HELD=FOLD+QUIET
// Rule: it opens no further than they stand apart, or two who are close would be fighting inside it.
// What a meeting looks like, from the record of the seam alone. after: s since it ended, as the eye counts them.
// body(id): where that fighter is now. null: nothing to show.
export function flower(q,{after=q.gone,body=()=>null}={}){
  if(!q.gone){
    const base=min(...q.lines.map(l=>l.side),...(q.who??[]).map(l=>l.side)),mine=l=>l.side===base,other=l=>l.side!==base,side=which=>{const l=q.lines.filter(which);return l.length?l:empty(q,which,body)},one=side(mine),two=side(other);if(!q.lines.length||!one.length||!two.length)return null
    const sum=l=>l.reduce((n,x)=>n+x.power,0),mean=l=>[0,1,2].map(k=>l.reduce((n,x)=>n+x.points[0][k],0)/l.length),all=sum(q.lines),b=two[0].lent!==undefined?all*two[0].lent:one[0].lent!==undefined?all*(1-one[0].lent):sum(two),a=all-b,from=sub(q.at,mean(one)),to=sub(mean(two),q.at)
    const f=bloom(a,b,unit(sub(unit(from),unit(to).map(v=>-v)))),k=clip(f.power/2.8e7,.12,1.5),gap=len(from)+len(to),young=ease((q.age??9)/OPENS)
    return {law:f,at:q.at,axis:f.way,lean:clip(f.lean,-.96,.96),open:min(8+REACH*Math.sqrt(k),6+.62*gap)*young+.5,fold:0,light:(.35+.65*k)*young,one:one[0].id,two:two[0].id,loser:f.lean>=0?two[0].id:one[0].id}
  }
  const o=q.over,lost=o?.shares?.filter(x=>x.side===o.side).sort((x,y)=>y.energy-x.energy)[0],won=o?.shares?.find(x=>x.side!==o.side) // shares: what ran back down each side's own beams
  if(!o||!['burst','reached'].includes(o.how)||after>FOLD)return null
  if(!lost){ // it tore and nobody was under it: it opens on, flat, and thins until it is gone
    const [a,b]=[0,1].map(k=>o.shares?.find(x=>x.side===k)),t=clip(after/FOLD);if(!a||!b)return null
    return {law:null,at:o.at,axis:unit(sub(unit(b.push),unit(a.push))),lean:0,open:REACH*(1+.8*ease(t)),fold:0,light:Math.pow((1-t),2),one:a.id,two:b.id,loser:-1}
  }
  const there=body(lost.id)??o.at.map((v,i)=>v+unit(lost.push)[i]*12),d=sub(there,o.at),far=max(1,len(d)),t=ease(after/FOLD)
  return {law:null,at:o.at,axis:unit(d),lean:.12+.55*t,open:max(6,(far+7)*(1.05+.35*(1-t))),fold:t,light:.9+.5*t,one:won?.id??lost.id,two:lost.id,loser:lost.id}
}
// How much darker the world goes while light gathers, pushes, and in the beat before the hit, 0 to 1. The eye follows light best against less of it.
export const DARK=.26
export const dusk=(fighters,met,quiet=false)=>quiet?DARK*1.35:max(0,...fighters.map(f=>f.draw?.8*DARK*clip(f.draw.age/.35):0),...met.map(q=>q.gone?0:DARK*clip((q.age??1)/.6)))
export {rim}
