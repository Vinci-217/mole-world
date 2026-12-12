// A flowering cherry grows in open cups of old lateral wood. Its crown
// hangs from sprays near the outside of those cups, not from a topiary ball.
import {sheet,grainTexture,terrainMaterial} from './geometry.js'
import {clamp} from './layout.js'
const {cos,sin,floor,max,min,PI,abs,hypot}=Math,TAU=2*PI

function cherryPrint({T,seeded,mobile}){
 const img=document.createElement('canvas'),g=img.getContext('2d')
 const size=mobile?303:444,r=seeded(306728),n=()=>r()-.5
 img.width=img.height=size*4
 const ink=(k,h,t=0)=>'rgb('+floor(clamp(k)*255)+','+floor(clamp(h)*255)+','+t+')'
 function twig(x,y,X,Y,w){
  g.strokeStyle=ink(.21,.3,232);g.lineWidth=w;g.beginPath();g.moveTo(x,y)
  g.quadraticCurveTo(x*.42+X*.58+n()*.071,y*.51+Y*.49+n()*.06,X,Y);g.stroke()
 }
 function flower(x,y,radius,value,rose,detail){
  g.save();g.translate(x,y);g.rotate(r()*TAU);g.scale(radius,radius*(.6+r()*.41))
  g.beginPath()
  for(let j=0;j<5;j++){
   const s=.89+r()*.19
   g.moveTo(-.02,0);g.bezierCurveTo(-.54,.38,-.48,s,-.128,s)
   g.lineTo(-.014,s-.129);g.quadraticCurveTo(.066,s+.074,.235,s-.016)
   g.bezierCurveTo(.556,s-.106,.47,.28,.02,0)
   g.rotate(TAU/5)
  }
  g.fillStyle=ink(value,rose);g.fill()
  if(detail>0){
   g.beginPath()
   for(let j=0;j<5;j++){
    g.moveTo(0,0);g.quadraticCurveTo(-.23,.21,-.16,.51);g.quadraticCurveTo(.142,.45,0,0);g.rotate(TAU/5)
   }
   g.fillStyle=ink(value-.173,rose+.22);g.fill()
   g.beginPath();g.arc(0,0,.155,0,TAU);g.fillStyle=ink(.27,.92);g.fill()
   if(detail>=2){
    for(let j=0;j<8;j++){
     const length=.16+r()*.19
     g.beginPath();g.moveTo(0,0);g.lineTo(0,length);g.lineWidth=.02;g.strokeStyle=ink(.68,.62);g.stroke()
     g.beginPath();g.arc(0,length,.039,0,TAU);g.fillStyle=ink(.91,.48,123);g.fill()
     g.rotate(TAU/8)
    }
   }
  }
  g.restore()
 }
 for(let row=0;row<4;row++)for(let variant=0;variant<4;variant++){
  g.save();g.translate(variant*size,(4-row)*size);g.scale(size,-size)
  const mass=[16,9,4,2][row],bloom=[12,8,5,3][row],size0=[.074,.095,.123,.179][row]
  const sprays=[]
  for(let j=0;j<mass;j++){
   const rad=TAU*(j*.618+variant*.2),t=Math.sqrt((j+.28)/mass)
   let x=.5+cos(rad)*t*(.353-.039*row),y=.514+sin(rad)*t*(.317-.04*row)
   if(row>=2){x=.5+n()*.427;y=.27+.51*(j+.5)/mass+n()*.094}
   const light=.54+(y-.5)*.292+n()*.246,heat=.48+n()*.29
   sprays.push({x,y,light,heat})
   twig(.5,row>=2?.026:.32,x,y,.002+row*.0026)
  }
  sprays.sort((a,b)=>a.light-b.light)
  for(const p of sprays){
   for(let k=0;k<bloom;k++){
    const angle=r()*TAU,a=r()**.59*(.106+row*.007)
    const R=size0*(.63+r()*.56),x=p.x+cos(angle)*a,y=p.y+sin(angle)*a
    if(x<R||y<R||x+R>1||y+R>1)continue
    if(row>1)twig(p.x,p.y,x,y,.004)
    flower(x,y,R,p.light+n()*.213,p.heat+n()*.17,row)
   }
  }
  g.restore()
 }
 const atlas=new T.CanvasTexture(img);atlas.name='Five notched petals · stamens and flowering spurs';atlas.anisotropy=2
 return atlas
}
const breeze=`
 attribute vec4 flush;
 uniform float time;
 vec2 panel(){return (vec2(mod(flush.w,4.),floor(flush.w*.25))+uv)*.25;}
 vec3 spring(vec3 p){
  vec3 root=instanceMatrix[3].xyz;
  float t=p.y+.5;
  float air=sin(time*1.49+.76*root.x-.51*root.z)+.54*sin(time*2.07+root.y);
  float shiver=sin(3.4*time+flush.z+t+p.x*2.58);
  p.z+=.29*(.25-p.x*p.x)-.24*t*t+.105*p.x*t;
  p.z+=t*(.017*air+.024*shiver);p.x+=t*.026*air;p.y-=.016*shiver*t;
  return p;
 }
`
function petalPaint(T,map,time){
 const m=new T.ShaderMaterial({
  name:'Sakura · blue shade and sunlit ivory',side:T.DoubleSide,fog:true,
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),ink:{value:map},time},
  vertexShader:`
   #include <common>
   #include <fog_pars_vertex>
   ${breeze}
   varying vec2 where;
   varying vec3 tint;
   void main(){
    where=panel();
    vec4 p=modelMatrix*instanceMatrix*vec4(spring(position),1.);
    vec3 eye=normalize(cameraPosition-p.xyz);
    float face=abs(dot(eye,normalize(instanceMatrix[2].xyz)));
    float relief=sin(1.1*p.x+.57*p.z-.8*p.y)*.037+.036*cos(.91*p.y-p.z);
    float value=flush.y+.254*(uv.y-.47)+relief*1.24;
    float light=pow(max(0.,dot(-eye,vec3(-.412,.43,-.804))),9.);
    tint=vec3(value+.106*light,flush.x,face);
    vec4 mvPosition=viewMatrix*p;
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }
  `,
  fragmentShader:`
   #include <common>
   #include <fog_pars_fragment>
   uniform sampler2D ink;
   varying vec2 where;
   varying vec3 tint;
   void main(){
    vec4 brush=texture2D(ink,where);
    if(brush.a*smoothstep(.063,.328,tint.z)<.35)discard;
    float k=tint.x+(brush.r-.52)*.51;
    float blush=clamp(tint.y+.37*(brush.g-.51),0.,1.);
    vec3 shade=mix(vec3(.062,.025,.126),vec3(.168,.025,.125),blush);
    vec3 mid=mix(vec3(.569,.329,.532),vec3(.732,.127,.304),blush);
    vec3 clear=mix(vec3(.994,.801,.788),vec3(1.055,.489,.6),blush);
    vec3 a=mix(shade,mid,smoothstep(.02,.60,k));
    a=mix(a,clear,smoothstep(.47,.886,k));
    a=mix(a,vec3(1.12,1.038,.923),smoothstep(.845,1.22,k)*.824);
    a=mix(a,vec3(.955,.588,.171),smoothstep(.33,.51,brush.b));
    a=mix(a,vec3(.071,.025,.066),smoothstep(.51,.79,brush.b));
    gl_FragColor=vec4(a,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
   }
  `
 })
 m.map=map;m.alphaTest=.35
 const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide,map,alphaTest:.35})
 d.onBeforeCompile=s=>{
  s.uniforms.time=time
  s.vertexShader=breeze+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=panel();')
   .replace('#include <begin_vertex>','vec3 transformed=spring(position);')
 }
 return {m,d}
}

// The high two trees closest to the lens shelter the stone path. The
// lower, cold-white trees by the water let the moon rise above the inlet.
const landmarks=[
 [-4.2,11.36,7.84,4.1,.485,.23],[4.17,12.98,7.62,3.96,.443,.6],
 [-4.72,17.15,7.13,4.03,.39,.68],[4.25,19.09,8.52,4.06,.459,.147],
 [-5.27,5.07,6.21,3.14,.394,.53],[5.62,5.97,6.37,3.07,.388,.107],
 [-6.18,-.54,5.46,3.15,.391,.04],[6.43,-1.31,5.69,3.17,.369,.438],
 [-10.43,-6.29,5.36,3.25,.362,.547],[9.17,-6.81,5.53,3.46,.399,.251],
 [-9.89,-10.67,5.19,2.62,.27,.137],[9.77,-11.04,5.72,2.76,.302,.52],
 [-4.07,22.18,6.28,3.6,.356,.23],[2.92,23.28,7.29,3.62,.397,.553]
]
export function orchard(e){
 const {T,seeded,mobile,ground,block,scene}=e,V=T.Vector3
 const trees=landmarks.map(q=>q.slice()),pick=seeded(31459)
 for(let i=0;i<298;i++){
  const x=(pick()-.5)*42,z=pick()*33-9
  if(abs(x)<8.8||e.bank(x,z)<2||trees.some(q=>hypot(x-q[0],z-q[1])<4.17))continue
  trees.push([x,z,4.94+pick()*3.65,3.02+pick()*1.38,.26+pick()*.15,pick()*.72])
 }
 e.grain??=grainTexture(e)
 const bark=terrainMaterial(e,'Cherry bark · horizontal lenticels',`
  vec4 coarse=texture2D(uMottle,vec2(vSite.x+vSite.z*.69,vSite.y)*vec2(.092,.041));
  vec4 mark=texture2D(uMottle,vec2(vSite.x*.91+vSite.z*.54,vSite.y+.014*coarse.b)*vec2(.039,.4));
  diffuseColor.rgb*=.71+.39*coarse.r+.15*mark.b;
  diffuseColor.rgb+=vec3(.083,.059,.075)*smoothstep(.729,.93,mark.x*.76+.24*coarse.a);
 `,`
   vec3 n=inverseTransformDirection(normal,viewMatrix);
   float edge=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
   outgoingLight+=vec3(.151,.076,.123)*edge*smoothstep(-.32,.81,n.y-.72*n.z);
   outgoingLight+=vec3(.009,.004,.018);
 `)
 const wood=sheet(e,'Yoshino · old wood and pearl-grey bark',bark)
 const time={value:0},{m,d}=petalPaint(T,cherryPrint(e),time)
 const matrices=[],hue=[],S=new V(.075,.243,-.967).normalize(),A=new V(0,e.floor(0,18)+1.54,18)
 const ray=new V(),xx=new V(),yy=new V(),zz=new V(),matrix=new T.Matrix4()
 let total=0
 for(let id=0;id<trees.length;id++){
  const [x,z,H,spread,R,rose]=trees[id],hero=id<landmarks.length,far=!hero
  const y=ground(x,z),side=x<0?1:-1
  const r=seeded(100370+id*1331),n=()=>r()-.5,phase=r()*TAU,sp=seeded(id*2641+3913)
  const world=(dx,h,dz)=>new V(x+dx,y+h,z+dz)
  const tone=new T.Color(0x705073).lerp(new T.Color(0x986359),r()*.42)
  if(abs(x)<19&&z<22.9)block(x,z,R*1.33+.22)
  function limb(knots,widths,N,K,seed){
   const curve=new T.CatmullRomCurve3(knots,false,'catmullrom',.44)
   const forward=new V(),u=new V(),v=new V(),dir=new V(),p=new V()
   let prev=0
   for(let k=0;k<=K;k++){
    const t=k/K,center=curve.getPoint(t),f=t*(widths.length-1),i=min(widths.length-2,floor(f))
    const radius=widths[i]+(widths[i+1]-widths[i])*(f-i)
    curve.getTangent(t,forward)
    if(!k)abs(forward.x)<.86?u.set(1,0,0):u.set(0,0,1)
    u.addScaledVector(forward,-u.dot(forward)).normalize();v.crossVectors(forward,u)
    let start=-1
    for(let j=0;j<N;j++){
     const a=TAU*j/N,flute=sin(a*5+seed+t*.97)+.4*sin(a*3-t)
     dir.copy(u).multiplyScalar(cos(a)).addScaledVector(v,sin(a))
     p.copy(center).addScaledVector(dir,radius*(1+.081*flute))
     const q=wood.v(p.x,p.y,p.z,tone,(.86+.14*flute)*(.72+.28*clamp((p.y-y)*1.4)),[dir.x,dir.y,dir.z])
     if(!j)start=q
    }
    if(k)for(let j=0;j<N;j++){const a=(j+1)%N;wood.quad(prev+j,prev+a,start+a,start+j)}
    prev=start
   }
  }
  function print(center,a,elev,roll,w,h,row,value,heat,random=r){
   const variant=floor(random()*4)+4*row,seed=TAU*random()
   total++
   if(mobile&&((row===3&&total%2===0)||(far&&row>0&&total%3===0)))return
   ray.subVectors(center,A)
   const f=ray.dot(S)
   if(f>0&&f<34&&ray.addScaledVector(S,-f).length()<.074*f+.337*max(w,h)+.12)return
   const span=18-center.z
   if(id===0&&center.x> -3.17&&center.z>10.68&&center.y<4.81&&center.z<15.3)return
   if(id===1&&center.x<3.22&&center.z>10.2&&center.y<4.32)return
   if(span>0&&span<29&&abs(center.x-.018*span)<min(4.21,.146*span+.51)+.246*w&&center.y<A.y+.321*span+.13*h)return
   yy.set(cos(a)*cos(elev),sin(elev),sin(a)*cos(elev))
   xx.set(-sin(a),0,cos(a)).applyAxisAngle(yy,roll);zz.crossVectors(xx,yy)
   matrix.makeBasis(xx.multiplyScalar(w),yy.multiplyScalar(h),zz.multiplyScalar(h)).setPosition(center)
   matrix.toArray(matrices,matrices.length)
   hue.push(heat,value,seed,variant)
  }
  function cloud(center,angle,radius,light,heat,count=6){
   for(let j=0;j<count;j++){
    const a=angle+j*2.397+n()*.59,D=radius*(.11+r()*.47)
    const p=center.clone().add(new V(D*cos(a),radius*n()*.54,D*sin(a)))
    const s=(1.367+r()*.473)*radius
    print(p,a,.29+r()*.99,n()*1.51,s*1.18,s*(.76+r()*.27),0,light+(p.y-center.y)*.224+n()*.104,heat+n()*.11)
   }
  }
  // The flowering spurs cluster around the fork itself; fine, irregular
  // twigs take the eye from heavy sapwood into separate sprays of flowers.
  function spur(site,a,heat,value,length){
   const k=a+(sp()-.5)*2.74
   const bud=site.clone().add(new V(length*cos(k),(.43*sp()-.072)*length,length*sin(k)))
   const hinge=site.clone().lerp(bud,.53).add(new V(.066*(sp()-.5),.107,.086*(sp()-.5)))
   limb([site,hinge,bud],[.023,.011,.0021],4,2,k)
   for(let j=0;j<3;j++){
    const phi=k+j*2.29,hang=sp()*1.48-.71,s=.49+.4*sp()
    const p=bud.clone().add(new V(cos(phi),sin(hang),sin(phi)).multiplyScalar(.18))
    print(p,phi,hang,(sp()-.5)*1.19,s*1.04,s,j<2?1:2,value+sp()*.19,heat,sp)
   }
  }
  const tilt=hero?.51:.39
  const root=world(0,-.13,0),neck=world(side*tilt*R,H*.148,n()*R)
  const joint=world(side*.16,H*.276,n()*R*1.4)
  limb([root,world(side*.16*R,.46,.03),neck,joint],[1.54*R,1.1*R,.97*R,.69*R],hero?17:8,hero?10:5,phase)
  if(hero)for(let j=0;j<7;j++){
   const a=j*TAU/7+n()*.53,D=R*(2.32+r()*1.33)
   const pts=[.18,.46,.72,1].map((t,k)=>{
    const X=x+cos(a+.21*t)*t*D,Z=z+sin(a+.21*t)*t*D
    return new V(X,ground(X,Z)+[.41,.114,.037,-.081][k],Z)
   })
   limb(pts,[R*.47,R*.312,R*.193,.016],6,5,phase+j)
  }
  const trunks=hero?4:3
  for(let arm=0;arm<trunks;arm++){
   const theta=arm*TAU/trunks+phase+n()*.49
   const a=arm===0&&hero?(side===1?0:PI)+n()*.29:theta
   const D=spread*(.37+.21*r())
   const reach=H*(arm===0?.773:.707+r()*.195)
   const seat=arm%2?neck:joint
   const twist=n()*1.28
   const elbow=world(D*.36*cos(a+twist),H*(.356+n()*.06),D*.36*sin(a+twist))
   const hook=world(D*.82*cos(a-.2),H*.547,D*.82*sin(a-.2))
   const tip=world(D*cos(a),reach,D*sin(a))
   const R0=R*(.414+r()*.143)
   limb([seat,elbow,hook,tip],[R0,.738*R0,.358*R0,.013*R0],hero?10:5,hero?9:4,theta)
   const heat=rose+n()*.198
   if(hero){
    spur(hook,a+.66,heat,.465,.36)
    if(id<6)spur(hook,a-.73,heat,.49,.45)
   }
   cloud(tip,a,spread*(.392+r()*.128),.693+.118*r(),heat,far?5:7)
   const count=hero?4:3
   for(let j=0;j<count;j++){
    const from=j<=1?elbow:hook
    const a1=a+(j%2?1:-1)*(.207+r()*.93)
    const rad=spread*(.688+r()*.29),height=H*(.509+j*.069+n()*.118)
    const end=world(cos(a1)*rad,height,sin(a1)*rad)
    const mid=from.clone().lerp(end,.41).add(new V(n()*.34,n()*.27+.066,n()*.56))
    const up=mid.clone().lerp(end,.61).add(new V(n()*.216,.257+n()*.21,n()*.28))
    if(hero){
     mid.y+=.37*sin(2.33*arm+4.51*j+phase)
     mid.x+=.156*cos(arm+phase+j*.858)
     up.z+=.178*sin(j*2.5+arm)
     if(id===1){
      if(arm===0&&j===1){mid.y+=.52;up.y+=.27}
      if(arm===2&&j===0){mid.y-=.315;up.y+=.09}
     }
    }
    limb([from,mid,up,end],[R0*.344,R0*.199,R0*.088,.004],hero?6:4,hero?6:3,a1)
    const radius=spread*(.279+r()*.136)
    const value=.319+j*.097+.14*r()-.09*sin(a1)-.045*cos(a1)
    cloud(end,a1,radius,value,heat,far?5:6)
    if(hero){
     spur(mid,a1-.51,heat,value,.326)
     spur(up,a1+.53,heat,value+.039,.336)
     if(id<6)spur(end,a1,heat,value+.055,.245)
    }
    if(far)continue
    for(let b=0;b<3;b++){
     const a2=a1+(b-1)*.94+n()*.49
     const start=b?up:mid,radius2=radius*(.55+r()*.32)
     const stop=start.clone().add(new V(radius2*cos(a2),n()*.637,radius2*sin(a2)))
     const elbow=start.clone().lerp(stop,.47).add(new V(n()*.21,.167,n()*.21))
     limb([start,elbow,stop],[.029,.013,.0021],4,3,a2)
     for(let j=0;j<3;j++){
      const a3=a2+j*2.16+n()*.42,point=stop.clone().add(new V(.31*cos(a3),n()*.27,.31*sin(a3)))
      print(point,a3,n()*1.45,n()*1.46,radius2*1.35,radius2*.97,1,value+n()*.115,heat+n()*.22)
     }
     if(j>=3)continue
     for(let j=0;j<3;j++){
      const a3=a2+n()*.87,hang=-.32-r()*.94,len=.4+r()*.43
      const center=stop.clone().add(new V(cos(a3)*cos(hang),sin(hang),sin(a3)*cos(hang)).multiplyScalar(.419*len))
      print(center,a3,hang,n()*1.4,len*.96,len,j===2?3:2,value+n()*.275,heat+.11)
     }
    }
   }
  }
 }
 const mesh=wood.finish(true,true)
 // A single instanced batch uses a 4x4 hand-painted atlas at four scales.
 const g=new T.PlaneGeometry(1,1,2,2)
 g.setAttribute('flush',new T.InstancedBufferAttribute(new Float32Array(hue),4))
 const petals=new T.InstancedMesh(g,m,hue.length/4)
 petals.name='Clouds of translucent Yoshino and early rose sakura'
 petals.instanceMatrix.array.set(matrices);petals.instanceMatrix.needsUpdate=true
 petals.castShadow=true;petals.customDepthMaterial=d;petals.computeBoundingSphere();petals.boundingSphere.radius+=.51
 scene.add(petals)
 scene.userData.cherries={trees:trees.length,close:landmarks.length,sprays:petals.count,tris:mesh.geometry.index.count/3+8*petals.count}
 return t=>{time.value=e.reduced?0:t}
}
