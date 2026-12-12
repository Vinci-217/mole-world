import {ink,tau} from './pinklake-ink.js'
import {lerp,seeded} from './layout.js'
import {grainTexture} from './geometry.js'
const {sin,cos,abs,max,min,sqrt,PI,pow}=Math

const brass=0xde9654,ruby=0xa54149,ebony=0x332138,lacquer=0x762f40
const dark=0x41233d,rafter=0x643149

function timber(e){
 const {T}=e,grain=grainTexture(e)
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 m.defines={USE_UV:''}
 m.name='油桐木 · 风化木纹'
 m.onBeforeCompile=s=>{
  s.uniforms.woodTex={value:grain}
  s.vertexShader='varying vec2 timber; varying vec3 pSite;\n'+s.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\ntimber=uv;pSite=position;')
  s.fragmentShader='varying vec2 timber; varying vec3 pSite; uniform sampler2D woodTex;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
     vec2 longUV=timber+vec2(pSite.z*.051+pSite.x*.007,pSite.y*.116);
     vec3 wash=texture2D(woodTex,longUV*vec2(.082,.007)).rgb;
     vec2 streakUV=longUV+vec2(.009*wash.r,.013*wash.g);
     vec3 line=texture2D(woodTex,streakUV*vec2(.65,.013)).rgb;
     vec3 pore=texture2D(woodTex,streakUV*vec2(1.32,.34)).rgb;
     float ageMark=smoothstep(.72,.903,.68*line.r+.32*pore.b);
     diffuseColor.rgb*=.682+.321*line.g+.224*wash.b+.117*pore.g-.22*ageMark;`)
    .replace('#include <opaque_fragment>',`
     vec3 N=inverseTransformDirection(normal,viewMatrix);
     vec3 V=normalize(cameraPosition-pSite);
     vec3 R=reflect(-V,normalize(N+vec3(.071*(wash.b-.5),0.,.051*(line.g-.5))));
     float honey=pow(max(dot(R,normalize(vec3(.198,.144,-.971))),0.),51.);
     float gleam=smoothstep(.61,.94,N.y)*(.35+.63*smoothstep(.24,.69,.61*line.g+.39*wash.r));
     outgoingLight+=gleam*(vec3(.531,.243,.164)*honey+vec3(.083,.058,.13)*pow(1.-max(dot(V,N),0.),3.));
     #include <opaque_fragment>`)
 }
 return {wood:ink(e,'桐梁与曲栈',m),grain}
}
function glowHardware(e){
 const {T,scene}=e
 const apertures=ink(e,'灯笼 · 蜂蜜色纸罩',new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 const clips=[]
 const {v}=apertures
 function glow(x,y,z,r,k=1){
  clips.push({x,y,z,r,k})
 }
 function lantern(bronze,wood,x,y,z,size){
  const r=size,h=r*1.58
  const profile=[[-h*.9,.59*r],[-h*.77,.75*r],[-h*.49,.916*r],[0,r],[h*.49,.916*r],[h*.77,.75*r],[h*.9,.59*r]]
  apertures.turn(x,y,z,profile,0xffebad,14)
  for(const side of [-1,1]){
   const s=side*h
   bronze.turn(x,y+s*.9,z,[[-.14*r,.658*r],[.06*r,.769*r],[.176*r,.638*r]],brass,12)
   wood.turn(x,y+s,z,[[-.116*r,.733*r],[.116*r,.743*r]],dark,12)
  }
  for(let q=-3;q<=3;q++){
   const height=q*.195*h,rad=r*sqrt(1-.65*(height/h)**2)+.0023
   bronze.turn(x,y+height,z,[[-r*.021,rad],[r*.021,rad]],0xba6541,14)
  }
  for(let j=0;j<6;j++){
   const a=tau*j/6
   bronze.sweep(profile.map(([u,d])=>v(x+d*cos(a),y+u,z+d*sin(a))),.016*r,0xb84f3a,4)
  }
  bronze.sweep([v(x,y-h,z),v(x,y-h-.53*r,z)],r*.072,brass,6)
  wood.turn(x,y-h-r*1.14,z,[[0,r*.158],[r*.542,r*.118],[r*.781,r*.042]],0xa53043,8)
  glow(x,y,z,r*6.37,.78)
 }
 function finish(){
  apertures.finish(false,false)
  const p=[],meta=[],idx=[]
  for(const {x,y,z,r,k} of clips){
   const n=p.length/3
   for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    p.push(x,y,z);meta.push(a,b,r,k)
   }
   idx.push(n,n+1,n+2,n,n+2,n+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('size',new T.Float32BufferAttribute(meta,4));g.setIndex(idx)
  const mat=new T.ShaderMaterial({
   depthWrite:false,transparent:true,blending:T.AdditiveBlending,
   vertexShader:`
    attribute vec4 size;
    varying vec3 uvLight;
    void main(){
     vec4 eye=viewMatrix*vec4(position,1.);
     uvLight=vec3(size.xy,size.w*smoothstep(.45,1.4,-eye.z));
     eye.xy+=size.xy*size.z;
     eye.z+=size.z*.179;
     gl_Position=projectionMatrix*eye;
    }`,
   fragmentShader:`
    varying vec3 uvLight;
    void main(){
     float r=length(uvLight.xy);
     float lum=uvLight.z*(.34*exp(-5.52*r)+.203*exp(-16.12*r*r));
     gl_FragColor=vec4(vec3(1.,.485,.127)*lum*(1.-smoothstep(.71,1.,r)),1.);
    }`
  })
  const obj=new T.Mesh(g,mat);obj.name='纸灯余光';obj.renderOrder=7
  obj.frustumCulled=false;obj.userData.noReflection=true;scene.add(obj)
 }
 return {lantern,finish,glow,apertures}
}
function walkway(e,wood,bronze,light){
 const {X,Z,R,H,front,post}=e,{v}=wood,rand=seeded(23312)
 const timber=[0xab6a62,0xad715f,0x90555b,0xa36057,0x915757,0x92535b,0xbb7865]
 const board=(a,b,c,d,width,span)=>{
  const color=timber[floorIndex()],n=.89+rand()*.18
  function floorIndex(){return Math.floor(rand()*timber.length)}
  wood.face(a,d,c,b,color,n,span,width)
  const ring=[a,b,c,d]
  for(let j=0;j<4;j++){
   const x=ring[j],y=ring[(j+1)%4]
   const f=x.clone(),g=y.clone();f.y-=.094;g.y-=.094
   wood.face(x,y,g,f,color,n*(.42+.18*rand()),.094,x.distanceTo(y))
  }
  for(const t of [.084,.91]){
   const p=a.clone().lerp(b,t),q=d.clone().lerp(c,t),o=p.lerp(q,.49)
   if(width>1.6)bronze.turn(o.x,o.y+.001,o.z,[[0,.014],[.003,.012]],0x4a3948,6)
  }
 }
 const spot=(z,x,h=0)=>{const q=post(z,x);return v(q.x,H+h,q.z)}
 const markers=[]
 for(let z=16.32;z>front;z-=.257*post(z-.129*post(z).ux).ux)markers.push(z)
 if(markers.at(-1)-front<.11)markers.pop()
 markers.push(front)
 for(let i=0;i<markers.length-1;i++){
  const near=markers[i],far=markers[i+1],a=near-.0043,b=far+.0043
  const h=.003*(rand()-.5),w=1.159+.012*rand(),d=1.159+.012*rand()
  board(spot(a,-w,h),spot(a,w,h),spot(b,d,h),spot(b,-d,h),w+d,.257)
  for(const side of [-1,1]){
   wood.bar(spot(near,side*1.015,-.174),spot(far,side*1.015,-.174),.136,.185,0x653245)
   wood.bar(spot(near,side*1.131,-.003),spot(far,side*1.131,-.003),.057,.091,0x75414a)
  }
 }
 for(const side of [-1,1]){
  let prev
  for(let i=2;i<markers.length-1;i+=9){
   const z=markers[i],p=spot(z,side*1.104)
   const bridgeMark=i===2||i===29||i===65||i===83
   const lift=bridgeMark?.63:.487
   wood.turn(p.x,H,p.z,[[-1.276,.084],[-.225,.103],[-.145,.116],[lift-.085,.089],[lift,.106]],0x653340,10)
   bronze.turn(p.x,H+lift,p.z,[[-.085,.097],[-.063,.11],[-.047,.102],[0,.101],[.029,.073]],brass,10)
   wood.turn(p.x,H+.165,p.z,[[-.19,.104],[-.108,.112],[-.058,.104]],dark,10)
   if(bridgeMark&&(side>0||i>2)){
    light.apertures.turn(p.x,H+lift,p.z,[[.023,.074],[.192,.074]],0xffdb91,8)
    bronze.turn(p.x,H+lift,p.z,[[.184,.102],[.223,.091],[.267,.021]],0xb27859,8)
    light.glow(p.x,H+lift+.096,p.z,.57,.72)
   }
   const current=v(p.x,H+lift-.062,p.z)
   if(prev){
    const rope=[]
    for(let j=0;j<=8;j++){
     const t=j/8,q=prev.clone().lerp(current,t)
     q.y-=.157*sin(PI*t);rope.push(q)
    }
    wood.sweep(rope,.013,0x9f6d61,5)
   }
   prev=current
  }
 }
 const side=front-Z,rows=31
 for(let j=0;j<rows;j++){
  const z=side*(1-j*2/rows)-.004,w=side*(1-(j+1)*2/rows)+.004
  const a=R-abs(z)/sqrt(3),b=R-abs(w)/sqrt(3)
  board(v(X-a,H,Z+z),v(X+a,H,Z+z),v(X+b,H,Z+w),v(X-b,H,Z+w),a+b,z-w)
 }
 for(let j=0;j<6;j++){
  const point=angle=>v(X+R*cos(angle),H-.184,Z+R*sin(angle))
  const a=point(j*PI/3),b=point((j+1)*PI/3)
  wood.bar(a,b,.217,.298,0x703544)
  a.y=b.y=H-.05
  bronze.bar(a,b,.219,.024,brass)
  a.y=b.y=H-.342
  wood.bar(a,b,.146,.061,0x2e2540)
  for(const rate of [.038,.502]){
   const p=a.clone().lerp(b,rate)
   wood.turn(p.x,0,p.z,[[-.43,.133],[.359,.158],[.419,.192],[.533,.18]],0x4a2940,10)
   bronze.turn(p.x,.35,p.z,[[0,.181],[.051,.18]],brass,10)
  }
 }
}
function pavilion(e,wood,bronze,light){
 const {T,X,Z,H,block}=e,{v}=wood
 const roof=ink(e,'绀青瓦 · 六角攒尖')
 const angle=i=>i*PI/3,corner=(i,r,h)=>v(X+r*cos(angle(i)),H+h,Z+r*sin(angle(i)))
 const ring=(r,h,w,depth,col,mesh=wood)=>{
  for(let i=0;i<6;i++)mesh.bar(corner(i,r,h),corner(i+1,r,h),w,depth,col)
 }
 const P=2.82
 ring(2.86,3.02,.231,.321,lacquer)
 ring(2.89,2.835,.249,.042,brass,bronze)
 ring(2.86,2.771,.271,.096,ebony)
 ring(2.97,3.237,.294,.164,rafter)
 ring(2.97,3.334,.303,.038,brass,bronze)
 ring(2.49,3.156,.139,.122,0x7b3538)
 for(let i=0;i<6;i++){
  const p=corner(i,P,0),x=p.x,z=p.z
  block(x,z,.329)
  wood.turn(x,H,z,[[0,.237],[.078,.229],[.169,.207],[.24,.164],[.327,.164],[.379,.15]],dark,12)
  wood.turn(x,H,z,[[.248,.146],[.493,.151],[2.53,.136],[2.91,.156],[3.169,.188]],ruby,16)
  for(const h of [.36,.47,2.31,2.355,2.519,2.627]){
   const r=h>2?.157:.173
   bronze.turn(x,H+h,z,[[-.023,r],[.006,r+.018],[.034,r]],brass,12)
  }
  const a=corner(i,P,2.353),b=corner(i+1,P,2.353)
  for(const [start,end] of [[a,b],[b,a]]){
   const arch=[0,.24,.47,.68,.813].map((d,j)=>{
    const q=start.clone().lerp(end,d/P)
    q.y+=[.033,.146,.317,.369,.397][j]
    return q
   })
   wood.sweep(arch,[.106,.079,.049,.062,.034],0x91333c,7)
   wood.bar(arch[1],v(arch[1].x,H+2.891,arch[1].z),.108,.097,0x773144)
   bronze.sweep(arch.map(q=>q.clone().add(v(0,-.045,0))),.019,brass,5)
  }
  for(const [h,r,w] of [[2.61,.378,.36],[2.72,.45,.29],[3.19,.55,.32],[3.32,.93,.224]]){
   wood.bar(corner(i,P-.23,h),corner(i,P+r,h+.053),w,.122,h>3?0x623452:0xa1414b)
   bronze.bar(corner(i,P+r-.016,h+.046),corner(i,P+r+.009,h+.046),w+.013,.137,brass)
  }
  const l=corner(i,3.61,2.626)
  bronze.sweep([corner(i,3.61,3.86),v(l.x,l.y+.347,l.z)],.0122,brass,5)
  light.lantern(bronze,wood,l.x,l.y,l.z,.207)
  const mid=corner(i+.5,P*.866,3.046)
  for(let k=-1;k<=1;k++){
   const radial=angle(i+.5)
   const q=v(mid.x-sin(radial)*k*.24,mid.y,mid.z+cos(radial)*k*.24)
   bronze.bar(q.clone().addScaledVector(v(cos(radial),0,sin(radial)),-.149),
    q.clone().addScaledVector(v(cos(radial),0,sin(radial)),.149),.127,.127,k===0?brass:0xb56448)
  }
 }
 // Ceiling: exposed cedar ribs, a brass ring, and a pearl lamp.
 for(let i=0;i<30;i++){
  const u=i/5
  wood.bar(corner(u,.039,4.697),corner(u,3.39,3.382),.084,.099,0xad5b50)
 }
 for(const [h,r] of [[3.73,2.03],[4.183,1.127],[4.383,.751]]){
  ring(r,h,.114,.102,0x632a45);ring(r,h-.054,.118,.019,brass,bronze)
 }
 bronze.sweep([corner(0,0,4.853),corner(0,0,3.33)],.017,brass,5)
 light.lantern(bronze,wood,X,H+3.063,Z,.269)
 // Concave flanks, lifted corner tips and narrow glaze ridges.
 function roofPoint(i,t,k){
  const r=3.991*(1-t)+.114*t
  const h=3.455+2.344*pow(t,1.68)+.559*pow(abs(k*2-1),3.2)*pow(1-t,1.54)
  return corner(i,r,h).lerp(corner(i+1,r,h),k)
 }
 for(let i=0;i<6;i++){
  const mesh=roof,rows=[]
  for(let n=0;n<=14;n++){
   const t=n/14,points=[]
   for(let j=0;j<=26;j++){
    const k=j/26,p=roofPoint(i,t,k)
    const color=n%2?0x343152:0x39365b
    points.push(mesh.pt(p,color,.84+.18*cos(k*9+i)+.047*t))
    if(n&&j)mesh.quad(rows[n-1][j-1],rows[n-1][j],points[j],points[j-1])
   }
   rows.push(points)
  }
  const edge=Array.from({length:31},(_,j)=>roofPoint(i,0,j/30))
  wood.sweep(edge,.087,ebony,8)
  bronze.sweep(edge.map(p=>p.clone().add(v(0,-.071,0))),.026,brass,6)
  for(let j=0;j<19;j++){
   const arc=Array.from({length:11},(_,k)=>roofPoint(i,k/10,j/19))
   const caps=arc.map((_,k)=>(j===0?.083:.026)*(1-k*.077))
   roof.sweep(arc,caps,j===0?0x65577a:0x574966,6)
  }
  const gable=[corner(i,4.272,4.428),corner(i,4.187,4.21),corner(i,3.997,4.026),
   corner(i,3.7,3.979),corner(i,3.372,3.978)]
  roof.sweep(gable,[.017,.091,.104,.084,.038],0x42334b,8)
  bronze.sweep(gable.map(q=>q.clone().add(v(0,.039,0))),.024,brass,6)
 }
 roof.turn(X,H+5.678,Z,[[0,.343],[.149,.339],[.224,.271],[.343,.137]],0x423158,12)
 bronze.turn(X,H+5.901,Z,[[0,.184],[.101,.197],[.208,.09],[.312,.139],[.438,.073],[.744,.008]],brass,12)
 roof.finish()
 for(const side of [-1,1]){
  const x=X+side*2.002
  for(const dz of [-.65,.65]){
   wood.bar(v(x,H,Z+dz),v(x,H+.428,Z+dz),.141,.122,ebony)
   block(x,Z+dz,.357)
  }
  block(x,Z,.345)
  for(const dx of [-.143,.0,.143])wood.bar(v(x+dx,H+.45,Z-.974),v(x+dx,H+.45,Z+.974),.137,.087,0xb95343)
  wood.bar(v(x+side*.187,H+.793,Z-.951),v(x+side*.187,H+.793,Z+.951),.072,.15,rafter)
  for(const dz of [-.797,.797])wood.bar(v(x+side*.187,H+.406,Z+dz),v(x+side*.187,H+.816,Z+dz),.093,.083,ebony)
 }
 const lampLight=new T.PointLight(0xffb26d,6.2,6,1.66)
 lampLight.position.set(X,H+2.8,Z);e.scene.add(lampLight)
}
export function lakeWood(e){
 const {wood,grain}=timber(e),bronze=ink(e,'铜饰 · 风铃与系缆'),light=glowHardware(e)
 walkway(e,wood,bronze,light);pavilion(e,wood,bronze,light)
 wood.finish();bronze.finish();light.finish()
 return {dispose(){grain.dispose()}}
}
