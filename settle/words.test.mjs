import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {read,MOVES} from './words.mjs'
import {questions} from './questions.mjs'
const dog=questions[0].sides
const move=t=>read(t,dog)?.move,side=t=>read(t,dog)?.side
test('the moves are these fifteen, and nobody can change the list',()=>{assert.deepEqual([...MOVES].sort(),['away','beam','dodge','down','fast','grab','guard','hurl','left','near','right','spin','strike','up','well']);assert.ok(Object.isFrozen(MOVES))})
test('a side is picked by its number, its name or a short word for it',()=>{
  for(const t of ['1','#1','team 1','sandwich','Sandwich!!','yes','YES'])assert.deepEqual(read(t,dog),{side:0},t)
  for(const t of ['2','team 2','no','not a sandwich','NOT A SANDWICH','Not a sandwich.'])assert.deepEqual(read(t,dog),{side:1},t)
})
test('a move is read as people type it',()=>{
  const says={strike:['strike','hit','attack','hit him!','punch','ATTACK NOW'],grab:['grab','catch him','throw','toss'],beam:['beam','laser','fire the beam'],hurl:['hurl','throw a car','rubble'],well:['well','gravity','black hole'],guard:['guard','block','shield','defend'],dodge:['dodge','roll','sidestep'],up:['up','fly','fly up','jump'],down:['down','dive','drop'],left:['left','go left'],right:['right','go right'],near:['closer','chase','get him'],away:['back off','run','run away','fly away'],spin:['spin','spin attack'],fast:['fast','faster','speed']}
  for(const [m,list] of Object.entries(says))for(const t of list)assert.equal(move(t),m,t)
})
test('other languages reach the same moves',()=>{for(const [t,m] of [['ataca','strike'],['golpea','strike'],['bloquea','guard'],['défends','guard'],['esquiva','dodge'],['vuela','up'],['izquierda','left'],['derecha','right'],['rayo','beam'],['agarra','grab'],['huye','away'],['frappe','strike'],['angriff','strike'],['攻撃','strike'],['防御','guard'],['攻击','strike'],['атака','strike'],['공격','strike'],['हमला','strike']])assert.equal(move(t),m,t)})
test('stretched, shouted and decorated words are still the word',()=>{for(const t of ['attaaaaack','A T T A C K','attack 🔥🔥','  attack  ','attack!!!!'])assert.equal(move(t),'strike',t)})
test('a line can say a side and a move at once',()=>{assert.deepEqual(read('team 2 block',dog),{side:1,move:'guard'});assert.deepEqual(read('sandwich attack',dog),{side:0,move:'strike'});assert.deepEqual(read('2 beam',dog),{side:1,move:'beam'})})
test('talk is only talk',()=>{for(const t of ['nice fight','hello','lol','who is winning','what is this','good guard by the blue one','12','3','100','i had a sandwich today and it was great','no way','oh no','right?? that was crazy','the left one is winning','wow the city','is this real','.','','   ','🔥'])assert.equal(read(t,dog),null,JSON.stringify(t))})
test('nothing that is typed can break it',()=>{for(const t of [null,undefined,7,{},[],NaN,'x'.repeat(1e6),'__proto__','constructor','toString','hasOwnProperty','<script>attack</script>','attack http://a.b','\u202eattack\u0000'.repeat(500),'\ud800'])assert.doesNotThrow(()=>read(t,dog));for(const t of ['__proto__','constructor','toString','valueOf','<script>attack</script>','attack a.b/c','x'.repeat(1e6)])assert.equal(read(t,dog),null,t.slice(0,30));for(const s of [undefined,null,[],[{}],[{name:'',says:['']},{name:'',says:null}]])assert.doesNotThrow(()=>read('1',s))})
test('a side whose word is also a move is the side, for everyone, all round',()=>{const s=[{name:'Fly',says:['fly']},{name:'Invisible',says:['invisible']}];assert.deepEqual(read('fly',s),{side:0});assert.deepEqual(read('up',s),{move:'up'})})
test('every question can be answered with its own words, and no word belongs to both sides',()=>{for(const q of questions){const all=q.sides.flatMap(s=>s.says);assert.equal(new Set(all).size,all.length,q.ask);q.sides.forEach((s,i)=>[...s.says,s.name,String(i+1)].forEach(w=>assert.deepEqual(read(w,q.sides),{side:i},q.ask+' '+w)))}})
test('a tag, a name, a command or an address is not a word for us, even when a move stands in it',()=>{for(const t of ['@beam','/beam','#beam','please.go beam','<beam>','www. beam','beam https:'])assert.equal(read(t,dog),null,t);assert.deepEqual(read('beam',dog),{move:'beam'})})
test('two different moves in one line are no move, the same one twice is one',()=>{assert.equal(read('beam strike',dog),null);assert.equal(read('1 beam strike',dog),null);assert.deepEqual(read('beam beam',dog),{move:'beam'})})
test('a line longer than a move could ever be is not read',()=>{const long='beam '.repeat(30);assert.ok(long.length>80);assert.equal(read(long,dog),null);assert.deepEqual(read('beam '.repeat(10),dog),{move:'beam'})})
