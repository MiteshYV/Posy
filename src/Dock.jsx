import { useEffect, useState } from 'react'

const ICONS = {
  goals: <><path d="M12 13V8M12 9C12 5 9 3.500 6 3.500C6 7 8.500 9 12 9ZM12 8C12 5 14.500 3.500 17.500 3.500C17.500 6.500 15 8 12 8Z" /><path d="M7.500 13h9l-1 6.500h-7ZM3 21.500h18" /></>,
  garden: <><path d="M12 21V12M12 16l3.500-3" /><path d="M12 3a5 5 0 0 1 4.800 3.700A4.300 4.300 0 0 1 16 15H8a4.300 4.300 0 0 1-.8-8.300A5 5 0 0 1 12 3Z" /><path d="M4 21.500h16" /></>,
  sync: <path d="M19.500 9A8 8 0 0 0 5 7.500M4.500 3.500V8H9M4.500 15A8 8 0 0 0 19 16.500M19.500 20.500V16H15" />,
  plus: <path d="M12 5v14M5 12h14" />
}
export const Icon = ({ id }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">{ICONS[id]}</svg>

// The bottom bar: full width on the phone, a small floating one on the Mac.
export default function Dock({ now, onGo, todo, ready }) {
  return <nav className="dock" aria-label="Main"><div role="tablist">{[['goals', 'Goals', todo], ['garden', 'Garden', ready]].map(([id, label, n]) =>
    <button key={id} role="tab" aria-selected={now === id} onClick={() => onGo(id)}><span><Icon id={id} />{n > 0 && <i>{n}</i>}</span>{label}</button>)}</div></nav>
}

// Floats above the bar. Steps aside while scrolling down, so it never sits on the buttons in a list.
export function Fab({ onClick }) {
  const [away, setAway] = useState(false)
  useEffect(() => {
    let was = scrollY
    const f = () => { if (Math.abs(scrollY - was) < 6) return; setAway(scrollY > was && scrollY > 40); was = scrollY }
    addEventListener('scroll', f, { passive: true })
    return () => removeEventListener('scroll', f)
  }, [])
  return <button className={away ? 'fab new away' : 'fab new'} onClick={onClick} aria-label="New goal"><Icon id="plus" /></button>
}
