import { useState } from 'react'
import { amount as show, finished, fmt, itemStatus, pace, readAmount, startOf } from './model.js'
import { canTap, isAmount, isQuick, oneTap, WORDS } from './kinds.js'
import * as store from './store.js'
import { COLORS, markOf } from './Vase.jsx'
import { day, fromIso, isoDay, Sheet, Stars } from './ui.jsx'

const values = (item, type) => item.fields.filter(f => f.type === type)

function Row({ item, l, onOpen }) {
  const amount = isAmount(item), avoid = item.mode === 'avoid', quick = isQuick(item), f = l.f ?? {}
  const pic = values(item, 'photo').map(d => store.photo(f[d.id])).find(Boolean)
  const stars = values(item, 'stars').map(d => f[d.id]).find(Boolean)
  const steps = values(item, 'steps').map(d => f[d.id]).find(s => s?.length)
  const due = !finished(l) && values(item, 'date').map(d => f[d.id] && `${d.name} ${day(f[d.id] + 'T12:00')}`).find(Boolean)
  const words = [...values(item, 'text'), ...values(item, 'choice')].map(d => f[d.id]).filter(Boolean).slice(0, 2)
  const nums = values(item, 'number').filter(d => f[d.id]).map(d => `${Number(f[d.id]).toLocaleString()} ${d.name.replace(/ \(.*\)/, '').toLowerCase()}`).slice(0, 2)
  const ticks = values(item, 'yes').filter(d => f[d.id]).length, few = item.min && Number(f.amount) < item.min && 'under the minimum'
  const extra = [...nums, few, ticks > 0 && values(item, 'yes').length > 1 && `${ticks} of ${values(item, 'yes').length} ticked`, ...words, steps && `${steps.filter(s => s.done).length} of ${steps.length} steps`, due, (finished(l) || avoid) && day(l.at)].filter(Boolean).join(' · ')
  const size = show(l.n, item.unit)
  const name = l.title || (avoid ? finished(l) ? 'Missed' : 'Allowed exception' : quick ? day(l.at) : amount || l.n !== 1 ? size : extra ? `${item.noun?.[0].toUpperCase()}${item.noun?.slice(1)}` : 'Untitled')
  return <li className="entryrow">
    {!amount && !avoid && !quick && <input type="checkbox" checked={finished(l)} aria-label={`${name}: ${(item.words ?? WORDS)[2]}`}
      onChange={() => { if (!oneTap(item)) return onOpen(l); store.put({ logs: [{ ...l, status: finished(l) ? 0 : 2, at: finished(l) ? l.at : Date.now() }] }) }} />}
    <button onClick={() => onOpen(l)}>
      <span><b>{name}</b>{stars && <Stars n={stars} />}<small>{quick && !l.title ? extra.split(' · ').slice(0, -1).join(' · ') : extra}</small></span>
      {amount && l.title && <strong>{size}</strong>}
      {pic && <img src={pic} alt="" />}
    </button></li>
}

export function Bar({ item, color }) {
  return <div className="bar"><i style={{ width: `${item.p * 100}%`, background: markOf(color) }} /></div>
}

const WHAT = { met: 'done', part: 'partly done', miss: 'missed', now: 'open', next: 'to come', slip: 'missed' }
// The whole year at a glance: a square per day (columns are weeks), week or month.
function Year({ item, color }) {
  const per = item.mode === 'rhythm' ? item.per : 'day', c = COLORS[color], lead = per === 'day' ? (new Date(item.cells[0]?.t).getDay() + 6) % 7 : 0
  const label = t => per === 'month' ? new Date(t).toLocaleDateString(undefined, { month: 'long' }) : per === 'week' ? `Week of ${day(t)}` : day(t)
  const count = s => item.cells.filter(x => x.s === s).length
  return <div className={`year-${per}`} style={{ '--on-cell': markOf(color), '--edge': c.deep }} role="img" aria-label={`${count('met')} ${per}s done, ${count('miss') + count('part') + count('slip')} missed`}>
    {[...Array(lead).keys()].map(i => <u key={`x${i}`} />)}
    {item.cells.map(x => <i key={x.t} className={x.s} title={`${label(x.t)}: ${WHAT[x.s]}`}>{per === 'month' && new Date(x.t).toLocaleDateString(undefined, { month: 'narrow' })}</i>)}</div>
}
const many = (n, w) => `${fmt(n)} ${w}${n === 1 ? '' : 's'}`
function Routine({ item, color }) {
  const facts = item.mode === 'rhythm' ? [item.run > 1 && `${many(item.run, item.per)} in a row`, `${item.met} of ${many(item.cells.length, item.per)} done, full bloom at ${item.need}`]
    : [`${many(item.kept, 'good day')}`, `${item.slips} missed`, item.over ? 'finished' : `${item.left} to go`]
  const ends = item.cells.length > 0 && `${day(item.cells[0].t)} to ${day(item.cells.at(-1).t)}`
  return <>{item.mode === 'avoid' && <><Bar item={item} color={color} /><small>{ends}</small></>}<Year item={item} color={color} /><small>{facts.filter(Boolean).join(' · ')}</small></>
}
export const today = item => item.entries.filter(l => finished(l) && startOf('day', l.at).getTime() === startOf('day', Date.now()).getTime())
export const doneNow = i => i.mode === 'streak' ? i.done || !!i.active?.today : i.mode === 'rhythm' && i.value >= i.times

// A challenge: start it, log its days, give up when it's over. Every attempt is kept.
function Challenge({ item, color, onLog, onOpen, onAttempt }) {
  const a = item.active
  return <>
    <div className="dots" style={{ '--on-cell': markOf(color) }} role="img" aria-label={itemStatus(item)}>{[...Array(item.target).keys()].map(k =>
      <i key={k} className={k < (item.done ? item.best : item.value) ? 'met' : a && k === item.value ? 'now' : ''}>{(k + 1) % 5 ? '' : k + 1}</i>)}</div>
    {a && !item.done && <small>Attempt {a.no}, started {day(a.at)}{item.best > a.value ? ` · best so far ${many(item.best, 'day')}` : ''}</small>}
    {a?.gap && !item.done && <p className="warn">{day(a.gap)} isn’t logged, so the count is waiting at {a.value}. Add that day if you did it. If you missed it, give up and start again.</p>}
    {item.done ? <p><b>You did it.</b> {many(item.best, 'day')} in a row{item.attempts.length > 1 ? `, in ${item.attempts.length} attempts` : ''}.</p>
      : a ? <div className="adder">
        {!a.today && !a.gap ? <button className="solid wide" onClick={() => oneTap(item) ? onLog(item) : onOpen(null)}>Log day {a.value + 1}</button>
          : <button className="solid wide" disabled={!a.gap} onClick={() => onOpen(null)}>{a.gap ? 'Add a day' : 'Today is logged'}</button>}
        <button className="line" onClick={() => onAttempt(item, 'giveup')}>Give up</button></div>
        : <button className="solid wide" onClick={() => onAttempt(item, 'start')}>{item.attempts.length ? `Start attempt ${item.attempts.length + 1}` : 'Start'}</button>}
  </>
}
// Earlier attempts, newest first.
function Past({ item }) {
  const gone = item.attempts.filter(x => x.end).reverse()
  return gone.length > 0 && <div><h3>Past attempts <small>{gone.length}</small></h3><ul>{gone.map(x => <li className="past" key={x.id}>
      <b>Attempt {x.no}: {many(x.value, 'day')}</b><small>{day(x.at)} to {day(x.end)}</small>{x.why && <span>{x.why}</span>}</li>)}</ul></div>
}
export function Attempt({ item, name, what, onClose, onDone }) {
  const [at, setAt] = useState(isoDay(Date.now())), [why, setWhy] = useState(''), a = item.active, giving = what === 'giveup', now = Date.now()
  const save = e => {
    e.preventDefault()
    if (giving) { const { no, value, today, logged, gap, mine, ...raw } = a; onDone([{ ...raw, end: now, why: why.trim() }], `Attempt ${a.no} saved: ${many(a.value, 'day')}`, [raw]) }
    else { const r = { id: store.uid(), item: item.id, attempt: true, n: 0, at: at && at !== isoDay(now) ? fromIso(at) : now }; onDone([r], `Attempt ${item.attempts.length + 1} started`, [{ ...r, x: true }]) }
  }
  const last = item.attempts.at(-1)?.end
  return <Sheet title={giving ? 'Give up' : 'Start'} onClose={onClose}><form className="body" onSubmit={save}>
    <button type="button" className="round" onClick={onClose} aria-label="Close">×</button>
    <h2>{giving ? 'Give up this attempt?' : `Start ${name}`}</h2>
    {giving ? <><p>Attempt {a.no} will be saved with {many(a.value, 'day')}, and the count goes back to zero. You can start again whenever you like.</p>
      <label className="field">What happened? (optional)<textarea rows="2" value={why} onChange={e => setWhy(e.target.value)} /></label></>
      : <><p>{item.target} days in a row.</p><label className="field">First day<input type="date" value={at} min={last ? isoDay(last) : undefined} max={isoDay(now)} onChange={e => setAt(e.target.value)} /></label></>}
    <div className="foot"><button className="solid">{giving ? 'Give up and reset' : 'Start'}</button><button type="button" className="text" onClick={onClose}>{giving ? 'Keep going' : 'Not now'}</button></div>
  </form></Sheet>
}
export const TapSwitch = ({ item }) => canTap(item) && <label className="switch tapset"><input type="checkbox" checked={oneTap(item)}
  onChange={e => store.put({ items: [{ ...store.get().items[item.id], tap: e.target.checked }] })} /><span>Complete with one tap<small>{oneTap(item) ? 'Tapping the circle finishes it straight away.' : 'You’ll confirm each time before it counts.'}</small></span></label>

// Everything inside one item: progress, a way to add, and the entries by status.
export default function List({ item, goal, onOpen, onLog, onAttempt }) {
  const [find, setFind] = useState(''), [sort, setSort] = useState('new'), [more, setMore] = useState(false), [n, setN] = useState('')
  const star = values(item, 'stars')[0], words = item.words ?? WORDS, amounts = isAmount(item), quickly = isQuick(item), routine = !!item.cells || item.mode === 'streak', flat = amounts || quickly || item.mode === 'avoid'
  const rated = star ? item.entries.map(l => l.f?.[star.id]).filter(Boolean) : []
  const hay = l => [l.title, ...Object.values(l.f ?? {}).filter(v => typeof v === 'string')].join(' ').toLowerCase()
  const shown = (item.mode === 'streak' ? item.active?.mine ?? [] : item.entries).filter(l => !find || hay(l).includes(find.toLowerCase()))
  if (sort === 'name') shown.sort((a, b) => (a.title ?? '').localeCompare(b.title ?? ''))
  if (sort === 'stars') shown.sort((a, b) => (b.f?.[star?.id] ?? 0) - (a.f?.[star?.id] ?? 0))
  const groups = (flat ? [[item.mode === 'streak' ? 'Days logged' : null, shown]] : [1, 0, 2].map(s => [words[s], shown.filter(l => (l.status ?? 2) === s)])).filter(([, l]) => l.length)
  const streak = item.mode === 'streak', single = item.per === 'day' && item.times === 1, doneToday = single && doneNow(item), tap = oneTap(item)
  const page = quickly || streak ? 7 : 30, noun = item.noun || 'entry', hint = pace(item, goal.due, goal.year)
  const quick = e => {
    e.preventDefault()
    const v = readAmount(n)
    if (!Number.isFinite(v) || (item.mode === 'sum' && !v)) return
    store.put({ logs: [{ id: store.uid(), item: item.id, n: v, at: Date.now() }] })
    setN('')
  }
  return <section className="list">
    <div className="row"><span className="num big">{itemStatus(item)}</span>{rated.length > 1 && <small>{(rated.reduce((a, b) => a + b) / rated.length).toFixed(1)} stars on average</small>}</div>
    {streak ? <Challenge item={item} color={goal.color} onLog={onLog} onOpen={onOpen} onAttempt={onAttempt} /> : routine ? <Routine item={item} color={goal.color} /> : <Bar item={item} color={goal.color} />}
    {(hint || item.done) && !streak && <small>{item.done ? routine ? 'In full bloom' : 'Finished' : hint}</small>}
    {streak ? null : quickly ? <div className="adder"><button className="solid wide" disabled={doneToday} onClick={() => tap ? onLog(item) : onOpen(null)}>{doneToday ? 'Done today' : single ? 'Log today' : `Log a ${noun}`}</button>
      {(tap || doneToday) && <button className="line" onClick={() => onOpen(doneToday ? today(item)[0] : null)}>With details</button>}</div>
      : amounts ? <form className="adder" onSubmit={quick}><input {...(item.unit === 'min' ? { type: 'text' } : { type: 'number', step: 'any', inputMode: 'decimal' })} value={n} onChange={e => setN(e.target.value)} placeholder={item.unit === 'min' ? '49:30' : item.unit || 'Amount'} aria-label={`Amount${item.unit ? ` in ${item.unit}` : ''}`} />
      <button className="solid">Add</button><button type="button" className="line" onClick={() => onOpen(null)}>With details</button></form>
      : <button className="solid wide" onClick={() => onOpen(null)}>{item.mode === 'avoid' ? 'Add missed days' : `Add ${noun}`}</button>}
    {!quickly && item.entries.length > 5 && <div className="tools"><input type="search" value={find} onChange={e => setFind(e.target.value)} placeholder="Search" aria-label="Search this list" />
      <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort by"><option value="new">Newest</option><option value="name">Name</option>{star && <option value="stars">Rating</option>}</select></div>}
    {groups.map(([name, l]) => <div key={name ?? 'all'}>{name && <h3>{name} <small>{l.length}</small></h3>}
      <ul>{(more || find ? l : l.slice(0, page)).map(x => <Row key={x.id} item={item} l={x} onOpen={onOpen} />)}</ul></div>)}
    {!more && !find && groups.some(([, l]) => l.length > page) && <button className="text" onClick={() => setMore(true)}>Show all {shown.length}</button>}
    {find && !shown.length && <p>Nothing matches “{find}”.</p>}
    {streak && <Past item={item} />}
    <TapSwitch item={item} />
  </section>
}
