import { useEffect, useRef, useState } from 'react'
import { App as Native } from '@capacitor/app'
import { daysLeft, fmt, itemStatus, status, view, years } from './model.js'
import { pretty, tidy } from './seal.js'
import * as store from './store.js'
import EntryForm from './Entry.jsx'
import Form from './Form.jsx'
import { isQuick } from './kinds.js'
import List, { Bar, logToday, today } from './List.jsx'
import Paste from './Paste.jsx'
import { day, Petals, Sheet } from './ui.jsx'
import Vase from './Vase.jsx'

const thisYear = () => new Date().getFullYear()
const seedOf = id => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % 12
const plural = (n, w) => `${fmt(n)} ${w}${n === 1 ? '' : 's'}`

const IDEAS = [
  { title: 'Read 24 books', bunch: false, color: 2, items: [{ kind: 'books', target: 24 }] },
  { title: 'Feel stronger', bunch: true, color: 0, items: [{ title: 'Run', kind: 'distance', target: 300 }, { title: 'Strength sessions', kind: 'sessions', target: 80 }, { title: 'Book a health check', kind: 'tick' }] },
  { title: 'See new places', bunch: false, color: 4, items: [{ kind: 'places', target: 5 }] }
]

function Tick({ item, label }) {
  return <label className="tick"><input type="checkbox" checked={item.done}
    onChange={() => store.put({ logs: item.done ? item.entries.map(l => ({ ...l, x: true })) : [{ id: store.uid(), item: item.id, n: 1, at: Date.now() }] })} /><span>{label}</span></label>
}

function Detail({ goal, toast, item, onClose, onBack, onItem, onEntry, onEdit, onDelete }) {
  const [party, setParty] = useState(0), was = useRef(goal.doneCount)
  useEffect(() => { if (goal.doneCount > was.current) setParty(n => n + 1); was.current = goal.doneCount }, [goal.doneCount])
  const d = daysLeft(goal.due, goal.year), only = goal.bunch ? item : goal.items[0]
  return <Sheet title={goal.title} onClose={item ? onBack : onClose} wide over={toast}>
    <div className="stage"><Vase color={goal.color} items={goal.items} seed={seedOf(goal.id)} label={`${goal.title}: ${status(goal)}`} />
      <button className="round" onClick={onClose} aria-label="Close">×</button></div>
    {party > 0 && <Petals key={party} color={goal.color} />}
    <div className="body">
      {item && <button className="text back" onClick={onBack}>‹ {goal.title}</button>}
      <h2>{item ? item.title : goal.title}</h2>
      {!item && <p className="meta">{goal.bunch && `${status(goal)}, `}{d > 0 ? `${plural(d, 'day')} left` : goal.due ? `was due ${day(goal.due + 'T12:00')}` : `${goal.year} has ended`}</p>}
      {!item && goal.note && <p className="note">{goal.note}</p>}
      {only ? only.mode === 'tick' ? <Tick item={only} label="Done" /> : <List key={only.id} item={only} goal={goal} onOpen={l => onEntry(only, l)} />
        : <ul className="items">{goal.items.map(i => <li className="item" key={i.id}>{i.mode === 'tick' ? <Tick item={i} label={i.title} />
          : <div className="sub"><button onClick={() => onItem(i)}><span className="row"><b>{i.title}</b><span className="num">{itemStatus(i)}</span></span><Bar item={i} color={goal.color} /></button>
            <button className="plus" onClick={() => isQuick(i) && !(i.mode === 'streak' && today(i).length) ? logToday(i) : onEntry(i, i.mode === 'streak' ? today(i)[0] : null)} aria-label={`Add to ${i.title}`}>+</button></div>}</li>)}</ul>}
      {!item && <div className="foot"><button className="line" onClick={onEdit}>Edit goal</button><button className="text" onClick={onDelete}>Delete goal</button></div>}
    </div>
  </Sheet>
}

// Routines still open this period, one tap each. Daily ones stay visible once done.
function Today({ goals, onLog, onOpen, onEntry }) {
  const due = goals.flatMap(goal => goal.items.filter(i => i.cells && i.mode !== 'avoid').map(item => ({ goal, item })))
    .map(x => ({ ...x, daily: x.item.mode === 'streak' || x.item.per === 'day' }))
    .filter(({ item, daily }) => daily ? !(item.mode === 'streak' && item.done) : item.value < item.times)
  if (!due.length) return null
  const order = x => x.daily ? 0 : x.item.per === 'week' ? 1 : 2
  due.sort((a, b) => order(a) - order(b))
  return <section className="today"><h2>Today</h2><div>{due.map(({ goal, item, daily }) => {
    const title = goal.bunch ? item.title : goal.title, done = daily && (item.mode === 'streak' ? today(item).length > 0 : item.value >= item.times)
    return <button key={item.id} className={done ? 'done' : ''} onClick={() => done ? onOpen(goal, item) : isQuick(item) ? onLog(item, title) : onEntry(goal, item)}>
      <i aria-hidden="true" /><span><b>{title}</b><small>{itemStatus(item)}</small></span></button>
  })}</div></section>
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
  const [, tick] = useState(0)
  useEffect(() => store.subscribe(setStore), [])
  useEffect(() => { const t = setInterval(() => tick(n => n + 1), 6e4); return () => clearInterval(t) }, [])
  useEffect(() => { if (gone) { const t = setTimeout(() => setGone(null), 8000); return () => clearTimeout(t) } }, [gone])

  const goals = view(state, year), goal = goals.find(g => g.id === ui.id)
  const item = goal?.bunch ? goal.items.find(i => i.id === ui.item) : undefined
  const host = goal?.items.find(i => i.id === ui.on), entry = host?.entries.find(l => l.id === ui.entry)
  const close = () => setUi({})
  const fresh = draft => setUi({ at: 'form', draft })

  const back = useRef()
  back.current = () => ui.entry ? setUi({ ...ui, entry: null }) : ui.item ? setUi({ ...ui, item: null }) : ui.at ? setUi(ui.at === 'form' && ui.id ? { at: 'goal', id: ui.id } : {}) : Native.minimizeApp()
  useEffect(() => {
    if (store.platform !== 'android') return
    const h = Native.addListener('backButton', () => back.current())
    return () => { h.then(l => l.remove()) }
  }, [])
  useEffect(() => {
    const k = e => { if ((e.metaKey || e.ctrlKey) && e.key === 'n' && !ui.at) { e.preventDefault(); fresh() } }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [ui.at])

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
  return <>
    <header>
      <div className="year"><button onClick={() => setYear(year - 1)} disabled={year <= first} aria-label="Previous year">‹</button>
        <h1>{year}</h1><button onClick={() => setYear(year + 1)} disabled={year >= last} aria-label="Next year">›</button></div>
      <p>{goals.length > 0 && <><b>{full} of {goals.length}</b> in full bloom<br /></>}
        {left > 0 ? `${plural(left, 'day')} left` : 'This year has ended'}</p>
      <nav>{store.platform !== 'web' && <button className="line" onClick={() => setUi({ at: 'sync' })}>Sync{link && sync.state === 'error' && <i className="dot" aria-label=" needs attention" />}</button>}
        <button className="solid new" onClick={() => fresh()}>New goal</button></nav>
    </header>
    {year === thisYear() && <Today goals={goals} onOpen={(g, i) => setUi({ at: 'goal', id: g.id, item: g.bunch ? i.id : null })}
      onEntry={(g, i) => setUi({ at: 'goal', id: g.id, item: g.bunch ? i.id : null, on: i.id, entry: 'new' })}
      onLog={(i, title) => { const id = logToday(i); setGone({ text: `Logged “${title}”`, undo: { logs: [{ id, item: i.id, n: 1, at: Date.now(), x: true }] } }) }} />}
    <main>
      {goals.map(g => <button className="cell" key={g.id} onClick={() => setUi({ at: 'goal', id: g.id })}>
        <Vase color={g.color} items={g.items} seed={seedOf(g.id)} label="" />
        <span className="plate"><b>{g.title}</b><span>{status(g)}</span></span></button>)}
      {goals.length === 0 && <>
        <section className="hello"><h2>The shelf is ready</h2><p>Each goal is a flower, and a bunch of related items makes a bouquet. They open as you make progress.</p>{year >= thisYear() && <button className="line" onClick={() => setUi({ at: 'paste' })}>Paste my list</button>}</section>
        {year >= thisYear() && IDEAS.map((d, i) => <button className="cell idea" key={d.title} onClick={() => fresh(d)}>
          <Vase color={d.color} items={d.items.map((_, j) => ({ id: j, p: [.55, 1, .7][(i + j) % 3] }))} seed={[1, 2, 3][i]} label="" />
          <span className="plate"><b>{d.title}</b><span>Start from this idea</span></span></button>)}</>}
    </main>
    {ui.at === 'goal' && goal && <Detail key={goal.id} toast={toast} goal={goal} item={item} onClose={close} onBack={() => back.current()}
      onItem={i => setUi({ ...ui, item: i.id })} onEntry={(i, l) => setUi({ ...ui, on: i.id, entry: l?.id ?? 'new' })} onEdit={() => setUi({ at: 'form', id: goal.id })} onDelete={() => remove(goal)} />}
    {host && ui.entry && (entry || ui.entry === 'new') && <EntryForm key={ui.entry} item={host} entry={entry} onClose={() => back.current()} onDelete={l => {
      store.put({ logs: [{ ...l, x: true }] })
      setGone({ title: l.title || host.noun || 'entry', undo: { logs: [l] } })
      back.current()
    }} />}
    {ui.at === 'form' && <Form onPaste={() => setUi({ at: 'paste' })} seed={ui.id ? seedOf(ui.id) : 2} goal={ui.id ? goal : ui.draft} year={year} onClose={() => back.current()} onSaved={id => setUi(ui.id ? { at: 'goal', id } : {})} />}
    {ui.at === 'paste' && <Paste year={year} onClose={close} onAdded={(n, undo) => { close(); setGone({ text: `Added ${plural(n, 'goal')}`, undo }) }} />}
    {ui.at === 'sync' && <Sheet title="Sync" onClose={close}><div className="body"><button className="round" onClick={close} aria-label="Close">×</button>
      <h2>Sync</h2>{store.platform === 'mac' ? <MacLink /> : <PhoneLink sync={sync} link={link} />}</div></Sheet>}
    {!goal && toast}
  </>
}
