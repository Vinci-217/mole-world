const { chromium } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')

async function run() {
 const [file, dir, ...places] = process.argv.slice(2)
 if (!file || !dir) throw Error('Usage: node capture.cjs index.html output-dir [view:time ...]')
 const W = Number(process.env.W) || 1040, H = Number(process.env.H) || 650
 const mobile = W <= 500
 const work = places.length ? places : ['bridge:day', 'stream:dream', 'friend:day', 'manor:gold']
 fs.mkdirSync(dir, { recursive: true })
 const args = process.env.WEBGL_SOFTWARE === '1'
  ? ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  : []
 const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args, chromiumSandbox: false })
 try {
  const p = await browser.newPage({ viewport: { width: W, height: H }, hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce', offline: true })
  p.setDefaultTimeout(90000)
  const problems = []
  p.on('pageerror', e => problems.push(e.message))
  p.on('console', m => { if (m.type() === 'error') problems.push(m.text().slice(0, 1000)) })
  p.on('request', r => { if (/^https?:/.test(r.url())) problems.push('External request: '+r.url()) })
  await p.addInitScript(() => {
   let frames = [], tick = 0
   window.requestAnimationFrame = f => { frames.push(f); return frames.length }
   window.paintForQA = () => {
    for (let j = 0; j < 3; j++) {
     const pending = frames; frames = []; tick += 16.667
     for (const f of pending) f(tick)
    }
    const view = document.querySelector('#world')
    return { state: { ...document.body.dataset }, frame: view.toDataURL('image/jpeg', .93).split(',')[1], gl: view.getContext('webgl2').getError() }
   }
  })
  for (const item of work) {
   const [spot, time = 'day'] = item.split(':')
   assert.match(spot, /^[a-z]+$/)
   assert.ok(['morning','day','gold','dream','night'].includes(time))
   const url = pathToFileURL(path.resolve(file))
   url.search = new URLSearchParams({ clean:'1', time, spot })
   url.hash = spot
   await p.goto(url.href)
   const shot = await p.evaluate(() => window.paintForQA())
   assert.equal(shot.state.ready, 'true')
   assert.equal(shot.state.view, spot)
   assert.equal(shot.state.time, time)
   assert.equal(shot.gl, 0)
   assert.deepEqual(problems, [])
   const jpg = Buffer.from(shot.frame, 'base64')
   assert.ok(jpg.length > 5000)
   fs.writeFileSync(path.join(dir, spot+'-'+time+'.jpg'), jpg)
   console.log(spot, time, W+'×'+H, 'camera', shot.state.x, shot.state.z, shot.state.yaw, 'WebGL OK', jpg.length, 'B')
  }
 } finally { await browser.close() }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
