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
  lum:{value:new T.Vector2(0,0)},brightDay:{value:0}
 }
 const tmp=new T.Color()
 // A low beam passes the birches over the eastern bank, then grazes the
 // path, recessed windows and eaves. Keep one key for the sky, the water,
 // the plant pigments and the shadow map. Only a faint warm return comes
 // from the limestone on the opposite bank.
 const dayKey=new T.Vector3(.854,.377,.371).normalize()
 const courtyard=new T.DirectionalLight(0xffefe0,0)
 courtyard.position.set(-.74,.075,.66)
 scene.add(courtyard)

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
  // Hold the sun on this bearing throughout the daylight plateau: the
  // shadow atlas is cached between walks, while the leaves still move.
  const bright=frame.brightDay.value=dawn(.405,.920,solar)*(1-spell)
  dir.lerp(dayKey,bright).normalize()
  courtyard.intensity=bright*.14
  sunLight.shadow.intensity=1-.094*bright
  light.phase=phase;light.sun=1-night;light.night=night;light.wind=.57+Math.sin(time*.31)*.12+.1*Math.sin(time*.76)
  blend(light.fog,0xa4ddff,0xf5b798,0x324c85,e,night)
  blend(light.color,0xffefd2,0xffc17b,0x96caff,e,night)
  blend(light.sky,0x096fdd,0x3871d1,0x081843,e,night)
  blend(skyLight.color,0xb0d7ff,0xa6c7ff,0x88baff,e,night)
  blend(skyLight.groundColor,0xd3b79f,0xba8496,0x68547d,e,night)
  // Cool fill on the unlit side of warm limestone, not grey ambient
  // light baked into every stone. No additional lift in the tone mapper.
  skyLight.color.lerp(tmp.set(0xb7daff),bright)
  skyLight.groundColor.lerp(tmp.set(0xb6aec2),bright)
  light.color.lerp(tmp.set(0xffefdb),bright)
  light.fog.lerp(tmp.set(0x85a8df),spell)
  light.sky.lerp(tmp.set(0x123f8b),spell)
  light.color.lerp(tmp.set(0xffd398),spell)
  skyLight.color.lerp(tmp.set(0xa6baff),spell)
  skyLight.groundColor.lerp(tmp.set(0x987ea0),spell)
  sunLight.color.copy(light.color)
  const key=3.49+1.12*e-night*(2.62+1.12*e)
  const fill=1.37-.10*e-night*.67
  sunLight.intensity=key+(3.56-key)*spell-.10*bright
  skyLight.intensity=fill+(1.31-fill)*spell+.24*bright
  scene.fog.color.copy(light.fog)
  scene.fog.density=.00165+e*.00027+night*.00092
  renderer.toneMappingExposure=1.064+.095*night+.073*e-.019*spell+.015*bright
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
  // Leave authored pigments intact. Aperture is defined by luminance, not
  // a saturation push. Cool reflected skylight in the low end; from the
  // middle tones on the light and the albedo are allowed to do the work.
  float middle=smoothstep(.01,.268,y);
  c*=mix(vec3(.91,.918,1.031),vec3(1.085,1.081,1.048),middle);
  c+=vec3(.0027,.0037,.0082)*(1.-smoothstep(.007,.113,y));
  // Shoulder by peak channel keeps the exact hue of petals and the sky.
  // Only very bright specular reflections slide into a white-hot core.
  float high=max(c.r,max(c.g,c.b));
  if(high>.695){
    float h=high-.695;
    float roll=.695+h/(1.+h/.305);
    c*=roll/high;
    c=mix(c,vec3(roll),.68*h*h/(3.8+h*h));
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
uniform float brightDay, sunFlux, moonFlux, amber, airTime, dreamAmount;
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
 // A low rim of sun catches the outer ridges, never the foreground.
 float forward=pow(sat(dot(ray,sunDir)),24.);
 vec3 blue=mix(vec3(.039,.315,.669),vec3(.151,.455,.905),altitude);
 blue+=vec3(.060,.105,.139)*forward;
 tint=mix(tint,blue,brightDay);
 float hill=smoothstep(26.,83.,pos.y);
 vec3 view=mix(tint,color,sat(base));
 view+=brightDay*forward*(.004+.041*hill)*smoothstep(62.,253.,distance)*vec3(1.,.914,.862);
 return view;
}
`
export const outColor=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`

