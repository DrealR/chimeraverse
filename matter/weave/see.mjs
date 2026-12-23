// What stands between the lens and the two who fight opens like a window.
export const seen=`uniform vec4 uSee[2];
// What stands between the lens and the pair opens like one window. g is how far this ray is from its middle, s how far off the pair is.
bool window(vec3 q,out float g,out float s,out float k){g=9.;s=0.;k=0.;if(uSee[0].w+uSee[1].w<=.05)return false;vec3 F=uSee[0].xyz,E=uSee[1].xyz-F;float b=dot(q,E);k=clamp((dot(q,F)*b-dot(E,F))/max(dot(E,E)-b*b,1e-4),0.,1.);vec3 O=F+E*k;s=dot(O,q);g=length(O-q*s)/max(mix(uSee[0].w,uSee[1].w,k),.02);bool on=s>0.;s=length(O);return on;}
`
