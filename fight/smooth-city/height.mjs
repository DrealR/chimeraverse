// When several windows fit under one dot, blend their light before it reaches
// that dot. The same sun, reflected sky, lens opening and real shadow remain.
export const height=`
uniform float uHigh;
vec3 above(vec3 n,vec3 v,vec3 rim,vec2 footprint){
  vec3 base=vPaint,lit=vec3(0.);
  float mirror=.02;
  if(vKin>=1&&vKin<=3&&abs(n.y)<.55){
    bool shaft=vKin==1,paper=vKin==2;
    vec2 bay=vec2(shaft?3.7:3.2,shaft?5.6:4.6);
    vec2 count=max(vec2(1.),floor(vSize/bay+.45));
    vec2 uv=vUV*count/max(vec2(1.),vSize);
    vec2 cell=abs(fract(uv)-.5);
    vec2 soft=clamp(footprint*count/max(vec2(1.),vSize)*.55,vec2(.035),vec2(.48));
    vec2 span=shaft?vec2(.427,.405):paper?vec2(.40,.33):vec2(.28,.30);
    vec2 panes=1.-smoothstep(span-soft,span+soft,cell);
    float glow=fract(52.9829189*fract(dot(floor(uv),vec2(.06711,.00584))+vHouse.w));
    float open=step(glow,vHouse.x);
    float small=smoothstep(.15,.45,max(soft.x,soft.y));
    float glass=mix(panes.x*panes.y,4.*span.x*span.y,small)*step(1.9,vSize.x)*step(2.,vSize.y)*(1.-step(.5,vHouse.y));
    float light=glass*mix(open,vHouse.x,small);
    vec3 pane=shaft?vec3(.036,.22,.255):paper?vec3(.45,.235,.105):vec3(.046,.067,.085);
    base=mix(base,pane,glass);
    mirror+=glass*(shaft?.24:.043);
    lit=vec3(1.07,.51,.18)*light*(shaft?.8:.98);
  }else if(vKin==6||vKin==9||vKin==68){
    lit=vKin==9?vec3(.25,1.32,2.2):vec3(1.75,.81,.32);
  }else if(vKin==8||vKin==4){
    mirror=.17;
  }
  vec3 reflected=reflect(v,n);
  float grazing=1.-clamp(-dot(n,v),0.,1.);
  vec3 sky=mix(vKept*.54,daylightSky(vec3(reflected.x,abs(reflected.y),reflected.z)),smoothstep(-.15,.18,reflected.y));
  float sun=max(0.,dot(n,uDaylightSky[0]));
  if(sun>0.)sun*=sunAt(vL,n);
  return base*(vKept+uDaylightSky[1]*sun)+sky*(mirror+.17*grazing*grazing)+lit+rim;
}
`
