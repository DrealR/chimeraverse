// The independent answer for who draws what. Written before the rule, and never read from it.
// `kind` is what stands between things. `size` is how big it is, in tenths of a metre: a cloud from its middle to its
// edge one second in, a splash from rim to rim. 255 is that or more.
// 0 nobody, 1 the air, 2 the ink, 3 the ink first and then the air keeps what still hangs.
export const kinds=['nothing','haze','shaft','rain','sea','dust','smoke','spray','fire','spark','ring','impact']
export const BIG=50
export const cases=Object.freeze({
  painter(kind,size){
    const name=kinds[kind]
    if(['haze','shaft','rain','sea'].includes(name))return 1 // always there, so never a drawing
    if(size===0)return 0
    if(['fire','spark','ring','impact'].includes(name))return 2 // light and blows are drawn, small or large
    if(['dust','smoke','spray'].includes(name))return size>=BIG?3:1
    return 0
  }
})
