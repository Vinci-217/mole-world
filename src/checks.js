const {chromium}=require('playwright');
(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
let page=await browser.newPage({viewport:{width:+process.argv[2]||1060,height:+process.argv[3]||638}})
page.on('pageerror',e=>console.error(e));page.on('console',m=>console.log(m.text().slice(0,500)))
await page.goto('http://localhost:3000/walk/')
await page.waitForTimeout(400)
for(let s of process.argv.slice(4)){
 await page.evaluate(k=>window.show(...k),s.split('-').map(Number))
 await page.screenshot({path:s+'.png',timeout:50000})
}
}finally{await browser.close()}})()
