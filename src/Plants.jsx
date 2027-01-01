import { useId, useRef } from 'react'
import { part, share } from './growth.js'
import { Guests, Sway, useRest } from './Motion.jsx'
import { Bloom, Mound, pair } from './Vase.jsx'

export const PLANTS = { flower: 'Flowers', bonsai: 'Bonsai', berries: 'Berry bush', succulent: 'Succulents', cactus: 'Cactus', monstera: 'Monstera', lemon: 'Fruit tree', mushroom: 'Toadstools' }

const DARK = '#256b36', GREEN = '#2f7d3f', MID = '#3f9a4f', LIGHT = '#57b562', BARK = '#7a4632', SHADE = '#5b3025'
const blend = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')
const LEAF = 'M0 0C6-16 24-20 36-14C30 0 14 8 0 0Z'
// Grows from its own origin, which `x` and `y` place on the plant.
const At = ({ x, y, s = 1, sx = s, r = 0, children }) => <g className="grow" style={{ transform: `translate(${x}px,${y}px) rotate(${r}deg) scale(${sx},${s})` }}>{children}</g>
const Blossom = ({ r, c, eye }) => <>{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cy={-r * .58} rx={r * .42} ry={r * .5} fill={c} transform={`rotate(${a})`} />)}<circle r={r * .3} fill={eye} /></>

const Sprout = ({ x = 100, y, p }) => <Sway x={x} y={y} a={4.5}><At x={x} y={y} s={(p > 0 ? .55 + part(p, 0, .2) * .6 : .34) * (1 - part(p, .22, .32))}>
  <path d="M0 4C2-12-2-22 0-34" stroke={GREEN} strokeWidth="5" fill="none" strokeLinecap="round" />
  <path d="M0-32C-5-46-22-51-31-44C-26-31-10-26 0-32Z" fill={MID} /><path d="M0-32C5-46 22-51 31-44C26-31 10-26 0-32Z" fill={LIGHT} /></At></Sway>

// ---- the plants. `ps` are the parts' progress, `all` the plant's own, `y` the soil line.
const PADS = [[112, 74, 38], [52, 128, 31], [156, 118, 31], [70, 92, 27], [146, 160, 23], [44, 166, 20], [100, 112, 24], [150, 84, 22], [80, 56, 22]]
const CLOUD = 'M-1 .28C-1.16-.14-.78-.44-.54-.4C-.4-.84.36-.86.52-.42C.8-.5 1.14-.16 1 .28C.6.44-.6.44-1 .28Z'
function Bonsai({ ps, all, y, c }) {
  const g = part(all, .08, .5), size = .3 + .7 * g
  return <Sway x={100} y={y} a={0.55}><Sprout y={y} p={all} />
    <At x={100} y={y} s={g > 0 ? size : 0}><g transform={`translate(-100 ${-y})`}>
      {ps.map((p, j) => { const [x, py] = PADS[j], k = [108, 92, 106, 88, 104, 84, 100, 112, 100][j], from = [112, 160, 150, 138, 186, 192, 140, 120, 118][j]
        return <path key={j} d={`M${k} ${from}Q${(k + x) / 2} ${from - 8} ${x} ${py + 6}`} stroke={j % 2 ? BARK : SHADE} strokeWidth={j > 2 ? 6 : 9} strokeLinecap="round" fill="none" opacity={p > .12 || j < 3 ? 1 : 0} /> })}
      <path d={`M80 ${y + 2}C94 202 66 184 78 158C88 134 114 130 108 84L121 84C131 130 100 142 99 162C98 184 122 200 122 ${y + 2}Z`} fill={BARK} />
      <path d={`M108 ${y + 2}C112 204 92 184 95 160C98 142 126 128 118 84H121C131 130 100 142 99 162C98 184 122 200 122 ${y + 2}Z`} fill={SHADE} />
    </g></At>
    {ps.map((p, j) => { const [x, py, r] = PADS[j], k = part(p, .15, .75)
      return <At key={j} x={100 + (x - 100) * size} y={y + (py - y) * size} s={r * k}>
        <path d={CLOUD} fill={DARK} /><path d="M-.92 .1C-.98-.16-.74-.36-.5-.33C-.36-.74.3-.76.46-.36C.7-.42.96-.16.9.06C.5.2-.5.22-.92.1Z" fill={MID} /><path d="M-.46-.28C-.3-.6.1-.66.26-.44C.06-.44-.2-.38-.46-.28Z" fill={LIGHT} />
        {[[-.62, 0], [-.2, -.42], [.3, -.3], [.68, .02], [.02, .1]].map(([a, b], i) => <At key={i} x={a} y={b} s={part(p, .7 + i * .05, .8 + i * .05)}><Blossom r={7.5 / r} c={c.petal} eye={c.eye} /></At>)}
      </At> })}</Sway>
}

function Berries({ ps, all, y, c }) {
  const n = ps.length
  return <><Sprout y={y} p={all} />
    {[...ps.keys()].sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2)).map(j => { const p = ps[j], u = n > 1 ? j / (n - 1) * 2 - 1 : 0, x = u * 56, h = -128 + 62 * u * u + (j % 2) * 16, side = u < 0 || (!u && j % 2) ? -1 : 1, k = part(p, .1, .55), ripe = part(p, .76, 1)
      const q = t => [2 * (1 - t) * t * x * .25 + t * t * x, 2 * (1 - t) * t * h * .95 + t * t * h]
      return <Sway key={j} x={100 + u * 16} y={y} a={1.5 - Math.abs(u) * .5} i={j}><At x={100 + u * 16} y={y + 2} s={k ? .3 + .7 * k : 0}>
        <path d={`M0 0Q${x * .25} ${h * .95} ${x} ${h}`} stroke={j % 2 ? GREEN : DARK} strokeWidth="4.5" fill="none" strokeLinecap="round" />
        {[.45, .64, .82, 1].map((t, i) => { const [a, b] = q(t), s = part(p, .14 + i * .07, .4 + i * .07) * (i === 3 ? .66 : .78); return <g key={t}>
          <At x={a} y={b} sx={-s} s={s} r={-12 - u * 14}><path d={LEAF} fill={i % 2 ? MID : DARK} /></At><At x={a} y={b} s={s} r={12 - u * 14}><path d={LEAF} fill={i % 2 ? GREEN : LIGHT} /></At></g> })}
        {[[.97, -9, 15], [.9, 9, 22], [.74, side * 13, 17]].map(([t, dx, dy], i) => { const [a, b] = q(t), fruit = part(p, .6 + i * .04, .78 + i * .04), flower = part(p, .42 + i * .04, .56) * (1 - fruit)
          return <At key={i} x={a + dx} y={b + dy} s={1}>
            <At x={0} y={0} s={flower}><Blossom r={11} c="#fff" eye="#ffc61a" /></At>
            <At x={0} y={0} s={fruit}><circle r="10.5" className="ripen" style={{ fill: blend('#b6d264', c.petal, ripe) }} /><path d="M7-7A10.5 10.5 0 0 1-3 10A13 13 0 0 0 7-7Z" className="ripen" style={{ fill: blend('#93b145', c.deep, ripe) }} /><circle cx="-4" cy="-3" r="2.4" fill="#fff" opacity=".7" /><path d="M0-7L-7-12L-1-10L0-15L2-10L7-12Z" fill={DARK} /></At></At> })}
      </At></Sway> })}</>
}

const ROSETTES = [[100, 172, 46], [52, 192, 32], [149, 191, 33], [76, 204, 21], [124, 205, 22], [28, 204, 18], [172, 204, 18], [100, 208, 17]]
const TIP = 'M0 0C-.46-.4-.34-.72 0-1C.34-.72 .46-.4 0 0Z'
function Succulents({ ps, all, y, c }) {
  return <>{ps.map((p, j) => { const [x, py, r] = ROSETTES[j], k = (p > 0 ? .78 : .6) + .22 * part(p, .1, .6), stalk = part(p, .62, .9), leaf = blend('#3f9a6c', c.petal, .05 + (j % 3) * .05), at = py + (194 - py) * (1 - part(p, 0, .6))
    const ring = (count, len, turn, from, fill, tip) => [...Array(count).keys()].map(i => { const s = part(p, from, from + .22) * len * r; return <g key={`${from}${i}`} className="grow" style={{ transform: `rotate(${i * 360 / count + turn}deg) scale(${s * 1.25},${s})` }}><path d={TIP} fill={fill} /><path d="M0-1C-.1-.94-.17-.88-.22-.81Q0-.88.22-.81C.17-.88.1-.94 0-1Z" fill={tip} /></g> })
    return { z: py, el: <g key={j}>
      {j < 3 && <Sway x={x} y={at} a={2.2} i={j}><At x={x} y={at} s={stalk * (j ? .62 : 1)} r={j === 1 ? -14 : j === 2 ? 14 : 0}><path d="M0 0C-5-40 6-70 2-104" stroke={MID} strokeWidth="5" fill="none" strokeLinecap="round" />
        {[[2, -108, 17], [-15, -88, 13], [17, -80, 13], [-11, -62, 10]].map(([a, b, s], i) => <At key={i} x={a} y={b} s={part(p, .78 + i * .04, .88 + i * .04)}><Blossom r={s} c={i % 2 ? c.deep : c.petal} eye={c.eye} /></At>)}</At></Sway>}
      <At x={x} y={at} s={k * .84} sx={k}>{ring(9, 1, 0, .4, blend(leaf, '#14532d', .4), c.deep)}{ring(8, .8, 20, .2, blend(leaf, '#14532d', .15), c.petal)}{ring(6, .58, 0, .06, blend(leaf, '#ffffff', .12), c.petal)}
        {[0, 90, 180, 270].map(a => <path key={a} d={TIP} fill={blend(leaf, '#ffffff', .34)} transform={`rotate(${a + 45}) scale(${r * .32 * 1.1} ${r * .32})`} />)}</At></g> } })
    .sort((a, b) => a.z - b.z).map(o => o.el)}{all < 0 && y}</>
}

const ARMS = ['', 'M84 142H66Q54 142 54 130V104', 'M116 124H136Q148 124 148 112V82', 'M84 168H44Q32 168 32 158V144', 'M116 162H160Q172 162 172 152V130']
const ENDS = [[100, 54], [54, 92], [148, 70], [32, 132], [172, 118]]
function Cactus({ ps, y, c }) {
  const main = ps[0], h = (main > 0 ? 24 : 14) + 104 * part(main, 0, .62), top = y - h + 2, line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' }
  return <Sway x={100} y={y} a={0.22}>{ps.map((p, j) => { if (!j) return null; const g = part(p, .05, .65) * (main > .45 || p > .3 ? 1 : 0), dash = { strokeDasharray: '1 2', strokeDashoffset: 1 - g, opacity: g > .03 ? 1 : 0 }
    return <g key={j}><path pathLength="1" className="draw" style={dash} d={ARMS[j]} stroke={GREEN} strokeWidth="25" {...line} /><path pathLength="1" className="draw" style={dash} d={ARMS[j]} stroke={MID} strokeWidth="13" {...line} /><path pathLength="1" className="draw" style={dash} d={ARMS[j]} stroke={LIGHT} strokeWidth="3" {...line} /></g> })}
    <g className="col"><rect x="74" width="52" rx="26" style={{ y: `${top}px`, height: `${h + 18}px` }} fill={GREEN} /><rect x="79" width="34" rx="17" style={{ y: `${top + 4}px`, height: `${h + 12}px` }} fill={MID} /><rect x="88" width="5" rx="2.5" style={{ y: `${top + 14}px`, height: `${Math.max(0, h - 6)}px` }} fill={LIGHT} /><rect x="102" width="4" rx="2" style={{ y: `${top + 14}px`, height: `${Math.max(0, h - 6)}px` }} fill={GREEN} /></g>
    {[[82, 158], [112, 150], [97, 138], [83, 120], [113, 112], [97, 100], [85, 84], [111, 76]].map(([x, sy], i) => <path key={i} d={`M${x - 4} ${sy - 3}L${x} ${sy}L${x + 4} ${sy - 3}M${x} ${sy}V${sy - 6}`} stroke="#fff" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity={sy > top + 18 ? .85 : 0} />)}
    {ps.map((p, j) => { const [x, ey] = ENDS[j], r = j ? 17 : 27; return <At key={j} x={x} y={j ? ey : top + 2} s={part(p, .66, .78)}><Bloom r={r} p={.3 + .7 * part(p, .72, 1)} kind={j + 1} c={c} /></At> })}</Sway>
}

const WHOLE = 'M0 0C-.3 .16-.72 0-.7-.38C-.68-.74-.3-.95 0-1.15C.3-.95.68-.74.7-.38C.72 0 .3 .16 0 0Z'
const SPLIT = 'M0 0C-.3 .16-.72 .04-.71-.26L-.3-.27L-.7-.42C-.69-.54-.64-.65-.57-.74L-.24-.5L-.47-.84C-.32-.98-.14-1.08 0-1.15C.14-1.08.32-.98.47-.84L.24-.5L.57-.74C.64-.65.69-.54.7-.42L.3-.27L.71-.26C.72 .04 .3 .16 0 0Z'
function Monstera({ ps, all, y, c }) {
  const n = ps.length, lily = part(all, .7, .95)
  return <><Sprout y={y} p={all} />
    {[...ps.keys()].sort((a, b) => (a % 2) - (b % 2)).map(j => { const p = ps[j], u = n > 1 ? j / (n - 1) * 2 - 1 : 0, low = j % 2, a = u * (low ? 62 : 45), len = (low ? 54 : 98) - Math.abs(u) * 14, k = part(p, .1, .55), open = part(p, .28, .62), size = (n > 7 ? 32 : low ? 35 : 41) * (.45 + .55 * part(p, .2, .8))
      const x = Math.sin(a * Math.PI / 180) * len, h = -Math.cos(a * Math.PI / 180) * len
      return <Sway key={j} x={100 + u * 12} y={y} a={1.6} i={j}><At x={100 + u * 12} y={y + 2} s={k ? .25 + .75 * k : 0}><path d={`M0 0Q${x * .2} ${h * .8} ${x} ${h}`} stroke={GREEN} strokeWidth="4.5" fill="none" strokeLinecap="round" />
        <At x={x} y={h} s={size} sx={size * (.16 + .84 * open)} r={a * .9}><path d={p > .6 ? SPLIT : WHOLE} fill={low ? GREEN : MID} /><path d={p > .6 ? SPLIT : WHOLE} fill={low ? DARK : GREEN} style={{ clipPath: 'inset(-2px -2px -2px 50%)' }} /><path d="M0 0V-1" stroke={LIGHT} strokeWidth=".05" strokeLinecap="round" /></At></At></Sway> })}
    <Sway x={112} y={y} a={1.9} i={3}><At x={112} y={y} s={lily} r={15}><path d="M0 0C4-50-4-90 4-128" stroke={LIGHT} strokeWidth="5" fill="none" strokeLinecap="round" /><path d="M4-118C-22-126-24-160 6-182C32-160 32-130 4-118Z" fill={c.petal} /><path d="M4-118C20-128 24-158 6-182C32-160 32-130 4-118Z" fill={c.deep} /><path d="M5-122L6-154" stroke={c.eye} strokeWidth="8" strokeLinecap="round" /></At></Sway>
  </>
}

const FRUIT = [[72, 76], [126, 66], [100, 100], [60, 108], [140, 104], [98, 54], [82, 126], [118, 128], [52, 84], [148, 82], [78, 48], [122, 42]]
function FruitTree({ ps, all, y, c }) {
  const g = part(all, .1, .5), size = .3 + .7 * g, crown = part(all, .14, .6)
  return <Sway x={100} y={y} a={0.8}><Sprout y={y} p={all} />
    <At x={100} y={y} s={g > 0 ? size : 0}><path d="M-8 4C-5-30-7-54-5-92H7C8-54 5-30 9 4Z" fill={BARK} /><path d="M2 4C4-30 2-54 3-92H7C8-54 5-30 9 4Z" fill={SHADE} /><path d="M0-52Q-16-62-24-82M1-46Q18-56 26-76" stroke={BARK} strokeWidth="6" strokeLinecap="round" fill="none" /></At>
    <At x={100} y={y - 92 * size} s={crown}>
      {[[-34, 10, 32], [34, 8, 33], [0, 24, 34], [-22, -26, 32], [24, -26, 31], [0, -40, 28]].map(([a, b, r], i) => <circle key={i} cx={a + 3} cy={b + 4} r={r} fill={DARK} />)}
      {[[-34, 7, 29], [32, 4, 29], [-2, 18, 30], [-22, -28, 29], [22, -28, 28], [0, -40, 25]].map(([a, b, r], i) => <circle key={i} cx={a} cy={b} r={r} fill={GREEN} />)}
      {[[-38, -4, 15], [-24, -36, 16], [8, -44, 14], [26, -14, 14], [-6, 8, 14]].map(([a, b, r], i) => <circle key={i} cx={a} cy={b} r={r} fill={MID} />)}
      {ps.map((p, j) => { const [x, fy] = FRUIT[j], fruit = part(p, .66, .84), flower = part(p, .42, .58) * (1 - fruit), ripe = part(p, .8, 1)
        return <At key={j} x={x - 100} y={fy - 88} s={1}><At x={0} y={0} s={flower}><Blossom r={12} c="#fff" eye="#ffc61a" /></At>
          <Sway x={0} y={-13} a={4.5} i={j}><At x={0} y={2} s={fruit} r={j % 2 ? 14 : -12}><path d="M0-15C4-14 5-12 9-9C15-2 13 9 5 13C3 15 2 17 0 17C-2 17-3 15-5 13C-13 9-15-2-9-9C-5-12-4-14 0-15Z" className="ripen" style={{ fill: blend('#8fbf4d', c.petal, ripe) }} /><path d="M9-9C15-2 13 9 5 13C3 15 2 17 0 17C8 8 9-1 5-11Z" className="ripen" style={{ fill: blend('#6e9f38', c.deep, ripe) }} /><circle cx="-5" cy="-3" r="2.6" fill="#fff" opacity=".65" /><path d="M0-14C3-21 11-23 16-20C13-14 7-12 0-14Z" fill={LIGHT} /></At></Sway></At> })}
    </At></Sway>
}

const CAPS = [[100, 126, 50, 0], [56, 70, 34, -9], [146, 84, 38, 9], [78, 44, 23, -4], [126, 40, 22, 5], [36, 36, 19, -12], [166, 40, 19, 12], [110, 28, 16, 0]]
function Toadstools({ ps, y, c }) {
  return <>{[...ps.keys()].map(j => { const p = ps[j], [x, h, r, lean] = CAPS[j], k = (p > 0 ? .17 : .07) + .8 * part(p, 0, .8) + .03, open = .5 + .5 * part(p, .45, 1), cap = r * ((p > 0 ? .42 : .26) + .58 * part(p, .05, .8)), white = blend(c.petal, '#ffffff', c.petal === '#ffffff' ? 0 : 1), skin = c.petal === '#ffffff' ? '#e2322f' : c.petal, deep = c.petal === '#ffffff' ? '#b51f26' : c.deep
    return <Sway key={j} x={x} y={y + 4} a={.9} i={j}><At x={x} y={y + 4} s={1} r={lean}>
      <At x={0} y={0} s={k}><path d={`M${-r * .24} 2C${-r * .14} ${-h * .4} ${-r * .16} ${-h * .7} ${-r * .15} ${-h}H${r * .15}C${r * .16} ${-h * .7} ${r * .16} ${-h * .4} ${r * .28} 2Z`} fill="#fff1df" /><path d={`M${r * .04} 2C${r * .06} ${-h * .4} ${r * .03} ${-h * .7} ${r * .04} ${-h}H${r * .15}C${r * .16} ${-h * .7} ${r * .16} ${-h * .4} ${r * .28} 2Z`} fill="#ecd3bd" /></At>
      <At x={0} y={-h * k} s={cap * (1.25 - .25 * part(p, .3, .9))} sx={cap * open}>
        <ellipse cy=".06" rx=".8" ry=".17" fill="#ecd3bd" /><path d="M-1 .08C-1.02-.5-.5-.92 0-.92C.5-.92 1.02-.5 1 .08C.6.2.3.0 0 .02C-.3.0-.6.2-1 .08Z" fill={skin} /><path d="M1 .08C1.02-.5.5-.92 0-.92C.5-.7.62-.3.56.1C.72.16.86.14 1 .08Z" fill={deep} />
        {[[-.5, -.3, .15], [.02, -.56, .17], [.46, -.22, .13], [-.1, -.14, .09], [-.78, -.06, .08]].map(([a, b, s], i) => <At key={i} x={a} y={b} s={part(p, .5 + i * .08, .62 + i * .08)}><ellipse rx={s} ry={s * .86} fill={white} /></At>)}</At>
      {p >= 1 && [0, 1, 2].map(i => <circle key={i} cx={(i - 1) * r * .7} cy={-h - r - 8 - i % 2 * 9} r="2.6" fill={skin} opacity=".7" />)}
    </At></Sway> })}</>
}

const DRAW = { bonsai: [Bonsai, 5, 9, 'tray'], berries: [Berries, 5, 9, 'pot'], succulent: [Succulents, 3, 8, 'bowl'], cactus: [Cactus, 3, 5, 'pot'], monstera: [Monstera, 5, 11, 'pot'], lemon: [FruitTree, 6, 12, 'pot'], mushroom: [Toadstools, 3, 8, 'bowl'] }
const POTS = {
  pot: { y: 184, rx: 42, d: 'M58 192H142L134 252Q133 260 125 260H75Q67 260 66 252Z', rim: 'M54 180H146Q149 180 149 183V195Q149 198 146 198H54Q51 198 51 195V183Q51 180 54 180Z' },
  bowl: { y: 204, rx: 62, d: 'M34 206H166C166 240 146 260 118 260H82C54 260 34 240 34 206Z', rim: 'M32 200H168Q172 200 172 204V209Q172 213 168 213H32Q28 213 28 209V204Q28 200 32 200Z' },
  tray: { y: 218, rx: 66, d: 'M30 220H170L163 246Q161 253 153 253H47Q39 253 37 246ZM50 250H68V260H50ZM132 250H150V260H132Z', rim: 'M26 214H174Q177 214 177 217V224Q177 227 174 227H26Q23 227 23 224V217Q23 214 26 214Z' }
}
export function Plant({ plant, color, items, seed = 0, label, live, ground, guests = true }) {
  const ref = useRef()
  useRest(ref, live)
  const id = useId(), [main, mate] = pair(color), [Body, base, max, kind] = DRAW[plant], pot = POTS[kind], low = kind === 'tray' ? 236 : 234
  const all = items.length ? items.reduce((n, i) => n + i.p, 0) / items.length : 0
  return <svg ref={ref} className={live ? 'vase live' : 'vase'} viewBox={ground ? `0 ${pot.y - 250} 200 260` : '0 0 200 260'} role="img" aria-label={label}>
    <defs><clipPath id={id}><path d={pot.d} /></clipPath></defs>
    {ground ? <Mound y={pot.y} rx={pot.rx} /> : <>
    <ellipse cx="112" cy="259" rx="78" ry="5" fill="var(--cast)" />
    <ellipse cx="100" cy={pot.y} rx={pot.rx + 4} ry="7" fill="#4a231c" /><ellipse cx="96" cy={pot.y - 2} rx={pot.rx - 6} ry="5" fill={kind === 'pot' ? '#6b382b' : GREEN} /></>}
    <Body ps={share(items, base, max)} all={all} y={pot.y} c={main} />
    {!ground && <>
    <path d={pot.d} fill={main.vase} />
    <g clipPath={`url(#${id})`}>
      {seed % 4 === 1 && [0, 1, 2, 3, 4, 5, 6].map(i => <rect key={i} x={28 + i * 24} y="180" width="9" height="90" fill={main.petal} opacity=".85" />)}
      {seed % 4 === 2 && <path d={`M16 ${low}l14-10 14 10 14-10 14 10 14-10 14 10 14-10 14 10 14-10 14 10 14-10 14 10 14-10v12H16Z`} fill={main.petal} opacity=".9" />}
      {seed % 4 === 3 && [0, 1, 2, 3, 4, 5, 6].map(i => <circle key={i} cx={22 + i * 26} cy={low} r="6" fill={main.petal} />)}
      <path d={kind === 'pot' ? 'M126 180C120 210 128 236 116 270H210V180Z' : 'M142 190C144 220 136 240 118 270H210V190Z'} fill="#2b0c22" opacity=".16" />
      <path d={kind === 'pot' ? 'M70 206L75 240' : kind === 'bowl' ? 'M46 222C50 236 58 244 66 248' : 'M44 234L47 242'} stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".38" fill="none" />
    </g>
    <path d={pot.rim} fill={main.vase} /><path d={pot.rim} fill="#2b0c22" opacity=".1" /></>}
    {guests && <Guests plant={plant} p={all} done={items.length > 0 && items.every(i => i.p >= 1)} c={mate} />}
  </svg>
}
