// Character atelier. All surfaces, colour fields, expressions and animations
// in this file are built here, with no character textures or remote assets.
// Each independently animated piece is one indexed draw, not a mesh per detail.
export function init(env){
 const {T,scene,ground,wet,block,near,toast}=env
 const {sin,cos,pow,PI,exp,hypot,max,min,abs,atan2}=Math, TAU=PI*2
 const v=(...a)=>new T.Vector3(...a)
 const clamp=(x,a=0,b=1)=>min(b,max(a,x))
 const smooth=(a,b,x)=>{const r=clamp((x-a)/(b-a));return r*r*(3-2*r)}
 const turn=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t
 const root=new T.Group();root.name='花种坡 · 花客';scene.add(root)
 function joint(parent,name,...position){
  const p=new T.Group();p.name=name
  if(position.length)p.position.set(...position)
  parent.add(p);return p
 }
 // Low sheen fur, dewy glass, velvet and leaf vein can share a draw.
 const coat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,side:T.FrontSide})
 coat.name='果蜡、绒面与叶脉'
 coat.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec2 finish; varying vec2 vFinish;\n'+shader.vertexShader
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFinish=finish;')
  shader.fragmentShader='varying vec2 vFinish;\n'+shader.fragmentShader
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vFinish.x;')
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vFinish.y;')
 }
 coat.customProgramCacheKey=()=> 'clover2026'
 const colors=new Map()
 function tint(hex){if(hex.isColor)return hex
  if(!colors.has(hex))colors.set(hex,new T.Color(hex))
  return colors.get(hex)
 }
 const mix=(a,b,t)=>tint(a).clone().lerp(tint(b),clamp(t))
 const eggLib=new Map()
 function unit(detail){
  const k=detail
  if(!eggLib.has(k))eggLib.set(k,new T.SphereGeometry(1,k,max(6,Math.round(k*.71))))
  return eggLib.get(k)
 }
 // Batch builder. "paint" and "shape" work in unit local space.
 function batch(parent,name,offset=[0,0,0],cast=true){
  let pos=[],norm=[],color=[],finish=[],idx=[]
  const mtx=new T.Matrix4(),loc=v(),direction=v(),nm=new T.Matrix3(),q=new T.Quaternion()
  function input(g,p,d,paint,rot,shape,polish=.8,glow=.095){
   const P=g.attributes.position,N=g.attributes.normal,k=pos.length/3
   q.setFromEuler(new T.Euler(...(rot||[0,0,0]),'YXZ'))
   mtx.compose(v(...p),q,v(...d));nm.getNormalMatrix(mtx)
   for(let j=0;j<P.count;j++){
    loc.fromBufferAttribute(P,j)
    const {x,y,z}=loc
    const c=typeof paint==='function'?paint(x,y,z):tint(paint)
    if(shape)shape(loc,x,y,z)
    loc.applyMatrix4(mtx).sub(pivot)
    pos.push(loc.x,loc.y,loc.z)
    direction.fromBufferAttribute(N,j).applyNormalMatrix(nm)
    norm.push(direction.x,direction.y,direction.z)
    color.push(c.r,c.g,c.b);finish.push(polish,glow)
   }
   const I=g.index?.array
   if(I)for(let j=0;j<I.length;j++)idx.push(I[j]+k)
   else for(let j=0;j<P.count;j++)idx.push(j+k)
  }
  const pivot=v(...offset)
  function egg(p,d,c,opts={}){
   const {rot,shape,rough,radiance,detail=(max(...d)>.27?28:max(...d)>.12?18:max(...d)>.054?14:9)}=opts
   input(unit(detail),p,d,c,rot,shape,rough,radiance)
  }
  function line(points,r,paint,opts={}){
   const g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>v(...a))),opts.steps||max(5,3*(points.length-1)),r,opts.sides||6,!!opts.loop)
   input(g,[0,0,0],[1,1,1],paint,null,null,opts.rough,opts.radiance)
   g.dispose()
  }
  // Full three-dimensional sculpted lamina. The left and right halves
  // rise from a central trough; the stem and vein continue over its surface.
  function blade(a,b,c,width,light,dark,fold=.3,roll=0,vein=true){
   const stem=new T.QuadraticBezierCurve3(v(...a),v(...b),v(...c)),bone=[],ss=15,rs=10
   const P=[],I=[],C=[],up=v(sin(roll),0,cos(roll));let side
   for(let i=0;i<=ss;i++){
    const t=i/ss,at=stem.getPoint(t),axis=stem.getTangent(t)
    side=v().crossVectors(axis,up).normalize()
    const front=v().crossVectors(side,axis).normalize()
    const w=width*pow(max(.00008,sin(PI*t)),.8)*(.7+.52*t)
    bone.push(at.clone().addScaledVector(front,.003).toArray())
    for(let j=0;j<rs;j++){
     const th=TAU*j/rs,s=cos(th),h=sin(th)
     const p=at.clone().addScaledVector(side,s*w).addScaledVector(front,(abs(s)*fold+h*.075)*w)
     P.push(p.x,p.y,p.z)
     const shade=mix(dark,light,.2+.67*t+.14*s-.15*(h<0))
     C.push(shade.r,shade.g,shade.b)
     if(i){
      const k=(i-1)*rs+j,l=(i-1)*rs+(j+1)%rs
      I.push(k,k+rs,l,l,k+rs,l+rs)
     }
    }
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals()
   let n=0;input(g,[0,0,0],[1,1,1],()=>new T.Color().fromArray(C,(n++)*3),null,null,.64,.13)
   g.dispose()
   if(vein)line(bone.slice(0,9),width*.05,mix(light,0xfff4a1,.36),{steps:9,sides:5})
  }
  function done(){
   const g=new T.BufferGeometry()
   for(const [key,data,size] of [['position',pos,3],['normal',norm,3],['color',color,3],['finish',finish,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,size))
   g.setIndex(idx);g.computeBoundingSphere()
   const mesh=new T.Mesh(g,coat);mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=cast
   mesh.position.copy(pivot)
   parent.add(mesh)
   pos=norm=color=finish=idx=null
   return mesh
  }
  return {egg,line,blade,done}
 }
 function eye(batch,x,y,z,s,rot=0){
  // Rounded ink-bead, warm lower iris and two offset catchlights.
  const c=cos(rot),u=sin(rot)
  function oval(dx,dy,dz,w,h,r,col,radiance=0.06,power=.43){
   batch.egg([x+s*(dx*c+dz*u),y+s*dy,z+s*(dz*c-dx*u)],[s*w,s*h,s*r],col,
    {rot:[0,rot,0],detail:w<.1?8:14,rough:power,radiance})
  }
  oval(0,0,0,.66,1,.36,(X,Y)=>mix(0x1e1727,0x8d4b2e,smooth(-.18,-.98,Y)))
  oval(-.075,.092,.204,.477,.74,.184,0x231a25)
  oval(-.211,.454,.358,.193,.201,.066,0xfff9ee,.72,.85)
  oval(.19,-.313,.352,.085,.083,.032,0xfcebc6,.34,.76)
 }
 function blink(t,stage){
  // The second blink only follows occasionally, rather than on every breath.
  const x=(t+stage)%7.72
  const k=min(abs(x-.91),abs(x-4.84),abs(x-5.16))
  return 1-.958*(1-smooth(.012,.092,k))
 }
 function bloom(B,center,R,n=7,tilt=0){
  const [x,y,z]=center
  for(let i=0;i<n;i++){
   const a=i*TAU/n+tilt,dx=sin(a),dy=cos(a)
   B.egg([x+dx*R*.58,y+dy*R*.58,z+R*(.06+.035*sin(a*3))],[R*.266,R*.498,R*.11],
     (x,y)=>mix(0xffcd7b,0xfffde2,.7+y*.74),{rot:[.1,0,-a],detail:9})
  }
  B.egg([x,y,z+R*.19],[R*.419,R*.414,R*.27],0xffae1a,{rough:.59})
  for(let j=0;j<5;j++){
   const a=j*TAU/5
   B.egg([x+.199*R*sin(a),y+.199*R*cos(a),z+.41*R],[R*.066,R*.069,R*.066],0xffdf52,{detail:7})
  }
 }
 function makeMole(){
  const x=1.55,z=19.5,y=ground(x,z)
  const base=joint(root,'花种坡 · 芝麻',x,y,z),upper=joint(base,'呼吸',0,.28,0),head=joint(upper,'回头',0,.717,.013)
  base.rotation.y=-.33
  block?.(x,z,.55)
  const boots=batch(base,'雨后的橡胶鞋')
  for(const j of [-1,1]){
   const a=.165*j,w=.184*j,d=ground(x+w*cos(-.33),z-w*sin(-.33))-.012-y
   boots.egg([w,d+.11,.068],[.163,.122,.228],0x753c31,{rot:[0,a,0],shape:(p,x,y,z)=>p.y=max(y,-.895)})
   boots.egg([w,d+.138,.076],[.168,.115,.228],(x,y)=>mix(0xc45a20,0xf8a11b,.4+y*.9),{rot:[0,a,0],rough:.51})
   boots.egg([w,d+.189,.028],[.137,.11,.145],0xe78321,{rough:.63})
   boots.egg([w,d+.256,.012],[.143,.043,.147],0xffc258,{rough:.51})
   boots.egg([w,d+.285,.018],[.108,.113,.111],0x314c69)
   boots.egg([w+.017*j,d+.183,.282],[.043,.011,.006],0xffdb83,{rot:[-.44,a,0],detail:9})
  }
  boots.done()
  const body=batch(upper,'绒毛与颈巾')
  body.egg([0,.214,-.009],[.347,.346,.277],(x,y,z)=>{
   const fur=mix(0x263e64,0x468db7,.29+.32*y+.12*z)
   const face=smooth(.61,.82,z-.32*y-.15*x*x)
   return fur.lerp(tint(0xf7cc9a),face*.91)
  },{detail:36,shape:(p,x,y,z)=>{p.x*=1-.18*y;p.z*=1-.15*y}})
  // Folded kerchief is pulled into a knot on one side rather than a bib.
  body.egg([0,.403,.039],[.365,.109,.279],(x,y,z)=>mix(0x0b6259,0x5cc695,.5+.49*y),{rot:[-.08,0,.075],detail:24})
  body.egg([0,.449,.045],[.348,.098,.279],(x,y)=>mix(0x238871,0x98d279,.4+.59*y),{rot:[-.02,0,-.084]})
  body.egg([-.158,.358,.262],[.094,.081,.068],0x1b8b6d,{rot:[0,-.4,.15]})
  body.egg([-.185,.257,.265],[.074,.134,.037],(x,y)=>mix(0x55b574,0x148168,.6+.36*y),{rot:[0,-.28,-.39],shape:(p,x,y,z)=>{p.x*=1+y*.47}})
  body.egg([-.096,.278,.298],[.068,.127,.038],0x2ba173,{rot:[0,-.11,.52],shape:(p,x,y,z)=>{p.x*=1+y*.5}})
  body.egg([-.164,.365,.329],[.035,.035,.014],0xffbd36,{rot:[0,-.35,0],detail:10,rough:.53})
  body.done()
  const face=batch(head,'绒面 · 鼻尖 · 小雏菊')
  const coatTop=0x5795bc,coatRoot=0x2b4e72
  // A single continuous colour field curves under the eyes. This avoids
  // floating cheek discs and keeps the muzzle soft in three-quarter views.
  face.egg([0,.045,.005],[.49,.462,.427],(x,y,z)=>{
   const base=mix(coatRoot,coatTop,.42+y*.66+z*.12)
   const cream=smooth(.79,1.21,z-.63*y+.036*cos(x*5.7)-.035)
   const color=base.lerp(mix(0xb8d6dc,0xffead2,.16+.55*z),cream)
   color.lerp(tint(0xff9e7c),.59*exp(-((abs(x)-.63)**2/.037+(y+.17)**2/.025))*max(z,0))
   return color
  },{detail:72,shape:(p,x,y,z)=>{
   p.x*=1-.116*y+.076*(1-y*y)
   p.z+=.08*max(z,0)*(1-y*y)-.06*y
  }})
  // A tuft of swept hair with a soft point, tucked behind a field daisy.
  for(let j=0;j<3;j++){
   face.egg([-.142+j*.096,.461+.022*sin(j*1.59),.053],[.09,.105-.012*j,.123],
    mix(0x417ca1,0x77acc8,.35*j),{rot:[.01,0,-.856+j*.1],detail:17,shape:(p,x,y,z)=>{p.x*=1-.68*y;p.x+=.42*y*y}})
  }
  face.blade([-.367,.26,.238],[-.509,.245,.202],[-.558,.338,.133],.054,0xadd55f,0x377659,.21,-.1)
  face.blade([-.374,.278,.255],[-.394,.403,.156],[-.36,.495,.129],.049,0xcde366,0x3d8a46,.24,.1)
  bloom(face,[-.375,.318,.251],.104,8,.28)
  // Tapered snout and a berry-red, polished triangular nose. The muzzle
  // remains visible in profile, so the head never becomes a teddy-bear disc.
  face.egg([0,-.088,.389],[.257,.152,.161],(x,y,z)=>mix(0xc1cec9,0xffefd5,.46+y*.24+.34*z),{detail:32,shape:(p,x,y,z)=>{p.x*=1-.19*z;p.z+=.07*y}})
  face.egg([0,-.011,.516],[.161,.127,.136],(x,y,z)=>mix(0x981d36,0xfa4336,.51+.52*y+.12*z-.17*x),
    {detail:34,rough:.38,radiance:.13,shape:(p,x,y,z)=>{p.x*=1+.14*y;p.z+=.052*y}})
  face.egg([-.057,.063,.612],[.037,.017,.008],0xffd5bd,{detail:12,rot:[-.49,-.38,.26],rough:.46,radiance:.24})
  face.egg([-.108,.041,.597],[.011,.01,.007],0xffc0a4,{detail:7})
  // A curved smile, including the cheeks, is a real arc along the snout.
  face.line([[-.132,-.128,.519],[-.109,-.149,.521],[-.054,-.168,.523],[0,-.174,.524],[.057,-.169,.523],[.11,-.147,.52],[.132,-.128,.519]],.0092,0x3a2931,{steps:16})
  for(const j of [-1,1]){
   face.egg([j*.132,-.128,.519],[.0095,.0095,.0095],0x3a2931,{detail:7})
   // Brow ends are deliberately rounded and tapered.
   face.egg([j*.226,.227,.359],[.055,.015,.014],0x253350,{rot:[0,j*.41,-j*.16],detail:12})
  }
  face.done()
  const eyelids=batch(head,'眼神',[0,.097,0],false)
  for(const j of [-1,1])eye(eyelids,j*.22,.092,.411,.086,j*.35)
  const eyes=eyelids.done()
  // One hand waves; the other holds a freshly picked buttercup.
  const arms=[]
  for(const j of [-1,1]){
   const hinge=joint(upper,'前爪',.262*j,.313,.012)
   const B=batch(hinge,j<0?'采花':'招手')
   B.egg([.091*j,-.056,.024],[.108,.18,.119],(x,y)=>mix(0x294765,0x5b89ad,.6+y*.33),{rot:[-.05,0,j*.91]})
   B.egg([.187*j,-.109,.064],[.124,.114,.097],(x,y,z)=>mix(0xb66d58,0xffc894,.61+.27*y+.19*z),{rot:[0,.13*j,j*.38]})
   B.egg([.176*j,-.093,.155],[.062,.05,.022],0xe78e70,{rot:[0,.12*j,j*.4],detail:11})
   for(let k=-1;k<=1;k++)B.egg([j*(.22+.039*k),-.178+.023*k,.091],[.026,.05,.026],0xffdfb4,{rot:[-.21,.15*j,j*(.31+.16*k)],detail:9})
   B.egg([.11*j,-.125,.123],[.051,.067,.047],0xf4b080,{rot:[0,0,-j*.34]})
   if(j<0){
    B.line([[-.185,-.196,.121],[-.219,-.068,.134],[-.303,.011,.165],[-.357,.115,.19]],.011,0x4c8b3a,{steps:12})
    B.blade([-.266,-.013,.138],[-.357,-.085,.15],[-.421,-.045,.13],.045,0xa4d354,0x438850,.28)
    bloom(B,[-.367,.131,.186],.096,7,.2)
   }
   B.done();arms.push(hinge)
  }
  return {x,y,z,base,upper,head,arms,eyes}
 }
 function makeBud(x,z,k,scale){
  const [top,foot]=[[0x83e9ee,0x087ea9],[0xffd069,0xed631e],[0xffadb6,0xd54c6d]][k]
  const base=joint(root,['晨露','琥珀','紫苏'][k],x,ground(x,z),z)
  base.scale.setScalar(scale)
  const sprout=joint(base,'果壳',0,.275,0),B=batch(sprout,'种仁',[0,0,0],false)
  // Germinating seed: an asymmetrical crown, broad cheek-to-cheek plane
  // and a smooth, darker calyx under the body instead of limbs.
  B.egg([0,0,0],[.331,.277,.298],(x,y,z)=>{
   const c=mix(foot,top,.51+.48*y+.07*z-.095*x)
   c.lerp(tint(0xf8faeb),.44*smooth(.51,1.045,z-y*.19))
   c.lerp(tint(0xff9783),.81*exp(-((abs(x)-.572)**2*61+(y+.118)**2*75))*max(z,0))
   const edge=-.593+.021*cos(5*atan2(z,x)+.19)
   const sepia=mix(0x7d442d,0xd39351,smooth(-1,edge,y))
   return c.lerp(sepia,smooth(edge+.029,edge-.025,y))
  },{detail:k?40:56,shape:(p,x,y,z)=>{
   p.x*=1-.13*y;p.z*=1-.12*y
   p.y+=.087*y*y*y+.036*x*y
  },rough:.58,radiance:.13})
  B.line([[-.041,.01,.298],[-.021,-.014,.302],[.002,-.018,.303],[.023,-.012,.302],[.041,.01,.298]],.0069,0x493035,{steps:10})
  for(const j of [-1,1])B.egg([j*.041,.011,.298],[.007,.007,.007],0x493035,{detail:7})
  B.egg([0,.255,0],[.081,.052,.074],0x6e9f45,{rot:[0,0,.1]})
  B.done()
  const iris=batch(sprout,'眨眼',[0,.052,0],false)
  for(let j of [-1,1])eye(iris,j*.108,.054,.267,.044,j*.28)
  const eyes=iris.done()
  const leaves=batch(sprout,'三片卷叶',[0,.226,0],false)
  leaves.line([[0,.222,0],[-.011,.291,.01],[.021,.36,0],[.011,.409,.005]],.017,0x528329)
  leaves.blade([.01,.357,0],[-.144,.651,.003],[-.319,.498,-.049],.088,0xc3e348,0x3c9837,.29,-.65)
  leaves.blade([.006,.362,0],[.148,.546,-.052],[.318,.404,.072],.085,0xcdeb5f,0x278346,.26,.70)
  leaves.blade([.015,.337,-.004],[.093,.523,-.118],[.063,.675,-.033],.079,0xc4eb44,0x318839,.34,.18)

  const crown=leaves.done()
  return {x,z,base,sprout,eyes,crown,k,scale}
 }
 const mole=makeMole(),pet=makeBud(.35,19.82,0,.97),orchard=[makeBud(-20.54,-8.12,1,.83),makeBud(-19.37,-8.04,2,.74)]
 const followers=[pet,...orchard]
 // Contact gradients are sampled on the actual uneven trail. They retain
 // weight on devices where moving shadows are disabled.
 function contact(x,z,r,darkness){
  const R=15,G=5,P=[],C=[],I=[],pivot=ground(x,z)
  for(let i=0;i<=G;i++){
   const t=i/G,a=pow(1-t,1.42)
   for(let j=0;j<R;j++){
    const th=j*TAU/R,u=cos(th)*r*t,w=sin(th)*r*t*.76
    P.push(u,ground(x+u,z+w)-pivot+.022,w)
    C.push(.095,.052,.071,a*darkness)
    if(i){
     let p=(i-1)*R+j,n=(i-1)*R+(j+1)%R
     I.push(p,n,n+R,p,n+R,p+R)
    }
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('color',new T.Float32BufferAttribute(C,4))
  geo.setIndex(I)
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.9})
  const mesh=new T.Mesh(geo,mat);mesh.position.set(x,pivot,z);mesh.name='贴地影子';root.add(mesh);return mesh
 }
 const shade=contact(mole.x,mole.z,.63,.64)
 for(const b of followers)b.shadow=contact(b.x,b.z,.46*b.scale,.47)
 let follows=false,eventTime=-99,last=0,wasClose=false,treeTime=-99,treeNear=false
 function call(){
  follows=!follows;eventTime=last
  toast?.(follows?'小芽跟上来了。带它去老树下，那里还有两个朋友。':'小芽在花种坡等你。',3600)
 }
 near?.(mole.x,mole.z,mole.y+1,()=>follows?'让小芽留在这里':'带小芽去散步',call)
 return function update({t=0,dt=.016,player=env.player,camera=env.camera,night=0}={}){
  last=t
  const delta=clamp(dt,0,.1),dx=player.x-mole.x,dz=player.z-mole.z,dist=hypot(dx,dz)
  const nearHome=dist<4.0
  if(nearHome&&!wasClose)eventTime=t-.07
  wasClose=nearHome
  const treeDist=hypot(player.x+20,player.z+8.08)
  if(treeDist<5.1&&!treeNear){treeTime=t;if(follows)toast?.('两颗小芽从树根旁探出了头。',2450)}
  treeNear=treeDist<5.1
  shade.visible=mole.base.visible=dist<36
  const recent=max(0,1-(t-eventTime)/1.85)
  const greeting=sin(PI*recent)**.5
  if(mole.base.visible){
   const u=clamp(1-(dist-2.45)/5.4)
   const gaze=atan2(dx,dz)
   const heading=turn(-.321,gaze,u)
   mole.base.rotation.y=turn(mole.base.rotation.y,heading,1-exp(-delta*3.98))
   const lift=sin(t*2.28)*.006
   mole.upper.position.y=.279+lift+.021*greeting
   mole.upper.rotation.z=.018*sin(t*1.2)-.025*greeting
   mole.head.rotation.x=-.046-.12*u+.029*cos(t*1.78)+.083*greeting*sin(5.29*t)
   mole.head.rotation.y=clamp(atan2(sin(gaze-mole.base.rotation.y),cos(gaze-mole.base.rotation.y)),-.4,.4)*u*.72
   mole.head.rotation.z=.036*sin(t*1.33)+.045*u
   mole.eyes.scale.y=blink(t,.23)
   mole.arms[0].rotation.z=.097+.058*sin(t*1.91)
   mole.arms[1].position.x=.262+.085*greeting
   mole.arms[1].position.z=.012+.126*greeting
   mole.arms[1].rotation.z=.18+.063*cos(t*1.51)+(1.04+.245*sin((t-eventTime)*14))*greeting
   mole.arms[1].rotation.y=-.14-.31*greeting
  }
  // On narrow screens a low triangular formation at the wishing tree
  // keeps the two smaller buds visible behind their visitor.
  const narrow=smooth(.90,.51,camera?.aspect||1),atTree=narrow*smooth(6.8,4.25,treeDist)
  for(const b of followers){
   const k=b.k,free=!k&&follows,age=t+(k+1)*.934
   let tx=b.x,tz=b.z
   if(free){
    // Keep a low, peripheral silhouette. Following is an invitation, not
    // forced screen-space decoration. The sprout never steers the camera.
    const yaw=player.yaw||0
    // Approach from the unoccupied side so the first hop never masks
    // the gardener’s face. A wide curve leads back to the trail.
    const homeSide=-dx*cos(yaw)-dz*sin(yaw)
    const lane=1-2*smooth(-1.36,.0,homeSide)*smooth(7.3,5.6,dist)
    const along=2.12+.087*sin(t*1.7)+.45*(1-lane*lane)+.28*narrow-.39*atTree
    const side=lane*(1.12+.077*cos(t*1.21))*clamp((camera?.aspect||1)*.825,.26,1)*(1-atTree)
    tx=player.x+side*cos(yaw)+along*sin(yaw)
    tz=player.z+side*sin(yaw)-along*cos(yaw)
    if(wet?.(tx,tz)){
     tx=player.x-side*cos(yaw)+along*sin(yaw);tz=player.z-side*sin(yaw)-along*cos(yaw)
     if(wet?.(tx,tz)){tx=player.x;tz=player.z}
    }
   }
   const parent=b.base.position,V=hypot(tx-parent.x,tz-parent.z)
   const ease=V>14?1:1-exp(-delta*(free?3.65:4.5))
   parent.x+=(tx-parent.x)*ease
   parent.z+=(tz-parent.z)*ease
   const range=hypot(player.x-parent.x,player.z-parent.z)
   b.base.visible=b.shadow.visible=range<26
   if(!b.base.visible)continue
   const Y=ground(parent.x,parent.z)
   const jump=k?max(0,1-max(0,t-treeTime-(k-1)*.33)/1.89):clamp(1-(t-eventTime)/1.4)
   const jounce=pow(abs(sin((1-jump)*TAU)),1.8)*jump
   const step=free?smooth(.11,.88,V):0
   const bounce=.014+.027*(sin(age*2.85)+1)+jounce*.37+.076*step*(1+sin(t*6.5))
   const aim=Y+(free ? (.396+.074*step+.078*sin(t*2.32))*(1-.85*atTree):0)+bounce
   if(free){
    const held=typeof player.y==='number'?min(Y+.87,player.y+.34-.34*atTree):Y
    parent.y=V>14?max(aim,held):max(Y+.055,parent.y+(max(aim,held)-parent.y)*(1-exp(-delta*10)))
   }else parent.y=V>.1&&V<=14?max(Y+.024,parent.y+(aim-parent.y)*(1-exp(-delta*9))):aim
   const target=atan2(player.x-parent.x,player.z-parent.z)
   const face=k?turn(k===1 ? .48:-.43,target,smooth(8,2,range)):target
   b.base.rotation.y=turn(b.base.rotation.y,face,1-exp(-delta*6))
   b.sprout.rotation.z=.065*sin(age*2.44)+.077*step*sin(t*4.4)+.097*jounce
   b.sprout.rotation.x=-.105-.099*smooth(6,1.2,range)+.041*cos(age*1.74)
   b.sprout.scale.y=1+.028*sin(age*2.85)+jounce*.11
   b.sprout.scale.x=1-.017*sin(age*2.85)-jounce*.04
   b.eyes.scale.y=blink(t,1.4+k*.87)
   b.crown.rotation.z=.145*sin(t*2.9+.7*k)+.12*step*sin(t*5.42)
   b.crown.rotation.x=.073*cos(t*1.71+.71*k)
   b.shadow.position.set(parent.x,Y,parent.z)
   b.shadow.material.opacity=1-.79*clamp((parent.y-Y)*1.61)
   b.shadow.visible=!free&&!wet?.(parent.x,parent.z)
  }
 }
}
