// Every plant in every phase. Handy when drawing a new one, and used for docs/images/plants.png.
import { createRoot } from 'react-dom/client'
import '@fontsource/caprasimo/400.css'
import '@fontsource-variable/figtree'
import { PHASES, sample } from '../src/growth.js'
import { PLANTS } from '../src/Plants.jsx'
import Vase from '../src/Vase.jsx'

const LOOK = { flower: [2, 3], bonsai: [3, 0], berries: [0, 2], succulent: [1, 1], cactus: [5, 2], monstera: [4, 3], lemon: [1, 1], mushroom: [0, 3] }
createRoot(document.getElementById('root')).render(<div id="chart">{Object.entries(PLANTS).map(([k, name]) => <section key={k}><h2>{name}</h2>
  {PHASES[k].map((n, i) => <figure key={n}><Vase plant={k} color={LOOK[k][0]} seed={LOOK[k][1]} items={[{ id: 0, p: sample(i) }]} label="" /><figcaption>{n}</figcaption></figure>)}</section>)}
  <style>{`:root{--cast:#3a0d2b2e}body{margin:0}#chart{width:1560px;padding:26px 30px 22px;box-sizing:border-box;background:#ffdbe5;color:#3a0d2b;font:600 15px 'Figtree Variable'}section{display:grid;grid-template-columns:150px repeat(10,1fr);align-items:end;gap:0 8px;padding:8px 0}
  h2{margin:0;align-self:center;font:400 25px/1.1 Caprasimo}figure{margin:0;text-align:center}svg{display:block;height:158px;margin:0 auto 7px;overflow:visible}`}</style></div>)
