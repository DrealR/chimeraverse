// Chai · two streets and a market. No selection from a camera, clock or fighter.
// Choose a route only if we can walk all the way between its doors. An arrival at
// either end can turn home. The original wall and quiet rules still run the shelter.
export function marketRoutes(grid, primary, count, seed, hash) {
  const { X, Z, cell } = grid
  if (X !== 144 || Z !== 144 || cell !== 8 || !grid.district || primary.length < count) return null
  const doors = new Map(primary.map(q => [q.gx + X * q.gz, q]))
  const routes = []
  const open = (x,z) => grid.get(x,0,z) > 0 && grid.get(x,1,z) === 0 && grid.get(x,2,z) === 0
  for (const a of primary) {
    // Start with a real doorway. Stop at the first opposite wall or the sea.
    const dx = a.gx - a.wallGx, dz = a.gz - a.wallGz
    if (dx < 0 || dz < 0) continue
    for (let n = 1; n <= 9; n++) {
      const x = a.gx + dx*n, z = a.gz + dz*n
      if (!open(x,z)) break
      const b = doors.get(x + z*X)
      if (n < 3 || !b || grid.get(x+dx,1,z+dz) <= 0) continue
      const u = hash(x+z*X, seed^0x1c83)
      const [from,to] = u < .5 ? [a,b] : [b,a]
      const span = Math.hypot(to.hx-from.hx,to.hz-from.hz)
      const t = (.18 + .64 * hash(x+z*X,seed^0x7781)) * Math.min(1, 18 / span)
      const hx = from.hx, hz = from.hz, wx = to.hx, wz = to.hz
      routes.push({...from, hx, hz, wx, wz, tx:hx+(wx-hx)*t, tz:hz+(wz-hz)*t, rank:hash(x+z*X,seed^771)})
      break
    }
  }
  // Motor Row's two tram stops, the two sides of Civic Square, the old market
  // and the fish-stalls before the quays. The terrain rejects a missing block.
  const stops = [[-264,-240],[120,-240],[240,0],[240,96],[0,0],[0,232]]
  const lines = stops.map(([x,z]) => routes.map(q => ({
    q, cost:Math.hypot(q.tx-x,q.tz-z)+q.rank*20
  })).sort((a,b) => a.cost-b.cost))
  const selected = []
  const clear = p => selected.every(q => Math.hypot((q.tx??q.hx)-(p.tx??p.hx),(q.tz??q.hz)-(p.tz??p.hz)) >= 7.5 &&
    Math.hypot(q.hx-p.hx,q.hz-p.hz) >= 7.5)
  for (let i=0; i<7 && selected.length<count; i++) {
    for (const l of lines) {
      if (selected.length>=count) break
      const found=l.find(({q,cost}) => cost<=112 && clear(q))
      if(found)selected.push(found.q)
    }
  }
  // Leave some people on the old side streets. The same door cannot have two owners.
  for (const home of [...primary].sort((p,q)=>hash(p.gx+X*p.gz,seed)-hash(q.gx+X*q.gz,seed))) {
    if(selected.length>=count)break
    if(clear(home))selected.push(home)
  }
  return selected.length===count?selected:null
}

// The stage paints one people buffer for all the cameras. Include other programme
// subjects before the cap is applied. Neither an absent view nor a far-away
// spectator may steal a row. No change to a single-eye performance.
export function sharedDistance(x,y,z,eye,cast) {
  let best=Math.hypot(x-eye[0],y-eye[1],z-eye[2])
  if(!cast)return best
  for(const point of cast) {
    if(!point)continue
    const d=Math.hypot(x-point[0],y-point[1],z-point[2])
    if(d<best)best=d
  }
  return best
}
