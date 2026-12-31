// Rail-born machines. Main shapes are fitted to the underlying skeleton.
// A kit can change the shell, detach named parts or supply a different pilot.
// Nothing here selects a hit, a trajectory or an outcome.
import {extension} from '../blades/ignition.mjs'
import {drawFigure} from '../books/figures.mjs'
import {aim,link,at,frame,shift,tilt} from './rush-frames.mjs'
import {styles,clamp,tide,PI,TAU} from './rush-motion.mjs'
const {sin,cos,max,min,abs,sqrt}=Math
const coal=0x10192a,black=0x080f1c,cold=0x43516b,tin=0x91a3b9,steel=0xc2cbd0,white=0xf7f4e9,
      copper=0xa65a37,brass=0xe7a240,teal=0x57fff6,flare=0xffdc93
export const suits=[
 {shell:0xf43824,shade:0x6a1421,mask:0xf9eee0,rim:0xffaf46,lit:0xff4526,eye:0xffedb2},
 {shell:0x0787b4,shade:0x123d65,mask:0xd7edf0,rim:0xd7965a,lit:0x24ebff,eye:0x94fffa},
 {shell:0x8035be,shade:0x2e1d61,mask:0xf0eaff,rim:0xd887ff,lit:0xc368ff,eye:0xffcfff},
 {shell:0xffaa2c,shade:0x713c1e,mask:0xfff1c8,rim:0xffdb85,lit:0xffc224,eye:0xffe791}
]
export function costume(a,pack){
 if(a.suit)return a.suit
 if(!pack)return suits[a.kind]
 return suits[a.team?1:0]
}
function shoulder(r,a,w,back=0){return at(frame(r.chest.x,r.chest.y,r.chest.z,r.angle),w*.425*r.scale,.075*r.scale,back*r.scale)}
function face(h,r,a,time,p,d,kit,put){
 const {bar,stamp}=h,s=r.scale,style=a.kind
 const round=kit.smooth,eyes=p.eye,core=p.lit
 const contact=clamp((a.lastTaken+.232-time)/.23),power=kit.heat||0
 const spin=kit.headYaw??(a.yaw+(a.lookYaw??0)),tiltDown=kit.headPitch??((a.lookPitch??0)+.054-.034*r.run-.27*contact+.186*a.brace+.018*sin(time*4.31+a.id))
 const crown=kit.head||tilt(frame(r.top.x,r.top.y,r.top.z,spin),tiltDown,0,r.lean*.106)
 const seek=kit.flight||0
 if(!seek)bar(r.neck,r.top,.216*s,cold)
 const g=crown,low=kit.smooth?.875:1,hard=kit.heavy?1.14:1
 const P=(k,m,c,w,l,z,x=0,y=0,off=0,b=g)=>put(k,m,c,b,w*hard,l,z,x,y,off)
 const bone=style===0?p.shell:style===1?p.shade:style===3?p.mask:p.mask
 P(round?'pearl':'cap','enamel',round?p.mask:bone,.46,.56,.502,0,-.016,.015)
 P('shield','chrome',cold,.386,.356,.372,0,-.151,.096)
 P('cap','flex',black,.476,.252,.445,0,-.007,.069)
 const visor=shift(g,0,-.008*s,.191*s)
 P('lens','chrome',coal,.467,.189,.213,0,0,.002,visor)
 // A split cap tilts like eyebrows. The aperture contracts as charge builds.
 const squint=.099-.046*power+.024*contact
 P('lens','beacon',core,.441,squint,.135,0,0,.05,visor)
 P('lens','beacon',eyes,.418,squint*.355,.123,0,-.001,.062,visor)
 if(round){
    P('seal','enamel',p.shell,.056,.071,.563,0,.144,.014)
    P('pearl','beacon',white,.05,.05,.038,0,0,.129,visor)
 }else{
    P('shield','enamel',style===0?p.mask:bone,.279,.214,.136,0,-.178,.203)
    P('seal','chrome',coal,.061,.141,.072,0,-.156,.26)
    P('seal','beacon',core,.022,.083,.018,0,-.14,.295)
 }
 for(const w of [-1,1]){
    const brow=tilt(shift(g,w*.111*s,(.081-.018*power)*s,.211*s),.054,.124*w,w*(.17+power*.12))
    P('petal','enamel',round?p.mask:bone,.282,.086,.169,0,0,0,brow)
    const jaw=tilt(shift(g,w*.177*s,-.116*s,.122*s),.07,w*.05,-.31*w)
    P('petal',round?'enamel':'chrome',round?p.mask:tin,.086,.245,.191,0,0,0,jaw)
    const hub=tilt(shift(g,.228*w*s,0,-.013*s),0,0,-PI*.5*w)
    P('axle','chrome',cold,.196,.076,.196,0,0,0,hub)
    P('seal','beacon',core,.096,.029,.096,0,.047,0,hub)
    if(style===0&&!round){
       const f=tilt(shift(g,w*.16*s,.27*s,-.114*s),-.69,w*-.26,-.368*w)
       P('thorn','enamel',p.shell,.108,.419,.193,0,0,0,f)
       P('seal','chrome',p.rim,.059,.197,.069,0,-.064,.069,f)
    }else if(style===1&&!round){
       const crest=tilt(shift(g,w*.168*s,.154*s,-.122*s),-.831,0,.134*w)
       P('shield','enamel',p.shell,.121,.41,.189,0,0,0,crest)
    }else if(style===2&&!round){
       const vanes=tilt(shift(g,w*.244*s,-.024*s,-.161*s),-1.737,0,-.548*w)
       P('thorn','enamel',p.shell,.121,.564,.151,0,0,0,vanes)
    }else if(style===3&&!round){
       const e=tilt(shift(g,w*.172*s,.236*s,-.021*s),-.21,0,w*-.46)
       P('thorn','chrome',p.rim,.149,.446,.164,0,0,0,e)
    }
 }
 if(style===1&&!round)P('petal','enamel',p.mask,.126,.191,.45,0,.209,.011)
 if(style===3&&!round)P('thorn','chrome',brass,.087,.413,.092,0,.341,.059)
 if(seek){
   for(const w of [-1,1]){
      const f=tilt(shift(g,w*.394*s,-.044*s,-.034*s),sin(time*8)*.11,.21*w,w*1.35)
      P('shield','enamel',p.shell,.123,.434,.231,0,0,0,f)
      P('flange','beacon',p.eye,.04,.289,.12,.031,0,.055,f)
   }
 }
}
// Stamped armour for the far ranks. Every part shares one of the
// existing two instance batches. Shoulder width, crown, wrist and flight
// packs keep a pilot's silhouette when the hero model leaves the shot.
function simple(h,a,p,kit){
 const r=a.rig,s=r.scale,put=h.stamp,bar=h.bar,mid=kit.mid
 const b=link(r.belt,r.chest,r.angle)
 const wide=a.kind===3?1.133:a.kind===2?.92:1
 const thorax=b.d*.485
 put('fast','fast',coal,b,.418*s,b.d,.389*s)
 put('fast','fast',p.shade,b,.63*s,.297*s,.445*s,0,-b.d*.404)
 put('fast','fast',p.shell,b,.943*s*wide,.596*s,.585*s,0,thorax)
 const head=tilt(frame(r.top.x,r.top.y,r.top.z,a.yaw+(a.lookYaw??0)),a.lookPitch??0,0,0)
 put('fast','fast',coal,head,.464*s,.474*s,.471*s,0,-.027*s)
 put('fast','fast',p.shell,head,.493*s,.272*s,.567*s,0,.151*s,-.014*s)
 put('fast','beacon',p.eye,head,.403*s,.076*s,.105*s,0,.008*s,.215*s)
 if(mid){
    bar(r.chest,r.neck,.263*s,cold,'fast')
    put('fast','fast',p.mask,head,.281*s,.188*s,.22*s,0,-.146*s,.139*s)
    put('fast','fast',tin,b,.502*s,.108*s,.435*s,0,-.07*s)
    put('fast','fast',coal,b,.37*s,.517*s,.205*s,0,thorax,-.273*s)
    put('fast','beacon',p.lit,b,.091*s,.289*s,.061*s,0,thorax,-.37*s)
    const crown=a.kind===2||a.kind===3
    for(const w of [-1,1]){
       const plate=tilt(shift(b,.237*s*w,thorax,.182*s),-.108,0,-w*.264)
       put('fast','fast',p.shade,plate,.426*s*wide,.456*s,.274*s)
       put('fast','beacon',p.eye,plate,.255*s,.047*s,.08*s,0,.106*s,.125*s)
       const flare=tilt(shift(b,.248*s*w,thorax,-.263*s),.285,0,-w*(crown?.424:.183))
       put('fast','fast',cold,flare,.24*s,(crown?.747:.495)*s,.258*s)
       put('fast','fast',p.shell,flare,.254*s,.358*s,.225*s,0,.06*s,-.061*s)
       if(crown)put('fast','fast',p.rim,head,.076*s,.265*s,.14*s,w*.211*s,.205*s,-.077*s)
    }
 }
 for(const leg of r.feet){
    const k=link(leg.hip,leg.knee,a.yaw),j=link(leg.knee,leg.ankle,a.yaw)
    put('fast','fast',p.shade,k,.345*s,k.d,.356*s)
    put('fast','fast',p.shell,j,.315*s,j.d,.36*s)
    if(mid){
       put('fast','fast',cold,k,.289*s,k.d*.569,.186*s,0,.117*s,-.12*s)
       put('fast','fast',coal,j,.321*s,.227*s,.392*s,0,-.423*j.d)
       put('fast','fast',p.mask,j,.16*s,.332*s,.154*s,0,-j.d*.126,.127*s)
    }
    const t=frame(leg.ankle.x,leg.ankle.y,leg.ankle.z,leg.soleYaw??a.footYaw)
    put('fast','fast',coal,t,.35*s,.275*s,.59*s,0,-.083*s,.124*s)
 }
 for(let i=0;i<r.arms.length;i++){
    const k=r.arms[i],main=i<2
    bar(k.base,k.joint,(main?.246:.131)*s,coal,'fast')
    if(a.broken?.[i])continue
    bar(k.joint,k.hand,(main?.261:.107)*s,p.shell,'fast')
    // From afar every blade still sits in a hand and an outer arm still hangs from the chest.
    if(r.beams[i]&&a.kind!==1)bar(k.hand,r.beams[i].base,(main?.17:.115)*s,coal,'fast')
    if(!main)bar(r.chest,k.base,.111*s,cold,'fast')
    if(main){
       const mount=frame(k.base.x,k.base.y,k.base.z,r.angle)
       put('fast','fast',p.shell,mount,.536*s*wide,.463*s,.558*s)
       if(mid){
          put('fast','fast',p.rim,mount,.48*s*wide,.111*s,.498*s,0,.127*s)
          const g=link(k.joint,k.hand,a.yaw)
          put('fast','fast',p.shade,g,.336*s,.59*g.d,.344*s,0,-.059*s)
          put('fast','fast',coal,g,.239*s,.23*s,.263*s,0,.5*g.d)
       }
    }
 }
 if(a.kind===1)bar(r.beams[0].base,r.beams[1].base,.144*s,coal,'fast')
}
export function drawPilot(h,a,time,kit={}){
 if(a.legend){drawFigure(h,a,time,kit);return} // a person, not one of our machines
 const r=a.rig,s=r.scale,p=kit.suit||costume(a,kit.pack)
 const {stamp,bar}=h,kind=a.kind
 if(kit.lod>1){simple(h,a,p,kit);return}
 const detail=!kit.lod
 const slim=kit.smooth?.82:kind===2?.899:1,fat=kit.heavy?1.194:1
 const armour=kit.panel?name=>kit.panel(name):()=>true
 const put=(shape,m,c,g,w,l,d,x=0,y=0,z=0)=>stamp(shape,m,c,g,s*w,s*l,s*d,s*x,s*y,s*z)
 const line=(a,b,d,c,f='chrome')=>bar(a,b,d*s,c,f)
 const loc=(g,x,y,z)=>at(g,x*s,y*s,z*s)
 const move=(g,x,y,z)=>shift(g,x*s,y*s,z*s)
 const axis=link(r.belt,r.chest,r.angle),bend=axis.d/s
 const front=frame(r.chest.x,r.chest.y,r.chest.z,r.angle),hip=a.glide?.shell?.belt??frame(r.belt.x,r.belt.y,r.belt.z,a.yaw)
 const spine=shift(axis,0,-axis.d/2,0)
 const chest=a.glide?.shell?.core??tilt(move(spine,0,bend,0),-.13+r.pitch*.18,0,-r.lean*.103)
 const prone=clamp((time-a.out)*2)
 const recoil=clamp((a.lastTaken+.216-time)/.216),charge=kit.heat||0
 // A visible central load path continues beneath every removable jacket.
 put('petal','flex',coal,spine,.394*slim,bend,.328,0,bend*.49,0)
 put('pin','chrome',tin,spine,.136,bend,.15,0,bend*.52,-.131)
 put('flange','flex',black,hip,.597*slim,.262,.383,0,.04,0)
 put('shield','enamel',p.shade,hip,.58*slim,.341,.399,0,.037,.056)
 put('flange','chrome',cold,hip,.721*slim,.105,.431,0,.189,0)
 put('seal','chrome',p.rim,hip,.227,.118,.153,0,.191,.189)
 put('seal','beacon',p.eye,hip,.104,.028,.021,0,.19,.272)
 const lo=kit.smooth?3:4
 for(let j=0;j<lo;j++){
   const f=j/lo,sz=(.462-.054*sin(f*PI)+.161*f*f)*slim
   put('shield','chrome',j%2?cold:tin,spine,sz,.165,.328+f*.073,0,(.243+.47*f)*bend,.027)
   if(detail)put('flange','flex',coal,spine,sz*.94,.041,.37,0,(.296+.47*f)*bend,.017)
 }
 put('shield','chrome',cold,chest,.816*slim,.567,.482,0,-.084,0)
 put('cap','flex',coal,chest,.97*slim,.38,.5,0,.06,-.02)
 for(const w of [-1,1]){
    line(loc(spine,.22*w*slim,.227*bend,-.114),loc(spine,w*.334,.8*bend,-.137),.07,tin)
    if(detail){
       line(loc(spine,w*.19,.194*bend,.1),loc(spine,w*.31,.87*bend,.111),.049,copper)
       line(loc(spine,w*.206,.246*bend,-.152),loc(spine,w*.152,.943*bend,-.258),.044,black,'flex')
    }
    const tiltAngle=.156+.185*recoil+.147*charge
    const pec=tilt(move(chest,w*.222*slim,-.042,.136),-.113,w*-.066,-w*tiltAngle)
    if(armour(w>0?'breastR':'breastL')){
       put('shield','enamel',kit.smooth?p.mask:p.shell,pec,.526*slim*fat,.573*fat,.392*fat)
       put('petal','chrome',p.shade,pec,.441*slim,.145,.279,0,-.178,.051)
       put('flange','beacon',p.lit,pec,.306*slim,.025,.096,0,.082,.166)
       if(detail){
          put('seal','chrome',p.rim,pec,.319*slim,.031,.046,0,.177,.197)
          put('seal','enamel',p.mask,pec,.161*slim,.046,.036,.091*w,.146,.211)
       }
    }else{
       for(let j=-1;j<=1;j++)line(loc(pec,j*.072,-.156,.12),loc(pec,-j*.061,.142,.122),.048,j?cold:p.lit,j?'chrome':'beacon')
    }
    const scap=tilt(move(chest,w*.239,.014,-.178),.34,0,-w*.216)
    put('petal','enamel',p.shade,scap,.376*slim,.569,.223)
    put('seal','beacon',p.lit,scap,.082,.239,.027,w*.068,.017,-.101)
    const collar=tilt(move(chest,w*.241,.189,-.036),.17,0,w*.385)
    put('flange','chrome',steel,collar,.356,.094,.366)
 }
 const cell=tilt(move(chest,0,-.028,.284),PI*.5,0,0)
 put('axle','chrome',black,cell,.244,.158,.244)
 put('axle','chrome',p.rim,cell,.205,.059,.205,0,.089,0)
 put('axle','beacon',p.eye,cell,.119,.036,.119,0,.117,0)
 const pack=tilt(move(chest,0,.035,-.314),-PI*.5,0,0)
 put('flange','chrome',coal,pack,.373,.201,.553)
 for(let j=-1;j<=1;j++)put('seal','beacon',p.lit,pack,.231,.02,.048,0,.105,j*.108)
 const throat=link(r.chest,r.neck,r.angle)
 put('axle','chrome',coal,throat,.271,throat.d/s+.157,.256)
 put('flange','chrome',tin,throat,.343,.091,.351,0,.095,0)
 face(h,r,a,time,p,detail,kit,put)
 // Vented shins, knee bearings and the flat sole all follow foot support.
 for(let j=0;j<2;j++){
    const w=j===0?1:-1,l=r.feet[j],angle=a.footYaw??a.yaw
    const femur=tilt(link(l.hip,l.knee,angle),0,PI,0),calf=tilt(link(l.knee,l.ankle,angle),0,PI,0)
    const thigh=armour(j?'thighL':'thighR'),shin=armour(j?'shinL':'shinR'),sl=slim*fat
    const ball=frame(l.hip.x,l.hip.y,l.hip.z,angle)
    put('pearl','chrome',cold,ball,.293,.327,.293)
    put('axle','flex',black,femur,.239,.997,.216)
    put('petal','chrome',cold,femur,.312*sl,.83,.32*sl,0,-.022,-.041)
    if(thigh){
       put('petal','enamel',kind===2||kit.smooth?p.mask:p.shell,femur,.368*sl,.791,.405*sl,.028*w,-.034,.026)
       put('petal','chrome',p.shade,femur,.129,.586,.249,w*.139*sl,-.043,-.027)
       if(detail){
          put('flange','chrome',tin,femur,.302*sl,.04,.346*sl,0,.191,.027)
          put('seal','beacon',p.lit,femur,.033,.361,.056,w*.089,-.066,.192*sl)
       }
    }
    const knee=tilt(frame(l.knee.x,l.knee.y,l.knee.z,angle),0,0,PI*.5*w)
    put('axle','chrome',coal,knee,.319,.325*sl,.319)
    put('axle','chrome',steel,knee,.203,.352*sl,.203)
    put('seal','chrome',p.shade,knee,.116,.372*sl,.116)
    const patella=link(l.ankle,l.knee,angle,1)
    put('shield','enamel',kit.smooth?p.mask:kind===3?p.shell:p.mask,patella,.281*sl,.365,.182,0,0,.149*sl)
    put('axle','chrome',tin,calf,.157,.989,.167)
    const piston=link(loc(femur,w*.112,.28,-.181),loc(calf,w*.091,.291,-.128),angle)
    put('axle','chrome',cold,piston,.074,piston.d/s,.082)
    put('pin','chrome',steel,piston,.091,.259,.091,0,.142,0)
    if(shin){
       put('petal','enamel',kit.smooth?p.mask:kind===2?p.shell:p.shade,calf,.324*sl,.838,.381*sl,0,.02,-.017)
       put('petal','enamel',p.shell,calf,.209*sl,.777,.185*sl,.035*w,.016,.112*sl)
       put('seal','beacon',p.eye,calf,.071,.269,.089,.047*w,-.07,.197*sl)
       if(detail)put('flange','chrome',cold,calf,.268*sl,.086,.277*sl,0,.31,0)
    }else{
       for(let n=0;n<3;n++)line(loc(calf,.088*(n-1),-.428,.08),loc(calf,.094*(1-n),.436,.082),.045,n?p.rim:p.lit,n?'chrome':'beacon')
    }
    const heel=frame(l.ankle.x,l.ankle.y,l.ankle.z,l.soleYaw??angle)
    const pitch=clamp((l.ankle.y-l.toe.y)/s-.103,0,.39)*2
    const shoe=tilt(heel,pitch,0,0)
    put('axle','chrome',coal,heel,.229,.229,.229)
    put('cap','flex',black,shoe,.321,.127,.747,0,-.169,.143)
    put('cap','enamel',p.shade,shoe,.329,.214,.585,0,-.091,.147)
    put('shield','enamel',kit.smooth?p.mask:p.shell,shoe,.28,.261,.251,0,-.008,.081)
    put('flange','enamel',kit.smooth?p.mask:p.shell,shoe,.301,.13,.269,0,-.113,.349)
    put('seal','beacon',p.lit,shoe,.221,.049,.189,0,-.095,-.163)
    if(detail){
       put('seal','chrome',tin,shoe,.057,.039,.604,.147*w,-.152,.155)
       put('axle','chrome',cold,tilt(move(shoe,w*.127,-.161,-.055),0,0,PI/2),.146,.074,.146)
    }
    if((kind===1||kind===2)&&!kit.smooth){
       const skirt=tilt(move(hip,w*.34,.015,-.097),.193,0,-w*(.29+.14*r.run))
       put('shield','enamel',kind===1?p.shell:p.mask,skirt,.218,kind===1?.721:.504,.327,0,-.091,0)
       put('flange','chrome',p.rim,skirt,.223,.074,.323,0,-.186,0)
    }
 }
 // Socketed arms. Halo's outer eight have their own actuators and a
 // separate rail. Even a parked extra hand remains mechanically connected.
 if(r.arms.length>2){
    for(const w of [-1,1]){
       const rack=tilt(move(chest,w*.381,-.021,-.344),.08,0,-.13*w)
       put('flange','chrome',p.shade,rack,.167,1.381,.247)
       put('seal','beacon',p.lit,rack,.049,1.244,.025,0,0,-.121)
       for(let j=0;j<4;j++)put('flange','chrome',brass,rack,.207,.062,.306,0,.442-j*.338,0)
    }
    put('axle','chrome',brass,pack,.54,.211,.54)
    put('axle','chrome',black,pack,.422,.227,.422)
    put('axle','beacon',p.eye,pack,.183,.247,.183)
    for(let b=0;b<10;b++){
       const g=tilt(pack,0,TAU*b/10+time*.91,0)
       put('flange','beacon',p.lit,g,.034,.019,.092,0,.125,.167)
    }
 }
 for(let i=0;i<r.arms.length;i++){
    const u=r.arms[i],w=i%2?-1:1,bay=i>1
    const {base,joint,hand}=u
    if(a.broken?.[i]){bar(base,joint,.154*s,coal);continue}
    const up=link(base,joint,r.angle),lo=link(joint,hand,r.angle),pit=frame(base.x,base.y,base.z,r.angle)
    const forearm=armour(i?'armL':'armR'),palm=armour(i?'handL':'handR')
    const q=bay?.66:slim*fat,lit=r.beams[i]?.live,cover=armour(i?'shoulderL':'shoulderR')
    const axle=tilt(pit,0,0,w*PI*.5)
    const linkColour=kit.smooth?p.mask:p.shell
    if(bay){
       line(loc(chest,w*.304,0,-.27),base,.111,cold)
       put('axle','chrome',p.rim,axle,.235,.288,.23)
       put('pearl','chrome',coal,pit,.248,.232,.254)
       put('pin','chrome',black,up,.157,u.upper/s,.145)
       put('petal','enamel',p.shade,up,.197,u.upper/s*.683,.195,0,-.05,0)
       put('pin','chrome',tin,up,.043,u.upper/s*.793,.041,w*.099,0,.007)
       if(detail)put('seal','beacon',p.lit,up,.047,u.upper/s*.43,.029,0,-.109,.096)
    }else{
       line(shoulder(r,a,w),base,.212*slim,cold)
       put('pearl','chrome',black,pit,.408*q,.423*q,.398*q)
       if(cover){
         const shoulder=tilt(shift(pit,w*.041*s,.042*s,0),-.079-r.run*.13,.124*w,-w*(.307+.124*charge))
         if(kind===1&&!kit.smooth){
            for(const [width,deep,color,material] of [[.583,.41,p.shell,'enamel'],[.482,.438,p.mask,'enamel'],[.367,.46,p.shade,'chrome'],[.271,.474,p.rim,'chrome'],[.169,.488,p.eye,'beacon']]){
               put('axle',material,color,axle,width,deep,width)
            }
         }else{
            const asymmetric=kind===0&&i===0&&!kit.smooth
            put('cap','enamel',asymmetric?p.mask:linkColour,shoulder,.486*q,.458*q,.557*q)
            put('flange','chrome',kind===3?brass:cold,shoulder,.483*q,.064,.523*q,0,-.068,0)
            put('seal','beacon',p.lit,shoulder,.234*q,.037,.056,0,.027,.263*q)
            if(detail){
               for(let j=0;j<3;j++)put('seal','chrome',i?tin:coal,shoulder,.039,.117,.039,w*(.109+j*.045)*q,.094,.218*q-j*.021)
            }
            if(kind===2&&!kit.smooth)put('thorn','enamel',p.shell,shoulder,.226,.361,.318,w*.083,.142,-.078)
            if(kind===3&&!kit.smooth)put('flange','chrome',brass,shoulder,.529,.115,.568,0,.062,-.002)
         }
       }
       put('axle','flex',black,up,.234*q,u.upper/s,.228*q)
       put('petal','chrome',cold,up,.259*q,.458,.341*q,0,.034,-.032)
       put('shield','enamel',kit.smooth?p.mask:p.shade,up,.288*q,.412,.302*q,.022*w,.054,.026)
       if(detail){
         put('flange','chrome',steel,up,.264*q,.054,.299*q,0,.153,0)
         put('pin','chrome',copper,up,.054,.423,.059,w*.12*q,.014,-.093)
       }
    }
    const elbow=tilt(frame(joint.x,joint.y,joint.z,r.angle),0,0,PI*.5*w)
    put('axle','flex',black,elbow,.283*q,.274*q,.283*q)
    put('axle','chrome',tin,elbow,.187*q,.295*q,.187*q)
    if(detail)put('axle','beacon',lit?p.eye:p.lit,elbow,.083*q,.311*q,.083*q)
    if(!forearm)continue
    put('pin','chrome',tin,lo,.16*q,u.lower/s,.169*q)
    const long=u.lower/s
    put('petal','enamel',bay?p.mask:linkColour,lo,.326*q,long*.806,.336*q,.012*w,-.023,0)
    put('flange','chrome',cold,lo,.279*q,long*.092,.291*q,0,-.226*long,0)
    put('seal','beacon',p.lit,lo,.073*q,long*.435,.051*q,w*.083*q,-.025,.138*q)
    if(detail){
       put('petal','chrome',kind===3?p.rim:tin,lo,.074*q,long*.614,.161*q,w*.146*q,-.029,-.041*q)
       put('flange','chrome',coal,lo,.232*q,.095,.229*q,0,.282*long,0)
       put('flange','chrome',p.rim,lo,.211*q,.044,.227*q,0,.341*long,0)
    }
    if(!palm)continue
    const b=kit.empty?null:kind===1?r.beams[0]:r.beams[i]
    const fist=b?aim(hand,{x:hand.x+b.tip.x-b.base.x,y:hand.y+b.tip.y-b.base.y,z:hand.z+b.tip.z-b.base.z},r.angle,0):link(joint,hand,r.angle,1)
    const grip=bay?.832:slim
    if(b&&kind!==1){
       put('pin','chrome',black,fist,.115,.593,.115,0,-.025,0)
       put('axle','chrome',tin,fist,.156,.11,.156,0,.182,0)
       if(extension(b))put('axle','beacon',p.lit,fist,.16,.032,.16,0,.209,0)
       put('axle','chrome',p.rim,fist,.132,.065,.132,0,-.243,0)
    }
    put('cap','flex',coal,fist,.241*grip,.239*grip,.226*grip,w*.014,0,-.022)
    put('flange','enamel',bay?p.shade:linkColour,fist,.166*grip,.203*grip,.088*grip,0,0,-.114*grip)
    if(detail&&!bay){
       for(let j=0;j<4;j++){
          const finger=tilt(move(fist,.024*w,(j-1.5)*.056,.051),-.06,w*.21,-.061*w)
          put('flange','chrome',j===3?tin:cold,finger,.157*grip,.047,.097*grip)
       }
       const thumb=tilt(move(fist,-w*.081,.071,.004),.379,0,.634*w)
       put('flange','chrome',steel,thumb,.076,.147,.095)
    }
 }
 if(kind===1&&!kit.empty){
    const [a,b]=r.beams
    const staff=aim(b.base,a.base,r.angle)
    put('pin','chrome',coal,staff,.132,staff.d/s,.132)
    put('axle','chrome',p.rim,staff,.171,.267,.171)
    for(const w of [-1,1]){
       put('flange','chrome',tin,staff,.194,.198,.194,0,w*.512,0)
       put('axle','beacon',p.eye,staff,.207,.04,.207,0,w*.565,0)
       put('flange','enamel',p.shell,staff,.182,.089,.182,0,w*.475,0)
    }
 }
 // Flexible cooling vanes trail the direction of travel, not the camera.
 if((kind===0||kind===2)&&!kit.smooth&&!kit.heavy&&detail){
    const len=kind===0?1.46:.907
    const cut=kind===0?1:2
    const vel=clamp(r.speed/10),iv=1/max(.1,r.speed)
    for(let k=0;k<cut;k++){
       let last=loc(chest,cut===1?-.153:k?.243:-.243,.127,-.209)
       for(let i=0;i<7;i++){
          const u=(i+1)/7,flutter=.089*sin(5.81*time-4.87*u+k*3.14+a.id),w=k?1:-1
          const lateral=(.073+.41*u)*w+flutter*u
          const g=loc(chest,lateral,.127-u*len*(.629-.569*vel)+.121*sin(4*u-time*4.4)*u,-.247-u*len*(.42-.214*vel))
          g.x-=a.vx*iv*vel*len*u*s;g.z-=a.vz*iv*vel*len*u*s
          const part=link(last,g,a.yaw)
          put('flange','enamel',i===5?p.rim:p.shell,part,(.222-.121*u)*(kind===2?.79:1),part.d/s+.027,.031)
          last=g
       }
    }
 }
}
export function blades(h,a,time,kit={}){
 const {stamp}=h,p=kit.suit||costume(a,kit.pack),r=a.rig
 if(kit.empty)return
 const tail=clamp(1-(time-a.out)/.289)
 const lit=kit.beamColor||p.lit
 for(let i=0;i<r.beams.length;i++){
    const e=r.beams[i]
    const out=tail*extension(e);if(!(out>.03))continue
    const span=aim(e.base,e.tip,r.angle,out*.5)
    const size=(i>1?.849:1)*(kit.lod>1?1.32:1)
    const width=size*(.069+(e.live?.023:.004))*r.scale
    stamp('prism','beacon',kit.lod>1?lit:0xfffcf5,span,width*.5,span.d*out*.97,width*.5)
    if(kit.lod>1||kit.filament)continue
    for(const k of [1.68,2.84,4.98])stamp('prism','corona',lit,span,width*k,span.d*out+.012,width*k)
 }
}
