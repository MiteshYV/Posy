import { useEffect } from 'react'
import './motion.css'

// Moves with the breeze around a fixed point, `a` degrees at most. `i` sets it apart from its neighbours.
export const Sway = ({ x, y, a = 1.4, i = 0, children }) =>
  <g className="sway" style={{ transformOrigin: `${x}px ${y}px`, '--a': `${a}deg`, '--i': i % 6 }}>{children}</g>

// Plants that scroll out of view stop moving.
let watch
export function useRest(ref, live) {
  useEffect(() => {
    if (!live) return
    watch ??= new IntersectionObserver(l => l.forEach(e => e.target.classList.toggle('rest', !e.isIntersecting)), { rootMargin: '40px' })
    const el = ref.current
    watch.observe(el)
    return () => watch.unobserve(el)
  }, [live])
}

// An app left open on the desk settles down after a while, and wakes at the first touch.
export function settle(after = 90000) {
  const root = document.documentElement
  let timer
  const wake = () => { delete root.dataset.idle; clearTimeout(timer); timer = setTimeout(() => { root.dataset.idle = '' }, after) }
  for (const e of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(e, wake, { passive: true })
  wake()
}

const INK = '#3a0d2b', Place = ({ x, y, s, r = 0, children }) => <g className="grow" style={{ transform: `translate(${x}px,${y}px) rotate(${r}deg) scale(${s})` }}>{children}</g>
export const Butterfly = ({ c }) => <>
  <g className="wing"><path d="M0 0C-6-20-26-22-25-8C-24 2-10 4 0 0ZM0 0C6-20 26-22 25-8C24 2 10 4 0 0Z" fill={c.petal} /><path d="M0 0C-8 2-20 6-15 14C-10 20-2 10 0 0ZM0 0C8 2 20 6 15 14C10 20 2 10 0 0Z" fill={c.deep} /></g>
  <path d="M0-8V11M0-8L-5-15M0-8L5-15" stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none" /></>
const Bee = () => <>
  <g className="whirr"><ellipse cx="-4" cy="-10" rx="5" ry="8" transform="rotate(-24 -4 -10)" fill="#fff" /><ellipse cx="5" cy="-10" rx="5" ry="8" transform="rotate(20 5 -10)" fill="#f3e6f5" /></g>
  <ellipse rx="12" ry="8" fill="#ffc61a" /><path d="M-4-7.5Q-1 0-4 7.5M3-7.7Q6 0 3 7.7" stroke={INK} strokeWidth="3.6" fill="none" /><circle cx="11" cy="-1" r="5" fill={INK} /><path d="M13-5L17-10" stroke={INK} strokeWidth="2" strokeLinecap="round" /></>
const Ladybird = () => <><circle cx="9" cy="-4" r="4.5" fill={INK} /><path d="M-11 0A10.5 10.5 0 0 1 10 0Z" fill="#e2322f" /><path d="M0-10.4V0" stroke={INK} strokeWidth="1.6" /><circle cx="-5.5" cy="-4" r="1.9" fill={INK} /><circle cx="4.5" cy="-4.5" r="1.9" fill={INK} /></>
const Dragonfly = () => <><path d="M-22 3L8 0" stroke="#0b8f8c" strokeWidth="4.5" strokeLinecap="round" /><g className="whirr"><ellipse cx="0" cy="-10" rx="4.5" ry="12" transform="rotate(-16 0 -10)" fill="#fff" /><ellipse cx="7" cy="-9" rx="4.5" ry="12" transform="rotate(14 7 -9)" fill="#e3f4f3" /></g><circle cx="11" cy="0" r="5" fill="#0a6f78" /></>

// Who comes by once there is something to visit, and where. A butterfly joins when the goal is complete.
const GUEST = { flower: 'bee', berries: 'bee', lemon: 'bee', succulent: 'bee', cactus: 'dragonfly', bonsai: 'ladybird', monstera: 'ladybird', mushroom: 'ladybird' }
const RIM = { bonsai: 213, monstera: 179, mushroom: 199 }
export function Guests({ plant = 'flower', p, done, c }) {
  const who = GUEST[plant], here = p >= .68 ? 1 : 0
  return <>
    {who === 'ladybird' ? <Place x={74} y={RIM[plant]} s={here}><g className="stroll"><Ladybird /></g></Place>
      : <Place x={30} y={plant === 'succulent' ? 96 : 44} s={here * .92} r={here ? 0 : -50}><g className="hover">{who === 'bee' ? <Bee /> : <Dragonfly />}</g></Place>}
    <Place x={plant === 'monstera' ? 38 : 164} y={30} s={done ? 1 : 0} r={done ? 18 : -40}><g className="flutter"><Butterfly c={c} /></g></Place></>
}
