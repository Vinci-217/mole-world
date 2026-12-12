import * as T from 'three'
import {seeded,lerp,clamp} from './layout.js'
import {maple} from './maple.js'
import {pilot} from './pilot.js'
const $=id=>document.getElementById(id),canvas=$('world'),state=document.body.dataset
const query=new URLSearchParams(location.search)
const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<720
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
const still=query.get('still')==='1'
if(query.get('clean')==='1')document.body.classList.add('clean')
let clear
function toast(text,duration=3200){
 const note=$('note');note.textContent=text;note.hidden=false
 clearTimeout(clear);clear=setTimeout(()=>note.hidden=true,duration)
}
function fail(text){
 state.ready='false'
 const boot=$('boot');boot.hidden=false;boot.querySelector('small').textContent=text
 if(!boot.querySelector('button')){
  const b=document.createElement('button');b.textContent='重新打开';b.onclick=()=>location.reload();boot.append(b)
 }
}
function start(){
 let renderer
 try{renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false})}
 catch(error){fail('场景需要 WebGL 2，请开启硬件加速，\n或使用新版 Safari / Chrome 重新打开。');return}
 renderer.outputColorSpace=T.SRGBColorSpace
 renderer.toneMapping=T.LinearToneMapping;renderer.toneMappingExposure=1
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 const camera=new T.PerspectiveCamera(55,1,.064,1100)
 let quality=1,previous=0,elapsed=0,frames=0,record=false,request=0,live=true
 let average=.016
 function resize(){
  const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
  camera.aspect=w/h;camera.updateProjectionMatrix()
  const ratio=Math.min(mobile?1.65:1.8,devicePixelRatio,Math.sqrt((mobile?1.18e6:3.0e6)/(w*h)))*quality
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)
 }
 resize();addEventListener('resize',resize)
 const scene=new T.Scene()
 const e={T,scene,camera,renderer,canvas,seeded,mobile,reduced,toast,...maple()}
 state.scene=e.id;state.ready='false';state.reduced=String(reduced)
 $('name').textContent=e.name;$('subtitle').textContent=e.subtitle
 const control=pilot(e)
 const chain=e.parts.map(f=>f(e)).filter(Boolean)
 const run=chain.map(f=>typeof f==='function'?f:f.update?.bind(f)).filter(Boolean)
 const prepare=chain.filter(f=>f.beforeRender)
 const finalPass=chain.find(f=>typeof f.render==="function")
 renderer.shadowMap.needsUpdate=true
 $('photo').onclick=()=>{record=true}
 function photo(){
  canvas.toBlob(blob=>{
   if(!blob){toast('照片未保存，请重试');return}
   const href=URL.createObjectURL(blob),a=document.createElement('a')
   a.href=href;a.download=e.name+'-'+(e.shots[state.view]?.label||e.subtitle)+'.png'
   a.click();setTimeout(()=>URL.revokeObjectURL(href),30000)
   toast('已生成无界面照片')
  },'image/png')
 }
 function frame(now){
  if(!live)return
  const raw=previous?(now-previous)*.001:0
  previous=now
  const dt=clamp(raw,0,.125)
  elapsed+=dt
  control.tick(dt)
  for(const fn of run)fn(still?0:elapsed,still?0:dt)
  for(const fn of prepare)fn.beforeRender()
  if(finalPass)finalPass.render()
  else renderer.render(scene,camera)
  if(record){record=false;photo()}
  state.frames=String(++frames)
  if(frames===1){
   $('boot').hidden=true;state.ready='true'
   state.triangles=String(renderer.info.render.triangles);state.draws=String(renderer.info.render.calls)
  }
  if(!still&&frames>35&&raw>0&&raw<1){
   average=lerp(average,Math.min(raw,.135),.04)
   if(frames%(average>.06?48:120)===0){
    const next=clamp(quality+(average>.047?-.105:average<.021?.075:0),.68,1)
    if(Math.abs(next-quality)>.001){quality=next;resize()}
   }
  }
  request=requestAnimationFrame(frame)
 }
 canvas.addEventListener('webglcontextlost',ev=>{
  ev.preventDefault();live=false;cancelAnimationFrame(request);fail('正在等待显卡恢复。')
 })
 canvas.addEventListener('webglcontextrestored',()=>{
  renderer.shadowMap.needsUpdate=true;resize();live=true;frames=0;previous=0;request=requestAnimationFrame(frame)
 })
 document.addEventListener('visibilitychange',()=>{previous=0})
 request=requestAnimationFrame(frame)
}
try{start()}catch(error){console.error(error);fail('场景载入失败，请刷新后再试。')}
