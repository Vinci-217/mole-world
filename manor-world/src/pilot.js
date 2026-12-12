import {clamp,smooth,lerp} from './layout.js'
const {abs,hypot,min,max,cos,sin,atan2,exp}=Math
const $=id=>document.getElementById(id),data=document.body.dataset
const facing=(x,z,x1,z1)=>atan2(x-x1,z-z1)
const shortest=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t

function clearLine(e,from,to){
 const dist=hypot(to.x-from.x,to.z-from.z)
 const n=Math.ceil(dist/.08)
 for(let i=1;i<=n;i++)if(!e.walkable(lerp(from.x,to.x,i/n),lerp(from.z,to.z,i/n)))return false
 return true
}
// Direct paths are cheap. When the visitor strays behind a tree or around a
// bend, search the *walkable* plane, then prune only visible line segments.
function join(e,p,target){
 if(clearLine(e,p,target))return [target]
 const seen=new Set(),front=[{x:p.x,z:p.z,i:0,j:0,prev:null}]
 const step=.46
 for(let h=0;h<front.length&&h<14600;h++){
  const node=front[h]
  if(hypot(node.x-target.x,node.z-target.z)<.91&&clearLine(e,node,target)){
   const path=[target]
   for(let at=node;at.prev;at=at.prev)path.unshift(at)
   const short=[];let base=p
   while(path.length){
    let to=path.length-1
    while(to>0&&!clearLine(e,base,path[to]))to--
    base=path[to];short.push(base);path.splice(0,to+1)
   }
   return short
  }
  for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const i=node.i+di,j=node.j+dj,id=i*8192+j
   if(seen.has(id))continue
   const next={x:p.x+i*step,z:p.z+j*step,i,j,prev:node}
   if(!e.walkable(next.x,next.z)){seen.add(id);continue}
   if(!clearLine(e,node,next))continue
   seen.add(id);front.push(next)
  }
 }
 return []
}
function route(e,p,destination){
 if(destination){
  const end=e.ribbon.at(-1),gate=e.ribbon[0]
  const fromHub=e.hub
  const anchor=fromHub?end:gate
  // Always take the fork from the entrance. From the other bank, walk
  // the same real pier in reverse; never cut across the water.
  if((!fromHub||p.z<=end.z+.5)&&clearLine(e,p,destination))
   return {points:[destination],target:destination.target}
  const road=fromHub?e.ribbon:e.ribbon.slice().reverse()
  let k=0
  const d=q=>hypot(q.x-p.x,q.z-p.z)
  for(let i=1;i<road.length;i++)if(d(road[i])<d(road[k]))k=i
  const lead=join(e,p,road[k]),tail=join(e,anchor,destination)
  if(!lead.length||!tail.length)return null
  const points=[...lead,...road.slice(k+1),...tail]
  while(points.length>1&&d(points[0])<.08)points.shift()
  return {points,target:destination.target}
 }
 const ribbon=e.ribbon,dist=q=>hypot(q.x-p.x,q.z-p.z)
 let idx=0
 for(let i=0;i<ribbon.length;i++)if(dist(ribbon[i])<dist(ribbon[idx]))idx=i
 const back=idx===ribbon.length-1||dist(ribbon.at(-1))<.68
 const rest=back?ribbon.slice().reverse():ribbon.slice(idx)
 if(rest[0]&&dist(rest[0])<.58&&rest.length>1&&clearLine(e,p,rest[1]))rest.shift()
 if(!rest.length)return null
 const start=join(e,p,rest[0])
 return start.length?{points:[...start,...rest.slice(1)],back}:null
}
const KEY=/^(Key[WASDGVPRH]|Digit[12]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/
const MOVE=/^(Key[WASD]|Arrow)/
export function pilot(e){
 const {mobile,camera,canvas,reduced,toast,shots}=e
 const p=e.player={x:0,z:0,y:0,yaw:0,pitch:0}
 const keys=new Set(),taps=new Map(),joy=$('joy'),pad=$('pad'),walk=$('walk'),views=$('views'),help=$('helpText')
 const viewButton=$('viewButton'),roads=$('roads'),roadButton=$('roadsButton')
 const listeners=[]
 function listen(target,name,fn,opts){target.addEventListener(name,fn,opts);listeners.push(()=>target.removeEventListener(name,fn,opts))}
 let gaze=null,stick=null,ax=0,az=0,targetYaw=0,targetPitch=0,view=null,auto=null
 let stride=0,off=0,roll=0,delay=0,still=true,narrow=false,shift=false,holdAt=0
 function menu(node,button,on){node.hidden=!on;button.setAttribute('aria-expanded',String(on))}
 function menusOff(){menu(views,viewButton,false);menu(help,$('help'),false);menu(roads,roadButton,false)}
 function mark(name){
  if(data.view===name&&view!==null)return
  data.view=name
  for(const b of views.querySelectorAll('button'))b.setAttribute('aria-current',String(name===b.dataset.shot))
 }
 function wake(){document.body.classList.remove('quiet');holdAt=performance.now()}
 function key(k){return Number(keys.has(k))}
 function toggle(on,destination=null){
  if(data.transit!=='idle'&&on)return
  if(on&&!destination&&isHub&&hypot(p.x-e.ribbon.at(-1).x,p.z-e.ribbon.at(-1).z)<.8){choose();return}
  auto=on?route(e,p,destination):null
  data.target=auto?.target||''
  if(on&&!auto)toast('这里的路有点窄，往小径靠近几步再试。')
  data.walk=auto?'auto':'manual'
  walk.setAttribute('aria-pressed',String(!!auto));walk.querySelector('span').textContent=auto?'停下':'漫步'
  if(auto){still=false;delay=0;mark('free')}
 }
 function guide(destination){
  roadButton.classList.remove('beacon')
  if(!destination||data.transit!=='idle')return
  menusOff();release();toggle(true,destination)
  if(auto)toast('沿路走入光圈　·　'+destination.label,2200)
 }
 function choose(){
  if(e.portals.length===1){guide(e.portals[0]);return}
  const show=roads.hidden;menusOff()
  if(show){toggle(false);menu(roads,roadButton,true)}
 }
 function sync(){
  const fitted=1-smooth(.15,4.25,stride)
  let angle=lerp(60,view.fov??55,fitted)+(1-smooth(.54,1.35,camera.aspect))*14
  // At human height a narrow phone would put both rings off the sides of
  // the frame on arrival. Widen gradually with distance to the fork, never
  // by teleporting the visitor to the wider portrait photograph.
  if(isHub){
   const opening=(1-smooth(4,13,p.z))*smooth(-2,2.5,p.z)*(1-smooth(.55,4.8,abs(p.x)))
   const width=clamp(Math.atan(1.24/camera.aspect)*360/Math.PI,angle,Math.max(angle,95))
   angle=lerp(angle,width,opening)
  }
  if(Math.abs(camera.fov-angle)>.01){camera.fov=angle;camera.updateProjectionMatrix()}
  camera.position.set(p.x,p.y+lerp(1.63,view.eye??1.61,fitted)+off,p.z)
  camera.rotation.set(p.pitch,p.yaw,roll,'YXZ')
  camera.updateMatrixWorld()
  data.x=p.x.toFixed(3);data.z=p.z.toFixed(3);data.yaw=p.yaw.toFixed(4);data.pitch=p.pitch.toFixed(4)
 }
 function pose(name){
  const id=Object.hasOwn(shots,name)?name:'gate'
  narrow=camera.aspect<.82;still=true
  toggle(false);menusOff();keys.clear();taps.clear();clearPad()
  view=(narrow&&shots[id].portrait)||shots[id]
  p.x=view.x;p.z=view.z;p.y=e.floor(p.x,p.z)
  p.yaw=targetYaw=view.yaw??0;p.pitch=targetPitch=view.pitch??0
  off=roll=stride=delay=0;data.view='';mark(id);sync()
 }
 function select(id){
  e.linkShot?.(id)
  pose(id)
 }
 function move(dx,dz){
  const n=Math.ceil(hypot(dx,dz)/.075)
  if(!n)return
  dx/=n;dz/=n
  for(let i=0;i<n;i++){
   if(e.walkable(p.x+dx,p.z+dz)){p.x+=dx;p.z+=dz}
   else if(e.walkable(p.x+dx,p.z))p.x+=dx
   else if(e.walkable(p.x,p.z+dz))p.z+=dz
  }
  p.y=e.floor(p.x,p.z)
 }
 function clearPad(){ax=az=0;joy.style.transform='';stick=null}
 function release(){keys.clear();taps.clear();clearPad();gaze=null;shift=false}
 function dragging(ev){
  if(ev.pointerId!==stick)return
  const b=pad.getBoundingClientRect(),x=ev.clientX-b.left-b.width*.5,y=ev.clientY-b.top-b.height*.5
  const d=max(b.width*.32,hypot(x,y))
  ax=x/d;az=-y/d
  joy.style.transform='translate('+ax*b.width*.32+'px,'+-az*b.width*.32+'px)'
 }
 const isHub=e.hub
 roadButton.querySelector('span').textContent=isHub?'地图':'返回'
 roadButton.title=isHub?'打开地图，选择目的地':'沿路走回风铃城庭'
 roadButton.setAttribute('aria-label',roadButton.title)
 roadButton.onclick=choose
 roads.replaceChildren()
 const hint=document.createElement('small')
 hint.textContent='风铃庄园  /  沿路前往';roads.append(hint)
 if(isHub){
  const map=document.createElement('div')
  map.className='chart'
  map.innerHTML='<svg viewBox="0 0 280 90" aria-hidden="true"><path class="trail" d="M43 26C97 23 85 73 140 65S201 23 237 26"/><use href="#mark-wheel" x="27" y="10"/><use href="#mark-bell" x="124" y="49"/><use href="#mark-lamp" x="221" y="10"/><circle cx="43" cy="26" r="19"/><circle cx="237" cy="26" r="19"/><circle cx="140" cy="65" r="19"/></svg>'
  roads.append(map)
 }
 e.portals.forEach((q,i)=>{
  const b=document.createElement('button')
  b.dataset.target=q.target;b.dataset.num=['西','东'][i]||String(i+1)
  b.textContent=q.label;b.onclick=()=>guide(q);roads.append(b)
 })
 help.textContent=mobile?'左下摇杆行走，滑动画面环顾。\n点「漫步」沿路走，再点可停。\n「取景」切换到四处观景点。\n相机存图，房子回入口。':
 'W A S D　行走　·　Shift　快走\n拖动鼠标环顾　·　← →　转身\nG　沿路漫步　·　R　回入口\nP　保存照片　·　V　隐藏界面\nEsc　停下并恢复界面'
 help.textContent+='\n'+(isHub?(mobile?'点「地图」选一条路，走入光圈。':'1　走向麦穗河湾　·　2　走向橙灯集市'):(mobile?'点「返回」走到回程光圈。':'1　沿路走回风铃城庭'))
 help.textContent+='\n右上角喇叭开启配乐与合成问候。'
 views.replaceChildren()
 Object.entries(shots).forEach(([id,q],i)=>{
  const b=document.createElement('button')
  b.dataset.shot=id;b.dataset.num=String(i+1).padStart(2,'0')
  b.textContent=q.label;b.onclick=()=>{select(id);viewButton.focus({preventScroll:true})};views.append(b)
 })
 viewButton.onclick=()=>{const show=views.hidden;menusOff();menu(views,viewButton,show)}
 $('help').onclick=()=>{const show=help.hidden;menusOff();menu(help,$('help'),show)}
 $('home').onclick=()=>select('gate')
 $('clean').onclick=()=>{menusOff();document.body.classList.toggle('clean')}
 walk.onclick=()=>{menusOff();toggle(!auto)}
 listen(window,'pointerdown',ev=>{
  wake()
  if(!ev.target.closest('#viewButton,#views,#help,#helpText,#roads,#roadsButton,.way'))menusOff()
 },{capture:true})
 listen(window,'keydown',ev=>{
  if(ev.ctrlKey||ev.metaKey||ev.altKey||ev.isComposing||data.transit!=='idle'||ev.target.closest?.('input,textarea,select'))return
  if(ev.code==='Escape'){toggle(false);menusOff();document.body.classList.remove('clean');release();return}
  if(!KEY.test(ev.code))return
  if(!ev.code.startsWith('Shift'))ev.preventDefault()
  if(ev.repeat)return
  wake();keys.add(ev.code)
  if(MOVE.test(ev.code)){if(auto)toggle(false);taps.set(ev.code,performance.now());menusOff()}
  if(ev.code==='KeyG'){menusOff();toggle(!auto)}
  if(ev.code.startsWith('Digit'))guide(e.portals[Number(ev.code.slice(-1))-1])
  if(ev.code==='KeyR')select('gate')
  if(ev.code==='KeyP')$('photo').click()
  if(ev.code==='KeyV')$('clean').click()
  if(ev.code==='KeyH')$('help').click()
 })
 listen(window,'keyup',ev=>{
  if(keys.has(ev.code)&&taps.has(ev.code))tick(clamp(.001*(performance.now()-taps.get(ev.code)),.02,.13))
  keys.delete(ev.code);taps.delete(ev.code)
 })
 listen(window,'blur',release);listen(document,'visibilitychange',release)

 listen(window,'resize',()=>{if(still&&narrow!==(camera.aspect<.82))pose(data.view)})
 pad.onpointerdown=ev=>{if(stick!=null)return;toggle(false);stick=ev.pointerId;pad.setPointerCapture(stick);dragging(ev)}
 pad.onpointermove=dragging
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=ev=>{if(stick===ev.pointerId)clearPad()}
 canvas.onpointerdown=ev=>{
  if(gaze!==null)return
  gaze={id:ev.pointerId,x:ev.clientX,y:ev.clientY,d:0};canvas.setPointerCapture(ev.pointerId)
 }
 canvas.oncontextmenu=ev=>ev.preventDefault()
 canvas.onpointermove=ev=>{
  if(gaze?.id!==ev.pointerId)return
  const x=ev.clientX-gaze.x,y=ev.clientY-gaze.y
  gaze.x=ev.clientX;gaze.y=ev.clientY;gaze.d+=hypot(x,y)
  if(!x&&!y)return
  const k=ev.pointerType==='touch'?.00565:.00395
  targetYaw-=x*k;targetPitch=clamp(targetPitch-y*k,-1.39,1.45)
  still=false;mark('free');delay=3.1
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=ev=>{
  if(gaze?.id!==ev.pointerId)return
  if(gaze.d<4)document.body.classList.remove('clean')
  gaze=null
 }
 pose(e.shot||location.hash.slice(1));wake()
 function tick(dt){
  const oldX=p.x,oldZ=p.z
  if(dt>0)taps.clear()
  const f=key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')+az
  const h=key('KeyD')-key('KeyA')+ax
  const turn=key('ArrowLeft')-key('ArrowRight')
  shift=key('ShiftLeft')||key('ShiftRight')
  if(auto){
   const q=auto.points[0],d=hypot(q.x-p.x,q.z-p.z)
   const step=min(d,(shift?5.18:auto.target?3.88:2.32)*dt)/max(.00001,d)
   move((q.x-p.x)*step,(q.z-p.z)*step)
   if(hypot(q.x-p.x,q.z-p.z)<.09)auto.points.shift()
   if(!auto.points.length){
    const atFork=isHub&&!auto.back&&!auto.target
    const text=auto.back?'回到入口了。':e.arrival
    toggle(false)
    if(atFork)toast('点光圈上方的地名，沿路前往。',4400)
    else if(text)toast(text)
   }else if(dt>0&&step>0&&p.x===oldX&&p.z===oldZ&&q===auto.points[0]){
    toggle(false);toast('前面有阻挡，绕过它再点漫步。')
   }else if((delay-=dt)<=0&&!gaze){
    const next=auto.points.find(q=>hypot(p.x-q.x,p.z-q.z)>4.3)||auto.points.at(-1)
    const dist=hypot(next.x-p.x,next.z-p.z)
    if(dist>.52){
     const ahead=facing(p.x,p.z,next.x,next.z)
     targetYaw=shortest(targetYaw,ahead,1-exp(-dt*2.75))
     const slope=atan2(e.floor(next.x,next.z)-p.y,dist)
     const pitch=isHub&&!auto.target&&!auto.back?lerp(shots.gate.pitch,shots.fork.pitch,1-smooth(4,18,p.z)):clamp(.52*slope-.04,-.26,.13)
     targetPitch=lerp(targetPitch,pitch,1-exp(-dt*2.35))
    }
   }
  }else if(f||h||turn){
   still=false;mark('free')
   targetYaw+=turn*dt*1.72
   const s=(shift?5.22:3.15)*dt/max(1,hypot(f,h))
   move((h*cos(p.yaw)-f*sin(p.yaw))*s,(-h*sin(p.yaw)-f*cos(p.yaw))*s)
  }
  const damping=reduced?1:1-exp(-dt*19)
  p.yaw=shortest(p.yaw,targetYaw,damping)
  p.pitch=lerp(p.pitch,targetPitch,damping)
  const travel=hypot(p.x-oldX,p.z-oldZ);stride+=travel
  const weight=dt&&!reduced?clamp(travel/dt*.6):0
  off=lerp(off,.016*weight*sin(stride*5.5),damping)
  roll=lerp(roll,.0023*weight*cos(stride*2.75),damping)
  if(holdAt&&performance.now()-holdAt>7900){document.body.classList.add('quiet');holdAt=0}
  sync()
 }
 return {tick,pose,release,guide,dispose(){release();menusOff();listeners.forEach(f=>f())}}
}
