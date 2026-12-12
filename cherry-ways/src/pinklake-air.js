import {seeded,smooth,clamp} from './layout.js'
import {tau} from './pinklake-ink.js'
const {max,min,sin,cos,abs,floor,ceil,pow,sqrt}=Math
function wash(T,w,h,bytes,repeat=false){
 const m=new T.DataTexture(bytes,w,h,T.RGBAFormat)
 m.wrapS=T.RepeatWrapping;if(repeat)m.wrapT=T.RepeatWrapping
 m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter
 m.generateMipmaps=true;m.needsUpdate=true
 return m
}

// Angular profiles of four ridgelines and the low trees on the opposite bank.
function ranges(T){
 const n=4096,band=new Uint8Array(n*4),rand=seeded(241113)
 const fields=[]
 for(let w=8;w<=2048;w*=2)fields.push(Float32Array.from({length:w},()=>rand()-.5))
 function broken(u){
  let elev=0
  for(let i=0;i<fields.length;i++){
   const cell=fields[i],s=u*cell.length,j=floor(s),f=s-j,mask=cell.length-1
   elev+=(cell[j&mask]*(1-f)+cell[(j+1)&mask]*f)*.067*pow(.582,i)
  }
  return elev
 }
 for(let i=0;i<n;i++){
  const u=i/n,a=(u-.5)*tau
  const peak=(mid,w)=>pow(max(0,1-abs(a-mid)/w),1.42)
  const summit=.079+.138*peak(-.019,.29)+.049*peak(-.21,.25)+.093*peak(.73,.61)
            +.09*peak(-.96,.45)+.151*peak(2.84,.37)+.114*peak(-1.63,.54)
  const low=.049+.018*cos(a*7+1.3)+.052*peak(-.36,.26)+.054*peak(.61,.48)
  const edge=.034+.011*sin(11*a+1.8)+.027*peak(-.42,.37)
  const values=[summit+broken(u)*.539,low+broken(u+.51)*.53,
   edge+broken(u+.174)*.334,.016+.007*sin(a*7+1.05)+broken(u+.18)*.19+rand()*.004]
  for(let j=0;j<4;j++)band[i*4+j]=255*clamp(values[j]*3.4)
 }
 return wash(T,n,1,band)
}

// Loose, wind-stretched strokes of cloud. The base wash, one bright lip and
// a ragged trail of fine flecks are painted together in angular space.
function cirrus(T,mobile){
 const w=mobile?2048:3072,h=w*3/16,k=w/tau,rand=seeded(12573)
 const tex=new Uint8Array(w*h*4)
 function plume(az,el,rx,ry,drift,value,depth){
  const x=az*k+w*.5,y=el*k,r=rx*k,d=ry*k
  for(let i=floor(x-r);i<=ceil(x+r);i++){
   const t=(i-x)/r,lim=sqrt(max(0,1-t*t)),center=y+drift*t*k
   for(let j=max(0,floor(center-d*lim));j<=min(h-1,ceil(center+d*lim));j++){
    const f=(j-center)/(lim*d+.0001)
    if(abs(f)>=1)continue
    const coverage=clamp((1-abs(f))*d+.24)*clamp((1-abs(t))*r)
    const px=((i+w)%w+j*w)*4
    const paint=coverage*value
    if(255*paint<tex[px+3])continue
    tex[px]=255*clamp(.46-.42*f+.12*t)
    tex[px+1]=255*clamp((1-f*f)*lim*depth)
    tex[px+2]=255*clamp(.61*depth+.25*lim)
    tex[px+3]=255*paint
   }
  }
 }
 const groups=[
  [-.96,.522,.49,.082,-.145],[-.68,.387,.27,.039,-.057],
  [-.452,.301,.256,.037,-.047],[-.281,.259,.121,.011,-.022],
  [-.475,.548,.314,.023,-.066],[-.221,.452,.121,.009,-.024],
  [-.171,.368,.223,.009,-.025],[.022,.247,.105,.004,-.009],
  [.36,.294,.226,.011,.035],[.647,.368,.28,.048,.092],
  [.847,.267,.47,.033,.042],[.847,.573,.33,.056,.114],
  [.321,.205,.112,.004,.012],[.12,.121,.076,.002,.005],
  [.466,.137,.169,.008,.015],[1.256,.249,.269,.016,-.039],
  [1.67,.345,.32,.045,-.049],[2.224,.158,.374,.024,-.008],
  [2.597,.47,.49,.044,.068],[3.02,.339,.259,.027,.022],
  [-2.97,.25,.245,.046,-.021],[-2.443,.329,.467,.017,.088],
  [-2.051,.171,.448,.025,.021],[-1.472,.223,.31,.018,-.059]
 ]
 for(const [x,y,w,h,a] of groups){
  plume(x,y,w,h,a,.92,.89)
  for(let i=0;i<28;i++){
   const q=rand()*2-1,d=sqrt(1-q*q)
   const cx=x+w*q,cy=y+a*q+(rand()-.326)*h*d*2.36
   const r=d*(.07+.26*rand()),s=d*(.17+rand()**2*1.13)
   plume(cx,cy,w*r,h*s,a*r,.69+.31*rand(),.48+.47*rand())
   for(let n=0;n<5;n++){
    const u=rand()*2-1,v=rand()*2-1,rx=r*(.09+.42*rand())
    plume(cx+r*w*u,cy+a*r*u+v*s*h,w*rx,h*s*(.15+.46*rand()),rx*a,.62+.35*rand(),.36+.41*rand())
   }
  }
  for(let i=0;i<22;i++){
   const u=rand()*2.34-1.17,r=.034+.268*rand()
   plume(x+u*w,y+u*a-h*(1+1.58*rand()),r*w,h*(.012+.062*rand())+.0007,r*a,.42+.57*rand(),.23)
  }
 }
 return wash(T,w,h,tex)
}
const paper=`
 uniform float age;
 uniform vec3 sun;
 uniform sampler2D granules;
 float sq(float p){return p*p;}
 float sat(float q){return clamp(q,0.,1.);}
 vec4 wash(vec2 p){return texture2D(granules,(p+.5)/128.);}
`
const finish=`
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
`
function dusk(e,frame){
 const {T,scene,mobile}=e
 const hills=ranges(T),clouds=cirrus(T,mobile)
 const paint=new T.ShaderMaterial({
  uniforms:{...frame,clouds:{value:clouds},hills:{value:hills}},
  side:T.BackSide,depthWrite:false,
  vertexShader:`
    varying vec3 horizon;
    void main(){
     horizon=position;
     gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
     gl_Position.z=.999996*gl_Position.w;
    }`,
  fragmentShader:paper+`
   uniform sampler2D clouds,hills;
   varying vec3 horizon;
   vec4 band(vec3 d,float r){
    vec3 p=normalize(d*r+cameraPosition);
    return textureLod(hills,vec2(.5+.15915494*atan(p.x,-p.z),.5),.26)/3.4-p.y;
   }
   void main(){
    vec3 d=normalize(horizon);
    float az=atan(d.x,-d.z),e=max(0.,d.y),toLight=max(0.,dot(d,sun));
    float angular=length(d-sun),warm=exp(-sq(angular*1.32));
    vec3 sky=mix(vec3(.73,.312,.487),vec3(1.13,.537,.413),warm);
    sky=mix(sky,vec3(.604,.194,.391),smoothstep(.081,.278,e));
    sky=mix(sky,vec3(.152,.134,.449),smoothstep(.236,.529,e));
    sky=mix(sky,vec3(.02,.053,.256),smoothstep(.463,.859,e));
    sky+=vec3(.068,.154,.188)*exp(-sq((e-.532)*6.51));
    sky+=vec3(.48,.113,.085)*warm*exp(-sq((e-.19)*10.2));
    vec2 card=d.xz/(.223+e);
    vec2 strokes=vec2(card.x+card.y*.42,card.y-.057*card.x);
    vec2 comb=wash(strokes*vec2(2.64,21.12)-age*vec2(.013,.003)).rb-.5;
    float streak=wash(strokes*vec2(2.4,61.)+.81*comb).g;
    float thread=smoothstep(.23,.67,streak*.42+.94*comb.x);
    sky+=vec3(.194,.071,.088)*thread*smoothstep(.05,.52,e);
    vec2 q=d.xz*vec2(24.,32.)+vec2(19.,53.)*e;
    vec2 ragged=wash(q+age*vec2(.009,.022)).gr-.5;
    vec2 small=wash(q*3.57+ragged).gb-.5;
    vec2 shear=vec2(sin(.012*age)*.033,0.)+.018*ragged+.0061*small;
    vec2 uv=(vec2(az,e)+shear)*vec2(.15915494,.84882636)+vec2(.5,0.);
    vec4 form=textureLod(clouds,uv,.19);
    float lip=smoothstep(.47,.91,form.r+.34*ragged.x+.119*small.y);
    float deep=smoothstep(.225,.776,form.b*.5+.57*form.g+ragged.y*.259);
    vec3 shadow=mix(vec3(.853,.32,.441),vec3(.159,.085,.294),deep);
    vec3 bank=mix(shadow,vec3(1.136,.369,.321),lip*.84);
    bank+=vec3(.756,.373,.184)*lip*lip*warm;
    bank+=vec3(.167,.051,.139)*small.y;
    sky=mix(sky,bank,form.a*.912);
    // White-gold core and its thin horizontal halation in the damp air.
    float edge=max(.00062,fwidth(angular));
    float source=1.-smoothstep(.025-edge,.025+edge,angular);
    float bloom=.063/(.065+sq(angular*6.127))+.31*exp(-sq(angular*5.7));
    sky+=vec3(1.68,.941,.352)*bloom+vec3(2.1,1.78,1.34)*source;
    float ray=exp(-abs(d.y-sun.y)*673.-sq(7.*angular));
    sky+=ray*vec3(1.32,.863,.343);
    if(d.y<.38){
     float aa=max(.00083,fwidth(d.y)*.83);
     float peak=band(d,391.).r,mid=band(d,204.).g,shelf=band(d,128.).b,birch=band(d,84.).a;
     float flank=clamp((az+.019)*11.,-1.,1.);
     vec2 plane=vec2(az-(.81*flank+.216)*peak,e);
     vec2 cut=wash(plane*vec2(46.,24.)+ragged*.46).rb-.5;
     vec2 crease=wash(plane*vec2(146.,68.)+1.83*cut).ga-.5;
     float light=.22*flank+.44*cut.x+.32*cut.y+.16*crease.x+.12*crease.y;
     float face=.67*smoothstep(.039,.147,light)+.33*smoothstep(-.23,.25,light);
     float snow=smoothstep(.122,.151,e+.038*cut.y+.018*crease.x+.009*ragged.g);
     vec3 mountain=mix(vec3(.198,.128,.339),vec3(.474,.201,.323),face);
     mountain=mix(mountain,mix(vec3(.48,.257,.478),vec3(.968,.517,.51),face),snow);
     mountain+=vec3(.189,.047,.032)*warm+.147*smoothstep(.001,.141,peak);
     sky=mix(sky,mountain,smoothstep(-aa,aa,peak));
     vec3 shade=vec3(.105,.087,.219)+vec3(.168,.052,.069)*warm+.023*face;
     sky=mix(sky,shade+.079*smoothstep(.004,.068,mid),smoothstep(-aa,aa,mid));
     vec3 shore=vec3(.064,.061,.156)+vec3(.128,.05,.065)*warm+.014*face;
     sky=mix(sky,shore,smoothstep(-aa,aa,shelf));
     sky=mix(sky,vec3(.056,.034,.116)+vec3(.079,.023,.041)*warm,smoothstep(-aa,aa,birch));
     float veil=.44*exp(-sq((e-.036)*40.))+.23*exp(-sq((e-.006)*98.));
     vec2 spun=wash(d.xz*vec2(9.,11.)+d.y*vec2(16.,141.)+ragged*.61).rb-.5;
     float spindle=.69+.21*spun.x+.2*spun.y+.11*small.r;
     sky=mix(sky,vec3(.854,.424,.635),veil*spindle);
     sky+=vec3(.451,.182,.089)*exp(-sq(angular*6.87));
    }
    gl_FragColor=vec4(sky,1.);
    `+finish+`
   }`
 })
 const dome=new T.Mesh(new T.SphereGeometry(221,48,24),paint)
 dome.name='镜岚 · 桃云与四重远山';dome.frustumCulled=false;dome.renderOrder=997
 scene.add(dome)
 return ()=>{dome.removeFromParent();dome.geometry.dispose();paint.dispose();clouds.dispose();hills.dispose()}
}

// A view reflected across y=0. Its oblique near plane coincides with the
// water so terrain below it can never leak into the reflected skyline.
function mirror(e,plane,uniforms){
 const {T,renderer,camera,scene,mobile}=e
 const eye=new T.PerspectiveCamera(),aim=new T.Vector3(),up=new T.Vector3()
 const flat=new T.Plane(),clip=new T.Vector4(),other=new T.Vector4()
 const prev=new T.Vector3(999,999,999),turn=new T.Quaternion()
 const y=new T.Vector3(0,1,0),without=[],hidden=[]
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true,generateMipmaps:false})
 uniforms.image.value=target.texture
 let last=-10,aspect=0,fov=0
 function render(t){
  const p=camera.position
  camera.getWorldDirection(aim)
  if(aim.y>.82)return
  if(aspect===camera.aspect&&fov===camera.fov&&!renderer.shadowMap.needsUpdate){
   const drift=prev.distanceToSquared(p)+turn.angleTo(camera.quaternion)*6
   if(drift<.0002&&(e.reduced||t-last<(mobile?.35:.216)))return
   if(drift<.19&&t>last&&t-last<(mobile?.083:.047))return
  }
  if(aspect!==camera.aspect){
   const horizontal=camera.aspect>1
   const a=mobile?568:861,b=mobile?331:516
   target.setSize(horizontal?a:b,horizontal?b:a)
  }
  if(!without.length)scene.traverse(o=>{if(o.userData.noReflection)without.push(o)})
  aspect=camera.aspect;fov=camera.fov;last=t
  prev.copy(p);turn.copy(camera.quaternion)
  eye.position.set(p.x,-p.y,p.z)
  aim.y=-aim.y;aim.add(eye.position)
  up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1
  eye.up.copy(up);eye.lookAt(aim);eye.updateMatrixWorld()
  const mp=eye.projectionMatrix.copy(camera.projectionMatrix),el=mp.elements
  // Pad both edges so reflected waves can bend outside the viewport.
  el[0]*=.912;el[5]*=.912
  uniforms.mirrorVP.value.multiplyMatrices(mp,eye.matrixWorldInverse)
  flat.set(y,-.005).applyMatrix4(eye.matrixWorldInverse)
  clip.set(flat.normal.x,flat.normal.y,flat.normal.z,flat.constant)
  other.set((Math.sign(clip.x)+el[8])/el[0],(Math.sign(clip.y)+el[9])/el[5],-1,(1+el[10])/el[14])
  clip.multiplyScalar(2/clip.dot(other))
  el[2]=clip.x;el[6]=clip.y;el[10]=clip.z+1-.00022;el[14]=clip.w
  eye.projectionMatrixInverse.copy(mp).invert()
  const old=renderer.getRenderTarget()
  plane.visible=false
  try{
   for(const o of without)if(o.visible){o.visible=false;hidden.push(o)}
   renderer.setRenderTarget(target);renderer.render(scene,eye)
  }finally{
   renderer.setRenderTarget(old)
   plane.visible=true
   for(const o of hidden)o.visible=true
   hidden.length=0
  }
 }
 return {render,dispose:()=>target.dispose()}
}

function mirrorLake(e,frame){
 const {T,scene}=e
 const uniforms={...frame,image:{value:null},mirrorVP:{value:new T.Matrix4()}}
 const mat=new T.ShaderMaterial({
  uniforms,
  vertexShader:`
    varying vec3 world;
    void main(){
     world=(modelMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
  fragmentShader:paper+`
    uniform sampler2D image;
    uniform mat4 mirrorVP;
    varying vec3 world;
    float halo(vec2 p,float seed){
     vec2 base=floor(p);
     vec4 drop=wash(base+seed);
     float age01=fract(age*.177+drop.y);
     float x=length(fract(p)-(.287+.426*drop.rb))-.198*age01;
     float dx=min(.019,.32*length(fwidth(p)));
     float ring=1.-smoothstep(.0006,.0034+dx,abs(x));
     ring+=.29*(1.-smoothstep(.001,.0026+dx,abs(x+.027)));
     return ring*smoothstep(.78,.94,drop.a)*smoothstep(.013,.18,age01)
                *(1.-smoothstep(.26,.96,age01));
    }
    void main(){
     vec3 E=normalize(cameraPosition-world);
     vec2 p=world.xz;
     float range=length(cameraPosition-world),edge=length(fwidth(p));
     float tight=1.-smoothstep(7.,27.,range);
     vec2 shift=wash(p*.327-age*vec2(.042,.039)).rg-.5;
     vec2 skin=wash(p*vec2(.656,3.34)+shift*.41-vec2(.116,.15)*age).gb-.5;
     vec2 ink=wash(p*vec2(1.56,9.79)+shift*.99+vec2(.193,.312)*age).br-.5;
     vec2 broken=wash(p*vec2(4.11,19.5)-age*vec2(.427,.58)).gr-.5;
     float rain=halo(p*.24,16.)*tight;
     vec2 slope=(skin*vec2(.019,.057)+ink*vec2(.012,.036)+broken*.0068);
     slope*=.41+.59*tight;
     slope+=rain*(skin*.042+vec2(.003,.007));
     vec3 R=reflect(-E,normalize(vec3(slope.x,1.,slope.y)));
     vec4 mirror=mirrorVP*vec4(world,1.);
     vec2 uv=mirror.xy/max(.0001,mirror.w)*.5+.5;
     uv+=slope*vec2(.134,.316)+shift*.0014;
     vec2 border=min(uv,1.-uv);
     float keep=smoothstep(.002,.029,min(border.x,border.y))*step(.001,mirror.w);
     vec3 reflectance=mix(vec3(.182,.118,.291),vec3(.672,.305,.467),1.-sat(R.y*1.49));
     reflectance=mix(reflectance,texture2D(image,uv).rgb,keep);
     vec3 pool=mix(vec3(.023,.041,.133),vec3(.106,.08,.248),sat(.62+.93*shift.r));
     float fres=.312+.661*pow(1.-sat(E.y),1.69);
     vec3 water=mix(pool,reflectance*vec3(.881,.917,1.092),fres);
     float gold=sat(dot(sun,R));
     float sparkle=smoothstep(.116,.366,skin.y*.61+ink.x*.54+broken.r*.226);
     float sheen=pow(gold,142.);
     float glint=pow(gold,833.);
     float anti=1.-smoothstep(.074,.32,edge);
     water+=vec3(.944,.412,.151)*sheen*(.054+.65*sparkle);
     water+=vec3(1.13,.741,.32)*glint*(.27+sparkle*1.81);
     vec4 lane=wash(p*vec2(.64,4.26)+.71*shift+.29*skin-vec2(.179,.135)*age);
     float crest=lane.r+.176*ink.g;
     float stroke=1.-smoothstep(.004,.013+min(.066,fwidth(crest)*.29),abs(crest-.611));
     float peak=smoothstep(.571,.827,.57*lane.b+.43*lane.g+.218*skin.x);
     water+=stroke*peak*anti*mix(vec3(.344,.292,.37),vec3(.878,.46,.348),sheen);
     water+=rain*vec3(.208,.116,.178);
     water=mix(water,vec3(.542,.299,.468),.31*smoothstep(46.,173.,range));
     gl_FragColor=vec4(water,1.);
     `+finish+`
    }`
 })
 const surface=new T.Mesh(new T.PlaneGeometry(560,560),mat)
 surface.rotation.x=-Math.PI/2;surface.name='照影 · 风过湖心'
 scene.add(surface)
 const lake=mirror(e,surface,uniforms)
 return {render:lake.render,dispose(){
  lake.dispose();surface.removeFromParent();surface.geometry.dispose();mat.dispose()
 }}
}
export function lakeAir(e){
 const {T,scene,mobile,renderer}=e
 const sun=new T.Vector3(.198,.144,-.971).normalize()
 const sky=new T.HemisphereLight(0xe1ddff,0xb76a9c,1.54)
 const key=new T.DirectionalLight(0xffbd81,4.85)
 const fill=new T.DirectionalLight(0xc0b7ff,.79)
 key.target.position.set(-1.5,1.8,4)
 key.position.copy(key.target.position).addScaledVector(sun,73)
 key.shadow.mapSize.setScalar(mobile?1024:2048)
 Object.assign(key.shadow.camera,{left:-28,right:28,top:13,bottom:-10,near:12,far:128})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.bias=-.00022;key.shadow.normalBias=.024
 key.castShadow=true
 fill.position.set(-12,6.1,3)
 const oldFog=scene.fog,oldBG=scene.background
 scene.fog=new T.FogExp2(0xffa9c3,.0124)
 scene.background=new T.Color(0xa96795)
 scene.add(sky,key,key.target,fill)
 renderer.shadowMap.needsUpdate=true
 const rnd=seeded(88413),granules=wash(T,128,128,Uint8Array.from({length:128*128*4},()=>rnd()*256),true)
 const frame={sun:{value:sun},age:{value:0},granules:{value:granules}}
 const clearSky=dusk(e,frame),pool=mirrorLake(e,frame)
 let time=0
 return {update(t){time=t;frame.age.value=e.reduced?0:t},
  beforeRender(){pool.render(time)},
  dispose(){
   clearSky();pool.dispose();granules.dispose();key.shadow.dispose()
   scene.remove(sky,key,key.target,fill)
   scene.fog=oldFog;scene.background=oldBG
  }}
}
