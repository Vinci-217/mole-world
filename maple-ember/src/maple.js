import {mapleLayout} from './layout.js'
import {lightwater} from './lightwater.js'
import {canopy} from './canopy.js'
import {passage} from './passage.js'
import {terrain} from './terrain.js'
import {underwood} from './underwood.js'
export function maple(){
 const g=mapleLayout()
 const shots={
  gate:{label:'枫林深处',x:0,z:22,yaw:0,pitch:.029,fov:59,eye:1.11,portrait:{x:0,z:22,yaw:-.034,pitch:.042,fov:67,eye:1.165}},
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
 return {...g,id:'maple',name:'枫叶树林',subtitle:'燃秋',arrival:'到了山脊，回头看看走过的路。',shots,ribbon,joinTrail,
  parts:[lightwater,canopy,passage,terrain,underwood]}
}
