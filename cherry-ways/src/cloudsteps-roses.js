import {modeller,TAU} from './cloudsteps-forms.js'
import {clamp} from './layout.js'
const {PI,cos,sin,hypot,max,min,abs,sqrt}=Math

// Three whorls, each petal cupped and turned back at the rim. The inner
// petals close in on one another; the outer ones present a wider silhouette.
function flower(T,mobile){
 const p=[],colour=[],idx=[]
 const petals=mobile?[5,4,3]:[6,5,3]
 const across=mobile?3:4
 for(let ring=0;ring<3;ring++){
  const radius=[1,.73,.415][ring],height=[.468,.729,.932][ring]
  for(let n=0;n<petals[ring];n++){
   const a=n*TAU/petals[ring]+ring*.411
   const s=1.062+.066*cos(7.2*a)
   for(let row=0;row<=2;row++){
    const v=row*.5
    for(let k=0;k<=across;k++){
     const u=2*k/across-1
     const ang=a+u*(PI/petals[ring])*(1.448-.34*(1-v))+.5*v
     const r=radius*s*(.074+.836*v+.19*sin(PI*v))*(1-.223*u*u+.104*u*v)
     const y=.046+height*(v+.214*sin(PI*v))*(1-.257*u*u)+.043*v*sin(a*5.11+u*3.61)-.078*u*v
     p.push(r*cos(ang),y,r*sin(ang))
     const shade=(.34+.93*v)*(.92+.066*sin(a*1.8))*(1-.092*ring)
     colour.push(shade*(1+.10*v),shade*(.214+1.44*v),shade*(.45+.81*v))
     if(row&&k){
      const i=p.length/3-1,prev=i-across-1
      idx.push(prev-1,i-1,i,prev-1,i,prev)
     }
    }
   }
  }
 }
 return piece(T,p,colour,idx)
}

function spray(T){
 const p=[],colour=[],idx=[]
 for(let j=0;j<7;j++){
  const phi=j*2.399,h=.12+.49*(j/7),r=1-.094*(j%4)
  const c=cos(phi),s=sin(phi),o=p.length/3
  // Each leaflet is a folded lens, not a pointed fan. A light crease runs
  // from the shared twig to the bend where the tip catches the sky.
  const points=[[0,.016,0],[.31,.087+h*.54,-.134],[.34,.148+h*.54,0],[.31,.087+h*.54,.134],
                [.687,.126+h*.87,-.158],[.692,.192+h*.87,0],[.687,.126+h*.87,.158],[1,h,0]]
  for(const [a,y,b] of points){
   p.push((c*a-s*b)*r,y,(s*a+c*b)*r)
   const k=(.46+.43*a+.25*y+.13*sin(phi))*(b===0?1.29:.85)
   colour.push(k*(.75+.32*a),k,k*(1.06-.23*a))
  }
  for(const a of [0,1,2,0,2,3,1,4,2,2,4,5,2,5,3,3,5,6,4,7,5,5,7,6])idx.push(o+a)
 }
 return piece(T,p,colour,idx)
}
function petal(T){
 return piece(T,[0,0,-1,-.733,.16,-.13,.732,.17,-.13,-.47,.33,.672,.552,.351,.71,.04,.178,.61],
 [ .5,.22,.27,1,.74,.82,1,.86,.93,1.3,1.25,1.15,1.26,1.21,1.12,1,.84,.92 ],
 [0,1,2,1,3,5,1,5,2,2,5,4])
}
function piece(T,p,c,idx){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx);g.computeVertexNormals()
 return g
}

function living(T,time,kind){
 const petals=kind!=='foliage'
 const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 m.customProgramCacheKey=()=>('Climbing garden/'+kind)
 m.onBeforeCompile=s=>{
  s.uniforms.windTime=time
  s.vertexShader='uniform float windTime; varying vec3 vBouquet;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 broom=instanceMatrix[3].xyz;
   float yaw=.64*sin(windTime*.91+broom.x*1.54+.76*broom.z)+.36*sin(windTime*1.39+.884*broom.z+.24*broom.y);
   transformed.x+=yaw*(.041*position.y+.017);
   transformed.z+=.019*cos(windTime+broom.z)*position.y;
   vBouquet=(instanceMatrix*vec4(transformed,1.)).xyz;
  `)
  s.fragmentShader='varying vec3 vBouquet;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float lightEdge=pow(max(.0,dot(normalize(vBouquet-cameraPosition),normalize(vec3(.346,.258,-.902)))),3.);
   `+(petals?`
    outgoingLight+=diffuseColor.rgb*(.207+.422*lightEdge)*vec3(1.,.657,.53);
   `:`
    outgoingLight+=diffuseColor.rgb*(.088+.227*lightEdge)*vec3(1.01,1.21,.744);
   `)+`
   #include <opaque_fragment>
  `)
 }
 return m
}

export function roseGarden(e){
 const {T,scene,seeded,mobile,reduced,tread,trailX,width,ground,block,bellGarden}=e
 const rand=seeded(893521),clock={value:0},model=modeller(T,scene)
 const growth=model.batch('枝条 · 缠绕钟亭的藤',new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 const planter=model.batch('花钵 · 赤陶与釉边',new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:19}))
 const root=new T.Group();root.name='蔷薇 · 重瓣与复叶';scene.add(root)
 const up=new T.Vector3(0,1,0),rot=new T.Object3D(),normal=new T.Vector3()
 const roses=[],sprays=[],masses=[]
 const flowerColours=[0xe92358,0xff3261,0xfb5684,0xfa7284,0xff9ea5,0xffb9b4,0xffdfbf]
 const green=[0x336062,0x40796a,0x566957,0x557e6c,0x245559,0x376c5f,0x638a53]
 const pick=palette=>palette[Math.floor(rand()*palette.length)]
 const ph=(a,b)=>a+rand()*(b-a)
 function store(group,x,y,z,dx,dy,dz,r,c,sy=1){
  normal.set(dx,dy,dz).normalize()
  rot.position.set(x,y,z);rot.scale.set(r,sy*r,r)
  rot.quaternion.setFromUnitVectors(up,normal);rot.rotateY(rand()*TAU)
  rot.updateMatrix()
  group.push([rot.matrix.clone(),new T.Color(c)])
 }
 function clump(x,y,z,r,flowers,tint,pointed=false){
  const family=tint??Math.floor(rand()*5)
  const squash=pointed?.98:ph(.643,.935)
  if(r>.36)store(masses,x,y-.057,z,0,1,0,r*.667,0x315952,squash)
  else rand() // retain the dedicated azimuth sample at hanging stems
  const total=mobile?7:10
  for(let j=0;j<total;j++){
   const u=j*2.391+ph(-.16,.16),f=ph(-.52,.815),s=sqrt(1-f*f)
   const dx=cos(u)*s,dz=sin(u)*s
   store(sprays,x+r*dx*.55,y+r*f*squash*.647,z+r*dz*.55,dx,f+.46,dz,ph(.537,.786)*r,pick(green))
  }
  const count=mobile?max(1,Math.round(.72*flowers)):flowers
  for(let j=0;j<count;j++){
   const a=j*2.391+ph(-.42,.42),tilt=ph(-.21,.999)
   const f=sqrt(1-tilt*tilt),dx=cos(a)*f,dz=sin(a)*f
   const size=ph(.102,.191)*min(1.17,r*2.4)
   const h=.926+rand()*.249
   const px=x+dx*r*h,py=y+squash*r*tilt*h+.024,pz=z+dz*r*h
   const k=rand()<.28?Math.floor(rand()*flowerColours.length):min(family+Math.floor(1.54*rand()),6)
   store(roses,px,py,pz,dx*.88,.43+.82*tilt,dz*.88,size,flowerColours[k],ph(.81,1.27))
   const v=j%3===0?ph(.21,.489):.13
   growth.tube([[x+dx*r*v,y+r*tilt*v,z+dz*r*v],[px,py,pz]],.012,0x5b6840,3)
  }
 }
 function border(x,z,r,h,petals,nursery=false){
  // Registration is kept off both the return ring and the direct approach.
  const dd=hypot(x+4.45,z-12.55)
  const k=clamp(((-4.45)*x-5.45*(z-18))/(4.45**2+5.45**2))
  if(dd<2.03+r||hypot(x+k*4.45,z-18+5.45*k)<.52+r)return
  const y=tread(z)
  if(nursery){
   planter.lathe(x,y,z,[[0,.48*r],[.073,.51*r],[.139,.44*r],[.188,.41*r],[.38,.733*r],[.469,.756*r],[.494,.811*r],[.557,.802*r],[.587,.633*r]],0xb67563,12)
   planter.lathe(x,y,z,[[.444,.761*r],[.469,.829*r],[.483,.836*r]],0xffbe75,12)
  }else{
   const lip=max(.136,h-.31*r)
   planter.lathe(x,y,z,[[-.123,r*.698],[lip*.66,r*.752],[lip*.74,r*.772],[lip*.82,r*.802],[lip*.959,r*.792],[lip,0]],0x986863,10)
   planter.lathe(x,y,z,[[lip*.67,r*.775],[lip*.75,r*.794],[lip*.785,r*.775]],0xd5955e,10)
  }
  growth.tube([[x,y+.06,z],[x,y+h+.05,z]],r*.125,0x6a5141,5)
  block(x,z,r*.854+.137)
  clump(x,y+h,z,r,petals)
 }
 // Interrupted hedges. The ramp folds three times and each turn keeps
 // a cloud window rather than becoming a symmetrical tunnel of flowers.
 for(const side of [-1,1]){
  for(let i=0;i<30;i++){
   const z=10.35-i*.702+ph(-.16,.16)
   const d=2.738+.124*sin(1.82*z)+rand()*.203
   const x=trailX(z)+side*d
   const r=ph(.483,.744)
   const h=.415+.115*sin(.68*z+.7*side)+rand()*.26
   if(side===1&&z<5.32&&z>3.23)continue
   border(x,z,r,h,6+Math.floor(rand()*4))
   if(i%4===1&&width(z)>3.65)border(x+side*.81,z+.035,.51,h+.13,5)
  }
 }
 for(const d of [-1,1]){
  for(let i=0;i<9;i++){
   const z=10.96+i*.929
   const x=d*(2.692+.22*sin(i*.68))
   border(x,z,.593+rand()*.218,.634+rand()*.237,9,true)
  }
  for(let j=0;j<13;j++){
   const z=10.54+j*.793,x=trailX(z)+d*(width(z)-.64)
   border(x,z,.64,.542+rand()*.44,8)
  }
  for(let j=0;j<13;j++){
   const z=-10.83-j*.76,x=trailX(z)+d*(width(z)-.643)
   border(x,z,.646,.472+rand()*.491,8)
  }
  for(const z of [-3.01,4.72])border(trailX(z)+d*(width(z)-.65),z,.657,.78,8,true)
 }
 for(const z of [20.7,-20.73]){
  const f=trailX(z),w=width(z)
  for(let j=0;j<11;j++){
   const shift=(j-5)*(w-.43)/5
   const centre=abs(shift)<1.8
   if(z<0&&abs(shift)<.6)continue
   border(f+shift,z,centre?.392:.646,centre?.32:.555+rand()*.47,centre?4:7)
  }
 }
 // Climbing roses repeat the cupola's arc. Tendrils hang free between
 // columns, and the central brass bell retains an open silhouette.
 const {x:cx,z:cz,y:cy,r:radius,posts}=bellGarden
 for(let i=0;i<8;i++){
  const curve=t=>{
   const a=TAU*(i+t)/8+PI/8
   const radial=radius+.146+.113*sin(6.1*t+.87*i)
   const h=4.175-.355*sin(t*PI)+.198*cos(2*PI*t-i*.43)+.102*cos(i+13.12*t)
   return [cx+cos(a)*radial,cy+h,cz+sin(a)*radial]
  }
  const line=Array.from({length:17},(_,j)=>curve(j/16))
  growth.tube(line,.033,0x70443f,5)
  for(let j=0;j<5;j++){
   const [x,y,z]=curve(j*.202)
   clump(x,y,z,ph(.201,.354),4,i%5)
   if((i+j)%4===0){
    const length=ph(.29,.824),s=ph(-.122,.122)
    const twig=[]
    for(let k=0;k<6;k++){
     const u=k/5,px=x+s*u+.031*sin(8*u),py=y-length*u,pz=z+.066*sin(4*u+i)
     twig.push([px,py,pz])
     store(sprays,px,py,pz,.23,-1,.14,.162-.079*u,pick(green))
     if(k===4)store(roses,px,py,pz,sin(i),-.486,cos(i),.087,pick(flowerColours))
    }
    growth.tube(twig,.013,0x63704e,4)
   }
  }
  if(i%3!==2){
   const [x,,z]=posts[i]
   const stem=[]
   for(let k=0;k<=28;k++){
    const u=k/28,angle=3.41*PI*u+.92*i
    const px=x+.185*sin(angle),py=cy+4.23*u,pz=z+.185*cos(angle)
    stem.push([px,py,pz])
    if(k%2===0){
     store(sprays,px,py,pz,sin(angle),.55,cos(angle),ph(.148,.275),pick(green))
     if(k%4===0)store(roses,px+.145*sin(angle),py,pz+.145*cos(angle),sin(angle),.3,cos(angle),ph(.088,.151),pick(flowerColours))
    }
   }
   growth.tube(stem,.026,0x61403d,5)
  }
 }
 function instance(name,list,geometry,material,shadow=true){
  const mesh=new T.InstancedMesh(geometry,material,list.length)
  mesh.name=name;mesh.castShadow=shadow;mesh.receiveShadow=true
  list.forEach(([mx,color],i)=>{mesh.setMatrixAt(i,mx);mesh.setColorAt(i,color)})
  root.add(mesh)
  return mesh
 }
 const velvetRose=living(T,clock,'bloom')
 const hero=[],main=[]
 for(const rose of roses){
  const m=rose[0].elements
  if(!mobile&&m[14]>=10.4&&m[14]<=19&&Math.abs(m[12])<4.8)hero.push(rose)
  else main.push(rose)
 }
 if(hero.length)instance('蔷薇 · 门前',hero,flower(T,false),velvetRose)
 instance('蔷薇 · 三层旋瓣',main,flower(T,true),velvetRose)
 instance('枝梢 · 七片复叶',sprays,spray(T),living(T,clock,'foliage'))
 instance('树荫 · 花丛深处',masses,new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial({vertexColors:false}))
 growth.finish();planter.finish()
 const fallen=[]
 for(let j=0;j<(mobile?278:471);j++){
  const z=20.61-rand()*41.12
  const x=trailX(z)+(rand()<.5?-1:1)*((j%5===0?rand()*1.067:1.756)+ph(-.326,.371))
  store(fallen,x,tread(z)+.011,z,0,1,0,ph(.034,.078),pick(flowerColours),.57)
 }
 const shape=petal(T),velvet=living(T,clock,'petals')
 instance('花阶 · 风吹落的花瓣',fallen,shape,velvet,false)
 const count=mobile?103:198
 const floating=new T.InstancedMesh(shape,velvet,count)
 floating.name='风上 · 越过台阶';floating.frustumCulled=false
 floating.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const seeds=[]
 for(let k=0;k<count;k++){
  const z=ph(-23,22),x=trailX(z)+ph(-7.3,7.3)
  seeds.push({z,x,y:ground(x,z),start:rand(),frequency:ph(.046,.129),phase:rand()*TAU,size:ph(.034,.081)})
  floating.setColorAt(k,new T.Color(pick(flowerColours)))
 }
 if(!reduced)root.add(floating)
 const animate=t=>{
  clock.value=t
  for(let k=0;k<seeds.length;k++){
   const m=seeds[k],u=(m.start+t*m.frequency)%1,a=m.phase+t
   const x=m.x+4.21*(u-.5)+.416*sin(a)
   const y=m.y+(1-u)*5.83+.299*sin(.79*a)+.137*sin(a*1.57)
   const z=m.z+.64*cos(.576*a)+.59*sin(u*PI)
   const dist=hypot(x-e.camera.position.x,y-e.camera.position.y,z-e.camera.position.z)
   const size=m.size*clamp(min(u,1-u)*7)*clamp((dist-.68)*1.37)
   rot.position.set(x,y,z);rot.scale.setScalar(max(size,.00002))
   rot.rotation.set(.83*sin(1.31*a),a*.45,.66*cos(1.53*a));rot.updateMatrix()
   floating.setMatrixAt(k,rot.matrix)
  }
  floating.instanceMatrix.needsUpdate=true
 }
 if(!reduced){animate(0);return animate}
}
