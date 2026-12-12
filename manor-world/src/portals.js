import {clamp,smooth} from './layout.js'
const {abs,hypot,max,min,sin,cos,PI,atan2}=Math
const body=document.body.dataset
const vertexShader=`
 varying vec2 vGate;
 void main(){
  vGate=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
const pigment=`
 varying vec2 vGate;
 uniform vec3 dye;
 uniform float t,reach;
 const vec3 gold=vec3(1.15,.846,.48);
 float ink(float d,float r,float aa){
  return 1.-smoothstep(r,min(.38,r+aa),abs(d));
 }
 vec3 edge(float hot){
  return mix(dye,gold,hot*.48)+hot*vec3(.45,.36,.35);
 }`
// The radius used by the luminous waterline and the crossing test is the
// same. Thin rings are filtered in screen space, not a stack of sprites.
const seal=pigment+`
 void main(){
  vec2 p=(vGate*2.-1.)*1.35;
  float r=length(p);
  float aa=clamp(fwidth(r)*.91,.003,.055);
  float a=atan(p.y,p.x);
  float d=r-1.;
  float gl=exp(-10.*abs(d))*(.26+.07*sin(t*1.6));
  float ticks=smoothstep(.935,.963,cos(a*36.+t*.36));
  float ring=ink(d,.023,aa)+.74*ink(d+.132,.008,aa);
  ring+=ticks*ink(d+.067,.033,aa);
  float swirl=.63+.37*cos(3.*a-.68*t);
  ring+=.54*ink(d-.09,.006,aa)*smoothstep(.24,.52,swirl);
  float petals=clamp(.5+.5*cos(a*8.+.13*t),0.,1.);
  float shape=r-.18-.44*pow(petals,1.6);
  float flower=.44*ink(shape,.01,aa)+.13*(1.-smoothstep(-.1,.06,shape));
  float pulse=fract(t*.231);
  float echo=.29*sin(pulse*3.14159)*ink(r-.13-.89*pulse,.01,aa*1.35);
  float pool=(.13+.11*reach)*(1.-smoothstep(.44,1.,r));
  float h=min(1.,ring+gl+flower+echo);
  gl_FragColor=vec4(edge(h),clamp(h*(.85+.15*swirl)+pool,0.,1.));
  #include <colorspace_fragment>
 }`
const arch=pigment+`
 void main(){
  vec2 q=(vGate-.5)*vec2(2.93,2.72)+vec2(0.,.61);
  float a=atan(q.y,q.x),r=length(q);
  float aa=clamp(fwidth(r),.003,.045);
  float about=.934+.055*cos(a*3.+t*.41);
  float alive=.6+.4*cos(2.*a+t*.64);
  float tracery=ink(r-1.,.0075,aa)*(.56+.36*alive);
  tracery+=ink(r-about,.003,aa)*(.17+.24*alive)*smoothstep(.04,.46,q.y);
  float mist=exp(-abs(1.-r)*13.)*.16;
  float shimmer=.5+.5*sin(q.x*37.+.5*sin(t+q.x)+t*.27);
  float curtain=.12*(.4+.6*pow(shimmer,3.))*(1.-smoothstep(.65,1.08,r));
  float glow=(mist+tracery+curtain)*(.74+.26*reach);
  glow+=(.14+.18*reach)*pow(max(0.,1.-vGate.y),4.)*(1.-smoothstep(.7,1.45,abs(q.x)));
  gl_FragColor=vec4(edge(min(1.,tracery)),min(.94,glow)*smoothstep(0.,.045,vGate.y));
  #include <colorspace_fragment>
 }`
function magic(e,q,slot){
 const {T,scene,seeded,mobile}=e
 const rand=seeded(35361+slot*3518)
 const node=new T.Group(),h=e.floor(q.x,q.z),r=q.r||1.3
 node.name='庄园之门  ·  '+q.label
 node.position.set(q.x,h+.105,q.z)
 const approach=e.hub?e.ribbon.at(-1):e.shots.gate
 node.rotation.y=atan2(approach.x-q.x,approach.z-q.z)
 scene.add(node)
 const time={value:0},strength={value:0}
 const uniforms={dye:{value:new T.Color(q.color||0xffe6a3)},t:time,reach:strength}
 const material=fragmentShader=>new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,side:T.DoubleSide})
 const sealMesh=new T.Mesh(new T.CircleGeometry(r*1.35,96),material(seal))
 sealMesh.rotation.x=-PI*.5;sealMesh.renderOrder=4;node.add(sealMesh)
 const arc=new T.Mesh(new T.PlaneGeometry(r*2.93,r*2.72),material(arch))
 arc.position.y=r*1.36-.09;arc.renderOrder=5;node.add(arc)
 const n=mobile?42:73,positions=[],life=[]
 for(let i=0;i<n;i++){
  const angle=rand()*PI*2,d=r*(.54+rand()*.61)
  positions.push(d*cos(angle),.15+rand()*2.4,d*sin(angle));life.push(rand(),.23+rand()*.67,.5+rand())
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('life',new T.Float32BufferAttribute(life,3))
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   attribute vec3 life;
   uniform float t,reach;
   varying float strength;
   void main(){
    float k=fract(life.x+t*life.y*.26);
    float range=length(position.xz);
    float a=atan(position.z,position.x)+t*.27+sin(k*3.1416)*life.y;
    vec3 p=vec3(range*cos(a),k*(2.1+life.y*.91),range*sin(a));
    vec4 view=modelViewMatrix*vec4(p,1.);
    strength=sin(k*3.1416)*(.6+.4*cos(14.*k+life.x*26.))*(.82+.29*reach);
    gl_PointSize=clamp(life.z*75./max(.5,-view.z),1.2,24.);
    gl_Position=projectionMatrix*view;
   }`,
  fragmentShader:`
   uniform vec3 dye;
   varying float strength;
   void main(){
    vec2 p=abs(gl_PointCoord-.5)*2.;
    float crosshair=1.-smoothstep(.018,.21,p.x*p.y*4.);
    float d=length(p);
    float l=(1.-smoothstep(.0,1.,d))*(.61*crosshair+.55);
    gl_FragColor=vec4(mix(dye,vec3(1.,.95,.78),.5),l*strength);
    #include <colorspace_fragment>
   }`
 })
 const sparks=new T.Points(geometry,mat)
 sparks.renderOrder=6;node.add(sparks)
 return {node,q,time,strength,anchor:new T.Vector3(q.x,h+2.63,q.z)}
}
export function crossings(e,input){
 const {T,camera,player:p,portals,reduced}=e,labels=document.getElementById('labels')
 labels.replaceChildren()
 const anchor=new T.Vector3()
 const glyphs=portals.map((q,i)=>{
  const g=magic(e,q,i),btn=document.createElement('button'),tag=document.createElement('span')
  btn.className='way';btn.dataset.place=q.target
  btn.title='沿路走向'+q.label;btn.setAttribute('aria-label',btn.title)
  tag.textContent=q.label;btn.append(tag);btn.hidden=true;labels.append(btn)
  btn.onclick=()=>input.guide(q)
  return {...g,btn}
 })
 let armed=false,lastX=p.x,lastZ=p.z
 function update(t){
  const hud=body.transit==='idle'&&!document.body.classList.contains('clean')&&document.getElementById('roads').hidden&&document.getElementById('views').hidden&&document.getElementById('helpText').hidden
  const placed=[]
  for(const g of glyphs){
   const {btn,q}=g,d=hypot(p.x-q.x,p.z-q.z)
   g.time.value=reduced?0:t
   g.strength.value=1-smooth(q.r,5.8,d)
   const aiming=body.target===q.target
   if(btn.classList.contains('aiming')!==aiming)btn.classList.toggle('aiming',aiming)
   if(!hud||d>32||d<2.18||(body.target&&!aiming)){btn.hidden=true;continue}
   anchor.copy(g.anchor).project(camera)
   // In portrait the two side paths can fall beyond the lens. Compact
   // arrow tabs point to those paths, not to an invisible centre portal.
   const off=abs(anchor.x)>.84
   btn.dataset.edge=off?(anchor.x<0?'left':'right'):''
   if(anchor.z<0||anchor.z>=1||abs(anchor.x)>(e.hub?5.8:1.6)||anchor.y>.82||anchor.y<-.75){btn.hidden=true;continue}
   const margin=innerWidth<358?51:61
   const left=clamp((.5+.5*anchor.x)*innerWidth,margin,innerWidth-margin)
   const top=clamp((.5-.5*anchor.y)*innerHeight,113,innerHeight-110)
   if(placed.some(b=>abs(left-b[0])<112&&abs(top-b[1])<46)){btn.hidden=true;continue}
   placed.push([left,top]);btn.hidden=false
   btn.style.left=left.toFixed(1)+'px';btn.style.top=top.toFixed(1)+'px'
   btn.style.opacity=String(.96*(1-smooth(27,32,d))*smooth(2.18,3.65,d))
  }
 }
 // A camera preset, transition or browser history action cannot fire a
 // crossing. First leave the safe margin; the next walking step inside the
 // physical disk is what triggers the journey. No click-only shortcut.
 function entered(){
  const moved=hypot(p.x-lastX,p.z-lastZ)>.00001
  lastX=p.x;lastZ=p.z
  if(!armed&&portals.every(q=>hypot(q.x-p.x,q.z-p.z)>q.r+.7))armed=true
  if(!armed||!moved||body.view!=='free')return null
  // A long guided walk can brush a different portal while rejoining
  // the path from behind it. Manual walking always accepts either disk.
  const q=portals.find(q=>(!body.target||q.target===body.target)&&hypot(q.x-p.x,q.z-p.z)<=q.r)
  if(q){armed=false;return q}
  return null
 }
 return {update,entered,dispose(){labels.replaceChildren()}}
}
