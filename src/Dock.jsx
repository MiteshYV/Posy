// The bottom navigation: a full bar on the phone, a small floating one on the Mac.
const ICONS = {
  todo: <><path d="M4 6.500l2 2 3.500-4M4 16.500l2 2 3.500-4" /><path d="M13 7h7M13 17h7" /></>,
  shelf: <><path d="M12 13V8M12 9C12 5 9 3.500 6 3.500C6 7 8.500 9 12 9ZM12 8C12 5 14.500 3.500 17.500 3.500C17.500 6.500 15 8 12 8Z" /><path d="M7.500 13h9l-1 6.500h-7ZM3 21.500h18" /></>,
  garden: <><path d="M12 21V12M12 16l3.500-3" /><path d="M12 3a5 5 0 0 1 4.800 3.700A4.300 4.300 0 0 1 16 15H8a4.300 4.300 0 0 1-.8-8.300A5 5 0 0 1 12 3Z" /><path d="M4 21.500h16" /></>,
  sync: <path d="M19.500 9A8 8 0 0 0 5 7.500M4.500 3.500V8H9M4.500 15A8 8 0 0 0 19 16.500M19.500 20.500V16H15" />
}
const Icon = ({ id }) => <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[id]}</svg>

export default function Dock({ tabs, now, onTab, onNew, onSync, alert }) {
  const tab = ([id, label, n]) => <button key={id} role="tab" aria-selected={now === id} onClick={() => onTab(id)}><span><Icon id={id} />{n > 0 && <i>{n}</i>}</span>{label}</button>
  const half = Math.ceil(tabs.length / 2)
  return <nav className="dock" aria-label="Main">
    <div role="tablist" className="ends">{(onNew ? tabs.slice(0, half) : tabs).map(tab)}</div>
    {onNew && <button className="new" onClick={onNew} aria-label="New goal"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></button>}
    {onNew && <div className="ends"><div role="tablist" className="ends">{tabs.slice(half).map(tab)}</div>{onSync && <button onClick={onSync}><span><Icon id="sync" />{alert && <i className="alert" aria-label="needs attention" />}</span>Sync</button>}</div>}
  </nav>
}
