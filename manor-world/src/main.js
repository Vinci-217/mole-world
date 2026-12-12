import * as T from 'three'
import {seeded,lerp,clamp} from './layout.js'
import {rooms,home,lookup,createPlace} from './registry.js'
import {createSoundstage} from './audio.js'
import {pilot} from './pilot.js'
import {crossings} from './portals.js'

const $=id=>document.getElementById(id),canvas=$('world'),state=document.body.dataset
const audio=createSoundstage()
const query=new URLSearchParams(location.search)
const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<720
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
const still=query.get('still')==='1'
if(query.get('clean')==='1')document.body.classList.add('clean')
let timer
function toast(text,duration=2850){
 const note=$('note');note.textContent=text;note.hidden=false
 clearTimeout(timer);timer=setTimeout(()=>note.hidden=true,duration)
}
function fail(text){
 state.ready='false';$('fade').hidden=true
 const boot=$('boot');boot.hidden=false;boot.querySelector('small').textContent=text
 if(!boot.querySelector('button')){
  const b=document.createElement('button');b.textContent='重新打开';b.onclick=()=>location.reload();boot.append(b)
 }
}
function address(){
 const url=new URL(location.href)
 // Some hosts restrict changing file: query parameters. A hash-only form
 // keeps both the scene and viewpoint shareable in that case, too.
 const parts=url.hash.slice(1).split('/')
 const id=parts.length>1?parts[0]:url.searchParams.get('world')
 return {id:lookup(id).id,shot:parts.at(-1)||'gate'}
}
function writeAddress(id,shot,add=false){
 const url=new URL(location.href)
 url.searchParams.set('world',id);url.hash=shot
 const method=add?'pushState':'replaceState'
 try{history[method]({id,shot},'',url)}
 catch{
  const fragment='#'+id+'/'+shot
  try{history[method]({id,shot},'',fragment)}
  catch{if(location.hash!==fragment)location.hash=fragment}
 }
}
function unload(w){
 if(!w)return
 // Collect before custom parts detach their reflection targets or lights.
 const geo=new Set(),mats=new Set(),tex=new Set(),unique=new Set()
 const keep=t=>{if(t?.isTexture&&!t.isRenderTargetTexture)tex.add(t)}
 keep(w.e.scene.environment);keep(w.e.scene.background)
 w.e.scene.traverse(o=>{
  if(o.geometry)geo.add(o.geometry)
  if(o.isInstancedMesh||o.isBatchedMesh||o.isLight)unique.add(o)
  if(o.material)for(const m of [].concat(o.material,o.customDepthMaterial||[],o.customDistanceMaterial||[]))mats.add(m)
 })
 for(const m of mats){
  Object.values(m).forEach(keep)
  for(const u of Object.values(m.uniforms||{}))keep(u.value)
 }
 w.input.dispose()
 for(const f of w.chain)if(typeof f.dispose==='function')f.dispose()
 for(const o of unique)o.dispose?.()
 for(const set of [tex,mats,geo])for(const o of set)o.dispose()
 w.e.grain?.dispose?.();w.e.scene.clear()
 w.e.renderer.renderLists.dispose()
}
function start(){
 let renderer
 try{renderer=new T.WebGLRenderer({canvas,antialias:!mobile,powerPreference:'high-performance',alpha:false})}
 catch(error){fail('场景需要 WebGL 2，请开启硬件加速，\n或使用新版 Safari / Chrome 重新打开。');return}
 const camera=new T.PerspectiveCamera(55,1,.064,1100)
 let quality=1,previous=0,elapsed=0,frames=0,record=false,request=0,live=true
 let average=.016,w=null,transit=null,queued=null,visits=0
 function resize(){
  const width=Math.max(1,innerWidth),height=Math.max(1,innerHeight)
  camera.aspect=width/height;camera.updateProjectionMatrix()
  const scale=Math.min(mobile?1.65:1.8,devicePixelRatio,Math.sqrt((mobile?1.18e6:3.0e6)/(width*height)))*quality
  renderer.setPixelRatio(scale);renderer.setSize(width,height,false)
 }
 resize();addEventListener('resize',resize)
 state.ready='false';state.reduced=String(reduced);state.transit='idle'
 function mount(id,shot){
  clearTimeout(tipTimer);$('roadsButton').classList.remove('beacon')
  unload(w);w=null
  renderer.setRenderTarget(null)
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.toneMapping=T.LinearToneMapping;renderer.toneMappingExposure=1
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
  renderer.setClearColor(0x96c6ce)
  camera.near=.064;camera.far=1100;camera.zoom=1;camera.updateProjectionMatrix()
  const scene=new T.Scene()
  const e={T,scene,camera,renderer,canvas,seeded,mobile,reduced,toast,...createPlace(id),shot,linkShot:s=>writeAddress(id,s)}
  state.scene=e.id;state.ready='false';state.visits=String(++visits)
  $('name').textContent=e.name;$('subtitle').textContent=e.subtitle
  document.title=e.name+' · '+e.subtitle
  canvas.setAttribute('aria-label',e.name+'，拖动环顾，按 G 沿路漫步')
  $('boot').querySelector('b').textContent=e.name;$('boot').querySelector('small').textContent=e.subtitle
  $('hint').textContent=e.hub?'W A S D　行走　 ·　拖动环顾　 ·　走入光圈换景':'W A S D　行走　 ·　拖动环顾　 ·　1　走回城庭'
  $('note').hidden=true;clearTimeout(timer)
  const input=pilot(e)
  audio.enter(e.id)
  document.documentElement.dataset.location=e.id
  // A light, local sense of discovery; no account, cookies or tracking.
  document.getElementById('seal').dataset.emblem=rooms[id].art
  $('seal').innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><use href="#mark-'+rooms[id].art+'"/></svg>'
  const chain=e.parts.map(f=>f(e)).filter(Boolean)
  const gates=crossings(e,input)
  chain.push(gates)
  const run=chain.map(f=>typeof f==='function'?f:f.update?.bind(f)).filter(Boolean)
  const prepare=chain.filter(f=>f.beforeRender)
  w={e,input,chain,gates,run,prepare}
  renderer.shadowMap.needsUpdate=true
  previous=0;elapsed=0;frames=0;average=.016
 }
 function change(id,shot,fromHistory){
  if(!Object.hasOwn(rooms,id))return
  if(transit){if(fromHistory)queued={id,shot};return}
  if(id===w.e.id){w.input.pose(shot);return}
  w.input.release()
  const overlay=$('fade')
  overlay.querySelector('use').setAttribute('href','#mark-'+rooms[id].art)
  overlay.querySelector('b').textContent=lookup(id).title
  overlay.dataset.to=id;
  overlay.style.setProperty('--iris','0%');overlay.style.opacity='0';overlay.hidden=false
  state.ready='false';state.transit='out';state.walk='manual'
  transit={id,shot,fromHistory,start:performance.now()}
 }
 function pass(q){
  if(transit)return
  state.departure=[w.e.id,q.target,w.e.player.x.toFixed(3),w.e.player.z.toFixed(3)].join(':')
  change(q.target,q.landAt,false)
 }
 function historyChanged(){
  const loc=address()
  if(w?.e.id===loc.id&&state.view===loc.shot&&!transit)return
  change(loc.id,loc.shot,true)
 }
 addEventListener('popstate',historyChanged);addEventListener('hashchange',historyChanged)
 function dissolve(now){
  const fade=$('fade'),d=transit
  if(state.transit==='out'){
   const k=reduced?1:clamp((now-d.start)/385)
   fade.style.opacity=String(k*k*(3-2*k))
   fade.style.setProperty('--iris', (k*124).toFixed(2)+'%')
   if(k<1)return false
   if(!d.opaque){d.opaque=true;return false}
   if(!d.fromHistory)writeAddress(d.id,d.shot,true)
   mount(d.id,d.shot)
   state.transit='in';d.start=null
   return true
  }
  if(!d.start)d.start=now
  const k=reduced?1:clamp((now-d.start)/560)
  fade.style.opacity=String(1-k*k*(3-2*k))
  fade.style.setProperty('--iris', ((1-k)*124).toFixed(2)+'%')
  if(k>=1){
   fade.hidden=true;transit=null;state.transit='idle';state.ready='true'
   if(!w.e.hub && !d.fromHistory && !document.body.classList.contains('clean'))showReturn()
   if(queued){const next=queued;queued=null;change(next.id,next.shot,true)}
  }
  return true
 }
 let tipTimer
 function showReturn(){
  // A subtle helper on the control, never laid over the view or dialogue.
  clearTimeout(tipTimer)
  const prompt=$('roadsButton')
  prompt.classList.add('beacon')
  tipTimer=setTimeout(()=>prompt.classList.remove('beacon'),4300)
 }
 function photo(){
  const {e}=w,name=e.name+'-'+(e.shots[state.view]?.label||e.subtitle)+'.png'
  canvas.toBlob(blob=>{
   if(!blob){toast('照片未保存，请重试');return}
   const href=URL.createObjectURL(blob),a=document.createElement('a')
   a.href=href;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(href),30000)
   toast('已生成无界面照片')
  },'image/png')
 }
 $('photo').onclick=()=>{if(!transit)record=true}
 function frame(now){
  if(!live)return
  try{
   if(!transit||dissolve(now))draw(now)
   request=requestAnimationFrame(frame)
  }catch(err){console.error(err);fail('场景没有顺利展开。请重新打开。')}
 }
 function draw(now){
  const raw=previous?(now-previous)*.001:0
  previous=now
  const dt=clamp(raw,0,.125)
  elapsed+=dt
  if(!transit)w.input.tick(dt)
  if(transit&&state.transit==='in')w.input.tick(0)
  for(const fn of w.run)fn(still?0:elapsed,still?0:dt)
  for(const f of w.prepare)f.beforeRender()
  renderer.render(w.e.scene,camera)
  if(record){record=false;photo()}
  state.frames=String(++frames)
  if(frames===1){
   $('boot').hidden=true
   if(!transit)state.ready='true'
   state.triangles=String(renderer.info.render.triangles);state.draws=String(renderer.info.render.calls)
   state.textures=String(renderer.info.memory.textures);state.meshes=String(renderer.info.memory.geometries)
  }
  if(!transit){const q=w.gates.entered();if(q)pass(q)}
  if(!still&&frames>35&&raw>0&&raw<1){
   average=lerp(average,Math.min(raw,.135),.04)
   if(frames%(average>.06?48:120)===0){
    const next=clamp(quality+(average>.047?-.105:average<.021?.075:0),.68,1)
    if(Math.abs(next-quality)>.001){quality=next;resize()}
   }
  }
 }
 const first=address()
 mount(first.id,first.shot)
 if(!w.e.hub&&first.shot==='gate')showReturn()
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
