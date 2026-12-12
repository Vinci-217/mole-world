// A clearing after the rain. All directional cues (the break in the clouds,
// leaf shadows, crepuscular light, the seam in the creek) share one sun.
import {clamp,smooth,seeded} from './layout.js'

const PI=Math.PI, TAU=2*PI
const {abs,cos,sin,exp,floor,ceil,sqrt,max,min,pow}=Math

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

// A windblown anvil over the valley, a smaller ragged bank in counterpoint.
// The red and green channels carry the sun-facing slopes, blue is optical
// depth, alpha is coverage. Gradient lighting follows each curled edge.
function paintSky(T,mobile){
  const w=mobile?2048:3584,h=w*3/16,unit=w/TAU,rand=seeded(9193)
  const field=new Float32Array(w*h)
  const pigment=new Uint8Array(w*h*4)
  function roll(x,y,rx,ry,shear,opacity){
    const x0=x*unit+w*.5,y0=y*unit,r=rx*unit,s=ry*unit
    for(let i=floor(x0-r);i<=ceil(x0+r);i++){
      const u=(i-x0)/r,fall=1-u*u
      if(fall<=0)continue
      const mid=y0+u*shear*unit,lim=s*sqrt(fall)
      for(let j=max(floor(mid-lim),0);j<=min(ceil(mid+lim),h-1);j++){
        const v=(j-mid)/s,blob=max(fall-v*v,0)
        if(!blob)continue
        const n=j*w+(i+w)%w,before=field[n],z=opacity*sqrt(blob)*s
        const soft=max(0,1.55-abs(z-before))
        field[n]=max(before,z)+soft*soft*.161
      }
    }
  }
  function band(x,y,rx,ry,slant){
    roll(x,y,rx,ry,slant,1.24)
    const k=ceil(8+8*rx)
    for(let i=0;i<k;i++){
      const u=(i+rand())*2/k-1
      const taper=sqrt(1-u*u)
      const ax=x+rx*u,ay=y+slant*u+ry*(rand()-.36)*.93*taper
      const sx=rx*(.17+.35*rand())*taper,sy=ry*(.42+.93*rand())*taper
      roll(ax,ay,sx,sy,slant*sx/rx,1.14)
      for(let j=0;j<6;j++){
        const a=TAU*(rand()+j)/6
        const r=.18+.38*rand()
        roll(ax+.88*sx*cos(a),ay+.8*sy*sin(a),sx*r,sy*r,slant*sx/rx*r,.83+rand()*.3)
      }
    }
    // The painter drags a few thin, broken strands along the lower edge.
    for(let j=0;j<8;j++){
      const u=rand()*2-1,tail=rx*(.07+.32*rand())
      roll(x+u*rx,y+slant*u-ry*(.7+.87*rand()),tail,.0023+ry*.08*rand(),slant*tail/rx,.76)
    }
  }
  const shapes=[
    [-.75,.391,.43,.118,-.064],[-.464,.329,.294,.07,-.061],
    [-.279,.333,.235,.044,-.038],[-.109,.358,.116,.036,-.029],
    [.093,.294,.129,.012,-.014],[.234,.247,.091,.007,-.007],
    [.12,.506,.283,.064,-.026],[.274,.477,.098,.014,-.002],
    [.314,.422,.097,.007,-.009],[.726,.466,.194,.078,.043],
    [.924,.342,.304,.052,.046],[.794,.275,.111,.015,.011],
    [.570,.211,.172,.01,.008],[.198,.187,.056,.004,-.006],
    [1.11,.521,.212,.117,-.061],[1.383,.299,.173,.042,-.041],
    [1.65,.194,.268,.017,.025],[1.956,.335,.337,.123,.041],
    [2.21,.41,.203,.042,.052],[2.621,.298,.281,.067,-.037],
    [3.019,.254,.238,.021,-.022],[-2.92,.508,.34,.104,.063],
    [-2.554,.359,.224,.052,-.03],[-2.133,.245,.302,.043,.062],
    [-1.82,.304,.155,.082,.048],[-1.611,.58,.272,.15,-.062],
    [-1.238,.28,.165,.026,.013],[-1.012,.194,.235,.024,-.041]
  ]
  for(const shape of shapes)band(...shape)
  for(let i=2*w;i<field.length-2*w;i++){
    const f=field[i]
    if(f<.01)continue
    const dx=(field[i-1]-field[i+1])*.48,dy=(field[i-w]-field[i+w])*.48
    const norm=.5/sqrt(1+dx*dx+dy*dy)
    pigment[i*4]=255*(.5+dx*norm)
    pigment[i*4+1]=255*(.5+dy*norm)
    pigment[i*4+2]=255*clamp(f/(.105*unit))
    pigment[i*4+3]=255*smooth(.56,1.12+unit*.0029,f)
  }
  return texture(T,pigment,w,h)
}

// Elevation, rather than RGB, is the painted information for the ridges.
// Four independent depths enable parallax even when walking on the banks.
function cutRidges(T){
  const n=4096,band=new Uint8Array(n*4),rand=seeded(12137)
  const octaves=[]
  for(let w=8;w<=2048;w*=2)octaves.push(Float32Array.from({length:w},()=>rand()-.5))
  const noise=(f,v)=>{
    const u=v*f.length,t=u-floor(u),k=floor(u),mask=f.length-1
    return f[k&mask]*(1-t)+f[(k+1)&mask]*t
  }
  function spine(u){
    let h=0
    for(let i=0;i<octaves.length;i++)h+=noise(octaves[i],u)*.124*pow(.62,i)
    return h
  }
  for(let i=0;i<n;i++){
    const u=i/n,a=(u-.5)*TAU
    const cone=(mid,w,e)=>pow(max(0,1-abs(a-mid)/w),e)
    const crest=.164+.119*cone(-.082,.29,1.17)+.054*cone(.096,.16,1.27)
               +.124*cone(1.56,.67,1.14)+.081*cone(-1.933,.33,1.09)
    const saddle=.119+.036*sin(a*5.+.232)-.042*cone(.124,.315,1)
    const rim=.065+.04*cos(7*a-.1)+.051*cone(.7,.6,1.6)
    const trees=.047-.026*cos(4*a)+.015*sin(14*a+.27)
    const lines=[crest+spine(u)*.79,saddle+spine(u+.717)*.88,
      rim+spine(u+.39)*.75,trees+spine(u+.513)*.64+rand()*.009]
    for(let k=0;k<4;k++)band[4*i+k]=255*clamp((lines[k]+.095)*2)
  }
  return texture(T,band,n,1)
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
function blueHour(env,frame){
  const {T,scene,mobile}=env
  const banks=paintSky(T,mobile),ridges=cutRidges(T)
  const material=new T.ShaderMaterial({
    uniforms:{...frame,banks:{value:banks},ridges:{value:ridges}},
    side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 aim;
      void main(){
        aim=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
        gl_Position.z=.999994*gl_Position.w;
      }
    `,
    fragmentShader:paper+`
     varying vec3 aim;
     uniform sampler2D banks,ridges;
     vec4 horizon(vec3 d,float r){
       vec3 p=d+cameraPosition/r;
       float u=.5+atan(p.x,-p.z)*.159154943;
       return textureLod(ridges,vec2(u,.5),.36)*.5-.095-p.y;
     }
     void main(){
       vec3 d=normalize(aim),ds=d-sun;
       float e=max(0.,d.y),az=atan(d.x,-d.z),towards=max(0.,dot(d,sun));
       float ray=length(ds),west=exp(-1.44*ray*ray);
       vec3 horizonTint=mix(vec3(.84,.339,.315),vec3(1.36,.653,.219),west);
       vec3 sky=mix(horizonTint,vec3(.173,.189,.489),smoothstep(.055,.464,e));
       sky=mix(sky,vec3(.022,.142,.516),smoothstep(.314,.69,e));
       sky=mix(sky,vec3(.012,.024,.16),smoothstep(.653,1.,e));
       sky+=vec3(.062,.157,.275)*exp(-sq(4.72*(e-.552)));
       sky+=vec3(.73,.302,.106)*west*exp(-sq(6.78*(e-.278)));
       // Fine stretched cirrus lies behind the large bank and crosses the
       // sky much more slowly. Texture coordinates meet at both poles.
       vec2 upper=d.xz/(e+.23);
       vec2 comb=vec2(upper.x+upper.y*.3,upper.y-.081*upper.x);
       vec2 fibre=grain(comb*vec2(2.09,34.6)+vec2(.019,-.009)*t).rg;
       float cirrus=smoothstep(.51,.83,fibre.x*.61+grain(comb*vec2(1.8,11.)+1.4*fibre).b*.39);
       sky=mix(sky,vec3(1.07,.557,.371),.21*cirrus*smoothstep(.26,.73,e));

       vec2 loc=vec2(az,.0)+vec2(-sin(.019*t)*.035,e);
       vec2 seed=d.xz*vec2(18.,21.)+vec2(14.,36.)*e;
       vec2 nick=grain(seed+vec2(-.021*t,.008*t)).rb-.5;
       vec2 rips=grain(seed*3.93+.17*nick).ga-.5;
       vec2 offset=nick*vec2(.032,.026)+rips*vec2(.011,.0098);
       offset+=(grain(seed*11.32+nick*1.26).rb-.5)*.0039;
       vec4 bank=textureLod(banks,vec2(.5,0.)+(loc+offset)*vec2(.15915494,.84882636),.32);
       float face=dot(sun,vec3(cos(az),0.,sin(az)));
       vec2 grad=bank.rg*2.-1.;
       float incidence=grad.x*face-.737*grad.y+nick.r*.19+rips.g*.13;
       float tooth=bank.b+.19*nick.x-.24*incidence;
       vec2 gust=grain(seed*vec2(.65,1.22)+1.74*nick).ga-.5;
       float ash=gust.r+.48*gust.g+.28*rips.r+.54*incidence;
       float curls=smoothstep(.17,.63,ash)*smoothstep(.092,.24,bank.b);
       float lip=smoothstep(.336,.71,ash)*smoothstep(.056,.21,bank.b);
       float fringe=smoothstep(.032,.418,.418-tooth);
       float body=smoothstep(-.36,.45,incidence+.37*nick.y-.61*bank.b);
       vec3 cloud=mix(vec3(.093,.048,.204),vec3(.426,.123,.255),body);
       cloud+=.057*vec3(.94,.37,.92)*smoothstep(.26,.55,bank.b+.22*nick.y);
       cloud+=vec3(.166,.058,.062)*curls+vec3(.196,.086,.064)*lip;
       cloud*=.86+.2*smoothstep(-.56,.25,ash);
       cloud=mix(cloud,vec3(.899,.244,.13),fringe*.82);
       cloud+=vec3(.39,.08,.033)*smoothstep(.43,.755,incidence+gust.r*.39)*(.25+.75*west);
       cloud+=vec3(.942,.541,.161)*smoothstep(.27,.82,incidence+.04-.47*bank.b)*(.35+.65*west);
       cloud+=vec3(.514,.273,.084)*(1.-smoothstep(.006,.124,tooth))*(.4+.6*west);
       sky=mix(sky,cloud,.989*bank.a);
       // Aperture in the sky. Keep the white core small; most of the colour
       // and contrast comes from the apricot edge, not a global bloom pass.
       float width=max(.00063,fwidth(ray));
       float disc=1.-smoothstep(.023-width,.023+width,ray);
       float halo=.255/(.209+sq(ray*7.22))+.116/(.025+sq(ray*7.9));
       sky+=vec3(1.,.551,.139)*halo*(1.-.54*bank.a);
       sky+=vec3(1.,.91,.663)*disc*4.5;
       vec2 span=vec2(dot(d,normalize(vec3(-sun.z,0.,sun.x))),ds.y);
       float spine=exp(-abs(span.y+.036*span.x)*620.-sq(6.31*span.x))
                  +.731*exp(-abs(span.x-.06*span.y)*591.-sq(9.43*span.y))
                  +.47*exp(-abs(span.x-span.y*.947)*582.-sq(span.y*16.))
                  +.28*exp(-abs(span.x+span.y*1.08)*654.-sq(span.y*15.));
       sky+=vec3(1.82,1.52,.77)*spine*step(.6,towards);
       if(d.y<.51){
         float far=horizon(d,385.).r,mid=horizon(d,228.).g;
         float nearRidge=horizon(d,137.).b,woods=horizon(d,76.).a;
         float fringeAA=max(.00095,fwidth(d.y)*.74);
         // Broken facets follow the descending flanks; a few snow seams
         // catch light just below the high point, never on the foothills.
         float drop=max(0.,far);
         float flank=clamp((az+.082)*11.,-1.,1.)*(1.-smoothstep(.16,.43,abs(az+.082)));
         vec2 canyon=vec2(az-(.51*flank+.13)*drop,d.y);
         vec2 wash=grain(canyon*vec2(21.6,17.3)).rg-.5;
         vec2 chisel=grain(canyon*vec2(61.,29.)+1.17*wash).bg-.5;
         vec2 fleck=grain(canyon*vec2(146.,68.)+2.36*chisel).ga-.5;
         float incident=.48*wash.r+.29*chisel.g+.21*chisel.x+.14*fleck.x+.146*flank+.051*face;
         float faceLit=.27*smoothstep(-.21,.14,incident)+.73*smoothstep(.049,.13,incident);
         vec3 rim=mix(vec3(.114,.081,.269),vec3(.313,.143,.237),faceLit);
         float snowHeight=e+.038*chisel.y+.027*fleck.g+.053*wash.r;
         float snow=smoothstep(.212,.229,snowHeight)*(.11+.89*faceLit);
         rim=mix(rim,vec3(.729,.39,.348),snow);
         rim+=vec3(.281,.088,.052)*west*west;
         rim+=vec3(.119,.072,.115)*smoothstep(.006,.115,far);
         rim+=vec3(.044,.023,.037)*smoothstep(.33,.66,fibre.r+gust.g)*exp(-sq((e-.147)*45.));
         sky=mix(sky,rim,smoothstep(-fringeAA,fringeAA,far));
         vec3 ridge=vec3(.084,.074,.248)+vec3(.134,.101,.156)*smoothstep(.001,.106,mid);
         ridge+=vec3(.276,.098,.063)*west*west+vec3(.045,.021,.062)*faceLit;
         sky=mix(sky,ridge,smoothstep(-fringeAA,fringeAA,mid));
         vec3 hill=vec3(.047,.047,.155)+vec3(.117,.055,.094)*smoothstep(.012,.081,nearRidge);
         hill+=vec3(.127,.054,.029)*west+.028*faceLit;
         sky=mix(sky,hill,smoothstep(-fringeAA,fringeAA,nearRidge));
         vec3 treeline=vec3(.055,.032,.104)+vec3(.081,.038,.038)*west;
         sky=mix(sky,treeline,smoothstep(-fringeAA,fringeAA,woods));
       }
       gl_FragColor=vec4(sky,1.);
       `+finish+`
     }
    `
  })
  const dome=new T.Mesh(new T.SphereGeometry(128,48,24),material)
  dome.name='秋岚 · 远山四重与云隙'
  dome.frustumCulled=false
  dome.renderOrder=991
  scene.add(dome)
  return ()=>{dome.removeFromParent();dome.geometry.dispose();material.dispose();banks.dispose();ridges.dispose()}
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
        colour+=vec3(1.,.514,.119)*skylight*(glint+light*(.034+.72*filament));
        colour+=vec3(1.,.812,.442)*pow(align,625.)*skylight*(1.2+filament*2.);
        vec4 line=grain(lane*vec2(1.45,4.28)+.83*bend+.15*broad-vec2(.313,.097)*t);
        float crest=line.g+.21*fleck.x;
        float nib=1.-smoothstep(.003,.014+min(.062,fwidth(crest)*.292),abs(crest-.615));
        float spark=smoothstep(.517,.785,.56*line.b+.44*line.r+.27*broad.x);
        colour+=.73*nib*spark*coverage*skylight*mix(vec3(.261,.276,.415),vec3(.864,.453,.186),light);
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

// Small groups of physically registered light lanes. Their cross-section
// tracks the eye around each opening and vanishes when walked through.
function leafWindows(env,frame,key){
  const {T,scene,ground}=env
  const seed=seeded(610)
  const windows=[
    [-4.5,13.55,1.55,.184],[-2.21,12.53,.29,.127],[-1.53,12.62,.121,.102],
    [-.2,15.71,1.04,.147],[.91,15.52,.115,.122],[1.29,15.21,.27,.077],
    [2.41,9.55,1.20,.098],[3.82,8.71,.32,.086],
    [-6.71,4.19,1.62,.122],[-5.22,3.31,.46,.108],
    [-1.18,-1.76,.67,.096],[7.22,-.55,2.17,.092],[5.79,.8,.28,.113],
    [-3.9,-6.45,1.66,.182],[-1.98,-7.41,.411,.129],
    [3.28,-12.39,1.35,.139],[4.65,-14.1,.196,.102],
    [-6.33,-15,1.67,.087],[.35,-21,1.51,.089],
    [9.65,19.43,2.15,.121],[11.64,18.66,.54,.125],
    [-14.18,15.33,1.21,.116],[-12.52,-4.6,1.56,.121]
  ]
  const v=[],meta=[],ix=[]
  for(const [x,z,r,a] of windows){
    const n=v.length/3,h=max(0,ground(x,z)),noise=seed()
    for(const [across,along] of [[-1,0],[1,0],[1,1],[-1,1]]){
      v.push(x,h-.18,z);meta.push(across*r,along*(19+5.4*noise),a,noise)
    }
    ix.push(n,n+1,n+2,n,n+2,n+3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
  geo.setAttribute('strip',new T.Float32BufferAttribute(meta,4));geo.setIndex(ix)
  const mat=new T.ShaderMaterial({
    uniforms:frame,transparent:true,depthWrite:false,side:T.DoubleSide,
    forceSinglePass:true,blending:T.AdditiveBlending,
    vertexShader:`
      uniform vec3 sun;
      attribute vec4 strip;
      varying vec4 paint;
      varying vec3 point;
      void main(){
        vec3 eye=cameraPosition-position;
        vec3 tangent=cross(sun,eye);
        float along=step(7.,strip.y);
        vec3 p=position+sun*strip.y+normalize(tangent+vec3(.00001))*strip.x*(1.-.26*along);
        paint=vec4(sign(strip.x),along,strip.z*smoothstep(.38,2.18,length(tangent)),strip.w);
        point=p;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:paper+`
      varying vec4 paint;
      varying vec3 point;
      void main(){
        vec3 ray=point-cameraPosition;
        float dist=length(ray),phase=dot(sun,normalize(ray));
        float forward=pow(max(phase,0.),3.);
        float edge=1.-smoothstep(.037,1.,abs(paint.x));
        float variation=grain(vec2(9.*paint.x+t*.082,119.*paint.w+.15*paint.y)).b;
        float split=.813+.187*smoothstep(.22,.81,variation);
        float angle=smoothstep(-.55,.85,phase)*.47+forward*.53;
        float shaft=edge*split*paint.z*(.23+.88*angle);
        shaft*=smoothstep(.009,.163,paint.y)*(1.-smoothstep(.59,.99,paint.y));
        shaft*=smoothstep(.64,3.34,dist)*(1.-smoothstep(27.,49.,dist));
        gl_FragColor=vec4(vec3(1.,.591,.183)*shaft,1.);
      }
    `
  })
  const air=new T.Mesh(geo,mat)
  air.name='林隙 · 斜照成束'
  air.frustumCulled=false
  air.renderOrder=19
  air.userData.noReflection=true
  scene.add(air)
  // A five by five penumbra test in the *directional shadow atlas*, in
  // the vertex shader only. Flare follows openings in the canopy rather
  // than staying glued to the screen when a trunk crosses the source.
  const glass=new T.ShaderMaterial({
    uniforms:{sun:frame.sun,shadowTex:{value:null},lightVP:{value:key.shadow.matrix},
              extent:{value:1},available:{value:0}},
    transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
    vertexShader:`
      #include <packing>
      uniform sampler2D shadowTex;
      uniform mat4 lightVP;
      uniform vec3 sun;
      uniform float extent,available;
      varying vec2 shift;
      varying float exposure;
      void main(){
        vec4 centre=projectionMatrix*viewMatrix*vec4(sun,0.);
        vec2 scale=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
        vec2 arc=position.xy*.334;
        shift=arc;
        exposure=0.;
        vec2 n=centre.xy/max(.012,centre.w);
        if(centre.w>0.&&available>.5&&abs(n.x)<1.55&&abs(n.y)<1.55){
          vec4 p=lightVP*vec4(cameraPosition,1.);
          for(int k=-2;k<=2;k++)for(int j=-2;j<=2;j++){
            vec2 uv=p.xy+vec2(float(j),float(k))*extent;
            vec4 raw=texture2D(shadowTex,uv);
            exposure+=step(p.z-.0005,unpackRGBAToDepth(raw))*.04;
          }
          vec2 border=min(p.xy,1.-p.xy);
          exposure*=smoothstep(.0,.023,min(border.x,border.y));
          exposure*=1.-smoothstep(1.0,1.42,max(abs(n.x),abs(n.y)));
        }
        gl_Position=vec4(n+scale*arc,0.,1.);
      }
    `,
    fragmentShader:`
      varying vec2 shift;
      varying float exposure;
      void main(){
        float r=length(shift);
        float x=exp(-abs(shift.y+.036*shift.x)*388.-r*6.2);
        float glow=.168*exp(-r*13.)+.247*exp(-r*32.);
        vec3 lens=vec3(1.,.413,.103)*glow+vec3(.321,.17,.104)*x;
        gl_FragColor=vec4(lens*exposure*(1.-smoothstep(.213,.334,r)),1.);
      }
    `
  })
  const glint=new T.Mesh(new T.PlaneGeometry(2,2),glass)
  glint.name='余耀 · 穿过树隙'
  glint.onBeforeRender=()=>{
    if(!key.shadow.map)return
    glass.uniforms.shadowTex.value=key.shadow.map.texture
    glass.uniforms.available.value=1
    glass.uniforms.extent.value=.116/(key.shadow.camera.right-key.shadow.camera.left)
  }
  glint.frustumCulled=false;glint.renderOrder=98;glint.userData.noReflection=true
  scene.add(glint)
  return ()=>{
    air.removeFromParent();geo.dispose();mat.dispose()
    glint.removeFromParent();glint.geometry.dispose();glass.dispose()
  }
}

export function lightwater(env){
  const {T,scene,renderer,mobile}=env
  const sun=new T.Vector3(.42,.35,-.85).normalize()
  const oldFog=scene.fog,oldSky=scene.background
  scene.background=new T.Color(0x352450)
  scene.fog=new T.FogExp2(0xffb789,.016)
  const sky=new T.HemisphereLight(0xa8baff,0x904767,1.2)
  const key=new T.DirectionalLight(0xffca77,4.78)
  const bounce=new T.DirectionalLight(0xb3acff,.58)
  key.target.position.set(0,3,0)
  key.position.copy(sun).multiplyScalar(61).add(key.target.position)
  key.castShadow=true
  key.shadow.mapSize.setScalar(mobile?1024:2048)
  const frustum=key.shadow.camera
  Object.assign(frustum,{left:-33,right:33,top:21,bottom:-18,near:9,far:111})
  frustum.updateProjectionMatrix()
  key.shadow.bias=-.000205
  key.shadow.normalBias=.038
  key.shadow.radius=1.67
  bounce.position.set(-7,4.6,4.5)
  scene.add(sky,key,key.target,bounce)
  renderer.shadowMap.needsUpdate=true
  const rand=seeded(92019),paperGrain=texture(T,Uint8Array.from({length:128*128*4},()=>rand()*256),128,128,true)
  const frame={t:{value:0},paperGrain:{value:paperGrain},sun:{value:sun}}
  const clearSky=blueHour(env,frame)
  const clearAir=leafWindows(env,frame,key)
  const creek=braidedCreek(env,frame,key)
  let clock=0
  return {
    update(t){clock=t;frame.t.value=env.reduced?0:t},
    beforeRender(){creek.render(clock)},
    dispose(){
      clearSky();clearAir();creek.dispose();paperGrain.dispose()
      scene.remove(sky,key,key.target,bounce)
      key.shadow.dispose()
      scene.fog=oldFog;scene.background=oldSky
    }
  }
}
