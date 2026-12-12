// Optional release smoke test, run against the built file rather than dev
// modules. Needs Playwright + Chromium; the game itself has no Node runtime.
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')

const pageFile = path.resolve(process.argv[2] || path.join(__dirname, '../index.html'))
const output = process.env.CAPTURE && path.resolve(process.env.CAPTURE)
if (output) fs.mkdirSync(output, { recursive: true })
const route = [
  ['entry', '带小芽去散步'], ['vine', '摇落一阵花雨'], ['chime', '压一张花笺'],
  ['tree', '放飞萤火'], ['mill', '拨动水闸'], ['ridge', '追一阵山风'],
  ['glass', '轻触月光花'], ['stream', '放一盏莲花灯'], ['north', '放长纸鸢线'],
  ['ring', '拨动七支风竹']
]
async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  })
  try {
    const d = await browser.newPage({
      viewport: { width: 640, height: 390 }, reducedMotion: 'reduce', offline: true
    })
    const errors = []
    d.on('pageerror', e => errors.push(e.message))
    d.on('console', e => { if (e.type() === 'error') errors.push(e.text()) })
    d.on('request', r => { if (r.url().startsWith('http')) errors.push(r.url()) })
    // Deterministic walk steps independent of headless software raster speed.
    await d.addInitScript(() => {
      let pending = [], ms = 0
      window.requestAnimationFrame = f => pending.push(f)
      window.advance = () => {
        const queue = pending
        pending = []
        ms += 108
        queue.forEach(fn => fn(ms))
      }
    })
    await d.goto(pathToFileURL(pageFile).href)
    const next = async (n = 1) => d.evaluate(steps => {
      while (steps--) window.advance()
      return document.querySelector('#poi:enabled:not([hidden])')?.textContent || ''
    }, n)
    const shot = async id => {
      const data = await d.evaluate(() => {
        const c = document.querySelector('#world')
        return { code: c.getContext('webgl2').getError(), body: c.toDataURL('image/jpeg', .9).split(',')[1] }
      })
      assert.equal(data.code, 0)
      assert.ok(data.body.length > 6000)
      if (output) fs.writeFileSync(path.join(output, id + '.jpg'),Buffer.from(data.body, 'base64'))
    }
    await next()
    assert.deepEqual(errors, [])
    assert.equal(await d.getAttribute('body','data-ready'), 'meadow')
    await shot('entry-before')
    for (const [place,label] of route) {
      await d.keyboard.press('g')
      await d.evaluate(id => {
        const list = document.querySelectorAll('#destinations button')
        if (list.length !== 10) throw Error('Expected ten destinations')
        document.querySelector('#destinations [data-id="' + id + '"]').click()
      },place)
      let prompt = await next()
      assert.equal(await d.getAttribute('body','data-spot'), place)
      await d.keyboard.down('w')
      for (let i = 0; i < 24 && !prompt; i++) prompt = await next()
      await d.keyboard.up('w')
      assert.equal(prompt,label,place)
      await d.keyboard.press('e')
      await next(3)
      await shot(place)
      console.log('OK',place,prompt)
    }
    await d.keyboard.press('r')
    for (const phase of ['dusk','night','dawn','day']) {
      await d.keyboard.press('t')
      await next()
      assert.equal(await d.getAttribute('body','data-phase'), phase)
      await shot(phase)
    }
    await d.keyboard.press('q')
    await next()
    assert.equal(await d.getAttribute('body','data-mode'),'aerial')
    await shot('aerial')
    await d.keyboard.press('q')
    await d.setViewportSize({ width: 350, height: 728 })
    await d.keyboard.press('r')
    await next(2)
    const overflow = await d.evaluate(() => {
      const rect = s => document.querySelector(s).getBoundingClientRect()
      return rect('nav').left < rect('header').right || rect('#joy').right > rect('#bar').left
    })
    assert.equal(overflow,false)
    await shot('portrait')
    await d.keyboard.press('g')
    assert.equal(await d.evaluate(()=>document.querySelector('dialog').open),true)
    await d.keyboard.press('Escape')
    assert.deepEqual(errors, [])
    console.log('OK: ten landmarks, four light presets, aerial, portrait, no external network or WebGL errors.')
  } finally { await browser.close() }
}
run().catch(e => { console.error(e); process.exitCode=1 })
