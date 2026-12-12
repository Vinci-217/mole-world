import {air,outColor} from './common.js'
import {random,smooth,clamp} from './layout.js'
import {profile,fallAzimuth} from './atmosphere.js'

// The crest and the terraces use precisely the hill's radial profile. A
// narrow divided spill above the pool feeds a wide sheet of tumbling water.
function waterfalls(env){
 const {T,scene,frame}=env,positions=[],ribbons=[],faces=[]
 function sheet(tier,offset,width,spread,sway,seed) {
  const bearing=fallAzimuth+offset, s=Math.sin(bearing),c=Math.cos(bearing)
  const top=tier?.765:.571, foot=tier?.565:.422
  const [r,h]=profile(bearing,0,top),[r0,h0]=profile(bearing,0,foot)
  const n=32
  for(let j=0;j<=n;j++){
   const v=j/n,fall=v**1.83
   const radius=r-(r-r0+(tier?.28:1.76))*Math.pow(v,tier?.65:.84)-.14
   const y=h+.16-(h-h0+Math.sin(seed)*.84+1.2)*fall
   const x=radius*s,z=-radius*c
   const wd=width*(1.-v*.096+spread*fall*fall)
   const lean=sway*fall+.067*Math.sin(v*5+seed)
   for(let i=0;i<2;i++){
    const u=(i-.5)*wd+lean,id=positions.length/3
    positions.push(x+c*u,y,z+s*u)
    ribbons.push(i,v,seed)
    if(i&&j)faces.push(id-3,id-2,id,id,id-1,id-3)
   }
  }
 }
 sheet(1,-.005,3.15,.40,-.31,2)
 sheet(1,.017,1.02,.40,.28,1)
 sheet(0,-.029,2.54,.45,-.59,4)
 sheet(0,-.010,1.79,.43,-.21,3)
 sheet(0,.009,1.75,.56,.24,8)
 sheet(0,.025,.66,.63,.65,6)
 sheet(0,.037,.81,.51,.29,9)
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
    float position=u+.19*warp+.031*sin((v+t*.13)*13.+j);
    float veil=(1.-smoothstep(.22,.53,abs(position-.5)))*smoothstep(.004,.063,v);
    float a=dn(vec2(position*14.+j,v*9.-airTime*3.)).r;
    float b=dn(vec2(position*26.+j,v*3.-airTime*1.3)).g;
    float threadMix=.49*a+.51*b;
    vec3 tone=mix(vec3(.38,.69,.74),vec3(1.18,1.14,1.03),.41+threadMix*.58);
    vec3 lit=horizon(tone*(.17+sunFlux*.96),wPos);
    vec3 color=mix(lit,tone*(.17+.85*sunFlux),.13);
    float rain=.34+.33*a+.34*smoothstep(.31,.83,b);
    float fade=(1.-smoothstep(.81,1.,v))*rain;
    color=mix(color,vec3(.2,.74,.88)*(.17+.8*sunFlux),.31*rain*(1.-v));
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
 // Local spray is confined to each plunge pool, not a fog layer.
 wisp(20.1,17.3,-77.3,7.3,2.8,.68);wisp(19.1,17.7,-76.3,4.7,1.34,.59)
 wisp(22.9,30.8,-92.8,3.75,1.08,.51)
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
    p.x+=sin(airTime*.39+field.z)*.51;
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
// A gust lifts flowers and dandelion achenes from discrete flower beds.
// They retain true parallax, cross the path, and disappear back into the
// grass. There are no camera-facing overlays masquerading as weather.
function sweep(env){
 const {T,scene,frame,mobile,ground}=env,rand=random(903783)
 const gardens=[
  [-2.18,33.1,1.3,.9,15],[1.16,32.75,1.25,.39,9],
  [-6.3,28.36,2.66,.37,12],[-9.1,20.3,1.92,.34,11],
  [-3.7,20.56,1.7,.4,9],[-9.77,12.4,2.4,.63,11],
  [-12.3,4.61,1.1,1.62,8],[-7.43,4.46,1.2,.27,7],
  [-11.5,-6.5,2.22,1.77,11],[-3.13,6.57,1.64,.46,6],
  [-5.79,-18.1,2.82,.6,12],[1.3,-20.3,2.55,.52,13],
  [8.3,-26.2,2.94,.47,16],[8.81,-38.9,3.2,.61,16],
  [3.1,-43.9,3.53,.53,16],[-11.91,-46.98,2.1,.53,12],
  [-18.76,-42.41,2.53,.33,12]
 ]
 const vs=[],idx=[],corners=[],glyph=[]
 for(const [x,z,r,h,count] of gardens)for(let i=0;i<count*(mobile?.72:1);i++){
  const base=vs.length/3
  const az=rand()*6.283,dist=r*Math.sqrt(rand())
  const X=x+Math.sin(az)*dist,Z=z+Math.cos(az)*dist,Y=Math.max(0,ground(X,Z))+h+.26*rand()
  const fluff=i%5===0,spin=rand(),vel=.054+.098*rand(),size=rand(),paint=fluff?-1:rand()
  const corner=(u,v,l)=>{
   vs.push(X,Y,Z);corners.push(u,v,l);glyph.push(spin,vel,size,paint)
  }
  if(fluff){
   corner(-1,-1,0);corner(1,-1,0);corner(-1,1,0);corner(1,1,0)
   idx.push(base,base+1,base+2,base+2,base+1,base+3)
  }else{
   for(let k=0;k<=4;k++){
    const t=k*.25,w=[.066,.41,.53,.475,.13][k]
    for(const u of [-1,0,1]){
     corner(u*w,2.*t-1.,.24*u*u+.43*t*t)
     if(k>0&&u>-1){
      const j=base+3*k+u+1
      idx.push(j-4,j-3,j-1,j-1,j-3,j)
     }
    }
   }
  }
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(vs,3))
 geom.setAttribute('quill',new T.Float32BufferAttribute(corners,3))
 geom.setAttribute('drift',new T.Float32BufferAttribute(glyph,4));geom.setIndex(idx)
 const m=new T.Mesh(geom,new T.ShaderMaterial({
  uniforms:frame,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:air+`
   attribute vec4 drift;
   attribute vec3 quill;
   varying vec3 uvk;
   varying vec4 ink;
   void main(){
    float j=drift.x,t=airTime,fluff=step(drift.w,-.5);
    float u=fract(j+t*drift.y*(1.-.47*fluff));
    float roll=sin(3.14159*u);
    float w=j*81.+t*1.32;
    float breeze=sin(.79*t+.31*position.z);
    vec3 p=position;
    p.x+=u*(2.04+3.2*drift.z)+roll*(.54*cos(w)+.74*breeze);
    p.y+=roll*(1.18+.79*drift.z+1.38*fluff+.31*cos(.91*w)+.39*breeze);
    p.z+=roll*(.39*sin(w*.57)+1.01*cos(w*.35))-.91*u;
    float d=distance(p,cameraPosition);
    float alpha=smoothstep(.33,1.65,d)*(1.-smoothstep(14.,23.,d))*smoothstep(.012,.29,roll);
    float r=(.028+.033*drift.z)*(1.+1.27*fluff);
    vec4 mv=viewMatrix*vec4(p,1.);
    uvk=vec3(quill.xy,fluff);
    float sparkle;
    if(fluff>.5){
     float a=.44+.55*sin(w*.42);
     mv.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*quill.xy*r;
     sparkle=.81+.42*cos(w);
    }else{
     float a=6.28*j+t*(2.18+2.12*drift.z);
     float b=sin(w*1.74)*1.48+.27;
     vec3 U=vec3(cos(a),sin(a),0.);
     vec3 V=vec3(-sin(a)*cos(b),cos(a)*cos(b),sin(b));
     vec3 N=cross(U,V);
     mv.xyz+=(U*quill.x+V*quill.y+N*quill.z)*r;
     vec3 ray=mat3(viewMatrix)*sunDir;
     sparkle=.74+.52*abs(dot(N,ray))+.24*quill.x;
    }
    gl_Position=projectionMatrix*mv;
    vec3 oldPaint=drift.w<.19?vec3(1.,.53,.06):drift.w<.53?vec3(.42,.33,1.):vec3(1.,.92,.74);
    vec3 clearPaint=drift.w<.21?vec3(1.,.69,.49):drift.w<.55?vec3(.95,.74,.86):vec3(1.,.94,.79);
    vec3 paint=mix(clearPaint,oldPaint,dreamAmount);
    paint=mix(paint,vec3(1.,.94,.77),fluff);
    ink=vec4(paint*sparkle*(.153+.98*sunFlux),alpha*(.79+.21*sunFlux));
   }
  `,
  fragmentShader:air+`
   varying vec3 uvk;
   varying vec4 ink;
   void main(){
    float a=ink.a;
    vec3 col=ink.rgb;
    if(uvk.z>.5){
     vec2 f=uvk.xy;
     float stem=1.-smoothstep(.029,.084,abs(f.x-.143*(f.y+.56)*(f.y-.12)));
     stem*=smoothstep(-.9,-.64,f.y)*(1.-smoothstep(.035,.13,f.y));
     float tip=1.-smoothstep(.057,.142,length((f+vec2(0.,.64))*vec2(1.,.46)));
     vec2 q=f-vec2(0.,.074);
     float theta=atan(q.x,q.y);
     float r=length(q*vec2(.93,1.14));
     float fibre=.41+.55*pow(.5+.5*cos(24.*theta),3.);
     float fan=(1.-smoothstep(.48,.85,r))*(1.-smoothstep(1.35,1.87,abs(theta)));
     float tuft=(1.-smoothstep(.1,.63,r))*.36;
     a*=sat(stem+tip+fan*fibre+tuft);
     col=mix(col*1.22,vec3(.65,.31,.058),tip);
    }else{
     col*=1.+.25*smoothstep(.21,.55,abs(uvk.x))+.11*sin(uvk.x*32.);
    }
    gl_FragColor=vec4(col,a);
    `+outColor+`
   }
  `
 }))
 m.name='随风 · 花瓣与蒲公英';m.renderOrder=5;m.frustumCulled=false;scene.add(m)
}

function motes(env){
 const {T,scene,frame,mobile}=env,seed=random(58909),v=[],tag=[]
 for(let i=0;i<(mobile?542:1112);i++){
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
    // In clear daylight the air stays still and readable. Only a
    // few pollen heads catch sun; the dedicated dream has its own motes.
    glow=strength*pulseLight*(.10+phase.y*.48+bright*.66+moonFlux*.46)
      *mix(.53,1.,max(dreamAmount,moonFlux));
    flake=step(.95,phase.y);
    gl_PointSize=clamp(pixel*(.042+phase.z*.074+.098*moonFlux+.048*flake)/max(2.,d),1.65,33.);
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
 waterfalls(env);wisps(env);flock(env);sweep(env);return motes(env)
}

