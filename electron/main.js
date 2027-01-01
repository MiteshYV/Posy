import { app, BrowserWindow, ipcMain, nativeTheme, shell } from 'electron'
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { empty, have, merge, missing } from '../src/model.js'
import { newCode, open, PORT, seal } from '../src/seal.js'

const here = dirname(fileURLToPath(import.meta.url))
if (process.env.POSY_DATA) app.setPath('userData', process.env.POSY_DATA)
const file = n => join(app.getPath('userData'), n)

const readJson = (n, fallback) => {
  if (!existsSync(file(n))) return fallback
  try { return JSON.parse(readFileSync(file(n), 'utf8')) }
  catch { renameSync(file(n), file(`${n}.unreadable-${Date.now()}`)); return fallback } // never overwrite a damaged file
}
const writeJson = (n, v) => {
  mkdirSync(app.getPath('userData'), { recursive: true })
  writeFileSync(file(n + '.tmp'), JSON.stringify(v), { mode: 0o600 })
  renameSync(file(n + '.tmp'), file(n))
}

let state, link, win, server
// Takes changed records from the window or the phone. Each photo is its own file.
const absorb = patch => {
  state = merge(state, patch)
  for (const id of Object.keys(patch.photos ?? {})) if (/^[\w-]{1,64}$/.test(id)) writeJson(`photos/${id}.json`, state.photos[id])
  writeJson('goals.json', { ...state, photos: {} })
}
const loadPhotos = () => {
  mkdirSync(file('photos'), { recursive: true })
  return Object.fromEntries(readdirSync(file('photos')).filter(n => n.endsWith('.json')).map(n => readJson(`photos/${n}`, null)).filter(Boolean).map(r => [r.id, r]))
}

const addresses = () => Object.entries(networkInterfaces())
  .flatMap(([name, l]) => l.filter(a => a.family === 'IPv4' && !a.internal).map(a => ({ name, a: a.address })))
  .sort((x, y) => y.name.startsWith('en') - x.name.startsWith('en')).map(x => x.a)
const linkInfo = error => ({ on: !!server, code: link.code, addresses: addresses(), error })

function serve() {
  return new Promise(done => {
    const s = createServer((req, res) => {
      const end = (code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)) }
      if (req.method !== 'POST' || req.url !== '/sync') return end(404, {})
      const parts = []
      let size = 0
      req.on('data', d => { size += d.length; if (size > 2e7) req.destroy(); else parts.push(d) })
      req.on('end', async () => {
        let theirs
        try { theirs = await open(link.code, 'up', JSON.parse(Buffer.concat(parts))) } catch { return end(403, {}) }
        const before = state, tell = patch => { absorb(patch); win?.webContents.send('changed', patch) }
        let reply
        if (theirs.have) reply = { ...missing(before, theirs.have), have: have(before) }
        else if (theirs.put) { tell(theirs.put); reply = { ok: true } }
        else { tell(theirs); reply = { ...state, photos: {} } } // phone still on version 1.0
        end(200, await seal(link.code, 'down', reply))
      })
    })
    s.once('error', e => done(e.code === 'EADDRINUSE' ? 'Another app is using the sync port.' : e.message))
    s.listen(PORT, '0.0.0.0', () => { server = s; done() })
  })
}

ipcMain.handle('load', () => state)
ipcMain.handle('save', (_, s) => absorb(s))
ipcMain.handle('link', async (_, on) => {
  let error
  if (on === true && !server) error = await serve()
  if (on === false && server) { server.close(); server = null }
  if (on !== undefined && !error) { link.on = on; writeJson('link.json', link) }
  return linkInfo(error)
})
ipcMain.handle('new-code', () => { link.code = newCode(); writeJson('link.json', link); return linkInfo() })

function show() {
  if (win) return win.show()
  win = new BrowserWindow({
    width: 1180, height: 820, minWidth: 380, minHeight: 560, title: 'Posy',
    titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 18, y: 18 },
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#32102c' : '#ffc9d9',
    webPreferences: { preload: join(here, 'preload.cjs') }
  })
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', e => e.preventDefault())
  win.on('closed', () => { win = null })
  win.loadFile(join(here, '../dist/index.html'))
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', show)
  app.on('activate', show)
  // On the Mac the app stays in the Dock after its window closes, so sync keeps working.
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
  app.whenReady().then(async () => {
    state = merge(empty(), readJson('goals.json', null))
    state.photos = loadPhotos()
    link = { code: newCode(), on: false, ...readJson('link.json', {}) }
    writeJson('link.json', link)
    if (link.on) await serve()
    show()
  })
}
