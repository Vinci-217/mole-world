// The garden is made of solids, not camera-facing scenic plates. Small static
// parts share an indexed, spatially-batched mesh for their family of paints.
import * as T from 'three'
import {ground,wet,baseLand,river,breadth,waterDistance,waterLevel,path,clear,block,trails,bridges,clamp,smooth,lerp} from './layout.js'
const {PI,sin,cos,pow,sqrt,exp,hypot,min,max,abs,floor,atan2}=Math,TAU=2*PI
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion()
const Y=V(0,1,0),Z=V(0,0,1),X=V(1,0,0)
const palette=new Map(),tint=h=>{
 if(h?.isColor)return h
 if(!palette.has(h))palette.set(h,new T.Color(h))
 return palette.get(h)
}
const blend=(a,b,t)=>tint(a).clone().lerp(tint(b),clamp(t,0,1))
const dim=(c,k)=>tint(c).clone().multiplyScalar(k)
let seed=819125
function rnd(a=0,b=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return lerp(a,b,seed/4294967296)}
const pick=a=>a[floor(rnd(0,a.length))]
const sph=new T.SphereGeometry(1,10,7),round=new T.SphereGeometry(1,16,11),small=new T.SphereGeometry(1,7,4),chip=new T.IcosahedronGeometry(1,0),cube=new T.BoxGeometry()
const jot=V(),a0=V(),n0=V(),axis=Q(),M=new T.Matrix4(),N=new T.Matrix3()
const tubes=new Map()
function cylinder(a,b,sides){
 const top=Math.round(b/max(.001,a)*20)/20,k=top+':'+sides
 if(!tubes.has(k))tubes.set(k,new T.CylinderGeometry(top,1,1,sides,1,false))
 return tubes.get(k)
}
const lambert=()=>new T.MeshLambertMaterial({vertexColors:true})
const timber=lambert(),boughs=lambert(),earth=lambert(),leaves=lambert(),lightpaint=lambert()
leaves.side=T.DoubleSide
const lampMaterial=new T.MeshBasicMaterial({vertexColors:true})
timber.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 vCarve;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCarve=position;')
 s.fragmentShader='varying vec3 vCarve;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec3 p=vCarve*vec3(3.2,.66,3.9);
  float wood=sin(p.x*9.4+sin(p.z*5.+p.y*4.)*1.62+sin(1.8*p.y+p.z)*1.73+p.z*5.);
  float vein=1.-smoothstep(.0,.15,abs(wood-.60));
  diffuseColor.rgb*=1.+(.087*wood-.112*vein)*(1.-smoothstep(4.,22.,distance(vCarve,cameraPosition)));
 `)
}
boughs.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 vTwig;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTwig=position;')
 s.fragmentShader='varying vec3 vTwig;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec2 p=vTwig.xz+vTwig.y*vec2(.25,.82);
  float m=sin(8.7*p.x+sin(p.y*4.5)*2.)*cos(5.*p.y-p.x)+.41*sin(p.y*17.+p.x*11.5);
  float f=1.-smoothstep(9.,42.,distance(vTwig,cameraPosition));
  diffuseColor.rgb*=1.+f*(.063*m+.063*smoothstep(.44,.68,m));
 `)
}
class Batch{
 constructor(){this.p=[];this.n=[];this.c=[];this.i=[]}
 vertex(p,n,c,k=1){
  this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.c.push(c.r*k,c.g*k,c.b*k)
 }
 primitive(geo,at,size,paint,rot=null,push=null){
  const p=geo.attributes.position,n=geo.attributes.normal,i=geo.index?.array
  M.compose(at,rot||axis.identity(),size);N.getNormalMatrix(M)
  const o=this.p.length/3,col=typeof paint==='function'?null:tint(paint)
  for(let k=0;k<p.count;k++){
   jot.fromBufferAttribute(p,k);n0.fromBufferAttribute(n,k)
   const color=col||paint(jot,n0)
   if(push)push(jot,n0)
   this.vertex(jot.applyMatrix4(M),n0.applyNormalMatrix(N),color)
  }
  if(i)for(let k=0;k<i.length;k++)this.i.push(o+i[k]);else for(let k=0;k<p.count;k++)this.i.push(o+k)
 }
 egg(at,size,c,rot=null,g=sph,shape=null){this.primitive(g,at,size,c,rot,shape)}
 rect(at,size,c,rot){this.primitive(cube,at,size,c,rot)}
 post(a,b,base,top,c,sides=9){
  const dir=b.clone().sub(a),q=Q().setFromUnitVectors(Y,dir.clone().normalize())
  this.primitive(cylinder(base,top,sides),a.clone().lerp(b,.5),V(base,dir.length(),base),c,q)
 }
 curve(points,start,end,col,L=10,S=8){
  const line=new T.CatmullRomCurve3(points),P=this.p.length/3
  let U=null
  for(let i=0;i<=L;i++){
   const u=i/L,pt=line.getPoint(u),t=line.getTangent(u),r=lerp(start,end,u)
   if(!U)U=V().crossVectors(t,abs(t.y)>.92?Z:Y).normalize()
   const B=V().crossVectors(t,U).normalize()
   U=V().crossVectors(B,t).normalize()
   for(let j=0;j<S;j++){
    const a=j*TAU/S
    const dir=V().addScaledVector(U,cos(a)).addScaledVector(B,sin(a))
    const pos=pt.clone().addScaledVector(dir,r*(1+.047*cos(3*a+u*4)))
    const k=.905+.095*sin(a*1.21+u*.55)+.063*cos(a*4+u)
    this.vertex(pos,dir,tint(col),k)
    if(i){
     const p=P+i*S+j,q=P+i*S+((j+1)%S)
     this.i.push(p-S,q-S,p,p,q-S,q)
    }
   }
  }
 }
 leaf(at,to,w,paint,angle=0,fold=.22){
  const d=to.clone().sub(at).normalize()
  const side=V().crossVectors(d,abs(d.y)>.95?Z:Y).normalize().applyAxisAngle(d,angle)
  const n=V().crossVectors(side,d).normalize(),o=this.p.length/3
  const a=at.clone().lerp(to,.47),m=a.clone().addScaledVector(n,fold*w)
  this.vertex(at,n,tint(paint),.66)
  this.vertex(a.clone().addScaledVector(side,w),n,tint(paint),1.02)
  this.vertex(m,n,tint(paint),1.16)
  this.vertex(a.clone().addScaledVector(side,-w),n,tint(paint),.84)
  this.vertex(to,n,tint(paint),1.08)
  this.i.push(o,o+1,o+2,o+2,o+1,o+4,o,o+2,o+3,o+2,o+4,o+3)
 }
 finish(scene,material,cast=true,receive=true){
  if(!this.p.length)return
  const g=new T.BufferGeometry()
  for(const [a,arr] of [['position',this.p],['normal',this.n],['color',this.c]])g.setAttribute(a,new T.Float32BufferAttribute(arr,3))
  g.setIndex(this.i);g.computeBoundingSphere()
  const m=new T.Mesh(g,material)
  m.castShadow=cast;m.receiveShadow=receive;scene.add(m)
  this.p=this.n=this.c=this.i=null
  return m
 }
}
const turn=(x,y,z)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
export function init(env){
 const {scene,near,toast}=env
 seed=831922
 const wood=new Batch(),stone=new Batch(),trees=new Batch(),buds=new Batch(),sail=new Batch(),lamps=new Batch()
 const glints=[],ticks=[]
 const timberRed=0x935531,bark=0x704337,inner=0x503733,honey=0xeebd62,brass=0xaf693a
 const fresh=[0x6ea631,0x92c947,0xabc941,0x397831,0x65b23f]
 const deep=[0x367445,0x477c3a,0x23623b,0x54953e,0x5ea543]
 const cold=[0x267562,0x43894a,0x347856,0x40844e,0x538c42]
 const ember=[0xffca5c,0xff8847,0xffe380,0xffb754]
 function rock(x,z,r,h=r*.56,c=0x9ba98d,y=ground(x,z),spin=rnd(0,TAU)){
  const roll=turn(rnd(-.09,.09),spin,rnd(-.1,.1))
  stone.egg(V(x,y,z),V(r,h,r*rnd(.51,.86)),p=>dim(c,.83+p.y*.25),roll,small,(p)=>{p.x+=.11*p.y*p.z;p.y+=.09*p.x*p.z})
 }
 function canopy(batch,a,w,h,d,c,quality=1,leaflets=0){
  const seed=rnd(0,TAU),top=blend(c,0xbed757,.12),low=blend(c,0x174940,.51)
  const g=quality===0?small:quality===1?sph:round
  batch.egg(a,V(w,h,d),p=>blend(low,top,.48+.47*p.y+.09*sin(8*p.x+4*p.z+seed)),turn(.07,seed,.057),g,p=>{
   const v=1+.066*sin(4.8*p.x+5.1*p.z+seed)*cos(4.3*p.y+seed)+.048*cos(6*p.y+5*p.z)
   p.multiplyScalar(v);p.y+=.062*sin(5*p.x+2*p.z)
  })
  for(let i=0;i<leaflets;i++){
   const th=rnd(0,TAU),y=rnd(-.89,.78),rho=sqrt(1-y*y)
   const p=a.clone().add(V(w*cos(th)*rho,h*y,d*sin(th)*rho))
   const l=rnd(.13,.29)*min(2,w)
   const q=p.clone().add(V(cos(th)*l,(.35+y)*l,sin(th)*l))
   buds.leaf(p,q,l*.46,blend(c,0xb9df53,rnd(.08,.46)),rnd(-1.1,1.1))
  }
 }
 function tree(x,z,k=1,hero=false,colors=fresh){
  const root=V(x,ground(x,z)-.18*k,z),base=root.clone()
  const lean=rnd(-.56,.56),spin=rnd(0,TAU)
  const pt=(a,b,c)=>root.clone().add(V(a*k,b*k,c*k))
  const knots=[base.clone().add(V(0,-.23,0)),pt(-.18,.67,.11),pt(.05,1.88,-.18),pt(lean,3.65,.08),pt(lean*.4,5.22,-.1)]
  wood.curve(knots,.62*k,.19*k,bark,hero?18:9,hero?12:8)
  block(x,z,.55*k)
  const nq=hero?10:5
  for(let i=0;i<nq;i++){
   const a=TAU*i/nq+spin+rnd(-.22,.22),s=sin(a),c=cos(a),r=k*rnd(1.26,1.96)
   const tail=V(x+c*r,ground(x+c*r,z+s*r)-.08,z+s*r)
   wood.curve([pt(-.12,rnd(.62,1.35),0),pt(c*.49,.4,s*.49),pt(c*.86,.22,s*.86),tail],k*.21,k*.04,blend(bark,0x885639,rnd(.04,.79)),hero?8:5,6)
   if(hero)wood.curve([pt(c*.49-.16,.62,s*.49+.04),pt(c*.43-.05,1.25,s*.43-.04),pt(c*.38+lean*.16,2.01,s*.38-.11),pt(c*.29+lean*.8,3.45,s*.29+.059)],k*.037,k*.013,i%3===0?inner:0x9b6848,9,5)
  }
  const bundles=hero?8:5
  for(let i=0;i<bundles;i++){
   const a=TAU*i/bundles+spin+rnd(-.17,.17),s=sin(a),c=cos(a),h=3.92+rnd(.2,1.87),r=rnd(1.61,2.4)
   const fork=pt(lean*.48,2.17+.95*(i%2),-.06)
   const tip=pt(c*r+lean,h,s*r)
   const wing=pt(c*1.35+lean,h-.86,s*1.35)
   wood.curve([fork,pt(lean+c*.52,3.15+.41*(i%2),s*.43),wing,tip],k*.29,k*.067,blend(bark,timberRed,.21),hero?10:5,hero?9:6)
   const base=pick(colors)
   canopy(trees,tip,k*1.66,k*1.47,k*1.62,base,1,hero?38:0)
   const lobes=hero?8:3
   for(let j=0;j<lobes;j++){
    const d=rnd(0,TAU),size=k*rnd(.56,.99)
    const p=tip.clone().add(V(k*1.33*cos(d),k*rnd(-.71,.82),k*1.33*sin(d)))
    canopy(trees,p,size,size*rnd(.8,1.2),size*1.05,blend(base,pick(colors),rnd(.11,.48)),hero?1:0,hero?12:0)
    if(hero&&j%3===0)wood.curve([wing,wing.clone().lerp(p,.57).add(V(.14,.15,-.13)),p],.116*k,.031*k,bark,5,5)
   }
  }
  canopy(trees,pt(.11,5.88,-.12),2.34*k,1.8*k,2.2*k,pick(colors),hero?2:1,hero?60:0)
  for(let j=0;j<(hero?10:4);j++){
   const a=rnd(0,TAU)
   canopy(trees,pt(1.94*cos(a),5.98+rnd(-.57,.79),1.74*sin(a)),1.3*k,1.15*k,1.33*k,pick(colors),hero?1:0,hero?22:0)
  }
  if(hero){
   for(let j=0;j<8;j++){
    const a=rnd(-PI,PI),size=rnd(.26,.68)*k
    const at=pt(cos(a)*1.06,.29,sin(a)*1.03)
    canopy(trees,at,size*.91,size*.71,size*.85,pick(deep),1,12)
   }
  }
 }
 // A condensed distant tree silhouette costs very little and leaves the
 // foreground detailed. Gaps in the belt make the hills beyond visible.
 function copse(x,z,k,pigment){
  const y=baseLand(x,z)-.16
  wood.post(V(x,y,z),V(x+.18*k,y+k*4.7,z),k*.36,k*.13,0x84553e,5)
  const at=V(x,y+k*4.55,z)
  canopy(trees,at,k*2.58,k*2.56,k*2.55,pigment,0)
  for(let j=0;j<4;j++){
   const a=PI*.5*j+rnd(-.45,.45)
   canopy(trees,at.clone().add(V(1.72*k*cos(a),k*rnd(-.4,.68),1.72*k*sin(a))),k*1.72,k*1.41,k*1.63,blend(pigment,pick(cold),.27),0)
  }
 }
 const origins=[
  [-7.08,16.72,1.08,true,deep],[8.84,12.86,.88,true,fresh],
  [-20,-12,1.9,true,cold],[-25,-4,1.03,false,deep],[-16.22,-17.31,1.13,false,deep],
  [19,-16.32,.8,false,fresh],[6.05,-14.96,.62,false,fresh],[16.92,-21.8,.95,false,deep],
  [-46,-6.72,1.24,false,fresh],[-45,-22,.91,false,deep],[-38.1,12.8,.97,false,cold],
  [-31,36,.95,false,deep],[-15,16.94,.77,false,fresh],[27,14.89,.79,false,fresh],
  [42,27.51,.92,false,deep],[32,32,.68,false,fresh],[23,38.66,1.24,false,deep],
  [4,36,.86,false,fresh],[-20,44,1.25,false,cold],[-9,40,.66,false,fresh],
  [-6,-36,.7,false,cold],[20,-40,.81,false,fresh],[42,-32,1.1,false,cold]
 ]
 for(const s of origins)tree(...s)
 for(let i=0;i<142;i++){
  const a=i*2.3999,d=rnd(55,80)
  const x=sin(a)*d,z=cos(a)*d
  if(waterDistance(x,z)<2.1||abs(x)<11&&z<0||cos(a*5.7)<-.4&&d>60)continue
  copse(x,z,rnd(.7,1.95),pick(i%3===0?cold:deep))
 }
 for(let i=0;i<175;i++){
  const a=rnd(0,TAU),r=rnd(13,68),x=cos(a)*r,z=sin(a)*r
  if(clear(x,z,1.11)||abs(x)<8&&z>4||x>0&&x<17&&z>-14&&z<17||sin(x*.35+z*.23)<-.15)continue
  const d=rnd(.37,1.65)
  for(let j=-1;j<=1;j++){
   const u=x+j*d*.77,v=z+rnd(-.24,.24)
   canopy(trees,V(u,ground(u,v)+d*.24,v),d*.76,d*rnd(.52,.84),d*.73,pick(j?deep:fresh),1,3)
  }
 }
 // Blown glass seed lamps, a loop of vines, with the first flower carried by
 // the visitor's eye along the whole length of the curved approach.
 function bell(at,k=1,shade=0xffd770){
  const {x,y,z}=at
  const cap=V(x,y+.28*k,z)
  wood.post(cap,cap.clone().add(V(0,.12*k,0)),.22*k,.09*k,0x936335,8)
  wood.post(cap,at.clone().add(V(0,-.02*k,0)),.094*k,.22*k,0x62a16b,10)
  wood.post(at,at.clone().add(V(0,-.068*k,0)),.256*k,.248*k,honey,10)
  glints.push(x,y-.095*k,z)
  lamps.egg(V(x,y-.09*k,z),V(.108*k,.132*k,.108*k),shade,null,small)
  wood.post(at,V(x,y-.48*k,z),.021*k,.014*k,0x9a5535,5)
  buds.leaf(V(x,y-.45*k,z),V(x+.11*k,y-.82*k,z),.089*k,0xe97c4d,.34)
 }
 function blossom(center,r,angle,color,tip=0xf9cd52){
  const N=5,slope=rnd(-.36,.36),z=V(0,0,1).applyQuaternion(turn(slope,angle,0))
  const normal=V().crossVectors(Y,z).normalize(),up=V().crossVectors(z,normal)
  for(let j=0;j<N;j++){
   const a=j*TAU/N
   const along=V().addScaledVector(normal,cos(a)).addScaledVector(up,sin(a))
   const side=V().crossVectors(along,z)
   const rot=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(side,along,z))
   sail.egg(center.clone().addScaledVector(along,r*.6),V(r*.46,r*.64,r*.235),p=>blend(color,0xfff7d0,.18+.16*p.y),rot,small)
  }
  sail.egg(center.clone().addScaledVector(z,.183*r),V(.35*r,.35*r,.29*r),tip,null,sph)
 }
 function tendril(points,col=0x579538,leaves=24,k=1){
  const line=new T.CatmullRomCurve3(points)
  wood.curve(points,.034*k,.013*k,col,min(20,points.length*3),5)
  for(let i=0;i<leaves;i++){
   const p=line.getPointAt((i+.4)/leaves)
   const a=(i%2===0?-.92:1.12)+rnd(-.38,.38)
   const l=k*rnd(.13,.324),toward=p.clone().add(V(l*sin(a),l*rnd(-.76,.58),l*cos(a)))
   buds.leaf(p,toward,l*.48,pick(fresh),rnd(-1.22,1.1))
  }
 }

 const archX=-4,archZ=6,archY=ground(archX,archZ)
 const ring=t=>V(archX+2.82*cos(PI*t),archY+.015+4.38*pow(max(0,sin(PI*t)),.885),archZ+.19*cos(TAU*t)+.04*sin(5*TAU*t))
 for(let i=0;i<4;i++){
  const points=[]
  for(let j=0;j<=30;j++){
   const t=j/30,a=i*PI*.5+t*TAU*2.43
   const p=ring(t)
   p.x+=cos(a)*cos(PI*t)*.17
   p.y+=cos(a)*sin(PI*t)*.17
   p.z+=sin(a)*.14
   if(!j||j===30)p.y=ground(p.x,p.z)-.2
   points.push(p)
  }
  wood.curve(points,.117,.085,[0x4d6d31,0x6f9831,0x47834c,0x52592e][i],65,8)
 }
 for(let i=0;i<195;i++){
  const t=rnd(.004,.996),a=ring(t),s=rnd(.14,.54)
  const d=rnd(0,TAU),n=V(cos(d),rnd(-.35,.68),sin(d)).normalize()
  const p=a.clone().addScaledVector(n,rnd(.09,.26))
  if(i%4===0)canopy(trees,p,.293,.27,.26,pick(fresh),0,3)
  buds.leaf(p,p.clone().addScaledVector(n,s),s*.445,pick(fresh),rnd(-1.2,1.2))
 }
 for(let i=0;i<17;i++){
  const t=(i+.6)/17,at=ring(t)
  const front=(i%3===2?-1:1);at.z+=front*.264
  blossom(at,i===8?.47:rnd(.16,.31),front===1?.1:3.04,pick([0xffc738,0xffe998,0x89c5fb,0xff8b5c,0xfff9dc]))
 }
 for(const side of [-1,1]){
  const x=archX+side*2.82,y=ground(x,archZ)
  block(x,archZ,.38)
  rock(x,archZ,.49,.385,0x90855d)
  for(let i=0;i<6;i++){
   const a=i/6*TAU
   rock(x+cos(a)*.51,archZ+sin(a)*.43,rnd(.13,.31),.17,0xb9ae7e)
  }
  tendril([V(x,y+.25,archZ),V(x+side*.55,y+1.71,archZ+.06),V(x+side*.79,y+2.79,archZ+.01),V(x+side*1.31,y+3.06,archZ-.07),V(x+side*1.83,y+2.45,archZ+.11)],0x4d803e,28,1.42)
 }
 for(const x of [-1.75,-1.26,.63,1.55]){
  const p=ring(Math.acos(x/2.82)/PI),k=rnd(.53,.73)
  const q=p.clone().add(V(0,-rnd(.3,.55),0))
  wood.post(p,q,.017,.011,honey,5);bell(q,k)
 }
 // Narrow suspended chains of flower-shaped wind chimes at the old tree.
 const oldTreeY=ground(-20,-12)
 for(let i=0;i<9;i++){
  const th=-.95+i*.2375,x=-20+sin(th)*4.7,z=-12+cos(th)*3.52
  const canopyY=oldTreeY+6.58+rnd(.5,2.17),reachY=ground(x,z)+rnd(2.2,4.64)
  const top=V(x,canopyY,z),bot=V(x,reachY,z)
  wood.post(top,bot,.018,.016,0x915b3a,5)
  for(let j=0;j<4;j++){
   const p=bot.clone().lerp(top,.08+j*.17)
   lamps.egg(p,V(.052,.079,.052),pick(ember),null,small)
   buds.leaf(p,p.clone().add(V((j%2?-.22:.26),-.27,.08)),.129,pick(fresh),.15)
  }
  bell(bot,rnd(.71,1.12),pick(ember))
 }
 const swingX=-22.95,swingZ=-9.17,swingY=ground(swingX,swingZ)
 for(const q of [-1,1]){
  const x=swingX+.76*q
  wood.curve([V(x,swingY+.67,swingZ),V(x-.026,swingY+3,swingZ-.018),V(x-.15,swingY+6.43,swingZ-.15),V(x+1,swingY+8.44,swingZ-.83)],.042,.04,0xba7946,12,6)
 }
 for(let i=-1;i<=1;i++)wood.rect(V(swingX,swingY+.69,swingZ+i*.205),V(1.68,.12,.193),i?0xa96c43:0xbb8044)
 block(swingX,swingZ,.67)
 // Hand-laid stone treads along stretches of well-used path. Keep most of
 // the trail as bare compacted earth, and never put a slab through a bridge.
 const slope=(x,z)=>V(ground(x-.09,z)-ground(x+.09,z),.18,ground(x,z-.09)-ground(x,z+.09)).normalize()
 for(const [i,route] of trails.entries()){
  const n=Math.round(route.getLength()/1.16)
  for(let j=0;j<n;j++){
   const s=(j+rnd(.22,.68))/n,p=route.getPointAt(s),u=route.getTangentAt(s)
   if(waterDistance(p.x,p.z)<2.9)continue
   const line=Math.sin(s*PI*4.18+1)+.32*sin(s*PI*6.88)
   if(line>.28&&i!==0||rnd()<.39&&i===0)continue
   const side=rnd(-.22,.27)+(j%2?-.19:.19)
   const x=p.x+u.z*side,z=p.z-u.x*side,y=ground(x,z)
   const q=Q().setFromUnitVectors(Y,slope(x,z)).multiply(turn(0,atan2(u.x,u.z)+rnd(-.24,.24),0))
   const col=pick([0xe0c894,0xd1ba88,0xcdb283,0xdcbf8f,0xc6b58a])
   stone.egg(V(x,y+.014,z),V(rnd(.39,.72),.073,rnd(.28,.39)),v=>dim(col,.78+.217*v.y),q,small)
   if(j%3===0){
    const x1=x+rnd(-.29,.24),z1=z+rnd(.38,.54)
    stone.egg(V(x1,ground(x1,z1)+.017,z1),V(.186,.045,.126),col,q,small)
   }
  }
 }
 for(let n=0;n<745;n++){
  const route=pick(trails),s=rnd(.0,.997),p=route.getPointAt(s),u=route.getTangentAt(s)
  const side=(n%2===0?-1:1)*rnd(.68,1.45)
  const x=p.x+u.z*side,z=p.z-u.x*side,y=ground(x,z)
  if(waterDistance(x,z)<2.8)continue
  const w=rnd(.037,.138)
  stone.egg(V(x,y+.018,z),V(w,w*.277,w*.63),pick([0x9e875e,0xc4a66e,0xb79060,0xf2d7ac]),turn(0,rnd(0,PI),0),chip)
 }
 // The boardwalk spans the physical wet band; planks follow the exact same
 // longitudinal profile as the walker's foot height, not the silhouette.
 for(const [,z] of bridges){
  const x=river(z),r=breadth(z)+2.64,n=2*Math.ceil(r/.345)
  for(let j=0;j<n;j++){
   const x0=x-r+(j+.5)*2*r/n,y=ground(x0,z)
   const q=turn(0,rnd(-.01,.01),atan2(ground(x0+.1,z)-ground(x0-.1,z),.2))
   wood.rect(V(x0,y-.05,z),V(2*r/n-.011,.183,2.94+rnd(-.07,.085)),pick([0xab6b3d,0xb77641,0xbb8451,0xa86b46]),q)
   for(const side of [-1,1])wood.egg(V(x0,y+.05,z+side*1.13),V(.041,.028,.041),0x594b3b,null,small)
  }
  for(const side of [-1,1]){
   const Z0=z+side*1.29
   const poles=[]
   for(let j=0;j<=6;j++){
    const u=x+(j-3)*r/3,h=ground(u,z)
    wood.post(V(u,h-.81,Z0),V(u,h+.98,Z0),.113,.095,timberRed,8)
    for(const d of [.71,.77,.84])wood.post(V(u,h+d,Z0),V(u,h+d+.048,Z0),.109,.108,0xdcb06e,8)
    wood.egg(V(u,h+.98,Z0),V(.11,.079,.11),0xd9a560,null,small)
    poles.push(V(u,h+.81,Z0))
    if(j===0||j===6){wood.post(V(u,h+.94,Z0),V(u,h+1.33,Z0),.058,.034,brass,7);bell(V(u,h+1.35,Z0),.74)}
   }
   for(let j=0;j<6;j++){
    const p=poles[j],q=poles[j+1]
    wood.curve([p,p.clone().lerp(q,.5).add(V(0,-.18,0)),q],.047,.044,0xd6a661,7,6)
   }
  }
 }
 // Fern-laced stones along the waterline, quiet enough to see the water.
 for(let i=0;i<446;i++){
  const z=rnd(-60,57),s=i%2===0?-1:1,x=river(z)+s*(breadth(z)+rnd(-.25,.81))
  if(bridges.some(([,b])=>abs(z-b)<1.84)||sin(z*.42+s*.46)<-.18)continue
  const r=rnd(.13,.64)
  rock(x,z,r,r*.62,pick([0x889b81,0x7c8a6c,0x98a384,0x9b9267]))
  for(let h=0;h<5;h++){
   const at=V(x+s*.21,baseLand(x,z),z)
   buds.leaf(at,at.clone().add(V(rnd(-.21,.21),rnd(.25,.7),rnd(-.24,.26))),rnd(.031,.076),pick(deep),rnd(-1.2,1.2))
  }
 }
 // Pads, buds and white lilies cluster in two shallow pools.
 for(let i=0;i<62;i++){
  const z=(i%2===0?32:-12)+rnd(-6.05,5.31)
  const x=river(z)+(i%3===1?-1:1)*(breadth(z)-rnd(.64,2.29)),r=rnd(.17,.49)
  if(waterDistance(x,z)>-.36)continue
  stone.egg(V(x,waterLevel+.029,z),V(r,.022,r*.88),pick([0x348d69,0x58a653,0x398250]),turn(0,rnd(0,TAU),0),sph)
  if(i%4===1){
   for(let k=0;k<8;k++){
    const a=k*TAU/8
    sail.egg(V(x+.123*cos(a),waterLevel+.127,z+.123*sin(a)),V(.132,.067,.061),0xfff3d5,turn(0,-a,.4),small)
   }
   sail.egg(V(x,waterLevel+.151,z),V(.103,.084,.093),0xffc446,null,small)
  }
 }
 // The breeze carries a trail of petals at the arch, a cloud of fireflies
 // at the wishing tree, and a quiet scattering of pollen at golden hour.
 // One instanced mesh per motion family keeps this independent of flower LOD.
 function burst(x,y,z,style,swatches){
  const stars=style==='light',n=stars?123:104,parts=[]
  const g=stars?small:sph
  const mat=stars?new T.MeshBasicMaterial({color:0xfff5aa}):new T.MeshLambertMaterial({color:0xfffaf0,side:T.DoubleSide})
  const m=new T.InstancedMesh(g,mat,n),dummy=new T.Object3D()
  m.frustumCulled=false;m.visible=false;m.position.set(x,y,z);m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m)
  for(let i=0;i<n;i++){
   m.setColorAt(i,tint(pick(swatches)))
   parts.push([rnd(0,TAU),rnd(.31,2.51),rnd(-.04,.27),rnd(.024,.069),rnd(.67,1.24)])
  }
  let age=30
  ticks.push(({dt,t})=>{
   if(age>9.4){m.visible=false;return}
   m.visible=true;age+=dt
   for(let i=0;i<n;i++){
    const [a,r,l,k,f]=parts[i],p=clamp((age*f/5-l)/(1-l),0,1)
    const u=a+p*(stars?4.45:2.19),v=k*sin(PI*p)**.37
    const phase=t*4+a*5
    if(stars){
     dummy.position.set(r*cos(u),p*4.61+.46*sin(phase*.69),r*sin(u))
     dummy.scale.setScalar(v*(.75+.48*sin(phase)))
    }else{
     dummy.position.set(r*1.22*cos(u)+.65*sin(phase*.39),3.68-3.84*p+sin(p*PI)*.64,r*sin(a)+p*3.26)
     dummy.scale.set(v,v*1.68,v*.26);dummy.rotation.set(phase,phase*.65,u)
    }
    dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)
   }
   m.instanceMatrix.needsUpdate=true
  })
  return ()=>{age=0}
 }
 const wreath=burst(archX,archY,archZ,'petal',[0xffefad,0xffbe38,0xff8c4b,0xfff7ed,0x9ddcfe])
 const wishes=burst(-20,oldTreeY+.34,-10.05,'light',[0xffee89,0xffd872,0xebffaf,0xd9fff9])
 near(-4,6.95,archY+1.65,'摇落一阵花雨',wreath)
 near(-20,-8.25,oldTreeY+1.5,'放飞萤火',wishes)

 // Wind dais: a curved low fence at the lip of the hill, a great petal
 // rotor with hand-rolled folded silk sails, and smaller pinwheels flanking it.
 let faster=0,rotorAngle=0
 ticks.push(({t,dt,wind})=>{faster=max(0,faster-dt);rotorAngle-=dt*wind*(.39+2.92*smooth(0,5,faster))})
 function rose(x,z,k,angle,spin,cols){
  const y=ground(x,z),c=V(x,y+2.51*k,z),top=c.clone().add(V(0,.11*k,0))
  wood.post(V(x,y-.44,z),top,.147*k,.089*k,timberRed,11)
  block(x,z,.118*k)
  for(let i=0;i<6;i++){
   const h=y+(.24+i*.398)*k
   wood.post(V(x,h,z),V(x,h+.047*k,z),.162*k-.011*i*k,.16*k-.011*i*k,honey,10)
  }
  for(let i=0;i<6;i++){
   const a=i*TAU/6
   rock(x+cos(a)*.29*k,z+sin(a)*.29*k,.294*k,.303*k,0x7c8b64)
  }
  const q=turn(0,angle,0),f=V(0,0,1).applyQuaternion(q)
  const pivot=c.clone().addScaledVector(f,.312*k)
  wood.post(c,pivot,.071*k,.084*k,honey)
  const wheel=new Batch(),wings=8
  for(let i=0;i<wings;i++){
   const a=i*TAU/wings,base=cols[i%cols.length]
   const at=(r,u,z)=>V(r*sin(a+u),r*cos(a+u),z)
   wheel.post(at(.095,0,0),at(1.395,.04,0),.034,.014,0xe4b463,6)
   const first=wheel.p.length/3
   for(let j=0;j<=13;j++){
    const u=j/13,r=.134+1.264*u,w=sin(PI*u)**.63
    const c=blend(base,0xffffda,.12+.29*u),n=V(0,0,1)
    wheel.vertex(at(r,.067*u-.38*w,.025-.197*w),n,c,.73)
    wheel.vertex(at(r,.077*u,.049+.122*w),n,c,1.06)
    wheel.vertex(at(r,.054*u+.274*w,.018-.077*w),n,c,.97)
    if(j){
     const o=first+j*3
     wheel.i.push(o-3,o+1,o,o+1,o-3,o-2,o-2,o+2,o+1,o+2,o-2,o-1)
    }
   }
   wheel.egg(at(1.39,.044,0),V(.047,.047,.047),honey,null,small)
  }
  wheel.egg(V(0,0,.08),V(.259,.259,.108),0x288f84,null,sph)
  wheel.egg(V(0,0,.162),V(.174,.174,.086),0xffcb54,null,sph)
  for(let i=0;i<7;i++)wheel.egg(V(sin(i*TAU/7)*.211,cos(i*TAU/7)*.211,.151),V(.038,.038,.028),0xffea99,null,small)
  const m=wheel.finish(scene,leaves,false)
  m.position.copy(pivot);m.scale.setScalar(k);m.rotation.order='YXZ';m.rotation.y=angle
  ticks.push(()=>m.rotation.z=rotorAngle*spin)
 }
 rose(34.68,-32.16,1.03,-.15,1,[0xe9753e,0xffb735,0x1f938c,0x6ec4af])
 rose(31.45,-31.86,.58,.26,.79,[0x37a6bf,0xf8e19d,0x2f8993,0xffc54e])
 rose(37.09,-31.26,.49,-.36,1.33,[0xffdc4e,0xf67635,0xf7be43,0x48aaa6])
 let prevRail
 for(let i=0;i<10;i++){
  const a=lerp(-1.04,1.04,i/9),x=34.35+sin(a)*5.35,z=-31.11-3.34*cos(a),y=ground(x,z)
  const high=V(x,y+.98,z)
  wood.post(V(x,y-.17,z),high,.125,.091,timberRed)
  wood.egg(high,V(.148,.134,.148),honey,null,small);block(x,z,.107)
  if(prevRail){
   for(const b of [.14,.54])wood.post(high.clone().add(V(0,-b,0)),prevRail.clone().add(V(0,-b,0)),.067,.061,0xaf7e42)
   if(i%2)bell(high.clone().lerp(prevRail,.5).add(V(0,-.22,0)),.53)
  }
  prevRail=high
 }
 near(34.51,-30.21,ground(34,-31)+1.5,'追一阵山风',()=>{faster=7.6})

 // Bamboo winders on the northern ridge. Every kite is its own bent,
 // paper-cut silhouette; two ventral seams carry the silk streamers.
 let loft=0,release=false
 const north=ground(5,-44)
 near(5,-43.14,north+1.18,()=>release?'收短纸鸢线':'放长纸鸢线',()=>{release=!release})
 ticks.push(({dt})=>{loft=lerp(loft,release?1:0,1-exp(-dt*1.27))})
 function kite(x,z,k,off,paints){
  const h=ground(x,z),pin=V(x,h+1.13*k,z)
  block(x,z,.18*k)
  const [red,white,blue,gold,dark]=paints
  rock(x,z,.413*k,.32*k,0x908765)
  wood.post(V(x,h-.24,z),pin,.074*k,.064*k,brass)
  for(const d of [.3,.336,.818,.854]){
   wood.post(V(x,h+d*k,z),V(x,h+(d+.03)*k,z),.089*k,.089*k,honey)
  }
  wood.post(V(x-.27*k,pin.y,z),V(x+.27*k,pin.y,z),.069*k,.069*k,honey)
  wood.post(V(x-.182*k,pin.y,z),V(x+.182*k,pin.y,z),.154*k,.154*k,white,16)
  for(const s of [-1,1]){
   const a=pin.clone().add(V(s*.18*k,0,0))
   wood.post(a,a.clone().add(V(s*.056*k,0,0)),.192*k,.173*k,red,16)
  }
  const paper=new Batch()
  function patch(pts,col){
   const n=paper.p.length/3
   for(let i=0;i<pts.length;i++){
    const [x,y,z]=pts[i]
    paper.vertex(V(x,y,z),V(-x*.08,y*.1,1).normalize(),tint(col),.94+y*.068)
    if(i>1)paper.i.push(n,n+i-1,n+i)
   }
  }
  for(const s of [-1,1]){
   const A=[0,.478,0],B=[s*.66,.744,-.065],C=[s*1.37,.84,-.24]
   const D=[s*.98,.161,-.11],E=[s*.374,-.035,-.06],F=[0,-.32,.03],G=[s*.617,-1.016,-.098]
   patch([A,B,C,D,E,F],dark)
   patch([[.03*s,.37,.035],[s*.59,.706,-.01],[s*1.244,.782,-.18],[s*.926,.201,-.096],[.43*s,.036,.016],[0,-.218,.087]],red)
   patch([[.12*s,.36,.071],[s*.526,.541,.009],[s*1.09,.618,-.095],[s*.81,.335,-.059],[s*.38,.187,.038]],white)
   patch([[.341*s,.334,.098],[s*.966,.551,-.08],[s*.658,.373,.058]],gold)
   patch([E,F,G],dark)
   patch([ [.029*s,-.118,.076],[s*.297,-.055,.041],[s*.568,-.914,-.058],[s*.046,-.31,.067] ],blue)
   patch([[s*.15,-.18,.073],[s*.269,-.145,.083],[s*.457,-.648,.021]],white)
   paper.post(V(0,.28,-.027),V(...C),.026,.009,gold,5)
   paper.post(V(0,.28,-.027),V(...G),.024,.009,dark,6)
   const tail=[]
   for(let j=0;j<=19;j++){
    const q=j/19
    const p=V(s*(.53+.171*sin(q*5.8))+.515*q,-.901-q*1.292,-.113-.48*q+.12*sin(q*7.))
    tail.push(p)
    if(j%5===2){
     for(const d of [-1,1])paper.leaf(p,p.clone().add(V(d*.176,-.143,.038)),.071,j%2?red:gold,.28)
    }
   }
   paper.curve(tail,.019,.008,gold,21,5)
  }
  paper.egg(V(0,.066,.091),V(.22,.478,.105),blue,null,sph)
  paper.egg(V(0,.024,.19),V(.151,.293,.037),white,null,sph)
  paper.egg(V(0,.449,.106),V(.29,.239,.129),dark)
  for(const s of [-1,1]){
   paper.egg(V(s*.128,.455,.225),V(.104,.115,.029),white,null,small)
   paper.egg(V(s*.121,.47,.25),V(.054,.071,.033),dark,null,small)
   paper.egg(V(s*.121-.01,.506,.286),V(.022,.019,.01),white,null,small)
  }
  paper.egg(V(0,.367,.239),V(.066,.059,.108),gold,null,chip)
  const kite=paper.finish(scene,leaves,false)
  kite.scale.setScalar(k)
  const poly=new T.BufferGeometry(),N=14
  poly.setAttribute('position',new T.BufferAttribute(new Float32Array((N+1)*3),3))
  const cord=new T.Line(poly,new T.LineBasicMaterial({color:0x816348}))
  cord.frustumCulled=false;scene.add(cord)
  const p=poly.attributes.position
  ticks.push(({t,wind})=>{
   const a=t*.74+off,xp=sin(a)*.45,dist=loft*2.65+.18*cos(a*1.36)
   kite.position.set(x+xp+off*.64+loft*.65*wind,pin.y+2.66-.16*abs(off)+dist+.24*sin(a*.83),z-1.34-.66*abs(off)-.33*wind-loft*2.33)
   kite.rotation.set(.11+.072*sin(a*1.97),-.16+.16*sin(a*.64),.23*sin(a*.94))
   for(let j=0;j<=N;j++){
    const u=j/N
    p.setXYZ(j,lerp(pin.x,kite.position.x,u)+.09*sin(PI*u),lerp(pin.y,kite.position.y,u)-.21*sin(PI*u),lerp(pin.z,kite.position.z,u))
   }
   p.needsUpdate=true
  })
 }
 kite(5,-45.12,1.08,0,[0xec5c32,0xffefb9,0x157a80,0xffb039,0x273c48])
 kite(2.61,-45.63,.663,-2.21,[0x207a99,0xfff2d3,0x618e3c,0xfbc74e,0x213f51])
 kite(7.37,-45.66,.591,1.64,[0xe59627,0xfff8bc,0xeb671c,0xffd431,0x3f5b4e])

 // Seven tuned bamboo resonators. Pressing the key sweeps the seven cups in
 // order: each rocker and its amber bead animates locally, without overlaying
 // any substitute music on the location's archived score.
 let echo=20
 near(-14.9,38.03,ground(-15,39)+1.21,'拨动七支风竹',()=>{echo=0})
 ticks.push(({dt})=>{echo+=dt})
 let previous
 for(let j=0;j<7;j++){
  const a=(j-3)*.338,x=-15+sin(a)*3.04,z=38.66+cos(a)*2.851,y=ground(x,z)
  const H=1.362+.68*cos(a*2.07)+.2*sin(j*.68),p=V(x,y+H,z)
  block(x,z,.263)
  rock(x,z,.553,.335,0x839576)
  for(let n=0;n<3;n++)rock(x+rnd(-.58,.54),z+rnd(-.53,.51),rnd(.113,.291),.172,0x87956a)
  wood.post(V(x,y-.32,z),p,.094,.091,0x73813c,10)
  for(let i=0;i<H/.43;i++){
   const h=y+i*.43
   wood.post(V(x,h,z),V(x,h+.034,z),.109,.114,0xb0a94d,9)
   if(i===1)for(let n=0;n<7;n++){
    const l=rnd(0,TAU),f=V(x+.41*cos(l),y+rnd(.53,1.18),z+.41*sin(l))
    buds.leaf(V(x,h,z),f,.12,pick(fresh),rnd(-.44,.88))
   }
  }
  if(previous)wood.curve([p,previous.clone().lerp(p,.5).add(V(0,-.194,0)),previous],.029,.03,honey,8,6)
  previous=p
  const bearing=V(x,p.y-.69,z-.107)
  wood.post(bearing.clone().add(V(-.24,0,.02)),bearing.clone().add(V(.24,0,.02)),.038,.038,brass)
  const rocker=new Batch(),l=.723+.132*sin(j*4.19)
  rocker.post(V(0,-l,0),V(0,l,0),.128,.143,0xa8b454,12)
  for(const f of [-1,-.72,-.11,.15,.75,.96]){
   const q=f*l
   rocker.post(V(0,q,0),V(0,q+.04,0),.158,.158,abs(f)>.9?0xe7c277:0x7d7631,12)
  }
  rocker.post(V(0,l-.01,0),V(0,l+.022,0),.108,.108,0x473720,12)
  for(let n=0;n<14;n++){
   const a=TAU*n/14
   rocker.egg(V(.136*cos(a),.218,.136*sin(a)),V(.023,.041,.024),n%2?honey:0xf2e4ad,null,small)
  }
  const m=rocker.finish(scene,timber,false)
  m.position.copy(bearing);m.rotation.y=a
  for(let n=0;n<4;n++){
   const b=n*PI*.5+a
   wood.egg(V(x+.13*sin(b),y+.25,z+.13*cos(b)),V(.18,.224,.162),0x9c8253,null,small)
  }
  for(const d of [-1,1])wood.egg(bearing.clone().add(V(.245*d,0,.02)),V(.044,.074,.074),honey,null,small)
  const bead=new T.Mesh(sph,new T.MeshBasicMaterial({color:0xff9a37}))
  bead.position.copy(p).add(V(0,.11,0));scene.add(bead)
  ticks.push(({t,night})=>{
   const delta=echo-(6-j)*.264,beat=delta<0?0:exp(-delta*2.17)*sin(delta*8.65)
   m.rotation.x=-.324-.037*sin(t+j)-beat*1.52
   bead.scale.setScalar(.138+abs(beat)*.16)
   bead.material.color.set(0xe48e26).lerp(tint(0xffef97),max(abs(beat)*1.56,night*.67))
  })
 }

 // Visitors leave a folded lotus on the stream. Currents follow the actual
 // bend of the channel; the flowers disappear into the wide pool downstream.
 let paperAge=120
 near(-23.16,24,ground(-23.16,24)+.6,'放一盏莲花灯',()=>{
  paperAge=0
  env.watch(elapsed=>{
   const z=26.18+.68*elapsed
   return [river(z),waterLevel+.31,z]
  },6.26)
 })
 ticks.push(({dt})=>{paperAge+=dt})
 const lotus=new Batch()
 for(let i=0;i<9;i++){
  const a=TAU*i/9
  const rot=turn(0,-a,.582)
  lotus.egg(V(.198*cos(a),.112,.198*sin(a)),V(.21,.059,.106),i%2?0xff9651:0xffefaf,rot,small)
  lotus.egg(V(.134*cos(a),.157,.134*sin(a)),V(.14,.048,.083),0xffc96d,turn(0,-a,.94),small)
 }
 lotus.egg(V(0,.26,0),V(.078,.153,.079),0xffea90,null,small)
 lotus.post(V(0,0,0),V(0,.042,0),.287,.334,0x896644,9)
 const lantern=lotus.finish(scene,lampMaterial,false,false)
 // A small, depth-tested pool of light under every moving blossom. The disc
 // stops at the banks rather than painting across the bridge and reeds.
 const reflect=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{night:{value:0},time:{value:0}},
  vertexShader:`varying vec2 v;void main(){
   v=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`varying vec2 v;uniform float night,time;void main(){
   float d=length(v);
   float ring=.29*pow(max(0.,cos(d*33.-time*3.+sin(v.y*14.)*.38)),8.);
   float light=(.14+.68*night)*(ring+.65*exp(-4.3*d*d))*(1.-smoothstep(.52,.99,d));
   gl_FragColor=vec4(1.,.59,.22,light);
  }`
 })
 const circle=new T.CircleGeometry(.85,28)
 ticks.push(({night,t})=>{reflect.uniforms.night.value=night;reflect.uniforms.time.value=t})
 for(let i=0;i<5;i++){
  const m=i?lantern.clone():lantern
  if(i)scene.add(m)
  const shine=new T.Mesh(circle,reflect)
  shine.rotation.x=-PI*.5;scene.add(shine)
  ticks.push(({t})=>{
   const q=paperAge-i*.83
   shine.visible=m.visible=q>0&&q<24
   if(m.visible){
    const z=24.64+q*.91,dx=(i%2?1:-1)*(.85+i*.157)+.34*cos(q*.83)
    m.position.set(river(z)+dx,waterLevel+.037+.024*sin(3.18*q),z)
    m.rotation.set(.10*sin(t+i),q*.289,.104*sin(q*2))
    m.scale.setScalar(1.14*smooth(0,.78,q)*smooth(24,18,q))
    shine.position.set(m.position.x,waterLevel+.009,z)
    shine.scale.setScalar(m.scale.x)
   }
  })
 }

 // Small pools of haze around fixed lamps are additive, not billboards
 // replacing the solid pendants. Their brightness follows the sun.
 glints.push(10.906,9.524,-11.38,-41.234,3.314,-12.36)
 const lampDots=new T.BufferGeometry()
 lampDots.setAttribute('position',new T.Float32BufferAttribute(glints,3))
 const aureole=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{light:{value:0},size:{value:1}},
  vertexShader:`uniform float size;varying float fade;void main(){
   vec4 mv=modelViewMatrix*vec4(position,1.);
   float d=length(mv.xyz);
   fade=1.-smoothstep(32.,69.,d);
   mv.z+=.126;
   gl_Position=projectionMatrix*mv;
   gl_PointSize=clamp(size/max(1.,d),2.,173.);
  }`,
  fragmentShader:`uniform float light;varying float fade;void main(){
   float d=length(gl_PointCoord-.5)*2.;
   gl_FragColor=vec4(1.,.64,.226,fade*light*exp(-d*d*5.83));
  }`
 })
 const aura=new T.Points(lampDots,aureole)
 scene.add(aura);aura.renderOrder=17
 ticks.push(({night,t})=>{
  aura.visible=night>.08
  aureole.uniforms.light.value=night*(.63+.064*sin(t*3.18))
  aureole.uniforms.size.value=env.renderer.domElement.height*1.335
 })
 // Airborne seeds gather in the lee of the trees. A soft point shader only
 // lights them at dusk; distant particles are kept smaller than the blossom.
 const floaters=new T.BufferGeometry(),at=[]
 for(let i=0;i<1098;i++){
  const x=rnd(-54,54),z=rnd(-52,54)
  at.push(x,ground(x,z)+rnd(.34,3.78),z)
 }
 floaters.setAttribute('position',new T.Float32BufferAttribute(at,3))
 const pollen=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{time:{value:0},night:{value:0},density:{value:1}},
  vertexShader:`uniform float time,night,density;
    varying float intensity;
    void main(){
     vec3 p=position;float a=.7*time+p.y*13.+p.z*4.;
     p+=vec3(.58*cos(a*.6),.35*sin(a),.77*sin(a*.35));
     vec4 mv=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*mv;
     float d=length(mv.xyz);
     gl_PointSize=clamp((34.+56.*night)/max(.2,d),1.2,12.)*density;
     intensity=(.45+.52*night)*(.59+.41*sin(2.45*a))*(1.-smoothstep(16.,39.,d));
    }`,
  fragmentShader:`varying float intensity;
    void main(){
     float v=length(gl_PointCoord-.5)*2.;
     float f=(1.-smoothstep(.0,.45,v))+.24*(1.-smoothstep(.08,.98,v));
     gl_FragColor=vec4(1.,.86,.38,f*intensity);
    }`
 })
 const dust=new T.Points(floaters,pollen)
 dust.renderOrder=15;scene.add(dust)
 ticks.push(({t,night})=>{
  pollen.uniforms.time.value=t;pollen.uniforms.night.value=night
  pollen.uniforms.density.value=env.renderer.getPixelRatio()
 })
 wood.finish(scene,timber);stone.finish(scene,earth);trees.finish(scene,boughs);buds.finish(scene,leaves,false);sail.finish(scene,lightpaint);lamps.finish(scene,lampMaterial,false,false)
 return frame=>{
  const {night,t}=frame
  lampMaterial.color.setRGB(.8+.55*night,.76+.45*night,.69+.38*night)
  for(const fn of ticks)fn(frame)
 }
}
