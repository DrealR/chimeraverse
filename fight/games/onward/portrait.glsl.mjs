// The new world seen whole, for the two seconds it is what the picture is about.
//
// Rule: a stranger says "a planet" at first sight. So it has seas and land with coasts, ice, weather, a day side, and a night side with lit towns.
// Its light comes from the left, behind the words, and the town they fall into lies where the day ends: you see it light up. Every coast is found from the world's own number: the same world, the same map.
// Rule: only while uHail is up, and only the world the lens hangs over. As the lens falls it gives way to the ground it is painted for. Without it the sky is the sky it was.
export const PORTRAIT=`vec4 portrait(int i,vec3 d){ // its light, and how much of what is behind it hides
 float R=uW[i].x,b=dot(uC[i],d);if(b<=0.)return vec4(0.);
 vec3 v=(d*b-uC[i])/R;float q=length(v);if(q>1.3)return vec4(0.);
 vec3 e=normalize(-uC[i]),a=normalize(vec3(-e.z,0.,e.x)),L=normalize(e*.46+a*.86-vec3(0.,.30,0.)),ax=normalize(vec3(0.,.52,0.)-a*.80);
 float z=sqrt(max(0.,1.-q*q)),cover=clamp((1.-q)*R/(b*uPix)+.5,0.,1.);vec3 n=q<1.?v-d*z:v/q;
 float mu=dot(n,L);vec3 air=uSky[i]*1.5*smoothstep(-.35,.35,mu),halo=air*exp(-max(q-1.,0.)*30.)*smoothstep(1.3,1.2,q);
 if(cover<=0.)return vec4(halo,0.);
 float l=lod(b*uPix*256./R*.8),pole=n.y>0.?length(n.xz)*R:1e6;vec3 s=n+float(i)*.37;
 float big=tri(s*.46,n,0.),fine=tri(s*1.9,n,l),ht=big*.8+fine*.2,land=smoothstep(.515,.53,ht)*smoothstep(500.,1000.,pole+(fine-.5)*1300.),ice=smoothstep(.80,.86,abs(dot(n,ax))+(fine-.5)*.35);
 float weather=smoothstep(.57,.78,tri(s*.95+vec3(.2+(big-.5)*.5,.1,.3),n,0.)*.7+fine*.3)*smoothstep(600.,1900.,pole); // the sky over the town is clear
 vec3 g=mix(uSea[i]*.9+uSky[i]*.045,mix(uLand[i]*1.5,uLand[i]*vec3(3.2,2.2,1.5),smoothstep(.54,.66,ht)),land);
 g=mix(mix(g,vec3(.78,.82,.88),ice),vec3(.82,.82,.84),weather*.8);
 vec3 col=g*(vec3(1.,.94,.84)*2.2*max(mu,0.)+vec3(.02,.024,.045));
 vec3 m=s*2.6,w=n*n;w*=w;w/=w.x+w.y+w.z;float l2=l+.8,lamps=textureLod(uNoise,m.zy,l2).b*w.x+textureLod(uNoise,m.xz+.37,l2).b*w.y+textureLod(uNoise,m.xy+.71,l2).b*w.z;
 col+=vec3(1.,.62,.26)*1.7*smoothstep(.62,.84,lamps*.7+fine*.3)*land*(1.-weather*.7)*(1.-ice)*smoothstep(.10,-.08,mu)*(1.-.5*uLit); // the towns after dark, at half their light as soon as ours has some
 if(pole<900.){ // the one they fall into, on its real plan: the island of coast.mjs, a street every 96 m, roofs between them and the open square in the middle
  vec2 to=n.xz*R,q=abs(fract(to/96.)-.5)*96.,lot=floor(to/96.+.5),cut=floor(to/96.);float px=b*uPix,isle=clamp(.5+min(min(512.-abs(to.x),264.-to.y),min(to.y+512.,644.-length(to)))/max(px,6.),0.,1.);
  float h=hash(vec3(lot,float(i)+3.)),built=abs(lot.x)<5.5&&lot.y>-5.5&&lot.y<2.5&&length(lot)<5.99&&dot(lot,lot)>.5?1.:0.,ha=hash(vec3(cut.x,lot.y,7.)),hb=hash(vec3(lot.x,cut.y,9.)),mid=smoothstep(680.,60.,length(to));
  vec2 on=clamp((11.-q)/px+.5,0.,1.)*vec2(.12+1.3*ha*ha,.12+1.3*hb*hb);float way=max(on.x,on.y); // every stretch of street has its own lamps
  vec3 roof=mix(vec3(.05,.05,.06),mix(vec3(.03,.035,.05),vec3(.17,.15,.14),h),built)*(.25+max(mu,0.)*2.)+vec3(1.,.60,.28)*(.012+.34*uLit*mid*h*h*h*built);
  col=mix(col,roof+vec3(1.,.60,.27)*way*(.10+1.25*uLit*(.25+.75*mid)),isle);}
 return vec4(mix(halo,col+air*pow(1.-z,2.6),cover),cover);}`
