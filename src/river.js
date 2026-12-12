import {air,outColor} from './common.js'
export function init(env){
 const {T,renderer,camera,scene,river,breadth,frame,mobile}=env
 const g=new T.BufferGeometry(),v=[],a=[],faces=[]
 const rows=14
 for(let i=0;i<=540;i++){
  const x=(i-270)*.36, z=river(x), b=breadth(x)+.15
  for(let j=0;j<=rows;j++){
   const q=j*2/rows-1,id=v.length/3
   v.push(x,0,z+q*b);a.push((1-Math.abs(q))*b,q)
   if(i&&j)faces.push(id-rows-2,id-rows-1,id,id,id-1,id-rows-2)
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('bank',new T.Float32BufferAttribute(a,2));g.setIndex(faces)
 const mirror=new T.PerspectiveCamera(),pt=new T.Vector3(),up=new T.Vector3()
 const reflectMap=new T.WebGLRenderTarget(mobile?336:672,mobile?222:387,{depthBuffer:true,generateMipmaps:false})
 const uniforms={...frame,mirrorVP:{value:new T.Matrix4()},reflectMap:{value:reflectMap.texture},reflectMix:{value:0}}
 const mat=new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,
  vertexShader:`
   varying vec3 water;
   varying vec2 wall;
   attribute vec2 bank;
   void main(){
    water=position;wall=bank;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }
  `,
  fragmentShader:air+`
   varying vec3 water;
   varying vec2 wall;
   uniform mat4 mirrorVP;
   uniform sampler2D reflectMap;
   uniform float reflectMix,creekSpell;
   // A seed touches the surface; two rings expand, attenuate and die.
   float wakeAt(vec2 p,float offset){
    float t=fract(.258*airTime+offset);
    float a=length(p)+.013*sin(p.x*28.+airTime)+.007*cos(p.y*17.3+2.1*airTime);
    float r=a-.85*t;
    float k=1.-smoothstep(.004,.026,abs(r));
    k+=.66*(1.-smoothstep(.007,.019,abs(r+.12)));
    return smoothstep(0.,.14,t)*(1.-smoothstep(.31,.9,t))*k;
   }
   void main(){
    vec3 eye=cameraPosition-water,d=normalize(eye);
    vec2 p=water.xz,flow=vec2(airTime*.48,airTime*.2);
    vec4 bend=dn(p*.58-flow*.36);
    vec2 big=dn((p-flow)*vec2(1.1,2.8)+bend.rg*1.1).ga-.5;
    vec2 mid=dn((p+flow*.42)*vec2(3.4,7.8)+bend.xy*2.).br-.5;
    vec2 glint=dn((p-flow*.37)*vec2(7.,14.)+bend.zy).ra-.5;
    // Slow, legible wave planes. Reserve the smallest frequencies for
    // split glints; they should not shear the entire reflected landscape.
    // Apply the old lake's layered advected frequencies to the reflection
    // distortion, but keep depth/flow/bridge occlusion of the new creek.
    float broad=dn(p*vec2(.83,3.)-vec2(.14,.66)*airTime).r;
    float chop=dn(p*vec2(1.7,7.4)+airTime*.83).g;
    float roll=.5*(broad+chop)-.5;
    vec2 curl=(big*.036+mid*.013+glint*.004)*mix(1.,.54,smoothstep(12.,41.,length(eye)))+vec2(roll*.009,roll*.027);
    float dots=wakeAt(p-vec2(-4.51,4.63),.285)+wakeAt(p-vec2(-1.69,4.96),.734)+wakeAt(p-vec2(1.08,3.19),.497);
    curl+=dots*(mid*.21+vec2(.006,.012));
    vec2 altar=(p-vec2(-8.8,.65))*vec2(.79,1.31);
    float ringRadius=length(altar)+.18*sin(p.x*1.15+.86*airTime)+.085*sin(p.y*3.71+airTime*.42);
    float waveAge=fract(.18*airTime);
    float tideFace=1.-smoothstep(.018,.20,abs(ringRadius-5.3*waveAge));
    float reach=(1.-smoothstep(4.1,8.9,ringRadius))*creekSpell*dreamAmount;
    curl+=reach*tideFace*(vec2(sin(p.y*3.),cos(p.x*2.))*.12);
    vec3 n=normalize(vec3(curl.x,1.,curl.y));
    float highView=smoothstep(15.,32.,length(eye));
    float fres=.085+.823*pow(1.-sat(dot(n,d)),mix(3.33,2.04,highView));
    vec3 ref=reflect(-d,n);
    vec3 mirror=mix(airColor,skyColor,smoothstep(.05,.65,ref.y))*.86;
    if(reflectMix>.001){
     vec4 projected=mirrorVP*vec4(water,1.);
     vec2 uv=projected.xy/projected.w*.5+.5;
     uv+=curl*vec2(.165,.296);
     vec2 border=min(uv,1.-uv);
     float fade=smoothstep(.008,.078,min(border.x,border.y))*step(.01,projected.w);
     mirror=mix(mirror,texture2D(reflectMap,uv).rgb,fade*reflectMix);
    }
    float depth=smoothstep(.025,2.32,wall.x+.36*(bend.x-.5));
    // Honey coloured shallows run into a band of jade then deeper blue.
    float shoal=smoothstep(.035,.82,depth);
    vec3 pond=mix(vec3(.248,.361,.222),vec3(.028,.362,.307),shoal);
    pond=mix(pond,vec3(.018,.181,.286),smoothstep(.30,1.,depth));
    pond*=mix(vec3(1.),vec3(.82,.931,1.41),moonFlux);
    float wave=1.-smoothstep(.017,.087,abs(.51-.82*bend.x-.17*bend.g-.21*mid.r));
    float slope=sat(.38+dn(p*.106).g*.87);
    float arch=1.-smoothstep(1.,2.74,abs(p.x+9.-wall.y*.7));
    float mask=mix(slope,.157,arch);
    float lengthEye=length(eye);
    float pool=1.-smoothstep(6.,20.,lengthEye);
    float luster=0.,fringe=0.;
    float footprint=fwidth(p.x)+fwidth(p.y);
    if(pool>.001){
     // The shallow bed is displaced independently of the reflected sky.
     // Its refracted light network bends with two counter-propagating waves.
     vec2 bed=p+curl*(1.1+1.12*depth)-d.xz*(.14+.43*depth);
     vec2 shift=dn(bed*.91-flow*.42).gb-.5;
     vec2 cut=bed*vec2(2.5,2.87)+shift*.67;
     vec2 grid=twirl*cut+.67*dn(cut*.53).rg;
     vec4 mineral=dn(floor(grid)+.5);
     vec2 grain=fract(grid)-.5+.254*(mineral.rb-.5);
     grain.y*=1.+.57*mineral.g;
     float radius=length(grain)*(.966+.53*mineral.b);
     float cobble=1.-smoothstep(.24,.39+.075*mineral.a,radius);
     float soft=1.-smoothstep(.27,.55,length(grain+vec2(.04,.115)));
     float crown=smoothstep(.02,.19,dot(grain,vec2(.82,.93)));
     vec3 stone=mix(vec3(.058,.112,.086),vec3(.59,.473,.248),mineral.r*mineral.g);
     stone*=.61+.40*mineral.a+.54*crown+.13*dn(grid*7.3).x;
     float sand=1.-smoothstep(.32,4.35,wall.x);
     pond=mix(pond*(1.-soft*.23),stone*vec3(.79,1.,1.19),cobble*(.039+.56*sand)*pool);
     vec2 ca=bed*vec2(1.33,1.81)+shift*.66+big*.15;
     vec2 cb=twirl*ca;
     float a=.81*sin(5.43*ca.x+1.31*airTime+sin(3.52*ca.y+airTime))+
        .62*cos(4.59*ca.y+.78*airTime+.83*ca.x);
     float b=.71*sin(6.32*cb.y-.76*airTime+.83*cb.x)+
        .61*cos(5.07*cb.x-.84*airTime+sin(cb.y*2.37));
     float fold=abs(a+b);
     float convergence=1.-smoothstep(.015,.22,fold);
     float tendril=.34+.63*smoothstep(.24,.81,bend.g+.27*glint.r);
     luster=.47*pool*(sunFlux+.24*dreamAmount)*mask*tendril;
     // Suppress distant aliasing rather than baking highlights into the colour.
     luster*=1.-smoothstep(.011,.061,footprint);
     float streak=convergence+.156*exp(-fold*2.83);
     pond+=streak*luster*vec3(.23,.354,.151);
     float rim=1.-smoothstep(.05,.18,fold);
     pond+=vec3(.067,.093,.042)*luster*rim;
     fringe=(.078+.55*sunFlux)*dots;
    }
    pond+=vec3(.083,.134,.084)*wave*(1.-depth);
    pond*=mix(.225,1.,sunFlux)*(.47+.655*mask);
    // A shallow absorption tint keeps the water distinct from the land even
    // when the camera looks straight down the reflected tree line.
    mirror*=mix(vec3(.80,.971,1.06),vec3(.882,.965,1.046),moonFlux);
    vec3 color=mix(pond,mirror*(.94+.06*moonFlux),fres*.905);
    color*=1.-(.27+.12*highView)*arch;
    float daysheen=.13+.87*sunFlux;
    // Separate short catching crests from slower depth caustics.
    // A broken ribbon has a thin bright edge and a short blue underside.
    // Its width is world-space with fwidth coverage; it is neither a
    // screen-space glint nor a repeated sine line across the entire river.
    vec2 stream=p*vec2(1.68,3.13)-flow*vec2(.498,.719)+bend.rg*vec2(.54,.674)+big*.12;
    vec4 strokes=dn(stream);
    float ink=strokes.r+.168*mid.r;
    float brushAA=clamp(fwidth(ink),.004,.18);
    float streaks=1.-smoothstep(.006,.017+brushAA*.38,abs(ink-.59));
    float openSky=smoothstep(.54,.76,.64*strokes.g+.31*bend.g+.05*(glint.r+.5)+.162*mid.r);
    float coverage=1.-smoothstep(.056,.22,footprint);
    float edge=streaks*openSky*coverage;
    float brilliant=smoothstep(.668,.779,.69*strokes.b+.31*(glint.g+.5))*smoothstep(.43,.86,mid.r+.5);
    float catchlight=(.32+.44*wave+.28*pool)*brilliant;
    color+=vec3(.78,1.04,1.10)*catchlight*mask*daysheen*coverage*.57;
    // Sunlit sparkles follow one soft strip down the stream, not an
    // all-river glitter overlay. Crest noise stretches along the current.
    float f=smoothstep(.67,.82,.52*broad+.48*chop);
    float sunPath=pow(sat(dot(ref,sunDir)),12.);
    color+=sunPath*f*vec3(1.24,1.10,.87)*sunFlux*(.24+.41*coverage);
    color+=vec3(.309,.669,.589)*edge*mask*(.24+.51*sunFlux+.16*dreamAmount);
    color+=vec3(.184,.402,.45)*(.116*wave+.19*openSky*streaks)*mask*daysheen;
    vec3 star=normalize(d+sunDir);
    color+=sunColor*pow(sat(dot(star,n)),mix(435.,935.,moonFlux))*mask*(2.79-1.52*moonFlux);
    float bankFoam=(1.-smoothstep(.005,.103,abs(wall.x-.25-.18*bend.z)))*smoothstep(.38,.67,bend.r);
    float foamArc=1.-smoothstep(.011,.045+.24*footprint,abs(wall.x-.458-.184*bend.z-.061*big.x));
    foamArc*=smoothstep(.425,.619,bend.g+.19*mid.g)*coverage;
    color=mix(color,mix(vec3(.479,.817,.766),vec3(.161,.414,.496),moonFlux),(.52*bankFoam+.35*foamArc)*mask);
    color+=fringe*mask*vec3(.51,.64,.59);
    float loops=pow(.5+.5*cos(2.87*ringRadius-airTime*1.63),9.);
    float lacing=pow(.5+.5*cos(2.7*p.x-2.15*p.y+.93*sin(p.y*2.8+airTime)),8.);
    color+=reach*vec3(.15,.54,.55)*(loops*.43+tideFace*.83);
    color+=reach*vec3(.34,.21,.66)*lacing*(.22+.55*tideFace);
    color=mix(color,airColor,1.-exp(-sqr(lengthEye*.0024)));
    gl_FragColor=vec4(color,1.);
    `+outColor+`
   }
  `
 })
 const surface=new T.Mesh(g,mat);surface.name='倒影 · 双岸与流光';scene.add(surface)
 const clip=new T.Vector4(),plane=new T.Plane(),q=new T.Vector4(),forward=new T.Vector3()
 const oldP=new T.Vector3(1e5,0,1e5),oldQ=new T.Quaternion()
 let last=-100
 const waterNormal=new T.Vector3(0,1,0)
 return ({t})=>{
  const eye=camera.position,d=Math.abs(eye.z-river(eye.x))-breadth(eye.x)
  camera.getWorldDirection(forward)
  const view=Math.sign(river(eye.x)-eye.z)
  const visible=d<3 || d<52&&(view*forward.z>-.49&&forward.y<.67)
  if(!visible){uniforms.reflectMix.value=0;return}
  const interval=mobile?.096:.061
  const change=oldP.distanceToSquared(eye)+8*oldQ.angleTo(camera.quaternion)
  if(uniforms.reflectMix.value>0&&t-last<.28&&(change<.0005 || change<.32&&t-last<interval))return
  last=t;oldP.copy(eye);oldQ.copy(camera.quaternion)
  mirror.position.copy(eye);mirror.position.y*=-1
  camera.getWorldDirection(pt);pt.y*=-1;pt.add(mirror.position)
  up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1
  mirror.up.copy(up);mirror.lookAt(pt);mirror.updateMatrixWorld()
  mirror.projectionMatrix.copy(camera.projectionMatrix)
  const mp=mirror.projectionMatrix,el=mp.elements
  uniforms.mirrorVP.value.multiplyMatrices(mp,mirror.matrixWorldInverse)
  // Oblique near plane rejects all the submerged terrain, without globally
  // changing material programs or introducing a second level of scene state.
  plane.set(waterNormal,0).applyMatrix4(mirror.matrixWorldInverse)
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
  q.set((Math.sign(clip.x)+el[8])/el[0],(Math.sign(clip.y)+el[9])/el[5],-1,(1+el[10])/el[14])
  clip.multiplyScalar(2/clip.dot(q))
  el[2]=clip.x;el[6]=clip.y;el[10]=clip.z+1-.001;el[14]=clip.w
  mirror.projectionMatrixInverse.copy(mp).invert()
  const old=renderer.getRenderTarget()
  surface.visible=false
  try{
   renderer.setRenderTarget(reflectMap);renderer.render(scene,mirror)
  }finally{renderer.setRenderTarget(old);surface.visible=true}
  uniforms.reflectMix.value=Math.min(1,(52-d)*.083)
 }
}

