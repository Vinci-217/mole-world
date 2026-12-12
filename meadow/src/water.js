import * as T from 'three'
import {river,breadth,bridges,waterLevel,waterDistance,smooth} from './layout.js'

const {abs,sin,cos,min,max,PI}=Math

// Render the actual valley from the reflected eye. Clip at the waterline:
// otherwise the reverse side of the riverbed would obscure the reflection.
// Same oblique projection as Three.js Reflector (Eric Lengyel's near plane).
function poolMirror(scene,camera,dome,mobile,water,uniforms){
 const mirror=new T.PerspectiveCamera(),target=new T.WebGLRenderTarget(1,1)
 target.texture.name='桥下 · 倒影'
 const forward=new T.Vector3(),look=new T.Vector3(),view=new T.Matrix4()
 const cp=new T.Vector4(),corner=new T.Vector4(),plane=new T.Plane()
 const saved=new T.Vector3(),oldEye=new T.Vector3(1e3,1e3,1e3),oldView=new T.Quaternion()
 const frustum=new T.Frustum(),boxes=[],hidden=[]
 for(let i=-80;i<80;i+=4){
  const box=new T.Box3()
  for(let z=i;z<=i+4;z++){
   const center=river(z),width=breadth(z)
   box.expandByPoint(new T.Vector3(center-width-.03,waterLevel-.01,z))
   box.expandByPoint(new T.Vector3(center+width+.03,waterLevel+.01,z))
  }
  boxes.push(box)
 }
 let last=-100,lighting=-1,zoom=-1
 function hide(obj){
  obj.visible=false;hidden.push(obj)
 }

 // World batches contain many hills, trees and garden props in one draw.
 // Their single enclosing sphere would submit the entire valley twice. Keep
 // the actual attribute buffers; only assemble a short, reusable mirror
 // index for 80-triangle runs that intersect the reflected camera's frustum.
 const proxies=new Map(),swapped=[],check=new T.Frustum(),objectView=new T.Matrix4()
 function buildProxy(source){
  const indices=source.index.array,pos=source.attributes.position.array
  const mesh=new T.BufferGeometry(),runs=[]
  for(const key in source.attributes)mesh.setAttribute(key,source.attributes[key])
  mesh.setIndex(new T.BufferAttribute(new indices.constructor(indices.length),1).setUsage(T.DynamicDrawUsage))
  mesh.boundingSphere=source.boundingSphere
  for(let start=0;start<indices.length;start+=240){
   const span=indices.subarray(start,start+240),box=new T.Box3()
   for(let j=0;j<span.length;j++)box.expandByPoint(look.fromArray(pos,span[j]*3))
   runs.push({span,box:box.expandByScalar(.35)})
  }
  return {mesh,runs}
 }
 function reflectedBatch(obj){
  const source=obj.geometry
  if(!source?.index||source.index.count<24000||obj.isInstancedMesh||!obj.isMesh||
    source.attributes.position.isInterleavedBufferAttribute||source.attributes.position.itemSize!==3||
    source.groups.length||source.drawRange.count!==Infinity)return
  objectView.multiplyMatrices(uniforms.projectWater.value,obj.matrixWorld)
  check.setFromProjectionMatrix(objectView)
  if(source.boundingSphere&&!check.intersectsSphere(source.boundingSphere)){hide(obj);return}
  let entry=proxies.get(source)
  if(!entry){entry=buildProxy(source);proxies.set(source,entry)}
  const {mesh,runs}=entry,index=mesh.index
  let count=0
  for(const {span,box} of runs){
   if(!check.intersectsBox(box))continue
   index.array.set(span,count);count+=span.length
  }
  if(!count){hide(obj);return}
  if(count===source.index.count)return
  index.clearUpdateRanges();index.addUpdateRange(0,count);index.needsUpdate=true
  mesh.setDrawRange(0,count)
  swapped.push(obj,source);obj.geometry=mesh
 }
 function filter(obj){
  // The soil carries the far-flower colour atlas. Don't send hundreds of
  // thousands of sub-pixel grass triangles or lens splashes a second time.
  if(obj.isPoints||obj.geometry?.attributes?.wingBeat||obj.material?.blending===T.AdditiveBlending||
   (obj.isInstancedMesh&&obj.name.startsWith('瓣叶 ')&&!/ · (bank|edge|hero)$/.test(obj.name)))hide(obj)
  else reflectedBatch(obj)
 }
 const visible=box=>frustum.intersectsBox(box)
 let surface
 function invalidate(){
  last=-100;lighting=-1;zoom=-1
  target.dispose();uniforms.reflection.value=null
 }
 water.onBeforeRender=(renderer,world,cam)=>{
  if(cam!==camera||world!==scene)return
  if(!surface){
   surface=renderer.domElement;surface.addEventListener('webglcontextlost',invalidate)
  }
  const eye=camera.position,d=max(waterDistance(eye.x,eye.z),eye.y-waterLevel)
  uniforms.strength.value=0
  if(eye.y<=waterLevel||d>=17)return
  frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  if(!boxes.some(visible))return
  uniforms.strength.value=smooth(17,7,d)
  const {width,height}=renderer.domElement,factor=min(1,(mobile?384:704)/max(width,height))
  const w=max(1,Math.round(width*factor)),h=max(1,Math.round(height*factor))
  const delta=eye.distanceToSquared(oldEye),rot=1-abs(oldView.dot(camera.quaternion))
  const t=uniforms.t.value,lit=uniforms.day.value+uniforms.dusk.value*.43
  // Reproject the previous capture between updates. True reflection rays
  // barely change under small rotations; a 12% overscan covers the edges.
  const delay=delta>.005||rot>.00008||abs(lighting-lit)>.018?(mobile?.083:.047):mobile?.32:.185
  if(t-last<delay&&delta<.18&&rot<.00065&&abs(lighting-lit)<.054&&
     camera.fov===zoom&&w===target.width&&h===target.height)return
  if(w!==target.width||h!==target.height)target.setSize(w,h)
  camera.getWorldDirection(forward);forward.y*=-1
  mirror.position.copy(eye);mirror.position.y=2*waterLevel-eye.y
  mirror.up.set(0,1,0).applyQuaternion(camera.quaternion);mirror.up.y*=-1
  mirror.lookAt(look.copy(mirror.position).add(forward))
  mirror.far=camera.far;mirror.near=camera.near;mirror.updateMatrixWorld()
  const p=mirror.projectionMatrix.copy(camera.projectionMatrix),e=p.elements
  e[0]/=1.12;e[5]/=1.12
  plane.setComponents(0,1,0,-waterLevel+.009).applyMatrix4(mirror.matrixWorldInverse)
  cp.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
  corner.set((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14])
  const proj=cp.dot(corner)
  if(proj<.0001){uniforms.strength.value=0;return}
  cp.multiplyScalar(2/proj)
  e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1;e[14]=cp.w
  mirror.projectionMatrixInverse.copy(p).invert()
  uniforms.projectWater.value.multiplyMatrices(p,mirror.matrixWorldInverse)
  const previous=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate,xr=renderer.xr.enabled
  try{
   saved.copy(dome.position);dome.position.copy(mirror.position)
   hide(water);scene.traverseVisible(filter)
   renderer.xr.enabled=false;renderer.shadowMap.autoUpdate=false
   renderer.setRenderTarget(target);renderer.state.buffers.depth.setMask(true)
   if(!renderer.autoClear)renderer.clear()
   renderer.render(scene,mirror)
   uniforms.reflection.value=target.texture
   last=t;lighting=lit;zoom=camera.fov;oldEye.copy(eye);oldView.copy(camera.quaternion)
  }finally{
   renderer.setRenderTarget(previous);renderer.xr.enabled=xr;renderer.shadowMap.autoUpdate=auto
   if(camera.viewport)renderer.state.viewport(camera.viewport)
   dome.position.copy(saved);dome.updateMatrixWorld()
   for(const o of hidden)o.visible=true
   hidden.length=0
   for(let i=0;i<swapped.length;i+=2)swapped[i].geometry=swapped[i+1]
   swapped.length=0
  }
 }
 water.material.addEventListener('dispose',()=>{
  surface?.removeEventListener('webglcontextlost',invalidate)
  target.dispose();for(const {mesh} of proxies.values())mesh.dispose();proxies.clear()
 })
}

const surfaceVertex=`
 uniform mat4 projectWater;
 varying vec3 vWorld;
 varying vec2 vChannel;
 varying vec3 vProjected;
 #include <common>
 #include <shadowmap_pars_vertex>
 void main(){
  vec4 worldPosition=vec4(position,1.);
  vChannel=uv;
  vWorld=position;
  vProjected=(projectWater*worldPosition).xyw;
  vec3 transformedNormal=normalMatrix*normal;
  #include <shadowmap_vertex>
  gl_Position=projectionMatrix*modelViewMatrix*worldPosition;
 }`
const surfaceFragment=`
 varying vec3 vWorld;
 varying vec2 vChannel;
 varying vec3 vProjected;
 uniform sampler2D reflection;
 uniform float t,day,dusk,night,strength;
 uniform vec3 source,haze;
 #include <common>
 #include <packing>
 #include <bsdfs>
 #include <lights_pars_begin>
 #include <shadowmap_pars_fragment>
 #include <shadowmask_pars_fragment>
 float mark(float x,float width){
  float aa=max(.0001,fwidth(x)*.57);
  return (1.-smoothstep(max(0.,width-aa),width+aa,abs(x)))*min(1.,width*1.7/aa);
 }
 float hash(vec2 p){
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
 }

 // The small shoal lives below the specular layer. A spine wave grows into
 // a forked tail; paired fins and a few pigment dabs keep it legible close up.
 uniform vec4 school[5];
 uniform vec4 bridges[3],willow[2];
 float shape(vec2 local,vec2 radius,float aa){
  return 1.-smoothstep(1.-aa,1.+aa,length(local/radius));
 }
 vec3 koi(vec3 bed,vec2 dp,vec2 direction,float phase,float aa){
  vec2 q=vec2(dot(dp,direction),dot(dp,vec2(-direction.y,direction.x)));
  q*=1.+.28*cos(phase*.51);
  float tail=clamp((.29-q.x)*1.54,0.,1.36);
  float stroke=sin(t*4.47+phase+5.33*q.x);
  q.y-=.054*tail*tail*stroke;
  float r=aa*11.;
  float dark=shape(q+vec2(.031,-.069),vec2(.35,.121),.48+r);
  vec3 ink=bed*(1.-dark*.28);
  vec2 s=vec2(q.x,abs(q.y));
  float fins=shape(vec2(s.x+.055+.92*(s.y-.113),s.y-.113),vec2(.064,.081),.16+r);
  float vane=shape(vec2(s.x+.397,s.y-.049+.36*(s.x+.397)),vec2(.117,.037),.29+r);
  float body=shape(q,vec2(.313,.098*clamp(1.04+q.x*1.85,.40,1.35)),.09+r);
  vec3 pearl=vec3(.83,.81,.56),scarlet=vec3(.76,.126,.041);
  vec3 scale=phase<2.?pearl:phase<5.?vec3(.91,.54,.115):vec3(.035,.16,.139);
  float signet=shape(q-vec2(.199,.024),vec2(.081,.08),.22+r);
  signet+=shape(q+vec2(.07,-.051),vec2(.12,.093),.32+r);
  signet+=shape(q+vec2(.17,.07),vec2(.071,.074),.23+r);
  scale=mix(scale,phase<2.?scarlet:pearl,clamp(signet,0.,1.));
  scale*=1.-.31*smoothstep(.018,.11,s.y);
  scale+=vec3(.19,.23,.19)*shape(q-vec2(.065,.001),vec2(.15,.012),.51+r);
  scale*=1.-.84*shape(s-vec2(.212,.061),vec2(.014,.012),.51+r);
  vec3 fin=mix(pearl,scale,.36);
  ink=mix(ink,fin,max(fins,vane)*.62);
  return mix(ink,scale,.89*body);
 }
 void main(){
  vec2 p=vWorld.xz;
  vec3 ray=cameraPosition-vWorld;
  float dist=length(ray),near=1.-smoothstep(9.,26.,dist);
  vec3 eye=ray/max(dist,.001);
  float shore=vChannel.y-abs(vChannel.x);
  float sun=getShadowMask();
  vec2 flow=vec2(vChannel.x,p.y);
  vec2 broad=vec2(sin(2.2*flow.y+1.7*flow.x-1.33*t+.57*cos(p.y*3.4)),
                  cos(flow.y*4.1-.85*flow.x-1.67*t+.9*sin(p.x*3.35+t)));
  vec2 rip=vec2(sin(9.25*p.x-5.6*p.y+2.7*t+broad.x),cos(6.95*p.x+10.3*p.y-2.6*t+broad.y));
  vec2 grain=vec2(cos(p.y*19.5-3.17*t+.64*rip.x+p.x*5.77),sin(p.x*15.3-p.y*9.6+t*3.48+rip.y));
  vec2 slope=.054*broad+.036*rip+.022*grain*near;
  float glow=smoothstep(.25,1.,sun);
  float face=clamp(dot(eye,normalize(vec3(slope.x,1.,slope.y))),0.,1.);
  float fresnel=pow(1.-face,2.65);
  // Pale moss-green shallows grade into mineral jade in the deep channel.
  float shallow=1.-smoothstep(.06,1.8,shore+.05*broad.y);
  float clouds=.51+.19*sin(p.y*2.3-1.2*p.x+sin(p.y))+.12*broad.x+.08*rip.x;
  vec3 bed=mix(vec3(.008,.175,.218),vec3(.034,.47,.418),clouds);
  bed=mix(bed,vec3(.235,.60,.405),shallow);
  if(near>.001){
   vec2 uv=p+vec2(.096*broad.y,.075*broad.x)+rip*.016;
   float lightA=sin(uv.x*9.45+sin(uv.y*7.44+t*.57)+t*.79);
   float lightB=cos(uv.y*7.85+sin(uv.x*6.21-t*.51)-.49*t);
   float caustic=pow(max(0.,1.-abs(lightA-lightB)*.98),7.);
   // Low-contrast bed gravel only in ankle-deep water.
   vec2 rock=uv*vec2(4.2,5.9),cell=floor(rock);
   float seed=hash(cell);
   vec2 chip=fract(rock)-.5-.16*sin(vec2(44.,55.)*seed);
   float fleck=1.-smoothstep(.07,.29,length(chip));
   bed+=near*(caustic*vec3(.064,.112,.093)*(.24+.76*glow)+shallow*fleck*(seed-.53)*.18);
  }

  float ripple=0.;
  float pix=max(.001,.45*length(fwidth(p)));
  // Only evaluate fish in the two clear pools immediately around the bridge.
  if(near>.0&&p.y>16.&&p.y<34.){
   vec3 painted=bed;
   for(int i=0;i<5;i++){
    vec4 fish=school[i];
    vec2 dp=p-fish.xy;
    if(dot(dp,dp)<.705){
     float seed=float(i)*2.37+.08;
     painted=koi(painted,dp+.077*slope,fish.zw,seed,pix);
     float age=fract(t*.188+seed*.11);
     vec2 head=dp-fish.zw*(.246-.44*age);
     float front=length(head)+.011*broad.x-.053-.53*age;
     ripple+=max(0.,1.-abs(front)/(.009+pix))*pow(1.-age,2.)*.72;
     ripple+=max(0.,1.-abs(front+.097)/(.007+pix))*pow(1.-age,2.)*.45;
    }
   }
   bed=mix(bed,painted,near*(.72+.23*day));
   // Two willow tips land upstream and downstream. Match the trajectories
   // and world clock of field-fx.js, not the camera's simulation framerate.
   for(int i=0;i<2;i++){
    vec4 drop=willow[i];
    float age=mod(t-drop.w,drop.z);
    if(age<2.1){
     float radius=length(p-drop.xy)+.018*broad.x-.28*age;
     float a=1.-smoothstep(.0,2.1,age);
     ripple+=a*.83*max(0.,1.-abs(radius)/(.015+pix));
     ripple+=a*.53*max(0.,1.-abs(radius+.112)/(.013+pix));
    }
   }
  }
  // Ripples wrap around the exact piling spacing of each footbridge.
  for(int j=0;j<3;j++){
   vec4 crossing=bridges[j];
   float v=abs(p.y-crossing.y)-crossing.w;
   if(abs(v)<.89){
    float u=p.x-crossing.x;
    vec2 pole=vec2(u-crossing.z*floor(u/crossing.z+.5),v);
    float r=length(pole*vec2(1.,.71))+.008*grain.y;
    float wave=fract(.53*t+crossing.x*.7+floor(u/crossing.z+.5)*.9);
    float f=r-.09-wave*.533;
    float archer=max(0.,1.-abs(f)/(.019+pix));
    ripple+=archer*(1.-wave)*.87+max(0.,1.-abs(r-.13)/(.029+pix))*.55;
    bed*=.51+.49*smoothstep(.113,.426,r);
   }
  }
  float beneath=1.-smoothstep(1.32,2.14,min(abs(p.y-24.),min(abs(p.y+24.),abs(p.y-5.))));
  float occlusion=(1.-.29*beneath)*(.63+.37*smoothstep(-.03,.49,shore))*(.58+.42*sun);
  vec3 tone=mix(vec3(.09,.25,.47),vec3(1.),day)*mix(vec3(1.),vec3(1.10,.81,.77),dusk);
  bed*=occlusion*tone;
  vec3 reflected=haze*vec3(.54,.81,.88);
  float factor=.06+.33*fresnel;
  if(strength>.001&&vProjected.z>.015){
   vec2 uv=.5+.5*vProjected.xy/vProjected.z;
   vec2 edge=min(uv,1.-uv);
   float valid=strength*smoothstep(.0,.045,min(edge.x,edge.y));
   vec2 distortion=vec2(slope.x*.048,slope.y*.092)*(.68+.41*near);
   vec3 sampleColor=texture2D(reflection,clamp(uv+distortion,.001,.999)).rgb;
   reflected=mix(reflected,sampleColor*vec3(.93,.98,1.02),valid);
   factor=mix(factor,.33+.60*fresnel,valid);
  }
  vec3 col=mix(bed,reflected,clamp(factor,.0,.88));
  // Small broken seams at play between the stones. Direction of the
  // second curve travels out toward the bank instead of pulsing in place.
  float curl=shore+.05*broad.x+.025*rip.y;
  float softBand=.47+.23*sin(p.y*3.7+p.x*4.31+t)+.21*broad.y;
  float rim=mark(curl-.119,.027)*(.36+.64*softBand);
  rim+=mark(curl-.314-.088*sin(4.4*p.y-1.58*t+p.x),.015)*smoothstep(.43,.83,softBand);
  vec3 lace=mix(vec3(.23,.68,.95),vec3(.97,1.,.85),day);
  float line=smoothstep(.845,1.03,(broad.y*.39+rip.x*.41+grain.x*.33))*(.61+.39*sin(p.y*11.+p.x*3.1+1.35*t));
  float spec=pow(max(0.,dot(normalize(vec3(slope.x,1.,slope.y)),normalize(source+eye))),256.);
  col=mix(col,lace,min(.76,.8*rim*near+.23*line+ripple*near)*(.43+.57*sun)*(.54+.46*day));
  col+=haze*(.81*spec+.11*pow(max(0.,dot(source,reflect(-eye,vec3(0.,1.,0.)))),22.))*sun;
  col=mix(col,haze,.73*smoothstep(22.,95.,dist));
  gl_FragColor=vec4(max(vec3(0.),col),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`


// Directional, depth-tested glints and a small fan of actual ballistic
// droplets leaving the wheel. One point pass; no texture/sprite requests.
function waterDust(scene,camera,mobile,uniforms){
 const geometry=new T.BufferGeometry(),pos=[],seeds=[]
 let state=907
 function rand(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 for(let i=0;i<(mobile?182:312);i++){
  const z=i%3===0?(rand()-.5)*104:i%3===1?24+(rand()-.5)*19:-13+(rand()-.5)*17
  if([24,5,-24].some(b=>abs(z-b)<1.53))continue
  const x=river(z)+(2*rand()-1)*(breadth(z)-.37)
  pos.push(x,waterLevel+.024,z);seeds.push(rand(),rand(),rand(),0)
 }
 for(let i=0;i<(mobile?26:56);i++){
  pos.push(-36.84+.78*rand(),waterLevel+.04,-13.87+.72*rand())
  seeds.push(rand(),rand(),rand(),1)
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('seed',new T.Float32BufferAttribute(seeds,4))
 const scale={value:640}
 const mat=new T.ShaderMaterial({
  depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  uniforms:{t:uniforms.t,day:uniforms.day,dusk:uniforms.dusk,scale},
  vertexShader:`
   attribute vec4 seed;
   uniform float t,scale;
   varying vec2 v;
   void main(){
    vec3 p=position;
    float size,weight;
    if(seed.w<.5){
     float timer=t*(.86+seed.z*.87)+seed.x*12.56;
     weight=pow(max(0.,cos(timer)),17.)*(.38+.62*seed.y);
     p.z+=.115*sin(.68*t+seed.z*16.);
     size=(.12+.17*seed.z)*(.26+.74*weight);
    }else{
     float age=fract(t*(1.1+seed.z*.77)+seed.x);
     p.y+=4.*age*(1.-age)*(.12+.44*seed.y);
     p.z+=age*(.24+.48*seed.x);
     p.x+=age*(.05+.58*seed.z);
     size=.022+.033*seed.y;
     weight=(1.-age*age)*(.62+seed.x*.36);
    }
    vec4 mv=modelViewMatrix*vec4(p,1.);
    weight*=1.-smoothstep(13.,27.,length(mv.xyz));
    v=vec2(weight,seed.w);
    gl_PointSize=clamp(scale*size/max(.25,-mv.z),1.,31.);
    gl_Position=projectionMatrix*mv;
    if(weight<.016)gl_Position=vec4(2.,2.,2.,1.);
   }`,
  fragmentShader:`
   varying vec2 v;
   uniform float day,dusk;
   void main(){
    vec2 p=2.*gl_PointCoord-1.;
    float d=dot(p,p);
    if(d>1.)discard;
    float glow=exp(-3.8*d);
    if(v.y<.5){
     glow=.36*glow+1.8*exp(-34.*d);
     glow+=exp(-42.*abs(p.x*p.y))*(1.-d)*1.29;
    }
    vec3 light=mix(vec3(.31,.64,1.),vec3(1.,.965,.79),day);
    light=mix(light,vec3(1.,.62,.27),dusk*.65);
    gl_FragColor=vec4(light*glow,v.x*(.68+.32*day));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const points=new T.Points(geometry,mat);points.name='落水珠与碎银';points.renderOrder=8
 points.onBeforeRender=r=>{scale.value=r.domElement.height*.5*camera.projectionMatrix.elements[5]}
 scene.add(points)
}

export function blue(scene,camera,dome,source,mobile){
 // vChannel carries signed distance from the moving centre line and the
 // actual half-width used by the terrain, lily pads and bridge crossings.
 const geo=new T.PlaneGeometry(2,160,8,400)
 const {position,uv}=geo.attributes
 for(let i=0;i<position.count;i++){
  const z=-position.getY(i),w=breadth(z),x=position.getX(i)*(w+.61)
  position.setXYZ(i,x+river(z),waterLevel,z);uv.setXY(i,x,w)
 }
 geo.computeVertexNormals()
 const loops=[[26.8,-.08,.77,1.67,1.54,.36],[28.5,-.55,1.07,1.72,.61,.30],
  [30.06,.3,1.33,2.31,2.12,.27],[20.64,.12,.89,1.18,1.12,.53],[19.22,-.16,1.15,.93,.88,.4]]
 const uniforms={
  school:{value:loops.map(()=>new T.Vector4())},
  bridges:{value:bridges.map(([,z])=>new T.Vector4(river(z),z,(breadth(z)+2.64-(z===24?.172:0))/3,z===24?1.278:1.29))},
  willow:{value:[[20.36,8.3,1.85],[28.93,11.2,4.56]].map(([z,cycle,hit])=>new T.Vector4(river(z)-breadth(z)+.77,z,cycle,hit))},
  ...T.UniformsUtils.clone(T.UniformsLib.lights),
  t:{value:0},day:{value:1},night:{value:0},dusk:{value:0},
  source:{value:source},haze:{value:new T.Color()},
  reflection:{value:null},projectWater:{value:new T.Matrix4()},strength:{value:0}
 }
 const material=new T.ShaderMaterial({
  name:'溪石、岸沫与镜中花',uniforms,lights:true,
  vertexShader:surfaceVertex,fragmentShader:surfaceFragment
 })
 const water=new T.Mesh(geo,material)
 water.name='浅水桥 · 碧溪';water.receiveShadow=true;water.renderOrder=3
 scene.add(water)
 poolMirror(scene,camera,dome,mobile,water,uniforms)
 waterDust(scene,camera,mobile,uniforms)
 return ({t,sun,night,light})=>{
  const a=uniforms.school.value
  for(let i=0;i<a.length;i++){
   const [z0,x0,h,w,phase,speed]=loops[i]
   const q=phase+t*speed,z=z0+h*sin(q),x=river(z)+x0+w*cos(q)
   const dz=h*cos(q),dx=-w*sin(q)+dz*(river(z+.02)-river(z-.02))*25
   const d=Math.hypot(dx,dz)
   a[i].set(x,z,dx/d,dz/d)
  }

  uniforms.t.value=t;uniforms.day.value=sun;uniforms.night.value=night
  uniforms.dusk.value=light.dusk;uniforms.haze.value.copy(light.haze)
 }
}


// The pads share the scene's double-sided leaf batch. Their V-notch,
// raised ribs and folded petals are real geometry, also visible in the mirror.
export function lily(batch,x,z,r,green,spin,bloom,small){
 const leaf=new T.Color(green),rib=leaf.clone().lerp(new T.Color(0xb7cb57),.31)
 const at=(u,y,v)=>new T.Vector3(x+u,waterLevel+y,z+v)
 const ribs=[],first=batch.p.length/3,steps=28,radial=[.001,.32,.76,.948,1,.997]
 const cut=.085+.073*(.5+.5*sin(x))
 for(let j=0;j<=steps;j++){
  const a=spin+cut+(PI*2-2*cut)*j/steps,c=cos(a),s=sin(a)
  const w=r*(1+.044*sin(3*a+z)+.017*cos(7*a+x)+.022*(j%2))
  const curl=.019+.014*sin(4*a+x)+.019*cos(3*a+z)
  let prev
  for(let k=0;k<radial.length;k++){
   const t=radial[k],d=w*t,h=k===5?.002:.008+r*(.034*t+.017*t*t+curl*t*t*t)
   const p=at(c*d,h,s*d*.89),n=new T.Vector3(-c*t*.13,1,-s*t*.13).normalize()
   const shade=.75+.22*t+.045*sin(7*a+x)+(j%2?.066:0)
   const a0=first+j*radial.length+k,b=a0-radial.length
   batch.vertex(p,n,k===4?rib:leaf,k===5?.51:shade)
   if(j&&k)batch.i.push(b-1,a0-1,a0,b-1,a0,b)
   if(j%2===0&&j>0&&j<steps&&k>0&&k<4){
    const t0=radial[k-1],dx=-s*.008*r,dz=c*.008*r
    const q0=prev.clone();q0.y+=.002
    const q1=p.clone();q1.y+=.002
    ribs.push([q0,q1,dx,dz,n,t0])
   }
   prev=p
  }
 }
 for(const [a,b,dx,dz,n,t0] of ribs){
  const i=batch.p.length/3
  batch.vertex(a,n,rib,.91);batch.vertex(b,n,rib)
  batch.vertex(a.clone().add(new T.Vector3(dx*(1-t0),0,dz*(1-t0))),n,rib,.84)
  batch.vertex(b.clone().add(new T.Vector3(dx*(.84-t0),0,dz*(.84-t0))),n,rib,.94)
  batch.i.push(i,i+2,i+1,i+1,i+2,i+3)
 }
 if(!bloom)return
 const k=Math.min(1.09,.51+1.36*r)
 const base=new T.Color(0xe0a538),tip=new T.Color(0xfff9dc),ivory=new T.Color(0xfffef4)
 const flowerBase=.03
 for(let row=0;row<3;row++){
  const count=9-2*row,length=k*(.217-.053*row),height=k*(.076+.056*row)
  for(let j=0;j<count;j++){
   const a=j*PI*2/count+spin+row*.93,c=cos(a),s=sin(a)
   const start=batch.p.length/3
   for(let t=0;t<=3;t++){
    const u=t/3,w=k*[.009,.052,.052,.002][t]*(1-.12*row)
    const d=.021+u*length,h=flowerBase+u*height+.028*sin(u*PI)+.012*cos(a)*u
    const color=t===0?base:t===3?tip:ivory
    for(let i=-1;i<=1;i++){
     const n=new T.Vector3(-c*height-s*i*.015,length*.88,-s*height+c*i*.015).normalize()
     batch.vertex(at(c*d-s*w*i,h+(1-abs(i))*.011*sin(u*PI),s*d+c*w*i),n,color,1-.07*abs(i))
     if(t&&i>-1){
      const p=start+t*3+i+1
      batch.i.push(p-4,p-3,p,p-4,p,p-1)
     }
    }
   }
  }
 }
 batch.egg(at(0,.103,0),new T.Vector3(.058,.062,.058),0xf3ba3c,null,small)
}

