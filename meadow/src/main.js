import * as T from 'three'
import {lens} from './lantern-light.js'
import {ground,wet,path,clear,block,blocks,clamp,lerp,trails} from './layout.js'
import {init as terrain} from './terrain.js'
import {init as orchard} from './orchard.js'
import {init as landmarks} from './landmarks.js'
import {init as flora} from './flora.js'
import {init as characters} from './characters.js'
import {init as fieldFX} from './field-fx.js'
import {init as music} from './music.js'

const $=s=>document.querySelector(s), body=document.body,canvas=$('#world'),dialog=$('#guidebook')
const {sin,cos,PI,exp,abs,min,max,hypot,atan2}=Math
const mobile=matchMedia('(any-pointer:coarse)').matches,reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'})
renderer.outputColorSpace=T.SRGBColorSpace
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.autoClear=true
const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.06,400)
camera.rotation.order='YXZ'
const sunLight=new T.DirectionalLight(0xffefcc,2.0),skyLight=new T.HemisphereLight(0xddefff,0xffe1a8,1.70)
sunLight.castShadow=true;sunLight.position.set(-36,50,20)
Object.assign(sunLight.shadow.camera,{left:-66,right:66,top:64,bottom:-64,near:.5,far:210})
sunLight.shadow.camera.updateProjectionMatrix()
sunLight.shadow.mapSize.setScalar(mobile?1536:2048)
sunLight.shadow.bias=-.00012;sunLight.shadow.normalBias=.028
sunLight.shadow.autoUpdate=false;sunLight.shadow.needsUpdate=true
// A diffuse bounce off the path fills front-facing cloth and wood while
// the directional key catches the sunward edges. It casts no extra shadow.
const bounce=new T.DirectionalLight(0xffefd7,.86)
bounce.position.set(-22,29,54)
scene.add(sunLight,skyLight,sunLight.target,bounce)
scene.fog=new T.FogExp2(0xc4e6e4,.012)
const getParam=k=>new URL(location.href).searchParams.get(k)
const clocks=['dawn','day','dusk','night'],timeLabels=['清晨','晴昼','晚霞','星夜']
const palette=[
 // zenith, horizon, distant hills, fog, sunlight, dome, earth, direct, ambient, daylight, night, sunset, density
 [0x4189bd,0xffe5b7,0x4d7d8a,0xabbab1,0xffd185,0xcbe7ff,0xffe2bf,3.08,1.34,.84,.064,.175,.0153,.84],
 [0x1e88c9,0xe7f6ee,0x27697a,0x8fbac1,0xffedc3,0xc7ebff,0xffe3b6,3.25,1.26,1,0,0,.0118,.89],
 [0x45448e,0xffbb76,0x4d496f,0xb89582,0xffa651,0xd4d5ff,0xe9a590,3.52,1.27,.69,.154,1,.0146,.85],
 [0x061037,0x526fa1,0x09244a,0x18355e,0x9fc4ff,0x86bcff,0x679bd6,1.31,.61,.075,1,0,.0142,.29]
]
const light={sky:new T.Color(),haze:new T.Color(),ridge:new T.Color(),source:new T.Vector3(),sun:1,night:0,dusk:0}
const colors=[light.sky,light.haze,light.ridge,scene.fog.color,sunLight.color,skyLight.color,skyLight.groundColor]
const clockPal=palette.map(row=>row.map((x,i)=>i<7?new T.Color(x):x))
let clock=max(0,clocks.indexOf(getParam('phase')||'day')),phase=clocks[clock],cycle=(getParam('cycle')==='1'),cycleElapsed=0
const sunPositions=[[-.133,.236,-.95],[-.253,.319,-.937],[.029,.243,-.958],[.171,.321,-.91]].map(v=>new T.Vector3(...v).normalize())
function showClock(){
 // Freeze the new shadow once per phase; don't rebuild a 2048² map while walking.
 light.source.copy(sunPositions[clock])
 // Low sun on the dome, elevated key over the valley so wide hills do
 // not shadow the full walking route. Their horizontal bearings agree.
 sunLight.position.copy(light.source)
 sunLight.position.y=[.56,.939,.535,.764][clock]
 sunLight.position.setLength(109)
 sunLight.shadow.needsUpdate=true
 phase=clocks[clock];body.dataset.phase=phase
 $('#time span').textContent=timeLabels[clock]
 $('#time').setAttribute('aria-label','当前'+timeLabels[clock]+'，切换时段')
 $('#time svg').innerHTML=[
  '<path d="M2 17h20M5 20h14M7 14a5 5 0 0110 0M12 3v3M4 6l2 2M20 6l-2 2"/>',
  '<circle cx="12" cy="12" r="4.3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  '<path d="M2 17h20M5 20h14M6 17a6 6 0 0112 0M12 2v5m-3-3 3 3 3-3"/>',
  '<path d="M20 15A9 9 0 019 3 9 9 0 1020 15Z"/><path d="M18 3v6m-3-3h6"/>'
 ][clock]
}
function tickClock(amt){
 const row=clockPal[clock]
 colors.forEach((v,i)=>v.lerp(row[i],amt))
 sunLight.intensity=lerp(sunLight.intensity,row[7],amt);skyLight.intensity=lerp(skyLight.intensity,row[8],amt)
 light.sun=lerp(light.sun,row[9],amt);light.night=lerp(light.night,row[10],amt);light.dusk=lerp(light.dusk,row[11],amt)
 scene.fog.density=lerp(scene.fog.density,row[12],amt)
 bounce.intensity=lerp(bounce.intensity,row[13],amt)
}
showClock();tickClock(1)
const player={x:0,z:24,y:ground(0,24),yaw:0,pitch:-.046,moving:false,speed:0}
let gesture
const enter=new Promise(resolve=>{gesture=resolve})
function start(e){
 if(!gesture||e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('#music,textarea,input,[contenteditable]')||e.key?.toLowerCase()==='m')return
 gesture(e);gesture=null
}
for(const event of ['pointerdown','keydown'])addEventListener(event,start,{capture:true})
let toastTimer
function toast(text,duration=2700){
 const n=$('#toast');n.textContent=text;n.hidden=false;clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>n.hidden=true,duration)
}
function shiftTime(manual=true){
 if(manual){cycle=false;cycleElapsed=0}
 clock=(clock+1)%4;showClock()
 if(reduced)tickClock(1)
 if(manual)toast(timeLabels[clock],1150)
}
// A tap on a moving object may direct the eye after it. The next physical
// gesture or step always gives camera control straight back to the visitor.
let follow=null,approach=''
function watch(target,duration=3.5){
 if(reduced)return
 follow={target,duration,age:0}
 approach=''
}
function look(dt){
 if(!follow)return
 const a=follow.age+=dt
 if(a>follow.duration||player.moving){follow=null;return}
 const [x,y,z]=follow.target(a),dx=x-player.x,dz=z-player.z,dy=y-player.y-1.64
 const diff=atan2(dx,-dz)-player.yaw,k=1-exp(-dt*4)
 player.yaw+=k*atan2(sin(diff),cos(diff))
 player.pitch=lerp(player.pitch,clamp(atan2(dy,hypot(dx,dz)),-.94,.94),k)
}
const sights=[]
function near(x,z,y,label,callback){const item={x,z,y,label,callback};sights.push(item);return item}
const env={T,scene,camera,renderer,ground,wet,path,clear,block,player,light,toast,near,watch,enter,sunLight,skyLight,mobile,reduced}
const modules=[terrain,orchard,landmarks,flora,characters,fieldFX,music].map(fn=>fn(env)).filter(Boolean).map(mod=>typeof mod==='function'?mod:mod.update?.bind(mod)).filter(Boolean)
const finish=lens(env)
const spots=[
 ['entry','花种坡',0,24,-.016,-.046],['vine','花藤门',-4.28,10.43,.05,.222],
 ['chime','风铃小屋',11.6,-4.86,.047,.358],['tree','许愿树',-19.88,-4.75,-.006,.079],
 ['mill','溪畔水车',-37.32,-5.75,-.416,.165],['ridge','望风台',33.4,-26.85,.095,.25],
 ['glass','花房',27.7,25.15,1.68,.11],['stream','浅水桥',-20.13,24,-1.545,-.184],
 ['north','远山草甸',5,-38.64,.036,.247],['ring','回音坡',-13.62,34.88,-2.9,.18]
]
let lastSpot='',currentSpot=0,nearby=null,mode='walk',pan=0,tilt=.515,zoom=0
const downs=new Set(),pointers=new Map()
let padX=0,padY=0,padID=-1,motion=0
const value=x=>typeof x==='function'?x():x
function resetInput(){
 downs.clear();pointers.clear();padX=padY=0;padID=-1;$('#joy i').style.transform='none';player.moving=false;player.speed=0
}
function changeMode(bird=false){
 follow=null;approach='';mode=bird?'aerial':'walk';body.dataset.mode=mode;pan=0;zoom=0;tilt=.55
 $('#bird span').textContent=bird?'漫步':'俯瞰';$('#bird').setAttribute('aria-pressed',String(bird))
 $('#bird').setAttribute('aria-label',bird?'回到漫步':'俯瞰花海')
 $('#bird').title=(bird?'回到漫步':'俯瞰花海')+' · Q'
 $('#poi').hidden=true
}
function jump(i,notice=true){
 const place=spots[i]||spots[0], [id,title,x,z,a,p]=place
 resetInput();changeMode()
 Object.assign(player,{x,z,y:ground(x,z),yaw:(id==='entry'&&innerWidth/innerHeight<.74?.155:a),pitch:p})
 motion=0;approach=id;lastSpot=id;currentSpot=spots.indexOf(place);body.dataset.spot=id;$('#where').textContent=title
 if(notice)toast(title,1120)
 if(dialog.open)dialog.close()
}
function updateProximity(){
 let best=1e6,id=-1
 for(let i=0;i<spots.length;i++){
  const q=spots[i],d=hypot(player.x-q[2],player.z-q[3])
  if(d<best){best=d;id=i}
 }
 const [key,title]=spots[id]
 if(key!==lastSpot){
  currentSpot=id;lastSpot=key;$('#where').textContent=title;body.dataset.spot=key
 }
 best=3.72;nearby=null
 if(mode==='walk')for(const a of sights){
  const d=hypot(value(a.x)-player.x,value(a.z)-player.z)
  if(d<best){best=d;nearby=a}
 }
 const label=nearby?value(nearby.label):''
 if(label!==$('#poi').textContent)$('#poi').textContent=label
 $('#poi').hidden=!label
}
function interact(){
 if(nearby&&mode==='walk')nearby.callback?.()
}
function drawMap(){
 const map=$('#map'),g=map.getContext('2d'),w=530,h=352
 g.setTransform(2,0,0,2,0,0)
 g.fillStyle='#c8dea2';g.fillRect(0,0,w,h)
 const X=x=>x*4.36+265,Y=z=>z*2.96+176
 const line=(nodes,c,size)=>{
  g.beginPath();g.lineWidth=size;g.lineJoin='round';g.lineCap='round';g.strokeStyle=c
  for(const [x,z] of nodes)g.lineTo(X(x),Y(z))
  g.stroke()
 }
 for(let j=0;j<74;j++){
  const x=sin(j*3.67)*51.5,z=cos(j*1.03)*49.8
  if(path(x,z)<4.3)continue
  g.fillStyle=j%2?'#b2ce81':'#b7d58a';g.beginPath();g.ellipse(X(x),Y(z),8+2*sin(j),6,0,0,PI*2);g.fill()
 }
 const riverline=[]
 for(let z=-62;z<=62;z++)riverline.push([-29+4.4*sin(z*.078-.73)+1.2*sin(z*.194),z])
 line(riverline,'#e6e7bd',20);line(riverline,'#73bcbb',16)
 for(const route of trails){const pts=route.getSpacedPoints(128).map(v=>[v.x,v.z]);line(pts,'#e8c283',7);line(pts,'#f8deaa',4)}
 g.textAlign='center';g.textBaseline='middle';g.font='bold 13px system-ui'
 for(let i=0;i<spots.length;i++){
  const [,label,x,z]=spots[i]
  g.beginPath();g.fillStyle=i===currentSpot?'#8b4a23':'#456850';g.arc(X(x),Y(z),12,0,2*PI);g.fill()
  g.fillStyle='#fff6d5';g.fillText(i+1,X(x),Y(z)+.3)
 }
 const x=X(player.x),z=Y(player.z)
 g.save();g.translate(x,z);g.rotate(player.yaw)
 g.beginPath();g.moveTo(0,-15);g.lineTo(6,7);g.lineTo(0,4);g.lineTo(-6,7);g.closePath()
 g.strokeStyle='white';g.lineWidth=2.4;g.stroke();g.fillStyle='#d75b30';g.fill()
 g.restore()
}
function guide(){
 if(dialog.open){dialog.close();return}
 resetInput();drawMap();const menu=$('#destinations');menu.replaceChildren()
 spots.forEach(([id,label],i)=>{
  const b=document.createElement('button');b.dataset.id=id;b.innerHTML='<b>'+(i+1)+'</b>'+label
  if(currentSpot===i)b.className='here'
  b.onclick=()=>jump(i);menu.append(b)
 })
 dialog.showModal()
}
$('#map').addEventListener('click',e=>{
 const r=e.target.getBoundingClientRect(),scale=min(r.width/530,r.height/352)
 const x=265+(e.clientX-r.left-r.width*.5)/scale,y=176+(e.clientY-r.top-r.height*.5)/scale
 const pos=spots.findIndex(q=>hypot(q[2]*4.36+265-x,q[3]*2.96+176-y)<18)
 if(pos>=0)jump(pos)
})
const joy=$('#joy')
function stick(e){
 const r=joy.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
 const d=max(r.width*.34,hypot(x,y));padX=x/d;padY=-y/d
 joy.firstElementChild.style.transform='translate('+(padX*r.width*.28)+'px,'+(-padY*r.height*.28)+'px)'
}
joy.addEventListener('pointerdown',e=>{joy.setPointerCapture(e.pointerId);padID=e.pointerId;stick(e)})
joy.addEventListener('pointermove',e=>{if(e.pointerId===padID)stick(e)})
function stopStick(e){if(e.pointerId===padID){padID=-1;padX=padY=0;joy.firstElementChild.style.transform='none'}}
for(const k of ['pointerup','pointercancel','lostpointercapture'])joy.addEventListener(k,stopStick)
canvas.addEventListener('pointerdown',e=>{
 follow=null;approach='';canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])
})
const pinch=()=>{
 const [a,b]=pointers.values();return hypot(a[0]-b[0],a[1]-b[1])
}
function magnify(delta){zoom=clamp(zoom+delta,-24,24)}
canvas.addEventListener('pointermove',e=>{
 const old=pointers.get(e.pointerId)
 if(!old)return
 const gap=pointers.size===2?pinch():0
 pointers.set(e.pointerId,[e.clientX,e.clientY])
 if(gap){magnify((gap-pinch())*.14);return}
 const dx=e.clientX-old[0],dy=e.clientY-old[1],f=.0041*(mobile?1.27:1)
 if(mode==='aerial'){pan-=dx*f;tilt=clamp(tilt+dy*f,.18,1.44)}
 else{player.yaw-=dx*f;player.pitch=clamp(player.pitch+dy*f,-1.13,1.19)}
})
for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,e=>pointers.delete(e.pointerId))
canvas.addEventListener('wheel',e=>{e.preventDefault();magnify(e.deltaY*.055)},{passive:false})
function photo(){
 const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download=spots[currentSpot][1]+'·'+timeLabels[clock]+'.png';a.click()
}
function screen(){
 if(document.fullscreenElement)document.exitFullscreen?.()
 else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>toast('这个窗口暂时不能全屏'))
 else toast('这个浏览器暂时不能全屏')
}
$('#guide').onclick=guide;$('#home').onclick=()=>jump(0);$('#bird').onclick=()=>changeMode(mode!=='aerial')
$('#time').onclick=()=>shiftTime();$('#photo').onclick=photo;$('#fullscreen').onclick=screen
$('#close').onclick=()=>dialog.close();$('#poi').onclick=interact
const shortcuts={q:()=>changeMode(mode!=='aerial'),p:photo,t:()=>shiftTime(),e:interact,h:()=>body.classList.toggle('hide'),g:guide,r:()=>jump(0),f:screen,escape:()=>body.classList.remove('hide')}
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,textarea,[contenteditable]'))return
 const k=e.key.toLowerCase()
 if(dialog.open){if(k==='g'&&!e.repeat)dialog.close();return}
 if(shortcuts[k]){if(!e.repeat)shortcuts[k]();return}
 if(/^\d$/.test(k)){if(!e.repeat)jump(k==='0'?9:Number(k)-1);return}
 if(['w','a','s','d','shift','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){
  e.preventDefault();downs.add(k)
 }
})
addEventListener('keyup',e=>downs.delete(e.key.toLowerCase()))
addEventListener('blur',resetInput)
function attempt(x,z){
 const px=player.x,pz=player.z
 if(abs(x)>55||abs(z)>55)return false
 if(wet(x,z))return false
 for(const [a,b,r] of blocks){
  const d=(x-a)**2+(z-b)**2
  if(d<(r+.15)**2&&d<(px-a)**2+(pz-b)**2)return false
 }
 player.x=x;player.z=z;return true
}
function movement(dt){
 const key=k=>Number(downs.has(k))
 let x=padX+key('d')+key('arrowright')-key('a')-key('arrowleft'),z=padY+key('w')+key('arrowup')-key('s')-key('arrowdown')
 const d=hypot(x,z),norm=max(1,d),s=(key('shift')?7.5:4.25)*dt
 if(d>.08){
  if(mode==='aerial')changeMode()
  x*=s/norm;z*=s/norm
  const a=player.yaw,h=x*cos(a)+z*sin(a),k=x*sin(a)-z*cos(a)
  const px=player.x,pz=player.z
  const steps=max(1,Math.ceil(hypot(h,k)/.09))
  for(let j=0;j<steps;j++){
   const u=h/steps,v=k/steps
   if(!attempt(player.x+u,player.z+v)){
    if(!attempt(player.x+u,player.z))attempt(player.x,player.z+v)
   }
  }
  player.speed=hypot(player.x-px,player.z-pz)/max(.001,dt)
  player.moving=player.speed>.05
  motion+=player.speed*dt*2.21
 }else{player.moving=false;player.speed=0}
 player.y=lerp(player.y,ground(player.x,player.z),1-exp(-dt*19))
 if(approach==='chime')player.pitch=lerp(.358,-.165,clamp((-4.86-player.z)/8.2,0,1))
 if(approach==='glass')player.pitch=lerp(.11,-.092,clamp((player.x-27.7)/7.7,0,1))
 look(dt)
}
let width=0,height=0,currentRes=1
function resize(){
 width=max(1,innerWidth);height=max(1,innerHeight)
 camera.aspect=width/height
 renderer.setDrawingBufferSize(width,height,min(1.75,devicePixelRatio,sqrtArea())*currentRes)
 finish.resize()
 camera.updateProjectionMatrix()
}
function sqrtArea(){return Math.sqrt((mobile?1160000:1940000)/(width*height))}
function positionCamera(){
 const wide=camera.aspect
 if(mode==='aerial'){
  const d=(wide<.91?74:53)+zoom*.67,angle=pan+.127
  camera.position.set(-2+d*cos(tilt)*sin(angle),3.4+d*sin(tilt),-5+d*cos(tilt)*cos(angle))
  camera.lookAt(-2,3.4,-5)
  camera.fov=wide<.91?69:53
 }else{
  const bob=player.moving&&!reduced?sin(motion)*.026:0
  const y=player.y+1.64+bob
  camera.position.set(player.x,y,player.z)
  camera.rotation.set(player.pitch,-player.yaw,0)
  camera.fov=(wide<.91?71:55)+zoom
 }
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
resize();addEventListener('resize',resize)
const hash=location.hash.slice(1).split('/')[0]
jump(max(0,spots.findIndex(([id])=>id===hash)),false)
// Optional deep link, not a forced cut. The map and shortcut still
// face directly over the boards; movement and drag stay fully live.
if(hash==='stream'&&getParam('look')==='river'){
 player.x=-22.4;player.z=23.83;player.y=ground(player.x,player.z)
 player.yaw=camera.aspect<.84?-.53:-.677
 player.pitch=-.192
}
if(getParam('view')==='aerial')changeMode(true)
if(!$('#music').hidden){
 const note=$('#audioHint')
 note.hidden=false
 enter.then(()=>note.hidden=true)
 $('#music').addEventListener('click',()=>note.hidden=true,{once:true})
 addEventListener('keydown',e=>{if(e.key.toLowerCase()==='m')note.hidden=true})
}
let prev=performance.now(),t=0,first=true,slow=0,good=0,lost=false
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;$('#load').hidden=false;$('#load').style.opacity=1;$('#load').textContent='正在恢复画面…'})
canvas.addEventListener('webglcontextrestored',()=>{lost=false;first=true;sunLight.shadow.needsUpdate=true})
function render(now){
 const dt=clamp((now-prev)/1000,.001,.11);prev=now
 if(lost||document.hidden||dialog.open){requestAnimationFrame(render);return}
 if(dt>.052){slow++;good=0}else if(dt<.026){good++;slow=max(0,slow-1)}
 if(slow>12&&currentRes>.7){currentRes=.7;resize();slow=0}
 if(good>180&&currentRes<1){currentRes=1;resize();good=0}
 t+=dt
 if(cycle&&(cycleElapsed+=dt)>24){cycleElapsed=0;shiftTime(false)}
 tickClock(reduced?1:1-exp(-dt*1.7))
 movement(dt);positionCamera();updateProximity()
 const frame={t,dt,sun:light.sun,night:light.night,phase,wind:.84+.24*sin(t*.45),player,camera,light}
 for(const update of modules)update(frame)
 finish.draw()
 if(first){
  first=false;body.dataset.ready='meadow';$('#load').style.opacity=0
  setTimeout(()=>{if(!lost)$('#load').hidden=true},660)
 }
 requestAnimationFrame(render)
}
requestAnimationFrame(render)
