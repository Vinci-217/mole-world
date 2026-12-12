// The silhouettes are built from turned profiles, curved hips and small
// fluted paper shades. The moon pavilion really sits out on the water: it
// and the lights underneath are in the same reflection pass as the sakura.
import {sheet} from './geometry.js'
const {sin,cos,max,PI,hypot}=Math,TAU=2*PI
export function eveningLights(e){
 const {T,ground,trailX,seeded,block,scene}=e,r=seeded(784936)
 const lit=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,emissive:0x0c0816})
 const solid=sheet(e,'Moon pavilion · lacquer, brass and glazed blue tiles',lit)
 const hot=sheet(e,'Peach paper, candlelight and brass thread',new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
 const glints=[],pools=[]
 const C=s=>new T.Color(s),V=T.Vector3
 const plum=C('#502639'),timber=C('#94463e'),ink=C('#2a1a38'),blue=C('#354572'),jade=C('#445a83')
 const brass=C('#dda059'),gold=C('#ffc66e'),straw=C('#ff9862'),shell=C('#fff3cb'),core=C('#ffd58f')
 const stone=C('#837b89'),dark=C('#645970')
 function turn(mesh,x,z,n,profile,angle=0){
  let prev
  for(const [y,r,c,k=1] of profile){
   const ring=[]
   for(let j=0;j<n;j++){
    const a=TAU*j/n+angle
    ring.push(mesh.v(x+cos(a)*r,y,z+sin(a)*r,c,k*(.94+.06*cos(a*3))))
   }
   if(prev)for(let j=0;j<n;j++){const b=(j+1)%n;mesh.quad(prev[b],prev[j],ring[j],ring[b])}
   prev=ring
  }
 }
 function shaft(x,z,y,H,w,c,n=8,mesh=solid){turn(mesh,x,z,n,[[y,w,c],[y+H,w,c],[y+H,.0001,c]],PI/n)}
 function rail(a,b,w,c,mesh=solid,N=6){
  const A=new V(...a),B=new V(...b),d=B.clone().sub(A).normalize()
  const u=new V(0,1,0);if(Math.abs(d.y)>.94)u.set(1,0,0)
  u.addScaledVector(d,-u.dot(d)).normalize()
  const v=new V().crossVectors(d,u),p=new V(),ends=[]
  for(const base of [A,B]){
   const ring=[]
   for(let j=0;j<N;j++){
    const angle=TAU*j/N+PI/N
    p.copy(base).addScaledVector(u,w*cos(angle)).addScaledVector(v,w*sin(angle))
    ring.push(mesh.v(p.x,p.y,p.z,c,1))
   }
   ends.push(ring)
  }
  for(let i=0;i<N;i++){const j=(i+1)%N;mesh.quad(ends[0][i],ends[0][j],ends[1][j],ends[1][i])}
 }
 function paper(x,y,z,R,detail=false){
  const profile=[]
  for(let j=0;j<=12;j++){
   const t=j/12,rad=R*(.53+.465*sin(PI*t)**.734)
   const height=y+R*(t-.5)*2.78
   profile.push([height,rad,j<2||j>10?straw:j<4||j>8?core:shell])
   if(detail&&j!==12){
    profile.push([height+R*.023,rad*1.003,straw,.57],[height+R*.043,rad,core])
   }
  }
  turn(hot,x,z,detail?16:10,profile)
  for(const k of [-1,1]){
   shaft(x,z,y+k*R*1.39-R*.09,R*.18,R*.613,ink)
   shaft(x,z,y+k*R*1.39-R*.039,R*.075,R*.627,brass)
  }
  if(detail){
   shaft(x,z,y-R*1.94,R*.57,R*.049,brass)
   turn(solid,x,z,8,[[y-R*2.61,R*.175,timber],[y-R*1.94,R*.057,timber],[y-R*1.89,R*.144,brass],[y-R*1.77,.001,brass]])
  }
  glints.push([x,y,z,R*7.12,.51])
 }
 // Counterbalanced lamps hung above the last two flowering drifts.
 function pole(x,z,s,h,R){
  const y=ground(x,z),p=x+s*.571
  block(x,z,.264)
  turn(solid,x,z,8,[[y-.12,.256,dark],[y+.071,.263,stone],[y+.118,.214,stone],[y+.287,.147,dark],[y+.288,.001,dark]])
  shaft(x,z,y+.16,h,.092,plum)
  rail([x-s*.185,y+h,z],[x+s*.778,y+h+.044,z],.07,timber,solid,6)
  rail([x,y+h-.4,z],[x+s*.44,y+h,z],.039,plum)
  for(const q of [.36,.49,h-.25,h+.111])shaft(x,z,y+q,.057,.102,brass)
  turn(solid,x,z,8,[[y+h+.165,.128,ink],[y+h+.239,.069,brass],[y+h+.318,.006,brass]])
  const drop=.31+R*1.36
  shaft(p,z,y+h-.32,.37,.018,ink)
  paper(p,y+h-drop,z,R,true);pools.push([p,z,1.81,.36])
 }
 pole(trailX(13.51)-2.031,13.51,1,2.91,.208)
 pole(trailX(10.96)+2.67,10.96,-1,2.86,.226)
 function pathLamp(x,z,height){
  const y=ground(x,z),h=height,Y=y+h*.68
  block(x,z,.319)
  const A=PI*.25
  turn(solid,x,z,4,[
   [y-.12,.383,dark],[y+.093,.397,stone],[y+.159,.318,stone],[y+.19,.172,dark],
   [Y-.18,.134,dark],[Y-.13,.248,stone],[Y-.081,.291,stone],[Y-.053,.257,brass],[Y,.268,ink],[Y,.003,ink]
  ],A)
  turn(hot,x,z,4,[[Y,.217,straw],[Y+.06,.211,core],[Y+.222,.19,shell],[Y+.32,.185,straw]],A)
  for(let j=0;j<4;j++){
   const a=A+j*PI*.5
   rail([x+cos(a)*.218,Y,z+sin(a)*.218],[x+cos(a)*.189,Y+.334,z+sin(a)*.189],.019,ink)
  }
  turn(solid,x,z,4,[[Y+.306,.296,ink],[Y+.355,.376,ink],[Y+.383,.39,brass],
   [Y+.401,.388,blue],[Y+.455,.213,jade],[Y+.574,.095,blue],[Y+.637,.004,brass]],A)
  glints.push([x,Y+.162,z,1.53,.42]);pools.push([x,z,1.54,.44])
 }
 for(const [x,z,h] of [[-2.26,16.53,1.17],[2.72,15.87,1.23],[-1.93,7.1,1.17],[2.49,6.62,1.13],
  [-2.09,2.65,1.06],[2.32,2.77,1.07],[-4.27,-4.12,1.28],[4.14,-4.26,1.26],
  [-7.61,-8.13,1.1],[7.52,-8.04,1.16]])pathLamp(x,z,h)
 // Six hips rise between low eaves, kicked-up corners and a single finial.
 const px=-.88,pz=-25.8
 const face=(a,R,h)=>[px+R*cos(a),h,pz+R*sin(a)]
 const N=6
 turn(solid,px,pz,N,[[-.18,3.17,dark],[.11,3.22,stone],[.174,3.249,dark],[.186,3.31,ink],[.39,3.49,plum],[.45,3.51,brass],[.481,3.48,timber],[.486,.001,timber]])
 for(let i=0;i<N;i++){
  const a=i*TAU/N,b=(i+1)*TAU/N
  const [x,,z]=face(a,2.74,0)
  shaft(x,z,-.5,4.29,.142,timber)
  for(const y of [.518,.83,2.93,3.324])shaft(x,z,y,.099,.18,brass)
  rail(face(a,2.74,3.13),face(b,2.74,3.13),.132,plum)
  rail(face(a,2.74,3.32),face(b,2.74,3.32),.129,timber)
  rail(face(a,2.74,.954),face(b,2.74,.954),.065,timber)
  rail(face(a,2.74,.65),face(b,2.74,.65),.06,plum)
  rail(face(a,2.74,2.53),face(a,3.46,3.16),.081,plum)
  const A=face(a,2.74,.51),B=face(b,2.74,.51)
  for(let j=1;j<8;j++)shaft(A[0]+(B[0]-A[0])*j/8,A[2]+(B[2]-A[2])*j/8,.51,.422,.035,plum,5)
  const [lx,,lz]=face(a,3.36,0)
  shaft(lx,lz,2.9,.64,.024,plum)
  paper(lx,2.605,lz,.219)
  const tip=(u,t)=>{
   const R=4.07*(1-t)+.081*t,corner=Math.pow(abs(2*u-1),3)
   return [px+R*((1-u)*cos(a)+u*cos(b)),3.24+1.805*t*t+.396*corner*(1-t)+.212*t,pz+R*((1-u)*sin(a)+u*sin(b))]
  }
  function abs(x){return Math.abs(x)}
  const rows=[]
  for(let k=0;k<=6;k++){
   const row=[]
   for(let j=0;j<=15;j++){
    const pt=tip(j/15,k/6)
    row.push(solid.v(...pt,k===0?blue:j%2===0?blue:jade,.83+.23*r()))
    if(j&&k)solid.quad(rows[k-1][j-1],row[j-1],row[j],rows[k-1][j])
    if(j&&k===0){
     rail(tip((j-1)/15,0),pt,.093,ink)
     rail(tip((j-1)/15,.031),tip(j/15,.031),.026,brass)
    }
    if(k&&j===0)rail(tip(0,(k-1)/6),pt,.081,brass)
   }
   rows.push(row)
  }
 }
 turn(solid,px,pz,9,[[5.1,.296,ink],[5.37,.188,brass],[5.5,.248,brass],[5.68,.087,ink],[6.21,.004,gold]])
 const [cx,cz]=[px,pz]
 shaft(cx,cz,.5,2.87,.123,plum)
 for(let i=0;i<4;i++){
  const [x,,z]=face(i*PI*.5+PI*.25,1.3,0)
  paper(x,2.11,z,.287)
 }
 // Tiny votive lights draw an arc out into the water. Leave the centre
 // of the reflected roof dark enough to still recognise its silhouette.
 for(let j=0;j<38;j++){
  const s=j%2?-1:1,t=(j+.5)/38,x=s*(3.54+24*t)+(r()-.5)*1.86,z=-17.6-7.61*sin(t*2.032)-r()*5.17
  const w=.071+r()*.078
  shaft(x,z,.015,.064,w*1.71,plum,4)
  turn(hot,x,z,5,[[.06,w,straw],[.06+1.4*w,w,shell],[.06+1.73*w,.42*w,core]])
  glints.push([x,.178,z,w*11,.57])
 }
 solid.finish(true,true);hot.finish(false,false)
 // One transparent draw for every lantern halo, with perspective size
 // and ordinary depth testing, so lights can be hidden by a passing bough.
 const geo=new T.BufferGeometry(),pos=[],attrs=[],idx=[]
 for(const [x,y,z,w,l] of glints){
  const i=pos.length/3
  for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(x,y,z);attrs.push(u,v,w,l)}
  idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('aFlare',new T.Float32BufferAttribute(attrs,4));geo.setIndex(idx)
 const clock={value:0}
 const fog=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock},
  vertexShader:`
   attribute vec4 aFlare;
   varying vec3 halo;
   uniform float clock;
   void main(){
    vec4 view=modelViewMatrix*vec4(position,1.);
    view.xy+=aFlare.xy*aFlare.z;
    view.z+=.32;
    gl_Position=projectionMatrix*view;
    halo=vec3(aFlare.xy,aFlare.w*(.966+.034*sin(clock*2.4+position.z*.64)));
   }`,
  fragmentShader:`
   varying vec3 halo;
   void main(){
    float r=length(halo.xy);
    gl_FragColor=vec4(1.,.431,.182,halo.z*(.54*exp(-r*4.)+.44*exp(-r*10.))*(1.-smoothstep(.78,1.,r)));
   }`
 })
 const halos=new T.Mesh(geo,fog)
 halos.name='Light through washi paper';halos.renderOrder=3;scene.add(halos)
 const radiance=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,
  depthWrite:false,blending:T.AdditiveBlending,opacity:.49})
 const pool=sheet(e,'Warm pools below evening lamps',radiance)
 for(const [x,z,R,k] of pools){
  const amber=C('#ff8542'),n=21
  let prev
  for(const d of [.001,.31,.63,1]){
   const ring=[]
   for(let j=0;j<n;j++){
    const a=j*TAU/n,X=x+cos(a)*R*d,Z=z+sin(a)*R*d
    ring.push(pool.v(X,ground(X,Z)+.079,Z,amber,k*(1-d)**3.7))
   }
   if(prev)for(let j=0;j<n;j++){
    const next=(j+1)%n;pool.quad(prev[j],ring[j],ring[next],prev[next])
   }
   prev=ring
  }
 }
 pool.finish(false,false)
 return t=>{clock.value=e.reduced?0:t}
}
