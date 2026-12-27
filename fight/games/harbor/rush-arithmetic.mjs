// Optional arithmetic for exchanges shared between JS engines. The native
// transcendental functions differ in the last bits across machines. In a
// dense field a tiny yaw error can eventually change which two rigs meet.
// The shared rules use only elementary binary64 operations, comparisons,
// integer reduction and square root. Nothing is patched on the global Math.
// Domains here are arena angles, finite velocities and positive body sizes.
// This is not a general-purpose library for arbitrary floats.
const {abs,PI,round,sqrt}=Math
const quarter=PI/4,half=PI/2
// Split pi/2 so the high product is exact for all turns in a match.
const high=1.5707963267341256,low=6.077100506506192e-11
function sine(t){
 const u=t*t
 return t+t*u*(-1/6+u*(1/120+u*(-1/5040+u*(1/362880+u*(-1/39916800+
    u*(1/6227020800+u*(-1/1307674368000+u/355687428096000)))))))
}
function cosine(t){
 const u=t*t
 return 1+u*(-1/2+u*(1/24+u*(-1/720+u*(1/40320+u*(-1/3628800+
    u*(1/479001600+u*(-1/87178291200+u*(1/20922789888000-u/6402373705728000))))))))
}
function wave(x,phase){
 const n=round(x/half),t=(x-n*high)-n*low
 switch((n+phase)&3){
    case 0:return sine(t)
    case 1:return cosine(t)
    case 2:return -sine(t)
    default:return -cosine(t)
 }
}
function sin(x){return x===0?x:wave(x,0)}
function cos(x){return wave(x,1)}
// First octant → rotate by 45 degrees if needed → half angle. The series
// sees |t| <= tan(pi/16), including for near-vertical movement.
function atan2(y,x){
 if(y===0){
    const back=x<0||Object.is(x,-0)
    return back?(Object.is(y,-0)?-PI:PI):y
 }
 if(x===0)return y<0?-half:half
 const u=abs(x),v=abs(y),steep=v>u,r=steep?u/v:v/u
 const turn=r>.41421356237309503,s=turn?(r-1)/(r+1):r
 const t=s/(1+sqrt(1+s*s)),z=t*t
 const a=2*t*(1-z*(1/3-z*(1/5-z*(1/7-z*(1/9-z*(1/11-z*(1/13-z*(1/15-
    z*(1/17-z*(1/19-z*(1/21-z/23)))))))))))
 const b=turn?quarter+a:a,c=steep?half-b:b,d=x<0?PI-c:c
 return y<0?-d:d
}
function asin(x){return atan2(x,sqrt((1-x)*(1+x)))}
function hypot(x,y){return sqrt(x*x+y*y)}
const ln2=.6931471805599453
function exp(x){
 const k=round(x/ln2),r=x-k*ln2
 let a=1
 for(let j=15;j>=1;j--)a=1+r*a/j
 // Raising two to an integral power only shifts the exponent.
 return a*(Math.pow(2,k))
}
// Only used with nonnegative bases and positive, fixed exponents. Scale
// the mantissa near one, then log(m) = 2 atanh((m-1)/(m+1)).
function pow(x,n){
 if(x===0||x===1)return x
 if(x<0||!Number.isFinite(x))return NaN
 if(n===1.5)return x*sqrt(x)
 let k=0
 while(x<.7071067811865476){x*=2;k--}
 while(x>1.4142135623730951){x*=.5;k++}
 const t=(x-1)/(x+1),z=t*t
 let p=1/23
 for(let i=21;i>=1;i-=2)p=1/i+p*z
 return exp(n*(k*ln2+2*t*p))
}
export const sharedMath=Object.freeze({sin,cos,atan2,asin,hypot,exp,pow})
export const mathOf=owner=>owner.arithmetic==='shared-1'?sharedMath:Math
