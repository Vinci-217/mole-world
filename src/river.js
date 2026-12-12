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
 const reflectMap=new T.WebGLRenderTarget(mobile?320:576,mobile?222:352,{depthBuffer:true,generateMipmaps:false})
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
   uniform float reflectMix;
   void main(){
    vec3 eye=cameraPosition-water,d=normalize(eye);
    vec2 p=water.xz,flow=vec2(airTime*.48,airTime*.2);
    vec4 bend=dn(p*.58-flow*.36);
    vec2 big=dn((p-flow)*vec2(1.1,2.8)+bend.rg*1.1).ga-.5;
    vec2 mid=dn((p+flow*.42)*vec2(3.4,7.8)+bend.xy*2.).br-.5;
    vec2 glint=dn((p-flow*.37)*vec2(7.,14.)+bend.zy).ra-.5;
    vec2 curl=(big*.065+mid*.042+glint*.024)*mix(1.,.6,smoothstep(18.,56.,length(eye)));
    vec3 n=normalize(vec3(curl.x,1.,curl.y));
    float highView=smoothstep(15.,32.,length(eye));
    float fres=.13+.84*pow(1.-sat(dot(n,d)),mix(3.05,1.82,highView));
    vec3 ref=reflect(-d,n);
    vec3 mirror=mix(airColor,skyColor,smoothstep(.05,.65,ref.y))*.86;
    if(reflectMix>.001){
     vec4 projected=mirrorVP*vec4(water,1.);
     vec2 uv=projected.xy/projected.w*.5+.5;
     uv+=curl*vec2(.29,.45);
     vec2 border=min(uv,1.-uv);
     float fade=smoothstep(.008,.078,min(border.x,border.y))*step(.01,projected.w);
     mirror=mix(mirror,texture2D(reflectMap,uv).rgb,fade*reflectMix);
    }
    float bottom=smoothstep(.08,2.25,wall.x+bend.x*.18);
    vec3 pond=mix(vec3(.259,.265,.131),vec3(.022,.188,.172),bottom);
    float wave=1.-smoothstep(.011,.089,abs(.51-.82*bend.x-.17*bend.g-.21*mid.r));
    float slope=sat(.43+dn(p*.13).g*.66);
    float arch=1.-smoothstep(1.,2.74,abs(p.x+9.-wall.y*.7));
    float mask=mix(slope,.102,arch);
    pond+=vec3(.13,.21,.11)*wave*(1.-bottom);
    pond*=mix(.17,1.,sunFlux)*(.44+.66*mask);
    // Broken paths of light on submerged pebbles. The two wave trains are
    // advected in different directions and suppressed at grazing incidence.
    float pool=1.-smoothstep(6.,20.,length(eye));
    if(pool>.001){
     float ca=rough(4.*p+3.*bend.rg-1.1*flow+3.*big);
     float cb=rough(4.5*twirl*p-3.*bend.ga+1.3*flow+1.4*mid);
     float web=1.-smoothstep(.015,.14,abs(ca-cb));
     vec2 grit=vec2(p*4.7)+1.56*curl;
     float seed=dn(floor(grit)+.5).r;
     float lith=1.-smoothstep(.19,.4,length(fract(grit)-.5+dn(grit*2.).ga*.13));
     pond*=1.+pool*(.22*web+.16*lith*(seed-.5)-.04);
    }
    vec3 color=mix(pond,mirror,fres*.94);
    color*=1.-(.15+.12*highView)*arch;
    // Distant entry gets a slightly deeper, full-strength reflection, not
    // bright interference bands that outlive sunset.
    float daysheen=.17+.83*sunFlux;
    color+=vec3(.65,.84,.8)*(wave*.021+smoothstep(.87,.99,glint.r+.5)*.022)*mask*daysheen;
    vec3 star=normalize(d+sunDir);
    color+=sunColor*pow(sat(dot(star,n)),350.)*mask*3.4;
    float bankFoam=(1.-smoothstep(0.,.091,abs(wall.x-.25-.19*bend.z)))*smoothstep(.43,.61,bend.r);
    color=mix(color,airColor,.47*bankFoam);
    float distanceEye=length(eye);
    color=mix(color,airColor,1.-exp(-sqr(distanceEye*.0053)));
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

