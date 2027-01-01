// A made-up year for screenshots and the video. Loaded in the browser by scripts/screenshots.cjs.
import { freeSpot } from '../src/garden.js'
import { readList, settings } from '../src/kinds.js'

export const NOW = new Date(2027, 5, 18, 9, 41).getTime()
const LIST = `Read 24 books

Keep moving:
Cycle twice a week
Ride 1500 km
Sub-25-minute 5k

No soda for a year

Learn the piano
> Learn to read sheet music
> Both hands together
> First full song
> Play for friends

30 days in a row of sketching

Cook 30 new recipes

Calm mind:
Journal every day
Yoga once a week
Screen-free Sundays

See 6 new places

Home:
Paint the study
Plant a herb garden`
const COLORS = [2, 0, 4, 5, 2, 1, 3, 0, 5]
const PLANTS = ['flower', 'berries', 'cactus', 'bonsai', 'mushroom', 'lemon', 'succulent', 'monstera', 'flower']
const BOOKS = [
  ['Middlemarch', 'George Eliot', 5, '#7a2e3a', 5, 12], ['The Moonstone', 'Wilkie Collins', 4, '#1f5c63', 4, 30], ['Dracula', 'Bram Stoker', 4, '#2b2440', 4, 9],
  ['Jane Eyre', 'Charlotte Brontë', 5, '#a8571d', 3, 24], ['Kim', 'Rudyard Kipling', 3, '#3d6b35', 3, 2], ['Persuasion', 'Jane Austen', 5, '#35508f', 2, 14],
  ['Walden', 'Henry David Thoreau', 3, '#566b2f', 2, 1], ['The Time Machine', 'H. G. Wells', 4, '#8a3b12', 1, 11], ['Emma', 'Jane Austen', 4, '#8c3f6b', 0, 29],
  ['Frankenstein', 'Mary Shelley', 5, '#25424d', 0, 15], ['Silas Marner', 'George Eliot', 4, '#6b5426', 0, 6]]

function cover(title, author, color) {
  const c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = 240; c.height = 340
  g.fillStyle = color; g.fillRect(0, 0, 240, 340)
  g.strokeStyle = '#ffffff88'; g.lineWidth = 3; g.strokeRect(14, 14, 212, 312)
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '34px Georgia'
  title.split(' ').forEach((w, i) => g.fillText(w, 120, 110 + i * 42))
  g.font = '18px Georgia'; g.fillText(author.split(' ').at(-1), 120, 296)
  return c.toDataURL('image/jpeg', .9)
}

export function demo() {
  const s = { goals: {}, items: {}, logs: {}, photos: {} }, at = (m, d) => new Date(2027, m, d, 12).getTime(), made = at(0, 1), items = {}
  let n = 0
  const add = (k, r) => { const id = r.id ?? `${k}${n++}`; s[k][id] = { ...r, id, t: 1 }; return id }
  const log = (title, when, more) => add('logs', { item: items[title], at: when, n: 1, ...more })
  readList(LIST).forEach((g, i) => {
    const goal = add('goals', { id: `demo-${i}-goal`, title: g.title, bunch: g.bunch, color: COLORS[i], plant: PLANTS[i], due: '', note: '', year: 2027, made: made + i })
    g.items.forEach((it, pos) => {
      items[it.title] = add('items', { goal, pos, title: g.bunch ? it.title : '', ...settings({ ...it, ...(it.mode === 'avoid' && { from: '2027-01-01' }) }) })
      it.steps.forEach((t, k) => log(it.title, at(5, 10) - k, { title: t, status: k < 2 ? 2 : k === 2 ? 1 : 0, f: {} }))
    })
  })
  for (const [title, author, rating, color, m, d] of BOOKS)
    log('Read 24 books', at(m, d), { title, status: 2, f: { author, rating, photo: add('photos', { data: cover(title, author, color) }) } })
  log('Read 24 books', at(5, 14), { title: 'Cranford', status: 1, f: { author: 'Elizabeth Gaskell', photo: add('photos', { data: cover('Cranford', 'Elizabeth Gaskell', '#4f7f78') }) } })
  log('Read 24 books', at(5, 1), { title: 'The Odyssey', status: 0, f: { author: 'Homer' } })
  const day = k => new Date(2027, 0, 1 + k, 12)
  for (let k = 0; k < 168; k++) {
    const d = day(k).getDay(), t = day(k).getTime()
    if ((d === 2 || d === 6) && k % 35 !== 4) { log('Cycle twice a week', t, { f: { km: '22' } }); log('Ride 1500 km', t, { n: 18 + k % 9, f: {} }) }
    if (k % 13 !== 5) log('Journal every day', t)
    if (d === 3 && k % 5) log('Yoga once a week', t)
  }
  ;[[1, 20, 'Cinema with friends'], [3, 4, 'Birthday party'], [3, 5, 'Birthday party'], [4, 23, 'Long flight']].forEach(([m, d, title]) => log('No soda for a year', at(m, d), { title, status: 2 }))
  ;[[1, 7, 29.5], [3, 11, 27.2], [5, 6, 25.9]].forEach(([m, d, v]) => log('Sub-25-minute 5k', at(m, d), { n: v }))
  for (let k = 0; k < 21; k++) log('Cook 30 new recipes', day(k * 8).getTime(), { title: `Recipe ${k + 1}`, status: 2 })
  ;['Lisbon', 'Kyoto', 'Oslo', 'Petra', 'Quito', 'Hanoi'].forEach((title, k) => log('See 6 new places', at(k, 9), { title, status: 2, f: { rating: 5 } }))
  log('Paint the study', at(2, 3)); log('Screen-free Sundays', at(2, 3))
  // Two attempts given up, a third one going well
  ;[['a', 1, 1, 9, 'Busy week at work'], ['b', 3, 2, 17, 'Forgot on a trip'], ['c', 4, 31, 18]].forEach(([id, m, d, n, why]) => {
    log('30 days in a row of sketching', at(m, d), { id: `try-${id}`, attempt: true, n: 0, ...(why && { end: new Date(2027, m, d + n, 20).getTime(), why }) })
    for (let k = 0; k < n; k++) log('30 days in a row of sketching', new Date(2027, m, d + k, 12).getTime(), { try: `try-${id}` })
  })
  for (const t of ['Journal every day', 'Cycle twice a week']) s.items[items[t]].tap = true
  return s
}

// A garden a few good years in, for docs/images/garden.png.
export function demoGarden(n = 21) {
  const s = { goals: {}, items: {}, logs: {} }, kinds = ['flower', 'bonsai', 'berries', 'succulent', 'cactus', 'monstera', 'lemon', 'mushroom'], spots = []
  for (let k = 0; k < n; k++) {
    const id = `grown-${k}`, at = freeSpot(spots, k * 5), parts = k % 8 ? 1 : 3
    spots.push(at)
    s.goals[id] = { id, title: `Goal ${k + 1}`, plant: kinds[(k * 3) % 8], color: (k * 5) % 6, bunch: parts > 1, made: k, year: 2025 + k % 3, garden: true, planted: k + 1, gx: at.x, gy: at.y, due: '', note: '', t: 1 }
    for (let j = 0; j < parts; j++) { const i = `${id}-${j}`; s.items[i] = { id: i, goal: id, title: 'Part', kind: 'tick', mode: 'tick', target: 1, unit: '', fields: [], pos: j, t: 1 }; s.logs[i] = { id: i, item: i, n: 1, at: 1, t: 1 } }
  }
  return s
}
