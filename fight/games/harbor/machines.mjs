// A pilot slot owns a machine. The low bit selects its mechanical rig,
// while team colors, playbook and the human at the controls stay separate.
export const machines=Object.freeze([
  {name:'Kestrel',number:'07',color:'#ff8754',trait:'Heavy frame · Strong guard'},
  {name:'Vesper',number:'19',color:'#88e5ff',trait:'Light frame · Faster in flight'},
  {name:'Keel',number:'41',color:'#ffbe50',trait:'Anchor guard · Brace on solid ground'},
  {name:'Manta',number:'32',color:'#66f0d7',trait:'Glide fins · Longer hover in Stride'}
].map(Object.freeze))
export const machineKey=n=>Number.isInteger(n)&&n>=0&&n<4?n:0
export const modelOf=a=>machines[machineKey(a?.machine??a?.id)]
export const unitName=a=>modelOf(a).name
export const unitNo=a=>modelOf(a).number
// Playbook pairs always face the same four chassis. A manual selection
// puts that frame in the lead on both teams without moving either player.
export const member=(pick,index)=>machineKey(pick)^(index&3)
export function fitMachine(a,key){
 const n=machineKey(key)
 if((n&1)!==a.id)throw Error('Incompatible machine carrier')
 a.machine=n
 if(a.slot!=null)a.frame=machines[n].name
 if(n===2)a.chassisMass*=1.10
}
