let timer
function toast(msg){let el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),2100)}
function target(){
 const i=slug.indexOf(location.hash.slice(1).split("/")[0])
 return i<0?5:i
}
// #academy/3 lands at the third camera without starting a tour or changing old links.
function waypoint(){
 const [id,stop]=location.hash.slice(1).split('/')
 return slug.includes(id)&&/^[1-4]$/.test(stop)?Number(stop)-1:0
}
let stops=paths[target()]
function change(i){
 book.close()
 if(i===place&&target()===i){visit(0);return}
 location.hash=slug[i]
}
let transition=0,sequence=0
addEventListener('hashchange',()=>{
 book.close();dismissHours()
 sequence++;passing=true;keys={};joy=[0,0];clearGesture();caption(null);explainGate();delete document.body.dataset.ready;clearTimeout(transition);tip.hidden=true;$('#toast').classList.remove('show')
 $('#load').style.opacity='1';$('#load').textContent='走向'+names[target()]+'…'
 transition=setTimeout(()=>{enter(target());active=false;transition=0},320)
})
function enter(i){
 horizonBuilt=false;storyWeight.value=0
 rebuild(i);bakeLamplight(i);localAir(i);stops=paths[i]
 sound.scene(i);musicLabel()
 current=waypoint();pose=home(current);flight=null;auto=walk=false;joy=[0,0];keys={};clearGesture();zoom=0;stageGates()
 tickHour(i)
 $('h1').textContent=names[i];$('small').textContent=english[i].toUpperCase()
 document.body.dataset.scene=slug[i]
 document.title=names[i]+' · '+english[i];canvas.setAttribute('aria-label',names[i]+'三维场景')
 $('#points').replaceChildren()
 for(let a of actions){
 a.el=document.createElement('b');a.el.textContent=a.id==='talk'?'…':'✦';a.el.dataset.id=a.id;a.el.title=a.text;$('#points').append(a.el)
 }
 marks();setLookout(initialLens(i),true);resize()
}
const wide=()=>innerWidth/innerHeight
function home(i){
 const [name,x,z,h,turn,pitch,lens=0]=stops[i],p=sm((1.34-wide())/.91)
 if(place!==5){
  const offset=place===0&&i===2?0:i===0?(place===1?1.17:place===6?.46:place===7?1.34:place===8?.79:2.92):.65
  return [x,z+p*offset,h+.34*p,turn,pitch-.024*p,lens]
 }
 return [x,z+p*[4.22,1.65,2.5,1.15][i],h+p*.36,turn-[.009,.04,.057,-.06][i]*p,pitch-p*.035,0]
}
let current=0,pose=home(0),flight=null,auto=false,walk=false,joy=[0,0],keys={},drag,zoom=0,tourClock=0,active=false
camera.rotation.order='YXZ'
const travel=$('#tour'),play=travel.innerHTML
function labels(){
 $('#name').textContent=frameIsOn()?'场景全景':lensMode==='reference'?'湖岸俯瞰':lensMode==='vista'?$('#vistaLabel').textContent:walk?'自由漫步':stops[current][0]
 Array.from($('#marks').children).forEach((b,i)=>b.classList.toggle('selected',i==current&&!walk))
 travel.classList.toggle('on',auto);travel.innerHTML=auto?'<svg viewBox="0 0 24 24"><path stroke-width="4" d="M8 5v14M16 5v14"/></svg><span>暂停漫游</span>':play
 travel.setAttribute('aria-label',auto?'暂停漫游':'自动漫游')
}
// Route the camera around the fountain instead of flying through its carved crest.
// Radial easing keeps the outside of the bend clear of railings and flower beds.
function plazaBend(start,to){
 if(place!==0)return
 const [x,z]=start,[u,w]=to,a=z+3.8,b=w+3.8
 const dx=u-x,dz=b-a,t=clamp(-(x*dx+a*dz)/max(.001,dx*dx+dz*dz))
 if(hypot(x+t*dx,a+t*dz)>3.15)return
 const from=Math.atan2(x,a),angle=Math.atan2(u,b)-from
 const r0=hypot(x,a),r1=hypot(u,b),turn=Math.atan2(sin(angle),cos(angle))
 return (p,t)=>{
  const r=lerp(r0,r1,t),R=r-.81*max(0,r-3.48)*sin(PI*t)
  p[0]=sin(from+turn*t)*R;p[1]=-3.8+cos(from+turn*t)*R
  // The west-facing bend passes the pillar box. Ease to the clear inner lane.
  const post=sm((2.1-abs(p[1]+1.034))/1.22)*sm((2.4-abs(p[0]+4.78))/1.41)
  p[0]+=max(0,-3.44-p[0])*post*sm(t/.13)*sm((1.-t)/.13)
 }
}
function visit(i,touring=false){
 returnToWalk();leaveFolio()
 current=(i+stops.length)%stops.length;auto=touring;walk=false;zoom=0
 let to=home(current);to[3]=pose[3]+Math.atan2(sin(to[3]-pose[3]),cos(to[3]-pose[3]))
 $('#points').hidden=true
 flight={start:[...pose],to,bend:plazaBend(pose,to),t:0,duration:auto?7.4:1.64}
 tourClock=0;labels()
}
function manual(moving=true){
 if(moving){returnToWalk();leaveFolio()}
 let needs=!!flight||auto||(!walk&&moving)
 if(needs)armGates()
 if(moving||flight||auto)walk=true
 flight=null;auto=false;if(needs)labels()
}
function marks(){
$("#marks").replaceChildren()
stops.forEach(([s],i)=>{let b=document.createElement('button');b.title=s;b.setAttribute('aria-label',s);b.onclick=()=>visit(i);$('#marks').append(b)})
}
$('#prev').onclick=()=>visit(current-1);$('#next').onclick=()=>visit(current+1);$('#name').onclick=()=>visit(current)
travel.onclick=()=>{if(auto){manual();return}visit(walk?current:current+1,true)}
// Keep day/dusk/night at the same indices used by older tours. Only the
// three non-noon weights need to travel to the shader. The remainder is day.
const dial=$('#clock'),tray=$('#dayParts'),loopTime=$('#cycle')
const hours=['day','dusk','night','dawn'],hourNames=['晴昼','晚霞','星夜','清晨']
const hourMarks=[dial.innerHTML,
 '<svg viewBox="0 0 24 24"><path d="M2 17h20M5 21h14M6.5 14a5.5 5.5 0 0 1 11 0M12 2v3M4 6l2 2m14-2-2 2M1 13h2m18 0h2"/></svg>',
 '<svg viewBox="0 0 24 24"><path d="M20.8 14A9 9 0 0 1 10 3a9 9 0 1 0 10.8 11ZM17 3v6m-3-3h6"/></svg>',
 '<svg viewBox="0 0 24 24"><path d="M2 19h20M6.5 16a5.5 5.5 0 0 1 11 0M12 8V2m-3 3 3-3 3 3M3 8l2.5 2.5M21 8l-2.5 2.5M2 15h1m18 0h1"/></svg>']
const startParams=new URLSearchParams(location.search)
const firstHour=startParams.get('phase')||'day'
let season=/^[0-3]$/.test(firstHour)?+firstHour:max(0,hours.indexOf(firstHour))
let cycling=startParams.get('cycle')==='1',dialAge=0,blending=false
const hourButtons=[3,0,1,2].map(i=>{
 const b=document.createElement('button')
 b.dataset.hour=hours[i];b.innerHTML=hourMarks[i]+hourNames[i]
 b.onclick=()=>pickHour(i)
 $('#fourHours').append(b)
 return b
})
function dismissHours(refocus=false){
 if(tray.hidden)return
 tray.hidden=true;dial.setAttribute('aria-expanded','false')
 if(refocus)dial.focus({preventScroll:true})
}
function showHour(){
 const name=hourNames[season]
 document.body.dataset.phase=hours[season]
 document.body.dataset.cycle=cycling?'on':'off'
 const title='切换时段 · '+name+(cycling?' · 自动轮转':'')+' (T)'
 dial.setAttribute('aria-label',title);dial.title=title
 dial.innerHTML=hourMarks[season]+'<span>'+name+'</span>'
 for(const b of hourButtons)b.setAttribute('aria-pressed',String(hours[season]===b.dataset.hour))
 loopTime.setAttribute('aria-pressed',String(cycling))
 $('#cycle span').textContent=cycling?'停止昼夜轮转':'自动轮转昼夜'
}
function pickHour(i,cycle=false){
 season=i;dialAge=0;cycling=cycle
 dismissHours(true);showHour()
 // The link keeps a manual selection across reloads without adding entries to
 // browser history. Some local file viewers forbid replacing a query string.
 try{
  const u=new URL(location.href)
  u.searchParams.set('phase',hours[i])
  if(cycling)u.searchParams.set('cycle','1');else u.searchParams.delete('cycle')
  history.replaceState(history.state,'',u)
 }catch{}
 toast(hourNames[i]+(cycling?' · 自动轮转昼夜':''))
}
function tickHour(i,dt=0){
 // Each quarter has a short hold and a soft transition into its neighbour.
 // Motion remains opt-in. Opening the map or leaving the tab pauses time.
 if(cycling&&dt){
  dialAge+=dt
  if(dialAge>=18){dialAge-=18;season=(season+1)%4;showHour()}
 }
 const t=cycling?sm((dialAge-12)/6):0,fade=!dt||reducedMotion.matches?1:1-exp(-dt*4.75)
 const next=(season+1)%4
 blending=false
 function set(uniform,index){
  const goal=season===index?1-t:next===index?t:0
  let value=lerp(uniform.value,goal,fade)
  if(abs(value-goal)<.002)value=goal
  else if(abs(value-goal)>.034)blending=true
  uniform.value=value
 }
 set(dusk,1);set(night,2);set(dawn,3)
 sunDial(i)
}
dial.onclick=e=>{
 if(!tray.hidden){dismissHours(true);return}
 tray.hidden=false;dial.setAttribute('aria-expanded','true')
 if(!e.detail)tray.querySelector('[aria-pressed=true]').focus({preventScroll:true})
}
loopTime.onclick=()=>pickHour(season,!cycling)
document.addEventListener('pointerdown',e=>{
 if(!tray.hidden&&!dial.contains(e.target)&&!tray.contains(e.target))dismissHours()
},true)
document.addEventListener('focusin',e=>{
 if(!tray.hidden&&!dial.contains(e.target)&&!tray.contains(e.target))dismissHours()
})
showHour()
function musicLabel(){
 const button=$('#music'),{enabled:on,source}=sound.state()
 const title=sound.title()
 button.classList.toggle('on',on)
 button.title=(on?'暂停音乐':'播放音乐')+' · '+title+' · '+source+'（场景地图可换曲）'
 button.setAttribute('aria-label',button.title);button.setAttribute('aria-pressed',String(on))
 return title
}
sound.onchange=musicLabel
const choose=document.createElement('input');choose.type='file';choose.accept='audio/*';choose.hidden=true;choose.id='localAudio';document.body.append(choose)
async function toggle(file,restore=false){
 const tell=msg=>book.open&&sound.status?sound.status(msg):toast(msg)
 try{
  let on=restore?await sound.clear():await sound(file)
  const track=musicLabel()
  tell(restore?'已恢复场景配乐 · '+track:on?'正在播放 · '+track+(file&&!book.open?'（地图可保存）':''):'音乐已暂停')
 }catch{
  tell(restore?'无法恢复，请检查本机储存权限。':file?'无法播放，请选择 32 MB 以内、浏览器支持的音频。':'无法播放，请检查浏览器音频权限')
 }
}
choose.onchange=()=>{if(choose.files.length)toggle(choose.files[0]);choose.value=''}
$('#music').onclick=e=>{if(e.altKey)toggle(null,true);else if(e.shiftKey)choose.click();else toggle()}
$('#music').oncontextmenu=e=>{e.preventDefault();choose.click()}
addEventListener('dragover',e=>e.preventDefault())
addEventListener('drop',e=>{e.preventDefault();let f=e.dataTransfer.files[0];if(f?.type.startsWith('audio/'))toggle(f);else toast('请选择音频文件')})
$('#photo').onclick=()=>{
 const output=document.createElement('canvas')
 output.width=canvas.width;output.height=canvas.height
 const ctx=output.getContext('2d');ctx.filter=canvas.style.filter;ctx.drawImage(canvas,0,0)
 output.toBlob(blob=>{if(!blob)return toast('保存失败，请重试')
 let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=names[place]+'-'+$('#name').textContent+'-'+hourNames[season]+'.png';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),8000);toast('已生成风景照')},'image/png')
}
$('#full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{toast('当前浏览器不支持全屏')}
}
document.onfullscreenchange=()=>{$('#full').title=document.fullscreenElement?'退出全屏':'全屏';$('#full').setAttribute('aria-label',$('#full').title)}
for(let el of document.querySelectorAll('button[aria-label]'))el.title=el.getAttribute('aria-label')
$('#music').title='播放音乐 · 右键选择本地音频'
function pointer(e){
 if(e.pointerId!=drag?.id)return
 if(frameIsOn()){
  const units=pageSet[place][6]*Math.pow(2,plateZoom/38)/innerHeight
  panX=clamp(panX-(e.clientX-drag.x)*units,-8,8)
  panY=clamp(panY+(e.clientY-drag.y)*units,-2,2.7)
  drag.x=e.clientX;drag.y=e.clientY
  return
 }
 let f=1.6/innerHeight*(lensMode==='reference'?min(1,camera.fov/62):1)
 pose[3]+=(e.clientX-drag.x)*f;pose[4]=clamp(pose[4]+(e.clientY-drag.y)*f,-1.25,1.24)
 drag.x=e.clientX;drag.y=e.clientY
}
// A pinch adjusts the same field of view as the wheel. The first finger cannot
// accidentally activate a portal when the other one leaves the screen.
const fingers=new Map()
let pinch=null
function span(){
 const [a,b]=fingers.values()
 return max(3,hypot(a[0]-b[0],a[1]-b[1]))
}
function clearGesture(){
 fingers.clear();pinch=null;drag=null
 if(padOwner!==null&&pad.hasPointerCapture(padOwner))pad.releasePointerCapture(padOwner)
 padOwner=null;joy=[0,0];$('#stick').style.transform=''
}
canvas.onpointerdown=e=>{
 if(e.button!==0||transition||book.open)return
 tip.hidden=true;manual(false);canvas.setPointerCapture(e.pointerId)
 if(e.pointerType==='touch'){
  fingers.set(e.pointerId,[e.clientX,e.clientY])
  if(fingers.size>=2){pinch={zoom:frameIsOn()?plateZoom:zoom,span:span()};drag=null;return}
 }
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,s:e.clientX,t:e.clientY}
}
canvas.onpointermove=e=>{
 if(fingers.has(e.pointerId))fingers.set(e.pointerId,[e.clientX,e.clientY])
 if(pinch){
  if(fingers.size>=2){const k=40*Math.log(pinch.span/span());if(frameIsOn())plateZoom=clamp(pinch.zoom+k,-44,7);else zoom=clamp(pinch.zoom+k,-26,14)}
  return
 }
 pointer(e);if(e.pointerType!=='touch')hover(e)
}
canvas.onpointerleave=()=>tip.hidden=true
function released(e){
 fingers.delete(e.pointerId)
 if(!fingers.size)pinch=null
 if(drag?.id===e.pointerId)drag=null
 tip.hidden=true;canvas.style.cursor='grab'
}
canvas.onpointerup=e=>{
 if(!pinch&&e.pointerId===drag?.id&&hypot(e.clientX-drag.s,e.clientY-drag.t)<7)hit(e)?.fn()
 released(e)
}
canvas.onlostpointercapture=canvas.onpointercancel=released
canvas.onwheel=e=>{manual(false);if(frameIsOn())plateZoom=clamp(plateZoom+e.deltaY*.031,-44,7);else zoom=clamp(zoom+e.deltaY*.022,-26,14)}
const pad=$('#joy')
let padOwner=null
function stick(e){
 let b=pad.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2,d=max(18,hypot(x,y))
 joy=[x/d,-y/d];$('#stick').style.transform='translate('+18*x/d+'px,'+18*y/d+'px)'
}
pad.onpointerdown=e=>{if(transition||passing||book.open||padOwner!==null)return;manual();padOwner=e.pointerId;pad.setPointerCapture(e.pointerId);stick(e)}
pad.onpointermove=e=>{if(!transition&&!passing&&padOwner===e.pointerId&&pad.hasPointerCapture(e.pointerId))stick(e)}
pad.onlostpointercapture=pad.onpointerup=pad.onpointercancel=e=>{if(padOwner===e.pointerId){padOwner=null;joy=[0,0];$('#stick').style.transform=''}}
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||transition||passing)return
 let k=e.key.toLowerCase()
 if(book.open||e.target.tagName==='INPUT'||(e.repeat&&!keys[k]))return
 if(k==='escape'&&!tray.hidden){dismissHours(true);return}
 if(k==='h'||k==='g'||k==='b')dismissHours()
 if(k==='g')return chart()
 if(k==='b')return memory()
 if(k==='c'&&place===6)return setLookout('reference')
 if(k==='x'&&(place===6||place===4))return setLookout('vista')
 if(k==='z'&&lensMode!=='walk')return setLookout('walk')
 if(['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown'].includes(k))returnToWalk()
 keys[k]=1
 if(e.repeat)return
 if(k==='q')return toggleFolio()
 if(k==='z'&&frameIsOn())return leaveFolio()
 if(k==='v')chooseAir((airMode+1)%3)
 if(k=='h')document.body.classList.toggle('hide')
 if(k=='escape')document.body.classList.remove('hide')
 if(k=='r'||k=='home')visit(0)
 if(k=='o')choose.click()
 if(k=='m')$('#music').click()
 if(k=='t')pickHour((season+1)%4)
 if(k=='p')$('#photo').click()
 if(k=='f')$('#full').click()
 if(/^[1-4]$/.test(k))visit(+k-1)
})
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=0)
addEventListener('blur',()=>{keys={};clearGesture();joy=[0,0]})
document.addEventListener('visibilitychange',()=>{before=performance.now();keys={};clearGesture();joy=[0,0]})
const stonePier=(x,z)=>(x>=-12.44&&x<=1.43&&z>=-2.16&&z<=.09)||(x>=-6.18&&x<=-4.64&&z>=-.1&&z<=6.37)
const safeBank=(x,z)=>abs(x)<=1.43||stonePier(x,z)||bank(x,z)>=.1
function move(dt){
 let dx=(keys.d||keys.arrowright||0)-(keys.a||keys.arrowleft||0)+joy[0],dz=(keys.w||keys.arrowup||0)-(keys.s||keys.arrowdown||0)+joy[1]
 if(dx||dz){
 manual()
 let speed=(keys.shift?5.2:2.75)*min(.16,dt)/max(1,hypot(dx,dz)),a=pose[3]

 const [mx,mn,mz]=limits[place]
 const x0=pose[0],z0=pose[1]
 let x=clamp(x0+(dx*cos(a)-dz*sin(a))*speed,place===6?-12.55:-mx,mx),z=clamp(z0-(dx*sin(a)+dz*cos(a))*speed,mn,max(z0,mz))
 if(place===5&&x>2.65&&x<11.55)z=max(-7.32,z)
 if(place===7){
 if(x>5.79&&z<-.14)z=-.14
 if(x<1.58)z=max(z,-3.18)
 z=max(z,lift>.86&&abs(x-4.12)<1.53?-6.3:-4.97)
 if(z>3.88&&z<9.6&&abs(x0)<1.9)x=clamp(x,-1.65,1.65)
 }
 if(place===0&&!onQuay(x,z)){
  if(onQuay(x,z0))z=z0
  else if(onQuay(x0,z))x=x0
  else{x=x0;z=z0}
 }
 if(place===6&&!safeBank(x,z)){
 // Slide along the quay rather than getting stuck on a diagonal step.
 if(safeBank(x,z0))z=z0
 else if(safeBank(x0,z))x=x0
 else{x=x0;z=z0}
 }
 if(place===8&&x>2.03)z=max(z,-2.22)
 if(place===4&&z>1.76&&z<7.17)x=clamp(x,-1.5,1.5)
 if(place===4&&abs(x)>2.82)z=max(z,-7.15)
 if(place===8&&abs(x)>2.6&&(z-4.81)*(z0-4.81)<0)z=z0
 if(place===2&&abs(x)>4.4)z=max(-5.03,z)
 for(let [u,w,b] of blocks){
 let s=hypot(x-u,z-w)
 if(s<b&&s>0){x=u+(x-u)*b/s;z=w+(z-w)*b/s}
 }
 // A post or visitor may have pushed the camera off the narrow quay.
 if(place===0&&!onQuay(x,z)){x=x0;z=z0}
 if(place===6){
  x=clamp(x,-12.55,mx);z=clamp(z,mn,mz)
  if(!safeBank(x,z)){x=x0;z=z0}
 }
 pose[0]=x;pose[1]=z;pose[2]=lerp(pose[2],1.72,1-exp(-dt*3))
 walkIntoGate(x0,z0,x,z)
 }
 if(flight){
 let f=flight;f.t+=dt
 let t=sm(f.t/f.duration)
 pose=f.start.map((n,i)=>lerp(n,f.to[i],t))
 if(f.bend)f.bend(pose,t)
 let height=sin(t*PI)*clamp(hypot(f.start[0]-f.to[0],f.start[1]-f.to[1])*.084,0,1.27)
 pose[2]+=height;pose[4]-=.14*height
 if(place===5&&((current===3&&f.start[0]>1)||(current===2&&f.start[0]<-8)))pose[1]+=sin(t*PI)*3.4
 if(t>=1){flight=null;armGates()}
 }else if(auto){
 tourClock+=dt;pose[3]+=.032*dt
 if(tourClock>3.1)visit(current+1,true)
 }
}
const fov=lensField
let scale=1,lag=0,rest=0
function resize(){
 camera.aspect=wide();camera.fov=fov();camera.updateProjectionMatrix()
 renderer.setPixelRatio(min(devicePixelRatio,1.8,Math.sqrt(3000000/(innerWidth*innerHeight)))*scale);renderer.setSize(innerWidth,innerHeight,false)
}
addEventListener('resize',()=>{
 if(lensMode==='walk'&&!walk&&!auto&&!flight)pose=home(current)
 if(lensMode==='vista'&&place===6)pose[3]+=vistaPan(wide())-vistaPan(camera.aspect)
 resize()
})
enter(target())
let before=performance.now(),elapsed=1.8,contextLost=false
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault();contextLost=true
 $('#load').textContent='图形设备暂不可用，正在等浏览器恢复…';$('#load').style.opacity='1'
})
canvas.addEventListener('webglcontextrestored',()=>{
 contextLost=false;refKey='';active=false;before=performance.now()
})
function frame(ms){
 let seconds=(ms-before)*.001,dt=clamp(seconds,.001,.45);before=ms
 if(contextLost||transition||book.open||document.hidden){requestAnimationFrame(frame);return}
 if(active){
  lag=seconds>.055?min(lag+1,8):max(0,lag-.14)
  const moving=flight||drag||pinch||joy.some(Boolean)||Object.values(keys).some(Boolean)||blending
  rest=moving?0:rest+seconds
  let desired=scale
  if(lag>=3&&moving)desired=.66
  if(rest>1)desired=1
  if(scale!==desired){scale=desired;resize()}
 }
 elapsed+=dt
 frameDelta=dt
 tickHour(place,dt)
 move(dt);animate(elapsed)
 for(const tick of updates)tick(elapsed)
 moving=moving.filter(tick=>tick(elapsed))
 let [x,z,h,a,p]=pose
 // Centre the lighthouse and the sail together on upright screens.
 if(lensMode==='reference'){
  const narrow=sm((1.04-wide())/.54)
  a+=.062*narrow;p+=.066*narrow
 }
 let groundY=H(x,z)
 if(place===0&&abs(x-bridgeCentre(z))<2.01)groundY+=footbridgeRise(z)
 if(place===4&&typeof grovePathY==='function')groundY=grovePathY(x,z)
 if(place===6 && (abs(x)<1.7||stonePier(x,z)) && z<12)groundY=max(.425,groundY)
 camera.position.set(x,groundY+h,z);camera.rotation.set(p,a,0)
 shared.page.value=frameIsOn()?1:0
 if(frameIsOn())folioCamera()
 else if(camera.fov!==fov()||camera.near!==.045){camera.near=.045;camera.fov=fov();camera.updateProjectionMatrix()}
 pointScale.value=canvas.height*.5/Math.tan(camera.fov*PI/360)
 camera.updateMatrixWorld();glints();nearPlaces();reflection();paperPass();showLookout()
 if(!active){active=true;const id=sequence;requestAnimationFrame(()=>{
 if(id!==sequence||transition||place!==target())return
 $('#load').style.opacity='0';document.body.dataset.ready=slug[place]
 })}
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
