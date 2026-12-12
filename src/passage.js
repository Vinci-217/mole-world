// Cut limestone, slate roofs and ornamental ironwork.
// All distances are in metres, and all geometry (including the carvings) is
// built here. The keystone curve is the same curve the player walks on.
import { pavingFloor } from './terrain.js'
import { estate } from './manor.js'
import { clamp,mix,random,spurPosts } from './layout.js'
const {sin,cos,PI,pow,sqrt,abs,max,min,hypot,floor}=Math, TAU=PI*2
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
const add=(p,q)=>[p[0]+q[0],p[1]+q[1],p[2]+q[2]]
const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]]
const scale=(p,s)=>[p[0]*s,p[1]*s,p[2]*s]
const at=(p,v,s)=>[p[0]+v[0]*s,p[1]+v[1]*s,p[2]+v[2]*s]
const lerp=(p,q,a)=>[mix(p[0],q[0],a),mix(p[1],q[1],a),mix(p[2],q[2],a)]
const unit=p=>scale(p,1/(hypot(...p)||1))
const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]]
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i,n===1?0:i/(n-1)))
const datum=(x,y,z)=>(u,v,w)=>[x+u,y+v,z+w]
const ROCK=0,CEDAR=1,BRASS=2,PLANT=3,GLOW=4,WALL=6,SLATE=7,PANE=8,PAVER=9

// Periodic, hand-built material plate. R: cloudy stone colour; G: pore relief;
// B: iron fissures; A: the loaded/dry strokes along the fibres of the wood.
// Reading this instead of evaluating noise per fragment is useful on phones.
function plate(T){
 const r=random(129845),N=256,data=new Uint8Array(N*N*4)
 const tables=seq(8,i=>Float32Array.from({length:4**(i+1)},()=>r()))
 function lattice(x,y,i){
  const t=tables[i],n=2<<i
  x*=n;y*=n
  let a=floor(x),b=floor(y),u=x-a,v=y-b
  u*=u*(3-2*u);v*=v*(3-2*v)
  const l=a&(n-1),h=(a+1)&(n-1),s=(b&(n-1))*n,w=((b+1)&(n-1))*n
  return mix(mix(t[s+l],t[s+h],u),mix(t[w+l],t[w+h],u),v)
 }
 for(let i=0;i<N*N;i++){
  const x=(i%N)/N,y=floor(i/N)/N
  const broad=lattice(x,y,1),fine=lattice(x,y,5),finer=lattice(x,y,6),grain=r()
  const u=x+.123*(broad-.5)+.032*(lattice(x,y,3)-.5)+.009*(fine-.5)
  const v=y+.073*(lattice(x+.3,y,2)-.5)+.016*(lattice(x,y,4)-.5)+.003*(finer-.5)
  const a=lattice(u,v,2),b=lattice(u,v,3),c=lattice(u,v,4)
  const veins=abs(lattice(u,v,1)-.52+.12*(a-.5)+.038*(b-.5))
  const fibre=y+.014*sin(TAU*x)+.023*broad+.016*lattice(x,y,2)+.005*c
  const line=.37+.38*sin(TAU*(22*fibre+1.4*broad))+.25*sin(TAU*53*fibre)
  data[4*i  ]=255*clamp((.29*broad+.36*a+.21*b+.14*c-.5)*1.46+.5)
  data[4*i+1]=255*clamp((.23*c+.29*fine+.27*finer+.21*grain-.5)*1.55+.5)
  data[4*i+2]=255*clamp(1-veins*31)
  data[4*i+3]=255*clamp(.66*line+.23*a+.11*finer)
 }
 const texture=new T.DataTexture(data,N,N,T.RGBAFormat)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.magFilter=T.LinearFilter; texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=true;texture.needsUpdate=true
 return texture
}
function masonry(T,clock,dusk){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.89,side:T.DoubleSide})
 const grain=plate(T)
 mat.name='花房 · 石灰彩绘、蓝瓦与弧面玻璃'
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{pPlate:{value:grain},pDusk:dusk,pClock:clock})
  s.vertexShader='attribute vec4 pCraft;varying vec4 pFinish;varying vec3 pRock,pN;uniform float pClock;\n'+s.vertexShader
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   pFinish=pCraft;pRock=(modelMatrix*vec4(position,1.)).xyz;pN=mat3(modelMatrix)*normal;
  `)
  s.fragmentShader=`
   varying vec4 pFinish;
   varying vec3 pRock,pN;
   uniform sampler2D pPlate;
   uniform float pDusk;
   vec4 mineral(vec3 p,vec3 w){
    return texture2D(pPlate,p.zy)*w.x+texture2D(pPlate,p.xz)*w.y+texture2D(pPlate,p.xy)*w.z;
   }
   `+s.fragmentShader
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 toLamp=vec3(1.72-abs(pRock.x+9.),2.54-pRock.y,8.64-abs(pRock.z));
   float bounce=pow(max(0.,1.-.087*dot(toLamp,toLamp)),3.)*pDusk;
   toLamp.xz*=2.*step(vec2(-9.,0.),pRock.xz)-1.;
   float facing=dot(pN,normalize(toLamp+vec3(0.,.00001,0.)));
   bounce*=.105+.895*max(facing,0.);
   // Baked pools of light stay local to the porch, pear gate and orrery.
   if(pDusk>.0001){
    vec3 door=vec3(abs(pRock.x+21.9)-1.705,pRock.y-8.49,pRock.z+24.297);
    vec3 doorArch=vec3(pRock.x+21.9,pRock.y-9.33,pRock.z+24.963);
    vec3 gateLamp=pRock-vec3(-2.133,14.448,34.651);
    vec3 orb=pRock-vec3(-21.,9.936,-44.);
    bounce+=pDusk*(1.86*pow(max(0.,1.-.21*dot(door,door)),3.)
     +.73*pow(max(0.,1.-.177*dot(doorArch,doorArch)),3.)
     +1.33*pow(max(0.,1.-.161*dot(gateLamp,gateLamp)),3.)
     +.94*pow(max(0.,1.-.057*dot(orb,orb)),3.));
   }
   vec3 planeWeights=pN*pN;
   planeWeights*=planeWeights;
   planeWeights/=max(dot(planeWeights, vec3(1.)),.0001);
   float materialID=pFinish.x;
   float relief=0., weather=0.;
   // Pigment owns the broad planes; reserve hard reflections for small
   // patches of polished or glazed material, never for lime or foliage.
   float shine=.05;
   vec3 sight=normalize(cameraPosition-pRock);
   float rimAngle=1.-clamp(abs(dot(sight,normalize(pN))),.0,1.);
   if(materialID<.5){
    vec4 a=mineral(pRock*vec3(.44,.56,.47),planeWeights);
    vec4 b=mineral(pRock.yxz*vec3(1.08,1.12,.94)+vec3(.19,.5,.26),planeWeights.yxz);
    float waterline=smoothstep(.03,.68,pRock.y+.23*(a.r-.5));
    // Two broad washes with only a few dry streaks on the exposed planes.
    float outcrop=.92*(a.r-.5)+.37*(b.r-.5)+.15*(a.g-.5);
    float mask=pFinish.y+.43*pN.y+.68*(a.r-.5)+.33*(b.r-.5)+.15*(a.g-.5);
    weather=smoothstep(.635,.758,mask);
    float chalk=smoothstep(.055,.142,outcrop+.04*(b.g-.5));
    vec3 slate=diffuseColor.rgb*mix(vec3(.90,.90,.97),vec3(1.09,1.06,.996),chalk);
    slate*=1.+.19*outcrop-.085*a.b-.032*b.b;
    vec3 moss=mix(vec3(.038,.126,.077),vec3(.314,.482,.092),smoothstep(-.20,.19,outcrop));
    float fresh=smoothstep(.57,.65,mask)*(1.-weather)*smoothstep(.40,.65,a.r);
    slate=mix(slate,vec3(.481,.559,.134),.47*fresh);
    diffuseColor.rgb=mix(slate,moss,weather)*mix(vec3(.28,.54,.61),vec3(1.),waterline);
    relief=.0085*(.53*a.r+.22*b.r+.035*a.g+.18*weather-.05*a.b);
   }else if(materialID<1.5){
    vec4 a=texture2D(pPlate,pFinish.zw*vec2(.62,1.3));
    vec4 b=texture2D(pPlate,pFinish.zw*vec2(.93,3.5)+.32);
    float grain=.49*a.a+.26*b.a+.19*b.r+.06*a.g;
    float deck=step(.88,pRock.y)*step(pRock.y,2.67)*step(abs(pRock.x+9.),1.57)*step(abs(pRock.z),9.16);
    if(deck>.5){
     vec2 p=pRock.xz;
     float q=texture2D(pPlate,p*vec2(.25,1.85)).r-.5;
     float small=texture2D(pPlate,p*vec2(.48,2.6)+.17).g;
     float line=texture2D(pPlate,p*vec2(.25,.58)+vec2(.4,.052*q)).a;
     grain=.37*grain+.56*line+.18*q+.07*small;
     diffuseColor.rgb*=1.-.27*smoothstep(.94,1.56,abs(pRock.x+9.));
    }
    float fibres=smoothstep(.29,.68,grain);
    diffuseColor.rgb*=mix(vec3(.70,.605,.66),vec3(1.28,1.205,1.12),fibres);
    diffuseColor.rgb*=.90+.21*a.r;
    relief=.0017*(grain-.5);
    shine=.115;
   }else if(materialID<2.5){
    vec4 a=mineral(pRock*1.046,planeWeights);
    float polish=smoothstep(.42,.63,a.r+.075*(a.g-.5));
    diffuseColor.rgb*=.88+.23*polish;
    weather=smoothstep(.52,.74,.89*a.r+.11*a.g)*pFinish.y;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.024,.168,.143),weather);
    relief=.0006*a.r;
    shine=.62-.29*weather;
    // A broken, coloured sky line along the rounded top of the metalwork.
    float edgeLight=smoothstep(.38,.92,rimAngle)*smoothstep(-.34,.52,pN.y);
    totalEmissiveRadiance+=mix(vec3(.065,.119,.149),vec3(.22,.131,.047),pDusk)*
        edgeLight*(.49+.51*polish)*(1.-.57*weather);
   }else if(materialID>3.5&&materialID<4.5){
    vec2 lampUV=pFinish.zw;
    float sparkle=1.06-.26*pow(abs(lampUV.y-.5)*2.,2.);
    totalEmissiveRadiance+=vec3(1.,.50,.12)*sparkle*(.49+pDusk*1.82);
   }else if(materialID>5.5&&materialID<6.5){
    // Running-bond courses, linked to the bridge crown where it rises.
    vec4 rock=mineral(pRock*vec3(.52,.61,.58),planeWeights);
    vec4 fine=mineral(pRock*1.73,planeWeights);
    float riverWall=step(-9.18,pRock.z)*step(pRock.z,9.18);
    float h=pRock.y-riverWall*(2.65-.02037*pRock.z*pRock.z);
    vec2 st=abs(pN.z)>.65?pRock.xy:pRock.zy;
    st.y=h;
    st=mix(st,pRock.xz,step(.76,abs(pN.y)));
    vec2 t=st/(vec2(.67,.323)*pFinish.y)+.021*(rock.rg-.5)+.011*(fine.rg-.5);
    float aa=clamp(fwidth(t.x)+fwidth(t.y)*.63,.01,.65);
    float row=floor(t.y);
    t.x+=fract(sin(row*.319)*11.1)*.18+mod(row,2.)*.5;
    float shift=texture2D(pPlate,(floor(t)+.5)/256.).g-.5;
    vec2 d=abs(fract(t)-.5);
    float dist=min((.5-d.x)*2.06,.5-d.y);
    float mark=(1.-smoothstep(.018,.041+aa*.43,dist))*(1.-smoothstep(.14,.45,aa));
    // Chips interrupt the lime-white accent on a joint's lower edge.
    float joint=fract(t.y);
    float cap=(1.-smoothstep(.013,.052+.21*aa,abs(.936-joint)))*
        (1.-mark)*(1.-smoothstep(.14,.34,aa))*smoothstep(.27,.52,rock.r+.11*fine.g);
    float buff=smoothstep(.37,.55,rock.r+.235*shift+.06*(fine.g-.5));
    vec3 pigment=mix(vec3(.92,.944,1.013),vec3(1.097,1.055,.99),buff);
    diffuseColor.rgb*=pigment*(1.+.26*shift+.14*(rock.r-.5)+.065*(fine.g-.5)-.039*rock.b);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.54,.59,.71),mark);
    diffuseColor.rgb+=vec3(.182,.145,.089)*cap;
    if(pRock.z < -21. && pRock.x < -13.39){
     float eaves=1.-smoothstep(.026,.75,abs(pRock.y-10.71));
     float sill=1.-smoothstep(.012,.24,abs(pRock.y-6.30));
     diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.544,.706),eaves+.46*sill);
    }
    relief=.006*(.32*rock.r+.086*fine.r-.86*mark+.28*cap);
   }else if(materialID>6.5&&materialID<7.5){
    // Individual staggered slate scales and a raised, shadowed drip edge.
    vec2 q=pFinish.zw/vec2(.289,.219);
    vec4 stone=texture2D(pPlate,pFinish.zw*.52);
    q+=.021*(stone.rg-.5);
    float aa=clamp(fwidth(q.x)+fwidth(q.y)*.43,.005,.9);
    q.x+=.5*mod(floor(q.y),2.);
    float shift=texture2D(pPlate,(floor(q)+.5)/256.).r-.5;
    vec2 d=fract(q);
    float lip=1.-smoothstep(.019,.041+aa*.3,min(min(d.x,1.-d.x)*1.26,d.y-.16*pow(abs(d.x-.5)*2.,6.)));
    float sharp=1.-smoothstep(.29,.82,aa);
    // Blue slate is matte, with a single line of cool light on the cut lip.
    float washed=smoothstep(.29,.626,stone.r+shift*.32);
    float bevel=(1.-smoothstep(.018,.054+aa*.11,abs(d.y-.095-.16*pow(abs(d.x-.5)*2.,6.))))*sharp;
    vec3 glaze=mix(vec3(.74,.754,.972),vec3(1.052,1.18,1.207),washed);
    diffuseColor.rgb*=glaze*(1.+.47*shift)*mix(.98,1.14-.22*d.y-.38*lip,sharp);
    diffuseColor.rgb+=vec3(.067,.122,.132)*bevel*smoothstep(.24,.62,stone.g+shift*.58);
    relief=.007*(1.-d.y-.63*lip)*sharp+.0013*stone.r;
    shine=.145;
   }else if(materialID>8.5){
    // Sedimentary washes follow each individual pebble; the moss retreats
    // from the foot-worn middle. Work in world metres, including on slopes.
    vec2 st=mat2(.863,.505,-.505,.863)*pRock.xz+vec2(.62,3.4)*pFinish.w;
    vec4 a=texture2D(pPlate,st*.735);
    vec4 b=mineral(pRock*vec3(1.26,1.57,1.43)+pFinish.w,planeWeights);
    float closeUp=1.-smoothstep(.012,.065,length(fwidth(pRock.xz)));
    float flank=smoothstep(.56,1.,pFinish.z);
    float wash=.61*(a.r-.5)+.34*(b.r-.5)+.11*(a.g-.5)*closeUp;
    float chalk=smoothstep(-.027,.084,wash);
    vec3 lime=diffuseColor.rgb*mix(vec3(.84,.85,.93),vec3(1.125,1.094,1.038),chalk);
    float pore=closeUp*(b.g-.5);
    float seam=closeUp*(.64*a.b+.36*b.b)*smoothstep(.18,.56,a.g);
    lime*=1.+.235*wash+.146*pore-.151*seam;
    float lichen=smoothstep(.68,.774,.46*b.r+.28*a.g+.26*b.g+.235*pFinish.y);
    lichen*=flank*smoothstep(.14,.56,pFinish.y)*(.58+.42*closeUp);
    lime=mix(lime,vec3(.235,.299,.102)*(1.+wash),.59*lichen);
    // A broken accent on the worn chamfer, not a specular plastic rim.
    float lip=(1.-smoothstep(.028,.095,abs(pFinish.z-.829)))*smoothstep(.42,.67,b.g);
    diffuseColor.rgb=lime*(1.+.19*lip*closeUp);
    relief=.0044*(wash+.11*pore-.145*seam+.096*lichen);
    shine=.024;
   }else if(materialID>7.5){
    // Parallax in the warm rooms behind the leaded windows; the reflection
    // moves with the observer rather than being printed on each pane.
    vec3 eye=normalize(pRock-cameraPosition);
    vec3 rr=reflect(eye,normalize(pN));
    float cloud=texture2D(pPlate,rr.xz*.68+vec2(.35,.8*rr.y)).r;
    vec2 st=pFinish.zw;
    float sunlit=smoothstep(-.09,.57,rr.y+.28*(cloud-.5));
    float room=smoothstep(.23,.67,pFinish.y);
    vec2 behind=st+vec2(eye.x,-eye.y)*.14;
    float edge=1.-smoothstep(.066,.238,min(behind.x,1.-behind.x)-.088*pow(behind.y-.43,2.));
    float folds=.43+.57*pow(abs(sin(51.*behind.x+behind.y*2.2)),.75);
    float hush=smoothstep(.06,.235,min(st.y,1.-st.y));
    float ribbon=st.x-.57*st.y+rr.x*.26+.202*cloud;
    float width=max(.017,min(.25,fwidth(ribbon)));
    float stroke=1.-smoothstep(.055,.074+width,abs(ribbon-.418));
    stroke+=.77*(1.-smoothstep(.007,.015+width*.61,abs(ribbon-.301)));
    stroke*=hush*(1.-smoothstep(.091,.24,width));
    vec3 daylight=mix(vec3(.009,.034,.074),vec3(.103,.321,.547),sunlit);
    // Let warm interiors show through the lower third even in daylight.
    float inside=(1.-smoothstep(.14,.7,behind.y))*(.28+.72*room);
    daylight=mix(daylight,vec3(.803,.404,.098),inside*.83);
    daylight+=vec3(.163,.238,.268)*stroke+vec3(.054,.027,.008)*room;
    daylight=mix(daylight,vec3(.47,.295,.14),edge*folds*.53);
    // The back-lit shade hangs above the sill, with the brightest light
    // low in the room. The darker lintel and side curtains stay legible.
    float lampshade=1.-smoothstep(.069,.443,length((behind-vec2(.49,.38))*vec2(.88,1.08)));
    float glow=(.226+.864*room)*(.39+.486*hush-.32*edge*folds+.48*lampshade);
    vec3 lamplit=mix(vec3(1.,.19,.027),vec3(1.384,.676,.149),.67*hush+.33*lampshade)*glow;
    lamplit+=vec3(.042,.146,.207)*(stroke+.39*sunlit)*(1.-.71*room);
    totalEmissiveRadiance+=mix(daylight,lamplit,pDusk);
    diffuseColor.rgb*=.117;
    shine=.36;
   }
  `)
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   totalEmissiveRadiance+=vec3(.79,.35,.083)*diffuseColor.rgb*bounce;
   if(materialID>.5&&materialID<1.5)roughnessFactor=.72;
   if(materialID>1.5&&materialID<2.5)roughnessFactor=.37+.33*weather;
   if(materialID>6.5)roughnessFactor=materialID>8.5?.91:(materialID>7.5?.26:.79);
  `).replace('#include <metalnessmap_fragment>',`
   #include <metalnessmap_fragment>
   if(materialID>1.5&&materialID<2.5)metalnessFactor=.28-.24*weather;
  `)
  // Derive an actual surface gradient in the view basis, rather than darkening
  // all cracks equally. Faint raking light rolls across the weathered stones.
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
   vec3 aR=cross(py,normal),bR=cross(normal,px);
   float detR=dot(px,aR);
   vec3 deltaR=sign(detR)*(dFdx(relief)*aR+dFdy(relief)*bR);
   normal=normalize(normal-clamp(deltaR/max(abs(detR),1.e-9),-.19,.19));
  `).replace('#include <aomap_fragment>',`
   #include <aomap_fragment>
   // Preserve the renderer's moving and cast shadows. Separate cool bounce
   // from direct, warm light while leaving the emissive lamp colour intact.
   reflectedLight.directDiffuse*=mix(vec3(1.054,1.015,.949),vec3(1.),pDusk);
   reflectedLight.indirectDiffuse*=vec3(.949,.979,1.103);
   reflectedLight.directSpecular*=shine;
   reflectedLight.indirectSpecular*=shine*.62;
  `)
 }
 mat.customProgramCacheKey=()=> 'estate-limewash-08'
 mat.addEventListener('dispose',()=>grain.dispose())
 return mat
}

export function init(env){
 const {T,scene,block,ground,bridgeY,shade,mobile,reduced}=env
 let rand=random(39681)
 const f=(a,b)=>mix(a,b,rand()), pick=a=>a[floor(rand()*a.length)]
 const colors=new Map(), tint=c=>{
  if(!colors.has(c))colors.set(c,new T.Color(c).toArray())
  return colors.get(c)
 }
 const sandstone=[0xe4cfa8,0xead4ae,0xdbc9ae,0xe2cfaa,0xe9cfad,0xf0d8b3],
  granite=[0xb5a793,0xc9b48f,0xc2b398,0xbaac93,0xc6b591,0xd8c4a8],
  darks=[0x647872,0x6e736b,0x747a69,0x62706c,0x71766d],
  heartwood=[0x774729,0x8a5033,0x90472d,0x8f5738,0x774630],
  cedar=[0xb67446,0xb3794d,0xc18752,0xa06641,0xad6b42],
  brass=0xe3b357, bronze=0xa2673c, jade=0x34635e, eaves=0x1f393a
 const clock={value:0},dusk={value:0},mat=masonry(T,clock,dusk)
 let pos=[],norm=[],rgb=[],finish=[],index=[]
 const flush=(name,cast=true)=>{
  if(!pos.length)return
  const g=new T.BufferGeometry()
  for(const [key,data,n] of [['position',pos,3],['normal',norm,3],['color',rgb,3],['pCraft',finish,4]])g.setAttribute(key,new T.Float32BufferAttribute(data,n))
  g.setIndex(index);g.computeBoundingSphere()
  const m=new T.Mesh(g,mat)
  m.name=name;m.castShadow=cast;m.receiveShadow=true;scene.add(m)
  pos=[];norm=[];rgb=[];finish=[];index=[]
  return m
 }
 const set=(color,kind=0,wear=.22)=>[tint(color),kind,wear]
 function point(p,n,material,light=1,u=0,v=0){
  const [c,k,w]=material
  pos.push(...p);norm.push(...n);rgb.push(c[0]*light,c[1]*light,c[2]*light)
  finish.push(k,w,u,v)
 }
 // Sweep a profile, smoothing only the chamfers. No box, sphere or cylinder
 // primitives: the same lathe can bend a voussoir or turn a copper bell.
 function sweep(rows,style,levels=null,cap=true,closed=true,uv=null){
  const count=rows[0].length,last=rows.length-1,base=pos.length/3
  const edge=(a,b,c)=>unit(add(unit(sub(b,a)),unit(sub(c,b))))
  for(let j=0;j<=last;j++){
   const row=rows[j],prev=rows[max(0,j-1)],next=rows[min(last,j+1)]
   for(let i=0;i<count;i++){
    const p=row[i],left=row[closed?(i+count-1)%count:max(i-1,0)],right=row[closed?(i+1)%count:min(i+1,count-1)]
    const n=unit(cross(edge(prev[i],p,next[i]),edge(left,p,right)))
    const uvp=uv?uv(i,j,p):[i/(count-1),j/last]
    point(p,n,style,levels?levels[j]:1,...uvp)
    if(j!==last&&(closed||i!==count-1)){
     const a=base+j*count+i,b=base+j*count+(i+1)%count
     index.push(a,a+count,b+count,a,b+count,b)
    }
   }
  }
  if(cap){
   for(let j of [0,last]){
    const row=rows[j],center=scale(row.reduce(add,[0,0,0]),1/count)
    const start=pos.length/3,side=j?-1:1
    const n=unit(scale(cross(sub(row[1],row[0]),sub(center,row[0])),side))
    const l=levels?levels[j]:1
    point(center,n,style,l,.5,j/last)
    for(let i=0;i<count;i++){
     point(row[i],n,style,l,uv?.(i,j,row[i])?.[0]??0,j/last)
     const a=start+i+1,b=start+1+(i+1)%count
     if(j)index.push(start,b,a);else index.push(start,a,b)
    }
   }
  }
 }
 function ashlar(place,width,height,depth,edge,color,weather=.25,broken=.5){
  const a=width*.5,b=depth*.5,h=height*.5
  edge=min(edge,.44*min(a,b),.84*h)
  const cut=clamp(edge*1.15+min(a,b)*.09*broken,edge,min(a,b)*.72)
  const ring=[]
  for(let i=0;i<4;i++){
   const x=i===1||i===2?-1:1,z=i>=2?-1:1,k=cut*f(.85,1.18)
   const corner=[[x*a,z*(b-k)],[x*(a-.23*k),z*(b-.35*k)],[x*(a-k),z*b]]
   if(i%2)corner.reverse()
   ring.push(...corner)
   if(broken>.54){
    const c=f(-.48,.48),d=f(.06,.24),dent=f(.07,.33)*cut*broken
    const sign=i<2?-1:1
    for(const [t,s] of [[c-d,0],[c,dent],[c+d,0]]){
     ring.push(i%2?[x*(a-s),sign*t*(b-k)]:[sign*t*(a-k),z*(b-s)])
    }
   }
  }
  const noise=ring.map(()=>[f(-.5,.5),f(-1,1),f(-.5,.5),f(.7,1.28)])
  const profiles=height<.32?[[0,1],[.42,.075],[1,0],[1.5,.24],[2,1]]:
   [[0,1],[.22,.26],[.72,0],[1.28,0],[1.78,.26],[2,1]]
  const rows=profiles.map(([s,d],j)=>ring.map(([x,z],i)=>{
   const [u,v,w,e]=noise[i],r=edge*broken
   const y=s===0?-h:s===2?h:(s<1?-h+edge*s/.72:s>1?h-edge*(2-s)/.72:0)
   return place(x*(1-d*edge/a)+u*r,y+.31*v*r*(s-1),
    z*(1-d*edge/b)+r*(w+(e-1)*sin(j*2.1)))
  }))
  sweep(rows,set(color,ROCK,weather),height<.32?[.36,.65,.86,1.04,1]:[.45,.67,.86,1.01,1.1,1])
 }
 // Winding direction follows the axis. Retaining the two wood coordinates
 // lets the fibres follow every bridge rail, even around the rise at the crown.
 function beam(path,up,w,d,bevel,col,kind=CEDAR,wear=.38){
  const a=w/2,b=d/2,k=min(a*.86,b*.86,bevel)
  const profile=[[a,b-k],[a-k,b],[-a+k,b],[-a,b-k],[-a,-b+k],[-a+k,-b],[a-k,-b],[a,-b+k]]
  const dist=[0]
  const rows=path.map((p,j)=>{
   const axis=unit(sub(path[min(j+1,path.length-1)],path[max(0,j-1)]))
   const right=unit(cross(axis,up)),vertical=cross(right,axis)
   if(j)dist.push(dist.at(-1)+hypot(...sub(p,path[j-1])))
   return profile.map(([u,v])=>at(at(p,right,u),vertical,v))
  })
  const phase=f(0,1.35)
  sweep(rows,set(col,kind,wear),null,true,true,(i,j)=>[phase+dist[j],(i<2||i===7||i===6?1:-1)*d+profile[i][0]+profile[i][1]])
 }
 function spindle(center,profile,color,kind=BRASS,segments=12,wear=.22,shape=null,cap=true){
  const rows=profile.map(([y,r],j)=>seq(segments,i=>{
   const a=TAU*i/segments
   return shape?shape(a,r,y,j):add(center,[cos(a)*r,y,sin(a)*r])
  }))
  sweep(rows,set(color,kind,wear),null,cap,true,kind===CEDAR?(i,j,p)=>[p[1],TAU*profile[j][1]*i/segments]:null)
 }
 function wire(path,r,color,kind=BRASS,count=6,wear=.28){
  let last
  const rows=path.map((p,j)=>{
   const axis=unit(sub(path[min(j+1,path.length-1)],path[max(j-1,0)]))
   if(!last)last=abs(axis[1])>.84?X:Y
   const sideways=unit(cross(axis,last)),down=cross(sideways,axis)
   last=down
   const radius=typeof r==='function'?r(j/(path.length-1)):r
   return seq(count,i=>{
    const a=TAU*i/count
    return at(at(p,sideways,radius*cos(a)),down,radius*sin(a))
   })
  })
  sweep(rows,set(color,kind,wear),null,false)
 }

 // Stone shoulders grow out of the slope rather than ending in clean feet.
 function outcrop(x,z,w,h,d,base=ground(x,z)-h*.3){
  const n=10+floor(rand()*4),a=f(-.25,.25),b=f(-.21,.21)
  const angles=seq(n,i=>(i+f(-.21,.21))*TAU/n)
  const side=angles.map(()=>f(.71,1.16)),top=angles.map(()=>f(.76,1.02))
  const bands=[[0,.75],[.36,1],[.68,.89],[.94,.65],[1,.38]]
  const rows=bands.map(([s,r])=>angles.map((v,i)=>{
   const k=r*side[i]*f(.95,1.06)
   return [x+w*(cos(v)*k+a*s),base+h*(s*top[i]+sin(v)*s*.105),z+d*(sin(v)*k+b*s)]
  }))
  sweep(rows,set(pick(granite),ROCK,f(.27,.49)),[.42,.67,.82,1.03,1])
 }
 function leaf(p,axis,curl,width,color){
  // The central crease catches the sky and reflects the slope of each shoot.
  const right=unit(cross(axis,[.03,.43,1])),up=unit(cross(right,axis))
  const rows=seq(5,(_,s)=>{
   const m=at(at(p,axis,s),Y,curl*s*s)
   const k=width*(.017+pow(sin(s*PI),.72)*(1.35-.61*s))
   return [at(at(m,right,-k),up,k*.28),m,at(at(m,right,k),up,k*.32)]
  })
  sweep(rows,set(color,PLANT),[.52,.78,1,1.09,1.04],false,false)
 }
 const lichen=[0x5b8d3b,0x78993d,0x97b849,0x7f992f,0x95a735,0x5d7e25]
 function ivy(origin,delta,radius=.077){
  const count=max(4,floor(hypot(...delta)*10)),phase=f(0,5.5)
  const path=seq(count,(_,s)=>add(at(origin,delta,s),[sin(phase+s*5.4)*.054,0,cos(phase+s*5)*.042]))
  wire(path,s=>radius*.123*(1-.75*s),0x556327,PLANT,4)
  for(let i=1;i<count;i++){
   const p=path[i],l=radius*f(1.3,2.45)*(1.12-i/count*.48),j=i%2?1:-1
   leaf(p,[l*j,l*f(-.36,.56),l*f(.08,.67)],-l*.93,l*.38,pick(lichen))
  }
 }
 function fronds(p,n,l){
  for(let i=0;i<n;i++){
   const a=f(-2,2.8),s=l*f(.61,1.23)
   leaf(p,[s*.71*sin(a),s*f(.5,1.17),s*.7*cos(a)],-s*f(.46,.94),s*f(.07,.16),pick(lichen))
  }
 }
 // A bronze flower in a dark backing plate. Its petals are hollow, cut
 // individually and tilted into the plane of the masonry they sit on.
 function blossom(p,a,b,r){
  const n=unit(cross(a,b))
  const local=(x,y,z)=>at(at(at(p,a,r*x),b,r*y),n,r*z)
  spindle(p,[[-.14,.93],[-.03,1],[.043,.964],[.077,.839]],eaves,BRASS,24,.88,
   (u,t,h)=>local(t*cos(u),t*sin(u),h))
  for(const [a0,w,k,c] of [[.89,.032,.087,brass],[.81,.017,.086,bronze],[.245,.033,.12,brass]]){
   wire(seq(33,(_,t)=>local(cos(t*TAU)*a0,sin(t*TAU)*a0,k)),r*w,c,BRASS,5)
  }
  for(let i=0;i<6;i++){
   const angle=i*PI/3
   const leaf=seq(18,(_,s)=>{
    const x=sin(TAU*s)*(.17-.056*cos(TAU*s)),y=.461-.261*cos(TAU*s)
    return local(x*cos(angle)-y*sin(angle),y*cos(angle)+x*sin(angle),.091+.017*sin(PI*s))
   })
   wire(leaf,r*.037,brass,BRASS,5,.46)
  }
  spindle(p,[[.081,.193],[.17,.174],[.22,.067]],jade,BRASS,10,.66,
    (u,t,h)=>local(t*cos(u),t*sin(u),h))
 }
 // Planar inset pieces share one VBO with the carving sweeps. The metre
 // coordinates on slate stay in roof space; those on leaded glass span 0…1.
 function face(A,B,C,D,color,kind=0,wear=.1,light=1,uv=null) {
  const n=unit(cross(sub(B,A),sub(D||C,A))),base=pos.length/3,style=set(color,kind,wear)
  const corners=D?[A,B,C,D]:[A,B,C]
  const coords=uv||[[0,0],[1,0],[1,1],[0,1]]
  for(let i=0;i<corners.length;i++)point(corners[i],n,style,Array.isArray(light)?light[i]:light,...coords[i])
  index.push(base,base+1,base+2)
  if(D)index.push(base,base+2,base+3)
 }
 const lights=[],iron=0x263e3e,oldGold=0xd2a35c
 function lamp(x,y,z,scale=1,hanging=false){
  const p=[x,y,z],n=6,point=(a,r,h)=>[x+r*scale*cos(a),y+h*scale,z+r*scale*sin(a)]
  const item=(spec,c,k=BRASS)=>spindle(p,spec.map(([h,r])=>[h*scale,r*scale]),c,k,n,.16)
  lights.push([x,y+.37*scale,z])
  item([[0,.104],[.052,.154],[.09,.146],[.124,.091],[.158,.169],[.198,.175]],iron)
  item([[.162,.176],[.174,.181],[.190,.179]],oldGold)
  item([[.194,.154],[.604,.221]],0xefcc88,GLOW)
  for(let i=0;i<n;i++){
   const a=i*TAU/n
   wire([point(a,.165,.189),point(a,.228,.607)],.016*scale,iron,BRASS,5)
   wire(seq(7,(_,t)=>add(lerp(point(a,.206,.455),point(a+TAU/n,.206,.455),t),[0,.106*scale*sqrt(max(0,1-(2*t-1)**2)),0])),.009*scale,iron,BRASS,4)
  }
  item([[.585,.224],[.603,.254],[.642,.275],[.648,.274]],iron)
  item([[.622,.273],[.636,.279]],oldGold)
  item([[.646,.263],[.676,.207],[.761,.133],[.828,.066],[.848,.072]],iron)
  item([[.849,.044],[.875,.063],[.896,.057],[.945,.014]],oldGold)
  if(hanging){
   wire(seq(13,(_,t)=>[x+.063*scale*sin(t*TAU),y+(.973+.064*cos(t*TAU))*scale,z]),.012*scale,iron,BRASS,5)
   item([[-.094,.019],[-.055,.043],[-.026,.061],[.012,.054]],oldGold)
  }
 }

 // A low elliptical carriage gate, with bead-and-reel mouldings, urn reliefs
 // carved in the reveals, cast spear-pickets and a single suspended gaslight.
 const xc=-.38,zc=34.58,ys=13.29,rx=3.30,ry=2.91
 const gate=(angle,r,d)=>[xc-(rx+r)*cos(angle),ys+(ry+r)*sin(angle),zc+d]
 for(let dir of [-1,1]){
  const x=xc+dir*rx,y=ground(x,zc),d=-dir
  block(x,zc,.84)
  ashlar(datum(x,10.95,zc),1.61,1.8,1.78,.054,pick(granite),.12,.45)
  ashlar(datum(x,11.838,zc),1.65,.212,1.8,.056,pick(sandstone),.082,.13)
  for(let i=0;i<3;i++){
   const p=datum(x,12.119+.374*i,zc)
   ashlar(p,1.259,.378,1.449,.033,pick(sandstone),.018,.27)
  }
  for(let [v,w,h] of [[12.9,1.337,.113],[12.991,1.39,.082],[13.098,1.445,.155],[13.218,1.544,.139]]){
   ashlar(datum(x,v,zc),w,h,w+.149,.027,pick(sandstone),-.04,.14)
  }
  // Recessed niche with an actual relief urn and a six-petal stone rose.
  const locate=(u,y,v)=>[x+d*(.635+v),y,zc+u]
  ashlar((a,b,c)=>locate(c,12.407+b,a),.056,.906,.651,.021,0xb79e76,.02,.16)
  for(let s of [-1,1]){
   beam([locate(.317*s,11.917,.026),locate(.317*s,12.619,.026)],X,.044,.037,.013,0xf5e1b7,ROCK,.04)
  }
  for(let radius of [.28,.323]){
   wire(seq(21,(_,t)=>locate(-cos(t*PI)*radius,12.586+sin(t*PI)*radius,.05)),.024,0xffe7bc,ROCK,6,.025)
  }
  const urn=locate(0,11.982,.07)
  spindle(urn,[[0,.145],[.045,.162],[.067,.124],[.105,.074],[.149,.092],[.213,.153],[.299,.183],[.334,.161],[.35,.197],[.382,.201],[.396,.16]],0xf1d6a2,ROCK,14,.005)
  for(let j=-2;j<=2;j++){
   wire([[.13,.077],[.196,.131],[.271,.18],[.321,.166]].map(([y,r])=>locate(sin(j*.5)*r,11.982+y,.076+cos(j*.5)*r)),.012,0xffe7c0,ROCK,5,0)
  }
  for(let s of [-1,1]){
   wire(seq(15,(_,t)=>locate(s*(.163+.103*sin(t*PI)),12.325-.172*t+.022*sin(TAU*t),.088)),.021,0xf3d4a1,ROCK,6,.03)
  }
  blossom(locate(0,12.602,.081),[0,0,-d],Y,.184)
  for(let j=0;j<6;j++){
   const u=x+dir*f(.7,1.41),v=zc+f(-.9,.9)
   outcrop(u,v,f(.35,.66),f(.6,.86),f(.39,.68))
   fronds([u,ground(u,v)+.2,v+.13],6,.34)
  }
  shade(x,zc,2.24,.6)
  // Open gates: a set of pierced curls doubles as a hinge brace. Each leaf
  // swings out of the line of travel so the garden remains unobstructed.
  const leaf=(u,v,a=0)=>[x+d*(.602-.16*u)+a*.987,v,zc-.987*u-a*.16*d]
  const ledge=u=>11.42-.293*u,tip=u=>14.32-.55*u+.17*sin(PI*u)
  for(let i=0;i<=7;i++){
   const u=.088+i*.327,h=tip(u)
   if(i%2===1)block(leaf(u,0)[0],leaf(u,0)[2],.25)
   wire([leaf(u,ledge(u)),leaf(u,h)],i===7?.046:.028,iron,BRASS,7)
   const p=leaf(u,h)
   spindle(p,[[-.1,.039],[-.06,.063],[-.038,.077],[-.006,.067],[.052,.043],[.171,.001]],i%2?oldGold:iron,BRASS,6,.11)
   for(let k of [.1,.36])spindle(leaf(u,ledge(u)+k),[[0,.032],[.04,.052],[.069,.036]],oldGold,BRASS,6,.16)
   if(i===7)continue
   for(let s of [-1,1]){
    wire(seq(15,(_,t)=>{
     const q=.149*(1-.8*t),a=PI*2.08*t
     return leaf(u+.164+s*q*cos(a),h-.674+s*.071+q*1.47*sin(a))
    }),.015,iron,BRASS,5)
   }
  }
  for(let [h,fn] of [[.07,ledge],[.361,ledge],[-.197,tip],[-.412,tip]]){
   beam(seq(14,(_,t)=>{const u=.027+2.418*t;return leaf(u,fn(u)+h)}),Y,.088,.062,.013,iron,BRASS,.11)
  }
  for(let H of [11.88,12.74]){
   spindle(leaf(.13,H),[[-.097,.087],[.043,.087],[.072,.073]],oldGold,BRASS,8,.25)
  }
 }
 for(let j=0;j<19;j++){
  const m=PI*(j+.5)/19,L=PI*3.14/19,hero=j===9
  const arch=(u,v,w)=>gate(m+v/3.14,-u,w)
  ashlar(arch,hero?1.399:1.124,L+.017,hero?1.664:1.405,.035,hero?0xf4dbaf:pick(sandstone),-.018,.26)
  for(let s of [-1,1]){
   const band=(r,offset,width,depth,col)=>ashlar((u,v,w)=>arch(u+r,v,w+s*offset),width,L+.013,depth,.02,col,-.02,.135)
   band(.468,.702,.194,.148,0xf1deba)
   band(-.402,.7,.127,.155,0xd5b98e)
   band(-.506,.734,.113,.156,0xe7ce9e)
   wire(seq(5,(_,t)=>arch(.543,L*(t-.5),s*.341)),.031,0xc6a777,ROCK,6,0)
   wire(seq(5,(_,t)=>arch(.567,L*(t-.5),s*.417)),.017,0xffe8ba,ROCK,6,-.02)
  }
  if(hero)for(let s of [-1,1])blossom(arch(0,0,s*.871),[s,0,0],Y,.329)
 }
 const link=gate(.884,-.534,.071)
 wire([link,at(link,Y,-.366)],.019,iron,BRASS,7)
 lamp(link[0],link[1]-1.394,link[2],1,true)
 flush('蔷薇拱门 · 花钵石刻与锻铁门扇')
 // One continuous masonry arch. Every voussoir is individually mapped to its
 // changing section, avoiding a row of disconnected horizontal boxes.
 const bx=-9
 function crown(z){return bridgeY(z)-.17}
 function soffit(z){return 1.78-.036*z*z-.00027*z**4}
 function segment(x,width,a,b,top,bottom,color,weather=.21,lift=.039){
  const z=(a+b)*.5,h=top(z)-bottom(z)
  ashlar((u,v,w)=>{
   const s=z+w
   return [x+u,mix(bottom(s),top(s),.5+v/h),s]
  },width,h,b-a+.009,lift,color,weather,.32)
 }
 for(let i=0;i<19;i++){
  const a=-9+18*i/19,b=-9+18*(i+1)/19,z=(a+b)/2
  segment(bx,3.31,a,b,crown,soffit,pick(granite),.14,.032)
  for(let d of [-1,1]){
   const x=bx+1.665*d,m=abs(z)>4
   segment(x,.264,a,b,s=>soffit(s)+(i===9?.624:.47),s=>soffit(s)-.048,
    i===9?0xebd6b5:pick(sandstone),m?.17:.024,.026)
   if(m)segment(x-d*.024,.199,a,b,crown,s=>soffit(s)+.44,pick(granite),.19,.032)
  }
 }
 for(let d of [-1,1]){
  const x=bx+d*1.719
  for(let i=0;i<15;i++)segment(x,.367,-9+i*1.2,-9+(i+1)*1.2,
   s=>bridgeY(s)+.076,s=>bridgeY(s)-.31,pick(sandstone),.145,.033)
  for(let s of [-1,1]){
   const z=s*8.62
   ashlar(datum(x,.28,z),.78,1.39,.91,.088,pick(granite),.45,.64)
   ashlar(datum(x,.978,z),.861,.21,1.02,.046,pick(sandstone),.32,.31)
   for(let j=0;j<13;j++){
    const ox=x+d*f(.22,1.64),oz=s*f(4.79,8.94),h=f(.46,1.36)
    outcrop(ox,oz,h*.73,h,h*f(.63,1.04),env.land(ox,oz)-.44*h)
   }
   shade?.(x,z,1.9,.61)
  }
 }
 for(const d of [-1,1]){
  blossom([bx+1.811*d,2.073,0],[0,0,-d],Y,.249)
  for(let i=0;i<20;i++){
   const z=pick([-1,1])*f(4.9,8.39),p=[bx+d*1.895,bridgeY(z)+.044,z]
   ivy(p,[d*f(.014,.09),-f(.31,1.05),f(-.37,.39)],f(.068,.11))
  }
 }
 flush('涟漪桥 · 石拱与汀岸')

 // Split limestone flags, offset joints and rounded copings on both sides.
 // The crown and every top surface use the same function as the walker.
 for(let j=0;j<25;j++){
  const a=-9+18*j/25,b=-9+18*(j+1)/25
  const cuts=j%2?[-1.61,-.97,.042,.993,1.61]:[-1.61,-.542,.525,1.61]
  for(let i=1;i<cuts.length;i++){
   const l=cuts[i-1],r=cuts[i]
   segment(bx+(l+r)*.5,r-l-.009,a+.008,b-.008,z=>bridgeY(z)+.006,z=>bridgeY(z)-.191,pick(sandstone),-.163,.024)
  }
 }
 for(let d of [-1,1]){
  const x=bx+d*1.746
  for(let j=0;j<14;j++){
   const a=-8.71+j*17.42/14,b=a+17.42/14
   segment(x,.316,a,b,z=>bridgeY(z)+.656,z=>bridgeY(z)+.023,pick(granite),.074,.026)
   segment(x,.407,a,b,z=>bridgeY(z)+.776,z=>bridgeY(z)+.631,pick(sandstone),-.11,.023)
   segment(x,.428,a,b,z=>bridgeY(z)+.807,z=>bridgeY(z)+.759,0xead6b2,-.14,.012)
   // A desaturated seam and horizontal return follow the rise of the bridge.
   const line=(u,z,y)=>[x+u*d,bridgeY(z)+y,z]
   for(let s of [-1,1]){
    const p=(z,h)=>line(.1615*s,z,h)
    face(p(a,.046),p(b,.046),p(b,.624),p(a,.624),pick(sandstone),WALL,.941,[.73,.73,.94,.94])
    wire([line(.178*s,a,.592),line(.178*s,(a+b)*.5,.592),line(.178*s,b,.592)],.032,0xcab695,ROCK,5,.01)
   }
  }
  for(let j of [-1,0,1]){
   const z=8.643*j,y=bridgeY(z),h=j===0?.86:1.044
   ashlar(datum(x,y+.424,z),.567,.995,.601,.043,pick(sandstone),.02,.23)
   for(let [dy,w,t,c] of [[-.19,.616,.083,0xcbb58d],[-.15,.612,.087,0xe9d3b2],[-.077,.697,.107,0xf0d7ad],[.016,.733,.077,0xefd3a1]]){
    ashlar(datum(x,y+h+dy,z),w,t,w+.027,.024,c,-.14,.11)
   }
   if(j!==0){
    spindle([x,y+h+.051,z],[[0,.228],[.074,.224],[.138,.133],[.245,.123],[.282,.17]],iron,BRASS,8,.23)
    lamp(x,y+h+.324,z,.993)
   }else {
    spindle([x,y+h+.057,z],[[0,.193],[.049,.198],[.082,.139],[.1,.128],[.192,.189],[.282,.183],[.349,.138],[.387,.06],[.395,.008]],0xf4d8af,ROCK,13,-.09)
   }
  }
  for(let s of [-1,1]){
   const p=[x+d*.191,bridgeY(6.92)+.786,s*6.92]
   for(let j=0;j<7;j++){
    ivy(add(p,[0,f(-.02,.022),f(-.37,.37)]),[d*.025,-f(.47,1.07),f(-.21,.21)],.092)
   }
  }
 }
 // A few dry leaves held at the deck edges by the breeze.
 const scraps=random(6376)
 for(let i=0;i<31;i++){
  const x=bx+(scraps()>.5?-1:1)*(1.09+scraps()*.36),z=scraps()*16.4-8.2
  const a=TAU*scraps(),r=.047+scraps()*.095
  const rows=seq(6,(_,s)=>seq(3,(_,u)=>{
   const k=.3*(2*u-1)*r*(.06+sin(s*PI))
   const v=x+cos(a)*k+sin(a)*r*s,w=z-sin(a)*k+cos(a)*r*s
   return [v,bridgeY(w)+.012+.19*abs(k)+.014*s*s,w]
  }))
  sweep(rows,set([0xc48026,0xd19522,0xba5d23,0x9d9730][i%4],PLANT),[.54,.8,.94,1,1.03,1.14],false,false)
 }
 flush('涟漪桥 · 灯座与石栏')

 // The cut faces of the meadow path are not bridge masonry. Preserve the
 // first path's warm, scattered three-abreast rhythm, at the scale of a foot.
 // Layout, erosion and loose chips have separate seeds, so a change of bevel
 // or a mobile LOD cannot replant the garden or alter the next stone.
 const imprints=env.pathImprints=[],placed=[],floorY=pavingFloor(env)
 const sandstonePath=[0xcaaa80,0xccac85,0xd7bc96,0xbca587,0xc2a18a,0xd6bd94,0xb9b09b,0xbf966d]
 const chipPath=[0x976943,0xbb8a5f,0xdebb88,0xdfc9a2,0xcdab7b]
 const grit=random(742091), loose=(a,b)=>mix(a,b,grit())
 const bySize=(q,a,b,len)=>hypot(q.rx*(q.ux*a+q.uz*b),q.rz*(q.ux*b-q.uz*a))/len
 function paver(x,z,dx,dz,w,h,theta,seed,verge=0,chip=false){
  if(abs(z)<9.28||env.wet(x,z))return
  const rand=random(seed),r=(a,b)=>mix(a,b,rand())
  const ux=-dz*cos(theta)-dx*sin(theta),uz=dx*cos(theta)-dz*sin(theta)
  const o={x,z,ux,uz,rx:w*.5,rz:h*.5}
  // Test oblique neighbours as ellipses, not squares. Trim the new stone
  // against its neighbour; let a few of the gaps stay completely unpaved.
  let fit=1
  for(const q of placed){
   const a=x-q.x,b=z-q.z,dd=a*a+b*b
   if(dd>1.24)continue
   const len=sqrt(dd)
   if(len<.014)return
   fit=min(fit,(len-bySize(q,a,b,len)-.013)/bySize(o,a,b,len))
   if(fit<(chip?.81:.68))return
  }
  o.rx*=fit;o.rz*=fit
  if(!chip)placed.push(o)
  const {rx,rz}=o,colour=chip?chipPath:sandstonePath
  const style=set(colour[floor(rand()*colour.length)],PAVER,verge*.68+r(.04,.3))
  const rise=chip?r(.37,.64)*min(rx,rz):r(.038,.073)*min(1,min(rx,rz)*6)
  const power=chip?r(.72,1.02):r(.65,1.03),phase=r(0,TAU),vase=r(0,TAU)
  const count=chip?6:mobile?11:15
  const corners=seq(count,i=>{
   const a=(i+r(-.22,.22))*TAU/count
   const k=.952+.076*sin(3*a+phase)+.045*cos(5*a+vase)+r(-.051,.054)
   const u=rx*Math.sign(cos(a))*pow(abs(cos(a)),power)*k
   const v=rz*Math.sign(sin(a))*pow(abs(sin(a)),power)*k
   return [ux*u-uz*v,uz*u+ux*v,r(-.095,.072),r(.89,1.1)]
  })
  // A buried toe, a short chipped shoulder, a worn arris, then a gently
  // domed crown. The crown interpolates across the local slope rather than
  // inheriting low-frequency ground wrinkles. No hidden change to walking.
  const y=floorY(x,z),gx=(floorY(x+.12,z)-floorY(x-.12,z))/.24
  const gz=(floorY(x,z+.12)-floorY(x,z-.12))/.24
  const profile=chip?[[1,-.012,.55],[.85,.55*rise,.86],[.59,.84*rise,1]]:
   [[.96,-.036,.32],[1,.082*rise,.53],[.945,.43*rise,.84],[.832,.77*rise,1.05],[.60,.95*rise,1.015]]
  const rows=profile.map(([radius,lift],j)=>corners.map(([a,b,wear,chipFactor])=>{
   const rho=1-(1-radius)*chipFactor,u=a*rho,v=b*rho
   const base=floorY(x+u,z+v)
   const surface=j<2?base:mix(base,y+gx*u+gz*v,.57)
   return [x+u,surface+lift+wear*rise,z+v]
  }))
  const salt=rand(),last=pos.length/3+(rows.length-1)*count
  sweep(rows,style,profile.map(row=>row[2]),false,true,(_,j)=>[profile[j][0],salt])
  const apex=pos.length/3
  point([x,y+rise*1.054,z],unit([-gx,1,-gz]),style,1,0,salt)
  for(let i=0;i<count;i++)index.push(apex,last+(i+1)%count,last+i)
  if(!chip)imprints.push(rows[1])
  else shade?.(x,z,max(rx,rz)*1.62,.45)
  return true
 }
 function bed(station,rng,spur=false){
  const {x,z,dx,dz}=station
  if(abs(z)<9.12)return
  const move=(a,b)=>mix(a,b,rng())
  const side=move(-.086,.086),cols=spur&&rng()<.52?2:3
  const spacing=spur?(cols===2?.545:.438):move(.535,.626)
  const group=move(-.13,.13)
  for(let i=0;i<cols;i++){
   const across=i-(cols-1)*.5
   const d=side+across*spacing+move(-.075,.075)
   const run=group*across+move(-.122,.122)
   if(rng()<(spur?.088:.173))continue
   paver(x+dx*run-dz*d,z+dz*run+dx*d,dx,dz,spacing*move(.88,1.27),
     move(.37,.59)*(spur?.88:1),move(-.45,.45),rng()*4294967296,abs(d)/(spur?.625:.88))
  }
  // Little ochre offcuts gather in twos or threes on the softer edge of
  // the track, with only a few between the larger, foot-polished stones.
  const seam=grit()<.29,sideChip=grit()<.5?-1:1
  const d=sideChip*(seam?loose(.05,.42):loose(.73,1.11))*(spur?.68:1)
  const run=loose(-.29,.34),n=grit()<.23?0:1+floor(grit()*4)
  for(let i=0;i<n;i++){
   const along=run+loose(-.17,.17),lateral=d+loose(-.154,.154)
   const width=loose(.036,.145)*(i===0?1:.74)
   paver(x+dx*along-dz*lateral,z+dz*along+dx*lateral,dx,dz,
    width,width*loose(.59,.94),loose(-1,1),grit()*4294967296,.12,true)
  }
 }
 const mainSeed=random(553981),stoneSeed=random(834012)
 for(let s=.29;s<env.length;s+=mix(.495,.79,mainSeed()))bed(env.at(s),mainSeed)
 // Use the same stationing and turn-off as the traveller, including the
 // softened bend. The clusters lead from the creek to the last porch step.
 let along=1.11
 for(let i=1;i<spurPosts.length;i++){
  const [a,b]=spurPosts[i-1], [u,v]=spurPosts[i]
  const len=hypot(u-a,v-b),dx=(u-a)/len,dz=(v-b)/len
  while(along<len){
   const cx=a+dx*along,cz=b+dz*along
   const off=(env.manorSpur(cx+dz*.52,cz-dx*.52)-env.manorSpur(cx-dz*.52,cz+dx*.52))*.5
   bed({x:cx-dz*off,z:cz+dx*off,dx,dz},stoneSeed,true)
   along+=mix(.46,.629,stoneSeed())
  }
  along-=len
 }
 // Short blades only where a shoulder leaves enough soil. The feet have
 // worn the centre of the walk bare, so no grass on top of a flagstone.
 const grassSeed=random(42085),tuck=(a,b)=>mix(a,b,grassSeed())
 for(const q of placed){
  if(grassSeed()>.345)continue
  const a=tuck(0,TAU),u=(q.rx+.069)*cos(a),v=(q.rz+.069)*sin(a)
  const x=q.x+q.ux*u-q.uz*v,z=q.z+q.ux*v+q.uz*u
  if(min(env.trail(x,z),1.48*env.manorSpur(x,z))<.44)continue
  if(placed.some(o=>{
   const dx=x-o.x,dz=z-o.z,d=hypot(dx,dz)
   return d<.57&&(d<.01||d<bySize(o,dx,dz,d)+.027)
  }))continue
  const y=floorY(x,z)-.012,n=floor(tuck(4,9))
  for(let i=0;i<n;i++){
   const angle=a+i*2.4,p=cos(angle),r=sin(angle),h=tuck(.055,.145),w=tuck(.006,.013)
   const reach=tuck(.026,.095),stem=pos.length/3
   const dye=set([0x78ad47,0x559242,0xb4c552,0x90ba40][i%4],PLANT)
   const normal=unit([-p,.57,-r])
   for(const t of [0,.59,1]){
    const l=reach*(.18+.82*t*t),g=t===1?0:w*(t?.87:1)
    for(const j of t===1?[0]:[-g,g])point([x+p*l-r*j,y+h*t,z+r*l+p*j],normal,dye,.47+.81*t)
   }
   index.push(stem,stem+1,stem+2,stem+1,stem+3,stem+2,stem+2,stem+3,stem+4)
  }
  shade?.(x,z,.114,.22)
 }
 flush('蔷薇道 · 踏石',false)
 // Pin the estate to its original stream state after the former path. Its
 // facade, planters and cut stone retain exactly the same generated meshes.
 rand=random(3504306077)
 const instrument=estate(env,{face,wire,ashlar,spindle,leaf,fronds,shade,flush,lamp,blossom,block,ground,seq,f,pick,add,sub,at,scale,cross,unit})
 lights.push(instrument.position.toArray())
 // Small additive halos, batched into one draw. Their brightness follows
 // the sky, while the radiosity on the stone is part of the daylight shader.
 const glare=new T.BufferGeometry(),ps=[],uvs=[],is=[]
 for(const p of lights){
  const n=ps.length/3
  for(let j=0;j<4;j++){ps.push(...p);uvs.push(j===0||j===3?-1:1,j<2?-1:1)}
  is.push(n,n+1,n+2,n,n+2,n+3)
 }
 glare.setAttribute('position',new T.Float32BufferAttribute(ps,3))
 glare.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
 glare.setIndex(is)
 const veil=new T.Mesh(glare,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{night:dusk,windTime:clock},
  vertexShader:`
   varying vec2 v;varying float fade;
   void main(){
    vec4 c=modelViewMatrix*vec4(position,1.);
    v=uv; fade=smoothstep(.15,.55,-c.z)*(1.-smoothstep(29.,99.,-c.z));
    c.xy+=uv*.775;c.z+=.22;
    gl_Position=projectionMatrix*c;
   }
  `,
  fragmentShader:`
   varying vec2 v;varying float fade;
   uniform float night,windTime;
   void main(){
    float r=dot(v,v),light=(.27*exp(-5.8*r)+.26*exp(-19.*r))*(1.-smoothstep(.68,1.,r));
    float flicker=.97+.03*sin(4.6*windTime+v.x);
    gl_FragColor=vec4(1.,.52,.14,fade*flicker*light*(.23+.87*night));
   }
  `
 }))
 veil.name='灯纱 · 暖晕';veil.renderOrder=9;scene.add(veil)


 // End of construction
 return ({t,night})=>{
  clock.value=reduced?0:t
  dusk.value=night
  instrument.rotation.y=clock.value*.147+.19
 }
}
