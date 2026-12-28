export const cases={
  missing(takes,holds){return Math.max(0,takes-holds)},
  speaks(line,held){const fresh=held>=4,kind=held-4;const who=['show','answer','great','question'][line];if(!who)return 0
    if(fresh&&kind===3)return Number(who==='great'||who==='question') // a question to everybody here is not talked over
    return Number(!(who==='show'&&fresh&&kind===1))}
}
