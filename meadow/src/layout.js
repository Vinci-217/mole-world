import {CatmullRomCurve3, Vector3} from 'three'

const {sin,cos,exp,hypot,abs,min,max,floor}=Math
export const lerp=(a,b,t)=>a+(b-a)*t
export const clamp=(v,a,b)=>min(b,max(v,a))
export const smooth=(a,b,v)=>{const x=clamp((v-a)/(b-a),0,1);return x*x*(3-2*x)}
export const hill=(x,z,cx,cz,width,depth=width)=>exp(-(((x-cx)/width)**2+((z-cz)/depth)**2))
export const river=z=>-29+4.4*sin(z*.078-.73)+1.2*sin(z*.194)
export const breadth=z=>2.12+1.32*hill(0,z,0,-13,8)+3.45*hill(0,z,0,32,9)
export const waterLevel=.17
export const waterDistance=(x,z)=>abs(x-river(z))-breadth(z)
export const bridges=[[-32,5],[-34,-24],[-25,24]]
export function onBridge(x,z){
 for(const [,b] of bridges)if(abs(z-b)<1.29&&abs(x-river(b))<breadth(b)+2.64)return true
 return false
}
export const wet=(x,z)=>waterDistance(x,z)<.13&&!onBridge(x,z)
export function baseLand(x,z){
 const west=waterDistance(x,z)
 const roll=.85*sin(x*.116+.42)*cos(z*.09-.48)+.36*cos(x*.17+z*.141)-.25*sin(z*.219+x*.139)
 let h=1.55+roll+5.92*hill(x,z,12,-15,13,14)
   +3.9*hill(x,z,-20,-17,13,17)+8.8*hill(x,z,36,-32,16,14)
   +4.43*hill(x,z,-44,35,16,18)+3.85*hill(x,z,36,25,15,13)
   +2.66*hill(x,z,-11,46,20,12)+4.6*hill(x,z,-2,-48,26,19)
   +.062*sin(x*1.5+sin(z*2.3))+.04*sin(z*1.74+x*.82)
 const cottage=smooth(8.5,4.05,hypot(x-12,z+14))
 h=lerp(h,7.39,cottage)
 h=lerp(h,4.65,smooth(8,2.8,hypot(x-36,z-25)))
 const rim=-.56+.73*smooth(-1.95,0,west)+max(0,west)*.24
 return lerp(rim,h,smooth(.18,7.7,west))
}
// The south crossing shares a single camber between the walking surface
// and its individually fitted boards. Both ends inherit the real crossfall
// of the bank, including where a walker approaches one side of the deck.
const creekX=river(24),creekR=breadth(24)+2.64
const westBank=baseLand(creekX-creekR,24),eastBank=baseLand(creekX+creekR,24)
export function creekDeck(x,z=24){
 const t=clamp((x-creekX+creekR)/(2*creekR),0,1)
 const arc=lerp(westBank,eastBank,t)+.338*4*t*(1-t)
 if(t<.16)return arc+(baseLand(creekX-creekR,z)-westBank)*smooth(.16,0,t)
 if(t>.84)return arc+(baseLand(creekX+creekR,z)-eastBank)*smooth(.84,1,t)
 return arc
}
export function ground(x,z){
 const h=baseLand(x,z)
 if(!onBridge(x,z))return h
 const b=bridges.find(([,v])=>abs(z-v)<1.29)[1]
 if(b===24)return creekDeck(x,z)
 const w=breadth(b),d=abs(x-river(b))
 return max(h,baseLand(x,b),1.03-.85*smooth(w*.48,w+2.6,d))
}
export const trails=[
 [[0,37],[1,27],[0,24],[-1,20],[-3.7,15],[-4.6,10],[-4,6],[-1.1,2],[4,-2],[6.6,-5.8],[11.9,-9.6]],
 [[-4,6],[-10,5],[-16,3],[-23,5],[-28,5],[-34,5],[-39,2],[-42,-5],[-42,-12]],
 [[-16,3],[-19,-2],[-21,-6],[-20,-9.2]],
 [[-39,-4],[-43,-18],[-41,-24],[-36,-24],[-30,-24],[-23,-24],[-14,-25],[-7,-26],[1,-23],[7,-20],[11,-18]],
 [[4,-2],[12,-2],[21,-6],[25,-13],[24,-20],[25,-26],[30,-30],[34,-31],[41,-34]],
 [[-1,21],[3.5,19],[14,20],[24,23],[32,25],[38,24],[42,17],[38,9],[29,3],[21,-6]],
 [[-1,21],[-7,22],[-13,25],[-18,24],[-22,24],[-28,24],[-34,23],[-40,16],[-42,8],[-39,2]],
 [[-6,23],[-13,32],[-16,39],[-7,44],[1,43],[1,34]],
 [[-4.9,-25],[-7,-33],[-1,-40],[6,-44],[12,-40],[21,-37],[30,-30]]
].map(line=>new CatmullRomCurve3(line.map(([x,z])=>new Vector3(x,0,z))))
// A quarter-metre distance atlas lets both flowers and ground pixels share
// curved path margins, without checking every spline on every blade of grass.
const n=561,k=4,r=70,atlas=new Float32Array(n*n).fill(1024)
for(const trail of trails){
 for(const v of trail.getSpacedPoints(Math.ceil(trail.getLength()*4))){
  const a=(v.x+r)*k,b=(v.z+r)*k
  for(let i=max(0,floor(a)-21);i<=min(n-1,floor(a)+21);i++)
   for(let j=max(0,floor(b)-21);j<=min(n-1,floor(b)+21);j++){
    const d=(a-i)**2+(b-j)**2
    if(d<atlas[i+j*n])atlas[i+j*n]=d
   }
 }
}
for(let i=0;i<n*n;i++)atlas[i]=atlas[i]===1024?99:Math.sqrt(atlas[i])/k
export function path(x,z){
 const a=(x+r)*k,b=(z+r)*k,i=floor(a),j=floor(b)
 if(i<0||j<0||i>=n-1||j>=n-1)return 99
 const o=i+j*n
 return lerp(lerp(atlas[o],atlas[o+1],a-i),lerp(atlas[o+n],atlas[o+n+1],a-i),b-j)
}
export const blocks=[]
export function block(x,z,r){blocks.push([x,z,r])}
const avoid=[[12,-14,5.3],[-20,-12,3],[-42,-15,3.9],[34,-31,2.7],[36,25,5.1],[-4,6,3.45],[1.55,19.5,1.4],[5,-44,3.15],[-15,39,3.15]]
export function clear(x,z,pad=0){
 if(path(x,z)<1.08+pad||waterDistance(x,z)<.68+pad)return true
 for(const [u,v,d] of avoid)if((x-u)**2+(z-v)**2<(d+pad)**2)return true
 for(const [u,v,d] of blocks)if((x-u)**2+(z-v)**2<(d+.09+pad)**2)return true
 return false
}
