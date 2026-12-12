// Lantern tide: a world-space effect score, triggered by approach rather
// than timed to the page. No billboards on the UI, no hitboxes or magic fog.
import {clamp,random,smooth} from './layout.js'
const tau=6.28318530718
export function init(env){
 const {T,scene,frame,ground,mobile,reduced}=env
 const phase=frame.dreamAmount
 const winds={value:0},gates=[{value:0},{value:0},{value:0}]
 frame.creekSpell=gates[1]
 const A=new T.Color(0x6affce),B=new T.Color(0x9baaff),C=new T.Color(0xffcd69)
 const seed=random(1973037)
 const anchors=[[-4.8,ground(-4.8,16),16],[-9,.08,.2],[-21,ground(-21,-44),-44]]
 const title=['藤门醒了','溪水亮起来了','星轨在花房里转动']
 const group=new T.Group();group.name='萤潮 · 花海幻境';scene.add(group)
 const common={winds,dream:phase}
 const blend={transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}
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
     float pulse=pow(.5+.5*sin(38.*u-1.9*winds),2.);
     float line=.44*exp(-16.*v*v)+.63*exp(-92.*v*v);
     float oncoming=kind<1.5?sin(3.14159265*u):.76+.24*sin(u*6.283-.56*winds);
     float fade=smoothstep(0.,.21,oncoming);
     float alpha=(.12+.72*energy)*opacity*(.44+.56*pulse);
     alpha*=line*fade*(1.-smoothstep(.64,1.,v));
     gl_FragColor=vec4(.50+.53*color,alpha);
    }`
  })
  const o=new T.Mesh(g,mat);o.renderOrder=9+kind;group.add(o);return o
 }
 for(let j=0;j<3;j++){
  const color=[C,A,B][j]
  ribbon(0,(t,p)=>{
   const a=-.10+Math.PI*1.14*t,w=t*22.6+j*2.1
   return [2.79*Math.cos(a)+(.20+Math.abs(p))*Math.cos(w),.17+3.96*Math.sin(a)+.22*Math.sin(w)+p,.20+.68*Math.cos(w)+p*.24]
  },.13,color,.81)
  ribbon(1,(t,p)=>{
   const x=(t-.34)*27,z=env.river(anchors[1][0]+x)-anchors[1][2],f=t*10+j*2.1
   return [x,.10+.26*Math.pow(.5+.5*Math.sin(f),2)+p*.26,z+1.84*Math.sin(f)*(.66+.33*Math.sin(t*7.4))+p]
  },.25,color,.77)
  ribbon(2,(t,p)=>{
   const a=t*tau,k=j*2.09,r=1.32+j*.44
   const q=r*Math.sin(a)*Math.cos(.86), y=2.34+r*Math.sin(a)*Math.sin(.86)
   return [r*Math.cos(a)*Math.cos(k)+q*Math.sin(k),y+p, q*Math.cos(k)-r*Math.cos(a)*Math.sin(k)]
  },.082,color,1)
 }
 // A nearer strand leaks out past the arch onto the face of the stream.
 ribbon(1,(t,p)=>{
  const x=7.1+t*13.4,world=anchors[1][0]+x;
  const z=env.river(world)+env.breadth(world)*.51+.74*Math.sin(t*8.1)+p
  return [x,.095+p*.17,z-anchors[1][2]]
 },.27,A,.86)
 // A small lead of light at the arrival arch, rather than an overlay.
 ribbon(0,(t,p)=>{
  const x=3.1+4.4*t,z=22.6-8.2*t,world=anchors[0][0]+x
  return [x,ground(world,z+anchors[0][2])-anchors[0][1]+.72+.20*Math.sin(t*11.8)+p,z]
 },.16,C,.85)
 // Star atlas: a curved set of connected double-stars suspended above the
 // rotating brass armillary. Each white point has an animated small halo.
 const starAtlas=new T.Group(),st=anchors[2]
 starAtlas.position.set(st[0],st[1]+2.54,st[2]);group.add(starAtlas)
 const stars=[
  [-1.58,.18,.06],[-1.01,.87,-.22],[-.34,.67,-.62],[.38,1.12,-.58],
  [1.17,.49,-.41],[1.52,-.22,-.43],[.63,-.34,-.82],[.01,-.80,-.43],
  [-.67,-.71,-.31],[-1.13,-.41,.11],[.53,.08,.67],[1.16,.43,.53],[-.14,.29,.87]
 ].map(a=>new T.Vector3(...a))
 const constellationMat=new T.LineBasicMaterial({color:0xa8daff,transparent:true,opacity:.1,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
 const network=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,0],[5,11],[11,10],[10,12],[12,8],[2,6]]
 const nodeLines=new T.LineSegments(new T.BufferGeometry().setFromPoints(network.flatMap(x=>x.map(i=>stars[i]))),constellationMat)
 nodeLines.renderOrder=14;starAtlas.add(nodeLines)
 const nodeGeo=new T.SphereGeometry(.036,9,7)
 const nodeMat=new T.MeshBasicMaterial({color:0xcdf8ff,transparent:true,depthWrite:false,opacity:1,blending:T.AdditiveBlending,toneMapped:false})
 for(const [i,v] of stars.entries()){
  const node=new T.Mesh(nodeGeo,nodeMat);node.position.copy(v);node.scale.setScalar(i%3===1?1.75:1.);node.renderOrder=15;starAtlas.add(node)
 }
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
    gl_FragColor=vec4(.20,.91,1.,light*fade*ray);}`})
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
    gl_FragColor=vec4(mix(vec3(.29,1.,.89),vec3(.94,.68,1.),k*.47),emit);
   }`}))
  o.renderOrder=8;group.add(o)
 }
 // One point draw per landmark. Particles are metre-scale and orbit in 3D
 // at several depths, so walking past them is not a screen-space overlay.
 const pixel={value:1},dims=new T.Vector2()
 const doorstep=[.03,ground(0,36.25),36.25],begin={value:.66}
 for(let k=0;k<4;k++){
  const g=new T.BufferGeometry(), N=k===3?(mobile?34:62):(mobile?165:310),rad=[],params=[],col=[]
  const center=k===3?doorstep:anchors[k]
  for(let i=0;i<N;i++){
   const s=seed(),v=seed(),z=seed(),w=seed()
   rad.push(center[0],center[1],center[2])
   params.push(s,v,z,w)
   const color=A.clone().lerp(k===0||k===3?C:B,.29+.71*v)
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
      p+=vec3(cos(a)*r,.45+3.72*fract(param.z+.023*winds)+.21*sin(a),sin(a)*r*.64);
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
     float flick=.25+.75*pow(.5+.5*cos(a*3.+winds*2.12+16.*param.z),3.);
     power=flick*(.22+.73*energy)*(.60+.40*dream)*smoothstep(.36,1.7,-view.z)*(1.-smoothstep(48.,86.,-view.z));
     tint=palette;
     gl_Position=projectionMatrix*view;
     gl_PointSize=clamp(pixel*(.055+.165*pow(param.w,2.3))/max(1.2,-view.z),1.15,45.);
    }`,
   fragmentShader:`
    varying vec3 tint;varying float power,size;
    void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);
     float halo=.4*exp(-r*r*6.7);
     float head=1.0*exp(-r*r*35.);
     float star=exp(-abs(p.x)*39.-abs(p.y)*5.)+exp(-abs(p.y)*39.-abs(p.x)*5.);
     float bloom=(halo+head+.27*star*pow(size,4.))*(1.-smoothstep(.76,.99,r));
     gl_FragColor=vec4(.34+.75*tint,bloom*power);
    }`}))
  o.frustumCulled=false;o.renderOrder=14;group.add(o)
 }
 // A few warm or cool light pools illuminate actual masonry and leaves.
 // Spatial gains follow the visitor. No extra shadow maps.
 const lamps=[[0x99ffdc,.3,2.8,.65,5.8],[0x64dfff,2.7,1.1,.43,6.9],[0xffb474,0,2.05,.06,6.4]].map((v,k)=>{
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
   lamps[k].intensity=phase.value*u.value*(k===1?18:k===2?24:14)
   if(d<5.6&&phase.value>.48&&!seen.has(k)&&t>1.3&&!document.body.classList.contains('clean')){
    seen.add(k);env.toast(title[k],1700)
   }
  }
  starAtlas.rotation.y=reduced?.3:t*.21
  starAtlas.rotation.z=.06+(reduced?0:.12*Math.sin(t*.44))
  constellationMat.opacity=.73*gates[2].value
  nodeMat.opacity=Math.min(1,.94*gates[2].value)
  begin.value=(1-smooth(4.,13.,Math.hypot(player.x-doorstep[0],player.z-doorstep[2])))*.78+.04
  trackStep(t,player)
  if(phase.value>.012)document.body.dataset.enchantment=gates.map(x=>x.value.toFixed(2)).join(',')
 }
 function rendererSize(){env.renderer.getDrawingBufferSize(dims);pixel.value=dims.y}
}
