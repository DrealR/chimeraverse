// All encounter keys in company.mjs are distinct. Reserve unknown codes.
const phases=[0,1,2,3,4,5,6,7,8,8,8,8,8,8,8]
export const cases=Object.freeze({moon_phase(n,k){
 if(k===1&&n<phases.length)return 8
 return k===0?phases[n]??0:0
}})
