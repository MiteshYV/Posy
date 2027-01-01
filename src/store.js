import { Capacitor, CapacitorHttp } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { empty, have, isEmpty, merge, missing } from './model.js'
import { seal, open, PORT } from './seal.js'

const mac = window.posy // set by electron/preload.cjs
export const platform = mac ? 'mac' : Capacitor.isNativePlatform() ? 'android' : 'web'

// Preferences is native storage on Android and localStorage in a browser.
const read = async k => JSON.parse((await Preferences.get({ key: k })).value ?? 'null')
const write = (k, v) => Preferences.set({ key: k, value: JSON.stringify(v) })

// Photos are one file each, so adding a goal never rewrites them.
const inFile = platform === 'android'
const photoPath = id => `photos/${id}.json`
async function loadPhotos() {
  if (!inFile) return await read('photos') ?? {}
  const out = {}
  const { files } = await Filesystem.readdir({ path: 'photos', directory: Directory.Data }).catch(() => ({ files: [] }))
  for (const f of files) try {
    const r = JSON.parse((await Filesystem.readFile({ path: `photos/${f.name}`, directory: Directory.Data, encoding: Encoding.UTF8 })).data)
    out[r.id] = r
  } catch (e) { console.warn('Skipped a damaged photo', f.name, e) } // sync brings it back from the Mac
  return out
}
const savePhotos = changed => inFile
  ? Promise.all(Object.values(changed).map(r => Filesystem.writeFile({ path: photoPath(r.id), data: JSON.stringify(r), directory: Directory.Data, encoding: Encoding.UTF8, recursive: true })))
  : write('photos', state.photos)

let state = empty(), link = null, timer, busy = null
const subs = new Set()
let sync = { state: 'off' }
const emit = () => subs.forEach(f => f({ state, sync, link }))
const setSync = s => { sync = s; emit() }

export const subscribe = f => { subs.add(f); return () => subs.delete(f) }

export async function start() {
  if (mac) {
    state = merge(empty(), await mac.load())
    mac.onChanged(s => { state = merge(state, s); emit() })
  } else {
    state = merge(empty(), await read('goals'))
    state.photos = await loadPhotos()
    link = await read('link')
    if (link) syncNow()
    setInterval(() => { if (link && !document.hidden) syncNow() }, 20000)
    document.addEventListener('visibilitychange', () => { if (link && !document.hidden) syncNow() })
  }
  emit()
}

// Merges new records in and saves them.
async function take(patch) {
  state = merge(state, patch)
  if (mac) return mac.save(patch)
  if (Object.keys(patch.photos ?? {}).length) await savePhotos(patch.photos)
  await write('goals', { ...state, photos: {} })
}

// patch: { goals: [...], items: [...], logs: [...] }; records are whole, stamped here.
export function put(patch) {
  const t = Date.now(), next = empty()
  for (const k in patch) for (const r of patch[k]) next[k][r.id] = { ...r, t: Math.max(t, (state[k][r.id]?.t ?? 0) + 1) }
  take(next).catch(e => { console.error(e); alert('Posy couldn’t save that change. Check that your device has free space.') })
  emit()
  if (link) { clearTimeout(timer); timer = setTimeout(syncNow, 1200) }
}
export const get = () => state
export const photo = id => state.photos[id]?.data
export const uid = () => crypto.randomUUID()

// ---- phone side of sync
export async function connect(host, code) {
  link = { host, code }
  const ok = await syncNow()
  if (ok) await write('link', link)
  else link = null
  emit()
  return ok
}
export async function disconnect() { link = null; await Preferences.remove({ key: 'link' }); setSync({ state: 'off' }) }

export function syncNow() {
  return busy ??= run().finally(() => { busy = null })
}
async function ask({ host, code }, msg) {
  const res = await CapacitorHttp.post({
    url: `http://${host}:${PORT}/sync`, headers: { 'Content-Type': 'application/json' },
    data: await seal(code, 'up', msg), connectTimeout: 5000, readTimeout: 30000
  })
  if (res.status === 403) throw new Error('code')
  if (res.status !== 200) throw new Error(res.status)
  return open(code, 'down', typeof res.data === 'string' ? JSON.parse(res.data) : res.data)
}
async function run() {
  const to = link
  if (sync.state !== 'ok') setSync({ state: 'busy' })
  try {
    for (let round = 0; round < 500; round++) {
      const r = await ask(to, { have: have(state) })
      if (!r.send) { setSync({ state: 'error', why: 'Update Posy on your Mac to the same version as this phone.' }); return false }
      const mine = missing(state, r.have)
      if (!isEmpty(r.send)) { await take(r.send); emit() }
      if (!isEmpty(mine.send)) await ask(to, { put: mine.send })
      if (!r.more && !mine.more) break
    }
    setSync({ state: 'ok', at: Date.now() })
    return true
  } catch (e) {
    setSync({ state: 'error', why: e.message === 'code' ? 'The Mac didn’t accept that code.' : 'Can’t reach the Mac. Check that Posy is open there and both are on the same Wi-Fi.' })
    return false
  }
}
