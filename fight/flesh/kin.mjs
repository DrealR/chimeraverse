// The family, as bodies: Chai, Mei, Ra, Reemy, Deji and the Wizard. They hang on the same sixteen joints as the first two (pose.mjs)
// and the last two are cut by the same muscles (sculpt.mjs). This file only says how each one differs: bones, build, hair, clothes, light.
// Rule: bone lengths, how wide a body is, and which thread carries which lock. Mass: every lock, bead, petal and hem.
// The three sisters and Reemy have a chosen look, and a finished doll of it: that doll is their body here. Deji and the Wizard have no chosen picture yet: theirs is a reading.
const {sin,cos,PI,min,max,abs,sqrt,hypot,floor}=Math,smooth=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
export const NAMES=Object.freeze(['chai','mei','ra','reemy','deji','wizard']),DOLLS=Object.freeze(['chai','mei','ra','reemy']) // those four were made before this fight, and are worn here as they are
// Bones, in metres as drawn. The words are pose.mjs's own. `lean`: how far the elbow and then the wrist stand out from the bone above, so a narrow shoulder still clears the hips.
export const FRAMES=Object.freeze({
  // The sisters and Reemy are measured from their own dolls. `root`: how high the hips are, since their legs are short and their heads are big.
  ...Object.fromEntries(['chai','mei','ra'].map(k=>[k,{root:-.8528,waist:.174,neck:.812,span:.4437,high:.3756,arm:.6074,fore:.531,hips:.2378,drop:.1131,thigh:.6289,shin:.5619,back:[0,.261,-.29]}])),
  reemy:{root:-.8051,waist:.174,neck:.812,span:.4437,high:.3756,arm:.6399,fore:.5595,hips:.2378,drop:.1131,thigh:.6541,shin:.5844,back:[0,.261,-.29]},
  deji:{waist:.22,neck:1.13,lean:[.050,.035],span:.800,high:.84,arm:.73,fore:.71,hips:.31,drop:.18,thigh:.93,shin:.94,back:[0,.71,-.40]},
  wizard:{waist:.24,neck:1.15,lean:[.06,.05],span:.600,high:.86,arm:.75,fore:.73,hips:.27,drop:.18,thigh:1.00,shin:1.02,back:[0,.74,-.33]}
})
export const SOLES=Object.freeze(Object.fromEntries(DOLLS.map(k=>[k,.293]))) // from the ankle down to the ground, in their own big boots
// How each one waits in the air and how each one flies. Where a joint is not named it is the lean fighter's.
const wait={twist:.5,chest:[.05,0,0],armA:[-.38,0,-.42],foldA:1.05,handA:[-.1,0,0],armB:[.22,0,.52],foldB:.80,handB:[.25,0,0],legA:[-.62,0,-.10],bendA:1.10,footA:[.55,0,0],legB:[.20,0,.13],bendB:.34,footB:[.80,0,0]}
const dart={twist:.1,chest:[-.12,0,0],armA:[.72,0,-.40],foldA:.22,armB:[.80,0,.40],foldB:.18,handB:[1.2,0,0],legA:[.10,0,-.05],bendA:.16,footA:[1.05,0,0],legB:[-.22,0,.07],bendB:.62,footB:[1.05,0,0]}
export const WAYS=Object.freeze({
  chai:{hover:{...wait,twist:.18,chest:[.07,0,0],armA:[-.55,0,-.50],foldA:1.25,armB:[-.45,0,.50],foldB:1.20,legA:[-.30,0,-.26],bendA:.55,footA:[.02,0,0],legB:[-.05,0,.26],bendB:.38,footB:[.02,0,0]},fly:{...dart,armA:[-1.9,0,-.30],foldA:.9,legA:[.12,0,-.10],bendA:.30}}, // she plants herself, on nothing at all
  mei:{hover:{...wait,twist:.62,chest:[-.04,0,.06],armA:[-.75,0,-.85],foldA:.45,handA:[-.35,0,0],armB:[-.10,0,1.05],foldB:.40,handB:[-.30,0,0],legA:[-.80,0,-.05],bendA:1.35,footA:[.85,0,0],legB:[.10,0,.04],bendB:.12,footB:[1.0,0,0]},fly:{...dart,armA:[.35,0,-1.10],foldA:.15,armB:[.35,0,1.10],foldB:.15,bendB:.30}}, // one toe down, both arms open, as if the air were a floor
  ra:{hover:{...wait,twist:.30,chest:[-.02,0,0],armA:[-1.15,0,-.30],foldA:1.30,handA:[-.5,0,0],armB:[-.25,0,.62],foldB:1.00,legA:[-.45,0,-.16],bendA:.85,footA:[.5,0,0],legB:[.12,0,.18],bendB:.55,footB:[.7,0,0]},fly:{...dart,armA:[-2.7,0,-.18],foldA:.12,armB:[.80,0,.35]}}, // one hand up, holding the lamp
  reemy:{hover:{...wait,twist:.30,chest:[.03,0,0],armA:[-.50,0,-.95],foldA:.80,armB:[-.10,0,1.02],foldB:.72,legA:[-.24,0,-.13],bendA:.46,legB:[.12,0,.15],bendB:.30},fly:{...dart,twist:.18,armA:[.42,0,-1.02],foldA:.20,armB:[.46,0,.98],foldB:.18,legB:[-.10,0,.09],bendB:.30}},
  deji:{hover:{...wait,twist:-.22,chest:[.12,0,0],armA:[-.62,0,-.62],foldA:1.35,armB:[-.20,0,.70],foldB:1.10,legA:[-.38,0,-.30],bendA:.80,footA:[.1,0,0],legB:[.02,0,.30],bendB:.60,footB:[.1,0,0]},fly:{...dart,twist:.35,armA:[-2.35,0,-.25],foldA:.45}}, // low and wide, both fists up: he goes through things
  wizard:{hover:{...wait,twist:0,chest:[-.03,0,0],armA:[-.35,0,-.58],foldA:.95,handA:[-.6,0,0],armB:[-.05,0,.50],foldB:.75,legA:[-.05,0,-.05],bendA:.12,footA:[1.0,0,0],legB:[.03,0,.05],bendB:.10,footB:[1.0,0,0]},fly:{...dart,twist:0,chest:[-.05,0,0],armA:[.30,0,-.55],foldA:.40,legA:[.05,0,-.03],bendA:.08,legB:[.02,0,.03],bendB:.12}} // upright and still, both feet hanging
})
// Muscle. `gap`: how far in from the wrist an arm's own skin begins, half way to the hip. `sleeve`: long, none, or as the first two wear it. `cap`: how big the shoulder piece is. `bag`: how wide the trousers hang.
// How much room the four small ones take: a big round head, a short body. Only what lies on them (a thread, a hand) asks for it.
const small={ribs:[.36,.42,.29],waist:[.33,.28,.27],hip:[.34,.24,.27],neck:.13,limb:1,leg:1,pec:.05,trap:.05,hand:1,cloth:.03,head:[1,1,1],heart:.50,gap:.15}
export const BUILDS=Object.freeze({
  ...Object.fromEntries(DOLLS.map(k=>[k,small])),
  deji:{soft:.35,ribs:[.445,.50,.285],waist:[.315,.34,.215],hip:[.365,.26,.245],neck:.138,limb:1.22,leg:1.14,pec:.106,trap:.100,hand:1.16,cloth:.023,head:[1.05,1,1.03],heart:.49,cap:1.10,bag:.45},
  wizard:{ribs:[.345,.48,.218],waist:[.255,.34,.170],hip:[.310,.25,.205],neck:.100,limb:.92,leg:.94,pec:.072,trap:.066,hand:1.02,cloth:.028,head:[.97,1.02,.97],heart:.50,sleeve:'long',cap:.84,bag:.40}
})
// Colour (linear), rough, metal, clear coat, bump, and last velvet or light. The words are look.mjs's materials.
const p=(r,g,b,rough,metal=0,clear=0,bump=1,more=0)=>Object.freeze([r,g,b,rough,metal,clear,bump,more]),cream=p(.78,.68,.52,.72),gem=p(1,.71,.29,.24,1,0,.5),bone=p(.80,.72,.56,.24,0,.5,0)
const person=({skin,hair,eye,coat,panel,under,trim,light,boot,ring=gem,ivory=bone})=>Object.freeze({skin:p(...skin,.50,0,0,1,1),body:p(...under,.80,0,0,1,.7),plate:p(...panel,.70,0,0,.8),gold:trim,light:p(...light,.12,0,1,0,3.2),hair:p(...hair,.42,0,0,1,.6),eye:p(...eye,.06,0,1,0),lid:p(...skin.map(v=>v*.9),.50,0,0,1,1),boot:p(...boot,.58,0,.05,1),blade:ring,teeth:ivory,sheet:p(...coat,.78,0,0,1,.8),grip:p(.060,.034,.018,.55,0,.2,1),brow:p(...hair.map(v=>v*.5),.50,0,0,1,.4)})
export const PAINTS=Object.freeze({
  // Of these four only the skin (a lid that closes), the light and the wood of a handle are asked for: every other colour is in the doll.
  chai:person({skin:[.243,.070,.029],hair:[.080,.030,.022],eye:[.16,.07,.03],coat:[.620,.135,.026],panel:[.250,.047,.016],under:[.250,.047,.016],trim:cream,light:[1,.52,.16],boot:[.274,.086,.030]}),
  mei:person({skin:[.207,.054,.022],hair:[.040,.020,.022],eye:[.14,.07,.03],coat:[.107,.459,.337],panel:[.021,.032,.069],under:[.021,.032,.069],trim:cream,light:[.42,1,.72],boot:[.790,.680,.500]}),
  ra:person({skin:[.274,.082,.033],hair:[.147,.017,.037],eye:[.12,.05,.02],coat:[.323,.202,.552],panel:[.091,.030,.194],under:[.091,.030,.194],trim:gem,light:[.72,.46,1],boot:[.266,.150,.491]}),
  reemy:person({skin:[.251,.070,.025],hair:[.077,.032,.020],eye:[.13,.06,.03],coat:[.069,.051,.061],panel:[.030,.024,.044],under:[.069,.049,.054],trim:p(.050,.150,.520,.62),light:[.50,1,.34],boot:[.720,.660,.540]}),
  deji:person({skin:[.150,.078,.048],hair:[.015,.012,.012],eye:[.10,.05,.03],coat:[.020,.060,.210],panel:[.028,.034,.060],under:[.022,.024,.034],trim:p(.36,.40,.46,.36,.9),light:[.24,.58,1],boot:[.040,.036,.040]}),
  wizard:person({skin:[.300,.200,.150],hair:[.420,.400,.410],eye:[.36,.05,.03],coat:[.200,.012,.022],panel:[.070,.008,.014],under:[.030,.010,.016],trim:p(.86,.62,.34,.30,.9),light:[1,.16,.15],boot:[.030,.014,.014]})
})
// For the shader: is this one of the family; above which height the coat's own colour begins; how far out a sleeve starts; and Reemy's mark.
export const cutOf=(kind,J)=>FRAMES[kind]?[1,J.pelvis[1]-.04,J.wristB[0]-.12,kind==='reemy'?1:0]:[0,0,0,0]
// How the light each one gives is told to the rest of the picture (lamps, sparks, the trail behind).
export const LIGHTS=Object.freeze({chai:[2.3,1.02,.22],mei:[.50,1.95,1.25],ra:[1.35,.72,2.4],reemy:[.85,2.1,.40],deji:[.32,.90,2.5],wizard:[2.3,.30,.42]})
export const OPEN=Object.freeze(['chai','mei','ra']) // the sisters carry light in an open hand, and never a blade

// ------------------------------------------------------------- hair
// A twist: two strands laid round each other, so it is an oval that turns as it goes.
const twist=(c,path,w,who,{turns=6,taper=.86,mat=c.MAT.hair,seed=floor(c.r()*255),steps=[22,9,5][c.level],sides=[7,5,3][c.level],flat=.26}={})=>c.M.add('hair',c.sweep({steps,sides,cap:false,at:t=>{const q=path(t);return [q[0]+c.h[0],q[1]+c.h[1],q[2]+c.h[2]]},rim:(t,u)=>{const a=u*2*PI,k=w*[1,1.25,1.9][c.level]*(.62+.38*smooth(0,.10,t))*max(.12,1-pow(t,7)*taper)*(1+(c.level<2?flat:0)*cos(2*(a-t*turns*PI)));return [k*cos(a),k*sin(a)]},up:[0,.3,-1]}),{mat,seed,who,ao:v=>.62+.38*sin(PI*min(1,v/((sides+1)*(steps+1))))})
const pow=Math.pow,unit=v=>{const l=hypot(...v)||1;return v.map(x=>x/l)}
// One lock: out of the scalp, over the skull, and then down the thread that carries it.
function hang(c,th,{from,off=[0,0,0],len=1,w=.02,lift=.02,arch=.3,sway=0,turns,share=.42}){
  const R=th.at.map((v,k)=>v-c.h[k]+off[k]),d0=unit(from),d1=unit(R.map((v,k)=>v-c.sk[k])),L=th.seg*(th.n-1)*len,steps=[22,9,5][c.level],sides=[7,5,3][c.level]
  const path=t=>{if(t<share){const q=t/share,g=q*q*(3-2*q),dir=d0.map((v,k)=>v*(1-g)+d1[k]*g);dir[1]+=arch*sin(PI*q);const s=c.skin(dir,lift*(.25+.75*smooth(0,.4,q))+w*.5),e=smooth(.62,1,q);return s.map((v,k)=>v+(R[k]-v)*e)}
    const q=(t-share)/(1-share);return [R[0]+sway*sin(q*4)*q,R[1]-L*q,R[2]+sway*.6*cos(q*3)*q]}
  const who=(x,y,z,v)=>{const t=floor(v/(sides+1))/steps,g=smooth(share-.08,share+.06,t);return g<=0?[[c.HEAD,1]]:[[c.HEAD,1-g],...c.along(th,x,y).map(([s,k])=>[s,k*g])]}
  twist(c,path,w,who,{turns});return {end:path(1),near:u=>path(share+(1-share)*u),who:u=>{const y=path(share+(1-share)*u)[1]+c.h[1];return c.along(th,0,y).map(([s,k])=>[s,k])}}
}
const bead=(c,at,r,who,mat,squash=1)=>{const g=c.globe(r,[10,6,4][c.level],[8,4,3][c.level]);if(squash!==1)for(let v=0;v<g.count;v++)g.pos[v*3+1]*=squash;c.M.add('hair',c.shift(g,at[0]+c.h[0],at[1]+c.h[1],at[2]+c.h[2]),{mat,who,ao:.95})}
const hoop=(c,at,R,r,{a=[1,0,0],b=[0,1,0],mat,from=0,to=1,who=c.HEAD,name='hair'})=>c.M.add(name,c.sweep({steps:[26,14,8][c.level],sides:[6,4,3][c.level],cap:from!==0||to!==1,at:t=>{const q=(from+(to-from)*t)*2*PI;return [0,1,2].map(k=>c.h[k]+at[k]+R*(cos(q)*a[k]+sin(q)*b[k]))},rim:(_,u)=>[r*cos(u*2*PI),r*sin(u*2*PI)],up:[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}),{mat,who,ao:.95})
const spread=(n,f)=>{for(let i=0;i<n;i++)f((i+.5)/n*2-1,i)},many=(c,n)=>max(3,floor(n*[1,.62,.26][c.level]))
// The lock's own thread: whichever hangs nearest to where it leaves the head.
const nearest=(list,x)=>list.reduce((a,b)=>abs(b.at[0]-x)<abs(a.at[0]-x)?b:a)
// From the hairline straight back over the skull, side by side, and down with the rest.
const rows=(c,back,n,lift,arch)=>spread(max(5,floor(n*[1,.7,.4][c.level])),u=>{const th=nearest(back,u*.2);hang(c,th,{from:[u*.95,.21-.03*abs(u),.95-.62*abs(u)],off:[u*.21-th.at[0],.02,-.02],len:.62+.3*c.r(),w:.0245,lift,arch,sway:(c.r()-.5)*.04,share:.55})})
const falling={
  // Deji wears a short, square crown of locs that stands straight up, cut close at the sides.
  deji(c){const n=many(c,74);for(let i=0;i<n;i++){const y=.42+.58*sqrt((i+.5)/n),a=i*2.39996,k=sqrt(1-y*y),d=[cos(a)*k*.98,y,sin(a)*k],root=c.skin(d,-.006),L=(.50*c.K.scale[1]+.115+.035*c.r())-root[1],o=[(c.r()-.5)*.04,0,(c.r()-.5)*.04];if(root[2]>.17&&root[1]<.40)continue;twist(c,t=>[root[0]*(1+.16*t)+o[0]*t*t,root[1]+L*t,root[2]*(1+.10*t)+o[2]*t*t+.02*t],.0275,c.HEAD,{turns:4,taper:.5,steps:[10,5,3][c.level]})}},
  // The Wizard: straight grey hair under the hat.
  wizard(c){const back=c.T.filter(t=>t.name.startsWith('mane')&&t.hair);spread(many(c,64),u=>{const th=nearest(back,u*.2),x=u*.22;hang(c,th,{from:[u*1.2,.45+.3*c.r(),-.45-.5*c.r()],off:[x-th.at[0],0,-.015*c.r()],len:.6+.4*c.r(),w:.0115,sway:(c.r()-.5)*.04,turns:1})})}
}
const oval_=r=>(_,u)=>[r*cos(u*2*PI),r*sin(u*2*PI)]
const hoopOn=(c,o,q)=>{const a=o.near(q),b=o.near(q+.02),T=unit(b.map((v,k)=>v-a[k]));hoop(c,a,.029,.0075,{a:unit([1-T[0]*T[0],-T[0]*T[1],-T[0]*T[2]]),b:unit([-T[2]*T[0],-T[2]*T[1],1-T[2]*T[2]]),mat:c.MAT.blade,who:o.who(q)})}

// ------------------------------------------------------------- what they wear and carry: each piece is part of the plate it is sewn to, and goes when that plate goes
function hood(g,r=1){const {J,B}=g,c=J.chest[1],hz=B.ribs[2];g.piece('back',g.sweep({steps:g.S_(26,7),sides:g.S_(12,5),at:t=>{const a=(t-.5)*4.7;return [sin(a)*.235*r,J.head[1]-.215-.10*smooth(1.2,2.35,abs(a))-.05*cos(a),-cos(a)*(hz*.74)*r-.055+.02*cos(a)]},rim:(t,u)=>{const a=abs(t-.5)*2,k=.092*(1-.62*pow(a,1.6))*r;return [k*cos(u*2*PI),k*.86*sin(u*2*PI)*(1+.10*sin(u*6*PI))]},up:[0,1,0]}),g.MAT.sheet,.9)}
const ring=(g,plate,at,R,r,mat,squash=1,up=[0,1,0])=>g.piece(plate,g.sweep({steps:g.S_(26,8),sides:g.S_(10,4),cap:false,at:t=>[at[0]+cos(t*2*PI)*R,at[1],at[2]+sin(t*2*PI)*R*squash],rim:(_,u)=>[r*cos(u*2*PI),r*1.15*sin(u*2*PI)],up}),mat,.95)
function cuffs(g,k=1){const {J,B}=g;for(const s of ['A','B']){const w=J['wrist'+s],a=J['ankle'+s];ring(g,'fore'+s,[w[0],w[1]+.045,0],.070*B.limb*k+.010,.030,g.MAT.gold);ring(g,'shin'+s,[a[0],a[1]+.292,-.012],.112*B.leg+.018,.036,g.MAT.gold,1.12)}}
function cords(g){const c=g.J.head[1]-.235;for(const s of [-1,1]){const z=t=>g.front(s*.09,c-.02-.30*t)+.014;g.piece('chest'+(s<0?'A':'B'),g.sweep({steps:g.S_(12,4),sides:g.S_(6,3),at:t=>[s*(.085+.018*sin(t*3)),c-.02-.30*t,z(t)],rim:oval_(.0115),up:[0,0,1]}),g.MAT.gold,1);g.piece('chest'+(s<0?'A':'B'),g.shift(g.globe(.034,g.S_(10,5),g.S_(8,4)),s*.090,c-.345,z(1)+.012),g.MAT.gold,1)}}
// The two edges of an open coat, laid on the cloth from the collar to the belt.
const edges=(g,mat,w=.020,x0=.085,x1=.115,to=.10)=>{const c=g.J.chest[1],top=g.J.head[1]-.255,low=g.J.pelvis[1]+to;for(const s of [-1,1])g.piece('chest'+(s<0?'A':'B'),g.sweep({steps:g.S_(26,8),sides:g.S_(6,4),at:t=>{const x=s*(x0+(x1-x0)*t),y=top+(low-top)*t;return [x,y,g.front(x,y)+.010]},rim:(_,u)=>[.013*cos(u*2*PI),w*sin(u*2*PI)],up:[1,0,0]}),mat,.95)}
const worn={
  // A drum on the back of somebody who goes through walls. Its rim shows the light this body is made of.
  deji(g){const {J,B}=g,c=J.chest[1],h=J.head,z=-B.ribs[2]-.13,y=c+.36;cuffs(g,1.04);const disc=(w,s)=>{const q=g.sweep({steps:g.S_(5,3),sides:g.S_(22,8),at:t=>[0,y,z-.20*t],rim:(t,v)=>{const a=(v-.5)*PI,k=.400*(1+.06*sin(PI*t));return v<.001||v>.999?[0,k*Math.sign(v-.5)]:[k*cos(a),k*sin(a)]},up:[0,1,0]});g.piece(w,s<0?g.flip(q):q,g.MAT.boot,.95);for(const [e,r] of [[.012,.022],[-.212,.026]]){const o=g.sweep({steps:g.S_(20,6),sides:g.S_(8,4),at:t=>{const a=PI/2-PI*t;return [cos(a)*.408,y+sin(a)*.408,z+e]},rim:oval_(r),up:[0,0,1]});g.piece(w,s<0?g.flip(o):o,e<0?g.MAT.light:g.MAT.gold,1)}};disc('wingA',-1);disc('wingB',1)
    g.piece('back',g.sweep({steps:g.S_(26,7),sides:g.S_(10,4),at:t=>{const a=(t-.5)*4.4;return [sin(a)*.275,J.head[1]-.185-.05*cos(a),-cos(a)*.215-.045]},rim:(t,u)=>{const a=abs(t-.5)*2;return [.030*cos(u*2*PI),(.110-.05*a)*sin(u*2*PI)]},up:[0,1,0]}),g.MAT.sheet,.9)
    ring(g,'head',[h[0],h[1]+.322*B.head[1],h[2]-.030],.234,.017,g.MAT.gold,1.10)},
  // A tall bent hat, a high collar, and three lights on strings.
  wizard(g){const {J,B}=g,c=J.chest[1],h=J.head;cuffs(g,1.1);edges(g,g.MAT.gold,.026,.070,.150)
    g.piece('head',g.sweep({steps:g.S_(44,14),sides:g.S_(28,9),at:t=>{const q=max(0,(t-.18)/.82),b=q*q*q;return [h[0]+.40*b+.03*sin(q*7),h[1]+.350+(t<.18?.045*t/.18:.045+1.16*(q-.34*b)),h[2]-.040-.30*b]},rim:(t,u)=>{const a=u*2*PI,q=(t-.18)/.82,k=t<.18?.05+.53*sin(PI/2*min(1,t/.10))*(t<.10?1:1-.52*smooth(.10,.18,t)):.262*pow(1-q,.86)*(1+.05*sin(q*26)*(1-q))+.008;return [k*cos(a),k*1.04*sin(a)+(t<.18?.03*sin(2*a):0)]},up:[0,0,1]}),g.MAT.sheet)
    ring(g,'head',[h[0]+.004,h[1]+.420,h[2]-.042],.262,.024,g.MAT.gold,1.05)
    g.piece('back',g.sweep({steps:g.S_(26,7),sides:g.S_(10,4),at:t=>{const a=(t-.5)*4.2;return [sin(a)*.235,J.head[1]-.105+.05*cos(a),-cos(a)*.205-.06]},rim:(t,u)=>{const a=abs(t-.5)*2;return [.022*cos(u*2*PI),(.165-.06*a)*sin(u*2*PI)]},up:[0,1,0]}),g.MAT.sheet,.9)
    for(const [w,from,to] of [['wingA',[-.30,c+.80,-.26],[-1.02,c+.52,.10]],['wingB',[.30,c+.80,-.26],[1.10,c+.06,-.16]],['head',[h[0]+.40,h[1]+1.08,h[2]-.33],[h[0]+.56,h[1]+.52,h[2]-.42]]]){g.piece(w,g.sweep({steps:g.S_(14,4),sides:g.S_(5,3),at:t=>from.map((v,k)=>v+(to[k]-v)*t+(k===1?(w==='head'?0:.30)*sin(PI*t):0)),rim:oval_(.0085),up:[0,0,1]}),g.MAT.gold,1);g.piece(w,g.shift(g.globe(.108,g.S_(14,6),g.S_(10,5)),...to),g.MAT.light,1);ring(g,w,to,.128,.013,g.MAT.gold)}}
}

// ------------------------------------------------------------- the threads that carry hair and cloth. The first letters of a name say which way it hangs (threads.mjs).
const skirts=({t,P,hx,hz},{front=[],back=[],n=5,seg=.17,m=n,long=seg,side=0,sn=n,sseg=seg})=>{for(const x of front)t('front'+x,'pelvis',[x,P[1]+.05,hz+.070-abs(x)*.14],n,seg);for(const x of back)t('back'+x,'pelvis',[x,P[1]+.06,-hz-.066+abs(x)*.16],m,long);if(side)for(const s of [-1,1])for(const z of [.10,-.12])t('side'+s+z,'pelvis',[s*(hx+.060),P[1]+.05,z],sn,sseg)}
const mane=({t,H},xs,{y=.14,z=-.235,n=6,seg=.12,out=.28}={})=>{for(const x of xs)t('mane'+x,'head',[x,H[1]+y,H[2]+z+abs(x)*out],n,seg,{hair:true,r:.05})}
const tied={
  deji(k){skirts(k,{back:[-.33,-.11,.11,.33],m:9,long:.190,side:1,sn:8,sseg:.185})},
  wizard(k){mane(k,[-.16,0,.16],{y:.10,n:6,seg:.12});skirts(k,{front:[-.26,-.09,.09,.26],back:[-.28,-.09,.09,.28],n:9,seg:.232,m:9,long:.240,side:1,sn:9,sseg:.236})}
}
const sewn={
  deji({by,sheet,T}){sheet(by('back'),{pleat:.026,wide:.10,cut:.10,seed:1.2});for(const s of [-1,1])sheet(T.filter(t=>t.name.startsWith('side'+s)),{pleat:.018,wide:.06,cut:.10,seed:2+s})},
  wizard({by,sheet,T}){sheet(by('front'),{pleat:.024,wide:.10,seed:.2});sheet(by('back'),{pleat:.028,wide:.13,seed:1.2});for(const s of [-1,1])sheet(T.filter(t=>t.name.startsWith('side'+s)),{pleat:.020,wide:.10,seed:2+s})}
}
// Which of the seventeen plates each one leaves at home. What is sewn to a plate still goes with it (a cord, a hood, the ring of weights).
const both=(...v)=>v.flatMap(n=>[n+'A',n+'B']),BARE={deji:['belly',...both('thigh')],wizard:['belly','back',...both('chest','thigh','shin')]}
// Chai, Mei, Ra and Reemy are not cut here: their own finished dolls hang on these bones (doll.mjs), hair, clothes and all. One short thread behind the head, seen by nobody, keeps the law of threads whole.
import {tied as hung} from './wraps/show.mjs'
const none=()=>{},whole={threads:({t,H})=>t('mane0','head',[0,H[1]+.1,H[2]-.30],2,.05,{hair:true,r:.02}),hair:none,gear:none,cloth:none,bare:Object.freeze([]),doll:true}
export const KIN=Object.freeze(Object.fromEntries(NAMES.map(k=>[k,Object.freeze({...(DOLLS.includes(k)?hung(k,whole):{threads:tied[k],hair:falling[k],gear:worn[k],cloth:sewn[k],bare:Object.freeze(['head',...BARE[k]])}),open:OPEN.includes(k)})])))
