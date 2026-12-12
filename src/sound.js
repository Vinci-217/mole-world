import {renderZone,zoneTitles} from './audio-score.js'

// Local tracks are File objects in this tab only. Nothing here fetches, writes
// storage, or serializes the chosen files into the map or the source bundle.
const local=new Map(),cached=new Map(),playing=new Set()
let zone=5, enabled=false, context=null, output=null, current=null
let generation=0, request=0, paused=null, job=null
const atZone=i=>Number.isInteger(i)&&i>=0&&i<zoneTitles.length
function openContext(){
 if(!context){
  const Context=window.AudioContext||window.webkitAudioContext
  if(!Context)throw new Error('Web Audio unavailable')
  context=new Context({latencyHint:'playback'})
  output=context.createGain();output.gain.value=.59;output.connect(context.destination)
 }
 // Called in the gesture handler, before the first await.
 return context.state==='running'?Promise.resolve():context.resume()
}
function stopJob(){
 if(job){const old=job;job=null;old.cancel()}
}
function createScore(id){
 // CSP-restricted viewers can render on the main thread instead. Workers do
 // not survive a switch, and the object URL is never retained past startup.
 return new Promise((resolve,reject)=>{
  let worker,done=false,timer
  function finish(buf,error){
   if(done)return
   done=true;clearTimeout(timer);worker?.terminate()
   if(job?.cancel===cancel)job=null
   if(error)reject(error)
   else resolve(buf)
  }
  const cancel=()=>finish(null)
  const fallback=()=>{
   if(done)return
   try{finish(renderZone(id))}catch(e){finish(null,e)}
  }
  job={cancel}
  let url
  try{
   const code='onmessage=e=>{const s=('+renderZone.toString()+')(e.data);postMessage(s,[s.left.buffer,s.right.buffer])}'
   url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
   worker=new Worker(url)
   worker.onmessage=e=>finish(e.data)
   worker.onerror=e=>{e.preventDefault();fallback()}
   worker.onmessageerror=fallback
   timer=setTimeout(fallback,9000)
   worker.postMessage(id)
  }catch{setTimeout(fallback,0)}
  finally{if(url)URL.revokeObjectURL(url)}
 })
}
async function builtIn(i){
 if(cached.has(i)){
  const buf=cached.get(i)
  cached.delete(i);cached.set(i,buf);return buf
 }
 const result=await createScore(i)
 if(!result)return null
 const {left,right,rate}=result
 const buf=context.createBuffer(2,left.length,rate)
 buf.copyToChannel(left,0);buf.copyToChannel(right,1)
 cached.set(i,buf)
 // Limit resident PCM on low-memory devices. Imported files are never cached
 // as decoded PCM; they are reread on the next visit.
 while(cached.size>2)cached.delete(cached.keys().next().value)
 return buf
}
async function decode(file){
 if(!file?.size)throw new Error('Empty local soundtrack')
 // Use the browser's decoder. No URL requests, including when run from file://.
 // Rendering only the user-supplied clip at a supported sample rate keeps large
 // local loops from retaining two full-rate PCM copies across a scene change.
 const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext
 const decoder=Offline?new Offline(2,1,32000):context
 return decoder.decodeAudioData(await file.arrayBuffer())
}
function fadeOut(voice,when,span){
 const gain=voice.volume.gain, level=gain.value
 gain.cancelScheduledValues(when)
 gain.setValueAtTime(level,when)
 for(let s=1;s<=16;s++)gain.linearRampToValueAtTime(level*Math.cos(s*Math.PI/32),when+span*s/16)
 voice.src.stop(when+span+.023)
}
function play(buf,i,file){
 const now=context.currentTime,begin=now+.012
 const span=current ? .92 : .19
 const src=context.createBufferSource(),volume=context.createGain()
 src.buffer=buf;src.loop=true;src.connect(volume);volume.connect(output)
 const resume=paused&&paused.i===i&&paused.file===file?paused.offset%buf.duration:0
 paused=null
 const amp=volume.gain
 amp.setValueAtTime(0,now);amp.setValueAtTime(0,begin)
 for(let s=1;s<=16;s++)amp.linearRampToValueAtTime(Math.sin(s*Math.PI/32),begin+span*s/16)
 const voice={src,volume,i,file,started:begin-resume}
 src.onended=()=>{playing.delete(voice);src.disconnect();volume.disconnect()}
 src.start(begin,resume)
 if(current)fadeOut(current,begin,span)
 playing.add(voice);current=voice
}
function pause(){
 enabled=false;generation++;stopJob()
 if(current){
  paused={i:current.i,file:current.file,offset:Math.max(0,context.currentTime-current.started)}
  // Pause all tails, even in the middle of a fast two-portal transition.
  for(const voice of playing)fadeOut(voice,context.currentTime,.085)
  current=null
 }
}
async function update(){
 const token=++generation,i=zone
 stopJob()
 if(!enabled)return
 const file=local.get(i)
 if(current&&current.i===i&&current.file===file)return
 let buf
 try{buf=file?await decode(file):await builtIn(i)}
 catch(e){
  if(token!==generation)return
  if(!file)throw e
  // A file may have been moved or revoked since its first playback.
  if(local.get(i)===file)local.delete(i)
  buf=await builtIn(i)
 }
 if(!buf||token!==generation||!enabled||zone!==i)return
 play(buf,i,local.get(i))
}
// Toggle unless a local replacement is supplied. Do not discard a playing
// track or a previous override until a new file actually decodes.
export async function sound(file){
 const op=++request,i=zone
 if(!file&&enabled){pause();return false}
 await openContext()
 if(op!==request)return enabled
 if(file){
  const buf=await decode(file)
  if(op!==request)return enabled
  local.set(i,file)
  if(zone!==i)return enabled
  enabled=true;generation++;stopJob();play(buf,i,file)
 }else{
  enabled=true
  try{await update()}catch(err){if(op===request)pause();throw err}
 }
 return enabled
}
sound.scene=i=>{
 if(!atZone(i)||i===zone)return
 zone=i;paused=null
 if(enabled)update().catch(()=>{if(zone===i)pause()})
}
sound.title=(i=zone)=>local.get(i)?.name.slice(0,32)||zoneTitles[i]||''
sound.hasLocal=(i=zone)=>local.has(i)
sound.clear=async()=>{
 request++
 if(local.delete(zone)){
  paused=null
  if(enabled)await update()
 }
 return enabled
}
