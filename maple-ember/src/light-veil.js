// The visible sun is an opening in the tree line, not a decal on the lens.
// At each sample we know both distance to the nearest leaf and whether
// the sun can reach the point through the real directional depth atlas.
const vertex=`
 varying vec2 tex;
 void main(){
  tex=uv;gl_Position=vec4(position.xy,0.,1.);
 }
`
const optics=`
 varying vec2 tex;
 uniform sampler2D viewDepth,image;
 uniform mat4 world;
 uniform vec3 sun;
 uniform vec2 lens;
 uniform vec2 planes;
 uniform vec2 pixel;
 float sq(float n){return n*n;}
 vec3 ray(vec2 uv){return mat3(world)*vec3((2.*uv-1.)*lens,-1.);}
 float viewZ(vec2 p){
  float q=texture2D(viewDepth,p).r;
  return planes.x*planes.y/(planes.y-q*(planes.y-planes.x));
 }
 float hot(vec3 c){
  return smoothstep(.65,1.08,c.r)*smoothstep(.216,.935,c.g)*(.76+.24*smoothstep(.06,.43,c.b));
 }
`
const gather=optics+`
 #include <packing>
 uniform sampler2D shadeAtlas;
 uniform mat4 shadeVP;
 uniform float enabled;
 float visibility(vec3 q){
  if(enabled<.5)return .58;
  vec2 side=min(q.xy,1.-q.xy);
  float w=smoothstep(.001,.037,min(side.x,side.y));
  float sampleDepth=unpackRGBAToDepth(texture2D(shadeAtlas,q.xy));
  return mix(.52,step(q.z-.00017,sampleDepth),w);
 }
 // Five broad openings in the crown. Distances are measured perpendicular
 // to sunlight, in metres, so shafts stay anchored on the forest floor.
 float gaps(vec3 p,float visibilityThroughTrees){
  vec2 st=p.xy-sun.xy/sun.z*p.z;
  float u=st.x-.24*st.y;
  vec4 offset=(vec4(u)-vec4(-5.37,-2.34,.114,2.464))*vec4(.52,.81,.99,.78);
  vec4 stripe=max(vec4(0.),1.-offset*offset);
  float slit=max(0.,1.-sq((u-5.18)*.683));
  float filtered=.096+dot(stripe*stripe,vec4(.54,.80,.58,.77))+.59*slit*slit;
  // Thin slivers at four crown edges, in the same light-space as
  // the atlas. Even the nearly opaque amber leaves scatter a little.
  vec4 x=st.x-vec4(-2.65,-1.23,3.78,5.09);
  vec4 y=st.y-vec4(4.83,4.16,4.40,5.18)-x*vec4(.18,.52,-.51,-.08);
  vec4 glint=max(vec4(0.),1.-x*x*vec4(.35,.63,.31,.49)-y*y*vec4(10.,7.4,5.7,14.));
  float ribbon=dot(glint*glint,vec4(1.75,1.32,1.48,1.65));
  return filtered*visibilityThroughTrees+ribbon*(.41+.59*visibilityThroughTrees);
 }
 void main(){
  vec3 sight=ray(tex);
  float limit=min(38.,viewZ(tex)*length(sight));
  vec3 forward=normalize(sight),eye=world[3].xyz;
  float dt=limit/float(SAMPLES);
  float jitter=fract(52.982*.999*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 march=forward*dt;
  vec3 p=eye+march*(.08+.84*jitter);
  vec3 light=(shadeVP*vec4(p,1.)).xyz;
  vec3 toward=(shadeVP*vec4(march,0.)).xyz;
  float cum=0.;
  for(int i=0;i<SAMPLES;i++){
   float d=(float(i)+.5)*dt;
   float beam=gaps(p,visibility(light));
   cum+=beam*smoothstep(.53,3.31,d)*(1.-.015*d);
   p+=march;light+=toward;
  }
  float scatter=cum*dt*.073;
  // Restrict the halation source to actual hot colours. Scarlet leaves
  // alone never make a glow mask, preserving the dark indigo edges.
  vec2 v=pixel*1.03;
  float mask=.25*(hot(texture2D(image,tex+v).rgb)+hot(texture2D(image,tex-v).rgb)
        +hot(texture2D(image,tex+vec2(v.x,-v.y)).rgb)+hot(texture2D(image,tex+vec2(-v.x,v.y)).rgb));
  gl_FragColor=vec4(scatter,mask,limit/38.,1.);
 }`
// Diffuse the field without softening the source picture. The B channel
// stores first-hit distance to keep a clear trunk silhouette at a halo.
const filter=`
 varying vec2 tex;
 uniform sampler2D field;
 uniform vec2 delta;
 void main(){
  vec3 mid=texture2D(field,tex).rgb;
  vec2 sum=mid.rg,weights=vec2(1.);
  for(int j=-4;j<=4;j++){
   if(j==0)continue;
   float n=float(j);
   vec3 m=texture2D(field,tex+delta*n*(1.19+.45*abs(n))).rgb;
   vec2 k=exp(-vec2(.184,.071)*n*n);
   k.r*=1.-smoothstep(.016,.19,abs(mid.b-m.b));
   sum+=k*m.rg;weights+=k;
  }
  gl_FragColor=vec4(sum/weights,mid.b,1.);
 }`
const expose=optics+`
 uniform sampler2D field;
 uniform vec2 stride;
 void main(){
  vec3 p=ray(tex);
  float metres=min(80.,viewZ(tex)*length(p));
  vec3 d=normalize(p);
  float a=max(0.,dot(d,sun)),fall=length(d-sun);
  float deep=smoothstep(4.,22.,metres);
  float wide=exp(-sq(fall*2.04));
  vec3 c=texture2D(image,tex).rgb;
  vec3 mist=texture2D(field,tex).rgb;
  float defined=1.-smoothstep(.02,.23,abs(min(1.,metres/38.)-mist.b));
  float lane=mist.r*(.073+.94*pow(a,4.5))*(.28+.72*defined);
  lane*=smoothstep(.98,6.,metres);
  vec2 arc=vec2(dot(d,normalize(vec3(-sun.z,0.,sun.x))),d.y-sun.y);
  float heart=exp(-sq(arc.x*8.7)-sq((arc.y+.019)*4.27))*pow(a,5.);
  float core=exp(-sq(arc.x*19.1)-sq((arc.y+.028)*7.83))*pow(a,9.);
  // Pink fog flattens a long wood. Layer a little copper in the far air
  // but leave the foreground in clear, cool shade. The strongest light is
  // a narrow depth-limited break above the trail, never on a near trunk.
  float air=(.054+.285*wide+.277*heart)*deep;
  c=mix(c,vec3(.963,.261,.026),air*.74);
  c+=vec3(1.12,.336,.036)*lane*(.57+.72*wide);
  c+=deep*vec3(1.,.424,.039)*(.42*heart+.191*wide);
  c+=deep*core*vec3(1.59,.777,.073);
  float collar=mist.g;
  collar+=.105*(texture2D(field,tex+stride).g+texture2D(field,tex-stride).g
   +texture2D(field,tex+vec2(stride.x,-stride.y)).g+texture2D(field,tex+vec2(-stride.x,stride.y)).g);
  c+=vec3(.355,.158,.027)*collar*(.45+.74*wide);
  c+=vec3(1.,.573,.146)*.114*core*smoothstep(4.55,12.,metres);
  // Preserve the shape of gold and cream highlights through a short
  // shoulder; keep deep purples distinct from crushed black.
  vec3 excess=max(vec3(0.),c-.774);
  c=min(c,vec3(.774))+excess/(1.+excess*3.53);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`
export function goldenVeil(e,frame,key){
 const {T,renderer,camera,scene,mobile}=e
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const depth=new T.DepthTexture(1,1,T.UnsignedIntType)
 depth.minFilter=depth.magFilter=T.NearestFilter
 const screen=new T.WebGLRenderTarget(1,1,{
  type:hdr?T.HalfFloatType:T.UnsignedByteType,depthTexture:depth,depthBuffer:true,
  generateMipmaps:false,samples:mobile?0:Math.min(2,renderer.capabilities.maxSamples)
 })
 const beam=new T.WebGLRenderTarget(1,1,{depthBuffer:false,generateMipmaps:false})
 const blurred=beam.clone()
 const lens={value:new T.Vector2()},pixel={value:new T.Vector2()},stride={value:new T.Vector2()}
 const common={sun:frame.sun,world:{value:camera.matrixWorld},lens,pixel,
  planes:{value:new T.Vector2()},viewDepth:{value:depth},image:{value:screen.texture}}
 const pass=(fragmentShader,uniforms,defines={})=>new T.ShaderMaterial({
   vertexShader:vertex,fragmentShader,uniforms,defines,depthTest:false,depthWrite:false,toneMapped:false
 })
 const shafts=pass(gather,{...common,shadeAtlas:{value:null},
   shadeVP:{value:key.shadow.matrix},enabled:{value:0}},{SAMPLES:mobile?12:21})
 const blur=pass(filter,{field:{value:beam.texture},delta:{value:new T.Vector2()}})
 const result=pass(expose,{...common,field:{value:beam.texture},stride})
 const scene2=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const panel=new T.Mesh(new T.PlaneGeometry(2,2),shafts)
 panel.frustumCulled=false
 scene2.add(panel)
 const dims=new T.Vector2()
 function draw(target,material){
  panel.material=material;renderer.setRenderTarget(target);renderer.render(scene2,flat)
 }
 function render(){
  const old=renderer.getRenderTarget(),reset=renderer.info.autoReset
  renderer.getDrawingBufferSize(dims)
  const w=dims.x,h=dims.y
  if(screen.width!==w||screen.height!==h){
   screen.setSize(w,h)
   const factor=mobile?.315:.416,pw=Math.max(1,Math.ceil(w*factor)),ph=Math.max(1,Math.ceil(h*factor))
   beam.setSize(pw,ph);blurred.setSize(pw,ph)
   pixel.value.set(1/w,1/h)
   stride.value.set(.018*h/w,.018)
  }
  const proj=camera.projectionMatrix.elements
  lens.value.set(1/proj[0],1/proj[5]);common.planes.value.set(camera.near,camera.far)
  try{
   if(reset){renderer.info.autoReset=false;renderer.info.reset()}
   renderer.setRenderTarget(screen);renderer.render(scene,camera)
   shafts.uniforms.enabled.value=key.shadow.map?1:0
   shafts.uniforms.shadeAtlas.value=key.shadow.map?.texture||null
   draw(beam,shafts)
   blur.uniforms.delta.value.set(1/beam.width,0)
   blur.uniforms.field.value=beam.texture;blur.uniformsNeedUpdate=true
   draw(blurred,blur)
   blur.uniforms.delta.value.set(0,1/beam.height)
   blur.uniforms.field.value=blurred.texture;blur.uniformsNeedUpdate=true
   draw(beam,blur)
   draw(old,result)
  }finally{
   renderer.setRenderTarget(old);renderer.info.autoReset=reset
  }
 }
 return {render,dispose(){
  screen.dispose();beam.dispose();blurred.dispose()
  panel.geometry.dispose();shafts.dispose();blur.dispose();result.dispose()
 }}
}
