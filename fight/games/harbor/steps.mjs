// One word for controls, a saved match, a join, and the next round.
// New full fields opt in when this overlay is installed. An old record with
// no ground field is always 0. The private controls 1 and 3 have no page URL.
export const GROUND=2
export function movementRevision(value=0,full=true){
 if(!Number.isSafeInteger(value)||value<0||value>3||value!==0&&!full)
   throw RangeError('Unknown movement revision')
 return value||0
}
export function fromAddress(params,full=true){
 const a=params.getAll('ground')
 if(!a.length)return full?GROUND:0
 if(a.length!==1||!/^(0|2)$/.test(a[0]))throw RangeError('Expected one public movement revision')
 return movementRevision(Number(a[0]),full)
}
export function movementWords(value,full=true){
 const ground=movementRevision(value,full)
 return ground?{ground}:null
}
