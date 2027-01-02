import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ART, Portrait } from './Animals.jsx'
import { arrived, depth, MILESTONES, POND, settle, upcoming, WORLD } from './garden.js'
import { SKY, useSky } from './Room.jsx'
import { Sheet } from './ui.jsx'
import Vase from './Vase.jsx'
import './garden.css'

const hash = id => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)
const Tuft = ({ x, y, s = 1, c = '#4fa35c' }) => <path transform={`translate(${x} ${y}) scale(${s})`} d="M-9 0C-10-8-14-12-16-16C-8-14-5-8-4-3C-4-12-2-18 1-22C3-14 3-8 3-3C5-9 9-13 15-15C11-9 10-5 9 0Z" fill={c} />
const Daisy = ({ x, y, c = '#fff' }) => <g transform={`translate(${x} ${y})`}><path d="M0 0V-10" stroke="#3f8f4d" strokeWidth="2" /><circle cx="0" cy="-13" r="5" fill={c} /><circle cx="0" cy="-13" r="2" fill="#ffc61a" /></g>
const Tree = ({ x, y, s, a = '#3c8a55', b = '#2f7448' }) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-7 0L-5-60H5L8 0Z" fill="#7a4632" /><circle cx="-24" cy="-74" r="30" fill={b} /><circle cx="26" cy="-72" r="28" fill={b} /><circle cx="0" cy="-102" r="36" fill={a} /><circle cx="-14" cy="-78" r="26" fill={a} /></g>

// Sky, hills, cottage and lawn: everything that is always there.
function Scene({ sky, has }) {
  const c = SKY[sky], dark = sky === 'night' || sky === 'dusk'
  return <svg className="scene live" width={WORLD.w} height={WORLD.h} viewBox={`0 0 ${WORLD.w} ${WORLD.h}`} aria-hidden="true">
    <defs><linearGradient id="g-sky" x2="0" y2="1"><stop stopColor={c.top} /><stop offset="1" stopColor={c.low} /></linearGradient><linearGradient id="g-lawn" x2="0" y2="1"><stop stopColor="#8fd08a" /><stop offset=".5" stopColor="#6dbb6f" /><stop offset="1" stopColor="#55a65c" /></linearGradient></defs>
    <rect width="1600" height="470" fill="url(#g-sky)" />
    {sky === 'night' && [...Array(34).keys()].map(i => <circle key={i} className="twinkle" style={{ '--i': i % 9 }} cx={(i * 397) % 1600} cy={14 + (i * 83) % 250} r={i % 4 ? 1.800 : 3} fill="#fff" />)}
    {sky !== 'night' && <><circle cx="1180" cy={sky === 'day' ? 108 : 190} r="88" fill={c.orb} opacity=".22" /><circle cx="1180" cy={sky === 'day' ? 108 : 190} r="54" fill={c.orb} /></>}
    {[[0, 92, 1.500], [-420, 168, 1.100], [-900, 60, 1.250]].map(([x, y, s], i) => <g key={i} className="sail" style={{ '--i': i }}><path transform={`translate(${x} ${y}) scale(${s})`} d="M14 60c-34 0-38-42-4-46 4-34 58-38 68-6 32-8 48 24 26 42-10 10-64 10-90 10Z" fill={c.cloud} opacity={dark ? .6 : .95} /></g>)}
    <path d="M0 350C160 262 330 290 480 332C640 246 860 262 1000 330C1160 262 1380 250 1600 342V480H0Z" fill={c.far} /><path d="M0 398C220 322 420 352 620 384C860 322 1080 344 1260 380C1400 346 1510 356 1600 384V480H0Z" fill={c.near} />
    {[[470, 428, .9], [560, 432, 1.150], [655, 428, .8], [905, 428, .85], [985, 432, 1.100], [1260, 430, .95]].map(([x, y, s], i) => <Tree key={i} x={x} y={y} s={s} />)}
    <path d="M0 438C300 418 620 430 900 426C1200 420 1420 430 1600 424V900H0Z" fill="url(#g-lawn)" />
    {/* fence */}
    <path d="M330 404H1600M330 426H1600" stroke="#e3cdbb" strokeWidth="9" />{[...Array(27).keys()].map(i => <path key={i} d={`M${344 + i * 48} 446V392L${355 + i * 48} 380L${366 + i * 48} 392V446Z`} fill={i % 2 ? '#fff6ec' : '#f7e8da'} />)}
    {/* cottage */}
    <path d="M330 452H20L4 462H350Z" fill="#3c8a55" opacity=".5" /><path d="M262 210V150H296V236Z" fill="#a8553f" />{[0, 1, 2].map(i => <circle key={i} className="smoke" style={{ '--i': i }} cx="279" cy="136" r="13" fill="#fff" />)}
    <rect x="46" y="262" width="270" height="192" fill="#ffd3df" /><path d="M262 262H316V454H262Z" fill="#2b0c22" opacity=".09" /><path d="M16 272L181 150L346 272L330 290L181 184L32 290Z" fill="#b3123f" /><path d="M46 262L181 172L316 262V282L181 190L46 282Z" fill="#2b0c22" opacity=".14" /><path d="M181 176L70 262H292Z" fill="#ffd3df" />
    <circle cx="181" cy="232" r="17" fill="#fff6ec" /><circle cx="181" cy="232" r="12" fill={dark ? '#ffd36b' : '#9fd8f2'} /><path d="M181 220V244M169 232H193" stroke="#fff6ec" strokeWidth="3" />
    <path d="M152 454V372A32 32 0 0 1 216 372V454Z" fill="#fff6ec" /><path d="M158 454V374A26 26 0 0 1 210 374V454Z" fill="#0b8f8c" /><circle cx="202" cy="412" r="4" fill="#ffc933" />
    {[98, 262].map(x => <g key={x}><path d={`M${x - 24} 400V340A24 24 0 0 1 ${x + 24} 340V400Z`} fill="#fff6ec" /><path d={`M${x - 18} 394V342A18 18 0 0 1 ${x + 18} 342V394Z`} fill={dark ? '#ffd36b' : '#9fd8f2'} /><path d={`M${x} 324V394M${x - 18} 362H${x + 18}`} stroke="#fff6ec" strokeWidth="4" /><rect x={x - 30} y="398" width="60" height="13" rx="3" fill="#a8683c" />{[-20, -7, 7, 20].map((d, i) => <circle key={d} cx={x + d} cy={395 - i % 2 * 5} r="7" fill={['#f2442e', '#ffc61a', '#8f50e6', '#ffffff'][i]} />)}</g>)}
    {/* path and lawn */}
    <path d="M160 454H208C240 540 340 610 400 690C470 780 520 840 560 900H360C340 820 270 740 220 660C180 590 160 520 160 454Z" fill="#efd9b8" /><path d="M208 454C240 540 340 610 400 690C470 780 520 840 560 900H520C480 840 430 780 368 696C306 614 214 540 192 454Z" fill="#dcc09a" />
    {[[190, 486, 15], [214, 540, 19], [262, 604, 23], [312, 674, 27], [384, 750, 32], [440, 838, 38]].map(([x, y, r]) => <ellipse key={y} cx={x} cy={y} rx={r} ry={r * .36} fill="#fff6e6" opacity=".75" />)}
    {[...Array(46).keys()].map(i => { const x = (i * 619 + 40) % 1600, y = 470 + (i * 271) % 420; return <Tuft key={i} x={x} y={y} s={depth(y)} c={i % 3 ? '#4b9d57' : '#7cc97b'} /> })}
    {[...Array(30).keys()].map(i => <Daisy key={i} x={(i * 733 + 610) % 1600} y={500 + (i * 347) % 390} c={['#fff', '#ffd6e2', '#ffe48a'][i % 3]} />)}
    {has.pond && <g transform={`translate(${POND.x} ${POND.y})`}><ellipse rx={POND.rx + 12} ry={POND.ry + 9} cy="4" fill="#3f8f4d" /><ellipse rx={POND.rx} ry={POND.ry} fill="#5fa8c9" /><ellipse rx={POND.rx - 10} ry={POND.ry - 9} cy="5" fill={sky === 'night' ? '#4a5fa0' : '#86cbe6'} />
      {[0, 1, 2].map(i => <ellipse key={i} className="ring" style={{ '--i': i }} cx={-40 + i * 60} cy={i * 14 - 6} rx="46" ry="12" fill="none" stroke="#fff" strokeWidth="2.500" />)}
      {[[-130, 20, 1], [-96, 34, .7], [120, -26, .8]].map(([x, y, s], i) => <g key={i} transform={`translate(${x} ${y}) scale(${s})`}><path d="M-24 0a24 9 0 1 0 20-9L0 0Z" fill="#3f9a4f" />{i !== 1 && <><path d="M-9-3C-13-13-5-17 0-9C5-17 13-13 9-3Z" fill="#ff9fbe" /><path d="M-5-3C-6-11 0-16 0-16C0-16 6-11 5-3Z" fill="#ffd6e2" /></>}</g>)}
      {[-188, -178, -166, 176, 190].map((x, i) => <g key={x} className="sway" style={{ '--a': '2deg', '--i': i, transformOrigin: `${x}px 20px` }}><path d={`M${x} 22V${-46 - i % 3 * 12}`} stroke="#3f8f4d" strokeWidth="4" /><rect x={x - 4} y={-62 - i % 3 * 12} width="8" height="24" rx="4" fill="#7a4632" /></g>)}</g>}
    {/* the big tree */}
    <path d="M1462 470C1476 400 1466 330 1456 262H1512C1508 330 1514 400 1534 470Z" fill="#7a4632" /><path d="M1492 262H1512C1508 330 1514 400 1534 470H1504C1496 400 1496 330 1492 262Z" fill="#5b3025" /><path d="M1460 318C1430 306 1404 306 1378 314" stroke="#7a4632" strokeWidth="15" strokeLinecap="round" fill="none" />
    <g className="sway" style={{ '--a': '.5deg', '--i': 2, transformOrigin: '1484px 330px' }}>{[[1400, 210, 76], [1560, 214, 84], [1470, 250, 70], [1440, 126, 84], [1540, 118, 80]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#2f7448" />)}{[[1398, 196, 62], [1548, 198, 68], [1436, 116, 70], [1530, 106, 64], [1478, 196, 64]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#3c8a55" />)}{[[1380, 176, 24], [1424, 88, 30], [1514, 80, 26], [1560, 176, 26], [1470, 168, 22]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#57a766" />)}</g>
  </svg>
}

// Where each animal lives, and how it gets about.
const HOMES = {
  robin: [[700, 383, 1, 'perch', 420]], rabbit: [[560, 640, .95, 'roam', 640]], hedgehog: [[900, 838, 1.050, 'amble', 838]], ducks: [[POND.x + 30, POND.y + 6, 1, '', POND.y]],
  fox: [[1400, 790, 1.100, '', 790]], deer: [[930, 520, .85, '', 520]], owl: [[1402, 306, .8, '', 430]], bench: [[1310, 560, 1, '', 560]]
}
function Creature({ id }) {
  const Art = ART[id]
  return HOMES[id].map(([x, y, s, go, z]) => <svg key={id} className={`creature live ${go}`} style={{ left: x, top: y, zIndex: z }} width="1" height="1" role="img" aria-label={MILESTONES.find(m => m.id === id).name}><g className="go"><g transform={`scale(${s})`}><Art /></g></g></svg>)
}
const Lamp = ({ lit }) => <svg className="creature live" style={{ left: 1392, top: 566, zIndex: 566 }} width="1" height="1" aria-hidden="true"><path d="M0 0V-124" stroke="#3a0d2b" strokeWidth="7" /><path d="M-15-124H15L10-158H-10Z" fill={lit ? '#ffe27a' : '#fff6ec'} stroke="#3a0d2b" strokeWidth="4" /><path d="M-15-158H15L0-174Z" fill="#3a0d2b" /><path d="M-12 0H12" stroke="#3a0d2b" strokeWidth="8" strokeLinecap="round" /></svg>

export default function Garden({ plants, ready, count, fresh, onPlant, onMove, onOpen }) {
  const plot = useRef(), [{ h: tall, k: scale }, setBox] = useState({ h: 0, k: 0 }), [moving, setMoving] = useState(false), [drag, setDrag] = useState(null), [open, setOpen] = useState(null), sky = useSky()
  const here = arrived(count), has = Object.fromEntries(here.map(m => [m.id, true])), next = upcoming(count), prev = here.at(-1)?.at ?? 0, many = count === 1 ? '1 plant' : `${count} plants`
  useLayoutEffect(() => {
    const fit = () => { const { clientWidth: w, clientHeight: h } = plot.current; setBox({ h, k: Math.max(w / WORLD.w, h / WORLD.h) }) }
    const o = new ResizeObserver(fit)
    o.observe(plot.current); fit()
    return () => o.disconnect()
  }, [])
  // Bring the newest plant into view, or start at the cottage.
  useEffect(() => {
    const p = plants.find(p => p.id === fresh)
    if (p && scale) plot.current.scrollTo({ left: p.gx * scale - plot.current.clientWidth / 2, behavior: 'smooth' })
  }, [fresh, scale > 0])
  const grab = (e, p) => {
    if (!moving) return
    e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({ id: p.id, x: p.gx, y: p.gy, px: e.clientX, py: e.clientY, sx: p.gx, sy: p.gy })
  }
  const pull = e => drag && setDrag({ ...drag, ...settle(drag.sx + (e.clientX - drag.px) / scale, drag.sy + (e.clientY - drag.py) / scale) })
  const drop = () => { if (drag) { if (drag.x !== drag.sx || drag.y !== drag.sy) onMove(drag.id, { x: drag.x, y: drag.y }); setDrag(null) } }
  const nudge = (e, p) => {
    const d = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key]
    if (moving && d) { e.preventDefault(); onMove(p.id, settle(p.gx + d[0], p.gy + d[1])) }
  }
  return <section className="garden" aria-label="Garden">
    <div className="plot" ref={plot} onWheel={e => { if (!e.deltaX) plot.current.scrollLeft += e.deltaY }} tabIndex={-1}>
      <div className="world-box" style={{ width: WORLD.w * scale, height: WORLD.h * scale, marginTop: tall - WORLD.h * scale }}><div className={`world ${moving ? 'moving' : ''}`} style={{ transform: `scale(${scale})`, width: WORLD.w, height: WORLD.h }}>
        <Scene sky={sky} has={has} />
        {here.filter(m => HOMES[m.id]).map(m => <Creature key={m.id} id={m.id} />)}{has.bench && <Lamp lit={sky === 'night' || sky === 'dusk'} />}
        {plants.map((p, i) => { const at = drag?.id === p.id ? drag : { x: p.gx, y: p.gy }, s = depth(at.y)
          return <button key={p.id} className={`planted ${p.id === fresh ? 'new' : ''} ${drag?.id === p.id ? 'held' : ''}`} aria-label={moving ? `Move ${p.title}` : p.title} style={{ left: at.x, top: at.y, zIndex: Math.round(at.y), '--s': s, '--gust': `${-at.x / 420}s` }}
            onClick={() => !moving && onOpen(p)} onPointerDown={e => grab(e, p)} onPointerMove={pull} onPointerUp={drop} onPointerCancel={() => setDrag(null)} onKeyDown={e => nudge(e, p)}>
            <i className="lean" style={{ '--a': `${{ cactus: .3, bonsai: .5, mushroom: .8, lemon: .8 }[p.plant] ?? 1.5}deg` }}><Vase live={i < 5} ground guests={i < 5} plant={p.plant} color={p.color} items={p.items} seed={hash(p.id) % 12} label="" /></i><span>{p.title}</span></button> })}
        <div className={`light ${sky}`} />
        {(sky === 'night' || sky === 'dusk') && <svg className="scene live flies" width={WORLD.w} height={WORLD.h} aria-hidden="true">
          {sky === 'night' && <><circle cx="1180" cy="190" r="86" fill="#fdf3d0" opacity=".14" /><path d="M1180 136A54 54 0 1 1 1130 211A46 46 0 1 0 1180 136Z" fill="#fdf3d0" /></>}
          {[98, 262].map(x => <g key={x}><circle cx={x} cy="362" r="58" fill="#ffd36b" opacity=".2" /><path d={`M${x - 18} 384V342A18 18 0 0 1 ${x + 18} 342V384Z`} fill="#ffd98a" /><path d={`M${x} 324V384M${x - 18} 362H${x + 18}`} stroke="#fff6ec" strokeWidth="4" /></g>)}<circle cx="181" cy="232" r="12" fill="#ffd98a" /><path d="M181 220V244M169 232H193" stroke="#fff6ec" strokeWidth="3" />
          {has.bench && <><circle className="glow" cx="1392" cy="426" r="104" fill="#ffd36b" opacity=".26" /><ellipse cx="1380" cy="566" rx="150" ry="32" fill="#ffd36b" opacity=".2" /><path d="M1378 440H1406L1401 410H1383Z" fill="#ffe9a8" /></>}
        </svg>}
        {sky === 'night' && <svg className="scene live flies" width={WORLD.w} height={WORLD.h} aria-hidden="true">{[...Array(16).keys()].map(i => <g key={i} className="hover" style={{ '--gust': `${-i * 1.3}s` }}><circle className="twinkle" style={{ '--i': i }} cx={(i * 521 + 90) % 1600} cy={480 + (i * 211) % 330} r="4.500" fill="#fff3a0" /></g>)}</svg>}
      </div></div>
    </div>
    <div className="over">{moving ? <><p className="pill">Drag plants to a new spot</p><button className="pill strong" onClick={() => setMoving(false)}>Done</button></>
      : <><button className="pill" onClick={() => setOpen('friends')}>{next ? <Portrait id={next.id} hidden /> : <Portrait id="owl" />}<span><b>{many}</b>{next && <small>{next.at - count} to go</small>}</span></button>
        {plants.length > 0 && <button className="pill round_" onClick={() => setMoving(true)} aria-label="Move plants"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" /></svg></button>}</>}</div>
    {ready.length > 0 && !moving && <button className="pill strong tray" onClick={() => setOpen('ready')}>{ready.length === 1 ? '1 plant is ready' : `${ready.length} plants are ready`}</button>}
    {!plants.length && !ready.length && <p className="pill tray">Fully grown plants can move in here</p>}
    {open === 'ready' && <Sheet title="Ready to plant" onClose={() => setOpen(null)}><div className="body"><button className="round" onClick={() => setOpen(null)} aria-label="Close">×</button><h2>Ready to plant</h2>
      <ul className="ready">{ready.map(g => <li key={g.id}><Vase plant={g.plant} color={g.color} items={g.items} seed={hash(g.id) % 12} label="" /><b>{g.title}</b><button className="act" onClick={() => { setOpen(null); onPlant(g) }} aria-label={`Plant ${g.title}`}>Plant</button></li>)}</ul></div></Sheet>}
    {open === 'friends' && <Sheet title="Who lives here" onClose={() => setOpen(null)}><div className="body"><button className="round" onClick={() => setOpen(null)} aria-label="Close">×</button><h2>Who lives here</h2>
      <p>{next ? `${many} so far. ${next.at - count === 1 ? 'One more' : `${next.at - count} more`} until the next arrival.` : 'Everyone has moved in.'}</p>
      {next && <div className="bar"><i style={{ width: `${(count - prev) / (next.at - prev) * 100}%`, background: '#3f9a4f' }} /></div>}
      <ul className="friends">{MILESTONES.map(m => { const in_ = count >= m.at; return <li key={m.id} className={in_ ? '' : 'later'}><Portrait id={m.id} hidden={!in_} /><b>{in_ ? m.name : '?'}</b><small>{m.at === 1 ? '1 plant' : `${m.at} plants`}</small></li> })}</ul></div></Sheet>}
  </section>
}

export const Arrival = ({ who, onClose }) => <Sheet title={`${who.name} has arrived`} onClose={onClose}><div className="body arrival"><Portrait id={who.id} /><h2>{who.name}</h2><p>{who.says}</p><small>{who.at === 1 ? 'For your first plant in the garden.' : `For ${who.at} plants in the garden.`}</small><div className="foot"><button className="solid" autoFocus onClick={onClose}>Welcome</button></div></div></Sheet>
