import {mapleLayout} from './layout.js'
import {lightwater} from './lightwater.js'
import {canopy} from './canopy.js'
import {passage} from './passage.js'
import {terrain} from './terrain.js'
import {underwood} from './underwood.js'
export function maple(){
 const g=mapleLayout()
 const shots={
  gate:{label:'林间入口',x:0,z:22,yaw:0,pitch:-.002,fov:57,eye:1.53,portrait:{x:0,z:22,yaw:-.072,pitch:.018,fov:61,eye:1.54}},
  stream:{label:'倚石听溪',x:-8,z:4.6,yaw:-1.025,pitch:-.054,fov:56,eye:1.32,portrait:{x:-8.65,z:4.63,yaw:-.896,pitch:-.067,fov:60,eye:1.31}},
  bridge:{label:'枫桥夕照',x:.18,z:.8,yaw:-.158,pitch:.04,fov:56,eye:1.58},
  ridge:{label:'回望山谷',x:2,z:-26,yaw:3.064,pitch:-.097,fov:53,eye:1.65}
 }
 const ribbon=[]
 for(let i=0;i<=96;i++){const z=22-.5*i;ribbon.push({x:g.trailX(z),z})}
 function joinTrail(p){
  if(p.x> -2||Math.abs(p.z-g.sidePath(p.x))>1.85)return
  const out=[]
  for(let x=Math.max(-10.5,p.x);x<0;x+=.42)out.push({x,z:g.sidePath(x)})
  out.push({x:0,z:g.sidePath(0)})
  return out
 }
 return {...g,id:'maple',name:'枫叶树林',subtitle:'雨后余晖',arrival:'到了山脊，回头看看走过的路。',shots,ribbon,joinTrail,
  parts:[lightwater,canopy,passage,terrain,underwood]}
}
