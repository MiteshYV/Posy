// Renders video/ to docs/posy.mp4 and docs/images/posy.gif. Needs ffmpeg, Playwright, and `npx vite --port 4185` running.
// `node scripts/film.cjs 2 9 15` saves those seconds as stills in the work folder instead.
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), { mkdirSync, rmSync } = require('fs'), { join } = require('path')
const FPS = 30, LENGTH = 26, root = join(__dirname, '..'), work = join(require('os').tmpdir(), 'posy-film'), stills = process.argv.slice(2).map(Number)
;(async () => {
  if (!stills.length) rmSync(work, { recursive: true, force: true })
  mkdirSync(work, { recursive: true })
  const b = await chromium.launch(), frames = stills.length ? stills.map(s => s * FPS) : [...Array(LENGTH * FPS).keys()], jobs = 4
  await Promise.all([...Array(jobs).keys()].map(async j => {
    const p = await b.newPage({ viewport: { width: 1920, height: 1080 } })
    p.on('pageerror', e => console.log('PAGE ERROR', e.message))
    await p.goto('http://localhost:4185/video/'); await p.waitForFunction(() => window.ready); await p.evaluate(() => window.ready)
    await p.evaluate(async () => { for (const t of [1, 10, 15, 19, 24]) { window.seek(t); await Promise.all([...document.images].map(i => i.decode())) } })
    for (const f of frames.filter((_, i) => i % jobs === j)) {
      await p.evaluate(t => window.seek(t), f / FPS)
      await p.screenshot({ path: join(work, stills.length ? `still-${f / FPS}.png` : `${String(f).padStart(5, '0')}.jpg`), ...(!stills.length && { type: 'jpeg', quality: 96 }) })
    }
  }))
  await b.close()
  if (stills.length) return console.log(work)
  const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(work, '%05d.jpg'), ...a])
  ff('-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(root, 'docs/posy.mp4'))
  ff('-vf', 'fps=15,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', join(root, 'docs/images/posy.gif'))
})().catch(e => { console.log(e.message); process.exit(1) })
