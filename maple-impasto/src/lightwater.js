// A clearing after the rain. All directional cues (the break in the clouds,
// leaf shadows, crepuscular light, the seam in the creek) share one sun.
import {smooth,seeded} from './layout.js'
import {goldenVeil} from './light-veil.js'

const {abs}=Math

function texture(T,bytes,w,h,repeat=false){
  const tex=new T.DataTexture(bytes,w,h,T.RGBAFormat)
  tex.wrapS=T.RepeatWrapping
  if(repeat)tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.needsUpdate=true
  return tex
}

const paper=`
uniform sampler2D paperGrain;
uniform vec3 sun;
uniform float t;
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
vec4 grain(vec2 p){return texture2D(paperGrain,(p+.5)/128.);}
`
const finish=`
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
`
// A slit of late-afternoon light through the upper crown. The warm horizon
// fades to a malachite dusk overhead; there is no large solar disc.
function westernOpening(env,frame){
 const {T,scene}=env
 const mat=new T.ShaderMaterial({
  uniforms:frame,side:T.BackSide,depthWrite:false,
  vertexShader:`
   varying vec3 aim;
   void main(){
    aim=position;
    gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
    gl_Position.z=.999995*gl_Position.w;
   }`,
  fragmentShader:paper+`
   varying vec3 aim;
   void main(){
    vec3 d=normalize(aim);
    float aimSun=sat(dot(d,sun)),h=max(0.,d.y);
    vec2 p=d.xz/(.19+h);
    vec2 wind=grain(p*vec2(1.05,2.13)+vec2(.009*t,0.)).rg-.5;
    float broad=grain(p*vec2(3.7,9.)+wind*2.4).r;
    float veil=smoothstep(.194,.638,broad*.56+wind.y*.41+.3*grain(p*vec2(13.,23.)+wind).b);
    vec3 sky=mix(vec3(1.19,.329,.051),vec3(.238,.101,.158),smoothstep(.05,.52,h));
    sky=mix(sky,vec3(.037,.078,.173),smoothstep(.42,.93,h));
    sky+=vec3(.64,.194,.039)*pow(aimSun,3.82);
    sky=mix(sky,sky*vec3(.56,.296,.46)+vec3(.426,.104,.034),veil*.67);
    float radiance=pow(aimSun,27.)*.47+pow(aimSun,123.)*.72;
    sky+=vec3(1.4,.82,.192)*radiance*(1.-.22*veil);
    sky+=vec3(1.93,1.45,.49)*pow(aimSun,841.);
    gl_FragColor=vec4(sky,1.);
    `+finish+`
   }`
 })
 const dome=new T.Mesh(new T.SphereGeometry(150,40,24),mat)
 dome.frustumCulled=false;dome.renderOrder=989;dome.name='天光 · 穿林金隙'
 scene.add(dome)
 return ()=>{dome.removeFromParent();dome.geometry.dispose();mat.dispose()}
}

// Beyond the last bend the crowns grow thin. These are separate tapered
// stems and split paint strokes in world space. Both their parallax and
// their reflection remain registered as the visitor crosses the brook.
function distantOrchard(env){
 const {T,scene,ground}=env
 const random=seeded(176287),noise=()=>2*random()-1
 const xyz=[],rgb=[],ix=[]
 const edge=(a,b,w,u,c,k)=>{
  const n=xyz.length/3,dx=b[0]-a[0],dy=b[1]-a[1],l=Math.max(.02,Math.hypot(dx,dy))
  const nx=dy/l,ny=-dx/l
  for(const [p,r,g] of [[a,-w,.77],[a,w,1.14],[b,u,.96],[b,-u,.85]]){
   xyz.push(p[0]+r*nx,p[1]+r*ny,p[2]+r*.23)
   rgb.push(c[0]*g*k,c[1]*g*k,c[2]*g*k)
  }
  ix.push(n,n+1,n+2,n,n+2,n+3)
 }
 const bark=[[.34,.056,.017],[.71,.181,.013],[.957,.37,.033]]
 const tip=[[.63,.102,.011],[1.12,.291,.009],[1.56,.525,.069]]
 for(let tier=0;tier<3;tier++){
  const many=33+10*tier
  for(let i=0;i<many;i++){
   const x=(i-(many-1)*.5)*1.94+noise()*.78
   const z=-41-12*tier-5*random()
   const y=ground(x,z)-.84
   const h=6.1+random()*6.8+.6*tier,r=.126+.214*random()
   const base=[x,y,z],lean=noise()*1.9
   const bend=f=>[x+lean*f+noise()*.27,y+h*f,z+noise()*.22]
   const mid=bend(.49),top=bend(.9)
   const opacity=.65+.64*random()
   edge(base,mid,1.24*r,.84*r,bark[tier],opacity)
   edge(mid,top,.89*r,.15*r,bark[tier],opacity)
   for(let j=0;j<8;j++){
    const w=random(),start=mid.map((q,n)=>q+(top[n]-q)*w)
    const dir=j%2?1:-1,pan=dir*(.38+random()*2.28)
    const fork=[start[0]+pan*.55,start[1]+.19+random()*.7,start[2]-.13]
    const end=[start[0]+pan,fork[1]+.2+random()*.9,fork[2]-.4]
    edge(start,fork,r*.34,r*.17,bark[tier],opacity)
    edge(fork,end,r*.18,r*.041,bark[tier],opacity)
    for(let k=0;k<4;k++){
     const p=[end[0]+noise()*.58,end[1]+noise()*.41,end[2]+noise()*.46]
     const q=[p[0]+noise()*1.3,p[1]+noise()*.86,p[2]-.61]
     edge(p,q,.08+.27*random(),.04+.16*random(),tip[tier],.49+random()*.81)
    }
   }
  }
 }
 // Broken ochre reeds, carried over the far ridge. The gap above the
 // footpath is deliberately lower than the brush on either shoulder.
 for(let i=0;i<104;i++){
  const x=17*noise(),z=-34-9*random(),root=ground(x,z)
  const hue=random(),spread=.31+.79*random()
  const height=(.6+1.7*random())*(.46+.54*smooth(.27,3.31,abs(x-1.6)))
  const low=[.137+.37*hue,.013+.079*hue,.011+.014*hue]
  const high=[.49+.73*hue,.077+.28*hue,.008+.028*hue]
  for(let j=0;j<14;j++){
   const swing=noise(),dx=swing*spread
   const dy=height*(1.-.57*abs(swing))*(.52+.66*random())
   const base=[x+.28*dx,root-.23,z]
   const mid=[x+.67*dx,root+dy*.62,z-.14]
   const apex=[x+dx,root+dy,z-.31]
   edge(base,mid,.092,.037,low,.54+random()*.75)
   edge(mid,apex,.058,.013,high,.44+.76*random())
   for(let k=0;k<2;k++){
    const a=[apex[0]+.31*noise(),apex[1]+.26*noise(),apex[2]-.1*k]
    const b=[a[0]+noise()*.47,a[1]+.21*noise(),a[2]-.12]
    edge(a,b,.084+.09*random(),.022,high,.28+random()*.93)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setIndex(ix)
 const mat=new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide})
 const stand=new T.Mesh(geo,mat)
 stand.name='天光 · 岭后疏林'
 scene.add(stand)
 return ()=>{stand.removeFromParent();geo.dispose();mat.dispose()}
}

// The scene can opt out of rendering single transparent overlays in the
// reflection with object.userData.noReflection. Keep the original visibility.
function mirrorOfCreek(env,surface,uniforms){
  const {T,scene,camera,renderer,mobile,streamCenter,streamWidth}=env
  const mirror=new T.PerspectiveCamera(),cameraUp=new T.Vector3(),look=new T.Vector3()
  const target=new T.WebGLRenderTarget(1,1,
    {depthBuffer:true,generateMipmaps:false})
  const plane=new T.Plane(),clip=new T.Vector4(),corner=new T.Vector4()
  const prevEye=new T.Vector3(0,100000,0),prevTurn=new T.Quaternion()
  const up=new T.Vector3(0,1,0),omit=[],hide=[]
  let lastTime=-1,lastFov=0,lastAspect=0
  uniforms.poolMap.value=target.texture
  function render(time){
    const eye=camera.position,dist=abs(eye.z-streamCenter(eye.x))-streamWidth(eye.x)
    camera.getWorldDirection(look)
    const pointsAway=(eye.z-streamCenter(eye.x))*look.z>0
    // At the trailheads the creek is a sliver between the banks. Blend
    // out the second scene pass *before* there is nothing left to see.
    if(eye.y<.025 || look.y>.87 || dist>15 || (dist>3.5&&pointsAway&&abs(look.z)>.63)||
       (dist>5.5&&look.y>.6)){
      uniforms.wet.value=0
      return
    }
    const movement=prevEye.distanceToSquared(eye)+5*prevTurn.angleTo(camera.quaternion)
    const elapsed=time-lastTime
    if(lastFov===camera.fov&&lastAspect===camera.aspect&&uniforms.wet.value>0){
      if(movement<.0003&&(env.reduced||elapsed<(mobile?.39:.23)))return
      if(movement<.34&&elapsed>0&&elapsed<(mobile?.125:.069))return
    }
    if(camera.aspect!==lastAspect){
      const wide=camera.aspect>1
      const long=mobile?443:664,short=mobile?272:384
      target.setSize(wide?long:short,wide?short:long)
    }
    if(!omit.length)scene.traverse(obj=>{if(obj.userData.noReflection)omit.push(obj)})
    prevEye.copy(eye);prevTurn.copy(camera.quaternion)
    lastTime=time;lastFov=camera.fov;lastAspect=camera.aspect
    mirror.position.copy(eye);mirror.position.y=-eye.y
    look.y=-look.y;look.add(mirror.position)
    cameraUp.set(0,1,0).applyQuaternion(camera.quaternion);cameraUp.y*=-1
    mirror.up.copy(cameraUp);mirror.lookAt(look)
    mirror.updateMatrixWorld()
    mirror.projectionMatrix.copy(camera.projectionMatrix)
    uniforms.poolVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    // Project the creek plane itself to the near clip face. The reflected
    // camera is under the riverbed, which must never enter this render.
    plane.set(up,-.005).applyMatrix4(mirror.matrixWorldInverse)
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
    const m=mirror.projectionMatrix.elements
    corner.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14])
    clip.multiplyScalar(2/clip.dot(corner))
    m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1-.0002;m[14]=clip.w
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    const old=renderer.getRenderTarget()
    surface.visible=false
    try{
      for(const o of omit)if(o.visible){o.visible=false;hide.push(o)}
      renderer.setRenderTarget(target)
      renderer.render(scene,mirror)
    }finally{
      renderer.setRenderTarget(old)
      surface.visible=true
      for(const o of hide)o.visible=true
      hide.length=0
    }
    uniforms.wet.value=1-smooth(9,15,dist)
  }
  return {render,dispose(){target.dispose()}}
}

function braidedCreek(env,frame,key){
  const {T,scene,streamCenter,streamWidth}=env
  const mesh=new T.BufferGeometry(),verts=[],wall=[],index=[],rows=16
  for(let i=0;i<=432;i++){
    const x=(i-216)*.25,mid=streamCenter(x),w=streamWidth(x)
    for(let j=0;j<=rows;j++){
      const q=j*2/rows-1,offset=(w+.22)*q,k=verts.length/3
      verts.push(x,0,mid+offset)
      wall.push(w-abs(offset),q,mid)
      if(i&&j)index.push(k-rows-2,k-rows-1,k,k,k-1,k-rows-2)
    }
  }
  mesh.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  mesh.setAttribute('bank',new T.Float32BufferAttribute(wall,3))
  mesh.setIndex(index)
  const uniforms={...frame,poolMap:{value:null},poolVP:{value:new T.Matrix4()},wet:{value:0},
    shadeMap:{value:null},shadeVP:{value:key.shadow.matrix},hasShade:{value:0}}
  const mat=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      attribute vec3 bank;
      varying vec3 shore;
      varying vec3 world;
      void main(){
        world=position; shore=bank;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:paper+`
      uniform mat4 poolVP;
      #include <packing>
      uniform sampler2D poolMap,shadeMap;
      uniform mat4 shadeVP;
      uniform float hasShade;
      float sliver(vec3 p,vec2 uv){
        return step(p.z-.001,unpackRGBAToDepth(texture2D(shadeMap,p.xy+uv)));
      }
      uniform float wet;
      varying vec3 shore;
      varying vec3 world;
      float rainPip(vec2 p,float seed,float dx){
        vec2 cell=floor(p);
        vec4 luck=grain(cell+seed);
        float age=fract(.395*t+luck.y);
        vec2 delta=fract(p)-(.31+.38*luck.rb);
        float d=length(delta)+.006*sin(14.*delta.x+3.*t);
        float radius=d-.237*age;
        float profile=1.-smoothstep(.002,.009+dx*.3,abs(radius));
        profile+=.44*(1.-smoothstep(.002,.008+dx*.3,abs(radius+.038)));
        return profile*smoothstep(.72,.934,luck.a)*smoothstep(.0,.144,age)
                      *(1.-smoothstep(.21,.88,age))*(1.-smoothstep(.052,.15,dx));
      }
      void main(){
        vec3 toEye=cameraPosition-world,E=normalize(toEye);
        vec2 p=world.xz;
        float range=length(toEye),footprint=length(fwidth(p));
        float close=1.-smoothstep(7.,21.,range);
        float waterline=shore.x;
        float thin=1.-smoothstep(.005,1.82,waterline);
        // One long standing wave travels downstream. Counter-moving short
        // ripples break the reflected branches into strips, not white noise.
        vec2 bend=grain(p*vec2(.73,.943)-vec2(.121,.056)*t).rb-.5;
        vec2 lane=vec2(p.x,p.y-shore.z*.61+sin(p.x*.46)*.132);
        vec2 broad=grain(lane*vec2(1.2,3.37)+bend*.89-vec2(.285,.16)*t).gr-.5;
        vec2 fleck=grain(lane*vec2(2.91,9.51)+1.1*bend+vec2(.35,.41)*t).ba-.5;
        vec2 detail=grain(lane*vec2(7.35,19.88)-vec2(1.52,.72)*t).bg-.5;
        float pip=rainPip(p*.51,7.,footprint);
        pip+=rainPip(vec2(.67*p.y+.16,.64*p.x),35.,footprint)*.227;
        vec2 slope=(broad*vec2(.06,.131)+fleck*vec2(.034,.069)+detail*.012);
        slope+=pip*(broad*.087+vec2(.003,.024));
        slope*=.49+.51*close;
        vec3 N=normalize(vec3(slope.x,1.,slope.y));
        vec3 R=reflect(-E,N);
        vec4 projection=poolVP*vec4(world,1.);
        vec2 uv=projection.xy/max(projection.w,.001)*.5+.5;
        uv+=slope*vec2(.191,.261)+bend*.003;
        vec2 margin=min(uv,1.-uv);
        float capture=wet*smoothstep(.001,.051,min(margin.x,margin.y))*step(.001,projection.w);
        vec3 mirror=mix(vec3(.123,.067,.213),vec3(.474,.191,.258),sat(R.y));
        mirror=mix(mirror,texture2D(poolMap,uv).rgb,capture);
        mirror*=vec3(.875,.902,1.08);
        float shade=smoothstep(1.44,2.34,abs(p.x+.41+.22*shore.y));
        float skylight=.193+.807*shade;
        // Sample a penumbra in the same atlas as the humid stone path.
        // Blue sky is visible in shadow, direct glints need a leaf gap.
        if(hasShade>.5){
          vec3 sc=(shadeVP*vec4(world,1.)).xyz;
          vec2 span=min(sc.xy,1.-sc.xy);
          vec2 pc=vec2(.0021,.0016);
          float holes=sliver(sc,pc)+sliver(sc,-pc)+sliver(sc,vec2(-pc.x,pc.y))
                     +sliver(sc,vec2(pc.x,-pc.y))+sliver(sc,vec2(0.));
          skylight*=mix(1.,.58+.084*holes,smoothstep(0.,.03,min(span.x,span.y)));
        }
        float flood=smoothstep(.31,.87,.61+bend.r*.63+fleck.x*.084);
        vec3 pool=mix(vec3(.024,.014,.073),vec3(.077,.091,.186),flood);
        pool=mix(pool,vec3(.146,.062,.108),.47*thin);
        // In the thin water a displaced cobble bed shows through two
        // crossed bands of light. The patterns disappear before aliasing.
        if(close>.01){
          vec2 rock=p-E.xz*(.15+.32*(1.-thin))+slope*1.52;
          vec2 id=rock*vec2(3.93,4.98)+bend*.65+vec2(.262*p.y,.155*p.x);
          vec4 nugget=grain(floor(id));
          vec2 local=fract(id)-.5+.26*(nugget.xz-.5);
          local.y+=local.x*(nugget.g-.4);
          local+=.18*detail+.12*fleck;
          float signedRad=length(local*vec2(1.,1.08+.35*nugget.r))-.19-.194*nugget.a;
          float pebble=1.-smoothstep(-.011,.054+footprint,signedRad);
          float bevel=smoothstep(-.22,.194,dot(local,vec2(.66,-.87)));
          vec3 stone=mix(vec3(.023,.016,.054),vec3(.221,.097,.087),nugget.r);
          stone*=.517+.73*bevel+.173*nugget.b;
          float clear=close*(1.-smoothstep(.016,.09,footprint));
          pool=mix(pool,stone,pebble*(.105+.67*thin)*clear);
          vec2 rays=rock*vec2(4.03,4.65)+bend*1.57;
          float knot=sin(rays.x+sin(rays.y-.49*t))*.5+cos(rays.y+sin(rays.x-.46*t))*.5;
          float beam=1.-smoothstep(.013,.135,abs(knot+.48*fleck.x));
          pool+=vec3(.168,.114,.085)*beam*thin*clear*(.43+.58*flood);
        }
        float fresnel=.242+.681*pow(1.-sat(dot(E,N)),2.48);
        vec3 colour=mix(pool*skylight,mirror,fresnel);
        colour*=.645+.355*shade;
        // A narrow ribbon of broken gold runs toward the sun. Irregular
        // leading edges of the short waves catch the last bright light.
        float align=sat(dot(sun,R));
        float light=pow(align,23.);
        float filament=smoothstep(.155,.329,broad.y*.56+fleck.x*.51+.16*detail.r);
        float coverage=1.-smoothstep(.069,.25,footprint);
        float glint=pow(align,118.)*(.13+filament*2.35);
        colour+=vec3(1.,.514,.119)*skylight*(glint+light*(.024+.79*filament));
        colour+=vec3(1.,.812,.442)*pow(align,625.)*skylight*(1.2+filament*2.);
        vec4 line=grain(lane*vec2(1.45,4.28)+.83*bend+.15*broad-vec2(.313,.097)*t);
        float crest=line.g+.21*fleck.x;
        float nib=1.-smoothstep(.003,.014+min(.062,fwidth(crest)*.292),abs(crest-.615));
        float spark=smoothstep(.517,.785,.56*line.b+.44*line.r+.27*broad.x);
        colour+=.73*nib*spark*coverage*skylight*mix(vec3(.261,.276,.415),vec3(.864,.453,.186),light);
        // Broken impasto follows the stream, not the screen. Visually
        // adjacent glints share a crest but are separated by missing paint.
        vec2 plane=mat2(.573,-.819,.819,.573)*(p-vec2(.103,.009)*t);
        plane+=bend*vec2(.061,.029)+broad*vec2(.054,.039);
        vec2 row=plane*vec2(2.47,8.06);
        row.x+=grain(vec2(5.,floor(row.y))).g*2.;
        vec4 tooth=grain(floor(row)+19.);
        vec2 wetStroke=fract(row)-.5;
        wetStroke.y+=wetStroke.x*(tooth.b-.5)*.69+.102*detail.r;
        float crosscut=abs(wetStroke.x+.18*(tooth.y-.5));
        float tipShape=smoothstep(.096,.452,crosscut);
        float dragged=abs(wetStroke.y+.054*fleck.x);
        float body=(1.-smoothstep(.113,.242,dragged+.119*tipShape))*(1.-tipShape);
        float lys=smoothstep(.34,.9,tooth.x+.29*detail.g);
        float wake=smoothstep(.29,.77,.51+.53*broad.r+.29*bend.g+.16*fleck.g);
        float palette=smoothstep(.092,.577,.47*mirror.r+.71*mirror.g+.35*tooth.b);
        float front=1.-smoothstep(.089,.27,footprint);
        float band=body*front*skylight;
        vec3 daub=mix(vec3(.132,.071,.199),vec3(.964,.316,.061),palette);
        colour=mix(colour,daub,band*(.08+.72*lys)*(.45+.55*wake));
        colour+=vec3(1.39,.755,.217)*band*lys*lys*wake*(.087+.84*palette);
        colour*=1.-.29*band*(1.-lys);
        float foam=1.-smoothstep(.009,.048+.26*footprint,abs(waterline-.132-.122*bend.r-.09*broad.x));
        foam*=smoothstep(.485,.712,line.b+.16*fleck.x);
        colour+=vec3(.247,.211,.249)*(foam+.615*pip)*(.51+.49*shade);
        colour=mix(colour,vec3(.29,.129,.163),smoothstep(17.,59.,range)*.78);
        gl_FragColor=vec4(colour,1.);
        `+finish+`
      }
    `
  })
  const surface=new T.Mesh(mesh,mat)
  surface.name='川光 · 雨纹下的错金'
  surface.onBeforeRender=()=>{
    if(!key.shadow.map)return
    uniforms.shadeMap.value=key.shadow.map.texture
    uniforms.hasShade.value=1
  }
  scene.add(surface)
  const mirror=mirrorOfCreek(env,surface,uniforms)
  return {render:mirror.render,dispose(){
    surface.removeFromParent();mesh.dispose();mat.dispose();mirror.dispose()
  }}
}

export function lightwater(env){
  const {T,scene,renderer,mobile}=env
  const sun=new T.Vector3(.055,.145,-1).normalize()
  const oldFog=scene.fog,oldSky=scene.background
  scene.background=new T.Color(0x352450)
  scene.fog=new T.FogExp2(0xed7013,.0069)
  const sky=new T.HemisphereLight(0x978cff,0x872537,1.24)
  const key=new T.DirectionalLight(0xffc069,7.4)
  key.name='InkSun'
  const bounce=new T.DirectionalLight(0x9971cf,.442)
  key.target.position.set(0,3,0)
  key.position.copy(sun).multiplyScalar(61).add(key.target.position)
  key.castShadow=true
  key.shadow.mapSize.setScalar(mobile?1024:2048)
  const frustum=key.shadow.camera
  Object.assign(frustum,{left:-27,right:27,top:15,bottom:-11,near:9,far:111})
  frustum.updateProjectionMatrix()
  key.shadow.bias=-.000205
  key.shadow.normalBias=.023
  key.shadow.radius=1.67
  bounce.position.set(-7,4.6,4.5)
  scene.add(sky,key,key.target,bounce)
  renderer.shadowMap.needsUpdate=true
  const rand=seeded(92019),paperGrain=texture(T,Uint8Array.from({length:128*128*4},()=>rand()*256),128,128,true)
  const frame={t:{value:0},paperGrain:{value:paperGrain},sun:{value:sun}}
  const clearSky=westernOpening(env,frame),clearOrchard=distantOrchard(env)
  const veil=goldenVeil(env,frame,key)
  const creek=braidedCreek(env,frame,key)
  let clock=0
  return {
    update(t){clock=t;frame.t.value=env.reduced?0:t},
    beforeRender(){creek.render(clock)},
    render:veil.render,
    dispose(){
      clearSky();clearOrchard();veil.dispose();creek.dispose();paperGrain.dispose()
      scene.remove(sky,key,key.target,bounce)
      key.shadow.dispose()
      scene.fog=oldFog;scene.background=oldSky
    }
  }
}
