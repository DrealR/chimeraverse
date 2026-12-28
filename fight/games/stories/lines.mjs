// Twelve short ring-only core lines per temper across six tones, plus honest arc-specific lines
// for steals, abandonments, voluntary splits, comebacks, cross-round payback, rescues, and knockouts.
// Rule: at most nine words even with a two-word name. Never about looks, origin, family or anything outside the ring.
// Rule: no gendered pronouns, no dashes, no borrowed quotes, and never claim a state or exchange that contradicts the fight.
const {imul}=Math
export const MAX_WORDS=9
export const TONES=Object.freeze(['gloat','tease','respect','grudge','thanks','losing'])
export const TEMPER_KEYS=Object.freeze(['open','alone','proud','kind','wild','careful'])

const bank=o=>Object.freeze(Object.fromEntries(Object.entries(o).map(([k,v])=>[k,Object.freeze(v)])))

export const LINES=Object.freeze({
  open:bank({
    gloat:['Took that exchange right from you, {B}!','That clash went my way!'],
    tease:['Left yourself wide open there, {B}.','Way off target on that pass.'],
    respect:['Sharp flying up here, {B}. Respect.','Read my rush right away.'],
    grudge:['I owe you one for that, {B}.','That last blow won\'t slide.'],
    thanks:['Right on time with that cover, {B}!','Good looking out up here!'],
    losing:['Alright {B}, you had me there.','Rough clash. You took that one.']
  }),
  alone:bank({
    gloat:['Handled that on my own, {B}.','Couldn\'t keep my pace.'],
    tease:['Too slow to answer that, {B}.','All that light, zero aim.'],
    respect:['Steady flying, {B}. You hold well.','Held your air well there.'],
    grudge:['{B}, you\'re next on my list.','We\'re not finished yet.'],
    thanks:['Didn\'t ask, {B}, still helped.','I owe you one opening.'],
    losing:['You found the gap that time, {B}.','Tough round. I\'ll adjust.']
  }),
  proud:bank({
    gloat:['My light won that exchange, {B}.','Couldn\'t match my flight.'],
    tease:['Bring a sharper rush next time, {B}.','You call that a strike?'],
    respect:['Strong work in the sky, {B}.','Sharp read. I see you.'],
    grudge:['{B}, you\'ll pay for that.','Nobody walks past that unscathed.'],
    thanks:['Timely cover, {B}. I remember debts.','Solid save. I\'ll return it.'],
    losing:['{B}, enjoy that edge while it lasts.','One slip, never a second.']
  }),
  kind:bank({
    gloat:['Got the better of that clash, {B}.','My light found the opening.'],
    tease:['{B}, watch your flank next pass.','Saw that rush coming early.'],
    respect:['Fine flying out there, {B}. Respect.','Stayed calm under heavy fire.'],
    grudge:['{B}, that hit was uncalled for.','I\'m done holding back now.'],
    thanks:['{B}, you pulled me out of trouble.','I\'ve got your wing next.'],
    losing:['{B}, too swift for me right there.','Hard blows. You earned that edge.']
  }),
  wild:bank({
    gloat:['Took that whole sky, {B}!','Boom! That shook the whole ring!'],
    tease:['Hit harder, {B}, barely felt it!','Running out of breath yet?'],
    respect:['Wild pace up there, {B}!','Yes! Keep throwing sparks!'],
    grudge:['Oh, I\'m coming right back, {B}!','Picked the wrong fight today!'],
    thanks:['Clutch save, {B}! Let\'s fly!','Huge rescue! Now watch this!'],
    losing:['Haha, alright {B}, that one stung!','Whoa, you hit harder than expected!']
  }),
  careful:bank({
    gloat:['Read your drift before you moved, {B}.','Your guard folded right on cue.'],
    tease:['{B}, same feint twice in a row.','Too eager on that dive.'],
    respect:['Steady flight, {B}. Hard to read.','Smart weave through my guard.'],
    grudge:['I know your rhythm now, {B}. Watch.','That strike stays on file.'],
    thanks:['Right on cue, {B}. Well judged.','Shut my flank gap fast.'],
    losing:['Misread your turn there, {B}. Noted.','You set the tempo right there.']
  })
})

export const ARC_LINES=Object.freeze({
  steal:Object.freeze({
    worker:bank({
      open:['Hey {B}, that finish was mine!','Did all the work for you!','{B}, you swept right into my finish!','Set that knockout up on a plate!'],
      alone:['{B}, you sniped my finish.','Took the last blow. Noted.','My work, your last hit, {B}.','Stay off my knockouts.'],
      proud:['{B}, you stole my knockout.','Wait your turn for a finish.','You took credit for my work, {B}.','Claim your own knockout next time.'],
      kind:['{B}, I did the work on that.','Not fair swooping in like that.','{B}, you jumped right ahead of me.','Thought that finish was already mine.'],
      wild:['Hey {B}, hands off my knockout!','You really swiped that finish?!','Whoa {B}, that knockout had my name!','Snatched it right under my wing!'],
      careful:['You waited for my finish, {B}. Noted.','Slick swoop on my work.','Let me spend my light first, {B}.','Hijacked my knockout. Remember that.']
    }),
    finisher:bank({
      open:['Saw an open finish, {B}. Took it!','First to close it wins!','Ring stays open until it drops, {B}!','Had the clear lane on it!'],
      alone:['Close it faster next time, {B}.','Open target, my finish.','Nobody owns a standing fighter, {B}.','I don\'t wait for slow closers.'],
      proud:['I finish what you leave open, {B}.','Too slow to close it.','Faster blade takes the finish, {B}.','Should\'ve sealed it before I arrived.'],
      kind:['My bad, {B}, saw the opening first.','Couldn\'t leave that target open.','Didn\'t mean to swipe that one, {B}.','Had to close it fast there.'],
      wild:['Snooze in the sky, lose it, {B}!','Haha, faster hands take the finish!','Too open to pass up, {B}!','Boom! Thanks for softening them up!'],
      careful:['Left the finish open, {B}. I closed.','Calculated grab. Nothing personal.','Best window in the sky, {B}.','You left one blow unspent.']
    }),
    finisherLow:bank({
      open:['Took your opening, {B}. Tough fight.','Had to close that fast. Respect.','Saw a sliver and took it, {B}.','Your work set that finish up.'],
      alone:['Took the opening, {B}. You worked hard.','Had to close it. Fair play.','Grabbed the last blow, {B}. Credit due.','You did the heavy lifting.'],
      proud:['I closed it, {B}, credit your work.','Took the finish, barely stood myself.','You wore them down well, {B}.','Hard fight. I caught the gap.'],
      kind:['Sorry {B}, needed that finish badly.','Credit to you on that one.','You did the real work there, {B}.','My bad. Barely hanging on myself.'],
      wild:['Snagged your finish, {B}, hanging by threads!','Barely caught that last hit! Respect!','You did the work there, {B}!','Had to grab that opening!'],
      careful:['Took your finish, {B}. Credit your setup.','Narrow margin. Had to close it.','You built that opening, {B}. Noted.','Closed your target, rough ring today.']
    })
  }),
  abandoned:Object.freeze({
    left:bank({
      open:['Where were you out there, {B}?','Left me hanging in the air!','{B}, needed you on my wing there!','Turned around and you were gone!'],
      alone:['Knew I couldn\'t count on you, {B}.','Should\'ve flown solo from the start.','Won\'t wait on your cover again, {B}.','I\'ll hold my own air.'],
      proud:['You left me hanging out there, {B}.','Left your own partner alone.','Empty wing when it counted, {B}.','Don\'t ask to team again.'],
      kind:['Needed your cover back there, {B}.','Thought we had each other\'s backs.','{B}, I looked for you up there.','Wish you\'d stayed with me.'],
      wild:['{B}, you really bailed on me?!','Left me alone in that storm!','Hey {B}, where\'d my partner go?!','Walked right out on me?!'],
      careful:['You hung back when it mattered, {B}.','I noted who stayed out.','No cover on my flank, {B}. Noted.','Counted on your wing. Mistake.']
    }),
    leaver:bank({
      open:['Couldn\'t reach you in time, {B}.','My line broke away there.','Lost sight of your wing, {B}.','Tried to cut back to you.'],
      alone:['I fly my own line, {B}.','Every fighter holds their own air.','Lost the angle to help, {B}.','Couldn\'t cross that gap in time.'],
      proud:['Had to protect my own angle, {B}.','Hold your own sky next time.','Couldn\'t throw away my position, {B}.','Bad angle to dive in there.'],
      kind:['Sorry {B}, I lost the angle.','I\'ll be closer next round.','My fault, {B}, got pushed wide.','Wanted to reach you in time.'],
      wild:['Got pulled across the ring, {B}!','Whole sky went sideways there!','Couldn\'t break back fast enough, {B}!','Ring split us right apart!'],
      careful:['Bad odds to jump in there, {B}.','Had to reset my position.','The line closed before I moved, {B}.','No safe angle to reach you.']
    }),
    walked:bank({
      open:['Needed my own air out there, {B}.','Split off to fly my line.','Time to fight solo again, {B}.','Better on my own wing now.'],
      alone:['I fly sharper on my own, {B}.','Solo air suits me better.','Done sharing one line, {B}.','My sky, my own fight.'],
      proud:['Better flying solo than carrying you, {B}.','I don\'t need a partner.','My own sky from here, {B}.','Stronger on my own wing.'],
      kind:['Had to fly my own way, {B}.','No hard feelings, going solo.','Time to split our lines, {B}.','See you on the other side.'],
      wild:['Going solo now, {B}! Catch me!','Time to cut loose alone!','Too crowded on one wing, {B}!','Flying my own chaos now!'],
      careful:['Solo odds looked cleaner there, {B}.','Better angle on my own.','Had to break our formation, {B}.','My read said split up.']
    })
  }),
  comeback:Object.freeze({
    riser:bank({
      open:['Turned that whole fight around, {B}!','Didn\'t stay down for long!','Came roaring right back, {B}!','Flipped the whole ring right around!'],
      alone:['Counted me out too soon, {B}.','Tide just turned right back.','Never finished until I drop, {B}.','Still flying and hitting back.'],
      proud:['Thought you had me beat, {B}?','Watch how fast the sky flips.','Never doubt my second wind, {B}.','Celebrated one pass too early.'],
      kind:['Found my second wind there, {B}.','Never count anyone out early.','Dug deep and came back, {B}.','Glad I stayed in that fight.'],
      wild:['Boom! What a comeback, {B}!','Back from the brink! Feel that?!','Thought I was done, {B}?! Watch!','No quitting in this sky!'],
      careful:['Read the turn and answered, {B}.','Patience flips the whole match.','Waited for your opening, {B}. Answered.','Shifted the tempo right back.']
    }),
    payback:bank({
      open:['Owed you that from last round, {B}!','Remember last round? Even now!','Paid back last round\'s drop, {B}!','Came into this round ready!'],
      alone:['Last round was yours, {B}. Not this.','Remembered that drop from before.','Debt from last round paid, {B}.','Told myself you were first.'],
      proud:['Last round was a fluke, {B}.','Paid back last round in full.','You dropped me once, {B}. Even now.','Nobody keeps an edge on me.'],
      kind:['Wanted a rematch after last round, {B}.','Glad we met again this round.','Owed you a real answer, {B}.','Learned from last round\'s drop.'],
      wild:['Payback for last round, {B}! Boom!','Remember dropping me?! My turn!','Been waiting all break for you, {B}!','Round two goes my way!'],
      careful:['Studied last round\'s drop, {B}. Answered.','Adjusted from last round. Worked.','Won\'t fall to that twice, {B}.','Closed the gap from last round.']
    }),
    riserOut:bank({
      open:['Almost turned that round on you, {B}.','Nearly had the comeback there!','Next time my rally sticks, {B}.','Gave you a real scare there.'],
      alone:['Almost flipped it on you, {B}.','Came close to taking it back.','Next round the turn holds, {B}.','You felt the tide shift.'],
      proud:['Almost took it back from you, {B}.','Next rally ends your round.','One pass away from flipping it, {B}.','You barely held that lead.'],
      kind:['Almost pulled off the rally, {B}.','Gave it everything coming back.','Tough finish after that rally, {B}.','You held off my comeback.'],
      wild:['Almost flipped the whole sky, {B}!','So close to stealing that back!','Next time the comeback finishes, {B}!','Made you sweat on that rally!'],
      careful:['Nearly turned the tempo there, {B}.','Rally fell just shy.','Good defense against my turn, {B}.','Almost solved your lead. Noted.']
    }),
    foe:bank({
      open:['Whoa {B}, you really rallied back!','Didn\'t expect that comeback!','You flipped the momentum fast, {B}!','Serious grit coming back there!'],
      alone:['You clawed back well, {B}.','Strong rally. Earned respect.','Didn\'t break under pressure, {B}.','Sharp turnaround in the air.'],
      proud:['Nice rally, {B}, won\'t last.','Credit where due. Sharp turnaround.','You earned a second look, {B}.','Strong push back. Respect.'],
      kind:['What a rally, {B}. Respect!','You really turned that around.','Never gave up up there, {B}.','Heart like that wins rounds.'],
      wild:['Haha, love a comeback fight, {B}!','Now THAT\'S a turnaround!','Came back swinging hard, {B}!','Yes! That\'s a real rally!'],
      careful:['Good recovery, {B}. Sharp turn.','Flipped the momentum cleanly.','Impressive adjustment under fire, {B}.','Read my lead and broke it.']
    })
  }),
  ended:Object.freeze({
    winner:bank({
      open:['Dropped you clean that round, {B}!','Closed that fight right out!','Took the last blow clean, {B}!','Got the finish right there!'],
      alone:['Finished it, {B}. Clean drop.','That\'s your round over.','Closed your sky down, {B}.','One clean drop. Done.'],
      proud:['Put you down clean, {B}.','Closed you out clean.','My sky at the finish, {B}.','Outlasted you in that bout.'],
      kind:['Good fight, {B}. Had to close it.','Tough bout. See you next round.','Hard fought to the finish, {B}.','Respect on that bout.'],
      wild:['Down you go, {B}! What a finish!','Knocked you right out!','Boom! Lights out that round, {B}!','What a drop right there!'],
      careful:['Closed out that bout cleanly, {B}.','Clean finish on that bout.','Found the final opening, {B}.','Sealed that bout right on cue.']
    }),
    winnerLow:bank({
      open:['Got you down, {B}, rough fight after.','Dropped you first. Barely stood.','Hard bout to close out, {B}. Respect.','Took everything to land that drop.'],
      alone:['Put you down, {B}. Paid for it.','Tough finish. Credit your fight.','Got the drop, {B}, barely held on.','Hard earned knockout there.'],
      proud:['Dropped you first, {B}. Tough bout.','Closed you out, cost plenty.','You made me work for it, {B}.','Hard finish. Respect.'],
      kind:['Got the finish, {B}, barely myself.','Tough round for both of us.','Respect, {B}, you pushed me hard.','Good bout. Barely got through.'],
      wild:['Dropped you first, {B}, what a brawl!','Got you down, ring stung me!','Wild bout, {B}! Barely survived that!','You made me pay for that!'],
      careful:['Closed you out, {B}. Heavy cost.','Narrow finish. Respect.','Got the knockout, {B}, rough after.','Tight margin on that finish.']
    }),
    fallen:bank({
      open:['You dropped me, {B}. Next round\'s mine.','Clean knockout. I\'m coming back.','Fair drop, {B}. Ready for round two.','Got me that time. Rematch soon.'],
      alone:['You took that round, {B}. Not next.','Dropped me once. Only once.','You closed it, {B}. Next time\'s mine.','Noted that finish. See you soon.'],
      proud:['Won\'t drop me twice, {B}.','Enjoy that knockout while it lasts.','One round yours, {B}. Not the next.','Remember that drop. I will.'],
      kind:['Clean finish, {B}. You earned that.','You got me fair. Next time.','Well played on that drop, {B}.','Good bout. You closed strong.'],
      wild:['Haha, great knockout {B}! Rematch!','You got me! Run it back!','What a finish, {B}! Next round!','Alright, you earned that drop!'],
      careful:['You found the knockout, {B}. Noted.','Clean drop. I\'ll study that.','Smart finish, {B}. Won\'t repeat my slip.','Closed my window. Well read.']
    })
  }),
  rescue:Object.freeze({
    saved:bank({
      open:['Right on time with that cover, {B}!','Pulled me right out of trouble!','Huge save up here, {B}! Thanks!','Owe you one for that save!'],
      alone:['Didn\'t ask, {B}, still saved me.','Clean cover. I owe you one.','You broke their hold, {B}. Noted.','Timely step in. I remember.'],
      proud:['Well timed save, {B}. I pay debts.','Clean cover. I\'ll return it.','Sharp rescue, {B}. I owe you.','Good eye. Won\'t forget that cover.'],
      kind:['Thank you for the save, {B}!','You had my back up there.','Grateful for that cover, {B}!','I\'ll return that save soon.'],
      wild:['Clutch save, {B}! Let\'s keep flying!','Whoa, right on time! Thanks!','You broke them off me, {B}! Yes!','Best cover in the sky!'],
      careful:['Exact timing on that save, {B}.','Closed the threat cleanly.','Well read cover, {B}. Appreciated.','Saved my position right on cue.']
    }),
    savior:bank({
      open:['Always got your wing out here, {B}!','Happy to cover you up here!','Nobody drops my wingmate, {B}!','Right where you needed me!'],
      alone:['Stay sharp up here, {B}.','Saw the opening and broke it.','Hold your air now, {B}.','Couldn\'t let them finish you.'],
      proud:['Keep flying strong beside me, {B}.','My cover never arrives late.','Stay in the sky, {B}. We roll.','Nobody touches my wing.'],
      kind:['Got your back anytime, {B}.','Glad I reached you in time.','Stay safe up there, {B}!','Always ready to cover you.'],
      wild:['Haha, nobody touches my partner, {B}!','Back in the air! Let\'s go!','Always swooping in for you, {B}!','Not on my watch! Fly!'],
      careful:['Clean window to cover you, {B}.','Keep your angle tight now.','Had the clear line to help, {B}.','Good recovery. Stay with me.']
    })
  }),
  rivalry:Object.freeze({
    lead:bank({
      open:['Keeping you guessing up here, {B}!','Stay sharp, another pass coming!','{B}, I\'ve got your rhythm now!','Fun bout, still my edge!','You\'re chasing my slipstream now, {B}!','Can\'t shake this pressure yet!'],
      alone:['You\'re a beat slow today, {B}.','My line beats yours.','Still ahead of your pace, {B}.','Try a sharper turn next.','Outflying you across this ring, {B}.','Not even close to my wing.'],
      proud:['This sky belongs to me, {B}.','You\'ll need more than that.','Step up your pace, {B}.','Too easy to read you.','Watch how a champion flies, {B}.','Fighting in my shadow now.'],
      kind:['Good exchange, {B}, watch your flank!','Stay sharp on the turn.','Found the faster lane there, {B}.','Keep your guard high next!','Fun duel, {B}, I\'ve got momentum!','Careful on your blind side.'],
      wild:['Come on {B}, show me more!','Haha, can\'t shake me now!','Too fast for you now, {B}!','I\'m just getting warmed up!','Catch my tail lights, {B}!','Whoa, try keeping up here!'],
      careful:['Read that feint early, {B}.','Your left flank stays open.','Controlling this range now, {B}.','You dive way too soon.','Every counter lands on schedule, {B}.','Telegraphing every single turn.']
    }),
    even:bank({
      open:['Even match up here, {B}!','Trading blow for blow. Respect!','You keep answering every pass, {B}!','Great duel in the sky!','Neither wing giving an inch, {B}!','Love a close fight like this!'],
      alone:['You hold your line well, {B}.','Rare to meet steady air.','{B}, you match my pace.','No wasted moves out there.','Fair duel so far, {B}.','You don\'t blink up here.'],
      proud:['Finally a real rival, {B}.','You actually keep up. Respect.','Worthy duel in this sky, {B}.','You earn my full focus.','Good! Make me earn this, {B}.','Now this sky has a real duel.'],
      kind:['What a fierce bout, {B}!','You bring out my best.','Tough and fair up here, {B}.','Respect every blow you land.','Holding dead even with you, {B}.','Glad we crossed paths today.'],
      wild:['Now this is a fight, {B}!','Yes! Keep throwing sparks!','Love trading blows with you, {B}!','Neither of us backing down!','Sparks everywhere, {B}! More of this!','Dead even and loving it!'],
      careful:['Tight margins between us, {B}.','Every pass stays razor close.','Hard to break your guard, {B}.','Even tempo so far.','Zero free openings from you, {B}.','Matching move for move here.']
    }),
    trail:bank({
      open:['You\'ve got me pressed, {B}!','Heavy hits coming in fast.','You\'re winning this exchange, {B}.','Hard to slow you down.','Rough storm you\'re bringing, {B}!','Need room to breathe here!'],
      alone:['You have the edge, {B}.','Too sharp on that run.','Coat\'s wearing thin here, {B}.','Pressed my line right back.','Feeling every strike now, {B}.','Hard to break your pace.'],
      proud:['Enjoy the lead now, {B}.','You\'ve pushed me hard.','Won\'t stay behind long, {B}.','Credit your pressure there.','You rattled my coat, {B}.','Fine, you took first strike.'],
      kind:['You\'re flying circles around me, {B}.','Tough pressure to hold here.','You\'ve got the faster beat, {B}.','Can barely catch a breath.','Strong streak from you, {B}.','Keeping me on defense now.'],
      wild:['Whoa {B}, you\'re hitting hard!','Alright, you\'ve got me reeling!','Stinging passes out there, {B}!','Okay, I felt that streak!','Yikes {B}, save some spark!','Okay, you\'ve got fast hands!'],
      careful:['You\'re ahead on tempo, {B}.','My guard slipped right there.','Need a wider lane, {B}.','Losing this range right now.','Your pressure broke my rhythm, {B}.','Falling behind your pace.']
    })
  }),
  grudge:Object.freeze({
    hunting:bank({
      open:['I\'m not forgetting those hits, {B}!','You and me aren\'t done!','Coming right back for you, {B}!','Got a score to settle!','Turning straight back onto you, {B}!','Settling this right here!'],
      alone:['You started this debt, {B}.','My sights stay locked now.','I settle every blow, {B}.','Not letting you slip past.','I don\'t forget cheap shots, {B}.','Your turn to take fire.'],
      proud:['You\'ll answer for those blows, {B}.','Nobody tags me for free.','I\'m taking that edge back, {B}.','Count on seeing me again.','You owe me a real duel, {B}.','No hiding in this ring.'],
      kind:['That streak went too far, {B}.','I can\'t let that go.','You pushed me into this, {B}.','Time I answered you back.','No more letting you slide, {B}.','You earned my full focus.'],
      wild:['Oh, I\'m hunting you now, {B}!','Woke the wrong rival today!','Watch your skies now, {B}!','Payback starts right now!','Now I\'m locked onto you, {B}!','Run all you want!'],
      careful:['Logged every strike you landed, {B}.','Those hits will cost you.','Waiting for my answer, {B}.','First target on my list.','I owe you a counter, {B}.','Next window belongs to me.']
    })
  })
})

export const wordCount=text=>String(text??'').trim().split(/\s+/).filter(Boolean).length

function shortName(name){
  const parts=String(name??'').trim().split(/\s+/).filter(Boolean)
  if(!parts.length)return 'rival'
  return parts.slice(0,2).join(' ')
}

export function formatLine(template,targetName){
  const filled=String(template??'').replace(/\{B\}/g,shortName(targetName)).replace(/\s+/g,' ').trim()
  if(wordCount(filled)<=MAX_WORDS)return filled
  // If a custom name ever pushed past nine words, use only its first word.
  const first=String(targetName??'').trim().split(/\s+/)[0]||'rival'
  return String(template??'').replace(/\{B\}/g,first).replace(/\s+/g,' ').trim()
}

function hash(...nums){
  let h=2166136261
  for(const n of nums){h=imul(h^(n|0),16777619);h^=h>>>13;h=imul(h,1540483477)}
  return (h^h>>>15)>>>0
}

// Roles whose wording boasts or celebrates an active edge; never picked if caller asked for a humbled/losing tone.
const BOAST_ROLES=new Set(['finisher','riser','winner','lead'])
const BLEND_ARCS=new Set(['rivalry','grudge'])

export function pickEntry({temper='open',tone='tease',arc=null,role=null,targetName='rival',seed=1,count=0,used=null,usedTemplates=null}={}){
  const tk=Object.hasOwn(LINES,temper)?temper:'open'
  const tn=Object.hasOwn(LINES[tk],tone)?tone:'tease'
  const roleOk=role&&!(BOAST_ROLES.has(role)&&(tn==='losing'||(tn==='respect'&&role!=='riser'&&tk!=='kind'&&tk!=='careful')))
  const arcPool=arc&&roleOk&&Object.hasOwn(ARC_LINES,arc)&&Object.hasOwn(ARC_LINES[arc],role)?ARC_LINES[arc][role][tk]:null
  const source=Array.isArray(arcPool)?(BLEND_ARCS.has(arc)?[...arcPool,...LINES[tk][tn]]:arcPool):LINES[tk][tn]
  const all=source.map(raw=>({raw,line:formatLine(raw,targetName)}))
  const freshBoth=all.filter(e=>(!used||!used.has(e.line))&&(!usedTemplates||!usedTemplates.has(e.raw)))
  const freshLine=freshBoth.length?freshBoth:(used?all.filter(e=>!used.has(e.line)):all)
  const pool=freshLine.length?freshLine:all
  const idx=hash(seed,count,tk.charCodeAt(0),tn.charCodeAt(0),tn.charCodeAt(1)||0,arc?arc.charCodeAt(0):0,role?role.charCodeAt(0):0)%pool.length
  return pool[idx]
}

export function pickLine(opts={}){
  return pickEntry(opts).line
}
