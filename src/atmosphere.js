import {air,outColor} from './common.js'
import {clamp,smooth,noise,hash,random,mix} from './layout.js'

function firmament(env){
 const {T,scene,frame}=env
 const dome=new T.Mesh(new T.SphereGeometry(790,48,24),new T.ShaderMaterial({
  uniforms:frame,side:T.BackSide,depthWrite:false,
  vertexShader:`
   varying vec3 aiming;
   void main(){
    aiming=position;
    gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
    gl_Position.z=gl_Position.w*.99995;
   }`,
  fragmentShader:air+`
   varying vec3 aiming;
   void main(){
    vec3 d=normalize(aiming);
    float elev=max(0.,d.y),sunny=sat(dot(d,sunDir));
    float blue=pow(sat(elev*1.68),.58);
    vec3 sky=mix(airColor,skyColor,blue*.95);
    vec3 sunScatter=sunColor*(1.-moonFlux*.87)*(pow(sunny,5.)*.57+pow(sunny,48.)*.74);
    sky+=sunScatter;
    float gleam=smoothstep(.99981,.99984,sunny);
    sky+=sunColor*gleam*2.;
    // Two wind shears at different cloud heights. The lower layer casts soft
    // moving holes against the much more distant cirrus.
    vec2 p=d.xz/max(.08,.17+elev)*1.62+vec2(.015,-.003)*airTime;
    p.y*=1.28;
    vec2 flow=vec2(rough(p*.55),rough(p*.73+13.1))-.5;
    vec2 q=p*1.04+flow*.86;
    float d0=mist(q),d1=rough(q*3.6+vec2(airTime*.019,3.2)),d2=rough(q*10.5);
    float roll=d0*.74+d1*.19+d2*.07;
    float edge=smoothstep(.465,.64,roll+(.24-elev)*.23);
    float incident=rough(q+sunDir.xz*.28);
    float inLight=sat(.29+(roll-incident)*3.6+.6*sunny);
    vec3 mantle=mix(airColor*.83,sunColor*1.48,inLight)*(.98-.76*moonFlux);
    vec3 lower=mix(mantle,mix(airColor*.73,skyColor,.2),smoothstep(.46,.77,roll)*.83);
    float cirrus=smoothstep(.43,.74,mist(p*vec2(.58,2.9)+8.3+flow*.4));
    sky=mix(sky,mantle,.23*cirrus);
    sky=mix(sky,lower+sunScatter*.22,edge*.92*smoothstep(-.02,.14,elev));
    sky=mix(highHaze(d),sky,smoothstep(-.05,.17,elev));
    vec2 stars=vec2(atan(d.x,d.z),asin(d.y))*210.;
    vec2 key=floor(stars);
    vec3 r=dn(key+.5).rgb;
    float glint=sat(1.-length(fract(stars)-.23-.54*r.xy)*8.);
    sky+=(step(.985,r.z)*glint*(1.02+.28*sin(airTime*1.3+r.x*35.)))*moonFlux*elev*3.;
    gl_FragColor=vec4(sky,1.);
    `+outColor+`
   }`
 }))
 dome.name='高天 · 流云';dome.renderOrder=5;dome.frustumCulled=false;scene.add(dome)
}
const tau=2*Math.PI
const formations=[
 // profile centres are radians from the watercourse. The open central saddle
 // reveals the blue pass and the peak behind, instead of a ring of equal hills.
 [[-1.42,.36,34],[-.99,.15,14],[-.74,.084,17],[-.58,.097,24],[-.444,.06,15],[-.325,.07,8],
  [.19,.17,6],[.36,.103,16],[.57,.142,31],[.78,.095,16],[1.12,.28,32],[1.83,.35,34],[2.75,.4,31],[-2.5,.47,45]],
 [[-1.2,.36,38],[-.842,.152,42],[-.59,.06,22],[-.48,.07,29],[-.26,.09,19],[.06,.079,27],[.18,.086,37],
  [.246,.051,21],[.42,.074,38],[.75,.26,48],[1.5,.24,40],[1.91,.17,55],[2.64,.18,43],[-2.85,.37,53],[-2.1,.25,32]],
 [[-1.16,.49,60],[-.6,.17,65],[-.388,.087,38],[-.207,.135,39],[-.11,.076,25],[.11,.14,59],[.43,.18,58],
  [.94,.44,75],[1.73,.45,73],[2.85,.53,63],[-2.48,.49,74]],
 [[-1,.42,91],[-.43,.34,71],[-.26,.115,48],[-.07,.123,70],[.1,.12,37],[.35,.18,74],[.83,.4,93],[1.62,.43,97],[2.79,.52,106],[-2.2,.48,101]]
]
export const skyline=(a,t)=>{
 const u=Math.sin(a),v=-Math.cos(a),k=t*31.3+145.29
 const low=noise(u*8+k,v*8+17),n=noise(u*18+k,v*18-83)
 const hi=noise(u*56+k,v*56+13),fine=noise(u*122+21,v*122+k)
 let y=0
 for(const [mid,w,h] of formations[t]){
  let da=Math.abs(a-mid); if(da>Math.PI)da=tau-da
  // Stratified summits have a flatter shoulder than angular triangular peaks.
  y+=h*Math.exp(-((da/w)**(t<=1?2.66:1.68)))
 }
 const turbulence=.81+.20*n+.12*low+.082*hi+.037*fine
 const r=[90,134,208,318][t]*(.86+.18*low+.072*n+.009*hi)
 return [r,(y*[.815,.745,.825,.73][t]+[10,16,20,23][t]+(n-.5)*(8+4*t))*turbulence,low,n]
}
function crags(env) {
 const {T,scene,mobile,frame}=env,seed=random(401487)
 const geometry=new T.BufferGeometry(),mounts=[],triangles=[],lit=[],pine=[]
 for(let layer=0;layer<4;layer++){
  const columns=[1176,914,768,640][layer],rows=[24,18,13,10][layer]
  const scaler=mobile?.69:1,m=Math.round(columns*scaler),n=Math.round(rows*scaler)
  const coords=[]
  for(let i=0;i<=m;i++){
   const a=(i/m-.5)*tau,ux=Math.sin(a),uz=-Math.cos(a)
   const [r,h,low,fold]=skyline(a,layer)
   const tilt=seed()*.34, stepper=[0,.01,.08,.38]
   let along=[]
   const randomShift=layer*17.1+127.5
   for(let j=0;j<=n;j++){
    const v=j/n,hf=v<.9?v/.9:1-((v-.9)/.1)**2*.18
    const nx=noise(ux*45+randomShift,uz*45+j*.22)
    const ledge=noise(ux*13+j*.16,uz*15+randomShift)
    const notch=.15*Math.sin(15*v+low*7.+fold*2.8)
    const r0=r-(1-v)**2.55*17+9*smooth(.78,1,v)+4.5*(ledge-.5)+1.28*(nx-.5)+notch
    const a0=a+.008*(ledge-.5)+.0027*(nx-.5)
    const x=r0*Math.sin(a0),z=-r0*Math.cos(a0), y=-4*(1-hf)+(h+.75*(nx-.5)+1.5*(ledge-.5))*hf
    const id=mounts.length/3
    mounts.push(x,y,z);lit.push(hf,fold+(nx-.5)*.83,.7*ledge+.3*nx)
    along.push(id)
    if(i&&j)triangles.push(id-1,id-n-2,id-n-1,id-n-1,id,id-1)
    if(layer<=1 && v>=.51 && v<=.97 && (v>.81?seed()<.48:seed()<.07) && nx>.13){
     const high=(.38+seed()**1.8*1.27)*(1.71-(v-.74)*.67+layer*.34)
     pine.push([x,y-.14,z,high,seed()])
    }
   }
   coords.push(along)
  }
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(mounts,3))
 geometry.setAttribute('fold',new T.Float32BufferAttribute(lit,3))
 geometry.setIndex(triangles);geometry.computeVertexNormals()
 const mat=new T.ShaderMaterial({uniforms:frame,side:T.DoubleSide,
  vertexShader:`
   attribute vec3 fold;
   varying vec3 wPos,crease,rockNormal;
   void main(){crease=fold;wPos=position;rockNormal=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
  `,
  fragmentShader:air+`
   varying vec3 wPos,crease,rockNormal;
   void main(){
    vec3 n=normalize(rockNormal);if(dot(n,cameraPosition-wPos)<0.)n*=-1.;
    float aspect=atan(wPos.x,wPos.z)*length(wPos.xz);
    vec2 p=vec2(aspect,wPos.y);
    float gully=rough(p*vec2(.93,.087)+2.3);
    float seam=mist(p*vec2(.22,.92)+gully*1.1);
    float detail=rough(p*.29+vec2(13.,6.3));
    float erosion=.3*seam+.45*gully+.25*detail;
    vec3 rock=mix(vec3(.043,.087,.122),vec3(.31,.277,.229),erosion);
    float cap=smoothstep(.72,1.07,crease.x+erosion*.25);
    float spruce=smoothstep(.38,.79,n.y*.41+detail*.51+cap*.36+(erosion-.5)*.55);
    rock=mix(rock,mix(vec3(.014,.057,.06),vec3(.16,.188,.07),seam*cap),spruce);
    float radiance=sat(.36*sat(dot(n,sunDir))+.53*crease.y+.30*(crease.z-.33));
    vec3 color=rock*(zenith*.35*lum.x+sunColor*radiance*lum.y*(.55+.65*erosion));
    color*=.52+.38*crease.x+.27*smoothstep(.33,.72,seam);
    color=mix(color,skyColor,.106+.085*moonFlux);
    color=horizon(color,wPos);
    gl_FragColor=vec4(color,1.);
    `+outColor+`
   }`
 })
 const m=new T.Mesh(geometry,mat);m.name='云岫 · 群峰';scene.add(m)
 forest(env,pine)
}
function forest(env,pines){
 const {T,scene,frame}=env
 const geom=new T.BufferGeometry(),v=[],a=[],idx=[]
 for(const [x,y,z,size,seed] of pines){
  const q=size*(.19+.125*seed),d=q/Math.hypot(x,z),i=v.length/3
  v.push(x+z*d,y,z-x*d,x-z*d,y,z+x*d,x,y+size,z)
  a.push(-1,0,seed,1,0,seed,0,1,seed)
  idx.push(i,i+1,i+2)
 }
 geom.setAttribute('position',new T.Float32BufferAttribute(v,3))
 geom.setAttribute('sprig',new T.Float32BufferAttribute(a,3));geom.setIndex(idx)
 const m=new T.Mesh(geom,new T.ShaderMaterial({side:T.DoubleSide,uniforms:frame,
  vertexShader:air+`
   attribute vec3 sprig;
   varying vec3 leaf,frond;
   void main(){
    frond=sprig;
    vec3 colors=mix(vec3(.019,.052,.046),vec3(.073,.13,.061),sprig.z+sprig.y*.24);
    leaf=horizon(colors*mix(.19,1.,sunFlux),position);
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }
  `,
  fragmentShader:`
   varying vec3 leaf,frond;
   void main(){
    float t=frond.y;
    if(abs(frond.x)>(1.-t)*(.71+.27*fract(6.*t+frond.z)))discard;
    gl_FragColor=vec4(leaf,1.);
    `+outColor+`
   }`
 }))
 m.name='绝壁 · 杉影';scene.add(m)
}
export function init(env){
 firmament(env);crags(env)
}

