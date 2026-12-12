// Wet autumn, late light. The two banks have different rootstocks and very
// different silhouettes. Everything, including the brush/leaf atlas, is
// generated from the plot seed. No network assets or view-facing tree sprites.
const {sin,cos,PI,abs,hypot,max,min,floor,exp,sqrt}=Math
const tau=PI*2
const cap=(v,l=0,h=1)=>min(h,max(l,v))
const lerp=(a,b,t)=>a+(b-a)*t

// Half of a deeply incised palmate leaf, from the tip to the petiole.
// The other half is skewed and shortened by a different amount on each leaf.
const cut=[
 [0,1],[.085,.79],[.127,.82],[.127,.67],[.177,.706],[.151,.53],[.178,.557],
 [.126,.285],[.306,.51],[.32,.452],[.445,.612],[.453,.566],[.67,.702],
 [.59,.482],[.64,.496],[.489,.34],[.55,.334],[.211,.15],[.49,.19],[.445,.12],
 [.724,.183],[.658,.121],[.839,.092],[.61,-.064],[.679,-.066],[.481,-.108],
 [.52,-.139],[.186,-.07],[.34,-.199],[.273,-.187],[.357,-.317],[.098,-.152],[0,-.04]
]
function brushes(T,seeded,mobile){
 const tex=document.createElement('canvas')
 const c=tex.getContext('2d'),size=mobile?320:480
 tex.width=tex.height=size*4
 const r=seeded(170733),n=()=>r()-.5
 // RGB is paint information (light, hue, twig), not final colour. The
 // shader can still print a whole sweep of these crowns into one value.
 function ink(light,hue,twig=0){return 'rgb('+floor(255*cap(light))+','+floor(255*cap(hue))+','+twig+')'}
 function line(ax,ay,bx,by,w,l,h,t=0){
  c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.strokeStyle=ink(l,h,t);c.lineWidth=w;c.stroke()
 }
 function maple(x,y,a,scale,lum,hue,detail){
  c.save();c.translate(x,y);c.rotate(-a);c.scale(scale*(.86+r()*.22),scale)
  const skew=n()*.16,asym=.93+r()*.1
  c.beginPath()
  for(const [x,y] of cut)c.lineTo(x+skew*y,y)
  for(let i=cut.length-2;i>=0;--i)c.lineTo(-cut[i][0]*asym+skew*cut[i][1],cut[i][1]*asym)
  c.closePath();c.fillStyle=ink(lum,hue);c.fill()
  // Hexagonal paint breaks, not a radial airbrush gradient. Fold along
  // the midrib; at arm's length the small forked veins become visible.
  c.save();c.clip()
  c.fillStyle=ink(lum-.074,hue-.06)
  c.beginPath();c.moveTo(0,-.6);c.lineTo(skew,1.3);c.lineTo(-1.2,1.2);c.lineTo(-1.2,-.6);c.fill()
  if(detail>0){
   c.fillStyle=ink(lum+.087,hue+.084)
   c.beginPath();c.moveTo(-.95,.3);c.lineTo(-.47,.35);c.lineTo(-.32,.52)
   c.lineTo(-.2,.43);c.lineTo(.035,.61);c.lineTo(.13,.5);c.lineTo(.77,.23);c.lineTo(.94,1.25);c.lineTo(-.9,1.25);c.fill()
   const vein=(x,y,w)=>line(0,-.016,x+skew*y,y,w,lum+.156,hue+.122)
   vein(0,.9,.022)
   for(const s of [-1,1]){
    vein(.587*s,.618,.015);vein(.683*s,.091,.012)
    if(detail>1)for(const cy of [.23,.39,.58])line(skew*cy,cy,skew*cy+.117*s,cy+.136,.006,lum+.111,hue+.048)
   }
  }
  c.restore()
  if(detail)line(0,.08,-skew*.23,-.34,.025,lum-.12,hue-.05,53)
  c.restore()
 }
 c.lineJoin=c.lineCap='round'
 for(let row=0;row<4;row++)for(let v=0;v<4;v++){
  c.save();c.translate(size*v,size*(4-row));c.scale(size,-size)
  // Four distances: dense back planes, broken clusters, branchlets, tips.
  const count=[13,7,4,2][row],len=[.083,.107,.153,.204][row]
  const petals=[14,10,6,3][row],offset=n()*.13
  const fans=[]
  for(let j=0;j<count;j++){
   const t=(j+.5)/count,rad=tau*(j*.61803399+v*.19)
   let x=.5+cos(rad)*sqrt(t)*(.353-row*.051),y=.51+sin(rad)*sqrt(t)*(.305-row*.048)
   if(row>=2){x=.5+(t-.5)*(.69-row*.023);y=.48+.11*(1-abs(2*t-1))+n()*.14}
   x+=offset*(y-.5)
   const q=.49+n()*.27+.16*(y-.5)
   fans.push({x,y,q,h:.5+n()*.3})
   let ax=.5+offset,ay=row<2?.33:.052
   const mx=lerp(ax,x,.53)+n()*.091,my=lerp(ay,y,.56)+n()*.055
   line(ax,ay,mx,my,.005+row*.002,.22,.27,199)
   line(mx,my,x,y,.004+row*.0013,.29,.27,150)
  }
  fans.sort((a,b)=>a.q-b.q)
  for(const {x,y,q,h} of fans){
   const heading=(x-.5)*2+n()*.55
   for(let k=0;k<petals;k++){
    const fan=k/max(1,petals-1)
    const a=heading+(fan-.5)*(row>=2?2.19:4.73)+n()*.35
    const s=len*(.69+r()*.46),rad=(.18+r()*.66)*(.168-row*.02)
    const bx=x+sin(a)*rad,by=y+cos(a)*rad
    const ox=sin(a)*s,oy=cos(a)*s
    if(bx+max(0,ox)>.98||bx+min(0,ox)<.02||by+max(0,oy)>.98||by+min(0,oy)<.02)continue
    if(row>=2)line(x,y,bx,by,.0041,.36,.36,113)
    maple(bx,by,a,s,q+n()*.24+.122*cos(a),h+n()*.28,row)
   }
  }
  c.restore()
 }
 const atlas=new T.CanvasTexture(tex)
 atlas.anisotropy=2;atlas.name='Hand-cut maple · canopy and terminal fronds'
 return atlas
}

function rainBark(T,seeded){
 const img=document.createElement('canvas'),w=384,h=768
 img.width=w;img.height=h
 const c=img.getContext('2d'),r=seeded(62266)
 c.fillStyle='#d2c4c4';c.fillRect(0,0,w,h)
 c.lineJoin=c.lineCap='round'
 // Interrupted longitudinal fissures: wide paint first, then rain-black
 // cuts and small flakes of pale lichen. UVs follow each limb to the tip.
 for(let i=0;i<1330;i++){
  const x=r()*w,y=r()*h,s=i<100?.98:i<450?.41:.18
  const d=(28+r()*202)*s,l=(1+r()*15)*s
  const dark=r()<.57,phase=r()*12
  for(const ox of [-w,0,w])for(const oy of [-h,0,h]){
   if(x+ox< -25||x+ox>w+25||y+oy>h+18||y+oy+d< -18)continue
   c.beginPath()
   for(let j=0;j<=9;j++){
    const t=j/9
    c.lineTo(x+ox+s*(sin(phase+4*t)*4.8+cos(phase*2+11*t)*2.2)+sin(phase*3+j*1.84)*1.14,y+oy+t*d)
   }
   c.strokeStyle=dark?'rgba(45,25,46,.19)':'rgba(255,245,220,.22)'
   c.lineWidth=l;c.stroke()
   if(dark&&s>.2){c.lineWidth=l*.24;c.strokeStyle='rgba(36,18,39,.26)';c.stroke()}
  }
 }
 for(let i=0;i<65;i++){
  const x=r()*w,y=r()*h
  for(let j=0;j<15;j++){
   const radius=1+r()*5
   c.fillStyle=r()<.72?'rgba(214,219,194,.47)':'rgba(134,137,107,.47)'
   c.beginPath();c.ellipse(x+(r()-.5)*23,y+(r()-.5)*32,radius,radius*.8,0,0,tau);c.fill()
  }
 }
 const map=new T.CanvasTexture(img)
 map.name='Bark · damp flutes and lichens'
 map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const mat=new T.MeshLambertMaterial({map,vertexColors:true,emissive:0x1a1021})
 mat.onBeforeCompile=shader=>{
  // A narrow wet rim persists on the darkest arching branches. The bark
  // itself still receives the scene's real directional foliage shadows.
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 wn=inverseTransformDirection(normal,viewMatrix);
   float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
   float incidence=smoothstep(-.36,.75,dot(wn,vec3(.42,.35,-.85)));
   outgoingLight+=rim*incidence*vec3(.31,.088,.031)*smoothstep(.024,.12,diffuseColor.r);
   outgoingLight+=vec3(.009,.002,.009)*max(0.,wn.y);
   #include <opaque_fragment>
  `)
 }
 return mat
}

// UV space has 16 brush shapes. The depth pass uses exactly the same
// transformation and cutouts; the renderer can cache a static shadow map.
const folded=`
 attribute vec4 leafInfo;
 uniform float air;
 vec2 printUV(){return (uv+vec2(mod(leafInfo.w,4.),floor(leafInfo.w*.25)))*.25;}
 vec3 handFold(vec3 p){
  float tip=p.y+.5;
  p.z+=.22*(.25-p.x*p.x)-.182*tip*tip+.107*p.x*tip;
  vec3 anchor=instanceMatrix[3].xyz;
  float phase=anchor.x*.66+anchor.z*.28+anchor.y*.34;
  float swell=sin(air*1.57+phase)+.38*sin(air*2.09+phase*.65);
  float flutter=sin(leafInfo.z+air*3.1+p.x*2.3+tip);
  p.y+=.009*tip*swell;
  p.z+=tip*(.018*swell+.018*flutter)+.012*tip*tip*flutter;
  p.x+=.019*tip*swell;
  return p;
 }
`
function leafPaint(T,map,air){
 const mat=new T.ShaderMaterial({
  name:'Lacquer-red maple · transmitted light and moving air',
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),brush:{value:map},air},
  fog:true,side:T.DoubleSide,
  vertexShader:`
   #include <common>
   #include <fog_pars_vertex>
   ${folded}
   varying vec2 mark;
   varying float face;
   varying vec4 printed;
   void main(){
    mark=printUV();
    vec4 world=modelMatrix*instanceMatrix*vec4(handFold(position),1.);
    vec3 w=world.xyz;
    vec3 toLeaf=normalize(w-cameraPosition);
    face=abs(dot(toLeaf,normalize(instanceMatrix[2].xyz)));
    float ray=clamp(dot(toLeaf,vec3(.42,.35,-.85)),0.,1.);
    float frost=pow(ray,16.);
    float honey=pow(ray,95.);
    float sky=uv.y-.47;
    float pocket=sin(1.27*w.x+.67*w.z-.49*w.y)+.63*sin(.84*w.x-1.11*w.y);
    float heat=leafInfo.x+sky*.082+pocket*.048;
    float light=leafInfo.y+sky*.205+pocket*.068;
    printed=vec4(heat,light,frost,honey);
    vec4 mvPosition=viewMatrix*world;
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }
  `,
  fragmentShader:`
   #include <common>
   #include <fog_pars_fragment>
   uniform sampler2D brush;
   varying vec2 mark;
   varying float face;
   varying vec4 printed;
   void main(){
    vec4 stamp=texture2D(brush,mark);
    if(stamp.a*smoothstep(.021,.183,face)<.306+stamp.r*.10) discard;
    float gold=clamp(printed.x+(stamp.g-.51)*.39+printed.b*.083,0.,1.);
    float k=printed.y+(stamp.r-.5)*.57+printed.z*.16+printed.w*.248;
    // Plum ink -> carmine body -> persimmon and a thin rim of amber.
    vec3 under=mix(vec3(.046,.006,.035),vec3(.176,.021,.023),gold);
    vec3 mid=mix(vec3(.444,.006,.037),vec3(.90,.186,.012),gold);
    vec3 lit=mix(vec3(.989,.047,.012),vec3(1.13,.52,.033),gold);
    vec3 col=mix(under,mid,smoothstep(.08,.56,k));
    col=mix(col,lit,smoothstep(.48,.90,k));
    col=mix(col,vec3(1.1,.638,.127),smoothstep(.90,1.32,k)*.78);
    col+=vec3(.309,.153,.035)*printed.w;
    col=mix(col,vec3(.056,.012,.029),stamp.b*.88);
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
   }
  `
 })
 // WebGLShadowMap also copies map/alphaTest from the visible pass.
 mat.map=map;mat.alphaTest=.372
 const depth=new T.MeshDepthMaterial({
  depthPacking:T.RGBADepthPacking,map,alphaTest:.372,side:T.DoubleSide
 })
 depth.onBeforeCompile=shader=>{
  shader.uniforms.air=air
  shader.vertexShader=folded+shader.vertexShader
   .replace('#include <uv_vertex>','\n#include <uv_vertex>\nvMapUv=printUV();')
   .replace('#include <begin_vertex>','vec3 transformed=handFold(position);')
 }
 return {mat,depth}
}

// x, z, height, trunk radius, lean x/z, crown reach, amber content.
// A few low, horizontal, asymmetric specimen trees dominate each sightline.
// The tunnel opens above the ford; the left ridge is the darker of the two.
const specimens=[
 [-4.65,12.3,8.32,.525,-.17,-.15,3.89,.065],
 [4.38,17.3,8.21,.51,.36,-.13,4.17,.205],
 [-4.46,18.98,8.61,.44,-.71,-.55,3.85,.064],
 [8.46,7.26,5.41,.38,.37,-.34,3.31,.724],
 [-5.74,-5.63,5.89,.47,.18,.47,3.97,.176],
 [8.57,-6.32,5.58,.415,-.14,-.79,3.82,.466],
 [-7.93,8.76,6.36,.425,-.83,-1.02,3.82,.298],
 [-7.67,-13.61,7.37,.47,.15,.44,4.22,.135],
 [10.57,-17.82,6.31,.43,.69,.77,3.74,.132],
 [-9.25,-22.98,6.41,.39,.7,-.6,3.85,.696],
 [3.57,24.48,8.92,.47,-.96,-.31,3.97,.484],
 [-5.17,25.45,7.77,.406,-1.02,-.57,4.17,.167],
 [-13.47,5.32,7.12,.51,1.16,-.9,4.69,.071],
 [12.62,-25.78,5.75,.43,-.5,.42,3.31,.747]
]
// Key branch ends, with heights relative to the foot. Hand-placed to
// make an arch that reads from either bank, not a regular conical tree.
const gestures=[
 [[1.27,3.29,.46],[2.19,5.72,-2.12],[-2.45,3.64,.36],[4.51,6.38,2.97]],
 [[-1.69,4.46,.95],[2.48,3.24,-.45],[-2.56,5.91,-1.48]],
 [[2.81,4.48,-.91],[2.46,3.67,1.07],[-.38,4.06,-3.08]],
 [[-2.78,3.13,1.22],[-.42,2.98,-2.08],[2.48,2.46,-.33]],
 [[3.01,3.33,2.45],[-2.48,2.57,2.21],[2.65,4.07,-.38],[-.88,4.13,3.35]],
 [[-3.94,3.14,.68],[.42,2.81,2.53],[2.86,3.24,-.41]],
 [[-1.49,3.65,-2.88],[1.96,3.65,-1.66]]
]
function plot(env){
 const {seeded,trailDistance,streamCenter,streamWidth}=env,r=seeded(44562)
 const trees=specimens.map(s=>[...s,0])
 function plant(x,z,far){
  if(trailDistance(x,z)<2.65||abs(x)<1.92||abs(z-streamCenter(x))<streamWidth(x)+1.41)return
  if(hypot(x+10.1,z-5.58)<2.55)return
  // Keep the long, open view from the bridge. Lower second-growth trees
  // form two asymmetrical banks instead of repeating in concentric rings.
  if(z< -5&&abs(x-1.2)<6.4+(abs(z)-5)*.244)return
  if(z>0&&x>0&&x<9.1+max(0,18-z)*.21)return
  if(z<12&&z>0&&x<0&&x> -5.3)return
  const gap=far?4.85:3.98
  for(const tree of trees)if(hypot(x-tree[0],z-tree[1])<gap+tree[3])return
  const gold=(.5+.33*cos(x*.307-.15*z)+.17*sin(x*.77+z*.38))**1.37
  const h=(far?6.27:5.14)+r()*(far?6.21:4.01)
  const leanA=r()*tau,leanR=.37+r()*1.03
  const radius=(.03+r()*.018)*h
  // Keep the view over the bridge rail; here, saplings and not mature
  // crowns occupy the illuminated edge of the northern bank.
  if(z<0&&z> -6&&abs(x)<4.6)trees.push([x+1.25,z-.27,3.85,.241,.69,-.05,2.04,.43,1])
  else trees.push([x,z,h,radius,cos(leanA)*leanR,sin(leanA)*leanR,h*.314+1.26,gold,far?2:1])
 }
 for(let i=0;i<650;i++)plant((r()-.5)*44,54*r()-28,false)
 for(let i=0;i<1100;i++){
  let x=(r()-.5)*76,z=77*r()-40
  if(abs(x)>22||z>25||z< -28)plant(x,z,true)
 }
 return trees
}
export function canopy(env){
 const {T,scene,mobile,reduced,ground,block,seeded}=env,V=T.Vector3
 const trees=plot(env),batches=new Map()
 const bark=rainBark(T,seeded),air={value:0}
 const {mat,depth}=leafPaint(T,brushes(T,seeded,mobile),air)
 const A=new V(0,ground(0,22)+1.53,22),S=new V(.42,.35,-.85).normalize()
 const frame=new T.Matrix4(),dim=new V(),cross=new V(),bit=new V(),ray=new V()
 let serial=0,prints=0,tris=0
 function batchFor(x,z,d){
  const name=d===2?'outer '+(x<0?'west':'east')+(z>0?' south':' north'):
   (d===0?'hero ':'grove ')+(z>6?'south':z< -9?'north':'ford')
  if(!batches.has(name))batches.set(name,{
   name,d,p:[],normal:[],color:[],uv:[],idx:[],frames:[],tint:[]
  })
  return batches.get(name)
 }
 for(let id=0;id<trees.length;id++){
  const [x,z,H,R,lx,lz,spread,warmth,d]=trees[id]
  const B=batchFor(x,z,d),y=ground(x,z)
  if(d<2)block(x,z,R*1.24+.16)
  const r=seeded(17820+id*2917),n=()=>r()-.5,near=!d,outer=d===2
  const base=new V(x,y,z),natural=warmth*.08+r()*.21
  const wood=new T.Color(0x795969).lerp(new T.Color(0x986e56),natural)
  if(outer)wood.lerp(new T.Color(0x765571),.42)
  const at=(a,b,c)=>new V(x+a,y+b,z+c)
  // Continuous parallel-transport frames on a tapered centre-line. The
  // uneven flutes widen into the buttress roots instead of tube endcaps.
  function branch(points,radii,sides,seed,flute=0){
   const dir=new V(),u=new V(),v=new V(),radial=new V(),pos=new V()
   let dist=0
   const last=points.length-1,rad0=radii[0],repeat=max(1,Math.round(rad0*5.8))
   const origin=B.p.length/3
   for(let k=0;k<points.length;k++){
    const point=points[k],radius=radii[k],frac=k/last
    const lo=max(0,k-1),hi=min(last,k+1)
    if(k)dist+=point.distanceTo(points[k-1])
    dir.subVectors(points[hi],points[lo])
    const slope=(radii[hi]-radii[lo])/max(.001,dir.length())
    dir.normalize()
    if(!k){if(abs(dir.x)>.92)u.set(0,0,1);else u.set(1,0,0)}
    u.addScaledVector(dir,-u.dot(dir)).normalize();v.crossVectors(dir,u)
    const damp=.68+.32*cap((point.y-y+.09)/.84)
    for(let j=0;j<=sides;j++){
     const angle=tau*j/sides,twist=angle+frac*.26
     const ridge=sin(5*twist+seed)+.63*cos(3*twist-1.86*frac)
     const drag=1+ridge*(.04+flute*.112*exp(-frac*9))+.024*cos(twist*7+frac*3)
     radial.copy(u).multiplyScalar(cos(angle)).addScaledVector(v,sin(angle))
     pos.copy(point).addScaledVector(radial,radius*drag)
     B.p.push(pos.x,pos.y,pos.z)
     radial.addScaledVector(dir,-slope*.89).normalize()
     B.normal.push(radial.x,radial.y,radial.z)
     const value=(.79+ridge*.113+cos(3*twist+.5)*.09)*damp
     B.color.push(wood.r*value,wood.g*value,wood.b*value)
     B.uv.push(j/sides*repeat+seed,dist*(.5/max(.59,rad0*2))+.09*seed)
     if(k&&j){
      const a=origin+(k-1)*(sides+1)+j-1,b=a+sides+1
      B.idx.push(a,a+1,b,a+1,b+1,b)
     }
    }
   }
  }
  // Sparse airy branchlets and opaque core use one instanced mesh; cards
  // are rolled in 3-space and folded, never rotated to face the camera.
  function frond(center,az,elev,roll,w,h,row,k,heat){
   const variant=floor(r()*4)+4*row,phase=r()*tau
   ++serial
   if(mobile&&((row>1&&serial%3===0)||(d&&row>0&&serial%5===0)))return
   // A real break in the tree line admits one held shaft of sunshine.
   ray.subVectors(center,A)
   const t=ray.dot(S)
   if(t>0&&t<24&&ray.addScaledVector(S,-t).length()<.32+.045*t+.43*max(w,h))return
   dim.set(cos(az)*cos(elev),sin(elev),sin(az)*cos(elev))
   bit.set(-sin(az),0,cos(az)).applyAxisAngle(dim,roll)
   cross.crossVectors(bit,dim)
   frame.makeBasis(bit.multiplyScalar(w),dim.multiplyScalar(h),cross.multiplyScalar(h)).setPosition(center)
   frame.toArray(B.frames,B.frames.length)
   B.tint.push(heat,k,phase,variant)
  }
  function crown(end,az,scale,light,heat,partial=false){
   const count=partial?2:outer?4:5
   const arm=scale*(outer?1.46:1)
   const canvas=arm*(partial?1.15:1.626)
   for(let j=0;j<count;j++){
    const a=az+j*2.39+n()*.48,radius=arm*(partial?.29:.42)*r()
    const center=new V(end.x+cos(a)*radius,end.y+n()*.46*arm,end.z+sin(a)*radius)
    const span=canvas*(.86+.36*r())
    // Painterly swathes clear of the dark, low filigree of branches.
    frond(center,a,.238+r()*.948,n()*1.04,span*1.084,span*(.79+.33*r()),0,
     light+n()*.216+.196*(center.y-end.y),heat+n()*.17)
   }
  }
  // The bark widens on a sloping cutbank; actual roots sample the same
  // height function as the character and dive into the earth at the toes.
  if(!outer){
   const count=near?8:4
   for(let j=0;j<count;j++){
    const a=tau*(j+n()*.57)/count,extent=R*(2.13+r()*1.54)
    const h=R*(.73+r()*.51),bend=n()*.56
    const roots=[.15,.43,.7,1].map((f,k)=>{
     const rad=a+bend*f,X=x+extent*cos(rad)*f,Z=z+extent*sin(rad)*f
     return new V(X,ground(X,Z)+[.88*h,.28*h,.084*h,-.09][k],Z)
    })
    branch(roots,[R*.48,R*.392,R*.204,.015],near?7:4,a)
   }
  }
  const bendX=n()*H*.12,bendZ=n()*H*.132,phase=r()*tau
  const trunk=[-.041,.059,.178,.299,.433,.56,.701,.814,.912].map((f,k)=>{
   const bend=sin(f*7)*.79,slide=sin(f*9+phase)*cap(f*4)
   const dx=f*lx+bend*bendX+slide*H*.047, dz=f*lz+bend*bendZ-slide*H*.031
   return at(dx,f*H,dz)
  })
  const radii=[1.49,1.21,1,.94,.803,.592,.404,.207,.031].map(v=>v*R)
  branch(trunk,radii,outer?5:near?18:8,phase,1)
  const twigs=near?(gestures[id]?11:9):outer?5:7
  const acc=outer?1.13:1
  for(let j=0;j<twigs;j++){
   const frac=j/(twigs-1)
   const hand=gestures[id]?.[j],rootIndex=2+floor((twigs===5?4.63:4.89)*frac)
   const start=trunk[rootIndex]
   let angle=phase+j*2.399+n()*.68
   const reach=spread*(.73+r()*.36)*(1-.39*frac)
   let tip=hand?at(...hand):at(
    lx*frac+cos(angle)*reach,H*(.431+.485*frac+n()*.107),lz*frac+sin(angle)*reach
   )
   angle=Math.atan2(tip.z-start.z,tip.x-start.x)
   const target=tip.clone().sub(start)
   const len=target.length(),side=new V(-sin(angle),0,cos(angle))
   const arc=n()*.197*len
   const knots=outer?[0,.31,.69,1]:[0,.176,.352,.57,.79,1]
   const points=knots.map((f,i)=>{
    const p=start.clone().addScaledVector(target,f).addScaledVector(side,sin(f*PI)*(arc+n()*.108*len))
    p.y+=sin(f*PI)*(.07+.057*len*cos(f*4.9)+n()*.114*len)
    return p
   })
   const width=radii[rootIndex]*(.42+.11*r())*(hand?1.15:1)
   branch(points,(outer?[1,.65,.32,.055]:[1,.84,.62,.411,.203,.04]).map(k=>k*width),
    outer?4:near?8:5,angle)
   const heat=warmth+n()*.22
   const size=cap(spread*.396,.97,2.04)*(.87+r()*.26)*acc
   const light=.33+.344*frac+(.42*cos(angle)-.85*sin(angle))*.159+n()*.121
   crown(tip,angle,size,light,heat)
   if(outer)continue
   // Alternate lateral shoots along the long limbs; a few are bare. The
   // overhanging fine tips change silhouette in front of the gold sky.
   const lateral=near?3:1
   for(let j=0;j<lateral;j++){
    const sign=j%2?1:-1,az=angle+sign*(.61+r()*.901)
    const axis=points[2+j]
    const reach=(.67+r()*.72)*size
    const lift=.055+r()*.82
    const end=axis.clone().add(new V(cos(az)*reach,lift,sin(az)*reach))
    const fork=axis.clone().lerp(end,.41).add(new V(n()*.24,.118+n()*.27,n()*.25))
    const elbow=fork.clone().lerp(end,.56).add(new V(n()*.18,n()*.132,n()*.19))
    const w=.276*width*(1-j*.19)
    branch([axis,fork,elbow,end],[w,w*.772,w*.37,.0056],near?5:4,angle)
    const mass=size*(.85+r()*.266),shade=light+n()*.138-.043
    if(j<2)crown(end,az,mass,shade,heat,true)
    const fans=near?4:2
    for(let f=0;f<fans;f++){
     const a=az+f*2.36+phase+n()*.45
     const hang=.285+n()*1.22
     const edge=f===0?elbow:end
     const center=edge.clone().add(new V(cos(a)*.24*mass,sin(hang)*.31*mass,sin(a)*.24*mass))
     frond(center,a,hang,n()*1.08,mass*1.13,mass*.92,1,shade+n()*.249,heat+n()*.155)
    }
    if(!near||frac>.79)continue
    for(let s=0;s<2;s++){
     const a=az+n()*2.26
     const from=s?end:elbow
     const to=from.clone().add(new V(cos(a)*.78,n()*.466,sin(a)*.78))
     const mid=from.clone().lerp(to,.59).add(new V(n()*.163,.061,n()*.167))
     branch([from,mid,to],[.018,.012,.003],4,az)
     for(let q=0;q<3;q++){
      const a1=a+n()*1.68,drop=n()*1.27-.33
      const length=.52+r()*.51
      const center=(q===2?mid:to).clone().add(new V(
       cos(a1)*cos(drop),sin(drop),sin(a1)*cos(drop)
      ).multiplyScalar(.395*length))
      frond(center,a1,drop,n()*1.53,length*1.043,length,q===2?3:2,shade+n()*.28,heat+n()*.22)
     }
    }
   }
  }
  crown(trunk[8],phase,spread*.466,.713+n()*.123,warmth)
 }
 for(const b of batches.values()){
  const shadow=b.d!==2
  const woodG=new T.BufferGeometry()
  for(const [key,v,n] of [['position',b.p,3],['normal',b.normal,3],['color',b.color,3],['uv',b.uv,2]]){
   woodG.setAttribute(key,new T.Float32BufferAttribute(v,n))
  }
  woodG.setIndex(b.idx)
  const trunk=new T.Mesh(woodG,bark)
  trunk.name='Maple · rain-etched limbs · '+b.name
  trunk.castShadow=shadow;trunk.receiveShadow=shadow
  scene.add(trunk)
  const count=b.tint.length/4
  const segments=b.d===2?1:2
  const geo=new T.PlaneGeometry(1,1,segments,segments)
  geo.setAttribute('leafInfo',new T.InstancedBufferAttribute(new Float32Array(b.tint),4))
  const leaves=new T.InstancedMesh(geo,mat,count)
  leaves.instanceMatrix.array.set(b.frames);leaves.instanceMatrix.needsUpdate=true
  leaves.name='Maple · folded five-lobe sprays · '+b.name
  leaves.castShadow=shadow;leaves.customDepthMaterial=depth
  leaves.computeBoundingSphere();leaves.boundingSphere.radius+=.56
  scene.add(leaves)
  prints+=count;tris+=b.idx.length/3+count*segments*segments*2
 }
 scene.userData.maples={trees:trees.length,hero:specimens.length,prints,tris,batches:batches.size}
 return t=>{if(!reduced)air.value=t}
}
