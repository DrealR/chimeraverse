// The shard law: the pieces on the graphics card. shard.mjs decides, this only places what it was told. The words in GLSL answer the same as pose() and put().
import {mesh,shelves,VERTEX,TEXELS,UNIT,SETTLE} from './shard.mjs'
const ROW=1024,EACH=ROW/TEXELS,BLOCK=4,ACROSS=ROW/BLOCK
// Paste this into a vertex shader after its #version line, then call shard(). It costs 12 reads for each corner and none for each pixel.
//   at: place in the world. n: the way it faces. home: the same grain of stuff in the unbroken block, from the block's middle, so a wall's look stays on its pieces.
//   cell: middle of the block's own place in the city. crack: metres to the nearest torn edge (-1: none), metres the crack has run past here, the clock, a number of its own.
export const glsl=`
precision highp float;precision highp int;
uniform highp sampler2D uShardPiece,uShardBlock;
layout(location=0)in vec3 aR;layout(location=1)in float aRim;layout(location=2)in vec3 aN;layout(location=3)in uint aPart;layout(location=4)in uint aWho;
vec4 shardRow(int i,int k){return texelFetch(uShardPiece,ivec2(i%${EACH}*${TEXELS}+k,i/${EACH}),0);}
vec4 shardSlot(int i,int k){return texelFetch(uShardBlock,ivec2(i%${ACROSS}*${BLOCK}+k,i/${ACROSS}),0);}
float sineS(float x){float q=x*x;return x*(1.-q/6.*(1.-q/20.*(1.-q/42.*(1.-q/72.))));}
float cosineS(float x){float q=x*x;return 1.-q/2.*(1.-q/12.*(1.-q/30.*(1.-q/56.*(1.-q/90.))));}
float easeS(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}
vec4 spinS(vec3 w,float s){float l=length(w);if(l*s<1e-9)return vec4(0,0,0,1);float u=l*s/2./6.283185307179586;u-=floor(u);float k=floor(u*4.+.5),a=(u-k/4.)*6.283185307179586,S=sineS(a),C=cosineS(a);int j=int(k)%4;
 vec2 r=j==0?vec2(C,S):j==1?vec2(-S,C):j==2?vec2(-C,-S):vec2(S,-C);return vec4(w/l*r.y,r.x);}
vec3 turnS(vec4 q,vec3 v){vec3 t=2.*cross(q.xyz,v);return v+q.w*t+cross(q.xyz,t);}
vec4 joinS(vec4 a,vec4 b){return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz));}
float tallS(vec4 q,vec3 h){return abs(turnS(q,vec3(h.x,0,0)).y)+abs(turnS(q,vec3(0,h.y,0)).y)+abs(turnS(q,vec3(0,0,h.z)).y);}
void shard(out vec3 at,out vec3 n,out vec3 home,out vec3 cell,out vec4 crack,out uint part,out uint id){
 int i=int(aWho);vec4 P=shardRow(i,0),V=shardRow(i,1),W=shardRow(i,2),H=shardRow(i,3),E=shardRow(i,4),A=shardRow(i,5),B=shardRow(i,6),K=shardRow(i,7);int b=int(A.w);vec4 X=shardSlot(b,0),G=shardSlot(b,1),O=shardSlot(b,2),M=shardSlot(b,3);G.x+=max(K.z,-O.w);
 float c=X.w,s=max(0.,c-1.),o=s/(1.+s/G.y);part=aPart;id=uint(G.w);vec3 r=aR/${UNIT}.;home=r+P.xyz;cell=M.xyz;crack=vec4(aRim>65534.?-1.:aRim/${UNIT}.,c*G.z-length(home-O.xyz),c,fract(float(i)*.618034+float(b)*.381966));
 vec3 F=vec3(H.w==0.,H.w==1.,H.w==2.),N=aN;float open=easeS(s/.06),theta=P.w*open;
 if(theta>0.){float x=dot(r,E.xyz)-V.w,z=dot(r,F),wide=W.w,t=E.w,u=clamp(x/wide,-.5,.5),a=theta*u,sn=sineS(a),cs=cosineS(a),R=wide/theta,Q=R*sn+(x-u*wide)*cs,Z=R*(1.-cs)+(x-u*wide)*sn;
  r+=E.xyz*(V.w+Q-t*z*sn-dot(r,E.xyz))+F*(t*Z+z*cs-z);r-=A.xyz*open+B.xyz*open*open;float p=dot(N,E.xyz),f=dot(N,F);N+=E.xyz*(p*cs-f*t*sn-p)+F*(p*t*sn+f*cs-f);}
 vec4 q=spinS(W.xyz,o);at=X.xyz+P.xyz+V.xyz*o;float low=G.x-max(0.,H.y-1.-P.y)*(1.-easeS(s/${SETTLE})),dip=low+tallS(q,H.xyz)-at.y;
 if(dip>0.){float laid=easeS(dip/(.35+length(H.xyz)));vec3 d=turnS(q,F);float up=d.y<0.?-1.:1.;vec4 k=normalize(vec4(-up*d.z,0.,up*d.x,1.+up*d.y));q=joinS(normalize(vec4(laid*k.xyz,1.-laid+laid*k.w)),q);at.y=low+tallS(q,H.xyz);}
 at+=turnS(q,r);n=turnS(q,N);}
`
// Buffers for everything that lies broken at once. update() after rubble.step(); then bind() and draw() as often as the picture needs (light, picture, mirror).
export function makeShards(gl,{pieces=18000,vertices=600000,blocks=6400}={}){
  const table=(w,h)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,w,h);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return t}
  const tall=Math.ceil(pieces/EACH),deep=Math.ceil(blocks/ACROSS),P=table(ROW,tall),B=table(ROW,deep),now=new Float32Array(ROW*deep*4)
  const buffer=gl.createBuffer(),vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,vertices*VERTEX,gl.DYNAMIC_DRAW)
  for(let i=0;i<5;i++)gl.enableVertexAttribArray(i)
  gl.vertexAttribPointer(0,3,gl.SHORT,false,VERTEX,0);gl.vertexAttribPointer(1,1,gl.UNSIGNED_SHORT,false,VERTEX,6);gl.vertexAttribPointer(2,3,gl.BYTE,true,VERTEX,8);gl.vertexAttribIPointer(3,1,gl.UNSIGNED_BYTE,VERTEX,11);gl.vertexAttribIPointer(4,1,gl.UNSIGNED_INT,VERTEX,12);gl.bindVertexArray(null)
  const room={v:shelves(vertices),p:shelves(pieces),b:shelves(blocks)},slots=new Map(),stats={blocks:0,pieces:0,triangles:0,calls:0,sent:0,missing:0}
  const drop=(h,s)=>{room.v.give(s.v,s.nv);room.p.give(s.p,s.np);room.b.give(s.slot,1);slots.delete(h)}
  const lay=(m,v,p)=>{const d=new DataView(m.data);for(let i=12;i<m.data.byteLength;i+=VERTEX)d.setUint32(i,d.getUint32(i,true)+p,true);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferSubData(gl.ARRAY_BUFFER,v*VERTEX,new Uint8Array(m.data));stats.sent+=m.data.byteLength}
  // Rule: a block that is drawn thin is better than a hole. When the card is full the largest thick one gives up its backs and edges.
  function thin(){let s=null;for(const q of slots.values())if(q.near&&(!s||q.nv>s.nv))s=q;if(!s)return false;const m=mesh(s.b,false);room.v.give(s.v,s.nv);s.v=room.v.take(m.vertices);s.nv=m.vertices;s.near=false;lay(m,s.v,s.p);return true}
  function add(h,e){
    const np=e.b.pieces.length;let near=e.b.level>2,m=mesh(e.b,near);if(near&&room.v.free()<m.vertices*2)m=mesh(e.b,near=false) // short of room: the same pieces, drawn as cards
    let v=room.v.take(m.vertices);while(v<0&&thin())v=room.v.take(m.vertices)
    const p=v<0?-1:room.p.take(np),slot=p<0?-1:room.b.take(1);if(slot<0){if(p>=0)room.p.give(p,np);if(v>=0)room.v.give(v,m.vertices);return null}
    const s={b:e.b,near,v,nv:m.vertices,p,np,slot,rows:m.rows,steps:null};slots.set(h,s)
    for(let i=0;i<np;i++)m.rows[i*TEXELS*4+23]=slot
    lay(m,v,p);tell(s);return s
  }
  // The table rows of one block. Sent when it breaks, and once more when it lands and each piece learns how far down the ground is.
  function tell(s){const {p,np,rows}=s;gl.bindTexture(gl.TEXTURE_2D,P);for(let i=0;i<np;){const x=(p+i)%EACH,n=Math.min(EACH-x,np-i);gl.texSubImage2D(gl.TEXTURE_2D,0,x*TEXELS,(p+i)/EACH|0,n*TEXELS,1,gl.RGBA,gl.FLOAT,rows,i*TEXELS*4);i+=n}stats.sent+=rows.byteLength}
  const homeOf=(h,g)=>[(h%g.X+.5-g.X/2)*2,((h/(g.X*g.Z)|0)+.5)*2,((h/g.X|0)%g.Z+.5-g.Z/2)*2]
  return {stats,textures:{uShardPiece:P,uShardBlock:B},
    update(rubble,grid){
      stats.sent=0;stats.missing=0;let high=0;for(const [h,s] of slots)if(rubble.list.get(h)?.b!==s.b)drop(h,s)
      for(const [h,e] of rubble.list){const s=slots.get(h)??add(h,e);if(!s){stats.missing++;continue}if(s.steps!==e.steps){s.steps=e.steps;for(let i=0;i<s.np;i++)s.rows[i*TEXELS*4+30]=e.steps?.[i]??0;tell(s)}high=Math.max(high,s.slot);const at=homeOf(h,grid);now.set([...e.x,e.c,e.floor,e.b.drag,e.b.through*e.b.front,e.id,...e.b.at,e.drop??0,...at,0],s.slot*BLOCK*4)}
      if(slots.size){gl.bindTexture(gl.TEXTURE_2D,B);const rows=(high/ACROSS|0)+1;gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,ROW,rows,gl.RGBA,gl.FLOAT,now,0);stats.sent+=rows*ROW*16}
      stats.blocks=slots.size;stats.pieces=0;stats.triangles=0;for(const s of slots.values()){stats.pieces+=s.np;stats.triangles+=s.nv/3}},
    bind(program,unit=0){for(const [name,t] of [['uShardPiece',P],['uShardBlock',B]]){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(gl.getUniformLocation(program,name),unit++)}},
    draw(mode=gl.TRIANGLES){gl.bindVertexArray(vao);stats.calls=0;for(const [a,n] of room.v.used()){gl.drawArrays(mode,a,n);stats.calls++}gl.bindVertexArray(null)},
    where:h=>slots.get(h),free(){gl.deleteTexture(P);gl.deleteTexture(B);gl.deleteBuffer(buffer);gl.deleteVertexArray(vao)}}
}
