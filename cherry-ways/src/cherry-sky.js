// Sumi-blue headlands and apricot afterglow. The panorama is painted once
// in cylindrical coordinates. Moon, hairline halo and water are live.
const {abs,cos,sin,min,max,PI,exp,floor}=Math
const TAU=2*PI
function onceAround({T,seeded,mobile}){
 const canvas=document.createElement('canvas'),w=4096,h=1024,p=mobile?.75:1
 canvas.width=w*p;canvas.height=h*p
 const c=canvas.getContext('2d'),r=seeded(2003501),n=()=>r()-.5
 c.scale(p,p)
 const grad=c.createLinearGradient(0,0,0,h)
 for(const [y,col] of [[0,'#233976'],[.17,'#3456a1'],[.32,'#6d81d2'],[.49,'#a596e2'],
  [.57,'#e3b6dc'],[.655,'#ffb4a0'],[.718,'#ffc79d'],[.80,'#958cc6'],[1,'#555886']])grad.addColorStop(y,col)
 c.fillStyle=grad;c.fillRect(0,0,w,h)
 // Last coral light at the western edge of the bay.
 const blush=c.createRadialGradient(1670,651,28,1670,651,450)
 blush.addColorStop(0,'#ffd992db');blush.addColorStop(.52,'#ff957e5f');blush.addColorStop(1,'#ff8f9000')
 c.fillStyle=blush;c.fillRect(0,0,w,h)
 for(let i=0;i<2800;i++){
  const x=r()*w,y=r()*586,size=.16+.86*r()**5
  c.globalAlpha=(1-y/682)*(.28+.64*r());c.fillStyle='#fff8ee'
  c.beginPath();c.arc(x,y,size,0,TAU);c.fill()
  if(size>.97){
   c.globalAlpha*=.61;c.fillRect(x-2.19,y-.26,4.4,.52);c.fillRect(x-.32,y-3.6,.64,7.2)
  }
 }
 c.globalAlpha=1
 // Long broken anvils rather than round clouds. Several notched washes
 // describe the blue underside, coral shelf and thin high silver edge.
 function cloud(x,y,size,thick,cool){
  const phase=r()*31,k=21+floor(r()*9)
  const bits=Array.from({length:k},()=>[r(),.015+r()*.148,.16+r()*.86])
  const upper=[],lower=[]
  for(let j=0;j<=225;j++){
   const u=j/225,falloff=sin(u*PI)**.68
   let vol=.13
   for(const [cx,width,height] of bits)vol=max(vol,exp(-(((u-cx)/width)**2))*height)
   const h0=thick*falloff*(vol+.054*sin(51*u+phase)+.031*sin(127*u+phase)+n()*.052)
   const y0=y+size*(.041*(u-.5)+.0034*sin(12*u+phase))
   upper.push([x+size*(u-.5),y0-h0]);lower.push([x+size*(u-.5),y0+.22*h0+falloff*n()*2])
  }
  function shape(a,b,ink,alpha){
   c.globalAlpha=alpha;c.fillStyle=ink;c.beginPath()
   for(let j=0;j<upper.length;j++){
    const [x,h]=upper[j]
    c.lineTo(x,h+(lower[j][1]-h)*a)
   }
   for(let j=lower.length-1;j>=0;j--){
    const [x,h]=upper[j]
    c.lineTo(x,h+(lower[j][1]-h)*b)
   }
   c.closePath();c.fill()
  }
  shape(0,1,cool?'#efbccf':'#ffe3be',.94)
  shape(.019,.943,cool?'#8a83c4':'#df93b7',.93)
  shape(.116,.858,cool?'#686ab1':'#bb78aa',.66)
  shape(.358,.868,cool?'#53599c':'#9172ac',.31)
  for(let j=1;j<139;j++){
   const t=floor(r()*upper.length),x=upper[t][0]
   const len=size*(.015+.095*r()),y=upper[t][1]+(lower[t][1]-upper[t][1])*(.13+.82*r())
   c.fillStyle=r()<.52?'#ffc6bf':cool?'#5a60a4':'#b578a9';c.globalAlpha=.04+.19*r()
   c.beginPath();c.moveTo(x-len,y-.045*len);c.lineTo(x,y-1.34*r());c.lineTo(x+len*.52,y+.023*len);c.lineTo(x,y+1.4*r());c.fill()
  }
  c.globalAlpha=1
 }
 for(let j=0;j<44;j++){
  const x=r()*w
  if(abs(x-2048)<650)continue
  const y=350+r()*337
  cloud((x<255||x>w-255)?-500:x,y,106+r()*396,13+r()*72,y<527)
 }
 for(const [x,y,w,d,cool] of [[1775,427,416,66,1],[2266,376,468,74,1],[1856,532,332,39],[2355,569,342,67],
  [1702,618,466,43],[1997,596,99,10],[2207,606,221,23],[1995,658,220,16],[2369,673,302,25]])cloud(x,y,w,d,cool)
 for(let i=0;i<410;i++){
  const x=r()*w,y=528+r()*166,s=8+r()*101
  c.globalAlpha=.06+.28*r();c.fillStyle='#ffdcc4'
  c.beginPath();c.moveTo(x,y);c.lineTo(x+s,y+s*.038);c.lineTo(x+s*.4,y+1.1+r()*1.33);c.fill()
 }
 c.globalAlpha=1
 for(let layer=0;layer<4;layer++){
  const g=c.createLinearGradient(0,575,0,759)
  g.addColorStop(0,['#956fa7','#725991','#474282','#303364'][layer])
  g.addColorStop(1,['#e1a7ce','#af91c8','#7678ac','#535e93'][layer])
  const top=[]
  for(let i=0;i<=w;i++){
   const a=TAU*(i/w-.5),f=layer*2.19
   const valley=.36+.64*min(1,abs(sin(a-.037))*2.79)
   const peaks=max(0,.53+.19*cos(9*a+f)+.16*cos(15*a-f)+.09*sin(31*a+f)+.029*sin(61*a-f))
   const rock=.28*cos(147*a+f)+.27*sin(81*a-f)+.21*sin(413*a+f)+.18*sin(277*a)
   const spine=752-(4-layer)*(7+53*valley*peaks)-rock*9
   top.push(spine-(layer>1?r()*max(2,6*valley):r()*1.4))
  }
  c.fillStyle=g;c.beginPath();c.moveTo(0,h)
  for(let i=0;i<=w;i++)c.lineTo(i,top[i])
  c.lineTo(w,h);c.fill()
  for(let i=0;i<480;i++){
   const x=floor(r()*w),y=top[x]
   c.fillStyle=layer<2?'#ffbbcc':'#9684bb';c.globalAlpha=.09+r()*.085
   c.beginPath();c.moveTo(x,y);c.lineTo(x+4+r()*28,y+26);c.lineTo(x+2,y+13);c.fill()
  }
  c.globalAlpha=1
 }
 for(let i=0;i<480;i++){
  const x=r()*w,y=740+.43*n()*24+3*sin(x*.045)
  c.fillStyle=r()<.3?'#ffe7be':'#ffac93';c.globalAlpha=.24+r()*.62
  c.fillRect(x,y,.6+r()*1.8,.43+r()*.93)
 }
 const map=new T.CanvasTexture(canvas);map.name='Blue hour · the far plum banks'
 map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.anisotropy=2
 return map
}

function moonwater(e,skybox,moon,clock){
 const {T,renderer,scene,camera,mobile}=e
 const target=new T.WebGLRenderTarget(mobile?408:672,mobile?336:468,{depthBuffer:true})
 target.texture.name='Cherry inlet · mirrored shore'
 const lens=new T.PerspectiveCamera(),pv=new T.Matrix4()
 const mat=new T.ShaderMaterial({
  name:'Black opal · moon road',uniforms:{reflection:{value:target.texture},pv:{value:pv},moon:{value:moon},clock},
  vertexShader:`varying vec3 site;
   void main(){vec4 w=modelMatrix*vec4(position,1.);site=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`
   varying vec3 site;
   uniform vec3 moon;
   uniform float clock;
   uniform sampler2D reflection;
   uniform mat4 pv;
   void main(){
    vec2 p=site.xz;float t=clock;
    vec4 q=pv*vec4(site,1.);
    vec2 m=q.xy/q.w*.5+.5;
    vec3 eye=cameraPosition-site;
    float d=length(eye);eye/=d;
    float a=sin(p.y*8.1+.84*sin(p.x*2.27)+t*.98)+.49*sin(18.6*p.y+p.x*.68-t*1.73);
    float b=sin(p.x*2.81-p.y*7.4+sin(p.y*1.21)+t*1.2)+.47*cos(p.y*21.-t*2.27);
    vec2 jitter=vec2(b*.0028,a*.0063)*(.35+.65*smoothstep(3.,16.,d));
    vec3 reflected=texture2D(reflection,clamp(m+jitter,.001,.999)).rgb;
    float fresnel=pow(clamp(1.-eye.y,0.,1.),3.);
    vec3 deep=mix(vec3(.029,.054,.13),vec3(.052,.164,.246),eye.y);
    vec3 col=mix(deep,reflected*vec3(.77,.82,1.),.48+.35*fresnel);
    float shimmer=sin(p.y*13.5+b*2.7+p.x*.69+t*1.31)+.71*cos(p.y*26.3-.8*p.x+t*.71);
    float alignment=dot(normalize(-eye.xz),normalize(moon.xz));
    float road=pow(max(0.,alignment),119.)*smoothstep(1.5,8.,d);
    col+=vec3(.47,.33,.31)*road*(.28+smoothstep(1.03,1.6,shimmer));
    col+=vec3(.072,.067,.145)*smoothstep(1.45,1.71,shimmer)*fresnel;
    col=mix(col,vec3(.128,.16,.302),smoothstep(53.,138.,d));
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const water=new T.Mesh(new T.PlaneGeometry(292,292),mat)
 water.name='Lake · tide under the festival lights';water.rotation.x=-PI/2;scene.add(water)
 const dir=new T.Vector3(),up=new T.Vector3(),last=new T.Vector3(0,-1e3,0),rot=new T.Quaternion()
 let fov=-1,aspect=-1,lastT=-2
 function refresh(){
  const eye=camera.position
  if(camera.fov===fov&&camera.aspect===aspect&&renderer.getContext().isContextLost()===false){
   const motion=eye.distanceToSquared(last)+rot.angleTo(camera.quaternion)*3.7
   if(motion<.0002&&clock.value-lastT<.95)return
   if(motion<.003&&clock.value-lastT<(mobile?.16:.085))return
  }
  fov=camera.fov;aspect=camera.aspect;last.copy(eye);rot.copy(camera.quaternion);lastT=clock.value
  camera.getWorldDirection(dir)
  dir.y*=-1;up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1
  lens.position.set(eye.x,-eye.y,eye.z);lens.up.copy(up)
  lens.lookAt(dir.add(lens.position));lens.projectionMatrix.copy(camera.projectionMatrix)
  lens.updateMatrixWorld();pv.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse)
  const old=renderer.getRenderTarget();water.visible=false
  if(e.cherryLand)e.cherryLand.visible=false
  try{renderer.setRenderTarget(target);renderer.render(scene,lens)}
  finally{renderer.setRenderTarget(old);water.visible=true;if(e.cherryLand)e.cherryLand.visible=true}
 }
 return {refresh,dispose(){target.dispose()}}
}
export function springSky(e){
 const {T,renderer,scene}=e,clock={value:0}
 const ink=onceAround(e),moon=new T.Vector3(.075,.243,-.967).normalize()
 const mat=new T.ShaderMaterial({
  name:'Moon above the flowering spit',depthTest:false,depthWrite:false,side:T.BackSide,
  uniforms:{ink:{value:ink},moon:{value:moon},clock},
  vertexShader:`varying vec3 d;
   void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
  fragmentShader:`
   varying vec3 d;
   uniform sampler2D ink;
   uniform vec3 moon;
   uniform float clock;
   void main(){
    vec3 look=normalize(d);
    vec2 uv=vec2(.5+atan(look.x,-look.z)*.15915494,.27+look.y*.981);
    vec3 col=texture2D(ink,uv).rgb;
    float h=length(look-moon);
    float halo=.203*exp(-h*8.7)+.138*exp(-h*29.8);
    col+=vec3(.85,.69,.71)*halo;
    float rim=1.-smoothstep(.041,.0426,h);
    vec3 pearl=mix(vec3(1.,.883,.737),vec3(.88,.953,1.),smoothstep(-.026,.036,look.y-moon.y));
    float sea=sin(look.x*192.)*sin(look.y*167.)+cos(look.x*284.+look.y*73.);
    pearl*=1.-.051*smoothstep(.33,1.75,sea);
    col=mix(col,pearl,rim);
    col+=vec3(.088,.058,.042)*exp(-abs(h-.042)*247.);
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const dome=new T.Mesh(new T.SphereGeometry(510,37,23),mat)
 dome.name='Moon · first night of the blossom festival';dome.frustumCulled=false;dome.renderOrder=-1000
 scene.background=new T.Color(0x475780);scene.fog=new T.FogExp2(0xad96c1,.0134)
 const sky=new T.HemisphereLight(0xe2dfff,0xa56b9d,1.42)
 const dusk=new T.DirectionalLight(0xffb789,2.66),fill=new T.DirectionalLight(0x89bbff,.92)
 dusk.target.position.set(0,2,0);dusk.position.set(-25,25,-39);fill.position.set(14.2,7,6.8)
 dusk.castShadow=true;dusk.shadow.mapSize.setScalar(e.mobile?1024:2048)
 Object.assign(dusk.shadow.camera,{left:-31,right:31,top:22,bottom:-17,near:5,far:103})
 dusk.shadow.camera.updateProjectionMatrix();dusk.shadow.bias=-.00022;dusk.shadow.normalBias=.034
 scene.add(dome,sky,dusk,dusk.target,fill)
 renderer.shadowMap.needsUpdate=true
 const reflection=moonwater(e,dome,moon,clock)
 return {update(t){clock.value=e.reduced?0:t},beforeRender:reflection.refresh,
  dispose(){reflection.dispose();ink.dispose();dusk.shadow.dispose()}}
}
