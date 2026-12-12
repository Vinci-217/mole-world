// Living woodland. Leaf sprays grow from the branch forks in world space:
// there are no camera-facing crowns, and looking up always reveals the limbs.
import * as T from 'three'
import {ground,baseLand,waterDistance,path,clear,block,lerp,smooth,clamp} from './layout.js'
const {cos,sin,PI,sqrt,max,min,abs,floor}=Math,TAU=2*PI,golden=2.399963
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=v(0,1,0),side=v(0,0,1)
const rgb=c=>c?.isColor?c:new T.Color(c)
const mix=(a,b,u)=>rgb(a).clone().lerp(rgb(b),clamp(u,0,1))
const off=(at,a,r,y)=>v(at.x+r*cos(a),at.y+y,at.z+r*sin(a))
function dice(seed){
 return (a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return lerp(a,b,seed/4294967296)}
}
function paper(size){
 const canvas=document.createElement('canvas')
 canvas.width=size;canvas.height=size
 const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
 map.anisotropy=2
 return [ctx,map]
}
// One cutout atlas drawn at load. The veins, bent stems and broad washes
// belong to the sprays themselves, so they still read when viewed up close.
function sprays(){
 const [g,map]=paper(1024),rnd=dice(5681)
 g.lineJoin=g.lineCap='round'
 function stroke(ink,w){g.strokeStyle=ink;g.lineWidth=w;g.stroke()}
 function blade(x,y,r,len,ratio,k,warm){
  g.save();g.translate(x,y);g.rotate(r);g.scale(len,len)
  const bend=rnd(-.08,.11),w=ratio
  const wash=g.createLinearGradient(0,0,.07,-.98)
  const ink=(t,green=1)=>'rgb('+Math.round(t*k*warm)+','+Math.round(t*k*green)+','+Math.round(t*k*.90)+')'
  wash.addColorStop(0,ink(149));wash.addColorStop(.57,ink(211));wash.addColorStop(1,ink(250,1.03))
  g.beginPath();g.moveTo(0,0)
  g.bezierCurveTo(-w*1.17,-.16,-w*1.55+bend,-.56,bend,-1)
  g.bezierCurveTo(w*1.55+bend,-.57,w*.98,-.12,0,0)
  g.fillStyle=wash;g.fill()
  g.beginPath();g.moveTo(0,0)
  g.bezierCurveTo(-w*1.17,-.16,-w*1.55+bend,-.56,bend,-1)
  g.quadraticCurveTo(bend+.023,-.57,0,0);g.fillStyle='rgba(255,251,199,.18)';g.fill()
  g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(bend+.009,-.57,bend,-.82)
  stroke('rgba(255,255,212,.56)',.015)
  if(w>.19)for(let j=1;j<4;j++){
   const y=-.16*j
   g.beginPath();g.moveTo(.66*bend,y);g.lineTo(bend+.66*w,y-.16);g.moveTo(.66*bend,y);g.lineTo(bend-.61*w,y-.18)
   stroke('rgba(247,255,205,.34)',.009)
  }
  g.restore()
 }
 function spray(kind){
  g.save()
  g.translate((kind%2+.5)*512,Math.floor(kind/2)*512+496)
  g.scale(476,476)
  const willow=kind===3,fern=kind===2,leaves=[]
  const stem=(x,y,ex,ey,w)=>{
   g.beginPath();g.moveTo(x,y)
   g.quadraticCurveTo((x+ex)*.5,(y+ey)*.5+.04,ex,ey)
   stroke('rgb(170,147,93)',w)
  }
  if(fern||willow){
   const n=fern?11:9,len=willow?.219:.33
   stem(0,0,.022,-.86,.011)
   for(let i=0;i<n;i++)for(const s of [-1,1]){
    const u=(i+.43)/n,k=len*(1-u*.37)*(.8+.28*sin(PI*u))
    const r=s*(willow?.57+.38*sin(u*11)+.17*rnd():1.08-.53*u+.15*rnd())
    leaves.push([u*.018,-.045-u*.76+(s===1?.034:0),r,k,willow?.119:.154,rnd(.81,1.18),rnd(.88,1.19)])
   }
   leaves.push([.02,-.78,.09,.195,.148,1.12,1.22])
  }else{
   const lobes=kind===0?7:5
   for(let j=0;j<lobes;j++){
    const d=(2*j/(lobes-1)-1),x=d*.293+rnd(-.028,.028),y=-.73+.40*d*d+rnd(-.036,.05)
    const b=-.02-.19*rnd()
    stem(0,b,x,y,.012)
    const n=kind===0?5:4
    for(let i=0;i<n;i++){
     const u=(i+.43)/n,t=lerp(b,y,u)+.08*u*(1-u)
     for(const dir of [-1,1]){
      const a=dir*rnd(.55,1.55)+d*.52
      const l=rnd(.14,.24)*(1-.31*abs(d)*u)
      leaves.push([u*x,t+dir*.019,a,l,rnd(.19,.333),rnd(.79,1.12)+.054*u,rnd(.85,1.24)])
     }
    }
    leaves.push([x,y,d*.61,rnd(.155,.21),.255,1.09,1.19])
   }
   stem(0,0,0,-.63,.015)
   leaves.sort((a,b)=>b[1]-a[1])
  }
  for(const leaf of leaves)blade(...leaf)
  g.restore()
 }
 for(let i=0;i<4;i++)spray(i)
 // Filter the atlas pre-multiplied and undo this after the alpha cutoff.
 // Otherwise minified leaves pick up black fringes from empty texels.
 map.premultiplyAlpha=true
 return map
}
// Cylindrical UVs follow each bent piece of wood. Irregular broad flutes
// are modelled in the trunk silhouette; this smaller grain runs along it.
function barkMap(){
 const [g,map]=paper(512),rnd=dice(27381)
 g.fillStyle='#ded7ca';g.fillRect(0,0,512,512)
 g.lineCap='round';map.wrapS=T.RepeatWrapping
 for(let i=0;i<390;i++){
  const x=rnd(0,512),y=rnd(-120,512),h=rnd(26,214),w=i<61?rnd(5,16):rnd(.7,4.1)
  const seed=rnd(0,6),tone=rnd(),swirl=rnd(-13,13)
  for(const j of [-512,0,512]){
   if(j<0&&x<469||j>0&&x>43)continue
   g.beginPath()
   for(let k=0;k<=14;k++){
    const f=k/14,t=y+f*h
    const u=x+j+8*sin(t*.044+seed)+swirl*sin(f*PI)+15*cos(t*.017+x*.025)
    if(k===0)g.moveTo(u,t);else g.lineTo(u,t)
   }
   g.lineWidth=w
   g.strokeStyle=tone<.55?'rgba(71,50,46,.19)':'rgba(255,242,210,.41)';g.stroke()
  }
 }
 for(let i=0;i<7;i++){
  const x=rnd(38,464),y=rnd(48,470),r=rnd(6,15)
  g.save();g.translate(x,y);g.rotate(rnd(-.3,.3))
  for(let l=3;l>0;l--){
   g.beginPath();g.ellipse(0,0,r*l*.5,r*l*.96,0,0,TAU)
   g.strokeStyle='rgba(79,48,40,.36)';g.lineWidth=3;g.stroke()
   if(l===1){g.fillStyle='rgba(99,67,53,.73)';g.fill()}
  }
  g.restore()
 }
 return map
}
class Woven {
 constructor(){this.p=[];this.n=[];this.c=[];this.uv=[];this.i=[];this.flex=[]}
 put(p,n,c,u,w,f=0,k=1){
  this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.c.push(c.r*k,c.g*k,c.b*k)
  this.uv.push(u,w);this.flex.push(f)
 }
 row(start,count){
  for(let j=0;j<count-1;j++){
   const i=start+j
   this.i.push(i-count,i-count+1,i,i,i-count+1,i+1)
  }
 }
 finish(scene,mat,cast=true){
  const g=new T.BufferGeometry()
  for(const [key,arr,k] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.uv,2],['flex',this.flex,1]])
   g.setAttribute(key,new T.Float32BufferAttribute(arr,k))
  g.setIndex(this.i);g.computeBoundingSphere()
  const m=new T.Mesh(g,mat)
  m.castShadow=cast;m.receiveShadow=true;scene.add(m)
  this.p=this.c=this.n=this.i=this.uv=this.flex=null
 }
}
// Bend and taper together, transporting the cross-section frame through
// branch forks. A lofted, flared foot holds the trunk into the hillside.
function limb(batch,points,r0,r1,base,sides,segments,scale=0){
 const curve=new T.CatmullRomCurve3(points),ridges=scale>0?7:3
 let u
 for(let j=0;j<=segments;j++){
  const t=j/segments,p=curve.getPoint(t),dir=curve.getTangent(t)
  if(!u)u=v().crossVectors(dir,abs(dir.y)>.88?side:up).normalize()
  const b=v().crossVectors(dir,u).normalize()
  u.crossVectors(b,dir).normalize()
  const foot=scale>0?1-smooth(.019,.31,t):0
  const radius=lerp(r0,r1,t)*(1+.66*foot)
  const start=batch.p.length/3
  for(let h=0;h<=sides;h++){
   const s=h/sides,a=s*TAU,wave=a*ridges+4*t+1.08*sin(6*t+a*2),lobe=cos(wave)
   const k=1+lobe*(.057+.085*foot)+.04*sin(4*a+6*t)
   const radial=v().addScaledVector(u,cos(a)).addScaledVector(b,sin(a))
   const normal=radial.clone().addScaledVector(u,-.092*sin(wave)*sin(a)).addScaledVector(b,.092*sin(wave)*cos(a)).normalize()
   const moss=foot*(.46+.29*lobe+.28*cos(3*a))
   const color=mix(base,0x6b8341,moss)
   batch.put(p.clone().addScaledVector(radial,k*radius),normal,color,s,1-t,0,
    (.91+.11*lobe+.065*sin(a*4.0+3*t))*(.93-.24*foot+.09*sin(t*PI)))
  }
  if(j)batch.row(start,sides+1)
 }
 return curve
}
// A spray bends along its spine and wraps around its base. Its vertex
// normals follow the bough silhouette rather than the underlying strip.
function sprig(batch,p,az,reach,height,width,color,tile,roll,flex,bend=.16,lite=false){
 const a=az,axis=v(cos(a)*reach,height,sin(a)*reach)
 const lateral=v(-sin(a),0,cos(a)).applyAxisAngle(axis.clone().normalize(),roll)
 const radial=v(cos(a),.55+clamp(height,-.87,.8),sin(a)).normalize()
 const light=rgb(color)
 const rows=lite?1:2,cols=lite?1:2
 for(let y=0;y<=rows;y++){
  const t=y/rows,mid=p.clone().addScaledVector(axis,t)
  mid.y+=sin(t*PI)*bend
  const start=batch.p.length/3
  for(let x=0;x<=cols;x++){
   const u=x/cols,w=(u-.5)*width
   const pos=mid.clone().addScaledVector(lateral,w)
   pos.y-=.086*width*(u*2-1)**2
   const n=radial.clone().addScaledVector(lateral,(u-.5)*.9)
   n.y+=.61*t;n.normalize()
   batch.put(pos,n,light,.5*(tile%2+u*.986+.007),.5*(1-floor(tile/2)+t*.986+.007),t*flex,
    lerp(.65,1.22,t)+.095*(u-.5))
  }
  if(y)batch.row(start,cols+1)
 }
}
function crownMat(map,time,sun){
 const m=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.305,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
  s.uniforms.uBreeze=time;s.uniforms.uDay=sun
  s.vertexShader='uniform float uBreeze; attribute float flex;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float phase=position.z*.82+position.x*.52+uBreeze*1.71;
   float pressure=.66*sin(phase)+.25*sin(phase*.44+position.y+uBreeze*2.4);
   transformed+=vec3(.092,.024,.048)*pressure*flex;
  `)
  s.fragmentShader='uniform float uDay;\n'+s.fragmentShader
   .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
    diffuseColor.rgb/=max(.305,diffuseColor.a);
   `)
   .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    normal*=faceDirection;
   `)
   .replace('#include <opaque_fragment>',`
    outgoingLight=outgoingLight*.92+diffuseColor.rgb*mix(vec3(.046,.095,.106),vec3(.175,.215,.119),uDay);
    #include <opaque_fragment>
   `)
 }
 return m
}

// The wild clematis on the gate is hand-lofted, not a scaled orb. A curved
// pale rim and a second whorl around the stamen give the flower depth.
function button(batch,p,axis,r,height,c,d,s=8,t=4){
 const lateral=v().crossVectors(axis,abs(axis.y)>.96?side:up).normalize()
 const vertical=v().crossVectors(axis,lateral)
 for(let y=0;y<=t;y++){
  const a=PI*(y/t-.5),first=batch.p.length/3
  for(let j=0;j<=s;j++){
   const q=TAU*j/s,n=lateral.clone().multiplyScalar(cos(q)).addScaledVector(vertical,sin(q))
   const point=p.clone().addScaledVector(n,r*cos(a)).addScaledVector(axis,height*sin(a))
   n.multiplyScalar(cos(a)).addScaledVector(axis,sin(a))
   batch.put(point,n,mix(c,d,y/t),0,0)
  }
  if(y)batch.row(first,s+1)
 }
}
function flower(batch,at,axis,size,base,rnd){
 const n=axis.clone().normalize(),l=v().crossVectors(n,abs(n.y)>.94?side:up).normalize()
 const v2=v().crossVectors(n,l),turn=rnd(0,TAU)
 const rich=size>.171,s=rich?8:4,w=rich?4:2
 const throat=mix(0xfeb93f,base,.15),rim=mix(base,0xfffddd,.68)
 for(let j=0;j<(rich?12:5);j++){
  const inner=j>=6,a=TAU*(j+(inner?.59:.08))/(rich?6:5)+turn
  const h=l.clone().multiplyScalar(cos(a)).addScaledVector(v2,sin(a))
  const side=v().crossVectors(h,n),r=size*rnd(.94,1.045)*(inner?.64:1)
  for(let k=0;k<=s;k++){
   const u=.5-.5*cos(PI*k/s),arch=sin(PI*k/s),first=batch.p.length/3
   const c=mix(mix(throat,base,smooth(.02,.5,u)),rim,smooth(.58,.97,u))
   for(let i=0;i<=w;i++){
    const d=i*2/w-1,f=(.017+.983*arch)*d
    const width=(inner?.31:.279)*f*(.65+.58*u)
    const height=.053+.178*arch+(inner?.359:.118)*u-.095*f*f+.047*sin(7*d)*arch*u+.071*cos(j*3)*u
    const p=at.clone().addScaledVector(h,r*(.041+.965*u))
     .addScaledVector(side,width*r).addScaledVector(n,r*height)
    const norm=n.clone().addScaledVector(h,.65*(u-.47)).addScaledVector(side,.32*f).normalize()
    batch.put(p,norm,c,0,0,0,.92+.11*abs(d)+.137*cos(d*5.3)*arch)
   }
   if(k)batch.row(first,w+1)
  }
 }
 const heart=at.clone().addScaledVector(n,.239*size)
 button(batch,heart,n,.242*size,.16*size,0xc05627,0xffde53,rich?10:6,rich?5:3)
 if(rich)for(let j=0;j<9;j++){
  const a=j*TAU/9+turn
  const p=heart.clone().addScaledVector(l,.211*size*cos(a)).addScaledVector(v2,.211*size*sin(a)).addScaledVector(n,.136*size)
  button(batch,p,n,.041*size,.075*size,0xf48926,0xfffcb0,5,3)
 }
}
function laceGate(arch,branches,wood,blooms){
 const {ring,arms}=arch,rnd=dice(75701)
 const palette=[0x65cdfb,0xfff5b6,0xffb330,0x6eb5ff,0xffd455,0xff7343,0xffffee]
 const leaf=r=>mix(0x387c49,0xb8dc4c,r)
 for(let i=0;i<344;i++){
  const t=(i+rnd(.14,.98))/344,a=i*golden,l=rnd(.22,.56)
  const root=ring(t),q=off(root,a,rnd(.107,.222),rnd(-.142,.142))
  sprig(branches,q,a,l,rnd(-.33,.38),l*1.22,leaf(rnd(.12,.95)),i%2,rnd(-1.2,1.2),.48,.058)
 }
 for(let j=0;j<15;j++){
  const t=(j+.52)/15,p=ring(t),sign=(j%4===1?-1:1)
  const n=v(rnd(-.51,.47),rnd(-.34,.55),sign).normalize()
  const at=p.clone().addScaledVector(n,.415)
  const main=j===7?.429:rnd(.24,.349)
  flower(blooms,at,n,main,palette[(j*3+1)%7],rnd)
  for(let k=0;k<4;k++){
   const d=(k<2?1:-1)*rnd(.015,.032)
   const l=v(rnd(-.62,.62),rnd(-.36,.56),k%2?1:-1).normalize()
   const q=ring(clamp(t+d,.015,.98)).addScaledVector(l,rnd(.339,.42))
   flower(blooms,q,l,rnd(.078,.157),palette[(j+k)%7],rnd)
  }
 }
 // Small hanging garlands grow down between the original wind bells.
 for(const t of [.18,.238,.31,.43,.56,.665,.76,.82]){
  const q=ring(t),l=rnd(.37,.83),a=rnd(0,TAU)
  const points=[q,off(q,a,.19,-.26),off(q,a+.72,.29,-l)]
  limb(wood,points,.023,.005,0x59823b,4,6)
  for(let k=0;k<5;k++){
   const p=points[1].clone().lerp(points[2],k/5)
   sprig(branches,p,k*golden+a,.139,-.31,.25,leaf(.18+rnd()*.59),3,.15,.56,.02)
  }
  flower(blooms,points[2],v(.2,-.52,.61),.096,palette[1],rnd)
 }
 for(const arm of arms){
  const line=new T.CatmullRomCurve3(arm)
  for(let i=0;i<41;i++){
   const q=line.getPoint((i+.3)/41),a=i*golden
   sprig(branches,q,a,rnd(.107,.381),rnd(-.23,.24),.31,leaf(rnd(.08,.93)),i%3?1:2,rnd(-.9,.9),.43,.039)
   if(i%6===2)flower(blooms,off(q,a,.16,.014),v(.29,.16,1),rnd(.086,.17),palette[i%7],rnd)
  }
 }
}
// A wild vine follows the old tree's flared foot up beneath the swing.
function oldIvy(trunk,k,branches,wood,blooms){
 const rnd=dice(99408)
 for(let j=0;j<3;j++){
  const chain=[]
  for(let i=0;i<=15;i++){
   const t=.047+i*.019
   const p=trunk.getPoint(t)
   const angle=j*TAU/3+i*.161+sin(t*56)*.094+.55
   const r=k*lerp(.477,.109,t)*(1+.66*(1-smooth(.019,.31,t)))+.061
   const q=off(p,angle,r,0)
   chain.push(q)
   for(let n=0;n<3;n++)sprig(branches,q,angle+rnd(-1.65,1.65),rnd(.14,.42),rnd(-.31,.28),.41,
    mix(0x266f42,0xabc93e,rnd(.067,.65)),n%2,rnd(-.82,.82),.24,.065)
   if(i%3===1)flower(blooms,off(q,angle,.23,.071),v(cos(angle),.37,sin(angle)),rnd(.068,.102),0xffec8c,rnd)
  }
  limb(wood,chain,.038,.009,0x51763b,5,26)
 }
}

// One shared field of contact shade on the actual ground, independent of
// the moving sun. Painting shared vertices once keeps neighbouring tiles sewn.
function shadeSoil(scene,roots){
 const visited=new Set()
 scene.traverse(mesh=>{
  if(mesh.material?.name!=='ValleySoil')return
  const {position:p,color:c}=mesh.geometry.attributes
  if(!c||visited.has(c))return
  visited.add(c)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i)
   let f=0
   for(const [u,w,k] of roots){
    const d=((x-u)**2+(z-w)**2)/(k*k)
    if(d>21)continue
    f=max(f,.44*(1-smooth(.13,2.81,d))+.23*(1-smooth(1,20,d)))
   }
   if(f>0)c.setXYZ(i,c.getX(i)*(1-f),c.getY(i)*(1-f*.89),c.getZ(i)*(1-f*.59))
  }
  c.needsUpdate=true
 })
}
export function plantGrove({scene,mobile,reduced},origins,arch){
 const woods=new Woven(),branches=new Woven(),fronds=new Woven(),blooms=new Woven()
 const time={value:0},sun={value:1},rooted=[]
 const rnd=dice(418101),choose=a=>a[floor(rnd()*a.length)]
 const soil=(x,z,h=0)=>v(x,ground(x,z)+h,z)
 function tuft(at,k,paint,steps,cheap=false){
  const angle=rnd(0,TAU)
  for(let j=0;j<steps;j++){
   const u=(j+.48)/steps,a=j*golden+angle,d=k*sqrt(1-u*u)*rnd(.74,1.31)
   const stalk=k*(u*1.54-.47+rnd(-.155,.135))
   const t=mix(paint,0xcad954,rnd(.01,.16)*u)
   sprig(cheap?fronds:branches,at,a,d,stalk,k*rnd(.79,1.34),t,j%2,rnd(-1.04,1.04),.64,.14*k,cheap)
  }
 }
 function fern(x,z,k){
  const at=soil(x,z,-.03),a0=rnd(0,TAU)
  for(let i=0;i<9;i++){
   const a=a0+i*golden,r=k*rnd(.46,1.03)
   sprig(branches,at,a,r,(1.14*k-r*.72)*rnd(.7,1.32),k*rnd(.55,.84),
    mix(0x256441,0xa4c643,rnd(.04,.87)),2,rnd(-.72,.72),.43,.26*k)
  }
 }
 function skirt(at,k,detail){
  for(let i=0;i<(detail?9:4);i++){
   const a=i*golden+rnd(-.3,.3),q=off(at,a,rnd(.71,1.62)*k,0)
   if(path(q.x,q.z)<1.06||waterDistance(q.x,q.z)<.11)continue
   const r=rnd(.42,.88)*min(1.5,k)
   tuft(soil(q.x,q.z,.01),r,mix(0x255f43,0x78a72e,rnd(.05,.8)),detail?14:9,!detail)
   if(detail)fern(q.x+cos(a)*.35,q.z+sin(a)*.35,.7*r)
  }
 }
 function tree(x,z,k,detail,palette,willow=false){
  const at=soil(x,z,-.12*k),turn=rnd(0,TAU),bend=willow?0:turn
  const thick=willow?.365:.477,main=choose([0xad7754,0xbc814e,0x9b7258,0xad7d54])
  rooted.push([x,z,k]);block(x,z,.55*k)
  const p=(a,r,y)=>off(at,a,r*k,y*k)
  const trunk=limb(woods,[p(bend,0,-.18),p(bend,.05,.64),p(bend+.74,.31,1.84),
    p(bend,willow?.73:.44,2.95),p(bend-.39,willow?.92:.26,4.64),p(bend+.09,.37,5.94)],
   k*thick,k*.109,main,detail?25:12,detail?21:12,k)
  if(k>1.7)oldIvy(trunk,k,branches,woods,blooms)
  const count=detail?9:5
  for(let j=0;j<count;j++){
   const a=turn+j*TAU/count+rnd(-.28,.28),len=rnd(1.24,2.03)*k
   const r=(u,h,s)=>{
    const q=off(at,a+s,len*u,0)
    q.y=ground(q.x,q.z)+h*k
    return q
   }
   limb(woods,[trunk.getPoint(rnd(.22,.32)),r(.248,.62,.04),r(.46,.17,-.04),r(.77,.046,-.1),r(1,-.103,.026)],
    k*rnd(.154,.213),k*.033,mix(main,0x607946,rnd(.12,.48)),detail?10:6,detail?11:5)
  }
  skirt(at,k,detail)
  const countHeads=willow?8:detail?11:9
  for(let j=0;j<countHeads;j++){
   const u=(j+.5)/countHeads
   const a=turn+j*golden+rnd(-.19,.19),radius=rnd(1.89,2.62)*(1-.67*u*u)
   const h=3.36+2.62*u+rnd(-.17,.2)-(willow?.15:0)
   const root=trunk.getPoint(.33+u*.49)
   const head=off(p(a,radius,h),bend,willow?.79*k:.23*k,0)
   const elbow=off(root.clone().lerp(head,.51),a+.93,.27*k,-.31*k)
   const fork=off(head,a,-.39*k,-.41*k)
   limb(woods,[root,elbow,fork,head],k*lerp(.21,.129,u),.046*k,main,detail?10:6,detail?9:5)
   const base=mix(choose(palette),willow?0xb5d051:0xb3d242,.084+.234*u)
   tuft(head,k*(detail?1.39:1.56),base,detail?18:14,!detail)
   const ways=detail?3:2
   for(let n=0;n<ways;n++){
    const d=a+(n===0?-1.29:n===1?1.04:0)+rnd(-.34,.34),q=off(head,d,k*rnd(.77,1.31),k*rnd(-.46,.57))
    const secondary=off(fork.clone().lerp(q,.62),d+.36,.11*k,-.156*k)
    limb(woods,[fork,secondary,q],.082*k,.021*k,main,detail?6:4,detail?5:3)
    const hue=mix(base,choose(palette),rnd(.22,.54))
    tuft(q,k*rnd(.73,1.13),hue,detail?12:9,!detail)
    // Trailing riverside foliage: each stem is suspended from a real
    // terminal fork. Keep the low fringe out of the central bridge lane.
    if(willow||detail&&n===1){
     const twigs=willow?8:3
     for(let t=0;t<twigs;t++){
      const r=t*golden+d,b=off(q,r,k*rnd(.23,.73),k*rnd(-.11,.24))
      const l=(willow?rnd(.98,2.75):rnd(.56,1.18))*k
      const drop=min(l,b.y-ground(b.x,b.z)-(path(b.x,b.z)<1.46?2.95:.64))
      if(drop<.28)continue
      const tip=off(b,r,.085,-drop),mid=off(b,r,.193,-drop*.42)
      limb(woods,[q,b,mid,tip],.018*k,.004*k,0x74823b,4,5)
      for(let h=0;h<3;h++){
       const u=h/3,p=b.clone().lerp(tip,u)
       const f=drop*(h===2?.39:.49)
       sprig(branches,p,d+t*1.64,.16,f*-.94,f*.89,mix(hue,0xb4d04e,.22+.19*u),3,rnd(-.5,.5),.95,.02)
      }
     }
    }
   }
  }
  tuft(trunk.getPoint(1),k*1.73,mix(choose(palette),0xc7d94a,.21),detail?22:16,!detail)
 }
 for(const origin of origins)tree(...origin)
 const willow=[0x69a945,0x478d53,0x90be3c,0x6ca849,0x43895d]
 tree(-31.21,19.87,1.02,true,willow,true)
 tree(-32.27,28.69,.926,true,willow,true)
 // Archipelago of soft, airy groups rather than a wall of solid spheres.
 // Independent seeds keep the woodland from changing the paved trail or props.
 const belt=dice(1389109622)
 for(let i=0;i<142;i++){
  const a=i*2.3999,d=belt(55,80),x=sin(a)*d,z=cos(a)*d
  if(waterDistance(x,z)<2.1||abs(x)<11&&z<0||cos(a*5.7)<-.4&&d>60)continue
  const k=belt(.7,1.95),at=v(x,baseLand(x,z)-.16,z),c=choose([0x398468,0x338266,0x497d58,0x699849,0x37865a])
  const top=off(at,a,.43*k,3.97*k)
  const shoulder=off(at,a+.68,.39*k,2.08*k)
  limb(woods,[at,shoulder,top],.298*k,.095*k,0x896951,6,4)
  tuft(top,3.11*k,c,16,true)
  for(let j=0;j<3;j++){
   const t=a+j*TAU/3,q=off(top,t,1.46*k,k*rnd(-.76,.52))
   limb(woods,[shoulder,off(q,t,-.47*k,-.93*k),q],.167*k,.044*k,0x896951,4,2)
   tuft(q,1.94*k,mix(c,0x93b64a,rnd(.04,.31)),9,true)
  }
 }
 for(let i=0;i<181;i++){
  const a=rnd(0,TAU),r=rnd(13,68),x=cos(a)*r,z=sin(a)*r
  if(clear(x,z,1.11)||abs(x)<8&&z>4||x>0&&x<17&&z>-14&&z<17||sin(x*.35+z*.23)<-.15)continue
  const d=rnd(.42,1.51)
  for(let j=-1;j<=1;j++){
   const u=x+j*d*.68,w=z+rnd(-.28,.28)
   tuft(soil(u,w),d*rnd(.73,1.04),choose([0x4f942d,0x76ad35,0x247249,0x447b39]),11,true)
  }
 }
 for(const [x,z] of [[-30.8,21.36],[-31.14,26.48],[-23.04,20.91],[-21.09,27.13],[-4.65,18.54],[4.67,16.81],[-18,-10.46],[-21.61,-10.57]]){
  for(let i=0;i<8;i++){
   const u=x+rnd(-.82,.82),w=z+rnd(-.78,.78)
   if(path(u,w)>1.41&&waterDistance(u,w)>.02)fern(u,w,rnd(.34,.83))
  }
 }
 laceGate(arch,branches,woods,blooms)
 shadeSoil(scene,rooted)
 const foliage=crownMat(sprays(),time,sun)
 woods.finish(scene,new T.MeshLambertMaterial({map:barkMap(),vertexColors:true}))
 const petalPaint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 petalPaint.onBeforeCompile=s=>{
  s.uniforms.uDay=sun
  s.fragmentShader='uniform float uDay;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    // Petal translucency retains the pale rims even on the shaded side.
    outgoingLight+=diffuseColor.rgb*mix(vec3(.058,.099,.139),vec3(.23,.23,.184),uDay);
    #include <opaque_fragment>
  `)
 }
 blooms.finish(scene,petalPaint)
 branches.finish(scene,foliage)
 fronds.finish(scene,foliage,!mobile)
 return frame=>{time.value=reduced?0:frame.t;sun.value=frame.sun}
}
