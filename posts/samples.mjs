// Posts to try. Every one of them was written for this game by the people who make it. None is anybody's real post.
export const samples=Object.freeze([
  {name:'A question',post:'If every child could learn anything they wanted for free, what would we still need a school for?',replies:['Yes, and I agree we would still need one. To learn how to be with other people.','No. That is wrong. A school is four walls and a bell.','Somebody has to open the door in the morning']},
  {name:'A joke',post:'Why did the lighthouse quit its job? It was tired of being the only bright one in the room. haha',replies:['haha yes, exactly. Good night, lighthouse','No, it just needed a lighter workload']},
  {name:'A list',post:'Five things worth keeping:\n1. Bread you made yourself\n2. Letters from your grandmother\n3. One good knife\n4. A friend who tells you no\n5. The long way home',replies:['True. The long way home is the best one']},
  {name:'A cheer',post:'WE DID IT! Two years of nights and weekends and our little paper plane finally FLIES!!! Thank you, thank you, thank you!',replies:['YES! I love this so much','I never doubted you']},
  {name:'A thought',post:'The quiet part of building something is the part nobody films. You carry stones for a year and it still looks like a field. Then one morning there is a bridge, and everybody says it came out of nowhere.',replies:['Exactly right. Nobody films the stones','No, some of us like watching the stones','What was the first stone?']}
].map(s=>Object.freeze({...s,sample:true,replies:Object.freeze(s.replies)})))
