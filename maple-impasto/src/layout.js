// Distances are in metres. Surfaces stay analytic so collision, decoration,
// running water and photography are all registered to the same shoreline.
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b))
export const lerp=(a,b,u)=>a+(b-a)*u
export function smooth(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
export function seeded(seed=1){
 let k=seed>>>0
 return ()=>{k|=0;k=k+0x6D2B79F5|0;let t=Math.imul(k^k>>>15,1|k);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
}
const {sin,cos,abs,hypot,exp,min,max}=Math
function spine(knots,z) {
 for(let i=1;i<knots.length;i++){
  const [a,x]=knots[i-1],[b,y]=knots[i]
  if(z<=b)return lerp(x,y,smooth(a,b,z))
 }
 return knots.at(-1)[1]
}
const bend=[[-45,0],[-26,2],[-16,3],[-6,0],[5.8,0],[10.6,.82],[16.2,-.86],[22,0],[31,.76]]
function trailX(z){return spine(bend,z)}
function sidePath(x){return 4.55+.09*cos(x*.9)+3.5*smooth(-7.6,0,x)}
function trailDistance(x,z){
 const side=hypot(z-sidePath(x),max(0,-10.8-x,x))
 return min(abs(x-trailX(z)),side+.58)
}
function streamCenter(x){return smooth(1.5,7,abs(x))*(.95*sin(x*.24)+.3*sin(x*.46))}
function streamWidth(x){return 2.7+smooth(1.7,6,abs(x))*(.6+.53*sin(x*.35)+.34*cos(x*.93))}
export const span=4.45,rail=1.53
function deck(z){return .9+.47*max(0,1-(z/span)**2)}
function ground(x,z){
 const bank=abs(z-streamCenter(x))-streamWidth(x),ax=abs(x),az=abs(z)
 if(bank<-.84)return -.71+.05*sin(x*1.25+z*3)
 const d=trailDistance(x,z),inWild=smooth(1.2,4.8,d)
 // A folded alluvial lip lets the bridge appear only as the visitor
 // climbs out of the maple tunnel. The shoulder makes a low-angle frame.
 const southern=1.41*smooth(3.52,11.62,z)-.804*smooth(11.62,22.35,z)+.29*smooth(23.8,31,z)
 const northern=2.1*smooth(8,28,-z)
 const verge=(1+.42*sin(x*.423+z*.137)+.5*cos(x*.262-z*.37))*inWild
 const field=.055*sin(z*.56+x*.16)+.032*sin(x*1.35-z*1.28)+.027*cos(x*1.96+z*1.8)
 const bowl=smooth(10,32,ax)*(3.2+1.63*sin(z*.19+x*.12))+smooth(25,46,az)*3.6
 const gate=smooth(7.32,10.4,z)
 const knoll=(.09+.058*cos(2.7*x-z*1.1)+.05*sin(.7*z+x))*smooth(.48,1.43,d)
 const hBanks=gate*(knoll+.115*sin(.81*z+.63*x)*smooth(1.4,3,d)+.033*sin(.91*z))
 const hill=.68+southern+northern+verge*(.64-.32*gate)+field*(1-.46*smooth(4.75,8.15,z)*(1-smooth(1.25,2.05,d)))+bowl+hBanks
 const earth=lerp(-.69,.12,smooth(-.88,.35,bank))+
    smooth(.01,2.84+.66*sin(x*.71),bank)*(hill-.12)
 const approach=(1-smooth(1.93,4.15,ax))*(1-smooth(span+.42,7.42,az))
 const bedding=lerp(earth,.895,smooth(2.74,4.37,az))
 return lerp(earth,bedding,approach)
}
export function mapleLayout(){
 const barriers=[]
 function block(x,z,r){if(Number.isFinite(x+z+r)&&r>0)barriers.push({x,z,r})}
 function walkable(x,z){
  if(abs(x)>22||z< -28||z>25)return false
  if(abs(z)<span&&abs(x)<2.04){if(abs(x)>rail)return false}
  else if(abs(z-streamCenter(x))<streamWidth(x)+.14||ground(x,z)<.01)return false
  for(const b of barriers)if((b.x-x)**2+(b.z-z)**2<b.r*b.r)return false
  return true
 }
 function floor(x,z){
  if(abs(x)<=rail&&abs(z)<span)return deck(z)
  return ground(x,z)
 }
 return {ground,deck,walkable,floor,streamCenter,streamWidth,trailX,sidePath,trailDistance,barriers,block}
}
