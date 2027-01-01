import test from 'node:test'
import assert from 'node:assert/strict'
import { inGarden, everPlanted, empty, merge, view, pace, daysLeft, status, have, missing, isEmpty, amount, readAmount, itemStatus, oldAttempts } from '../src/model.js'
import { guess, readList, describe, groupOf, inGroups, oneTap } from '../src/kinds.js'
import { part, PHASES, phaseOf, sample, share, STEPS, suggestPlant } from '../src/growth.js'
import { arrived, arrivesAt, depth, freeSpot, MILESTONES, POND, settle, upcoming, WORLD } from '../src/garden.js'
import { seal, open, newCode, tidy, pretty } from '../src/seal.js'

const base = () => ({
  goals: { g: { id: 'g', year: 2027, title: 'Read', bunch: false, made: 1, t: 1 } },
  items: { i: { id: 'i', goal: 'g', title: '', target: 24, unit: 'books', pos: 0, t: 1 } }, logs: {}
})
const log = (id, n, t = 5) => ({ id, item: 'i', n, at: t, t })

test('progress made on both devices adds up, in either order', () => {
  const a = base(), b = base()
  a.logs.a = log('a', 1); b.logs.b = log('b', 2)
  assert.deepEqual(merge(a, b), merge(b, a))
  assert.equal(view(merge(a, b), 2027)[0].items[0].value, 3)
})
test('newer edit wins and a delete is not undone by an old copy', () => {
  const a = base(), b = base()
  a.goals.g = { ...a.goals.g, title: 'Read more', t: 9 }
  assert.equal(merge(b, a).goals.g.title, 'Read more')
  a.goals.g = { ...a.goals.g, x: true, t: 10 }
  assert.equal(view(merge(a, b), 2027).length, 0)
})
test('bloom is capped and bunch progress averages its items', () => {
  const s = base()
  s.goals.g.bunch = true
  s.items.j = { id: 'j', goal: 'g', title: 'B', target: 1, unit: '', pos: 1, t: 1 }
  s.logs.a = log('a', 30)
  const [g] = view(s, 2027)
  assert.equal(g.p, .5); assert.equal(g.done, false); assert.equal(status(g), '1 of 2 done')
})
test('dates', () => {
  const jan1 = new Date(2027, 0, 1, 22)
  assert.equal(daysLeft('', 2027, jan1), 365)
  assert.equal(daysLeft('2027-01-01', 2027, jan1), 1)
  assert.equal(pace({ mode: 'count', target: 24, value: 0 }, '', 2027, jan1), 'about 2 a month to finish')
  assert.equal(pace({ mode: 'count', target: 520, value: 0 }, '', 2027, jan1), 'about 10 a week to finish')
  assert.equal(pace({ mode: 'count', target: 24, value: 24 }, '', 2027, jan1), '')
})
test('sealed messages need the right code and direction', async () => {
  const c = newCode(), s = merge(empty(), base())
  assert.equal(tidy(pretty(c).toLowerCase()), c)
  const m = await seal(c, 'up', s)
  assert.deepEqual(await open(c, 'up', m), s)
  await assert.rejects(open(newCode(), 'up', m))
  await assert.rejects(open(c, 'down', m))
})

test('a version 1.0 book goal becomes a book list and keeps its count', () => {
  const s = base(); s.logs.a = log('a', 14)
  const i = view(s, 2027)[0].items[0]
  assert.equal(i.mode, 'count'); assert.equal(i.value, 14); assert.equal(i.target, 24)
  assert.ok(i.fields.some(f => f.type === 'stars'))
})
test('only finished entries count', () => {
  const s = base()
  s.logs.a = { ...log('a', 1), title: 'Dune', status: 2 }; s.logs.b = { ...log('b', 1), title: 'Emma', status: 0 }; s.logs.c = { ...log('c', 1), status: 1 }
  const i = view(s, 2027)[0].items[0]
  assert.equal(i.value, 1); assert.equal(i.entries.length, 3)
})
test('latest follows the newest reading, downwards too; all needs every entry', () => {
  const s = base()
  Object.assign(s.items.i, { mode: 'latest', start: 80, target: 70, unit: 'kg', fields: [] })
  assert.equal(view(s, 2027)[0].p, 0)
  s.logs.a = log('a', 75, 5); s.logs.b = log('b', 78, 3)
  assert.equal(view(s, 2027)[0].p, .5)
  s.logs.c = log('c', 69, 9); assert.equal(view(s, 2027)[0].done, true)
  s.items.i = { ...s.items.i, mode: 'all' }; s.logs.d = { ...log('d', 1), status: 0 }
  assert.equal(view(s, 2027)[0].p, .75)
})
test('a list switched to tick does not own the list entries', () => {
  const s = base(); Object.assign(s.items.i, { mode: 'tick', target: 1 })
  s.logs.a = { ...log('a', 1), title: 'Dune' }
  assert.equal(view(s, 2027)[0].items[0].entries.length, 0)
})
test('guessing from a name', () => {
  assert.deepEqual(guess('Read 24 books'), { kind: 'books', target: 24, unit: 'books' })
  assert.equal(guess('Save ₹1,00,000').target, 100000)
  assert.equal(guess('Run 500 km').kind, 'distance')
  assert.equal(guess('Be kinder'), null)
})
test('sync sends only differences, in batches', () => {
  const a = merge(empty(), base()), b = merge(empty(), base())
  assert.ok(isEmpty(missing(a, have(b)).send))
  for (let i = 0; i < 5; i++) a.photos['p' + i] = { id: 'p' + i, data: 'x'.repeat(1000), t: 1 }
  let c = b, rounds = 0, r
  do { r = missing(a, have(c), 1500); c = merge(c, r.send); rounds++ } while (r.more)
  assert.deepEqual(c, a); assert.ok(rounds > 1)
})

const at = (m, d) => new Date(2027, m, d, 12).getTime()
const routine = (item, days, now, more = {}) => {
  const s = base(); s.goals.g.made = new Date(2027, 0, 1, 9).getTime(); Object.assign(s.items.i, { fields: [], enough: 80 }, item)
  days.forEach((d, k) => { s.logs[k] = { id: String(k), item: 'i', n: 1, at: d, t: 1, ...more[k] } })
  return view(s, 2027, now)[0].items[0]
}
test('a rhythm counts per period, keeps a streak and forgives the current one', () => {
  const i = routine({ mode: 'rhythm', times: 2, per: 'week' }, [at(0, 4), at(0, 6), at(0, 11), at(0, 17), at(0, 19)], at(0, 20))
  assert.equal(i.value, 1); assert.equal(i.run, 2); assert.equal(i.met, 2); assert.equal(i.cells[0].s, 'miss')
  assert.equal(itemStatus(i), '1 of 2 this week')
  assert.equal(routine({ mode: 'rhythm', times: 1, per: 'day' }, [], at(0, 1)).cells.length, 365)
  assert.equal(routine({ mode: 'rhythm', times: 1, per: 'month' }, [], at(0, 1)).cells.length, 12)
})
test('an entry under the minimum does not count', () => {
  assert.equal(routine({ mode: 'rhythm', times: 1, per: 'day', min: 12000 }, [at(0, 2)], at(0, 2), { 0: { f: { amount: '5000' } } }).value, 0)
  assert.equal(routine({ mode: 'rhythm', times: 1, per: 'day', min: 12000 }, [at(0, 2)], at(0, 2), { 0: { f: { amount: '13000' } } }).value, 1)
})
const days = (...d) => d.map(x => at(0, x))
const tries = (starts, entries, now) => routine({ mode: 'streak', target: 75 }, [...starts.map(a => a.at), ...entries], now, Object.fromEntries(starts.map((a, k) => [k, { attempt: true, n: 0, ...a }])))
test('a challenge only starts when told to, and a missed day waits for a decision', () => {
  assert.equal(itemStatus(tries([], [], at(0, 9))), 'Not started')
  const i = tries([{ at: at(0, 1) }], days(1, 2, 3, 5, 6), at(0, 7))
  assert.equal(i.value, 3); assert.equal(i.active.no, 1); assert.equal(new Date(i.active.gap).getDate(), 4)
  assert.equal(tries([{ at: at(0, 1) }], days(1, 2, 3, 4, 5, 6), at(0, 7)).active.gap, null)
})
test('giving up keeps the attempt and goes back to zero', () => {
  const i = tries([{ at: at(0, 1), end: at(0, 4), why: 'Ill' }], days(1, 2, 3), at(0, 5))
  assert.equal(i.value, 0); assert.equal(i.active, undefined); assert.equal(i.attempts[0].value, 3); assert.equal(itemStatus(i), 'Ready for attempt 2')
  const again = routine({ mode: 'streak', target: 75 }, [at(0, 1), at(0, 4), at(0, 1), at(0, 4), at(0, 4)], at(0, 4), { 0: { attempt: true, end: at(0, 4) + 1 }, 1: { attempt: true, at: at(0, 4) + 2 }, 3: { try: '0' }, 4: { try: '1' } })
  assert.equal(again.value, 1); assert.equal(again.attempts[0].value, 1) // same day, two attempts, not mixed up
})
test('a finished challenge stays finished, across a clock change', () => {
  const i = routine({ mode: 'streak', target: 3 }, [at(2, 27), at(2, 27), at(2, 28), at(2, 29)], at(5, 1), { 0: { attempt: true } })
  assert.equal(i.done, true)
})
test('runs from older versions become attempts', () => {
  const s = base(); s.items.i.mode = 'streak'
  for (const d of [1, 2, 5, 6, 7]) s.logs['d' + d] = log('d' + d, 1, at(0, d))
  const made = oldAttempts(s, at(0, 8))
  assert.equal(made.length, 2); assert.ok(made[0].end); assert.equal(made[1].end, undefined)
  made.forEach(l => { s.logs[l.id] = { ...l, t: 1 } }); s.items.i.target = 75
  assert.equal(view(s, 2027, at(0, 8))[0].items[0].value, 3); assert.equal(oldAttempts(s, at(0, 8)).length, 0)
})
test('groups: automatic, chosen, and ordered', () => {
  const g = (kinds, group) => ({ group, items: kinds.map(kind => ({ kind })) })
  assert.equal(groupOf(g(['tick', 'distance', 'record'])), 'Fitness'); assert.equal(groupOf(g(['books'], 'Evenings')), 'Evenings')
  assert.deepEqual(inGroups([g(['books']), g(['distance']), g(['books'], 'Evenings')]).map(([n]) => n), ['Evenings', 'Fitness', 'Learning'])
})
test('one tap is a choice', () => {
  assert.equal(oneTap({ mode: 'rhythm' }), false); assert.equal(oneTap({ mode: 'rhythm', tap: true }), true); assert.equal(oneTap({ mode: 'all' }), true)
})
test('avoiding runs on the calendar and a missed day costs only itself', () => {
  const i = routine({ mode: 'avoid' }, [at(0, 3), at(0, 3), at(0, 6)], at(0, 10), { 2: { status: 0 } })
  assert.equal(i.kept, 9); assert.equal(i.slips, 1); assert.equal(i.left, 355); assert.equal(itemStatus(i), '2% complete')
  assert.equal(routine({ mode: 'avoid' }, [], at(6, 2)).percent, 50) // day 183 of 365, nothing tapped
  assert.equal(routine({ mode: 'avoid' }, [at(0, 3)], at(11, 31)).percent, 99)
  assert.equal(routine({ mode: 'avoid' }, [at(0, 3)], new Date(2028, 0, 1).getTime()).done, true)
})
test('a start date sets the first day', () => {
  const i = routine({ mode: 'avoid', from: '2027-03-01' }, [], at(2, 10))
  assert.equal(i.kept, 10); assert.equal(i.cells.length, 306)
})
test('best result, lower is better', () => {
  const i = routine({ mode: 'best', lower: true, target: 50, unit: 'min' }, [at(0, 3), at(1, 3)], at(2, 1), { 0: { n: 58 }, 1: { n: 54 } })
  assert.equal(i.value, 54); assert.equal(i.p, .5); assert.equal(itemStatus(i), 'Best 54:00, aim 50:00')
  assert.equal(readAmount('49:30'), 49.5); assert.equal(amount(49.5, 'min'), '49:30')
})
test('everyday wording reads sensibly', () => {
  const says = t => describe(readList(t)[0].items[0])
  for (const [t, d] of Object.entries({
    '12k steps every day': 'Every day, at least 12,000', '1 novel every month': 'Every month · Books', '1 essay every month': 'Every month · Articles',
    'No soda for a year': 'Runs by date, you add any missed days', 'Cycle twice a week': '2 times a week', 'Sub-30-minute 5k': 'Personal best, under 30 min',
    'Renew my passport': 'Tick off once', 'No snacks (except weekends)': 'Runs by date, you add any missed days', '1 documentary a week': 'Every week · Films and shows',
    'Finish 75 Hard': '75 days in a row', 'Learn the piano': 'One big thing, in steps', 'Yoga once a week (mornings)': 'Every week',
    'Cook 30 new recipes': 'Restaurants and recipes · 30 recipes', 'Stay fit (gym 3-4 times a week)': '3 times a week', 'Tennis every week': 'Every week',
    'Write a will': 'Tick off once', 'Sleep 8 hours a day': 'Every day, at least 8', 'Plant a tree': 'Tick off once', 'Trip to see family': 'One big thing, in steps',
    '6 hikes': 'Places · 6 hikes', '1 podcast per month (short ones)': 'Every month · Videos and posts',
    'Learn sign language': 'One big thing, in steps', 'Finish 5 games': 'Games · 5 games', 'Call 10 friends': 'People and conversations · 10 friends'
  })) assert.equal(says(t), d, t)
})
test('pasted headings and steps', () => {
  const l = readList('Fitness:\n- Cycle twice a week\n1 triathlon\n> Pick a race\n> Train\n\n1. Plant a tree')
  assert.equal(l.length, 2); assert.equal(l[0].bunch, true); assert.equal(l[0].items.length, 2)
  assert.deepEqual(l[0].items[1].steps, ['Pick a race', 'Train']); assert.equal(l[0].items[1].mode, 'all'); assert.equal(l[1].title, 'Plant a tree')
})

test('every plant has ten phases, in order', () => {
  assert.equal(STEPS.length, 10)
  for (const [k, names] of Object.entries(PHASES)) { assert.equal(names.length, 10, k); assert.equal(new Set(names).size, 10, k) }
  for (let k = 0; k < 10; k++) assert.equal(phaseOf(sample(k)), k)
  assert.equal(phaseOf(0), 0); assert.equal(phaseOf(.01), 1); assert.equal(phaseOf(.999), 8); assert.equal(phaseOf(1), 9)
})
test('a plant is finished only when its goal is, whatever the number of items', () => {
  for (const n of [1, 2, 3, 5, 8, 20]) {
    const items = p => Array.from({ length: n }, () => ({ p }))
    assert.ok(share(items(1), 5, 9).every(p => p === 1), `full ${n}`); assert.ok(share(items(0), 5, 9).every(p => p === 0), `empty ${n}`)
    assert.ok(share(items(.95), 5, 9).some(p => p < 1), `nearly ${n}`)
  }
  assert.deepEqual(share([{ p: 1 }, { p: 0 }], 2, 9), [1, 0])
  assert.equal(part(.5, 0, 1), .5); assert.equal(suggestPlant([{ kind: 'food' }]), 'lemon')
})

test('a new animal arrives at 5 plants and every 5 after', () => {
  for (const n of [5, 10, 15, 20, 25, 30]) assert.ok(arrivesAt(n), String(n))
  assert.equal(arrivesAt(5).id, 'rabbit'); assert.equal(arrived(7).length, 3); assert.equal(upcoming(7).at, 8); assert.equal(upcoming(99), undefined)
  assert.ok(MILESTONES.every((m, i) => !i || m.at > MILESTONES[i - 1].at))
})
test('plants get their own room, on the grass and out of the pond', () => {
  const spots = []
  for (let i = 0; i < 40; i++) { const p = freeSpot(spots, i * 7); assert.deepEqual(settle(p.x, p.y), p); spots.push(p) }
  const gap = Math.min(...spots.slice(0, 15).flatMap((a, i) => spots.slice(0, i).map(b => Math.hypot(a.x - b.x, (a.y - b.y) * 1.5))))
  assert.ok(gap > 70, `closest ${gap}`)
  const p = settle(POND.x, POND.y + 5); assert.ok(p.y > POND.y + POND.ry); assert.deepEqual(settle(-50, 5000), { x: 70, y: WORLD.bottom }); assert.ok(depth(WORLD.top) < depth(WORLD.bottom))
})
test('the garden spans years, and bringing a plant in keeps the count', () => {
  const s = base(); s.goals.g = { ...s.goals.g, garden: true, planted: 5 }; s.goals.h = { ...s.goals.g, id: 'h', year: 2026 }
  assert.equal(inGarden(s).length, 2); s.goals.h.garden = false; assert.equal(inGarden(s).length, 1); assert.equal(everPlanted(s), 2)
})
