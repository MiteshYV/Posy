import { useState } from 'react'
import { describe, readList, settings } from './kinds.js'
import { suggestPlant } from './growth.js'
import * as store from './store.js'
import { COLORS } from './Vase.jsx'
import { Sheet } from './ui.jsx'

export default function Paste({ year, onClose, onAdded }) {
  const [text, setText] = useState('')
  const goals = readList(text), n = goals.length
  const add = () => {
    const now = Date.now(), patch = { goals: [], items: [], logs: [] }
    goals.forEach((g, k) => {
      const goal = store.uid()
      patch.goals.push({ id: goal, title: g.title, bunch: g.bunch, color: k % COLORS.length, plant: suggestPlant(g.items), due: '', note: '', year, made: now + k })
      g.items.forEach((i, pos) => {
        const item = store.uid()
        patch.items.push({ id: item, goal, pos, title: g.bunch ? i.title : '', ...settings(i) })
        // Entries sort newest first, so the first step gets the latest time.
        i.steps.forEach((title, s) => patch.logs.push({ id: store.uid(), item, n: 1, at: now - s, title, status: 0, f: {} }))
      })
    })
    store.put(patch)
    onAdded(n, Object.fromEntries(Object.entries(patch).map(([k, l]) => [k, l.map(r => ({ ...r, x: true }))])))
  }
  return <Sheet title="Paste a list" onClose={onClose} wide sticky><div className="body entry">
    <button className="round" onClick={onClose} aria-label="Close">×</button>
    <h2>Paste your list</h2>
    <p>One goal per line. To club goals together, put a heading like “Fitness:” above them and leave a blank line after. Start a line with &gt; to add a step to the goal above it.</p>
    <textarea autoFocus rows="9" value={text} onChange={e => setText(e.target.value)} aria-label="Your list" placeholder={'Fitness:\nCycle twice a week\n1 triathlon\n> Pick a race\n\nRead 24 books'} />
    {n > 0 && <><h3>How Posy reads it</h3><ul className="read">{goals.map((g, k) => <li key={k}>{g.bunch && <b className="group">{g.title}</b>}
      {g.items.map((i, j) => <div key={j}><b>{i.title}</b><small>{describe(i)}{i.steps.length > 0 && ` · ${i.steps.length} ${i.steps.length === 1 ? 'step' : 'steps'}`}</small></div>)}</li>)}</ul>
      <small>You can change any of these later with Edit goal.</small></>}
    <div className="foot"><button className="solid" disabled={!n} onClick={add}>{n ? `Add ${n} ${n === 1 ? 'goal' : 'goals'}` : 'Add goals'}</button><button className="text" onClick={onClose}>Cancel</button></div>
  </div></Sheet>
}
