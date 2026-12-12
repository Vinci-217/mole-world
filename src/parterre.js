// The head gardener's cuttings. These are actual bent surfaces at the two
// visitor entrances, not the same meadow sprite enlarged for the foreground.
import {random,mix,clamp} from './layout.js'

const {sin,cos,PI,sqrt,pow}=Math, tau=2*PI
function paint(env){
 const {T,frame}=env
 return new T.ShaderMaterial({
  side:T.DoubleSide,lights:true,fog:true,vertexColors:true,
  uniforms:{...T.UniformsUtils.merge([T.UniformsLib.lights,T.UniformsLib.fog]),...frame},
  vertexShader:`
   #include <common>
   #include <fog_pars_vertex>
   #include <shadowmap_pars_vertex>
   attribute vec3 organ;
   uniform float airTime;
   varying vec3 pigment, blade, point, axis;
   void main(){
    pigment=color; blade=organ; axis=normal;point=position;
    vec4 worldPosition=vec4(point,1.);
    vec3 transformedNormal=mat3(viewMatrix)*normal;
    vec4 mvPosition=viewMatrix*worldPosition;
    gl_Position=projectionMatrix*mvPosition;
    #include <shadowmap_vertex>
    #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <common>
   #include <packing>
   #include <shadowmap_pars_fragment>
   #include <fog_pars_fragment>
   varying vec3 pigment, blade, point, axis;
   uniform vec3 sunDir,sunColor;
   uniform float sunFlux,moonFlux;
   uniform sampler2D dustTex;
   void main(){
    float lit=1.;
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
     DirectionalLightShadow d=directionalLightShadows[0];
     lit=getShadow(directionalShadowMap[0],d.shadowMapSize,d.shadowIntensity,
       d.shadowBias,d.shadowRadius,vDirectionalShadowCoord[0]);
    #endif
    vec3 n=normalize(axis)*(gl_FrontFacing?1.:-1.);
    float thin=step(.5,blade.z)*(1.-step(2.5,blade.z));
    float ndl=dot(n,sunDir);
    vec3 base=pigment;
    float along=blade.y, across=abs(blade.x);
    float gold=0.;
    float fruit=0.;
    if(blade.z>.5 && blade.z<1.5){
     // A crease and a one-sided wash articulate the fold. No mirror lobe.
     float scale=1.-smoothstep(.045,.21,fwidth(blade.x));
     float edge=1.-smoothstep(.014,.079,across);
     float vein=abs(fract(5.1*along-.84*across-1.49*across*along+.5)-.5);
     base*=1.+scale*(.25*edge+.13*(1.-smoothstep(.0,.105,vein)));
     base*=mix(vec3(.76,.96,1.20),vec3(1.08,1.,.83),smoothstep(-.19,.13,blade.x+.18*along));
     gold=smoothstep(.48,.94,along+.19*blade.x);
    }else if(blade.z>1.5 && blade.z<2.5){
     base*=1.+.04*cos(blade.x*22.+along*4.)*along;
     base*=mix(vec3(.91,.73,.88),vec3(1.09,1.,.99),smoothstep(.29,.72,along));
     gold=smoothstep(.78,.97,along-.09*blade.x);
    }else if(blade.z>2.5 && blade.z<3.5){
     vec2 u=(point.xy+point.z*vec2(.52,.87))*1.08;
     vec2 freckle=texture2D(dustTex,u).rg;
     base*=1.-.28*smoothstep(.65,.8,freckle.g);
     // A broken painted highlight remains tied to the sun as the camera moves.
     fruit=smoothstep(.86,.95,ndl+.075*freckle.r)*smoothstep(.25,.39,along)*(1.-smoothstep(.56,.68,along));
    }else if(blade.z>3.5){
     // Two cross-projections keep the cut hedge readable from all angles.
     vec2 u=point.xz+point.y*vec2(.38,1.31);
     vec2 v=point.xy+point.z*vec2(1.11,.41);
     vec3 fleck=texture2D(dustTex,.083*u).rgb;
     vec3 speck=texture2D(dustTex,.09*v).rgb;
     vec3 wash=texture2D(dustTex,.024*u).rgb;
     float detail=smoothstep(.40,.72,.5*fleck.g+.5*speck.b);
     base*=.61+.31*detail+.41*wash.b+.15*smoothstep(.68,.76,fleck.r);
     gold=smoothstep(.54,.74,.59*speck.g+.41*fleck.b);
    }
    float face=mix(ndl,.79*abs(ndl)+.08,thin);
    float sunlit=(.26*max(0.,face)+.74*smoothstep(.1,.58,face))*smoothstep(.14,.84,lit);
    float up=mix(n.y,abs(n.y),thin);
    vec3 fill=mix(vec3(.29,.43,.66),vec3(.067,.129,.242),moonFlux)*(.87+.19*up);
    vec3 key=mix(vec3(1.06,.98,.77),sunColor,.52)*(.11+sunFlux);
    vec3 c=base*(fill+key*(.10+.85*sunlit));
    c+=key*sunlit*(gold*base*vec3(.23,.14,.036)+fruit*vec3(.135,.097,.043));
    c+=(1.-sunlit*sunFlux)*mix(vec3(.006,.022,.032),vec3(.033,.009,.021),step(1.5,blade.z)*(1.-step(3.5,blade.z)));
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
   }`
 })
}

export function parterre(env){
 const {T,land,trail,shade,block,mobile}=env
 const rng=random(69310),vary=(a,b)=>mix(a,b,rng())
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
 const yAxis=V(0,1,0),zAxis=V(0,0,1),mat=paint(env)
 const colorCache=new Map()
 const get=c=>{
  if(typeof c==='object')return c
  let v=colorCache.get(c)
  if(!v){v=new T.Color(c);colorCache.set(c,v)}
  return v
 }
 const local=(p,x,y,z)=>V(p.x+x,p.y+y,p.z+z)
 const blend=(a,b,t)=>get(a).clone().lerp(get(b),t)
 let pos=[],rgb=[],tag=[],indices=[]
 function vertex(p,c,w=1,u=0,v=0,kind=0){
  const col=get(c);rgb.push(col.r*w,col.g*w,col.b*w);tag.push(u,v,kind)
  return pos.push(p.x,p.y,p.z)/3-1
 }
 function surface(rows,cols,emit){
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   emit(i/cols,j/rows,i,j)
   if(i&&j){
    const v=pos.length/3-1,u=v-cols-1
    indices.push(u-1,u,v,v,v-1,u-1)
   }
  }
 }
 const lots=[]
 function finish(name,far=78,cast=true){
  if(!indices.length)return
  const g=new T.BufferGeometry()
  for(const [key,data] of [['position',pos],['color',rgb],['organ',tag]])g.setAttribute(key,new T.Float32BufferAttribute(data,3))
  g.setIndex(indices)
  g.computeVertexNormals();g.computeBoundingSphere()
  const mesh=new T.Mesh(g,mat)
  mesh.castShadow=cast;mesh.receiveShadow=true;mesh.name=name
  mesh.matrixAutoUpdate=false;env.scene.add(mesh)
  lots.push([mesh,(g.boundingSphere.radius+far)**2])
  pos=[];rgb=[];tag=[];indices=[]
 }
 // Ribbon stems and the rotating face directions of the flower heads all
 // share this frame; a hanging fruit is still attached viewed from below.
 function frame(dir,turn=0){
  const axis=dir.clone().normalize()
  const right=V().crossVectors(Math.abs(axis.y)>.91?zAxis:yAxis,axis).normalize()
  right.applyAxisAngle(axis,turn)
  return [axis,right,V().crossVectors(axis,right)]
 }
 function twig(row,r,c=0x675230,n=5){
  const pts=row.length>2?new T.CatmullRomCurve3(row).getPoints((row.length-1)*2):row
  let side=frame(pts[1].clone().sub(pts[0]))[1]
  for(let j=0;j<pts.length;j++){
   const axis=pts[Math.min(j+1,pts.length-1)].clone().sub(pts[Math.max(0,j-1)]).normalize()
   side.addScaledVector(axis,-side.dot(axis)).normalize()
   const up=V().crossVectors(axis,side),s=j/(pts.length-1)
   const radius=r*(1-.69*s)
   for(let i=0;i<=n;i++){
    const a=tau*i/n,pt=pts[j].clone().addScaledVector(side,radius*cos(a)).addScaledVector(up,radius*sin(a))
    const v=vertex(pt,c,.68+.32*s,.5,s,0)
    if(i&&j){const u=v-n-1;indices.push(u-1,u,v,v,v-1,u-1)}
   }
  }
 }
 function leaf(origin,a,length,rise,color,tilt=0,wide=.345,bend=.25,curl=.14){
  const X=cos(a),Z=sin(a),t=sin(tilt),c=cos(tilt)
  const hero=length>.235,n=hero?8:4
  const sway=sin(origin.x*7+origin.y*3+a)
  surface(n,hero?4:2,(u,v)=>{
   const side=2*u-1
   const radius=length*wide*pow(Math.max(.001,sin(PI*v)),.73)*(1.33-.64*v)*(1+.078*sway*side)
   const d=radius*side
   const step=v*length
   const cross=c*d+sway*length*.157*sin(v*PI)
   const p=local(origin,X*step-Z*cross,rise*v+bend*length*sin(PI*v)+t*d+curl*Math.abs(d)+length*.058*(side*side+.78*side*sway)*sin(PI*v),Z*step+X*cross)
   vertex(p,color,(.60+.54*v)*(1-.09*side),side,v,1)
  })
 }
 const greens=[0x356c48,0x41883c,0x327347,0x548a38,0x8ba639,0x84a946]
 const green=()=>greens[Math.floor(rng()*greens.length)]
 function floret(center,dir,r,kind=0){
  const [h,v,w]=frame(dir,rng()*tau)
  const n=5, white=kind===0, tint=white?0xfffbea:kind===1?0x9593ff:0x6451d9
  for(let i=0;i<n;i++){
   const a=tau*i/n,ca=cos(a),sa=sin(a)
   surface(3,2,(u,t,j,k)=>{
    const x=r*t*(1-.16*Math.abs(2*u-1)),y=(2*u-1)*r*[.01,.338,.488,.28][k]
    const f=r*(.19*t+.256*pow(t,3)+.136*Math.abs(2*u-1))
    const p=center.clone().addScaledVector(h,f).addScaledVector(v,x*ca-y*sa).addScaledVector(w,x*sa+y*ca)
    vertex(p,k===0?(white?0xffac17:0xfffece):tint,.72+.4*t,2*u-1,t,2)
   })
  }
  const p=center.clone().addScaledVector(h,r*.222)
  const m=vertex(p,white?0xffc72c:0xffeefc,1,.5,1,2)
  for(let j=0;j<8;j++){
   const a=tau*j/8
   vertex(p.clone().addScaledVector(v,r*.214*cos(a)).addScaledVector(w,r*.214*sin(a)).addScaledVector(h,-r*.11),
    white?(j%2?0xff8007:0xffda3f):0xfff5b1,1,.5,1,2)
   indices.push(m,m+1+j,m+1+(j+1)%8)
  }
 }
 function rose(center,dir,r,bud=false,hero=false){
  const [h,v,w]=frame(dir,rng()*tau)
  const plies=bud?2:hero?4:3
  const base=0xd7301c,tip=0xffe491
  for(let j=0;j<plies;j++){
   const f=j/(plies-1),n=bud?4:3+j,spread=1.33*PI/n
   const shift=tau*rng()
   const back=blend(base,0xfa751f,.09+.61*f)
   const lip=blend(0xff9d32,tip,f)
   for(let i=0;i<n;i++){
    const a=i/n*tau+shift,flex=vary(.88,1.09)
    surface(hero?5:3,hero?6:4,(u,t)=>{
     const q=u*2-1, arc=a+spread*q*(.72+.37*t)+.71*t
     const closed=.21+.68*f
     const rad=r*flex*(.044+.16*f+.049*q+closed*(.65*t+.214*sin(t*PI))+.149*pow(t,5)*(.51+f)-.047*t*q*q)
     const lift=r*flex*(.05+(1.13-.315*f)*t+.058*sin(9*u+i)*t-.237*q*q*t*t-.095*pow(t,6))
     const p=center.clone().addScaledVector(h,lift).addScaledVector(v,rad*cos(arc)).addScaledVector(w,rad*sin(arc))
     const dye=blend(back,lip,clamp(pow(t,1.23)+.05*q))
     vertex(p,dye,.62+.49*t+.12*q,q,t,2)
    })
   }
  }
  // Raised heart closes the seams where the three inner petals curl.
  surface(5,9,(u,t)=>{
   const a=u*tau+t,rad=r*(.009+.21*sin(PI*t))
   const p=center.clone().addScaledVector(h,r*(.49+.37*t)).addScaledVector(v,rad*cos(a)).addScaledVector(w,rad*sin(a))
   vertex(p,blend(0xc34006,0xffb72a,t),.62+.46*t,u,t,2)
  })
  for(let i=0;i<5;i++){
   const a=i*tau/5,ca=cos(a),sa=sin(a)
   surface(3,2,(u,t)=>{
    const d=r*(t*.84-.11),wi=r*(u*2-1)*(.01+.211*sin(PI*t))
    const p=center.clone().addScaledVector(h,r*(.18*sin(PI*t)-.26*t*t)).addScaledVector(v,ca*d-sa*wi).addScaledVector(w,sa*d+ca*wi)
    vertex(p,0x4e7a2c,.8+.37*t,u,t,1)
   })
  }
 }
 function bush(x,z,height,width,count,hero=false,direction=PI*.5){
  const y=land(x,z)
  const base=V(x,y-.117,z)
  shade(x,z,width*1.45,.51)
  const n=mobile?Math.ceil(count*.77):count
  for(let i=0;i<n;i++){
   const a=i*2.39996+rng()*.51
   const d=width*sqrt((i+.15)/n)*vary(.80,1.04)
   const dx=cos(a)*d,dz=sin(a)*d
   const h=height*(1-.42*(d/width)**1.61)*vary(.84,1.17)+.08
   const foot=local(base,dx*.18,0,dz*.18)
   const tip=local(base,dx,h,dz)
   const mid=local(base,dx*.54-.072*dz,h*.68,dz*.62+.11*dx)
   twig([foot,mid,tip],.014,0x526127)
   const small=rng()<.19, size=(hero?.157:.112)*vary(.81,1.12)*(small?.72:1)
   const tilt=direction+.96*sin(a*2)+.49*cos(a)
   rose(tip,V(cos(tilt),.52+rng()*.91,sin(tilt)),size,small,hero&&i<8&&!mobile)
   for(let j=0;j<4;j++){
    const p=mid.clone().lerp(j>0?tip:foot,j===0?.37:(j-.45)/2.9)
    const phi=a+2.39*j,l=vary(.201,.351)*(hero?1:.75),lift=vary(-.096,.192)
    const end=local(p,l*.42*cos(phi),lift*.45,l*.42*sin(phi))
    twig([p,end],.007,0x41622c,3)
    leaf(end,phi,l*.84,lift*.52,green(),vary(-1,1))
    for(const s of [-1,1])leaf(p,phi+.62*s,l*.74,lift*.44,green(),vary(-.91,.91))
   }
  }
 }
 function pear(tip,size){
  const stem=local(tip,-.064*size,-.094*size,.026)
  twig([tip,local(tip,-.037,-.025,.009),stem],.011,0x5f3622)
  const rings=[[-.002,.01],[-.031,.052],[-.068,.063],[-.133,.094],[-.179,.123],[-.24,.132],[-.287,.116],[-.32,.075],[-.333,.028],[-.32,.009]]
  surface(rings.length-1,17,(u,t,j,i)=>{
   const a=u*tau,r=rings[i][1]*size*(1+.029*cos(5*a+.12*i))
   const p=local(stem,cos(a)*r+.021*t,rings[i][0]*size,sin(a)*r)
   const c=blend(0xa7b737,0xffce2e,clamp(t*1.09+.16*cos(a*2)))
   vertex(p,c,.68+.42*sin(t*PI),u,t,3)
  })
  leaf(stem,2.79,.244,-.087,0x729c2e,.77)
 }
 // The espalier is threaded through the stone jamb, then trained back down
 // toward the viewer. Blossoms on the newest wood, fruit on the older arms.
 function espalier(){
  const root=V(-2.99,11.18,35.16)
  const main=[root,V(-2.89,12.51,35.21),V(-2.86,13.36,35.26),V(-2.67,14.04,35.18),
   V(-2.43,14.81,34.91),V(-1.86,15.29,34.82),V(-1.17,15.34,34.72),V(-.49,15.47,34.84)]
  const side=[main[2],V(-2.89,13.84,34.37),V(-2.73,14.51,33.94),V(-2.27,15.16,33.47),V(-1.55,15.11,33.65)]
  const twiglet=[main[4],V(-2.08,15.19,34.78),V(-1.53,14.99,34.33),V(-1.32,14.86,34.38)]
  for(const [k,arm] of [main,side,twiglet].entries()){
   twig(arm,k?.036:.072,0x674129,9)
   const arc=new T.CatmullRomCurve3(arm),n=[42,19,12][k]
   for(let j=1;j<=n;j++){
    const p=arc.getPointAt(j/n)
    const a=k===0&&p.y<14.6?.71*sin(j*2.39):1.7+2.39*j
    const u=local(p,.183*cos(a),vary(-.13,.16),.123*sin(a))
    twig([p,u],.012,0x57642e)
    const len=vary(.22,.386)
    leaf(p,a,len,vary(-.13,.19),green(),vary(-1.1,1.21),.387,.225)
    leaf(u,a+.58,len*.69,vary(-.20,.08),green(),vary(-1.2,1.08),.396,.31)
    if((j+2)%6===0)floret(u,V(.38,vary(.24,.91),1),vary(.084,.119))
   }
  }
  pear(main[3],1.03);pear(twiglet.at(-1),.93)
 }
 // Cut yew: one low-frequency base shape, fine leaf pairs projecting from
 // the cut surface. Its crown reads even at the far end of the garden.
 function clipped(x,y,z,rx,height,rz,cone=false,shadow=.86){
  const phase=rng()*tau,ring=mobile?12:17
  const flank=v=>cone?.034+.955*pow(1-v,.79):pow(Math.max(.00001,sin(PI*v)),.476)
  const surfacePoint=(u,v)=>{
   const r=flank(v)*(1+.023*sin(6*u+phase+v*7)+.015*cos(v*14+u*8))
   return V(x+rx*cos(u)*r,y+height*v,z+rz*sin(u)*r)
  }
  surface(8,ring,(u,v)=>{
   const c=blend(0x1f4f36,0x609235,pow(v,1.26))
   vertex(surfacePoint(tau*u,v),c,shadow*(.74+.47*v),u,v,4)
  })
  const n=Math.ceil((mobile?105:216)*Math.max(.50,rx*height*.68))
  for(let i=0;i<n;i++){
   const a=i*2.39996+phase,t=vary(.04,1)
   const from=surfacePoint(a,t),l=vary(.063,.129)
   const c=blend(0x1b4d34,0x8ab044,clamp(t*.54+rng()*.28))
   const dx=l*cos(a),dz=l*sin(a)
   const m=vertex(local(from,-dx*.17,-.28*l,-dz*.17),c,.57*shadow,0,0,4)
   vertex(local(from,.47*dx-.43*dz,.42*l,.47*dz+.43*dx),c,shadow,-1,.53,4)
   vertex(local(from,.59*dx+.44*dz,.48*l,.59*dz-.44*dx),c,.81*shadow,1,.53,4)
   vertex(local(from,dx,l*.89,dz),c,1.06*shadow,0,1,4)
   indices.push(m,m+1,m+2,m+2,m+1,m+3)
  }
 }
 function topiary(x,z,scale,tiers=false){
  const y=land(x,z),base=V(x,y-.29,z)
  const tip=local(base,0,2.42*scale+.18,0)
  twig([base,tip],.108*scale,0x59412a,9)
  const rows=tiers?[[.26,1.14,1.17],[1.53,.91,.69],[2.31,.69,1.18]]:[[.17,.71,2.76]]
  for(const [i,[lift,r,h]] of rows.entries()){
   clipped(x,y+lift*scale,z,r*scale,h*scale,r*scale,i===rows.length-1,1)
  }
  const size=(tiers?.876:.51)*scale
  if(trail(x,z)>size+1.41)block(x,z,size)
  shade(x,z,1.72*scale,.36)
 }
 function border(x1,z1,x2,z2,n,rise=.6){
  for(let i=0;i<n;i++){
   const t=(i+.5)/n,x=mix(x1,x2,t),z=mix(z1,z2,t)
   const y=land(x,z),r=rise*vary(.76,.926)
   clipped(x,y-.12,z,r,r*1.73,r*.89,false,.90)
   shade(x,z,r*1.45,.46)
   if(trail(x,z)>1.51+r)block(x,z,r*.57)
  }
 }
 function box(x,y,z,w){
  const n=mobile?10:16
  for(let i=0;i<n;i++){
   const u=(i+.36)/n,a=tau*i*.382
   const root=V(x+w*(u-.5),y-.032,z+.079*sin(a))
   const len=vary(.11,.31)*(1-.24*cos(a))
   const p=local(root,.068*cos(a),len,.135*sin(a)+.077)
   twig([root,p],.009,0x487130,4)
   for(let j=0;j<4;j++)leaf(root,j*1.59+a,.223,vary(.032,.248),green(),vary(-.96,.96))
   floret(p,V(.33*cos(a),.59,1),vary(.065,.13),i%3?1:0)
   if(i%5===0){
    const spill=local(root,.104*cos(a),-.38,.25)
    twig([root,local(root,.03,.039,.22),spill],.012,0x44742c)
    for(let j=0;j<6;j++)leaf(spill.clone().lerp(root,j*.092),j*2.399,.129,-.106,green(),.7)
   }
  }
 }
 function climbingClematis(){
  const mid=-21.9
  for(const s of [-1,1]){
   const base=V(mid+s*1.53,6.27,-24.53)
   const vine=[base,local(base,s*.28,1.16,-.04),local(base,s*.02,2.41,-.07),
    local(base,-.61*s,3.27,.12),local(base,-1.55*s,3.61,.07)]
   twig(vine,.051,0x5f4c27,8)
   const arc=new T.CatmullRomCurve3(vine)
   for(let j=0;j<30;j++){
    const p=arc.getPointAt((j+.2)/30)
    const a=j*2.4,r=vary(.139,.32)
    const tip=local(p,r*cos(a),r*.59*sin(a),r*.63)
    twig([p,tip],.009,0x61802d,3)
    leaf(p,a,r*.89,vary(-.18,.23),green(),vary(-1,1),.41)
    leaf(tip,a+.6,r*.77,-.19,green(),vary(-.94,1.13),.36)
    if(j%2||j>22)floret(tip,V(vary(-.31,.31),.26,1),vary(.078,.183),j%4?2:0)
   }
  }
 }
 // A local wildflower of the meadow: red recurved rays, a round mint
 // receptacle and a little halo of split white parachutes on it.
 function seedheads(x,z,s,n){
  const base=V(x,land(x,z)-.066,z)
  for(let j=0;j<n;j++){
   const a=2.39996*j+.74,dx=s*cos(a)*.24*j,dz=s*sin(a)*.154*j
   const head=local(base,dx,s*(j===0?1.31:1.12-.11*j),dz)
   const heel=local(base,dx*.11+.07,s*.415,dz*.1)
   const bend=local(head,-.13*s,-.29*s,.04*s)
   twig([base,heel,bend,head],.023*s,0x9b5234,7)
   for(let i=0;i<7;i++){
    const t=i/6,p=heel.clone().lerp(bend,.76*t)
    const d=2.4*i+a,w=s*(.246+.114*cos(i*3))
    leaf(p,d,w,s*(.082+.12*sin(i)),i%2?0x6f8c41:0x386849,.38*cos(i),.23,.45)
   }
   const r=s*(.91+.09*cos(a))
   for(let i=0;i<12;i++){
    const f=i*tau/12+a,c=cos(f),d=sin(f),len=r*(.222+.028*cos(7*f))
    surface(5,3,(u,v)=>{
     const q=u*2-1,l=len*(.167+.81*sin(2.18*v)+.094*v)
     const w=len*q*(.014+.226*pow(Math.abs(sin(2.81*v)),.74))
     const p=local(head,c*l-d*w,len*(.27*sin(PI*v)-1.01*v*v+.17*q*q*v),d*l+c*w)
     vertex(p,blend(0xaf231e,i%3?0xff7756:0xff9d60,v),.81+.28*v,q,v,2)
    })
   }
   const centre=local(head,0,.096*r,0),core=.136*r
   surface(7,12,(u,v)=>{
    const w=core*sin(PI*v)
    const p=local(centre,cos(tau*u)*w,-core*cos(v*PI),sin(tau*u)*w)
    vertex(p,blend(0x4aada4,0xd6fff9,v),.92+.22*v,u,v,2)
   })
   for(let i=0;i<(mobile?22:42);i++){
    const a=i*2.39996,up=.086+.90*i/(mobile?22:42),side=sqrt(1-up*up)
    const dir=V(cos(a)*side,up,sin(a)*side)
    const root=centre.clone().addScaledVector(dir,core*.79)
    const tip=centre.clone().addScaledVector(dir,core*(1.27+.217*sin(i*5)))
    const east=V(-sin(a),0,cos(a))
    const m=vertex(root,0x97cfb3)
    vertex(tip.clone().addScaledVector(east,.0049*r),0xffffef)
    vertex(tip.clone().addScaledVector(east,-.0049*r),0xfffef4)
    indices.push(m,m+1,m+2)
    const right=V().crossVectors(east,dir)
    for(let j=0;j<3;j++){
     const f=tau*j/3
     const p=tip.clone().addScaledVector(dir,.021*r).addScaledVector(east,.03*r*cos(f)).addScaledVector(right,.031*r*sin(f))
     const k=vertex(p,0xfffff7,1.3)
     indices.push(m+1,m+2,k)
    }
   }
  }
 }
 espalier()
 bush(-2.49,34.41,1.51,.709,16,true,1.04)
 bush(1.97,34.52,1.347,.681,12,true,2.26)
 seedheads(-3.91,31.53,.89,3)
 finish('蔷薇门 · 梨树、花蕾与黄玫瑰',37)
 bush(-11.89,10.01,1.43,.83,11,false,1.07)
 bush(-6.03,9.41,1.15,.708,8,false,2.48)
 bush(-11.63,-11.99,1.11,.702,9,false,1.22)
 bush(-6.39,-10.39,1.19,.67,7,false,1.84)
 seedheads(-4.68,9.36,.627,3)
 seedheads(-7.41,17.68,.71,3)
 finish('溪畔 · 四角蔷薇',45)
 for(const x of [-27.9,-25.1,-18.7,-15.9])box(x,7.34,-24.72,1.56)
 for(const x of [-27.08,-21.9,-16.72])box(x,11.3,-24.89,1.4)
 climbingClematis()
 finish('花窗 · 铁线莲与矮牵牛',87)
 topiary(-28.21,-22.32,1.08,true)
 topiary(-16.02,-22.22,1.3,true)
 topiary(-11.3,-23.1,.91)
 topiary(-5.51,-23.12,1.09)
 topiary(-13.62,-18.91,.86)
 topiary(-24.82,-19.86,.84)
 border(-30,-21.45,-24.91,-21.45,6,.74)
 border(-18.78,-21.33,-13.64,-21.33,6,.71)
 border(-13.11,-22.17,-6.11,-22.17,8,.725)
 border(-19.22,-39.03,-23.16,-39.08,5,.62)
 finish('修剪园 · 树篱与阶梯紫杉',103)
 topiary(-9.99,17.69,.81,true)
 // Keep the front door visible from the bridge approach.
 bush(-14.51,-12.75,.84,.54,9,false,.95)
 topiary(-5.47,-12.18,.915)
 topiary(-7.82,-40.5,1.13)
 topiary(-.57,-32.23,1.12,true)
 border(-14.7,-13.4,-15.31,-16.5,5,.53)
 border(-4.9,-12.42,-1.81,-14.22,5,.594)
 finish('修剪园 · 桥头与花田',97)
 return ({camera})=>{
  for(const [mesh,limit] of lots)mesh.visible=mesh.geometry.boundingSphere.center.distanceToSquared(camera.position)<limit
 }
}
