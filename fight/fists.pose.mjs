// What hands look like. It reads f.fist, which fists.mjs decides, and answers with a stance for pose.mjs. Nothing here decides a fight.
//
// Rule: a blow starts in the feet. The hips turn, the shoulder follows, the arm comes last, and the feet stay where the floor is.
// Mass: the stances themselves, chosen for the eye. Limbs hang down at zero, forward is -x, a knee and an elbow count their own fold.
const {sin,cos,min,max,hypot,PI}=Math
const legs={legA:[-.62,0,-.10],bendA:.86,footA:[-.24,0,0],legB:[.34,0,.16],bendB:.62,footB:[-.62,0,0]}
const up={...legs,twist:.55,chest:[.14,0,0],armA:[-1.02,.22,-.10],foldA:1.72,handA:[0,0,0],armB:[-.72,-.20,.16],foldB:2.05,handB:[0,0,0]} // hands up
const low={legA:[-.95,0,-.14],bendA:1.35,footA:[-.40,0,0],legB:[.30,0,.20],bendB:1.10,footB:[-.75,0,0]}
const step={legA:[-.85,0,-.08],bendA:.80,footA:[.05,0,0],legB:[.62,0,.12],bendB:.30,footB:[-.45,0,0]}
const tuck={legA:[-1.15,0,-.10],bendA:1.55,footA:[.5,0,0],legB:[-.30,0,.12],bendB:1.25,footB:[.7,0,0]}
export const STANCES=Object.freeze({
  up,
  jab:{ready:{...up,twist:.15,armA:[-.80,.15,-.18],foldA:2.0},met:{...step,twist:1.15,chest:[.16,0,0],armA:[-1.60,0,.16],foldA:.04,handA:[0,0,0],armB:[-.72,-.2,.2],foldB:2.1}},
  cross:{ready:{...up,twist:.95,armB:[-.35,0,.42],foldB:2.2},met:{...step,twist:-1.25,chest:[.26,0,0],armB:[-1.62,0,-.18],foldB:.04,handB:[0,0,0],armA:[-.55,.1,-.35],foldA:1.95}},
  kick:{ready:{twist:.25,chest:[.10,0,0],armA:[-.75,0,-.55],foldA:1.4,armB:[-.35,0,.55],foldB:1.3,legA:[-.10,0,-.06],bendA:.42,footA:[-.32,0,0],legB:[-1.75,0,.04],bendB:2.05,footB:[.1,0,0]},
    met:{twist:-.55,chest:[-.52,0,0],armA:[-.15,0,-.95],foldA:.55,armB:[.35,0,.95],foldB:.5,legA:[.26,0,-.08],bendA:.22,footA:[-.3,0,0],legB:[-1.62,0,-.06],bendB:.03,footB:[-.15,0,0]}},
  launch:{ready:{...low,twist:1.05,chest:[.52,0,0],armA:[-.95,.1,-.2],foldA:1.8,armB:[.42,0,.22],foldB:1.35},met:{legA:[-.35,0,-.10],bendA:.30,footA:[.05,0,0],legB:[.12,0,.12],bendB:.12,footB:[-.35,0,0],twist:-1.05,chest:[-.26,0,0],armA:[.15,0,-.5],foldA:1.4,armB:[-2.72,0,-.12],foldB:.42,handB:[0,0,0]}},
  knee:{ready:{...tuck,twist:.4,chest:[.05,0,0],armA:[-1.5,0,-.2],foldA:.5,armB:[-1.5,0,.2],foldB:.5},met:{twist:-.3,chest:[.30,0,0],armA:[-.4,0,-.25],foldA:1.2,armB:[-.4,0,.25],foldB:1.2,legA:[.30,0,-.1],bendA:.7,footA:[.8,0,0],legB:[-2.0,0,0],bendB:2.25,footB:[.7,0,0]}},
  hook:{ready:{...tuck,twist:-.7,chest:[.05,0,0],armA:[-1.0,0,-1.15],foldA:1.25,armB:[-.72,-.2,.16],foldB:2.0},met:{twist:1.35,chest:[.12,0,.15],armA:[-1.52,.85,-.30],foldA:1.15,armB:[-.6,0,.3],foldB:1.9,legA:[-.5,0,-.1],bendA:.9,footA:[.6,0,0],legB:[.45,0,.15],bendB:.8,footB:[.8,0,0]}},
  spike:{ready:{...tuck,twist:0,chest:[-.50,0,0],armA:[-2.95,0,.10],foldA:.95,armB:[-2.95,0,-.10],foldB:.95},met:{twist:0,chest:[.80,0,0],armA:[-.95,0,.24],foldA:.10,armB:[-.95,0,-.24],foldB:.10,legA:[.15,0,-.1],bendA:1.1,footA:[.8,0,0],legB:[.45,0,.14],bendB:1.3,footB:[.8,0,0]}},
  slam:{ready:{...low,twist:.35,chest:[-.30,0,0],armA:[-2.85,0,.10],foldA:.80,armB:[-2.85,0,-.10],foldB:.80},met:{...low,twist:0,chest:[.86,0,0],armA:[-.80,0,.22],foldA:.12,armB:[-.80,0,-.22],foldB:.12}},
  back:{legA:[-.72,0,-.14],bendA:.60,footA:[.1,0,0],legB:[.55,0,.20],bendB:.95,footB:[-.7,0,0],twist:-.35,chest:[-.46,0,.08],armA:[.20,0,-.85],foldA:.65,armB:[-.10,0,.80],foldB:.75}, // the head goes back, the hands open
  over:{legA:[-.95,0,-.10],bendA:.55,footA:[.3,0,0],legB:[-.55,0,.16],bendB:.42,footB:[.2,0,0],twist:.10,chest:[.92,0,0],armA:[-1.45,0,-.30],foldA:.25,armB:[-1.40,0,.34],foldB:.30}, // folded round it
  slip:{legA:[-1.15,0,-.34],bendA:1.55,footA:[-.35,0,0],legB:[.20,0,.52],bendB:1.05,footB:[-.7,0,0],twist:.75,chest:[.55,0,0],armA:[-.95,.1,-.2],foldA:1.9,armB:[-.80,-.1,.2],foldB:2.1},
  block:{...low,twist:0,chest:[.26,0,0],armA:[-1.18,.28,.12],foldA:1.95,armB:[-1.18,-.28,-.12],foldB:1.95}
})
const POSE={send:'kick'}
const RUSH={legA:[.35,0,-.08],bendA:.55,footA:[.8,0,0],legB:[.62,0,.10],bendB:.85,footB:[.8,0,0],twist:.35,chest:[-.10,0,0],armA:[-.35,0,-.25],foldA:1.6,armB:[-2.55,0,.05],foldB:.35} // up after them, one arm first
export const FOOT=2.04 // m from the middle of a body down to an ankle that stands on the floor
// The stance for this moment, or null: then the body carries itself as it always did.
export function handStance(f,{armed=false,foe=null,guarding=false}={}){
  const q=f?.fist;if(!q)return null
  if(q.reel>0&&!(f.down>0)){const k=1-q.reel/q.reelFor,over=q.reelBy==='kick'||q.reelBy==='send'||q.reelBy==='launch',b=STANCES[over?'over':'back'];return {stance:b,stiff:k<.25?46:15,hard:k<.25?.6:.75,mix:min(1,1.6*(1-k)+.15),legs:!!f.onFoot}}
  if(q.dodge)return {stance:STANCES.slip,stiff:40,hard:.8,mix:1,legs:true}
  if(q.rush)return {stance:RUSH,stiff:34,hard:.85,mix:1,legs:true}
  if(q.phase==='wind'){const k=min(1,q.wind/.9);return {stance:STANCES[POSE[q.move]??q.move].ready,stiff:30+30*k,hard:.9,mix:1,legs:true}}
  if(q.move==='pass')return {stance:q.hit||q.phase==='after'?STANCES.hook.met:STANCES.hook.ready,stiff:q.hit?70:30,hard:.8,mix:1,legs:false}
  if(q.move){const M=STANCES[POSE[q.move]??q.move];return q.phase==='after'?{stance:STANCES.up,stiff:17,hard:.8,mix:1,legs:!!f.onFoot}:{stance:q.phase==='live'?M.met:M.ready,stiff:q.phase==='live'?62:q.phase==='close'?26:34,hard:q.phase==='live'?.7:.85,mix:1,legs:true}}
  if(guarding)return f.onFoot&&!armed?{stance:STANCES.block,stiff:36,hard:.85,mix:1,legs:true}:f.onFoot?{stance:STANCES.block,stiff:36,hard:.85,mix:1,legs:true,only:true}:null
  const sp=hypot(f.v[0],f.v[2]),near=f.target>=0&&foe&&hypot(foe.x[0]-f.x[0],foe.x[2]-f.x[2])<16
  if(f.onFoot&&near&&sp<11)return {stance:STANCES.up,stiff:16,hard:.85,mix:1,legs:sp<1.6,only:armed}
  return null
}
// Lay it over what the body was about to do. `legs` false: the arms only, the feet keep walking. `only`: the legs only, the blade keeps its arm.
export function wear(aim,SLOT,h){
  for(const n in h.stance){const leg=/^(leg|bend|foot)/.test(n);if(leg&&!h.legs||!leg&&h.only)continue;const v=h.stance[n],j=SLOT[n];if(typeof v==='number')aim[j]+=(v-aim[j])*h.mix;else for(let i=0;i<3;i++)aim[j+i]+=(v[i]-aim[j+i])*h.mix}
}
// How far a body has to move up or down for its lower foot to stand on the floor.
export const planted=(a,b)=>max(-1.1,min(.45,-FOOT-min(a,b)))
