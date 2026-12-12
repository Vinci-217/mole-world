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
 const moonDir=env.moonDir=new T.Vector3(.018,.273,-.962).normalize()
 const west=new T.Vector3(.86,.61,.59).normalize()
 const blend=(color,noon,eve,nite,a,n)=>{
  color.set(noon).lerp(tmp.set(eve),a).lerp(tmp.set(nite),n)
 }
 env.setSun = (time,phase)=>{
  const dir=light.dir,solar=Math.cos((phase-.5)*Math.PI*2)
  // The passing sun moves across the valley. Moonlight approaches from the
  // same quadrant at the start of night, avoiding a flipping shadow frustum.
  const spell=frame.dreamAmount.value
  const lunar=1-dawn(-.34,.23,solar)
  const night=lunar+(.65-lunar)*spell*.78, e=1-dawn(.1,.86,Math.abs(solar))
  const angle=(phase-.5)*Math.PI*1.85
  // The key travels outside the gate, raking across the south-facing
  // limestone. Night reflection comes from the opposite side of the creek.
  dir.set(Math.sin(angle),.22+1.15*Math.max(0,solar)+.31*night,.715-.20*solar).normalize()
  if(night>.7)dir.lerp(moonDir,dawn(.7,1,night)).normalize()
  // The amber light stays on the facade while the moon rises behind it.
  // Slow clock drift cannot accidentally carry this key over to the far bank.
  dir.lerp(west,spell).normalize()
  light.phase=phase;light.sun=1-night;light.night=night;light.wind=.57+Math.sin(time*.31)*.12+.1*Math.sin(time*.76)
  blend(light.fog,0x8ad2ff,0xf5b798,0x324c85,e,night)
  blend(light.color,0xfff0d0,0xffc17b,0x96caff,e,night)
  blend(light.sky,0x0b82e9,0x3871d1,0x081843,e,night)
  blend(skyLight.color,0x9fcfff,0xa6c7ff,0x88baff,e,night)
  blend(skyLight.groundColor,0xc39a82,0xba8496,0x68547d,e,night)
  light.fog.lerp(tmp.set(0x85a8df),spell)
  light.sky.lerp(tmp.set(0x123f8b),spell)
  light.color.lerp(tmp.set(0xffd398),spell)
  skyLight.color.lerp(tmp.set(0xa6baff),spell)
  skyLight.groundColor.lerp(tmp.set(0x987ea0),spell)
  sunLight.color.copy(light.color)
  const key=3.49+1.12*e-night*(2.62+1.12*e)
  const fill=1.37-.10*e-night*.67
  sunLight.intensity=key+(3.56-key)*spell
  skyLight.intensity=fill+(1.31-fill)*spell
  scene.fog.color.copy(light.fog)
  scene.fog.density=.00165+e*.00027+night*.00092
  renderer.toneMappingExposure=1.064+.095*night+.073*e-.019*spell
  frame.sunFlux.value=1-night;frame.moonFlux.value=night;frame.amber.value=e
  frame.airTime.value=time;frame.lum.value.set(skyLight.intensity/Math.PI,sunLight.intensity/Math.PI)
 }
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
  // Separate coloured half-tones without dyeing bright flowers to neon.
  float chroma=(max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))/max(.025,y);
  float paint=.142-.125*smoothstep(.38,1.55,chroma);
  c=max(vec3(0.),mix(vec3(y),c,1.+paint));
  float middle=smoothstep(.015,.27,y);
  c*=mix(vec3(.80,.83,.98),vec3(1.113,1.105,1.074),middle);
  // Preserve indigo at the foot of the curve; the warm planes get their
  // hue from direct light, not an orange film across the whole image.
  c+=vec3(.0019,.0025,.0075)*(1.-smoothstep(.004,.097,y));
  // A continuous, hue-preserving shoulder. Only genuinely luminous objects
  // lose chroma under bloom, not ordinary painted white walls.
  float high=max(c.r,max(c.g,c.b));
  if(high>.685){
    float h=high-.685;
    float roll=.685+h/(1.+h/.315);
    c*=roll/high;
    c=mix(c,vec3(roll),.62*h*h/(1.92+h*h));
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
 // Keep the walking area clear. Layer the distant hills in increasing
 // bands of air instead of flattening the path and the horizon together.
 float opticalDepth=max(0.,distance-48.)*(.00268+.00031*amber+.00021*moonFlux);
 float base=exp(-opticalDepth*(1.09-.29*altitude));
 vec3 tint=mix(highHaze(ray),skyColor,.48+.25*altitude);
 vec3 blueHour=mix(vec3(.067,.244,.42),vec3(.107,.163,.51),altitude);
 tint=mix(tint,blueHour,dreamAmount*.96);
 return mix(tint,color,sat(base));
}
`
export const outColor=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`

