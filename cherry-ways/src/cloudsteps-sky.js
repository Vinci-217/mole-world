// Thin air over a sea of rose-coloured cumulus. A distant, painted bank
// bounds the horizon; the nearby vapour has a real height field and parallax.
const {sin,cos,sqrt,pow,exp,max,min,abs,PI}=Math
const tau=PI*2
function noise(T,seeded){
 const r=seeded(65239),n=128
 const t=new T.DataTexture(Uint8Array.from({length:n*n*4},()=>r()*256),n,n)
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter
 t.needsUpdate=true
 return t
}
function banks(T,seeded,mobile){
 const r=seeded(220417)
 const canvas=document.createElement('canvas')
 const n=mobile?358:512,w=canvas.width=6*n,h=canvas.height=n
 const c=canvas.getContext('2d')
 c.scale(n,n)
 const cloud=(x,y,rw,rh,f,gain=1)=>{
  if(x-rw>6||x+rw<0)return
  const warm=exp(-pow((x-3.32)/.67,2))
  const side=x<3.34?1:-1
  c.save();c.translate(x,y);c.scale(rw,rh)
  const grad=c.createRadialGradient(.47*side,-.88,.03,.08*side,-.72,1.78)
  grad.addColorStop(0,warm>.35?'#fffbe4':'#ffe9d5')
  grad.addColorStop(.19,warm>.53?'#ffeac6':f<.47?'#ffc9c0':'#ffd3c5')
  grad.addColorStop(.48,warm>.49?'#ffc4af':f<.46?'#e99fba':'#f3a9ba')
  grad.addColorStop(.8,warm>.48?'#e993ac':f<.43?'#aa77ab':'#ba83bb')
  grad.addColorStop(1,'#8767ac')
  c.fillStyle=grad;c.globalAlpha=gain
  c.beginPath();c.ellipse(0,0,1,1,0,0,tau);c.fill()
  c.restore()
 }
 for(let layer=0;layer<3;layer++){
  const row=.55+layer*.092
  for(let j=-2;j<31;j++){
   const x=j*.211+r()*.148
   const a=.09+.145*r()+.17*exp(-pow((x-2.33)/.31,2))+.15*exp(-pow((x-3.85)/.31,2))
   const size=a*(1-.69*exp(-pow((x-3.25)/.39,2)))
   const spread=.16+size*.66
   let y=row-size*.22
   cloud(x,y,spread*1.23,size*.65+.056,r())
   for(let i=0;i<27;i++){
    const f=(r()-.5)*2.18,dx=spread*f*.89
    const radius=(.075+r()*.26)*size+.012
    const dy=size*.61*f*f-.53*size+.19*size*r()
    cloud(x+dx,y+dy,radius*(1.24+r()*.43),radius,r(),.78+.22*r())
   }
   cloud(x,y+size*.18,spread*1.2,size*.57+.033,r(),.68)
   for(let i=0;i<10;i++){
    const rad=(.058+r()*.147)*size
    cloud(x+(r()-.5)*spread*2,y+size*(.08+.53*r()),rad*(1.8+r()*.72),rad,r(),.42+r()*.3)
   }
  }
 }
 const fade=c.createLinearGradient(0,.66,0,.995)
 fade.addColorStop(0,'#e196b200');fade.addColorStop(.22,'#e9a6bfbc');fade.addColorStop(1,'#8461a5')
 c.fillStyle=fade;c.fillRect(0,.66,6,.35)
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping
 return tex
}
const out=`
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
`
const helpers=`
 uniform sampler2D weather;
 uniform float clock;
 uniform vec3 shaft;
 vec4 grain(vec2 p){return texture2D(weather,p/128.);}
 float sq(float x){return x*x;}
 float sat(float x){return clamp(x,0.,1.);}
`
function skyDome({T,scene,seeded,camera,mobile},time){
 const horizon=banks(T,seeded,mobile)
 const material=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{...time,cumulus:{value:horizon}},
  vertexShader:`
   varying vec3 dir;
   void main(){
    dir=position;
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position.z=gl_Position.w;
   }
  `,
  fragmentShader:helpers+`
   varying vec3 dir;
   uniform sampler2D cumulus;
   void main(){
    vec3 ray=normalize(dir);
    float y=ray.y;
    float az=atan(ray.x,-ray.z);
    float chord=length(ray-shaft);
    float warmth=exp(-2.34*chord);
    // Wind combs the high ice clouds into long converging streaks.
    vec2 wind=vec2(az*.93,y+.084*sin(az*2.36)-.094*az);
    vec4 plume=grain(wind*vec2(4.8,49.)-vec2(.014*clock,0.));
    vec4 pearl=grain(wind*vec2(17.,135.)+.125*plume.xy);
    vec4 dry=grain(wind*vec2(57.,309.)+.22*pearl.xy);
    float glaze=smoothstep(.54,.806,.46*plume.g+.33*pearl.y+.21*dry.b);
    vec3 paint=mix(vec3(.987,.353,.392),vec3(.493,.178,.435),smoothstep(.15,.49,y));
    paint=mix(paint,vec3(.138,.098,.403),smoothstep(.31,.84,y));
    paint=mix(paint,vec3(1.,.599,.435),.82*(1.-smoothstep(-.01,.204,y)));
    paint+=vec3(.23,.125,.146)*glaze*smoothstep(.042,.26,y);
    paint+=vec3(.38,.296,.097)*warmth;
    // Two distinct mountain hems stay behind the cloud breaks.
    float rag=.029*(grain(vec2(az*22.,14.)).x-.5)+.019*(grain(vec2(az*64.,21.)).r-.5)+.011*(grain(vec2(az*183.,8.)).g-.5);
    float high=.055+.048*sin(7.2*az-.6)+.024*cos(24.*az)+rag;
    high+=.128*exp(-sq((az+.584)*5.74))+.102*exp(-sq((az-.886)*5.32));
    vec3 ridge=mix(vec3(.362,.163,.389),vec3(.97,.454,.361),warmth);
    ridge+=vec3(.091,.058,.089)*pearl.r;
    paint=mix(paint,ridge,1.-smoothstep(high-.002,high+.002,y));
    // Softly broken edges read as light on vapour, not outlines on spheres.
    vec2 uv=vec2(.5+az/6.2831853,y+.5);
    vec4 broken=grain(vec2(az,y)*45.+.19*plume.yx+clock*.0035);
    vec4 fine=grain(vec2(az,y)*183.+.36*broken.xy);
    uv+=((broken.xy-.5)*.014+(fine.rb-.5)*.0057+(pearl.rg-.5)*.007)*vec2(.16,1.);
    uv.x-=.00008*clock;
    vec4 clouds=texture2D(cumulus,uv);
    clouds.rgb*=.945+.09*broken.g+.027*fine.y;
    clouds.rgb+=vec3(.2,.09,.032)*warmth;
    paint=mix(paint,clouds.rgb,clouds.a);
    float sunlit=smoothstep(.101,.174,y);
    float flare=.49*exp(-chord*8.)+.57*exp(-chord*22.);
    float corona=.111*exp(-sq((chord-.089)*34.));
    float sun=1.-smoothstep(.047,.051,chord);
    float arc=exp(-abs(y-shaft.y)*358.-chord*4.43);
    paint+=vec3(1.,.749,.364)*(sun*2.51+flare+corona*.35+arc*.57)*sunlit;
    gl_FragColor=vec4(paint,1.);
   `+out+`
   }
  `
 })
 const mesh=new T.Mesh(new T.SphereGeometry(193,40,20),material)
 mesh.frustumCulled=false;mesh.name='山外 · 晚霞与积云';mesh.renderOrder=998;scene.add(mesh)
 return ()=>horizon.dispose()
}

// A continuous cloud deck. Large lobes and small scallops are sampled
// independently so the near edge never looks like a stack of billboards.
function cloudFloor({T,scene,seeded,mobile},time){
 const rand=seeded(518184),pts=[],tints=[],index=[]
 const blobs=[]
 for(let i=0;i<103;i++){
  const u=tau*rand(),r=9+rand()*62
  blobs.push([cos(u)*r,sin(u)*r,4.8+rand()*11.2,2.7+rand()*6.34])
 }
 const size=mobile?84:127
 for(let j=0;j<=size;j++)for(let i=0;i<=size;i++){
  const f=t=>{
   const m=2*t/size-1
   return m*(37+61*m*m)
  }
  const x=f(i),z=f(j)
  let y=0
  for(const [a,b,r,h] of blobs){
   const v=((x-a)**2+(z-b)**2)/(r*r)
   if(v<1)y=max(y,h*sqrt(1-v))
  }
  const far=1-exp(-((x*x+z*z)*.00045))
  y=-10.6+y*(.88+.83*far)+.55*sin(x*1.014+cos(z*.77))+.445*sin(z*.87+x*.46)
  const t=pts.length/3
  pts.push(x,y,z)
  tints.push(far)
  if(i&&j)index.push(t-size-2,t-1,t,t-size-2,t,t-size-1)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 geo.setAttribute('age',new T.Float32BufferAttribute(tints,1))
 geo.setIndex(index);geo.computeVertexNormals()
 const mat=new T.ShaderMaterial({
  uniforms:time,side:T.DoubleSide,
  vertexShader:`
   uniform float clock;
   attribute float age;
   varying vec3 surface,normalW;
   void main(){
    surface=position;
    surface.y+=.48*sin(position.x*.134+clock*.083)*cos(position.z*.181+clock*.073);
    normalW=normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);
   }
  `,
  fragmentShader:helpers+`
   varying vec3 surface,normalW;
   void main(){
    vec2 p=surface.xz+surface.y*vec2(.32,.113)-vec2(clock*.089,clock*.037);
    vec4 broad=grain(p*.363);
    vec4 rough=grain(p*1.313+broad.xy*.8);
    vec4 dust=grain(p*4.76+rough.gb*.51);
    vec3 bump=vec3(broad.r,rough.x,broad.a)-.5+.46*(rough.xzy-.5);
    vec3 N=normalize(normalW+bump*.37);
    vec3 ray=normalize(surface-cameraPosition);
    float glow=pow(sat(dot(ray,shaft)),4.);
    float height=sat(.48+surface.y*.07);
    float cover=smoothstep(-.73,.84,dot(shaft,N)+.19*broad.a+.12*rough.r);
    vec3 halfLight=mix(vec3(.237,.09,.321),vec3(.926,.315,.392),cover);
    vec3 top=mix(vec3(.734,.318,.542),vec3(1.,.804,.586),cover);
    vec3 col=mix(halfLight,top,sat(.23+.7*height+.11*rough.b+.071*dust.a));
    col+=vec3(.077,.054,.047)*(rough.g+.52*dust.g);
    col+=vec3(.478,.33,.144)*glow;
    float fog=smoothstep(21.,88.,length(surface-cameraPosition));
    col=mix(col,vec3(.935,.419,.498)+glow*vec3(.465,.245,.08),fog*.88);
    gl_FragColor=vec4(col,1.);
   `+out+`
   }
  `
 })
 const o=new T.Mesh(geo,mat);o.name='云海 · 峰谷之间';scene.add(o)
}

export function cloudSky(env){
 const {T,scene,renderer,reduced,mobile,seeded}=env
 const sun=new T.Vector3(.346,.258,-.902).normalize()
 const sheet=noise(T,seeded)
 env.roseWeather=sheet
 const time={shaft:{value:sun},clock:{value:0},weather:{value:sheet}}
 scene.background=new T.Color('#ee9da5')
 scene.fog=new T.FogExp2(0xffb8b5,.0117)
 const hemi=new T.HemisphereLight(0xffe5fa,0xe99eac,1.58)
 const rim=new T.DirectionalLight(0xffce8c,4.13)
 const fill=new T.DirectionalLight(0x989eff,.89)
 rim.target.position.set(0,2,0);rim.position.copy(sun).multiplyScalar(65).add(rim.target.position)
 fill.position.set(-5,6,8)
 rim.castShadow=true;rim.shadow.mapSize.setScalar(mobile?1024:2048)
 Object.assign(rim.shadow.camera,{left:-23,right:23,top:16,bottom:-9,near:9,far:107})
 rim.shadow.camera.updateProjectionMatrix()
 rim.shadow.bias=-.00014;rim.shadow.normalBias=.022;rim.shadow.radius=1.5
 scene.add(hemi,rim,rim.target,fill);renderer.shadowMap.needsUpdate=true
 const clean=skyDome(env,time)
 cloudFloor(env,time)
 return {update(t){time.clock.value=reduced?0:t},dispose(){clean();sheet.dispose();rim.shadow.dispose()}}
}
