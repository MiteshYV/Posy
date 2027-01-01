import { useEffect, useRef } from 'react'
import { COLORS } from './Vase.jsx'

export const day = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', ...(new Date(t).getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) })
export const isoDay = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
export const fromIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12).getTime() }

// `sticky` sheets hold typing, so a stray click outside doesn't close them.
export function Sheet({ title, onClose, children, wide, sticky, over }) {
  const ref = useRef()
  useEffect(() => { ref.current.showModal() }, [])
  return <dialog ref={ref} className={wide ? 'wide' : ''} aria-label={title}
    onCancel={e => { if (e.target !== ref.current) return; e.preventDefault(); onClose() }} onMouseDown={e => { if (!sticky && e.target === ref.current) onClose() }}>
    <div className="sheet">{children}</div>{over}
  </dialog>
}

export function Petals({ color }) {
  const c = COLORS[color]
  return <div className="petals" aria-hidden="true">{[...Array(22).keys()].map(i =>
    <i key={i} style={{ left: `${(i * 37) % 100}%`, background: [c.petal, c.deep, c.eye][i % 3], animationDelay: `${(i * 53) % 600}ms`, '--dx': `${(i % 2 ? 1 : -1) * (20 + i * 7 % 60)}px` }} />)}</div>
}

const STAR = 'M12 2.2l3 6.3 6.9.9-5 4.8 1.2 6.9L12 17.7l-6.1 3.4 1.2-6.9-5-4.8 6.9-.9z'
export const Star = ({ on }) => <svg className={on ? 'star on' : 'star'} viewBox="0 0 24 24" aria-hidden="true"><path d={STAR} /></svg>
export const Stars = ({ n }) => <span className="stars" role="img" aria-label={`${n} of 5 stars`}>{[1, 2, 3, 4, 5].map(i => <Star key={i} on={i <= n} />)}</span>
