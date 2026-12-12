import {brush,tau} from './court-brush.js'
import {terrainMaterial} from './geometry.js'
const {PI,sin,cos,abs,hypot,min,max}=Math
// The axial mosaics are separate cut stones, including the wind-rose, not
// triangles projected onto a single photograph. Mortar follows the terrain.
export function processional(e){
 const {T,scene,mobile,ground,trailDistance}=e,rng=e.seeded(9376)
 const path=brush(e,'Honey flagstone · glazed tesserae')
 const geo=new T.PlaneGeometry(137,137,107,107);geo.rotateX(-PI/2)
 const pt=geo.attributes.position,cols=[]
 for(let i=0;i<pt.count;i++){
  const x=pt.getX(i),z=pt.getZ(i)
  pt.setY(i,ground(x,z))
  const d=trailDistance(x,z)
  const v=abs(x)<=16&&z< -5.64||d<1.94||hypot(x,z-4)<4.84
  const col=new T.Color(v?'#9b7761':'#78a642')
  col.multiplyScalar(.89+.13*sin(.55*x+.34*z)+rng()*.14)
  cols.push(col.r,col.g,col.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.computeVertexNormals()
 const grass=terrainMaterial(e,'Woodland mat',`vec2 st=vSite.xz;
 vec3 b=texture2D(uMottle,st*.027).rgb;
 vec3 a=texture2D(uMottle,(st+b.r*.15)*.11).rgb;
 diffuseColor.rgb*=.83+.2*b.g+.24*a.b;`)
 const lawn=new T.Mesh(geo,grass);lawn.receiveShadow=true;scene.add(lawn)
 const at=(x,z,h=.03)=>[x,ground(x,z)+h,z]
 const palette=['#e6bd91','#efc995','#f1d1a5','#e9c7a5','#e2ad86','#f2c88b','#ffdfab','#e6b894']
 const gold='#facc66',cerulean='#237b80',blue='#345775',white='#ffe4b8'
 function block(a,b,c,d,col,h=.03){
  const x=(a[0]+b[0]+c[0]+d[0])*.25,z=(a[1]+b[1]+c[1]+d[1])*.25
  const p=[a,b,c,d].map(q=>at(q[0],q[1],h-.012))
  const inset=[a,b,c,d].map(q=>at(q[0]+(x-q[0])*.047,q[1]+(z-q[1])*.047,h))
  path.face(...inset,col,.87+rng()*.11,.98+rng()*.1)
  for(let j=0;j<4;j++){const t=(j+1)%4;path.face(p[j],p[t],inset[t],inset[j],col,j===0?.84:.7,1.025)}
 }
 const circle=(x,z,r,a)=>[x+sin(a)*r,z+cos(a)*r]
 function fan(x,z,a,b,n,tone,ang=0,h=.045){
  for(let i=0;i<n;i++){
   const s=ang+tau*i/n+.002,t=ang+tau*(i+1)/n-.002
   block(circle(x,z,a,s),circle(x,z,b,s),circle(x,z,b,t),circle(x,z,a,t),typeof tone==='string'?tone:tone[i%tone.length],h)
  }
 }
 function lane(x,z,X,Z,w,start){
  const len=hypot(X-x,Z-z),n=Math.ceil((len-start)/.457),u=(X-x)/len,v=(Z-z)/len
  const coord=(d,k)=>[x+d*u+v*k,z+d*v-u*k]
  for(let i=0;i<n;i++){
   const a=start+i*(len-start)/n,b=a+(len-start)/n-.005
   const edges=[-w-.4,-w-.18,-w,-w*.66,-w*.22,w*.22,w*.66,w,w+.18,w+.4]
   for(let j=0;j<edges.length-1;j++){
    const u=edges[j],v=edges[j+1]-.009
    const side=min(j,edges.length-2-j)
    const col=side===0?white:side===1?(i%3===0?gold:cerulean):palette[Math.floor(rng()*palette.length)]
    block(coord(a,u),coord(b,u),coord(b,v),coord(a,v),col,(side===0?.047:.035)+rng()*.003)
   }
  }
 }
 lane(0,4,0,25,1.52,2.68)
 for(const side of [-1,1])lane(0,4,10*side,-6,1.42,3.41)
 for(const [x,z,w] of [[0,4,4.14],[-10,-6,2.43],[10,-6,2.43]]){
  for(let k=0;k<6;k++)fan(x,z,.02+w*k*.145,w*(k+1)*.145,8+8*k,palette,k*.18,.062)
  fan(x,z,w*.87,w*.91,48,blue,0,.069)
  fan(x,z,w*.91,w*.96,48,[gold,cerulean],0,.069)
  fan(x,z,w*.96,w,48,white,0,.069)
  fan(x,z,w*.517,w*.566,32,[gold,cerulean,blue,cerulean],0,.067)
  fan(x,z,w*.107,w*.442,24,white,0,.068)
  const r=w*.49
  for(let i=0;i<8;i++){
   const a=tau*i/8,c=at(x,z,.072),P=(ang,len)=>at(...circle(x,z,len,ang),.072)
   const tip=P(a,r*(i%2?.76:1))
   path.tri(c,P(a-.44,r*.47),tip,blue)
   path.tri(c,P(a+.44,r*.47),tip,gold)
  }
 }
 for(let i=0;i<18;i++){
  const z=-13.98+.54*i
  for(let j=-23;j<=23;j++){
   const x=.653*j+(i%2)*.31
   if(hypot(x,z+6)<3.32||hypot(abs(x)-10,z+6)<2.65||trailDistance(x,z)<2.03)continue
   block([x,z],[x+.648,z],[x+.648,z+.533],[x,z+.533],palette[Math.floor(rng()*palette.length)],.019)
  }
 }
 for(let i=0;i<4;i++)path.bar(0,.262+i*.138,-12.19-i*.54,6.86-i*.48,.27+i*.119,.87,white)
 path.done(false)
 return spring(e)
}
function spring(e){
 const {T,scene}=e,stone=brush(e,'Four winds · chime fountain'),gold=brush(e,'Citron glass','lit')
 const {loft,rod,globe,cyl}=stone
 const y=e.ground(0,-5.86),z=-5.86
 const mint='#52decb',sand='#ebbd81',rim='#ffedc6',ink='#296071',brass='#bd6e23',glint='#ffc750'
 e.block(0,z,2.88)
 loft(0,y,z,[[0,.01],[0,2.7,sand],[.18,2.72,rim],[.21,2.53,sand],[.46,2.42,ink],[.51,2.53,glint],
  [.68,2.54,rim],[.74,2.47,rim],[.74,2.16,rim],[.45,2.13,mint]],44)
 loft(0,y,z,[[.52,.8],[.76,.86,ink],[.98,.65,sand],[1.49,.38,rim],[1.61,.68,brass],[1.96,1.21,sand],[2.08,1.23,glint],
  [2.08,.34,mint],[2.24,.24,brass],[2.46,.2,ink],[2.56,.29,glint]],27)
 const jets=[],flow=brush(e,'Falling water','lit')
 for(let i=0;i<10;i++){
  const a=tau*i/10
  globe(2.478*sin(a),y+.39,z+2.478*cos(a),.087,.107,.087,glint,7,4)
  const dot=t=>[(.32+1.36*t)*sin(a),y+2.03+3*t-4.455*t*t,z+(.32+1.36*t)*cos(a)]
  for(let j=0;j<12;j++)flow.rod(dot(j/12),dot((j+1)/12),.021*(1-j/25),j%3?'#85f3ff':'#d5fffd',5)
  jets.push(dot)
 }
 const water=new T.Mesh(new T.CircleGeometry(2.16,56),new T.ShaderMaterial({uniforms:{age:{value:0}},
  vertexShader:`varying vec2 uv1a;void main(){uv1a=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 uv1a;uniform float age;void main(){vec2 p=uv1a;float r=length(p);float a=atan(p.x,p.y);
  float d=length(vec2(1.68-r,r*(mod(a+.314159,.628318)-.314159)));float rip=sin(33.*d-4.*age)*exp(-d*4.);
  float rings=.5+.5*sin(27.*r-3.82*age+.9*sin(11.*a+age));
  vec3 c=mix(vec3(.038,.36,.49),vec3(.08,.79,.67),.5+.3*cos(8.*r)+rings*.13);c+=max(rip,.0)*.91+.21*pow(rings,10.);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }`}))
 water.position.set(0,y+.603,z);water.rotation.x=-PI/2;scene.add(water)
 const spin=new T.Group();spin.position.set(0,y+2.89,z);scene.add(spin)
 const wind=brush(e,'Gold compass')
 for(let i=0;i<7;i++){
  const a=tau*i/7,b=a+.54
  const p=[.13*sin(a),.13*cos(a),.01],q=[.589*sin(b),.589*cos(b),.28],t=[.86*sin(a),.86*cos(a),.01]
  wind.tri(p,q,t,'#ffc653')
  wind.tri(p,t,[.53*sin(a-.32),.53*cos(a-.32),-.17],'#dd7133')
 }
 wind.globe(0,0,.06,.207,.207,.234,'#ffc24f')
 wind.done(false,true,spin)
 const beads=new T.InstancedMesh(new T.IcosahedronGeometry(.03),new T.MeshBasicMaterial({color:0xc1fff8}),36)
 beads.frustumCulled=false;scene.add(beads)
 const matrix=new T.Matrix4()
 stone.done();flow.done(false,false)
 return t=>{
  spin.rotation.z=t*.63;water.material.uniforms.age.value=t
  for(let i=0;i<36;i++){const p=jets[i%10]((t*.84+i*.388)%1);beads.setMatrixAt(i,matrix.makeTranslation(...p))}
  beads.instanceMatrix.needsUpdate=true
 }
}
