import {air} from './neighbor-paint.js'
import {bazaar} from './neighbor-bazaar.js'
import {smooth} from './layout.js'
const {abs,hypot,sin}=Math
export function market(){
 const barriers=[],block=(x,z,r)=>barriers.push({x,z,r})
 const trailX=z=>.82*sin(z*.33)*smooth(0,9,abs(z))*smooth(18,15,z)
 const ground=(x,z)=>.37+.36*smooth(4,18,z)+.43*smooth(-7,-14,z)
 const floor=(x,z)=>ground(x,z)+.036
 function walkable(x,z){
  if(abs(x)>3.93&&abs(x)<7.258&&[11.472,4.552,-2.368,-9.288].some(t=>abs(z-t)<2.63))return false
  if(abs(abs(x)-6.86)<.39&&[4.96,10.85,20.66].some(t=>abs(z-t-.873*Math.sign(x))<.41))return false
  if(abs(x)>11.75||z>22||z< -14.6)return false
  return !barriers.some(p=>hypot(x-p.x,z-p.z)<p.r)
 }
 const ribbon=Array.from({length:81},(_,i)=>{let z=18-i*.38;return {x:trailX(z),z}})
 const shots={
   gate:{label:'初上灯市',x:0,z:18,yaw:0,pitch:.096,eye:1.62,fov:58},
   stall:{label:'橙子小摊',x:trailX(10.7),z:10.7,yaw:-1.712,pitch:.052,eye:1.4,fov:59},
   square:{label:'广场钟楼',x:0,z:1.2,yaw:0,pitch:.208,eye:1.5,fov:59},
   eve:{label:'长街回眸',x:trailX(-10),z:-10,yaw:3.11,pitch:.1,eye:1.6,fov:57}}
 return {id:'market',name:'橙灯集市',subtitle:'晚风点灯',arrival:'钟声歇了，街边的小摊还没打烊。',shots,ribbon,ground,floor,trailX,walkable,barriers,block,
   portals:[{x:-4.75,z:17.4,r:1.3,target:'court',label:'风铃城庭'}],parts:[air,bazaar]}
}
