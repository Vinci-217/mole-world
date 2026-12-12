import {knifeGround} from './underwood-paint.js'
import {sheet} from './geometry.js'
import {clamp,lerp,smooth,span} from './layout.js'
const {cos,sin,abs,min,max,PI,sqrt,hypot}=Math
const tau=PI*2
const up=[0,1,0]
function rosettes(e){
 const {T,seeded,trailDistance,trailX,sidePath,streamCenter,streamWidth,mobile,ground}=e
 const rand=seeded(943717),phase={value:0}
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.name='A breeze below the maple crowns'
 mat.onBeforeCompile=s=>{
  s.uniforms.uGrass=phase
  s.vertexShader='attribute float bend; uniform float uGrass;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float sway=sin(uGrass*1.37+position.x*1.43+position.z*.66)*.56+
              sin(uGrass*2.53-position.x*.75+position.z*1.27)*.22;
   transformed.xz+=vec2(.035,.021)*sway*bend;
  `)
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   if(!gl_FrontFacing)normal=-normal;
  `).replace('#include <opaque_fragment>',`
   // A small amber transmission term for sun-facing grasses. The base
   // vertex colour has already been occluded where blades meet the soil.
   outgoingLight+=diffuseColor.rgb*vec3(.081,.047,.019);
   outgoingLight+=reflectedLight.directDiffuse*vec3(.31,.23,.084);
   #include <opaque_fragment>
  `)
 }
 const patches=new Map()
 function plantBatch(x,z){
  const key=Math.floor(x/13)+'/'+Math.floor(z/13)
  if(!patches.has(key)){
   const mesh=sheet(e,'Sedge & fern  ·  '+key,mat),motion=[]
   const v=(x,y,z,c,k,w=0,normal=up)=>{motion.push(w);return mesh.v(x,y,z,c,k,normal)}
   patches.set(key,{...mesh,v,motion})
  }
  return patches.get(key)
 }
 const ochre=new T.Color('#d0832c'),amber=new T.Color('#e4b452'),lemon=new T.Color('#f5cd81')
 const jade=new T.Color('#507947'),sap=new T.Color('#a8ac50'),teal=new T.Color('#347363')
 const rust=new T.Color('#b84326'),sienna=new T.Color('#85423b'),spruce=new T.Color('#526039')
 function allowed(x,z,d=1.32){
  return z<8.54&&trailDistance(x,z)>d&&ground(x,z)>.022&&!(abs(x)<2.17&&abs(z)<4.89)
 }
 function stand(x,z,scale,sedge=false){
  if(!allowed(x,z,1.15+.31*rand()))return
  const {v,tri,quad}=plantBatch(x,z)
  const y=ground(x,z)-.026
  const field=.5+.22*sin(.8*x-.37*z)+.19*sin(x*1.65+z*1.34)+.16*sin(x*2.12-z*.61)
  const c=sedge?jade.clone().lerp(teal,rand()):spruce.clone().lerp(sap,clamp(.28+field*.76))
  if(!sedge)c.lerp(ochre,smooth(.32,.74,field)*.88)
  else c.lerp(sap,rand()*.53)
  const tip=c.clone().lerp(amber,.12+rand()*.43)
  const rays=mobile?4:6
  const skew=.45*rand()
  for(let j=0;j<rays;j++){
   const a=tau*(j+rand())/rays,dx=cos(a),dz=sin(a)
   const high=scale*(.52+rand()*.71),r=scale*(.13+rand()*.58)
   const side=.008+scale*(.021+rand()*.035)
   const along=.14*rand(),bx=x+dx*along,bz=z+dz*along
   const mx=bx+dx*r*.33+high*skew*.34,mz=bz+dz*r*.33,my=y+high*.61
   const alpha=.68+.49*rand()
   const root1=v(bx-dz*side*.42,y,bz+dx*side*.42,c,.23*alpha)
   const root2=v(bx+dz*side*.42,y,bz-dx*side*.42,c,.29*alpha)
   const left=v(mx-dz*side,my,mz+dx*side,c,.81*alpha,.29)
   const right=v(mx+dz*side,my,mz-dx*side,c,alpha,.24)
   const t=v(bx+dx*r+high*skew,y+high,bz+dz*r,tip,alpha*1.42,1)
   quad(root1,root2,right,left)
   if(mobile||high<.29){tri(left,right,t);continue}
   const tx=bx+dx*r*.66+high*skew*.72,tz=bz+dz*r*.66,ty=y+high*.87
   const u=v(tx-dz*side*.48,ty,tz+dx*side*.48,tip,alpha*1.08,.62)
   const w=v(tx+dz*side*.48,ty,tz-dx*side*.48,tip,alpha*1.31,.72)
   quad(left,right,w,u);tri(u,w,t)
  }
 }
 function fern(x,z,size,colour){
  if(!allowed(x,z,1.44))return
  const {v,tri,quad}=plantBatch(x,z)
  const y=ground(x,z)-.03
  const rich=colour.clone().lerp(sap,.15+rand()*.26),sun=rich.clone().lerp(lemon,.34)
  const rays=mobile?4:6
  for(let j=0;j<rays;j++){
   const a=tau*(j+rand()*.63)/rays,dx=cos(a),dz=sin(a)
   const base=size*(.65+.55*rand()),high=base*(.57+.51*rand()),r=base*(.52+.38*rand())
   function point(f,h=0,l=0){
    const b=r*(.48*f+.52*f*f)
    return [x+dx*b-dz*l,y+high*(1.65*f-f*f)+h,z+dz*b+dx*l]
   }
   let lastA,lastB
   const n=mobile?6:8
   for(let i=0;i<=n;i++){
    const f=i/n,width=.008*base*(1.6-f)
    const left=v(...point(f,0,width),sun,.52+f*.65,f*f)
    const right=v(...point(f,0,-width),rich,.7+f*.61,f*f)
    if(i)quad(lastA,lastB,right,left)
    lastA=left;lastB=right
    if(!i||i===n)continue
    const leafWidth=base*.181*Math.pow(sin(f*PI),.62)*(1.29-f*.7)
    for(const s of [-1,1]){
     const L=leafWidth*s
     const u=v(...point(f-.033),rich,.64+f*.29,f*f)
     const b=v(...point(f+.063,.011*base,L*.37),rich,.98+f*.39,f*f)
     const c=v(...point(f+.044,-.01*base,L*.79),rich,.87+f*.48,f*f)
     const tip=v(...point(f+.115,.018*base,L),sun,1.14+f*.4,f*f)
     const d=v(...point(f-.007,-.01*base,L*.54),rich,.74+f*.26,f*f)
     tri(u,b,d);tri(d,b,c);tri(c,b,tip)
    }
   }
   tri(lastA,lastB,v(...point(1.11,.018*base),sun,1.53,1))
  }
 }
 // The winding edge of the path is broken into sunny amber banks, a
 // handful of dark fern rosettes and deliberately open stretches of clay.
 for(let i=0;i<(mobile?184:310);i++){
  const s=rand()<.5?-1:1
  let z=rand()*55-29,x=trailX(z)+s*(1.27+rand()**1.7*4.3)
  const shore=i%5===0,west=i%7===0
  if(shore){x=rand()*35-17.5;z=streamCenter(x)+s*(streamWidth(x)+.46+rand()*.9)}
  else if(west){x=-rand()*11.5;z=sidePath(x)+s*(.82+rand()*1.4)}
  if(!allowed(x,z,1.13))continue
  const spread=.35+rand()*.95,h=shore?.34+rand()*.48:.19+rand()*.34
  for(let j=0;j<11;j++){
   const qx=x+(rand()-.5)*2.35*spread,qz=z+(rand()-.5)*1.56*spread
   stand(qx,qz,h*(.55+rand()*.65),shore)
  }
  if(rand()<.19&&trailDistance(x,z)>1.5)fern(x,z,.44+rand()*.61,shore?teal:rand()<.38?rust:jade)
 }
 for(const [x,z,r,c] of [[-2.6,18.7,1.12,teal],[1.54,17.2,.89,sap],[2.41,15.1,1.1,rust],[-2.94,14.7,.83,ochre],
  [-2.39,9.17,.93,jade],[3.59,7.14,.97,teal],[-6.94,3.29,.77,teal],[-4.77,3.63,.62,sap],[-2.73,3.95,.69,rust],
  [3.6,-7.58,1.03,ochre],[-.75,-12.72,.8,teal],[5.41,-17.68,.96,rust],[.04,-22.64,1.06,jade],[4.09,-23.56,.97,ochre]]){
  fern(x,z,r,c);fern(x-.31,z+.35,r*.5,sienna)
 }
 for(const mesh of patches.values()){
  const o=mesh.finish(false,true)
  if(o)o.geometry.setAttribute('bend',new T.Float32BufferAttribute(mesh.motion,1))
 }
 return t=>{phase.value=e.reduced?0:t}
}

function mapleStamp(T){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256
 const g=canvas.getContext('2d');g.translate(128,141);g.scale(110,110)
 const outline=[],veins=[]
 for(let j=-2;j<=2;j++){
  const len=1.055-.098*j*j
  for(const [d,r] of [[-25,.29],[-17,.57],[-13,.51],[-9,.73],[-6,.63],[0,1],[6,.65],[10,.75],[13,.59],[17,.65]]){
   const a=(j*53+d)*PI/180,xy=[r*len*sin(a),-r*len*cos(a)]
   outline.push(xy);if(d===0)veins.push(xy)
  }
 }
 outline.push([.17,.2],[0,.08],[-.21,.22])
 g.beginPath();outline.forEach(p=>g.lineTo(...p));g.closePath()
 const pigment=g.createRadialGradient(-.1,-.25,.08,.1,0,1)
 pigment.addColorStop(0,'#e5cfbc');pigment.addColorStop(.67,'#fff6d3');pigment.addColorStop(1,'#d3ac8b')
 g.fillStyle=pigment;g.fill()
 g.lineWidth=.019;g.strokeStyle='#f3dfbc';g.beginPath();g.moveTo(.062,.71);g.quadraticCurveTo(.12,.53,0,0);g.stroke()
 g.lineWidth=.015;g.strokeStyle='#af765185'
 for(const [x,z] of veins){g.beginPath();g.moveTo(0,0);g.lineTo(x*.88,z*.88);g.stroke()}
 const t=new T.CanvasTexture(canvas)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
function leafBanks(e){
 const {T,seeded,ground,trailX,streamCenter,streamWidth,sidePath,mobile,stoneHeight,scene}=e
 const r=seeded(106233),meadow=[]
 const palette=['#cf3522','#e65028','#a51e2c','#d83d16','#f9842f','#f6b738','#9a3a26','#ff7932','#ea4020'].map(x=>new T.Color(x))
 function add(x,z,s,ci){
  if(z>8.94||abs(z)<span+.04&&abs(x)<2.07)return
  const bank=abs(z-streamCenter(x))-streamWidth(x)
  if(bank<.27)return
  const y=ground(x,z),rise=stoneHeight(x,z)
  const h=y+rise+.013+r()*.008
  const angle=r()*tau,dx=cos(angle)*s,dz=sin(angle)*s
  const gx=(ground(x+.084,z)-ground(x-.084,z))/.168,gz=(ground(x,z+.084)-ground(x,z-.084))/.168
  const color=palette[ci].clone().multiplyScalar(.66+.69*r())
  const pts=[]
  for(const [u,v] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
   const a=dx*u+dz*v,b=-dz*u+dx*v
   pts.push([x+a,h+gx*a+gz*b+.019*s*cos(8*angle+v*u),z+b])
  }
  meadow.push([pts,color])
 }
 const choice=()=>Math.floor(r()*palette.length)
 // Folded drifts catch in the sheltered sides of stones and against roots.
 for(let i=0;i<(mobile?113:171);i++){
  const side=r()<.5?-1:1
  let z=r()*57-29,x=trailX(z)+side*(1.2+r()**1.7*2.4)
  if(i%6===0){x=-r()*11;z=sidePath(x)+side*(.74+r()*.63)}
  const width=.23+r()*.82,family=choice()
  for(let j=0;j<24;j++){
   const a=r()*tau,d=r()**.68*width
   add(x+d*cos(a),z+1.29*d*sin(a),.044+.113*r()**1.32,r()<.45?family:choice())
  }
 }
 for(let i=0;i<(mobile?170:315);i++){
  const z=r()*57-29
  add(trailX(z)+(r()-.5)*3.54,z,.055+.072*r(),choice())
 }
 const m=new T.MeshLambertMaterial({map:mapleStamp(T),vertexColors:true,alphaTest:.42,side:T.DoubleSide})
 m.name='Maple drifts in the rain'
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*vec3(.17,.102,.064);
   #include <opaque_fragment>
  `)
 }
 const field=sheet(e,'Blown leaves  ·  settled in hollows',m),uv=[]
 for(const [p,c] of meadow){
  const a=p.map(x=>field.v(...x,c,1,up))
  field.quad(...a);uv.push(0,1,0,0,1,0,1,1)
 }
 const o=field.finish()
 o.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
}
// Fallen colour at the high end of the walk. A woven, mipmapped underlayer
// carries to the crest; separate curled leaves break the silhouette up close.
// Nothing is placed on top of the creek, bridge or lower slate path.
function pigmentTile({T,seeded,mobile}){
 const rand=seeded(682195),n=mobile?768:1024
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=n
 const g=sheet.getContext('2d')
 const dyes=['#742134','#a73220','#721b26','#b52223','#aa2219','#c73114','#e33312',
             '#da3913','#fa6315','#d53b17','#e46c17','#b72d1f','#d13914','#f49523',
             '#ffb735','#e9621e','#d72012','#c11e19','#89232b','#8f281b','#e24711']
 // Stamp the physical shape off-screen, including a painterly broken edge.
 // Rotations and scale are per impression, not a repeating grid.
 function maple(col,shape){
  const image=document.createElement('canvas');image.width=image.height=96
  const c=image.getContext('2d')
  c.translate(47,53)
  c.scale(39,39)
  const outline=[],ribs=[]
  const sharp=shape%4
  if(sharp>0){
   for(let j=-2;j<=2;j++){
    const len=(1.08-.102*j*j)*(.88+.17*rand())
    for(const [d,s] of [[-24,.31],[-18,.65],[-12,.557],[-7,.753],[-6,.67],[0,1.04],[8,.7],[13,.744],[16,.55],[19,.583]]){
     const a=(j*51+d+rand()*3)*PI/180
     const r=len*s*(.94+.118*rand())
     const p=[r*sin(a),-r*cos(a)];outline.push(p)
     if(d===0)ribs.push(p)
    }
   }
   outline.push([.15,.203],[-.041,.103],[-.237,.214])
  }else{
   outline.push([-.12,.52],[-.41,.24],[-.49,-.21],[-.35,-.183],[-.279,-.526],[-.097,-.83],[.16,-.966],[.221,-.53],[.46,-.135],[.385,.187],[.176,.14],[.165,.39])
   ribs.push([.135,-.803])
  }
  c.beginPath();outline.forEach(p=>c.lineTo(...p));c.closePath()
  c.fillStyle=col;c.fill();c.save();c.clip()
  c.globalCompositeOperation='source-atop'
  c.beginPath();c.moveTo(.047,-1.2);c.lineTo(-.12,.103);c.lineTo(.124,.32);c.lineTo(-1.3,.73);c.lineTo(-1.1,-1.1);c.closePath()
  c.fillStyle='rgba(47,7,44,.31)';c.fill()
  c.strokeStyle='rgba(255,197,81,.43)';c.lineWidth=.021
  for(const [x,y] of ribs){
   c.beginPath();c.moveTo(0,.08);c.lineTo(x*.88,y*.952);c.stroke()
  }
  for(let k=0;k<6;k++){
   c.fillStyle=k%2?'rgba(255,181,33,.39)':'rgba(74,13,27,.32)'
   c.fillRect(rand()*1.51-.8,-rand()*.92,.07+rand()*.27,.02+rand()*.072)
  }
  c.beginPath();outline.forEach(p=>c.lineTo(...p));c.closePath()
  c.strokeStyle=sharp===1?'rgba(255,194,70,.72)':'rgba(241,145,53,.38)'
  c.lineWidth=.046;c.stroke()
  c.restore()
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-.07,.419,.121,.676)
  c.strokeStyle='#c46929';c.lineWidth=.027;c.stroke()
  return image
 }
 const stamps=dyes.map(maple)
 function print(i,u,v,r,theta,scale){
  const dx=cos(theta),dz=sin(theta)
  const px=u<r*1.5?[0,n]:u>n-r*1.5?[0,-n]:[0]
  const pz=v<r*1.5?[0,n]:v>n-r*1.5?[0,-n]:[0]
  for(const ox of px)for(const oz of pz){
   g.setTransform(dx*scale,dz*scale,-dz,dx,u+ox,v+oz)
   g.drawImage(stamps[i],-r,-r,2*r,2*r)
  }
 }
 for(let j=0;j<4330;j++){
  const q=rand(),base=j<1720
  const i=base?Math.floor(rand()*6):Math.floor(rand()*stamps.length)
  const size=(base?.014:.009)+q*q*(base?.044:.032)
  print(i,n*rand(),n*rand(),size*n,tau*rand(),.63+.47*rand())
 }
 // Short, slightly skewed palette-knife marks between the larger leaves.
 for(let i=0;i<1430;i++){
  const x=rand()*n,z=rand()*n
  g.setTransform(1,rand()-.5,-.22,1,x,z)
  g.globalAlpha=.33+rand()*.46
  g.fillStyle=rand()<.33?'#f6a13b':rand()<.55?'#831528':'#fc420d'
  g.fillRect(0,0,n*(.001+.018*rand()**2),n*(.001+.004*rand()))
 }
 const t=new T.CanvasTexture(sheet)
 t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping
 t.anisotropy=mobile?2:6;t.name='落叶 · 手绘底层'
 return t
}
const ash=(e,x,z)=>{
 const fold=.89*Math.exp(-.35*(z-18.98)**2)-.15*sin(z*1.16)
 return x-e.trailX(z)-fold
}
function profile(e,x,z){
 const d=abs(ash(e,x,z)),w=.379+.072*cos(z*1.61)+.051*sin(3.45*z)
 const streak=.059*sin(4.265*x+3.61*z)+.106*sin(1.6*x-2.12*z)+.031*cos(7.59*z-x)
 const bank=smooth(w-.17,w+.493,d+streak)
 const broad=.5+.185*cos(2.4*x+1.65*z)+.17*sin(x*2.4-z*3.09)+.136*sin(x*7.74+z*2.42)
 const wall=(1-smooth(4.75,15.23,d))*smooth(8.01,9.53,z)*(1-smooth(24.25,28.1,z))
 const height=.012+bank*(.012+.035*broad)
 const eddy=.5+.21*sin(2.55*x+2.03*z)+.27*sin(3.9*x-3.63*z)+.12*cos(6.41*x+7.32*z)
 const glimmer=smooth(.19,.55,d)*(1-smooth(.81,1.764,d))*smooth(.071,.829,eddy)
 return {bank,broad,height,wall,d,glimmer}
}
function brushedFloor(e,scales){
 const {T,scene,mobile,ground,barriers}=e
 const tex=pigmentTile(e)
 const mat=new T.MeshLambertMaterial({map:tex,transparent:true,alphaTest:.031,depthWrite:false})
 mat.name='朱 · 湿叶与泥土'
 mat.customProgramCacheKey=()=>'maple:palette-knife'
 mat.onBeforeCompile=s=>{
  s.uniforms.brushNoise={value:e.grain};s.uniforms.uKnifeCoat={value:scales}
  const common='varying vec4 vDeposit; varying vec3 vLeafSite; varying float vAmber;\n'
  s.vertexShader=common+'attribute vec4 deposit; attribute float flake;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vDeposit=deposit;vLeafSite=position;vAmber=flake;
  `)
  s.fragmentShader=common+'uniform sampler2D brushNoise,uKnifeCoat;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`
    vec2 chalk=vLeafSite.xz;
    vec4 spot=texture2D(brushNoise,chalk*.0091);
    vec4 dab=texture2D(brushNoise,chalk*vec2(.037,.062));
    vec4 dotting=texture2D(brushNoise,chalk*vec2(.139,.21));

    // Three registrations, not a colour overlay: intact leaves, the raised
    // lower run of the knife, and the chips left behind on its return pass.
    vec2 U=vMapUv+.013*spot.xz;
    vec4 crumbs=texture2D(map,U*.877);
    mat2 turn=mat2(.766,.643,-.643,.766);
    vec4 fresh=texture2D(uKnifeCoat,chalk*vec2(.173,.118)+.027*spot.xz);
    vec4 cuts=texture2D(uKnifeCoat,turn*chalk*vec2(.416,.481)+dab.rb*.004);
    vec2 coats=vec2(.699*fresh.b+.151*cuts.a+.15*dab.g,.69*fresh.w+.18*cuts.b+.13*dotting.r);
    float pool=smoothstep(.28,.69,.47*spot.z+.29*dab.a+.24*vDeposit.y);
    float lap=smoothstep(.23,.82,.45*pool+.55*coats.x);
    float press=smoothstep(.036,.918,vDeposit.x+.322*(dab.x-.53)+.231*(coats.x-.5)+.12*(crumbs.a-.5));
    float shade=clamp(.41+vDeposit.y*.48+dab.r*.39+.19*spot.a,0.,1.);
    float rind=clamp(1.26*coats.y-.197,.02,1.);
    float lightWell=.62+.57*shade+.43*vAmber;
    float contact=vDeposit.w;
    float dark=smoothstep(.29,.73,.38*pool+.31*coats.x+.31*vDeposit.y);
    vec3 cadmium=mix(vec3(.121,.008,.004),vec3(.862,.038,.003),dark);
    cadmium=mix(cadmium,vec3(1.,.274,.006),smoothstep(.599,.86,coats.x)*(.36+.62*lap));
    vec3 swatch=mix(cadmium,crumbs.rgb*vec3(.884,.739,.27),.283*crumbs.a);
    float swell=smoothstep(.23,.59,.7*fresh.a+.3*cuts.b);
    float skipping=clamp((cuts.a-.32)*1.71,0.,1.);
    vec2 tooth=(fresh.rg-.5)*2.069+.39*((cuts.rg-.5)*turn);
    diffuseColor.rgb=swatch*contact*lightWell*(.395+.674*swell+.293*skipping);
    diffuseColor.a=clamp(vDeposit.z*(.034+.981*press)*(.955+.083*crumbs.a+.09*(coats.y-.5)),0.,.984);
   `)
   .replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    vec3 baseSlope=inverseTransformDirection(normal,viewMatrix);
    vec3 knurled=normalize(baseSlope+vec3(tooth.x,0.,tooth.y));
    normal=normalize(mat3(viewMatrix)*knurled);
   `)
   .replace('#include <opaque_fragment>',`
    vec3 eye=normalize(cameraPosition-vLeafSite);
    vec3 sun=normalize(vec3(.055,.145,-1.));
    float light=clamp(3.32*reflectedLight.directDiffuse.r/max(.059,diffuseColor.r),0.,1.);
    float direct=dot(knurled,sun);
    float rake=smoothstep(.24,.683,direct);
    float crest=smoothstep(.568,.753,fresh.a+.184*(cuts.b-.51));
    // Collect the gold into clumps; the stain between them stays red.
    float soften=smoothstep(.21,.67,.66*spot.g+.34*dab.r);
    float turnGold=smoothstep(.29,.899,lap*.71+pool*.18+.29*coats.x)*(.72+.28*soften);
    float tip=smoothstep(.374,.826,skipping*.34+coats.x*.83+.27*vAmber);
    float rim=(.47+.53*crest)*rake*(.77+.35*swell);
    float aligned=pow(max(0.,dot(-eye,sun)),5.);
    vec3 aubergine=mix(vec3(.012,.001,.011),vec3(.009,.001,.001),clamp(.96*dark+.21*pool,0.,1.));
    outgoingLight+=aubergine*(1.-.82*light)*(.35+.65*shade);
    outgoingLight+=diffuseColor.rgb*(vec3(.183,.112,.012)+vec3(.208,.336,.073)*rind);
    outgoingLight+=vec3(.295,.058,.005)*vAmber*(.11+.52*swell+.62*rake)*(.37+.69*aligned);
    vec3 opened=mix(vec3(.42,.032,.002),vec3(1.584,.524,.026),turnGold);
    outgoingLight+=opened*(rake*.43+rim*.71+.32*crest*tip)*(.27+.77*tip)*contact*(.54+.41*light+.27*aligned);
    float accent=smoothstep(.61,.87,.52*fresh.b+.48*fresh.a+.06*(rake-.5));
    outgoingLight*=.64+.45*smoothstep(.243,.62,coats.y)+.18*swell;
    float dry=smoothstep(.34,.67,.45*vDeposit.y+.29*pool+.26*spot.x);
    vec3 fleck=mix(vec3(.56,.069,.004),vec3(1.16,.48,.037),dry);
    outgoingLight+=fleck*accent*(.284+.51*rim+.39*swell)*(.51+.46*pool)*contact*(.77+.23*soften);
    outgoingLight+=vec3(.148,.012,.001)*dark*coats.x*contact;
    // A diagonal dip between the banks catches the cold violet sky rather
    // than another stripe of gold. Leave hard glints on a few turned lips.
    float slump=smoothstep(.18,.71,.36*pool+.37*vDeposit.y+.27*spot.g);
    outgoingLight*=vec3(.543,.536,.887)+slump*vec3(.562,.53,.026);
    outgoingLight+=vec3(.003,.002,.013)*(1.-slump);
    outgoingLight+=vec3(.277,.164,.039)*rim*accent*contact;
    #include <opaque_fragment>
   `)
 }
 const nx=mobile?94:144,nz=mobile?74:114
 const pos=[],indices=[],uv=[],layers=[],flecks=[]
 const occluders=barriers.filter(b=>b.z+b.r>7.21&&b.r>.2)
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const t=2*i/nx-1,x=t*(8.7+6.6*t*t),z=7.853+20.33*j/nz
  const {bank,broad,height,wall,glimmer}=profile(e,x,z)
  let ao=1
  for(const b of occluders){
   if(abs(x-b.x)>b.r*2.6+.33||abs(z-b.z)>b.r*2.6+.33)continue
   ao*=.29+.71*smooth(.52*b.r,b.r*2.37+.213,hypot(x-b.x,z-b.z))
  }
  const k=pos.length/3
  pos.push(x,ground(x,z)+height,z)
  uv.push((.927*x-.377*z)*.185,(.377*x+.927*z)*.185)
  layers.push(bank,broad,wall,ao);flecks.push(glimmer)
  if(i&&j)indices.push(k-nx-2,k-1,k,k-nx-2,k,k-nx-1)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setAttribute('deposit',new T.Float32BufferAttribute(layers,4))
 geometry.setAttribute('flake',new T.Float32BufferAttribute(flecks,1))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 const mesh=new T.Mesh(geometry,mat)
 mesh.name='朱红的湿叶 · 林坡底色';mesh.receiveShadow=true;mesh.renderOrder=-10
 mesh.userData.noReflection=true;scene.add(mesh)
}

function autumnDrifts(e,scales){
 const {T,seeded,ground,mobile}=e,rand=seeded(285030)
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 mat.name='落叶 · 翘角透光'
 mat.onBeforeCompile=s=>{
  s.uniforms.uKnifeCoat={value:scales}
  const varying='varying vec3 vFoldSite; varying vec4 vCrease;\n'
  s.vertexShader=varying+'attribute vec4 crease;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vFoldSite=position;vCrease=crease;
  `)
  s.fragmentShader=varying+'uniform sampler2D uKnifeCoat;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    vec4 oil=texture2D(uKnifeCoat,vFoldSite.xz*vec2(.793,.694)+vFoldSite.y*.147);
    float fill=smoothstep(.25,.736,.79*oil.a+.21*oil.b);
    float colour=smoothstep(.266,.721,oil.b*.75+oil.a*.25);
    // A rib grows fainter and thinner as the leaf opens into five lobes.
    // The crease is interpolated from its stem, not outlined on the screen.
    float rib=(1.-smoothstep(.029,.071+.041*vCrease.y,vCrease.z))*vCrease.w;
    float turn=smoothstep(.66,.97,vCrease.y+.119*(oil.b-.5));
    diffuseColor.rgb*=vec3(.71,.77,.61)+vec3(.63,.48,.34)*fill;
    diffuseColor.rgb+=vec3(.054,.017,.002)*rib;
   `)
   .replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    vec3 plane=inverseTransformDirection(normal,viewMatrix);
    if(plane.y<0.)plane=-plane;
    plane=normalize(plane+vec3(oil.r-.5,0.,oil.g-.5)*.941);
    normal=normalize(mat3(viewMatrix)*plane);
   `)
   .replace('#include <opaque_fragment>',`
    vec3 toward=normalize(vFoldSite-cameraPosition);
    vec3 sun=normalize(vec3(.055,.145,-1.));
    float gleam=pow(max(.0,dot(toward,sun)),4.);
    float sunlit=clamp(3.15*reflectedLight.directDiffuse.r/max(.04,diffuseColor.r),0.,1.);
    float curl=smoothstep(.06,.677,dot(plane,sun));
    float tips=vCrease.x*(.41+.59*colour);
    vec3 edge=mix(vec3(.369,.029,.001),vec3(1.072,.361,.019),.36*fill+.64*colour);
    outgoingLight+=diffuseColor.rgb*vec3(.267,.156,.078)*(.67+.48*gleam);
    outgoingLight+=edge*(.23+.77*curl)*tips*(.24+.53*turn+.28*gleam);
    outgoingLight+=vec3(.088,.025,.003)*rib*(.41+.59*fill);
    outgoingLight+=vec3(.017,.002,.008)*(1.-sunlit);
    outgoingLight*=.76+.183*fill+.24*turn+.179*colour;
    #include <opaque_fragment>
   `)
 }
 const craft=sheet(e,'叶层 · 蜷曲的枫叶和碎枝',mat),rims=[]
 const palette=['#ff3721','#dd2619','#b01e2b','#972021','#d43113','#e33e10','#fb680f','#ff8e14',
                '#ffa82e','#b32a18','#cb181c','#c02412','#842338','#af2217','#ed5a15','#e22d0c']
                .map(x=>new T.Color(x))
 const pick=()=>Math.floor(rand()*palette.length)
 const vertex=(x,y,z,c,k,rim,dist=1,rib=1,nerve=0)=>{rims.push(rim,dist,rib,nerve);return craft.v(x,y,z,c,k)}
 const outlines=[]
 // Alternating silvery creases and narrow lobes. The stem and lobes cast no
 // planar card edge, even when the walker looks down at the edge of a drift.
 for(let shape=0;shape<4;shape++){
  const points=[]
  if(shape===3){
   points.push([-.04,-.61,.12],[-.21,-.42,.28],[-.385,.12,.68],[-.31,.49,.37],[-.04,.922,1],
    [.215,.57,.58],[.399,.17,.6],[.29,-.37,.31],[.111,-.525,.21])
  }else{
   for(let j=-2;j<=2;j++){
    const len=(1.066-.114*j*j)*(.83+.27*rand())
    for(const [a,r] of [[-23,.29],[-16,.591],[-11,.533],[0,1],[13,.561],[18,.643]]){
     const angle=PI*(j*(shape===1?49:52)+a)/180
     points.push([sin(angle)*r*len,cos(angle)*r*len,r])
    }
   }
   points.push([.096,-.17,.19],[0,-.086,.161],[-.158,-.132,.23])
  }
  outlines.push(points)
 }
 function blade(x,z,size,choice,fragment=false){
  if(z<8.33||z>27.51||abs(x)>13)return
  const {bank,broad,height,wall,d,glimmer}=profile(e,x,z)
  if(rand()>wall*(.067+.93*bank))return
  const theta=rand()*tau,wy=.62+rand()*.501
  const shape=fragment?3:Math.floor(rand()*3.54)
  size*=shape===3?.615:.924
  const ux=cos(theta)*size,uz=sin(theta)*size
  const paired=outlines[shape]
  const y=ground(x,z)+height+.006+rand()*.015
  const sx=(ground(x+.094,z)-ground(x-.094,z))/.188
  const sz=(ground(x,z+.094)-ground(x,z-.094))/.188
  const pig=palette[choice]
  const strength=(.56+.61*broad+.24*rand())*(d>4.2?.81:1.02)*(1+.73*glimmer)
  const tilt=(rand()-.5)*.31,curl=ph(.16,.42)
  const origin=vertex(x,y,z,pig,strength*.674,.043,0,0,.68)
  const edge=[]
  const hue=.278+.51*rand()+.42*glimmer
  for(const [u,v,r] of paired){
   const dx=ux*u-uz*v*wy,dz=uz*u+ux*v*wy
   const dy=sx*dx+sz*dz+size*(tilt*u+curl*(.51*abs(u)+.69*v*v)+.053*sin(u*7+v*1.39)+.067*(r-.43))
   const k=.76+.23*u+.165*v+.327*r
   edge.push(vertex(x+dx,y+dy,z+dz,pig,k*strength,hue*r,1,r>.84?0:1,.39))
  }
  for(let j=0;j<edge.length;j++)craft.tri(origin,edge[j],edge[(j+1)%edge.length])
  if(!fragment&&size>.119){
   const p=vertex(x+.018*ux,y+.004,z+.018*uz,pig,strength*.85,.57)
   const q=vertex(x-.018*ux,y+.004,z-.018*uz,pig,strength*.84,.72)
   const t=vertex(x+uz*.594,y+(sx*uz-sz*ux)*.594+.011,z-ux*.594,pig,strength*.52,.31)
   craft.tri(p,q,t)
  }
 }
 function ph(a,b){return a+(b-a)*rand()}
 const n=mobile?99:172
 for(let i=0;i<n;i++){
  const z=ph(8.67,26.94),sign=rand()<.5?-1:1
  const x=e.trailX(z)+sign*(.524+rand()**1.76*5.888)
  const radius=ph(.218,.926),shade=pick()
  for(let k=0;k<14;k++){
   const a=tau*rand(),f=radius*sqrt(rand())
   blade(x+f*cos(a),z+f*1.41*sin(a),ph(.081,.193),rand()<.424?shade:pick(),k%4===0)
  }
 }
 for(let j=0;j<(mobile?526:964);j++){
  const z=ph(8.32,26.14),x=e.trailX(z)+(rand()-.5)*5.93
  blade(x,z,ph(.058,.174),pick(),j%5===0)
 }
 // Two or three leaves are sometimes reduced to just the polished bend
 // of a lobe. Let those accents gather in loose eddies, never a gold line.
 const flakes=[0xff8c13,0xffc238,0xe72510,0xe5350c,0x992134,0xca340e,0xff6820].map(x=>new T.Color(x))
 const pools=mobile?65:118
 for(let j=0;j<pools;j++){
  const z0=ph(9.04,25.43),side=rand()<.5?-1:1
  const center=-ash(e,0,z0),x0=center+side*(.17+.99*rand()**1.32)
  const spread=ph(.09,.36),color=Math.floor(rand()*flakes.length)
  const cloud=.42+.35*sin(z0*2.7+x0*1.25)+.24*cos(x0*3.14-z0*1.91)
  const n=3+Math.floor(rand()*9)
  for(let k=0;k<n;k++){
   const z=z0+spread*(rand()-.5)*2.46,x=x0+.6*(z-z0)+ph(-spread,spread)
   const {height,d,wall}=profile(e,x,z)
   if(d<.175||wall<.49)continue
   const y=ground(x,z)+height+.009+rand()*.012
   const angle=ph(-.88,.831),s=ph(.029,.111)
   const dx=s*cos(angle),dz=s*sin(angle),wide=ph(.19,.62)
   const c=rand()<.65?flakes[color]:flakes[Math.floor(rand()*flakes.length)]
   const h=ph(.001,.022),gain=.47+rand()*.712+.41*cloud,edge=ph(.38,1.36)*(.71+.55*cloud)
   const sx=(ground(x+.063,z)-ground(x-.063,z))/.126,sz=(ground(x,z+.063)-ground(x,z-.063))/.126
   const tip=(u,v,up,strength,high)=>{
    const a=dx*u-dz*wide*v,b=dz*u+dx*wide*v
    return vertex(x+a,y+sx*a+sz*b+up*h,z+b,c,gain*strength,high*edge,up)
   }
   const p=tip(-.95,.06,0,.69,.03),q=tip(-.29,.86,.61,.83,.11),r=tip(.13,-.61,.21,.95,.38)
   const t=tip(.656,.52,1,1.7,1.21),u=tip(1.063,-.13,.23,.82,.09)
   craft.tri(p,q,r);craft.tri(r,q,t);craft.tri(r,t,u)
  }
 }
 // The exposed ridges are actual overlapping strokes. On the climb their
 // lips break the side silhouette; the shaded base sinks into the drift.
 // Six and seven small facets per chip share one batch with the intact leaves.
 const scalesCount=mobile?217:401
 const chipDyes=['#f53a11','#ea3114','#c73717','#ff7320','#b62810','#a11a21','#ed4c10','#f58c18','#6b1522','#d32c0d','#8a1326','#f4440c']
               .map(color=>new T.Color(color))
 for(let i=0;i<scalesCount;i++){
  const cz=ph(9.07,25.47),side=rand()<.5?-1:1
  const cx=-ash(e,0,cz)+side*(.53+rand()**1.31*3.47)
  const radius=ph(.161,.496),orientation=ph(-1.06,.859)+.26*cos(cx+cz*1.65)
  const m=5+Math.floor(rand()*9)
  const family=Math.floor(rand()*chipDyes.length)
  for(let j=0;j<m;j++){
   const sweep=ph(-1,1),cross=ph(-1,1)
   const x=cx+radius*(cos(orientation)*sweep-.57*sin(orientation)*cross)
   const z=cz+radius*(sin(orientation)*sweep+.74*cos(orientation)*cross)
   const {height,d,wall,broad,glimmer}=profile(e,x,z)
   if(d<ph(.314,.551)||wall<.59)continue
   const angle=orientation+ph(-.544,.54),w=ph(.046,.128),h=w*ph(.33,.81)
   const xx=cos(angle),zz=sin(angle)
   const sx=(ground(x+.074,z)-ground(x-.074,z))/.148,sz=(ground(x,z+.074)-ground(x,z-.074))/.148
   const lip=ph(.007,.026)+.069*w
   const y=ground(x,z)+height+ph(.001,.015)
   const press=(.66+.62*broad+.17*glimmer)*ph(.61,1.28)
   const thick=ph(.73,1.43),needle=ph(-.23,.26)
   const dye=chipDyes[rand()<.56?family:Math.floor(rand()*chipDyes.length)]
   function bend(u,v,k,boost,margin,depth=1){
    const dx=w*u*xx-h*v*zz,dz=w*u*zz+h*v*xx
    return vertex(x+dx,y+sx*dx+sz*dz+k*lip,z+dz,dye,boost*press,margin*thick,depth)
   }
   const center=bend(.08,needle,.88,.79,.24,.03)
   const cut=bend(-1.03,-.13,-.12,.37,.09)
   const crest=bend(-.57,.82,.51,.79,.41)
   const tip=bend(.24,1.11,.85,1.32,.92)
   const split=bend(.673,.68,.62,1.06,.43)
   const nose=bend(1.05,.47,1.,1.24,.69)
   const plate=bend(.766,-.337,.43,.85,.4)
   const shadow=bend(-.36,-.85,-.04,.41,.13)
   craft.tri(center,cut,crest);craft.tri(center,crest,tip);craft.tri(center,tip,split)
   craft.tri(center,split,nose);craft.tri(center,nose,plate)
   craft.tri(center,plate,shadow);craft.tri(center,shadow,cut)
  }
 }
 const field=craft.finish(false,true)
 field.geometry.setAttribute('crease',new T.Float32BufferAttribute(rims,4));field.userData.noReflection=true
}

export function underwood(e){
 const scales=knifeGround(e)
 brushedFloor(e,scales)
 autumnDrifts(e,scales)
 leafBanks(e)
 return rosettes(e)
}
