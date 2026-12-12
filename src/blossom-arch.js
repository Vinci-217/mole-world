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
 // A matte underpainting for both sides of each petal. Keep the actual
 // coloured lights and their shadows, but compress the little bridge lamp
 // before applying it to pigment so it cannot turn the whole vine neon.
 const mat=(color,extra={})=>new T.MeshLambertMaterial({color,...extra})
 const stem=mat(0xffffff,{vertexColors:true})
 const leaf=mat(0xffffff,{vertexColors:true,side:T.DoubleSide})
 const bell=mat(0xffffff,{vertexColors:true,side:T.DoubleSide})
 function tempera(material,part){
  material.customProgramCacheKey=()=>'garden-'+part
  material.onBeforeCompile=shader=>{
   shader.uniforms.petalSun=frame.sunFlux
   shader.vertexShader='varying vec3 vineSurface;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nvineSurface=position;')
   shader.fragmentShader='varying vec3 vineSurface; uniform float petalSun;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 paint=diffuseColor.rgb;
    vec3 direct=reflectedLight.directDiffuse/max(paint,vec3(.012));
    float value=dot(direct,vec3(.23,.65,.12));
    float wash=.52*smoothstep(.14,.8,value)+.48*min(1.21,value);
    vec3 dye=mix(vec3(1.,.92,.81),clamp(direct/max(.1,value),.61,1.32),.56);
    vec3 bounce=reflectedLight.indirectDiffuse;
    ${part==='bark'?`
      float fiber=.5+.5*sin(41.*vineSurface.x+25.*vineSurface.z+3.*sin(vineSurface.y*4.8));
      paint*=.88+.24*fiber;
      outgoingLight=paint*(dye*wash+vec3(.056,.123,.163))+bounce;
    `:part==='leaf'?`
      outgoingLight=paint*(dye*wash+vec3(.053,.169,.235))+bounce+vec3(.002,.015,.025);
    `:`
      vec3 warmth=vec3(.38,.235,.147)+petalSun*vec3(.068,.083,.099);
      outgoingLight=paint*(warmth+dye*wash*.81)+bounce*.91;
    `}
    #include <opaque_fragment>`)
  }
 }
 tempera(stem,'bark');tempera(leaf,'leaf');tempera(bell,'bell')
 const thread=mat(0x48723c)
 const pine=new T.Color(0x215843),sprout=new T.Color(0x82a83b),gold=new T.Color(0xffedac),apricot=new T.Color(0xea6419)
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
    const trim=1-.054*Math.abs(s)*Math.cos(t*31)+.083*s*Math.sin(4*t+size*7)
    B.set(size*t*side,size*.31*end*(s*trim+.19*Math.sin(4*t+tilt)),size*(.158*Math.sin(t*2.6)*(1-s*s)+.13*t*t*t+.11*s*end))
    B.applyQuaternion(q).add(origin);pos.push(B.x,B.y,B.z)
    C.copy(pine).lerp(sprout,clamp(lit+.11*(1-Math.abs(s))+.22*t+.16*s-.12))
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
 // Small scale: twin shoots and clusters of five-petalled companions
 // on alternating banks. One batch for the entire floral lace, not a
 // separate draw call for every blossom or every patch of stamens.
 const xys=[],inks=[],faces=[]
 const petals=[0xfff0c7,0xf06379,0xffd15b,0xff954e,0xfff3da].map(c=>new T.Color(c))
 const pistil=new T.Color(0xc94419),anther=new T.Color(0xffc537)
 function star(origin,r,ink,reverse){
  const q=new T.Quaternion().setFromEuler(new T.Euler(.8*rng()-.33,(reverse?Math.PI:0)+.96*rng()-.48,rng()*6.28))
  const n=mobile?20:30,base=xys.length/3
  for(let j=0;j<=n;j++){
   const a=j/n*Math.PI*2,t=.5+.5*Math.sin(5*a+.31),dx=r*Math.cos(a),dy=r*Math.sin(a)
   for(let i=0;i<4;i++){
    const d=[.008,.24,.62,.79+.28*t][i]
    const h=[.23,.095,.20,.31+.19*t+.094*Math.sin(a*3)][i]
    B.set(dx*d,dy*d,r*h).applyQuaternion(q).add(origin)
    xys.push(B.x,B.y,B.z)
    C.copy(i===0?anther:i===1?pistil:ink)
    if(i===2)C.lerp(pistil,.16)
    if(i===3)C.lerp(petals[4],.21*t)
    inks.push(C.r,C.g,C.b)
    if(i&&j){
     const k=base+4*j+i
     faces.push(k-5,k-1,k,k-5,k,k-4)
    }
   }
  }
 }
 for(let i=0;i<38;i++){
  const t=(.33+i)/38
  const p=root.getPointAt(t),a=(.37+i*2.39996),r=.195+.078*Math.abs(2*t-1)
  const heading=root.getTangentAt(t)
  const offset=new T.Vector3(-heading.y,heading.x,0).normalize()
  for(const side of [-1,1]){
   const reverse=side<0
   const shoot=p.clone().addScaledVector(offset,.105*Math.sin(a))
   shoot.z+=side*r*.51
   addLeaf(shoot,.20+.28*rng(),side,.53*Math.sin(a),.81*Math.cos(a))
   if((i+(reverse?2:0))%5===0)continue
   const stem=shoot.clone().addScaledVector(offset,r*Math.cos(a))
   stem.z+=side*r*.58
   const size=.076+.089*rng()
   star(stem,size,petals[(i>>1)%5],reverse)
   if(i%3!==0){
    const bud=shoot.clone().addScaledVector(offset,-.76*r*Math.cos(a))
    bud.z+=side*r*.56
    star(bud,size*.67,petals[(i+2)%5],reverse)
   }
  }
 }
 makeMesh(g,pos,col,ind,leaf)
 makeMesh(g,xys,inks,faces,bell)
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
  const pp=[],cc=[],ids=[],n=mobile?45:70,m=mobile?8:11
  for(let i=0;i<=m;i++){
   const u=i/m
   for(let j=0;j<=n;j++){
    const a=6.2831853*j/n
    const vein=a*5+.62*u+.23*k+.139*Math.sin(3*a)
    const petal=Math.pow(.5+.5*Math.cos(vein),.58)
    const lip=Math.pow(u,3.1)*(.14+.206*petal+.035*Math.sin(3*a+2*k))
    const r=size*(.082+.21*Math.sin(u*1.4)+lip)*(1+.026*Math.sin(a*15+u*7)*u)
    const d=(.1+.52*u+.118*petal*u-.17*Math.pow(u,5)+.047*Math.sin(a*7+u*4+k)*u*u)*size
    pp.push(r*Math.cos(a),r*Math.sin(a),d)
    C.copy(apricot).lerp(gold,clamp(.05+.63*u*u+.21*petal+.11*Math.cos(vein*2)*u))
    C.lerp(pistil,.49*Math.exp(-Math.pow((u-.49)/.20,2))*Math.pow(.5+.5*Math.cos(vein*2),5))
    C.lerp(petals[4],.60*Math.pow(u,7)*petal)
    C.lerp(petals[1],.32*Math.pow(.5+.5*Math.cos(vein+3.14),3)*u)
    if(k===1||k===4)C.lerp(petals[1],.27*u)
    cc.push(C.r,C.g,C.b)
    if(i&&j){const q=i*(n+1)+j;ids.push(q-n-2,q,q-n-1,q-n-2,q-1,q)}
   }
  }
  // The flower's own mesh carries the amber disk and split anthers.
  // No shiny spheres, and no per-grain shadow or colour draw calls.
  function seed(x,y,a,width,height,head=false){
   const start=pp.length/3,sides=head?18:6
   const ca=Math.cos(a),sa=Math.sin(a)
   for(let j=0;j<=sides;j++){
    const t=j/sides*2*Math.PI
    for(let i=0;i<5;i++){
     const r=width*(head?[1.,.98,.82,.57,.01]:[.31,.36,.91,1.,.011])[i]
     const z=height*[.0,.48,.73,.92,1.][i]
     const dx=r*Math.cos(t)*(head?1:.73)+(head?0:.035*i*.25)
     const dy=r*Math.sin(t)
     pp.push(size*(x+dx*ca-dy*sa),size*(y+dx*sa+dy*ca),size*((head?.305:.388)+z))
     C.copy(head?pistil:apricot).lerp(anther,(head?.74:1)*i*.25)
     if(!head&&i>2)C.lerp(gold,.32+.17*Math.cos(t))
     cc.push(C.r,C.g,C.b)
     if(j&&i){
      const q=start+j*5+i
      ids.push(q-6,q-1,q,q-6,q,q-5)
     }
    }
   }
  }
  seed(0,0,0,.188,.131,true)
  for(let j=0;j<13;j++){
   const a=j*2.39996+.13*k,r=.031+.11*Math.sqrt(j/12)
   seed(r*Math.cos(a),r*Math.sin(a),a,.024+.008*Math.cos(j*4),.126+.033*Math.sin(j*7))
  }
  makeMesh(bud,pp,cc,ids,bell)
 }
 return ({t,light:l=light})=>{
  for(const [o,x,z,p] of motions){o.rotation.x=x+.054*Math.sin(t*1.13+p)*l.wind;o.rotation.z=z+.041*Math.cos(t*1.32+p)}
 }
}
