// Browser checks for the shipped file; require Playwright as in checks.js.
// The test never fetches the player archives or writes test tracks to disk.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const path=require('node:path'),{pathToFileURL}=require('node:url')
const url=process.env.WALK_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href
function wav(name,quarterSeconds=2){
 const rate=16000,n=rate*quarterSeconds/4,b=Buffer.alloc(44+n*2)
 b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8)
 b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22)
 b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32)
 b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40)
 for(let j=0;j<n;j++)b.writeInt16LE(Math.round(1000*Math.sin(j*Math.PI*2*220/rate)),44+2*j)
 return {name,mimeType:'audio/wav',buffer:b}
}
const broken=name=>({name,mimeType:'audio/wav',buffer:Buffer.from('not an audio file')})
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-gl=angle']})
 try{
  const p=await browser.newPage({offline:url.startsWith('file:'),viewport:{width:320,height:640},hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.on('request',r=>{if(/^https?:/.test(r.url())&&r.url().split('#')[0]!==url.split('#')[0])errors.push(r.url())})
  p.setDefaultTimeout(120000)
  await p.addInitScript(()=>{
   // Keep costly graphics idle: this exercises real HTML, dialogs, file inputs,
   // browser decoding, scheduling, and storage, which don't depend on frames.
   window.requestAnimationFrame=()=>0
   const proto=AudioBufferSourceNode.prototype,start=proto.start
   window.notes=[]
   proto.start=function(...args){
    window.notes.push([this.buffer.duration,this.loop,this.context.state])
    return start.apply(this,args)
   }
  })
  const click=selector=>p.evaluate(s=>document.querySelector(s).click(),selector)
  const wait=(fn,arg)=>p.waitForFunction(fn,arg,{polling:100})
  const text=sel=>p.textContent(sel)
  const has=(selector,t)=>wait(([s,t])=>document.querySelector(s)?.textContent.includes(t),[selector,t])
  const notes=async n=>{
   await wait(n=>window.notes.length>=n,n)
   const list=await p.evaluate(()=>notes)
   assert.equal(list.length,n)
   assert.ok(list.every(([,loop,state])=>loop&&state==='running'))
   return list[n-1]?.[0]
  }
  const score='#score>.notice'
  const open=async()=>{
   await click('#chart')
   assert.equal(await p.locator('#grid button').count(),9)
   assert.ok(await p.evaluate(()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth+1}))
  }
  const choose=async(id,files)=>{
   const picker=p.waitForEvent('filechooser')
   await click(id)
   const selected=await picker
   assert.equal(selected.isMultiple(),Array.isArray(files))
   await selected.setFiles(files)
  }
  const reload=async()=>{
   await p.reload()
   await open()
   assert.equal(await p.getAttribute('#music','aria-pressed'),'false')
   await notes(0)
  }
  await p.goto(url+'#meadow')
  await open()
  await notes(0)
  await has('#nowTrack','内置原创')
  assert.ok((await p.getAttribute('#score .sources a','href')).includes('p=27'))
  assert.ok(await p.locator('#score .sources a[href$="/139.mp3"]').count())
  await choose('#chooseAudio',wav('<雨声>.wav'))
  assert.equal(await notes(1),.5)
  await has('#nowTrack','临时换曲')
  assert.ok((await p.innerHTML('#nowTrack')).includes('&lt;雨声&gt;'))
  await choose('#chooseAudio',broken('无法播放.wav'))
  await has(score,'无法播放')
  await has('#nowTrack','<雨声>.wav')
  await notes(1)
  await reload()
  await has('#nowTrack','内置原创')
  await choose('#chooseAudio',wav('随手一曲.wav'))
  await notes(1)
  await click('#rememberAudio')
  await has('#nowTrack','本机已存')
  await reload()
  await has('#nowTrack','随手一曲.wav')
  await notes(0)
  await click('#playAudio')
  assert.equal(await notes(1),.5)
  await click('#playAudio')
  await wait(()=>document.querySelector('#music').getAttribute('aria-pressed')==='false')
  const picks=()=>p.evaluate(()=>Array.from(document.querySelectorAll('[data-mix]'),s=>Number(s.value)))
  await choose('#batchAudio',[wav('BGM_131.wav'),wav('神秘花海.wav'),wav('139.wav'),wav('BGM_084.wav'),wav('BGM_017.wav'),wav('BGM_002flower.wav'),wav('BGM_001b.wav')])
  assert.deepEqual(await picks(),Array(9).fill(-1))
  assert.ok(await p.locator('#applyMix').isDisabled())
  await click('#cancelMix')
  assert.ok(await p.locator('#score .batch').isHidden())
  await choose('#batchAudio',[wav('BGM_017b.wav',3),wav('BGM_008.wav'),wav('BGM_001g.wav'),wav('拉姆學院.wav'),broken('神秘花海.wav'),wav('139.wav',4),wav('BGM_012.wav'),wav('BGM_003.wav'),wav('BGM_002.wav')])
  assert.deepEqual(await picks(),[-1,8,2,7,-1,4,0,6,-1])
  assert.ok(await p.evaluate(()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth+1}))
  await p.evaluate(()=>{const s=document.querySelector('[data-mix="0"]');s.value='5';s.dispatchEvent(new Event('change'))})
  await click('#saveMix');await click('#applyMix')
  await has(score,'已存到本机')
  await has(score,'神秘花海')
  await has(score,'保留原曲')
  await has('#nowTrack','随手一曲.wav')
  await notes(1)
  await reload()
  await has('#nowTrack','随手一曲.wav')
  assert.match(await p.getAttribute('#grid [data-scene="0"]','title'),/139.wav/)
  assert.match(await p.getAttribute('#grid [data-scene="6"]','title'),/017b.wav/)
  assert.match(await p.getAttribute('#grid [data-scene="8"]','title'),/内置原创/)
  await click('#clearAudio');await has(score,'已恢复')
  await has('#nowTrack','内置原创')
  await reload()
  await wait(()=>document.querySelector('#grid [data-scene="6"]').title.includes('017b.wav'))
  await has('#nowTrack','内置原创')
  await click('[data-scene="6"]')
  await wait(()=>document.body.dataset.scene==='lake')
  await p.keyboard.press('m')
  assert.equal(await notes(1),.75)
  await p.keyboard.press('t')
  await notes(1)
  await p.evaluate(()=>location.hash='square')
  assert.equal(await notes(2),1)
  await p.evaluate(()=>location.hash='lake')
  assert.equal(await notes(3),.75)
  await open()
  assert.ok((await p.getAttribute('#score .sources a','href')).includes('p=25'))
  await p.evaluate(()=>{IDBObjectStore.prototype.delete=()=>{throw new Error('simulated delete error')}})
  await click('#clearAudio');await has(score,'无法恢复')
  await has('#nowTrack','本机已存')
  await p.addInitScript(()=>{Object.defineProperty(window,'indexedDB',{get(){throw new Error('simulated storage refusal')}})})
  await reload()
  await choose('#chooseAudio',wav('手选.wav'))
  await notes(1)
  await click('#rememberAudio')
  await has(score,'保存失败');await has('#nowTrack','临时换曲')
  await choose('#batchAudio',[wav('BGM_017b.wav',3),broken('BGM_002.wav')])
  await click('#saveMix');await click('#applyMix')
  await has(score,'本机保存失败');await has(score,'城堡大厅')
  await has('#nowTrack','BGM_017b.wav')
  assert.equal(await notes(2),.75)
  assert.deepEqual(errors,[])
  console.log('PASS · local import, no autoplay, browser-only save/reload/clear, manual & exact matching, source links, 320px, scene changes, invalid media and storage refusal')
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
