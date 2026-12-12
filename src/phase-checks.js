// Capture the delivered HTML, not a test build. The harness advances the real
// browser's animation queue one frame at a time so each light is evaluated at
// the same age; only the clock is controlled. No production debug hooks.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const url=process.env.WALK_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href
const output=process.env.PROOF_DIR
const slugs=['square','hall','street','snow','forest','meadow','lake','outpost','academy']
const phases=['dawn','day','dusk','night']
const W=Number(process.env.W||888),H=Number(process.env.H||522)
const zones=process.env.PLACES?process.env.PLACES.trim().split(/\s+/).map(Number):slugs.map((_,i)=>i)
const refresh=process.argv.includes('--thumbnails')
const immediate=process.argv.includes('--instant')
const longShots=process.argv.includes('--vistas')
if(output)fs.mkdirSync(output,{recursive:true})
function save(name,data){
 if(output)fs.writeFileSync(path.join(output,name),data)
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-gl=angle']})
 try{
  const errors=[],all={},report=[]
  const page=await browser.newPage({viewport:{width:W,height:H},offline:url.startsWith('file:'),deviceScaleFactor:1,reducedMotion:immediate?'reduce':'no-preference'})
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('request',r=>{if(/^https?:/.test(r.url())&&r.url().split(/[?#]/)[0]!==url.split(/[?#]/)[0])errors.push(r.url())})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,600))}})
  page.setDefaultTimeout(120000)
  await page.addInitScript(()=>{
   let pending=[]
   window.requestAnimationFrame=f=>pending.push(f)
   window.advanceToFirstFrame=()=>{
    const callbacks=pending;pending=[]
    for(const f of callbacks)f(0)
   }
  })
  const segments=zones.map(i=>[i,slugs[i]])
  if(longShots)segments.push([6,'lake/reference'],[6,'lake/vista'],[4,'forest/vista'])
  // --instant uses the same public reduced-motion flow as the OS setting,
  // which disables long blends. V twice requests the highest particle budget.
  const regionPasses=segments.flatMap(([id,route])=>phases.map(phase=>[phase,id,route]))
  const order=immediate?regionPasses:phases.flatMap(phase=>segments.map(([id,route])=>[phase,id,route]))
  let lastHour='',lastRoute=''
  for(const [phase,id,route] of order){
    const slug=route.split('/')[0],lens=route.split('/')[1]||'walk'
    const key=route.replace('/','-')
    if(!lastRoute||!immediate&&lastHour!==phase){
     const entry=new URL(url)
     entry.searchParams.set('phase',phase);entry.searchParams.delete('cycle')
     entry.hash=route
     await page.goto(entry.href)
     if(immediate){await page.keyboard.press('v');await page.keyboard.press('v')}
    }else if(lastRoute!==route)await page.evaluate(r=>location.hash=r,route)
    await page.waitForFunction(([zone,lens])=>document.body.dataset.scene===zone&&document.body.dataset.lens===lens,[slug,lens],{polling:80})
    if(immediate){
     await page.evaluate(h=>{
      document.querySelector('#clock').click()
      document.querySelector('button[data-hour="'+h+'"]').click()
     },phase)
    }
    lastHour=phase;lastRoute=route
    const result=await page.evaluate(()=>{
     window.advanceToFirstFrame()
     const src=document.getElementById('world')
     const gl=src.getContext('webgl2')
     const down=(w,h)=>{
      const dst=document.createElement('canvas')
      dst.width=w;dst.height=h
      const ctx=dst.getContext('2d')
      ctx.imageSmoothingQuality='high'
      ctx.drawImage(src,0,0,w,h)
      return ctx
     }
     const sample=down(96,54).getImageData(0,0,96,54).data
     return {pixels:Array.from(sample),w:src.width,h:src.height,phase:document.body.dataset.phase,
      error:gl.getError(),filter:getComputedStyle(src).filter,raw:src.toDataURL('image/jpeg',.951).split(',')[1],
      thumb:down(395,232).canvas.toDataURL('image/jpeg',.896).split(',')[1]}
    })
    assert.deepEqual(errors,[]);assert.equal(result.filter,'none')
    assert.equal(result.phase,phase);assert.equal(result.error,0)
    assert.equal(result.w,W);assert.equal(result.h,H)
    const full=Buffer.from(result.raw,'base64')
    assert.ok(full.length>W*H*.018,route+' unexpected blank frame')
    save(key+'-'+phase+'.jpg',full)
    if(phase==='day'&&lens==='walk'){
     const thumb=Buffer.from(result.thumb,'base64')
     save(id+'-thumb.jpg',thumb)
     if(refresh)fs.writeFileSync(path.join(__dirname,id+'.jpg'),thumb)
    }
    const px=result.pixels
    let y=0
    for(let k=0;k<px.length;k+=4)y+=px[k]*.2126+px[k+1]*.7152+px[k+2]*.0722
    const luma=+(4*y/px.length).toFixed(2)
    ;(all[key]??={})[phase]={px,luma}
    console.log(key,phase,'luma',luma,'jpg',full.length)
  }
  // Compare actual WebGL pixels in the upper and lower portions separately:
  // a sky-only change or a recoloured UI should not pass as a day cycle.
  for(const [zone,sets] of Object.entries(all)){
   const delta={},luma={}
   for(const [i,a] of phases.entries()){
    luma[a]=sets[a].luma
    for(const b of phases.slice(i+1)){
     const A=sets[a].px,B=sets[b].px,sums=[0,0],n=A.length/2
     for(let k=0;k<A.length;k+=4){
      sums[+(k>=n)]+=Math.abs(A[k]-B[k])+Math.abs(A[k+1]-B[k+1])+Math.abs(A[k+2]-B[k+2])
     }
     const d=delta[a+'-'+b]=sums.map(x=>+(x*4/(n*3)).toFixed(2))
     assert.ok(Math.min(...d)>2,zone+' too little difference between '+a+' and '+b+': '+d)
    }
   }
   report.push({zone,luma,delta})
   assert.ok(luma.day>luma.night+9,zone+' day and night too similar')
  }
  save('phases.json',JSON.stringify(report,null,2))
  console.log('PASS · '+report.length*4+' WebGL frames; all six pairs compared per view, both halves')
 }finally{await browser.close()}
})()
