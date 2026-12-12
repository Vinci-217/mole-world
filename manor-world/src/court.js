// Wind-bell Court. All dimensions and guide marks below are in metres.
import {courtDay} from './court-day.js'
import {palace} from './court-palace.js'
import {parterre} from './court-garden.js'
import {processional} from './court-processional.js'
import {clamp,smooth} from './layout.js'

const {abs, min, max, hypot, sin, cos, PI}=Math
export function court(){
 const barriers=[],portals=[
  {x:-10,z:-6,r:1.3,target:'river',label:'麦穗河湾'},
  {x: 10,z:-6,r:1.3,target:'market',label:'橙灯集市'}]
 const block=(x,z,r)=>barriers.push({x,z,r})
 const arm=(x,z)=>clamp((abs(x)+4-z)/20)
 function trailDistance(x,z){
  const t=arm(x,z)
  return min(hypot(x,min(z-4,0)),hypot(abs(x)-10*t,z-4+10*t),
   max(0,hypot(x,z-4)-1.8),max(0,hypot(abs(x)-10,z+6)-1.15))
 }
 const trailX=z=>0
 const ground=(x,z)=>.43*smooth(14,23,z)+.08*smooth(3,-8,z)
 const floor=(x,z)=>ground(x,z)+.028
 const walkable=(x,z)=>{
  if(abs(x)>15.6||z>21.9||z< -10.35||hypot(x,(z-6)*.78)>18.4)return false
  for(const b of barriers)if((x-b.x)**2+(z-b.z)**2<b.r*b.r)return false
  return true
 }
 const shots={
  gate:{label:'初见钟楼',x:0,z:18,yaw:0,pitch:.145,eye:1.77,fov:51,portrait:{x:0,z:18,yaw:0,pitch:.177,eye:1.85,fov:66}},
  fork:{label:'归风广场',x:0,z:4,yaw:0,pitch:.207,eye:1.68,fov:72,portrait:{x:0,z:12.7,yaw:0,pitch:.188,eye:1.72,fov:98}},
  chime:{label:'风铃回廊',x:-4.27,z:-3.85,yaw:-.303,pitch:.351,eye:1.57,fov:73},
  rose:{label:'花径晴晖',x:1.43,z:10.71,yaw:.257,pitch:.163,eye:1.24,fov:54}
 }
 const ribbon=Array.from({length:29},(_,i)=>({x:0,z:18-.5*i}))
 return {id:'court',name:'风铃城庭',subtitle:'晨钟初鸣',arrival:'左去河湾，右往集市。',ground,floor,walkable,block,barriers,trailX,trailDistance,arm,portals,shots,ribbon,parts:[courtDay,processional,palace,parterre]}
}
