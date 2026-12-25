// What a first picture is worth. Written before the rule, and never read from it.
export const cases=Object.freeze({
  // `far`: metres to the first thing in this part of the picture. `edge`: 0 the middle, 5 the outermost. 125 is worth nothing, 150 the most, below 125 it costs. 25 to one whole point.
  // Under 16 m it is in the way: six for every metre. To 34 m it gets better, a town is best, and from 120 m on it is only sea and sky.
  view(far,edge){
    if(far<16)return 6*far
    const good=far>=120?11:far>=34?25:5+Math.floor((far-16)*10/9)
    return 125+Math.floor(good*(10-Math.min(5,edge))/10)
  },
  // `room`: cells of flat dry ground within 16 m, 197 at the most. `most`: the best any place in this town has. 1: somebody may begin here.
  begin(room,most){return room>=110&&(room>=most||most-room<=Math.floor(most/14))?1:0}
})
