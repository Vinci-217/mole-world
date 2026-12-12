// Three small original scores. Absolute-time Web Audio scheduling is independent of the WebGL frame rate.
import {greetings} from './audio-voice.js'

const cards={
 court:{
  name:'晨钟小调',beat:.75,bar:4,pan:-.13,
  chords:[[50,57,64,66],[47,54,62,66],[43,50,57,62],[45,52,59,64],[50,57,61,66],[42,49,57,61],[43,50,59,62],[45,52,57,64]],
  lines:[[69,73,74],[78,76,74,69],[71,74,76],[73,69],[66,69,73,74],[76,73],[71,69,67],[64,69]]
 },
 river:{
  name:'水车慢歌',beat:.49,bar:6,pan:.2,
  chords:[[43,50,59,62],[47,54,57,62],[48,55,62,64],[43,50,59,62],[40,47,55,59],[45,52,60,64],[48,55,59,64],[50,57,62,66]],
  lines:[[74,71,67],[69,71,74,76],[79,76,74],[71,67],[64,67,71,74],[72,71,69],[67,64,67],[69,66]]
 },
 market:{
  name:'橘灯圆舞曲',beat:.6,bar:3,pan:-.05,
  chords:[[48,55,60,64],[43,50,59,64],[45,52,60,64],[40,47,55,59],[41,48,57,60],[48,55,60,64],[50,57,60,65],[43,50,59,62]],
  lines:[[67,72,76],[74,71],[72,69,64],[67,71],[72,77,76],[74,72,67],[69,65,62],[67,71]]
 }
}

const hz=midi=>440*Math.pow(2,(midi-69)/12)
function node(ctx,output,level=1){
 const g=ctx.createGain();g.gain.value=level;g.connect(output);return g
}
function ramp(param,v,t,s=.06){
 param.cancelScheduledValues(t)
 param.setTargetAtTime(v,t,s)
}

// Build a reusable seamless air bed once, not in the draw loop. Pan only the local source, never the voice.
function air(ctx){
 const b=ctx.createBuffer(2,ctx.sampleRate*5,ctx.sampleRate)
 let seed=55737
 for(let c=0;c<2;c++){
  const samples=b.getChannelData(c)
  for(let i=0;i<samples.length;i++){
   seed=Math.imul(seed,1664525)+1013904223|0
   samples[i]=seed/2147483648
  }
 }
 return b
}
function room(ctx,bed,id,noise){
 const card=cards[id],river=id==='river',court=id==='court',bus=node(ctx,bed,0),t=ctx.currentTime
 const loops=[]
 bus.gain.setTargetAtTime(1,t,.36)
 function source(out,pan){
  if(!ctx.createStereoPanner||!pan)return out
  const p=ctx.createStereoPanner();p.pan.value=pan;p.connect(out);return p
 }
 function breeze(f,q,level,rate,pan){
  const s=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),w=ctx.createOscillator()
  s.buffer=noise;s.loop=true;s.playbackRate.value=rate
  filter.type='bandpass';filter.frequency.value=f;filter.Q.value=q
  const to=node(ctx,source(bus,pan),level)
  w.frequency.value=.065*rate
  w.connect(node(ctx,to.gain,level*.29))
  s.connect(filter);filter.connect(to);s.start(t);w.start(t);loops.push(s,w)
 }
 breeze(court?355:river?510:280,.62,river?.085:.033,1,.03)
 breeze(court?2350:river?1910:3120,.96,river?.021:.0046,.89,river?-.28:.32)
 function tone(at,f,duration,loud,pan=0,shape='sine',to=0,rise=.012){
  const o=ctx.createOscillator(),v=ctx.createGain(),gain=v.gain
  o.type=shape;o.frequency.value=f
  if(to){o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(to,at+duration*.94)}
  gain.setValueAtTime(.00001,at)
  gain.exponentialRampToValueAtTime(loud,at+Math.min(duration*.24,rise))
  gain.exponentialRampToValueAtTime(Math.max(loud*.25,.00002),at+duration*.42)
  gain.exponentialRampToValueAtTime(.00001,at+duration)
  o.connect(v);v.connect(source(bus,pan));o.start(at);o.stop(at+duration+.01)
 }
 function pluck(at,note,duration,level,pan){
  const f=hz(note)
  tone(at,f,duration,level,pan,'sine',0,.01)
  tone(at,f*2.003,duration*.46,level*(river?.31:.27),pan,'triangle')
  if(court)tone(at,f*3.017,duration*.395,level*.11,pan)
 }
 function bell(at,f,level,pan){
  ;[[1,1,3.6],[1.004,.48,2.8],[1.502,.16,2.3],[2.01,.24,1.8],[2.714,.11,1.1],[4.24,.065,.62]].forEach(([k,v,d])=>tone(at,f*k,d,level*v,pan))
 }
 function bird(at,p){
  tone(at,2020,.24,.022,p,'sine',2980)
  tone(at+.19,2690,.17,.012,p,'sine',2150)
  tone(at+.41,2180,.15,.014,p,'sine',2410)
 }
 function sizzle(at,duration,level,pan){
  const s=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),v=node(ctx,source(bus,pan),0)
  s.buffer=noise;bp.type='bandpass';bp.frequency.value=1330+Math.sin(at)*580;bp.Q.value=.84
  v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(level,at+.004)
  v.gain.exponentialRampToValueAtTime(.00001,at+duration)
  s.connect(bp);bp.connect(v);s.start(at,at%4);s.stop(at+duration)
 }
 function cue(at,m){
  const h=m%8,b=card.beat,ch=card.chords[h],line=card.lines[h],pass=Math.floor(m/8)%4
  const pan=card.pan+.11*Math.cos(h*1.66)
  // Stagger note attacks. Every fourth phrase leaves room for the environment.
  if(pass!==3||h<3){
   tone(at,hz(ch[0]),b*(card.bar+.6),.053,-.05,'sine',0,.17)
   const notes=court?[0,1.5,2.5]:river?[0,2,3,5]:[0,1,2]
   notes.forEach((beat,i)=>pluck(at+b*beat,ch[(i+1)%ch.length],b*(court?3.4:2.1),i===0?.032:.024,-pan))
   if(court&&h%2===0)tone(at+.1,hz(ch[3])*.998,b*5.8,.018,-.19,'triangle',0,.91)
   if(pass!==2||h%2){
    const map=river?[0,2,3,5]:court?[0,1,2.5,3.5]:[0,1,1.88]
    line.forEach((n,i)=>pluck(at+map[i]*b+.016,n+(pass===1&&i===0&&h%2?-12:0),b*(river?3.9:2.7),i===0?.058:.046,pan))
   }
  }
  if(court){
   if(h===1||h===6)bird(at+.43,h===1?-.51:.51)
   if(h===4&&pass%2)bell(at,hz(62),.026,.4)
  }else if(river){
   for(let i=0;i<2;i++){
    const s=at+i*b*3
    tone(s,155,.16,.033,-.3,'triangle',98)
    sizzle(s+.04,.43,.05,-.37)
    tone(s+.17,560+(m%3)*57,.11,.027,-.2,'sine',1050+(m%3)*87)
   }
   if(h===3)bird(at+1.3,.49)
  }else{
   if(h!==6){
    tone(at,123,.13,.041,.3,'triangle',71)
    sizzle(at+b,.16,.054,-.27)
    sizzle(at+2*b,.083,.034,.21)
   }
   if(h===2||h===7)for(let i=0;i<7;i++)sizzle(at+.11*i+.09*Math.sin(i),.036,.047,.34)
  }
 }
 // Each entrance has a different three-tone signature.
 const welcome=court?[62,69,74]:river?[67,71,79]:[64,67,72]
 welcome.forEach((n,i)=>pluck(t+.075+i*.122,n,.86,.039,.21-i*.2))
 if(court){bell(t+3.74,hz(62),.074,-.18);bell(t+4.01,hz(62),.016,.34)}
 else if(river)tone(t+2.51,408,.25,.03,-.29,'sine',780)
 else sizzle(t+.44,.29,.031,.24)
 let next=t+(court?4.92:3.82),bar=0
 function compose(){
  const now=ctx.currentTime
  if(next<now-.2)next=now+.035
  while(next<now+1.5){cue(next,bar++);next+=card.bar*card.beat}
 }
 const tick=setInterval(compose,345)
 return ()=>{clearInterval(tick);const end=ctx.currentTime
  ramp(bus.gain,0,end,.21)
  loops.forEach(o=>o.stop(end+1.28))
  setTimeout(()=>bus.disconnect(),1420)
 }
}

const stageCSS=
'#soundPanel,#voiceCaption{position:absolute;z-index:3;color:#fff7e6;background:#102e39e8;backdrop-filter:blur(13px);-webkit-backdrop-filter:blur(13px);border:1px solid #ffe8bf59;border-radius:16px;line-height:1.5;font:14px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC","Noto Sans CJK SC",sans-serif;letter-spacing:.04em}'+
'#soundPanel{width:min(270px,90vw);right:var(--pad);top:calc(var(--top) + 55px);padding:13px 15px;max-height:calc(100dvh - 138px);overflow:auto;touch-action:pan-y}'+
'#soundPanel header,#soundPanel label,#soundPanel footer{display:flex;align-items:center;justify-content:space-between;gap:8px}'+
'#soundPanel small{color:var(--soft);font-size:12px}#soundPanel input{width:64%;accent-color:#ffd286;min-width:42px;height:30px;touch-action:none;cursor:pointer}#soundPanel output{min-width:38px;text-align:right;font-size:13px}'+
'#soundPanel button{border:1px solid #ffefd65e;border-radius:18px;min-height:35px;padding:4px 13px;background:#fff2d50d}'+
'#soundPanel label{margin:7px 0}#soundPanel p{margin:8px 0 0;color:#ffedcc;font-size:13px;line-height:1.65}'+
'#voiceCaption{pointer-events:none;top:calc(var(--top) + 92px);left:50%;transform:translateX(-50%);width:max-content;max-width:88vw;padding:8px 16px;text-align:center;text-wrap:balance}'+
'body:not([data-transit=idle]) #soundPanel,body:not([data-transit=idle]) #voiceCaption{display:none}'+
'@media(max-height:440px){#voiceCaption{top:calc(var(--top) + 67px)}#soundPanel{padding:7px 11px}}'

export function createSoundstage(){
 let ctx,master,bed,noise,roomStop,scene='court',level=65,on=false,playing=false,failed=false
 let voice=null,turn=0,timeout=0,soon=0,offTimer=0,roomId=null
 const heard=new Set(),clips=new Map(),$=id=>document.getElementById(id)
 const icon=document.createElement('button'),panel=document.createElement('section'),caption=document.createElement('p')
 const style=document.createElement('style');style.textContent=stageCSS;document.head.append(style)
 icon.id='sound';icon.type='button';icon.className='ico';icon.setAttribute('aria-controls','soundPanel')
 icon.setAttribute('aria-expanded','false');icon.dataset.voice='idle';icon.dataset.scene=scene
 $('dock').prepend(icon)
 panel.id='soundPanel';panel.className='hud';panel.hidden=true;panel.setAttribute('aria-label','声音设置')
 panel.innerHTML='<header><strong id="soundTitle"></strong><small>原创配乐 · 合成配音</small></header><label for="soundVolume">音量<input id="soundVolume" type="range" min="0" max="100" value="65" aria-label="音量"><output id="soundValue" for="soundVolume"></output></label><footer><button type="button" id="soundMute"></button><button type="button" id="soundVoice">重听问候</button></footer><p id="soundLine"></p>'
 caption.className='hud';caption.id='voiceCaption';caption.hidden=true;caption.setAttribute('aria-live','polite')
 document.body.append(panel,caption)
 const scale=$('soundVolume'),mute=$('soundMute'),repeat=$('soundVoice')
 function update(){
  const state=failed?'unsupported':on?(ctx?.state==='running'&&level>0?'running':'paused'):'off'
  const audible=state==='running',label=failed?'浏览器无法播放声音':audible?'声音设置':'开启声音'
  icon.dataset.state=state;icon.dataset.volume=String(level)
  icon.setAttribute('aria-label',label);icon.title=label;icon.setAttribute('aria-pressed',String(audible))
  icon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="'+(audible?'M15 8a5.3 5.3 0 0 1 0 8M18 5a9 9 0 0 1 0 14':'M16 9.5l5 5m0-5-5 5')+'"/></svg>'
  $('soundTitle').textContent=cards[scene].name
  $('soundLine').textContent=failed?'当前设备无法播放，仍可阅读台词。':greetings[scene].text
  mute.textContent=audible?'静音':'开启声音';mute.setAttribute('aria-pressed',String(!audible))
  mute.disabled=repeat.disabled=scale.disabled=failed
  scale.value=level;$('soundValue').textContent=level+'%'
 }
 function show(open){
  panel.hidden=!open
  icon.setAttribute('aria-expanded',String(open))
  if(open)caption.hidden=true
 }
 function silentVoice(){
  ++turn;clearTimeout(timeout);clearTimeout(soon)
  if(voice){
   const {source,fader}=voice
   source.onended=null
   ramp(fader.gain,0,ctx.currentTime,.011)
   source.stop(ctx.currentTime+.1)
   voice=null
  }
  if(bed)ramp(bed.gain,1,ctx.currentTime,.28)
  caption.hidden=true;playing=false;icon.dataset.voice='idle'
 }
 function clip(id){
  if(!clips.has(id)){
   const bytes=Uint8Array.from(atob(greetings[id].src),c=>c.charCodeAt(0))
   clips.set(id,ctx.decodeAudioData(bytes.buffer))
  }
  return clips.get(id)
 }
 async function speak(){
  if(!on||!ctx||!level||document.hidden)return
  const id=scene
  silentVoice()
  const ticket=turn
  try{
   const buffer=await clip(id)
   if(turn!==ticket||!on||document.hidden||ctx.state!=='running')return
   const now=ctx.currentTime
   const source=ctx.createBufferSource(),fader=node(ctx,master,.93)
   source.buffer=buffer
   source.connect(fader);voice={source,fader}
   source.onended=()=>{
    source.disconnect();fader.disconnect()
    if(turn===ticket){
     ramp(bed.gain,1,ctx.currentTime,.19);voice=null;playing=false;icon.dataset.voice='idle'
     timeout=setTimeout(()=>{caption.hidden=true},360)
    }
   }
   ramp(bed.gain,.37,now,.045)
   source.start(now+.065)
   playing=true;heard.add(id);icon.dataset.voice='playing'
  }catch{
   if(turn!==ticket)return
   icon.dataset.voice='captions'
   timeout=setTimeout(()=>{caption.hidden=true;icon.dataset.voice='idle'},3400)
  }
  caption.textContent=greetings[id].text
  if(panel.hidden&&['roads','helpText','views'].every(k=>$(k)?.hidden!==false))caption.hidden=false
 }
 function greet(delay=0){
  clearTimeout(soon)
  if(!heard.has(scene)&&on&&level>0&&!playing&&!document.hidden){
   soon=setTimeout(()=>{
    if(document.body.dataset.transit!=='idle')greet(120)
    else speak()
   },delay)
  }
 }
 function balance(){
  if(ctx)ramp(master.gain,on?Math.pow(level/100,1.35):0,ctx.currentTime,.024)
 }
 function disable(){
  on=false;silentVoice();balance();update()
  clearTimeout(offTimer)
  offTimer=setTimeout(()=>{if(ctx&&!on)ctx.suspend().catch(()=>{})},150)
 }
 function present(){
  if(roomId!==scene){
   roomStop?.()
   roomStop=room(ctx,bed,scene,noise);roomId=scene
  }
 }
 async function enable(replay=false){
  clearTimeout(offTimer)
  if(!level)level=65
  on=true
  try{
   if(!ctx){
    const Ctx=window.AudioContext||window.webkitAudioContext
    ctx=new Ctx()
    master=node(ctx,ctx.destination,0);bed=node(ctx,master)
    noise=air(ctx);ctx.onstatechange=update
   }
   if(ctx.state!=='running')await ctx.resume()
   if(!on||document.hidden)return
   balance();present();update()
   if(replay)speak()
   else greet(335)
  }catch{on=false;failed=true;update()}
 }
 icon.onclick=()=>{
  show(panel.hidden)
  if(!panel.hidden&&!failed&&(!on||ctx?.state!=='running'||!level))enable()
 }
 mute.onclick=()=>{if(on&&level&&ctx?.state==='running')disable();else enable()}
 repeat.onclick=()=>enable(true)
 scale.oninput=()=>{
  level=Number(scale.value)
  if(!level)disable()
  else if(!on)enable()
  balance();update()
 }
 panel.addEventListener('keydown',e=>{
  if(e.code==='Escape'){show(false);icon.focus({preventScroll:true})}
  if(e.target===scale||e.code==='Escape')e.stopPropagation()
 })
 const dismiss=e=>{
  if(e.target.closest?.('#sound,#soundPanel'))return
  show(false)
  if(e.target.closest?.('button'))caption.hidden=true
 }
 document.addEventListener('pointerdown',dismiss,true)
 document.addEventListener('focusin',dismiss)
 document.addEventListener('keydown',e=>{
  if(e.target===scale||e.target.closest?.('#soundPanel,#sound')&&/Enter|Space/.test(e.code))return
  if(e.code!=='Tab'){show(false);caption.hidden=true}
 })
 document.addEventListener('visibilitychange',()=>{
  if(!ctx)return
  if(document.hidden)ctx.suspend().catch(()=>{})
  else if(on)enable()
 })
 update()
 return {
  enter(id){
   if(!Object.hasOwn(cards,id))return
   if(scene!==id){
    silentVoice();show(false);scene=id
    if(ctx&&on)present()
    greet(530)
   }
   icon.dataset.scene=id;update()
  }
 }
}

