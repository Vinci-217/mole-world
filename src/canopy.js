// Grove studies • no stock geometry. All lengths are metres.
// A spray is an arched, wind-driven surface carrying one of eight ink stamps.
// The stamps keep the interiors of crowns broken up even at a distance; the
// boughs are fully modelled all the way through, visible from underneath.
import { random, clamp, mix } from './layout.js'

const TAU=Math.PI*2, {cos,sin,sqrt}=Math

function ink(T,size,aspect=1) {
 const sheet=document.createElement('canvas')
 sheet.width=size*aspect;sheet.height=size
 const ctx=sheet.getContext('2d')
 const texture=new T.CanvasTexture(sheet)
 texture.anisotropy=2
 return {ctx,texture}
}

// RGBA packs pigment value, twig, gilt edge and coverage. Branching is drawn
// bottom-up; a small amount of skylight shines through holes in each tier.
function paints(T,mobile) {
 const {ctx:c,texture}=ink(T,mobile?768:1024,2),rand=random(48297)
 c.scale(c.canvas.height/1024,c.canvas.height/1024)
 c.lineCap='round'
 const tone=(k,b=0,g=0)=>'rgb('+[k,b,g].map(v=>Math.floor(255*clamp(v))).join(',')+')'
 function leaf(x,y,angle,len,r,value) {
  const ax=cos(angle)*len,ay=sin(angle)*len,bx=ay*r,by=-ax*r
  const bend=rand()*.72-.36
  c.fillStyle=tone(value,0,rand()*.32)
  c.beginPath()
  c.moveTo(x,y)
  c.bezierCurveTo(x+ax*.08-bx,y+ay*.08-by,
    x+ax*.6-(1+bend)*bx,y+ay*.6-(1+bend)*by,x+ax,y+ay)
  c.bezierCurveTo(x+ax*.63+(.68-bend)*bx,y+ay*.63+(.68-bend)*by,
    x+ax*.13+bx,y+ay*.13+by,x,y)
  c.fill()
  if(len>24){
   c.fillStyle=tone(value+.092,0,.33)
   c.beginPath();c.moveTo(x,y)
   c.quadraticCurveTo(x+ax*.47+bx*.34,y+ay*.47+by*.34,x+ax*.9,y+ay*.9)
   c.lineTo(x+ax*.38,y+ay*.38);c.fill()
  }
 }
 function line(x,y,u,v,k,w) {
  c.strokeStyle=tone(k,.92)
  c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 function draw(kind) {
  const thin=kind===3, sparse=kind===2,pointed=kind===1||thin
  const n=thin?10:sparse?7:12
  const spine=[]
  const drift=(rand()-.5)*57
  for(let j=0;j<=n;j++){
   const f=j/n
   const x=256+sin(9*f)*5+drift*f*f,y=507-441*f
   spine.push([x,y])
   if(j>0)line(...spine[j-1],x,y,.41,(thin?4:8)*(1.05-f)+.65)
  }
  for(let j=0;j<n;j++)for(const side of [-1,1]){
   const [x,y]=spine[j],f=(j+rand()*.5)/n
   const w=(thin?65:172)*(.82+.32*rand())*sqrt(1-f*f)
   const dx=w*side,dy=-(thin?67:117)*(.62+.56*rand())*(1-f*.52)
   const count=thin?3:sparse?3:5
   const bow=rand()*17+5
   const value=.23+.30*f+rand()*.12
   let u=x,v=y
   for(let k=1;k<=count;k++){
    const t=k/count,lx=x+dx*t,ly=y+dy*t-sin(Math.PI*t)*bow
    line(u,v,lx,ly,.27+t*.13,.91+2.3*(1-t))
    const a=Math.atan2(ly-v,lx-u)
    for(const s of [-1,1]){
     const ang=(thin?-1.57:a)+s*(thin?.4:.81)+rand()*.86-.43
     const len=(thin||pointed?45:42)*(.68+rand()*.78)
     leaf(lx,ly,ang,len,(pointed?.137:.30)+rand()*.131,value+t*.23+rand()*.25-.17)
    }
    u=lx;v=ly
   }
   leaf(u,v,Math.atan2(dy,dx),31,pointed?.17:.32,value+.24)
  }
  leaf(...spine[n],-1.48,42,.225,.86)
 }
 // An irregular, layered wash connects the sprays without a solid hull.
 // Small descending strokes build the lower edge; horizontal flecks catch
 // warm light on the top of each pad. A narrower variation forms firs.
 function wash(fir){
  if(fir){
   line(263,507,235,100,.24,8)
   for(let i=0;i<8;i++){
    const u=230+3.5*i
    leaf(u,84+i*4,-1.57+(i%2?-.51:.63),41-i,.22,.57)
   }
  }
  const layers=fir?15:4
  for(let layer=0;layer<layers;layer++){
   const f=layer/layers
   const m=fir?5:9
   for(let i=0;i<m;i++){
    const u=2*i/(m-1)-1
    const size=(fir?60*(1-f*.65):57)*(.69+.48*rand())
    const x=fir?262-f*34+u*179*(1-f**.85)+rand()*22-11:253+u*(167-56*f)+rand()*33-16
    const y=fir?395-356*f+u*u*46-21*rand():317-209*f+u*u*43+rand()*61
    if(fir&&f<.71)line(260-f*34,y-14,x,y,.29,3.6)
    const hue=.16+.38*f+rand()*.12
    c.fillStyle=tone(hue)
    c.beginPath();c.ellipse(x,y,size,size*.76,0,0,TAU);c.fill()
    for(let j=0;j<(fir?54:35);j++){
     const a=TAU*rand(),length=size*sqrt(rand())
     const px=x+cos(a)*length,py=y+sin(a)*length*.84
     const slope=fir?Math.PI*.5-u*.91+(rand()-.5)*1.53:
      Math.PI*.5-u*.72+(rand()-.5)*2.2
     const v=hue+.19*(y-py)/size+rand()*.33-.075
     leaf(px,py,slope,size*randBetween(.28,.78),.25+rand()*.23,v)
    }
   }
  }
 }
 function randBetween(a,b){return mix(a,b,rand())}
 // Petal shadows, open clusters, gilt stamens and the occasional bare
 // twig occupy two dedicated atlas tiles. Only the orchard uses these.
 function apricot(dense){
  const oval=(x,y,a,b,t,v,g=0)=>{
   c.beginPath();c.ellipse(x,y,a,b,t,0,TAU);c.fillStyle=tone(v,0,g);c.fill()
  }
  function flower(x,y,size,v,a){
   for(let j=0;j<5;j++){
    const t=a+j*TAU/5,dx=cos(t),dy=sin(t)
    const r=size*(.53+rand()*.18)
    oval(x+dx*r*.77,y+dy*r*.69,r,r*.79,t,v-.14*dy+rand()*.13-.061)
   }
   if(size>9){
    oval(x,y,size*.30,size*.248,a,.21,.16)
    oval(x+size*.12,y-size*.09,size*.157,size*.121,a,.88,.95)
   }
  }
  const sprays=dense?13:7
  for(let j=0;j<sprays;j++){
   const u=(j%2?-1:1)*(1-j/sprays)
   const x=254+152*u+randBetween(-33,33),y=344-272*j/sprays+randBetween(-23,26)
   const v=.28+.48*(j/sprays)+randBetween(-.093,.08)
   if(dense)oval(x,y,82,55,-u*.6,v-.063)
   else oval(x,y,36,22,-u*.58,v-.076)
   const size=dense?85:56
   for(let i=0;i<(dense?17:8);i++){
    const a=rand()*TAU,r=sqrt(rand())*size,dx=r*cos(a),dy=r*sin(a)*.72
    flower(x+dx,y+dy,randBetween(10,28),v-dy*.003+randBetween(-.15,.15),a)
   }
  }
 }
 for(let i=0;i<8;i++){
  c.save()
  c.translate((i%4)*512,Math.floor(i/4)*512)
  c.beginPath();c.rect(5,5,502,502);c.clip()
  c.translate(256,256)
  c.scale(i===3?1:i===4?.91:.84,i===5?.95:1)
  c.translate(-256,-256)
  if(i<4)draw(i);else if(i<6)wash(i===5);else apricot(i===6)
  c.restore()
 }
 return texture
}

function grain(T) {
 const {texture,ctx:c}=ink(T,512),rand=random(3867)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 c.fillStyle='#852000';c.fillRect(0,0,512,512);c.lineCap='round'
 // Offset every brushstroke that crosses the edge of the tile.
 for(let i=0;i<640;i++){
  const x=rand()*512,y=rand()*512,h=rand()*160+19,w=rand()**2*10+1
  const a=rand()*12-6,b=rand()*9-3,s=rand()
  for(const u of [x,x<32?x+512:x-512])for(const v of y+h>512?[y,y-512]:[y]){
   for(let k=0;k<2;k++){
    c.strokeStyle=k?'rgba(253,50,0,.25)':'rgba(16,6,0,'+s*.43+')'
    c.lineWidth=w*(k?.29:1.0)
    const p=u+w*k*.46
    c.beginPath();c.moveTo(p,v)
    c.bezierCurveTo(p+a,v+h*.47,p-a*.6,v+h*.67,p+b,v+h)
    c.stroke()
   }
  }
 }
 for(let i=0;i<95;i++){
  const x=rand()*492+10,y=rand()*488+12
  c.fillStyle=rand()>.38?'#a8bc10':'#92e810'
  for(let k=0;k<6;k++){
   c.beginPath()
   c.ellipse(x+rand()*9-4.5,y+rand()*17-8.5,rand()*2.6+.3,rand()*2.8+.3,.3,0,TAU);c.fill()
  }
 }
 // Paper-birch lenticels are packed in the unused blue channel of the
 // grain plate. Additive blue leaves the oak's two pigment channels intact.
 c.globalCompositeOperation='lighter'
 for(let j=0;j<245;j++){
  const x=rand()*512,y=rand()*512,w=j<27?29+rand()*81:5+rand()*36
  const h=j<27?5+rand()*10:.74+rand()*3.2
  const blue=Math.round(115+rand()*134),tilt=rand()*3-1.5
  for(const u of [x,x<128?x+512:x-512])for(const v of [y,y<26?y+512:y-512]){
   c.beginPath();c.moveTo(u-w*.53,v-h*.09)
   c.lineTo(u+w*.19,v-h*.53);c.lineTo(u+w*.21,v-h*.32)
   c.lineTo(u+w*.48,v+tilt);c.lineTo(u+w*.28,v+h*.19)
   c.lineTo(u-w*.16,v+h*.47);c.lineTo(u-w*.11,v+h*.17)
   c.closePath();c.fillStyle='rgb(0,0,'+blue+')';c.fill()
   if(j<27){
    c.strokeStyle='rgb(0,0,110)';c.lineWidth=.9
    c.beginPath();c.moveTo(u-w*.35,v+h*.63);c.lineTo(u+w*.23,v+h*.42+tilt);c.stroke()
   }
  }
 }
 c.globalCompositeOperation='source-over'
 return texture
}

function pigments(T,env) {
 const {light,mobile}=env
 const stamps=paints(T,mobile)
 const clock={value:0},wind={value:0},night={value:light.night},sun={value:light.sun}
 const shared={time:clock,breeze:wind,night,sun,ray:{value:light.dir},tint:{value:light.color}}
 const sway=`
  attribute float flex;
  uniform float time,breeze;
  vec3 breezeAt(vec3 p) {
   float wave=sin(.72*p.x+.42*p.z-1.46*time)+.47*sin(2.01*p.y-2.8*time+p.z);
   float x=flex*(.52+breeze)*wave;
   return p+vec3(x,-.28*x,.4*x);
  }
 `
 const foliage=`

   vec3 ink=clamp(brush.rgb/max(.67,brush.a),0.,1.);
   float v=ink.r;
   // The broad shadow plane lives on the bough, not on each scrolling
   // camera-facing leaf. Warming *only* the upper tier keeps silhouettes.
   float slope=dot(n,ray);
   float plane=smoothstep(-.07,.61,slope+.40*(v-.5))*(.22+.78*lit);
   float value=.56*v+.44*smoothstep(.29,.72,v);
   if(tex.y<.5 && tex.x>.5){
    vec3 shade=mix(vec3(.49,.082,.149),vec3(1.01,.484,.361),smoothstep(.0,.55,value));
    vec3 bloom=mix(shade,vec3(1.13,1.01,.832),smoothstep(.42,.86,value));
    bloom=mix(bloom,vec3(.11,.054,.026),ink.g*.91);
    bloom=mix(bloom,vec3(1.02,.563,.064),ink.b);
    c=bloom*hue*(sky*vec3(1.04,.88,.96)+sun*light*(.24+.65*plane)+vec3(.069,.035,.029));
   }else{
    vec3 low=hue*vec3(.36,.51,.85)+vec3(.002,.031,.047);
    vec3 high=hue*vec3(1.48,1.26,.84);
    vec3 moss=mix(low,high,value);
    moss=mix(moss,vec3(.105,.061,.036),ink.g*.75);
    float crest=smoothstep(.63,.87,v+.068*ink.b)*plane;
    c=moss*(sky*.66+light*sun*(.094+.86*plane)*(.44+.67*value));
    c+=sun*light*vec3(.112,.081,.008)*crest;
    c+=sky*vec3(.003,.009,.015)*(1.-plane);
   }
 `
 const bark=`
   float shade=smoothstep(-.31,.82,dot(n,ray))*(.14+.86*lit);
   float fleck=smoothstep(.29,.74,brush.g);
   vec3 bark=mix(hue*(.38+1.24*brush.r),vec3(.142,.216,.074),fleck*.89);
   if(tex.x>2.){
    float paper=smoothstep(.21,.73,brush.b);
    float curl=texture2D(swatch,tex*vec2(.84,2.81)+.63).b;
    vec3 pale=hue*(.77+.49*brush.r-.15*curl);
    bark=mix(pale,vec3(.052,.038,.028)*(.63+.87*brush.r),paper*.947);
   }
   c=bark*(sky*(.55+n.y*.24)+light*sun*(.082+shade*1.41));
   c+=vec3(.006,.011,.019)*(1.-shade*sun);
 `
 const material=(leaf)=>new T.ShaderMaterial({
  uniforms:{...T.UniformsUtils.merge([T.UniformsLib.lights,T.UniformsLib.fog]),...shared,
   swatch:{value:leaf?stamps:grain(T)}},
  lights:true,defines:{...(mobile?{LEAN:1}:{}),...(leaf?{CUTOUT:1}:{})},fog:true,side:leaf?T.DoubleSide:T.FrontSide,vertexColors:true,
  vertexShader:`
   #include <common>
   #include <shadowmap_pars_vertex>
   #include <fog_pars_vertex>
   ${leaf?sway:""}
   varying vec2 tex;
   varying vec3 hue;
   varying vec3 axis;
   varying vec3 eye;
   void main(){
    vec3 p=${leaf?"breezeAt(position)":"position"};
    vec4 mvPosition=modelViewMatrix*vec4(p,1.);
    tex=uv;
    hue=color;
    axis=normal;
    eye=cameraPosition-p;
    gl_Position=projectionMatrix*mvPosition;
    vec4 worldPosition=vec4(p,1.);
    vec3 transformedNormal=mat3(viewMatrix)*normal;
    #include <shadowmap_vertex>
    #include <fog_vertex>
   }
  `,
  fragmentShader:`
   #include <common>
   #include <packing>
   #include <shadowmap_pars_fragment>
   #include <fog_pars_fragment>
   uniform float sun,night;
   uniform vec3 ray,tint;
   uniform sampler2D swatch;
   varying vec2 tex;
   varying vec3 hue;
   varying vec3 axis;
   varying vec3 eye;
   void main(){
    vec4 brush=texture2D(swatch,tex);
    #ifdef CUTOUT
     if(brush.a<.345)discard;
    #endif
    float lit=1.;
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0 && !defined(LEAN)
     if(length(eye)<33.){
      DirectionalLightShadow d=directionalLightShadows[0];
      float s=getShadow(directionalShadowMap[0],d.shadowMapSize,d.shadowIntensity,
       d.shadowBias,d.shadowRadius,vDirectionalShadowCoord[0]);
      lit=mix(s,1.,smoothstep(19.,33.,length(eye)));
     }
    #endif
    vec3 n=normalize(axis);
    vec3 sky=mix(vec3(.57,.76,.99),vec3(.12,.23,.48),night);
    vec3 light=mix(vec3(1.),tint,.62);
    vec3 c;
    ${leaf?foliage:bark}
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
   }
  `
 })
 const depth=new T.MeshDepthMaterial({map:stamps,alphaTest:.34,depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 depth.onBeforeCompile=s=>{
  s.uniforms.time=clock;s.uniforms.breeze=wind
  s.vertexShader=sway+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=breezeAt(position);')
 }
 // WebGLShadowMap copies these from the visible material, even when the
 // object supplies its own depth shader. Keep cutouts on the shadow caster.
 const leaf=material(true)
 leaf.map=stamps
 leaf.alphaTest=.345
 return {leaf,wood:material(false),depth,advance:({t,light})=>{
  clock.value=env.reduced?0:t
  wind.value=env.reduced?0:light.wind
  night.value=light.night;sun.value=light.sun
 }}
}

// Buffer an entire district into two draw calls. Shadow and camera culling
// still work independently on the entrance, both riverbanks and far hills.
function batch(T,env,materials,name,cast) {
 function sheet(leaf) {
  const p=[],n=[],col=[],uv=[],flex=[],idx=[]
  function vert(x,y,z,nx,ny,nz,c,k,u,v,w=0){
   p.push(x,y,z);n.push(nx,ny,nz)
   // A cooler hollow behind the pavilion preserves the distant eaves.
   if(leaf&&z< -44){
    const r=(x+.254*(38-z))*.123
    k*=1-.31*clamp((-44-z)*.17)*clamp(1-r*r)
   }
   col.push(c.r*k,c.g*k,c.b*k);uv.push(u,v)
   if(leaf)flex.push(w)
  }
  function quad(a,b,c,d){idx.push(a,b,c,b,d,c)}
  function flush(){
   if(!idx.length)return
   const g=new T.BufferGeometry()
   const attr=(k,a,m)=>g.setAttribute(k,new T.Float32BufferAttribute(a,m))
   attr('position',p,3);attr('normal',n,3);attr('color',col,3);attr('uv',uv,2)
   if(leaf)attr('flex',flex,1)
   g.setIndex(idx);g.computeBoundingSphere()
   g.boundingSphere.radius+=.32
   const mesh=new T.Mesh(g,leaf?materials.leaf:materials.wood)
   mesh.name=name+(leaf?' · leaf':' · grain')
   mesh.castShadow=cast
   mesh.receiveShadow=cast
   if(leaf)mesh.customDepthMaterial=materials.depth
   mesh.matrixAutoUpdate=false
   env.scene.add(mesh)
  }
  return {vert,quad,start:()=>p.length/3,flush}
 }
 const bark=sheet(false),fans=sheet(true)
 return {bark,fans,done(){bark.flush();fans.flush()}}
}

export function init(env) {
 const {T,ground,mobile}=env
 const V=(x,y,z)=>new T.Vector3(x,y,z)
 const colors=pigments(T,env)
 const rand=random(527305)
 const randBetween=(a,b)=>mix(a,b,rand())
 let zone
 const shadeSize=288,dapple=new Uint8Array(shadeSize*shadeSize)
 function under(x,z,r,strength) {
  x=x*2+144;z=z*2+144;r*=2
  for(let j=Math.max(0,Math.floor(z-r));j<shadeSize&&j<=z+r;j++)
   for(let i=Math.max(0,Math.floor(x-r));i<shadeSize&&i<=x+r;i++){
    const influence=1-((i-x)**2+(j-z)**2)/(r*r)
    if(influence<=0)continue
    const k=j*shadeSize+i
    dapple[k]+=Math.round((255-dapple[k])*strength*influence**1.38)
   }
 }
 env.canopy=(x,z)=>{
  const a=x*2+144,b=z*2+144,i=Math.floor(a),j=Math.floor(b)
  if(i<0||i>=287||j<0||j>=287)return 0
  const k=j*shadeSize+i
  return mix(mix(dapple[k],dapple[k+1],a-i),mix(dapple[k+288],dapple[k+289],a-i),b-j)/255
 }

 // Parallel-transport a fluted, twisting cross-section along the cambium.
 // Unlike a ring of overlapping cones this gives continuous UV grain even
 // along the underside of a low, nearly horizontal bough.
 const heartwood=new T.Color('#805b43'),worn=new T.Color('#775441'),paper=new T.Color('#f2e8d4')
 function limb(points,radii,sides,steps=1,base=heartwood) {
  const b=zone.bark,count=(points.length-1)*steps
  const curve=steps>1?new T.CatmullRomCurve3(points):null
  const p=curve?curve.getPoints(count):points
  const phase=rand()*TAU,freq=radii[0]>.2?5:3
  let u=V(1,0,0),arc=0
  for(let j=0;j<=count;j++){
   const here=p[j],i=Math.min(points.length-2,Math.floor(j/steps))
   const r=mix(radii[i],radii[i+1],j/steps-i)
   const tangent=V(0,0,0).subVectors(p[Math.min(count,j+1)],p[Math.max(0,j-1)]).normalize()
   if(Math.abs(u.dot(tangent))>.94)u=Math.abs(tangent.z)>.94?V(0,1,0):V(0,0,1)
   u.addScaledVector(tangent,-u.dot(tangent)).normalize()
   const v=V(0,0,0).crossVectors(tangent,u)
   if(j)arc+=p[j].distanceTo(p[j-1])
   const f=j/count,sh=clamp(.62+1.8*f,.57,1.07)
   const offset=b.start()
   for(let k=0;k<=sides;k++){
    const a=TAU*k/sides,groove=sin(a*freq+phase+arc*.72),ring=cos(3*a-phase-arc*.84)
    const width=r*(1+groove*.096+ring*.078)
    const nx=u.x*cos(a)+v.x*sin(a),ny=u.y*cos(a)+v.y*sin(a),nz=u.z*cos(a)+v.z*sin(a)
    const lit=sh*(.88+.116*groove+.106*ring+.14*ny)
    b.vert(here.x+nx*width,here.y+ny*width,here.z+nz*width,
     nx,ny,nz,base,lit,k/sides*clamp(radii[0]*2.4,.19,1)+.011*sin(arc*4+phase)+(base===paper?3:0),arc*(base===paper?.615:.46))
    if(k<sides&&j<count){
     const a=offset+k
     b.quad(a,a+1,a+sides+1,a+sides+2)
    }
   }
  }
 }

 function spray(p,angle,length,width,lift,bow,roll,c,value,stamp,quality) {
  const b=zone.fans
  const ax=cos(angle),az=sin(angle),rx=-az*cos(roll),rz=ax*cos(roll),ry=sin(roll)
  const seg=quality>1?3:quality===1?2:1,across=quality>0?2:1
  const bend=stamp>3?.11*length:randBetween(-.19,.19)*length
  const wind=stamp>3?.057:stamp===3?.163:randBetween(.031,.071)
  const yOrigin=1-Math.floor(stamp/4)*.5
  for(let j=0;j<=seg;j++){
   const f=j/seg,arch=4*f*(1-f)
   const sway=bend*arch
   for(let i=0;i<=across;i++){
    const g=i/across-.5
    const side=g*width+sway
    const slope=lift+(4-8*f)*bow
    const k=clamp(-slope/Math.max(.2,length),-.84,.84)
    const shade=value*(.79+.3*f-.06*Math.abs(g))
    const start=b.start()
    b.vert(p.x+ax*f*length+rx*side,
     p.y+lift*f+arch*bow+ry*side-width*g*g*.212,
     p.z+az*f*length+rz*side, k*ax+rx*g,.94,k*az+rz*g,c,shade,
     (stamp%4+i/across)/4,yOrigin+f*.5-.5,wind*f)
    if(i<across&&j<seg)b.quad(start,start+1,start+across+1,start+across+2)
   }
  }
 }
 // A crown is a set of flattened radial brush fans, not a shell or sphere.
 // Lateral fans expose lighter tips; dark, low side sprays give it weight.
 function crown(p,angle,size,c,level,value,stamp=0) {
  const pad=level>0?.94:1.18
  const base=p.clone()
  base.y-=size*(level>0?.50:.67)
  for(let i=0;i<3;i++){
   spray(base,angle-.62+i*2.094,size*.39,size*2.03*pad,
    size*1.26*pad,.1,.15*cos(angle+i),c,value*(.79+.065*i),4,level>1?1:0)
  }
  const count=level===2?(mobile?7:10):level===1?6:4
  for(let i=0;i<count;i++){
   const a=angle+i*2.39996+randBetween(-.23,.23)
   const h=i/(count-1)
   const span=size*randBetween(.69,1.02)*(1.07-.24*h)
   const l=size*(randBetween(-.45,-.21)+.73*h)
   spray(p,a,span,span*randBetween(.97,1.51),l,size*(.145+.178*h),
    randBetween(-.62,.62),c,value*(.76+.41*h),stamp,level)
  }
 }
 // Buttress roots follow the terrain instead of hovering over sloped banks.
 function roots(x,y,z,r,hero) {
  const n=hero?9:6
  for(let i=0;i<n;i++){
   const a=i*TAU/n+rand()*.4,dx=cos(a),dz=sin(a),length=r*randBetween(2.3,4.45)
   const bend=randBetween(-.46,.46)
   const row=(t,h,step)=>{
    const u=x+dx*t*length-dz*r*step,v=z+dz*t*length+dx*r*step
    return V(u,ground(u,v)+h*r,v)
   }
   limb([V(x+dx*r*.51,y+1.54*r,z+dz*r*.51),row(.32,.49,bend),
     row(.66,.11,-.31*bend),row(.88,.04,bend*.83),row(1,-.24,bend)],
    [.31*r,.42*r,.245*r,.11*r,.016],hero?9:6,hero?2:1,worn)
  }
 }

 const leaves=['#588d41','#7b9f43','#43895e','#356f5b','#5f8438','#97af42','#c18f36'].map(x=>new T.Color(x))
 // Broken crown on the windward side of the passage. The crooked left fork
 // and the long low, open arm follow the entrance composition, not a seed.
 function guardian(){
  const x=-5.35,z=32,y=ground(x,z),p=(i,j,k)=>V(x+i,y+j,z+k)
  env.block(x,z,.96);under(x+.43,z,5.1,.82)
  env.shade(x-.3,z+.2,2.9,.21)
  roots(x,y,z,.75,true)
  const stem=[p(.03,-.52,0),p(-.06,.21,.06),p(-.37,1.07,-.11),p(-.29,1.94,-.34),
   p(.1,2.63,-.29),p(.11,3.26,-.19),p(-.31,4.18,-.03),p(.04,5.59,.08),
   p(-.3,6.12,.28),p(.26,7.16,.6),p(1.18,7.76,.52)]
  limb(stem,[1.04,.9,.69,.591,.606,.498,.403,.346,.239,.137,.039],21,3)
  const tuft=(e,a,k,c=leaves[0],v=1)=>crown(e,a,k,c,2,v)
  function arm(coords,r,k,c,az=0){
   const row=coords.map(([i,j,h])=>p(i,j,h)),n=row.length-1
   limb(row,row.map((_,i)=>r*(.085+.915*(1-i/n)**1.22)),r>.23?15:9,3)
   const end=row[n]
   const a=az+Math.atan2(end.z-row[n-2].z,end.x-row[n-2].x)
   tuft(end,a,1.38*k,c,1.09)
   for(let i=1;i<=3;i++){
    const from=row[Math.max(1,n-i)]
    const theta=a+(i%2===1?1:-1)*(i>2?1.8:1.29)+randBetween(-.32,.32)
    const dx=cos(theta)*k,dz=sin(theta)*k
    const h=k*randBetween(.51,1.13)
    const tip=from.clone().add(V(dx,h,dz))
    limb([from,from.clone().add(V(.44*dx,.32*h,.54*dz)),
     tip.clone().add(V(-.24*dx,-.47*h,-.19*dz)),tip],
    [r*.36,r*.24,r*.124,.012],6,2)
    tuft(tip,theta,randBetween(.85,1.31)*k,c,randBetween(.74,1))
    if(i<3){
     const twig=tip.clone().add(V(-.36*dz,.43*k,.65*dx))
     limb([tip,tip.clone().lerp(twig,.66).add(V(.04,-.16,.02)),twig],[.038,.022,.006],5)
     spray(twig,a-.35,k*.79,k*.42,-.21,.26,.4,c,1.29,2,2)
    }
   }
  }
  arm([[.04,2.65,-.32],[.59,3.45,-.45],[.8,4.18,-.36],[.64,4.96,-.26],
    [.73,5.48,-.08],[1.18,5.86,-.17],[1.63,6.16,-.15]],.326,.91,leaves[0])
  arm([[-.26,4.12,-.1],[-1,4.31,-.85],[-1.24,4.88,-1.49],
    [-2.06,4.83,-2.29],[-2.56,5.08,-3.09]],.31,1.36,leaves[2])
  arm([[-.26,4,-.07],[-.44,4.42,.89],[-.76,4.84,1.43],
    [-.65,4.96,2.51],[-.14,5.52,3.18]],.235,1.52,leaves[3])
  arm([[0,5.42,.07],[.82,5.99,.25],[1.7,6.08,.67],
    [2.48,6.57,.42],[3.18,6.98,.82]],.287,1.54,leaves[2])
  arm([[-.29,5.98,.27],[-1.26,6.32,.21],[-1.88,6.28,.75],
    [-2.69,6.71,.95],[-3.16,7.18,.61]],.19,1.73,leaves[0])
  arm([[.11,6.93,.38],[.51,7.47,-.48],[.34,7.67,-.84],
    [.28,7.96,-1.56]],.15,1.76,leaves[1])
  tuft(stem.at(-1),.52,1.96,leaves[1])
  // A tiny, old broken branch with just two short living shoots.
  const spur=[p(-.27,1.98,-.2),p(.33,2.36,.29),p(.69,2.36,.57),p(.81,2.57,.79)]
  limb(spur,[.194,.127,.09,.047],11,2)
  for(let i=0;i<3;i++)spray(spur.at(-1),-.2+i*2.11,.39,.45,.25,.13,-.29,leaves[1],.8+i*.13,2,2)
 }

 function tree(x,z,h,rot,type,quality,color) {
  const dist=quality===0,willow=type===1,pine=type===2
  const r=h*(pine?.039:willow?.061:.047),y=ground(x,z)
  const base=V(x,y,z),run=cos(rot),rise=sin(rot)
  const skew=randBetween(-.14,.14)
  const P=(t,dz=0,dx=0)=>V(x+h*(run*dx-rise*dz),y+h*t,z+h*(rise*dx+run*dz))
  const bend=sin(x*.74+z*.9)
  const maple=color===leaves[6]&&!dist&&quality>1
  const elbow=maple?P(.285,-.077,.023):P(.31,.017*bend,.062*bend)
  const shoulder=maple?P(.51,.045,.119):P(.51,skew*.47,.051+.02*bend)
  const top=P(.95,skew,.11+.10*bend)
  const trunk=[P(-.075),P(.065,0,-.014),elbow,shoulder,P(.729,skew,.105),top]
  if(!dist){
   env.block(x,z,r*1.45)
   under(x+run*h*.111,z+rise*h*.111,h*.58,willow?.69:.76)
   if(quality>1)roots(x,y,z,r,false)
  }
  const segments=dist?4:quality===2?13:8
  limb(trunk,[1.5*r,1.04*r,.91*r,.71*r,.42*r,.061*r],segments,dist?1:3)
  const k=quality,tipSize=h*(pine?(dist?.337:.285):.316)
  crown(top,rot,tipSize,color,k,1.21,pine?1:0)
  const n=dist?4:k===2?8:5
  for(let j=0;j<n;j++){
   const f=j/n,a=rot+2.39*j+randBetween(-.22,.22)
   const reach=h*randBetween(.27,.412)*(1-.26*f)
   const dx=cos(a)*reach,dz=sin(a)*reach
   const from=j===0?elbow:j<.6*n?shoulder:trunk[4]
   const end=base.clone().add(V(.081*h*run+dx,h*(.5+.398*f+randBetween(-.045,.045)),.095*h*rise+dz))
   const mid=from.clone().lerp(end,.475).add(V(-dz*.128,.021*h,dx*.127))
   const size=tipSize*randBetween(.85,1.26)*(maple?.923:1)
   if(dist)limb([from,end],[r*.45,r*.071],3)
   else if(k===1){
    const heel=from.clone().lerp(mid,.4).add(V(0,h*.027,0))
    limb([from,heel,mid,end],[r*.58,r*.35,r*.243,r*.051],5)
   }
   else {
    const heel=from.clone().lerp(mid,.33).add(V(dx*-.034,h*.039,-dz*.04))
    limb([from,heel,mid,end.clone().add(V(-dx*.22,-.036*h,-dz*.18)),end],
     [r*.64,r*.436,r*.321,r*.18,.018],8,2)
    const sprout=mid.clone().add(V(.22*dx-.54*dz,.177*h,.27*dz+.47*dx))
    limb([mid,mid.clone().lerp(sprout,.71).add(V(.08,-.179,0)),sprout],[r*.23,.074,.014],5)
    crown(sprout,a+1.17,size*.86,color,1,.91,pine?1:0)
   }
   crown(end,a,size,color,k,.83+.31*f,pine||willow?1:0)
   if(!willow||dist)continue
   // Filaments fall independently rather than rotating as billboards.
   const count=k>1?(mobile?7:13):5
   for(let i=0;i<count;i++){
    const phi=a+i*2.39,d=size*randBetween(.16,.69)
    const x=cos(phi)*d,z=sin(phi)*d
    const tip=end.clone().add(V(x*1.16,.092*h*rand(),z*1.16))
    const len=Math.min(h*randBetween(.32,.63),Math.max(.55,tip.y-ground(tip.x,tip.z)-.27))
    if(k===2)limb([end,tip.clone().add(V(0,.14,0)),tip],[.034,.016,.008],3)
    spray(tip,phi+rand()*.67,len*.133,len*randBetween(.19,.39),
     -len,.19,randBetween(-.3,.3),color,randBetween(.78,1.31),3,k)
   }
  }
 }


 // Birches have white, horizontally scarred stems. Their rising twigs are
 // fine enough for the sky and the glasshouse to show through them.
 function birches(x,z,h,az,detail){
  const rng=random(Math.floor((x+59)*21+(z+61)*47))
  const n=detail?3:2,y=ground(x,z)
  const lean=V(cos(az),0,sin(az))
  const c=[new T.Color('#8fa835'),new T.Color('#7ea442'),new T.Color('#a3bc42')]
  env.block(x,z,.59);under(x,z,2.91,.63)
  env.shade(x,z,1.16,.38)
  roots(x,y,z,.33,false)
  for(let i=0;i<n;i++){
   const side=i===0?-1:i===1?1:.12
   const l=h*[.97,.83,1.067][i],phase=rng()*TAU
   const radius=l*(i===0?.029:.021)
   const P=(s,w=0,depth=0)=>{
    const lateral=side*(.15+l*(.16*s+.026*sin(s*6)))+w
    const ahead=depth+.21*sin(phase+s*4.2)+s*(.58-i*.48)
    return V(x+lateral*lean.x-ahead*lean.z,y+s*l,z+lateral*lean.z+ahead*lean.x)
   }
   const stem=[P(-.061),P(.053),P(.26,.054),P(.46),P(.57,.14),P(.75,-.088),P(.89,.09),P(1)]
   limb(stem,[1.42*radius,1.01*radius,.84*radius,.791*radius,.621*radius,.48*radius,.28*radius,.013],detail?13:9,3,paper)
   crown(stem.at(-1),phase,l*.216,c[i],1,1.12)
   for(let j=0;j<6;j++){
    const f=.407+j*.078
    const from=P(f)
    const a=phase+j*2.39996
    const run=l*(.147+.062*rng())
    const dx=cos(a)*run,dz=sin(a)*run
    // Lift just the inner limb above the waterfall sightline.
    const lift=detail?clamp((4.71-from.x-dx)*.49)*1.55:0
    const mid=from.clone().add(V(dx*.42,l*.057+lift*.42,dz*.46))
    const tip=from.clone().add(V(dx,l*(.113+.069*rng())+lift,dz))
    const elbow=mid.clone().lerp(tip,.64).add(V(-dz*.04,-.18,dx*.036))
    const k=radius*(.47-.19*j/6)
    limb([from,mid,elbow,tip],[k,k*.67,k*.28,.008],7,2,j<4?paper:worn)
    crown(tip,a,l*(.117+.096*rng()),c[(i+j)%3],detail&&j<3?2:1,.91+.17*rng(),j%2?0:2)
    for(let s of [-1,1]){
     const p=mid.clone().add(V(dx*.28+s*dz*.48,l*(.062+.047*rng())+lift*.63,dz*.32-s*dx*.45))
     limb([mid,mid.clone().lerp(p,.46).add(V(-.08,-.16,.062)),p],[.034,.027,.004],5,2,worn)
     spray(p,a+s*.94,l*.104,l*.14,-.28,.27,s*.39,c[i],1.21,2,2)
    }
   }
  }
 }
 zone=batch(T,env,colors,'Wind gate',true)
 guardian()
 birches(3.34,31.51,7.93,.19,true)
 tree(10.27,28.57,6.6,3.6,2,1,leaves[2])
 zone.done()

 zone=batch(T,env,colors,'Bending water',true)
 tree(-25.67,-14.11,6.28,1.3,1,2,leaves[0])
 birches(-3.34,-9.07,6.78,.44,false)
 tree(13,15,6.14,-1.1,1,2,leaves[1])
 tree(11,-16,8.44,3.62,0,2,leaves[6])
 birches(17.23,-23.5,7.4,-1.43,false)
 zone.done()

 // Islands of light between groves matter more than covering every hill.
 // Avoid a uniform border: short trees flank a wind-raked tall one.
 const groves=[
  [[-15.8,19.3,7.4,2,3],[-20.8,17.6,5.6,2,2],[-22.2,27,5.9,0,0],
   [-26,22,9.5,2,3],[24,23,8.2,0,4],[21,37,6.7,2,0],[15.5,32,6.9,2,3]],
  [[-33.96,-20.7,6.4,2,3],[-27,-29.6,6,0,4],[-28.5,-37,9.9,2,3],
   [-18.8,-33.6,4.6,2,0],[-9.36,-37.12,6.4,2,3],[-29.1,-44.8,6.9,0,6],
   [24.5,-13.6,6.7,2,3],[27,-18.9,8.4,2,4],[21,-31,7.9,2,0],
   [17.7,-36.3,5.6,2,2],[9,-51,7.2,2,3],[-2.1,-56,5.6,2,2]]
 ]
 for(const [i,grove] of groves.entries()){
  zone=batch(T,env,colors,i?'North orchard':'South orchard',true)
  for(const [x,z,h,type,c] of grove){
   if(x<-4.3&&x>-31.3&&z< -23.87&&z> -35.7)continue
   if(!env.clear(x,z,.95))tree(x,z,h,rand()*TAU,type,1,leaves[c])
  }
  zone.done()
 }

 const stems=groves.flat().map(([x,z])=>({x,z}))
 for(const s of [-1,1]){
  zone=batch(T,env,colors,'Hill pines '+s,false)
  for(let i=0;i<119;i++){
   const a=rand()*Math.PI
   const r=randBetween(38,64)+sin(a*2.7)*3
   const x=sin(a)*r*s,z=cos(a)*r*1.13
   if((x/39)**2+((z+6)/55)**2<1.035 || Math.abs(z)>67 || env.edge(x,z)<1.22 || (x+21)**2+(z+44)**2<44)continue
   if(Math.abs(ground(x,z+1)-ground(x,z-1))>3.75)continue
   const d=mobile?5.8:5.14
   if(stems.some(p=>(p.x-x)**2+(p.z-z)**2<d*d))continue
   stems.push({x,z})
   const c=[3,2,3,4,2,0][Math.floor(rand()*6)]
   tree(x,z,randBetween(4.08,9.67),rand()*TAU,rand()<.72?2:0,0,leaves[c])
   for(let j=0;j<(mobile?3:6);j++){
    const angle=rand()*TAU
    const u=x+cos(angle)*randBetween(1.1,5.5),v=z+sin(angle)*randBetween(1.2,5.9)
    if((u/38)**2+((v+6)/54)**2<1.01||env.edge(u,v)<1.63||(u+21)**2+(v+44)**2<41)continue
    if(Math.abs(ground(u,v+1)-ground(u,v-1))>3.76)continue
    const height=randBetween(3.5,10.7),width=height*randBetween(.51,.85)
    const foot=V(u,ground(u,v)-.64,v)
    const sunlight=randBetween(.5,.87)
    for(let k=0;k<3;k++)
     spray(foot,angle+TAU*k/3,height*.058,width,height,.3,.007,leaves[c],sunlight,5,0)
   }
  }
  zone.done()
 }
 // A low arm from the riverbank frames the view of the manor. Place
 // this after the seeded groves; it must not re-roll the distant trees.
 function orchard(){
  const x=-17.25,z=-9.55,y=ground(x,z),p=(u,v,w)=>V(x+u,y+v,z+w)
  const bark=new T.Color('#6c3f38')
  const silver=new T.Color('#6b9a73')
  const blush=['#fff9ec','#ffdccf','#ffe6cd','#fff6de'].map(v=>new T.Color(v))
  env.block(x,z,.54);under(x-.28,z-.43,3.21,.57);roots(x,y,z,.50,true)
  const trunk=[p(0,-.38,0),p(.15,.34,.06),p(.12,1.12,-.02),p(-.07,1.73,.11),
   p(-.18,2.31,.15),p(-.43,2.88,.22),p(-.53,3.73,.14),p(-.81,4.42,.36),p(-.49,5.34,.62)]
  limb(trunk,[.73,.563,.44,.392,.356,.294,.222,.154,.055],15,3,bark)
  function panicle(o,a,s,k){
   const cream=blush[k%blush.length]
   // A few moss-green shoots remain visible behind the petals.
   for(let i=0;i<2;i++)spray(o,a+i*3.08,s*.68,s*1.06,-s*.23,.13,.28,silver,.94,2,1)
   for(let j=0;j<5;j++){
    const f=a+j*2.399
    const origin=o.clone().add(V(.12*s*cos(f),-.46*s,.12*s*sin(f)))
    spray(origin,f,s*.47,s*2.41,s*(1.23+.19*sin(j)),s*.24,.29*cos(f),cream,.91+.056*j,6,2)
   }
   for(let j=0;j<(mobile?5:8);j++){
    const f=a+j*2.399
    const origin=o.clone().add(V(.43*s*cos(f),.16*s*cos(f*2),.43*s*sin(f)))
    // A few downward-facing scallops keep the underside round. Do not
    // point every brush over the edge of the limb like a row of needles.
    const hang=j%3===0
    spray(origin,f,hang?s*.21:s*(.72+.12*cos(f)),s*1.18,hang?-s*.81:s*(-.25+.32*sin(f*2)),.13,.34*sin(f),cream,1.05+.15*cos(f),7,2)
   }
  }
  function arm(from,via,to,s,k){
   const a=Math.atan2(to.z-via.z,to.x-via.x)
   const elbow=via.clone().lerp(to,.56).add(V(.14,-.21,-.078))
   const wrist=from.clone().lerp(via,.59).add(V(-.15,.11,-.08))
   limb([from,wrist,via,elbow,to],[.205*s,.158*s,.121*s,.066*s,.018],11,3,bark)
   panicle(to,a,s,k)
   for(let i=0;i<3;i++){
    const end=i===0?elbow:via
    const angle=a+(i===1?-1:1)*(1.08+.39*i)
    const tip=end.clone().add(V(cos(angle)*s-.39*i,s*(.35+.26*i),sin(angle)*s-.22*i))
    const knee=end.clone().lerp(tip,.53).add(V(.18,-.18,.11))
    limb([end,knee,tip],[.075*s,.042*s,.008],7,3,bark)
    const bud=knee.clone().add(V(.18*sin(a),.106,.31*cos(a)))
    limb([knee,bud],[.036,.008],5,1,bark)
    spray(bud,-1.1+a,.38*s,.86*s,-.39,.046,.51,blush[k],1.07,7,2)
    panicle(tip,angle,s*(.64+.13*i),k+i+1)
   }
  }
  arm(trunk[4],p(-1.03,3.24,-.71),p(-1.86,3.87,-1.69),.91,1)
  arm(trunk[5],p(.18,3.83,-1.03),p(.18,4.96,-2.35),1.09,0)
  arm(trunk[6],p(-1.69,4.26,.45),p(-2.95,4.77,.09),1.31,2)
  arm(trunk[6],p(.51,4.39,1.34),p(1.63,4.92,1.83),1.21,0)
  arm(trunk[7],p(-.89,5.37,-1.05),p(-1.26,5.86,-1.88),1.18,0)
  panicle(trunk[8],.45,1.55,3)
 }
 zone=batch(T,env,colors,'溪畔 · 早杏',true)
 orchard()
 zone.done()
 const fall=mapleFall(env,11,-16)
 return tick=>{colors.advance(tick);fall(tick)}
}

// Folded maple blades and a thin petiole, with the same silhouette when
// viewed from either bank or from below. Far from this grove no uploads.
function mapleFall(env,x,z) {
 const {T,ground,mobile}=env,r=random(851012),y=ground(x,z)
 const pos=[0,0,.06],rgb=[.86,.54,.34],index=[]
 const edge=[[0,1.07],[.11,.62],[.28,.72],[.19,.28],[.69,.69],[.61,.41],
   [1,.43],[.51,.043],[.88,-.07],[.36,-.38],[.41,-.53],[.069,-.29],
   [.039,-.9],[-.035,-.91],[-.062,-.27],[-.51,-.5],[-.42,-.33],
   [-.87,-.092],[-.56,.018],[-.95,.46],[-.59,.44],[-.69,.65],
   [-.24,.32],[-.26,.74],[-.11,.6]]
 for(const [i,[u,v]] of edge.entries()){
  pos.push(u,v,Math.abs(u)*.36+.17*Math.sin(i*2.13))
  const k=(i===12||i===13) ? .38 : r()*.33+.67
  rgb.push(k,k*(.77+.21*v),k*.64)
  index.push(0,i+1,(i+1)%edge.length+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(index)
 const count=mobile?22:41
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const m=new T.InstancedMesh(g,mat,count)
 m.name='枫影 · 回旋的落叶'
 m.instanceMatrix.setUsage(T.DynamicDrawUsage)
 m.boundingSphere=new T.Sphere(new T.Vector3(x,y+3.5,z),10.6)
 const ink=new T.Color(),proxy=new T.Object3D()
 const notes=Array.from({length:count},(_,i)=>{
  const a=i*2.39996,d=1.2+2.6*r(),u=x+cos(a)*d-.89,v=z+sin(a)*d-.5
  const reach=.31+r()*1.35,drift=.91*r()-.35
  m.setColorAt(i,ink.set([0xffc035,0xffe36b,0xf58825,0xffce45][i%4]))
  return {u,v,w:y+4.12+r()*2.74,reach,drift,a,
   floor:ground(u+reach,v+drift)-.06,size:.055+.067*r(),speed:.086+.061*r(),phase:r()}
 })
 env.scene.add(m)
 return ({t,light,camera})=>{
  if((camera.position.x-x)**2+(camera.position.z-z)**2>42**2){m.visible=false;return}
  m.visible=true
  const day=light.sun
  mat.color.setRGB(.14+day*1.41,.19+day*1.17,.27+day*1.03)
  for(let i=0;i<count;i++){
   const {u,v,w,reach,drift,a,floor,size,speed,phase}=notes[i]
   const f=(phase+(env.reduced?0:t)*speed)%1,swirl=f*TAU*2.3+a
   const arc=4*f*(1-f)
   proxy.position.set(u+f*reach+.48*arc*sin(swirl),mix(w,floor,f)+.138*arc*sin(swirl*2),
    v+drift*f+.41*arc*cos(.77*swirl))
   proxy.rotation.set(swirl*1.8,a+swirl*.45,sin(swirl*1.6)+a)
   proxy.scale.setScalar(size*clamp(Math.min(f*7,(1-f)*12)))
   proxy.updateMatrix()
   m.setMatrixAt(i,proxy.matrix)
  }
  m.instanceMatrix.needsUpdate=true
 }
}

