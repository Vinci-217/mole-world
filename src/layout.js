// The garden is measured in metres. The route is resampled with tangents locked
// across the bridge so walking, planting exclusions and the trail paint agree.
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
export const mix=(a,b,t)=>a+(b-a)*t
export function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296}
export function hill(x,z,x0,z0,rx,rz){x=(x-x0)/rx;z=(z-z0)/rz;return Math.exp(-x*x-z*z)}
export function hash(x,z){
 let a=Math.imul(x,173567711)+Math.imul(z,59353831)|0
 a=Math.imul(a^(a>>>16),0x7feb352d)
 a=Math.imul(a^(a>>>15),0x846ca68b)
 return ((a^(a>>>16))>>>0)/4294967296
}
export function noise(x,z){
 const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j
 const s=u*u*(3-2*u),t=v*v*(3-2*v)
 return mix(mix(hash(i,j),hash(i+1,j),s),mix(hash(i,j+1),hash(i+1,j+1),s),t)
}
export const points=[[0,38],[-1,32],[-5,27],[-7,22],[-4,16],[-7,11],[-9,9],[-9,-9],[-6,-15],[4,-19],[12,-29],[7,-43],[-7,-49],[-18,-42]]
const tangents=points.map((p,i)=>p.map((_,k)=>(points[Math.min(points.length-1,i+1)][k]-points[Math.max(0,i-1)][k])*.5))
tangents[6]=[0,-3.8]; tangents[7]=[0,-5]
function spline(i,s){
 const s2=s*s,a=(1+2*s)*(1-s)*(1-s), b=(3-2*s)*s2,c=s*(1-s)*(1-s),d=(s-1)*s2
 return points[i].map((v,k)=>a*v+b*points[i+1][k]+c*tangents[i][k]+d*tangents[i+1][k])
}
export const ribbon=[{x:points[0][0],z:points[0][1],s:0}], sections=[]
for(let i=0;i<points.length-1;i++){
 const n=i===6?1:Math.ceil(1.25*Math.hypot(points[i][0]-points[i+1][0],points[i][1]-points[i+1][1]))
 for(let j=1;j<=n;j++){
  const [x,z]=spline(i,j/n),prev=ribbon.at(-1)
  const dx=x-prev.x,dz=z-prev.z,l=Math.hypot(dx,dz)
  ribbon.push({x,z,s:prev.s+l})
  sections.push({x:prev.x,z:prev.z,dx,dz,inv:1/(l*l),lo:Math.min(z,prev.z),hi:Math.max(z,prev.z)})
 }
}
export const length=ribbon.at(-1).s
export function at(s){
 s=clamp(s,0,length)
 let right=1
 while(right<ribbon.length-1&&s>ribbon[right].s)right++
 const a=ribbon[right-1], b=ribbon[right], d=b.s-a.s,k=(s-a.s)/d
 return {x:mix(a.x,b.x,k),z:mix(a.z,b.z,k),dx:(b.x-a.x)/d,dz:(b.z-a.z)/d}
}
export function trail(x,z){
 // Broad-phase AABB per segment is important when scattering grass.
 let d=1e9
 for(let i=0;i<sections.length;i++){
  const v=sections[i],dy=Math.max(v.lo-z,z-v.hi,0)
  if(dy*dy>=d)continue
  const a=x-v.x,b=z-v.z,f=clamp((a*v.dx+b*v.dz)*v.inv)
  const u=a-f*v.dx,w=b-f*v.dz
  d=Math.min(d,u*u+w*w)
 }
 return Math.sqrt(d)
}
// Short gravel turn-off from the bridge route to the front steps.
export const spurPosts=[[-8.5,-10.6],[-12,-10.3],[-16.1,-11.39],[-19.2,-14.8],[-21.8,-17.7],[-21.9,-21.6]]
function spurSegments(){
 // Two rounds of corner-cutting preserve endpoints while softening bends.
 let p=spurPosts
 for(let n=0;n<2;n++){
  const next=[p[0]]
  for(let i=1;i<p.length;i++){
   const a=p[i-1],b=p[i]
   next.push([mix(a[0],b[0],.22),mix(a[1],b[1],.22)],[mix(a[0],b[0],.78),mix(a[1],b[1],.78)])
  }
  next.push(p.at(-1));p=next
 }
 return p.slice(1).map(([x,z],i)=>{const [a,b]=p[i],dx=x-a,dz=z-b;return {a,b,dx,dz,inv:1/(dx*dx+dz*dz)}})
}
const spur=spurSegments()
export function manorSpur(x,z){
 if(x<-25||x>-5||z<-25||z>-7)return 6
 let near=36
 for(const {a,b,dx,dz,inv} of spur){
  const u=x-a,v=z-b,t=clamp((u*dx+v*dz)*inv)
  near=Math.min(near,(u-t*dx)**2+(v-t*dz)**2)
 }
 return Math.sqrt(near)
}
export function river(x){
 const u=x+9
 return (3.55*Math.sin(u*.073)+1.33*Math.sin(u*.11)+.48*Math.sin(u*.29))*smooth(1.7,13,Math.abs(u))
}
export function breadth(x){
 const u=x+9
 return 5.74+3.7*hill(x,0,9,0,9,1)+2.7*hill(x,0,-30,0,8,1)+.52*Math.sin(u*.31)+.38*Math.sin(u*.48)
}
export function edge(x,z){return Math.abs(z-river(x))-breadth(x)}
export function wet(x,z){return edge(x,z)<0}
export function bridgeY(z){return 1+1.65*(1-clamp(z/9,-1,1)**2)}
export function land(x,z) {
 const bank=edge(x,z),cross=1-smooth(1.5,5.8,Math.abs(x+9))
 const lip=smooth(0,3,bank)
 if(bank<0)return Math.max(-2.8, bank*(.44+.22*noise(.52*x,.48*z)))
 const n=noise(x*.12+50,z*.12-8)-.5, micro=(noise(.73*x-20,.64*z)-.5)*.1
 const gravel=1-cross*(1-smooth(10,14,Math.abs(z)))
 const sill=(1+.64*n*gravel)*lip+Math.min(1,bank/.5)*(1-lip)*.20
 const beach=smooth(0,5.6,bank)
 const shield=smooth(16,27,z)*(1-smooth(3,14,Math.abs(x+1)))
 const shelves=z>0?
   11*(.72*clamp((z-9)/29)+.28*smooth(9,38,z))+1.1*smooth(39,49,z)+
    (1-shield)*(3.1*hill(x,z,-17,30,7,8)+4.6*hill(x,z,18,29,10,11)-1.3*hill(x,z,6,23,7,8))
  : 1.25*smooth(-9,-20,z)+1.2*smooth(-17,-51,z)+
    4.4*hill(x,z,-24,-26,13,15)+2.5*hill(x,z,14,-18,10,8)+
    5.8*hill(x,z,22,-42,13,14)+2.5*hill(x,z,1,-45,11,11)+
    2.3*hill(x,z,-20,-45,6,8)
 const perimeter=smooth(34,68,Math.hypot(x,z*.79))
 const folds=(noise(x*.068+37,z*.056)-.42)*2.18+.6*n+micro
 const flatStart=(1-smooth(0,4,Math.hypot(x,z-38)))*.64
 const full=sill+beach*gravel*(shelves+folds*(1-.95*shield)*(1-.8*hill(x,z,-5,17,7,5))+
  perimeter*smooth(1,22,bank)*(2+10*noise(.048*x,.038*z)+3.8*noise(.115*x,.141*z)))
 return mix(full,12,flatStart)
}
export function ground(x,z){return Math.abs(x+9)<=1.83&&Math.abs(z)<=9?bridgeY(z):land(x,z)}
export function createLayout(){
 const obstacles=[],hotspots=[],shades=[]
 function shade(x,z,r,s=.47){if(r>0)shades.push({x,z,r,s})}
 function block(x,z,r){obstacles.push({x,z,r});shade(x,z,r*1.8+.35,.64)}
 function near(x,z,label,callback,r=3){const item={x,z,label,callback,r};hotspots.push(item);return item}
 function clear(x,z,pad=0){
  if(edge(x,z)<.06+pad||trail(x,z)<1.22+pad||
      Math.abs(x+9)<2.1+pad&&Math.abs(z)<10+pad||
      (x+1.9)**2+(z-19)**2<(1.55+pad)**2)return true
  for(let i=0;i<obstacles.length;i++){
   const q=obstacles[i]
   if((q.x-x)**2+(q.z-z)**2<(q.r+pad)**2)return true
  }
  return false
 }
 function walkable(x,z,slop=.21) {
  if(Math.abs(z)<9&&Math.abs(x+9)<2.25) return Math.abs(x+9)<=1.54
  if(edge(x,z)<.12 || ((x/39)**2+((z+6)/55)**2)>1)return false
  for(let i=0;i<obstacles.length;i++){
   const q=obstacles[i]
   if((q.x-x)**2+(q.z-z)**2<(q.r+slop)**2)return false
  }
  return true
 }
 // Test the same exclusion circles, bridge and slope limits as a real step.
 // This is only called when starting a walk, not during the render loop.
 function rejoin(x,z,s,offset){
  if(offset>6.25)return null
  for(let lead=clamp(offset*.9,1.55,4.35);lead>.42;lead-=.6){
   const b=at(s+lead),dx=b.x-x,dz=b.z-z
   const n=Math.ceil(Math.hypot(dx,dz)/.09)
   let y=ground(x,z),valid=true
   for(let i=1;i<=n;i++){
    const u=x+dx*i/n,v=z+dz*i/n,h=ground(u,v)
    if(!walkable(u,v,.23)||Math.abs(h-y)>.8){valid=false;break}
    y=h
   }
   if(valid)return b
  }
  return null
 }
 return {ground,land,edge,manorSpur,river,breadth,wet,bridgeY,trail,points,at,ribbon,length,clear,block,near,shade,shades,obstacles,hotspots,walkable,rejoin}
}

