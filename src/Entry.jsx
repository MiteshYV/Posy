import { useEffect, useRef, useState } from 'react'
import { amount as show, fmt, readAmount } from './model.js'
import { isAmount, isQuick, WORDS } from './kinds.js'
import * as store from './store.js'
import { day, fromIso, isoDay, Sheet, Star } from './ui.jsx'

const SIDE = 720
async function shrink(file) {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const k = Math.min(1, SIDE / Math.max(img.width, img.height)), c = document.createElement('canvas')
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
  const g = c.getContext('2d')
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height)
  g.drawImage(img, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', .78)
}
const webLink = s => { try { const u = new URL(/^[a-z]+:/i.test(s) ? s : `https://${s}`); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : null } catch { return null } }

function Steps({ value = [], set, name }) {
  const [text, setText] = useState('')
  const add = () => { if (text.trim()) { set([...value, { id: store.uid(), text: text.trim(), done: false }]); setText('') } }
  const edit = (id, p) => set(value.map(s => s.id === id ? { ...s, ...p } : s))
  return <div className="steps">
    {value.map(s => <div key={s.id}><input type="checkbox" checked={s.done} onChange={e => edit(s.id, { done: e.target.checked })} aria-label={`${s.text} done`} />
      <input value={s.text} onChange={e => edit(s.id, { text: e.target.value })} aria-label="Step" />
      <button type="button" className="text x" onClick={() => set(value.filter(o => o !== s))} aria-label={`Remove ${s.text}`}>×</button></div>)}
    <div><input value={text} onChange={e => setText(e.target.value)} onBlur={add} placeholder="Add a step" aria-label={`Add to ${name}`}
      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }} /></div>
  </div>
}

function Photo({ value, set, name }) {
  const [bad, setBad] = useState(false)
  const src = value && (value.data ?? store.photo(value))
  const pick = async e => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try { set({ data: await shrink(file) }); setBad(false) } catch { setBad(true) }
  }
  return <div className="photo">{src && <img src={src} alt={name} />}
    <label className="line pick">{src ? 'Change photo' : 'Add photo'}<input type="file" accept="image/*" onChange={pick} /></label>
    {value && <button type="button" className="text" onClick={() => set(undefined)}>Remove</button>}
    {bad && <p className="err" role="alert">That picture couldn’t be opened. Try a JPG or PNG.</p>}</div>
}

function Field({ f, value, set }) {
  const box = (type, extra) => <label className="field">{f.name}<input type={type} value={value ?? ''} onChange={e => set(e.target.value || undefined)} {...extra} /></label>
  if (f.type === 'text') return box('text')
  if (f.type === 'date') return box('date')
  if (f.type === 'number') return box('number', { step: 'any', inputMode: 'decimal' })
  if (f.type === 'link') { const u = value && webLink(value); return <div className="field linked">{box('url', { inputMode: 'url', autoCapitalize: 'off', placeholder: 'example.com' })}{u && <a href={u} target="_blank" rel="noreferrer">Open</a>}</div> }
  if (f.type === 'long') return <label className="field">{f.name}<textarea rows="3" value={value ?? ''} onChange={e => set(e.target.value || undefined)} /></label>
  if (f.type === 'yes') return <label className="switch"><input type="checkbox" checked={!!value} onChange={e => set(e.target.checked || undefined)} />{f.name}</label>
  return <fieldset><legend>{f.name}</legend>
    {f.type === 'stars' && <div className="rate">{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} aria-pressed={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => set(value === n ? undefined : n)}><Star on={n <= (value ?? 0)} /></button>)}</div>}
    {f.type === 'choice' && <div className="chips">{(f.options ?? []).map(o => <button type="button" key={o} aria-pressed={value === o} onClick={() => set(value === o ? undefined : o)}>{o}</button>)}</div>}
    {f.type === 'steps' && <Steps value={value} set={set} name={f.name} />}
    {f.type === 'photo' && <Photo value={value} set={set} name={f.name} />}
  </fieldset>
}

export default function EntryForm({ item, name, entry, onClose, onDelete }) {
  const amount = isAmount(item), avoid = item.mode === 'avoid', quick = isQuick(item), tick = item.mode === 'tick', streak = item.mode === 'streak', words = item.words ?? WORDS, clock = item.unit === 'min'
  const [e, setE] = useState(() => ({
    title: entry?.title ?? '', status: entry ? entry.status ?? 2 : item.mode === 'all' ? 0 : 2,
    n: entry ? clock && amount ? show(entry.n, 'min') : String(entry.n) : amount ? '' : '1', at: isoDay(entry?.at ?? Date.now()), to: '', f: entry?.f ?? {}
  }))
  const [err, setErr] = useState(''), [touched, setTouched] = useState(false), first = useRef()
  useEffect(() => { if (!entry) first.current?.focus() }, [])
  const up = p => setE(o => ({ ...o, ...p })), setF = (id, v) => setE(o => { const f = { ...o.f }; if (v === undefined) delete f[id]; else f[id] = v; return { ...o, f } })
  const noun = tick ? item.title || 'goal' : avoid ? 'missed day' : item.noun || 'entry', first0 = item.cells?.[0]?.t
  const named = !amount && !avoid && !quick && !tick
  const save = ev => {
    ev.preventDefault()
    const n = amount ? readAmount(e.n) : Number(e.n)
    if (amount && (!Number.isFinite(n) || (item.mode === 'sum' && !n))) return setErr(clock ? 'Enter a time like 49:30.' : 'Enter a number.')
    if (named && !e.title.trim() && !entry) return setErr('Give it a name.')
    if (e.status === 2 && isoDay(Date.now()) < e.at) return setErr('That day hasn’t happened yet.')
    if (streak && item.active && e.at < isoDay(item.active.at)) return setErr(`This attempt started on ${day(item.active.at)}.`)
    if (streak && !entry && item.entries.some(l => l.try === item.active?.id && isoDay(l.at) === e.at)) return setErr('That day is already logged.')
    if (avoid) {
      const from = fromIso(e.at || isoDay(Date.now())), to = e.to ? fromIso(e.to) : from
      if (to < from) return setErr('The last day is before the first day.')
      if (isoDay(to) > isoDay(Date.now())) return setErr('You can only add days up to today.')
      if (isoDay(from) < isoDay(first0)) return setErr(`This goal starts on ${day(first0)}. Pick a later day, or change the start with Edit goal.`)
      if (!entry) {
        // One entry per day, leaving out days that are already in the list.
        const have = new Set(item.entries.map(l => isoDay(l.at))), logs = []
        for (let d = new Date(from); d.getTime() <= to; d.setDate(d.getDate() + 1)) if (!have.has(isoDay(d)))
          logs.push({ id: store.uid(), item: item.id, at: d.getTime(), n: 1, title: e.title.trim(), status: e.status, f: e.f })
        if (!logs.length) return setErr('That day is already in the list.')
        store.put({ logs })
        return onClose()
      }
    }
    const photos = [], f = { ...e.f }, old = entry?.f ?? {}
    for (const d of item.fields.filter(d => d.type === 'photo')) {
      if (f[d.id]?.data) { const id = store.uid(); photos.push({ id, data: f[d.id].data }); f[d.id] = id }
      if (old[d.id] && old[d.id] !== f[d.id]) photos.push({ id: old[d.id], x: true })
    }
    // Finishing something that was waiting dates it today, unless a date was chosen.
    const finishing = !avoid && e.status === 2 && entry && (entry.status ?? 2) !== 2 && !touched
    const at = finishing || !e.at ? Date.now() : entry && isoDay(entry.at) === e.at ? entry.at : e.at === isoDay(Date.now()) ? Date.now() : fromIso(e.at)
    if (tick) { store.put({ logs: [{ id: entry?.id ?? store.uid(), item: item.id, at, n: 1 }] }); return onClose() }
    store.put({ photos, logs: [{ ...(streak && { try: entry ? entry.try : item.active?.id }), id: entry?.id ?? store.uid(), item: item.id, at, n: amount ? n : Number(e.n) || 1, title: e.title.trim(), status: amount ? 2 : e.status, f }] })
    onClose()
  }
  return <Sheet title={entry ? `Edit ${noun}` : avoid ? 'Add missed days' : `Add ${noun}`} onClose={onClose} wide sticky>
    <form className="body entry" onSubmit={save} noValidate>
      <button type="button" className="round" onClick={onClose} aria-label="Close without saving">×</button>
      <h2>{tick ? entry ? 'Done' : 'Mark as done?' : entry ? entry.title || `Edit ${noun}` : avoid ? 'Add missed days' : quick ? name : `Add ${noun}`}</h2>
      {tick && <p>{name}</p>}
      {amount && <label className="field">{clock ? 'Time (minutes:seconds)' : item.unit ? `Amount (${item.unit})` : 'Amount'}<input ref={first} {...(clock ? { type: 'text', placeholder: '49:30' } : { type: 'number', step: 'any', inputMode: 'decimal' })} value={e.n} onChange={x => up({ n: x.target.value })} /></label>}
      {avoid && <div className="target"><label className="field">{entry ? 'Day' : 'Missed on'}<input type="date" max={isoDay(Date.now())} value={e.at} onChange={x => up({ at: x.target.value })} /></label>
        {!entry && <label className="field">Until (optional)<input type="date" min={e.at} max={isoDay(Date.now())} value={e.to} onChange={x => up({ to: x.target.value })} /></label>}</div>}
      {!tick && !(quick && !entry?.title) && <label className="field">{named ? 'Name' : avoid ? 'Reason (optional)' : 'Title (optional)'}<input ref={amount ? null : first} value={e.title} onChange={x => up({ title: x.target.value })} /></label>}
      {avoid && <div className="seg" role="radiogroup" aria-label="Does it count?">{[[2, 'Missed'], [0, 'Allowed exception']].map(([i, w]) =>
        <label key={i}><input type="radio" name="status" checked={e.status === i} onChange={() => up({ status: i })} />{w}</label>)}</div>}
      {!amount && !avoid && !quick && !tick && <div className="seg" role="radiogroup" aria-label="Status">{words.map((w, i) =>
        <label key={i}><input type="radio" name="status" checked={e.status === i} onChange={() => up({ status: i })} />{w}</label>)}</div>}
      {e.status === 2 && !avoid && <label className="field">Date<input type="date" value={touched || !entry || (entry.status ?? 2) === 2 ? e.at : isoDay(Date.now())} onChange={x => { setTouched(true); up({ at: x.target.value }) }} /></label>}
      {item.fields.filter(f => !(avoid && f.name === 'What happened' && !e.f[f.id])).map(f => <Field key={f.id} f={f} value={e.f[f.id]} set={v => setF(f.id, v)} />)}
      {!amount && !tick && entry && entry.n !== 1 && <label className="field">Counts as<input type="number" step="any" min="0" value={e.n} onChange={x => up({ n: x.target.value })} /><small>This was added as {fmt(entry.n)} at once.</small></label>}
      {err && <p className="err" role="alert">{err}</p>}
      <div className="foot"><button className="solid">{entry ? 'Save' : tick ? 'Mark as done' : quick ? 'Log it' : 'Save'}</button><button type="button" className="text" onClick={onClose}>Cancel</button>
        {entry && <button type="button" className="text last" onClick={() => onDelete(entry)}>{tick ? 'Not done after all' : 'Delete'}</button>}</div>
    </form>
  </Sheet>
}
