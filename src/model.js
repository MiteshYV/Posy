import { upgrade } from './kinds.js'

// Shared by the UI and the Mac main process. No DOM, no Node.
// State is four flat tables. Every record has `t` (last change, ms) and an
// optional `x` (deleted), so two devices merge by keeping the newer record.
// A goal has items, and an item has entries (`logs`): the books, the runs, the trips.
//   log: { id, item, at, n, title?, status?, f? }  n = amount, f = values by field id
//   status: 0 to do, 1 in progress, 2 finished; missing means finished.
// Photos sit in their own table because they are large and never change.
export const TABLES = ['goals', 'items', 'logs', 'photos']
export const empty = () => ({ goals: {}, items: {}, logs: {}, photos: {} })

const newer = (a, b) => {
  if (!a) return b
  if (!b) return a
  if (a.t !== b.t) return a.t > b.t ? a : b
  return JSON.stringify(a) >= JSON.stringify(b) ? a : b
}

export function merge(a, b) {
  const out = empty()
  for (const k of TABLES) {
    const x = a?.[k] ?? {}, y = b?.[k] ?? {}
    for (const id of new Set([...Object.keys(x), ...Object.keys(y)])) out[k][id] = newer(x[id], y[id])
  }
  return out
}

const round = n => Math.round(n * 100) / 100
export const fmt = n => round(n).toLocaleString()

// Minutes read and write as 49:30.
export const amount = (n, unit) => {
  if (unit !== 'min') return `${fmt(n)} ${unit ?? ''}`.trim()
  const sec = Math.round(n * 60)
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`
}
export const readAmount = s => {
  const m = String(s).trim().match(/^(\d+):([0-5]?\d)$/)
  return m ? +m[1] + m[2] / 60 : String(s).trim() === '' ? NaN : Number(String(s).replace(/,/g, ''))
}

const live = o => Object.values(o).filter(r => !r.x)

// ---- sync: each side says what it has, and only the differences travel
export const have = s => Object.fromEntries(TABLES.map(k => [k, Object.fromEntries(Object.values(s[k]).map(r => [r.id, r.t]))]))
// Records the other side lacks or has an older copy of, up to about `max` characters.
export function missing(s, theirs, max = 3e6) {
  const send = empty()
  let size = 0
  for (const k of TABLES) for (const r of Object.values(s[k])) {
    if ((theirs?.[k]?.[r.id] ?? -1) >= r.t) continue
    if (size > max) return { send, more: true }
    send[k][r.id] = r
    size += JSON.stringify(r).length
  }
  return { send, more: false }
}
export const isEmpty = s => TABLES.every(k => !Object.keys(s[k] ?? {}).length)

export const finished = l => (l.status ?? 2) === 2

// ---- calendar. Weeks start on Monday.
export const startOf = (per, t) => {
  const d = new Date(t)
  return per === 'month' ? new Date(d.getFullYear(), d.getMonth(), 1)
    : new Date(d.getFullYear(), d.getMonth(), d.getDate() - (per === 'week' ? (d.getDay() + 6) % 7 : 0))
}
const next = (per, d) => per === 'month' ? new Date(d.getFullYear(), d.getMonth() + 1, 1) : new Date(d.getFullYear(), d.getMonth(), d.getDate() + (per === 'week' ? 7 : 1))
// Every period from the goal's start (or an earlier entry in its year) to its end.
function calendar(per, goal, dates, start) {
  const jan = new Date(goal.year, 0, 1), to = endOf(goal.due, goal.year), made = startOf('day', goal.made)
  const [y, m, dd] = (start ?? '').split('-').map(Number)
  let from = start ? new Date(y, m - 1, dd) : made > jan && made < to ? made : jan
  if (!start) for (const t of dates) if (t >= jan && t < from) from = new Date(t)
  const out = []
  for (let d = startOf(per, from); d < to; d = next(per, d)) out.push(d.getTime())
  return out
}
const tally = (entries, per, by = () => 1) => {
  const m = new Map()
  for (const l of entries) { const k = startOf(per, l.at).getTime(); m.set(k, (m.get(k) ?? 0) + by(l)) }
  return m
}

// An attempt runs from its start until the person gives up. Its value is the days done without a gap;
// a missed day stops the count but never ends the attempt.
function attempt(a, no, done, today) {
  const from = startOf('day', a.at).getTime(), to = a.end ?? Infinity
  const mine = done.filter(l => l.try ? l.try === a.id : l.at >= from && l.at <= to), days = new Set(mine.map(l => startOf('day', l.at).getTime()))
  let d = from, value = 0
  while (days.has(d)) { value++; d = next('day', new Date(d)).getTime() }
  return { ...a, no, value, mine, today: days.has(today), logged: days.size, gap: !a.end && d < today ? d : null }
}
// Up to 1.3, attempts were worked out from the days alone. Writes those down as real attempts, once.
// Ids come from the data, so two devices doing this at the same time agree.
export function oldAttempts(s, now = Date.now()) {
  const logs = [], today = startOf('day', now).getTime()
  for (const i of live(s.items)) {
    if (i.mode !== 'streak') continue
    const all = Object.values(s.logs).filter(l => l.item === i.id)
    if (all.some(l => l.attempt)) continue
    const days = [...new Set(all.filter(l => !l.x).map(l => startOf('day', l.at).getTime()))].sort((a, b) => a - b), runs = []
    for (const d of days) runs.length && next('day', new Date(runs.at(-1).last)).getTime() === d ? runs.at(-1).last = d : runs.push({ from: d, last: d })
    for (const { from, last } of runs) {
      const after = next('day', new Date(last))
      logs.push({ id: `${i.id}-try-${from}`, item: i.id, attempt: true, n: 0, at: from, ...(after.getTime() < today && { end: after.getTime() - 1 }) })
    }
  }
  return logs
}

function routine(i, all, goal, now) {
  const entries = all.filter(l => !l.attempt)
  const done = entries.filter(finished), today = startOf('day', now).getTime()
  const share = cells => Math.max(1, Math.ceil(cells.length * (i.enough ?? 80) / 100))
  if (i.mode === 'rhythm') {
    // An entry that records less than the minimum ("5,000 steps") is kept but doesn't count.
    const good = done.filter(l => !(i.min && l.f?.amount !== undefined && Number(l.f.amount) < i.min))
    const got = tally(good, i.per, l => l.n), at = startOf(i.per, now).getTime()
    const cells = calendar(i.per, goal, good.map(l => l.at), i.from).map(t => {
      const n = got.get(t) ?? 0
      return { t, n, s: n >= i.times ? 'met' : t > at ? 'next' : t === at ? 'now' : n ? 'part' : 'miss' }
    })
    let run = 0
    for (const c of cells) { if (c.t > at) break; if (c.s === 'met') run++; else if (c.t < at) run = 0 }
    return { entries, cells, run, value: got.get(at) ?? 0, met: cells.filter(c => c.s === 'met').length, need: share(cells),
      p: Math.min(1, cells.reduce((n, c) => n + Math.min(1, c.n / i.times), 0) / share(cells)) }
  }
  const days = tally(done, 'day')
  if (i.mode === 'avoid') {
    // Runs on the calendar: each day that passes is progress, and a missed day costs only itself.
    const cells = calendar('day', goal, done.map(l => l.at), i.from).map(t => ({ t, s: days.get(t) ? 'slip' : t > today ? 'next' : 'met' }))
    let run = 0, best = 0
    for (const c of cells) { if (c.t > today) break; run = c.s === 'met' ? run + 1 : 0; best = Math.max(best, run) }
    const kept = cells.filter(c => c.s === 'met').length, slips = cells.filter(c => c.s === 'slip').length, over = cells.length > 0 && cells.at(-1).t < today
    const p = cells.length ? kept / cells.length : 0
    return { entries, cells, run, best, value: kept, kept, slips, over, left: cells.length - kept - slips, percent: Math.floor(p * 100), p: over && kept >= share(cells) ? 1 : p }
  }
  const attempts = all.filter(l => l.attempt).sort((a, b) => a.at - b.at).map((a, k) => attempt(a, k + 1, done, today))
  const active = attempts.findLast(a => !a.end), best = Math.max(0, ...attempts.map(a => a.value)), value = active?.value ?? 0
  return { entries, attempts, active, value, best, p: best >= i.target ? 1 : value / i.target }
}

function measure(i, all, goal, now) {
  if (i.mode === 'rhythm' || i.mode === 'avoid' || i.mode === 'streak') return routine(i, all, goal, now)
  if (i.mode === 'best') {
    const ns = all.map(l => l.n), value = ns.length ? Math[i.lower ? 'min' : 'max'](...ns) : undefined, from = i.start ?? all.at(-1)?.n
    const hit = value !== undefined && (i.lower ? value <= i.target : value >= i.target)
    return { entries: all, value, p: hit ? 1 : value === undefined || from === i.target ? 0 : Math.min(.99, Math.max(0, (value - from) / (i.target - from))) }
  }
  // A tick item only owns its bare tick, so a list switched to "tick" keeps its entries safe.
  all = all.filter(l => !l.attempt)
  const entries = i.mode === 'tick' ? all.filter(l => !l.title && !l.f) : all
  const done = entries.filter(finished)
  const total = round(Math.max(0, done.reduce((n, l) => n + l.n, 0)))
  if (i.mode === 'latest') {
    const value = done[0]?.n ?? i.start
    return { entries, value, p: Math.min(1, Math.max(0, (value - i.start) / (i.target - i.start))) }
  }
  if (i.mode === 'all') return { entries, value: done.length, target: entries.length, p: entries.length ? done.length / entries.length : 0 }
  return { entries, value: total, p: Math.min(1, total / i.target) }
}

// Joins the tables into the goals of one year, ready to draw.
export function view(s, year, now = Date.now()) {
  const logs = live(s.logs).sort((a, b) => b.at - a.at || b.t - a.t)
  return live(s.goals).filter(g => g.year === year).sort((a, b) => a.made - b.made).map(g => {
    const items = live(s.items).filter(i => i.goal === g.id).sort((a, b) => a.pos - b.pos).map(raw => {
      const i = upgrade(raw), m = measure(i, logs.filter(l => l.item === i.id), g, now)
      return { ...i, ...m, done: m.p >= 1 }
    })
    const done = items.filter(i => i.done).length
    return {
      ...g, items, doneCount: done, done: items.length > 0 && done === items.length,
      p: items.length ? items.reduce((n, i) => n + i.p, 0) / items.length : 0
    }
  })
}

// The garden keeps plants from every year. `planted` stays set even if one goes back to the shelf.
export const inGarden = (s, now) => years(s).flatMap(y => view(s, y, now)).filter(g => g.garden)
export const everPlanted = s => live(s.goals).filter(g => g.planted).length

export const years = s => [...new Set(live(s.goals).map(g => g.year))].sort()

export function itemStatus(i) {
  if (i.mode === 'tick') return i.done ? 'Done' : 'Not done yet'
  if (i.mode === 'rhythm') return i.per === 'day' && i.times === 1 ? (i.value >= 1 ? 'Done today' : 'Not yet today') : `${fmt(i.value)} of ${i.times} ${i.per === 'day' ? 'today' : `this ${i.per}`}`
  if (i.mode === 'avoid') return `${i.percent}% complete`
  if (i.mode === 'streak') return i.done ? `${i.target} days done` : i.active ? `${i.value} of ${i.target} days` : i.attempts.length ? `Ready for attempt ${i.attempts.length + 1}` : 'Not started'
  if (i.mode === 'best') return i.value === undefined ? `Aim: ${i.lower ? 'under' : 'over'} ${amount(i.target, i.unit)}` : `Best ${amount(i.value, i.unit)}, aim ${amount(i.target, i.unit)}`
  if (i.mode === 'latest') return `${fmt(i.value)} ${i.unit}, aiming for ${fmt(i.target)}`.replace(' ,', ',')
  if (i.mode === 'all') return i.target ? `${i.value} of ${i.target} done` : `Add the first ${i.noun || 'entry'}`
  return `${fmt(i.value)} of ${fmt(i.target)} ${i.unit}`.trim()
}
export const status = g => g.bunch ? `${g.doneCount} of ${g.items.length} done` : g.items[0] ? itemStatus(g.items[0]) : ''

// Due dates are plain local dates, "2027-06-30".
const endOf = (due, year) => {
  const [y, m, d] = (due || `${year}-12-31`).split('-').map(Number)
  return new Date(y, m - 1, d + 1)
}
export const daysLeft = (due, year, now = new Date()) =>
  Math.round((endOf(due, year) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5)

export function pace(item, due, year, now = new Date()) {
  const days = daysLeft(due, year, now), left = item.target - item.value
  if (!['count', 'sum', 'latest'].includes(item.mode) || item.done || days <= 0) return ''
  if (item.mode === 'latest') return `${fmt(Math.abs(left))} ${item.unit} to go`
  if (left <= 0) return ''
  const week = left / days * 7
  if (days < 14) return `${fmt(left)} to go`
  return week >= 1 ? `about ${fmt(Math.ceil(week * 10) / 10)} a week to finish`
    : `about ${fmt(Math.ceil(left / days * 30.4 * 10) / 10)} a month to finish`
}
