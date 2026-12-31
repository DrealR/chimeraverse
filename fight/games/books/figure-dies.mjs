// The eight visitors are people, so they get their own moulds: heads, hair, hands, cloth.
// Every mould is plain numbers in metres on the same rig the machines use. Nothing here is a machine part.
// A vertex carries place, normal and a shade; the colour comes with the stamp.
const {sin,cos,PI,abs,max,min,sqrt,sign,pow,exp,hypot,floor}=Math
const TAU=PI*2,mix=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>max(a,min(b,x)),soft=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const grain=(a,b)=>{const x=sin(a*127.1+b*311.7)*43758.5453;return x-floor(x)}
function finish(points,indices){
 const v=new Float32Array(points.length*7)
 points.forEach((p,i)=>{v[i*7]=p[0];v[i*7+1]=p[1];v[i*7+2]=p[2];v[i*7+6]=p[3]??1})
 for(let k=0;k<indices.length;k+=3){
   const [a,b,c]=[indices[k]*7,indices[k+1]*7,indices[k+2]*7]
   const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2],p=v[c]-v[a],q=v[c+1]-v[a+1],r=v[c+2]-v[a+2]
   for(const n of [a,b,c]){v[n+3]+=y*r-z*q;v[n+4]+=z*p-x*r;v[n+5]+=x*q-y*p}
 }
 for(let i=0;i<v.length;i+=7){
   const l=hypot(v[i+3],v[i+4],v[i+5])
   if(l>1e-12){v[i+3]/=l;v[i+4]/=l;v[i+5]/=l}else{v[i+3]=0;v[i+4]=1;v[i+5]=0}
 }
 return {vertices:v,indices:new Uint16Array(indices)}
}
/** A closed body. fn(angle from the front, 0 bottom to 1 top) gives x, y, z, shade. `front` packs more columns into the face. */
function round(nu,nv,fn,front=0){
 const points=[],ix=[]
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const p=(i/nu)*TAU-PI;points.push(fn(p-front*sin(p),j/(nv-1)))}
 for(let j=1;j<nv;j++)for(let i=0;i<nu;i++){const a=(j-1)*nu+i,b=(j-1)*nu+(i+1)%nu;ix.push(a,b,a+nu,b,b+nu,a+nu)}
 for(const [row,up] of [[0,false],[nv-1,true]]){
   const o=row*nu,m=points.length,c=[0,0,0,0]
   for(let i=0;i<nu;i++)for(let k=0;k<4;k++)c[k]+=(points[o+i][k]??1)/nu
   points.push(c)
   for(let i=0;i<nu;i++)up?ix.push(o+i,o+(i+1)%nu,m):ix.push(o+(i+1)%nu,o+i,m)
 }
 return {points,ix,grids:[{o:0,nu,nv,ring:true,caps:[nu*nv,nu*nv+1]}]}
}
/** A piece of cloth with two faces. fn(0 left to 1 right, 0 bottom to 1 top). */
function sheet(nu,nv,fn,thick=.02,inside=.62){
 const points=[],ix=[],n=nu*nv
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)points.push(fn(i/(nu-1),j/(nv-1)))
 for(let j=1;j<nv;j++)for(let i=1;i<nu;i++){const a=(j-1)*nu+i-1,b=a+1,c=a+nu,d=b+nu;ix.push(a,b,c,b,d,c)}
 const {vertices:v}=finish(points,ix)
 for(let k=0;k<n;k++)points.push([v[k*7]-thick*v[k*7+3],v[k*7+1]-thick*v[k*7+4],v[k*7+2]-thick*v[k*7+5],(points[k][3]??1)*inside])
 for(let k=0,m=ix.length;k<m;k+=3)ix.push(ix[k]+n,ix[k+2]+n,ix[k+1]+n)
 return {points,ix,grids:[{o:0,nu,nv},{o:n,nu,nv,flip:true,inner:true}]}
}
/** A rope of changing thickness along a path. at(t) gives x,y,z,half width, shade. */
function rope(nu,nv,at){
 const P=Array.from({length:nv},(_,j)=>at(j/(nv-1)))
 let last=[1,0,0]
 const frames=P.map((p,j)=>{
   const a=P[max(0,j-1)],b=P[min(nv-1,j+1)],d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=hypot(...d)||1,t=d.map(x=>x/l)
   const k=last[0]*t[0]+last[1]*t[1]+last[2]*t[2];let x=last.map((q,i)=>q-k*t[i]),m=hypot(...x);if(m<1e-4){x=[0,t[2],-t[1]];m=hypot(...x)||1}
   x=x.map(q=>q/m);last=x
   return {x,z:[x[1]*t[2]-x[2]*t[1],x[2]*t[0]-x[0]*t[2],x[0]*t[1]-x[1]*t[0]]}
 })
 return round(nu,nv,(a,v)=>{const j=Math.round(v*(nv-1)),p=P[j],f=frames[j],s=sin(a)*p[3],c=cos(a)*p[3];return [p[0]+f.x[0]*s+f.z[0]*c,p[1]+f.x[1]*s+f.z[1]*c,p[2]+f.x[2]*s+f.z[2]*c,p[4]??1]})
}
const ball=(x,y,z,w,h,d,tone=1,nu=14,nv=9)=>round(nu,nv,(a,v)=>{const b=(v-.5)*PI*.995,r=cos(b);return [x+w*.5*sin(a)*r,y+h*.5*sin(b),z+d*.5*cos(a)*r,tone]})
function join(...parts){
 const points=[],ix=[],grids=[]
 for(const p of parts){const o=points.length;points.push(...p.points);for(const i of p.ix)ix.push(i+o);for(const g of p.grids)grids.push({...g,o:g.o+o,caps:g.caps?.map(i=>i+o)})}
 return {points,ix,grids}
}
const mirror=p=>({points:p.points.map(([x,...q])=>[-x,...q]),ix:p.ix.flatMap((_,k)=>k%3?[]:[p.ix[k],p.ix[k+2],p.ix[k+1]]),grids:p.grids.map(g=>({...g,flip:!g.flip}))})
const pair=p=>join(p,mirror(p))
const die=p=>({...finish(p.points,p.ix),grids:p.grids,under:p.points.some(q=>q[4])?p.points.map(q=>q[4]?1:0):null}) // the rows and columns are kept, so a lighter copy can be cut from it
/** Read a column of a table at a height, with rounded corners. */
function column(rows,y,k){
 if(y<=rows[0][0])return rows[0][k]
 for(let i=1;i<rows.length;i++)if(y<=rows[i][0]){
   const a=rows[max(0,i-2)],b=rows[i-1],c=rows[i],d=rows[min(rows.length-1,i+1)],t=(y-b[0])/(c[0]-b[0]),h=c[0]-b[0]
   const m=(c[k]-a[k])/((c[0]-a[0])||1)*h,n=(d[k]-b[k])/((d[0]-b[0])||1)*h,u=t*t,w=u*t
   return b[k]*(2*w-3*u+1)+m*(w-2*u+t)+c[k]*(3*u-2*w)+n*(w-u)
 }
 return rows.at(-1)[k]
}
const bump=(x,m,s)=>exp(-(Math.pow(((x-m)/s),2)))
// ---------------------------------------------------------------- heads, one unit from chin to crown
// height, half width, front, back
const SKULLS={
 man:[[-.5,.07,.24,.02],[-.465,.15,.325,-.05],[-.39,.215,.348,-.14],[-.3,.262,.335,-.22],[-.2,.292,.352,-.29],[-.1,.318,.358,-.34],[.02,.335,.362,-.39],[.12,.338,.35,-.41],[.2,.338,.372,-.42],[.3,.322,.352,-.41],[.39,.265,.28,-.35],[.465,.15,.14,-.22],[.5,.03,-.01,-.07]],
 lady:[[-.5,.055,.25,.05],[-.465,.115,.315,-.03],[-.39,.172,.33,-.12],[-.3,.225,.322,-.2],[-.2,.265,.34,-.28],[-.1,.298,.347,-.33],[.02,.318,.352,-.38],[.12,.322,.342,-.4],[.2,.322,.358,-.41],[.3,.31,.34,-.4],[.39,.255,.27,-.34],[.465,.145,.13,-.21],[.5,.03,-.01,-.07]],
 old:[[-.5,.06,.27,.02],[-.465,.125,.35,-.05],[-.39,.17,.362,-.13],[-.3,.208,.33,-.21],[-.2,.238,.332,-.28],[-.1,.285,.34,-.33],[.0,.315,.348,-.38],[.12,.315,.335,-.41],[.2,.318,.372,-.42],[.32,.318,.372,-.42],[.42,.27,.3,-.36],[.485,.15,.15,-.22],[.52,.03,0,-.07]],
 gaunt:[[-.5,.1,.27,.02],[-.465,.18,.34,-.05],[-.39,.235,.355,-.14],[-.3,.255,.325,-.22],[-.2,.262,.33,-.29],[-.1,.305,.345,-.34],[.02,.345,.358,-.39],[.12,.34,.336,-.41],[.2,.348,.388,-.42],[.3,.335,.36,-.41],[.39,.275,.285,-.35],[.465,.155,.14,-.22],[.5,.03,-.01,-.07]],
 ape:[[-.5,.1,.2,-.02],[-.46,.19,.29,-.1],[-.38,.265,.33,-.2],[-.28,.315,.345,-.28],[-.16,.345,.34,-.35],[-.04,.365,.33,-.39],[.08,.37,.32,-.41],[.18,.365,.33,-.42],[.28,.34,.3,-.4],[.38,.275,.23,-.34],[.465,.155,.1,-.22],[.5,.03,-.02,-.07]]
}
const NOSE={man:[1,.0],lady:[.72,-.012],old:[1.28,.05],gaunt:[1.02,.012],ape:[0,0]}
/** Where the skin is, for an angle round the head and a height. */
function skin(kind,a,y){
 const S=SKULLS[kind],w=column(S,y,1),f=column(S,y,2),b=column(S,y,3),z0=f*.42+b*.58,p=.9
 const u=sin(a),v=cos(a),x=w*sign(u)*pow(abs(u),p),d=v>0?f-z0:z0-b
 let z=z0+d*sign(v)*pow(abs(v),p),tone=1
 if(v>.05){
   const ax=abs(x)
   if(kind==='ape'){
     // The muzzle: a broad soft snout, low brow, two slit nostrils, a long mouth.
     const m=exp(-(Math.pow((x/.215),4)))*soft(-.5,-.33,y)*(1-soft(-.12,.06,y));z+=.15*m
     z+=.055*bump(y,.185,.045)*bump(ax,.12,.13)-.05*bump(y,.07,.07)*bump(ax,.13,.075)
     z+=.035*bump(y,-.02,.07)*bump(x,0,.07)
     tone-=.55*bump(y,-.262+.9*x*x,.016)*soft(.24,.17,ax)+.6*bump(y,-.075,.022)*bump(ax,.045,.018)
     tone-=.2*bump(y,.075,.06)*bump(ax,.13,.085)
   }else{
     const [n,hook]=NOSE[kind]
     // Bridge, tip and wings; sockets; brow; cheek; the groove over the lip.
     const long=y<-.085?soft(-.135,-.085,y):y<.14?mix(1,.12,soft(-.085,.16,y)):.12*soft(.24,.14,y),wide=mix(.055,.032,soft(-.08,.1,y))
     z+=(.118*n*long+hook*bump(y,.035,.05))*exp(-(Math.pow((x/wide),2)))
     z+=.03*n*bump(y,-.082,.028)*bump(ax,.052,.02)
     const deep=kind==='gaunt'?.056:kind==='old'?.042:.034
     z-=deep*bump(y,.082,.052)*bump(ax,.135,.07)
     z+=(kind==='lady'?.004:.018)*bump(y,.165,.035)*bump(ax,.12,.12)
     z+=.016*bump(y,-.02,.06)*bump(ax,.21,.06)
     if(kind==='gaunt'||kind==='old')z-=.028*bump(y,-.19,.08)*bump(ax,.2,.05)
     tone-=(kind==='gaunt'?.6:kind==='old'?.42:.32)*bump(y,.078,.05)*bump(ax,.135,.075)*(kind==='lady'?.6:1)
     // Blood under the skin: cheeks, the end of the nose, the chin. Tired grey under an old eye.
     tone-=.17*bump(y,-.075,.06)*bump(ax,.2,.065)+.15*bump(y,-.085,.03)*bump(x,0,.05)+.08*bump(y,-.4,.05)*bump(x,0,.09)
     if(kind==='old'||kind==='gaunt')tone-=.34*bump(y,.022,.026)*bump(ax,.125,.055)
     tone+=.05*bump(y,.27,.09)*bump(x,0,.16)+.03*sin(x*31+y*13)*sin(y*37-x*11)
     tone-=.42*bump(y,-.112,.014)*bump(ax,.032,.022)+.12*bump(y,-.165,.03)*bump(x,0,.03)+.2*bump(y,-.3,.03)*bump(x,0,.12)
     if(kind==='old'||kind==='gaunt')tone-=.2*bump(ax,.125+.25*max(0,-.08-y),.018)*soft(-.27,-.12,y)*(1-soft(-.1,-.05,y))+.14*bump(y,.27,.012)*soft(.24,.15,ax)
   }
 }
 tone-=.3*soft(-.36,-.5,y)*(v>0?1:.4)+.12*soft(.2,-.4,v)
 return [x,y,z,clamp(tone,.2,1.2),z0]
}
const head=kind=>die(round(46,40,(a,v)=>{const p=skin(kind,a,mix(kind==='old'?-.5:-.5,kind==='old'?.52:.5,v));return p.slice(0,4)},.42))
/** Something worn on the head: `rule` says how far it stands off the skin at each place (below nought it sinks out of sight). */
function worn(kind,nu,nv,rule,lo=-.5,hi=.5,front=.3){
 return round(nu,nv,(a,v)=>{
   const y=mix(lo,hi,v),p=skin(kind,a,clamp(y,-.5,SKULLS[kind].at(-1)[0])),[off,tone=1,dy=0,dz=0]=rule(a,y,p),up=.75*(y)
   const l=hypot(p[0],up,p[2]-p[4])||1
   return [p[0]*(1+off/l),y+up*off/l+dy,p[4]+(p[2]-p[4])*(1+off/l)+dz,tone,off<-.012]
 },front) // the last word: sunk under the skin, so nobody sees it
}
const table=(rows,x)=>column(rows,x,1)
const strands=(a,y,n=26,k=.012)=>k*(sin(a*n+sin(y*9)*1.4)+.5*sin(a*n*2.3+y*14))
const HAIRLINE=[[0,.3],[.5,.31],[.85,.27],[1.05,.1],[1.25,-.05],[1.5,-.1],[1.9,-.32],[PI,-.4]]
const BEARD=[[0,-.285],[.3,-.27],[.45,-.12],[.75,-.14],[1.05,-.05],[1.25,.1],[1.42,.05],[1.6,-.5],[PI,-.9]]
const hair=(kind,thick,line=HAIRLINE,wave=.012)=>()=>die(worn(kind,64,30,(a,y)=>{
   const g=soft(-.03,.035,y-table(line,abs(a)));return [mix(-.06,thick+strands(a,y,26,wave),g),mix(.6,.86+.2*sin(a*26+sin(y*9)*1.4),g)]},-.45,SKULLS[kind].at(-1)[0],.1))
/** A beard that keeps to the jaw and then hangs. */
const beard=(kind,thick,drop,point=.5)=>()=>die(worn(kind,60,30,(a,y)=>{
   const g=soft(-.03,.03,table(BEARD,abs(a))-y),lip=bump(abs(a),0,.32)*bump(y,-.235,.03),low=soft(-.18,-.5,y)*soft(1.15,.2,abs(a))
   return [mix(-.05,thick+strands(a,y,30,.013),max(g-lip,0)),.8+.24*sin(a*30+y*8),-drop*low*g*(1-point*(abs(a)/1.2)),.05*low*g]},-.5,.15,.4))
const HEART=(x,y)=>{const ax=abs(x),e=1-hypot((ax-.125)/.155,(y-.085)/.15),m=1-hypot(x/.25,(y+.27)/.25),c=1-hypot(x/.17,(y+.02)/.16);return max(e,m,c)}
const curl=(pts)=>t=>{const n=pts.length-1,i=min(n-1,floor(t*n)),k=t*n-i,a=pts[max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[min(n,i+2)];return b.map((q,j)=>.5*(2*q+(c[j]-a[j])*k+(2*a[j]-5*q+4*c[j]-d[j])*k*k+(3*q-a[j]-3*c[j]+d[j])*k*k*k))}
// ---------------------------------------------------------------- bodies: height above the belt, half width, front, back
const BODIES={
 man:[[-.12,.29,.19,-.19],[.05,.3,.2,-.185],[.2,.295,.2,-.175],[.36,.315,.212,-.18],[.55,.385,.24,-.21],[.72,.408,.262,-.235],[.88,.424,.252,-.24],[.99,.402,.21,-.225],[1.07,.325,.158,-.19],[1.15,.2,.115,-.14],[1.24,.12,.09,-.105]],
 // A fighter: the chest is half again as wide as the waist.
 hero:[[-.12,.275,.2,-.195],[.05,.262,.198,-.185],[.2,.258,.2,-.18],[.36,.29,.222,-.19],[.52,.36,.262,-.222],[.68,.415,.295,-.25],[.84,.442,.292,-.262],[.97,.432,.245,-.25],[1.06,.36,.182,-.215],[1.15,.23,.13,-.165],[1.24,.14,.105,-.12]],
 lady:[[-.12,.31,.2,-.21],[.05,.29,.19,-.19],[.2,.24,.165,-.155],[.34,.23,.165,-.15],[.5,.275,.22,-.17],[.64,.32,.285,-.19],[.78,.345,.255,-.2],[.92,.345,.19,-.19],[1.01,.31,.145,-.17],[1.1,.18,.1,-.13],[1.24,.092,.075,-.085]]
}
const trunk=(kind,rule=()=>[0,1],nu=40,nv=30)=>()=>die(round(nu,nv,(a,v)=>{
 const S=BODIES[kind],y=mix(-.12,1.24,v),w=column(S,y,1),f=column(S,y,2),b=column(S,y,3),z0=(f+b)/2,p=.86,s=sin(a),c=cos(a)
 const x=w*sign(s)*pow(abs(s),p),z=z0+(f-z0)*sign(c)*pow(abs(c),p),[off,tone=1]=rule(x,y,z,a),l=hypot(x,z-z0)||1
 return [x*(1+off/l),y,z0+(z-z0)*(1+off/l),tone]},.15))
const folds=(x,y,z,a)=>{
 const pull=.017*sin(a*13+sin(y*4)*1.2)*soft(.62,.06,y),drag=.013*sin(y*23+abs(x)*15+sin(a*3))*bump(y,.62,.34)*soft(.08,.3,abs(x)),g=pull+drag
 return [g,.84+11*g-.2*bump(y,.02,.07)-.16*soft(.3,.44,abs(x))*bump(y,.72,.2)]
}
// A bronze breastplate beaten to the shape of the chest.
const plate=(x,y,z,a)=>{
 const f=z>0?1:0,ax=abs(x),pec=f*exp(-(Math.pow(((ax-.17)/.15),2))-(Math.pow(((y-.79)/.13),2))),row=f*bump(ax,.075,.06)*soft(.12,.2,y)*soft(.66,.58,y)*pow(abs(sin((y-.02)*PI/.155)),.6)
 return [.035+.05*pec+.022*row+.05*soft(.03,-.12,y),1-.35*f*bump(y,.655,.02)*soft(.36,.28,ax)-.28*f*bump(x,0,.014)*soft(.1,.2,y)*soft(1,.9,y)-.2*bump(y,1.07,.02)]
}
const mail=(x,y,z,a)=>{const i=Math.round(a*46/TAU*1.0+.5*(Math.round(y*34)%2)),j=Math.round(y*34);return [.03+.007*((i+j)&1)+.01*sin(a*5+y*6),((i+j)&1?1.0:.7)*(1-.25*bump(y,.02,.08))]}
// Scales of gold laid over each other like tiles.
const scales=(x,y,z,a)=>{const j=floor(y*15),i=a*15/TAU*1.6+.5*(j&1),u=i-floor(i)-.5,v=y*15-j;return [.03+.02*(1-v)*(1-u*u*3),mix(1.12,.2,soft(.5,.95,v))*(1-.62*pow(2*abs(u),4))]}
// ---------------------------------------------------------------- limbs: from the far end (-.5) to the near end (+.5), in metres across
const limb=(rows,rule=null,nu=18,nv=14,ends=false)=>()=>die(round(nu,nv,(a,v)=>{
 const q=v-.5,y=ends?q*(1.25-q*q):q,w=column(rows,y,1),f=column(rows,y,2),b=column(rows,y,3),z0=(f+b)/2,[off,tone]=rule?rule(a,y):[0,1]
 return [(w+off)*sin(a),y,z0+((f-b)/2+off)*cos(a),tone]}))
// Bare arms and legs: the sides fall into shade, so the round of the muscle shows.
const round2=(a,y)=>[.006*cos(a*3+y*5),1.02-.2*pow(abs(sin(a)),3)-.08*bump(y,-.02,.05)]
const furry=(a,y)=>[.012*grain(floor(a*7),floor(y*22)),.62+.55*grain(floor(a*9),floor(y*17))]
const wound=(a,y)=>{const t=(y+.055*sin(y*10+.6))*5+a/TAU,u=t-floor(t),k=.25+.75*soft(.22,.46,abs(y));return [.014*k*(1-u),1-.42*k*u*u-.05*sin(y*7)]}
const pleats=(k,s)=>(a,y)=>[s*sin(a*k+y*9),.92+.1*sin(a*k+y*9)]
// A sleeve bunches where the arm bends and hangs smooth above it.
// Cloth folds where a joint bends and hangs smooth between: each fold has its own place, depth, width and side, so no two are alike.
const crease=(deep,list)=>(a,y)=>{let g=0;for(const [at,k,wide,turn,tilt=.03] of list)g+=k*exp(-(Math.pow(((y-at-tilt*sin(a+turn))/wide),2)))*(.62+.38*cos(a-turn));return [deep*g+.004*sin(a*2+y*3),.95+(g<0?.42:.1)*g]}
const ELBOW=[[-.47,-1,.026,0],[-.405,1,.04,.6],[-.34,-.9,.024,1.4],[-.26,.55,.05,2.4],[-.19,-.35,.03,3.1],[.24,-.35,.05,3.1,.12],[.36,.4,.06,2.9,.12]]
const KNEE=[[-.465,-1,.027,.3],[-.39,1,.042,1],[-.325,-.85,.026,2],[-.235,.45,.05,3.2],[.3,-.45,.034,2.6,.08],[.385,.7,.045,1.6,.06],[.455,-.85,.028,.5]]
const BOOT=[[.44,-.7,.03,.4],[.36,.5,.045,1.2],[-.27,-.6,.026,2.2],[-.34,.8,.036,1.1],[-.41,-1,.026,.2]]
const UPPER=[[-.5,.085,.092,-.085],[-.3,.1,.122,-.1],[-.05,.12,.152,-.12],[.2,.132,.15,-.138],[.42,.133,.139,-.136],[.5,.119,.122,-.12]],FORE=[[-.5,.066,.06,-.064],[-.3,.076,.068,-.076],[.05,.108,.095,-.112],[.28,.114,.1,-.118],[.5,.09,.086,-.09]]
// ---------------------------------------------------------------- cloth
const hang=(o)=>()=>die(sheet(o.nu??37,o.nv??14,(u,v)=>{
 // Half of a skirt: it wraps a little past the side seams, so two of them close.
 const a=mix(-(o.wrap??1.95),o.wrap??1.95,u),low=1-v,n=o.folds??8,w=(o.fold??.035)*low*sin(a*n),r=mix(1,o.flare??1.45,pow(low,.8))
 const [tone=1,drop=0]=o.paint?.(a,v,u)??[]
 return [(.335*r+w)*sin(a),-low*(1+drop),(.235*r*(o.deep??1)*(1+(o.stride??0)*pow(low,.6))+w)*cos(a)-.02,tone*(.84+(.1+.2*low)*sin(a*n))*(o.hem&&v<.1?o.hem:1)]
},.018,.42))
const stripes=(a,v)=>{const w=sin(v*19+1.7*sin(a*2.3)+.9*sin(a*5+v*6)),e=abs(sin(a*1.55+v*1.3));return [w>.32+.5*e?.13:1,.05*sin(a*7)]}
const strips=a=>{const k=abs(((a*4.2/PI*2)%1+1)%1-.5);return [k>.4?.25:1,k>.4?-.06:.02]}
const ragged=(a,v,u)=>{const t=v<.02?1:0;return [.82+.3*grain(floor(a*6),floor(v*7)),t*(.26*grain(floor(u*18),3)-.12)]}
const fallen=(o,off=0)=>(u,v)=>{
 // A cloak: gathered over the shoulders, opening as it falls. The front edges lie on the collar bones.
 const t=u*2-1,low=1-v,a=t*mix(o.top??1.95,o.bottom??1.45,soft(0,.4,low)),r=mix(o.neck??.41,o.wide??.86,pow(low,.62))-off,n=o.folds??11,w=(o.fold??.06)*pow(low,.7)*sin(t*n+low*1.2)
 const [tone=1,drop=0]=o.paint?.(t,v)??[],over=soft(.16,0,low)
 return [(r*(1+.28*over)+w)*sin(a),-low*(1+drop)-.10*over*abs(sin(a)),-(r*mix(.72,.6,low)+w)*cos(a),tone*(.8+(o.rib??.28)*sin(t*n+low*1.2)*pow(low,.4))*(v<.05&&o.hem?o.hem:1)]
}
const drape=(o)=>()=>die(sheet(o.nu??41,o.nv??18,fallen(o),.024,o.inside??.6))
const wings=(t,v)=>[1,v<.02?-.12*pow(abs(sin(t*PI*2.5)),1.4)+.02:0]
const BAT={wide:1.12,bottom:1.62,folds:7.5,fold:.13,rib:.42,nu:61,nv:22,paint:wings,inside:1.2}
const letter=(front)=>{
 // N, cut from three strokes, lying on the waving flag.
 const at=(p,y)=>{const x=front?p:1.3-p;return [x,y,wave(x)+(front?.022:-.034),1]},quad=(p)=>{const nu=9;return sheet(nu,16,(u,v)=>{const l=[mix(p[0][0],p[1][0],u),mix(p[0][1],p[1][1],u)],h=[mix(p[3][0],p[2][0],u),mix(p[3][1],p[2][1],u)];return at(mix(l[0],h[0],v),mix(l[1],h[1],v))},.004,1)}
 const y0=-.27,y1=.27,a=.36,b=.94,w=.13
 return join(quad([[a,y0],[a+w,y0],[a+w,y1],[a,y1]]),quad([[b-w,y0],[b,y0],[b,y1],[b-w,y1]]),quad([[b-w*1.15,y0],[b,y0],[a+w*1.15,y1],[a,y1]]))
}
const wave=x=>.055*sin(x*6.2)*soft(0,.35,x)
const cloth=()=>sheet(33,9,(u,v)=>{const x=u*1.3,y=(v-.5)*.86;return [x,y-.05*u*u,wave(x),.9+.12*cos(x*6.2)]},.012,1)
const disc=(rows,nu=40,rule=null)=>()=>die(round(nu,rows.length,(a,v)=>{const [r,z,t=1]=rows[Math.round(v*(rows.length-1))];const s=rule?rule(a,r):1;return [r*sin(a),r*cos(a)*-1,z,t*s]}))
const PLUME=curl([[.1,.36,.36],[.15,.72,.4],[.24,1.12,.2],[.34,1.34,-.25],[.44,1.3,-.8],[.52,1.08,-1.25]])
export const figures={
 // heads
 man:()=>head('man'),lady:()=>head('lady'),old:()=>head('old'),gaunt:()=>head('gaunt'),
 ape:()=>die(worn('ape',56,40,(a,y)=>[.012*sin(a*31+y*20)*sin(y*47+a*5),.8+.32*grain(floor(a*20),floor(y*26))],-.5,.5,.2)),
 mask:()=>die(worn('ape',64,52,(a,y,p)=>{const g=soft(-.02,.07,p[2]>0?HEART(p[0],y):-1);return [mix(-.05,.02,g),p[3]*(.78+.22*soft(.0,.2,HEART(p[0],y)))]},-.5,.42,.45)),
 apeears:()=>die(pair(join(ball(.41,.06,-.05,.1,.25,.2),ball(.425,.055,-.02,.08,.16,.12,.5)))),
 tufts:()=>die(pair(join(...[0,1,2,3,4].map(k=>rope(7,7,t=>[mix(.3,.47+.02*k,t),mix(-.02-.075*k,-.09-.11*k,t),mix(.13,.02,t),mix(.075,.004,t),.8+.15*(k&1)]))))),
 ears:()=>die(pair(ball(.338,.02,-.06,.06,.2,.13,.95))),
 points:()=>die(pair(rope(8,8,t=>[mix(.33,.4,t),mix(-.06,.24,t),mix(-.03,-.12,t),mix(.055,.006,t*t),1]))),
 eyes:()=>die(pair(ball(.132,.083,.292,.125,.078,.09))),
 irises:()=>die(pair(ball(.127,.083,.325,.056,.062,.034))),
 pupils:()=>die(pair(ball(.124,.083,.341,.027,.031,.02,1,10,7))),
 apeeyes:()=>die(pair(ball(.13,.082,.292,.15,.115,.1))),
 apeirises:()=>die(pair(ball(.125,.082,.334,.052,.06,.03))),
 lids:()=>die(pair(join(rope(8,9,t=>[mix(.066,.205,t),.098+.034*sin(t*PI)-.012*t,.336-.05*t,.017+.008*sin(t*PI)]),rope(7,9,t=>[mix(.075,.198,t),.066-.03*sin(t*PI),.33-.05*t,.009+.005*sin(t*PI)])))),
 lashes:()=>die(pair(rope(7,10,t=>[mix(.06,.232,t),.104+.036*sin(t*PI)+.012*t,.352-.075*t*t,.012+.006*t]))),
 brows:()=>die(pair(rope(8,9,t=>[mix(.045,.235,t),.176+.03*sin(t*PI*.8)-.02*t,.402-.08*t*t,(.03-.017*t)*(.6+.4*min(1,t*5))]))),
 fine:()=>die(pair(rope(7,9,t=>[mix(.05,.22,t),.185+.035*sin(t*PI*.8)-.01*t,.375-.075*t*t,.013-.007*t]))),
 thick:()=>die(pair(rope(9,10,t=>[mix(.02,.25,t),.17+.05*sin(t*PI*.75)-.015*t+.004*sin(t*20),.412-.08*t*t,.042-.024*t]))),
 lips:()=>die(join(rope(7,11,t=>[mix(-.092,.092,t),-.208+.008*cos((t-.5)*TAU*1.5),.372-.03*Math.pow((2*t-1),2),.004+.018*sin(t*PI)]),rope(7,11,t=>[mix(-.086,.086,t),-.236-.012*sin(t*PI),.369-.03*Math.pow((2*t-1),2),.004+.023*sin(t*PI),1.12]))),
 fangs:()=>die(pair(rope(6,6,t=>[.047,mix(-.212,-.29,t),.392-.012*t,mix(.016,.002,t)]))),
 teeth:()=>die(join(...[-2,-1,0,1,2].map(k=>ball(k*.027,-.222,.385-.006*k*k,.026,.034,.02)))),
 // hair
 short:hair('man',.055),swept:hair('old',.05,[[0,.43],[.2,.49],[.55,.5],[.85,.42],[1.02,.22],[1.18,.0],[1.45,-.1],[1.9,-.36],[PI,-.44]],.016),
 parted:hair('lady',.05,[[0,.34],[.25,.36],[.6,.22],[.95,.06],[1.2,-.2],[1.5,-.4],[1.9,-.5],[PI,-.5]]),
 wild:hair('gaunt',.075,[[0,.3],[.35,.33],[.7,.2],[.95,.02],[1.15,-.25],[1.5,-.45],[1.9,-.5],[PI,-.5]],.02),
 beard:beard('man',.05,.13),great:beard('man',.075,.38,.75),trim:beard('man',.035,.07),
 tash:()=>die(pair(rope(8,10,t=>[mix(.008,.165,t),-.155-.055*t*t,.415-.075*t,(.034-.028*t)*(.7+.3*min(1,t*4))]))),
 // The Count's: long, white, and it falls past the corners of the mouth.
 long:()=>die(pair(rope(9,16,(p=>t=>{const q=p(t);return [q[0],q[1],q[2],.05*pow(1-t,.55)*(.65+.35*min(1,t*5))+.006,.86+.14*sin(t*40)]})(curl([[.005,-.14,.42],[.09,-.165,.415],[.18,-.25,.36],[.225,-.38,.325],[.235,-.55,.33]]))))),
 // Long hair that hangs from the crown: a curtain behind and two locks in front of the shoulders.
 curtain:()=>die(sheet(49,18,(u,v)=>{const t=u*2-1,low=1-v,a=t*mix(1.75,1.3,low),r=mix(.34,.43,soft(0,.5,low)),n=sin(t*34+low*3)*.5+sin(t*61-low*5)*.3,w=.02*n*soft(0,.2,low);return [(r+w)*sin(a),-low*(1+.09*sin(t*23)+.05*sin(t*51))+.12,-(r*.95+w)*cos(a)-.03,.8+.3*n]},.03,.55)),
 locks:()=>die(pair(join(...[0,1,2].map(k=>rope(8,14,t=>[.3+.035*k+.05*sin(t*5+k)*t,mix(.16,-.98-.1*k,t),mix(.1-.07*k,.22-.05*k,soft(.2,.7,t))+.03*sin(t*7+k*2),.066*(1-t*t*.86)*(.5+.5*min(1,t*6)),.8+.2*((k+floor(t*13))&1)]))))),
 // hats and helmets
 fillet:()=>die(worn('ape',64,9,(a,y)=>{const t=(y-.27)/.06;return [.055*sqrt(max(0,1-t*t))-.004+.02*bump(abs(a),0,.16),.86+.2*bump(t,.2,.5)]},.21+0,.33,.1)),
 knot:()=>die(pair(rope(9,18,t=>{const a=t*5.2;return [.012+.062*(1-cos(a))*(1-.12*a)*.8,.31+.075*sin(a)*(1-.1*a)+.03*t,.372-.02*t,.02]}))),
 corinth:()=>die(worn('man',80,48,(a,y,p)=>{
   // One sheet of bronze: eyes and mouth are the only way in.
   const x=abs(p[0]),f=p[2]>.08&&cos(a)>0,eye=1-hypot((x-.13)/.085,(y-.085)/.055),slit=(1-soft(.012,.03,x-mix(.075,.018,soft(-.5,-.06,y))))*(1-soft(.0,.05,y-.03)),open=f?max(soft(-.05,.12,eye),slit*(x>.026||y<-.13?1:0)):0
   const rim=f?bump(open,.4,.3):0,low=soft(-.32,-.5,y)
   return [mix(.075+.03*rim+.05*low*(cos(a)<0?1.6:.4),-.07,open),.92+.3*rim-.18*bump(y,.27,.012)]},-.56,.5,.42)),
 crest:()=>die(join(round(20,44,(a,v)=>{const g=mix(-.62,2.72,v),k=.5+.5*abs(cos(a)),R=mix(.5,.9+.02*sin(v*150),(cos(a)+1)/2),w=mix(.028,.07,(cos(a)+1)/2)*sin(a)*1.0;return [w*(.9+.25*sin(v*150)),.02+R*cos(g-.62)*.92,R*sin(-(g-.62))*1.02-.05,(.62+.38*(cos(a)+1)/2)*(.86+.2*sin(v*150))*k*1.1]}))),
 ridge:()=>die(round(12,36,(a,v)=>{const g=mix(-.6,2.7,v)-.62;return [.035*sin(a),(.545+.045*cos(a))*cos(g)*.92+.02,-(.545+.045*cos(a))*sin(g)*1.02-.05,1]})),
 helm:()=>die(join(worn('man',56,26,(a,y)=>[mix(-.06,.07+.02*bump(y,.2,.03),soft(-.02,.02,y-.17)),1-.25*bump(abs(sin(a*2)),0,.12)*soft(.18,.24,y)],.05,.5,.1),
   ...[rope(8,14,t=>[0,mix(.22,.0,t),mix(.43,.505,soft(.2,.9,t)),mix(.045,.03,t),1.1])],pair(sheet(9,14,(u,v)=>{const a=mix(.95,1.62,u),y=mix(-.4,.24,v),p=skin('man',a,y),k=1.0+.2*soft(0,.2,v),l=.085;return [p[0]*(1+l/.3)*k*.92,y-.05*sin(u*PI)*(1-v),p[2]+(p[2]-p[4])*.22,.92+.16*bump(u,.5,.4)]},.03,.5)))),
 // The boar that stands over the warrior's helmet.
 boar:()=>die(join(ball(0,.625,-.03,.15,.17,.42),ball(0,.63,.2,.12,.13,.2),ball(0,.605,.32,.065,.065,.1,.8),round(8,16,(a,v)=>[.02*sin(a),.69+.075*sin(v*PI)*(.6+.4*abs(sin(v*30)))+.02*cos(a),mix(-.25,.2,v),.7]),pair(rope(6,7,t=>[.05+.02*t,mix(.585,.66,t),mix(.3,.33,t),mix(.014,.003,t),1.6])),...[-.16,.1].flatMap(z=>[pair(rope(6,4,t=>[.045,mix(.57,.5,t),z,.024,.8]))]))),
 bycocket:()=>die(join(worn('man',56,18,(a,y)=>{const c=cos(a),p=soft(.2,.5,y);return [mix(.07,.1,p),.9+.12*sin(a*3+y*8),.2*p*(.6-.5*c)+.02,-.10*p]},.2,.5,.1),
   sheet(57,7,(u,v)=>{const a=mix(-PI,PI,u),c=cos(a),r=mix(.41,.63+.34*pow(max(0,c),3),v),back=soft(.35,-.55,c);return [r*sin(a)*.9,.215+v*mix(-.045,.30,back)*(1)+.05*v*abs(sin(a)),r*c*1.04-.02,.95-.25*v*back]},.024,.7))),
 feather:()=>die(join(sheet(9,20,(u,v)=>{const t=v,x=(u-.5)*.24*pow(sin(min(1,t*1.08+.03)*PI),.6)*(1+.12*sin(t*60)*abs(u-.5)*2);return [x*.35,t*1.02,-.62*t*t+x*.95,.72+.4*abs(u-.5)*2]},.012,1),rope(6,12,t=>[0,1.03*t,-.62*t*t,.014*(1.2-t),.5]))),
 hoodcape:()=>die(sheet(53,10,(u,v)=>{const a=mix(-PI,PI,u),low=1-v,r=mix(.17,.66,pow(low,.75));return [r*sin(a),-low*.42-.1*low*abs(sin(a))-(v<.03?.07*abs(((u*16)%1)-.5)*2:0),r*.74*cos(a)-.02,.9+.12*sin(a*7)*low]},.02,.6)),
 mantle:()=>die(sheet(61,10,(u,v)=>{const a=mix(-2.65,2.65,u)+PI,low=1-v,r=mix(.2,.62,pow(low,.75));return [r*sin(a),-low*.42-.1*low*abs(sin(a))-(v<.03?.2*grain(floor(u*21),2)-.04:0),r*.74*cos(a)-.02,(.8+.3*grain(floor(u*14),floor(v*4)))]},.02,.6)),
 // Two long phoenix plumes that stand up from the brow and sweep back.
 plumes:()=>die(pair(join(...[sheet(7,30,(u,v)=>{const p=PLUME(v),w=(u-.5)*.15*pow(sin(min(1,v*.93+.05)*PI),.55)*(1+.22*sin(v*70)*abs(u-.5)*2);return [p[0]+w*.8,p[1]+w*.25,p[2]+w*.5,.66+.5*(1-abs(u-.5)*2)+(v>.86?.35:0)]},.014,.9),rope(6,20,t=>[...PLUME(t),.016*(1.15-t),.55])]))),
 kepi:()=>die(join(worn('man',56,20,(a,y)=>{const t=soft(.24,.5,y);return [.075+.05*soft(.3,.42,y)*(1-soft(.44,.5,y)),y<.3?.55:1,.03*t,0]},.2,.5,.1),
   sheet(25,6,(u,v)=>{const a=mix(-1.15,1.15,u),r=mix(.4,.62,v*cos(a*1.2)*.9+.0);return [r*sin(a)*.94,.235-.075*v*cos(a),r*cos(a)*1.03-.015,.5]},.03,.6))),
 badge:()=>die(((s)=>join(...[[-.05,-.055,-.05,.055],[.05,-.055,.05,.055],[-.05,.055,.05,-.055]].map(([a,b,c,d])=>rope(6,4,t=>[s*mix(a,c,t),.375+s*mix(b,d,t),.435-.5*(mix(b,d,t)*s),.014*s]))))(1.35)),
 veil:()=>die(join(worn('lady',56,22,(a,y)=>{const g=soft(-.03,.03,y-table([[0,.33],[.35,.34],[.7,.24],[1,.02],[1.2,-.3],[1.4,-.5],[PI,-.55]],abs(a)));return [mix(-.08,.085+.008*sin(a*19),g),.9+.14*sin(a*19)]},-.5,.5,.1))),
 diadem:()=>die(join(rope(9,44,t=>{const a=mix(-1.75,1.75,t),p=skin('lady',a,.3);return [p[0]*1.31,.29+.055*cos(a),p[4]+(p[2]-p[4])*1.29,.024]}),...[-3,-2,-1,1,2,3].map(k=>{const a=k*.36,p=skin('lady',a,.3);return ball(p[0]*1.36,.375-.012*k*k+.02,p[4]+(p[2]-p[4])*1.32,.05,.1,.05,1.1,10,7)}))),
 crescent:()=>die(round(12,30,(a,v)=>{const g=mix(-2.35,2.35,v),w=.052*sin(v*PI)+.002;return [(.135+w*sin(a))*sin(g),.545-(.135+w*sin(a))*cos(g),.4+.026*cos(a)*sin(v*PI),1]})),
 drop:()=>die(ball(0,.3,.425,.075,.1,.05)),
 hoops:()=>die(pair(rope(7,18,t=>{const a=t*TAU*.94+.3;return [.345,-.13+.075*cos(a),.0+.06*sin(a),.013]}))),
 // bodies
 chest:trunk('man',folds),bust:trunk('lady',folds),bare:trunk('man',(x,y,z,a)=>{const [o,t]=plate(x,y,z,a);return [(o-.035)*.95,1-1.5*(1-t)-.16*pow(abs(sin(a)),4)]}),scales:trunk('hero',scales,96,62),plate:trunk('hero',plate,48,36),mail:trunk('hero',mail,92,46),
 coat:trunk('man',(x,y,z,a)=>[.045,z>0?1-.55*bump(x,.11-.08*soft(.6,1,y),.012)*soft(1.02,.95,y)-.3*bump(x,-.13-.1*soft(.6,1,y),.01)*soft(.55,.7,y):1]),
 shirt:()=>die(sheet(13,12,(u,v)=>{const y=mix(.62,1.12,v),x=(u-.5)*mix(.05,.36,v);return [x,y,mix(.332,.185,soft(.35,1,v))-.35*x*x,1-.35*bump(x,0,.008)]},.01,1)),
 // limbs

 // From the point of the shoulder up into the neck, as wide there as the arm it meets, so neck, shoulder and arm are one line.
 slope:limb([[-.5,.118,.122,-.12],[-.42,.131,.136,-.133],[-.2,.129,.132,-.134],[.15,.118,.118,-.13],[.5,.098,.1,-.115]],(a,y)=>[0,1-.1*pow(abs(sin(a)),3)],20,8),
 // A short sleeve that ends in a hem above the elbow.
 capsleeve:limb([[.0,.166,.18,-.17],[.03,.174,.188,-.178],[.17,.163,.178,-.168],[.34,.154,.166,-.158],[.46,.144,.15,-.148],[.5,.13,.135,-.132]],(a,y)=>[.007*sin(a*7+y*5)*soft(.4,.02,y),.92+.12*sin(a*7+y*5)*soft(.4,.02,y)-.3*soft(.045,.005,y)],24,12),
 upper:limb(UPPER,round2),fore:limb(FORE,round2),furarm:limb(UPPER,furry,20,24),furfore:limb(FORE,furry,20,24),
 bracer:()=>die(round(20,8,(a,v)=>{const y=mix(-.44,.04,v),e=v<.05||v>.95?.008:0;return [(column(FORE,y,1)+.018+e)*sin(a),y,(column(FORE,y,2)+.018+e)*cos(a),v>.4&&v<.6?.7:1]})),
 gaiter:limb([[-.5,.07,.072,-.072],[-.38,.084,.086,-.09],[-.26,.1,.1,-.115],[.05,.126,.112,-.165],[.25,.138,.122,-.178],[.42,.126,.125,-.14],[.5,.118,.125,-.12]],wound,20,30),
 sleeve:limb([[-.5,.108,.115,-.108],[-.2,.118,.125,-.115],[.1,.124,.135,-.124],[.42,.132,.138,-.134],[.5,.119,.122,-.12]],crease(.02,ELBOW),20,28,true),
 cuff:limb([[-.5,.2,.2,-.26],[-.46,.205,.2,-.27],[-.1,.15,.15,-.19],[.5,.105,.105,-.11]],pleats(6,.012)),
 nape:limb([[-.5,.092,.09,-.09],[-.44,.1,.098,-.098],[0,.107,.107,-.107],[.5,.114,.114,-.114]],(a,y)=>[0,1-.12*pow(abs(sin(a)),3)],18,8),
 straight:limb([[-.5,.092,.09,-.09],[-.44,.1,.098,-.098],[0,.107,.107,-.107],[.5,.114,.114,-.114]],crease(.014,BOOT),20,26,true),
 thigh:limb([[-.5,.11,.122,-.11],[-.36,.128,.15,-.12],[-.1,.158,.19,-.152],[.2,.176,.198,-.178],[.5,.18,.185,-.18]],round2),
 shin:limb([[-.5,.07,.07,-.075],[-.3,.077,.075,-.095],[0,.112,.09,-.155],[.22,.13,.102,-.178],[.4,.115,.108,-.132],[.5,.11,.115,-.11]],round2),
 greave:limb([[-.5,.1,.1,-.09],[-.42,.092,.1,-.095],[0,.122,.13,-.15],[.25,.142,.14,-.17],[.42,.132,.165,-.135],[.5,.11,.15,-.11]],(a,y)=>[.018*bump(a,0,.16),1-.2*bump(abs(a),.35,.08)]),
 trouser:limb([[-.5,.128,.135,-.128],[-.2,.135,.142,-.14],[.2,.15,.156,-.15],[.5,.162,.168,-.162]],crease(.022,KNEE),20,30,true),
 baggy:limb([[-.5,.12,.12,-.12],[-.4,.21,.21,-.21],[-.1,.235,.24,-.235],[.5,.2,.2,-.2]],pleats(7,.016)),
 boot:()=>die(round(22,13,(a,v)=>{const T=[[-.238,.1,.36,-.12],[-.2,.122,.375,-.14],[-.13,.12,.35,-.14],[-.06,.108,.24,-.13],[.0,.1,.14,-.12],[.08,.105,.12,-.115],[.16,.12,.13,-.125]],y=mix(-.238,.16,v),w=column(T,y,1),f=column(T,y,2),b=column(T,y,3),c=(f+b)/2,k=cos(a);return [w*sin(a)*(1+.12*max(0,k)*(y<-.08?1:0)),y+(y<-.1?.03*Math.pow(max(0,k),4):0),c+(f-c)*k,y<-.21?.45:1]})),
 foot:()=>die(join(round(20,11,(a,v)=>{const T=[[-.225,.085,.3,-.11],[-.19,.102,.31,-.125],[-.12,.095,.25,-.12],[-.05,.08,.13,-.105],[.03,.075,.085,-.09],[.12,.075,.075,-.08]],y=mix(-.225,.12,v),w=column(T,y,1),f=column(T,y,2),b=column(T,y,3),c=(f+b)/2;return [w*sin(a),y,c+(f-c)*cos(a),1]}),...[-2,-1,0,1,2].map(k=>ball(k*.038,-.195,.31-.012*k*k*.6,.042,.055,.1,1.05,9,6)))),
 sandal:()=>die(join(round(20,3,(a,v)=>{const c=.1;return [.118*sin(a),mix(-.24,-.2,v),c+.265*cos(a),.7]}),...[.2,.08].map(z=>rope(6,12,t=>{const g=(t-.5)*PI;return [.112*sin(g),-.2+.135*cos(g)*(1-z),z-.03*cos(g),.018]})),rope(6,20,t=>{const g=t*TAU;return [.088*sin(g),-.02,-.012+.1*cos(g),.018]}),rope(6,20,t=>{const g=t*TAU;return [.086*sin(g),.08,.09*cos(g),.018]}))),
 // A closed hand round a shaft that runs along y; the knuckles look along z.
 fist:()=>die(join(ball(0,0,-.045,.13,.235,.12,.8),...[0,1,2,3].map(k=>round(12,8,(a,v)=>{const b=(v-.5)*PI*.99,r=cos(b),z=cos(a)*r,q=.17-.008*k;return [q*.5*sin(a)*r,.078-.052*k+.028*sin(b),.012+.085*z,.98-.42*pow(abs(sin(b)),3)-.16*soft(.55,.95,z)]})),ball(.055,.1,-.02,.075,.075,.15,.92,10,7))),
 // Where the Creature was sewn: thread that crosses a line, on the arm and on the chest.
 stitch:()=>die(join(rope(5,26,t=>{const g=t*TAU;return [.128*sin(g),0,.128*cos(g),.007]}),...Array.from({length:12},(_,k)=>{const g=k*TAU/12;return rope(5,3,t=>[.13*sin(g+.06*(t-.5)),(t-.5)*.085,.13*cos(g+.06*(t-.5)),.0085])}))),
 seam:()=>die(join(...[[[-.27,.98],[0,.76]],[[.27,.98],[0,.76]],[[0,.76],[0,.2]]].flatMap(([p,q])=>{const on=(x,y)=>column(BODIES.man,y,2)-.3*x*x+.03+(y>.6&&y<.95?.012:0),n=q[0]===p[0]?8:6;return [rope(5,8,t=>{const x=mix(p[0],q[0],t),y=mix(p[1],q[1],t);return [x,y,on(x,y),.008]}),...Array.from({length:n},(_,k)=>{const u=(k+.5)/n,x=mix(p[0],q[0],u),y=mix(p[1],q[1],u),dx=q[1]-p[1],dy=p[0]-q[0],l=hypot(dx,dy);return rope(5,3,t=>{const c=(t-.5)*.1,X=x+dx/l*c,Y=y+dy/l*c;return [X,Y,on(X,Y)+.004,.0095]})})]}))),
 // cloth
 robe:hang({wrap:2.15,flare:2.05,folds:11,fold:.05,deep:1.25,stride:.42,hem:.5,nu:61}),skirt:hang({flare:1.42,folds:10,fold:.04,hem:.55,nu:53}),tiger:hang({flare:1.46,folds:5,fold:.025,nu:61,nv:26,paint:stripes}),strips:hang({flare:1.38,folds:0,fold:0,nu:71,nv:9,paint:strips}),
 rags:hang({flare:1.3,folds:8,fold:.04,nu:49,nv:12,paint:ragged}),links:hang({flare:1.3,folds:6,fold:.02,nu:67,nv:20,paint:(a,v)=>[(Math.round(a*18)+Math.round(v*19))&1?1.12:.6]}),
 cloak:drape({hem:.5,nu:57,folds:13}),bat:drape(BAT),
 // The Count's cloak has a red lining and a thin silver edge, so the black keeps its shape at night.
 lining:()=>die(sheet(61,22,fallen(BAT,.045),.008,1)),
 // Down both open edges the cloak is turned back, so the red shows from the side as well.
 facing:()=>die(join(...[0,1].map(k=>sheet(8,22,(u,v)=>{const e=k?u:1-u;return fallen(BAT,mix(mix(.045,-.036,soft(0,.18,e)),-.02,soft(.7,1,e))-.02*sin(e*PI))(k?1.005-.155*e:.155*e-.005,mix(.015,.93,v))},.01,1)))),
 // The hem alone carries a light line, laid into the cloth.
 edging:()=>die(rope(6,90,t=>{const p=fallen(BAT,-.012)(t,0);return [p[0],p[1],p[2],.013,1]})),shreds:drape({wide:.78,nu:57,paint:(t,v)=>[.75+.35*grain(floor(t*9),floor(v*6)),v<.02?.3*grain(floor(t*14),5)-.18:0]}),
 pelt:drape({wide:.72,neck:.42,folds:21,fold:.035,nu:75,nv:26,paint:(t,v)=>[.62+.6*grain(floor(t*30),floor(v*24)),v<.02?.12*grain(floor(t*22),9)-.05:0]}),
 ruff:()=>die(round(48,16,(a,v)=>{const g=v*TAU*.999,R=.44,r=.135*(1+.28*grain(floor(a*9),floor(v*15)));return [(R+r*cos(g))*sin(a)*1.12,1.03+r*sin(g)-.05*abs(sin(a)),(R*.62+r*cos(g))*cos(a)-.02,.62+.55*grain(floor(a*13),floor(v*15))]})),
 collar:()=>die(round(30,8,(a,v)=>{const T=[[0,.25],[.35,.2],[.7,.175],[1,.19]];return [column(T,v,1)*sin(a),1.06+.2*v,column(T,v,1)*.82*cos(a)-.01,1]})),
 sash:()=>die(round(36,9,(a,v)=>{const y=mix(-.1,.1,v);return [.335*sin(a),y,.245*cos(a),.85+.2*sin(v*20+a*3)]})),
 ends:()=>die(join(...[-1,1].map(q=>sheet(5,9,(u,v)=>[q*.06+(u-.5)*.12+q*.09*(1-v),-.85*(1-v),.27+.05*sin(v*6+q)+.02*sin(u*6),.9+.1*sin(u*6)],.015,.8)))),
 buttons:()=>die(pair(join(...[0,1,2,3].map(k=>ball(.12+.03*k,.3+.17*k,[.262,.298,.325,.292][k],.062,.062,.035,1,10,6))))),
 breast:()=>die(join(...[[-.075,-.08,-.075,.08],[.075,-.08,.075,.08],[-.075,.08,.075,-.08]].map(([a,b,c,d])=>rope(6,4,t=>[.245+mix(a,c,t),.86+mix(b,d,t),.308-.12*(mix(a,c,t)+.08)-.1*max(0,mix(b,d,t)),.018])))),
 tail:()=>die(rope(10,30,(p=>t=>{const q=p(t);return [q[0],q[1],q[2],.062*(1-.45*t)*(t>.97?.5:1),.82+.2*(floor(t*30)&1)]})(curl([[0,0,-.18],[0,-.25,-.55],[.05,-.2,-1.0],[.12,.35,-1.3],[.16,1.0,-1.22],[.1,1.35,-.92],[.0,1.25,-.7]])))),
 // things they carry
 dish:disc([[.02,-.055,.6],[.7,-.045,.6],[.97,-.02,.6],[1,0],[.97,.03],[.86,.045],[.6,.13],[.3,.175],[.02,.19]]),
 hoop:()=>die(round(10,65,(a,v)=>{const g=v*TAU;return [(1+.035*cos(a))*sin(g),(1+.035*cos(a))*cos(g),.035*sin(a),1]})),
 planks:disc([[.02,-.045,.6],[.6,-.04,.6],[.96,-.03,.6],[1,0,.9],[.98,.02],[.75,.045],[.5,.06],[.25,.07],[.02,.075]],60),
 star:()=>die(join(...Array.from({length:16},(_,k)=>{const a=k*TAU/16,l=k&1?.62:.9;return rope(4,5,t=>[sin(a)*mix(.14,l,t),cos(a)*mix(.14,l,t),.012,mix(k&1?.045:.075,.003,t)*(1)])}))),
 edge:()=>die(round(8,16,(a,v)=>{const y=v-.5,w=.5*(v>.84?sqrt(max(.0004,(1-v)/.16)):1),c=cos(a),s=sin(a);return [w*sign(s)*pow(abs(s),.8),y,.5*c*(1-.72*exp(-(Math.pow((s/.42),2)))*.55)*(v>.9?(1-v)/.1+.05:1),1-.3*exp(-(Math.pow((s/.3),2)))]})),
 sickle:()=>die(sheet(5,26,(u,v)=>{const g=v*1.05,w=.085*(1+.25*soft(.55,.8,v))*(1-soft(.86,1,v))+.004;return [.0,v-.5,.0-.30*(1-cos(g*1.35))+(u-.5)*w*2,.9+.2*u]},.026,1)),
 leaf:()=>die(round(8,16,(a,v)=>{const T=[[0,.16],[.16,.3],[.34,.5],[.6,.34],[1,.01]],w=column(T,v,1);return [w*sin(a),v-.5,.24*w*cos(a)*2*(1-.55*exp(-(Math.pow((sin(a)/.4),2)))+.2),1]})),
 bow:()=>die(rope(9,34,t=>{const y=(t-.5)*2,q=abs(y);return [0,y,.36*(1-q*q)-.16*soft(.86,1,q)*-1-.1,mix(.05,.016,q)*(q<.12?1.25:1),q<.12?.55:.95]})),
 quiver:()=>die(round(14,8,(a,v)=>[(.1+.025*v)*sin(a),mix(-.5,.5,v),(.085+.02*v)*cos(a),v>.86||v<.12?.5:1])),
 fletch:()=>die(join(...[[-.05,.02],[.05,.03],[0,-.045],[.0,.05],[-.02,-.01]].flatMap(([x,z],k)=>[rope(5,3,t=>[x,.4+.28*t,z,.009,.5]),sheet(3,4,(u,v)=>[x+(u-.5)*.085,.56+.05*k*.4+v*.2-.05*abs(u-.5),z,1],.008,1),sheet(3,4,(u,v)=>[x,.56+.05*k*.4+v*.2-.05*abs(u-.5),z+(u-.5)*.085,.9],.008,1)]))),
 volume:()=>die(join(pair(sheet(9,3,(u,v)=>[u*.4,.0+.06*sin(u*PI)*.4+u*.14,(v-.5)*.56,.7],.03,.6)))),
 pages:()=>die(pair(sheet(13,9,(u,v)=>{const line=abs(((v*9)%1)-.5)>.36&&u>.12&&u<.9&&v>.1&&v<.92?.5:1;return [u*.37,.05+.075*sin(min(1,u*1.15)*PI)*.9+u*.13,(v-.5)*.5,line]},.03,.9))),
 flag:()=>die(cloth()),letterN:()=>die(join(letter(true),letter(false))),
 axe:()=>die(round(4,10,(a,v)=>{const t=v,h=mix(.05,.3,pow(t,1.6));return [.028*(1-t*.85)*sign(sin(a+PI/4)),h*sign(cos(a+PI/4))+.03*t,t*.36+.04*sin(((cos(a+PI/4)>0?1:0))*PI)-.02,t>.8?1.35:1]})),
 branch:()=>die(rope(9,20,t=>[.05*sin(t*7)*(t-.1),t-.5,.045*cos(t*5+1)*t,mix(.4,.62,t)*(1+.22*sin(t*21)),.75+.3*grain(floor(t*20),2)])),
 twigs:()=>die(join(...[[.25,1,.5],[.52,-1,.3],[.7,.6,-.8]].map(([y,x,z])=>rope(6,6,t=>[x*.16*t,y-.5+.16*t,z*.16*t,.026*(1-t*.8),.9])))),
 flame:()=>die(round(12,14,(a,v)=>{const w=pow(sin(min(1,.12+v*.9)*PI),.8)*(1-.35*v)*(1+.16*sin(a*3+v*8));return [.5*w*sin(a)+.1*sin(v*6),v-.12,.5*w*cos(a),1.1-.45*v]})),
 lamp:()=>die(join(round(16,12,(a,v)=>{const T=[[0,.12],[.1,.12],[.2,.045],[.34,.05],[.45,.16],[.6,.21],[.74,.17],[.8,.07],[.92,.055],[1,.02]],r=column(T,v,1);return [r*sin(a),v*.5-.25,r*cos(a),1]}),rope(8,10,t=>[0,.05+.1*t,.17+.26*t,mix(.055,.026,t)]),rope(6,18,t=>{const g=mix(.4,PI*1.5,t);return [0,.05+.13*cos(g),-.2-.13*sin(g),.017]}))),
}
