// The Posy film. Every frame is a pure function of time: window.seek(seconds).
// Open /video/ in `npx vite` to watch it; scripts/film.cjs renders it.
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import '@fontsource/caprasimo/400.css'
import '@fontsource-variable/figtree'
import './film.css'
import { Window } from '../src/Room.jsx'
import Vase, { COLORS } from '../src/Vase.jsx'
import macShot from './assets/mac.png'
import phoneShot from './assets/home.png'

const W = 1920, SHELF = 820
export const LENGTH = 26
const clamp = x => Math.max(0, Math.min(1, x))
const part = (t, a, b) => clamp((t - a) / (b - a))
const io = x => x < .5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2
const out = x => 1 - (1 - x) ** 4
const back = x => x <= 0 ? 0 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2
const drop = x => { const n = 7.56, d = 2.75; return x < 1 / d ? n * x * x : x < 2 / d ? n * (x -= 1.5 / d) * x + .75 : x < 2.5 / d ? n * (x -= 2.25 / d) * x + .9375 : n * (x -= 2.625 / d) * x + .984375 }
const mix = (a, b, x) => a + (b - a) * x

const PANS = [[7.3, 8.5], [12.1, 13.3], [16.9, 18.1], [20.9, 22.1]]
const camera = t => PANS.reduce((x, [a, b]) => x + io(part(t, a, b)) * W, 0)

// Words rise into place one after another, and can leave the same way.
function Title({ t, at, leave = 99, lines, x = 150, y = 190, size = 112, center }) {
  if (t < at || t > leave + .8) return null
  let k = 0
  return <h1 style={{ left: x, top: y, fontSize: size, ...(center && { width: W - 2 * x, textAlign: 'center' }) }}>{lines.map(l => <div key={l}>{l.split(' ').map(w => {
    const i = k++, a = out(part(t, at + i * .07, at + i * .07 + .6)), b = io(part(t, leave + i * .03, leave + i * .03 + .4))
    return <span key={i}><b style={{ transform: `translateY(${(1 - a) * 115 - b * 115}%)` }}>{w}</b> </span>
  })}</div>)}</h1>
}
// A vase standing on the shelf. `x` is its centre, `h` its height.
function Pot({ x, h, color, seed, ps, plant, lift = 0, squash = 0 }) {
  return <div className="pot" style={{ left: x - h * 100 / 260, top: SHELF - h + 3 - lift, width: h * 200 / 260, height: h, transform: `scale(${1 + squash * .5},${1 - squash})`, '--gust': `${-x / 450}s`, ...(lift > 4 && { '--cast': 'transparent' }) }}>
    <Vase live plant={plant} color={color} seed={seed} items={ps.map((p, id) => ({ id, p }))} label="" /></div>
}
const Plate = ({ x, name, note, show = 1 }) => <div className="plate" style={{ left: x - 400, opacity: show, transform: `translateY(${(1 - show) * 24}px)` }}><b>{name}</b><span>{note}</span></div>

const SPINES = [['#2f4bd6', 226, 50], ['#e2322f', 196, 42], ['#ffc933', 246, 54], ['#0b8f8c', 210, 40], ['#6b2470', 236, 48], ['#ff8a1f', 190, 44], ['#3a0d2b', 222, 46], ['#8f50e6', 204, 40]]
function Grow({ t }) {
  const fall = part(t, .25, 1.05), land = Math.max(0, 1 - Math.abs(t - .6) / .12) * .06
  const read = [...SPINES.keys()].reduce((n, i) => n + out(part(t, 4.15 + i * .3, 4.55 + i * .3)), 0) / SPINES.length
  let bx = 1480
  return <>
    <Title t={t} at={.9} leave={3.3} lines={['Every goal', 'starts small.']} />
    <Title t={t} at={3.75} lines={['It grows as you', 'make progress.']} />
    <Pot x={1210} h={620} color={2} seed={3} ps={[read]} lift={(1 - drop(fall)) * 900} squash={land} />
    {SPINES.map(([c, h, w], i) => { const x = bx, a = part(t, 4 + i * .3, 4.55 + i * .3); bx += w + 3; return <div key={c} className="book" style={{ left: x, top: SHELF - h - (1 - drop(a)) * 950, width: w, height: h, background: c }} /> })}
    <Plate x={1210} name="Read 24 books" note={`${Math.round(read * 24)} of 24 books`} show={out(part(t, 1.3, 1.9))} />
  </>
}
const BUNCH = ['Cycle twice a week', 'Ride 1,500 km', 'Run a 25-minute 5k', 'Stretch every day']
function Bunch({ t }) {
  const p = BUNCH.map((_, i) => out(part(t, 9.1 + i * .55, 9.9 + i * .55)))
  return <>
    <Title t={t} at={8.2} lines={['Club goals together,', 'get a bouquet.']} size={100} y={150} />
    {BUNCH.map((b, i) => <div key={b} className="chip" style={{ top: 440 + i * 88, opacity: t < 8.5 ? 0 : 1, transform: `translateX(${(1 - back(part(t, 8.5 + i * .1, 9.1 + i * .1))) * -900}px)` }}>
      <i><svg viewBox="0 0 24 24" style={{ transform: `scale(${back(part(t, 9.1 + i * .55, 9.5 + i * .55))})` }}><circle cx="12" cy="12" r="12" /><path d="M6 12.5l4 4 8-9" /></svg></i>{b}</div>)}
    <Pot x={1500} h={690} color={0} seed={6} ps={p} />
    <Plate x={1500} name="Keep moving" note={`${p.filter(v => v > .5).length} of 4 done`} />
  </>
}
const MISSED = { 51: 'Cinema night', 94: 'Birthday party', 95: '', 143: 'Long flight', 231: 'Bad day', 300: '' }
function Year({ t }) {
  const day = mix(0, 365, io(part(t, 13.5, 16.5)) * .35 + part(t, 13.5, 16.5) * .65), cell = 21
  const gone = Object.keys(MISSED).filter(d => d < day).length, good = Math.floor(day) - gone, pct = Math.floor(good / 365 * 100)
  return <>
    <Title t={t} at={12.8} lines={['Miss a day?', 'Your goal carries on.']} size={104} y={130} />
    <div className="grid">{[...Array(365).keys()].map(i => {
      const k = i + 4, on = i < day, bad = i in MISSED, s = on ? back(clamp((day - i) / 7)) : 1
      return <i key={i} style={{ left: Math.floor(k / 7) * cell, top: k % 7 * cell, background: !on ? '#f3b4c8' : bad ? '#3a0d2b' : COLORS[4].petal, transform: `scale(${on ? mix(.4, bad ? 1.25 : 1, s) : 1})` }} />
    })}
      {Object.entries(MISSED).filter(([, n]) => n).map(([d, n]) => { const a = back(part(day, +d, +d + 16)), z = 1 - part(day, +d + 30, +d + 40); return <em key={d} style={{ left: Math.floor((+d + 4) / 7) * cell + 8, transform: `translate(-50%,0) scale(${a * (z > 0 ? 1 : 0) * Math.max(z, .01)})` }}>{n}</em> })}
    </div>
    <div className="pct">{pct}%<small>complete</small></div>
    <Pot x={1580} h={590} color={4} seed={1} ps={[pct / 100]} />
    <Plate x={1580} name="No soda for a year" note={`${good} good days, ${gone} missed`} />
  </>
}
function Sync({ t }) {
  const m = back(part(t, 17.5, 18.4)), p = back(part(t, 17.9, 18.8))
  return <>
    <Title t={t} at={17.7} lines={['On your Mac', 'and your phone,', 'in sync.']} size={84} x={110} y={270} />
    <div className="peek"><div className="mac" style={{ transform: `translateY(${(1 - m) * 760}px)` }}><img src={macShot} /><i /><i /><i /></div>
      <div className="phone" style={{ transform: `translateY(${(1 - p) * 760}px)` }}><img src={phoneShot} /></div></div>
    {[...Array(9).keys()].map(i => { const a = part(t, 18.9 + i * .13, 19.8 + i * .13), x = mix(1700, 1300, io(a)), y = 430 - Math.sin(a * Math.PI) * 230; return a > 0 && a < 1 && <div key={i} className="petal" style={{ left: x, top: y, background: COLORS[i % 6].petal, transform: `rotate(${a * 400 + i * 40}deg) scale(${Math.sin(a * Math.PI) * 1.5})` }} /> })}
    <Plate x={1380} name="No account. No cloud." note="Encrypted, over your own Wi-Fi" show={out(part(t, 18.9, 19.5))} />
  </>
}
const LAST = [[1, 1, [1], 'lemon'], [0, 6, [1, 1, 1]], [5, 2, [1], 'cactus'], [3, 0, [1], 'bonsai'], [0, 3, [1], 'mushroom'], [4, 3, [1], 'monstera'], [1, 1, [1], 'succulent']]
function End({ t }) {
  return <>
    {[...Array(34).keys()].map(i => { const a = part(t, 22.9 + (i * 37 % 20) / 12, 25.6 + (i * 37 % 20) / 12); return a > 0 && a < 1 && <div key={i} className="petal" style={{ left: (i * 613) % W + Math.sin(a * 6 + i) * 50, top: mix(-40, SHELF + 300, a), background: [COLORS[i % 6].petal, COLORS[i % 6].deep][i % 2], transform: `rotate(${a * 500 + i * 50}deg)` }} /> })}
    <Title t={t} at={22} lines={['Posy']} size={270} center y={40} x={100} />
    <Title t={t} at={22.45} lines={['New Year goals that bloom.']} size={62} center y={350} x={100} />
    {LAST.map(([color, seed, ps, plant], i) => { const a = part(t, 21.7 + i * .12, 23.1 + i * .12); return <Pot key={i} x={222 + i * 246} h={380} plant={plant} color={color} seed={seed} ps={ps.map((_, j) => out(clamp(a * 1.5 - j * .1)))} /> })}
    <Plate x={W / 2} name="For Mac and Android" note="github.com/MiteshYV/Posy" show={out(part(t, 23.2, 23.9))} />
  </>
}

function Film({ t }) {
  const x = camera(t), on = i => Math.abs(x - i * W) < W
  return <div id="film">
    <div className="paper" style={{ backgroundPositionX: -x * .6 }} />
    <svg className="far live" width="7000" height="820" style={{ transform: `translateX(${-x * .85}px)` }}>{[1250, 3132, 4844].map(at => <g key={at}><path className="beam" style={{ '--o': .34 }} fill="#fff6df" d={`M${at - 180} 330L${at + 10} 270L${at + 330} 820H${at + 60}ZM${at + 40} 270L${at + 205} 350L${at + 590} 820H${at + 370}Z`} /><Window x={at} y={250} s={2.2} /></g>)}</svg>
    <div className="shelf" />
    {[Grow, Bunch, Year, Sync, End].map((Scene, i) => on(i) && <section key={i} style={{ transform: `translateX(${i * W - x}px)` }}><Scene t={t} /></section>)}
  </div>
}
const root = createRoot(document.getElementById('root'))
window.seek = t => {
  flushSync(() => root.render(<Film t={t} />))
  for (const a of document.getAnimations()) { a.pause(); a.currentTime = t * 1000 }
}
window.ready = document.fonts.load('100px Caprasimo').then(() => document.fonts.load('600 30px "Figtree Variable"'))
window.seek(0)
if (!navigator.webdriver) { const from = performance.now(); (function play() { window.seek((performance.now() - from) / 1000 % LENGTH); requestAnimationFrame(play) })() }
