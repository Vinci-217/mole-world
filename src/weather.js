// Local streams grow from the scenery, rather than following the camera like confetti.
// A second RNG keeps the authored layout (and every return visit) identical at all budgets.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
let airMode = reducedMotion.matches ? 0 : matchMedia('(pointer:coarse)').matches ? 1 : 2
try {
 const stored=localStorage.getItem('mw-weather')
 if(['0','1','2'].includes(stored)) airMode=Number(stored)
} catch {}
const airModes=['清简','自然','丰盈']
const airTempo={value:1}
let streams=[]
function airBudget(){
 airTempo.value=reducedMotion.matches&&airMode===0?.12:1
 for(const {obj,count,threshold} of streams){
  obj.visible = airMode>=threshold
  if(obj.name==='meadow-sakura')obj.geometry.instanceCount=Math.round(obj.geometry.attributes.motion.count*[.12,.56,1][airMode])
  if(count)obj.geometry.setDrawRange(0,Math.round(count*[.14,.57,1][airMode]))
 }
 document.body.dataset.weather=String(airMode)
 for(const el of document.querySelectorAll('[data-air]'))el.setAttribute('aria-pressed',String(+el.dataset.air===airMode))
}
function chooseAir(i){
 airMode=i
 try{localStorage.setItem('mw-weather',String(i))}catch{}
 airBudget()
 toast('环境细节 · '+airModes[i])
}
function localAir(i){
 streams=[]
 for(const obj of scene.children){
  if(obj.userData.airPoints)streams.push({obj,count:obj.userData.airPoints,threshold:0})
  if(obj.name==='meadow-sakura')streams.push({obj,threshold:0})
  if(obj.name==='meadow-chimney')streams.push({obj,threshold:1})
 }
 let state=0x9e3779b9^(i*789477)
 function num(a=0,b=1){
  state=(Math.imul(1664525,state)+1013904223)>>>0
  return lerp(a,b,state/4294967296)
 }
 function particles(n,kind,source,threshold=0){
  const geo=new T.BufferGeometry(),pts=[],seeds=[]
  for(let j=0;j<n;j++){
   pts.push(...source(j))
   seeds.push(num(),num(),num(),num())
  }
  attr(geo,'position',pts,3);attr(geo,'variation',seeds,4)
  const m=new T.Points(geo,new T.ShaderMaterial({
   uniforms:{time,night,dusk,dawn,scale:pointScale,tempo:airTempo},
   defines:{STREAM:kind},transparent:true,depthWrite:false,
   blending:kind===0||kind===4||kind===6||kind===8||kind===10?T.AdditiveBlending:T.NormalBlending,
   vertexShader:`
   uniform float time,night,dusk,dawn,scale,tempo;
   attribute vec4 variation;
   varying vec3 tone;
   varying float roll,fade,tilt;
   void main(){
    vec4 k=variation;
    vec3 p=position;
    float t=time*tempo, a=k.w*6.28318;
    float life=fract(k.x+t*(.055+k.y*.064));
    float pulse=smoothstep(0.,.17,life)*(1.-smoothstep(.70,1.,life));
    float d=.095;
    fade=pulse;
    roll=sin(t*.68+a);
    tilt=.5;
    #if STREAM==0
     // Fine mica, seen mostly against the dark sides of carved bookshelves.
     p.x+=.41*sin(a+t*.71)+life*.35;
     p.y+=life*1.4+.12*cos(t*.8+k.z*9.);
     p.z+=.33*cos(t*.7+a);
     tone=mix(vec3(1.,.61,.29),vec3(1.,.94,.66),k.y);
     float shaft=1.-smoothstep(.64,2.72,abs(p.x-(dawn-dusk)*(6.978-p.y)*.41));
     tone=mix(tone,vec3(.51,.82,1.),.54*night+.16*dawn);
     fade*=(.205+.48*pow(.5+.5*sin(t*1.4+a),3.))*(.42+.58*shaft)*(1.-.42*night);
     d=.024+.046*k.z;
    #elif STREAM==1
     // Spinning ochre/spring leaves in the canopy's lee.
     p+=vec3(2.3*life+.85*sin(t*.93+a),-life*position.y,.66*cos(t*.8+a)+.21*sin(t*1.4));
     roll=t*(.84+k.y)+7.*k.w;
     tilt=1.+2.7*abs(sin(t*1.5+a));
     tone=mix(vec3(.88,.40,.105),vec3(1.,.83,.22),k.y);
     if(k.w<.38)tone=mix(vec3(.36,.68,.12),vec3(.68,.85,.30),k.z);
     fade*=.92;
     d=.089+.091*k.z;
    #elif STREAM==2
     // Reflected sky in a rising soap bubble.
     p.y+=life*(2.8+k.w*1.6);
     p.x+=.59*sin(1.2*t+a)-life*1.61;
     p.z+=.37*cos(t*.5+a);
     tone=vec3(.67,.952,1.);fade*=.91-.5*night;
     d=.065+.191*k.z*k.z;
    #elif STREAM==3
     // Wind skims loose powder past tree roots and over ankle-height drifts.
     life=fract(k.x+t*(.13+.09*k.y));
     p.x+=5.8*life-.7;
     p.y+=.25*life+.08*sin(t*2.5+a);
     p.z+=.22*cos(t*2.+a);
     fade=sin(3.14159*life)*(.22+.21*dawn+.08*dusk);
     tone=vec3(.91,.97,1.);
     d=.077+.12*k.z;
    #elif STREAM==4
     // Pulsed, staggered glow under the ferns. No screen-space flares.
     p+=vec3(.34*sin(t*1.11+a)+.15*cos(t*1.34+k.z*10.),
       .31*sin(t*1.31+10.*k.y)+.25*life,
       .38*cos(t*.82+a)+.22*sin(t*.38+3.*k.z));
     tone=mix(vec3(.09,.76,.99),vec3(.59,1.,.64),k.y);
     d=.10+.193*k.z;
     fade*=(.13+.77*pow(.5+.5*sin(2.4*t+a),2.))*(.42+.54*night+.31*dusk+.14*dawn);
    #elif STREAM==5
     // Backlit seed parachutes curve out of the grass towards the path.
     p.x+=position.x>0.?-1.54*life:1.54*life;
     p+=vec3(.43*sin(t*.93+a),1.25*life+.11*sin(t*1.5+a),.43*cos(.85*t+a));
     roll=.53*sin(t*.93+a)+.22;
     d=.059+k.z*.083;
     tone=vec3(1.,.98,.81);
     fade*=.6+.28*dawn-.49*night;
    #elif STREAM==6
     // Transient lights a finger's breadth above the water, off the pier.
     p.y+=.024*sin(2.*t+a);
     p.x+=.39*life;
     p.z+=.13*cos(1.7*t+a);
     d=.19+.18*k.z;
     tone=mix(vec3(.69,.96,1.),vec3(1.,.92,.53),k.y);
     fade*=pow(.5+.5*sin(2.1*t+a),5.)*(.57+.24*dawn+.22*dusk);
    #elif STREAM==8
     // A small, warm cloud hangs close to the orchard and along the paths.
     // Dust is nearly clear at noon and becomes gold near the lanterns at dusk.
     float nightfall=.79*dusk+night+.26*dawn;
     p+=vec3(.92*life+.168*cos(.94*t+a),.71*life+.17*sin(t*.83+a),.17*cos(a+.57*t));
     tone=mix(vec3(1.,.923,.603),vec3(.974,.746,.231),nightfall*.82);
     tone=mix(tone,vec3(.738,.976,.926),.67*dawn);
     float lit=.5+.5*sin(2.26*t+k.x*35.);
     fade*=(.22+.41*nightfall+.11*dawn)*(.18+.82*lit*lit);
     d=(.045+.082*k.z)*(.94+nightfall*.57);
     tilt=.49+.47*k.w;
    #elif STREAM==9
     // Hexagonal ice catches sunlight only when a flake rolls towards it.
     p+=vec3(1.25*life+.58*sin(.91*t+a),-life*position.y,.24*sin(t*.83+a));
     roll=a+t*(.24+k.z*.58);
     tone=mix(vec3(.739,.932,1.),vec3(1.),k.z);
     fade*=.58+.26*sin(roll*3.);
     d=.078+.139*k.w;
    #elif STREAM==10
     // Soft blue spores rise among bracken beyond the bridge.
     p.xz+=vec2(.163*sin(1.23*t+a),.29*cos(1.4*a+.67*t));
     p.y+=life*1.73+.14*sin(1.62*t+a);
     tone=mix(vec3(.29,.89,1.),vec3(.862,1.,.63),k.z);
     fade*=(.17+.53*pow(.5+.5*sin(1.9*t+a),4.))*(.44+.53*night+.32*dusk+.21*dawn);
     d=.096+.155*k.w;
    #else
     // Pale osmanthus seeds leave the tree in a brief morning breeze.
     p+=vec3(-.61+1.55*life+.85*sin(t*.69+a),-life*position.y,.51*cos(t*.81+a));
     roll=t*(.65+k.y)+7.*k.w;
     tilt=1.+2.*abs(sin(t*1.48+a));
     tone=mix(vec3(.917,.699,.167),vec3(1.,.971,.744),k.y);
     if(k.z>.64)tone=mix(vec3(.371,.659,.182),vec3(.845,.94,.407),k.y);
     fade*=.69+.23*dawn-.41*night;
     d=.058+.071*k.z;
    #endif
    #if STREAM!=4 && STREAM!=8 && STREAM!=10
     tone*=mix(mix(mix(vec3(1.),vec3(.839,.974,1.),dawn),vec3(1.,.838,.568),dusk),vec3(.46,.652,.841),night);
    #endif
    vec4 q=viewMatrix*vec4(p,1.);
    float z=-q.z;
    gl_Position=projectionMatrix*q;
    fade*=smoothstep(.57,1.7,z)*(1.-smoothstep(14.,31.,z));
    gl_PointSize=clamp(scale*d/max(.55,z),1.,50.);
   }`,
   fragmentShader:`
   varying vec3 tone;
   varying float roll,fade,tilt;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float d=length(p);
    if(fade<.002||d>1.)discard;
    vec3 c=tone;float w;
    #if STREAM==0
     w=exp(-5.*d*d);
    #elif STREAM==1 || STREAM==7
     p=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*p;
     p.x*=tilt;
     float u=abs(p.x-.16*sin(p.y*3.));
     w=1.-smoothstep(.78,.98,abs(p.y)+1.04*pow(u,1.6));
     c*=.82+.14*p.y+.22*(1.-smoothstep(.02,.31,u));
    #elif STREAM==2
     w=.065+.66*exp(-135.*(d-.82)*(d-.82));
     w+=.93*exp(-89.*dot(p+vec2(.32,.52),p+vec2(.32,.52)));
     c=mix(c,vec3(1.,.881,.612),smoothstep(.27,.74,p.y));
    #elif STREAM==3
     p.y=(p.y-.15*p.x)*3.;
     w=exp(-3.43*dot(p,p));
    #elif STREAM==4
     w=.79*exp(-3.7*d)+.99*exp(-118.*d*d);
    #elif STREAM==5
     p=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*p;
     float head=length((p+vec2(0.,.28))*vec2(1.,1.73));
     w=(1.-smoothstep(.29,.67,head))*(.53+.47*pow(abs(cos(atan(p.y+.28,p.x)*6.)),5.))+
       (1.-smoothstep(.02,.09,abs(p.x-.11*p.y)))*step(-.23,p.y)*(1.-smoothstep(.65,.78,p.y));
    #elif STREAM==6
     w=exp(-7.*abs(p.x)-42.*abs(p.y))+.64*exp(-4.*abs(p.x)-18.*abs(p.y));
    #elif STREAM==8
     vec2 q=abs(p);
     float spot=exp(-6.45*d*d);
     float glint=(1.-smoothstep(.064,.26,.22*max(q.x,q.y)+min(q.x,q.y)))*(1.-smoothstep(.24,.92,d));
     w=.53*spot+tilt*glint;
    #elif STREAM==9
     float sector=mod(atan(p.y,p.x+.0001)+roll+.52359878,1.04719755)-.52359878;
     vec2 q=d*vec2(cos(sector),abs(sin(sector)));
     float stem=1.-smoothstep(.016,.095,q.y);
     float fork=(1.-smoothstep(.009,.08,abs(q.y-.75*(q.x-.51))))*(1.-smoothstep(.68,.82,q.x));
     w=(.21*exp(-2.3*d*d)+max(stem,fork))*(1.-smoothstep(.71,1.,d));
    #elif STREAM==10
     w=.5*exp(-4.6*d*d)+.88*exp(-83.*d*d);
     w+=.39*exp(-21.*abs(p.x)-4.1*abs(p.y));
    #endif
    gl_FragColor=vec4(c,clamp(w*fade,0.,1.));
   }`
  }))
  m.frustumCulled=false;m.renderOrder=6
  m.name='local-weather-'+kind
  scene.add(m);streams.push({obj:m,count:n,threshold})
 }
 if(i===0||i===2||i===8){
  particles(i===0?97:71,7,j=>[(j%2?1:-1)*num(4,8),num(3,8),num(-5,7)])
 }
 if(i===1){
  particles(286,0,j=>[j%3?(j%2?1:-1)*num(2.78,5.39):num(-1.85,1.85),num(.5,6.3),num(-8,5)])
  roseLight()
 }
 if(i===2)particles(61,2,j=>[num(4.67,6.85),num(.41,1.2),num(-5.75,-3.44)])
 if(i===3)particles(389,3,j=>[num(-9,4),num(.04,.22),num(-7.24,7.4)])
 if(i===4)particles(302,4,j=>[(j%2?1:-1)*num(1.38,5.15),num(.54,2.1),num(-8.1,7.7)])
 if(i===5)particles(137,5,j=>{
  const z=num(-2.4,12),x=road(z)+(j%2?1:-1)*num(1.32,3.4)
  return [x,H(x,z)+num(.24,1.16),z]
 })
 if(i===6){
  particles(272,6,j=>[(j%2?1:-1)*num(2.02,8.2),.061,num(-9,.97)])
  riverSkimmers()
 }
 if(i===7||i===8)particles(i===7?111:69,1,j=>[(j%2?1:-1)*num(2.63,8.31),num(3.19,7.48),num(-7.4,7.1)])
 if(i===8)paperFlight()
 if([0,2,5,6,7,8].includes(i)){
  const amount=[115,0,103,0,0,84,96,148,139][i]
  particles(amount,8,j=>{
   const s=j%2?1:-1,z=num(-6,8.6)
   const x=i===5?road(z)+s*num(1.2,3.11):i===6?s*num(1.74,4.4):s*num(1.77,6.54)
   const y=i===5?H(x,z):i===6?max(.04,bank(x,z)):0
   return [x,y+num(.29,i===6?.99:2.21),z]
  },1)
  valleySwifts(i)
 }
 if(i===3)particles(108,9,j=>[num(-7.1,5.82),num(3.44,8.72),num(-7.1,7.22)],1)
 if(i===4)particles(121,10,j=>[(j%2?1:-1)*num(1.05,4.03),num(.13,1.43),num(-8,1.1)],1)
 airBudget()
}
// One lightly inked flock in world space. Tucked wings and a forked tail make
// a recognisable profile even when a bird is only ten pixels across the sky.
function valleySwifts(region){
 const mesh=new T.BufferGeometry(),a=[],k=[],id=[]
 const flock=region===6?5:3
 for(let i=0;i<flock;i++){
  function face(x,y,z,value){
   a.push(...x,...y,...z)
   for(let j=0;j<3;j++){k.push(value);id.push(i)}
  }
  for(const sign of [-1,1]){
   const tail=[-.24,0,0],head=[.19,.011,0],rib=[-.031,-.045,.083*sign]
   const elbow=[.145,.171,.387*sign],tip=[-.19,.19,.771*sign]
   const back=[-.085,.119,.298*sign]
   face(head,rib,tail,.81)
   face(head,rib,elbow,.71)
   face(rib,elbow,back,.47)
   face(back,elbow,tip,.06)
   face(tail,rib,[-.438,.02,.157*sign],.2)
   face(head,[.25,.011,0],[.123,-.014,.036*sign],.23)
  }
 }
 attr(mesh,'position',a,3);attr(mesh,'trim',k,1);attr(mesh,'swift',id,1)
 const m=draw(mesh,`
 attribute float trim,swift;
 varying float K;
 void main(){
  float s=swift,r=time*.071-.58-.083*s+.43*dawn-.19*dusk;
  float trail=(mod(s,2.)<.5?1.:-1.)*s;
  float radius=30.16+1.84*trail;
  vec3 center=vec3(radius*sin(r),15.59-2.12*dawn+1.03*trail+1.14*cos(2.79*r+s),-radius*cos(r));
  vec3 p=position*(1.-.041*s);
  float outboard=abs(p.z);
  p.y+=outboard*mix(-.15,.31*sin(8.1*time+s*1.76-.9*outboard),smoothstep(.03,.84,sin(2.15*r+.77*time+s*.93)));
  p.y+=p.z*(.29+.16*sin(3.*r));
  p.xz=mat2(cos(r),sin(r),-sin(r),cos(r))*p.xz;
  K=trim;
  gl_Position=projectionMatrix*viewMatrix*vec4(center+p,1.);
 }`,`
 varying float K;
 void main(){
  vec3 flight=mix(vec3(.142,.303,.471),vec3(.381,.576,.647),K);
  if(region==6.)flight=mix(vec3(.244,.383,.516),vec3(1.,.973,.848),smoothstep(.08,.51,K));
  gl_FragColor=vec4(light(flight),.912*(1.-smoothstep(.36,.81,night)));
 }`,{},{transparent:true,depthWrite:false})
 m.frustumCulled=false;m.renderOrder=1
 m.name='valley-swifts'
 streams.push({obj:m,threshold:1})
}
// The eight leaded petals revolve with the *light*, not with the camera.
// Shafts start at the masonry and meet the pool on the chessboard. Only the
// floor end slides to the east or west; the stained glass stays in its frame.
function roseLight(){
 const rayGeo=new T.BufferGeometry(),xyz=[],uv=[],idx=[]
 for(let j=0;j<3;j++){
  let x=[-5.3,0,5.3][j], y=j===1?6.978:5.66, w=j===1?1.93:.7
  let bottom=v(.54*x,.038,-.31),top=v(x,y,j===1?-10.09:-9.87)
  for(let k=0;k<=48;k++){
   const a=k*tau/48
   xyz.push(top.x+w*cos(a),top.y+w*sin(a),top.z,bottom.x+w*1.78*cos(a),bottom.y,bottom.z+w*2.13*sin(a))
   uv.push(k/48,0,k/48,1)
   const u=xyz.length/3-2
   if(k)idx.push(u-2,u-1,u,u-1,u+1,u)
  }
 }
 attr(rayGeo,'position',xyz,3);attr(rayGeo,'uv',uv,2);rayGeo.setIndex(idx)
 const motion=`
 vec3 trackWindow(){return vec3(2.44*dawn-2.56*dusk+1.05*night,0.,1.64*(dusk+dawn)+.26*night);}
 `
 const veil=draw(rayGeo,motion+`
 varying vec2 p;
 void main(){
  p=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(position+trackWindow()*p.y,1.);
 }`,`
 varying vec2 p;
 void main(){
  float seam=.5+.5*cos(50.26548*p.x);
  vec3 gem=mix(vec3(.237,.716,1.),vec3(1.,.764,.265),.62+.33*sin(25.1327*p.x));
  gem=mix(gem,vec3(.233,.77,1.),.62*night);
  float ray=.013+.033*seam+.007*sin(144.51*p.x+time*.13);
  float scatter=(1.-smoothstep(.78,1.,p.y))*(.52+.48*sin(3.14159*p.y));
  gl_FragColor=vec4(gem,ray*scatter*(.94-.66*night+.297*dawn+.118*dusk));
 }`,{},{transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 veil.renderOrder=2;veil.frustumCulled=false;streams.push({obj:veil,threshold:1})
 const glow=draw(new T.PlaneGeometry(8.5,10.56).rotateX(-PI/2),motion+`
 varying vec2 k;
 void main(){
  k=2.*uv-1.;
  gl_Position=projectionMatrix*viewMatrix*(modelMatrix*vec4(position,1.)+vec4(trackWindow(),0.));
 }`,`
 varying vec2 k;
 void main(){
  float d=length(k),a=atan(k.x+.0001,k.y);
  float theta=mod(a+.392699,.785398)-.392699;
  vec2 petal=d*vec2(sin(theta),cos(theta));
  float t=length((petal-vec2(0.,.511))*vec2(6.21,3.17));
  float lead=1.-smoothstep(.87,1.036,t);
  float core=1.-smoothstep(.19,.233,d);
  float rim=smoothstep(.834,.854,d)*(1.-smoothstep(.883,.92,d));
  float dots=smoothstep(.691,.78,d)*(1.-smoothstep(.782,.827,d))*pow(.5-.5*cos(8.*a),8.);
  vec3 glass=mix(vec3(.137,.542,1.),vec3(1.,.693,.118),smoothstep(-.39,.34,-cos(4.*a)));
  glass=mix(glass,vec3(.044,.978,.789),.63*smoothstep(.53,.93,sin(2.*a)));
  glass=mix(glass,vec3(.37,.749,1.),.79*night);
  glass=mix(glass,vec3(1.,.876,.39),clamp(core+rim+dots,0.,1.));
  float halo=.073*exp(-d*d*1.44);
  float shape=.116*rim+.139*core+.194*lead+.177*dots;
  float energy=(.84+.33*dawn+.13*dusk-.57*night);
  gl_FragColor=vec4(glass,(halo+shape)*energy*(1.-smoothstep(.886,.995,d)));
 }`,{},{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 glow.position.set(0,.069,-.31);glow.renderOrder=1;glow.frustumCulled=false
 streams.push({obj:glow,threshold:0})
}
function paperFlight(){
 // A folded sheet with two underside folds, moved as one rigid body.
 const paper=new T.BufferGeometry(),rgb=[],p=[]
 const tip=[0,0,-.5],tail=[0,-.064,.36],a=[0,0,.37]
 function face(x,y,z,c){p.push(...x,...y,...z);for(let j=0;j<3;j++)rgb.push(...col(c))}
 for(let j of [-1,1]){
  const edge=[.31*j,.084,.4],root=[.047*j,-.007,.28]
  face(tip,edge,root,0xfff2be);face(tip,root,tail,0x93c8cf);face(root,tail,a,0xffc483)
  face([.165*j,.048,.011],[.2*j,.056,.084],[.029*j,.004,.126],0xe68f68)
 }
 attr(paper,'position',p,3);attr(paper,'tone',rgb,3)
 const plane=draw(paper,`
 attribute vec3 tone;varying vec3 C,W;
 void main(){C=tone;W=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec3 C,W;
 void main(){gl_FragColor=vec4(atmosphere(light(C),W),1.);}`)
 streams.push({obj:plane,threshold:1})
 // Hunt the open strip above the lawn instead of crossing the gate lens.
 plane.scale.setScalar(.61)
 const course=t=>v(-1.44+2.62*sin(t),3.34+.38*cos(2.*t)+.16*sin(3.1*t),-1.58+2.02*cos(t))
 updates.push(t=>{
  if(!plane.visible)return
  const a=t*.42+.47,x=course(a),d=course(a+.04).sub(x)
  plane.position.copy(x);plane.rotation.set(Math.atan2(d.y,hypot(d.x,d.z)),Math.atan2(-d.x,-d.z),-.42+.24*sin(a*2.),'YXZ')
 })
}
function riverSkimmers(){
 // Two tiny pairs of translucent wings pulse and bank just off the pier.
 const geometry=new T.BufferGeometry(),xyz=[],colors=[],weight=[]
 const add=(a,b,c,k,w)=>{xyz.push(...a,...b,...c);for(let i=0;i<3;i++){colors.push(...col(k));weight.push(w)}}
 for(let s of [-1,1]){
  add([0,.014,0],[.021*s,0,-.102],[0,0,.23],0x1f726e,0)
  add([0,.014,0],[.021*s,0,-.102],[0,-.018,-.124],0x9ce9ad,0)
  for(let j of [-1,1]){
   const a=[0,0,.039*j],b=[.18*s,.026,.117*j],c=[.231*s,.05,.067*j],d=[.146*s,.03,.017*j]
   add(a,b,c,0xb0f7ec,1);add(a,c,d,0x7cdae5,1)
  }
 }
 attr(geometry,'position',xyz,3);attr(geometry,'tint',colors,3);attr(geometry,'wing',weight,1)
 const swarm=new T.Group()
 scene.add(swarm);streams.push({obj:swarm,threshold:1})
 for(let i=0;i<4;i++){
  let m=draw(geometry,`
  attribute vec3 tint;attribute float wing;varying vec3 C;varying float w;
  uniform float phase;
  void main(){vec3 p=position;C=tint;w=wing;
   p.y+=wing*abs(p.x)*.47*sin(time*38.+phase);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,`
  varying vec3 C;varying float w;
  void main(){gl_FragColor=vec4(light(C),1.-.24*w);}`,{phase:{value:i*5}},{transparent:true,depthWrite:false})
  swarm.add(m)
  updates.push(t=>{
   const a=.77*t+i*8.33,s=i%2?1:-1
   m.position.set(s*(2.58+.51*cos(a)),.67+.14*sin(2.4*a)+.19*cos(1.2*a),.64-i*1.15+.94*sin(a))
   m.rotation.set(.12,Math.atan2(s*.51*sin(a),-.94*cos(a)),.27*cos(a))
  })
 }
}
