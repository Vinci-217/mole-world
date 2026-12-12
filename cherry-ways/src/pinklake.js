import {smooth,lerp} from './layout.js'
import {lakeAir} from './pinklake-air.js'
import {lakeWood} from './pinklake-wood.js'
import {lakeDrift} from './pinklake-drift.js'
import {lakeRose} from './pinklake-rose.js'

const {hypot,abs,max,min,sin,cos,sqrt}=Math

// The four views, plank joins, handrails, collisions and guided walk all
// use the same surveyed centreline. +z is the grassy near shore.
export function pinklake(){
 const H=.802,X=-5.47,Z=-7.65,R=4.42,flat=R*sqrt(.75),front=Z+flat
 const portals=[{x:-5.2,z:19.45,r:1.3,target:'cherry',label:'樱花神秘花海'}]
 const barriers=[]
 const block=(x,z,r)=>barriers.push({x,z,r})
 const shore=x=>14.07+.7*sin(x*.51)+.31*cos(x*.74)+.49*sin(x*.2)
 function ground(x,z){
  const d=z-shore(x)
  const bed=lerp(-1.33,.76,smooth(-1.46,1.72,d))
  const outside=smooth(3.45,6.5,hypot(x+5.2,z-19.45))
  const hill=smooth(23,37,z)+.81*smooth(13,28,abs(x))
  return bed+smooth(1.66,4.92,d)*outside*hill*(2.9+1.3*cos(.45*x+.32*z)+.44*sin(.93*z))
 }
 const pierX=z=>3.27*smooth(0,1,(16.2-z)/6.82)-(3.27-X)*smooth(0,1,(9.38-z)/11.72)
 function post(z,d=0){
  const rate=(pierX(z+.009)-pierX(z-.009))/.018
  const n=1/sqrt(1+rate*rate)
  return {x:pierX(z)+n*d,z:z-n*rate*d,ux:n,uz:-n*rate}
 }
 const knots=[],ribbon=[]
 for(let z=20;z>=Z-3.24;){
  const p=post(z);ribbon.push({x:p.x,z})
  z-=.45*p.ux
 }
 for(let z=16.32;z>front;z-=.071*post(z).ux)knots.push(post(z))
 knots.push(post(front))
 function pierGap(x,z){
  if(z>17.7||z<front-1.3)return 100
  if(abs(x-pierX(z))>2.9)return 100
  let d=1e4
  for(const k of knots){
   if(abs(k.z-z)>1.5)continue
   const r=(k.x-x)**2+(k.z-z)**2
   if(r<d)d=r
  }
  return sqrt(d)
 }
 function platform(x,z){
  const a=abs(x-X),b=abs(z-Z)
  return flat-max(b,.8660254*a+.5*b)
 }
 function floor(x,z){
  if(platform(x,z)>=-.04 || pierGap(x,z)<1.19)return H
  return ground(x,z)
 }
 function walkable(x,z){
  if(abs(x)>16.8||z>25.4||z<Z-flat)return false
  if(z<shore(x)+.839&&pierGap(x,z)>.972&&platform(x,z)<.235)return false
  for(const b of barriers)if((x-b.x)**2+(z-b.z)**2<b.r*b.r)return false
  return true
 }
 const shots={
  gate:{label:'芦岸入梦',x:0,z:20,eye:1.57,yaw:.016,pitch:-.051,fov:53,
    portrait:{x:0,z:20,eye:1.55,yaw:.016,pitch:-.044,fov:60}},
  pier:{label:'曲栈听风',x:pierX(8.32),z:8.32,eye:1.47,yaw:.428,pitch:-.071,fov:54,
    portrait:{x:pierX(8.2),z:8.2,eye:1.48,yaw:.485,pitch:-.048,fov:59}},
  pavilion:{label:'坐看霞光',x:X,z:Z+1.62,eye:1.43,yaw:-.12,pitch:.033,fov:69,
    portrait:{x:X,z:Z+1.63,eye:1.46,yaw:-.045,pitch:.017,fov:61}},
  shore:{label:'水上灯影',x:-11.49,z:shore(-11.49)+1.29,eye:1.06,yaw:-.361,pitch:-.024,fov:54,
    portrait:{x:-11.49,z:shore(-11.49)+1.29,eye:1.06,yaw:-.314,pitch:-.009,fov:59}}
 }
 return {id:'pinklake',name:'粉雾镜湖',subtitle:'暮色泊舟',arrival:'到湖心了。回头，可以看见晚霞照亮的来路。',shots,ribbon,
  ground,floor,walkable,block,barriers,portals,shore,pierGap,pierX,post,platform,X,Z,H,R,front,
  parts:[lakeAir,lakeWood,lakeRose,lakeDrift]}
}
