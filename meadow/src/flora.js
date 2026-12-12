// Wild botanical drifts. All profiles, petals and insect wings are geometry;
// this scene makes no texture request and has no camera-facing flower cards.
import { waterDistance,bridges,river,breadth } from './layout.js'

const {sin,cos,PI,abs,sqrt,min,max,pow,floor,hypot,exp}=Math, TAU=2*PI
function random(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
const clamp=x=>max(0,min(1,x)),mix=(a,b,k)=>a+(b-a)*k
const ramp=(a,b,v)=>{let t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
const shade=(a,k)=>[a[0]*k,a[1]*k,a[2]*k]
const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
const saturation={}
function rgb(c){
 if(Array.isArray(c))return c
 return saturation[c]??=( [c>>16,(c>>8)&255,c&255].map(n=>{n/=255;return n<.04045?n/12.92:((n+.055)/1.055)**2.4}) )
}

// Small indexed surface compiler. Each blade has anchored roots, increasing
// flexibility toward its tip, and a local pigment wash along the midrib.
function surfaces(T,seed){
 const P=[],C=[],I=[],F=[],rnd=random(seed)
 function p(x,y,z,c,k=1,b=0){
  P.push(x,y,z);C.push(...shade(rgb(c),k));F.push(b)
  return P.length/3-1
 }
 function sheet(m,n,fn){
  const a=P.length/3
  for(let j=0;j<=m;j++)for(let k=0;k<=n;k++)fn(j/m,k/n,j,k)
  for(let j=0;j<m;j++)for(let k=0;k<n;k++){
   const i=a+(n+1)*j+k,r=i+n+1
   I.push(i,i+1,r,r,i+1,r+1)
  }
 }
 function ball(center,rx,ry,rz,c,rings=4,steps=8,light=0){
  sheet(rings,steps,(u,v)=>{
   const a=(u-.5)*PI,lat=cos(a),long=TAU*v
   center(rx*lat*cos(long),ry*sin(a),rz*lat*sin(long),c,.71+.32*u+.13*sin(long+.59)*lat,light)
  })
 }
 function tube(at,width,c,n=5,steps=4){
  sheet(steps,n,(u,v)=>{
   const [x,y,z]=at(u),r=width*(1-u*.46),a=v*TAU
   p(x+r*cos(a),y,z+r*sin(a),c,(.62+u*.4)*(.92+.16*cos(a+.55)))
  })
 }
 function leaf(root,a,len,w,lift,bow,base,tip,m=5,n=2,curl=.13){
  const [x,y,z]=root,ca=cos(a),sa=sin(a)
  sheet(m,n,(u,v)=>{
   const side=v*2-1,d=len*u,flute=sin(u*PI)
   const b=w*side*(.03+pow(max(0,flute),.69))*(1.18-.46*u)+u*u*len*curl
   const droop=bow*sin(u*PI*.93)-.073*w*abs(side)
   p(x+d*ca-b*sa,y+lift*u+droop+.36*w*abs(side)*flute,z+d*sa+b*ca,blend(rgb(base),rgb(tip),.12+u*.88),(1.06-.19*abs(side))*(1-.05*sin(31*u+side)*flute))
  })
 }
 function get(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(P,3))
  g.setAttribute('color',new T.Float32BufferAttribute(C,3))
  g.setAttribute('resin',new T.Float32BufferAttribute(F,1))
  g.setIndex(I);g.computeVertexNormals()
  return g
 }
 return {p,sheet,ball,tube,leaf,get,rnd,tri:(a,b,c)=>I.push(a,b,c)}
}
const species=[
 // The hue of the throat, outer petal, its highlight, floret and pollen.
 [0xffbc35,0xfff9e6,0xfffefa,0xd66c0f,0xffda42,11],
 [0xe86c0c,0xffbd12,0xffef69,0x803315,0xf8a41a,8],
 [0x4b182d,0xea4731,0xff8252,0x371f32,0xffbe4c,5],
 [0xf7e2a9,0x5262d7,0x90c8ff,0x303f94,0xffdd78,6],
 [0x4e3387,0x9160dd,0xe4bfef,0x632c8d,0xffe694,6],
]
function herb(T,family,level){
 const {p,sheet,tube,leaf,ball,tri,get,rnd}=surfaces(T,1021+family*883)
 const [base,tip,rim,heart,spot,count]=species[family]
 const dx=family===4?.079:family===3?-.085:.062,stalk=s=>[dx*(.6*s+.4*s*s),s*.51-.032,.041*sin(s*2.34)]
 const spread=[.121,.136,.151,.129,.097][family]*(level===0?1.34:1)
 const [cx,cy,cz]=stalk(1),tilt=.31+family*.065,cr=cos(tilt),sr=sin(tilt)
 const bloom=(x,y,z,c,s=1,b=.2)=>p(cx+x,cy+y*cr-z*sr,cz+z*cr+y*sr,c,s,b)
 if(level===0){
  // A floret with a slightly drooped, non-planar silhouette in the distance.
  // The stalk is a real triangular veil in only the farther distance pass.
  const stem=0x4f8b33
  let i=p(-.017,-.06,0,stem),j=p(.015,.01,.004,stem),l=p(cx,cy,cz,0x789f3b);tri(i,j,l)
  if(family===4){
   const a=p(cx-.085,.44,.01,tip),b=p(cx+.07,.46,0,tip),t=p(cx,.77,.01,rim)
   tri(a,b,t)
   tri(p(cx,.46,.08,tip),p(cx,.46,-.08,tip),t)
   return get()
  }
  const top=bloom(0,.033,0,rmix(spot,tip,.72)),id=[]
  for(let k=0;k<6;k++)id.push(bloom(cos(TAU*k/6)*spread,k%2?.012:.031,sin(TAU*k/6)*spread,k%2?rmix(tip,rim,.34):tip))
  for(let k=0;k<6;k++)tri(top,id[k],id[(k+1)%6]);return get()
 }
 const close=level===2
 if(close)tube(stalk,.010,0x6c9f39,4,4)
 else {
  const a=stalk(0),b=stalk(.56),c=stalk(1)
  for(let n=0;n<2;n++){
   let q=0
   for(let [x,y,z] of [a,b,c]){
    const j=p(x-(n?0:.012),y,z-(n?.012:0),0x609633),k=p(x+(n?0:.012),y,z+(n?.012:0),0x7aa037)
    if(q) {tri(q-1,j,q);tri(q,j,k)}
    q=k
   }
  }
 }
 for(let k=0;k<(close?4:2);k++){
  const u=.14+k*.147,root=stalk(u),a=k*2.41+family*.72
  if(close)leaf(root,a,.165-.018*k,.044-.003*k,.05+.013*k,.063,0x336d29,0x9dce43,3,2)
  else {
   const [x,y,z]=root
   const b=p(x,y,z,0x32672a),v=p(x+.081*cos(a)-.057*sin(a),y+.083,z+.08*sin(a)+.057*cos(a),0x65a336)
   tri(b,v,p(x+.184*cos(a),y+.13,z+.184*sin(a),0x9fc644))
  }
 }
 if(family===4){
  const N=close?13:8
  for(let j=0;j<N;j++){
   const t=j/N,a=j*2.40,ca=cos(a),sa=sin(a),h=.45+.27*t,rad=.065*(1-t*.68)
   const row=(x,y,z,c,e=1)=>
    p(cx+(rad+x)*ca-z*sa,h+y,cz+(rad+x)*sa+z*ca,c,e,.25)
   const root=row(-rad,-.036,0,base),l=row(.01,0,-.046,tip),r=row(.01,0,.046,tip),t1=row(rad*.4,.053,.005,rim)
   tri(root,l,r);tri(l,r,t1)
   if(close){
    const nose=row(rad*.61,.008,0,0xfff3cb)
    tri(l,nose,t1);tri(nose,r,t1)
    tri(root,nose,l);tri(root,r,nose)
   }
  }
  return get()
 }
 const amplitude=family===2?.073:.031
 for(let j=0;j<count;j++){
  const alpha=j*TAU/count,reach=spread*(.89+rnd()*.22),bias=.42+rnd()*.65
  const kink=family<2?.73:family===2?.93:.76
  const width=PI/count*kink,head=(j%2)*.009
  if(close)sheet(4,2,(u,v)=>{
   const s=2*v-1,a=alpha+width*s*(.69+.38*sin(u*PI))+.13*u
   const h=amplitude*(1.46*u-u*u*.6)*bias+head+.015*s*s*u-.008*s+.011*sin(PI*u)
   const r=reach*(.16+.84*u)*(1-.125*pow(abs(s),1.6)*u)
   const color=blend(rmix(base,tip,ramp(0,.65,u)),rgb(rim),ramp(.53,1,u)*(.78-.31*s))
   bloom(cos(a)*r,h,sin(a)*r,color,(.83+.17*u)*(1.063-.12*abs(s)),.31)
  })
  else{
   const root=bloom(0,0,0,base)
   const left=bloom(reach*cos(alpha-width)*.8,amplitude*.61+head,reach*sin(alpha-width)*.8,tip)
   const right=bloom(reach*cos(alpha+width)*.84,amplitude*.77+head,reach*sin(alpha+width)*.84,tip)
   const edge=bloom(reach*cos(alpha),amplitude*.65+head,reach*sin(alpha),rim)
   tri(root,left,right);tri(edge,left,right)
  }
 }
 if(close){
  ball(bloom,.036,.037,.036,heart,3,6,.16)
  for(let j=0;j<9;j++){
   const a=j*TAU/9,x=.028*cos(a),z=.028*sin(a)
   tri(bloom(x-.008,.026,z,spot),bloom(x+.009,.026,z,spot),bloom(x,.046,z+.004,0xffe793))
  }
 }else {
  const t=bloom(0,.036,0,spot)
  const list=Array.from({length:5},(_,i)=>bloom(.04*cos(i*1.257),.015,.04*sin(i*1.257),heart))
  for(let k=0;k<5;k++)tri(t,list[k],list[(k+1)%5])
 }
 return get()
}
function rmix(a,b,t){return blend(rgb(a),rgb(b),t)}

// Bell of dawn: a ribbed, five-lobed corolla, held above a fan of leaves.
// The palest central star is drawn in the pigment, not a texture or light.
function trumpet(T,gold,detail){
 const {p,sheet,ball,tube,leaf,get,rnd}=surfaces(T,536)
 const stalk=u=>[.104*u*u+.054*sin(u*PI),.795*u-.068,.115*pow(u,3)]
 tube(stalk,.037,0x498643,detail?7:4,detail?9:4)
 const leafN=detail?10:6
 for(let j=0;j<leafN;j++){
  const a=j*2.405+.8,u=.08+j/leafN*.62
  const root=stalk(u),w=.118+.106*rnd(),len=.48+rnd()*.23-u*.18
  const lift=.138+.26*u,bow=.146+rnd()*.068
  const ca=cos(a),sa=sin(a)
  leaf(root,a,len,w,lift,bow,0x124f36,j%2?0x96c736:0x58bb59,detail?8:4,detail?6:2)
  if(detail){
   // A separate center vein, tapering away into the tip.
   sheet(7,1,(t,v)=>{
    const d=t*len*.92,o=t*t*len*.105+(v-.5)*.018*(1.1-t)
    p(root[0]+d*ca-o*sa,root[1]+lift*t*.92+bow*sin(t*.92*PI*.93)+.007,root[2]+d*sa+o*ca,0xacdc68,.79+.21*t)
   })
  }
 }
 const [x,y,z]=stalk(1),tilt=gold?.51:.745,ca=cos(tilt),sa=sin(tilt)
 const vtx=(u,h,v,c,k=1,r=0)=>p(x+u,y+ca*h-sa*v,z+sa*h+ca*v,c,k,r)
 const colors=(gold?[0xb43813,0xf18c0c,0xffc624,0xfff666,0xffffdc]:[0x394ba2,0x4957c1,0x168deb,0x5fded4,0xd5f4ff]).map(rgb)
 const radius=.51,fold=[],drops=[]
 sheet(detail?12:5,detail?80:20,(u,v,j,k)=>{
  const a=TAU*v,scallop=cos(5*a+.67*u),suture=pow(max(0,-scallop),3)
  const edge=.97+.11*scallop-.053*suture+.027*sin(a*3+5*u)
  const d=radius*(.088+(.46*u+.49*pow(u,2.75))*edge)
  const cup=.014+.475*sin(u*1.676)+u*(.053*scallop+.023*sin(a*3))-.104*pow(u,7.4)
  const t=u+.07*scallop-.026*sin(a*11+u)+.016*cos(40*a+.9*u)
  let pigment=blend(colors[0],colors[1],ramp(.14,.36,t))
  pigment=blend(pigment,colors[2],ramp(.20,.73,t))
  pigment=blend(pigment,colors[3],ramp(.54,.96,t)*(.82-.26*suture))
  const star=ramp(.64,.99,scallop)*ramp(.927,.1,u)
  pigment=blend(pigment,colors[4],max(.72*star,.88*ramp(.948,1,u)))
  const dryBrush=.049*sin(25*a-4*u)*sin(PI*u)
  const px=cos(a)*d,pz=sin(a)*d
  const i=vtx(px,cup,pz,pigment,.94+.071*sin(a*2-.52)+dryBrush-.071*suture,.41+.36*star)
  // Fold the lip over the throat after dark. Petals, veins and water beads
  // share an anchor, so there are no detached highlights as the bell closes.
  const dr=-.42*u*u,dh=(.18-.053*scallop)*u*u
  const shift=[px*dr,ca*dh-sa*pz*dr,sa*dh+ca*pz*dr]
  fold.push([i,shift,u*cos(a),u*sin(a)])
  if(detail&&((j===10&&k===14)||(j===11&&k===11)||(j===10&&k===46)||(j===9&&k===28))){
   drops.push({px,pz,cup,shift,r:k===14?.019:k===46?.015:.009,col:pigment})
  }
 })
 for(const {px,pz,cup,shift,r,col} of drops){
  const glass=blend(col,rgb(0xb8faff),.28)
  const bead=(u,h,v,c,k)=>fold.push([vtx(px+u,cup+h+.36*r,pz+v,c,k,.63),shift,0,0])
  ball((u,h,v,c,k)=>bead(u,h,v,c,k*(1.05-.51*h/r)),r,r*.75,r,glass,4,8)
  ball((u,h,v,c,k)=>bead(u-r*.28,h+r*.565,v+r*.27,c,1.7),r*.32,r*.24,r*.32,0xf4feff,3,5)
 }
 // Flattering raised stamens; tips hold a little light at night.
 for(let i=0;i<(detail?7:4);i++){
  const a=i*TAU/7,r=.083+rnd()*.039,h=.326+rnd()*.12,sa=sin(a),ca=cos(a)
  sheet(detail?4:1,detail?5:3,(t,s)=>{
   const b=s*TAU,q=.012*(1-t*.43),d=r*pow(t,1.4)
   vtx(d*ca+cos(b)*q,.084+(h-.075)*t,d*sa+sin(b)*q,0xffc437,.8+t*.32,.62)
  })
  ball((x,y,z,c,k)=>vtx(x+ca*r,y+h+.015,z+sa*r,c,k,.94),.029,.048,.03,i%2?0xffec64:0xffbf26,detail?4:2,detail?7:4)
 }
 if(detail){
  // The adjacent still-closed flower has its own stem and five sepals.
  const boom=t=>[-.24*t-.21*sin(t*1.52),.15+.48*t,-.054-.144*t]
  tube(boom,.015,0x529543,6,6)
  const [x,y,z]=boom(1)
  sheet(7,18,(u,v)=>{
   const a=TAU*v,d=.1*(.12+pow(max(0,sin(u*PI)),.73))*(1+.087*sin(5*a+3*u))
   p(x+d*cos(a)-.12*u,y+.29*u,z+d*sin(a),blend(rgb(0x658a31),colors[2],ramp(.18,.69,u)),.76+u*.32,.18)
  })
 }
 const geometry=get(),n=geometry.attributes.position.count
 const close=new T.BufferAttribute(new Float32Array(n*3),3)
 const print=new T.BufferAttribute(new Float32Array(n*2),2)
 for(const [i,shift,u,v] of fold){close.setXYZ(i,...shift);print.setXY(i,u,v)}
 geometry.setAttribute('fold',close);geometry.setAttribute('ink',print)
 return geometry
}

function blades(T,high,rush){
 const {p,sheet,tri,get,rnd}=surfaces(T,1996)
 const n=(rush?5:4)+(high?4:0)
 for(let i=0;i<n;i++){
  const a=i*2.42+.28*rnd(),ca=cos(a),sa=sin(a)
  const r=rnd()*.117,d=.034+rnd()*.164
  const height=(.135+rnd()*.17)*(rush?2.23:1),o=.048+rnd()*.047
  const root=rush?0x28694b:0x467531,top=rush?0xa4c656:i%2?0xbfdb55:0xe6eb71
  const light=.77+.28*rnd()
  if(high){
   sheet(3,1,(u,v)=>{
    const side=(v-.5)*o*(1.02-pow(u,1.48))*(rush?.65:.83),b=r+d*pow(u,2.6)
    p(b*ca-side*sa-.077+.08*u*u,-.047+u*height,b*sa+side*ca+.022*sin(3*u),rmix(root,top,u),light)
   })
  }else {
   const s=o*.54
   tri(p(r*ca-s*sa-.072,-.044,r*sa+s*ca,root,light),p(r*ca+s*sa-.072,-.044,r*sa-s*ca,root,light),p((r+d)*ca,height-.047,(r+d)*sa,top,light))
  }
 }
 return get()
}
function plantain(T,fancy){
 const {leaf,get,rnd}=surfaces(T,175)
 for(let i=0;i<(fancy?11:7);i++){
  const a=i*2.411+.41*rnd()
  leaf([0,-.064,0],a,.29+.21*rnd(),.071+.049*rnd(),.095+.32*rnd(),.122+.16*rnd(),0x1e503a,i%2?0x9ecf57:0x6bbf5a,fancy?6:3,fancy?4:2,.26)
 }
 return get()
}
function fieldMaterial(T,clock,corolla=false){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 if(corolla)m.defines={COROLLA:1}
 m.customProgramCacheKey=()=> 'meadow-botanical-4'+corolla
 m.onBeforeCompile=sh=>{
  sh.uniforms.floraTime=clock.t;sh.uniforms.floraNight=clock.night
  sh.uniforms.traveler=clock.traveler
  sh.vertexShader=`
    uniform float floraTime,floraNight;
    uniform vec2 traveler;
    attribute float resin;
    varying float vResin;
    #ifdef COROLLA
     attribute vec3 fold;
     attribute vec2 ink;
     varying vec2 vInk;
    #endif
    `+sh.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vResin=resin;
    vec3 base=instanceMatrix[3].xyz;
    #ifdef COROLLA
     vInk=ink;
     transformed+=smoothstep(.25,1.,floraNight)*fold;
    #endif
    if(resin>.12&&resin<.33)
     transformed.xz*=1.+.48*smoothstep(11.,43.,length(cameraPosition.xz-base.xz));
    float gust=sin(base.z*.48+base.x*.395-floraTime*1.64);
    float shift=sin(base.z*2.16+base.x*.65-floraTime*2.27);
    float h=max(.0,transformed.y);
    vec3 breeze=vec3(1.,-.088,.25)*(.046*gust+.018*shift+.029)*h*min(1.,h*2.3+.13);
    vec2 away=base.xz-traveler;
    float d2=dot(away,away);
    if(d2<1.)breeze.xz+=.22*h*away*inversesqrt(max(.029,d2))*(1.-smoothstep(.08,1.,d2));
    transformed+=vec3(dot(instanceMatrix[0].xyz,breeze),-.035*h,dot(instanceMatrix[2].xyz,breeze));
   `)
  sh.fragmentShader=`
    uniform float floraNight;
    varying float vResin;
    #ifdef COROLLA
     varying vec2 vInk;
    #endif
    `+sh.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    // Thin petals and grasses transmit a portion of the light from above;
    // this keeps backlit blossoms from looking like small plastic plates.
    vec3 up=mat3(viewMatrix)*vec3(0.,1.,0.);
    normal=normalize(normal+up*(.48+.44*max(.0,-dot(normal,up))));
   `).replace('#include <opaque_fragment>',`
    vec3 c=diffuseColor.rgb;
    outgoingLight+=c*(.036+.11*vResin+floraNight*(.051+vResin*.53));
    #ifdef COROLLA
     float r=length(vInk);
     float closeUp=1.-smoothstep(.017,.053,fwidth(r));
     if(r>.1){
      // Deliberately irregular, brushed radial fibres. The angular
      // harmonics close across the seam; fade before subpixel shimmer.
      float angle=atan(vInk.y,vInk.x);
      float lobe=angle*5.+.67*r;
      float trace=angle*45.+3.*sin(lobe)+5.4*r+sin(13.*angle-4.*r);
      float veins=pow(max(0.,cos(trace)),5.)+.44*pow(max(0.,cos(2.*trace-3.*r)),6.);
      float paper=sin(angle*85.-4.*r+2.*sin(13.*angle+6.*r));
      float lip=smoothstep(.975,.996,r);
      float under=smoothstep(.33,.66,r)*(1.-smoothstep(.83,.996,r));
      outgoingLight*=1.+closeUp*under*(.044*paper-.155*veins);
      outgoingLight+=vec3(.18,.23,.19)*lip*closeUp;
     }
    #endif
    #include <opaque_fragment>
   `)
 }
 return m
}
export function init(env){
 return botanicalField(env)
}

// Alternating hot and cool stretches are set by landmarks, not by random
// independent rainbow colours. Sparse grass islands are as important as bloom.
function habitat(x,z){
 const bend=x+2.51*sin(z*.215+x*.087)+1.3*cos(z*.28-.7*x*.18)
 const t=z+1.38*sin(x*.41-z*.10)+.94*sin(x*.62+z*.314)
 const grad=sin(bend*.41+t*.221)+.75*cos(t*.42-.32*bend)+.36*sin(x*1.8+z*1.15)
 let kind=sin(.266*bend+.172*t)+.68*cos(.19*t-.068*bend)
 let id=kind<-.71?3:kind<-.17?0:kind<.20?4:kind<.83?1:2
 // The early path crosses an orange drift, then delphiniums and white stars.
 if(abs(x+1)<10&&z>7&&z<24){
  const k=x+.35*(18-z)+.68*sin(z*1.672+x*.57)
  id=k<-5.9?1:k<-3.7?0:k<1.8?3:k<4.2?1:2
 }
 if(hypot(x-36,z+32)<11)id=cos(.68*bend-.29*z)>.1?0:1
 if(hypot(x+20,z+12)<11)id=sin(.52*bend-.53*z)>.23?4:3
 if(z>32)id=cos(z*.23+.19*bend)>.48?0:2
 return {id,grad}
}
function scatter(env){
 const {ground,path,clear}=env,rnd=random(673),r=(a,b)=>mix(a,b,rnd())
 const groups=new Map(),heroes=[],perch=[]
 const size=5,decks=bridges.map(([,z])=>[river(z),z,breadth(z)+2.87])
 function plant(id,x,z,s,a=TAU*rnd(),lit=.84+rnd()*.27){
  // The curved footpath is narrower than a bridge. Keep blades clear of
  // the actual outer planks, preserving the same seed for the next plant.
  const shift=rnd(),sub=rnd()
  if(id<8&&x<0&&decks.some(([u,w,r])=>abs(z-w)<1.81&&abs(x-u)<r))return
  const q=floor(x/size),b=floor(z/size),key=(q+20)*50+b+20
  let cluster=groups.get(key)
  if(!cluster)groups.set(key,cluster={x:(q+.5)*size,z:(b+.5)*size,lo:999,hi:-999,items:[]})
  const y=ground(x,z)
  cluster.lo=min(cluster.lo,y);cluster.hi=max(cluster.hi,y+s)
  const v={id,x,y,z,s,c:s*cos(a),d:s*sin(a),light:lit,shift,sub}
  cluster.items.push(v)
  return v
 }
 function site(x,z){
  for(let i=0;i<72;i++){
   const a=i*2.4,q=.34*sqrt(i)
   const tx=x+q*cos(a),tz=z+q*sin(a)
   if(clear(tx,tz,.25))continue
   // Keep the grassland lookout clear even when a tree displaces this clump.
   if((tx-5)**2+(tz+38.64)**2<8)continue
   if(heroes.some(v=>(v.x-tx)**2+(v.z-tz)**2<1.05))continue
   return [tx,tz]
  }
 }
 const flowers=[
  // Upper petals catch the light in the two lower corners of the arrival vista.
  [-4.44,18.86,1.29,1,.52],[4.44,17.18,1.31,0,-.62],[-1.14,13.8,1.02,0,-.1],
  [-7.52,9.84,1.42,1,.6],[-.54,7.36,1.25,0,-.44],[-7.56,2.85,1.16,0,.26],
  [11,-5.48,1.05,1,-.6],[5.88,-13.94,1.03,0,1.33],[14.28,-19.2,1.35,1,2.84],
  [20,2,1.24,0,1.89],[32,18.47,1.22,0,.52],[39.43,31.21,1.37,1,3.32],
  [31.1,-25.7,1.27,1,2.59],[39,-33.27,1.46,0,-1.1],[2.4,-40.8,1.19,1,.83],
  [-13,10.07,1.24,0,-.54],[-23,-4,1.18,1,1.08],[-35,14,1.36,0,1.6],
  [-45,-8.38,1.57,1,1.23],[-19.1,35,1.49,1,-.2],[-3,41,1.4,0,1.2],[-5,-28,1.14,1,.1],
  [-11.62,37.43,1.27,0,-2.4]
 ]
 for(const [x,z,s,g,a] of flowers){
  const pt=site(x,z);if(!pt)continue
  const [cx,cz]=pt
  const v=plant(8+g,cx,cz,s,a,1.02)
  heroes.push(v);perch.push(v)
  for(let i=0;i<2;i++){
   const b=a+1.6+1.9*i,tx=cx+sin(b)*s*.67,tz=cz+cos(b)*s*.67
   if(!clear(tx,tz,.12))plant(8+g,tx,tz,s*(i===0?.64:.47),a+r(-.84,.55))
  }
 }
 // Thickets are sampled in softly displaced strata. clear() includes the
 // bridge approaches, walking splines, the characters and the doorway pads.
 for(let j=0;j<272;j++)for(let i=0;i<272;i++){
  let x=-58+(i+rnd())*.425,z=-58+(j+rnd())*.425
  const d=path(x,z),edge=1-ramp(1.65,4.9,d)
  if(d<1.08)continue
  let {id,grad}=habitat(x,z)
  let amount=.075+.55*ramp(-.39,1.67,grad)+.21*edge
  if(z>4.4&&z<23&&abs(x)<11)amount+=.18*edge+.13
  if(z<7&&z>-22&&x<20&&x>-13){
   const fold=z+.21*x+1.9*sin(.28*x+.34*z)
   const band=ramp(.12,.785,sin(fold*.86))
   amount+=.39*band+.07
   if(band>.53)id=fold>2?0:fold>-4?1:fold>-12?2:3
  }
  if(rnd()>amount||clear(x,z,.019))continue
  const pick=rnd()>.87?(rnd()<.58?0:id===1?2:id===2?1:4):id
  const scale=r(.57,1.18)*(.81+.13*ramp(1,2,d)+.18*ramp(-1.58,1.68,grad))*(z<6&&z>-20&&x>0&&x<23?1.18:1.)
  plant(pick,x,z,scale)
  if(rnd()<.19+.27*edge){
   let k=d<1.32?.8:1.0,u=x+r(-.18,.18)*k,v=z+r(-.19,.19)*k
   if(path(u,v)>1.1)plant(pick,u,v,scale*r(.64,.88))
  }
 }
 for(let j=0;j<221;j++)for(let i=0;i<221;i++){
  let x=-58+(i+rnd())*.525,z=-58+(j+rnd())*.525,w=waterDistance(x,z)
  if(clear(x,z,-.08))continue
  const y=.66+.18*sin(z*.89-.42*x)+.16*sin(z*.43+.8*x)
  const rill=w<1.56,edge=path(x,z)<2.6
  const s=(.59+.95*rnd())*(1.45-.74*y)
  plant(rill?6:5,x,z,s)
  if(rnd()<(edge?.49:.26))plant(5,x+.14,z-.09,s*.7)
  if((rill&&rnd()<.21)||rnd()<.054+(.67-y)*.10){
   plant(7,x,z,r(.57,1.08))
   if(edge&&rnd()<.17)plant(7,x+.24,z-.11,r(.49,.78))
  }
 }
 for(const c of groups.values()){
  c.y=(c.lo+c.hi)*.5
  c.r=sqrt((c.hi-c.lo)**2*.25+.5*size*size)+1.12
 }
 return {clusters:[...groups.values()],perch}
}
function botanicalField(env){
 const {T,scene,camera}=env
 const root=new T.Group();root.name='低草、花潮与漏斗花';scene.add(root)
 const clock={t:{value:0},night:{value:0},traveler:{value:new T.Vector2()}}
 const material=fieldMaterial(T,clock),bells=fieldMaterial(T,clock,true)
 const pools=[]
 function layer(id,lod,geom,capacity){
  const mesh=new T.InstancedMesh(geom,id>=8?bells:material,capacity)
  mesh.name='瓣叶 '+id+' · '+lod
  mesh.receiveShadow=true;mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,new T.Color(1,1,1))
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.count=0;mesh.visible=false;root.add(mesh)
  let a={mesh,capacity,M:mesh.instanceMatrix.array,C:mesh.instanceColor.array,tri:geom.index.count/3,used:0}
  pools.push(a);return a
 }
 const table=[]
 for(let k=0;k<5;k++)table.push([layer(k,'far',herb(T,k,0),5400),layer(k,'mid',herb(T,k,1),1872),layer(k,'near',herb(T,k,2),480)])
 for(let k=5;k<=6;k++)table.push([layer(k,'plain',blades(T,false,k===6),k===5?8900:920),layer(k,'curl',blades(T,true,k===6),k===5?2080:300)])
 table.push([layer(7,'bank',plantain(T,false),450),layer(7,'edge',plantain(T,true),170)])
 for(let k=8;k<=9;k++)table.push([layer(k,'garden',trumpet(T,k===9,false),84),layer(k,'hero',trumpet(T,k===9,true),46)])
 const {clusters,perch}=scatter(env)
 botanicalPrint(T,scene,clusters)
 const frustum=new T.Frustum(),pv=new T.Matrix4(),prev=new T.Matrix4(),eye=new T.Vector3(1000,0,0)
 let lastZoom=-1
 const insect=butterflyGarden(root,perch,env)
 // Coarse grid first, then deterministic per-stalk cutoffs. No sorting of
 // individual flowers, allocations, texture refreshes or CPU wind per frame.
 function refresh(cam){
  cam.updateMatrixWorld()
  let a=cam.matrixWorld.elements,b=prev.elements
  const view=cam.projectionMatrix.elements[0]
  if(view===lastZoom&&eye.distanceToSquared(cam.position)<.26&&
    (a[8]-b[8])**2+(a[9]-b[9])**2+(a[10]-b[10])**2<.0018)return
  lastZoom=view;eye.copy(cam.position);prev.copy(cam.matrixWorld)
  frustum.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  for(let l of pools)l.used=0
  const planes=frustum.planes
  let active=[]
  cells:for(const c of clusters){
   const d2=(eye.x-c.x)**2+(eye.z-c.z)**2+(eye.y-c.y)**2
   if(d2>77*77)continue
   for(let i=0;i<6;i++){
    let plane=planes[i],n=plane.normal
    if(n.x*c.x+n.y*c.y+n.z*c.z+plane.constant< -c.r)continue cells
   }
   c.d2=d2;active.push(c)
  }
  active.sort((a,b)=>a.d2-b.d2)
  let current=0
  const limit=env.mobile?203000:296000
  for(const c of active){
   stalks:for(let j=0;j<c.items.length;j++){
    const it=c.items[j],{x,y,z,s,id,shift,sub}=it
    let d2=(eye.x-x)**2+(eye.z-z)**2+(eye.y-y)**2
    if(id<5){
     if(d2>5100-1890*shift||(d2>1500&&sub>.69)||(d2>610&&sub>.89))continue
    }else if(id<7){
     if(d2>625-245*shift||(d2>204&&sub>.55))continue
    }else if(id===7&&d2>618-153*shift)continue
    if(d2>3){
     const reach=(id<7?.92:1.28)+s*.4
     for(let i=0;i<5;i++){
      const plane=planes[i],n=plane.normal
      if(n.x*x+n.y*(y+.24*s)+n.z*z+plane.constant< -reach)continue stalks
     }
    }
    const key=id<5?d2<27+29*shift?2:d2<271+137*shift?1:0:
     id===7?+(d2<59+33*shift):id<7?+(d2<44+19*shift):+(d2<134+129*shift)
    const levels=table[id]
    // Keep the broad-leaf clumps legible close by. The fine far pass has a
    // hard budget in very wide desktop views, not a global quality switch.
    let L=levels[key]
    if(current>limit*.7&&d2>65&&id<8)L=levels[0]
    if(L.used>=L.capacity)L=levels[0]
    if(L.used>=L.capacity||(current>limit&&id<8))continue
    let m=L.M,n=L.C,b=L.used*16,d=L.used*3,lit=it.light
    m[b]=it.c;m[b+2]=-it.d;m[b+5]=s;m[b+8]=it.d;m[b+10]=it.c
    m[b+12]=x;m[b+13]=y;m[b+14]=z;m[b+15]=1
    n[d]=lit*(.94+.10*sub);n[d+1]=lit;n[d+2]=lit*(.93+.12*shift)
    L.used++;current+=L.tri
   }
  }
  for(const L of pools){
   const {mesh,used}=L
   mesh.count=used;mesh.visible=used>0
   if(!used)continue
   for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
    attr.clearUpdateRanges();attr.addUpdateRange(0,used*attr.itemSize)
    attr.needsUpdate=true
   }
  }
  root.userData.triangles=current
 }
 function update({t,night,camera:cam,dt}){
  clock.t.value=t||0;clock.night.value=night||0
  const who=env.player||(cam||camera).position
  clock.traveler.value.set(who.x,who.z)
  refresh(cam||camera);insect?.(t,night,dt)
 }
 update({t:0,night:0,camera})
 return {update}
}

// One small density atlas follows the exact roots, not the mesh grid. Its
// alpha is soft contact shade; RGB stores the colour of a whole drift, so the
// far hillside never turns into a patch of grass when small corollas go subpixel.
function botanicalPrint(T,scene,clusters){
 let soil
 scene.traverse(o=>{if(o.material?.name==='ValleySoil')soil=o.material})
 if(!soil)return
 const size=1024,rate=size/128,ink=new Uint8Array(size*size*4)
 const swatches=[0xffebbd,0xffb624,0xea4331,0x617dda,0x955ed5].map(rgb)
 function stamp(x,z,r,k,paint){
  const cx=(64+x)*rate-.5,cz=(64+z)*rate-.5,scale=r*rate,fac=1/(scale*scale)
  const loX=floor(cx-scale),hiX=Math.ceil(cx+scale)
  const loZ=floor(cz-scale),hiZ=Math.ceil(cz+scale)
  for(let j=loZ;j<=hiZ;j++)for(let i=loX;i<=hiX;i++){
   const v=1-((i-cx)**2+(j-cz)**2)*fac
   if(v<=0)continue
   const id=(j*size+i)*4,amount=v*v*k
   if(paint){
    const w=min(255,amount)
    for(let n=0;n<3;n++)ink[id+n]=min(255,ink[id+n]+paint[n]*w)
   }else ink[id+3]=min(235,ink[id+3]+amount)
  }
 }
 for(const row of clusters)for(const e of row.items){
  const {x,z,id,s}=e
  if(id===5||id===6)stamp(x,z,.187*s,48)
  else if(id<5){
   stamp(x+.023,z-.019,.246*s,117)
   stamp(x+.18*s,z-.08*s,.298*s,31)
   stamp(x,z,.47*s,185,swatches[id])
  }else{
   const r=id>7?.91:.503
   stamp(x,z,r*s,146)
   stamp(x+.38*s,z-.21*s,r*s,85)
  }
 }
 const tex=new T.DataTexture(ink,size,size,T.RGBAFormat,T.UnsignedByteType)
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 const original=soil.onBeforeCompile
 soil.onBeforeCompile=function(shader,gl){
  original.call(this,shader,gl)
  shader.uniforms.botanyAtlas={value:tex}
  shader.fragmentShader='uniform sampler2D botanyAtlas;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec4 drift=texture2D(botanyAtlas,vGround.xz*.0078125+.5);
   float longView=smoothstep(11.,57.,length(cameraPosition-vGround));
   float strength=max(.001,max(max(drift.r,drift.g),drift.b));
   diffuseColor.rgb*=1.-vec3(.59,.47,.38)*drift.a;
   diffuseColor.rgb=mix(diffuseColor.rgb,drift.rgb/strength,(.046+.45*longView)*strength);
  `)
 }
 soil.needsUpdate=true
}

// Each insect is tethered to one of the actual bellflowers, with a short
// drinking pause on that flower between trips. Day butterflies roost at night.
function butterflyGarden(root,perch,env){
 const {T,ground}=env
 if(!perch.length)return
 const {p,sheet,ball,tri,get}=surfaces(T,432)
 const rim=0x253446
 ball((x,y,z,c,k)=>p(x,y,z,c,k),.013,.012,.062,rim,3,7)
 for(const side of [-1,1]){
  for(const end of [-1,1]){
   // A forewing with a long tip and a separate lobed hindwing.
   const top=end===1,rx=top?.155:.108,rz=top?.084:.069
   sheet(4,15,(u,v,j,k)=>{
    const a=-1.17+(top?3.02:2.83)*v
    const breadth=top?sin(PI*v)*.92+.14:pow(max(0,sin(PI*v)),.69)*.81+.12
    const scallop=1+.048*sin(6*TAU*v)
    const q=(.17+.83*pow(u,1.08))
    const x=rx*breadth*scallop*q+.012*u
    const z=rz*end*(sin(a)+.54)*q+(top?.008:-.022)
    const y=(top?.006:.002)+.016*sin(u*PI)-.013*abs(z)*4
    const shade=j===0?0x344356:j===1?0xe2c697:j===2?0xfffee5:j===3?(k%3?0x344357:0xf2f8ee):0x283240
    p(x*side,y,z,shade,k%4===1?.78:1.03,1)
   })
  }
  const a=side*.035
  tri(p(0,.004,.057,rim),p(.004*side,.009,.051,rim),p(a,.029,.1,rim))
  ball((x,y,z,c,k)=>p(x+a,y+.029,z+.098,c,k),.004,.004,.005,rim,2,4)
 }
 const geo=get(),mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const flutter=new Float32Array(perch.length)
 geo.setAttribute('wingBeat',new T.InstancedBufferAttribute(flutter,1).setUsage(T.DynamicDrawUsage))
 mat.customProgramCacheKey=()=> 'meadow-wings-1'
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float resin;attribute float wingBeat;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float beat=wingBeat*resin;
    transformed.y+=abs(position.x)*sin(beat);
    transformed.x*=cos(beat);
   `)
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight+=diffuseColor.rgb*.19;
    #include <opaque_fragment>
  `)
 }
 const broad=new T.InstancedMesh(geo,mat,perch.length)
 broad.name='山柑凤蝶';broad.frustumCulled=false
 broad.instanceMatrix.setUsage(T.DynamicDrawUsage)
 root.add(broad)
 const matrix=new T.Matrix4(),q=new T.Quaternion(),xyz=new T.Vector3(),scale=new T.Vector3(),euler=new T.Euler()
 let seed=random(9272)
 const journeys=perch.map((p,k)=>{
  broad.setColorAt(k,new T.Color([0x71f9ff,0xffba45,0xffda61,0xe8f6ff,0xff884a][k%5]))
  const angle=Math.atan2(p.d,p.c)
  return {offset:seed()*TAU,speed:.47+seed()*.22,radius:1.14+seed()*.82,
    span:.67+seed()*.44,frequency:21+seed()*12,flush:0,
    x:p.x+.41*p.s*sin(angle)+.09*p.s*cos(angle),
    z:p.z+.41*p.s*cos(angle)-.09*p.s*sin(angle),y:p.y+1.126*p.s}
 })
 return (time,night,dt=0)=>{
  broad.visible=night<.91
  if(!broad.visible)return
  const t=env.reduced?time*.52:time
  const fade=1-ramp(.62,.92,night)
  for(let i=0;i<journeys.length;i++){
   const flight=journeys[i]
   const phase=t*flight.speed+flight.offset
   // Approaching feet lift a resting butterfly. Once the visitor stands
   // still it circles back to the same bloom, without a scripted cut.
   const steps=env.player?.moving&&!env.reduced
   const dist=steps?(flight.x-env.player.x)**2+(flight.z-env.player.z)**2:7
   const target=1-ramp(.87,5.8,dist)
   flight.flush+=(target-flight.flush)*(1-exp(-dt*(target>flight.flush?5.8:.81)))
   const l=max(flight.flush,ramp(-.83,-.17,cos(phase))),b=1.68*phase+.18*sin(phase*1.64)
   const x=flight.x+l*flight.radius*sin(b)
   const z=flight.z+l*flight.radius*.79*cos(phase*2.14)
   let y=flight.y+l*(.11+.53*sin(b*.72)+.51*sin(phase*2.57)+.08*sin(phase*9))
   y=max(y,ground(x,z)+.63+.15*l)+.83*flight.flush
   if(flight.flush>0)y=mix(y,max(y,flight.y+.55),flight.flush)
   xyz.set(x,y,z)
   const theta=.42+Math.atan2(cos(b),-sin(phase*2.14))
   euler.set(-.15+.24*l*cos(b),theta,.3*l*sin(b+.73),'YXZ')
   q.setFromEuler(euler);scale.setScalar(flight.span*fade)
   matrix.compose(xyz,q,scale);broad.setMatrixAt(i,matrix)
   flutter[i]=mix(1.06+.12*cos(phase*4.12),.5+.81*sin(flight.frequency*t+flight.offset),l)
  }
  broad.instanceMatrix.needsUpdate=true
  geo.attributes.wingBeat.needsUpdate=true
 }
}
