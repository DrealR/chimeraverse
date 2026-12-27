// An edition is a value, like a printed page. Nothing in it can be revised.
// The native diary keeps the reference on its owner and restores that one
// reference. It need not walk through every old roof, name and knuckle again.
// The rule shares unchanged parts between editions. Stop at those boundaries.
function fix(value){
  if(!value||typeof value!=='object'||Object.isFrozen(value))return
  Object.freeze(value)
  for(const key in value)fix(value[key])
}
class Edition{
  constructor(state){
    Object.assign(this,state)
    fix(this)
  }
}
export const edition=state=>state instanceof Edition?state:new Edition(state)
