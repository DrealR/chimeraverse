// The two of them stay sharp, however fast it goes. No page, no clock: numbers in, numbers out, and the same numbers as shader text.
//
// Rule: a wall is only drawn as a streak where it is fast (passing.mjs) and near. Somebody watches a fight ten to forty metres away, with a town
//       behind it: that town is what tells you where you are, so it is drawn as it is. What brushes past the lens still flies.
// Rule: nothing smears a person. Not the lens that follows, not a blow that shakes it, and no colour comes off their edge.
// Rule: a glow round somebody may light them and may not hide them. A faint wash over a body is held down; a beam in front of one is as bright as it was.
// Rule: air stands between far things. Over somebody ten metres off there is hardly any, and a street keeps its own black and white until it is far away.
// Whoever asked for less motion keeps every wall as quiet as it was before this, and gets only the clear bodies and the clear air.
const {min,max}=Math,f=v=>Number.isInteger(v)?v+'.':String(v)
export const soft=(a,b,x)=>{const k=min(1,max(0,(x-a)/(b-a)));return k*k*(3-2*k)}
const LOOKS=Object.freeze({
  // near: metres, a streak is whole up to the first and gone from the second on. most: how much of a streak there may be. smear: along the way it moves.
  // kick, fringe: what is left of a blow's smear and of its colour edge. slip: what is left of the inks that slip by depth. halo: the soft ring round the pair.
  sharp:Object.freeze({near:[4,14],most:.7,smear:.35,kick:.25,fringe:.2,slip:.18,halo:0,edge:.42}),
  film:Object.freeze({near:[7,34],most:.8,smear:.75,kick:.5,fringe:.45,slip:.4,halo:.3,edge:.24}),
  calm:Object.freeze({near:[1e7,2e7],most:1,smear:0,kick:0,fringe:0,slip:.18,halo:1,edge:.3})
})
// swift: how fast the eye itself flies, 0 to 1 (games/speed/law.mjs). A shutter stands open for as long as it does: the faster, the farther away a wall already smears. People never do.
export const look=({crisp=true,calm=false,swift=0}={})=>{const l=LOOKS[calm?'calm':crisp?'sharp':'film'];return calm||!(swift>0)?l:Object.freeze({...l,near:Object.freeze([l.near[0]+30*swift,l.near[1]+126*swift]),smear:l.smear+(1-l.smear)*.9*swift})}
export const AIR={folk:.25,near:.42,from:30,to:900} // how much of the air's veil is left on somebody, on a street close by, and the metres over which all of it comes back
export const GLOW={left:.3,from:.5,to:2.6},WHITE=.8,VEIL=.35 // a wash this faint keeps `left` of itself on a body, one as bright as `to` all of it (1 is white paper). Above WHITE a body gets lighter more slowly and keeps its colour. How much of the lens glare lies on them.
export const nearness=(metres,[a,b])=>1-soft(a,b,metres)
// How much of a spot is the streak and not the wall. fast: what passing.mjs says, 0 to 1.
export const streak=(fast,metres,how)=>how.most*soft(0,.3,fast)*nearness(metres,how.near)
export const airLeft=(metres,person=0)=>{const wall=AIR.near+(1-AIR.near)*soft(AIR.from,AIR.to,metres);return wall+(AIR.folk-wall)*person}
export const glowLeft=light=>GLOW.left+(1-GLOW.left)*soft(GLOW.from,GLOW.to,light)
// How light a body is drawn that has `light` on it: the same up to WHITE, then slower, and never darker for more light.
export const held=light=>light<=WHITE?light:WHITE+(light-WHITE)/(1+(light-WHITE)*.9)
// A picture with fewer dots than the glass has is soft, so its edges are drawn a little harder. dots: how many of its own dots stand on one point of the page.
export const edge=(how,dots)=>min(.8,how.edge*(1+.9*max(0,1-dots)))

// ---- the same for the card. With nothing set, the first and the last of these leave the picture as it was.
export const wallGLSL=`uniform vec4 uClear;float clearNear(float m){return uClear.w>0.?uClear.z*(1.-smoothstep(uClear.x,uClear.y,m)):1.;}
`
const OFF=Object.freeze([0,0,0,0])
// A card keeps the last number it was told, and two pictures share one lens. So every number is told every time, also when it is nothing.
export const walls=how=>how?{uClear:[how.near[0],how.near[1],how.most,1],uCalmHalo:how.halo,uPassSmear:1}:{uClear:OFF}
// For the air's own last step. m: metres to what stands there. person: 1 for somebody, 0 for a wall.
export const airGLSL=`float clearAir(float m,float person){return mix(mix(${f(AIR.near)},1.,smoothstep(${f(AIR.from)},${f(AIR.to)},m)),${f(AIR.folk)},person);}
`
// uSight: what a blow's smear loses, what its colour edge loses, how hard edges are drawn, and whether people are kept clear at all. uAired: the picture before anything that glows was laid over it.
export const lensGLSL=`uniform sampler2D uAired;uniform vec4 uSight;uniform vec2 uReach;
float sightNear(float m){return uReach.y>0.?1.-smoothstep(uReach.x,uReach.y,m):1.;}
vec3 sightTex(sampler2D t,vec2 p){return daylightReal(texture(t,p).rgb,40.);}
// What glows over somebody is held down where it is faint. Their outline keeps its light, so a body in front of a blast still has an edge.
vec3 sightBody(vec3 c,vec2 p,float folk){vec2 o=2./uRes;float rim=max(max(texture(uTex,p+vec2(o.x,0.)).a,texture(uTex,p-vec2(o.x,0.)).a),max(texture(uTex,p+vec2(0.,o.y)).a,texture(uTex,p-vec2(0.,o.y)).a));
 vec3 more=max(c-sightTex(uAired,p),vec3(0.));float left=mix(${f(GLOW.left)},1.,smoothstep(${f(GLOW.from)},${f(GLOW.to)},daylightBright(more)*uExpo));return c-more*(1.-left)*folk*(1.-clamp(rim,0.,1.));}
// Edges drawn a little harder, never past what stands beside them, so nothing gets a bright or a dark line round it.
vec3 sightEdge(vec3 c,vec2 p,float much){vec2 o=1./uRes;vec3 a=sightTex(uTex,p+vec2(o.x,0.)),b=sightTex(uTex,p-vec2(o.x,0.)),d=sightTex(uTex,p+vec2(0.,o.y)),e=sightTex(uTex,p-vec2(0.,o.y));return clamp(c+(c-(a+b+d+e)*.25)*much,min(c,min(min(a,b),min(d,e))),max(c,max(max(a,b),max(d,e))));}
vec3 sightHeld(vec3 c,float folk){float l=daylightBright(c)*uExpo;return l>${f(WHITE)}?c*mix(1.,(${f(WHITE)}+(l-${f(WHITE)})/(1.+(l-${f(WHITE)})*.9))/l,folk):c;}
`
// What the last look through the lens is told: `lens` is what the page would have told it.
export const through=(lens,how,{first=false,aired,dots=1})=>({...lens,uInk:[lens.uInk[0],lens.uInk[1],lens.uInk[2]*how.slip,lens.uInk[3]],uBlur:first?0:how.smear,uReach:[...how.near],uSight:[1-how.kick,1-how.fringe,edge(how,dots),1],uAired:aired})
