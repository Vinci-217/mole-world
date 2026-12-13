// All artistic lighting stays locked in world space. The first pass derives
// sun shafts by marching the camera ray through the directional shadow map;
// the second restores local contact colour and separates lit and shaded fields.
const common=`
  varying vec2 vUv;
  uniform sampler2D scenePlate,zTex,solarMap,field;
  uniform mat4 worldFromClip,solarFromWorld;
  uniform vec3 eyeWorld;
  uniform vec2 pixel,lens,sunPixel;
  uniform float focalPx,clock;
  #include <packing>
  float linearD(vec2 uv){
    float h=texture2D(zTex,uv).r;
    return lens.x*lens.y/(lens.y-(lens.y-lens.x)*h);
  }
  vec3 landAt(vec2 uv,float z){
    vec4 h=worldFromClip*vec4(vec3(uv,z)*2.-1.,1.);
    return h.xyz/h.w;
  }
  vec3 sunAt(vec3 p){return (solarFromWorld*vec4(p,1.)).xyz;}
  float solarDepth(vec2 q){return unpackRGBAToDepth(texture2D(solarMap,q));}
  float litAt(vec3 p){return step(p.z-.0019,solarDepth(p.xy));}
  float spot(vec2 p,vec2 radius){p/=radius;return exp(-dot(p,p));}
  float inMap(vec3 p){
    vec2 b=min(p.xy,1.-p.xy);
    return smoothstep(.002,.036,min(b.x,b.y));
  }
  vec2 groundRay(vec3 p){return p.xz-p.y*vec2(-.8064516,.3548387);}
  // Gap in the canopy follows the turn of the path. Sampling the same
  // aperture along the solar ray keeps its footprint and haze together.
  float clearing(vec2 q){
    vec2 turn=q-vec2(2.86,5.05);
    vec2 b=vec2(dot(turn,vec2(.15,.989)),dot(turn,vec2(-.989,.15)));
    b.y+=1.22*cos(.60*b.x-.69);
    return spot(b,vec2(6.72,3.21));
  }
  float canopy(vec2 q){
    vec3 leaf=texture2D(field,q*vec2(.040,.057)+.143).rgb;
    vec2 dv=vec2(.0033*sin(clock*.67),.0027*cos(clock*.44));
    vec3 tip=texture2D(field,q*vec2(.095,.164)+dv+leaf.gb*.026).rgb;
    float shape=leaf.r*.58+leaf.g*.22+tip.g*.14+tip.b*.06;
    float bridge=spot(q-vec2(-6.8,-2.4),vec2(6.3,4.9));
    float house=spot(q-vec2(16.9,-21.6),vec2(7.,6.8));
    float bend=spot(q-vec2(3.1,3.2),vec2(7.4,4.4));
    float ridge=spot(q-vec2(11.,-1.83),vec2(6.04,3.85));
    float sunny=max(max(bridge,house),max(bend*.88,ridge*.84));
    float edge=smoothstep(5.6,12.,q.y-.05*q.x);
    float shade=.07+.26*edge+.33*smoothstep(9.,16.,abs(q.x));
    float scattered=texture2D(field,q*vec2(.37,.247)+dv*.59+tip.rb*.018).g;
    float shadows=1.-smoothstep(.388,.562,shape-.032*edge+.094*sunny+.29*(scattered-.5));
    float gap=smoothstep(.11,.72,clearing(q)+.44*(tip.g-.52)+.28*(scattered-.52));
    return clamp((shade+.57*shadows-.18*sunny)*(1.-.72*gap),0.,.94);
  }
`;
const scattering=`
  void main(){
    float z=texture2D(zTex,vUv).r;
    vec3 world=landAt(vUv,z),v=world-eyeWorld;
    float d=length(v);
    vec3 ray=v/max(.001,d);
    float tEnd=min(49.,d);
    float haze=0.,shadow=0.;
    float drift=fract(dot(gl_FragCoord.xy,vec2(.754877666,.569840296)));
    const int STEPS=BLOOM_STEPS;
    for(int k=0;k<STEPS;k++){
      float t=tEnd*(float(k)+mix(.32,.68,drift))/float(STEPS);
      vec3 p=eyeWorld+ray*t;
      float region=(1.-smoothstep(12.,26.,abs(p.z+2.3)))*(1.-smoothstep(14.,24.,abs(p.x)));
      float density=region*exp(-.107*max(0.,p.y-.85))*(1.-smoothstep(11.,19.,p.y));
      vec3 sc=sunAt(p);
      float clearSky=mix(1.,litAt(sc),inMap(sc));
      float light=clearSky*(1.-.87*canopy(groundRay(p)));
      haze+=density*light;
      shadow+=density*(1.-clearSky);
    }
    haze*=tEnd/(float(STEPS)*17.);
    shadow*=tEnd/(float(STEPS)*17.);
    vec3 c=texture2D(scenePlate,vUv).rgb;
    float l=dot(c,vec3(.25,.67,.08));
    gl_FragColor=vec4(haze,shadow,smoothstep(.54,1.,l),1.);
  }
`;
const finishing=`
  uniform sampler2D volume;
  uniform vec2 mistPixel;
  vec3 toDisplay(vec3 a){
    return mix(a*12.92,1.055*pow(max(a,vec3(.00001)),vec3(.41666667))-.055,step(.0031308,a));
  }
  float penumbra(vec3 c,vec2 offset){
    float gap=c.z-solarDepth(c.xy+offset);
    return smoothstep(.00261,.00484,gap);
  }
  float shadeAmount(vec3 c){
    // A depth gather on both sides of the silhouette avoids unfiltered
    // stair steps at the edge of an occluder's projection. In world space,
    // the penumbra broadens as the separation from the receiving leaf grows.
    vec2 coarse=4.3*sunPixel;
    float nearest=min(solarDepth(c.xy),min(
      min(solarDepth(c.xy+coarse*vec2(.93,.14)),solarDepth(c.xy+coarse*vec2(-.95,-.24))),
      min(solarDepth(c.xy+coarse*vec2(-.19,.91)),solarDepth(c.xy+coarse*vec2(.22,-.92)))
    ));
    float gap=c.z-nearest;
    if(gap<.00236)return 0.;
    vec2 disk=sunPixel*(1.28+6.45*smoothstep(.009,.116,gap));
    float vis=penumbra(c,vec2(0.));
    vis+=penumbra(c,disk*vec2(-.14,.815))+penumbra(c,disk*vec2(.849,-.36));
    vis+=penumbra(c,disk*vec2(-.68,.14))+penumbra(c,disk*vec2(.225,-.58));
    vis+=penumbra(c,disk*vec2(.523,.445))+penumbra(c,disk*vec2(-.755,-.566));
    vis+=penumbra(c,disk*vec2(.102,.328))+penumbra(c,disk*vec2(.339,-.121));
    vis+=penumbra(c,disk*vec2(-.318,-.232))+penumbra(c,disk*vec2(-.327,.325));
    vis+=penumbra(c,disk*vec2(.765,.202))+penumbra(c,disk*vec2(-.17,-.877));
    return (vis/13.)*inMap(c);
  }
  float hollow(vec2 dir,float d,float size){
    vec2 stepUV=dir*pixel*clamp(size*focalPx/max(d,.1),1.6,22.);
    float a=d-linearD(vUv+stepUV),b=d-linearD(vUv-stepUV);
    float bend=(a+b)/size;
    float local=1.-smoothstep(.68,2.37,max(abs(a),abs(b))/size);
    return smoothstep(.065,.72,bend)*local;
  }
  vec3 air(){
    vec2 s=mistPixel*1.2;
    vec3 a=texture2D(volume,vUv).rgb*4.;
    a+=texture2D(volume,vUv+vec2(.61,.92)*s).rgb*2.;
    a+=texture2D(volume,vUv+vec2(-.94,.61)*s).rgb*2.;
    a+=texture2D(volume,vUv+vec2(-.66,-.93)*s).rgb*2.;
    a+=texture2D(volume,vUv+vec2(.94,-.65)*s).rgb*2.;
    a+=texture2D(volume,vUv+vec2(.33,2.48)*s).rgb;
    a+=texture2D(volume,vUv+vec2(-2.43,.39)*s).rgb;
    a+=texture2D(volume,vUv+vec2(-.34,-2.39)*s).rgb;
    a+=texture2D(volume,vUv+vec2(2.42,-.3)*s).rgb;
    return a/16.;
  }
  void main(){
    float z=texture2D(zTex,vUv).r;
    vec4 paint=texture2D(scenePlate,vUv);
    vec3 src=paint.rgb;
    float tag=paint.a;
    float fired=1.-smoothstep(.017,.050,abs(tag-.82));
    float silk=1.-smoothstep(.017,.050,abs(tag-.42));
    float bell=1.-smoothstep(.017,.050,abs(tag-.54));
    float grass=1.-smoothstep(.018,.058,abs(tag-.14));
    vec3 p=landAt(vUv,z),a=air();
    float d=linearD(vUv),radius=length(p.xz);
    float local=(1.-smoothstep(25.,39.,radius));
    vec3 col=src;
    // Diffuse & grazing components from the reconstructed ground normal.
    // Dismiss depth discontinuities; no screen-space painted stripes.
    vec3 px=dFdx(p),py=dFdy(p),n=cross(px,py);
    float native=length(n);
    n/=max(.0000003,native);
    float terrainMask=grass*(1.-smoothstep(.10,.45,max(length(px),length(py))));
    float daylight=dot(n,normalize(vec3(-25.,31.,11.)));
    if(z<.999999){
      float shadow=shadeAmount(sunAt(p));
      vec2 q=groundRay(p);
      float net=canopy(q);
      float green=smoothstep(.018,.23,col.g-max(col.r*.71,col.b*.89));
      float blossom=spot(p.xz-vec2(9.65,11.),vec2(3.45,2.6));
      float wood=smoothstep(5.,13.,p.y);
      float hot=spot(q-vec2(-6.6,-3.5),vec2(7.,5.2))+.68*spot(q-vec2(17.,-21.),vec2(7.,8.));
      float beam=clearing(q);
      float seam=spot(vec2(p.x-2.6,p.z+.246*p.x-5.02),vec2(6.62,3.94));
      float flank=spot(vec2(p.x-10.85,p.z+.238*p.x-3.15),vec2(6.28,3.73));
      float bower=spot(p.xz-vec2(-8.65,-2.4),vec2(5.7,4.94));
      float front=smoothstep(7.42,16.8,p.z)*(.72+.28*smoothstep(7.,14.,abs(p.x)));
      // Late light reaches around the bank and catches the turning tread.
      // The broken border is sampled along the same sun direction, so it
      // stays coherent when the player moves, zooms, or reverses course.
      vec2 bank=q-vec2(-1.6,9.42);
      float thread=spot(vec2(bank.x-.44*bank.y,bank.y-.095*bank.x),vec2(8.82,3.14));
      float ford=spot(vec2(q.x+.18*(q.y-11.4)-1.7,q.y-11.9),vec2(3.92,6.78));
      vec3 little=texture2D(field,q*vec2(.083,.132)+.027*vec2(sin(.34*clock),cos(.56*clock))).rgb;
      float pattern=smoothstep(.24,.62,.51*little.r+.31*little.g+.18*little.b);
      float reflected=clamp((thread+.64*ford)*(.41+.59*pattern),0.,1.);
      reflected*=1.-smoothstep(2.85,6.61,p.y);
      // Soft transmitted sunlight through the fragile folded petal surfaces.
      float gold=smoothstep(.13,.4,col.r-col.b)*smoothstep(.02,.34,col.g-col.b);
      float materialStrength=(1.-.89*fired)*(1.-.75*bell)*(1.-.87*silk)*(1.-.24*wood);
      float textile=clamp(.62*fired+.34*bell+.46*silk,0.,.92);
      float projected=smoothstep(.11,.82,max(beam,.84*seam));
      float footprint=mix(.75,.247,projected);
      net*=(1.-.41*seam-.20*flank)*(1.-.67*reflected);
      footprint*=1.-.64*reflected;
      float shade=clamp(footprint*shadow*materialStrength+(.83*net+.23*front)*(1.-textile)-.10*blossom-.15*wood-.08*gold-.102*beam-.111*flank+.046*bower,0.,.965)*local;
      float sun=clamp(1.-shade*1.5,0.,1.);
      float warm=local*sun*(.39+.71*hot+.38*beam)*(1.-.65*fired-.69*silk);
      col*=1.-.059*grass;
      col*=1.+terrainMask*(daylight-.746)*.47;
      col+=green*vec3(-.038*col.r,.036*col.g,.046*col.g)*local;
      col+=green*vec3(.105,-.015,-.015)*warm*local;
      // Luminance-preserving chromatic palette: warm mint light, lilac
      // bounce, a deeper cyan belt under the framing trees.
      vec3 cool=col*vec3(.23,.55,.883)+vec3(.003,.006,.016);
      col=mix(col,cool,shade);
      col+=warm*(col*vec3(.222,.125,-.035)+vec3(.008,.003,.000));
      col+=local*blossom*(src*vec3(.046,.037,.04));
      col+=local*gold*sun*vec3(.068,.031,.001);
      col+=bell*gold*(vec3(.041,.030,.005)+src*vec3(.044,.017,.000));
      col+=fired*src*vec3(.013,.008,.014);
      col+=beam*sun*local*vec3(.026,.011,.001)*grass;
      col+=local*terrainMask*seam*vec3(.047,.020,.005);
      // Reflected sky in the hollow, with sun-warmed grass tips on the crest.
      float crest=smoothstep(2.22,4.16,p.y);
      float hollowAir=spot(vec2(p.x+3.65,p.z+4.96-.21*p.x),vec2(13.62,4.42));
      float hollowDistance=smoothstep(6.,36.,d);
      float floorGlow=hollowDistance*hollowAir*green*(1.-fired);
      col=mix(col,col*vec3(.42,.87,.93)+vec3(.012,.029,.109),.77*floorGlow);
      col+=vec3(.074,.046,-.011)*flank*sun*crest*green;
      col+=reflected*vec3(.067,.043,.010)*(.43+.57*grass);
      col+=src*reflected*vec3(.225,.135,.008)*(.48+.52*sun);
      col+=vec3(.027,.009,.012)*silk*pow(1.-shade,1.3);
      col+=vec3(.023,.025,.016)*smoothstep(22.,60.,d)*fired*sun;
      float skyReflex=pow(clamp(1.-p.y*.115,0.,1.),2.);
      col+=local*green*shade*skyReflex*vec3(.000,.003,.018);
      // At standing height the bright broad turf fills much of the lens.
      // Recover the tiny pale / dark blades without dimming the skyline.
      float nearby=1.-smoothstep(5.12,15.8,d);
      if(nearby>.001){
        vec3 fibre=texture2D(field,p.xz*vec2(.38,1.12)+.04*vec2(p.y,p.y)).rgb;
        float leaves=(1.-fired)*(1.-bell)*(1.-silk)*smoothstep(.031,.143,src.g-.842*src.r);
        float turf=nearby*leaves*local;
        float tooth=(.57*fibre.r+.23*fibre.g+.20*fibre.b)-.50;
        col=mix(col,col*vec3(.613,.738,1.084)+vec3(.001,.005,.011),turf);
        col*=1.+.39*tooth*nearby*grass;
        col*=1.-.09*nearby*grass;
      }
      if(d<57.){
        float c=hollow(vec2(1.,0.),d,.113)+hollow(vec2(0.,1.),d,.113)
          +hollow(vec2(.707,.707),d,.26)+hollow(vec2(.707,-.707),d,.26);
        col*=1.-vec3(.098,.095,.075)*c*(1.-smoothstep(33.,58.,d));
      }
      // Restrict aerial perspective to the far ridges. Ground and landmarks
      // never receive a flat white veil.
      float distant=smoothstep(25.,68.,radius);
      float high=smoothstep(-1.,13.,p.y);
      vec3 blue=mix(vec3(.34,.775,.869),vec3(.127,.49,.81),high);
      col=mix(col,blue,distant*(.34-.13*high));
      float ridges=smoothstep(28.,48.,radius);
      float rock=texture2D(field,p.xz*.023+vec2(.014*p.y,.0014*p.y)).r;
      float valley=exp(-abs(p.y-3.-rock*3.)*.35);
      col+=ridges*(vec3(.085,.107,.074)*valley+vec3(.046,.026,.028)*(rock-.55));
      col+=vec3(.046,.028,.008)*a.x*local*(1.-.88*shade)*(.46+.77*sun);
      col+=vec3(.000,.003,.009)*a.y;
      // Warm oblique clearings pass through the canopy in bands. Their
      // hue and edge come from the same field as the overhead leaves.
      vec2 gust=vec2(.0031*sin(.54*clock),.0027*cos(.47*clock));
      vec3 fleck=texture2D(field,vec2(.124,.203)*q+gust).rgb;
      float patches=smoothstep(.336,.658,.55*fleck.r+.19*fleck.g+.26*little.g);
      float crossing=spot(vec2(p.x+1.14,p.z-11.69+.512*p.x),vec2(6.52,1.79));
      float sill=spot(vec2(p.x-11.74,p.z+16.9-.21*p.x),vec2(7.2,4.24));
      float fieldEdge=spot(vec2(p.x+7.49,p.z+10.29+.18*p.x),vec2(9.1,2.97));
      float vignette=spot(vec2(p.x+6.68,p.z-14.86+.371*p.x),vec2(7.11,2.31));
      float lightPatch=clamp(.96*crossing+.83*sill+.47*fieldEdge+.43*vignette,0.,1.)*(.35+.65*patches);
      lightPatch*=1.-.53*fired;
      col+=col*vec3(.47,.31,.03)*lightPatch+vec3(.039,.019,.003)*lightPatch;
      float greenShadow=green*grass*local;
      float hem=spot(vec2(p.x+2.7,p.z+1.69+.46*p.x),vec2(12.1,3.39));
      col=mix(col,col*vec3(.22,.56,.86)+vec3(.001,.006,.036),greenShadow*hem*(.5+.359*patches));
      float flake=spot(vec2(p.x+3.39,p.z-5.38+.46*p.x),vec2(5.68,1.654));
      col=mix(col,col*vec3(.31,.6,.93)+vec3(.001,.009,.05),greenShadow*flake*.42*(1.-patches));
      float gapLight=spot(vec2(p.x-.29,p.z-6.87+.26*p.x),vec2(6.11,2.41));
      col+=vec3(.029,.015,.003)*gapLight*grass*patches;
      float strand=spot(vec2(p.x+6.14,p.z-1.31-.44*p.x),vec2(4.77,1.95));
      col+=col*vec3(.18,.11,.031)*strand*greenShadow;
      float coolBack=smoothstep(19.,34.,radius)*(1.-smoothstep(34.,48.,radius))*(1.-fired);
      col=mix(col,col*vec3(.58,.72,.94)+vec3(.029,.054,.103),.74*coolBack);
      float hazel=spot(vec2(p.x-10.6,p.z+20.31),vec2(6.4,4.7));
      col+=fired*hazel*vec3(.036,.017,.002);
      // Fine golden shafts descend across the sheltered foreground only.
      float beams=spot(vec2(q.x+1.37-.32*q.y,q.y-8.36),vec2(4.37,3.81));
      col+=vec3(.056,.041,.016)*a.x*local*beams;
      
    }
    col+=a.z*vec3(.035,.021,.006);
    vec3 pigment=toDisplay(max(col,vec3(0.)));
    float l=dot(pigment,vec3(.23,.66,.11));
    pigment=mix(vec3(l),pigment,1.109);
    pigment+=.079*(pigment-.48)*(1.-smoothstep(.84,1.13,l));
    float border=smoothstep(.68,1.52,length((vUv-.50)*2.));
    pigment*=1.-border*.074;
    gl_FragColor=vec4(clamp(pigment,0.,1.),1.);
  }
`;
export function createFinish(T,renderer,camera,lowPower){
  const depth=new T.DepthTexture(32,32,T.UnsignedIntType);
  depth.format=T.DepthFormat;
  const target=new T.WebGLRenderTarget(32,32,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,
    type:T.UnsignedByteType,format:T.RGBAFormat,depthTexture:depth,depthBuffer:true,stencilBuffer:false,
    samples:Math.min(renderer.capabilities.maxSamples,lowPower?2:4)});
  const volume=new T.WebGLRenderTarget(32,32,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,
    depthBuffer:false,stencilBuffer:false,type:T.UnsignedByteType,format:T.RGBAFormat});
  const size=new T.Vector2();
  const uniforms={
    scenePlate:{value:target.texture},zTex:{value:depth},solarMap:{value:null},field:{value:null},
    volume:{value:volume.texture},mistPixel:{value:new T.Vector2()},pixel:{value:new T.Vector2()},
    lens:{value:new T.Vector2(camera.near,camera.far)},sunPixel:{value:new T.Vector2()},focalPx:{value:0},
    worldFromClip:{value:new T.Matrix4()},solarFromWorld:{value:new T.Matrix4()},
    eyeWorld:{value:new T.Vector3()},clock:{value:0}
  };
  const plane=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const pass=fragment=>new T.ShaderMaterial({
    uniforms,depthWrite:false,depthTest:false,toneMapped:false,
    defines:{BLOOM_STEPS:lowPower?10:16},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:common+fragment
  });
  const volumePass=pass(scattering),finish=pass(finishing);
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),finish);plane.add(screen);
  return function render(scene) {
    renderer.getDrawingBufferSize(size);
    if(target.width!==size.x||target.height!==size.y){
      target.setSize(size.x,size.y);uniforms.pixel.value.set(1/size.x,1/size.y);
      const ratio=lowPower?5:4;
      volume.setSize(Math.max(1,Math.round(size.x/ratio)),Math.max(1,Math.round(size.y/ratio)));
      uniforms.mistPixel.value.set(1/volume.width,1/volume.height);
    }
    uniforms.focalPx.value=.5*size.y/Math.tan(camera.fov*Math.PI/360);
    renderer.setRenderTarget(target);renderer.render(scene,camera);
    const data={drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
    const {sun,fields,clock}=scene.userData.day;
    uniforms.solarMap.value=sun.shadow.map.texture;
    uniforms.solarFromWorld.value.copy(sun.shadow.matrix);
    uniforms.sunPixel.value.set(1/sun.shadow.map.width,1/sun.shadow.map.height);
    uniforms.field.value=fields;uniforms.clock.value=clock.value;
    uniforms.worldFromClip.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
    uniforms.eyeWorld.value.copy(camera.position);
    screen.material=volumePass;renderer.setRenderTarget(volume);renderer.render(plane,ortho);
    screen.material=finish;renderer.setRenderTarget(null);renderer.render(plane,ortho);
    return data;
  };
}
