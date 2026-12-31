// alive@1: what each of them says, and the moment that has to have happened first. Plain data, copied from the finished table train/alive/voices.json.
// Only lines whose moment exists in the match today are in here. Everything is ours, none of it is a quotation.
//
// seat: whose line. name: who has to be sitting there, by the name the picture uses. on: the event that makes it true, and whose side of it they are on.
// on.after: what had to be done to them not long before (within, in seconds). Seat 15 has its own row in the table and none here.
const line=(id,seat,name,say,on)=>Object.freeze({id,seat,name,say,on:Object.freeze({...on,...(on.after?{after:Object.freeze({...on.after,events:Object.freeze([...on.after.events])})}:null)})})
const wet=Object.freeze({event:'splash',who:'by'})
const thrown=Object.freeze({...wet,after:{events:['fling'],who:'to',within:4}})

// One moment, five people: somebody falls into the sea.
export const LINES=Object.freeze([
  line('nemo-splash',26,'Captain Nemo','At last. A sensible street.',wet),
  line('achilles-splash',25,'Achilles','Hello, ocean. Just visiting.',thrown),
  line('robin-splash',27,'Robin Hood','Splendid! So I met Little John.',thrown),
  line('count-splash',29,'The Count','Nobody invited me in here.',wet),
  line('surge-splash',18,'Surge Drake','Wet wings. Nobody look.',wet)
])
