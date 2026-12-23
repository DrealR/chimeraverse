// The independent answer for each rule. Written before the rule, and never read from it.
export const cases=Object.freeze({
  // Rows are the blades out: none, one side, the other, both. Columns are the guard: fresh, late, none.
  // 0 nothing, 1 clash, 2 hit, 3 spring, 4 soak.
  blow(guard,strikes){
    const kind=guard===255?2:guard>12?1:0
    return [[0,0,0],[3,4,2],[3,4,2],[1,1,1]][strikes]?.[kind]??0
  },
  // Fifteen hundredths of a second of light is the threshold. Past it nothing can shut the door.
  door(lit,hand){
    const held=hand===1
    return ['chalk','opening','closing','yours'].indexOf(lit>=15?'yours':held?'opening':lit>=1?'closing':'chalk')
  },
  // One written character is one byte. Only the ten digits say how strong a house is.
  // 0 falls, 1 stands, 2 cannot be read, and what cannot be read holds nothing up.
  stand(mark,wind){
    const digit='0123456789'.indexOf(String.fromCharCode(mark))
    return digit<0?2:Number(digit>=wind)
  },
  // A blow teaches how hard it was, once. The line never forgets, and the same blow again adds nothing.
  learn(known,blow){return Math.max(known,blow)},
  // When the fight flies on. `stay` is whole seconds in this world, held at 255. `cause` is 0 nothing,
  // 1 a throw faster than sound, 2 a new round, 3 both at once, and anything else means stay here.
  // 0 stay, 1 the throw, 2 the round, 3 the time.
  roam(stay,cause){
    const why=['nothing','throw','round','throw'][cause]
    if(why===undefined||stay<15)return 0
    return {throw:1,round:2}[why]??(stay>=45?3:0)
  }
})
