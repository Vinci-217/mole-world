import {air,outColor} from './common.js'
import {random,smooth,clamp} from './layout.js'
import {skyline} from './atmosphere.js'

// Thin separate veils, not a single billboard. Their upper lips spring away
// from the cliff faces and spread as the droplets gather speed.
function waterfalls(env){
 const {T,scene,frame}=env,positions=[],ribbons=[],faces=[]
 function sheet(layer,bearing,crest,width,spread,sway,seed) {
  const [r,h]=skyline(bearing,layer),s=Math.sin(bearing),c=Math.cos(bearing)
  const n=23
  for(let j=0;j<=n;j++){
   const v=j/n, fall=v**1.54
   const radius=r+3.3-(layer?13.7:13.4)*Math.pow(v,.62)-2*smooth(.77,1,v)
   const y=crest-(crest-5)*fall
   const x=radius*s,z=-radius*c
   const wd=width*(.78+v*.29+spread*fall*fall)
   const lean=sway*(fall*.43+smooth(.34,.83,v)*.57)+.13*Math.sin(v*11+seed)
   for(let i=0;i<2;i++){
    const u=(i-.5)*wd+lean,id=positions.length/3
    positions.push(x+c*u,y,z+s*u)
    ribbons.push(i,v,seed)
    if(i&&j)faces.push(id-3,id-2,id,id,id-1,id-3)
   }
  }
 }
 sheet(1,.141,46.7,2.51,.96,-.95,7)
 sheet(1,.16,46.2,.66,.66,.31,4)
 sheet(1,.106,39.6,.75,1.36,-.57,2)
 sheet(0,-.485,26.85,1.11,1.0,.64,8)
 sheet(0,-.46,25.4,.49,1.1,.81,3)
 sheet(0,1.44,22.5,1.73,.71,-.48,5)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('silk',new T.Float32BufferAttribute(ribbons,3));g.setIndex(faces)
 const m=new T.Mesh(g,new T.ShaderMaterial({
  uniforms:frame,transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
  vertexShader:`
   attribute vec3 silk;
   varying vec3 thread,wPos;
   void main(){
    thread=silk;wPos=position;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }
  `,
  fragmentShader:air+`
   varying vec3 thread,wPos;
   void main(){
    float u=thread.x,v=thread.y,j=thread.z;
    float t=airTime*.34;
    float warp=rough(vec2((v-t)*5.,j+airTime*.41))-.5;
    float position=u+.13*warp+.035*sin((v+t*.13)*27.);
    float veil=(1.-smoothstep(.22,.53,abs(position-.5)))*smoothstep(.015,.15,v);
    float a=dn(vec2(position*14.+j,v*9.-airTime*3.)).r;
    float b=dn(vec2(position*26.+j,v*3.-airTime*1.3)).g;
    float threadMix=.49*a+.51*b;
    vec3 tone=mix(vec3(.38,.69,.74),vec3(1.18,1.14,1.03),.41+threadMix*.58);
    vec3 lit=horizon(tone*(.17+sunFlux*.96),wPos);
    vec3 color=mix(lit,tone*(.17+.85*sunFlux),.13);
    float fade=(1.-smoothstep(.69,.95,v))*(.32+.53*smoothstep(.23,.72,threadMix));
    gl_FragColor=vec4(color,veil*fade);
    `+outColor+`
   }
  `
 }))
 m.name='双泉 · 层瀑';m.renderOrder=1;scene.add(m)
}
function wisps(env){
 const {T,scene,frame}=env,seed=random(710223),quads=[],fields=[],tri=[]
 function wisp(x,y,z,w,h,amount) {
  const id=quads.length/3, phase=seed()*91
  for(const a of [-1,1])for(const b of [-1,1]){
   quads.push(x,y,z);fields.push(b*w,a*h,phase,amount)
  }
  tri.push(id,id+1,id+2,id+2,id+1,id+3)
 }
 // Spindrift at the base and broken wisps rising in the forest saddle.
 wisp(16,18,-107,18,4.88,.63);wisp(18,20,-108,9,5.3,.33)
 wisp(-38,14,-70,13,4,.57);wisp(14,15,-102,30,6,.38)
 for(let i=0;i<38;i++){
  const a=seed()*Math.PI*2,r=65+seed()*36
  wisp(Math.sin(a)*r,13+seed()**2*17,-Math.cos(a)*r,8+seed()*26,1.8+seed()*4,.16+seed()*.51)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(quads,3))
 g.setAttribute('field',new T.Float32BufferAttribute(fields,4));g.setIndex(tri)
 const m=new T.Mesh(g,new T.ShaderMaterial({
  uniforms:frame,transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,
  vertexShader:air+`
   attribute vec4 field;
   varying vec4 sheet;
   void main(){
    vec3 p=position;
    p.x+=sin(airTime*.048+field.z)*4.;
    vec4 pos=viewMatrix*vec4(p,1.);
    pos.xy+=field.xy;
    gl_Position=projectionMatrix*pos;
    sheet=vec4(sign(field.xy),field.zw);
   }`,
  fragmentShader:air+`
   varying vec4 sheet;
   void main(){
    vec2 p=sheet.xy;
    float f=rough(vec2(p.x*6.-airTime*.15,p.y*2.)+sheet.z);
    float edge=1.-smoothstep(.07,.93,length(p+vec2(0.,(f-.5)*.31)));
    float alpha=edge*smoothstep(.16,.79,.7*f+.3*rough(vec2(p.x*24.,p.y*5.)+.13*airTime))*sheet.w;
    gl_FragColor=vec4(mix(airColor,sunColor,.28*sunFlux),alpha);
    `+outColor+`
   }`
 }))
 m.name='岚烟 · 林带与瀑脚';m.renderOrder=2
 scene.add(m)
}
function flock(env){
 const {T,scene,frame}=env,seed=random(8357229),v=[],wing=[],flock=[],idx=[]
 // Cambered upper wing, pinion flex and alternating glide phases. The birds
 // are sized against the ridge rather than following the viewer.
 for(let i=0;i<9;i++){
  const sign=i%2?-1:1
  const x=1-i*1.43-seed()*1.1,y=1.9*seed()-1,z=sign*i*1.32-seed()
  const phi=seed()*6.28
  const add=(x0,y0,z0,k,l)=>{
   v.push(x+x0,y+y0,z+z0);wing.push(k,l,phi);flock.push(i)
  }
  for(let s of [-1,1]){
   const base=v.length/3
   add(-.2,-.01,s*.045,0,0);add(.14,0,s*.04,0,0)
   add(-.12,.039,s*.28,s*.35,0);add(.121,.06,s*.36,s*.43,0)
   add(-.15,.029,s*.51,s*.59,.13);add(.04,.06,s*.54,s*.64,.15)
   add(-.29,.05,s*.75,s*.81,.36)
   idx.push(base,base+1,base+3,base+3,base+2,base,base+2,base+3,base+5,base+2,base+5,base+4,base+4,base+5,base+6)
  }
  let j=v.length/3
  add(-.6,0,0,0,0);add(.094,.04,.103,0,0);add(.71,.11,0,0,0);add(.11,.015,-.095,0,0)
  idx.push(j,j+1,j+2,j+2,j+3,j)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('wing',new T.Float32BufferAttribute(wing,3))
 g.setAttribute('orderBird',new T.Float32BufferAttribute(flock,1))
 g.setIndex(idx)
 const m=new T.Mesh(g,new T.ShaderMaterial({
  uniforms:frame,side:T.DoubleSide,
  vertexShader:air+`
   attribute vec3 wing;
   attribute float orderBird;
   varying vec3 feather;
   void main(){
    float t=airTime;
    float theta=t*.028-.61;
    float angle=.94+.21*orderBird;
    vec3 lead=vec3(sin(theta)*62.,21.2+4.2*sin(t*.081+.31),-cos(theta)*59.);
    vec3 p=position;
    float glide=.21+.79*smoothstep(-.2,.56,sin(wing.z*.6+t*.93));
    float flap=sin(wing.z+5.5*t+sin(wing.z*.16+t*.41)-.145*wing.y);
    p.y+=(flap*glide*.66+.15)*abs(wing.x)-wing.y*.28;
    p.y+=.59*sin(.65*t+wing.z);
    p.y+=.18*orderBird;
    p.xz=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*p.xz;
    vec3 world=lead+p;
    float factor=smoothstep(.36,.57,abs(wing.x));
    feather=horizon(mix(vec3(.7,.69,.61),vec3(.036,.042,.068),factor)*(.11+.89*sunFlux),world);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`
   varying vec3 feather;
   void main(){gl_FragColor=vec4(feather,1.);
   `+outColor+`
   }`
 }))
 m.name='风行 · 鹤群';m.frustumCulled=false;scene.add(m)
}
function motes(env){
 const {T,scene,frame,mobile}=env,seed=random(58909),v=[],tag=[]
 for(let i=0;i<(mobile?415:760);i++){
  v.push((seed()-.5)*32,(seed()-.5)*15,(seed()-.5)*32)
  tag.push(seed()*6.28,seed(),seed())
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('phase',new T.Float32BufferAttribute(tag,3))
 const uniforms={...frame,pixel:{value:1}}
 const m=new T.Points(g,new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:air+`
   attribute vec3 phase;
   uniform float pixel;
   varying float glow,flake;
   void main(){
    float t=airTime,w=phase.x;
    vec3 p=position+vec3(.18*t+.83*sin(w+t*.47),.56*cos(w+t*.72)+.31*sin(w*2.+t*.37),.68*sin(w+t*.34));
    vec3 period=vec3(32.,15.,32.);
    p=mod(p-cameraPosition+period*.5,period)-period*.5;
    float d=length(p);
    float strength=(1.-smoothstep(7.,15.,d))*smoothstep(.9,2.4,d);
    vec3 wPos=p+cameraPosition;
    vec4 projected=viewMatrix*vec4(wPos,1.);
    gl_Position=projectionMatrix*projected;
    float pulseLight=.43+.57*smoothstep(-.64,.9,sin(t*.79+w*6.3));
    float bright=pow(sat(dot(normalize(p),sunDir)),3.);
    glow=strength*pulseLight*(.24+phase.y*.68+bright*.56+moonFlux*.55);
    flake=step(.95,phase.y);
    gl_PointSize=clamp(pixel*(.038+phase.z*.059+.11*moonFlux+.056*flake)/max(2.,d),1.65,33.);
   }`,
  fragmentShader:air+`
   varying float glow,flake;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float r=length(p),core=1.-smoothstep(.032,.24,r);
    float opacity=core+.32*exp(-8.*r*r)+.16*pow(max(0.,1.-r),2.);
    opacity+=flake*.28*max(0.,1.-length(vec2(p.x*1.5,p.y*6.)));
    gl_FragColor=vec4(mix(vec3(1.,.804,.43),vec3(.63,1.,.51),moonFlux*.85),opacity*glow);
    `+outColor+`
   }`
 }))
 m.name='微尘 · 花粉与流萤';m.frustumCulled=false;m.renderOrder=6
 scene.add(m)
 return ()=>{uniforms.pixel.value=Math.min(env.canvas.height,1280)*.8}
}
export function init(env){
 waterfalls(env);wisps(env);flock(env);return motes(env)
}

