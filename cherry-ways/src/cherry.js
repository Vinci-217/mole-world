// A spring headland at blue hour. The two arms of the path end on rounded,
// level terraces, divided by an inlet rather than by a collision-only wall.
import {smooth,clamp,lerp} from './layout.js'
import {springSky} from './cherry-sky.js'
import {orchard} from './cherry-trees.js'
import {flowerWalk} from './cherry-garden.js'
import {eveningLights} from './cherry-lamps.js'
const {abs,hypot,min,max,sin,cos,PI}=Math
const X=5.4,Z=-11.5,L2=X*X+Z*Z
export function cherry(){
 const barriers=[]
 const portals=[
  {x:-X,z:Z,r:1.3,target:'pinklake',label:'粉雾镜湖'},
  {x:X,z:Z,r:1.3,target:'cloudsteps',label:'蔷薇云阶'}
 ]
 function block(x,z,r){if(Number.isFinite(x+z+r)&&r>0)barriers.push({x,z,r})}
 const trailX=z=>.62*sin(z*PI/9)*smooth(1,5,z)*(1-smooth(17,22,z))
 const arm=(x,z)=>clamp((abs(x)*X+z*Z)/L2)
 function trailDistance(x,z){
  const ax=abs(x),t=arm(x,z)
  return min(hypot(x-trailX(z),min(0,z)),hypot(ax-X*t,z-Z*t),max(0,hypot(x,z)-.82),max(0,hypot(ax-X,z-Z)-1.12))
 }
 function bank(x,z){
  const a=abs(x)
  const coast=5.23+10.14*smooth(.26,4.17,a)-9.42*smooth(6.4,19,a)+1.07*sin(x*.63)+.42*sin(x*1.21)
  const side=23.8+sin(z*.38)*1.9+.62*cos(z*.79)
  const u=arm(x,z)
  return max(min(z+coast,side-a,29-z),4.41-hypot(a-X,z-Z),3.27-hypot(a-u*X,z-u*Z))
 }
 function ground(x,z){
  const shore=bank(x,z)
  if(shore< -1.24)return -.86
  const dist=trailDistance(x,z),wild=smooth(1.2,4.35,dist)
  const hill=1.21*smooth(1.3,20,z)+.15*sin(z*.37)*smooth(0,6,z)
  const pebble=.03*sin(1.65*z+.64*x)*cos(1.8*x-z)+.051*sin(.84*z-.46*x)
  const grove=.37+.62*cos(.31*x+.16*z)*sin(.47*z)+.15*cos(.87*x)+1.03*smooth(8,18,abs(x))
  const y=.68+hill+(pebble+grove)*wild+.073*sin(.66*x+.23*z)*smooth(1.7,4.2,dist)
  return lerp(-.86,y,smooth(-1.24,1.65,shore))
 }
 const floor=(x,z)=>ground(x,z)+.033*(1-smooth(1.03,1.37,trailDistance(x,z)))
 function walkable(x,z){
  if(abs(x)>18||z>22||z< -14.7||bank(x,z)<.84)return false
  for(const b of barriers)if((x-b.x)**2+(z-b.z)**2<b.r*b.r)return false
  return true
 }
 const shots={
  gate:{label:'樱雪长廊',x:0,z:18,yaw:0,pitch:.003,eye:1.54,fov:56,portrait:{x:0,z:18,yaw:0,pitch:.017,eye:1.54,fov:60}},
  fork:{label:'花间岔路',x:0,z:0,yaw:0,pitch:.037,eye:1.61,fov:56,portrait:{x:0,z:6.3,yaw:0,pitch:.018,eye:1.63,fov:68}},
  inlet:{label:'水上月亭',x:-2.25,z:-4.83,yaw:-.076,pitch:.031,eye:1.39,fov:43},
  bough:{label:'花下晚灯',x:1.25,z:5.15,yaw:2.67,pitch:.085,eye:1.47,fov:54}
 }
 const ribbon=[]
 for(let i=0;i<=40;i++){const z=18-i*.45;ribbon.push({x:trailX(z),z})}
 return {id:'cherry',name:'樱花神秘花海',subtitle:'月上花汀',arrival:'左边通往粉雾镜湖，右边通往蔷薇云阶。',
  ground,floor,walkable,block,barriers,bank,trailX,trailDistance,arm,portals,shots,ribbon,
  parts:[springSky,orchard,eveningLights,flowerWalk]}
}
