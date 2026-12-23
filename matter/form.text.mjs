// The law of what is inside a block, written once. The shader runs this text as it stands; form.build.mjs turns the same
// text into form.law.mjs, so the picture and the rules can never disagree. It uses only numbers a phone and a laptop
// both work out the same way: whole numbers to decide, and + - * / and square roots to measure.
//
// Rule: what a block is follows from what is beside it, and how thick it is follows from what it weighs.
// Mass: the few sizes a carpenter, mason, glazier or smith would choose (a 12 cm post, an 8 mm joint, an 18 mm lattice).
//
// Metres from the middle of the block, each -1 to 1. y is up. A `//js` line exists only in JavaScript.
export const PARTS=['air','block','pane','fin','transom','board','post','rail','plank','joist','bar','shingle','rafter','fascia','ridge','horn','paper','lattice','stile','nail','lantern','hoop','cap','cord','stone','coping','flag','jamb','sill','slot glass','bronze','cornice','dentil','seam','spire','ball','plate','rib','flange','web','window','hood','mullion','screen','bezel','lamp','cage','drum','masonry','core','quoin','roll','rim','beam','band','architrave']
const P=Object.fromEntries(PARTS.map((n,i)=>[n.replace(' ','_').toUpperCase(),i]))
export const text=String.raw`
float gD,gG,gV,gT,gLip,gLong,gDeck,gU,gW,gOut,gShare,gRim;
int gP,gI,gOwn,gCut,gFace,gAlso,gAlsoId,gBase,pI,pX,pY,pZ,pN,gK,gArms,gAx,cX,cZ,aE,aW,aS,aN,qA,qB,qC,qD,gQuads,sE,sW,sS,sN,sU,sD,oX,oY,oZ;
float hA,hB,hC,hD,hE,hF,hG,hH,hM;

float sq(float a){return a*a;}
float heavy(int id){int m=id&7;if(m==1)return 2500.;if(m==2)return 380.;if(m==3)return 700.;if(m==4)return 8800.;if(m==5)return 7850.;if(m==7)return 917.;return 2700.;}
int bit(int dx,int dy,int dz){int i=(dx+1)+3*((dz+1)+3*(dy+1));if(i>13)i-=1;return (pN>>i)&1;}
// The nearest of all parts wins.
void put(float d,int part,int id){if(d<gD){gD=d;gP=part;gI=id;}}
// Weigh one part: n pieces of v cubic metres. What is left over becomes the skin.
void spend(int part,int id,float n,float v){
  gV+=n*v*heavy(id)/heavy(pI);
  //js ledger?.push([part,id,n,n*v*heavy(id)])
}
void skin(int id,float area){gT=max(.002,(.08-gV)*heavy(pI)/heavy(id)/area);}
void cover(int part,int id,float area){
  //js if(area>0)ledger?.push([part,id,1,gT*area*heavy(id)])
}
void rest(int part,int id,float area){skin(id,area);cover(part,id,area);}
// A wall and the floor it carries share one skin.
void rests(int part,int id,float area,int floorPart){skin(id,area+gDeck);cover(part,id,area);cover(floorPart,id,gDeck);}
// Detail finer than a pixel is not drawn. How much of the surface it would have covered is told instead.
void unseen(float share,int part,int id){gShare=share;gAlso=part;gAlsoId=id;}
// Inside both. Exact outside, never too long inside.
float both(float a,float b){return min(max(a,b),0.)+sqrt(sq(max(a,0.))+sq(max(b,0.)));}
float all3(float a,float b,float c){return min(max(a,max(b,c)),0.)+sqrt(sq(max(a,0.))+sq(max(b,0.))+sq(max(c,0.)));}
float span(float x,float a,float b){return max(a-x,x-b);}
// No part is drawn thinner than a grain, so a coarse grain fills the block and a fine one leaves the true size.
float thick(float h){return max(h,gG*.5);}
// Where a part of half size h may sit without leaving the block.
float seat(float c,float h){return max(h-1.,min(1.-h,c));}
// The nearest line of a row of lines, every w metres, first one at o.
float line(float x,float o,float w){float k=(x-o)/w;return abs(k-floor(k+.5))*w;}

// --- which way the wall runs, seen from above
// An arm reaches toward a neighbour when the two stand on, or under, two more. It is a wall and not a floor.
int arm(int dx,int dz){
  if(bit(dx,0,dz)==0)return 0;
  if((sU&bit(dx,1,dz))==0&&(sD&bit(dx,-1,dz))==0)return 0;
  if((bit(dz,0,dx)&bit(dx+dz,0,dz+dx)&bit(-dz,0,-dx)&bit(dx-dz,0,dz-dx))==1)return 0;
  return 1;
}
// Under a roof the wall below carries on up to meet it.
int under(int dx,int dz){
  if((sD&bit(dx,0,dz)&bit(dx,-1,dz))==0)return 0;
  return (bit(dz,-1,dx)&bit(dx+dz,-1,dz+dx)&bit(-dz,-1,-dx)&bit(dx-dz,-1,dz-dx))==1?0:1;
}
int quad(int dx,int dz){
  if((bit(dx,0,0)&bit(0,0,dz)&bit(dx,0,dz))==0)return 0;
  if((sU&sD&bit(dx,1,0)&bit(0,1,dz)&bit(dx,1,dz)&bit(dx,-1,0)&bit(0,-1,dz)&bit(dx,-1,dz))==1)return 0;
  return 1;
}
// Distance to the wall, r metres to each side of its middle line. A lone block gets a square pillar.
float wall(float x,float z,float r){
  if(cX!=0)return abs(float(cX)*x+float(cZ)*z-1.)*.70710678-r;
  if(gArms==0)return both(abs(x)-r,abs(z)-r);
  float d=9.;
  if(aE==1)d=both(span(x,-r,1.5),abs(z)-r);
  if(aW==1)d=min(d,both(span(x,-1.5,r),abs(z)-r));
  if(aS==1)d=min(d,both(span(z,-r,1.5),abs(x)-r));
  if(aN==1)d=min(d,both(span(z,-1.5,r),abs(x)-r));
  return d;
}
// Along the wall and through it.
void along(float x,float z){
  if(cX!=0){gU=(float(cX)*x-float(cZ)*z)*.70710678;gW=(float(cX)*x+float(cZ)*z-1.)*.70710678;return;}
  if(gAx==1||(gAx==0&&abs(x)>abs(z))){gU=x;gW=z;}else{gU=z;gW=x;}
}
// The outline of a wall r to each side, in metres round.
float outline(float r){
  if(gArms==0)return 8.*r;
  if(gArms==1)return 2.+4.*r;
  if(gArms==3)return 6.-4.*r;
  if(gArms==4)return 8.-8.*r;
  return 2.*gLong;
}
float tall(float y){return span(y,sD==1?-1.5:-.985,sU==1?1.5:.985);}
// A floor lies at the top of its block, because that is where the fight says you stand.
float floorplan(float x,float z){
  if(sU==0)return both(span(x,sW==1?-1.5:-.97,sE==1?1.5:.97),span(z,sN==1?-1.5:-.97,sS==1?1.5:.97));
  // It stops inside the wall that carries it, so no edge of it shows outside.
  float d=9.,i=thick(gT*.5);
  if(qA==1)d=min(d,both(span(x,-i,1.5),span(z,-i,1.5)));
  if(qB==1)d=min(d,both(span(x,-i,1.5),span(z,-1.5,i)));
  if(qC==1)d=min(d,both(span(x,-1.5,i),span(z,-i,1.5)));
  if(qD==1)d=min(d,both(span(x,-1.5,i),span(z,-1.5,i)));
  // Where the glass cuts the corner the floor is cut with it.
  if(cX!=0){
    float a=float(cX)*x,b=float(cZ)*z,k=(a+b-1.)*.70710678;
    if(gQuads==1)d=both(d,-k-i);else if(gQuads==3)d=min(d,all3(k-i,-a-i,-b-i));
  }
  return d;
}
float deck(float x,float y,float z){float h=thick(gT*.5);return both(floorplan(x,z),abs(y-seat(.985-gT*.5,h))-h);}

// --- roofs: a height at each corner that every block sharing it agrees on
float cornerHeight(int dx,int dz){
  int n=1+bit(dx,0,0)+bit(0,0,dz)+bit(dx,0,dz),u=sU+bit(dx,1,0)+bit(0,1,dz)+bit(dx,1,dz);
  if(n==4)return u==0?.05:.97;
  // A piece of roof on a roof comes down to meet it.
  if(u==0&&sD+bit(dx,-1,0)+bit(0,-1,dz)+bit(dx,-1,dz)==4)return -.97;
  if(n==1&&u==1)return .30;
  if(u>1)return .97;
  return n==1?-.30:-.55;
}
float sag(float a,float b){return (a+b)*.5-abs(a-b)*.09;}
float roofHeight(float x,float z){
  float ax=abs(x),az=abs(z),c,ex,ez;
  if(x>0.){ex=hE;c=z>0.?hA:hB;}else{ex=hF;c=z>0.?hC:hD;}
  ez=z>0.?hG:hH;
  return (hM*(1.-ax)+ex*ax)*(1.-az)+(ez*(1.-ax)+c*ax)*az;
}
void roofPlan(){
  hA=cornerHeight(1,1);hB=cornerHeight(1,-1);hC=cornerHeight(-1,1);hD=cornerHeight(-1,-1);
  hE=sag(hA,hB);hF=sag(hC,hD);hG=sag(hA,hC);hH=sag(hB,hD);hM=(sag(hE,hF)+sag(hG,hH))*.5;
  float sx=max(max(max(abs(hA-hG),abs(hC-hG)),max(abs(hB-hH),abs(hD-hH))),max(abs(hE-hM),abs(hF-hM)));
  float sz=max(max(max(abs(hA-hE),abs(hB-hE)),max(abs(hC-hF),abs(hD-hF))),max(abs(hG-hM),abs(hH-hM)));
  gLip=1./sqrt(1.+sx*sx+sz*sz);
  // Rafters run down the slope.
  float fx=hF-hE,fz=hH-hG;gAx=abs(fz)>=abs(fx)?2:1;
  // At a corner two slopes meet along the diagonal.
  if(abs(abs(fx)-abs(fz))<.15&&abs(fx)>.15){gAx=3;oX=fx>0.?1:-1;oZ=fz>0.?1:-1;}
}
float across(float x,float z){if(gAx==3)return float(oX)*x>float(oZ)*z?z:x;return gAx==1?z:x;}
// --- domes: eight blocks meet at a corner and all of them agree whether the skin passes there
// A corner is cut away when fewer than half of the eight round it are full. Air with a full block over it is the inside, and counts.
int cutCorner(int dx,int dy,int dz){
  int up=(1+dy)/2,lo=up-1,a=bit(dx,up,0),b=bit(0,up,dz),c=bit(dx,up,dz),o=up==0?1:sU;
  int e=lo==0?1:sD;
  return a+b+c+o+(e|o)+(bit(dx,lo,0)|a)+(bit(0,lo,dz)|b)+(bit(dx,lo,dz)|c)<4?1:0;
}
int faceOpen(int dx,int dy,int dz){return 1-(bit(dx,dy,dz)|(dy==0?bit(dx,1,dz):dy<0?1:0));}
void domePlan(int id){
  int c0=cutCorner(-1,-1,-1),c1=cutCorner(1,-1,-1),c2=cutCorner(-1,1,-1),c3=cutCorner(1,1,-1),c4=cutCorner(-1,-1,1),c5=cutCorner(1,-1,1),c6=cutCorner(-1,1,1),c7=cutCorner(1,1,1);
  int low=c0|(c1<<1)|(c2<<2)|(c3<<3)|(c4<<4)|(c5<<5)|(c6<<6)|(c7<<7),faces=0,edges=0,lone=0;float area=0.;gK=9;gCut=0;gFace=0;
  // A face, an edge or a corner of the block is cut when every corner on it is.
  for(int i=0;i<27;i++){
    int x=i%3-1,y=int(i/3)%3-1,z=int(i/9)-1,s=x*x+y*y+z*z,all=1,some=0,near=0;if(s==0)continue;
    for(int k=0;k<8;k++){
      int a=(k&1)*2-1,b=((k>>1)&1)*2-1,c=(k>>2)*2-1,l=(low>>k)&1;
      if((x==0||x==a)&&(y==0||y==b)&&(z==0||z==c)){all=all&l;some+=l;}
      if(s==3&&(x==a?1:0)+(y==b?1:0)+(z==c?1:0)==2)near+=l;
    }
    if(all==1){gCut=gCut|(1<<i);if(s==1)faces+=1;if(s==2)edges+=1;if(s==3&&near==0)lone+=1;}
    if(s==1&&faceOpen(x,y,z)==1){gFace=gFace|(1<<i);area+=some==0?4.:some==1?2.:0.;}
  }
  area+=faces>0?4.*float(faces):(edges>0?5.6568542:0.)+3.4641016*float(lone);
  if(area<.5){gK=21;gT=.43088694;spend(${P.CORE},id,1.,.08);return;}
  rest(${P.BRONZE},id,area);
}
float dome(float x,float y,float z,float h){
  float d=-9.;
  for(int i=0;i<27;i++){
    int a=i%3-1,b=int(i/3)%3-1,c=int(i/9)-1,s=a*a+b*b+c*c;float q=float(a)*x+float(b)*y+float(c)*z;
    if(((gFace>>i)&1)==1)d=max(d,q-1.);
    if(((gCut>>i)&1)==1)d=max(d,s==1?q+1.-2.*h:s==2?q*.70710678:(q-1.)*.57735027);
  }
  return max(d,-d-2.*h);
}
// A block with nothing to be a wall or a floor of reaches with a bar to each neighbour it touches.
void bars(){
  float n=float(sE+sW+sS+sN+sU+sD);gK=20;
  if(n<.5){gT=.43088694;}
  else{float s=sqrt(.08/n);s=sqrt(.08/(n*(1.-s*.5)+s));gT=sqrt(.08/(n*(1.-s*.5)+s));}
  spend(${P.BAR},gOwn,max(n,1.),.08/max(n,1.));
}

// --- the plan of one block: what it is, and how its weight is shared out
void plan(int x,int y,int z,int id,int near){
  pX=x;pY=y;pZ=z;pI=id;
  // The wall round a window is made of what the walls beside it are made of.
  gOwn=id==22?6:id==37?13:id;
  pN=y==0?(near|511):near;gV=0.;gT=0.;cX=0;cZ=0;gAx=0;oX=0;oY=0;oZ=0;
  sE=bit(1,0,0);sW=bit(-1,0,0);sS=bit(0,0,1);sN=bit(0,0,-1);sU=bit(0,1,0);sD=bit(0,-1,0);
  aE=arm(1,0);aW=arm(-1,0);aS=arm(0,1);aN=arm(0,-1);gArms=aE+aW+aS+aN;
  qA=quad(1,1);qB=quad(1,-1);qC=quad(-1,1);qD=quad(-1,-1);gQuads=qA+qB+qC+qD;
  gLong=float(gArms);
  if(aS+aN==0&&gArms>0)gAx=1;
  if(aE+aW==0&&gArms>0)gAx=2;
  gDeck=0.;
  gRim=0.;
  if(gQuads>0){if(sU==1)gDeck=float(gQuads);else{gDeck=(2.-.03*float(2-sE-sW))*(2.-.03*float(2-sS-sN));gRim=float(4-sE-sW-sS-sN);}}
  int m=id&7,q=id>>3;
  if(m==0||m==7||id>=48||(m==1&&q>3)||(m==2&&q>1)||(m==3&&q>2)||(m==4&&q>2)||(m==6&&q>3)||(m==5&&q>4)){gK=0;spend(${P.BLOCK},id,1.,.08);return;}
  if(id==30){ // a pier: laid stone, set back a hand from the edge of its block
    float ox=float(2-sE-sW),oz=float(2-sS-sN),fx=2.-.14*ox,fz=2.-.14*oz;gK=8;
    int inner=(sE&sS&(1-bit(1,0,1)))+(sE&sN&(1-bit(1,0,-1)))+(sW&sS&(1-bit(-1,0,1)))+(sW&sN&(1-bit(-1,0,-1)));
    gOut=(float(2-sU-sD)*fx*fz+2.*(ox*fz+oz*fx)+.56*float(inner))*.985;
    // Where the skin turns an inner corner it is thicker by its own width.
    gOut=.5*(gOut+sqrt(gOut*gOut+.64*float(inner)));
    if(gOut<.1){gK=21;gT=.43088694;spend(${P.CORE},id,1.,.08);return;}
    rest(${P.MASONRY},id,gOut);return;
  }
  if(id==19){ // a lantern
    gK=5;gOut=sU==1?-.05:-.30;
    spend(${P.LANTERN},id,1.,.01345);spend(${P.HOOP},2,9.,.000671);
    if(sU==1)spend(${P.CORD},2,1.,.00045*(.95-gOut-.5));
    else if(sD==1)spend(${P.POST},2,1.,.00785*(.5+gOut));
    rest(${P.CAP},4,.5655);return;
  }
  if(id==20){ // the turned spire on a dome
    if(sE+sW+sS+sN==0&&sU+sD>0){gK=10;if(sU==1){spend(${P.BALL},id,1.,.0038);gT=sqrt((.08-gV)/6.2831853);spend(${P.SPIRE},id,1.,.08-gV);}else{spend(${P.BALL},id,1.,.0034);gT=.196;spend(${P.SPIRE},id,1.,.08-gV);}return;}
    bars();return;
  }
  if(id==29){ // the light on a mast
    gK=15;spend(${P.LAMP},17,1.,.0817);spend(${P.CAGE},id,4.,.00016);spend(${P.CAP},id,1.,.0021);rest(${P.DRUM},id,.2827);return;
  }
  if(id==12||(m==4&&(gArms==0||(sU&sD)==0||pY%6!=5))){domePlan(id);return;} // a dome, folded from flat sheets
  if(id==10){ // a tiled roof
    if(sE+sW+sS+sN==0&&sD==1&&sU==0){gK=4;oX=bit(-1,-1,0)-bit(1,-1,0);oZ=bit(0,-1,-1)-bit(0,-1,1);spend(${P.HORN},id,1.,.08);return;}
    if(sE+sW+sS+sN==0){bars();return;}
    gK=3;roofPlan();aE=aE|under(1,0);aW=aW|under(-1,0);aS=aS|under(0,1);aN=aN|under(0,-1);gArms=aE+aW+aS+aN;
    spend(${P.RAFTER},2,4.,.0068);spend(${P.ROLL},id,6.,.0027);
    if(sE+sW+sS+sN<4)spend(${P.FASCIA},id,float(4-sE-sW-sS-sN),.0081);
    if(sE+sW==1&&sS+sN==1)spend(${P.RIDGE},id,1.,.0085);
    // The wall under a roof is a thin panel: up to 8 mm, and never more than the tiles can spare.
    float tiles=(2.-.03*float(2-sE-sW))*(2.-.03*float(2-sS-sN)),panel=float(gArms)*(sU==1?2.:1.+hM);
    if(gArms>0){gOut=max(.0004,min(.004,(.08-gV-.0022*tiles)/(2.*panel)));spend(${P.BOARD},id,1.,2.*gOut*panel);}
    rest(${P.SHINGLE},id,tiles);return;
  }
  if(gArms==0&&gQuads==0){
    if(m==6&&sU+sD>0&&sE+sW+sS+sN==0){gK=6;rest(${P.STONE},gOwn,8.*.3*2.);return;}
    if(id==5&&sU+sD>0&&sE+sW+sS+sN==0){gK=11;spend(${P.WEB},id,1.,.0144);rest(${P.FLANGE},id,1.6);return;}
    bars();return;
  }
  if(m==1){ // glass, held by steel blades
    if(gArms==2&&gAx==0){cX=aE-aW;cZ=aS-aN;gLong=1.41421356;}
    gK=1;gOut=9.;
    if(gArms>0){
      spend(${P.FIN},5,1.,.0048);
      if(gQuads>0)gOut=.62;else if(sU==0)gOut=.94;else if((pY+498)%5==3)gOut=0.;
      if(gOut<8.)spend(${P.TRANSOM},5,1.,.002*gLong);
    }
    if(gQuads>0)spend(${P.FIN},5,1.,.0009*(sU==0?4.:float(gQuads)));
    if(gRim>0.)spend(${P.RIM},5,gRim,.0032);
    if(cX!=0&&sU==1)gDeck+=gQuads==1?-.5:gQuads==3?.5:0.;
    rest(${P.PANE},id,gLong*1.96+gDeck);return;
  }
  // A storey of timber is seven blocks high. One beam ties it at the head and one below the middle.
  gBase=m==2&&gArms>2?0:gQuads>0&&sU==1?3:(pY+5)%7==5?1:(pY+5)%7==2?2:0;
  if(m==3){ // paper on a cedar lattice
    gK=18;
    spend(${P.STILE},2,1.,.0045);spend(${P.RAIL},2,1.,.00223*gLong);spend(${P.LATTICE},2,3.5*gLong,.00139);spend(${P.LATTICE},2,2.5*gLong,.00064);
    spend(${P.NAIL},4,6.,.0000103);if(gBase>0)spend(${P.BEAM},2,1.,.0129*gLong);if(gRim>0.)spend(${P.RIM},2,gRim,.0032);
    // Cedar covers a seventh of the paper.
    rest(${P.PAPER},id,gLong*(gArms==2&&gAx==0?1.82:1.7)+gDeck);return;
  }
  if(m==2){ // a post, two rails and boards; or joists and planks
    gK=2;
    if(gArms>0){spend(${P.POST},id,1.,.0288);if(gBase>0)spend(${P.BEAM},id,1.,.0122*(gLong-.12));else if(gQuads==0)spend(${P.RAIL},id,2.,.0036*(gLong-.12));}
    if(gQuads>0)spend(${P.JOIST},id,2.,gArms>0?.0072:.014);
    if(gRim>0.)spend(${P.RIM},id,gRim,.0032);
    rests(${P.BOARD},id,gArms>0?gLong*2.-.24:0.,${P.PLANK});return;
  }
  int foot=gArms>0&&(sD&bit(1,-1,0)&bit(-1,-1,0)&bit(0,-1,1)&bit(0,-1,-1))==1?1:0;
  if(id==22&&gAx!=0&&gArms==2&&foot==0){ // a wall with an arched slit of light in it, under a floor or not
    gK=7;gDeck*=.981;if(gRim>0.)spend(${P.RIM},6,gRim,.0032);
    spend(${P.SILL},6,1.,.0098);spend(${P.SLOT_GLASS},17,1.,.0052);spend(${P.JAMB},6,1.,.0165);spend(${P.ARCHITRAVE},6,2.,.0066);skin(6,8.*1.02-2.*.643+gDeck);cover(${P.STONE},6,8.*1.02-2.*.643);cover(${P.FLAG},6,gDeck);return;
  }
  if(m==4){gK=12;spend(${P.DENTIL},id,20.,.000336);if(gRim>0.)spend(${P.RIM},id,gRim,.0032);rests(${P.CORNICE},id,outline(.3)*2.+gLong*.56,${P.PLATE});return;}
  if(m==6){
    float a=gArms>0?outline(.3)*2.*1.042:0.,c=gArms>0&&sU==0&&gQuads==0?gLong*.72:0.,k=gArms==2&&gAx==0?2.5:0.;gK=6;
    // The joints of a stone floor take a fiftieth of it. A wall that stands on something wider gets a foot.
    gDeck*=.981;
    gBase=foot;
    if(gRim>0.)spend(${P.RIM},gOwn,gRim,.0032);
    if(k>0.)a+=.7;if(gBase==1)a+=gLong*.115;
    skin(gOwn,a+c+gDeck);cover(${P.STONE},gOwn,a-k);cover(${P.QUOIN},gOwn,k);cover(${P.COPING},gOwn,c);cover(${P.FLAG},gOwn,gDeck);return;
  }
  if(gRim>0.)spend(${P.RIM},gOwn,gRim,.0032);
  if(id==5&&gArms>0){float a=max(0.,gLong-.2*float(gArms))*2.+gDeck;gK=13;skin(id,3.2+a);cover(${P.FLANGE},id,3.2);cover(${P.PLATE},id,a);return;}
  if(id==37&&gArms>0){gK=14;spend(${P.HOOD},13,1.,.00384*gLong);spend(${P.SILL},13,1.,.00384*gLong);spend(${P.WINDOW},17,1.,.01*gLong);spend(${P.MULLION},13,1.,.003);rest(${P.PLATE},13,gLong+gDeck);return;}
  if(id==21&&gArms>0){gK=16;if(sU*sD==0)spend(${P.BEZEL},id,float(2-sU-sD),.006*gLong);rests(${P.SCREEN},id,gLong*2.*.984,${P.PLATE});return;}
  gK=17;
  if(gArms>0)spend(${P.RIB},gOwn,4.*gLong,.0024*.86);
  if(gQuads>0)spend(${P.RIB},gOwn,2.,.0028);
  if(gQuads>0&&gArms>0)spend(${P.BAND},gOwn,2.,.0024*gLong);
  rest(${P.PLATE},gOwn,gLong*2.+gDeck);
}

// --- the shapes
float arch(float u,float y){return y>.45?sqrt(u*u+sq(y-.45))-.24:max(abs(u)-.24,-.70-y);}
// Dark lines where two slabs meet: laid like bricks, never on the edge of a block.
float joints(float u,float y){int row=int(floor((y+.75)*2.)+4.);return min(line(y,.25,.5),line(u,(row&1)==1?.25:-.25,1.));}
// Laid stone as one hollow body: a deep channel every second course, long and short blocks at a corner, a foot where it stands.
void masonry(float x,float y,float z){
  float h=thick(gT*.5),r=max(.3,gG*.5),f=wall(x,z,r),q=9.;
  if(gBase==1)f=min(f,both(f-.07,y+.45));
  if(gArms==2&&gAx==0&&gG<.3){
    float a=float(aW-aE)*x,b=float(aN-aS)*z,k=floor((y+.75)*2.),c=y+.75-k*.5-.25;int odd=int(k+4.)&1;
    // This course and the one it is nearest to, because the next may be the longer.
    float n=both(span(a,odd==1?-.45:-.15,.335),span(b,odd==1?-.15:-.45,.335)),m=both(span(a,odd==1?-.15:-.45,.335),span(b,odd==1?-.45:-.15,.335));
    q=min(both(n,abs(c)-.24),both(m,.26-abs(c)));
  }
  float d=min(f,q);
  if(gG<.12)d=max(d,min(max(.02,gG*.5)-line(y,-.25,1.),d+.035));
  float e=both(max(d,-d-2.*h),tall(y));
  if(gG<.02){along(x,z);e=max(e,.004-joints(gU,y));}else unseen(.02,${P.STONE},gOwn);
  put(e,q<f?${P.QUOIN}:${P.STONE},gOwn);
}
void beam(float x,float y,float z){put(both(wall(x,z,thick(.055)),abs(y-seat(gBase==3?.9:gBase==1?.72:.4,thick(.06)))-thick(.06)),${P.BEAM},2);}
void capsule(float a,float b,float y,float a0,float y0,float r0,float a1,float y1,float r1,int part){
  float ua=a1-a0,uy=y1-y0,t=max(0.,min(1.,((a-a0)*ua+(y-y0)*uy)/(ua*ua+uy*uy))),r=r0+(r1-r0)*t;
  put((sqrt(sq(a-a0-ua*t)+sq(y-y0-uy*t)+b*b)-thick(r))*.985,part,pI);
}
void shape(float x,float y,float z,float grain){
  gD=9.;gP=0;gI=pI;gG=grain;gShare=0.;gAlso=0;gAlsoId=0;
  if(gK==0||gG>=2.){float e=gK==0&&gG<.1?.06:0.;float bx=abs(x)-1.+e,by=abs(y)-1.+e,bz=abs(z)-1.+e;put(e>0.?all3(bx,by,bz)-e:max(bx,max(by,bz)),${P.BLOCK},pI);return;}
  float h=thick(gT*.5),t=tall(y);
  if(gK==20||gK==21){
    int part=gK==20?${P.BAR}:${P.CORE},made=gOwn;float ax=abs(x)-h,ay=abs(y)-h,az=abs(z)-h;
    put(all3(ax,ay,az),part,made);if(gK==21)return;
    if(sE==1)put(all3(span(x,0.,1.5),ay,az),part,made);if(sW==1)put(all3(span(x,-1.5,0.),ay,az),part,made);
    if(sS==1)put(all3(ax,ay,span(z,0.,1.5)),part,made);if(sN==1)put(all3(ax,ay,span(z,-1.5,0.)),part,made);
    if(sU==1)put(all3(ax,span(y,0.,1.5),az),part,made);if(sD==1)put(all3(ax,span(y,-1.5,0.),az),part,made);
    return;
  }
  if(gK==8){
    float ex=max(sW==1?-9.:-.86-x,sE==1?-9.:x-.86),ez=max(sN==1?-9.:-.86-z,sS==1?-9.:z-.86),ey=max(sD==1?-9.:-.985-y,sU==1?-9.:y-.985),r=min(.04,1./max(gG,.01)*.0008);
    float g=max(gG*.5-.14,0.);ex-=g;ez-=g;
    float d=all3(ex+r,ey+r,ez+r)-r;
    if((sE&sS)==1&&bit(1,0,1)==0)d=max(d,min(x,z)-.86-g);if((sE&sN)==1&&bit(1,0,-1)==0)d=max(d,min(x,-z)-.86-g);
    if((sW&sS)==1&&bit(-1,0,1)==0)d=max(d,min(-x,z)-.86-g);if((sW&sN)==1&&bit(-1,0,-1)==0)d=max(d,min(-x,-z)-.86-g);
    float back=-d-2.*h;if(gG<.02){float e=min(line(x,.25,1.),line(z,-.25,1.));if(ey<max(ex,ez))e=min(line(y,.17,.66666667),(int(floor((y-.17)/.66666667))&1)==0?line(ex>ez?z:x,.25,1.):line(ex>ez?z:x,-.25,1.));d=max(d,min(.006-e,gT*.4+d)*.7);}
    put(max(d,back),${P.MASONRY},pI);return;
  }
  if(gK==5){
    float s=y-gOut,rad=sqrt(x*x+z*z),qx=rad-.22,qy=abs(s)-.32,body=both(qx,qy)-.2,w=thick(.002);
    put(max(body,-body-2.*w),${P.LANTERN},pI);
    if(gG<.05)put(sqrt(sq(body)+sq(line(s,0.,.105)))-thick(.009)+max(0.,abs(s)-.47),${P.HOOP},2);
    put(both(rad-.3,abs(abs(s)-.52-gT*.5)-h),${P.CAP},4);
    if(sU==1)put(both(rad-thick(.012),span(y,gOut+.5,1.5)),${P.CORD},2);
    else if(sD==1)put(both(rad-thick(.05),span(y,-1.5,gOut-.5)),${P.POST},2);
    return;
  }
  if(gK==10){
    float rad=sqrt(x*x+z*z);
    if(sU==1){put(both(rad-h*2.,t),${P.SPIRE},pI);put(sqrt(sq(rad-h*2.)+y*y)-thick(.05),${P.BALL},pI);}
    else{capsule(rad,0.,y,0.,-1.,gT,0.,.9,.012,${P.SPIRE});put(sqrt(rad*rad+sq(y-.25))-thick(.115),${P.BALL},pI);}
    return;
  }
  if(gK==15){
    float rad=sqrt(x*x+z*z);
    put(both(rad-.3,span(y,-1.,-1.+max(gT,gG))),${P.DRUM},pI);
    put(both(rad-thick(.2),span(y,-1.+gT,-1.+gT+.65)),${P.LAMP},17);
    put(both(rad-.26,abs(y-seat(-1.+gT+.655,h))-thick(.005)),${P.CAP},pI);
    put(all3(abs(abs(x)-.17)-thick(.004),abs(abs(z)-.17)-thick(.004),span(y,-1.+gT,-1.+gT+.65)),${P.CAGE},pI);
    return;
  }
  if(gK==9){put(dome(x,y,z,h),${P.BRONZE},pI);return;}
  if(gK==4){
    float fx=float(oX),fz=float(oZ);if(oX!=0&&oZ!=0){fx*=.70710678;fz*=.70710678;}
    if(oX==0&&oZ==0)fx=1.;
    float a=x*fx+z*fz,b=x*fz-z*fx,k=(oX==0&&oZ==0)?0.:1.;
    float w=oX==0&&oZ==0?1.02:.943;
    capsule(a,b,y,-.3*k,-1.,.176*w,.12*k,-.42,.135*w,${P.HORN});capsule(a,b,y,.12*k,-.42,.135*w,.44*k,.25,.085*w,${P.HORN});capsule(a,b,y,.44*k,.25,.085*w,.56*k,.93,.02,${P.HORN});return;
  }
  if(gK==3){
    float H=roofHeight(x,z),ex=span(x,sW==1?-1.5:-.97,sE==1?1.5:.97),ez=span(z,sN==1?-1.5:-.97,sS==1?1.5:.97),e=max(ex,ez),v=max(gT,gG),top=min(H,1.),k=1.;
    float c=max(top-v,-1.);
    put(max(max(y-c-v,c-y)*gLip,e),${P.SHINGLE},pI);
    if(gG<.2){
      float a=across(x,z);
      put(max(max((sqrt(sq(line(a,.16666667,.33333333))+sq(y-H))-thick(.03)),H-gT*.5-y)*gLip,e),${P.ROLL},pI);
      put(max(max(abs(line(a,.25,.5))-thick(.025),max(y-H+gT,H-gT-.068-y)*gLip),e),${P.RAFTER},2);
      float edge=9.;if(sE==0)edge=min(edge,abs(x-.95)-thick(.015));if(sW==0)edge=min(edge,abs(x+.95)-thick(.015));if(sS==0)edge=min(edge,abs(z-.95)-thick(.015));if(sN==0)edge=min(edge,abs(z+.95)-thick(.015));
      if(edge<9.)put(max(max(edge,max(y-H-.01,H-.125-y)*gLip),e),${P.FASCIA},pI);
      if(sE+sW==1&&sS+sN==1){float s=sE==sS?1.:-1.;put(max(max(abs(x-s*z)*.70710678-thick(.035),max(y-H-.05,H-y)*gLip),e),${P.RIDGE},pI);}
    }
    if(gArms>0)put(max(both(wall(x,z,thick(gOut)),t),sU==0?(y-H+gT*.5)*gLip:-9.),${P.BOARD},pI);
    return;
  }
  // From here on: walls and floors.
  if(gQuads>0){
    int part=gK==2?${P.PLANK}:gK==6||gK==7?${P.FLAG}:gK==1?${P.PANE}:gK==18?${P.PAPER}:${P.PLATE};float d=deck(x,y,z);
    if(gK==2&&gG<.02)d=max(d,.0015-line(z,.1,.2));
    if((gK==6||gK==7)&&gG<.02)d=max(d,min(.004-min(line(x,.25,1.),line(z,-.25,1.)),d+gT*.5));
    put(d,part,gOwn);
    if(gG<.2){
      float f=floorplan(x,z);
      if(gRim>0.)put(both(max(f,-f-2.*thick(.006)),span(y,.845-gT,.985-gT)),${P.RIM},gK==1?5:gK==18?2:gOwn);
      if(gK==2)put(all3(max(f,abs(line(z,.5,1.))-thick(.025)),-9.,span(y,.985-gT-(gArms>0?.072:.14),.985-gT)),${P.JOIST},pI);
      if(gK==1)put(both(max(f,abs(line(z,.5,1.))-thick(.0045)),span(y,.885-gT,.985-gT)),${P.FIN},5);
      if(gK==17)put(both(max(f,abs(line(z,.5,1.))-thick(.005)),span(y,.845-gT,.985-gT)),${P.RIB},gOwn);
    }
    if(gArms==0)return;
  }
  along(x,z);
  if(gK==1){
    put(both(wall(x,z,h),t),${P.PANE},pI);
    if(cX!=0||gAx!=0)put(all3(abs(gU)-thick(.004),abs(gW)-thick(.15),t),${P.FIN},5);
    else put(all3(abs(x)-thick(.0245),abs(z)-thick(.0245),t),${P.FIN},5);
    if(gOut<8.)put(both(wall(x,z,thick(.025)),abs(y-seat(gOut,thick(.02)))-thick(.02)),${P.TRANSOM},5);
    return;
  }
  if(gK==2){
    float d=wall(x,z,h);
    if(gG<.02)d=max(d,min((.003-line(gU,.1,.2)),d+h*.7));
    put(both(d,t),${P.BOARD},pI);
    put(all3(abs(x)-thick(.06),abs(z)-thick(.06),t),${P.POST},pI);
    if(gBase>0)beam(x,y,z);else if(gQuads==0)put(both(wall(x,z,thick(.03)),abs(abs(y-.05)-.55)-thick(.035)),${P.RAIL},pI);
    return;
  }
  if(gK==18){
    put(both(wall(x,z,h),t),${P.PAPER},pI);
    put(all3(abs(x)-thick(.025),abs(z)-thick(.025),t),${P.STILE},2);
    put(both(wall(x,z,thick(.024)),abs(y)-thick(.025)),${P.RAIL},2);
    if(gBase>0)beam(x,y,z);
    if(gG>=.04)unseen(.12,${P.LATTICE},2);
    else{
      put(both(wall(x,z,.02),min(line(gU,0.,.25),line(y,0.,.33333333))-thick(.009)),${P.LATTICE},2);
      if(gG<.02)put(all3(sqrt(gU*gU+sq(line(y,0.,.66666667)))-.02,abs(abs(gW)-.031)-.006,abs(y)-.8),${P.NAIL},4);
    }
    return;
  }
  if(gK==7){
    float o=arch(gU,y),r=max(.3,gG*.5),d=wall(x,z,r);
    if(gG<.12)d=max(d,min(max(.02,gG*.5)-line(y,-.25,1.),d+.035));
    float e=both(max(d,-d-2.*h),t);if(gG<.02)e=max(e,.004-joints(gU,y));
    put(max(e,-o),${P.STONE},6);
    put(max(span(o,0.,thick(.004)*2.),abs(gW)-r+.002),${P.JAMB},6);
    put(max(max(span(o,.006,.11),span(abs(gW),r-.002,r+.02)),-.7-y),${P.ARCHITRAVE},6);
    put(all3(abs(gU)-.34,abs(y+.72)-thick(.01),abs(gW)-.36),${P.SILL},6);
    put(both(o,abs(gW)-thick(.004)),${P.SLOT_GLASS},17);return;
  }
  if(gK==6){
    masonry(x,y,z);
    if(gArms>0&&sU==0&&gQuads==0)put(both(wall(x,z,max(.36,gG*.5)),abs(y-seat(.985-gT*.5,h))-h),${P.COPING},gOwn);
    return;
  }
  if(gK==12){
    float r=max(.3,gG*.5),d=wall(x,z,r),k=min(both(d,t),both(d-.14,span(y,.2,.7)));
    put(max(k,-k-2.*h),${P.CORNICE},pI);
    if(gG<.06)put(all3(line(gU,.1,.2)-thick(.03),span(abs(gW),.3,.37),span(y,.12,.2)),${P.DENTIL},pI);
    return;
  }
  if(gK==11){
    put(all3(abs(z)-thick(.01),abs(x)-.18,t),${P.WEB},pI);
    put(all3(abs(abs(x)-.18)-h,abs(z)-max(.2,gG*.5),t),${P.FLANGE},pI);return;
  }
  if(gK==13){
    float d=both(abs(x)-max(.2,gG*.5),abs(z)-max(.2,gG*.5));put(both(max(d,-d-2.*h),t),${P.FLANGE},pI);
    put(both(max(wall(x,z,h),-d-2.*h),t),${P.PLATE},pI);return;
  }
  if(gK==14){
    float w=wall(x,z,h);put(both(w,max(t,-span(y,-.45,.55))),${P.PLATE},13);
    put(both(wall(x,z,thick(.005)),span(y,-.45,.55)),${P.WINDOW},17);
    put(both(wall(x,z,thick(.16)),abs(y-.556)-thick(.006)),${P.HOOD},13);put(both(wall(x,z,thick(.16)),abs(y+.456)-thick(.006)),${P.SILL},13);
    put(all3(abs(gU)-thick(.015),abs(gW)-thick(.05),span(y,-.45,.55)),${P.MULLION},13);return;
  }
  if(gK==16){
    float d=both(wall(x,z,h),t);if(gG<.01)d=max(d,min(.002-min(line(gU,.25,.5),line(y,.25,.5)),d+h*.8));put(d,${P.SCREEN},pI);
    if(sU*sD==0){float b=9.;if(sU==0)b=abs(y-seat(.95,thick(.03)))-thick(.03);if(sD==0)b=min(b,abs(y-seat(-.95,thick(.03)))-thick(.03));put(both(wall(x,z,thick(.05)),b),${P.BEZEL},pI);}
    return;
  }
  put(both(wall(x,z,h),t),${P.PLATE},gOwn);
  if(gQuads>0&&gG<.2){float w=wall(x,z,.058);put(both(max(w,-w-2.*thick(.003)),span(y,.4,.8)),${P.BAND},gOwn);}
  if(gG<.1)put(both(both(wall(x,z,.05),t),line(gU,.125,.25)-thick(.006)),${P.RIB},gOwn);
}
`
