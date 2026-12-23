// What becomes of a press. Written before the rule, and never read from it.
// `age` is how many pictures ago the press was made, at sixty a second.
// `why` is everything in its way: 1 down, 2 still swinging or stepping, 4 the round is over, 8 not enough light.
// 0 let it go, 1 use it now, 2 keep it for the next picture, 3 let it go and say why.
export const KEEP=15 // a quarter of a second
export const cases=Object.freeze({
  press(age,why){
    if(why>=16)return 0 // nothing we know
    const soon=!(why&4)&&!(why&8) // being down or mid-swing passes by itself; the other two do not
    if(why===0)return age<=KEEP?1:0
    if(!soon)return 3
    return age<KEEP?2:3
  },
  // The kind rival. `was`: 1 if it is easing now. `end`: 0 only machines met, 1 a person's side won, 2 a person lost.
  // What it does not know is full strength, so a mistake can never leave a rival soft for ever.
  ease(was,end){return [[0,0,1],[1,0,1]][was]?.[end]??(end===2?1:0)}
})
