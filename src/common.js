import {random} from './layout.js'
// The four independent random channels are sampled through hardware filtering,
// not rehashed at every pixel. Different octave rotations prevent square tiling.
export function studio(env){
 const {T,light,scene,skyLight,sunLight}=env, seed=random(4936813)
 const bytes=Uint8Array.from({length:256*256*4},()=>seed()*256)
 const tex=new T.DataTexture(bytes,256,256,T.RGBAFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter
 tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
 const frame=env.frame={
  dustTex:{value:tex}, sunDir:{value:light.dir},sunColor:{value:light.color}, 
  airColor:{value:light.fog},skyColor:{value:light.sky},airTime:{value:0},
  sunFlux:{value:1},moonFlux:{value:0}, amber:{value:1},
  zenith:{value:skyLight.color},earth:{value:skyLight.groundColor},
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
  dir.set(-Math.sin(angle),.13+.99*Math.max(0,solar)+.3*night,-.54-.4*e).normalize()
  if(night>.7)dir.lerp(tmpDir,dawn(.7,1,night)).normalize()
  light.phase=phase;light.sun=1-night;light.night=night;light.wind=.57+Math.sin(time*.31)*.12+.1*Math.sin(time*.76)
  blend(light.fog,0xb2cee8,0xece0bf,0x223951,e,night)
  blend(light.color,0xfff5dd,0xffce8a,0xb7d5fa,e,night)
  blend(light.sky,0x397aaa,0x477a9f,0x09152f,e,night)
  blend(skyLight.color,0xbcd7f5,0x9ac1f8,0x739ad4,e,night)
  blend(skyLight.groundColor,0xaf9275,0x9e876f,0x586379,e,night)
  sunLight.color.copy(light.color)
  sunLight.intensity=3.47+2.02*e-night*(2.73+e*2.02)
  skyLight.intensity=1.33-.34*e-night*.43
  scene.fog.color.copy(light.fog)
  scene.fog.density=.00735+e*.0001+night*.003
  frame.sunFlux.value=1-night;frame.moonFlux.value=night;frame.amber.value=e
  frame.airTime.value=time;frame.lum.value.set(skyLight.intensity/Math.PI,sunLight.intensity/Math.PI)
 }
 const tmpDir=new T.Vector3(-.42,.65,-.71).normalize()
 function dawn(a,b,x){const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k)}
}
export const air=`
uniform sampler2D dustTex;
uniform vec3 sunDir, sunColor, airColor, skyColor, zenith, earth;
uniform vec2 lum;
uniform float sunFlux, moonFlux, amber, airTime;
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
 float rise=smoothstep(-.06,.58,ray.y);
 float facing=sat(dot(ray,sunDir));
 return mix(airColor,skyColor,.24+rise*.72)+sunColor*(.27-.22*moonFlux)*pow(facing,7.)*(1.-rise*.42);
}
vec3 horizon(vec3 color,vec3 pos){
 vec3 delta=pos-cameraPosition,ray=normalize(delta);
 float distance=length(delta);
 float altitude=smoothstep(3.,34.,pos.y);
 float veil=exp(-max(0.,distance-24.)*(.00435+.00063*amber))*(.99+.21*altitude);
 float base=sat(veil*(.73+.36*altitude));
 return mix(highHaze(ray),color,sat(base));
}
`
export const outColor=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`

