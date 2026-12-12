// The meadow's air is in world coordinates. A passing visitor disturbs it,
// but none of these layers follows the screen, even in the overhead view.
import {river, breadth, waterLevel, waterDistance} from './layout.js'

const TAU = 2 * Math.PI
const {sin, cos, sqrt, max, min, exp, abs, hypot} = Math
const finish = `
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
`
const weather = `
 uniform float breeze, night, sunset, morning;
 uniform vec3 haze, sunlight;
 float transmittance(float d){
   return smoothstep(.36,1.24,d)*(1.-smoothstep(14.,32.,d));
 }
`
export function init(env) {
 const {T, scene, mobile, reduced, ground, renderer, near, watch} = env
 let state = 267391
 const rnd = () => ((state = Math.imul(1664525, state) + 1013904223 >>> 0) / 4294967296)
 const range = (a,b) => a + rnd()*(b-a)
 const shared = {
  breeze:{value:0}, elapsed:{value:0}, night:{value:0}, sunset:{value:0},
  morning:{value:0}, sunlight:{value:new T.Vector3(-.4,.3,-.86).normalize()},
  haze:{value:scene.fog.color}, focal:{value:530}, passing:{value:new T.Vector3()},
  releases:{value:new T.Vector3(50,50,50)}, calm:{value:reduced ? .65 : 1}
 }
 const air = new T.Group()
 air.name = '风与水汽'
 scene.add(air)
 // The two billboard systems use static instance buffers. Only the clock,
 // weather and a trio of elapsed times change in response to a gust.
 function sheet(name, fields, vertexShader, fragmentShader, order, extra={}) {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3))
  g.setIndex([0,1,2, 0,2,3])
  for (const [key,[data,n]] of Object.entries(fields)) {
   g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(data),n))
   g.instanceCount = data.length/n
  }
  const material = new T.ShaderMaterial({
   uniforms:{...shared,...extra}, transparent:true, depthWrite:false,
   vertexShader: weather+vertexShader, fragmentShader:weather+fragmentShader
  })
  const m = new T.Mesh(g,material)
  m.name=name; m.renderOrder=order; m.frustumCulled=false
  air.add(m)
  return m
 }

 // Bends retain some of the morning inversion. Stretching two scales of
 // drifting noise across each bank leaves open dark gaps in the vapour;
 // the walkable deck and the open parts of its reflection stay clear.
 const pixels = new Uint8Array(128*128)
 for (let i=0;i<pixels.length;i++) pixels[i] = rnd()*255
 const noise = new T.DataTexture(pixels,128,128,T.RedFormat)
 noise.wrapS=noise.wrapT=T.RepeatWrapping
 noise.minFilter=noise.magFilter=T.LinearFilter; noise.needsUpdate=true
 const shoals=[], widths=[]
 for (const z0 of [-39,-29,-20,-16,-13,-10,-6,1.3,9.5,13,17.4,20.2,27.4,31.2,34,38,43,49]) {
  for (let k=0;k<(mobile?2:3);k++) {
   const z=z0+range(-.9,.9), s=k===0?-.71:k===1?.66:-.04
   const w=breadth(z)
   shoals.push(river(z)+s*w,waterLevel+range(.04,.13),z)
   widths.push(range(1.41,2.07)+w*.24,range(.66,1.12),range(0,TAU),range(.63,1))
  }
 }
 sheet('溪弯 · 浮岚', {origin:[shoals,3], veil:[widths,4]}, `
  attribute vec3 origin;
  attribute vec4 veil;
  varying vec2 uvAir;
  varying vec4 amount;
  void main(){
   vec3 p=origin;
   p.z+=.47*sin(.18*breeze+veil.z);
   p.x+=.29*cos(.25*breeze+veil.z*2.);
   vec4 v=viewMatrix*vec4(p,1.);
   float dist=length(v.xyz);
   float w=(1.-smoothstep(19.,48.,dist))*smoothstep(1.4,3.9,dist);
   w*=1.-smoothstep(.44,.91,abs(viewMatrix[1].z));
   vec3 side=vec3(viewMatrix[0].x,0.,viewMatrix[2].x);
   p+=side*position.x*veil.x;
   p.y+=(position.y*.54+.42)*veil.y*(.93+.12*cos(.31*breeze+veil.z));
   uvAir=position.xy;
   amount=vec4(veil.z,w*veil.w,p.y,dist);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
 `,`
  uniform sampler2D noiseAir;
  varying vec2 uvAir;
  varying vec4 amount;
  void main(){
   vec2 q=uvAir;
   vec2 st=(vec2(3.7*q.x,1.6*q.y)+amount.x*11.-breeze*vec2(.195,.071))*(1./128.);
   float n=texture2D(noiseAir,st).r;
   float n2=texture2D(noiseAir,st*2.94+vec2(.21,-.12)+vec2(.0014*breeze,0.)).r;
   float offset=.76*n+.31*n2-.59;
   float band=pow(max(.0,1.-q.x*q.x),1.65);
   float edge=smoothstep(.17,.246,amount.z);
   float fog=band*edge*exp(-6.5*pow(abs(q.y+.24+offset+.15*q.x),2.));
   float alpha=(.075+.29*morning+.105*sunset+.15*night)*amount.y;
   alpha*=fog*(.24+.91*n+.43*n2)*(1.-smoothstep(.63,1.,abs(q.y)));
   vec3 cool=mix(vec3(.96,1.,.935),vec3(.25,.54,.71),night);
   vec3 tint=mix(cool,haze,.29)+vec3(.22,.096,.02)*(morning+sunset);
   gl_FragColor=vec4(tint,alpha);
   ${finish}
  }
 `,10,{noiseAir:{value:noise}})

 // Clusters form in the lee of the two entrance trees, then follow the
 // open drifts along the paths. A separate population lives in the reeds.
 // Each reed colony gets the same pulse phase, like a firefly call and reply.
 const p=[], a=[], windLanes=[
  // x, z, radius X/Z, height, local density
  [-5.6,16.9,3.8,3.2,3.8,40], [5.82,13.7,4.2,4.9,3.9,36],
  [-.15,13.9,1.93,4,1.86,18], [-4,6.7,4.3,2.7,3.4,39],
  [5.2,-1,4,4.9,1.87,22], [-9.1,20.6,3.9,3.9,2.34,22],
  [-15.3,19.4,4.4,4.8,2.89,33],[-13.9,27.3,4.9,2.7,1.65,21],
  [-33,23.8,4.8,5.2,2.87,38],[-20,-10,7.3,7.2,4.7,69],
  [-24,2,4.7,4.8,1.87,32], [-38.2,-10.13,6.4,6.9,2.98,29],
  [-11,38,6,5,2.24,32], [11,-10,6,5.9,3.8,29],
  [29.6,26.1,6,8,2.8,29],[32,-28,6,5.9,3.5,31],[3,-39,7,8,2.4,33]
 ]
 function fleck(x,y,z,kind,phase) {
  if (x>-.6 && x<2.87 && z>17.1 && z<22.7) return
  p.push(x,y,z)
  a.push(range(0,TAU),phase,range(.32,1),kind)
 }
 const cost=mobile ? .67 : 1
 for (const [x,z,rx,rz,h,n] of windLanes) {
  const phase=range(0,TAU)
  for (let k=0;k<n*cost;k++) {
   const r=sqrt(rnd()), angle=rnd()*TAU
   const u=x+rx*r*cos(angle), v=z+rz*r*sin(angle)
   if (waterDistance(u,v)<.2) continue
   const bug=k%4===0
   fleck(u,ground(u,v)+.39+(bug?1.2:h)*rnd()**1.34,v,bug?1:0,phase)
  }
 }
 for (let j=0;j<67;j++) {
  const z=range(-49,50), x=range(-49,49), phase=rnd()*TAU
  if (env.clear(x,z,.25)) continue
  for (let k=0;k<11*cost;k++) {
   const u=x+range(-2.5,2.5),v=z+range(-2.6,2.6)
   if (waterDistance(u,v)<.59) continue
   fleck(u,ground(u,v)+range(.39,2.1),v,k%5===0?1:0,phase)
  }
 }
 for (let j=-48;j<=49;j+=3.4) {
  for (const side of [-1,1]) {
   const phase=rnd()*TAU
   for (let k=0;k<8*cost;k++) {
    const z=j+range(-1.6,1.6)
    if (min(abs(z-24),abs(z-5),abs(z+24))<1.57) continue
    const x=river(z)+side*(breadth(z)+range(-1.35,.96))
    fleck(x,max(waterLevel,ground(x,z))+range(.23,1.06),z,k%3===0?0:1,phase)
   }
  }
 }
 // A thin cap of sunlit motes across the upper petals on the eastern rise.
 for (let i=0;i<15*cost;i++){
  const x=range(.1,4.44),z=range(10.52,16.27)
  fleck(x,ground(x,z)+range(1.17,3.03),z,i%5?0:1,1.88)
 }
 const flecks=new T.BufferGeometry()
 flecks.setAttribute('position',new T.Float32BufferAttribute(p,3))
 flecks.setAttribute('flutter',new T.Float32BufferAttribute(a,4))
 const mites=new T.Points(flecks,new T.ShaderMaterial({
  uniforms:shared, transparent:true, depthWrite:false, blending:T.AdditiveBlending,
  vertexShader:weather+`
   attribute vec4 flutter;
   uniform float focal;
   uniform vec3 passing;
   varying vec4 lumens;
   void main(){
    vec3 center=position;
    float bug=flutter.w, seed=flutter.x, group=flutter.y;
    float s=flutter.z;
    float t=breeze*(.78+.44*s)+seed;
    float gust=sin(.92*breeze+position.x*.61-position.z*.37);
    vec3 slow=vec3(.75*sin(.45*t)+.27*gust, .23*sin(1.47*t)+.045*gust, .48*cos(.49*t));
    vec3 hover=vec3(.32*cos(1.8*t)+.13*sin(t*2.3),.15*sin(t*2.65),.33*sin(1.35*t));
    center+=mix(slow,hover,bug);
    vec2 ripple=center.xz-passing.xy;
    float wake=passing.z*(1.-smoothstep(.42,2.32,length(ripple)));
    center.xz+=ripple*(.42*wake);
    center.y+=(.6+.38*sin(seed))*wake;
    vec4 mv=viewMatrix*vec4(center,1.);
    float d=length(mv.xyz);
    gl_Position=projectionMatrix*mv;
    float angle=max(0.,dot(sunlight,(center-cameraPosition)/max(.01,d)));
    float sparkle=.096+.94*pow(.5+.5*sin(.92*t+gust),2.34);
    float dust=(.86+.79*angle+.2*sunset+.23*morning)*sparkle*(1.-.88*night);
    float call=.26+.76*pow(.5+.5*sin(breeze*2.07+group+.56*seed),2.);
    float light=call*(1.23*night+.55*sunset+.26*morning);
    float size=mix(.074+.132*s,.161+.20*s,bug);
    float wanted=size*focal/max(1.,-mv.z);
    float px=clamp(wanted,3.9+3.2*bug,38.+14.*bug);
    gl_PointSize=px;
    float power=mix(dust,light,bug)*transmittance(d)*smoothstep(.53,1.92,d);
    power*=min(1.,wanted/px)*(.54+.71*s);
    vec3 gold=mix(vec3(1.,.7,.22),vec3(1.,.91,.63),s);
    vec3 green=mix(vec3(1.,.76,.11),vec3(.65,1.,.22),s*s);
    lumens=vec4(mix(gold,green,bug),power);
   }
  `,
  fragmentShader:`
   varying vec4 lumens;
   void main(){
    vec2 q=gl_PointCoord*2.-1.;
    float r2=dot(q,q);
    float core=exp(-30.*r2);
    float halo=.21*exp(-5.2*r2);
    gl_FragColor=vec4(lumens.rgb+.54*core,lumens.a*(core+halo));
    ${finish}
   }
  `
 }))
 mites.name='树隙花粉与汀岸萤群'; mites.renderOrder=16; air.add(mites)

 // Curled leaves, rather than coloured discs. Each blade is folded down a
 // central vein, with a short stem; it pitches in the eddies under a tree,
 // then slows just above its individually sampled landing point.
 const blade=new T.InstancedBufferGeometry(), shape=[], indices=[], shade=[]
 for (let i=0;i<=6;i++) {
  const s=i/6, width=i===0?.008:.25*sin((s-.12)*3.56)**.72
  for (const j of [-1,0,1]) {
   shape.push(s-.5, .078*(j*j-sin(s*Math.PI))+.12*s*s, j*width)
   shade.push(i===0?.37:j===0?1.22:j===1?.74:.96)
  }
  if (i) for (let k=i*3;k<=i*3+1;k++) indices.push(k-3,k,k+1,k-3,k+1,k-2)
 }
 blade.setIndex(indices)
 blade.setAttribute('position',new T.Float32BufferAttribute(shape,3))
 blade.setAttribute('tone',new T.Float32BufferAttribute(shade,1))
 const start=[], end=[], turn=[]
 for (const [x,z,r,n] of [
  [-7.08,16.72,1.08,21],[8.84,12.86,.88,12],[-20,-12,1.9,28],[-25,-4,1.03,8],
  [-15,16.94,.77,14],[-31,36,.95,10],[-38.1,12.8,.97,9],[-46,-6.72,1.24,10],
  [27,14.89,.79,9],[32,32,.68,8],[4,36,.86,9],[-9,40,.66,9],
  [-6,-36,.7,8],[6.05,-14.96,.62,8],[20,-40,.81,9],[42,-32,1.1,9],
  [-31.21,19.87,1.02,15],[-32.27,28.69,.926,17]
 ]) {
  for (let i=0;i<n*cost;i++) {
   const u=x+range(-1.44,2.42)*r,v=z+range(-2.09,2.02)*r
   const j=u+range(.82,5.4), k=v+range(-2.12,2.45)
   start.push(u,ground(x,z)+r*range(3.68,5.42),v)
   end.push(j,max(waterLevel,ground(j,k))+.035,k)
   turn.push(rnd(),range(.08,.135),range(.124,.238),rnd())
  }
 }
 // Paired with the two willow ripples in water.js. The longer airborne
 // arc finishes on the surface at a known time, even with reduced motion.
 for(const [z,period,impact] of [[20.36,8.3,1.85],[28.93,11.2,4.56]]) {
  const x=river(z)-breadth(z)+.77
  const left=z<24
  start.push(left?-29.86:-30.87, left?4.12:3.87, z+(left?.68:-.36))
  end.push(x,waterLevel+.008,z)
  turn.push(impact,-period,.245,left?.79:.36)
 }
 for(const [key,data,n] of [['root',start,3],['land',end,3],['spin',turn,4]]) {
  blade.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(data),n))
 }
 blade.instanceCount=turn.length/4
 const leaflet=new T.Mesh(blade,new T.ShaderMaterial({
  uniforms:shared, side:T.DoubleSide, forceSinglePass:true, transparent:true, depthWrite:false,
  vertexShader:weather+`
   uniform float elapsed;
   attribute float tone;
   attribute vec3 root,land;
   attribute vec4 spin;
   varying vec4 ink;
   mat2 rotateLeaf(float theta) {
    float c=cos(theta),s=sin(theta);
    return mat2(c,s,-s,c);
   }
   void main(){
    float a=fract(spin.x+breeze*spin.y);
    float visible=smoothstep(.03,.14,a)*(1.-smoothstep(.86,1.,a));
    float drifted=0.;
    if (spin.y<0.) {
     float age=mod(elapsed-spin.x+4.38,-spin.y);
     visible=smoothstep(.0,.61,age)*(1.-smoothstep(5.36,7.46,age));
     a=min(.9,.9*age/4.38);
     drifted=max(0.,age-4.38);
    }
    float fall=smoothstep(0.,.9,a);
    float drift=sin(3.14159*fall);
    float t=6.283185*spin.w+18.84956*a;
    vec3 center=mix(root,land,fall);
    center.xz+=drifted*vec2(.032,.109);
    center+=vec3(.56*sin(t),.21*cos(1.31*t),.57*sin(.72*t))*drift;
    vec3 p=position*spin.z;
    p.xy=rotateLeaf(drift*(1.17*sin(t)+.51))*p.xy;
    p.yz=rotateLeaf((.3+.95*drift)*(1.-fall*fall)*(.53+1.43*cos(1.53*t)))*p.yz;
    p.xz=rotateLeaf(.26*t+spin.z*14.+.45*drifted)*p.xz;
    vec4 v=viewMatrix*vec4(p+center,1.);
    float warm=smoothstep(.33,.9,spin.w);
    vec3 hue=mix(vec3(.31,.57,.038),vec3(.97,.56,.093),warm);
    float face=.83+.44*cos(t*1.53);
    hue*=mix(vec3(1.,1.,1.),vec3(1.15,.71,.39),sunset);
    hue*=mix(vec3(1.),vec3(.16,.23,.35),night);
    float alpha=transmittance(length(v.xyz))*visible;
    ink=vec4(hue*face*tone,alpha);
    gl_Position=projectionMatrix*v;
   }
  `,
  fragmentShader:`
   varying vec4 ink;
   void main(){
    gl_FragColor=ink;
    ${finish}
   }
  `
 }))
 leaflet.name='林间 · 卷叶'; leaflet.frustumCulled=false; leaflet.renderOrder=13; air.add(leaflet)

 // Dandelions grow right on the verge. The seeds visible before a visit
 // are the ones that detach in the gust, not a second burst emitter.
 const beds=[[-2.82,19.48],[-13.4,22.96],[-31.55,22.34]]
 const ages=shared.releases.value
 const herbs=[], colors=[], faces=[], crowns=[], filaments=[], journey=[]
 const shoot=(x,y,z,rings,steps=9)=>{
  let offset=herbs.length/3
  rings.forEach(([u,v,w,r,col],i)=>{
   const tone=new T.Color(col)
   for(let k=0;k<steps;k++) {
    const a=TAU*k/steps
    herbs.push(x+u+cos(a)*r,y+v,z+w+sin(a)*r)
    colors.push(tone.r,tone.g,tone.b)
    if (i!==0) {
     const l=offset+k,j=offset+(k+1)%steps
     faces.push(l-steps,l,j,l-steps,j,j-steps)
    }
   }
   offset+=steps
  })
 }
 // Place pappi along a Fibonacci spiral. A little length variation breaks
 // the edge of the white ball when viewed against grass or a dark tree.
 function plant(x,z,h,r,id) {
  const y=ground(x,z), dx=.084*cos(z*14.2),dz=.077*sin(x*16.)
  shoot(x,y,z,[
   [0,-.08,0,.024,0x385521],[.073,.39*h,.03,.016,0x7b9b39],
   [dx+.044,.78*h,dz,.013,0xb1bc56],[dx,h-.074,dz,.012,0xa4b453],
   [dx,h-.07,dz,.026,0x719038],[dx,h-.036,dz,.044,0x86a540],
   [dx,h-.017,dz,.045,0xb38242],[dx,h+.018,dz,.036,0xe4b658],
   [dx,h+.032,dz,.005,0xffeb9d]
  ],12)
  // The tiny swept green bracts stay on the stalk as the tuft lifts away.
  for(let k=0;k<11;k++) {
   const a=TAU*k/11,base=herbs.length/3
   for (const [v,t,u,l] of [[0,-.024,.041,.47],[.21,-.043,.064,.92],
        [0,-.034,.066,1],[-.21,-.043,.064,.85],[0,-.098+.019*sin(a*7),.078,.69]]) {
    herbs.push(x+dx+u*cos(a+v),y+h+t,z+dz+u*sin(a+v))
    colors.push(.18*l,.33*l,.041*l)
   }
   for (const j of [0,1,2, 0,2,3, 4,2,1, 4,3,2]) faces.push(base+j)
  }
  const count=Math.round((mobile?46:65)*r/.153)
  for (let j=0;j<count;j++) {
   const v=.99-1.87*j/count,a=j*2.3999632,rr=sqrt(1-v*v)
   crowns.push(x+dx,y+h,z+dz)
   filaments.push(rr*cos(a),v,rr*sin(a),r*range(.83,1.07))
   journey.push(id,range(0,TAU),rnd(),rnd())
  }
 }
 for (let i=0;i<beds.length;i++) {
  const [x,z]=beds[i],y=ground(x,z)+1.06
  // Low, serrated rosette. Alternating folded lobes face the footpath.
  for(let k=0;k<13;k++){
   const a=k*2.40,r=.26+.12*(1+sin(k*5.31)),h=.17+.12*(1+cos(k*1.46))
   const base=herbs.length/3
   for(let j=0;j<=10;j++){
    const f=j/10, u=f*r, lift=h*sin(f*1.84), edge=(j%2?.095:.051)*sin(Math.PI*f)
    for(const side of [-1,0,1]) {
     herbs.push(x+u*cos(a)+side*edge*sin(a),y-1.114+lift+.019*abs(side),z+u*sin(a)-side*edge*cos(a))
     const l=(side===0?1.16:side===1?.83:.72)*(.33+.75*f)
     colors.push(.142*l,.372*l,.047*l)
    }
    if(j)for(let n=0;n<2;n++){
     const b=base+3*j+n
     faces.push(b-3,b,b+1,b-3,b+1,b-2)
    }
   }
  }
  plant(x,z,1.07,.169,i)
  plant(x-.285,z+.14,.76,.132,i)
  plant(x+.236,z-.116,.86,.118,i)
  // Local interaction radius, so a stroll straight from a map destination
  // still reaches its resident interaction. A keyboard press or tap works.
  near(()=>hypot(env.player.x-x,env.player.z-z)<2.4&&ages.getComponent(i)>7 ? x : Infinity,
   z,y,'吹一吹蒲公英',()=>{
    ages.setComponent(i,0)
    watch?.(t=>[x+.58*t,y+.63*min(t,1.55),z-.34*t],2.56)
   })
 }
 const stalk=new T.BufferGeometry()
 stalk.setAttribute('position',new T.Float32BufferAttribute(herbs,3))
 stalk.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 stalk.setIndex(faces); stalk.computeVertexNormals()
 const plants=new T.Mesh(stalk,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 plants.receiveShadow=true; plants.name='蒲公英 · 茎与花托'
 air.add(plants)
 // A small number of loose seed parachutes are already aloft in the breeze.
 for (const [x,z,h,n] of [
  [-4.7,18.71,.86,8],[-7,12,1.5,7],[-4,7.6,1.8,7],[-16.3,22.4,.9,8],
  [-16,27.1,.95,6],[-30.9,21.63,1.12,8],[-35.2,27.94,.9,6],
  [-25,-10,2.1,6],[6,-1,1,5],[23,19,1.5,5],[-18,37,1,5]
 ]) {
  for(let j=0;j<n*cost;j++){
   const u=x+range(-1.8,.72), v=z+range(-2.3,1.1)
   crowns.push(u,ground(u,v)+h+range(-.24,1.32),v)
   filaments.push(0,1,0,range(.09,.17))
   journey.push(3,range(0,TAU),rnd(),rnd())
  }
 }
 // A single alpha plate for one seed: downy crown, bent stalk and the
 // teardrop of the achene. Mipmaps keep the hairs soft without sparkling.
 const plate=document.createElement('canvas')
 plate.width=plate.height=128
 const c=plate.getContext('2d')
 c.strokeStyle=c.fillStyle='white'
 c.lineCap='round'
 for (let j=0;j<47;j++) {
  const a=j*2.39996, l=range(37,58),x=64+cos(a)*l,y=27+sin(a)*l*.39
  c.globalAlpha=range(.46,.93);c.lineWidth=range(.97,2.13)
  c.beginPath();c.moveTo(64,51);c.quadraticCurveTo(64+(x-64)*.33,y-3,x,y);c.stroke()
 }
 c.globalAlpha=1; c.lineWidth=3.4
 c.beginPath();c.moveTo(64,51);c.quadraticCurveTo(65,83,59,95);c.stroke()
 c.beginPath();c.ellipse(55,104,4.74,15.8,.36,0,TAU);c.fill()
 const tuft=new T.CanvasTexture(plate)
 sheet('蒲公英 · 冠毛', {
  center:[crowns,3],spoke:[filaments,4],voyage:[journey,4]
 },`
  uniform vec3 releases;
  uniform float calm;
  attribute vec3 center;
  attribute vec4 spoke,voyage;
  varying vec2 seedUV;
  varying vec4 tint;
  void main() {
   float seed=voyage.y, s=voyage.z, w=voyage.w;
   vec3 p=center;
   float alpha=1.,size=spoke.w,tilt=1.,lighter=1.,inFlight=1.;
   float rot=.35*sin(seed+1.33*breeze)+.17;
   if(voyage.x<2.5) {
    float age=(voyage.x<.5?releases.x:(voyage.x<1.5?releases.y:releases.z))-1.04*w;
    float recover=smoothstep(5.19,5.95,age);
    float b=max(0.,age)*(1.-step(5.19,age));
    float lift=1.-exp(-2.64*b);
    vec2 axis=(mat3(viewMatrix)*spoke.xyz).xy;
    vec2 dir=mix(axis,vec2(-sin(rot),cos(rot)),lift);
    rot=atan(-dir.x,dir.y+.0001);
    float opening=1.-smoothstep(3.36,5.12,age)+recover;
    inFlight=lift;
    tilt=mix(.23+.77*length(axis),.81+.22*sin(b*2.1+seed),lift);
    float face=dot(spoke.xyz,normalize(sunlight+vec3(0.,1.31,0.)));
    lighter=mix(.685+.255*face+.19*s,.81+.16*w,lift);
    float r=spoke.w*(.63+.17*lift);
    p+=spoke.xyz*r*opening;
    p+=calm*(vec3(1.32*s+.47,-.1-.17*w,-1.91*w+.56)*b
      +lift*vec3(spoke.x*.92+.25*sin(seed+2.*b),.83+.77*w+.29*sin(seed+2.*b)-.09*b,
                 .75*spoke.z+.18*sin(seed+1.31*b)));
    size*=.87-.115*lift;
    alpha=opening*mix(.61+.07*spoke.y,.91,lift);
   } else {
    float u=fract(w+.095*breeze);
    float k=sin(3.14159*u);
    p+=vec3((2.8+2.2*s)*u, .39*k+.16*sin(seed+9.*u), .46*sin(seed+7.3*u));
    alpha=smoothstep(0.,.24,k)*.84;
   }
   vec4 mv=viewMatrix*vec4(p,1.);
   float d=length(mv.xyz);
   vec2 local=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*(position.xy*vec2(1.,tilt));
   mv.xy+=local*size*.5;
   seedUV=position.xy*.5+.5;
   tint=vec4(alpha*smoothstep(.18,.62,d)*(1.-smoothstep(11.,23.,d)),s,lighter,inFlight);
   gl_Position=projectionMatrix*mv;
  }
 `,`
  uniform sampler2D tuft;
  varying vec2 seedUV;
  varying vec4 tint;
  void main(){
   float fine=texture2D(tuft,seedUV).a;
   vec3 silk=mix(vec3(1.04,1.04,.81),vec3(.96,.99,1.),tint.y)*tint.z;
   silk*=mix(vec3(1.,1.,1.),vec3(.275,.42,.57),night);
   silk*=mix(vec3(1.,1.,1.),vec3(1.11,.93,.59),sunset);
   vec3 color=mix(vec3(.38,.225,.075),silk,smoothstep(.19,.37,seedUV.y));
   gl_FragColor=vec4(color,tint.x*min(1.,fine*(1.14+.32*tint.w)));
   ${finish}
  }
 `,14,{tuft:{value:tuft}})

 const flight=swallows(T,air)
 let first=true, breeze=0, wake=0
 return ({dt,t,night,phase,wind,player,camera,light})=>{
  const u=shared
  breeze+=dt*wind*(reduced ? .22 : 1)
  u.breeze.value=breeze; u.elapsed.value=t; u.night.value=night; u.sunset.value=light.dusk
  u.focal.value=.5*renderer.domElement.height*camera.projectionMatrix.elements[5]
  if (light.source) u.sunlight.value.copy(light.source)
  u.morning.value+=((phase==='dawn'?1:0)-u.morning.value)*(first||reduced?1:1-exp(-1.7*dt))
  wake+=((player.moving&&!reduced?min(1,player.speed*.29):0)-wake)*(1-exp(-3*dt))
  u.passing.value.set(player.x,player.z,wake)
  for (let i=0;i<3;i++) {
   const age=ages.getComponent(i)
   if(age<9) ages.setComponent(i,age+dt)
  }
  flight(breeze,night)
  first=false
 }
}

// A pair of swallows, not a skybox animation. One low-poly sheet contains
// both birds, allowing the same wings to bank in the creek's reflection.
function swallows(T,parent) {
 const path = new T.CatmullRomCurve3([
  [.31,10.34,-3.62],[3.95,8.19,5.4],[7.14,7.96,18.52],[1.2,9.49,25.9],
  [-11.33,7.28,26],[-20,4.19,24.7],[-24.75,3.61,20.21],
  [-29.8,3.73,10.16],[-28.1,6.62,3.99],[-19.37,9.16,2.33],
  [-11,10.2,-2.4],[-5.37,10.92,-6.67]
 ].map(a=>new T.Vector3(...a)),true)
 const shape=[],colors=[]
 const ink=0x1d283c, blue=0x345574
 function tri(a,b,c,col=ink){
  const k=new T.Color(col)
  for(const v of [a,b,c]){
   shape.push(v);colors.push(k.r,k.g,k.b)
  }
 }
 const nose=[0,.026,-.264],tail=[0,.012,.169],back=[0,.083,-.094],chest=[0,-.074,-.05]
 for(const side of [-1,1]){
  const rib=[.069*side,.008,-.098],end=[.042*side,.031,.166]
  tri(nose,back,rib);tri(nose,chest,rib,0xa75633)
  tri(rib,back,end,blue);tri(rib,chest,end,0xf3ddb3)
  tri(back,end,tail);tri(chest,end,tail,0xdcd4b9)
  tri([0,.01,.05],[.063*side,.02,.084],[.128*side,.012,.353])
  // Forward elbow and swept, tapering primary feathers.
  const elbow=[.283*side,.045,-.204],tip=[.603*side,-.026,.098],rear=[.212*side,.056,.034]
  tri(rib,elbow,rear,blue);tri(rib,rear,[.016*side,.02,.094])
  tri(elbow,tip,[.357*side,.028,-.025]);tri(elbow,[.357*side,.028,-.025],rear)
 }
 const geo=new T.BufferGeometry()
 const dynamic=new T.BufferAttribute(new Float32Array(shape.length*6),3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',dynamic)
 geo.setAttribute('color',new T.Float32BufferAttribute(colors.concat(colors),3))
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true})
 const group=new T.Mesh(geo,mat)
 group.frustumCulled=false;group.name='檐下双燕';group.renderOrder=9;parent.add(group)
 const origin=new T.Vector3(),head=new T.Vector3(),up=new T.Vector3(0,1,0)
 const turn=new T.Matrix4(),tmp=new T.Vector3()
 return (time,night)=>{
  group.visible=night<.8
  if(!group.visible)return
  mat.opacity=Math.min(1,(.8-night)*3.)
  for(let i=0;i<2;i++){
   const phase=(1+time*.051-i*.019)%1
   path.getPointAt(phase,origin);path.getPointAt((phase+.006)%1,head)
   turn.lookAt(origin,head,up)
   origin.x+=i*(1.54+.44*cos(time*.77)); origin.y+=i*(.76+.25*sin(time*1.7))
   const flap=.19+.72*sin(19.4*time+2.3*i+.56)*max(0,sin(time*1.62+i*.7+1.2))
   const roll=.52*sin(phase*TAU*4+.57+i*.48)
   for(let j=0;j<shape.length;j++){
    const [x,y,z]=shape[j]
    const angle=roll+(abs(x)>.18?Math.sign(x)*flap:0)
    tmp.set(x*cos(angle)-y*sin(angle),y*cos(angle)+x*sin(angle),z)
    tmp.multiplyScalar(1.-i*.12).applyMatrix4(turn).add(origin)
    dynamic.setXYZ(j+i*shape.length,tmp.x,tmp.y,tmp.z)
   }
  }
  dynamic.needsUpdate=true
 }
}
