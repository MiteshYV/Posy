import { useEffect, useRef, useState } from 'react'
import { canTap, groupOf, GROUPS, guess, KINDS, MODES, oneTap, PER, settings, setup, TYPES } from './kinds.js'
import { suggestPlant } from './growth.js'
import { PLANTS } from './Plants.jsx'
import * as store from './store.js'
import Vase, { COLORS } from './Vase.jsx'
import { Room } from './Room.jsx'
import { isoDay, Sheet } from './ui.jsx'

const text = v => v === undefined || v === null ? '' : String(v)
const row = given => { const s = setup(given); return { ...s, target: text(s.target), start: text(s.start), min: text(s.min), ...(s.mode === 'avoid' && !s.from && { from: isoDay(Date.now()) }) } }
const blank = kind => ({ key: store.uid(), title: '', ...row({ kind }) })
const toRow = i => {
  // Saved items have a mode; ideas from the empty shelf only name a kind.
  const given = Object.fromEntries(Object.entries(i).filter(([, v]) => v !== undefined))
  if (['tick', 'all', 'rhythm', 'avoid'].includes(i.mode)) delete given.target
  if (i.mode === 'avoid' && i.cells?.length) given.from = isoDay(i.cells[0].t)
  return { ...row(given), key: i.id ?? store.uid(), title: i.title ?? '', picked: true }
}

// Picks one of the groups in use, or names a new one. Empty means "let Posy decide".
export function GroupPick({ value, auto, onChange, label = 'Group on the shelf' }) {
  const [typing, setTyping] = useState(false)
  const own = [...new Set(Object.values(store.get().goals).filter(g => !g.x && g.group).map(g => g.group))], names = [...new Set([...own, ...(value ? [value] : []), ...GROUPS])]
  if (typing) return <input autoFocus value={value} maxLength="30" placeholder="Name the group" aria-label={`New ${label[0].toLowerCase()}${label.slice(1)}`} onChange={e => onChange(e.target.value)} onBlur={() => { onChange(value.trim()); setTyping(false) }} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur() } }} />
  return <select value={value || ''} aria-label={label} onChange={e => { if (e.target.value === '+') { onChange(''); setTyping(true) } else onChange(e.target.value) }}>
    <option value="">Auto: {auto}</option>{names.map(n => <option key={n}>{n}</option>)}<option value="+">New group…</option></select>
}

function Fields({ row, up }) {
  const set = (id, p) => up({ fields: row.fields.map(f => f.id === id ? { ...f, ...p } : f) })
  const lift = i => { const a = [...row.fields]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; up({ fields: a }) }
  return <div className="fields">
    {row.fields.map((f, i) => <div className="fieldrow" key={f.id}>
      <input value={f.name} onChange={e => set(f.id, { name: e.target.value })} aria-label="Detail name" /><small>{TYPES[f.type]}</small>
      <button type="button" className="text x" disabled={!i} onClick={() => lift(i)} aria-label={`Move ${f.name} up`}>↑</button>
      <button type="button" className="text x" onClick={() => up({ fields: row.fields.filter(o => o !== f) })} aria-label={`Remove ${f.name}`}>×</button>
      {f.type === 'choice' && <input className="opts" defaultValue={(f.options ?? []).join(', ')} onChange={e => set(f.id, { options: [...new Set(e.target.value.split(',').map(s => s.trim()).filter(Boolean))] })} placeholder="Options, separated by commas" aria-label={`Options for ${f.name}`} />}
    </div>)}
    <select value="" onChange={e => { const type = e.target.value; up({ fields: [...row.fields, { id: store.uid(), type, name: TYPES[type], ...(type === 'choice' && { options: [] }) }] }) }} aria-label="Add a detail">
      <option value="" disabled>Add a detail…</option>{Object.entries(TYPES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
  </div>
}

// How one item is tracked: what it is, how it's measured, and what each entry records.
function Track({ row: r, up, name = '', ends }) {
  const num = (k, label, more) => <label className="field">{label}<input type="number" step="any" inputMode="decimal" value={r[k]} onChange={e => up({ [k]: e.target.value, picked: true })} aria-label={label + name} {...more} /></label>
  const mode = e => { const m = e.target.value; up({ mode: m, picked: true, ...(m === 'avoid' && !r.from && { from: isoDay(Date.now()) }), ...(m === 'streak' && !(r.target > 1) && { target: '30' }) }) }
  const tap = canTap(r) && <label className="switch tapset"><input type="checkbox" checked={oneTap(r)} onChange={e => up({ tap: e.target.checked })} /><span>Complete with one tap<small>Off: you confirm each time before it counts.</small></span></label>
  const unit = <label className="field">Unit<input value={r.unit} onChange={e => up({ unit: e.target.value })} placeholder="books, km, ₹" aria-label={`Unit${name}`} /></label>
  return <>
    <label className="field">What is it?<select value={r.kind} onChange={e => up({ ...row({ kind: e.target.value }), picked: true })} aria-label={`What is it${name}`}>
      {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}</select></label>
    {r.mode === 'tick' && tap}
    {r.mode !== 'tick' && <>
      <label className="field">How progress is measured<select value={r.mode} onChange={mode} aria-label={`How progress is measured${name}`}>{Object.entries(MODES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
      {r.mode === 'rhythm' && <div className="target">{num('times', 'How many times', { min: 1, step: 1 })}
        <label className="field">In each<select value={r.per} onChange={e => up({ per: e.target.value, picked: true })} aria-label={`In each${name}`}>{Object.keys(PER).map(k => <option key={k} value={k}>{PER[k]}</option>)}</select></label></div>}
      {r.mode === 'rhythm' && r.fields.some(f => f.id === 'amount') && num('min', `At least (${r.fields.find(f => f.id === 'amount').name.toLowerCase()})`)}
      {r.mode === 'streak' && num('target', 'Days in a row')}
      {r.mode === 'avoid' && <><small>This runs by itself: each day that passes adds to your percentage. Add the days you missed, and the goal carries on.</small>
        <div className="target"><label className="field">Starts on<input type="date" value={r.from ?? ''} onChange={e => up({ from: e.target.value, picked: true })} aria-label={`Starts on${name}`} /></label>{ends}</div></>}
      {['count', 'sum', 'latest', 'best'].includes(r.mode) && <div className="target">
        {r.mode === 'latest' && num('start', 'Starting at')}{num('target', r.unit === 'min' ? 'Target (minutes)' : 'Target')}{unit}</div>}
      {r.mode === 'best' && <><label className="switch"><input type="checkbox" checked={!!r.lower} onChange={e => up({ lower: e.target.checked })} />Lower is better</label>{num('start', r.unit === 'min' ? 'Best so far, in minutes (optional)' : 'Best so far (optional)')}</>}
      {tap}
      <details><summary>Customise what each entry records</summary>
        <Fields row={r} up={up} />
        {(r.mode === 'rhythm' || r.mode === 'avoid') && <>{num('enough', r.mode === 'avoid' ? 'Counts as achieved at the end if you kept (% of days)' : 'Fully grown at (% of the year)', { min: 1, max: 100 })}<small>Below 100 leaves room for sick days and bad weeks.</small></>}
        <label className="field">One entry is called a<input value={r.noun ?? ''} onChange={e => up({ noun: e.target.value })} /></label>
        {(r.mode === 'count' || r.mode === 'all') && <fieldset><legend>Status names</legend><div className="target">{[0, 1, 2].map(i =>
          <input key={i} value={r.words[i]} onChange={e => up({ words: r.words.map((w, j) => j === i ? e.target.value : w) })} aria-label={`Status ${i + 1}`} />)}</div></fieldset>}
      </details></>}
  </>
}

export default function Form({ goal, year, seed, onClose, onSaved, onPaste }) {
  const [f, set] = useState(() => ({ title: goal?.title ?? '', bunch: goal?.bunch ?? false, plant: goal?.plant ?? (goal?.id ? 'flower' : ''), color: goal?.color ?? Math.floor(Math.random() * COLORS.length), group: goal?.group ?? '', due: goal?.due ?? '', note: goal?.note ?? '' }))
  const [rows, setRows] = useState(() => goal?.items?.length ? goal.items.map(toRow) : [blank('tick')])
  const [err, setErr] = useState(''), last = useRef(), grew = useRef(false)
  useEffect(() => { if (grew.current) { last.current?.focus(); grew.current = false } }, [rows.length])
  const up = p => set(o => ({ ...o, ...p }))
  // Until the person picks a kind, the name suggests one: "Read 24 books".
  const suggest = (r, name) => { if (r.picked) return r; return { ...r, ...row(guess(name) ?? { kind: 'tick' }) } }
  const edit = (k, p) => setRows(rs => rs.map(r => r.key === k ? { ...r, ...p } : r))
  const more = () => { grew.current = true; setRows([...rows, blank('tick')]) }
  const rename = title => { up({ title }); if (!f.bunch) setRows(rs => rs.map((r, i) => i ? r : suggest(r, title))) }
  const bunch = on => {
    if (on && rows.length === 1) setRows([{ ...rows[0], title: rows[0].title || (rows[0].id || rows[0].kind !== 'tick' ? f.title : '') }, blank('tick')])
    up({ bunch: on })
  }
  const save = e => {
    e.preventDefault()
    const used = f.bunch ? rows.filter(r => r.title.trim()) : rows.slice(0, 1)
    if (!f.title.trim()) return setErr('Give the goal a name.')
    if (!used.length) return setErr('Add at least one item to the bunch.')
    if (f.bunch && rows.some(r => !r.title.trim() && r.picked)) return setErr('One item has no name yet.')
    for (const r of used) {
      const who = f.bunch ? `“${r.title.trim()}”: ` : '', t = Number(r.target)
      if (r.mode === 'streak' && !(t > 1)) return setErr(`${who}enter at least 2 days.`)
      if (r.mode === 'rhythm' && !(Number(r.times) >= 1)) return setErr(`${who}enter how many times.`)
      if (r.mode === 'best' && (r.target === '' || !Number.isFinite(t))) return setErr(`${who}enter a target.`)
      if ((r.mode === 'count' || r.mode === 'sum') && !(t > 0)) return setErr(`${who}the target needs to be more than 0.`)
      if (r.mode === 'latest' && (r.start === '' || r.target === '' || Number(r.start) === t)) return setErr(`${who}enter where you’re starting and a different target.`)
      if (r.fields.some(d => !d.name.trim())) return setErr(`${who}one of the details has no name.`)
    }
    if (used.some(r => r.mode === 'avoid' && r.from && r.from > (f.due || `${goal?.year ?? year}-12-31`))) return setErr('The start date is after the end date.')
    const id = goal?.id ?? store.uid(), kept = new Set(used.map(r => r.id)), old = store.get().items
    store.put({
      goals: [{ ...store.get().goals[goal?.id], id, ...f, plant, title: f.title.trim(), note: f.note.trim(), group: f.group.trim(), year: goal?.year ?? year, made: goal?.made ?? Date.now() }],
      items: [
        ...used.map((r, pos) => ({ id: r.id ?? store.uid(), goal: id, pos, title: f.bunch ? r.title.trim() : '', ...settings(r) })),
        ...(goal?.id ? goal.items.filter(i => !kept.has(i.id)).map(i => ({ ...old[i.id], x: true })) : [])
      ]
    })
    onSaved(id)
  }
  const finish = label => <label className="field">{label}<input type="date" value={f.due || (label === 'Ends on' ? `${goal?.year ?? year}-12-31` : '')} onChange={e => up({ due: e.target.value })} /></label>
  const used = f.bunch ? rows.filter(r => r.title.trim()) : rows.slice(0, 1), plant = f.plant || suggestPlant(used)
  const preview = (f.bunch ? rows : rows.slice(0, 1)).map(r => ({ id: r.key, p: .8 }))
  return <Sheet title={goal?.id ? 'Edit goal' : 'New goal'} onClose={onClose} wide sticky>
    <div className="stage"><Room rows={1} count={1} seed={0} /><Vase live plant={plant} color={f.color} items={preview} seed={seed} label="Preview" />
      <button className="round" onClick={onClose} aria-label="Close">×</button></div>
    <form className="body" onSubmit={save} noValidate>
      <h2>{goal?.id ? 'Edit goal' : `New goal for ${year}`}</h2>
      {!goal && <button type="button" className="text paste" onClick={onPaste}>Have a list already? Paste it instead</button>}
      <label className="field">Name<input autoFocus={!goal?.id} value={f.title} onChange={e => rename(e.target.value)} placeholder="Read 24 books" /></label>
      <div className="seg" role="radiogroup" aria-label="Kind of goal">
        <label><input type="radio" name="kind" checked={!f.bunch} onChange={() => bunch(false)} />One goal</label>
        <label><input type="radio" name="kind" checked={f.bunch} onChange={() => bunch(true)} />Several goals together</label>
      </div>
      {!f.bunch ? <Track row={rows[0]} up={p => edit(rows[0].key, p)} ends={finish('Ends on')} />
        : <fieldset><legend>Goals in this bunch</legend>
          {rows.map((r, i) => <div className="card" key={r.key}><div className="cardtop">
            <input ref={i === rows.length - 1 ? last : null} value={r.title} onChange={e => edit(r.key, { title: e.target.value, ...(!r.picked && suggest(r, e.target.value)), ...{ title: e.target.value } })} placeholder={`Goal ${i + 1}`} aria-label={`Item ${i + 1} name`}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (r.title.trim()) more() } }} />
            <button type="button" className="text x" onClick={() => setRows(rows.length > 1 ? rows.filter(o => o !== r) : [blank('tick')])} aria-label={`Remove item ${i + 1}`}>×</button></div>
            <Track row={r} up={p => edit(r.key, p)} name={` for item ${i + 1}`} /></div>)}
          <button type="button" className="line" onClick={more}>Add another</button></fieldset>}
      <label className="field">Group on the shelf<GroupPick value={f.group} auto={groupOf({ items: f.bunch ? rows.filter(r => r.title.trim()) : rows.slice(0, 1) })} onChange={group => up({ group })} /></label>
      <fieldset><legend>Plant</legend><div className="plants">{Object.entries(PLANTS).map(([k, n]) =>
        <label key={k}><input type="radio" name="plant" checked={plant === k} onChange={() => up({ plant: k })} /><Vase plant={k} color={f.color} items={[{ id: 0, p: 1 }]} seed={2} label="" /><span>{n}</span></label>)}</div></fieldset>
      <fieldset><legend>Colour</legend><div className="swatches">{COLORS.map((c, i) =>
        <label key={c.name} title={c.name}><input type="radio" name="color" checked={f.color === i} onChange={() => up({ color: i })} aria-label={c.name} /><i style={{ background: c.petal, '--eye': c.eye }} /></label>)}</div></fieldset>
      {!(rows[0].mode === 'avoid' && !f.bunch) && finish('Finish by (optional)')}
      <label className="field">Why it matters (optional)<textarea rows="2" value={f.note} onChange={e => up({ note: e.target.value })} /></label>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="foot"><button className="solid">{goal?.id ? 'Save changes' : 'Add goal'}</button><button type="button" className="text" onClick={onClose}>Cancel</button></div>
    </form>
  </Sheet>
}
