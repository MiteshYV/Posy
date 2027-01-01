import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Sway, useRest } from './Motion.jsx'

// ---- the sky outside follows the clock; at night, and in dark mode, it stays dim
export const SKY = {
  dawn: { top: '#ffb8a8', low: '#ffe6c4', orb: '#fff3d6', far: '#e79aa6', near: '#c97390', cloud: '#fff1ea', light: .2 },
  day: { top: '#9fd8f2', low: '#e4f6f5', orb: '#fff3b8', far: '#9fd3b0', near: '#6fb98a', cloud: '#ffffff', light: .3 },
  dusk: { top: '#6a4a9c', low: '#ff9f87', orb: '#ffd48a', far: '#8a4a86', near: '#5d2f6b', cloud: '#f7a9b0', light: .14 },
  night: { top: '#141a47', low: '#3d3a7c', orb: '#fdf3d0', far: '#272659', near: '#1b1a45', cloud: '#4a478c', light: .05 }
}
const hourOf = () => { const h = new Date().getHours(); return h < 5 || h >= 20 ? 'night' : h < 8 ? 'dawn' : h < 17 ? 'day' : 'dusk' }
export function useSky() {
  const dark = matchMedia('(prefers-color-scheme: dark)'), read = () => dark.matches && ['day', 'dawn'].includes(hourOf()) ? 'dusk' : hourOf()
  const [sky, set] = useState(read)
  useEffect(() => { const f = () => set(read()), t = setInterval(f, 6e4); dark.addEventListener('change', f); return () => { clearInterval(t); dark.removeEventListener('change', f) } }, [])
  return sky
}

const ARCH = 'M0 214V96A96 96 0 0 1 192 96V214Z'
export function Window({ x, y, s = 1, sky = 'day' }) {
  const id = useId(), c = SKY[sky], night = sky === 'night'
  return <g transform={`translate(${x - 96 * s} ${y}) scale(${s})`}>
    <defs><clipPath id={id}><path d={ARCH} /></clipPath><linearGradient id={id + 'g'} x2="0" y2="1"><stop stopColor={c.top} /><stop offset="1" stopColor={c.low} /></linearGradient></defs>
    <path d={ARCH} transform="translate(9 10)" fill="var(--wall-shade)" stroke="var(--wall-shade)" strokeWidth="20" />
    <path d={ARCH} fill="var(--frame)" stroke="var(--frame)" strokeWidth="20" strokeLinejoin="round" />
    <g clipPath={`url(#${id})`}>
      <rect width="192" height="214" fill={`url(#${id}g)`} />
      {night && [[30, 70], [62, 34], [88, 78], [150, 92], [170, 60], [46, 112], [118, 40]].map(([a, b], i) => <circle key={i} className="twinkle" style={{ '--i': i }} cx={a} cy={b} r={i % 2 ? 1.6 : 2.3} fill="#fff" />)}
      <circle cx="140" cy={sky === 'day' ? 58 : 84} r="21" fill={c.orb} />{night && <circle cx="131" cy="78" r="18" fill={c.top} />}
      <g className="cloud" fill={c.cloud}><path d="M10 78c-12 0-14-15-2-17 2-13 22-13 25-2 12-3 18 9 9 15-3 4-25 4-32 4Z" /></g>
      <g className="cloud slow" fill={c.cloud} opacity=".8"><path d="M6 118c-9 0-10-11-1-13 2-9 17-9 19-1 9-2 13 7 7 11-3 3-19 3-25 3Z" /></g>
      <path d="M-4 172C30 138 62 142 92 162C124 134 160 138 200 160V220H-4Z" fill={c.far} /><path d="M-4 192C40 170 78 186 110 184C146 176 170 180 200 190V220H-4Z" fill={c.near} />
      <path d="M0 214V96A96 96 0 0 1 96 0V-6H-6V214Z" transform="translate(-6 0)" fill="none" stroke="#2b0c22" strokeOpacity=".16" strokeWidth="14" />
    </g>
    <path d="M96 0V214M0 112H192" stroke="var(--frame)" strokeWidth="7" /><path d="M99.500 4V110M99.500 116V214M4 115.500H92M100 115.500H190" stroke="#2b0c22" strokeOpacity=".12" strokeWidth="2" />
    <rect x="-20" y="220" width="236" height="14" rx="4" fill="var(--frame)" /><rect x="-20" y="229" width="236" height="5" rx="2.500" fill="#2b0c22" opacity=".14" /><rect x="-12" y="234" width="234" height="9" fill="var(--wall-shade)" />
  </g>
}
const Beam = ({ x, h, s, sky }) => SKY[sky].light > .1 && <g className="beam" style={{ '--o': SKY[sky].light }} fill="var(--sunlight)">
  <path d={`M${x - 84 * s} ${h * .16}L${x + 4 * s} ${h * .1}L${x + 150 * s} ${h}H${x + 30 * s}Z`} /><path d={`M${x + 14 * s} ${h * .1}L${x + 92 * s} ${h * .2}L${x + 262 * s} ${h}H${x + 166 * s}Z`} />
  {[0, 1, 2, 3, 4, 5].map(i => <circle key={i} className="mote" style={{ '--i': i }} cx={x + 30 * s + i * 26 * s} cy={h * (.86 - i % 3 * .14)} r={1.6 + i % 2} />)}</g>

function Print({ x, y, kind }) {
  const g = '#3f9a4f', d = '#256b36'
  return <g transform={`translate(${x - 38} ${y})`}><path d="M38-14L24 2M38-14L52 2" stroke="var(--wall-shade)" strokeWidth="2" /><rect x="6" y="7" width="76" height="98" rx="3" fill="var(--wall-shade)" /><rect width="76" height="98" rx="3" fill={kind % 2 ? '#7a4632' : '#ffc933'} /><rect x="7" y="7" width="62" height="84" fill="#fff7ee" />
    {kind % 3 === 0 && <><path d="M38 82V34" stroke={d} strokeWidth="2.500" />{[36, 48, 60, 72].map((v, i) => <path key={v} d={`M38 ${v + 6}C${i % 2 ? 46 : 30} ${v - 6} ${i % 2 ? 58 : 18} ${v - 7} ${i % 2 ? 60 : 16} ${v - 3}C${i % 2 ? 56 : 20} ${v + 6} ${i % 2 ? 48 : 28} ${v + 9} 38 ${v + 6}Z`} fill={i % 2 ? g : d} />)}<path d="M38 36C31 28 33 18 38 14C43 18 45 28 38 36Z" fill={g} /></>}
    {kind % 3 === 1 && <><path d="M38 84V52" stroke={d} strokeWidth="2.500" />{[0, 60, 120, 180, 240, 300].map(a => <ellipse key={a} cx="38" cy="29" rx="6.500" ry="11" fill={a % 120 ? '#f2442e' : '#bd1f1c'} transform={`rotate(${a} 38 42)`} />)}<circle cx="38" cy="42" r="6" fill="#ffc61a" /></>}
    {kind % 3 === 2 && <><path d="M38 84C36 66 42 54 36 38" stroke={d} strokeWidth="2.500" fill="none" />{[[28, 62], [48, 58], [30, 44], [44, 36], [34, 28]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r="6.500" fill={i % 2 ? '#4467f5' : '#2438b5'} />)}</>}</g>
}
function Lights({ w, y }) {
  const n = Math.max(1, Math.round(w / 260)), span = w / n, dot = ['#ffc61a', '#ff8a1f', '#fff1df', '#f2442e']
  return <g>{[...Array(n).keys()].map(k => <g key={k}><path d={`M${k * span} ${y}Q${(k + .5) * span} ${y + 62} ${(k + 1) * span} ${y}`} fill="none" stroke="#3a0d2b" strokeOpacity=".55" strokeWidth="2" />
    {[.1, .26, .42, .58, .74, .9].map((t, i) => { const a = (k + t) * span, b = y + 2 * (1 - t) * t * 62; return <g key={i} className="twinkle bulb" style={{ '--i': i + k * 2 }}><circle cx={a} cy={b + 9} r="13" fill={dot[(i + k) % 4]} opacity=".22" /><rect x={a - 2.500} y={b} width="5" height="5" fill="#3a0d2b" /><ellipse cx={a} cy={b + 10} rx="5" ry="6.500" fill={dot[(i + k) % 4]} /></g> })}</g>)}</g>
}
const VINE = [[0, 18], [1, 34], [0, 52], [1, 70], [0, 88], [1, 104], [0, 118]]
function Vine({ x, y = -4, flip, n = 7, i = 0 }) {
  return <Sway x={x} y={y} a={2.6} i={i}><g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}><path d={`M0 0C10 ${n * 5} -6 ${n * 10} 4 ${VINE[n - 1][1]}`} fill="none" stroke="#2f7d3f" strokeWidth="3" />
    {VINE.slice(0, n).map(([side, v], k) => <path key={k} d="M0 0C4-10 16-13 24-8C21 3 9 7 0 0Z" fill={['#256b36', '#3f9a4f', '#57b562'][k % 3]} transform={`translate(${3 - k % 2} ${v}) rotate(${side ? 148 : 34}) scale(${1.05 - k * .05})`} />)}</g></Sway>
}
function Hanger({ x, i }) {
  return <Sway x={x} y={-4} a={1.8} i={i}><path d={`M${x}-4V44M${x} 44L${x - 27} 92M${x} 44L${x + 27} 92`} stroke="var(--frame)" strokeWidth="3" fill="none" /><g transform={`translate(${x} 92)`}>
    {[-1, 1].map(k => <g key={k} transform={`scale(${k} 1)`}><path d="M6 0C20-20 40-14 40 20C40 34 34 48 36 62" stroke="#2f7d3f" strokeWidth="3" fill="none" />{[[14, -12], [30, -10], [39, 8], [39, 26], [35, 44], [36, 60]].map(([a, b], j) => <path key={j} d="M0 0C4-10 15-12 22-7C19 3 9 6 0 0Z" fill={['#256b36', '#3f9a4f', '#57b562'][j % 3]} transform={`translate(${a} ${b}) rotate(${j % 2 ? 120 : 20})`} />)}</g>)}
    <path d="M0-26C-12-18-16-6-8 2H8C16-6 12-18 0-26Z" fill="#3f9a4f" /><path d="M-29 0H29C29 22 16 34 0 34C-16 34-29 22-29 0Z" fill={i % 2 ? '#0b8f8c' : '#ffc933'} /><path d="M10 0H29C29 22 16 34 0 34C8 26 12 12 10 0Z" fill="#2b0c22" opacity=".16" /></g></Sway>
}

// ---- things that stand where no goal does yet
const Cat = () => <><ellipse cx="108" cy="259" rx="74" ry="5" fill="var(--cast)" /><g className="tail"><path d="M150 244C186 250 190 214 170 208" fill="none" stroke="#e07b1f" strokeWidth="15" strokeLinecap="round" /><path d="M172 210L170 208" stroke="#fff1df" strokeWidth="15" strokeLinecap="round" /></g>
  <g className="breath"><path d="M44 260C36 214 66 190 104 190C146 190 168 222 162 260Z" fill="#ff8a1f" /><path d="M124 194C150 202 166 226 162 260H132C146 236 142 210 124 194Z" fill="#e07b1f" /><path d="M92 192Q96 204 90 212M108 191Q113 204 108 214M123 195Q130 206 127 216" stroke="#d65a00" strokeWidth="6" strokeLinecap="round" fill="none" /></g>
  <path d="M28 236C22 214 30 196 32 186L46 196Q58 192 70 196L84 186C88 198 92 214 86 236C80 252 34 252 28 236Z" fill="#ff8a1f" /><path d="M34 193L37 205L45 199ZM82 193L79 205L71 199Z" fill="#ffb5c5" /><path d="M58 226C50 226 44 234 46 242C52 248 64 248 70 242C72 234 66 226 58 226Z" fill="#fff1df" />
  <path className="lids" d="M38 222Q44 228 50 222M66 222Q72 228 78 222" stroke="#3a0d2b" strokeWidth="3.500" strokeLinecap="round" fill="none" /><path d="M54 231H62L58 236Z" fill="#3a0d2b" /><path d="M24 230L8 226M24 237L8 239M92 230L108 226" stroke="#3a0d2b" strokeOpacity=".45" strokeWidth="2" strokeLinecap="round" /><path d="M50 254H78Q84 254 84 260H44Q44 254 50 254Z" fill="#fff1df" /></>
export const Can = ({ c = '#0b8f8c' }) => <><path d="M74 196H132L138 260H68Z" fill={c} /><path d="M116 196H132L138 260H112Z" fill="#2b0c22" opacity=".16" /><path d="M134 242L172 196" stroke={c} strokeWidth="11" strokeLinecap="round" /><path d="M160 196L180 180L188 200L176 210Z" fill={c} /><path d="M78 204C34 196 34 250 72 246" fill="none" stroke={c} strokeWidth="9" /><path d="M78 196C82 168 122 168 128 196" fill="none" stroke={c} strokeWidth="8" /><path d="M84 208L80 240" stroke="#fff" strokeOpacity=".4" strokeWidth="5" strokeLinecap="round" /></>
const Books = () => <><ellipse cx="108" cy="259" rx="74" ry="5" fill="var(--cast)" />{[['#2f4bd6', 48, 240, 104], ['#ffc933', 54, 220, 92], ['#e2322f', 46, 200, 100]].map(([c, x, y, w]) => <g key={c}><rect x={x} y={y} width={w} height="20" rx="3" fill={c} /><rect x={x + w - 8} y={y + 3} width="8" height="14" fill="#fff7ee" /><rect x={x + 12} y={y} width="6" height="20" fill="#fff" opacity=".5" /><rect x={x} y={y + 15} width={w} height="5" fill="#2b0c22" opacity=".13" /></g>)}
  <path d="M74 166H112V188Q112 200 100 200H86Q74 200 74 188Z" fill="#fff1df" /><path d="M112 172C128 170 128 190 111 190" fill="none" stroke="#fff1df" strokeWidth="6" /><path d="M100 166H112V188Q112 200 100 200C104 190 104 176 100 166Z" fill="#2b0c22" opacity=".1" />{[84, 96].map((x, i) => <path key={x} className="steam" style={{ '--i': i * 2 }} d={`M${x} 160C${x - 7} 150 ${x + 7} 144 ${x} 132`} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />)}</>
const Lantern = () => <><ellipse cx="108" cy="259" rx="60" ry="5" fill="var(--cast)" /><circle className="glow" cx="100" cy="212" r="62" fill="#ffd36b" opacity=".3" /><path d="M78 168C78 138 122 138 122 168" fill="none" stroke="#3a0d2b" strokeWidth="5" /><path d="M72 178L84 164H116L128 178Z" fill="#3a0d2b" /><rect x="76" y="178" width="48" height="70" fill="#fff0c2" /><g className="flame"><path d="M100 232C88 226 92 210 100 198C108 210 112 226 100 232Z" fill="#ff8a1f" /><path d="M100 231C94 227 96 218 100 211C104 218 106 227 100 231Z" fill="#ffe27a" /></g><rect x="93" y="231" width="14" height="17" fill="#fff" /><path d="M76 178V248M124 178V248M100 178V192" stroke="#3a0d2b" strokeWidth="5" /><rect x="68" y="246" width="64" height="14" rx="3" fill="#3a0d2b" /></>
const PROPS = [Cat, Can, Books, Lantern]

// The wall, shelves and light behind one group of plants. Measures its grid, so it always lines up.
export function Room({ at = 0, count, seed = 0, rows: fixed, sky: given }) {
  const ref = useRef(), [m, set] = useState(null), now = useSky(), sky = given ?? now
  useRest(ref, true)
  useLayoutEffect(() => {
    const grid = ref.current.parentElement, read = () => { const s = getComputedStyle(grid), w = grid.clientWidth; if (!w) return // hidden behind the other tab
      if (fixed) return set({ w, h: grid.clientHeight, p: 20, pad: 0, cols: 1 })
      set({ w, h: parseFloat(s.getPropertyValue('--h')), p: parseFloat(s.getPropertyValue('--p')), pad: parseFloat(s.paddingLeft), cols: s.gridTemplateColumns.split(' ').length }) }
    const o = new ResizeObserver(read)
    o.observe(grid); read()
    return () => o.disconnect()
  }, [])
  if (!m) return <svg ref={ref} className="room live" aria-hidden="true" />
  const { w, h, p, cols, pad } = m, rows = fixed ?? Math.max(1, Math.ceil(count / cols)), cell = (w - 2 * pad) / cols, top = h - p, s = Math.min(fixed ? 1.05 : 1, (top - 44) / 236), id = `w${at}-${seed}`
  const seams = [...Array(Math.max(1, cols - 1)).keys()].map(k => cols === 1 ? w / 2 : pad + cell * (k + 1))
  const spare = rows * cols - count
  return <svg ref={ref} className="room live" width={w} height={rows * h + 26} aria-hidden="true">
    <defs><pattern id={id} width="74" height="86" patternUnits="userSpaceOnUse"><g fill="none" stroke="var(--sprig)" strokeWidth="2.500" strokeLinecap="round">{[[18, 30], [55, 73]].map(([a, b]) => <path key={a} d={`M${a} ${b}V${b - 20}M${a} ${b - 5}Q${a - 9} ${b - 7} ${a - 9} ${b - 15}M${a} ${b - 5}Q${a + 9} ${b - 7} ${a + 9} ${b - 15}M${a} ${b - 13}Q${a - 6} ${b - 15} ${a - 5} ${b - 21}M${a} ${b - 13}Q${a + 6} ${b - 15} ${a + 5} ${b - 21}`} />)}</g></pattern>
      <linearGradient id={id + 's'} x2="0" y2="1"><stop stopColor="var(--under)" stopOpacity=".34" /><stop offset="1" stopColor="var(--under)" stopOpacity="0" /></linearGradient>
      <linearGradient id={id + 'f'} x2="0" y2="1"><stop stopColor="var(--shelf-hi)" /><stop offset="1" stopColor="var(--shelf)" /></linearGradient></defs>
    {[...Array(rows).keys()].map(r => { const look = (seed + r) % 3, n = seed * 2 + r
      return <g key={r} transform={`translate(0 ${r * h})`}>
        <rect width={w} height={top} fill="var(--wall2)" /><rect width={w} height={top} fill={`url(#${id})`} />
        {look === 0 && seams.map((x, k) => k % 2 === 0 ? <g key={k}><Window x={x} y={24} s={s} sky={sky} /><Beam x={x} h={top} s={s} sky={sky} /></g> : <Print key={k} x={x} y={46} kind={n + k} />)}
        {look === 1 && <>{seams.map((x, k) => <g key={k}><Print x={x - (w > 600 ? 0 : 0)} y={74} kind={n + k} /></g>)}<Lights w={w} y={2} /></>}
        {look === 2 && seams.map((x, k) => k % 2 === 0 ? <Hanger key={k} x={x} i={n + k} /> : <g key={k}><Window x={x} y={24} s={s} sky={sky} /><Beam x={x} h={top} s={s} sky={sky} /></g>)}
        {look !== 1 && <><Vine x={6} n={5 + n % 3} i={n} /><Vine x={w - 8} flip n={4 + (n + 1) % 3} i={n + 2} /></>}
        {(r > 0 || fixed === undefined) && <rect width={w} height="30" fill={`url(#${id}s)`} opacity={r ? 1 : .35} />}
        <path d={`M0 ${top - 15}H${w}V${top + 1}H0Z`} fill="var(--board)" /><path d={`M0 ${top - 15}H${w}`} stroke="var(--under)" strokeOpacity=".35" strokeWidth="2" />
        <rect y={top} width={w} height={p - (fixed ? 4 : 12)} fill={`url(#${id}f)`} /><rect y={top} width={w} height="4" fill="var(--lip)" />
        {!fixed && [.3, .56, .8].map((v, i) => <path key={v} d={`M0 ${top + p * v}${[...Array(Math.ceil(w / 180)).keys()].map(k => `q45 ${k % 2 ? 5 : -4} 90 0t90 0`).join('')}`} fill="none" stroke="var(--under)" strokeOpacity={.16 - i * .03} strokeWidth="2" />)}
        <rect y={h - (fixed ? 6 : 12)} width={w} height="12" fill="var(--under)" />
        {r === rows - 1 && !fixed && [...Array(Math.min(3, spare)).keys()].map(k => { const Thing = PROPS[(seed + k) % 4], size = Math.min(1, (top - 60) / 200) * .8; return <g key={k} transform={`translate(${pad + cell * (cols - spare + k + .5) - 100 * size} ${top - 2 - 260 * size}) scale(${size})`}><Thing /></g> })}
      </g> })}
    <rect y={rows * h} width={w} height="26" fill={`url(#${id}s)`} />
  </svg>
}

// Pours over the plant each time something is logged.
export const Watering = () => <svg className="pour" viewBox="0 0 320 300" aria-hidden="true"><g className="tip"><g transform="translate(-34 -128) scale(.78)"><Can c="#2f4bd6" /></g></g>{[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => <path key={i} className="drop" style={{ '--i': i }} d={`M${136 + i % 3 * 13} 62c5 8 7 11 7 15a7 7 0 0 1-14 0c0-4 2-7 7-15Z`} fill="#5cb8ea" />)}</svg>
