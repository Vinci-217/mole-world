// Real key and touch input against the shipped HTML, with no debug hooks.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const url=process.env.WALK_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href
const out=process.env.PROOF_DIR
if(out)fs.mkdirSync(out,{recursive:true})

async function visit(browser,touch){
 const page=await browser.newPage({isMobile:touch,hasTouch:touch,offline:url.startsWith('file:'),
   viewport:touch?{width:390,height:740}:{width:550,height:336}})
 const errors=[]
 const sensor=touch?await page.context().newCDPSession(page):null
 page.setDefaultTimeout(100000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
 page.on('request',r=>{if(/^https?:/.test(r.url())&&r.url().split('#')[0]!==url.split('#')[0])errors.push(r.url())})
 // The name wait distinguishes jumping to another viewpoint within one scene
 // from the prior frame still bearing the same scene's ready flag.
 const routes=touch?[
  ['hall','大厅入口','s','square'],
  ['outpost/3','铁闸之前','w','forest'],
  ['academy','开学日','s','meadow']
 ]:[
  ['meadow/2','花藤之门','w','outpost'],
  ['outpost/3','铁闸之前','w','forest'],
  ['forest/3','石门遗迹','w','lake'],
  ['lake','湖边木栈','s','meadow'],
  ['outpost','林前吊桥','s','meadow'],
  ['academy','开学日','s','meadow'],
  ['hall','大厅入口','s','square'],
  ['square/3','钟楼之下','w','hall'],
  ['snow/3','雪道与山门','w','forest']
 ]
 try{
  for(const [n,[from,name,key,to]] of routes.entries()){
   const test=(touch?'touch-':'key-')+from.replace('/','-')+'-'+to
   let move,stop
   try{
    if(n)await page.evaluate(h=>location.hash=h,from)
    else await page.goto(url+'#'+from)
    await page.waitForFunction(([s,c])=>document.body.dataset.ready===s&&document.querySelector('#name').textContent===c,[from.split('/')[0],from.includes('/')?name:'场景全景'])
    if(!n){
     assert.equal(await page.getAttribute('#music','aria-pressed'),'false')
     await page.locator('#music').click({force:true})
     await page.waitForFunction(()=>document.querySelector('#music').getAttribute('aria-pressed')==='true')
    }
    const old=await page.getAttribute('#music','title')
    if(touch){
     const b=await page.locator('#joy').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2
     const point=(type,dy)=>sensor.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:y+dy}]})
     await point('touchStart',0)
     move=()=>point('touchMove',key==='w'?-24:24)
     stop=()=>point('touchEnd')
    }else{
     await page.keyboard.down('Shift')
     move=()=>page.keyboard.down(key)
     stop=async()=>{await page.keyboard.up(key);await page.keyboard.up('Shift')}
    }
    await move()
    await page.waitForFunction(s=>location.hash==='#'+s&&document.body.dataset.ready===s,to)
    // A key repeat or continued drag must not move the newly arrived camera.
    await move()
    await page.waitForTimeout(540)
    await stop();stop=null
    assert.equal(await page.evaluate(()=>document.body.dataset.ready),to)
    assert.notEqual(await page.textContent('#name'),'自由漫步')
    assert.equal(await page.getAttribute('#music','aria-pressed'),'true')
    const title=await page.getAttribute('#music','title')
    assert.notEqual(title,old)
    assert.deepEqual(errors,[])
    console.log('PASS',test,title)
   }catch(e){
    if(stop)await stop()
    if(out)await page.screenshot({path:path.join(out,test+'-failed.png')})
    console.error(test,await page.evaluate(()=>[location.hash,document.querySelector('#name').textContent,document.querySelector('#nearby').textContent]),errors)
    throw e
   }
  }
 }finally{await page.close()}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-gl=angle']})
 try{
  if(!process.argv.includes('--touch-only'))await visit(browser,false)
  if(!process.argv.includes('--keys-only'))await visit(browser,true)
  console.log('PASS · stepping into circles, automatic gate, music changes, no return loop')
 }finally{await browser.close()}
})()
