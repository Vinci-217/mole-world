import {sheet} from './geometry.js'
import {clamp,lerp,smooth,span} from './layout.js'
const {cos,sin,abs,min,max,PI,sqrt,hypot}=Math
const tau=PI*2
const up=[0,1,0]
function rosettes(e){
 const {T,seeded,trailDistance,trailX,sidePath,streamCenter,streamWidth,mobile,ground}=e
 const rand=seeded(943717),phase={value:0}
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.name='A breeze below the maple crowns'
 mat.onBeforeCompile=s=>{
  s.uniforms.uGrass=phase
  s.vertexShader='attribute float bend; uniform float uGrass;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float sway=sin(uGrass*1.37+position.x*1.43+position.z*.66)*.56+
              sin(uGrass*2.53-position.x*.75+position.z*1.27)*.22;
   transformed.xz+=vec2(.035,.021)*sway*bend;
  `)
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   if(!gl_FrontFacing)normal=-normal;
  `).replace('#include <opaque_fragment>',`
   // A small amber transmission term for sun-facing grasses. The base
   // vertex colour has already been occluded where blades meet the soil.
   outgoingLight+=diffuseColor.rgb*vec3(.081,.047,.019);
   outgoingLight+=reflectedLight.directDiffuse*vec3(.31,.23,.084);
   #include <opaque_fragment>
  `)
 }
 const patches=new Map()
 function plantBatch(x,z){
  const key=Math.floor(x/13)+'/'+Math.floor(z/13)
  if(!patches.has(key)){
   const mesh=sheet(e,'Sedge & fern  ·  '+key,mat),motion=[]
   const v=(x,y,z,c,k,w=0,normal=up)=>{motion.push(w);return mesh.v(x,y,z,c,k,normal)}
   patches.set(key,{...mesh,v,motion})
  }
  return patches.get(key)
 }
 const ochre=new T.Color('#d0832c'),amber=new T.Color('#e4b452'),lemon=new T.Color('#f5cd81')
 const jade=new T.Color('#507947'),sap=new T.Color('#a8ac50'),teal=new T.Color('#347363')
 const rust=new T.Color('#b84326'),sienna=new T.Color('#85423b'),spruce=new T.Color('#526039')
 function allowed(x,z,d=1.32){
  return trailDistance(x,z)>d&&ground(x,z)>.022&&!(abs(x)<2.17&&abs(z)<4.89)
 }
 function stand(x,z,scale,sedge=false){
  if(!allowed(x,z,1.15+.31*rand()))return
  const {v,tri,quad}=plantBatch(x,z)
  const y=ground(x,z)-.026
  const field=.5+.22*sin(.8*x-.37*z)+.19*sin(x*1.65+z*1.34)+.16*sin(x*2.12-z*.61)
  const c=sedge?jade.clone().lerp(teal,rand()):spruce.clone().lerp(sap,clamp(.28+field*.76))
  if(!sedge)c.lerp(ochre,smooth(.32,.74,field)*.88)
  else c.lerp(sap,rand()*.53)
  const tip=c.clone().lerp(amber,.12+rand()*.43)
  const rays=mobile?4:6
  const skew=.45*rand()
  for(let j=0;j<rays;j++){
   const a=tau*(j+rand())/rays,dx=cos(a),dz=sin(a)
   const high=scale*(.52+rand()*.71),r=scale*(.13+rand()*.58)
   const side=.008+scale*(.021+rand()*.035)
   const along=.14*rand(),bx=x+dx*along,bz=z+dz*along
   const mx=bx+dx*r*.33+high*skew*.34,mz=bz+dz*r*.33,my=y+high*.61
   const alpha=.68+.49*rand()
   const root1=v(bx-dz*side*.42,y,bz+dx*side*.42,c,.23*alpha)
   const root2=v(bx+dz*side*.42,y,bz-dx*side*.42,c,.29*alpha)
   const left=v(mx-dz*side,my,mz+dx*side,c,.81*alpha,.29)
   const right=v(mx+dz*side,my,mz-dx*side,c,alpha,.24)
   const t=v(bx+dx*r+high*skew,y+high,bz+dz*r,tip,alpha*1.42,1)
   quad(root1,root2,right,left)
   if(mobile||high<.29){tri(left,right,t);continue}
   const tx=bx+dx*r*.66+high*skew*.72,tz=bz+dz*r*.66,ty=y+high*.87
   const u=v(tx-dz*side*.48,ty,tz+dx*side*.48,tip,alpha*1.08,.62)
   const w=v(tx+dz*side*.48,ty,tz-dx*side*.48,tip,alpha*1.31,.72)
   quad(left,right,w,u);tri(u,w,t)
  }
 }
 function fern(x,z,size,colour){
  if(!allowed(x,z,1.44))return
  const {v,tri,quad}=plantBatch(x,z)
  const y=ground(x,z)-.03
  const rich=colour.clone().lerp(sap,.15+rand()*.26),sun=rich.clone().lerp(lemon,.34)
  const rays=mobile?4:6
  for(let j=0;j<rays;j++){
   const a=tau*(j+rand()*.63)/rays,dx=cos(a),dz=sin(a)
   const base=size*(.65+.55*rand()),high=base*(.57+.51*rand()),r=base*(.52+.38*rand())
   function point(f,h=0,l=0){
    const b=r*(.48*f+.52*f*f)
    return [x+dx*b-dz*l,y+high*(1.65*f-f*f)+h,z+dz*b+dx*l]
   }
   let lastA,lastB
   const n=mobile?6:8
   for(let i=0;i<=n;i++){
    const f=i/n,width=.008*base*(1.6-f)
    const left=v(...point(f,0,width),sun,.52+f*.65,f*f)
    const right=v(...point(f,0,-width),rich,.7+f*.61,f*f)
    if(i)quad(lastA,lastB,right,left)
    lastA=left;lastB=right
    if(!i||i===n)continue
    const leafWidth=base*.181*Math.pow(sin(f*PI),.62)*(1.29-f*.7)
    for(const s of [-1,1]){
     const L=leafWidth*s
     const u=v(...point(f-.033),rich,.64+f*.29,f*f)
     const b=v(...point(f+.063,.011*base,L*.37),rich,.98+f*.39,f*f)
     const c=v(...point(f+.044,-.01*base,L*.79),rich,.87+f*.48,f*f)
     const tip=v(...point(f+.115,.018*base,L),sun,1.14+f*.4,f*f)
     const d=v(...point(f-.007,-.01*base,L*.54),rich,.74+f*.26,f*f)
     tri(u,b,d);tri(d,b,c);tri(c,b,tip)
    }
   }
   tri(lastA,lastB,v(...point(1.11,.018*base),sun,1.53,1))
  }
 }
 // The winding edge of the path is broken into sunny amber banks, a
 // handful of dark fern rosettes and deliberately open stretches of clay.
 for(let i=0;i<(mobile?184:310);i++){
  const s=rand()<.5?-1:1
  let z=rand()*55-29,x=trailX(z)+s*(1.27+rand()**1.7*4.3)
  const shore=i%5===0,west=i%7===0
  if(shore){x=rand()*35-17.5;z=streamCenter(x)+s*(streamWidth(x)+.46+rand()*.9)}
  else if(west){x=-rand()*11.5;z=sidePath(x)+s*(.82+rand()*1.4)}
  if(!allowed(x,z,1.13))continue
  const spread=.35+rand()*.95,h=shore?.34+rand()*.48:.19+rand()*.34
  for(let j=0;j<11;j++){
   const qx=x+(rand()-.5)*2.35*spread,qz=z+(rand()-.5)*1.56*spread
   stand(qx,qz,h*(.55+rand()*.65),shore)
  }
  if(rand()<.19&&trailDistance(x,z)>1.5)fern(x,z,.44+rand()*.61,shore?teal:rand()<.38?rust:jade)
 }
 for(const [x,z,r,c] of [[-2.6,18.7,1.12,teal],[1.54,17.2,.89,sap],[2.41,15.1,1.1,rust],[-2.94,14.7,.83,ochre],
  [-2.39,9.17,.93,jade],[3.59,7.14,.97,teal],[-6.94,3.29,.77,teal],[-4.77,3.63,.62,sap],[-2.73,3.95,.69,rust],
  [3.6,-7.58,1.03,ochre],[-.75,-12.72,.8,teal],[5.41,-17.68,.96,rust],[.04,-22.64,1.06,jade],[4.09,-23.56,.97,ochre]]){
  fern(x,z,r,c);fern(x-.31,z+.35,r*.5,sienna)
 }
 for(const mesh of patches.values()){
  const o=mesh.finish(false,true)
  if(o)o.geometry.setAttribute('bend',new T.Float32BufferAttribute(mesh.motion,1))
 }
 return t=>{phase.value=e.reduced?0:t}
}

function mapleStamp(T){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256
 const g=canvas.getContext('2d');g.translate(128,141);g.scale(110,110)
 const outline=[],veins=[]
 for(let j=-2;j<=2;j++){
  const len=1.055-.098*j*j
  for(const [d,r] of [[-25,.29],[-17,.57],[-13,.51],[-9,.73],[-6,.63],[0,1],[6,.65],[10,.75],[13,.59],[17,.65]]){
   const a=(j*53+d)*PI/180,xy=[r*len*sin(a),-r*len*cos(a)]
   outline.push(xy);if(d===0)veins.push(xy)
  }
 }
 outline.push([.17,.2],[0,.08],[-.21,.22])
 g.beginPath();outline.forEach(p=>g.lineTo(...p));g.closePath()
 const pigment=g.createRadialGradient(-.1,-.25,.08,.1,0,1)
 pigment.addColorStop(0,'#e5cfbc');pigment.addColorStop(.67,'#fff6d3');pigment.addColorStop(1,'#d3ac8b')
 g.fillStyle=pigment;g.fill()
 g.lineWidth=.019;g.strokeStyle='#f3dfbc';g.beginPath();g.moveTo(.062,.71);g.quadraticCurveTo(.12,.53,0,0);g.stroke()
 g.lineWidth=.015;g.strokeStyle='#af765185'
 for(const [x,z] of veins){g.beginPath();g.moveTo(0,0);g.lineTo(x*.88,z*.88);g.stroke()}
 const t=new T.CanvasTexture(canvas)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
function leafBanks(e){
 const {T,seeded,ground,trailX,streamCenter,streamWidth,sidePath,mobile,stoneHeight,scene}=e
 const r=seeded(106233),meadow=[]
 const palette=['#cf3522','#e65028','#a51e2c','#d83d16','#f9842f','#f6b738','#9a3a26','#ff7932','#ea4020'].map(x=>new T.Color(x))
 function add(x,z,s,ci){
  if(abs(z)<span+.04&&abs(x)<2.07)return
  const bank=abs(z-streamCenter(x))-streamWidth(x)
  if(bank<.27)return
  const y=ground(x,z),rise=stoneHeight(x,z)
  const h=y+rise+.013+r()*.008
  const angle=r()*tau,dx=cos(angle)*s,dz=sin(angle)*s
  const gx=(ground(x+.084,z)-ground(x-.084,z))/.168,gz=(ground(x,z+.084)-ground(x,z-.084))/.168
  const color=palette[ci].clone().multiplyScalar(.66+.69*r())
  const pts=[]
  for(const [u,v] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
   const a=dx*u+dz*v,b=-dz*u+dx*v
   pts.push([x+a,h+gx*a+gz*b+.019*s*cos(8*angle+v*u),z+b])
  }
  meadow.push([pts,color])
 }
 const choice=()=>Math.floor(r()*palette.length)
 // Folded drifts catch in the sheltered sides of stones and against roots.
 for(let i=0;i<(mobile?113:171);i++){
  const side=r()<.5?-1:1
  let z=r()*57-29,x=trailX(z)+side*(1.2+r()**1.7*2.4)
  if(i%6===0){x=-r()*11;z=sidePath(x)+side*(.74+r()*.63)}
  const width=.23+r()*.82,family=choice()
  for(let j=0;j<24;j++){
   const a=r()*tau,d=r()**.68*width
   add(x+d*cos(a),z+1.29*d*sin(a),.044+.113*r()**1.32,r()<.45?family:choice())
  }
 }
 for(let i=0;i<(mobile?170:315);i++){
  const z=r()*57-29
  add(trailX(z)+(r()-.5)*3.54,z,.055+.072*r(),choice())
 }
 const m=new T.MeshLambertMaterial({map:mapleStamp(T),vertexColors:true,alphaTest:.42,side:T.DoubleSide})
 m.name='Maple drifts in the rain'
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*vec3(.17,.102,.064);
   #include <opaque_fragment>
  `)
 }
 const field=sheet(e,'Blown leaves  ·  settled in hollows',m),uv=[]
 for(const [p,c] of meadow){
  const a=p.map(x=>field.v(...x,c,1,up))
  field.quad(...a);uv.push(0,1,0,0,1,0,1,1)
 }
 const o=field.finish()
 o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
}
export function underwood(e){
 leafBanks(e)
 return rosettes(e)
}
