// A living arch, drawn from the classic flower sea's distinctive silhouette.
// All geometry is authored here; the archive itself is never loaded.
import {clamp,random} from './layout.js'

export function init({T,scene,land,trail,block,mobile,light,frame}){
 const g=new T.Group();g.position.set(-4.8,land(-4.8,16),16);g.rotation.y=-.33
 g.name='金铃藤门 · 旧花海意象';scene.add(g);g.updateMatrixWorld(true)
 const rng=random(264337),B=new T.Vector3(),C=new T.Color()
 const stoneFree=(u,w)=>{
  const q=g.localToWorld(new T.Vector3(u,0,w))
  if(trail(q.x,q.z)>2.05)block(q.x,q.z,.45)
  q.y=land(q.x,q.z)-.085
  return g.worldToLocal(q)
 }
 const L=stoneFree(-2.76,.12),R=stoneFree(2.65,-.18)
 const root=new T.CatmullRomCurve3([
  L,new T.Vector3(-2.64,L.y+.64,.19),new T.Vector3(-2.44,2.7,.08),new T.Vector3(-1.72,3.9,-.12),
  new T.Vector3(-.59,4.48,.08),new T.Vector3(.53,4.46,.17),new T.Vector3(1.68,3.92,.12),
  new T.Vector3(2.23,3.08,-.09),new T.Vector3(2.41,1.71,-.21),R
 ])
 const mat=(color,r=.79,extra={})=>new T.MeshStandardMaterial({color,roughness:r,...extra})
 const stem=mat(0xffffff,.85,{vertexColors:true})
 const leaf=mat(0xffffff,.63,{vertexColors:true,side:T.DoubleSide})
 const bell=mat(0xffffff,.54,{vertexColors:true,side:T.DoubleSide})
 // This very thin petal carries some transmitted sunlight even where
 // oriented away from the key. Tissue color supplies the transmission.
 bell.onBeforeCompile=shader=>{
  shader.uniforms.petalSun=frame.sunFlux
  shader.fragmentShader='uniform float petalSun;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
   '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*(.042+.3*petalSun);')
 }
 // Break up the dark living wood at portrait distance.
 stem.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 vineSurface;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nvineSurface=position;')
  shader.fragmentShader='varying vec3 vineSurface;\n'+shader.fragmentShader.replace('#include <color_fragment>',
   '#include <color_fragment>\nfloat fiber=.5+.5*sin(41.*vineSurface.x+25.*vineSurface.z+3.*sin(vineSurface.y*4.8));\ndiffuseColor.rgb*=.92+.16*fiber;')
 }
 const thread=mat(0x66852e),heart=mat(0xd88919,.65,{emissive:0x432309,emissiveIntensity:.18})
 const pollen=mat(0xffc65f,.55,{emissive:0xb74e03,emissiveIntensity:.09})
 const pine=new T.Color(0x294d23),sprout=new T.Color(0x709d31),gold=new T.Color(0xffea8d),apricot=new T.Color(0xffb834)
 function makeMesh(partner,pos,colors,ind,m,shadow=true){
  const a=new T.BufferGeometry()
  a.setAttribute('position',new T.Float32BufferAttribute(pos,3));a.setAttribute('color',new T.Float32BufferAttribute(colors,3));a.setIndex(ind);a.computeVertexNormals()
  const o=new T.Mesh(a,m);o.castShadow=shadow;o.receiveShadow=true;partner.add(o);return o
 }
 function pipe(curve,radius,subject,wide=.4){
  const ring=mobile?9:13,len=mobile?46:73,F=curve.computeFrenetFrames(len,false),pos=[],col=[],ind=[]
  for(let i=0;i<=len;i++){
   const t=i/len,origin=curve.getPointAt(t),r=radius(t)
   for(let j=0;j<=ring;j++){
    const a=6.283*j/ring,warp=1+.05*Math.sin(t*36+a*4)+.06*Math.cos(a*6+t*7)
    B.copy(origin).addScaledVector(F.normals[i],r*warp*Math.cos(a)).addScaledVector(F.binormals[i],r*warp*Math.sin(a))
    C.copy(pine).lerp(sprout,clamp(wide+.14*Math.cos(a*3+t*23)+.09*Math.sin(t*59+a*6)))
    pos.push(B.x,B.y,B.z);col.push(C.r,C.g,C.b)
    if(i&&j){const k=i*(ring+1)+j;ind.push(k-ring-2,k-ring-1,k,k-ring-2,k,k-1)}
   }
  }
  return makeMesh(subject,pos,col,ind,stem)
 }
 pipe(root,t=>.105+.24*Math.pow(Math.abs(2*t-1),2.7)+.027*Math.sin(t*25),g,.44)
 const spiral=[]
 for(let i=0;i<=55;i++){
  const t=i/55,a=t*39+.68,o=root.getPointAt(t)
  o.x+=.16*Math.sin(a);o.y+=.17*Math.cos(a+t);o.z+=.24*Math.cos(a)*(1+.44*Math.abs(2*t-1))
  spiral.push(o)
 }
 pipe(new T.CatmullRomCurve3(spiral),t=>.058+.078*Math.abs(2*t-1),g,.68)
 const curls=[[-2.4,2.28,.19,-1],[-1.8,3.92,-.16,-1],[.08,4.39,.3,-1],[1.8,3.7,.0,1],[2.4,2.1,-.15,1]]
 const pos=[],col=[],ind=[]
 function addLeaf(origin,size,side=1,yaw=0,tilt=0){
  const offset=pos.length/3,lit=.44+rng()*.42
  const q=new T.Quaternion().setFromEuler(new T.Euler(tilt,yaw,-.22*side+rng()*.35,'YXZ'))
  const n=10
  for(let i=0;i<=n;i++){
   const t=i/n,end=t===0||t===1 ? .008 : Math.pow(Math.sin(Math.PI*t),.87)
   for(let j=0;j<=4;j++){
    const s=(j-2)/2
    const trim=1-.063*Math.abs(s)*Math.cos(t*31)
    B.set(size*t*side,size*.29*end*s*trim,size*(.19*Math.sin(t*2.6)*(1-s*s)+.12*t*t*t))
    B.applyQuaternion(q).add(origin);pos.push(B.x,B.y,B.z)
    C.copy(pine).lerp(sprout,clamp(lit+.15*(1-Math.abs(s))+.13*t))
    if(j===2)C.lerp(new T.Color(0x9eb34f),.24*Math.sin(Math.PI*t))
    else if(j===1||j===3)C.lerp(new T.Color(0x9eb34f),.11*(.5+.5*Math.cos(t*28+2.2*Math.abs(s)))*Math.sin(Math.PI*t))
    col.push(C.r,C.g,C.b)
    if(i&&j){const k=offset+i*5+j;ind.push(k-6,k,k-5,k-6,k-1,k)}
   }
  }
 }
 for(let i=1;i<41;i++){
  const t=i/42,p=root.getPointAt(t)
  const front=i%3!==0, sign=(i%2===0 ?-1:1)
  p.z+=(front?1:-1)*(.14+rng()*.11)
  addLeaf(p,.28+.43*rng(),sign,(rng()-.5)*1.42,(rng()-.5)*1.19)
 }
 for(let k=0;k<curls.length;k++){
  const [x,y,z,side]=curls[k],arc=[]
  for(let i=0;i<=23;i++){
   const t=i/23,a=t*5.95,r=.72*(1-.84*t)
   arc.push(new T.Vector3(x+side*(.13*t+.73+Math.cos(a+Math.PI)*r),y+.18*t+Math.sin(a+Math.PI)*r,z+.15*Math.sin(t*4)))
  }
  pipe(new T.CatmullRomCurve3(arc),t=>.072*(1-t)+.017,g,.63)
  for(let i=4;i<20;i+=5)addLeaf(arc[i],.23+rng()*.29,side,(rng()-.5)*1.25,(rng()-.5)*1.1)
 }
 makeMesh(g,pos,col,ind,leaf)
 const motions=[]
 const flowers=[[.11,.62,.23],[.25,.77,.12],[.37,.53,-.09],[.5,.93,.29],[.62,.58,.43],[.74,.95,.11],[.83,.58,-.28],[.9,.45,.4]]
 const seedGeo=new T.SphereGeometry(1,mobile?8:12,8)
 function ball(node,m,x,y,z,a,b,c){
  const o=new T.Mesh(seedGeo,m);o.position.set(x,y,z);o.scale.set(a,b,c);node.add(o);return o
 }
 for(let k=0;k<flowers.length;k++){
  const [t,size,z]=flowers[k],origin=root.getPointAt(t),bud=new T.Group();bud.position.copy(origin).add(new T.Vector3(.2*Math.sin(k*1.4),-.1,z+.21))
  bud.rotation.set(.48+(k%3)*.28,.18*Math.sin(k*2.3),.43*Math.sin(k*2.4));g.add(bud)
  motions.push([bud,bud.rotation.x,bud.rotation.z,k*1.2])
  ball(bud,thread,0,0,.01,size*.19,size*.18,size*.18)
  const pp=[],cc=[],ids=[],n=mobile?32:48,m=mobile?7:9
  for(let i=0;i<=m;i++){
   const u=i/m
   for(let j=0;j<=n;j++){
    const a=6.2831853*j/n,petal=Math.pow(.5+.5*Math.cos(a*5+.2),.78)
    const lip=Math.pow(u,3.25)*(.13+.23*petal)
    const r=size*(.082+.21*Math.sin(u*1.4)+lip)*(1+.026*Math.sin(a*15+u*7)*u)
    const d=(.1+.52*u+.16*petal*u-.12*Math.pow(u,5))*size
    pp.push(r*Math.cos(a),r*Math.sin(a),d)
    C.copy(apricot).lerp(gold,clamp(.07+u*.65+.16*petal+.105*Math.cos(a*13)*u))
    C.lerp(new T.Color(0xf78025),.27*Math.exp(-Math.pow((u-.41)/.21,2))*Math.pow(.5+.5*Math.cos(a*10),5))
    cc.push(C.r,C.g,C.b)
    if(i&&j){const q=i*(n+1)+j;ids.push(q-n-2,q,q-n-1,q-n-2,q-1,q)}
   }
  }
  makeMesh(bud,pp,cc,ids,bell)
  ball(bud,heart,0,0,size*.405,size*.17,size*.17,size*.092)
  for(let j=0;j<7;j++){
   const a=j*6.283/7,r=size*.14
   ball(bud,pollen,r*Math.cos(a),r*Math.sin(a),size*(.48+.03*Math.sin(j*7)),size*.036,size*.034,size*.07)
  }
 }
 return ({t,light:l=light})=>{
  pollen.emissiveIntensity=.09+.13*l.night
  for(const [o,x,z,p] of motions){o.rotation.x=x+.054*Math.sin(t*1.13+p)*l.wind;o.rotation.z=z+.041*Math.cos(t*1.32+p)}
 }
}
