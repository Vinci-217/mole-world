// A tile of independent, periodic fields used as raw noise for the light volume,
// not an illustration. Latitude and wind translate the vapour over the sphere.
function breezeTexture(T){
  let seed=671227;
  const n=384, data=new Uint8Array(n*n*4);
  const raw=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  function layer(side,ar){
    const a=Float32Array.from({length:side*side},raw),step=side/n;
    const v=(x,y)=>a[(y%side)*side+x%side];
    return (x,y)=>{
      let X=x*step,Y=y*step,u=X|0,w=Y|0,l=X-u,m=Y-w;
      l=l*l*(3-2*l);m=m*m*(3-2*m);
      return (v(u,w)*(1-l)+v(u+1,w)*l)*(1-m)+(v(u,w+1)*(1-l)+v(u+1,w+1)*l)*m;
    };
  }
  const big=layer(7),medium=layer(19),small=layer(39),fine=layer(101),pore=layer(171);
  for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i+=4){
    const a=big(x,y),b=medium(x,y),c=small(x,y),d=fine(x,y),e=pore(x,y);
    data[i]=255*(.52*a+.24*b+.14*c+.07*d+.03*e);
    data[i+1]=255*(.65*b+.26*c+.09*d);
    data[i+2]=255*(.46*c+.31*d+.23*e);
    data[i+3]=255*raw();
  }
  const texture=new T.DataTexture(data,n,n,T.RGBAFormat,T.UnsignedByteType);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.minFilter=T.LinearMipMapLinearFilter;texture.magFilter=T.LinearFilter;
  texture.generateMipmaps=true;texture.needsUpdate=true;
  return texture;
}
export function shade(T,terrain,landmarks){
  // A deferred light lookup reprojects each painted pixel into the sun's real
  // depth map. No second floor mesh, no static painted-on screen shadow.
  // Opaque colour's spare alpha stores how strongly a surface accepts
  // the filtered canopy light. Lambert surfaces already have native shadows.
  // Attribute on the material, never in a mask baked for one camera.
  const seen=new Set;
  function identify(m,tag) {
    const material=m.material;
    if(!material||material.transparent||seen.has(material))return;
    seen.add(material);
    const adapt=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.onBeforeCompile=function(shader,renderer){
      adapt.call(this,shader,renderer);
      shader.fragmentShader=shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\n gl_FragColor.a='+tag.toFixed(3)+';'
      );
    };
    material.customProgramCacheKey=()=>key+'-painter-'+tag;
  }
  terrain.traverse(m=>{
    if(!m.isMesh)return;
    if(/老树|枝干|枝叶|霞灯|大树|重瓣|树冠|花蔓|藤蔓|主干/.test(m.name))m.castShadow=true;
    identify(m,/霞灯|重瓣/.test(m.name)?.42:/花蔓/.test(m.name)?.54:/老树/.test(m.name)?.67:m.userData.bloomShadowReceiver?.14:.26);
  });
  landmarks.traverse(m=>{if(m.isMesh)identify(m,.82);});
}
export function daylight(T,scene,lite){
  scene.background=new T.Color(0x8cddff);
  scene.fog=new T.Fog(0xb2e1f0,56,126);
  const fields=breezeTexture(T);
  const uniforms={windField:{value:fields},uTime:{value:0}};
  const sky=new T.Mesh(new T.SphereGeometry(166,60,42),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,fog:false,uniforms,
    vertexShader:'varying vec3 vRay; void main(){vRay=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:`
    varying vec3 vRay;
    uniform sampler2D windField;
    uniform float uTime;
    float sq(float x){return x*x;}
    float hill(float a,float c,float width){
       return exp(-sq((fract(a-c+.5)-.5)/width));
    }
    void main(){
      vec3 ray=normalize(vRay);
      float a=atan(ray.x,-ray.z)/6.2831853;
      float h=asin(clamp(ray.y,-1.,1.));
      float west=.5-.5*ray.x;
      float sun=max(dot(ray,normalize(vec3(-25.,31.,11.))),0.);
      vec3 field=mix(vec3(.78,.978,.965),vec3(.039,.531,.966),smoothstep(-.107,.144,h));
      field=mix(field,vec3(.023,.235,.755),smoothstep(.042,.691,h));
      field+=vec3(.37,.228,.036)*pow(west,2.7)*exp(-sq((h-.09)/.21));
      field+=vec3(.76,.624,.33)*pow(sun,14.);
      // Separate the long high streaks from the sheltered blue underpainting.
      float drift=uTime*.000255;
      vec2 p=vec2(3.*(a-drift*.4),.55*h);
      float cirrus=texture2D(windField,p*vec2(1.,1.2)+vec2(.12,.14)).r;
      cirrus=.094*smoothstep(.53,.785,cirrus)*smoothstep(.08,.22,h)*(1.-smoothstep(.58,.9,h));
      field=mix(field,vec3(.915,.969,1.),cirrus);
      // Banks bend and curl in azimuth, not in the image plane. The glowing
      // lip follows the exposed upper / west-facing boundary of each curl.
      float az=a-drift;
      vec2 q=vec2(az*5.,h*1.82);
      vec3 first=texture2D(windField,q+vec2(.12,.43)).rgb-.5;
      q+=first.gb*vec2(.035,.018);
      vec3 wind=texture2D(windField,q*vec2(2.,1.4)+vec2(.37,.12)).rgb-.5;
      vec3 fine=texture2D(windField,q*vec2(5.,3.7)-vec2(.09,.03)).rgb-.5;
      float base=.023+.011*sin(az*37.699)+.004*first.g+.008*wind.g;
      float crown=.014+.038*first.r+.034*first.g+.021*wind.r+.008*wind.g+.0029*fine.g+.0018*fine.b;
      crown+=.192*hill(az,-.049,.022)+.11*hill(az,-.034,.013)+.082*hill(az,-.017,.015);
      crown+=.064*hill(az,.034,.018)+.096*hill(az,.076,.015)+.142*hill(az,.093,.013);
      crown+=.173*hill(az,.161,.03)+.25*hill(az,-.29,.052)+.2*hill(az,.403,.079);
      float body=(1.-smoothstep(-.008,.004,h-base-crown))*smoothstep(-.012,.018,h-base);
      float high=smoothstep(.07,.91,(h-base)/(crown+.03)+.25*first.g+.24*wind.r+.21*fine.g);
      float lip=1.-smoothstep(.003,.018,abs(h-base-crown));
      vec3 dawn=mix(vec3(.26,.603,.883),vec3(1.,.982,.918),high);
      dawn+=vec3(.23,.17,.09)*lip+vec3(.192,.083,.025)*west;
      dawn+=.131*wind.g+.054*fine.g;
      field=mix(field,dawn,.93*body);
      // Veils at different heights never form a straight cloud baseline.
      vec2 sur=vec2(2.*a+.061-uTime*.00023,h*5.2+first.r*.08);
      float veil=texture2D(windField,sur).g;
      field=mix(field,vec3(.984,.978,.905),.36*smoothstep(.49,.75,veil)*exp(-sq((h-.041)/.064)));
      // A second layer of elevated, broken cloud banks appears from ground level.
      float farAz=az+drift*.57;
      vec2 v=vec2(5.*farAz+.65,h*1.24+.14);
      vec3 arc=texture2D(windField,v).rgb-.5;
      arc+=.38*(texture2D(windField,v*2.+arc.rg*.12).rgb-.5);
      float top=.258+.194*hill(farAz,-.12,.028)+.144*hill(farAz,-.067,.018)+.102*hill(farAz,.115,.035)+.052*hill(farAz,.034,.023);
      top+=.075*arc.r+.039*arc.g+.021*arc.b;
      float tail=.268+.036*sin(farAz*25.1327)+.031*arc.g+.021*arc.b;
      float f=smoothstep(tail-.026,tail+.016,h)*(1.-smoothstep(top-.023,top+.012,h));
      float bounce=smoothstep(.0,.08,h-tail+.026*arc.g);
      field=mix(field,mix(vec3(.495,.789,.952),vec3(1.,1.,.976),bounce),.86*f);
      // High broken wisps and pearl lining where the cloud banks
      // catch sunlight; follow the sphere, never the screen.
      float bank=exp(-sq((h-.15-.35*az+.021*first.g)/.096))*hill(az,.039,.054);
      field+=vec3(.154,.113,.067)*bank*(.8+.38*wind.g);
      float glimmer=hill(az,.061,.018)*exp(-sq((h-.16)/.076));
      field+=vec3(.205,.141,.065)*glimmer;
      field+=vec3(3.,2.4,1.7)*pow(sun,750.);
      gl_FragColor=vec4(field,1.);
      #include <colorspace_fragment>
    }`
  }));
  sky.name='湖蓝长天 · 暖云与高空卷云';sky.renderOrder=9;sky.frustumCulled=false;scene.add(sky);
  const hemi=new T.HemisphereLight(0xd7edff,0xffe1bd,1.61);
  const sun=new T.DirectionalLight(0xfff1d2,2.16);sun.position.set(-25,31,11);
  sun.castShadow=true;sun.shadow.intensity=.63;sun.shadow.mapSize.setScalar(lite?2048:3072);
  Object.assign(sun.shadow.camera,{left:-30,right:30,top:28,bottom:-25,near:1,far:90});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.019;sun.shadow.bias=-.00027;
  scene.add(hemi,sun,sun.target);
  scene.userData.day={sun,fields,clock:uniforms.uTime};
  return (t,camera)=>{sky.position.copy(camera.position);uniforms.uTime.value=t;};
}
// A small blue swallowtail is the walk marker in high view. Its veins and
// scalloped edge use real geometry and watercolour gradients on both wings.
export function visitor(T){
  const root=new T.Group(),pivot=new T.Group();root.add(pivot);const parts=[];
  const deep=new T.Color(0x12365e),blue=new T.Color(0x1085c0),ice=new T.Color(0x8eebff);
  for(const side of [-1,1]){
    const g=new T.BufferGeometry(),rgb=[],pts=[],idx=[];
    for(let j=0;j<=14;j++)for(let i=0;i<=30;i++){
      const u=i/30,v=j/14,a=-1.15+u*2.42;
      const tail=Math.exp(-((u-.126)**2)/.0014);
      const rim=.516+.213*Math.sin(1.5*a)+.064*Math.cos(6*a)+.031*Math.sin(a*26)+.16*tail;
      const r=rim*v;
      const n=pts.length/3;
      pts.push(side*(.018+r*Math.cos(a)),.08*Math.sin(v*Math.PI)-.07*v*v,r*Math.sin(a));
      const color=blue.clone().lerp(ice,.26+.5*v);
      const vein=Math.max(0,1-Math.abs(Math.sin(a*12))/.29);
      color.lerp(deep,Math.min(1,.78*(1-v)**3+.38*vein+(v>.83?.94:0)));
      if(j===13&&i%4===2)color.copy(ice);
      rgb.push(color.r,color.g,color.b);
      if(i&&j)idx.push(n,n-1,n-32,n,n-32,n-31);
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);
    const obj=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
    parts.push(obj);pivot.add(obj);
  }
  const body=new T.Mesh(new T.SphereGeometry(.041,9,6),new T.MeshBasicMaterial({color:0x253255}));
  body.scale.z=4.3;pivot.add(body);pivot.scale.setScalar(.88);
  return {root,pivot,update(t,steps=0){
    const breeze=Math.sin(.84*t)+.27*Math.sin(1.52*t+.42);
    const flap=.48+.38*Math.sin(10.8*t+.23*Math.sin(t*1.83))+.11*Math.sin(19*t);
    pivot.position.y=.81+.11*Math.sin(t*2.05)+.048*Math.sin(steps*1.21);
    pivot.position.x=.145*breeze;
    pivot.rotation.x=.05+.063*Math.sin(1.83*t);
    parts[0].rotation.z=-flap+.08*breeze;parts[1].rotation.z=flap+.08*breeze;
  }};
}
