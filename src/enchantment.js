// Lantern tide: a world-space effect score, triggered by approach rather
// than timed to the page. No billboards on the UI, no hitboxes or magic fog.
import {random,smooth} from './layout.js'
import {outColor} from './common.js'
const tau=6.28318530718
// Four paper-thin brimstones, not a particle emitter. Each lives over one
// flower bed. Both lobes share a hinge, but the hindwing trails the stroke.
function brimstones(env,winds){
 const {T,scene,frame,ground}=env
 const pos=[],span=[],brush=[],flight=[],idx=[]
 const colonies=[
  // x, z, height above the bank, half span, yaw, beat phase, wing tint
  [-1.65,35.11,1.34,.134,.22,.42,.10],
  [1.18,33.35,1.83,.114,-.28,3.33,.74],
  [-5.96,18.79,2.13,.146,-.43,2.37,.26],
  [-14.81,-10.34,1.29,.126,.94,4.16,.53]
 ]
 const wings=[
  [[.04,.20],[.30,.53],[.72,.86],[.93,.92],[1,.83],[.99,.58],[.94,.41],[.85,.25],[.74,.11],[.52,.01],[.22,-.085],[.04,-.08]],
  [[.045,.09],[.36,.11],[.67,.117],[.78,.019],[.76,-.18],[.65,-.354],[.595,-.38],[.52,-.482],[.438,-.475],[.36,-.53],[.25,-.46],[.13,-.31],[.03,-.07]]
 ].map(parts=>new T.CatmullRomCurve3(parts.map(([x,y])=>new T.Vector3(x,y,0))).getPoints(36))
 for(const [x,z,h,size,yaw,phase,pigment] of colonies){
  const y=ground(x,z)+h
  function corner(dx,dy,dz,u,v,lobe){
   pos.push(x,y,z);span.push(dx,dy,dz);brush.push(u,v,lobe)
   flight.push(size,yaw,phase,pigment)
  }
  for(const sign of [-1,1]){
   for(const [lobe,outline] of wings.entries()){
    const base=pos.length/3
    const rows=5
    for(let i=0;i<outline.length;i++){
     const p=outline[i],u=i/(outline.length-1)
     for(let j=0;j<=rows;j++){
      const v=j/rows
      corner(sign*(.024*(1-v)+p.x*v),.041*(1-v)+p.y*v,.048*Math.sin(v*3.14)-.035*lobe,u,v,lobe)
      if(!i||!j)continue
      const b=base+i*(rows+1)+j
      idx.push(b-rows-2,b-1,b,b-rows-2,b,b-rows-1)
     }
    }
   }
   const first=pos.length/3
   for(const [dx,dy] of [[0,-.415],[.042,-.09],[.059,.11],[.043,.238],[.007,.28]]){
    corner(sign*dx,dy,.035,0,0,2)
   }
   idx.push(first,first+1,first+2,first,first+2,first+3,first,first+3,first+4)
   const feeler=pos.length/3
   for(let j=0;j<6;j++){
    const a=j/5
    for(const b of [-.008,.008])corner(sign*(.175*a*a+b),.205+.374*a,.056,0,0,2)
    const k=feeler+j*2
    if(j)idx.push(k-2,k-1,k,k,k-1,k+1)
   }
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,array,count] of [['position',pos,3],['span',span,3],['brush',brush,3],['flight',flight,4]])g.setAttribute(name,new T.Float32BufferAttribute(array,count))
 g.setIndex(idx)
 const m=new T.Mesh(g,new T.ShaderMaterial({
  side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,
  uniforms:{winds,sun:frame.sunFlux,dream:frame.dreamAmount},
  vertexShader:`
   attribute vec3 span,brush;attribute vec4 flight;
   uniform float winds,sun,dream;
   varying vec3 uvw;varying vec4 dye;
   mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
   void main(){
    float t=winds,alpha=flight.z,a=.91*t+alpha;
    float lift=.5+.5*cos(a*1.64);
    float beat=sin(5.*alpha+t*(15.+1.6*alpha)+sin(a*1.61)-.29*brush.z);
    float hinge=.395+(.34+.37*lift)*beat+.10*abs(span.x);
    vec3 wing=vec3(cos(hinge)*span.x,span.y,span.z+sin(hinge)*abs(span.x));
    wing.xy=spin(.61*sin(a)+.18*sin(2.1*a))*wing.xy;
    wing.yz=spin(-.588+.392*cos(a))*wing.yz;
    wing.zx=spin(flight.y+.74*sin(1.3*a))*wing.zx;
    vec3 p=position+wing*flight.x;
    p+=vec3(.54*sin(a)+.22*cos(1.93*a),.226*sin(1.81*a)+.035*beat,.42*cos(.83*a));
    float d=distance(cameraPosition,p);
    float fade=smoothstep(.4,1.08,d)*(1.-smoothstep(8.,14.,d));
    uvw=brush;
    dye=vec4(flight.w,(.84+.29*beat)*(.28+.87*sun+.46*dream),fade,dream);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec3 uvw;varying vec4 dye;
   void main(){
    float u=uvw.x,v=uvw.y;
    float grain=smoothstep(.65,.98,cos(61.*u+v*1.4));
    float border=smoothstep(.79,.97,v+.035*grain);
    float bead=smoothstep(.68,.996,cos(49.*u))*smoothstep(.79,.89,v)*(1.-smoothstep(.88,.954,v));
    vec3 paint=mix(vec3(1.23,.46,.047),vec3(1.45,1.16,.42),v*.54+dye.r*.46);
    paint=mix(paint,vec3(1.65,1.37,.78),.45*smoothstep(.42,.93,v));
    paint=mix(paint,vec3(.27,.095,.031),.14*grain+.74*border);
    paint+=bead*vec3(1.7,1.25,.68);
    float eye=length((uvw.xy-vec2(.51,.65))*vec2(1.82,1.));
    paint=mix(paint,vec3(.22,.053,.013),1.-smoothstep(.051,.083,eye));
    if(uvw.z>1.5)paint=vec3(.105,.036,.013);
    gl_FragColor=vec4(paint*dye.g,dye.b);
    `+outColor+`
   }`
 }))
 m.name='蝶影 · 金翅粉蝶';m.renderOrder=6;m.frustumCulled=false;scene.add(m)
}

export function init(env){
 const {T,scene,frame,ground,mobile,reduced}=env
 const phase=frame.dreamAmount
 const winds={value:0},gates=[{value:0},{value:0},{value:0}]
 brimstones(env,winds)
 frame.creekSpell=gates[1]
 // These additive passes run after display conversion. Use a honey key
 // with a single cool counter-colour in the creek, not three white lasers.
 const A=new T.Color(0xffab5a),B=new T.Color(0x83dfef),C=new T.Color(0xffdb87)
 const seed=random(1973037)
 const anchors=[[-4.8,ground(-4.8,16),16],[-9,.08,.2],[-21,ground(-21,-44),-44]]
 const title=['藤门醒了','溪水亮起来了','星轨在花房里转动']
 const group=new T.Group();group.name='萤潮 · 花海幻境';scene.add(group)
 const common={winds,dream:phase}
 const blend={transparent:true,depthWrite:false,forceSinglePass:true,blending:T.AdditiveBlending,toneMapped:false}
 const texGL=`
 uniform float winds,dream,energy;varying vec2 way;
 float sat(float x){return clamp(x,0.,1.);}
 `
 function ribbon(kind,track,width,color,opacity=1){
  const pos=[],uv=[],ids=[],rows=mobile?96:156,L=4
  const a=anchors[kind]
  for(let i=0;i<=rows;i++)for(let j=0;j<=L;j++){
   const t=i/rows,f=j/L*2-1,[x,y,z]=track(t,f*width)
   pos.push(x+a[0],y+a[1],z+a[2]);uv.push(t,j/L)
   if(i&&j){const k=i*(L+1)+j;ids.push(k-L-2,k-L-1,k,k-L-2,k,k-1)}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids)
  const mat=new T.ShaderMaterial({...blend,side:T.DoubleSide,uniforms:{...common,energy:gates[kind],color:{value:color},kind:{value:kind},opacity:{value:opacity}},
   vertexShader:`
    uniform float winds,kind,energy; varying vec2 way;
    void main(){way=uv;vec3 p=position;
    if(kind<1.5){p.y+=.115*sin(uv.x*19.+winds*1.18)*sin(3.14159*uv.x);
      p.z+=.12*cos(uv.x*13.-winds*.84)*sin(3.14159*uv.x);}
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}
   `,
   fragmentShader:texGL+`
    uniform vec3 color;uniform float kind,opacity;
    void main(){
     float u=way.x,v=abs(way.y*2.-1.);
     float seed=kind*1.4;
     float pulse=pow(.5+.5*cos((kind>1.5?12.56637:15.48)*u-1.51*winds+seed),5.);
     float under=exp(-6.*v*v),core=exp(-81.*v*v);
     float fade=smoothstep(.0,.36,sin(3.14159265*u));
     float alpha=(.085+.81*energy)*opacity*(.39+.61*pulse);
     alpha*=(.27*under+.69*core)*fade*dream;
     vec3 pigment=mix(color,vec3(1.,.941,.72),core*(.12+.28*pulse));
     gl_FragColor=vec4(pigment,alpha);
    }`
  })
  const o=new T.Mesh(g,mat);o.renderOrder=9+kind;group.add(o);return o
 }
 for(let j=0;j<3;j++){
  // Tilt into the same plane as the wooden arch and bend the width
  // along the normal. A gap in the weave leaves the doorway clear.
  if(j<2)ribbon(0,(t,p)=>{
   const a=.06+Math.PI*.96*t,w=13.6*t+j*3.1
   const bulge=.23*Math.cos(w),x=(2.57+bulge+p)*Math.cos(a)
   const y=.16+(4.04+.27*Math.sin(w)+p)*Math.sin(a)
   const z=.19+.64*Math.sin(w)+p*.19
   return [.946*x-.324*z,y,.324*x+.946*z]
  },j?.106:.187,j?A:C,j?.64:1)
  ribbon(1,(t,p)=>{
   const x=(t-.34)*27,z=env.river(anchors[1][0]+x)-anchors[1][2],f=t*10+j*2.1
   return [x,.10+.26*Math.pow(.5+.5*Math.sin(f),2)+p*.26,z+1.84*Math.sin(f)*(.66+.33*Math.sin(t*7.4))+p]
  },.29,j===1?C:B,j===1?.53:.75)
 }
 // The real brass globe already has four physical orbit rings. Rather
 // than drawing a second globe over its face, sweep one comet around it.
 ribbon(2,(t,p)=>{
  const a=t*tau*1.31,r=2.23-1.27*t
  return [Math.cos(a)*r,1.45+2.55*t+.33*Math.sin(a)+p,Math.sin(a)*r]
 },.108,C,.98)
 // A nearer strand leaks out past the arch onto the face of the stream.
 ribbon(1,(t,p)=>{
  const x=7.1+t*13.4,world=anchors[1][0]+x;
  const z=env.river(world)+env.breadth(world)*.51+.74*Math.sin(t*8.1)+p
  return [x,.095+p*.17,z-anchors[1][2]]
 },.27,B,.83)
 // A small lead of light at the arrival arch, rather than an overlay.
 ribbon(0,(t,p)=>{
  const x=3.1+4.4*t,z=22.6-8.2*t,world=anchors[0][0]+x
  return [x,ground(world,z+anchors[0][2])-anchors[0][1]+.72+.20*Math.sin(t*11.8)+p,z]
 },.16,C,.85)
 // Keep a sparse double-star asterism. One point batch replaces a
 // lattice of lines plus 13 spheres which read as a wireframe in silhouette.
 const pixel={value:1},dims=new T.Vector2()
 const stars=new T.BufferGeometry()
 stars.setAttribute('position',new T.Float32BufferAttribute([
  -1.65,.21,.06, -1.08,.87,-.22, -.21,1.19,-.57, .38,1.12,-.58,
  1.17,.49,-.41, 1.49,-.22,-.43, .63,-.84,-.82, .01,-1.,-.43,
  -.87,-.89,-.31, -1.33,-.41,.11
 ],3))
 const starAtlas=new T.Points(stars,new T.ShaderMaterial({...blend,
  uniforms:{...common,energy:gates[2],pixel},
  vertexShader:`
   uniform float winds,pixel,energy,dream;
   varying float intensity;
   void main(){
    float x=position.x*8.41;
    vec4 v=modelViewMatrix*vec4(position,1.);
    float pulse=pow(.5+.5*cos(x+winds*1.94),4.);
    intensity=energy*dream*(.48+.72*pulse)*smoothstep(.36,1.,-v.z);
    gl_PointSize=clamp(pixel*(.25+.29*pulse)/max(1.,-v.z),1.,63.);
    gl_Position=projectionMatrix*v;
   }`,
  fragmentShader:`
   varying float intensity;
   void main(){
    vec2 p=abs(gl_PointCoord*2.-1.);
    float r=length(p),h=exp(-r*r*19.);
    float ray=exp(-p.x*32.-p.y*2.65)+exp(-p.y*33.-p.x*3.29);
    gl_FragColor=vec4(1.,.85,.48,(h+.97*ray)*intensity*(1.-smoothstep(.72,.97,r)));
   }`
 }))
 starAtlas.position.set(anchors[2][0],anchors[2][1]+3.036,anchors[2][2])
 starAtlas.name='星环 · 花房';starAtlas.renderOrder=14;group.add(starAtlas)
 // Retain only recent footsteps. Four pooled geometries avoid allocations
 // during a walk; each imprint curves along the existing path geometry.
 const impressions=[]
 let stride=.7,lastX=null,lastZ=null,slot=0
 for(let i=0;i<4;i++){
  const geom=new T.PlaneGeometry(1.56,1.56,12,12);geom.rotateX(-Math.PI/2)
  const born={value:-30}
  const mat=new T.ShaderMaterial({...blend,side:T.DoubleSide,uniforms:{...common,born},
   vertexShader:`varying vec2 way;void main(){way=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 way;uniform float winds,born;
   void main(){vec2 p=way*2.-1.;float d=length(p),a=atan(p.y,p.x),t=clamp((winds-born)/1.2,0.,1.);
    float k=abs(d-.095-t*.81);float fade=(1.-t)*(1.-smoothstep(.80,.99,d));
    float ray=(.26+.74*pow(.5+.5*cos(a*9.+t*3.),5.));float light=(1.-smoothstep(.016,.061,k))*.64+exp(-13.*k)*.14;
    gl_FragColor=vec4(1.,.69,.24,light*fade*ray);}`})
  const o=new T.Mesh(geom,mat);o.renderOrder=12;o.visible=false;group.add(o)
  impressions.push({o,geom,born})
 }
 function trackStep(t,player){
  const x=player.x,z=player.z
  if(lastX!==null){
   const step=Math.hypot(x-lastX,z-lastZ)
   if(step<1)stride+=step;else stride=.1
  }
  lastX=x;lastZ=z
  for(const item of impressions)if(item.o.visible&&t-item.born.value>1.2)item.o.visible=false
  if(stride<1.17||!group.visible||reduced)return
  stride=0
  const item=impressions[slot++%impressions.length],pos=item.geom.attributes.position
  for(let i=0;i<pos.count;i++){
   const a=pos.getX(i)+x,b=pos.getZ(i)+z
   pos.setY(i,ground(a,b)-player.y+.062)
  }
  pos.needsUpdate=true;item.geom.computeBoundingSphere()
  item.o.position.set(x,player.y,z);item.born.value=t;item.o.visible=true
 }
 // Thin, discrete wave rings conform to terrain at the gate and perfectly
 // follow the flat water at the bridge. Depth-tested against the paving.
 for(const k of [0,2]){
  const a=anchors[k]
  const g=new T.PlaneGeometry(6.7,6.7,30,30);g.rotateX(-Math.PI/2)
  const pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i)+a[0],z=pos.getZ(i)+a[2]
   pos.setXYZ(i,x,ground(x,z)+(k===2?.119:.047),z)
  }
  pos.needsUpdate=true;g.computeBoundingSphere()
  const o=new T.Mesh(g,new T.ShaderMaterial({...blend,side:T.DoubleSide,uniforms:{...common,energy:gates[k],k:{value:k}},
   vertexShader:`varying vec2 way;void main(){way=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:texGL+`
   uniform float k;
   void main(){vec2 p=(way-.5)*2.;float r=length(p),a=atan(p.y,p.x);
    float n=fract(winds*.27+k*.72);
    float burst=exp(-130.*((r-n)*(r-n)))*smoothstep(0.,.11,n)*(1.-n);
    float thin=exp(-410.*((r-.69)*(r-.69)))*(.26+.74*pow(.5+.5*cos(a*15.+.42*winds),4.));
    float rims=exp(-345.*((r-.57)*(r-.57)))*pow(.5+.5*cos(a*8.-.41*winds),6.);
    float emit=(.26*burst+.51*thin+.21*rims)*energy*(1.-smoothstep(.87,1.,r));
    gl_FragColor=vec4(mix(vec3(1.,.72,.29),vec3(1.,.56,.22),k*.47),emit);
   }`}))
  o.renderOrder=8;group.add(o)
 }
 // One point draw per landmark. Particles are metre-scale and orbit in 3D
 // at several depths, so walking past them is not a screen-space overlay.
 const doorstep=[.03,ground(0,36.25),36.25],begin={value:.66}
 for(let k=0;k<4;k++){
  const g=new T.BufferGeometry(), N=k===3?(mobile?25:43):(mobile?114:194),rad=[],params=[],col=[]
  const center=k===3?doorstep:anchors[k]
  for(let i=0;i<N;i++){
   const s=seed(),v=seed(),z=seed(),w=seed()
   rad.push(center[0],center[1],center[2])
   params.push(s,v,z,w)
   const color=A.clone().lerp(k===1?B:C,k===1?.89+.11*v:.19+.81*v)
   col.push(color.r,color.g,color.b)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(rad,3))
  g.setAttribute('param',new T.Float32BufferAttribute(params,4))
  g.setAttribute('palette',new T.Float32BufferAttribute(col,3))
  const o=new T.Points(g,new T.ShaderMaterial({...blend,uniforms:{...common,energy:k===3?begin:gates[k],pixel,kind:{value:k}},
   vertexShader:`
    attribute vec4 param;attribute vec3 palette;
    uniform float winds,energy,pixel,kind,dream;
    varying vec3 tint;varying float power,size;
    void main(){
     float a=param.x*6.283185+(kind>.5?.40:.59)*winds*(.25+param.y);
     float r=(.6+param.y*3.89)+.22*energy*sin(param.y*14.+winds);
     vec3 p=position;
     if(kind<.5){
      float u=fract(param.z+.026*winds);
      float side=param.y<.5?-1.:1.;
      float x=side*(2.7-.45*u+.72*cos(a*1.2)+.6*param.w);
      p+=vec3(x,.37+4.21*u+.15*sin(a),.33*x+sin(a)*r*.44);
     }else if(kind<1.5){
      p+=vec3((param.x-.37)*25.+sin(a)*.84,.18+1.47*param.z*param.z+.20*sin(a),sin(a*1.35)*(1.+param.y*2.7));
     }else if(kind>2.5){
      r=1.28+1.91*param.y;
      float edge=param.x<.5?-1.:1.;
      p+=vec3(edge*(.46+r*.59)+.53*sin(a),.64+2.16*param.z+.31*cos(a*.8),r*sin(a)*.92);
     }else{
      r=.62+2.48*param.y;
      p+=vec3(cos(a)*r,.60+3.91*fract(param.z+winds*.034*(.76+param.x)),sin(a)*r);
     }
     vec4 view=modelViewMatrix*vec4(p,1.);
     size=param.w;
     float flick=.26+.74*pow(.5+.5*cos(a*2.+winds*1.42+16.*param.z),3.);
     // Stagger the wrap; a mote fades behind the flower bed before it
     // reappears. Neither the approach nor the clock transition pops.
     float rise=kind<.5?fract(param.z+.026*winds):fract(param.z+winds*.034*(.76+param.x));
     if(kind<.5||(kind>1.5&&kind<2.5))flick*=smoothstep(.0,.113,min(rise,1.-rise));
     power=flick*(.31+.87*energy)*dream*smoothstep(.36,1.7,-view.z)*(1.-smoothstep(48.,86.,-view.z));
     tint=palette;
     gl_Position=projectionMatrix*view;
     gl_PointSize=clamp(pixel*(.081+.27*pow(param.w,2.3))/max(1.2,-view.z),1.15,45.);
    }`,
   fragmentShader:`
    varying vec3 tint;varying float power,size;
    void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);
     float halo=.4*exp(-r*r*6.7);
     float head=1.0*exp(-r*r*35.);
     float star=exp(-abs(p.x)*39.-abs(p.y)*5.)+exp(-abs(p.y)*39.-abs(p.x)*5.);
     float bloom=(halo+head+.27*star*pow(size,4.))*(1.-smoothstep(.76,.99,r));
     gl_FragColor=vec4(mix(tint,vec3(1.,.92,.59),head*.46),bloom*power);
    }`}))
  o.frustumCulled=false;o.renderOrder=14;group.add(o)
 }
 // A few warm or cool light pools illuminate actual masonry and leaves.
 // Spatial gains follow the visitor. No extra shadow maps.
 const lamps=[[0xffc275,.25,2.95,.82,5.6],[0x8bdfff,2.7,1.1,.43,6.4],[0xffb669,0,2.39,.06,6.4]].map((v,k)=>{
  const o=new T.PointLight(v[0],0,v[4],2);const a=anchors[k]
  o.position.set(a[0]+v[1],a[1]+v[2],a[2]+v[3]);scene.add(o);return o
 })
 const seen=new Set()
 return ({t,dt,player})=>{
  winds.value=reduced?.88:t
  rendererSize()
  group.visible=phase.value>.012
  for(let k=0;k<3;k++){
   const a=anchors[k],d=Math.hypot(player.x-a[0],player.z-a[2])
   const reach=[11.5,17,14.5][k],near=(1-smooth(k===1?7.4:3.8,reach,d))*phase.value
   const target=near+(phase.value*.14)
   const available=.06+target
   // Ease changes in over ~1 second; URL entry starts already in place.
   const u=gates[k];u.value=t<.18?available:u.value+(available-u.value)*(1-Math.exp(-3.7*dt))
   lamps[k].intensity=phase.value*u.value*(k===1?14:k===2?15:9.5)
   if(d<5.6&&phase.value>.48&&!seen.has(k)&&t>1.3&&!document.body.classList.contains('clean')){
    seen.add(k);env.toast(title[k],1700)
   }
  }
  starAtlas.rotation.y=reduced?.3:t*.21
  starAtlas.rotation.z=.06+(reduced?0:.12*Math.sin(t*.44))
  begin.value=(1-smooth(4.,13.,Math.hypot(player.x-doorstep[0],player.z-doorstep[2])))*.78+.04
  trackStep(t,player)
  if(phase.value>.012)document.body.dataset.enchantment=gates.map(x=>x.value.toFixed(2)).join(',')
 }
 function rendererSize(){env.renderer.getDrawingBufferSize(dims);pixel.value=dims.y}
}
