import {clamp,mix,smooth} from './layout.js'
const $=id=>document.getElementById(id)
const state=document.body.dataset
const face=(x,z,tx,tz)=>Math.atan2(x-tx,z-tz)
const turn=(a,b,w)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*w
const labels=[['蔷薇拱门',7],['春坡',24],['溪岸',34],['涟漪桥',54],['庄园草坪',74],['花径',99],['东坡',115],['玻璃花房',1e3]]
// x, z, yaw, pitch, then optional vertical lens (at landscape aspect) and
// height. A location is a walkable point, not a cutaway or a forced flyby.
const shots={
 gate:[.65,38,.247,-.049,53,1.30],slope:[-8.05,25.35,.107,-.037,52,1.37],
 vine:[-6.53,21.53,-.171,-.137,56,1.29],
 friend:[-4.97,19.23,-1.47,-.207],
 bridge:[-8.63,11.44,.047,.022],
 stream:[-1.75,9.35,.86,-.114],
 grove:[1.23,-18.15,-1.6,.128],
 postcard:[-10.28,-9.32,.873,.315,55,1.76],
 manor:[-10.8,-11.4,.34,.255],ridge:[7,-43,2.73,-.14],
 end:[-13.69,-38.27,.803,.349,51,1.32]
}
// In a narrow frame favour the doorway and the path over a bisected hedge.
const portraitShots={
 gate:[-.18,38,.26,-.086,58,1.38],
 manor:[-9.18,-5.28,.364,.185],
 postcard:[-11.69,-9.31,.751,.293,58,1.72],
 slope:[-6.81,25.42,.223,-.08,58,1.47],
 vine:[-6.57,22.23,-.248,-.15,58,1.38],
 end:[-13.69,-38.27,.929,.329,58,1.44]
}
// Open in the garden at human height. #gate and R still begin at metre zero.
function linkedView(){
 const id=location.hash.slice(1)||'postcard'
 return Object.hasOwn(shots,id)?id:'gate'
}
function nearby(env,p){
 let found=Infinity, best=null
 for(const h of env.hotspots){
  const d=Math.hypot(h.x-p.x,h.z-p.z)
  if(d<=h.r&&d<found){found=d;best=h}
 }
 return best
}
export function pilot(env){
 const {camera,player:p,ground,at,length,walkable,mobile,reduced,toast,canvas,unlock}=env
 const keys=new Set(),pending=new Map(),pad=$('pad'),joy=$('joy'),walk=$('walk'),use=$('use')
 const sense=mobile?.0053:.0036
 const hint=$('hint'),where=$('where'),help=$('helpText'),views=$('views'),viewButton=$('viewButton')
 let hop=0,distance=0,automatic=false,targetYaw=0,targetPitch=0,lean=0,step=0
 let movementX=0,movementZ=0,viewID=null,moveID=null,cx=0,cy=0,touchTime=0,dx=0,dy=0
 let focus=null,go=0,label='',turnBack=0,join=null,posed=false,narrow=false
 const walkingEye=p.eye
 let lens=1,shotEye=walkingEye
 const controlKey='KeyW KeyA KeyS KeyD ArrowUp ArrowDown ArrowLeft ArrowRight KeyR KeyT KeyG KeyP KeyE KeyH ShiftLeft ShiftRight KeyV'.split(' ')
 if(mobile||innerWidth<=720)hint.textContent='左侧移动　·　右侧环顾　·　轻点脚印漫步'
 help.textContent=mobile||innerWidth<=720?'拖动左侧摇杆行走，右手滑动环顾。\n点脚印沿路漫步，再点可停下。\n太阳换时辰，相机存图，小屋回拱门。':'WASD  行走　·　Shift  快走　·　拖动环顾\n↑ ↓  前后　·　← →  转身　·　E  互动\nG  漫步　·　T  时辰　·　M  原曲\nR  回拱门　·　P  存图　·　V  隐藏界面'
 function toggleAuto(on){
  automatic=on;walk.classList.toggle('on',on)
  walk.setAttribute('aria-pressed',String(on))
  const flag=on?'停下':'漫步'
  walk.setAttribute('aria-label',on?'停下':'沿小径漫步')
  walk.querySelector('span').textContent=flag
  state.walk=on?'auto':'manual'
  join=null
  if(!on)return
  if(distance>length-.18&&go<.28){home();toggleAuto(true);return}
  // Framed locations can lie off the ribbon, e.g. next to the lilies.
  // Take one verified diagonal to rejoin; never snap the visitor to the path.
  if(go>.74){
   join=env.rejoin(p.x,p.z,distance,go)
   if(!join){toggleAuto(false);toast('先回到小径附近，再点漫步');return}
  }
  posed=false;turnBack=0
 }
 function locate(){
  let d=1e4
  for(let i=1;i<env.ribbon.length;i++){
   const a=env.ribbon[i-1],b=env.ribbon[i],k=b.s-a.s
   const u=(b.x-a.x)/k,v=(b.z-a.z)/k
   const sub=clamp((p.x-a.x)*u+(p.z-a.z)*v,0,k)
   const e=Math.hypot(p.x-a.x-u*sub,p.z-a.z-v*sub)
   if(e<d){distance=a.s+sub;d=e}
  }
  go=d
 }
 function place(key){
  toggleAuto(false)
  narrow=camera.aspect<.82;posed=true;turnBack=0
  const [x,z,yaw,pitch,fov=58,eye=walkingEye]=
   (narrow&&Object.hasOwn(portraitShots,key)?portraitShots[key]:shots[key])||shots.gate
  lens=Math.tan(58*Math.PI/360)/Math.tan(fov*Math.PI/360)
  shotEye=eye
  p.x=x;p.z=z;p.y=ground(x,z);p.yaw=targetYaw=yaw;p.pitch=targetPitch=pitch
  lean=0;step=0;hop=0;locate();sync()
  state.view=key
  state.x=p.x.toFixed(2);state.z=p.z.toFixed(2);state.yaw=p.yaw.toFixed(3);state.route=distance.toFixed(1)
 }
 function sync(){
  // Settle into a walking lens by *distance* travelled, never a timed zoom.
  // Thus drag, frame-rate changes and standing still keep the composition.
  const framed=1-smooth(.12,6.5,step/5.2)
  const zoom=mix(1,lens,framed*smooth(.75,1.42,camera.aspect))
  if(zoom!==camera.zoom){camera.zoom=zoom;camera.updateProjectionMatrix()}
  p.eye=mix(walkingEye,shotEye,framed)
  camera.position.set(p.x,p.y+p.eye+hop,p.z)
  camera.rotation.set(p.pitch,p.yaw,lean,'YXZ')
  camera.updateMatrixWorld()
 }
 function home(){
  keys.clear();place('gate')
  if(location.hash!=='#gate')location.hash='gate'
 }
 function wake(){
  unlock()
  document.body.classList.remove('quiet')
  touchTime=performance.now()
 }
 function interact(){if(focus){toggleAuto(false);focus.callback()}}
 function toggleHelp(){views.hidden=true;viewButton.setAttribute('aria-expanded','false');help.hidden=!help.hidden}
 function closeViews(){if(!views.hidden){views.hidden=true;viewButton.setAttribute('aria-expanded','false')}}
 viewButton.onclick=()=>{help.hidden=true;views.hidden=!views.hidden;viewButton.setAttribute('aria-expanded',String(!views.hidden))}
 views.addEventListener('click',e=>{
  const key=e.target.closest('button')?.dataset.shot
  if(!Object.hasOwn(shots,key))return
  if(location.hash!=='#'+key)location.hash=key
  place(key);closeViews();viewButton.focus({preventScroll:true})
 })
 window.addEventListener('pointerdown',e=>{if(!e.target.closest('#views,#viewButton'))closeViews()})
 $('help').onclick=toggleHelp;walk.onclick=()=>toggleAuto(!automatic);$('home').onclick=home;use.onclick=interact
 $('tools').addEventListener('click',e=>{if(!e.target.closest('#help'))help.hidden=true})
 window.addEventListener('pointerdown',e=>{if(!e.target.closest('#music'))wake()},{capture:true})
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return
  if(e.code==='Escape'){toggleAuto(false);help.hidden=true;closeViews();document.body.classList.remove('clean');return}
  if(!controlKey.includes(e.code))return
  if(e.code!=='ShiftLeft'&&e.code!=='ShiftRight')e.preventDefault()
  if(e.repeat)return
  wake();keys.add(e.code)
  if(/^Key[WASD]$|^Arrow/.test(e.code)){toggleAuto(false);pending.set(e.code,performance.now())}
  if(e.code==='KeyG')toggleAuto(!automatic)
  if(e.code==='KeyR')home()
  if(e.code==='KeyT')$('time').click()
  if(e.code==='KeyP')$('photo').click()
  if(e.code==='KeyE')interact()
  if(e.code==='KeyH')toggleHelp()
  if(e.code==='KeyV')document.body.classList.toggle('clean')
 })
 // Keep a tap shorter than a frame, even while the driver compiles shaders.
 window.addEventListener('keyup',e=>{
  if(pending.has(e.code)&&keys.has(e.code))tick(clamp((performance.now()-pending.get(e.code))*.001,.022,.1))
  keys.delete(e.code);pending.delete(e.code)
 })
 function resetPad(){moveID=null;movementX=movementZ=0;joy.style.transform=''}
 function release(){keys.clear();pending.clear();viewID=null;resetPad()}
 window.addEventListener('blur',release)
 document.addEventListener('visibilitychange',release)
 window.addEventListener('hashchange',()=>{const key=linkedView();if(key!==state.view)place(key)})
 // A bare postcard may be rotated on a phone; never reset a visitor's aim or position.
 window.addEventListener('resize',()=>{if(posed&&narrow!==(camera.aspect<.82))place(state.view)})
 function stick(e){
  if(e.pointerId!==moveID)return
  const a=pad.getBoundingClientRect(),x=e.clientX-a.left-a.width*.5,y=e.clientY-a.top-a.height*.5
  const r=Math.max(a.width*.32,Math.hypot(x,y))
  movementX=x/r;movementZ=-y/r
  joy.style.transform='translate('+movementX*a.width*.32+'px,'+-movementZ*a.height*.32+'px)'
 }
 pad.onpointerdown=e=>{if(moveID==null){toggleAuto(false);moveID=e.pointerId;pad.setPointerCapture(moveID);stick(e)}}
 pad.onpointermove=stick
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(moveID===e.pointerId)resetPad()}
 canvas.onpointerdown=e=>{
  if(viewID!=null)return
  viewID=e.pointerId;cx=e.clientX;cy=e.clientY
  canvas.setPointerCapture(viewID);help.hidden=true
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointermove=e=>{
  if(e.pointerId!==viewID)return
  const x=e.clientX-cx,y=e.clientY-cy;cx=e.clientX;cy=e.clientY
  targetYaw-=x*sense;targetPitch=clamp(targetPitch-y*sense,-1.38,1.37)
  posed=false;turnBack=3.2
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===viewID)viewID=null}
 const key=k=>Number(keys.has(k))
 function stepTo(x,z){
  const y=ground(x,z)
  if(walkable(x,z)&&Math.abs(y-p.y)<.85){p.x=x;p.z=z;return true}
  return false
 }
 function move(dx,dz){
  const s=Math.ceil(Math.hypot(dx,dz)/.095)
  if(s<1)return
  dx/=s;dz/=s
  for(let i=0;i<s;i++){
   if(!stepTo(p.x+dx,p.z+dz)){
    stepTo(p.x+dx,p.z)
    stepTo(p.x,p.z+dz)
   }
   p.y=ground(p.x,p.z)
  }
 }
 place(linkedView())
 return tick
 function tick(dt){
  if(dt>0)pending.clear()
  const oldX=p.x,oldZ=p.z
  const v=key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')+movementZ
  const h=key('KeyD')-key('KeyA')+movementX
  if(automatic){
   if(join&&Math.hypot(join.x-p.x,join.z-p.z)<.15)join=null
   const next=join||at(distance+1.3),ahead=at(distance+5.2)
   const speed=(key('ShiftLeft')||key('ShiftRight'))?3.6:1.72
   const angle=face(p.x,p.z,next.x,next.z)
   const step=Math.min(Math.hypot(next.x-p.x,next.z-p.z),dt*speed)
   move(-Math.sin(angle)*step,-Math.cos(angle)*step)
   locate()
   turnBack-=dt
   if(turnBack<=0&&viewID==null){
    const arrival=smooth(length-9,length-2,distance)
    const facade=smooth(46,53,distance)*(1-smooth(57,67,distance))
    // On the optional walk let the valley unfold, then look through the
    // arch. The old downhill tangent pointed into the gravel at both bends.
    const overlook=1-smooth(11,18,distance)
    const downhill=1-smooth(21,29,distance)
    const road=turn(face(p.x,p.z,ahead.x,ahead.z),face(p.x,p.z,-11,-12),.65*overlook)
    const plaza=turn(road,face(p.x,p.z,-20,-25),facade*.77)
    const bearing=turn(plaza,face(p.x,p.z,-21,-44),arrival)
    targetYaw=turn(targetYaw,bearing,1-Math.exp(-dt*2.7))
    const slope=Math.atan2(ground(ahead.x,ahead.z)-p.y,5.3)
    const facadePitch=Math.atan2(10.9-(p.y+p.eye),Math.hypot(p.x+20,p.z+25))
    const reveal=mix(-.112,-.18,smooth(12,21,distance))
    const groundLine=mix(clamp(slope*.65-.11,-.42,.10),reveal,downhill)
    const eyeLine=mix(groundLine,facadePitch*.82,facade*.84)
    targetPitch=mix(targetPitch,mix(eyeLine,.29,arrival),1-Math.exp(-dt*2.1))
   }
   if(distance>length-.17&&go<.28){toggleAuto(false);toast('到了玻璃花房。四下看看吧。')}
   else if(dt>0&&step>0&&oldX===p.x&&oldZ===p.z){toggleAuto(false);toast('绕过前面的石头，再点漫步')}
  } else {
   if(v||h||key('ArrowLeft')||key('ArrowRight'))posed=false
   targetYaw+=(key('ArrowLeft')-key('ArrowRight'))*dt*1.64
   if(v||h){
    const speed=(key('ShiftLeft')||key('ShiftRight')?4.52:2.72)*dt/Math.max(1,Math.hypot(v,h))
    move((h*Math.cos(p.yaw)-v*Math.sin(p.yaw))*speed,(-h*Math.sin(p.yaw)-v*Math.cos(p.yaw))*speed)
    locate()
   }
  }
  const damping=reduced?1:1-Math.exp(-dt*19)
  p.yaw=turn(p.yaw,targetYaw,damping)
  p.pitch=mix(p.pitch,targetPitch,damping)
  const stride=Math.hypot(p.x-oldX,p.z-oldZ);step+=stride*5.2
  const weight=!reduced&&dt?clamp(stride/dt*.52):0
  hop=mix(hop,.018*weight*Math.sin(step),damping)
  lean=mix(lean,.0028*weight*Math.cos(step*.5),damping)
  sync()
  focus=nearby(env,p)
  if(focus){
   const value=typeof focus.label==='function'?focus.label():focus.label
   use.hidden=!value;use.textContent=(mobile?'':'E　')+value
  }else if(!use.hidden)use.hidden=true
  const lane=p.x< -9.5&&env.manorSpur(p.x,p.z)<1.75
  const landmark=lane?(p.z< -17?'白石庄园':'画中花径'):labels.find(v=>v[1]>distance)?.[0]||'玻璃花房'
  if(landmark!==label){label=landmark;where.textContent=label}
  if(touchTime&&performance.now()-touchTime>5900)document.body.classList.add('quiet')
  state.x=p.x.toFixed(2);state.z=p.z.toFixed(2);state.yaw=p.yaw.toFixed(3);state.route=distance.toFixed(1)
 }
}

