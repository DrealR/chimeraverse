// Only the current pose supplies color. Light activity is shared inside
// a small neighborhood. A moving wing cannot paint its silhouette into
// the next picture. The inverse of the shoulder curve recovers the last
// light level for comparison, even when the lens has already closed.
export const lightResponse=`
uniform sampler2D uDawnPrior;
uniform float uDawnMode;
vec4 exposeDaylight(vec3 picture){
 if(uDawnMode<.5)return vec4(picture,1.);
 vec3 here=clamp(picture,0.,1.);
 if(uDawnMode<1.5)return vec4(here,0.);
 vec2 pixel=gl_FragCoord.xy;
 vec4 memory=texelFetch(uDawnPrior,ivec2(pixel),0);
 vec2 span=vec2(textureSize(uDawnPrior,0));
 float previous=textureLod(uDawnPrior,pixel/span,5.).a;
 const vec3 weights=vec3(.2126,.7152,.0722);
 float drive=uDawnMode>2.5?.54:1.78;
 float prior=drive*smoothstep(.105,.495,memory.a);
 vec3 before=clamp(memory.rgb/max(.2,1.-prior*sqrt(dot(memory.rgb*memory.rgb,weights))),0.,1.);
 float d=abs(dot(here*here-before*before,weights));
 float h=min(1.,.94*previous+.205*smoothstep(.045,.22,d));
 float k=drive*smoothstep(.105,.495,h);
 return vec4(here/(1.+k*sqrt(dot(here*here,weights))),h);
}
`
