import {mix,random,noise,hill,smooth,clamp,manorSpur} from './layout.js'
import {gardenPaint,paperShadow} from './terrain.js'
import {outColor} from './common.js'
import {parterre} from './parterre.js'

const {sin,cos,sqrt,hypot,floor,PI,abs,max,min}=Math,tau=2*PI
const col=(h,k=1)=>typeof h==='number'?[(h>>16)*k/255,(h>>8&255)*k/255,(h&255)*k/255]:h.map(c=>c*k)
const tint=(a,b,t)=>col(a).map((c,i)=>mix(c,col(b)[i],t))

// First garden (bd64b3a), petalAtlas(). The exact LCG state after the
// four cloud plates and their twenty sky placements. This keeps all five
// petal engravings reproducible, independently of the valley's weather.
// Tile six is only used by the tree and is drawn on its own smaller plate.
function petalAtlas(T){
 const rng=random(3228010525),r=(a=0,b=1)=>mix(a,b,rng()),pick=a=>a[floor(r(0,a.length))]
 const sheet=document.createElement('canvas')
 sheet.width=1536;sheet.height=1024
 const g=sheet.getContext('2d')
 for(let k=0;k<5;k++){
  g.save();g.translate(256+512*(k%3),256+512*floor(k/3))
 let count=[8,13,5,6,9][k]
 for(let layer=0;layer<=(k==0||k==4?1:0);layer++){
 if(layer)g.scale(.72,.72)
 for(let j=0;j<count;j++){
 g.rotate(tau/count+r(-.035,.035))
 let w=[76,40,119,97,77][k],s=r(210,243)
 let gr=g.createLinearGradient(0,0,0,-s)
 gr.addColorStop(0,'#9f4441');gr.addColorStop(.27,'#dbada9');gr.addColorStop(.6,'#fff5ec');gr.addColorStop(1,'white')
 g.fillStyle=gr;g.beginPath();g.moveTo(0,0)
 g.bezierCurveTo(-w*.4,-30,-w*1.6,-s,0,-s+10);g.bezierCurveTo(w*1.4,-s-13,w*.54,-49,0,0)
 g.shadowBlur=8;g.shadowColor='#90424c66';g.fill();g.shadowBlur=0
 for(let i=0;i<11;i++){g.strokeStyle='rgba(153,76,80,.116)';g.lineWidth=r(1,4);g.beginPath();g.moveTo(0,-20);g.quadraticCurveTo(r(-w,w)*.4,-105,r(-w,w)*.48,-s*r(.65,.92));g.stroke()}
 }}
 let rad=[45,62,43,33,53][k]
 for(let i=0;i<130;i++){let a=r(0,tau),d=sqrt(r())*rad;g.fillStyle=pick(['#ffb100','#fff197','#ffdb24','#fa8b00']);g.beginPath();g.arc(cos(a)*d,sin(a)*d,r(3,11),0,tau);g.fill()}
  g.restore()
 }
 const atlas=new T.CanvasTexture(sheet)
 atlas.premultiplyAlpha=true;atlas.anisotropy=2
 return atlas
}

// Reuse the original path and landscape masks with a separate clearance
// for flowers: no stems through steps, the gardener or the first tree.
function exclude(x,z) {
 if(abs(x+9)<2.13&&abs(z)<10.12||hypot(x+1.9,z-19)<1.12)return true
 if(hypot(x+6.95,z-29.75)<1.23||hypot(x+17.25,z+9.55)<1.04)return true
 if(x>-16.8||z>-40)return false
 const u=x+21,v=z+44,f=clamp((3*u+2*v)/13)
 return u*u+v*v<2.57**2 || (u-3*f)**2+(v-2*f)**2<.92**2
}

const vertexHeader=`
 #include <common>
 #include <fog_pars_vertex>
 #include <shadowmap_pars_vertex>
 attribute vec4 loc,paint,extra;
 uniform float clock,wind;
 uniform sampler2D shadowPaper;
 varying vec3 W,c;
 varying float cover;
 float breeze(vec3 p){
  return wind*(sin(1.8*clock+p.x*.83+p.z*.64)+.38*sin(3.2*clock+p.z*2.));
 }
`
const project=`
 W=p;
 vec4 worldPosition=vec4(p,1.);
 vec4 mvPosition=viewMatrix*worldPosition;
 vec3 transformedNormal=mat3(viewMatrix)*vec3(0.,1.,0.);
 gl_Position=projectionMatrix*mvPosition;
 #include <shadowmap_vertex>
 #include <fog_vertex>
`
const fragmentHeader=`
 #include <common>
 #include <packing>
 #include <fog_pars_fragment>
 #include <shadowmap_pars_fragment>
 ${gardenPaint}
 varying vec3 W,c;
 varying float cover;
`
const finish=`
 gl_FragColor=vec4(col,1.);
 ${outColor}
 #include <fog_fragment>
`

function makeMaterial(env,shared,vertexShader,fragmentShader,defines={}){
 const {T}=env
 return new T.ShaderMaterial({
  defines,lights:true,fog:true,side:T.DoubleSide,
  uniforms:{...T.UniformsUtils.merge([T.UniformsLib.lights,T.UniformsLib.fog]),...env.frame,...shared},
  vertexShader,fragmentShader
 })
}
function instances(T,geom,raw,dynamic=false){
 const buffer=new T.InstancedInterleavedBuffer(raw,12)
 if(dynamic)buffer.setUsage(T.DynamicDrawUsage)
 for(const [name,k] of [['loc',0],['paint',4],['extra',8]])
  geom.setAttribute(name,new T.InterleavedBufferAttribute(buffer,4,k))
 geom.instanceCount=raw.length/12
 return buffer
}

// gardens().blade used two randomly oriented feet, a single tapered tip
// and .46/.59/1 paint stops, not the previous valley's repeating sprite
// fans. Keep these endpoints; add a bowed shoulder for blades at eye level.
function meadowCells(env,shared){
 const {T,scene,camera,land,edge,trail,obstacles,mobile}=env
 const limit=mobile?12.8:17.2,cell=8
 const mat=makeMaterial(env,shared,vertexHeader+`
   uniform float edgeRange;
   void main(){
    float h=position.y;
    vec3 base=loc.xyz;
    float dist=length(cameraPosition-base);
    float fade=1.-smoothstep(edgeRange*.59,edgeRange,dist);
    vec3 p=base;
    vec2 offset=extra.zw;
    p.xz+=extra.xy*position.x+offset*h*(.53+.47*h)*fade;
    p.y+=loc.w*h*fade;
    vec2 stepAside=base.xz-cameraPosition.xz;
    p.xz+=stepAside*(1.-smoothstep(.016,.56,dot(stepAside,stepAside)))*h*h*.28;
    p.x+=breeze(base)*paint.a*h*h*fade;
    c=paint.rgb*position.z;
    cover=texture2D(shadowPaper,base.xz/128.+.5).r;
    ${project}
   }`,fragmentHeader+`
   void main(){
    vec3 col=garden(c,W,cover*(.48+.52*sunOcclusion()));
    ${finish}
   }`)
 mat.uniforms.edgeRange={value:limit}
 const tiles=new Map()
 function grow(i,j){
  const rand=random((72456^Math.imul(i+71,390011)^Math.imul(j+33,99811))>>>0)
  const r=(a=0,b=1)=>mix(a,b,rand())
  const x0=i*cell,z0=j*cell
  const nearby=obstacles.filter(q=>abs(q.x-x0-4)<4+q.r&&abs(q.z-z0-4)<4+q.r)
  const culms=[]
  let lo=Infinity,hi=-Infinity
  function blade(x,y,z,dx,h,dz,w,c,bend=0){
   const a=r(0,tau),u=w*cos(a),f=w*sin(a)
   // Encode the exact triangle (x-u,y,z-f), (x+u,y,z+f),
   // (x+dx,y+h,z+dz) once. The GPU curves the middle two stations.
   culms.push(x,y,z,h,...c,bend,u,f,dx,dz)
   lo=min(lo,y);hi=max(hi,y+h)
  }
  // Original planting density: 73,000 points over the 42 x 40 m field.
  // Generate only local 8 m cells, so the larger world needn't draw it all.
  const attempts=Math.round(73000*cell*cell/(42*40)*(mobile?.70:1))
  const a=col(0x4baf43),b=col(0xc8e752)
  for(let n=0;n<attempts;n++){
   const x=r(x0,x0+cell),z=r(z0,z0+cell),bank=edge(x,z)
   if(bank<.09||exclude(x,z))continue
   const d=min(trail(x,z)*.78,manorSpur(x,z)*1.3)
   if(d<r(.65,1.18)||nearby.some(q=>(x-q.x)**2+(z-q.z)**2<q.r*q.r))continue
   const y=land(x,z)-.032,s=r(.07,.33)*(.63+.41*smooth(.78,1.46,d))
   const k=r(.1,.83)+.2*sin(x*1.3+z)
   const v=.85+.17*noise(x*.36-12,z*.66)
   const c=[mix(a[0],b[0],k)*v,mix(a[1],b[1],k)*v,mix(a[2],b[2],k)*v+.076]
   blade(x,y,z,r(-.16,.16),s,r(-.13,.13),r(.011,.046),c,s*.2)
   // Clumps of broad, bent sedge grow along rock seams. They are rooted
   // individually on the water line, rather than painted on a crossing card.
   if(bank<1.91&&r()<.093&&noise(x*.59,z*.36)>.38){
    for(let q=0;q<7;q++){
     const a=q*2.3999+sin(x+z),length=r(.12,.41)
     const h=r(.36,.91)*(1.-.3*bank)
     blade(x+r(-.07,.07),y-.06,z+r(-.07,.07),cos(a)*length,h,sin(a)*length,r(.023,.065),
       tint(0x389570,0xadd76c,r()),.092*h)
    }
   }
  }
  const k=i*100+j
  if(!culms.length){tiles.set(k,null);return null}
  const geom=new T.InstancedBufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(
   [-1,0,.46, 1,0,.59, -.69,.54,.779, .61,.54,.842, 0,1,1],3))
  geom.setIndex([0,1,2,2,1,3,2,3,4])
  instances(T,geom,new Float32Array(culms))
  geom.boundingSphere=new T.Sphere(new T.Vector3(x0+4,(hi+lo)/2,z0+4),hypot(4.6,4.6,(hi-lo)/2)+.19)
  const mesh=new T.Mesh(geom,mat)
  mesh.name='首版草甸 · 随风草叶';mesh.receiveShadow=true;mesh.renderOrder=2;mesh.matrixAutoUpdate=false
  scene.add(mesh);tiles.set(k,mesh)
  return mesh
 }
 let px=Infinity,pz=Infinity
 return ()=>{
  const {x,z}=camera.position
  if((x-px)**2+(z-pz)**2<.95)return
  px=x;pz=z
  const f=limit+1.25
  const alive=new Set()
  for(let i=floor((x-f)/cell);i<=floor((x+f)/cell);i++){
   for(let j=floor((z-f)/cell);j<=floor((z+f)/cell);j++){
    const dx=max(0,abs(i*cell+4-x)-4),dz=max(0,abs(j*cell+4-z)-4)
    if(dx*dx+dz*dz>f*f)continue
    const id=i*100+j
    alive.add(id)
    if(!tiles.has(id))grow(i,j)
   }
  }
  for(const [key,obj] of tiles){
   if(alive.has(key))continue
   if(obj){scene.remove(obj);obj.geometry.dispose()}
   tiles.delete(key)
  }
 }
}

// The eight-sided cup, tilt, rotation and .34 rim from cardGroup(). Near
// the lens an extra ring curls the edge. Petals, stem and lance leaves
// share the same point of attachment, even when a breeze bends the stem.
function cup(T,level){
 const pos=[],tag=[],idx=[]
 function v(x,y,z,organ,light,side=0){
  tag.push(organ,light,side)
  return pos.push(x,y,z)/3-1
 }
 if(!level){
  v(-1,-1,.34,2,1);v(1,-1,.34,2,1);v(1,1,.34,2,1);v(-1,1,.34,2,1)
  idx.push(0,1,2,0,2,3)
 }else{
  const fine=level===2,n=fine?16:8
  const center=v(0,0,0,2,.966)
  const rim=(r,lift,lum)=>{
   for(let i=0;i<n;i++){
    const a=i*tau/n
    v(cos(a)*r,sin(a)*r,lift,2,lum)
   }
  }
  if(fine)rim(.52,.075,.97)
  rim(1.096,.34,1.042)
  for(let i=0;i<n;i++){
   const m=i+1,k=(i+1)%n+1
   idx.push(center,m,k)
   if(fine)idx.push(m,m+n,k,k,m+n,k+n)
  }
  // The narrow stalk has a tiny cross-section in the close model.
  if(fine){
   const count=4
   for(let j=0;j<=3;j++)for(let i=0;i<count;i++){
    const a=tau*i/count,w=.013-.006*j/3
    const p=v(w*cos(a),j/3,w*sin(a),0,.67+.13*sin(a)+.22*j/3)
    if(!j)continue
    const q=i===count-1?p-i:p+1
    idx.push(p-count,q-count,p,q-count,q,p)
   }
  }else{
   const a=v(-.021,0,0,0,.54)
   v(.021,0,0,0,.63);v(0,1,0,0,1)
   idx.push(a,a+1,a+2)
  }
  // The three leaves retain the original 2.3 radian phyllotaxis.
  for(let l=0;l<3;l++){
   const b=2.3*l,dx=cos(b),dz=sin(b),u=.131+.153*l
   const base=v(0,u,0,1,.58)
   const a=v(.091*dx-.068*dz,u+.201,.091*dz+.068*dx,1,.88,-1)
   const b1=v(.093*dx+.052*dz,u+.164,.093*dz-.052*dx,1,.91,1)
   const tip=v(.22*dx,u+.284+.082*sin(3.8*l),.22*dz,1,1.07)
   if(fine){
    const rib=v(.111*dx,u+.233,.111*dz,1,.996)
    idx.push(base,a,rib,base,rib,b1,rib,a,tip,rib,tip,b1)
   }else idx.push(base,a,b1,b1,a,tip)
  }
 }
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('organ',new T.Float32BufferAttribute(tag,3))
 g.setIndex(idx)
 return g
}
const flowerVertex=vertexHeader+`
 attribute vec3 organ;
 varying vec4 U;
 void main(){
  vec3 base=loc.xyz;
  float radius=extra.y,t=extra.x;
  float swing=breeze(base);
  float distanceToEye=length(base-cameraPosition);
  // Old farFlowers sat lower in the sward (h*.67). Blend instead of
  // snapping to it, so the stem and cup remain joined on the walk.
  float bill=smoothstep(13.,22.,distanceToEye);
  float height=loc.w*(1.-.33*bill);
  mat2 rot=mat2(cos(t),sin(t),-sin(t),cos(t));
  vec2 drift=vec2(.19*cos(t),.19*sin(t))*min(1.,loc.w*2.1);
  vec2 off=base.xz-cameraPosition.xz;
  vec2 lean=vec2(swing*radius*.25,0.)+off*(1.-smoothstep(.05,.69,dot(off,off)))*.25;
  vec3 p=base;
  float kind=paint.a;
  U=vec4(0.,0.,-1.,organ.z);
  if(organ.x>1.5){
   U=vec4(position.xy,kind,0.);
   vec2 q=rot*position.xy*radius;
   vec3 axis=normalize(vec3(extra.z,1.,extra.w+swing*.095));
   vec3 X=normalize(cross(axis,vec3(0.,0.,1.)));
   vec3 face=X*q.x+cross(axis,X)*q.y+axis*radius*position.z;
   vec3 screenCup=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x)*q.x
            +vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y)*q.y;
   p.xz+=drift+lean;
   p.y+=height;
   p+=mix(face,screenCup*(1.-.053*bill),bill);
   c=paint.rgb*organ.y;
  }else{
   float h=position.y;
   p.xz+=drift*h+lean*h*h+rot*position.xz*clamp(loc.w*2.,.64,1.19);
   p.y+=height*h;
   c=mix(vec3(.309,.551,.241),vec3(.674,.839,.275),organ.x*.68+.14*cos(t))*organ.y;
  }
  cover=texture2D(shadowPaper,base.xz/128.+.5).r;
  ${project}
 }`
const flowerFragment=fragmentHeader+`
 varying vec4 U;
 uniform sampler2D petals;
 void main(){
  vec3 dye=c;
  float flower=step(-.5,U.z);
  float stamen=0.;
  if(flower>.5){
   // Perspective interpolation can turn 3 into 2.99999. Round before
   // the atlas row lookup; otherwise blue petals acquire missing pixels.
   float cell=floor(U.z+.5);
   vec2 st=(vec2(mod(cell,3.),1.-floor(cell/3.))+U.xy*.5+.5)/vec2(3.,2.);
   vec4 p=texture2D(petals,st);
   if(p.a<.41||max(abs(U.x),abs(U.y))>1.)discard;
   p.rgb=min(vec3(1.),p.rgb/max(.01,p.a));
   stamen=step(p.b,.63)*step(.65,p.r)*(1.-smoothstep(.16,.33,length(U.xy)));
   dye=mix(c*p.rgb,p.rgb,.98*stamen);
  }
  // Let the far bank read as a single stroke, not a scatter of white
  // billboards. No distance wash at walking or hero-camera distances.
  float vista=smoothstep(15.,47.,length(W-cameraPosition));
  dye=mix(dye,vec3(.37,.64,.385),.285*vista*flower);
  float oc=cover*(.48+.52*sunOcclusion());
  oc=mix(oc,.22+.78*oc,flower);
  vec3 col=garden(dye,W,oc);
  col+=moonFlux*(stamen*vec3(.21,.092,.021)+flower*vec3(.022,.043,.087)*dye);
  gl_FragColor=vec4(col,1.);
  ${outColor}
  #include <fog_fragment>
 }`

// gardens() grouped its twelve colours in families of thirteen, with one
// chance in five of a neighbouring hue. Keep this scatter in the valley,
// interrupted by quieter stretches and a few composed foreground banks.
function gardens(env){
 const {land,trail,edge,mobile,obstacles}=env
 const rng=random(486702310),r=(a=0,b=1)=>mix(a,b,rng()),pick=a=>a[floor(r(0,a.length))]
 const rose=0xff94a6,cream=0xfff4cf,gold=0xffd05d,white=0xfffffe
 const blue=0x96c5ff,coral=0xff836d,lilac=0xc4aaff
 const species=[[rose,0],[cream,1],[gold,4],[white,1],[lilac,2],[0xffb5c7,2],
  [blue,3],[coral,0],[0xffc86d,3],[0xffe2e4,0],[0x9882e3,3],[0xf88c89,2]]
 const colors=[0,1,2,3,4,5,6,7,8,9,10,11]
 const cool=[3,4,6,6,10,3],light=[1,2,3,3,6,9],warm=[0,1,2,7,7,8,9,11]
 const flowers=[]
 function deposit(x,z,s,base,front=false){
  if(exclude(x,z)||edge(x,z)<.44)return
  const d=min(.78*trail(x,z),1.29*manorSpur(x,z))
  if(d<r(.79,1.36)||obstacles.some(q=>(x-q.x)**2+(z-q.z)**2<(q.r+.08)**2))return
  const [color,k]=species[base]
  const y=land(x,z),h=r(.25,.68)*s*(front?1.18:1),a=r(0,tau)
  const w=r(.072,.157)*s*(front?1.22:1)
  // In the reversed uphill view, turn cups to the sun not the camera.
  // Keep a clear patch at the feet of the gardener.
  const groom=.45+.55*smooth(1.12,2.5,hypot(x+1.9,z-19))
  const c=col(color,r(.915,1.106))
  flowers.push(x,y-.014,z,h*groom,...c,k,a,w*groom,r(-.84,.96),r(-.37,1.26))
 }
 function speciesAt(x,z){
  const bank=edge(x,z)
  const arc=z+sin(x*.29)*2.2+.35*x
  const k=.64*noise(.106*x+7,.255*arc+20)+.36*noise(x*.172-8,z*.142+5)
  return bank<2.7||k<.425?cool:k>.60?warm:light
 }
 const total=mobile?3000:4560
 for(let i=0;i<total;i++){
  let X,Z
  if(i<.34*total){
   const point=env.at(r()*env.length),d=r(1.37,8.5)*(r()<.5?1:-1)
   X=point.x-point.dz*d;Z=point.z+point.dx*d
  }else{
   X=r(-46,46);Z=r(-56,48)
  }
  if((X/48)**2+((Z+5)/58)**2>1||edge(X,Z)<-.75)continue
  const contour=Z+sin(X*.24)*2.25+1.82*sin(.15*X+.32*Z)
  const streak=noise((X+.36*Z)*.134+99,contour*.34+17)
  const g=.61*streak+.39*noise(X*.16,Z*.091-36)
  if(r()>.206+.792*smooth(.22,.66,g))continue
  const region=speciesAt(X,Z),base=pick(region),s=r(.62,1.28)*(.85+.24*g)
  for(let j=0;j<13;j++){
   const x=X+r(-1,1)*r(),z=Z+r(-1,1)*r()
   deposit(x,z,s,r()<.8?base:pick(r()<.64?region:colors))
  }
 }
 const banks=[
  // The cream / blue ribbon below the old tree faces the amber / apricot
  // islands climbing the opposite side of the spur.
  [-13.13,-12.49,1.12,1.06,7,21],[-14.08,-12.63,.84,1.13,3,15],[-13.62,-13.91,1.03,1.01,4,17],
  [-15.92,-13.96,.80,1.11,7,15],[-15.28,-9.37,.86,.99,2,15],[-17.02,-10.04,.89,.87,3,14],
  [-16.47,-14.36,.82,.95,4,12],[-16.27,-15.61,1.16,.99,3,23],[-17.04,-16.13,.91,1.01,7,17],
  [-16.48,-17.17,1.36,.92,2,14],[-18.09,-16.95,.91,.92,4,18],[-17.29,-18.27,.91,.94,3,18],
  [-12.14,-12.04,.89,1.08,6,21],[-11.94,-13.29,.91,1.12,1,17],[-13.38,-9.02,.83,1.23,6,19],
  [-14.29,-9.53,.85,1.19,3,16],[-11.02,-12.98,.93,1.23,2,17],
  [-2.18,35.48,1.09,1.24,6,26],[1.97,35.56,1.18,1.17,3,24],[2.42,35.17,.92,1.32,7,14],
  [-3.25,31.64,1.11,1.04,3,20],[1.06,32.22,1.51,.98,6,27],
  [-5.27,29.22,1.53,.94,3,23],[-1.46,26.52,1.51,1.08,4,21],
  [-3.17,20.85,1.03,.98,3,12],[-.18,18.6,.86,1.14,4,19],
  [-11.82,10.4,1.42,1.02,6,22],[-5.9,9.4,1.11,.96,6,23],[-3.98,8.98,.94,1.09,6,16],[-1.73,10.49,.82,.96,3,16],
  [-6.59,-10.6,1.68,1.21,3,22],[-9.1,-14.2,1.82,1.02,2,20],
  [5.1,-16.51,2,1.11,4,31],[11.5,-23,2.67,1.11,3,47],
  [-4,-46.1,1.85,1.14,4,26],[-16,-40,2,1.12,3,34],
  [-8.71,23.01,1.74,.99,7,22],[-3.25,22.34,1.84,.89,7,21],
  [-7.36,15.29,1.28,1.14,7,23],[-1.74,15.81,1.19,1.07,2,16],
  [7.46,-21.95,2.35,1.11,7,27],[14.49,-27.8,2.56,1.03,7,33],[-11,-46.44,1.8,.93,7,25]
 ]
 for(const [cx,cz,radius,h,base,count] of banks){
  env.shade(cx,cz,radius*1.19,.21)
  for(let i=0;i<count;i++){
   const a=(i+r()*.38)*2.4,d=radius*sqrt(i/count)
   const x=cx+cos(a)*d,z=cz+sin(a)*d*.78
   deposit(x,z,h*r(.88,1.14),r()<.84?base:pick(speciesAt(x,z)),true)
  }
 }
 return new Float32Array(flowers)
}

// The old near/far lists now follow a free-roaming camera. The same seed
// and root survive every transfer; there is no new scatter on a jump.
function cards(env,shared,data){
 const {T,scene,camera,mobile}=env
 const material=makeMaterial(env,shared,flowerVertex,flowerFragment)
 const sets=[0,1,2].map(level=>{
  const geom=cup(T,level)
  const n=level===2?(mobile?1400:2800):level===1?(mobile?5800:11000):data.length/12
  const values=new Float32Array(12*n),buffer=instances(T,geom,values,true)
  const mesh=new T.Mesh(geom,material)
  mesh.name=['远坡 · 纸上花田','花径 · 八面花盏','首版花簇 · 花脉与复瓣'][level]
  mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.renderOrder=3;scene.add(mesh)
  return {values,buffer,geom,n,used:0}
 })
 const direction=new T.Vector3(),look=new T.Vector3()
 let ax=Infinity,ay=Infinity,az=Infinity,aspect=0
 return ()=>{
  const {x,y,z}=camera.position
  camera.getWorldDirection(direction)
  if((ax-x)**2+(ay-y)**2+(az-z)**2<.33&&look.dot(direction)>.997&&
      abs(aspect-camera.aspect)<.03)return
  ax=x;ay=y;az=z;aspect=camera.aspect;look.copy(direction)
  const beta=camera.fov*PI/360, tan=Math.tan(beta)
  const tilt=Math.asin(min(1,abs(direction.y)))+.094
  const yaw=Math.atan2(direction.x,direction.z),fx=sin(yaw),fz=cos(yaw)
  const limit=Math.atan2(aspect*tan,cos(tilt)-sin(tilt)*tan)+.15
  const broad=limit>=PI*.5||tilt+beta>=PI*.5
  const sn=sin(limit),cs=cos(limit)
  const near=mobile?32:64,middle=mobile?338:488
  for(const s of sets)s.used=0
  for(let i=0;i<data.length;i+=12){
   const dx=data[i]-x,dz=data[i+2]-z
   if(!broad&&abs(dx*fz-dz*fx)*cs-(dx*fx+dz*fz)*sn>3.12)continue
   const d=dx*dx+dz*dz+(data[i+1]-y)**2
   const sel=d<near&&sets[2].used<sets[2].n?2:d<middle&&sets[1].used<sets[1].n?1:0
   const s=sets[sel],p=s.used++*12
   for(let j=0;j<12;j++)s.values[p+j]=data[i+j]
  }
  for(const {geom,buffer,used} of sets){
   geom.instanceCount=used
   if(!used)continue
   buffer.clearUpdateRanges();buffer.addUpdateRange(0,used*12);buffer.needsUpdate=true
  }
 }
}

export function init(env){
 const trim=parterre(env)
 const data=gardens(env)
 const shared={
  petals:{value:petalAtlas(env.T)},clock:{value:0},wind:{value:0},
  shadowPaper:{value:paperShadow(env)}
 }
 const grass=meadowCells(env,shared)
 const flowers=cards(env,shared,data)
 return ({t})=>{
  trim(env)
  shared.clock.value=env.reduced?0:t
  shared.wind.value=env.reduced?0:env.light.wind*1.41
  grass()
  flowers()
 }
}
