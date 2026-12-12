// The cut-stone gallery and the tea road.
// All distances are in metres, and all geometry (including the carvings) is
// built here. The keystone curve is the same curve the player walks on.
import { clamp,mix,random } from './layout.js'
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
const ROCK=0,CEDAR=1,BRASS=2,PLANT=3,GLOW=4,SILK=5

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
 mat.name='花径 · 石理 / 檀纹 / 铜绿'
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{pPlate:{value:grain},pDusk:dusk,pClock:clock})
  s.vertexShader='attribute vec4 pCraft;varying vec4 pFinish;varying vec3 pRock,pN;uniform float pClock;\n'+s.vertexShader
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   pFinish=pCraft;pRock=position;pN=normal;
   if(pCraft.x>4.5){
    float l=pCraft.w*pCraft.w;
    transformed.x+=l*(.085*sin(2.65*pClock-pCraft.w*4.8)+.042*sin(4.4*pClock-pCraft.w*2.0));
    transformed.z+=l*(.12+.085*sin(2.18*pClock-pCraft.w*3.85+pCraft.y));
   }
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
   vec3 toPaper=vec3(1.72-abs(pRock.x+9.),2.54-pRock.y,8.64-abs(pRock.z));
   float bounce=pow(max(0.,1.-.087*dot(toPaper,toPaper)),3.)*pDusk;
   toPaper.xz*=2.*step(vec2(-9.,0.),pRock.xz)-1.;
   float facing=dot(pN,normalize(toPaper+vec3(0.,.00001,0.)));
   bounce*=.105+.895*max(facing,0.);
   vec3 planeWeights=pN*pN;
   planeWeights*=planeWeights;
   planeWeights/=max(dot(planeWeights, vec3(1.)),.0001);
   float materialID=pFinish.x;
   float relief=0., weather=0.;
   if(materialID<.5){
    vec4 a=mineral(pRock*vec3(.44,.56,.47),planeWeights);
    vec4 b=mineral(pRock.yxz*vec3(1.08,1.12,.94)+vec3(.19,.5,.26),planeWeights.yxz);
    float waterline=smoothstep(.03,.68,pRock.y+.23*(a.r-.5));
    float outcrop=1.28*(a.r-.5)+.53*(b.r-.5)+.5*(a.g-.5)+.25*(b.g-.5);
    float mask=pFinish.y + .43*pN.y + .61*(a.r-.5)+.32*(b.r-.5)+.35*(a.g-.5)+.22*(b.g-.5);
    weather=smoothstep(.66,.83,mask);
    vec3 slate=diffuseColor.rgb*(1.+.39*outcrop);
    slate*=1.-.14*a.b-.08*b.b;
    slate=mix(slate,vec3(.61,.61,.4),.22*smoothstep(.62,.82,b.r*.52+b.g*.48));
    vec3 moss=mix(vec3(.084,.146,.039),vec3(.34,.437,.086),clamp(.55+outcrop,0.,1.));
    diffuseColor.rgb=mix(slate,moss,weather)*mix(.45,1.,waterline);
    relief=.025*(.55*a.r+.28*b.r+.096*a.g+.055*b.g+.13*weather-.05*a.b);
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
    diffuseColor.rgb*=.54+1.08*grain;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.28,.17),.28*smoothstep(.55,.96,a.r)*b.r);
    relief=.004*(grain-.5);
   }else if(materialID<2.5){
    vec4 a=mineral(pRock*1.76,planeWeights);
    diffuseColor.rgb*=.74+.57*a.g;
    weather=smoothstep(.52,.79,.6*a.r+.4*a.g)*pFinish.y;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.023,.195,.166),weather);
    relief=.001*a.g;
   }else if(materialID>3.5&&materialID<4.5){
    float rib=cos(128.*pRock.y);
    float paper=texture2D(pPlate,pRock.xy*8.).g;
    float glow=(1.20-.68*pow(abs(pFinish.w-.5)*2.,2.))*(.935+.115*paper-.065*rib);
    totalEmissiveRadiance+=vec3(.98,.385,.068)*glow*(.52+pDusk*1.43);
   }else if(materialID>4.5){
    float u=pFinish.z,v=pFinish.w;
    float stitch=1.-smoothstep(.008,.03,min(abs(u-.13),abs(u-.87)));
    stitch=max(stitch,1.-smoothstep(.01,.025,abs(v-.9)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.38,.11),stitch*.95);
   }
  `)
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   totalEmissiveRadiance+=vec3(.79,.35,.083)*diffuseColor.rgb*bounce;
   if(materialID>.5&&materialID<1.5)roughnessFactor=.72;
   if(materialID>1.5&&materialID<2.5)roughnessFactor=.43+.25*weather;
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
   normal=normalize(normal-clamp(deltaR/max(abs(detR),1.e-9),-.32,.32));
  `)
 }
 mat.customProgramCacheKey=()=> 'tea-road-02'
 mat.addEventListener('dispose',()=>grain.dispose())
 return mat
}

export function init(env){
 const {T,scene,block,ground,bridgeY,shade,mobile,reduced}=env
 const rand=random(39681), f=(a,b)=>mix(a,b,rand()), pick=a=>a[floor(rand()*a.length)]
 const colors=new Map(), tint=c=>{
  if(!colors.has(c))colors.set(c,new T.Color(c).toArray())
  return colors.get(c)
 }
 const sandstone=[0xbcb193,0xc3b398,0xaead91,0xb5ad96,0xa8aa99,0xc2b69d],
  granite=[0x969488,0xb0a47f,0x89918b,0xa7a486,0xa1a496,0xbfb599],
  darks=[0x647872,0x6e736b,0x747a69,0x62706c,0x71766d],
  heartwood=[0x774729,0x8a5033,0x90472d,0x8f5738,0x774630],
  cedar=[0xb67446,0xb3794d,0xc18752,0xa06641,0xad6b42],
  brass=0xc69950, bronze=0x975a32, jade=0x347969, eaves=0x275858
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
 function ribbon(p,span,length,turn,c){
  const rows=seq(16,(_,s)=>seq(5,(_,u)=>{
   const a=turn+.53*sin(7*s),w=span*(u-.5)*(.67+.33*sqrt(s))
   return add(p,[sin(s*6.4)*.036+s*s*.065+cos(a)*w,-length*s+max(s*12-11,0)*.048*(1-abs(u-.5)*2),sin(a)*w+.037*sin(8*s)+.012*sin(PI*u)])
  }))
  sweep(rows,set(c,SILK,turn),null,false,false)
 }
 function bell(p){
  // Flared hexagonal lip, green patina, a loose clapper and two silk tails.
  spindle(p,[[0,.022],[.046,.035],[.105,.13],[.155,.173],[.19,.15],[.25,.042]],brass,BRASS,10,.54)
  spindle(p,[[.11,.141],[.155,.16],[.17,.15],[.28,.072],[.31,.043]],jade,BRASS,10,.6)
  spindle(p,[[.14,.176],[.155,.18],[.165,.178]],brass,BRASS,10)
  spindle(p,[[.235,.09],[.247,.092],[.26,.081]],brass,BRASS,10)
  spindle(p,[[-.135,.019],[-.116,.037],[-.08,.043],[.02,.018]],bronze)
  wire([at(p,Y,-.19),at(p,Y,.07)],.007,0x573422)
  ribbon(at(p,Y,-.162),.105,.56,-.26,0xa92d21)
  ribbon(at(p,Y,-.144),.066,.415,.91,0xb74724)
 }
 const r0=3.35,w0=1.08,zc=34.58,xc=-.38,ys=12.74
 const gate=(angle,r,z)=>[xc-r*cos(angle),ys+r*sin(angle),zc+z]
 const left=xc-r0-w0/2,right=3.31,zr=33.74
 block(left,zc,.89);block(right,zr,.89)
 for(const [x,z,d] of [[left,zc,1],[right,zr,-1]]){
  const y=ground(x,z)
  ashlar(datum(x,ys-1.96,z),1.72,2.03,1.64,.12,pick(darks),.53,.89)
  ashlar(datum(x,ys-1.01,z),1.85,.26,1.84,.093,0x95977b,.42,.46)
  ashlar(datum(x,ys-.565,z),1.3,.7,1.39,.071,0xb1a486,.32,.6)
  ashlar(datum(x,ys-.176,z),1.47,.228,1.61,.073,0x728782,.38,.4)
  ashlar(datum(x,ys-.047,z),1.29,.112,1.53,.035,0xbab297,.36,.38)
  for(let j=0;j<9;j++){
   const a=f(-.77,1.91),b=f(.68,1.15),u=x+cos(a)*b*d,v=z+sin(a)*b,l=f(.23,.62)
   outcrop(u,v,l,l*1.4,l*.76);if(j%2===0)fronds([u,ground(u,v)+.12,v+.15],9,.44)
  }
  outcrop(x-d*.8,z+.39,1.08,1.67,1.26)
  block(x-d*1.12,z+.45,.94)
  for(let j=0;j<6;j++){
   const u=x+d*(.703+f(-.044,.07)),v=z+f(-.62,.67)
   ivy([u,ys+.08,v],[d*.194,f(-1.05,-.56),.13])
  }
  shade?.(x,z,2.36,.48)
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
 // Taper the first corbel at the fractured end of the old wall.
 ashlar((u,v,w)=>[right+u-.08*v,ys+.58+v-.21*u+.14*w,zr+w],1.13,1.48,1.38,.117,0xa9a381,.49,1.25)
 ashlar((u,v,w)=>[right+u+.12,ys+1.39+v-.31*u+.13*w,zr+w],.87,.35,1.2,.13,0x84866b,.52,1.13)
 const medallionY=ys+.648
 blossom([right-.617,medallionY,zr+.018],Z,Y,.422)
 for(let j=0;j<15;j++){
  const p=[right+f(-.58,-.28),ys+1.62,zr+f(-.49,.55)]
  fronds(p,5,.33)
  if(j%2===1)ivy(p,[-.255,-f(.42,1.14),f(0,.16)],.07)
 }
 for(let j=0;j<18;j++){
  const t=f(-.42,.42),u=right+t,v=zr+f(.21,.56),p=[u,ys+1.54-.31*t,v]
  fronds(p,6,.32)
  if(j%3===0)ivy(add(p,[-.06,.03,.07]),[-.23,f(-1.2,-.36),.14],.088)
 }
 const angles=[0,.245,.45,.712,.955,1.17,1.36]
 for(let j=0;j<angles.length-1;j++){
  const a=angles[j],b=angles[j+1],m=(a+b)*.5,r=r0+w0*.5
  const arch=(u,v,w)=>gate(m+v/r,r-u,w)
  const length=(b-a)*r+.035
  ashlar(arch,w0+(j===5?.18:0),length,1.35,.084,j===5?0xb9b9a2:pick(sandstone),.32,.83)
  for(const side of [-1,1]){
   ashlar((u,v,w)=>arch(u+.427,v,w+side*.67),.21,length+.011,.139,.034,0x86938c,.3,.24)
   ashlar((u,v,w)=>arch(u-.376,v,w+side*.676),.115,length,.145,.027,0xb4aa87,.35,.17)
  }
  // The shallow relief of a curling fern, fitted to the face of each block.
  const curl=seq(24,(_,s)=>{
   const a=1.57+s*TAU*1.25,rad=.19*(1-.89*s)
   return arch(.01+rad*cos(a),.044+rad*sin(a),.687)
  })
  wire(curl,.026,0x4a7668,ROCK,6,.23)
  wire(seq(12,(_,s)=>arch(.03+.08*sin(5.4*s),-.5*length+.28*s,.684)),.023,0x567866,ROCK,6,.23)
  // Inner relief follows the arch rather than floating in front of it.
  for(const edge of [-1,1]){
   wire(seq(9,(_,s)=>arch(.561,length*(s-.5),edge*.447)),.028,0x727359,ROCK,6,.31)
   wire(seq(9,(_,s)=>arch(.564,length*(s-.5),edge*.385)),.011,brass,BRASS,5,.47)
  }
  if(j===1)blossom(arch(.599,0,0),[0,0,-1],[sin(m),cos(m),0],.273)
  if(j>2){
   const p=arch(.484,.04,.731)
   ivy(p,[.11,-f(.47,.99),.03])
   for(let i=0;i<4;i++)fronds(arch(.33,f(-.19,.25),.739),7,.25)
  }
 }
 for(let j=0;j<16;j++){
  const p=gate(f(.02,.84),r0+w0*.29,.771)
  ivy(p,[f(.11,.27),-f(.48,1.67),.03],.106)
  fronds(p,4,.45)
 }
 const hook=gate(1.14,r0-.015,.32),chime=at(hook,Y,-1.284)
 wire([hook,at(chime,Y,.298)],.009,0x763f27)
 bell(chime)
 flush('听风残阙 · 花藤与青石')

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
  segment(bx,3.31,a,b,crown,soffit,pick(granite),.31,.049)
  for(let d of [-1,1]){
   const x=bx+1.665*d,m=abs(z)>4
   segment(x,.264,a,b,s=>soffit(s)+(i===9?.624:.47),s=>soffit(s)-.048,
    i===9?0xc8bb91:pick(sandstone),m?.37:.15,.026)
   if(m)segment(x-d*.024,.199,a,b,crown,s=>soffit(s)+.44,pick(granite),.38,.032)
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

 // Split cedar with a changing grain phase. Beam cross-sections are tipped
 // into the curve so even the steep first and last boards meet the path.
 const lights=[]
 const boards=59
 for(let j=0;j<boards;j++){
  const z=-9+18*(j+.5)/boards,y=bridgeY(z),slope=-3.3*z/81
  const h=f(.125,.155),w=18/boards*sqrt(1+slope*slope)-f(.008,.013)
  const tilt=f(-.005,.005),k=f(-.005,.005)
  beam([[-1.605+bx,y-.5*h+tilt,z+k],[bx,y-.5*h+f(-.005,.005),z],
   [1.605+bx,y-.5*h-tilt,z-k]],[0,1,-slope],w,h,.012,pick(cedar))
  for(const d of [-1,1]){
   const dx=d*f(1.335,1.438),dy=y-tilt*d+.003,dz=f(-.052,.052)
   spindle([bx+dx,dy+dz*slope,z+dz],[[-.016,.019],[.006,.02],[.012,.014]],0x71472c,BRASS,6,.26)
  }
 }
 function lamp(x,y,z,d){
  // A little six-sided paper lamp with a pinched cap. The paper is lit
  // independently, so it catches blue hour without an array of point lights.
  const p=[x,y,z]
  lights.push([x,y+.277,z])
  spindle(p,[[0,.122],[.061,.177],[.086,.18],[.104,.143]],eaves,BRASS,6,.57)
  spindle(p,[[.095,.172],[.113,.173]],brass,BRASS,6,.4)
  spindle(p,[[.103,.141],[.161,.192],[.403,.184],[.483,.135]],0xe39a4f,GLOW,6)
  for(let i=0;i<6;i++){
   const a=TAU*i/6
   wire([[.098,.145],[.161,.196],[.403,.188],[.491,.138]].map(([h,r])=>[x+r*cos(a),y+h,z+r*sin(a)]),.009,bronze,BRASS,4)
  }
  spindle(p,[[.469,.152],[.485,.21],[.512,.227]],brass,BRASS,6,.42)
  spindle(p,[[.497,.212],[.516,.245],[.546,.183],[.619,.062],[.64,.055]],eaves,BRASS,6,.66,
   (a,r,h,i)=>[x+cos(a)*r,y+h+(i===1?.023:0),z+sin(a)*r])
  spindle(p,[[.625,.033],[.67,.051],[.7,.012]],brass,BRASS,8)
  ribbon([x+d*.185,y+.079,z],.052,.283,d*.35,0xac4b27)
 }
 for(let d of [-1,1]){
  const x=bx+d*1.72
  for(let i=0;i<=6;i++){
   const z=(i-3)*2.88,y=bridgeY(z),end=i===0||i===6,w=end?.236:.15
   const top=end?1.06:.978
   ashlar(datum(x,y+.17,z),w+.136,.274,w+.154,.028,pick(granite),.185,.23)
   beam([[x,y+.235,z],[x,y+top,z]],Z,w,w,.018,pick(heartwood))
   for(let h of [.314,top-.096]){
    beam([[x,y+h,z],[x,y+h+.056,z]],Z,w+.034,w+.034,.026,eaves,BRASS,.48)
    beam([[x,y+h+.047,z],[x,y+h+.061,z]],Z,w+.046,w+.046,.026,brass,BRASS,.33)
   }
   spindle([x,y+top,z],[[0,w*.71],[.037,w*.77],[.071,w*.56]],bronze,BRASS,8)
   if(end)lamp(x,y+top+.058,z,d)
   else spindle([x,y+top,z],[[.057,w*.5],[.121,w*.447],[.17,w*.124]],jade,BRASS,8,.58)
   if(i===6)continue
   const panel=(s,h,shift=0)=>{
    const u=z+2.88*s
    return [x+shift,bridgeY(u)+h,u]
   }
   const rail=(h,bend)=>seq(8,(_,s)=>panel(s,h+bend*sin(s*PI)))
   beam(rail(.839,-.036),Y,.139,.113,.021,pick(heartwood))
   beam(rail(.891,-.036),Y,.121,.029,.011,0xab6641)
   beam(rail(.371,0),Y,.093,.089,.013,0x84462c)
   for(let u of [.224,.776])beam([panel(u,.364),panel(u,.817)],Z,.076,.079,.011,0x935634)
   // Interlaced hollow lozenges. The view through the rail stays open.
   for(let s of [-1,1]){
    beam([panel(.36,.575),panel(.5,.576+s*.207),panel(.64,.575)],X,.064,.064,.008,0x75402d)
   }
   beam([panel(.227,.575),panel(.37,.575)],Y,.063,.054,.007,0x995431)
   beam([panel(.632,.575),panel(.778,.575)],Y,.063,.054,.007,0x995431)
   for(let u of [.36,.64]){
    const p=panel(u,.578)
    beam([at(p,X,-.046),at(p,X,.046)],Y,.108,.11,.025,jade,BRASS,.43)
    wire([at(p,X,-.054),at(p,X,.054)],.02,brass,BRASS,8)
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
 flush('涟漪桥 · 木作与悬灯')

 // Four tiny additive halos, batched into one draw. Their brightness follows
 // the sky, while the radiosity on the timber is part of the daylight shader.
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

 // Shards in the trail are pitched WITH the actual ground. There is no
 // second invisible walking mesh and no staircase protruding over the crest.
 const palette=[0xbaa782,0xb7a379,0xb2a283,0xc9bb91,0xc1ae8e,0xa39778,0xafa989]
 function paver(s,d,w,h,size=1){
  const {x,z,dx,dz}=env.at(s),ox=x-dz*d,oz=z+dx*d
  if(abs(oz)<9.24 || env.wet(ox,oz))return
  const theta=f(-.15,.15),e=f(.18,.47),n=size<.7?7:11
  const corners=seq(n,i=>{
   const a=(i+f(-.34,.34))*TAU/n,k=f(.79,1.085)
   const u=w*.5*Math.sign(cos(a))*pow(abs(cos(a)),e)*k
   const v=h*.5*Math.sign(sin(a))*pow(abs(sin(a)),e)*k
   const p=u*cos(theta)-v*sin(theta),q=u*sin(theta)+v*cos(theta)
   return [-dz*p-dx*q,dx*p-dz*q,f(-1,1)]
  })
  const rise=f(.033,.074)*size,coarse=s>15||size<.85
  const rows=(coarse?[[1,-.06],[1,.51*rise],[.86,rise]]:[[.98,-.06],[1,rise*.45],[.964,rise*.83],[.889,rise]]).map(([radius,lift])=>corners.map(([u,v,j])=>{
   const x=ox+radius*u,z=oz+radius*v
   return [x,ground(x,z)+lift+j*.01,z]
  }))
  sweep(rows,set(pick(palette),ROCK,abs(d)>.88?.123:-.127),coarse?[.48,.78,.99]:[.48,.76,1.06,.97])
  if(w>.34)shade?.(ox,oz,.31*w+.28,.37)
 }
 let s=.72
 while(s<env.length){
  const {z}=env.at(s)
  if(abs(z)<9.18){s+=.5;continue}
  const nearWater=abs(z)<11.37
  if(s<6.25||nearWater||s>env.length-4||rand()<.54){
   const off=f(-.27,.27),height=f(.46,.83),breadth=f(1.23,1.83)
   if(rand()<.51||nearWater){
    const cut=f(.37,.65),l=breadth*cut,r=breadth-l
    paver(s,off-.5*r,l,height)
    paver(s+f(-.08,.08),off+.5*l,r,height*f(.73,1.05))
   }else paver(s,off,breadth,height)
   if(rand()<.72)paver(s+f(-.25,.25),pick([-1,1])*f(.85,1.13),f(.18,.43),f(.11,.39),.68)
   s+=height+.093
  }else s+=f(.74,2.41)
 }
 flush('茶路 · 顺坡旧石',false)
 // The trail ends under a four-sided birdwatching eave. A hollow, walk-through
 // shelter: only the actual posts obstruct a visitor. There is no raised plinth.
 const sx=-21,sz=-44,eave=ground(sx,sz)+2.92,turn=Math.atan2(3,2)
 // A shallow fitted stone court, set down the hillside so the last turn
 // of the trail and the mouth of the shelter stay physically continuous.
 for(let j=-2;j<=4;j++)for(let i=-2;i<=2;i++){
  if(j>2&&abs(i)>1)continue
  const width=.665,depth=.697,stepX=i*width,stepZ=j*depth
  ashlar((u,v,w)=>{
   const x=sx+(u+stepX)*cos(turn)+(w+stepZ)*sin(turn)
   const z=sz-(u+stepX)*sin(turn)+(w+stepZ)*cos(turn)
   return [x,ground(x,z)+v-.039,z]
  },width-.011,.17,depth-.012,.042,pick(granite),-.052,.24)
 }
 shade?.(sx,sz,3.96,.59)
 const ribs=mobile?14:20, roof=[0x335c60,0x315460,0x2a555b,0x395c62,0x365e62,0x356463]
 for(let side=0;side<4;side++){
  const a=turn+side*PI*.5,radial=[sin(a),0,cos(a)],across=[cos(a),0,-sin(a)]
  const loc=(x,y,z)=>[sx+across[0]*x+radial[0]*z,eave+y,sz+across[2]*x+radial[2]*z]
  const post=loc(1.55,0,1.55),height=eave-ground(post[0],post[2])
  block(post[0],post[2],.272)
  const ctr=at(post,Y,-height)
  ashlar((u,v,w)=>loc(1.55+u,v-height+.084,1.55+w),.53,.49,.53,.05,pick(granite),.28,.24)
  spindle(ctr,[[.27,.248],[.34,.265],[.39,.187],[.48,.16]],0x9c9982,ROCK,8,.19)
  spindle(ctr,[[.412,.137],[.535,.133],[height-.93,.113],[height-.6,.116]],0x8c4226,CEDAR,10,.23)
  for(const h of [.46,height-1.045]){
   spindle(ctr,[[h,.146],[h+.046,.157],[h+.085,.151]],eaves,BRASS,10,.63)
   spindle(ctr,[[h+.067,.159],[h+.09,.156]],brass,BRASS,10,.35)
  }
  // Split, staggered bracket arms pick up the flying corners under the hips.
  for(const k of [-1,1]){
   beam([loc(k*1.55,-.922,1.55),loc(k*.935,-.542,1.55)],radial,.126,.093,.024,0x9a4e2a)
   beam([loc(k*1.48,-.68,1.55),loc(k*1.79,-.387,1.55),loc(k*2.13,-.367,1.55)],radial,.126,.127,.024,0x98542f)
   beam([loc(k*1.55,-.53,1.42),loc(k*1.55,-.195,2.08)],across,.16,.184,.019,0x994324)
  }
  for(const [y,depth,h,w,breadth,c] of [[-.624,1.55,.178,.174,1.92,0x713e28],[-.47,1.55,.168,.158,1.8,0x256161],[-.351,1.55,.077,.172,2.017,0xb46b39],[-.188,2.034,.185,.168,2.29,0x874127]]){
   beam([loc(-breadth,y,depth),loc(breadth,y,depth)],Y,w,h,.019,c)
  }
  const roofline=(u,v,dy=0)=>{
   const span=2.82-.22*v
   const r=.082+(span-.082)*v
   const dip=1.88*pow(1-v,2.14)+.15*(1-v)
   return loc(u*r,dip+.56*pow(abs(u),3.2)*pow(v,3.75)+dy,r)
  }
  const curve=(u,offset=0)=>seq(9,(_,v)=>roofline(u,v,offset))
  const apron=(v,offset=0)=>seq(17,(_,u)=>roofline(u*2-1,v,offset))
  // Curved rafters run up to the compression ring. Supporting the tiled
  // hips separately leaves a quiet, folded ceiling when one looks straight up.
  for(let u of [-.5,0,.5,1]){
   const beams=seq(8,(_,s)=>roofline(u,.051+.72*s,-.168))
   beam(beams,Y,u===1?.113:.078,u===1?.144:.097,.017,u===1?0x693321:0x9c522c)
  }
  for(let v of [.191,.47]){
   beam(apron(v,-.203),Y,.083,.084,.012,0x275651)
   wire(apron(v,-.246),.012,brass,BRASS,4,.39)
  }
  // Shingle bays, round cover tiles and separately swept ridge tiles.
  const shell=seq(9,(_,v)=>seq(1+ribs,(_,u)=>roofline(2*u-1,v,-.105)))
  sweep(shell,set(0x7c402b,CEDAR),null,false,false)
  for(let i=0;i<ribs;i++){
   const u=2*i/ribs-1,u1=2*(i+1)/ribs-1
   const bay=seq(9,(_,v)=>[roofline(u,v),roofline((u+u1)*.5,v,-.023),roofline(u1,v)])
   sweep(bay,set(pick(roof),ROCK,-.15),null,false,false)
   wire(curve(u),s=>.018+.021*s,0x436c6e,ROCK,5,-.21)
   if(i%2===1)beam(seq(5,(_,s)=>roofline(u,.48+s*.52,-.162)),Y,.078,.081,.012,0x79452b)
  }
  beam(apron(1,-.124),Y,.096,.134,.021,0x753723)
  beam(apron(1,-.049),Y,.131,.085,.016,0x37696a,BRASS,.4)
  wire(apron(1,-.021),.021,0xc89554,BRASS,5,.57)
  const ridge=curve(1,.037)
  ridge.push(loc(2.76,.756,2.76),loc(2.83,.957,2.83))
  wire(ridge,s=>.091*(s>.86?1-.74*(s-.86)/.14:1),0x37575e,ROCK,8,.015)
  wire(curve(1,.115),.024,0xb79d61,BRASS,6,.67)
  const anchor=roofline(.934,.966,-.119)
  wire([anchor,at(anchor,Y,-.54)],.008,0x4c3c2c)
  bell(at(anchor,Y,-.782))
 }
 const apex=[sx,eave+2.012,sz]
 spindle(apex,[[-.124,.22],[.085,.279],[.152,.176],[.197,.148],[.245,.12]],jade,BRASS,8,.67)
 spindle(apex,[[.196,.138],[.278,.151],[.374,.119],[.41,.067],[.575,.018]],brass,BRASS,10,.57)
 const rosette=[sx,eave+1.363,sz]
 spindle(rosette,[[0,.402],[.089,.426],[.135,.332],[.225,.299],[.516,.121]],0x703723,CEDAR,8)
 spindle(rosette,[[.023,.422],[.052,.431],[.073,.424]],brass,BRASS,8,.72)
 blossom(rosette,[cos(turn),0,-sin(turn)],[sin(turn),0,cos(turn)],.351)
 flush('望川小亭 · 攒尖瓦顶')

 // End of construction
 return ({t,night})=>{
  clock.value=reduced?0:t
  dusk.value=night
 }
}
