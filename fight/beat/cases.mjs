// The independent answer for each rule. Written before the rule, and never read from it.
export const cases=Object.freeze({
  // Rows are what the body is doing: resting, flying, acting, thrown. Columns are the thirds of skill.
  // The answer is how many of the 120 steps a second one pose is held. 0 is a new pose every step.
  count(skill,moment){
    const third=['0'.repeat(85),'1'.repeat(85),'2'.repeat(86)].join('')[skill]
    return [[0,0,0],[15,10,5],[15,10,5],[0,0,0]][moment]?.[third]??0
  },
  // The bond a pair still lacks, against the edges where their beats come one step nearer.
  // The three rows are the only beats two clocks can share: 5, 10 and 15 steps.
  apart(beat,bond){
    const edges={5:[63,189],10:[25,75,125,175,225],15:[18,54,90,126,162,198,234]}[beat]??[]
    return edges.filter(edge=>255-bond>=edge).length
  }
})
