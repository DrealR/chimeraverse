// The same answers, written before the rule and never read from it: grains are counted out one by one.
const count=(have,asked)=>{let left=have,gone=0;while(left>0&&gone<asked){left--;gone++}return [gone,left]}
export const cases=Object.freeze({moved:(have,asked)=>count(have,asked)[0],stays:(have,asked)=>count(have,asked)[1]})
