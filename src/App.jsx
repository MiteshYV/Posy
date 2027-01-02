import { useEffect, useMemo, useRef, useState } from 'react'
import { App as Native } from '@capacitor/app'
import { daysLeft, everPlanted, fmt, inGarden, itemStatus, oldAttempts, status, view, years } from './model.js'
import { pretty, tidy } from './seal.js'
import * as store from './store.js'
import Dock, { Fab, Icon } from './Dock.jsx'
import EntryForm from './Entry.jsx'
import Form, { GroupPick } from './Form.jsx'
import { PHASES, phaseOf, sample, STEPS } from './growth.js'
import { groupOf, inGroups, isQuick, oneTap } from './kinds.js'
import List, { Attempt, Bar, doneNow, TapSwitch, today } from './List.jsx'
import { PLANTS } from './Plants.jsx'
import Paste from './Paste.jsx'
import { day, Petals, Sheet } from './ui.jsx'
import { Butterfly } from './Motion.jsx'
import { Room, Watering } from './Room.jsx'
import { arrivesAt, freeSpot } from './garden.js'
import Garden, { Arrival } from './Garden.jsx'
import Vase, { COLORS } from './Vase.jsx'

function useWide() {
  const q = matchMedia('(min-width:861px)'), [w, set] = useState(q.matches)
  useEffect(() => { const f = () => set(q.matches); q.addEventListener('change', f); return () => q.removeEventListener('change', f) }, [])
  return w
}
const thisYear = () => new Date().getFullYear()
const seedOf = id => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % 12
const plural = (n, w) => `${fmt(n)} ${w}${n === 1 ? '' : 's'}`

const IDEAS = [
  { title: 'Read 24 books', bunch: false, color: 2, items: [{ kind: 'books', target: 24 }] },
  { title: 'Feel stronger', bunch: true, color: 0, items: [{ title: 'Run', kind: 'distance', target: 300 }, { title: 'Strength sessions', kind: 'sessions', target: 80 }, { title: 'Book a health check', kind: 'tick' }] },
  { title: 'See new places', bunch: false, color: 4, plant: 'monstera', items: [{ kind: 'places', target: 5 }] }
]

function Tick({ item, label, onLog, onEntry }) {
  const done = item.entries[0]
  return <label className="tick"><input type="checkbox" checked={item.done}
    onChange={() => !oneTap(item) ? onEntry(item, done ?? null) : item.done ? store.put({ logs: item.entries.map(l => ({ ...l, x: true })) }) : onLog(item)} /><span>{label}</span></label>
}

// A goal on the shelf. It gives a little hop whenever it grows.
function Cell({ goal, k, onOpen }) {
  const was = useRef(goal.p), [hop, setHop] = useState(0)
  useEffect(() => { if (goal.p > was.current) setHop(n => n + 1); was.current = goal.p }, [goal.p])
  return <button className="cell" style={{ '--gust': `${-k * .55}s`, '--k': Math.min(k, 9) }} onClick={onOpen}>
    <span className={hop ? 'pot hop' : 'pot'} key={hop}><Vase live plant={goal.plant} color={goal.color} items={goal.items} seed={seedOf(goal.id)} label="" /></span>
    <span className="plate"><b>{goal.title}</b><span>{goal.done ? 'Ready for the garden' : status(goal)}</span></span></button>
}

// Where the plant is among its ten phases, and what comes next.
function Growth({ goal }) {
  const names = PHASES[goal.plant] ?? PHASES.flower, now = phaseOf(goal.p)
  return <details className="growth"><summary><span><b>{names[now]}</b><small>Phase {now + 1} of 10{now < 9 ? ` · next is ${names[now + 1].toLowerCase()}${now ? `, at ${Math.round(STEPS[now + 1] * 100)}%` : ''}` : ''}</small></span></summary>
    <ol>{names.map((n, k) => <li key={n} className={k === now ? 'now' : k > now ? 'later' : ''} aria-current={k === now || undefined}><Vase plant={goal.plant} color={goal.color} seed={seedOf(goal.id)} items={[{ id: 0, p: sample(k) }]} label="" /><small>{n}</small></li>)}</ol></details>
}

function Detail({ goal, toast, item, onClose, onBack, onItem, onEntry, onLog, onAttempt, onPlant, onEdit, onDelete }) {
  const [party, setParty] = useState(0), was = useRef(goal.doneCount)
  useEffect(() => { if (goal.doneCount > was.current) setParty(n => n + 1); was.current = goal.doneCount }, [goal.doneCount])
  const logged = goal.items.reduce((n, i) => n + i.entries.filter(l => (l.status ?? 2) === 2).length, 0), had = useRef(logged), [pour, setPour] = useState(0)
  useEffect(() => { if (logged > had.current && goal.items.some(i => i.mode !== 'avoid')) setPour(n => n + 1); had.current = logged }, [logged])
  const d = daysLeft(goal.due, goal.year), only = goal.bunch ? item : goal.items[0]
  return <Sheet title={goal.title} onClose={item ? onBack : onClose} wide over={toast}>
    <div className="stage"><Room rows={1} count={1} seed={0} /><Vase live plant={goal.plant} color={goal.color} items={goal.items} seed={seedOf(goal.id)} label={`${goal.title}: ${status(goal)}`} />
      {pour > 0 && <Watering key={pour} />}
      <button className="round" onClick={onClose} aria-label="Close">×</button></div>
    {party > 0 && <Petals key={party} color={goal.color} />}
    <div className="body">
      {item && <button className="text back" onClick={onBack}>‹ {goal.title}</button>}
      <h2>{item ? item.title : goal.title}</h2>
      {!item && <p className="meta">{goal.bunch && `${status(goal)}, `}{d > 0 ? `${plural(d, 'day')} left` : goal.due ? `was due ${day(goal.due + 'T12:00')}` : `${goal.year} has ended`}</p>}
      {!item && <Growth goal={goal} />}
      {!item && (goal.done || goal.garden) && <div className="tend"><span><b>{goal.garden ? 'Growing in your garden' : 'Fully grown'}</b><small>{goal.garden ? 'You can still add to this goal.' : 'It can move out to the garden now.'}</small></span><button className={goal.garden ? 'line' : 'solid'} onClick={() => onPlant(goal)}>{goal.garden ? 'Back to shelf' : 'Move to garden'}</button></div>}
      {!item && goal.note && <p className="note">{goal.note}</p>}
      {only ? only.mode === 'tick' ? <div><Tick item={only} label="Done" onLog={onLog} onEntry={onEntry} /><TapSwitch item={only} /></div> : <List key={only.id} item={only} goal={goal} onLog={onLog} onAttempt={onAttempt} onOpen={l => onEntry(only, l)} />
        : <ul className="items">{goal.items.map(i => <li className="item" key={i.id}>{i.mode === 'tick' ? <Tick item={i} label={i.title} onLog={onLog} onEntry={onEntry} />
          : <div className="sub"><button onClick={() => onItem(i)}><span className="row"><b>{i.title}</b><span className="num">{itemStatus(i)}</span></span><Bar item={i} color={goal.color} /></button>
            <Act item={i} title={i.title} onLog={onLog} onEntry={onEntry} onAttempt={onAttempt} /></div>}</li>)}</ul>}
      {!item && <div className="foot"><button className="line" onClick={onEdit}>Edit goal</button><button className="text" onClick={onDelete}>Delete goal</button></div>}
    </div>
  </Sheet>
}

// The one button that moves an item on: a circle when one tap is enough, otherwise a word for what opens.
function Act({ item, title, onLog, onEntry, onAttempt }) {
  const done = doneNow(item), streak = item.mode === 'streak'
  if (streak && !item.active && !item.done) return <button className="act" onClick={() => onAttempt(item, 'start')} aria-label={`Start ${title}`}>Start</button>
  if (done) return <span className="ring done" role="img" aria-label="Done" />
  const tap = oneTap(item) && (item.mode === 'rhythm' || streak && !item.active.gap)
  return tap ? <button className="ring" onClick={() => onLog(item, title)} aria-label={`Complete ${title}`} />
    : <button className="act" onClick={() => onEntry(item, null)} aria-label={`Add to ${title}`}>{isQuick(item) ? 'Log' : 'Add'}</button>
}

const WHEN = ['Today', 'This week', 'This month', 'Ready to start']
const when = i => i.mode === 'streak' ? i.done ? -1 : i.active ? 0 : 3 : i.mode === 'rhythm' ? { day: 0, week: 1, month: 2 }[i.per] : -1
const routines = goals => goals.flatMap(goal => goal.items.map(item => ({ goal, item, w: when(item) }))).filter(x => x.w >= 0)
function Todo({ list, onOpen, ...act }) {
  return <section className="todo" aria-label="To do">{WHEN.map((name, w) => {
    const mine = list.filter(x => x.w === w).sort((a, b) => doneNow(a.item) - doneNow(b.item)), left = mine.filter(x => !doneNow(x.item)).length
    return mine.length > 0 && <div key={name}><h2>{name}<small>{w === 3 ? '' : left ? `${left} left` : 'All done'}</small></h2><ul>{mine.map(({ goal, item }) => {
      const title = goal.bunch ? item.title : goal.title
      return <li key={item.id} className={doneNow(item) ? 'done' : ''}><button onClick={() => onOpen(goal, item)}><b>{title}</b><small>{itemStatus(item)}{goal.bunch ? ` · ${goal.title}` : ''}</small></button>
        <Act item={item} title={title} {...act} onEntry={i => act.onEntry(i, null, goal)} /></li>
    })}</ul></div>
  })}</section>
}

// Kept per device, outside the synced goals.
const calm = () => localStorage.getItem('posy.motion') === 'off'
const setCalm = off => { localStorage.setItem('posy.motion', off ? 'off' : 'on'); document.documentElement.dataset.motion = off ? 'off' : 'on' }
setCalm(calm())

function Arrange({ goals, onClose }) {
  const [still, setStill] = useState(calm)
  const [now] = useState(goals.map(g => g.id)) // keep the order still while groups change
  const [before, setBefore] = useState(null)
  const edit = (id, p) => ({ ...store.get().goals[id], ...p })
  const mix = () => {
    setBefore(before ?? Object.fromEntries(goals.map(g => [g.id, g.plant ?? 'flower'])))
    const kinds = Object.keys(PLANTS), from = Math.floor(Math.random() * kinds.length)
    store.put({ goals: now.map((id, k) => edit(id, { plant: kinds[(from + k * 3) % kinds.length] })) })
  }
  const undo = () => { store.put({ goals: Object.entries(before).map(([id, plant]) => edit(id, { plant })) }); setBefore(null) }
  return <Sheet title="Arrange shelf" onClose={onClose} wide><div className="body entry"><button className="round" onClick={onClose} aria-label="Close">×</button>
    <h2>Arrange shelf</h2><p>Choose where each goal stands and what it grows into. Pick “New group…” to make your own.</p>
    <div className="foot"><button className="line" onClick={mix}>Mix up the plants</button>{before && <button className="text" onClick={undo}>Undo</button>}</div>
    <ul className="arrange">{now.map(id => goals.find(g => g.id === id)).filter(Boolean).map(g => <li key={g.id}><Vase plant={g.plant} color={g.color} items={g.items} seed={seedOf(g.id)} label="" /><b>{g.title}</b>
      <GroupPick label={`Group for ${g.title}`} value={g.group ?? ''} auto={groupOf({ items: g.items })} onChange={group => store.put({ goals: [edit(g.id, { group })] })} />
      <select aria-label={`Plant for ${g.title}`} value={g.plant ?? 'flower'} onChange={e => store.put({ goals: [edit(g.id, { plant: e.target.value })] })}>{Object.entries(PLANTS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></li>)}</ul>
    <label className="switch tapset"><input type="checkbox" checked={!still} onChange={e => { setCalm(!e.target.checked); setStill(!e.target.checked) }} /><span>Gentle movement<small>Plants sway and visitors flutter on this device.</small></span></label>
    <div className="foot"><button className="solid" onClick={onClose}>Done</button></div></div></Sheet>
}

function MacLink() {
  const [l, setL] = useState(null)
  useEffect(() => { window.posy.link().then(setL) }, [])
  if (!l) return null
  return <>
    <p>Posy on your phone can share goals with this Mac whenever both are on the same Wi-Fi.</p>
    <label className="switch"><input type="checkbox" checked={l.on} onChange={e => window.posy.link(e.target.checked).then(setL)} />Share with my phone</label>
    {l.error && <p className="err" role="alert">{l.error}</p>}
    {l.on && <><p>On the phone, open Sync and enter:</p>
      <dl><dt>Address</dt><dd>{l.addresses.length ? l.addresses.join(' or ') : 'Connect this Mac to Wi-Fi first'}</dd><dt>Code</dt><dd>{pretty(l.code)}</dd></dl>
      <p><small>Keep the code private. Anyone on your Wi-Fi who has it can see and change your goals.</small></p>
      <button className="text" onClick={() => window.posy.newCode().then(setL)}>Make a new code</button></>}
  </>
}
function PhoneLink({ sync, link }) {
  const [host, setHost] = useState(''), [code, setCode] = useState('')
  if (link && !host) return <>
    <p>{sync.state === 'ok' ? `In sync with your Mac. Last checked ${new Date(sync.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.` : sync.why ?? 'Checking…'}</p>
    {sync.state === 'error' && <p>Changes are saved here and will sync later. If the Mac’s address changed, disconnect and connect again.</p>}
    <div className="foot"><button className="solid" onClick={store.syncNow}>Sync now</button><button className="text" onClick={store.disconnect}>Disconnect</button></div></>
  return <form onSubmit={async e => { e.preventDefault(); if (await store.connect(host.trim(), tidy(code))) setHost('') }}>
    <p>On your Mac, open Sync in Posy and turn on sharing. Then enter what it shows.</p>
    <label className="field">Address<input value={host} onChange={e => setHost(e.target.value)} placeholder="192.168.1.20" inputMode="decimal" autoCapitalize="off" required pattern="\s*[0-9.]+\s*" /></label>
    <label className="field">Code<input value={code} onChange={e => setCode(e.target.value)} autoCapitalize="characters" autoComplete="off" required /></label>
    {sync.state === 'error' && <p className="err" role="alert">{sync.why}</p>}
    <div className="foot"><button className="solid" disabled={sync.state === 'busy'}>{sync.state === 'busy' ? 'Connecting…' : 'Connect'}</button></div>
  </form>
}

export default function App() {
  const [{ state, sync, link }, setStore] = useState({ state: store.get(), sync: { state: 'off' }, link: null })
  const [year, setYear] = useState(thisYear)
  const [ui, setUi] = useState({}) // { at: 'goal'|'form'|'sync', id, draft, item, entry }; entry is an id or 'new'
  const [gone, setGone] = useState(null)
  const [tab, setTab] = useState(null), from = useRef(null), [only, setOnly] = useState(null)
  const [, tick] = useState(0)
  useEffect(() => store.subscribe(setStore), [])
  useEffect(() => { const logs = oldAttempts(state); if (logs.length) store.put({ logs }) }, [state])
  useEffect(() => { const t = setInterval(() => tick(n => n + 1), 6e4); return () => clearInterval(t) }, [])
  useEffect(() => { if (gone) { const t = setTimeout(() => setGone(null), 8000); return () => clearTimeout(t) } }, [gone])

  const goals = view(state, year), outside = useMemo(() => years(state).flatMap(y => view(state, y)), [state]), garden = outside.filter(g => g.garden), ready = outside.filter(g => g.done && !g.garden)
  const [fresh_, setFresh] = useState(null), [arrivals, setArrivals] = useState([]), wide = useWide()
  const goal = goals.find(g => g.id === ui.id) ?? outside.find(g => g.id === ui.id)
  const item = goal?.bunch ? goal.items.find(i => i.id === ui.item) : undefined
  const host = goals.flatMap(g => g.items).find(i => i.id === ui.on), entry = host?.entries.find(l => l.id === ui.entry)
  const close = () => setUi({})
  const fresh = draft => setUi({ at: 'form', draft })

  const back = useRef()
  back.current = () => ui.attempt ? setUi({ ...ui, attempt: null }) : ui.entry ? setUi({ ...ui, entry: null }) : ui.item ? setUi({ ...ui, item: null }) : ui.at ? setUi(ui.at === 'form' && ui.id ? { at: 'goal', id: ui.id } : {}) : Native.minimizeApp()
  useEffect(() => {
    if (store.platform !== 'android') return
    const h = Native.addListener('backButton', () => back.current())
    return () => { h.then(l => l.remove()) }
  }, [])
  useEffect(() => {
    const k = e => { if ((e.metaKey || e.ctrlKey) && e.key === 'n' && !ui.at && !ui.entry && !ui.attempt) { e.preventDefault(); fresh() } }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [ui.at, ui.entry, ui.attempt])

  const span = [...years(state), thisYear(), thisYear() + 1]
  const first = Math.min(...span), last = Math.max(...span)
  // An open dialog blocks everything behind it, so the toast has to sit inside one.
  const toast = gone && <div className="toast" role="status"><span>{gone.text ?? `Deleted “${gone.title}”`}</span><button onClick={() => { store.put(gone.undo); setGone(null) }}>Undo</button></div>
  const full = goals.filter(g => g.done).length, left = daysLeft('', year)
  const remove = g => {
    const { items, doneCount, done, p, ...rec } = g
    store.put({ goals: [{ ...rec, x: true }] })
    setGone({ title: rec.title, undo: { goals: [rec] } })
    close()
  }
  const named = i => { const g = [...goals, ...outside].find(g => g.items.some(x => x.id === i.id)); return g?.bunch ? i.title : g?.title }
  const acts = {
    onLog: i => {
      const r = { id: store.uid(), item: i.id, n: 1, at: Date.now(), ...(i.mode === 'streak' && { try: i.active.id }) }
      store.put({ logs: [r] })
      setGone({ text: `Logged “${named(i)}”`, undo: { logs: [{ ...r, x: true }] } })
    },
    onEntry: (i, l) => setUi(u => ({ ...u, on: i.id, entry: l?.id ?? 'new' })),
    onAttempt: (i, what) => setUi(u => ({ ...u, on: i.id, attempt: what }))
  }
  const replant = (id, p) => store.put({ goals: [{ ...store.get().goals[id], ...p }] })
  const plantOut = g => {
    const before = everPlanted(store.get()), at = freeSpot(garden.map(p => ({ x: p.gx, y: p.gy })), seedOf(g.id) * 7)
    replant(g.id, { garden: true, planted: g.planted ?? Date.now(), gx: at.x, gy: at.y })
    const who = !g.planted && arrivesAt(before + 1)
    close(); setTab('garden'); setFresh(g.id)
    if (who) setTimeout(() => setArrivals(l => [...l, who]), 1500)
  }
  const bringIn = g => { replant(g.id, { garden: false }); close(); setTab('shelf') }
  const shelf = goals.filter(g => !g.garden)
  const list = year === thisYear() ? routines(goals) : [], groups = inGroups(shelf), left_ = list.filter(x => x.w < 3 && !doneNow(x.item)).length, view_ = tab === 'garden' ? 'garden' : wide ? 'shelf' : tab ?? (list.length ? 'todo' : 'shelf'), pick = groups.some(([n]) => n === only) ? only : null
  return <>
    {view_ !== 'garden' && <header>
      <div className="year"><button onClick={() => setYear(year - 1)} disabled={year <= first} aria-label="Previous year">‹</button>
        <h1>{year}</h1><button onClick={() => setYear(year + 1)} disabled={year >= last} aria-label="Next year">›</button></div>
      <p>{goals.length > 0 && <><b>{full} of {goals.length}</b> fully grown<br /></>}
        {left > 0 ? `${plural(left, 'day')} left` : 'This year has ended'}</p>
      {wide && <nav className="tools">{store.platform !== 'web' && <button className="line" onClick={() => setUi({ at: 'sync' })}>Sync{link && sync.state === 'error' && <i className="dot" aria-label=" needs attention" />}</button>}
        <button className="solid new" onClick={() => fresh()}>New goal</button></nav>}
    </header>}
    {!wide && view_ !== 'garden' && <div className="switch2"><div className="seg" role="tablist" aria-label="Goals">{[['todo', 'To do', left_], ['shelf', 'Shelf']].map(([id, label, n]) =>
      <button key={id} role="tab" aria-selected={view_ === id} onClick={() => { setTab(id); scrollTo(0, 0) }}>{label}{n > 0 && <i>{n}</i>}</button>)}</div>
      {store.platform !== 'web' && <button className="syncer" onClick={() => setUi({ at: 'sync' })} aria-label="Sync"><Icon id="sync" />{link && sync.state === 'error' && <i className="dot" aria-label=" needs attention" />}</button>}</div>}
    <Dock now={view_ === 'garden' ? 'garden' : 'goals'} todo={view_ === 'garden' || wide ? left_ : 0} ready={ready.length} onGo={id => { if (id === 'garden') { if (view_ !== 'garden') from.current = view_; setTab('garden') } else if (view_ === 'garden') setTab(from.current ?? 'shelf'); scrollTo(0, 0) }} />
    {!wide && view_ !== 'garden' && <Fab onClick={() => fresh()} />}
    {view_ === 'garden' ? <Garden plants={garden} ready={ready} count={everPlanted(state)} fresh={fresh_} onPlant={plantOut} onMove={(id, at) => replant(id, { gx: at.x, gy: at.y })} onOpen={g => setUi({ at: 'goal', id: g.id })} /> :
    <div className={`home ${list.length || view_ === 'todo' ? `both on-${view_}` : ''}`}>
      {view_ === 'todo' && !list.length && <section className="todo"><div><h2>Nothing to do right now</h2><p>Goals you repeat, like “Yoga once a week”, show up here when they’re due. Everything else is on the shelf.</p></div></section>}
      {list.length > 0 && <Todo list={list} {...acts} onOpen={(g, i) => setUi({ at: 'goal', id: g.id, item: g.bunch ? i.id : null })} />}
      <div className="shelves">
        {goals.some(g => g.p > 0) && <svg className="passer live" viewBox="-30 -30 60 60" aria-hidden="true"><Butterfly c={COLORS[goals[0].color]} /></svg>}
        {goals.length === 0 && <main>
          <Room seed={0} count={4} /><section className="hello"><h2>The shelf is ready</h2><p>Each goal is a plant, from flowers to bonsai. Related items grow together. They grow as you make progress.</p>{year >= thisYear() && <button className="line" onClick={() => setUi({ at: 'paste' })}>Paste my list</button>}</section>
          {year >= thisYear() && IDEAS.map((d, i) => <button className="cell idea" key={d.title} onClick={() => fresh(d)}>
            <Vase live plant={d.plant} color={d.color} items={d.items.map((_, j) => ({ id: j, p: [.55, 1, .7][(i + j) % 3] }))} seed={[1, 2, 3][i]} label="" />
            <span className="plate"><b>{d.title}</b><span>Start from this idea</span></span></button>)}</main>}
        {goals.length > 0 && !shelf.length && <p className="allout">Every plant is out in the garden.</p>}
        {shelf.length > 1 && <div className="filter" role="group" aria-label="Show a group"><button aria-pressed={!pick} onClick={() => setOnly(null)}>All</button>
          {groups.map(([n, l]) => <button key={n} aria-pressed={pick === n} onClick={() => setOnly(pick === n ? null : n)}>{n} <small>{l.length}</small></button>)}
          <button className="arr" onClick={() => setUi({ at: 'arrange' })}>Arrange</button></div>}
        {groups.filter(([n]) => !pick || n === pick).map(([n, l], gi) => <section key={n} className="group"><h2>{n}</h2>
          <main key={pick ?? 'all'}><Room at={gi} seed={gi} count={l.length} />{l.map((g, k) => <Cell key={g.id} goal={g} k={k} onOpen={() => setUi({ at: 'goal', id: g.id })} />)}</main></section>)}
      </div>
    </div>}
    {arrivals[0] && !ui.at && <Arrival key={arrivals[0].id} who={arrivals[0]} onClose={() => setArrivals(l => l.slice(1))} />}
    {ui.at === 'goal' && goal && <Detail key={goal.id} toast={toast} goal={goal} item={item} onClose={close} onBack={() => back.current()}
      {...acts} onPlant={g => g.garden ? bringIn(g) : plantOut(g)} onItem={i => setUi({ ...ui, item: i.id })} onEdit={() => setUi({ at: 'form', id: goal.id })} onDelete={() => remove(goal)} />}
    {host && ui.entry && (entry || ui.entry === 'new') && <EntryForm key={ui.entry} item={host} name={named(host)} entry={entry} onClose={() => back.current()} onDelete={l => {
      store.put({ logs: [{ ...l, x: true }] })
      setGone({ title: l.title || host.noun || 'entry', undo: { logs: [l] } })
      back.current()
    }} />}
    {host && ui.attempt && <Attempt item={host} name={named(host)} what={ui.attempt} onClose={() => back.current()} onDone={(logs, text, undo) => { store.put({ logs }); setGone({ text, undo: { logs: undo } }); back.current() }} />}
    {ui.at === 'arrange' && <Arrange goals={goals} onClose={close} />}
    {ui.at === 'form' && <Form onPaste={() => setUi({ at: 'paste' })} seed={ui.id ? seedOf(ui.id) : 2} goal={ui.id ? goal : ui.draft} year={year} onClose={() => back.current()} onSaved={id => setUi(ui.id ? { at: 'goal', id } : {})} />}
    {ui.at === 'paste' && <Paste year={year} onClose={close} onAdded={(n, undo) => { close(); setGone({ text: `Added ${plural(n, 'goal')}`, undo }) }} />}
    {ui.at === 'sync' && <Sheet title="Sync" onClose={close}><div className="body"><button className="round" onClick={close} aria-label="Close">×</button>
      <h2>Sync</h2>{store.platform === 'mac' ? <MacLink /> : <PhoneLink sync={sync} link={link} />}</div></Sheet>}
    {!goal && toast}
  </>
}
