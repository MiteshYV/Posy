// The garden's rules: where plants stand and what arrives when. No drawing here.
export const WORLD = { w: 1600, h: 900, top: 462, bottom: 868 }
export const POND = { x: 1130, y: 668, rx: 205, ry: 74 }

// Counted over every plant ever moved in, so taking one back to the shelf sends nobody away.
export const MILESTONES = [
  { at: 1, id: 'robin', name: 'Robin', says: 'A robin has found your garden.' },
  { at: 3, id: 'pond', name: 'Pond', says: 'There’s a pond now, with water lilies.' },
  { at: 5, id: 'rabbit', name: 'Rabbit', says: 'A rabbit has moved in under the fence.' },
  { at: 8, id: 'bench', name: 'Bench and lamp', says: 'A bench, and a lamp that glows after dark.' },
  { at: 10, id: 'hedgehog', name: 'Hedgehog', says: 'A hedgehog is snuffling about.' },
  { at: 15, id: 'ducks', name: 'Ducks', says: 'A duck and her duckling took to the pond.' },
  { at: 20, id: 'fox', name: 'Fox', says: 'A fox likes it here, and has sat down.' },
  { at: 25, id: 'deer', name: 'Deer', says: 'A deer comes to graze by the trees.' },
  { at: 30, id: 'owl', name: 'Owl', says: 'An owl has settled in the big tree.' }
]
export const arrived = n => MILESTONES.filter(m => n >= m.at)
export const upcoming = n => MILESTONES.find(m => n < m.at)
export const arrivesAt = n => MILESTONES.find(m => m.at === n)

// Plants further back are smaller.
export const depth = y => .5 + .6 * (y - WORLD.top) / (WORLD.bottom - WORLD.top)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const wet = (x, y, m = 1) => ((x - POND.x) / (POND.rx * m)) ** 2 + ((y - POND.y) / (POND.ry * m)) ** 2 < 1
const trail = y => 250 + 330 * ((y - 440) / 460) ** 1.3 // middle of the path
// Keeps a plant on the grass and out of the water.
export function settle(x, y) {
  x = clamp(x, 70, WORLD.w - 70); y = clamp(y, WORLD.top, WORLD.bottom)
  if (wet(x, y, 1.12)) y = POND.y + (y >= POND.y ? 1 : -1) * POND.ry * 1.14 * Math.sqrt(Math.max(0, 1 - ((x - POND.x) / (POND.rx * 1.14)) ** 2))
  return { x: Math.round(x), y: Math.round(y) }
}
// Kept clear for the animals and the bench, whether they're here yet or not.
const KEPT = [[930, 520], [1000, 540], [1310, 560], [1385, 570], [1390, 790], [1330, 800], [560, 640], [650, 645], [730, 645], [900, 838], [1000, 840], [1100, 838]].map(([x, y]) => ({ x, y }))
// A natural-looking free spot: of a spread of candidates, the one with the most room around it.
export function freeSpot(taken, seed = 0) {
  let best, room = -1
  for (let k = 0; k < 220; k++) {
    const n = k + 1 + seed % 37, x = 90 + (n * .7548776662 % 1) * (WORLD.w - 180), y = WORLD.top + 14 + (n * .5698402910 % 1) * (WORLD.bottom - WORLD.top - 26)
    if (wet(x, y, 1.35) || Math.abs(x - trail(y)) < 75 * depth(y)) continue
    const gap = t => Math.hypot((t.x - x) / depth((t.y + y) / 2), (t.y - y) * 1.7 / depth((t.y + y) / 2))
    if (taken.length < 40 && KEPT.some(t => gap(t) < 92)) continue
    const near = Math.min(400, ...taken.map(gap))
    if (near > room + (k ? 12 : 0)) { room = near; best = { x, y } }
  }
  return settle(best.x, best.y)
}
