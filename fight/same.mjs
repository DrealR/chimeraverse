// The same sum gives the same answer on every phone, laptop and browser.
// The language promises that for + - * / and sqrt, and only for those: sin, exp, pow, hypot and the rest may round
// differently from one browser to the next (ECMAScript calls them "implementation-approximated"). In a fight, a last
// digit that differs is a different fight two seconds later. So the law of the fight uses these instead, built only
// from the sums that are promised. `Same` has every name Math has; the ones not here are exact already.
const M=globalThis.Math,{abs,sqrt,floor,round,min,PI}=M
const TWO=new Float64Array(2100);{let p=1;for(let k=0;k<=1023;k++){TWO[k+1074]=p;p*=2}p=.5;for(let k=-1;k>=-1074;k--){TWO[k+1074]=p;p*=.5}}
const LN2H=.6931471803691238,LN2L=1.9082149292705877e-10,P1=1.5707963267341256,P2=6.077100506303966e-11,P3=2.0222662487959506e-21
const part=new DataView(new ArrayBuffer(8))
export function exp(x){
  if(x!==x)return x;if(x>709.782712893384)return Infinity;if(x<-745.1332191019412)return 0
  const k=round(x/.6931471805599453),r=x-k*LN2H-k*LN2L;let s=1;for(let i=17;i>0;i--)s=1+r*s/i
  return k>1023?s*TWO[2097]*2:k<-1021?s*TWO[k+1074+60]*TWO[1074-60]:s*TWO[k+1074]
}
export function log(x){
  if(x!==x||x<0)return NaN;if(x===0)return -Infinity;if(x===Infinity)return x
  let e=0;if(x<2.2250738585072014e-308){x*=TWO[1074+54];e=-54}
  part.setFloat64(0,x);const h=part.getUint32(0);e+=(h>>>20)-1023;part.setUint32(0,h&0xFFFFF|0x3FF00000);let m=part.getFloat64(0);if(m>1.4142135623730951){m*=.5;e++}
  const s=(m-1)/(m+1),z=s*s;let t=0;for(let i=27;i>0;i-=2)t=t*z+1/i
  return e*LN2H+(2*s*t+e*LN2L)
}
export function pow(x,y){
  if(y===0)return 1;if(x!==x||y!==y)return NaN;if(y===1)return x;if(y===2)return x*x;if(y===.5&&x>=0)return sqrt(x)
  const whole=floor(y)===y;if(whole&&abs(y)<=64){let n=abs(y),b=x,r=1;while(n){if(n%2===1)r*=b;b*=b;n=floor(n/2)}return y<0?1/r:r}
  if(x===0)return y>0?0:Infinity;if(x<0)return whole?(y%2===0?1:-1)*exp(y*log(-x)):NaN
  return exp(y*log(x))
}
const sinOf=r=>{const z=r*r;let s=0;for(let i=19;i>1;i-=2)s=(1+s)*(0-z)/(i*(i-1));return r+r*s},cosOf=r=>{const z=r*r;let s=0;for(let i=20;i>1;i-=2)s=(1+s)*(0-z)/(i*(i-1));return 1+s}
function turn(x,q){if(!(abs(x)<Infinity))return NaN;const n=round(x/(PI/2)),r=x-n*P1-n*P2-n*P3,k=((n+q)%4+4)%4;return k===0?sinOf(r):k===1?cosOf(r):k===2?0-sinOf(r):0-cosOf(r)}
export const sin=x=>x===0?x:turn(x,0),cos=x=>turn(x,1),tan=x=>sin(x)/cos(x)
export function atan(x){
  if(x!==x)return x;const a=abs(x);if(a===0)return x;if(a===Infinity)return x>0?PI/2:0-PI/2
  let v=a>1?1/a:a;v/=1+sqrt(1+v*v);v/=1+sqrt(1+v*v);const z=v*v;let t=0;for(let i=31;i>0;i-=2)t=1/i-z*t
  let r=4*v*t;if(a>1)r=PI/2-r;return x<0?0-r:r
}
export function atan2(y,x){
  if(x!==x||y!==y)return NaN;if(y===0)return x>0||x===0&&1/x>0?y:1/y>0?PI:0-PI;if(x===0)return y>0?PI/2:0-PI/2
  if(abs(x)===Infinity&&abs(y)===Infinity)return (y>0?1:-1)*(x>0?PI/4:3*PI/4);const r=atan(y/x);return x>0?r:y>0?r+PI:r-PI
}
export const asin=x=>abs(x)>1?NaN:atan2(x,sqrt((1-x)*(1+x))),acos=x=>abs(x)>1?NaN:atan2(sqrt((1-x)*(1+x)),x)
export function hypot(...v){let s=0;for(const x of v)s+=x*x;return sqrt(s)}
export const sinh=x=>abs(x)<1e-5?x:(exp(x)-exp(0-x))/2,cosh=x=>(exp(x)+exp(0-x))/2,tanh=x=>x>22?1:x<-22?-1:abs(x)<1e-5?x:1-2/(exp(2*x)+1)
export const cbrt=x=>x===0?x:x<0?0-exp(log(0-x)/3):exp(log(x)/3),log2=x=>log(x)/.6931471805599453,log10=x=>log(x)/2.302585092994046,expm1=x=>abs(x)<1e-5?x+x*x/2:exp(x)-1,log1p=x=>abs(x)<1e-5?x-x*x/2:log(1+x)
export const LOOSE=['sin','cos','tan','asin','acos','atan','atan2','sinh','cosh','tanh','exp','expm1','log','log1p','log2','log10','pow','hypot','cbrt']
const Same={};for(const k of Object.getOwnPropertyNames(M))Same[k]=M[k];Object.assign(Same,{sin,cos,tan,asin,acos,atan,atan2,sinh,cosh,tanh,exp,expm1,log,log1p,log2,log10,pow,hypot,cbrt});for(const k of ['asinh','acosh','atanh'])delete Same[k]
Object.freeze(Same);export {Same}
