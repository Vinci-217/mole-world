import {air} from './neighbor-paint.js'
import {mill,meadow} from './neighbor-mill.js'
import {race} from './neighbor-water.js'
import {smooth,lerp} from './layout.js'
const {abs,sin,hypot,max,min}=Math
// Road and bridge share one survey curve.  The river runs east to west.
export function river(){
 const barriers=[],block=(x,z,r)=>barriers.push({x,z,r})
 const bank=x=>1.1+1.5*sin(.21*x)*smooth(1,11,abs(x))
 const trailX=z=>1.2*smooth(11,5,z)+1.25*sin(z*.34)*smooth(6,14,z)*smooth(18,15,z)
                 +2.7*smooth(-4,-10,z)-1.45*smooth(-10,-17,z)
 const ground=(x,z)=>{
  const coast=abs(z-bank(x)),d=abs(x-trailX(z))
  const slope=.64*smooth(7.1,17,z)+.4*smooth(-7,-19,z)
  const hills=smooth(2.3,9,d)*smooth(5.5,12,coast)*smooth(2.4,6,hypot(x+4.75,z-17.4))*(.38+.36*sin(x*.46+z*.4)+.18*sin(x*.8-z*.54))
  return lerp(-1.32,1+slope+hills+2*smooth(18,28,abs(x)),smooth(3.32,5.4,coast))
 }
 const deck=z=>1.05+1.25*(1-((z-1.1)/5.8)**2)
 const floor=(x,z)=>abs(z-1.1)<=5.8&&abs(x-1.2)<2?deck(z):ground(x,z)+.044
 function walkable(x,z){
  if(x< -17||x>17||z< -19||z>22)return false
  if(abs(z-1.1)<5.99&&abs(x-1.2)<2.2&&abs(x-1.2)>1.35)return false
  if(abs(z-bank(x))<5.34&&abs(x-1.2)>1.35)return false
  if(z< -3.9&&z> -13.8&&x>=-12.8&&x<=-.75)return false
  return !barriers.some(p=>hypot(x-p.x,z-p.z)<p.r)
 }
 const ribbon=Array.from({length:91},(_,i)=>{let z=18-i*.38;return {x:trailX(z),z}})
 const shots={
  gate:{label:'麦田来信',x:0,z:18,yaw:.105,pitch:.064,eye:1.6,fov:53,portrait:{x:0,z:18,yaw:.118,pitch:.055,eye:1.61,fov:61}},
  mill:{label:'水车磨坊',x:-4.4,z:7.57,yaw:.123,pitch:.105,eye:1.49,fov:66},
  span:{label:'河湾戏鸭',x:4.8,z:7.5,yaw:-.49,pitch:-.198,eye:1.53,fov:55},
  harvest:{label:'对岸晚风',x:trailX(-13),z:-13,yaw:2.82,pitch:.028,eye:1.53,fov:55}}
 return {id:'river',name:'麦穗河湾',subtitle:'听水磨歌',arrival:'转过身，风吹过麦田，水车还在转。',shots,
   ribbon,ground,floor,walkable,barriers,block,trailX,bank,deck,portals:[{x:-4.75,z:17.4,r:1.3,target:'court',label:'风铃城庭'}],parts:[air,meadow,mill,race]}
}
