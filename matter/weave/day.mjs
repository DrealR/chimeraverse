// The daylight law's daylight, joined to shapes that are no longer blocks.
//
// Rule: the light that has bounced is kept on the open faces of the blocks (../daylight.mjs). A carved surface asks the
// block it was cut from. The star's own light and what a mirror shows stay with the shapes, in light.mjs.
// The light itself, the camera that opens in the dark and the lens belong to the first picture (../../fight/outdoors.mjs).
// Mass: the red a timber wall lends the stone beside it.
import {glsl} from '../../fight/daylight.glsl.mjs'
import {APART} from '../../fight/daylight.camera.mjs'
const swap=(s,a,b)=>{if(s.split(a).length!==2)throw new Error('the text has moved: '+a.slice(0,50));return s.replace(a,()=>b)}
// Its whole answer keeps another name here, so this page's own `light` can stand beside it.
export const kept=swap(glsl,'vec3 light(vec3 at,vec3 n,vec3 v,Matter m){','vec3 daylightWhole(vec3 at,vec3 n,vec3 v,Matter m){')+`
#ifdef COUNT
#define COST(x) reads+=x
#else
#define COST(x)
#endif
uniform float uDayOn,uDayGain;
// The bounced light on a surface that faces n, and in w how sure that is: an eave's dark side may belong to no open face.
vec4 bounced(vec3 at,vec3 n){if(uDayOn<=0.)return vec4(0.);daylightLeft=9;vec3 o=daylightBlocks(at);ivec3 c=ivec3(floor(o-n*.02));uint w=daylightRead(c);if((w&255u)==0u){c=ivec3(floor(o-n*.5));w=daylightRead(c);}
 vec3 E=vec3(0.);float all=0.;if((w&255u)!=0u)for(int a=0;a<3;a++){int s=a*2+(n[a]<0.?1:0);float k=n[a]*n[a];if(k>.03&&(w>>26&(1u<<s))!=0u){E+=daylightTexel(daylightTile(w,s),daylightAcross(o-vec3(c),s))*k;all+=k;}}
 COST(9-daylightLeft);return vec4(E/max(all,1e-4),smoothstep(.02,.3,all));}
// The light around a person, on six sides. It follows them, and what breaks loose near them borrows it.
vec4 beside(vec3 at,vec3 n,float reach){if(uDayOn<=0.)return vec4(0.);float near=1e9;int k=3;for(int i=0;i<3;i++)if(uDaylightStand[i].w>0.){vec3 e=uDaylightStand[i].xyz-at;float d=dot(e,e);if(d<near){near=d;k=i;}}if(k==3)return vec4(0.);
 vec3 E=vec3(0.);for(int a=0;a<3;a++)E+=uDaylightCube[k*6+a*2+(n[a]<0.?1:0)]*n[a]*n[a];return vec4(E,smoothstep(reach,reach*.4,sqrt(near)));}
// Rule: where someone's edge would show as light as what is behind it, the edge moves away from it, and only as far as it must (the daylight law's own).
// And only on the outline: the word below, spelled out in pass.mjs, asks the points beside this one whether the person goes on there.
float outline();
vec3 parted(vec3 c,vec3 E,vec3 at,vec3 n,vec3 v){float x=clamp((.75+dot(n,v))/.55,0.,1.),edge=x*x*(3.-2.*x);if(edge<=0.||uDayOn<=0.||uDayGain<=0.)return c;edge*=outline();if(edge<=0.)return c;daylightLeft=14;vec3 B=daylightMeet(daylightBlocks(at),v,0u,E);COST(14-daylightLeft);
 float a=daylightTone(daylightBright(c)*uDayGain),z=daylightTone(daylightBright(B)*uDayGain),go=daylightAside(a,z),miss=edge*abs(go);if(miss>0.){bool up=go>0.;vec3 h=up?c+E*.25+1e-5:c;c=mix(c,h*(daylightUntone(up?z+${APART}:z-${APART})/uDayGain/max(1e-9,daylightBright(h))),miss);}return c;}
`
