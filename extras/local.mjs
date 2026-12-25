// Keep a correction or a new draft when a question changes. Only a command
// already submitted and refused belongs to the old round.
export function field(input){
  let rejected=null
  function fresh(){rejected=null;input.setCustomValidity('')}
  input.addEventListener('input',fresh)
  return {
    sent(ok){
      rejected=ok===false?input.value:null
      if(ok===true)input.value=''
      else if(ok===false)input.select()
    },
    round(){
      if(rejected!==null&&input.value===rejected)input.value=''
      fresh()
    }
  }
}
