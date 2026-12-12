import * as T from 'three'
import {createLayout,smooth,clamp,mix} from './layout.js'
import {studio,grade} from './common.js'
import {pilot} from './pilot.js'
import {init as botany} from './botany.js'
import {init as atmosphere} from './atmosphere.js'
import {village} from './hamlet.js'
import {init as terrain} from './terrain.js'
import {init as canopy} from './canopy.js'
import {init as passage} from './passage.js'
import {init as blossomArch} from './blossom-arch.js'
import {init as fauna} from './fauna.js'
import {init as enchantment} from './enchantment.js'
import {init as river} from './river.js'
import {init as shoreFlowers} from './shore-flowers.js'
import {init as airborne} from './airborne.js'
import {init as music} from './music.js'

const $=id=>document.getElementById(id), canvas=$('world')
const state=document.body.dataset,query=new URLSearchParams(location.search)
const mobile=matchMedia('(pointer: coarse)').matches||innerWidth<720
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
if(query.get('clean')==='1')document.body.classList.add('clean')
let toastTime
function toast(text,ms=2800){
 $('note').textContent=text;$('note').hidden=false
 clearTimeout(toastTime);toastTime=setTimeout(()=>$('note').hidden=true,ms)
}
function fail(text){
 $('boot').hidden=false
 $('boot').innerHTML='神秘花海<small></small><button>重新载入</button>'
 $('boot').querySelector('small').textContent=text
 $('boot').querySelector('button').onclick=()=>location.reload()
}
// The stock soft PCF filter compares sixteen depths to the same point.
// In grazing light that hatches the bridge and the steep sunward steps.
// Keep the 4x4 footprint, but compare against the actual receiving plane:
// close contacts get a narrow edge and distant branches the full filter.
function gardenShadow(chunks){
 // Rails, leaf cards and the underside of the eaves are double sided.
 // Bias them towards the light even if their authored winding is reversed.
 chunks.shadowmap_vertex=chunks.shadowmap_vertex.replace(
  'shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias',
  'shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias * ((mat3(directionalShadowMatrix[ i ])*shadowWorldNormal).z > 0. ? -1. : 1.)')
 const frag=chunks.shadowmap_pars_fragment
 const start=frag.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )')
 const end=frag.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )',start)
 let filter=frag
 if(start>=0 && end>start){
  filter=frag.slice(0,start)+`
   #elif defined( SHADOWMAP_TYPE_PCF_SOFT )
    vec2 pix=shadowCoord.xy*shadowMapSize-.5;
    vec2 pitch=fract(pix);
    vec2 darkness=vec2(0.),mass=vec2(0.);
    float gap=0.;
    for(int j=-1;j<=2;j++)for(int k=-1;k<=2;k++){
     vec2 delta=vec2(k,j)-pitch;
     vec2 nearW=max(vec2(0.),vec2(1.29)-abs(delta));
     vec2 farW=clamp(vec2(2.)-abs(delta),vec2(0.),vec2(1.));
     vec2 w=vec2(nearW.x*nearW.y,farW.x*farW.y);
     vec2 uv=(pix+delta+.5)/shadowMapSize;
     float z=unpackRGBAToDepth(texture2D(shadowMap,uv));
     float difference=shadowCoord.z+dot(delta,tilt)-z;
     float blocked=smoothstep(-.000028,.000045,difference);
     darkness+=blocked*w;
     mass+=w;
     gap+=w.y*clamp(difference,0.,.016);
    }
    vec2 penumbra=darkness/mass;
    float width=smoothstep(.00052,.0088,gap/max(.03,darkness.y));
    shadow=1.-mix(penumbra.x,penumbra.y,width);
   `+frag.slice(end)
  // Derivatives are evaluated before branching at the map perimeter.
  filter=filter.replace('shadowCoord.z += shadowBias;',`
   shadowCoord.z += shadowBias;
   #if defined( SHADOWMAP_TYPE_PCF_SOFT )
    vec3 q=vec3(shadowCoord.xy*shadowMapSize,shadowCoord.z);
    vec3 ax=dFdx(q),ay=dFdy(q);
    float det=ax.x*ay.y-ax.y*ay.x;
    vec2 grad=vec2(ax.z*ay.y-ay.z*ax.y,ay.z*ax.x-ax.z*ay.x);
    vec2 tilt=clamp(grad/(abs(det)>.0000001?det:1.),vec2(-.0012),vec2(.0012));
   #endif`)
 }
 // Fade only the outer margin of the moving atlas, not nearby geometry.
 chunks.shadowmap_pars_fragment=filter.replace(
  'return mix( 1.0, shadow, shadowIntensity );',
  'vec2 rimUV=min(shadowCoord.xy,vec2(1.0)-shadowCoord.xy);\n'+
  'return mix(1.0,shadow,shadowIntensity*smoothstep(.002,.11,min(rimUV.x,rimUV.y)));')
}
function start(){
 let renderer
 try{renderer=new T.WebGLRenderer({canvas,antialias:!mobile,alpha:false,powerPreference:'high-performance'})}
 catch(e){fail('此浏览器未启用 WebGL 2。\n请开启硬件加速，或在 Safari / Chrome 中打开。');return}
 grade(T,renderer)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 gardenShadow(T.ShaderChunk)
 const scene=new T.Scene()
 const camera=new T.PerspectiveCamera(58,1,.062,1100)
 const sunLight=new T.DirectionalLight(0xffe8bc,3.75),skyLight=new T.HemisphereLight(0xcce4ff,0xaf956b,1.5)
 scene.add(skyLight,sunLight,sunLight.target)
 const side=mobile?23:29
 Object.assign(sunLight.shadow.camera,{left:-side,right:side,top:side,bottom:-side,near:1,far:165})
 sunLight.shadow.camera.updateProjectionMatrix()
 sunLight.castShadow=true;sunLight.shadow.mapSize.setScalar(mobile?1024:2048)
 sunLight.shadow.bias=mobile?-.000086:-.000057
 sunLight.shadow.normalBias=mobile?.010:.006
 scene.fog=new T.FogExp2(0xa2c7ee,.00375)
 const light={sun:1,night:0,phase:.68,dir:new T.Vector3(),color:new T.Color(),fog:new T.Color(),sky:new T.Color(),wind:.65}
 const player={x:0,z:38,pitch:-.175,yaw:.13,y:12,eye:1.67}
 let unlock
 const enter=new Promise(resolve=>{unlock=resolve})
 const env={...createLayout(),T,canvas,scene,renderer,camera,player,mobile,reduced,enter,unlock,toast,sunLight,skyLight,light}
 const points=[['morning','清晨',.293],['day','晴昼',.468],['gold','斜阳',.685],['dream','萤暮',.768],['night','星夜',.854]]
 let current=points.findIndex(([v])=>v===query.get('time'))
 if(current<0)current=1
 let phase=points[current][2],target=phase
 studio(env);env.frame.dreamAmount.value=points[current][0]==='dream'?1:0;env.setSun(0,phase)
 function timeLabel(){
  const [id,text]=points[current];state.time=id
  $('time').querySelector('span').textContent=text
  $('time').title=text+' · 切换时辰（T）'
 }
 timeLabel()
 $('time').onclick=()=>{
  current=(current+1)%points.length;target=points[current][2];timeLabel()
  if(target<phase-.5)target+=1
  toast('神秘花海　·　'+points[current][1],1800)
 }
 const baseline=mobile?Math.min(1.6,devicePixelRatio):Math.min(1.75,devicePixelRatio)
 let quality=1
 function resize(){
  const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
  camera.aspect=w/h;camera.fov=58+17*(1-smooth(.55,1.35,camera.aspect))
  camera.updateProjectionMatrix()
  const ratio=Math.min(baseline,Math.sqrt((mobile?1.12e6:2.68e6)/(w*h)))*quality
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)
 }
 resize();addEventListener('resize',resize)
 const control=pilot(env)
 const update=[atmosphere,village,passage,blossomArch,canopy,fauna,botany,terrain,airborne,music,enchantment,shoreFlowers,river].map(f=>f(env)).filter(f=>typeof f==='function')
 const focus=new T.Vector3(Infinity,Infinity,Infinity),sun=new T.Vector3()
 const center=new T.Vector3(),fwd=new T.Vector3()
 const across=new T.Vector3(),uphill=new T.Vector3()
 const texel=2*side/sunLight.shadow.mapSize.x
 function shadow(){
  camera.getWorldDirection(fwd)
  center.set(player.x+fwd.x*11,player.y*.67,player.z+fwd.z*11)
  if(focus.distanceToSquared(center)<49&&sun.distanceToSquared(light.dir)<.000085)return
  focus.copy(center);sun.copy(light.dir)
  // Keep the projected grid fixed to the valley as the atlas follows
  // the walker. Recentring then moves the map by whole texels only.
  across.set(sun.z,0,-sun.x).normalize()
  uphill.crossVectors(sun,across)
  for(const axis of [across,uphill]){
   const u=focus.dot(axis)
   focus.addScaledVector(axis,Math.round(u/texel)*texel-u)
  }
  sunLight.target.position.copy(focus)
  sunLight.position.copy(focus).addScaledVector(sun,74)
  renderer.shadowMap.needsUpdate=true
 }
 let previous=0,t=0,first=true,running=true,save=false,frames=0,smoothed=.016
 let requested=0
 $('photo').onclick=()=>{save=true}
 function animate(now){
  if(!running)return
  const elapsed=previous?Math.max(0,(now-previous)*.001):0
  const dt=Math.min(.1,elapsed)
  previous=now;t+=dt
  control(dt)
  const moving=Math.abs(phase-target)>.0001
  if(moving){
   phase=mix(phase,target,reduced?1:1-Math.exp(-4*dt))
   if(Math.abs(phase-target)<.0001)phase=target
  }else{
   if(phase>=1){phase--;target--}
   // Slow ambient drift. Manual choices stay in the selected period instead
   // of forcing players to race a clock during a walk or photograph.
   phase=target=points[current][2]+Math.sin(t*.010)*.012
  }
  const a=env.frame.dreamAmount;const aim=points[current][0]==='dream'?1:0
  a.value=mix(a.value,aim,reduced?1:1-Math.exp(-3.2*dt))
  env.setSun(t,phase%1)
  shadow()
  const tick={dt,t,player,camera,light,...light}
  for(const fn of update)fn(tick)
  renderer.render(scene,camera)
  if(save){
   save=false
   canvas.toBlob(blob=>{
    if(!blob){toast('请再试一次');return}
    const url=URL.createObjectURL(blob),a=document.createElement('a')
    a.download='神秘花海-'+$('where').textContent+'-'+points[current][1]+'.png'
    a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
   })
  }
  if(first){
   first=false;$('boot').hidden=true;state.ready='true'
   state.triangles=String(renderer.info.render.triangles)
   state.draws=String(renderer.info.render.calls)
  }
  frames++
  if(frames>28&&elapsed>0&&elapsed<.23){
   smoothed=mix(smoothed,elapsed,.03)
   if(frames%120===0){
    const next=clamp(quality+(smoothed>.047?-.12:smoothed<.022?.08:0),.68,1)
    if(Math.abs(next-quality)>.001){quality=next;resize()}
   }
  }
  requested=requestAnimationFrame(animate)
 }
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();running=false;cancelAnimationFrame(requested);state.ready='false';fail('正在等待显卡恢复')
 })
 canvas.addEventListener('webglcontextrestored',()=>{
  focus.setScalar(Infinity);resize();previous=0;first=true;running=true;requested=requestAnimationFrame(animate)
 })
 document.addEventListener('visibilitychange',()=>{previous=0})
 requested=requestAnimationFrame(animate)
}
try{start()}catch(error){console.error(error);fail('场景未能加载，请刷新后再试。')}

