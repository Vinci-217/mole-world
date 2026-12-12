// The garden of the last bell. Heights are in metres. The stair profile
// has three landings; only the eye follows a ramp over the actual treads.
import {clamp,lerp,smooth} from './layout.js'
import {cloudSky} from './cloudsteps-sky.js'
import {roseTerraces} from './cloudsteps-stone.js'
import {roseGarden} from './cloudsteps-roses.js'
const {abs,min,max,hypot}=Math
const rise=.167
const flights=[[10,5.5],[3,-1.5],[-4,-9]]
function trailX(z){
 return 2.27*smooth(10.3,5,z)-3.52*smooth(4.8,-3.1,z)-.89*smooth(-3.3,-9.4,z)
}
function width(z){
 return 3.62+4.58*smooth(7.6,10.4,z)-2.8*smooth(18.7,21.5,z)
  +1.51*(smooth(7.3,5.4,z)-smooth(3.3,1.4,z))
  +1.2*(smooth(.4,-1.95,z)-smooth(-3.6,-5.1,z))
  +3.43*smooth(-8.4,-11.95,z)-3.19*smooth(-17.8,-21.5,z)
}
function ground(x,z){
 let y=0
 for(const [a,b] of flights)y+=2*rise*clamp(a-z,0,a-b)
 return y
}
function tread(z){
 let y=0
 for(const [a,b] of flights)y+=rise*Math.floor(2*clamp(a-z,0,a-b)+.50001)
 return y
}
export function cloudsteps(){
 const barriers=[]
 const block=(x,z,r)=>barriers.push({x,z,r})
 const trailDistance=(x,z)=>abs(x-trailX(z))
 function walkable(x,z){
  if(z>20.8||z< -20.82||trailDistance(x,z)>width(z)-.51)return false
  for(const b of barriers)if((b.x-x)**2+(b.z-z)**2<b.r*b.r)return false
  return true
 }
 const shots={
  gate:{label:'云阶初见',x:0,z:18,yaw:.138,pitch:.083,fov:55,eye:1.51,portrait:{x:0,z:18,yaw:-.023,pitch:.106,fov:55,eye:1.46}},
  rose:{label:'蔷薇转角',x:2.52,z:4.31,yaw:.29,pitch:.157,fov:53,eye:1.49,portrait:{x:2.26,z:4.23,yaw:.24,pitch:.165,fov:54,eye:1.56}},
  bell:{label:'风里听钟',x:-1.88,z:-9.18,yaw:.05,pitch:.348,fov:60,eye:1.55,portrait:{x:-1.45,z:-8.13,yaw:.108,pitch:.312,fov:59,eye:1.49}},
  cloud:{label:'天际花台',x:-2.3,z:-18.16,yaw:-.32,pitch:-.051,fov:56,eye:1.64}
 }
 const ribbon=[]
 for(let i=0;i<=93;i++){const z=18-i*.4;ribbon.push({x:trailX(z),z})}
 return {id:'cloudsteps',name:'蔷薇云阶',subtitle:'风从花上来',arrival:'到云顶了。回头看，风正穿过钟亭。',shots,ribbon,
  ground,floor:ground,tread,trailX,trailDistance,width,walkable,block,barriers,
  portals:[{x:-4.45,z:12.55,r:1.3,target:'cherry',label:'樱花神秘花海'}],
  parts:[cloudSky,roseTerraces,roseGarden]}
}
