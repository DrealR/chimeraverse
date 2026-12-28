// Mei · read a posed resident, then dress them before people/body ships that
// batch. Tools cast a shadow. The mantle is a single close-range surface.
// All dimensions below are metres in the person's moving frame.
import {PARTS,WIDE} from '../people/pose.mjs'
import {weave} from './silk.mjs'
import {makeMantle} from './mantle.mjs'
const {min,max,hypot,sin,cos}=Math
const len=WIDE*4,tint=PARTS*8+8
const slots=[6,7,8,9,12,13,14,15,22] // also drawn in the far mesh
const plus=(a,v,k=1)=>[a[0]+v[0]*k,a[1]+v[1]*k,a[2]+v[2]*k]
const minus=(a,b)=>plus(a,b,-1)
const times=(a,k)=>a.map(x=>x*k)
const unit=a=>times(a,1/(hypot(...a)||1))
const mix=(a,b,t)=>plus(a,minus(b,a),t)
const hue=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2))
const brass=[.92,.51,.115],ink=[.024,.039,.062],silver=[.65,.73,.79]
const dress={
 // coat, trousers, hair, sash, tool. Shapes and colours belong to these machines.
 monkey:[[.61,.108,.044],ink,[.215,.058,.016],brass,[.26,.035,.012]],
 robin:[[.025,.244,.094],[.056,.09,.052],[.192,.082,.034],[.73,.20,.052],[.31,.119,.028]],
 achilles:[[.68,.34,.074],[.13,.046,.026],[.412,.19,.042],[.42,.022,.024],brass],
 beowulf:[[.048,.187,.208],[.062,.031,.023],[.53,.25,.061],[.49,.42,.32],silver],
 nemo:[[.014,.069,.164],[.018,.038,.059],[.18,.203,.215],brass,[.064,.31,.38]],
 creature:[[.16,.196,.092],[.064,.049,.038],ink,[.59,.47,.24],[.143,.092,.061]],
 scheherazade:[[.193,.036,.322],[.055,.032,.147],ink,[.13,.56,.47],brass],
 count:[[.048,.016,.060],[.026,.012,.038],[.44,.434,.394],[.41,.023,.071],silver],
}
const read=(row,part,end=0)=>Array.from(row.subarray(part*8+end*4,part*8+end*4+3))
const rod=(row,i,a,b,r,t=r)=>row.set([a[0],a[1],a[2],r,b[0],b[1],b[2],t],i*8)
const pigment=(row,i,c)=>row.set(c,tint+4*i)
function spare(show,source,first,second,last){
 if(show.n>=show.rows.length/len)return null
 const row=show.rows.subarray(show.n*len,(show.n+1)*len)
 row.set(source)
 row.fill(0,0,PARTS*8)
 // Cut the empty coat down to micrometres. Otherwise the walking shader
 // tries to wrap a second skirt around what it thinks are moving legs.
 row[PARTS*8+3]=.00001
 const anchor=read(source,0)
 rod(row,1,anchor,anchor,0)
 pigment(row,1,first);pigment(row,2,second);pigment(row,6,last)
 show.n++;show.many[2]++
 return row
}
function frame(side,forward){
 return (p,x,y,z=0)=>[p[0]+side[0]*x+forward[0]*z,p[1]+y,p[2]+side[2]*x+forward[2]*z]
}
export function makeAttire({phone=false,calm=false}={}){
 const k=phone?5:9,cloth=makeMantle(k),fabric=weave(k)
 let last=null,then=-1,place=-1,sheet=null
 function reset(){sheet=null;last=null;then=-1;place=-1;cloth.reset()}
 function wear(show,list,s,inkwell,base,eye){
   if(show.dead||!show.on||show.n!==list.length||s.sky==null){reset();return}
   let seen=false
   for(let i=0;i<list.length;i++){
     const entry=list[i],f=s.fighters[entry.i],h=f.hero
     if(!h)continue
     const id=h.id,[coat,legs,hair,scarf,tool]=dress[id]
     const row=show.rows.subarray(i*len,(i+1)*len)
     for(const [j,c] of [[1,coat],[2,legs],[3,hair],[4,scarf],[5,hair],[6,tool]])pigment(row,j,c)
     const side=read(row,PARTS),ahead=[-side[2],0,side[0]],P=frame(side,ahead)
     const head=read(row,3,1),hand=read(row,10,1),off=read(row,11,1),mid=mix(read(row,6),read(row,7),.5)
     const at=(x,y,z=0)=>P(head,x,y,z),sh=(x,y,z=0)=>P(mid,x,y,z)
     const d=hypot(...minus(entry.at,eye))
     const accent=hue(h.tint),hot=f.state==='up'&&s.tick<f.until
     const pulse=calm?0:sin(4*s.time+f.i)
     // Remove the random hat. Recognise them at a distance by their outline.
     rod(row,5,head,head,0)
     const idle=hot?1:.48
     if(d>(phone?96:158))continue
     const tones={
       monkey:[brass,[.65,.102,.025],silver],robin:[tool,[.052,.25,.052],scarf],
       beowulf:[[.35,.217,.104],silver,brass],achilles:[scarf,brass,silver],
       creature:[[.34,.234,.116],coat,scarf],count:[scarf,ink,silver],
       nemo:[ink,brass,tool],scheherazade:[scarf,brass,[.43,.18,.58]]
     }[id]
     const extra=spare(show,row,...tones)
     if(!extra)continue
     let n=0
     const part=(a,b,r,t=r)=>{if(n>=slots.length)throw RangeError('No more seams');rod(extra,slots[n++],a,b,r,t)}
     const line=(a,b,w=.026,c=accent,k=idle)=>inkwell.line(a,b,w,c,k)
     const gem=(p,r=.064)=>inkwell.bead(p,r,accent,hot?1.4:.55)
     if(id==='monkey'){
       // Bent gold circlet and twin pennants, ember red travelling cloak.
       for(const k of [-1,1]){
         part(at(0,.16,.46),at(k*.46,.145,.074),.068)
         part(at(k*.46,.145,.074),at(k*.27,.16,-.364),.064)
       }
       for(const k of [-1,1]){
         const top=at(k*.55,.96,-.41),end=at(k*.76,1.06+.065*pulse,-1.27)
         part(at(k*.235,.24,-.17),top,.089,.059)
         part(top,end,.07,.021);line(top,end,.029)
       }
       part(at(-.25,.164,-.36),at(.25,.164,-.36),.065)
       // Point to where the blow actually landed. A runner cannot steer
       // the staff by changing course while it is coming back.
       const elapsed=(s.tick-f.since)/max(1,f.until-f.since)
       const extend=hot?min(1,max(0,(1-elapsed)/.62)):0
       const rest=P(hand,.53,2.28,.63)
       const goal=extend&&f.contact?plus(minus(f.contact,base),[0,1.8,0]):rest
       const tip=mix(rest,goal,extend),axis=unit(minus(tip,hand))
       const butt=plus(hand,axis,-1.57),r=.085
       rod(row,22,butt,tip,r)
       for(const [pt,k] of [[tip,-1],[butt,1]]){
         line(pt,plus(pt,axis,k*.36),.126,[1,.56,.08],.94)
         line(plus(pt,axis,k*.46),plus(pt,axis,k*.51),.097)
       }
       if(hot)line(hand,tip,.056,accent,.65)
       if(f.state==='up'&&d<(phone?42:80)){
         const dt=s.time-then
         if(last!==f||dt>.24||dt<0||place!==f.planet)cloth.reset()
         const rel=p=>minus(p,mid),back=times(ahead,-1)
         const pole={a:rel(butt),b:rel(tip),r}
         const core={a:rel(read(row,0)),b:[0,0,0],r:.48}
         const q={back,gravity:s.planets[f.planet].medium.fallG,time:s.time,velocity:f.v,core,pole,
           line:[rel(sh(-.66,.028,-.55)),rel(sh(.66,.028,-.55))]}
         sheet=fabric.fold(cloth.draw(q,last===f&&dt>=0&&dt<=.24?dt:0),mid)
         then=s.time;last=f;place=f.planet;seen=true
       }
     }else if(id==='robin'){
       // Bow, a long split hood and the flight of one quill.
       const b=(x,y,z)=>P(hand,x,y,z)
       for(const k of [-1,1]){
         const p=b(.04,.73*k,-.19),end=b(.12,1.45*k,-.72)
         part(hand,p,.079,.071);part(p,end,.069,.032)
         line(end,b(0,0,-.73),.022,[.8,.71,.42],.55)
       }
       part(at(-.41,.24,0),at(.41,.24,0),.128)
       part(at(0,.29,.02),at(.07,.60,-.67),.38,.079)
       part(at(-.34,.15,-.05),sh(-.36,.03,-.45),.153)
       part(at(.34,.15,-.05),sh(.36,.03,-.45),.153)
       part(at(-.29,.32,-.23),at(-.71,.92,-.54),.092,.016)
     }else if(id==='achilles'){
       const top=at(0,.92,.05)
       part(at(0,.48,.44),top,.079,.17)
       part(top,at(0,.82,-.56),.17,.22)
       part(at(0,.82,-.56),at(0,.42,-.98),.22,.137)
       part(at(0,.42,-.98),at(0,-.43,-1.24),.14,.025)
       part(at(-.4,.2,.07),at(.4,.2,.07),.105)
       for(const k of [-1,1])part(at(k*.40,.19,.12),at(k*.39,-.23,.17),.104,.068)
       part(P(hand,-.1,-1.88,-.37),P(hand,.21,2.27,.39),.06)
       part(P(hand,.21,2.27,.39),P(hand,.26,2.87,.51),.162,.01)
       if(hot)for(const a of [14,15])gem(P(read(row,a,1),0,0,-.16),.14)
     }else if(id==='beowulf'){
       // Wide round linden shield and a boss with an interrupted sun.
       const p=P(off,-.36,.08,.35)
       for(const k of [-1,1]){
         part(sh(.32*k,.12,0),sh(.83*k,.03,-.08),.28,.18)
         part(sh(.69*k,.05,-.16),sh(.49*k,-.58,-.34),.148,.062)
       }
       for(let j=0;j<4;j++){
         const a=j*Math.PI/4,pt=k=>P(p,.735*k*cos(a),.735*k*sin(a))
         part(pt(-1),pt(1),.336)
       }
       part(P(p,0,0,.24),P(p,0,0,.51),.35,.169)
       inkwell.curve(t=>P(p,.864*cos(t*6.28),.864*sin(t*6.28),.22),18,.041,accent,idle)
     }else if(id==='scheherazade'){
       // Two leaves opened in the palm. Crescent comb above a long braid.
       const join=P(off,-.12,.08,.38)
       for(const k of [-1,1]){
         part(join,P(join,k*.32,.178,.04),.115,.17)
         part(P(join,k*.32,.178,.04),P(join,k*.62,.32,.04),.17,.094)
       }
       let last=at(-.38,.81,.07)
       for(let j=1;j<=4;j++){
         const angle=(j-2)*1.06,p=at(.43*sin(angle),.78-.40*cos(angle),.07)
         part(last,p,j===1?.017:.079,j===4?.017:.079);last=p
       }
       part(at(-.28,.11,-.16),sh(-.81,-1.21,-.64),.22,.061)
       gem(at(0,.79,.11),.092)
     }else if(id==='nemo'){
       // The double keel of a high cap, a diving cylinder and a brass wheel.
       part(at(-.43,.31,0),at(.43,.31,0),.169)
       part(at(-.34,.415,-.1),at(.34,.415,-.1),.169)
       for(const k of [-1,1])part(sh(.32*k,.03,-.55),sh(.32*k,-1.04,-.62),.193)
       part(at(-.38,.19,.32),at(.38,.19,.32),.054)
       part(P(hand,0,-1.64,0),P(hand,0,.96,0),.072)
       const cen=P(hand,0,1.51,0)
       for(let j=0;j<2;j++)part(P(cen,-.61*j,-.61*(1-j)),P(cen,.61*j,.61*(1-j)),.051)
       part(P(cen,0,0,-.15),P(cen,0,0,.15),.16)
       inkwell.curve(t=>P(cen,.52*cos(t*6.28),.52*sin(t*6.28),0),18,.047,[1,.69,.22],.74)
     }else if(id==='creature'){
       // Worn carrying frame and woven mitts. No film prosthetics.
       for(const k of [-1,1]){
         part(sh(k*.65,-1.42,-.68),sh(k*.65,.82,-.64),.081)
         part(sh(k*.62,.38,-.65),sh(k*.4,-.53,.43),.124,.076)
       }
       for(const k of [-1,1])part(sh(k*.34,.12,-.03),sh(k*.89,-.05,-.12),.34,.24)
       for(const p of [hand,off])part(p,P(p,0,-.18,.12),.216,.19)
       part(sh(-.66,.71,-.66),sh(.66,.71,-.66),.067)
     }else if(id==='count'){
       // A winter traveller. White locks, split swallowtails, silver cane.
       for(const k of [-1,1]){
         part(sh(.12*k,.02,.39),sh(.67*k,.65,-.32),.104,.069)
         part(sh(.67*k,.65,-.32),sh(.18*k,.14,-.63),.069,.175)
       }
       for(const k of [-1,1]){
         part(sh(.35*k,.0,-.47),sh(.49*k,-1.19,-.57),.24,.28)
         part(sh(.49*k,-1.19,-.57),sh(.88*k,-2.22,-.87),.28,.052)
       }
       part(hand,P(hand,.31,-2,.19),.057,.025);gem(hand,.108)
     }
   }
   if(!seen&&last)reset()
   for(const a of s.arrows){
     const pos=plus(minus(s.planets[a.planet].top,base),a.at)
     if(hypot(...minus(pos,eye))>320)continue
     const t=unit(a.v)
     inkwell.line(pos,plus(pos,t,-2.7),.078,[.38,.95,.22],.91)
     inkwell.bead(pos,.119,[1,.83,.22],1.17)
   }
 }
 return {wear,reset,cloth,get sheet(){return sheet}}
}
