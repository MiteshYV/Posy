// Encrypts what travels between phone and Mac on the home network. The pairing
// code is the key, so a device without it can neither read nor change goals.
export const PORT = 47127
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const enc = new TextEncoder(), dec = new TextDecoder()
const keys = new Map()

export const newCode = () => {
  let out = ''
  while (out.length < 12) for (const b of crypto.getRandomValues(new Uint8Array(24)))
    if (b < 248 && out.length < 12) out += ABC[b % 31]
  return out
}
export const tidy = c => c.toUpperCase().replace(/[^A-Z0-9]/g, '')
export const pretty = c => c.replace(/(.{4})(?=.)/g, '$1 ')

const keyFor = code => {
  if (!keys.has(code)) keys.set(code, (async () => {
    const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey'])
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', iterations: 200000, salt: enc.encode('posy-sync-1') },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  })())
  return keys.get(code)
}
const b64 = u => { let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s) }
const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0))

// `way` is "up" (phone to Mac) or "down", so a reply can't be replayed as a request.
export async function seal(code, way, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const body = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(way) }, await keyFor(code), enc.encode(JSON.stringify(data)))
  return { iv: b64(iv), body: b64(new Uint8Array(body)) }
}
export async function open(code, way, msg) {
  const raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(msg.iv), additionalData: enc.encode(way) }, await keyFor(code), un64(msg.body))
  return JSON.parse(dec.decode(raw))
}
