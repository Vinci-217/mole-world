// Render in linear light. The world and its depth are the only full-resolution
// textures. Sky scattering and the bright pass share a quarter-size image.
// A flat plane contributes zero contact shade: opposite horizon slopes cancel.
import * as T from 'three'

const vertex=`
varying vec2 p;
void main(){ p=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.); }
`
const sampling=`
varying vec2 p;
uniform sampler2D world,zMap,airMap;
uniform vec2 pixel,clipZ,sun;
uniform float focal,strength,night,evening,aspect;
float distanceAt(vec2 q){
 float z=texture2D(zMap,q).x;
 return clipZ.x/(1.-z*clipZ.y);
}
float lumaV(vec3 c){return dot(c,vec3(.23,.67,.1));}
`
const shafts=sampling+`
vec3 glow(vec2 uv) {
 vec3 c=texture2D(world,uv).rgb;
 float y=max(lumaV(c),.61*max(max(c.r,c.g),c.b));
 return c*smoothstep(.40-.21*night,1.05-.49*night,y);
}
void main(){
 vec2 d=pixel*1.14;
 vec3 c=glow(p+d)+glow(p-d)+glow(p+vec2(d.x,-d.y))+glow(p+vec2(-d.x,d.y));
 float amt=0.;
 if(strength>.001){
  vec2 arm=sun-p;
  float range=length(arm*vec2(aspect,1.));
  float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  for(int i=0;i<STEPS;i++){
   float k=(float(i)+seed)/float(STEPS);
   float depth=distanceAt(p+arm*(.014+.69*k));
   amt+=smoothstep(12.,91.,depth)*(.65+.68*k);
  }
  amt*=strength*(1.-smoothstep(.04,1.03,range))/float(STEPS);
 }
 gl_FragColor=vec4(c*.20,amt);
}
`
const ambient=sampling+`
// World-space contact radii stay unchanged while walking and zooming.
// A neighbour beyond the local surface is not an occluder. Reject its
// opposite too so a distant mountain cannot draw a halo on a petal.
float valley(vec2 dir,float z,float px,float m){
 vec2 d=dir*px*pixel;
 vec2 h=z-vec2(distanceAt(p+d),distanceAt(p-d));
 float weight=1.-smoothstep(m*1.25,m*2.85,max(abs(h.x),abs(h.y)));
 vec2 slope=h*inversesqrt(h*h+vec2(dot(dir,dir)*m*m));
 return weight*clamp(slope.x+slope.y-.096,0.,1.);
}
float contact(float z){
 if(z>36.)return 0.;
 float radius=.157+.011*z;
 float px=clamp(radius*focal/z,4.2,29.);
 // Decorrelation breaks repeated silhouettes without temporal noise.
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 px*=.65+.62*jitter;
 float m=px*z/focal;
 float result=valley(vec2(.139,.064),z,px,m)
             +valley(vec2(-.104,.232),z,px,m)
             +valley(vec2(-.313,.17),z,px,m)
             +valley(vec2(.357,.476),z,px,m);
 #ifdef SWIFT
  return .113*result*(1.-smoothstep(20.,36.,z));
 #else
  result+=valley(vec2(.357,-.214),z,px,m)
         +valley(vec2(.692,.019),z,px,m)
         +valley(vec2(-.193,.849),z,px,m)
         +valley(vec2(.735,.673),z,px,m);
  return .071*result*(1.-smoothstep(20.,36.,z));
 #endif
}
void main(){
 float z=distanceAt(p);
 float scale=sqrt(min(1.,z*.025));
 gl_FragColor=vec4(contact(z),scale,0.,1.);
}`
const finish=sampling+`
// The bilateral upsample follows the shape of the ground, so ambient
// shading stays on the receiving surface and doesn't bleed over a boot.
uniform sampler2D valleys;
uniform vec2 stride;
vec2 crease(vec2 uv,float expected,float weight){
 vec2 rg=texture2D(valleys,uv).rg;
 float w=weight*(1.-smoothstep(.004,.016,abs(rg.g-expected)));
 return vec2(rg.r*w,w);
}
float underside(float z){
 if(z>=36.)return 0.;
 float expected=sqrt(z*.025);
 vec2 a=stride*vec2(.857,.493),b=vec2(-.493,.857)*stride;
 vec2 q=crease(p,expected,1.12)+crease(p+a,expected,.97)+crease(p-a,expected,.97)
       +crease(p+b,expected,.97)+crease(p-b,expected,.97);
 return q.x/(.21+q.y);
}
vec3 shoulder(vec3 c) {
 vec3 knee=vec3(.584);
 vec3 rest=max(c-knee,vec3(0.));
 return min(c,knee)+(1.-knee)*(1.-exp(-rest/(1.-knee)));
}
void main(){
 float z=distanceAt(p);
 vec3 c=texture2D(world,p).rgb;
 #ifdef SWIFT
  // The mobile target doesn't allocate a multisample buffer. Blend four
  // bilinear half-texel taps only on a high-contrast leaf, rope or hairline.
  vec2 o=pixel*.52;
  vec3 a=texture2D(world,p+o).rgb,b=texture2D(world,p-o).rgb;
  vec3 f=texture2D(world,p+vec2(o.x,-o.y)).rgb,g=texture2D(world,p+vec2(-o.x,o.y)).rgb;
  float edgeWidth=max(abs(lumaV(a-b)),abs(lumaV(f-g)));
  c=mix(c,.25*(a+b+f+g),.55*smoothstep(.035,.164,edgeWidth));
 #endif
 float ao=underside(z);
 c*=exp(-ao*vec3(1.42,1.32,1.22));
 float y=lumaV(c);
 // The coloured bounce lives in the low values. Keep the white rim of a
 // backlit blossom neutral instead of putting a warm filter over the frame.
 float shade=1.-smoothstep(.025,.38,y);
 c*=mix(vec3(1.048,1.042,1.004),vec3(.846,.954,1.107),shade);
 c+=vec3(.0012,.0038,.0064)*shade;
 c=mix(vec3(lumaV(c)),c,.944+.052*night);
 vec2 r=pixel*5.27;
 vec4 air=.28*texture2D(airMap,p);
 air+=.18*(texture2D(airMap,p+r)+texture2D(airMap,p-r)
          +texture2D(airMap,p+vec2(-r.x,r.y))+texture2D(airMap,p+vec2(r.x,-r.y)));
 vec3 halo=mix(vec3(1.,.748,.31),vec3(.24,.61,1.),night);
 halo=mix(halo,vec3(1.,.523,.162),evening);
 float depthWeight=.25+.75*smoothstep(1.,13.,z);
 float scatter=air.a*depthWeight*(1.-smoothstep(42.,112.,z));
 c+=halo*scatter*(.068+.06*evening);
 c+=air.rgb*(.101+.127*night);
 c+=c*(.003+.15*night);
 vec2 edge=p-.5;
 c*=1.-.146*smoothstep(.056,.57,dot(edge,edge));
 c=shoulder(max(c,vec3(0.)));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 // Just enough dither to keep a slowly moving evening sky from banding.
 float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 gl_FragColor.rgb+=(noise-.5)*(.8/255.);
}`

export function lens({renderer,scene,camera,light,mobile}){
 const gl=renderer.getContext()
 const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
 const slim=mobile||!hdr
 const depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
 const color=hdr?T.HalfFloatType:T.UnsignedByteType
 const samples=gl.getInternalformatParameter(gl.RENDERBUFFER,hdr?gl.RGBA16F:gl.RGBA8,gl.SAMPLES)
 const depthSamples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,gl.SAMPLES)
 const msaa=(!slim&&samples?.includes(4)&&depthSamples?.includes(4))?4:0
 const sceneImage=new T.WebGLRenderTarget(1,1,{depthTexture,type:color,samples:msaa})
 // On RGBA8 devices let the target encode/decode sRGB in hardware to
 // reserve additional precision for the dim end of the night palette.
 if(!hdr)sceneImage.texture.colorSpace=T.SRGBColorSpace
 const haze=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const valleyImage=new T.WebGLRenderTarget(1,1,{depthBuffer:false,format:T.RGFormat})
 // Detach Three's old disposal listeners when the context is lost.
 // Otherwise rotating the device after it recovers can delete stale GL handles.
 renderer.domElement.addEventListener('webglcontextlost',()=>{
  sceneImage.dispose();valleyImage.dispose();haze.dispose()
 })
 const uniforms={valleys:{value:valleyImage.texture},stride:{value:new T.Vector2()},world:{value:sceneImage.texture},zMap:{value:depthTexture},airMap:{value:haze.texture},
  pixel:{value:new T.Vector2()},clipZ:{value:new T.Vector2(camera.near,1-camera.near/camera.far)},
  sun:{value:new T.Vector2()},focal:{value:1},strength:{value:0},night:{value:0},evening:{value:0},aspect:{value:1}}
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const make=(fragmentShader,defines)=>new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader,defines,depthTest:false,depthWrite:false,toneMapped:false})
 const ambientPass=make(ambient,slim?{SWIFT:1}:{}),lightPass=make(shafts,{STEPS:slim?12:22}),grade=make(finish,!msaa?{SWIFT:1}:{})
 const image=new T.Mesh(geom,grade)
 image.frustumCulled=false
 const flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const source=new T.Vector3(),size=new T.Vector2()
 function resize(){
  const {x:w,y:h}=renderer.getDrawingBufferSize(size)
  sceneImage.setSize(w,h)
  haze.setSize(Math.max(1,w>>2),Math.max(1,h>>2))
  valleyImage.setSize(Math.max(1,w>>1),Math.max(1,h>>1))
  uniforms.stride.value.set(1/valleyImage.width,1/valleyImage.height)
  uniforms.pixel.value.set(1/w,1/h)
  uniforms.aspect.value=w/h
 }
 function draw(){
  source.copy(light.source).transformDirection(camera.matrixWorldInverse)
  const proj=camera.projectionMatrix.elements,front=Math.max(.01,-source.z)
  const x=.5+.5*proj[0]*source.x/front,y=.5+.5*proj[5]*source.y/front
  uniforms.sun.value.set(x,y)
  uniforms.strength.value=Math.max(0,Math.min(1,(.59-Math.max(Math.abs(x-.5),Math.abs(y-.5)))*7))*(1.-light.night*.74)*(source.z<0)
  uniforms.focal.value=proj[5]*sceneImage.height*.5
  uniforms.night.value=light.night;uniforms.evening.value=light.dusk
  renderer.setRenderTarget(sceneImage);renderer.render(scene,camera)
  image.material=ambientPass
  renderer.setRenderTarget(valleyImage);renderer.render(image,flat)
  image.material=lightPass
  renderer.setRenderTarget(haze);renderer.render(image,flat)
  image.material=grade
  renderer.setRenderTarget(null);renderer.render(image,flat)
 }
 return {draw,resize}
}
