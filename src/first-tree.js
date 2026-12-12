// Bloom tree from bd64b3a, garden.js: trees(), curve(), puff() and the sixth
// tile of petalAtlas(). Keep the branch graph local: placement on a different
// bank must never re-roll the silhouette. No raster or network dependencies.
import {clamp, mix, random, smooth} from './layout.js'
import {air,outColor} from './common.js'

const {sin,cos,PI,sqrt,min,floor}=Math, tau=2*PI
const range=seed=>{
 const next=random(seed)
 return (a=0,b=1)=>a+(b-a)*next()
}

// Snapshots of the original LCG, starting at 72456. The old four cloud
// atlases and the five meadow tiles run before this one. Replaying every
// unrelated draw at startup would couple the tree to unrelated systems.
function petals(T){
 const r=range(3224223665)
 const el=document.createElement('canvas');el.width=el.height=512
 const g=el.getContext('2d');g.translate(256,256)
 for(let i=0;i<95;i++){
  const a=r(0,tau),d=190*sqrt(r()),s=r(18,51)
  g.save();g.translate(d*cos(a),d*sin(a));g.rotate(a+r(-1.8,1.8))
  const b=r(68,108)
  // Same paired quadratic outline. A thin crescent along the fold catches
  // light in close shots; the diffuse value stays in the red channel.
  const paint=g.createLinearGradient(0,-s*.5,0,s*.5)
  paint.addColorStop(0,'hsl(0 0% '+(b+6)+'%)')
  paint.addColorStop(.53,'hsl(0 0% '+b+'%)')
  paint.addColorStop(1,'hsl(0 0% '+(b-7)+'%)')
  g.fillStyle=paint
  g.beginPath();g.moveTo(-s,0);g.quadraticCurveTo(0,-s*.98,s,0);g.quadraticCurveTo(0,s*.91,-s,0);g.fill()
  g.restore()
 }
 const stamp=new T.CanvasTexture(el)
 stamp.premultiplyAlpha=true
 return stamp
}

function firstEdition(T){
 // initialSeed = 486702310; from there the old wilderness and the 46 outer
 // trees end at this checkpoint. Every spray still advances the same LCG.
 const r=range(3099308696),pick=a=>a[floor(r(0,a.length))]
 const bark=[],sprays=[],V=(x,y,z)=>new T.Vector3(x,y,z)
 const palette=[0xffae99,0xffc9b3,0xffbca9,0xffd9bc,0xf9a4aa].map(h=>new T.Color(h))
 const drift=new T.Color(0xffbbb1)
 function curve(points,w1,w2,steps=18,count=9,isRoot=false){
  const path=new T.CatmullRomCurve3(points)
  bark.push({path,w1,w2,steps,count,isRoot})
  return path
 }
 function spray(x,y,z,size,color,shade,nx,ny,nz,hang=0){
  sprays.push([x,y,z,size,color,shade,nx,ny,nz,hang,r(0,tau)])
 }
 function puff(x,y,z,w,h,d,c,density=1){
  const size=min(w,h,d)*.55
  for(let i=0;i<min(200,48*density*w*h*d/size**3*.23);i++){
   const a=r(0,tau),j=r(-1,1),m=sqrt(1-j*j),b=r(.56,1),u=cos(a)*m,f=sin(a)*m
   const shade=r(.88,1.06)*(.97+.27*j+.18*u)
   spray(x+u*w*b,y+j*h*b,z+f*d*b,size*r(.73,1.36),c,shade,u,j,f)
  }
 }
 // The original five-knot, double-curved trunk and all nine buttress roots.
 curve([V(-.48,-.4,0),V(0,1.5,0),V(-.34,3.8,.2),V(.06,5.7,.18),V(-.72,8,0)],.86,.19,36,22)
 for(let i=0;i<9;i++){
  const a=i*2.4
  curve([V(0,1,0),V(.74*cos(a),.24,.74*sin(a)),V(2*cos(a),-.19,2*sin(a))],.36,.024,18,11,true)
 }
 for(let i=0;i<16;i++){
  const a=i*2.4,j=r(2.1,5),x=.8*j*cos(a),z=.8*j*sin(a),y=9.1-j*.56+r(-.4,.75)
  const b=curve([V(-.24,r(2,4),.1),V(x*.33,y-.97,z*.44),V(x*.75,y-.68,z*.75),V(x,y+.42,z)],.33,.04,18,12)
  for(let l=0;l<4;l++){
   const t=l*.18+.44,p=b.getPoint(t),q=p.clone().add(V(r(-1.3,1.3),r(.32,1.58),r(-1.5,1.5)))
   curve([p,q],.105,.025,1,7)
   puff(q.x,q.y,q.z,r(.91,1.56),r(.64,1.24),1.46,pick(palette),.86)
   if(l===3)for(let m=0;m<9;m++){
    const w=r(-.7,.7),u=r(-.52,.52),L=r(.5,2.25)
    for(let t=0;t<L;t+=.17){
     spray(q.x+w+.16*sin(t*2),q.y-t,q.z+u,.2*(1-t/L)+.075,
      drift,r(.78,1.3),cos(a),-.3,sin(a),t/L)
    }
   }
  }
 }
 return {bark,sprays}
}

// Preserve the centreline and taper while adding a shallow, continuous
// flute to the bark. Only the roots adapt vertically to each bank.
function wood(env,sheet,bark,X,Z,scale,angle,lift){
 const {T,ground}=env,Y=ground(X,Z)
 const c=cos(angle),s=sin(angle),pos=new T.Vector3(),axis=new T.Vector3()
 const stain=new T.Color(0x784742)
 for(const {path,w1,w2,steps,count,isRoot} of bark){
  const g=new T.TubeGeometry(path,steps,1,count,false)
  const {position:p,normal:n}=g.attributes
  const start=sheet.start(),stride=count+1,L=path.getLength()
  for(let i=0;i<p.count;i++){
   const f=floor(i/stride)/steps,u=(i%stride)/count,a=tau*u
   const groove=sin(a*5+f*L*.78)+.67*cos(a*3-f*L*.9)
   const radius=mix(w1,w2,f)*(1+groove*.045)
   axis.fromBufferAttribute(n,i)
   pos.fromBufferAttribute(p,i).addScaledVector(axis,radius-1)
   const x=X+scale*(c*pos.x+s*pos.z),z=Z+scale*(c*pos.z-s*pos.x)
   let y=Y+scale*pos.y+lift*smooth(.21,1.91,pos.y)
   if(isRoot)y+=(ground(x,z)-Y)*smooth(0,.5,f)
   const value=(.9+.089*groove+.075*axis.y)*(.57+.48*smooth(-.1,1.5,pos.y))
   sheet.vert(x,y,z,c*axis.x+s*axis.z,axis.y,c*axis.z-s*axis.x,
    stain,value,u*clamp(w1*2.55,.24,1)+.012*sin(f*L*5),f*L*.47)
   if(i%stride<count&&f<1){
    const k=start+i
    sheet.quad(k,k+stride,k+1,k+stride+1)
   }
  }
  g.dispose()
 }
}

function sprayGeometry(T,sprays){
 const loc=[],surface=[],pigment=[]
 // Interleave by index so a distant LOD still samples every single bough
 // and hanging spray, rather than cutting off the last part of the crown.
 for(let j=0;j<32;j++)for(let i=j;i<sprays.length;i+=32){
  const [x,y,z,w,c,k,nx,ny,nz,fall,turn]=sprays[i]
  loc.push(x,y,z,w)
  surface.push(nx,ny,nz,fall)
  const value=.48+.52*k
  pigment.push(c.r*value,c.g*value,c.b*value,turn)
 }
 const attr=(values,n)=>new T.InstancedBufferAttribute(new Float32Array(values),n)
 const data={loc:attr(loc,4),surface:attr(surface,4),pigment:attr(pigment,4)}
 const quad=new T.PlaneGeometry(2,2)
 return ()=>{
  const g=new T.InstancedBufferGeometry()
  g.setIndex(quad.index)
  for(const [key,a] of Object.entries({...quad.attributes,...data}))g.setAttribute(key,a)
  g.instanceCount=sprays.length
  g.boundingSphere=new T.Sphere(new T.Vector3(0,7.72,0),7.7)
  return g
 }
}

// The view and sun use the same alpha cutout: shadows break into petal
// dapples near the path instead of a single black canopy silhouette.
function blossomPaint(env){
 const {T,frame}=env,stamp=petals(T),clock=env.reduced?{value:0}:frame.airTime
 const bend=`
  attribute vec4 loc,surface,pigment;
  uniform float springTime;
  vec3 billow(){
   vec3 p=loc.xyz;
   float a=pigment.w;
   // Leave a little air between peripheral blooms. Hanging tassels
   // retain their full original length and never break into loose beads.
   float width=mix(.79+.085*sin(a*3.),1.,step(.0,-loc.w+.275));
   vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*loc.w*width;
   float wind=sin(1.8*springTime+p.x*.83+p.z*.64)+.38*sin(3.2*springTime+p.z*2.);
   p.x+=wind*(min(.036,loc.w*.12)+.064*surface.w);
   p.z+=.025*surface.w*sin(springTime*1.41+p.x);
   vec3 offset=vec3(q,0.)*mat3(viewMatrix);
   return p+(offset*mat3(modelMatrix))/length(modelMatrix[0].xyz);
  }
 `
 const mat=new T.ShaderMaterial({
  uniforms:{...frame,brush:{value:stamp},springTime:clock},
  vertexShader:bend+air+`
   varying vec2 tile;
   varying vec3 wash;
   void main(){
    vec3 p=(modelMatrix*vec4(billow(),1.)).xyz;
    vec3 pad=normalize(vec3(loc.x,(loc.y-7.53)*1.86,loc.z));
    vec3 n=normalize(mat3(modelMatrix)*(.57*surface.xyz+.43*pad));
    float crest=dot(n,normalize(vec3(.84,.09,.54)));
    float plane=smoothstep(-.45,.53,dot(n,sunDir)+.29*crest+surface.w*.18);
    float interior=smoothstep(.1,.96,dot(n,normalize(mat3(modelMatrix)*pad)));
    vec3 sky=mix(vec3(.54,.46,.75),vec3(.145,.225,.42),moonFlux);
    vec3 key=mix(vec3(1.),sunColor,.56)*sunFlux;
    vec3 color=pigment.rgb*(sky*.41+key*(.121+1.09*plane));
    color*=.83+.17*interior;
    color+=vec3(.028,.026,.059)*(.29+.71*sunFlux);
    color+=vec3(.105,.061,.018)*smoothstep(.45,.88,crest)*sunFlux;
    wash=horizon(color,p);
    tile=uv;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }
  `,
  fragmentShader:`
   uniform sampler2D brush;
   varying vec2 tile;
   varying vec3 wash;
   void main(){
    vec4 p=texture2D(brush,tile);
    if(p.a<.41)discard;
    float fold=min(1.,p.r/p.a);
    gl_FragColor=vec4(wash*(.26+.74*fold*fold),1.);
    ${outColor}
   }
  `
 })
 mat.map=stamp;mat.alphaTest=.41
 const depth=new T.MeshDepthMaterial({map:stamp,alphaTest:.41,depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 depth.onBeforeCompile=s=>{
  s.uniforms.springTime=clock
  s.vertexShader=bend+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=billow();')
 }
 depth.customProgramCacheKey=()=>'first-tree-shadow'
 return {mat,depth}
}

// The fourth curve in the first garden's details() carries the lamps, not
// trees(). Recenter on the old root (-8.05, H, 4.15), then turn just this
// low bough towards the walking lane. Its two fittings share one draw.
function chimes(env,sheet,X,Z,scale,lift){
 const {T,scene,frame}=env,V=(...a)=>new T.Vector3(...a),Y=env.ground(X,Z)
 const direction=.94,up=V(0,1,0)
 const joints=[[-8,3.51,4.19],[-6.9,4.46,4.34],[-5.78,4.64,4.1],[-4.46,5.5,4.27]]
 const path=new T.CatmullRomCurve3(joints.map(([x,y,z])=>V(x+8.05,y+.97316670484,z-4.15)))
 wood(env,sheet,[{path,w1:.19,w2:.064,steps:21,count:12}],X,Z,scale,direction,lift)
 const p=[],n=[],ink=[],mask=[],idx=[],glow=[],quad=[],faces=[]
 const bronze=new T.Color(0x4b3330),gilt=new T.Color(0xd8944b),iron=new T.Color(0x30252e)
 const wax=new T.Color(0xffdc91)
 for(const [t,drop,size] of [[.41,1.51,.93],[.73,.97,.69]]){
  const root=path.getPoint(t).applyAxisAngle(up,direction).multiplyScalar(scale).add(V(X,Y+lift,Z))
  const center=root.clone().add(V(0,-drop*scale,0)),s=scale*size
  function fit(g,paint,glass=0){
   const offset=p.length/3,a=g.attributes.position,b=g.attributes.normal
   for(let i=0;i<a.count;i++){
    const y=a.getY(i)
    p.push(center.x+a.getX(i)*s,center.y+y*s,center.z+a.getZ(i)*s)
    n.push(b.getX(i),b.getY(i),b.getZ(i))
    ink.push(paint.r,paint.g,paint.b)
    mask.push(glass,y)
   }
   for(const k of g.index.array)idx.push(offset+k)
   g.dispose()
  }
  const turn=.61
  function shade(h1,h2,r1,r2,c,panes=6,glass=0){
   fit(new T.CylinderGeometry(r2,r1,h2-h1,panes,1,glass===1,turn).translate(0,(h1+h2)*.5,0),c,glass)
  }
  shade(.427,drop/size,.011,.012,bronze)
  fit(new T.TorusGeometry(.057,.012,5,15).rotateY(.83).translate(0,.417,0),gilt)
  shade(.317,.383,.051,.036,gilt,10)
  shade(.264,.333,.201,.044,bronze)
  shade(.237,.267,.216,.216,gilt)
  shade(.191,.239,.183,.218,iron)
  shade(-.211,.196,.133,.176,wax,6,1)
  for(let i=0;i<6;i++){
   const a=turn+i*tau/6
   const d=V(.045*sin(a),.423,.045*cos(a))
   fit(new T.CylinderGeometry(.016,.015,d.length(),6).applyQuaternion(
    new T.Quaternion().setFromUnitVectors(up,d.normalize())).translate(.158*sin(a),-.008,.158*cos(a)),bronze)
  }
  shade(-.241,-.201,.151,.151,bronze)
  shade(-.256,-.242,.154,.154,gilt)
  shade(-.322,-.256,.059,.152,iron)
  shade(-.352,-.319,.069,.059,gilt,10)
  fit(new T.SphereGeometry(.048,9,5).translate(0,-.373,0),bronze)
  const j=glow.length/3
  for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
   glow.push(center.x,center.y,center.z);quad.push(u,v,s)
  }
  faces.push(j,j+1,j+2,j+1,j+3,j+2)
 }
 const geo=new T.BufferGeometry(),aura=new T.BufferGeometry()
 const attr=(g,key,v,k)=>g.setAttribute(key,new T.Float32BufferAttribute(v,k))
 attr(geo,'position',p,3);attr(geo,'normal',n,3);attr(geo,'pigment',ink,3);attr(geo,'glass',mask,2);geo.setIndex(idx)
 attr(aura,'position',glow,3);attr(aura,'offset',quad,3);aura.setIndex(faces)
 aura.computeBoundingSphere();aura.boundingSphere.radius+=1
 const light=new T.Mesh(geo,new T.ShaderMaterial({
  uniforms:{...frame},side:T.DoubleSide,
  vertexShader:`
   attribute vec2 glass;
   attribute vec3 pigment;
   varying vec3 N,P,hue;
   varying vec2 pane;
   void main(){
    pane=glass;N=normal;P=position;hue=pigment;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }
  `,
  fragmentShader:air+`
   varying vec3 N,P,hue;
   varying vec2 pane;
   void main(){
    vec3 v=normalize(cameraPosition-P),n=normalize(N);
    float sun=smoothstep(-.18,.79,dot(n,sunDir));
    float lit=smoothstep(.025,.73,moonFlux+.42*amber);
    vec3 c=hue*(vec3(.31,.299,.37)+sunColor*sunFlux*sun);
    if(pane.x>.5){
     float edge=pow(1.-sat(abs(dot(v,n))),2.);
     float neck=1.-smoothstep(.01,.207,abs(pane.y));
     c=mix(vec3(.91,.546,.19),vec3(2.5,1.24,.269),lit);
     c*=.84+.22*neck+.041*sin(pane.y*94.);
     c+=vec3(.21,.22,.23)*edge;
    }
    gl_FragColor=vec4(horizon(c,P),1.);
    ${outColor}
   }
  `
 }))
 light.name='旧花海 · 铜铃纱灯'
 light.castShadow=true
 scene.add(light)
 const pool=new T.Mesh(aura,new T.ShaderMaterial({
  uniforms:{...frame},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   attribute vec3 offset;
   varying vec2 q;
   void main(){
    q=offset.xy;
    vec4 p=viewMatrix*vec4(position,1.);
    p.xyz+=vec3(q*.99,.231)*offset.z;
    gl_Position=projectionMatrix*p;
   }
  `,
  fragmentShader:`
   varying vec2 q;
   uniform float moonFlux,amber;
   void main(){
    float r=length(q);
    float glow=(1.-smoothstep(.05,.98,r))*exp(-2.9*r);
    float lit=smoothstep(.025,.73,moonFlux+.42*amber);
    gl_FragColor=vec4(1.,.57,.118,glow*(.021+.62*lit));
   }
  `
 }))
 pool.name='旧花海 · 灯晕'
 scene.add(pool)
}

export function firstTree(env,under){
 const {T,scene,mobile}=env
 const {bark,sprays}=firstEdition(T)
 const geometry=sprayGeometry(T,sprays),{mat,depth}=blossomPaint(env)
 const trees=[]
 function plant(sheet,X,Z,scale,angle,name,lift=0,lanterns=false){
  const y=env.ground(X,Z)
  env.block(X,Z,1.08*scale)
  under(X-.23,Z+.25,scale*5.6,.69)
  env.shade(X-.12,Z+.16,scale*2.52,.35)
  wood(env,sheet,bark,X,Z,scale,angle,lift)
  if(lanterns)chimes(env,sheet,X,Z,scale,lift)
  const m=new T.Mesh(geometry(),mat)
  m.name=name
  m.position.set(X,y+lift,Z);m.rotation.y=angle;m.scale.setScalar(scale)
  m.updateMatrix();m.matrixAutoUpdate=false
  m.castShadow=true;m.customDepthMaterial=depth
  scene.add(m);trees.push(m)
 }
 function advance({camera}){
  for(const tree of trees){
   const distance=tree.position.distanceTo(camera.position)
   const near=mobile?.72:1
   const lod=mix(near,.235,smooth(12,36,distance))
   tree.geometry.instanceCount=Math.ceil(sprays.length*lod)
  }
 }
 return {plant,advance}
}
