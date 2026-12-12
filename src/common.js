import {random} from './layout.js'
// The four independent random channels are sampled through hardware filtering,
// not rehashed at every pixel. Different octave rotations prevent square tiling.
export function studio(env){
 const {T,light,scene,skyLight,sunLight,renderer}=env, seed=random(4936813)
 const bytes=Uint8Array.from({length:256*256*4},()=>seed()*256)
 const tex=new T.DataTexture(bytes,256,256,T.RGBAFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter
 tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
 const frame=env.frame={
  dustTex:{value:tex}, sunDir:{value:light.dir},sunColor:{value:light.color}, 
  airColor:{value:light.fog},skyColor:{value:light.sky},airTime:{value:0},
  sunFlux:{value:1},moonFlux:{value:0}, amber:{value:1},
  zenith:{value:skyLight.color},earth:{value:skyLight.groundColor},dreamAmount:{value:0},
  lum:{value:new T.Vector2(0,0)}
 }
 const tmp=new T.Color()
 const blend=(color,noon,eve,nite,a,n)=>{
  color.set(noon).lerp(tmp.set(eve),a).lerp(tmp.set(nite),n)
 }
 env.setSun = (time,phase)=>{
  const dir=light.dir,solar=Math.cos((phase-.5)*Math.PI*2)
  // The passing sun moves across the valley. Moonlight approaches from the
  // same quadrant at the start of night, avoiding a flipping shadow frustum.
  const night=1-dawn(-.34,.23,solar), e=1-dawn(.1,.86,Math.abs(solar))
  const angle=(phase-.5)*Math.PI*1.85
  // The key travels outside the gate, raking across the south-facing
  // limestone. Night reflection comes from the opposite side of the creek.
  dir.set(Math.sin(angle),.22+1.15*Math.max(0,solar)+.31*night,.715-.20*solar).normalize()
  if(night>.7)dir.lerp(tmpDir,dawn(.7,1,night)).normalize()
  light.phase=phase;light.sun=1-night;light.night=night;light.wind=.57+Math.sin(time*.31)*.12+.1*Math.sin(time*.76)
  blend(light.fog,0x9accf8,0xa6c9ec,0x18305b,e,night)
  blend(light.color,0xfff5dd,0xffd694,0x97c9ff,e,night)
  blend(light.sky,0x147ceb,0x2f76db,0x051332,e,night)
  blend(skyLight.color,0xb4d8ff,0xabcafa,0x7dbdff,e,night)
  blend(skyLight.groundColor,0xcaa989,0xbda488,0x5f7192,e,night)
  const spell=frame.dreamAmount.value
  light.fog.lerp(tmp.set(0x334268),spell*.91)
  light.sky.lerp(tmp.set(0x182e64),spell*.81)
  light.color.lerp(tmp.set(0xaad9ff),spell*.55)
  skyLight.color.lerp(tmp.set(0x9ecaff),spell*.66)
  skyLight.groundColor.lerp(tmp.set(0x8d6278),spell*.53)
  sunLight.color.copy(light.color)
  sunLight.intensity=3.54+1.26*e-night*(2.70+1.26*e)
  skyLight.intensity=1.29-.18*e-night*.53
  sunLight.intensity+=.48*spell;skyLight.intensity+=.13*spell
  scene.fog.color.copy(light.fog)
  scene.fog.density=.0033+e*.00040+night*.00165
  renderer.toneMappingExposure=1.075+.105*night+.035*e+.09*spell
  frame.sunFlux.value=1-night;frame.moonFlux.value=night;frame.amber.value=e
  frame.airTime.value=time;frame.lum.value.set(skyLight.intensity/Math.PI,sunLight.intensity/Math.PI)
 }
 const tmpDir=new T.Vector3(.115,.288,-.938).normalize()
 function dawn(a,b,x){const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k)}
}
// Work on linear radiance before the browser's sRGB transfer function.
// This goes through Three's tone mapper, not the CSS canvas. Thus mirrors
// stay linear, and the PNG camera and the visitor see the same colours.
export function grade(T,renderer){
 const key='vec3 CustomToneMapping( vec3 color ) { return color; }'
 const grade=`
 vec3 CustomToneMapping(vec3 color) {
  vec3 c=max(vec3(0.),color)*toneMappingExposure;
  float y=dot(c,vec3(.2126,.7152,.0722));
  // Keep whites neutral and preserve the red/blue pigment in flowers.
  float vivid=(max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))/max(.021,y);
  float amount=.15-.11*smoothstep(.4,1.94,vivid);
  c=max(vec3(.0002),mix(vec3(y),c,1.+amount));
  // Dye the toe cool, not black. Warmth is supplied by actual lighting.
  c*=mix(vec3(.83,.975,1.09),vec3(1.022,1.008,.99),smoothstep(.012,.27,y));
  c*=.78+.35*smoothstep(.017,.32,y);
  c+=vec3(.0005,.0014,.0031)*(1.-smoothstep(.004,.08,y));
  // One compressive shoulder across channels rather than clipping each.
  float high=max(c.r,max(c.g,c.b));
  if(high>.755){
    float h=high-.755;
    float roll=1.-.245/(1.+h*5.);
    c*=roll/high;
    c=mix(c,vec3(roll),.45*h/(1.9+h));
  }
  return c;
 }
 `
 const chunks=T.ShaderChunk
 chunks.tonemapping_pars_fragment=chunks.tonemapping_pars_fragment.replace(key,grade)
 renderer.toneMapping=T.CustomToneMapping
}
export const air=`
uniform sampler2D dustTex;
uniform vec3 sunDir, sunColor, airColor, skyColor, zenith, earth;
uniform vec2 lum;
uniform float sunFlux, moonFlux, amber, airTime, dreamAmount;
float sqr(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
mat2 twirl=mat2(.808,-.589,.589,.808);
vec4 dn(vec2 p){return texture2D(dustTex,p/256.0);}
float mist(vec2 p){
 return dot(vec4(dn(p).r,dn(twirl*p*2.06).g,dn(twirl*twirl*p*4.28).b,dn(p*8.85).a),vec4(.51,.28,.142,.068));
}
float rough(vec2 p){
 vec2 s=p*2.06;
 return dot(vec3(dn(p).r,dn(twirl*s).g,dn(s*2.14).b),vec3(.55,.3,.15));
}
vec3 highHaze(vec3 ray){
 float rise=smoothstep(-.06,.62,ray.y);
 float facing=sat(dot(ray,sunDir));
 return mix(airColor,skyColor,.16+rise*.8)+sunColor*(.23-.213*moonFlux)*pow(facing,8.)*(1.-rise*.42);
}
vec3 horizon(vec3 color,vec3 pos){
 vec3 delta=pos-cameraPosition,ray=normalize(delta);
 float distance=length(delta);
 float altitude=smoothstep(4.,46.,pos.y);
 float opticalDepth=max(0.,distance-23.)*(.00203+.00016*amber+.0008*moonFlux);
 float base=exp(-opticalDepth*(1.17-.29*altitude));
 vec3 tint=mix(highHaze(ray),skyColor,.42+.20*altitude);
 return mix(tint,color,sat(base));
}
`
export const outColor=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`

