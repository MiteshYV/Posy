// Retakes docs/images. Needs Playwright, and `npx vite --port 4185` running.
const { chromium } = require('playwright'), { join } = require('path')
const URL = 'http://localhost:4185', out = n => join(__dirname, '../docs/images', n)
;(async () => {
  const b = await chromium.launch()
  const open = async (o, mac) => {
    const c = await b.newContext({ deviceScaleFactor: 2, reducedMotion: 'reduce', locale: 'en-GB', ...o }), p = await c.newPage()
    p.on('pageerror', e => console.log('PAGE ERROR', e.message))
    await p.clock.setFixedTime(new Date(2027, 5, 18, 9, 41))
    await p.goto(URL + '/README.md')
    const state = await p.evaluate(async u => JSON.stringify((await import(u + '/scripts/demo.js')).demo()), URL)
    await p.addInitScript(([s, mac]) => {
      if (mac) window.posy = { load: async () => JSON.parse(s), save: async () => {}, onChanged() {}, link: async () => ({}) }
      else { const { photos, ...rest } = JSON.parse(s); localStorage['CapacitorStorage.goals'] = JSON.stringify(rest); localStorage['CapacitorStorage.photos'] = JSON.stringify(photos) }
    }, [state, mac])
    await p.goto(URL); await p.locator('.cell:visible, .todo li:visible').first().waitFor(); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500)
    return p
  }
  const raw = {}, shot = async (p, n) => { raw[n] = `data:image/png;base64,${(await p.screenshot()).toString('base64')}` }
  const mac = await open({ viewport: { width: 1180, height: 820 } }, true)
  await shot(mac, 'mac')
  const ph = await open({ viewport: { width: 390, height: 844 } })
  const top = y => ph.locator('.sheet').last().evaluate((e, y) => { e.scrollTop = y }, y), shut = () => ph.getByRole('button', { name: 'Close', exact: true }).click()
  const wait = () => ph.waitForTimeout(250)
  const tab = (p, n) => p.getByRole('tab', { name: n }).click()
  await shot(ph, 'todo'); await tab(ph, 'Shelf'); await wait(); await shot(ph, 'home')
  await ph.locator('.cell', { hasText: 'Read 24' }).click(); await top(215); await wait(); await shot(ph, 'books'); await shut()
  await ph.locator('.cell', { hasText: 'sketching' }).click(); await top(200); await wait(); await shot(ph, 'challenge'); await shut()
  await ph.locator('.cell', { hasText: 'No soda' }).click(); await top(0); await wait(); await shot(ph, 'soda'); await shut()
  const dk = await open({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' }); await tab(dk, 'Shelf'); await dk.waitForTimeout(250); await shot(dk, 'dark')
  for (const n of ['mac', 'home']) require('fs').writeFileSync(join(__dirname, '../video/assets', `${n}.png`), Buffer.from(raw[n].split(',')[1], 'base64'))
  // framed pictures for the README
  const f = await (await b.newContext({ deviceScaleFactor: 2 })).newPage()
  const frame = async (file, w, html) => {
    await f.setViewportSize({ width: w, height: 800 })
    await f.setContent(`<style>body{margin:0;background:none}#r{display:flex;gap:26px;padding:14px 20px 34px;width:max-content}img{display:block}
      .p{padding:9px;border-radius:44px;background:#3a0d2b;box-shadow:0 12px 22px #3a0d2b40}.p img{width:280px;border-radius:36px}
      .m{position:relative;border-radius:14px;overflow:hidden;box-shadow:0 0 0 1px #3a0d2b55,0 14px 24px #3a0d2b40}.m img{width:1180px}.m i{position:absolute;top:19px;width:13px;height:13px;border-radius:50%}</style><div id="r">${html}</div>`)
    await f.waitForTimeout(200)
    await f.locator('#r').screenshot({ path: out(file), omitBackground: true })
  }
  const phone = n => `<div class="p"><img src="${raw[n]}"></div>`
  await frame('mac.png', 1300, `<div class="m"><img src="${raw.mac}"><i style="left:19px;background:#ff5f57"></i><i style="left:40px;background:#febc2e"></i><i style="left:61px;background:#28c840"></i></div>`)
  await frame('phones.png', 1700, ['todo', 'books', 'challenge', 'soda', 'dark'].map(phone).join(''))
  const gd = await open({ viewport: { width: 1280, height: 920 }, deviceScaleFactor: 1.5 })
  await gd.addInitScript(g => { localStorage['CapacitorStorage.goals'] = g }, await gd.evaluate(async u => JSON.stringify((await import(u + '/scripts/demo.js')).demoGarden()), URL))
  await gd.reload(); await gd.getByRole('tab', { name: 'Garden' }).click(); await gd.waitForTimeout(600); await gd.locator('.plot').screenshot({ path: out('garden.png') })
  const pl = await (await b.newContext({ deviceScaleFactor: 1.5, reducedMotion: 'reduce' })).newPage()
  await pl.setViewportSize({ width: 1560, height: 900 }); await pl.goto(URL + '/video/plants.html'); await pl.evaluate(() => document.fonts.ready); await pl.waitForTimeout(400)
  await pl.locator('#chart').screenshot({ path: out('plants.png') })
  await b.close()
})().catch(e => { console.log(e.message); process.exit(1) })
