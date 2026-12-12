import {sheet,grainTexture,terrainMaterial} from './geometry.js'
import {clamp,smooth,lerp} from './layout.js'
const {sin,cos,abs,min,max,PI,exp,floor,hypot}=Math,TAU=2*PI,up=[0,1,0]
function terraces(e){
 const {T,mobile,bank,trailX,trailDistance,ground,barriers,seeded}=e
 const r=seeded(93412),C=x=>new T.Color(x)
 const land=sheet(e,'Tide line · velvet and blue moss',terrainMaterial(e,'Spring slope',`
  vec4 q=texture2D(uMottle,vSite.xz*.023);
  vec4 s=texture2D(uMottle,(vSite.xz+q.bg*.22)*.116);
  diffuseColor.rgb*=.65+.34*q.b+.27*s.x+.1*s.w;
  diffuseColor.rgb+=vec3(.022,.015,.024)*smoothstep(.56,.82,q.r*.31+s.g*.69);
 `))
 const ink=C('#20243a'),moss=C('#2b6359'),mint=C('#74ab75'),clay=C('#64496a'),dirt=C('#625066')
 const tint=C(0),N=mobile?153:218,M=mobile?146:201
 for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
  const x=52*(i/N-.5),z=-19+50*j/M,y=ground(x,z)
  const shore=bank(x,z),d=trailDistance(x,z)
  const field=.51+.19*sin(x*.66-z*.62)+.21*cos(.93*x+.17*z)+.17*sin(x*.29+z*.76)
  tint.copy(moss).lerp(mint,clamp(field)).lerp(clay,1-smooth(1.2,2.69,d))
  tint.lerp(dirt,.77*(1-smooth(.97,1.8,d))).lerp(ink,1-smooth(-.28,1.6,shore))
  let k=.86+.104*cos(x*2.15+z*.7)*sin(z*2.14-x*1.67)+.25*field
  for(const b of barriers){
   if(abs(x-b.x)>2*b.r+.3||abs(z-b.z)>2*b.r+.3)continue
   k*=.43+.57*smooth(b.r*.43,b.r*2+.33,hypot(x-b.x,z-b.z))
  }
  const a=land.v(x,y,z,tint,k)
  if(i&&j)land.quad(a-N-2,a-1,a,a-N-1)
 }
 e.cherryLand=land.finish()
 const slate=sheet(e,'Moonwalk · polished fan paving',terrainMaterial(e,'Lilac slate',`
  vec4 q=texture2D(uMottle,vSite.xz*vec2(.047,.018));
  vec4 fleck=texture2D(uMottle,(vSite.xz+q.rg*.21)*.21);
  float sheen=smoothstep(.27,.69,.6*q.g+.37*fleck.x);
  diffuseColor.rgb*=.72+.23*q.g+.14*fleck.a;
  diffuseColor.rgb+=vec3(.031,.024,.039)*smoothstep(.55,.80,q.r*.46+fleck.g*.54);
 `,`
  vec3 viewTo=normalize(vSite-cameraPosition);
  float sky=pow(max(0.,1.-abs(viewTo.y)),2.15);
  outgoingLight+=vec3(.082,.073,.143)*sky*sheen;
  float west=pow(max(0.,dot(normalize(viewTo.xz+vec2(.0001)),vec2(.087,-.996))),38.);
  outgoingLight+=vec3(.115,.088,.115)*sky*west*(sheen+.31);
 `))
 const paving=['#9ca3b9','#9995b0','#aaa1b2','#9d9cba','#aea4ad','#9193ac'].map(C)
 const trim=C('#7f7f96'),stone=C('#746a88'),pearl=C('#dfc3b3')
 function tile(p,c,h=.041){
  let x=0,z=0
  for(const [a,b] of p){x+=a;z+=b}x/=p.length;z/=p.length
  const core=slate.v(x,ground(x,z)+h+.003,z,c,.89+r()*.24,up),edge=[],base=[]
  for(const [a,b] of p){
   const dx=lerp(a,x,.052),dz=lerp(b,z,.052)
   edge.push(slate.v(dx,ground(dx,dz)+h,dz,c,.84+r()*.23,up))
   base.push(slate.v(a,ground(a,b)+h-.031,b,c,.405+r()*.19,up))
  }
  for(let j=0;j<p.length;j++){
   const next=(j+1)%p.length
   slate.tri(core,edge[j],edge[next]);slate.quad(edge[j],base[j],base[next],edge[next])
  }
 }
 // The promenade curves gently, then splits into two straight causeways.
 // Adjacent rows share the same arc length and only their joints stagger.
 const len=hypot(5.4,11.5)
 for(const side of [0,-1,1]){
  const point=(u,t)=>side?[side*5.4*t/len+u*11.5/len,-11.5*t/len+side*5.4*u/len]:[trailX(t)+u,t]
  const maxT=side?len-1.94:25.1
  let begin=side?2.05:1.96,row=0
  while(begin<maxT-.015){
   const end=min(maxT,begin+.51+r()*.31),w=side?.86+.335*smooth(2,3.62,begin):1.38+.048*sin(begin*1.05)
   const split=.18+r()*.25,joints=row%2===0?[-w,-split*w,split*w,w]:[-w,.147*w*sin(row*4.73),w]
   for(let j=1;j<joints.length;j++){
    const a=joints[j-1]+.011,b=joints[j]-.011,A=begin+.008,B=end-.008
    const poly=[point(a,A+.037),point(a+.05,A),point(b-.057,A),point(b,A+.046),
     point(b,B-.038),point(b-.08,B),point(a+.058,B),point(a,B-.055)]
    if(!side)poly.reverse()
    tile(poly,paving[floor(r()*paving.length)],.043+.006*r())
   }
   for(const s of [-1,1]){
    const a=s*(w+.006),b=s*(w+.155),poly=[point(a,begin),point(b,begin),point(b,end-.011),point(a,end-.011)]
    if((side&&s<0)||(!side&&s>0))poly.reverse()
    tile(poly,row%8===1?pearl:trim,.044)
   }
   begin=end;row++
  }
 }
 for(const {x,z} of [{x:0,z:0},...e.portals]){
  const point=(t,r)=>[x+cos(t)*r,z+sin(t)*r]
  for(let k=0;k<4;k++){
   const radius=[0,.55,1.22,1.97,2.39],a=radius[k],b=radius[k+1]
   const n=[8,12,20,28][k]
   for(let j=0;j<n;j++){
    const s=TAU*(j+k*.631)/n,t=s+TAU/n
    const poly=[point(s+.002,b-.009),point(s+.002,a+.009),point(t-.002,a+.009),point(t-.002,b-.009),point((s+t)/2,b-.009)]
    tile(poly,k===3?j%7===1?pearl:stone:paving[floor(r()*paving.length)],.06)
   }
  }
 }
 slate.finish()
}

function terrestrialBlossoms(e){
 const {T,seeded,ground,mobile,trailDistance,bank,trailX,portals}=e
 const r=seeded(208755),turn=r=>r()*TAU
 const palette=arr=>arr.map(s=>new T.Color(s))
 const leaves=palette(['#336451','#517446','#437b67','#639863','#38927b','#82ab61'])
 const buds=palette(['#f2bcce','#e792b7','#ca89cc','#e0ceff','#f6f1ef','#92b6fa','#ae93ee'])
 const sun=new T.Color('#fed18a'),tips=new T.Color('#cadb91')
 const wind={value:0}
 const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 m.name='Wild anemones below the blossom mist'
 m.onBeforeCompile=s=>{
  s.uniforms.breath=wind
  s.vertexShader='attribute float leafHeight; uniform float breath;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float ripple=sin(breath*1.32+position.z*.82-position.x*.69)+.43*sin(2.21*breath+position.z*1.63);
   transformed.xz+=vec2(.039,.018)*ripple*leafHeight;
  `)
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   if(!gl_FrontFacing)normal=-normal;
  `).replace('#include <opaque_fragment>',`
   outgoingLight+=diffuseColor.rgb*vec3(.176,.134,.173);
   #include <opaque_fragment>
  `)
 }
 const meadow=sheet(e,'Tapestry of wild spring flowers',m),motion=[]
 function v(x,y,z,c,k,b=0){motion.push(b);return meadow.v(x,y,z,c,k,up)}
 function allowed(x,z){return bank(x,z)>1.05&&trailDistance(x,z)>1.54&&portals.every(p=>hypot(x-p.x,z-p.z)>2.61)}
 function plant(x,z,hue,bloom,size){
  const y=ground(x,z)-.021
  const color=leaves[floor(r()*leaves.length)],tip=color.clone().lerp(tips,.13+.44*r())
  const a0=turn(r)
  for(let j=0;j<(mobile?4:5);j++){
   const a=a0+j*2.4,dx=cos(a),dz=sin(a)
   const d=size*(.19+r()*.51),h=size*(.41+r()*.64),w=.019+h*.082
   const mx=x+dx*d*.48,mz=z+dz*d*.48
   const l=v(x-w*dz*.46,y,z+w*dx*.46,color,.34),g=v(x+w*dz*.46,y,z-w*dx*.46,color,.42)
   const a1=v(mx-w*dz,y+h*.62,mz+w*dx,tip,.77,.32),b=v(mx+w*dz,y+h*.62,mz-w*dx,color,.89,.32)
   const t=v(x+dx*d,y+h,z+dz*d,tip,1.1,1)
   meadow.quad(l,g,b,a1);meadow.tri(a1,b,t)
  }
  if(!bloom)return
  const H=size*(1.02+.28*r()),R=.043+r()*.062
  const X=x+.11*size,Y=y+H,Z=z-.13*size
  meadow.quad(v(x-.009,y,z,color,.53),v(x+.009,y,z,color,.53),v(X+.006,Y,Z,tip,.94,1),v(X-.006,Y,Z,tip,.84,1))
  const core=v(X,Y+.017,Z,sun,1.62,1)
  const tint=buds[hue],petal=tint.clone().lerp(new T.Color(0xfff5f1),.32)
  for(let j=0;j<5;j++){
   const a=a0+j*TAU/5,D=cos(a)*R,E=sin(a)*R,s=.48+r()*.43
   const q=Y+E*.36+D*.16
   const l=v(X+D*.59-E*.38,q+.37*R,Z+E*.59+D*.38,tint,.89,1)
   const g=v(X+D*.69+E*.39,q+.39*R,Z+E*.69-D*.39,tint,1.18,1)
   const t=v(X+D,q+s*R,Z+E,petal,1.33,1)
   meadow.tri(core,l,g);meadow.tri(l,t,g)
  }
 }
 const plots=[
  [-2.61,15.15,1.28,3],[2.74,14.62,1.36,0],[-1.98,12.46,1.14,4],[2.15,9.51,1.12,1],
  [-2.52,6.04,1.71,6],[3.08,5.14,1.48,4],[0,-3.57,.98,4],[-5.8,-5.2,1.21,1],[5.9,-5.52,1.28,5]
 ]
 for(let i=0;i<(mobile?136:215);i++){
  const side=r()<.5?-1:1
  const z=r()*34-13
  let x=z<0?side*(.47*abs(z)+1.68+r()*6.6):trailX(z)+side*(1.57+r()**1.7*9.53)
  if(!allowed(x,z))continue
  plots.push([x,z,.63+r()*1.45,floor(r()*buds.length)])
 }
 for(let i=0;i<plots.length;i++){
  const [x,z,radius,hue]=plots[i],bloom=i<9?.91:.12+.56*r(),size=.172+r()*.26
  for(let j=0;j<(i<9?33:mobile?10:16);j++){
   const a=turn(r),d=radius*sqrtRand(),X=x+cos(a)*d,Z=z+sin(a)*d*1.18
   if(allowed(X,Z))plant(X,Z,r()<.79?hue:floor(r()*buds.length),r()<bloom,size*(.61+.65*r()))
  }
 }
 function sqrtRand(){return Math.sqrt(r())}
 // Saltbank: the meadow thins to small pockets of blue and white
 // anemones along the inside shore of the two paths.
 for(let i=0;i<(mobile?60:103);i++){
  const s=i%2?1:-1,z=-4.05-r()*7.1,x=s*(-.47*z-1.93)+.17*sin(z*2.5)+(r()-.5)*.39
  if(allowed(x,z))plant(x,z,r()<.42?4:6,r()<.62,.149+r()*.153)
 }
 // Small curling petals on the flagstones, concentrated along the verge.
 for(let i=0;i<(mobile?705:1290);i++){
  const z=r()*31-11,side=r()<.5?-1:1
  const x=(z<0?side*abs(z)*.47:trailX(z))+side*(i%5===0?r()*1.3:1.56+(r()-.5)*1.65)
  if(bank(x,z)<1||trailDistance(x,z)>2.61)continue
  const y=ground(x,z)+(trailDistance(x,z)<1.59?.06:.013)+r()*.009
  const a=turn(r),L=.021+r()*.052,D=cos(a)*L,E=sin(a)*L,col=buds[r()<.44?4:0]
  const a0=v(x-D*.92,y,z-E*.92,col,.79),a1=v(x-D*.15-E*.56,y+.005,z-E*.15+D*.56,col,1.39)
  const a2=v(x+D*.67-E*.41,y+.007,z+E*.67+D*.41,col,1.17),a3=v(x+D*.88+E*.21,y+.009,z+E*.88-D*.21,col,1.24)
  const a4=v(x-D*.22+E*.49,y+.002,z-E*.22-D*.49,col,.92)
  meadow.tri(a0,a1,a4);meadow.quad(a1,a2,a3,a4)
 }
 const obj=meadow.finish();obj.geometry.setAttribute('leafHeight',new T.Float32BufferAttribute(motion,1))
 return t=>{wind.value=e.reduced?0:t}
}
function floaters(e){
 const {T,seeded,mobile,scene}=e,r=seeded(41429)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([
  0,-1,0,-.57,-.21,.088,-.67,.52,.16,-.36,.91,.19,0,.63,.043,.41,.92,.073,.65,.45,-.04,.51,-.23,-.06,0,.04,-.25
 ],3))
 const idx=[];for(let i=0;i<8;i++)idx.push(8,i,(i+1)%8)
 g.setIndex(idx)
 const m=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:false})
 const n=mobile?179:335,obj=new T.InstancedMesh(g,m,n),seed=[]
 obj.name='Wind · falling petals of white cherry'
 const dummy=new T.Object3D()
 for(let i=0;i<n;i++){
  const x=(r()-.5)*24,z=r()*34-13
  seed.push([x,e.ground(x,z),z,r()*6.3,.036+r()*.041,r()*.084+.071,3.74+r()*4.1])
  obj.setColorAt(i,new T.Color(i%5===0?0xffbedc:i%3===0?0xffd7df:0xfff2eb))
 }
 obj.frustumCulled=false;scene.add(obj)
 return t=>{
  const time=e.reduced?0:t
  for(let i=0;i<n;i++){
   const [x,y,z,p,size,s,h]=seed[i],u=(p+time*s)%1,f=p+time*.72
   dummy.position.set(x+1.26*sin(f)+u*1.89,y+h*(1-u)+.14*cos(2.11*f),z+.42*sin(f*2.3))
   dummy.rotation.set(f*.97,.68*sin(2*f)+p,time*1.62+p)
   const gap=dummy.position.distanceToSquared(e.camera.position)
   dummy.scale.setScalar(max(.00001,size*min(1,u*6,(1-u)*11,clamp((gap-.55)*.63))))
   dummy.updateMatrix();obj.setMatrixAt(i,dummy.matrix)
  }
  obj.instanceMatrix.needsUpdate=true
 }
}
export function flowerWalk(e){
 e.grain??=grainTexture(e)
 terraces(e)
 const field=terrestrialBlossoms(e),petals=floaters(e)
 return t=>{field(t);petals(t)}
}
