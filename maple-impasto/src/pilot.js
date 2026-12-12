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
function route(e,p){
 const ribbon=e.ribbon,dist=q=>hypot(q.x-p.x,q.z-p.z)
 let idx=0
 for(let i=0;i<ribbon.length;i++)if(dist(ribbon[i])<dist(ribbon[idx]))idx=i
 const back=idx===ribbon.length-1||dist(ribbon.at(-1))<.68
 const rest=back?ribbon.slice().reverse():ribbon.slice(idx)
 if(rest[0]&&dist(rest[0])<.58&&rest.length>1&&clearLine(e,p,rest[1]))rest.shift()
 if(!rest.length)return null
 if(e.joinTrail){
  const side=e.joinTrail(p)
  if(side?.length){
   const r=join(e,p,side[0]);if(r.length)return {points:[...r,...side.slice(1),...ribbon.filter(q=>q.z<side.at(-1).z)],back:false}
  }
 }
 const start=join(e,p,rest[0])
 return start.length?{points:[...start,...rest.slice(1)],back}:null
}
const KEY=/^(Key[WASDGVPRH]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/
const MOVE=/^(Key[WASD]|Arrow)/
export function pilot(e){
 const {mobile,camera,canvas,reduced,toast,shots}=e
 const p=e.player={x:0,z:0,y:0,yaw:0,pitch:0}
 const keys=new Set(),taps=new Map(),joy=$('joy'),pad=$('pad'),walk=$('walk'),views=$('views'),help=$('helpText')
 const viewButton=$('viewButton')
 const listeners=[]
 function listen(target,name,fn,opts){target.addEventListener(name,fn,opts);listeners.push(()=>target.removeEventListener(name,fn,opts))}
 let gaze=null,stick=null,ax=0,az=0,targetYaw=0,targetPitch=0,view=null,auto=null
 let stride=0,off=0,roll=0,delay=0,still=true,narrow=false,shift=false,holdAt=0
 function menu(node,button,on){node.hidden=!on;button.setAttribute('aria-expanded',String(on))}
 function menusOff(){menu(views,viewButton,false);menu(help,$('help'),false)}
 function mark(name){
  if(data.view===name&&view!==null)return
  data.view=name
  for(const b of views.querySelectorAll('button'))b.setAttribute('aria-current',String(name===b.dataset.shot))
 }
 function wake(){document.body.classList.remove('quiet');holdAt=performance.now()}
 function key(k){return Number(keys.has(k))}
 function toggle(on){
  auto=on?route(e,p):null
  if(on&&!auto)toast('这里的路有点窄，往小径靠近几步再试。')
  data.walk=auto?'auto':'manual'
  walk.setAttribute('aria-pressed',String(!!auto));walk.querySelector('span').textContent=auto?'停下':'漫步'
  if(auto){still=false;delay=0;mark('free')}
 }
 function sync(){
  const fitted=1-smooth(.15,view.eye<1.2?6.48:4.25,stride)
  const angle=lerp(60,view.fov??55,fitted)+(1-smooth(.54,1.35,camera.aspect))*14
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
  const hash='#'+id
  if(location.hash!==hash){try{history.replaceState(null,'',hash)}catch{location.hash=hash}}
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
 help.textContent=mobile?'左下摇杆行走，滑动画面环顾。\n点「漫步」沿路走，再点可停。\n「取景」切换到四处观景点。\n相机存图，房子回入口。':
 'W A S D　行走　·　Shift　快走\n拖动鼠标环顾　·　← →　转身\nG　沿路漫步　·　R　回入口\nP　保存照片　·　V　隐藏界面\nEsc　停下并恢复界面'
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
  if(!ev.target.closest('#viewButton,#views,#help,#helpText'))menusOff()
 },{capture:true})
 listen(window,'keydown',ev=>{
  if(ev.ctrlKey||ev.metaKey||ev.altKey||ev.isComposing)return
  if(ev.code==='Escape'){toggle(false);menusOff();document.body.classList.remove('clean');release();return}
  if(!KEY.test(ev.code))return
  if(!ev.code.startsWith('Shift'))ev.preventDefault()
  if(ev.repeat)return
  wake();keys.add(ev.code)
  if(MOVE.test(ev.code)){if(auto)toggle(false);taps.set(ev.code,performance.now());menusOff()}
  if(ev.code==='KeyG')toggle(!auto)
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
 listen(window,'hashchange',()=>{const id=location.hash.slice(1);if(id!==data.view)pose(id)})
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
 pose(location.hash.slice(1));wake()
 function tick(dt){
  const oldX=p.x,oldZ=p.z
  if(dt>0)taps.clear()
  const f=key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')+az
  const h=key('KeyD')-key('KeyA')+ax
  const turn=key('ArrowLeft')-key('ArrowRight')
  shift=key('ShiftLeft')||key('ShiftRight')
  if(auto){
   const q=auto.points[0],d=hypot(q.x-p.x,q.z-p.z)
   const step=min(d,(shift?4.75:2.2)*dt)/max(.00001,d)
   move((q.x-p.x)*step,(q.z-p.z)*step)
   if(hypot(q.x-p.x,q.z-p.z)<.09)auto.points.shift()
   if(!auto.points.length){
    const text=auto.back?'回到林间入口了。':(e.arrival||'山风到了，四下看看吧。')
    toggle(false);toast(text)
   }else if(dt>0&&step>0&&p.x===oldX&&p.z===oldZ&&q===auto.points[0]){
    toggle(false);toast('前面有阻挡，绕过它再点漫步。')
   }else if((delay-=dt)<=0&&!gaze){
    const next=auto.points.find(q=>hypot(p.x-q.x,p.z-q.z)>4.3)||auto.points.at(-1)
    const dist=hypot(next.x-p.x,next.z-p.z)
    if(dist>.52){
     const ahead=facing(p.x,p.z,next.x,next.z)
     targetYaw=shortest(targetYaw,ahead,1-exp(-dt*2.75))
     const slope=atan2(e.floor(next.x,next.z)-p.y,dist)
     targetPitch=lerp(targetPitch,clamp(.52*slope-.047,-.26,.13),1-exp(-dt*2.35))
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
  if(holdAt&&performance.now()-holdAt>6200){document.body.classList.add('quiet');holdAt=0}
  sync()
 }
 return {tick,pose,release,dispose(){release();listeners.forEach(f=>f())}}
}
