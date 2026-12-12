// Check the public navigation UI, never reaching into the scene or camera.
const assert=require('node:assert/strict'),{chromium}=require('playwright')
const {pathToFileURL}=require('node:url'),path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-gl=angle']})
 const base=process.env.WALK_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href
 try{
  const p=await browser.newPage({viewport:{width:624,height:376},offline:base.startsWith('file:'),deviceScaleFactor:1,reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
  p.setDefaultTimeout(100000)
  const ready=id=>p.waitForFunction(id=>document.body.dataset.ready===id,id)
  const check=async(mode,lens='walk')=>{await p.waitForFunction(([mode,lens])=>document.body.dataset.folio===mode&&document.body.dataset.lens===lens,[mode,lens]);console.log(await p.textContent('#name'),mode,lens)}
  const after=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
  const frame=async()=>p.evaluate(()=>document.getElementById('world').toDataURL('image/jpeg',.7).slice(2235,2888))
  await p.goto(base+'#lake')
  await ready('lake');await check('map')
  const home=await frame();assert.ok(home.length>100,'The WebGL frame is blank')
  await p.mouse.move(296,227);await p.mouse.down();await p.mouse.move(333,220,{steps:3});await p.mouse.up();await after();assert.notEqual(home,await frame())
  const left=await frame();await p.mouse.wheel(0,-188);await after();assert.notEqual(left,await frame())
  await p.locator('#folio').click();await check('eye');await after()
  await p.keyboard.press('q');await check('map')
  await p.keyboard.press('c');await check('eye','reference');await after()
  await p.keyboard.press('x');await check('eye','vista');await after()
  await p.keyboard.press('z');await check('eye');await after()
  await p.keyboard.press('q');await check('map');await after()
  await p.keyboard.press('3');await check('eye');await p.waitForFunction(()=>!document.querySelector('#points').hidden)
  assert.equal(await p.textContent('#name'),'灯塔与浅滩')
  await p.goto(base+'?view=walk#street');await ready('street');await check('eye')
  await p.keyboard.press('q');await check('map');await after()
  await p.setViewportSize({width:360,height:720});await after();await p.locator('#folio').click();await check('eye');await after()
  assert.deepEqual(errors,[])
  console.log('PASS · map pan/zoom, button + Q, C/X/Z, numeric close-up, ?view=walk, portrait toggle')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
