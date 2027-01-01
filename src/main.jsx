import { createRoot } from 'react-dom/client'
import '@fontsource/caprasimo/400.css'
import '@fontsource-variable/figtree'
import './style.css'
import App from './App.jsx'
import { settle } from './Motion.jsx'
import { platform, start } from './store.js'

document.documentElement.dataset.platform = platform
settle()
const root = createRoot(document.getElementById('root'))
start().then(() => root.render(<App />), e => {
  console.error(e)
  document.getElementById('root').textContent = 'Posy couldn’t open your saved goals. Quit and open it again.'
})
