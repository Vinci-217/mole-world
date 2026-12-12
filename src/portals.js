// Gate centers describe actual, walkable ground. They differ from the stars,
// which sit on tall buildings, behind the snow rails or high on an arch.
// Each row: destination, x, z, activation radius, lift above the floor.
const crossings=[
 [[1,0,-8.65,.82,.082],[2,5.13,-4.19,.82,.048],[3,-5.71,-6.7,.85,.048]],
 [[0,0,12.06,.91,.072]],
 [[0,-4.84,-4.52,.82,.045],[4,6.14,-2.79,.81,.045]],
 [[0,-2.37,-6.72,.82,.057],[4,3.2,-6.61,.86,.057]],
 [[2,-4.29,-4.24,.81,.117],[3,4.29,-4.24,.81,.117],[6,0,-7.56,.86,.123]],
 [[7,-5.4,-1.55,.88,.139],[8,6.75,-6.75,.83,.143],[6,3.12,7.31,.77,.098]],
 [[5,0,12.38,.78,.044]],
 [[4,4.12,-5.94,.83,.116],[8,6.37,1.97,.76,.079],[5,-.16,12.89,.93,.069]],
 [[0,4.91,-1.64,.76,.115],[5,0,-8.06,.86,.104],[5,-.15,13.09,.93,.104]]
]
const gateColors=[
 [1,.76,.42],[1,.71,.43],[.87,.79,.44],[.4,.84,1.],
 [.46,1,.78],[.96,.81,.37],[.43,.93,1],[1,.81,.46],[.56,1,.71]
]
let residents=[],ringState=[],passing=false
let lastNotice='',speaking=null,spokenAt=0
const wayHint=$('#nearby'),lineHost=$('#say')
function neighbor(x,z,y,name,greeting){
 const n={x,z,y,name,get line(){return greeting[season]}}
 residents.push(n);block(x,z,.613)
 // Keep the interaction on the character, not on an adjacent door.
 action(name,x,y,z,'talk',()=>{speaking=n;spokenAt=performance.now();caption(n)},.536)
}
function caption(n){
 if(n){
  if(lineHost.dataset.name!==n.name||lineHost.lastElementChild.textContent!==n.line){
   lineHost.firstElementChild.textContent=n.name
   lineHost.lastElementChild.textContent=n.line
   lineHost.dataset.name=n.name
  }
  lineHost.hidden=false
 }else lineHost.hidden=true
}
function explainGate(message=''){
 if(message!==lastNotice){wayHint.textContent=message;wayHint.hidden=!message;lastNotice=message}
}
function resetWalking(){
 passing=false;residents=[];ringState=[];speaking=null
 caption(null);explainGate()
}
function stageGates(){
 // The luminous footprints conform to hills and cobbles. Tiny vertical wisps
 // are batched into the same two draws, independent of the number of gates.
 const base=[],local=[],tones=[],elev=[],index=[],seeds=[],drift=[],glow=[]
 ringState=crossings[place].map(([to,x,z,r,h],key)=>{
  const c=gateColors[to],size=1.46*r,N=place===5||place===6?14:2
  const ground=(u,w)=>place===6?max(bank(u,w),.43):place===5?H(u,w):0
  const start=base.length/3
  for(let a=0;a<=N;a++)for(let b=0;b<=N;b++){
   const s=2*b/N-1,t=2*a/N-1,u=x+s*size,w=z+t*size
   base.push(u,ground(u,w)+h,w)
   local.push(s*1.46,t*1.46,x,z)
   tones.push(...c,key);elev.push(-1)
   if(b<N&&a<N){
    const k=start+(N+1)*a+b
    index.push(k,k+N+1,k+1,k+N+1,k+N+2,k+1)
   }
  }
  // A softly scalloped rim turns an edge-on ellipse into a readable doorway.
  // Both sides share the floor draw. Terrain sampling follows the full hoop.
  const offset=base.length/3,steps=48
  for(let j=0;j<=steps;j++){
   const a=PI*2*j/steps
   for(let top=0;top<2;top++){
    const radius=.95+top*.058,s=radius*cos(a),t=radius*sin(a),u=x+r*s,w=z+r*t
    base.push(u,ground(u,w)+h+.003+top*(.52+.093*cos(8*a)),w)
    local.push(s,t,x,z);tones.push(...c,key);elev.push(top)
   }
   if(j<steps){const n=offset+2*j;index.push(n,n+1,n+2,n+2,n+1,n+3)}
  }
  for(let j=0;j<18;j++){
   const theta=2.39996*j+key*2.11
   const a=(.68+.31*sin(j*3.41))*r,u=x+sin(theta)*a,w=z+cos(theta)*a
   seeds.push(u,ground(u,w)+h,w)
   drift.push(theta,(j*.613+key*.371)%1,.576+.245*cos(j*.87),j%4)
   glow.push(...c)
  }
  return {to,x,z,r,armed:false,arrivalSide:z>10}
 })
 const g=new T.BufferGeometry(),quiet={value:reducedMotion.matches?1:0}
 attr(g,'position',base,3);attr(g,'stamp',local,4);attr(g,'hue',tones,4);attr(g,'elev',elev,1)
 g.setIndex(index)
 const track=draw(g,`
  attribute vec4 stamp,hue;attribute float elev;
  varying vec2 P;
  varying vec4 C;
  varying float nearStep,rise;
  void main(){
   P=stamp.xy;C=hue;rise=elev;
   nearStep=1.-smoothstep(1.,4.5,length(cameraPosition.xz-stamp.zw));
   gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
  }`,`
  varying vec2 P;
  varying vec4 C;
  varying float nearStep,rise;
  uniform float quiet;
  void main(){
   float t=time*(1.-quiet),d=length(P),a=atan(P.y,P.x)+.24*t+C.w;
   float aa=clamp(fwidth(d)*.74,.005,.17);
   if(rise>=0.){
    float v=.5+.5*cos(a*10.-1.36*t);
    float rays=pow(.5+.5*cos(a*24.+.57*t),5.)*.19+.29*v;
    float width=.45+.29*v+.135*sin(6.*a+.46*t);
    float opacity=(.21+rays)*(1.-smoothstep(.0,width,rise))*exp(-1.32*rise);
    vec3 silk=mix(C.rgb,vec3(1.,1.,.942),clamp(.28+.25*v+.61*rise,.0,1.));
    gl_FragColor=vec4(silk,opacity*(.87+.13*nearStep));
    return;
   }
   // A wandering mote catches a thin outer ring. Two blossoms and a
   // rounded, scalloped inner contour keep the floor readable in profile.
   float band=1.-smoothstep(.036,.053+aa,abs(d-.946));
   float line=1.-smoothstep(.009,.022+aa*.72,abs(d-1.085));
   float petal=1.-smoothstep(.013,.028+aa*.65,abs(d-.737-.052*cos(8.*a)));
   float chase=pow(max(0.,cos(2.*a+t*.82)),10.);
   float flux=.5+.5*sin(4.*a-1.3*t);
   float core=1.-smoothstep(.06,.9,d);
   float apron=exp(-abs(d-.94)*7.3);
   float catchlight=pow(max(0.,cos(4.*a)),28.)*(1.-smoothstep(.02,.095+aa,abs(d-.948)));
   float weight=band*.94+line*(.71+.21*flux)+petal*(.52+.33*chase)+catchlight*.72;
   float opacity=clamp(.235*core+.49*apron+weight,0.,1.)*(.88+.12*nearStep);
   vec3 tint=mix(C.rgb,vec3(.99,1.,.912),clamp(band*.83+catchlight+chase*.38+petal*.53,.0,1.));
   tint+=.09*nearStep+.06*night;
   gl_FragColor=vec4(tint,opacity);
  }`,{quiet},{transparent:true,depthWrite:false,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 track.renderOrder=3;track.name='trail-rings'
 const sparks=new T.BufferGeometry()
 attr(sparks,'position',seeds,3);attr(sparks,'drift',drift,4);attr(sparks,'glow',glow,3)
 const sparksMat=new T.ShaderMaterial({
  uniforms:{time,quiet,scale:pointScale},
  transparent:true,depthWrite:false,
  vertexShader:`uniform float time,quiet,scale;
   attribute vec4 drift;attribute vec3 glow;varying vec4 tint;
   void main(){
    float t=time*(1.-quiet),life=fract(drift.y+t*(.31+.07*drift.z));
    vec3 world=position;float angle=drift.x+t*.67;
    world.xz+=life*.117*vec2(cos(angle),sin(angle));
    world.y+=.032+life*(.37+drift.z*.845);
    float fade=smoothstep(.05,.29,life)*(1.-smoothstep(.56,1.,life));
    tint=vec4(mix(glow,vec3(1.),.59),fade);
    vec4 at=viewMatrix*vec4(world,1.);
    gl_PointSize=clamp((.077+.035*drift.w)*scale/max(.18,-at.z),2.,46.);
    gl_Position=projectionMatrix*at;
   }`,
  fragmentShader:`varying vec4 tint;
   void main(){vec2 s=abs(gl_PointCoord*2.-1.);
    float r=length(s);
    float star=1.-smoothstep(.147,.306,max(s.x,s.y)*.23+min(s.x,s.y));
    float level=star*(1.-smoothstep(.12,1.,r))+.44*exp(-r*4.6);
    gl_FragColor=vec4(tint.rgb,level*tint.a);
   }`})
 const dust=new T.Points(sparks,sparksMat);dust.name='trail-fireflies';dust.renderOrder=4
 dust.frustumCulled=false;scene.add(dust)
 updates.push(()=>{
  track.visible=lensMode==='walk'
  dust.visible=track.visible&&airMode>0&&!reducedMotion.matches
  quiet.value=reducedMotion.matches?1:0
 })
 armGates()
}
function armGates(){
 // Portrait home positions can be offset behind an exit. Require a clear
 // approach first, avoiding a return trip as the user starts walking forward.
 for(const a of ringState){
  a.armed=hypot(a.x-pose[0],a.z-pose[1])>a.r+.14&&(!a.arrivalSide||pose[1]<a.z-a.r-.09)
 }
}
function walkIntoGate(x0,z0,x,z){
 if(!active||transition||passing||flight||auto||!walk||book.open||hypot(x-x0,z-z0)<.00001)return
 for(const a of ringState){
  const d=hypot(a.x-x,a.z-z)
  if(!a.armed){
   if(d>a.r+.15&&(!a.arrivalSide||z<a.z-a.r-.06))a.armed=true
   continue
  }
  if(place===7&&a.to===4){
   if(!opened&&d<2.74)gate()
   if(!opened||lift<.857)continue
  }
  if(d>a.r)continue
  passing=true;keys={};joy=[0,0];clearGesture();$('#stick').style.transform=''
  explainGate();caption(null)
  change(a.to)
  return
 }
}
function nearPlaces(){
 if(lensMode!=='walk'||passing||flight||auto||transition||!active||book.open){
  explainGate();caption(null);return
 }
 const x=pose[0],z=pose[1]
 let g=null,best=3.2
 for(const a of ringState){
  const d=hypot(a.x-x,a.z-z)
  if(d<best&&a.armed&&walk){
   // Don't cover the view with destination names for exits behind us.
   const facing=(x-a.x)*sin(pose[3])+(z-a.z)*cos(pose[3])
   if(facing<-.16*d&&d>1.25)continue
   best=d;g=a
  }
 }
 if(speaking&&performance.now()-spokenAt<4800){
  explainGate();caption(speaking);return
 }
 speaking=null
 let n=null,d=3.35
 if(walk)for(const f of residents){
  const dx=x-f.x,dz=z-f.z,s=hypot(dx,dz)
  if(s<d&&dx*sin(pose[3])+dz*cos(pose[3])>.39*s){n=f;d=s}
 }
 // A resident beside a gateway is still approachable. A direct conversation
 // takes priority at arm's length, but not when stepping into the ring.
 if(n&&g&&d<min(2.23,best*.86)&&best>g.r+.56)g=null
 let prompt=''
 if(g)prompt=place===7&&g.to===4&&lift<.86?(opened?'铁闸正在升起':'靠近铁闸，通往黑森林'):'走进光圈 · '+names[g.to]
 explainGate(prompt)
 caption(g?null:n)
}
