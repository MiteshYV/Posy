import { useId, useRef } from 'react'
import { Guests, Sway, useRest } from './Motion.jsx'
import { PLANTS, Plant } from './Plants.jsx'
import { part } from './growth.js'

// [petal, darker petal, centre, vase]
export const COLORS = [
  { name: 'Poppy', petal: '#f2442e', deep: '#bd1f1c', eye: '#3a0d2b', vase: '#2f4bd6' },
  { name: 'Buttercup', petal: '#ffc61a', deep: '#e89400', eye: '#a8480a', vase: '#0b8f8c', mark: '#e89400' },
  { name: 'Cornflower', petal: '#4467f5', deep: '#2438b5', eye: '#ffd84a', vase: '#ffc933' },
  { name: 'Daisy', petal: '#ffffff', deep: '#eadcf3', eye: '#ffb81c', vase: '#e2322f', mark: '#e2322f' },
  { name: 'Iris', petal: '#8f50e6', deep: '#5c26ab', eye: '#ffd84a', vase: '#fff1df' },
  { name: 'Marigold', petal: '#ff8a1f', deep: '#d65a00', eye: '#6d2207', vase: '#6b2470' }
]
// For bars and calendars, where white or pale yellow would vanish.
export const markOf = color => COLORS[color].mark ?? COLORS[color].petal
const MATE = [3, 0, 3, 1, 5, 1]

const PETALS = [
  { n: 5, d: 'M0 0C-.95-.35-.72-1 0-1C.72-1 .95-.35 0 0Z', eye: .27 },
  { n: 12, d: 'M0 0C-.2-.35-.24-1 0-1C.24-1 .2-.35 0 0Z', eye: .3 },
  { n: 8, d: 'M0 0C-.46-.4-.34-.72 0-1C.34-.72 .46-.4 0 0Z', eye: .24 },
  { n: 6, d: 'M0 0C-.62-.45-.56-.95-.2-.97Q0-.84.2-.97C.56-.95 .62-.45 0 0Z', eye: .22 }
]

// Two seed leaves, then a green bud, then petals that fan out from folded to a full circle.
export function Bloom({ r, p: grown, kind, c }) {
  const p = part(grown, .28, 1), bud = part(grown, .06, .24), seedling = 1 - part(grown, .12, .28)
  const { n, d, eye } = PETALS[kind % PETALS.length]
  const order = [...Array(n).keys()].sort((a, b) => a % 2 - b % 2)
  const size = r * (.5 + .5 * p), open = .1 + .9 * p
  return <>
    <g className="grow" style={{ transform: `scale(${seedling * (grown > 0 ? .7 + grown * 2 : .32)})` }}><path d="M0 2C-5-12-22-17-31-10C-26 3-10 8 0 2Z" fill="#3f9a4f" /><path d="M0 2C5-12 22-17 31-10C26 3 10 8 0 2Z" fill="#57b562" /></g>
    {order.map(i => <path key={i} d={d} fill={i % 2 ? c.petal : c.deep} className="grow"
      style={{ transform: `rotate(${((i + .5) / n * 360 - 180) * open}deg) scale(${size * bud})` }} />)}
    <g className="grow" style={{ transform: `scale(${(1 - p) * bud})` }}>
      <path d={`M${-r * .3} ${-r * .18}C${-r * .34} ${r * .3} ${r * .34} ${r * .3} ${r * .3} ${-r * .18}L${r * .1} ${-r * .05}L0 ${-r * .3}L${-r * .1} ${-r * .05}Z`} fill="#2f7d3f" />
    </g>
    {grown > 0 && [...Array(8).keys()].map(i => <circle key={i} r={r * .045} fill={c.eye} className="grow" style={{ transform: `rotate(${i * 45}deg) translateY(${-r * (eye + .1) * (p >= 1 ? 1 : .5)}px) scale(${p >= 1 ? 1 : 0})` }} />)}
    <g className="grow" style={{ transform: `scale(${p < .3 ? 0 : p})` }}>
      <circle r={r * eye} fill={c.eye} /><circle r={r * eye * .5} cx={-r * .05} cy={-r * .05} fill="#fff" opacity=".22" />
    </g>
  </>
}

const WIDE = [
  'M70 170H130C130 186 162 192 162 224C162 248 148 260 130 260H70C52 260 38 248 38 224C38 192 70 186 70 170Z',
  'M54 170H146L134 252Q133 260 125 260H75Q67 260 66 252Z',
  'M64 170H136C136 192 152 202 150 226L146 252Q145 260 137 260H63Q55 260 54 252L50 226C48 202 64 192 64 170Z'
]
const SLIM = [
  'M87 160H113V196C113 208 136 214 136 236C136 252 126 260 114 260H86C74 260 64 252 64 236C64 214 87 208 87 196Z',
  'M84 160H116L124 252Q125 260 117 260H83Q75 260 76 252Z',
  'M86 160H114C114 176 130 186 130 210C130 236 116 244 116 260H84C84 244 70 236 70 210C70 186 86 176 86 160Z'
]

function layout(n) {
  if (n === 1) return [{ x: 100, y: 48, r: 38 }]
  const rows = n <= 3 ? 1 : n <= 8 ? 2 : 3, r = n <= 3 ? 29 : n <= 5 ? 25 : n <= 8 ? 21 : n <= 14 ? 17 : 13
  return [...Array(n).keys()].map(i => {
    const u = (i + .5) / n * 2 - 1
    return { x: 100 + u * (n === 2 ? 72 : 88), y: 42 + 34 * u * u + (i % rows) * (rows === 2 ? 42 : 30) + (n === 2 ? i * 18 : 0), r }
  })
}

export default function Vase({ plant = 'flower', ...props }) {
  return PLANTS[plant] && plant !== 'flower' ? <Plant plant={plant} {...props} /> : <Flowers {...props} />
}
export const pair = color => [COLORS[color] ?? COLORS[0], COLORS[MATE[color] ?? 3]]

// Out of its pot: a mound of soil, with the soil line near the bottom of the picture.
export const Mound = ({ y, rx }) => <><ellipse cx="108" cy={y + 4} rx={rx + 22} ry="9" fill="#1f4a2c" opacity=".25" /><ellipse cx="100" cy={y + 2} rx={rx + 6} ry="10" fill="#5b3025" /><ellipse cx="96" cy={y} rx={rx - 2} ry="6" fill="#7a4632" /></>

function Flowers({ color, items, seed = 0, label, live, ground, guests = true }) {
  const ref = useRef()
  useRest(ref, live)
  const id = useId(), main = COLORS[color] ?? COLORS[0], mate = COLORS[MATE[color] ?? 3]
  const n = items.length, slim = n <= 1, neck = slim ? 160 : 170
  const shape = (slim ? SLIM : WIDE)[seed % 3], half = slim ? 13 : seed % 3 === 1 ? 46 : seed % 3 ? 36 : 30
  const spots = n ? layout(n) : []
  // Far flowers (higher up) are drawn first so near ones overlap them.
  const flowers = items.map((it, i) => {
    const s = spots[i], k = .1 + (it.p > 0 ? .12 : 0) + .38 * part(it.p, 0, .3) + .4 * part(it.p, .2, 1)
    return { ...s, x: 100 + (s.x - 100) * (.55 + .45 * k), y: neck + (s.y - neck) * k, p: it.p, i, id: it.id }
  }).sort((a, b) => spots[a.i].y - spots[b.i].y)
  const all = n ? items.reduce((a, i) => a + i.p, 0) / n : 0, foot = f => 100 + (f.x - 100) * .22
  return <svg ref={ref} className={live ? 'vase live' : 'vase'} viewBox={ground ? `0 ${neck - 250} 200 260` : '0 0 200 260'} role="img" aria-label={label}>
    <defs><clipPath id={id}><path d={shape} /></clipPath></defs>
    {ground ? <Mound y={neck} rx={slim ? 24 : 40} /> : <><ellipse cx="112" cy="259" rx="74" ry="5" fill="var(--cast)" />
      <ellipse cx="100" cy={neck} rx={half} ry="5" fill="#2b0c22" opacity=".55" /></>}
    {flowers.map(f => {
      const at = foot(f), mx = at + (f.x - at) * .35, my = (neck + f.y) / 2
      return <Sway key={f.id} x={at} y={neck} i={f.i} a={(slim ? 1.7 : 1.3) * (1.9 - .9 * f.p)}>
        <path className="stem" style={{ d: `path("M${at} ${neck + 4}Q${mx} ${my} ${f.x} ${f.y}")` }} fill="none" stroke="#2f7d3f" strokeWidth={slim ? 5 : 4} strokeLinecap="round" />
        {(n < 6 || f.i % 2 === 0) && <path className="grow" fill={f.i % 2 ? '#3f9a4f' : '#256b36'} d="M0 0C6-16 24-20 36-14C30 0 14 8 0 0Z"
          style={{ transform: `translate(${mx}px,${my + 14}px) scale(${(f.i % 2 ? -1 : 1) * part(f.p, .1, .9) * .95},${part(f.p, .1, .9) * .95})` }} />}
      </Sway>
    })}
    {flowers.map(f => <Sway key={f.id} x={foot(f)} y={neck} i={f.i} a={(slim ? 1.7 : 1.3) * (1.9 - .9 * f.p)}><g className="grow" style={{ transform: `translate(${f.x}px,${f.y}px)` }}>
      <Bloom r={f.r} p={f.p} kind={seed + f.i} c={f.i % 2 ? mate : main} />
    </g></Sway>)}
    {!ground && <><path d={shape} fill={main.vase} />
    <g clipPath={`url(#${id})`}>
      {seed % 4 === 1 && [0, 1, 2, 3, 4, 5].map(i => <rect key={i} x={36 + i * 24} y="150" width="9" height="120" fill={main.petal} opacity=".85" />)}
      {seed % 4 === 2 && <path d="M30 222l14-13 14 13 14-13 14 13 14-13 14 13 14-13 14 13 14-13 14 13v14H30Z" fill={main.petal} opacity=".9" />}
      {seed % 4 === 3 && [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => <circle key={i} cx={46 + i % 5 * 27 + (i > 4 ? 13 : 0)} cy={i > 4 ? 242 : 216} r="6" fill={main.petal} />)}
      <path d="M128 150C118 190 150 220 122 270H210V150Z" fill="#2b0c22" opacity=".16" />
      <path d={slim ? 'M92 168V198C92 212 76 216 74 238' : 'M76 180C72 196 56 206 54 228'} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".38" />
    </g></>}
    {guests && <Guests p={all} done={n > 0 && items.every(i => i.p >= 1)} c={mate} />}
  </svg>
}
