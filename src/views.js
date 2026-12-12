// Rebuild the map from actual WebGL frames, not from external stills or concept art.
// Explicit --thumbnails writes 0.jpg … 8.jpg. Other modes only write to PROOF_DIR.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const slugs=['square','hall','street','snow','forest','meadow','lake','outpost','academy']
const out=process.env.PROOF_DIR,width=Number(process.env.W||1020),height=Number(process.env.H||598)
const thumbs=process.argv.includes('--thumbnails'),all=process.argv.includes('--all'),night=process.argv.includes('--night')
const selected=process.env.PLACES?process.env.PLACES.trim().split(/\s+/).map(Number):slugs.map((_,i)=>i)
if(!out&&!thumbs)throw Error('Choose a PROOF_DIR for exports, or --thumbnails to update the map')
if(out)fs.mkdirSync(out,{recursive:true})
const file=pathToFileURL(path.resolve(__dirname,'../index.html')).href
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:[
  '--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
  const errors=[]
  const page=await browser.newPage({viewport:{width,height},offline:true,deviceScaleFactor:1})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,700))})
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external: '+r.url())})
  page.setDefaultTimeout(110000)
  const settle=()=>page.waitForFunction(()=>!document.querySelector('#points').hidden&&document.querySelector('#world').width===innerWidth)
  const capture=async (i,view)=>{
   await settle()
   assert.deepEqual(errors,[])
   const data=await page.evaluate(makeThumb=>{
    const src=document.querySelector('#world')
    const draw=(w,h,q)=>{
     const c=document.createElement('canvas')
     c.width=w;c.height=h
     const g=c.getContext('2d')
     g.imageSmoothingQuality='high';g.filter=src.style.filter
     g.drawImage(src,0,0,w,h)
     return c.toDataURL('image/jpeg',q).split(',')[1]
    }
    return {full:draw(src.width,src.height,.951),small:makeThumb?draw(395,232,.883):null}
   },view==='map')
   const bytes=Buffer.from(data.full,'base64')
   assert.ok(bytes.length>width*height*.025,'unexpectedly uniform frame: '+slugs[i])
   if(out){
    fs.writeFileSync(path.join(out,i+(view==='map'?'':'-'+view)+'.jpg'),bytes)
    if(data.small)fs.writeFileSync(path.join(out,i+'-thumb.jpg'),Buffer.from(data.small,'base64'))
   }
   if(thumbs&&data.small)fs.writeFileSync(path.join(__dirname,i+'.jpg'),Buffer.from(data.small,'base64'))
   console.log(slugs[i],view,await page.textContent('#name'),bytes.length)
  }
  for(const [order,i] of selected.entries()){
   const slug=slugs[i]
   assert.ok(slug)
   if(!order)await page.goto(file+'#'+slug)
   else await page.evaluate(to=>location.hash=to,slug)
   await page.waitForFunction(k=>document.body.dataset.ready===k,slug)
   await capture(i,'map')
   // The default is now the full-scene camera. The numeric first
   // waypoint is a separate eye-level frame and still needs coverage.
   if(all)for(let n=1;n<=4;n++){
    await page.keyboard.press(String(n))
    await capture(i,n)
   }
   if(night){
    await page.evaluate(()=>document.querySelector('button[data-hour=night]').click())
    await page.waitForFunction(()=>document.querySelector('#clock').getAttribute('aria-label').includes('星夜'))
    await page.evaluate(()=>new Promise(resolve=>{
     let n=0,t=performance.now();function tick(){if(++n>7&&performance.now()-t>1150)resolve();else requestAnimationFrame(tick)}tick()
    }))
    await capture(i,'night')
    await page.evaluate(()=>document.querySelector('button[data-hour=day]').click())
   }
  }
  assert.deepEqual(errors,[])
  console.log('PASS · real WebGL views, offline')
 }finally{await browser.close()}
})()
