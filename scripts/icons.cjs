// Draws the app icon and writes the Mac and Android sizes. Needs Playwright: node scripts/icons.cjs
const { chromium } = require('playwright'), { mkdirSync } = require('fs'), { join } = require('path')
const root = join(__dirname, '..'), res = join(root, 'android/app/src/main/res')
const petal = 'M0 0C-46-40-34-72 0-100C34-72 46-40 0 0Z'
const flower = `<path d="M0 20Q6 120 0 230" stroke="#2f7d3f" stroke-width="20" fill="none" stroke-linecap="round"/>
 <path d="M4 170C26 110 90 96 134 118C112 170 54 200 4 170Z" fill="#256b36"/>
 <g transform="scale(1.45)">${[0, 2, 4, 6, 1, 3, 5, 7].map(i => `<path d="${petal}" fill="${i % 2 ? '#f2442e' : '#bd1f1c'}" transform="rotate(${i * 45 + 22})"/>`).join('')}
 <circle r="26" fill="#3a0d2b"/><circle r="12" cx="-5" cy="-5" fill="#fff" opacity=".25"/></g>`
const svg = (size, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024" style="display:block">${body}</svg>`
const art = k => `<g transform="translate(512 ${512 - 48 * k}) scale(${k})">${flower}</g>`
const shelf = '<rect y="840" width="1024" height="190" fill="#b3123f"/><rect y="840" width="1024" height="22" fill="#d8305a"/>'
const mac = `<defs><clipPath id="c"><rect x="100" y="100" width="824" height="824" rx="186"/></clipPath></defs><g clip-path="url(#c)"><rect width="1024" height="1024" fill="#ffc9d9"/>${art(1.65)}<g transform="translate(0 -60)">${shelf}</g></g>`
const square = clip => `<defs><clipPath id="c">${clip}</clipPath></defs><g clip-path="url(#c)"><rect width="1024" height="1024" fill="#ffc9d9"/>${art(1.9)}</g>`
;(async () => {
  const b = await chromium.launch(), p = await b.newPage()
  const out = async (file, size, body) => {
    await p.setViewportSize({ width: size, height: size })
    await p.setContent(`<body style="margin:0;background:none">${svg(size, body)}`)
    await p.screenshot({ path: file, omitBackground: true })
  }
  mkdirSync(join(root, 'build'), { recursive: true })
  await out(join(root, 'build/icon.png'), 1024, mac)
  for (const [d, k] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
    const f = n => join(res, `mipmap-${d}`, n)
    await out(f('ic_launcher_foreground.png'), 108 * k, art(1.28))
    await out(f('ic_launcher.png'), 48 * k, square('<rect x="40" y="40" width="944" height="944" rx="200"/>'))
    await out(f('ic_launcher_round.png'), 48 * k, square('<circle cx="512" cy="512" r="480"/>'))
  }
  await b.close()
})()
