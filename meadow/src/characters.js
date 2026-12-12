// Character atelier. All surfaces, colour fields, expressions and animations
// in this file are built here, with no character textures or remote assets.
// Each independently animated piece is one indexed draw, not a mesh per detail.
export function init(env){
 const {T,scene,ground,wet,block,near,toast}=env
 const {sin,cos,pow,PI,exp,hypot,max,min,abs,atan2}=Math, TAU=PI*2
 const v=(...a)=>new T.Vector3(...a)
 const clamp=(x,a=0,b=1)=>min(b,max(a,x))
 const smooth=(a,b,x)=>{const r=clamp((x-a)/(b-a));return r*r*(3-2*r)}
 const turn=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t
 const root=new T.Group();root.name='花种坡 · 花客';scene.add(root)
 function joint(parent,name,...position){
  const p=new T.Group();p.name=name
  if(position.length)p.position.set(...position)
  parent.add(p);return p
 }
 // A tiny repeatable swatch: brushed nap, crossed warp/weft and a low
 // mottling layer. Real mipmaps keep the material still while you walk;
 // no full-screen grain, and no image files or extra object draws.
 const PILE=1,LINEN=2,GLASS=3,DEW=4
 function swatch(){
  const n=128,data=new Uint8Array(n*n*4)
  let seed=731
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const k=(j*n+i)*4
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const warp=sin(TAU*i/8+.19*sin(j*PI/8)),weft=cos(TAU*j/8+.15*cos(i*PI/8))
   data[k]=seed>>>24
   data[k+1]=128+59*warp+49*weft+13*cos(PI*(j+i)/8)
   data[k+2]=seed>>>16&255
   data[k+3]=255
  }
  const map=new T.DataTexture(data,n,n)
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true
  map.needsUpdate=true;return map
 }
 const fibres=swatch()
 const coat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,side:T.FrontSide})
 coat.name='露珠、绒毛与手织布'
 coat.onBeforeCompile=shader=>{
  shader.uniforms.loom={value:fibres}
  const surface='varying vec3 vFinish; varying vec3 vPiece;\n'
  shader.vertexShader=surface+'attribute vec3 finish;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nvFinish=finish;vPiece=position;')
  shader.fragmentShader=surface+'uniform sampler2D loom;\n'+shader.fragmentShader
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vFinish.x;')
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
  #include <normal_fragment_maps>
  float skin=vFinish.z;
  float edge=1.-saturate(dot(normal,normalize(vViewPosition)));
  float velvet=edge*edge*(.5+.5*edge);
  if(skin>.5&&skin<2.5){
    // Two slant cuts avoid a projection seam as the creature turns.
    vec2 a=vPiece.xy+vPiece.z*vec2(.58,-.39);
    vec2 b=vPiece.zy+vPiece.x*vec2(-.58,.36);
    a.x+=.071*sin(9.*a.y+.72*sin(a.x*6.));
    vec3 thread=texture2D(loom,a*vec2(2.7,1.86)).rgb-.5;
    vec3 tuft=texture2D(loom,b*vec2(1.19,.78)).rgb-.5;
    if(skin<1.5){
      diffuseColor.rgb*=1.+.27*thread.r+.16*tuft.b+.061*tuft.r;
      normal=normalize(normal+vec3(thread.rb*.107+tuft.br*.066,0.));
      totalEmissiveRadiance+=(diffuseColor.rgb*.42+vec3(.057,.074,.08))*velvet;
    }else{
      vec3 twill=texture2D(loom,vec2(a.x-.42*a.y,a.y+.42*a.x)*4.7).rgb-.5;
      diffuseColor.rgb*=1.+.44*twill.g+.21*thread.r+.13*tuft.g;
      normal=normalize(normal+vec3(.14*twill.gb+.065*thread.rr,0.));
      totalEmissiveRadiance+=diffuseColor.rgb*.27*velvet;
    }
  }else if(skin>2.5&&skin<3.5){
    // The sky band slides over each cornea, independent of the pin light.
    vec3 reflected=reflect(-normalize(vViewPosition),normal);
    float arc=smoothstep(.52,.89,reflected.y)*(.84+.16*reflected.x);
    totalEmissiveRadiance+=vec3(.033,.054,.084)*arc+vec3(.027,.017,.011)*velvet;
  }else if(skin>3.5){
    vec2 uv=vPiece.xy+.5*vPiece.z;
    vec3 bloom=texture2D(loom,uv*.63).rgb-.5;
    diffuseColor.rgb*=1.+.064*bloom.b+.062*bloom.r;
    totalEmissiveRadiance+=(vec3(.054,.065,.041)+.22*diffuseColor.rgb)*velvet;
  }
  `)
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vFinish.y;')
 }
 coat.customProgramCacheKey=()=> 'threaded-meadow-v1'
 const colors=new Map()
 function tint(hex){if(hex.isColor)return hex
  if(!colors.has(hex))colors.set(hex,new T.Color(hex))
  return colors.get(hex)
 }
 const mix=(a,b,t)=>tint(a).clone().lerp(tint(b),clamp(t))
 const eggLib=new Map()
 function unit(detail){
  const k=detail
  if(!eggLib.has(k))eggLib.set(k,new T.SphereGeometry(1,k,max(6,Math.round(k*.71))))
  return eggLib.get(k)
 }
 // Batch builder. "paint" and "shape" work in unit local space.
 function batch(parent,name,offset=[0,0,0],cast=true){
  let pos=[],norm=[],color=[],finish=[],idx=[]
  const mtx=new T.Matrix4(),loc=v(),direction=v(),nm=new T.Matrix3(),q=new T.Quaternion()
  function input(g,p,d,paint,rot,shape,polish=.8,glow=.085,skin=0){
   const P=g.attributes.position,N=g.attributes.normal,k=pos.length/3
   const u=v(),w=v(),a=v(),b=v()
   q.setFromEuler(new T.Euler(...(rot||[0,0,0]),'YXZ'))
   mtx.compose(v(...p),q,v(...d));nm.getNormalMatrix(mtx)
   for(let j=0;j<P.count;j++){
    loc.fromBufferAttribute(P,j)
    const {x,y,z}=loc
    const c=typeof paint==='function'?paint(x,y,z):tint(paint)
    direction.fromBufferAttribute(N,j)
    if(shape){
     // Carry normals through the actual deformation. A snout grown out of
     // the face and a bent hair lock should not light like painted spheres.
     if(abs(y)<.85)u.set(z,0,-x);else u.set(-y,x,0)
     u.normalize();w.crossVectors(direction,u)
     a.copy(loc).addScaledVector(u,.0004).normalize()
     b.copy(loc).addScaledVector(w,.0004).normalize()
     shape(loc,x,y,z);shape(a,a.x,a.y,a.z);shape(b,b.x,b.y,b.z)
     direction.crossVectors(a.sub(loc),b.sub(loc)).normalize()
    }
    loc.applyMatrix4(mtx).sub(pivot)
    pos.push(loc.x,loc.y,loc.z)
    direction.applyNormalMatrix(nm)
    norm.push(direction.x,direction.y,direction.z)
    color.push(c.r,c.g,c.b);finish.push(polish,glow,skin)
   }
   const I=g.index?.array
   if(I)for(let j=0;j<I.length;j++)idx.push(I[j]+k)
   else for(let j=0;j<P.count;j++)idx.push(j+k)
  }
  const pivot=v(...offset)
  function egg(p,d,c,opts={}){
   const {rot,shape,rough,radiance,detail=(max(...d)>.27?28:max(...d)>.12?18:max(...d)>.054?14:9)}=opts
   input(unit(detail),p,d,c,rot,shape,rough,radiance,opts.skin)
  }
  function line(points,r,paint,opts={}){
   const g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>v(...a))),opts.steps||max(5,3*(points.length-1)),r,opts.sides||6,!!opts.loop)
   input(g,[0,0,0],[1,1,1],paint,null,null,opts.rough,opts.radiance,opts.skin)
   g.dispose()
  }
  // Full three-dimensional sculpted lamina. The left and right halves
  // rise from a central trough; the stem and vein continue over its surface.
  function blade(a,b,c,width,light,dark,fold=.3,roll=0,vein=true){
   const stem=new T.QuadraticBezierCurve3(v(...a),v(...b),v(...c)),bone=[],ss=18,rs=12
   const P=[],I=[],C=[],up=v(sin(roll),0,cos(roll));let side
   for(let i=0;i<=ss;i++){
    const t=i/ss,at=stem.getPoint(t),axis=stem.getTangent(t)
    side=v().crossVectors(axis,up).normalize()
    const front=v().crossVectors(side,axis).normalize()
    const w=width*pow(max(.00008,sin(PI*t)),.8)*(.7+.52*t)
    const point=u=>at.clone().addScaledVector(side,u*w).addScaledVector(front,(abs(u)*fold+.075*Math.sqrt(1-u*u))*w+.0009).toArray()
    bone.push(point)
    for(let j=0;j<rs;j++){
     const th=TAU*j/rs,s=cos(th),h=sin(th)
     const p=at.clone().addScaledVector(side,s*w).addScaledVector(front,(abs(s)*fold+h*.075)*w)
     P.push(p.x,p.y,p.z)
     const shade=mix(dark,light,.2+.67*t+.14*s-.15*(h<0))
     C.push(shade.r,shade.g,shade.b)
     if(i){
      const k=(i-1)*rs+j,l=(i-1)*rs+(j+1)%rs
      I.push(k,k+rs,l,l,k+rs,l+rs)
     }
    }
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals()
   let n=0;input(g,[0,0,0],[1,1,1],()=>new T.Color().fromArray(C,(n++)*3),null,null,.64,.13)
   g.dispose()
   if(vein){
    const pale=mix(light,0xffef95,.42)
    line(bone.slice(0,15).map(p=>p(0)),width*.027,pale,{steps:14,sides:5})
    if(width>.067)for(let j=3;j<12;j+=3)for(let q of [-1,1]){
     const s=q<0?j:j+1
     line([bone[s](0),bone[s+1](q*.3),bone[s+2](q*.55),bone[s+3](q*.8)],width*.015,pale,{steps:5,sides:4})
    }
   }
  }
  // Parametric closed cross-sections with broken-in irregular profiles.
  // Both columns meet on the back; bottom/top can close down to a point.
  function lathe(rows,sides,make,paint,opts={}){
   const P=[],I=[],C=[]
   for(let j=0;j<=rows;j++)for(let i=0;i<sides;i++){
    const a=TAU*i/sides
    const p=make(j,a,j/rows),c=paint(j,a,j/rows)
    P.push(...p);C.push(c.r,c.g,c.b)
    if(j){
     const k=(j-1)*sides+i,l=(j-1)*sides+(i+1)%sides
     I.push(k,l,k+sides,l,l+sides,k+sides)
    }
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals()
   let n=0;input(g,[0,0,0],[1,1,1],()=>new T.Color().fromArray(C,(n++)*3),null,null,opts.rough,opts.radiance,opts.skin)
   g.dispose()
  }
  function done(){
   const g=new T.BufferGeometry()
   for(const [key,data,size] of [['position',pos,3],['normal',norm,3],['color',color,3],['finish',finish,3]])g.setAttribute(key,new T.Float32BufferAttribute(data,size))
   g.setIndex(idx);g.computeBoundingSphere()
   const mesh=new T.Mesh(g,coat);mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=cast
   mesh.position.copy(pivot)
   parent.add(mesh)
   pos=norm=color=finish=idx=null
   return mesh
  }
  return {egg,line,blade,lathe,done}
 }
 function eye(batch,x,y,z,s,rot=0){
  // A graduated iris lives on the cornea itself; no floating second
  // pupil cutting into the surface. The warm crescent catches the trail.
  const c=cos(rot),u=sin(rot)
  function oval(dx,dy,dz,w,h,r,col,radiance=0.06,power=.43,skin=0){
   batch.egg([x+s*(dx*c+dz*u),y+s*dy,z+s*(dz*c-dx*u)],[s*w,s*h,s*r],col,
    {rot:[0,rot,0],detail:skin?30:11,rough:power,radiance,skin})
  }
  oval(0,0,0,.695,1,.414,(x,y,z)=>{
   const pupil=hypot(x+.081,y-.095),shade=.84+.11*cos(24*atan2(y,x)+.5)
   const iris=mix(0x241321,0xb45f27,(.31-.7*y)*shade)
   iris.lerp(tint(0x29182a),smooth(.84,.992,hypot(x,y)))
   return iris.lerp(tint(0x171322),smooth(.804,.631,pupil))
  },.08,.327,GLASS)
  oval(-.196,.407,.35,.183,.174,.049,0xfffff8,.66,.57)
  oval(.203,-.37,.361,.078,.073,.028,0xffecbd,.48,.66)
 }
 function blink(t,stage){
  // The second blink only follows occasionally, rather than on every breath.
  const x=(t+stage)%7.72
  const k=min(abs(x-.91),abs(x-4.84),abs(x-5.16))
  return 1-.958*(1-smooth(.012,.092,k))
 }
 function bloom(B,center,R,n=7,tilt=0){
  const [x,y,z]=center
  for(let i=0;i<n;i++){
   const a=i*TAU/n+tilt,dx=sin(a),dy=cos(a)
   B.egg([x+dx*R*.58,y+dy*R*.58,z+R*(.06+.035*sin(a*3))],[R*.266,R*.498,R*.11],
     (x,y)=>mix(0xffcd7b,0xfffde2,.7+y*.74),{rot:[.1,0,-a],detail:9})
  }
  B.egg([x,y,z+R*.19],[R*.419,R*.414,R*.27],0xffae1a,{rough:.59})
  for(let j=0;j<5;j++){
   const a=j*TAU/5
   B.egg([x+.199*R*sin(a),y+.199*R*cos(a),z+.41*R],[R*.066,R*.069,R*.066],0xffdf52,{detail:7})
  }
 }
 function makeMole(){
  const x=1.55,z=19.5,y=ground(x,z)
  const base=joint(root,'花种坡 · 芝麻',x,y,z),upper=joint(base,'呼吸',0,.28,0),head=joint(upper,'回头',0,.717,.013)
  base.rotation.y=-.33
  block?.(x,z,.55)
  // The boots have a flat heel, turned-up toes, a welt and a rolled cuff.
  // Keep them planted on the soil even as the gardener turns to wave.
  const feet=[]
  for(const j of [-1,1]){
   const a=.165*j,w=.182*j
   const ankle=joint(base,'脚跟',w,0,0)
   ankle.rotation.y=a
   const boots=batch(ankle,'雨靴 · 沿条 · 铜扣')
   const cut=(u,k)=>Math.sign(u)*pow(abs(u),k)
   const levels=[
    [-.015,.005,.009,.038,0x502c2c],[-.011,.127,.194,.044,0x502c2c],
    [.003,.148,.216,.049,0x643328],[.024,.161,.228,.05,0x71402d],
    [.038,.161,.228,.05,0x532e29],[.043,.164,.23,.05,0xa65423],
    [.05,.166,.232,.05,0xffb542],[.058,.163,.229,.05,0xffcc6b],
    [.064,.16,.226,.05,0xc86421],[.074,.161,.225,.05,0xdc721d],
    [.107,.163,.222,.051,0xf69116],[.146,.156,.209,.052,0xf69b19],
    [.174,.147,.186,.05,0xffab26],[.192,.134,.151,.035,0xf29424],
    [.214,.132,.14,.005,0xde6e13],[.232,.13,.139,.003,0xc46011],
    [.238,.141,.145,.003,0xe1831b],[.248,.148,.15,.003,0xffc749],
    [.266,.146,.149,.003,0xffce69],[.274,.139,.145,.004,0xffb02a],
    [.275,.122,.131,.004,0x884025],[.241,.096,.109,.004,0x613122]
   ]
   boots.lathe(levels.length-1,32,(i,t)=>{
    const [h,rx,rz,z0]=levels[i],s=sin(t),c=cos(t)
    const lift=.026*pow(max(0,c),6)*(1-smooth(.09,.22,h))
    return [rx*cut(s,.88)*(1+.049*c),h+lift,z0+rz*cut(c,.88)]
   },(i,a)=>tint(levels[i][4]).clone().multiplyScalar(.92+.10*cos(a)+.038*sin(3*a)),{rough:.55})
   boots.egg([0,.287,.005],[.112,.137,.12],0x314c69,{skin:PILE})
   boots.egg([.131*j,.202,.003],[.018,.039,.038],0x8c3b22,{detail:12})
   boots.egg([.143*j,.204,.003],[.014,.031,.031],0xffcf68,{detail:12,rough:.39})
   boots.line([[.006,.169,-.145],[.005,.255,-.164],[.004,.302,-.14],[.003,.263,-.119]],.019,0xad461f,{sides:7,steps:10})
   boots.done()
   feet.push(ankle)
  }
  const body=batch(upper,'绒毛与颈巾')
  body.egg([0,.214,-.009],[.347,.346,.277],(x,y,z)=>{
   const fur=mix(0x263e64,0x468db7,.29+.32*y+.12*z)
   const face=smooth(.61,.82,z-.32*y-.15*x*x)
   return fur.lerp(tint(0xf7cc9a),face*.91)
  },{detail:40,skin:PILE,shape:(p,x,y,z)=>{p.x*=1-.18*y;p.z*=1-.15*y}})
  // A twisted double fold around the neck. The two tails gather under
  // a small flower clasp, with a rolled edge and a broken running stitch.
  const flax=0xffda81,pipe=0x88dec1,sea=0x168070
  const rim=[
   [.132,.118,.352,0x0e4b4f],[.314,.274,.317,0x0d5650],
   [.352,.297,.319,0x14726a],[.36,.304,.326,0x74cca8],
   [.364,.309,.331,0xd5edb0],[.365,.31,.336,0x479f7b],
   [.368,.315,.351,0x1e947d],[.363,.312,.365,0x16796d],
   [.35,.303,.38,0x15524d],[.362,.311,.39,0x178670],
   [.369,.321,.403,0x49a982],[.363,.314,.431,0x328965],
   [.348,.293,.454,0x235b50],[.188,.15,.46,0x135452]]
  body.lathe(rim.length-1,56,(i,a,t)=>{
   const [w,d,h]=rim[i],fall=.03*cos(a+.49)+.019*cos(2*a+.74+1.4*t)
   return [sin(a)*w,h-fall,.026+d*cos(a)]
  },(i,a)=>tint(rim[i][3]).clone().multiplyScalar(.79+.14*cos(a+.26)+.097*cos(3*a-1.5)),{skin:LINEN,rough:.88})
  for(const j of [-1,1]){
   function silk(t,x,h=0){
    const w=(.047+.035*sin(PI*t))*(1-.91*smooth(.77,1,t))
    const fold=.013*cos(4.8*x+.6*j+.84*t)*(1-t)+.009*x*x
    return [-.143+j*t*(j<0?.089:.145)+w*x,.336-t*(j<0?.224:.188)+.029*x*j+.008*sin(6*t),
     .3+.049*sin(PI*t)+fold+.043*x*max(0,-j)-.059*t*(j<0?1:.045)+h]
   }
   body.lathe(20,16,(i,a,t)=>silk(t,-sin(a),.018*cos(a)),(i,a,t)=>{
    const c=mix(0x126d63,0x37b287,.28+.55*t+.196*cos(a))
    return c.multiplyScalar((.91+.09*cos(5*sin(a)+.6*j+.84*t))*(.7+.3*smooth(.03,.49,t)))
   },{skin:LINEN,rough:.93})
   const thread=(t,r)=>silk(t,.84*j,r)
   body.line(Array.from({length:13},(_,i)=>thread(.16+i*.066,.011)),.0038,pipe,{steps:15,sides:5})
   for(let i=1;i<=5;i++){
    const t=.2+i*.109
    body.line([silk(t,.62*j,.016),silk(t+.027,.62*j,.016),silk(t+.053,.62*j,.016)],.0028,flax,{steps:3,sides:4})
   }
  }
  body.egg([-.145,.323,.344],[.088,.071,.053],(x,y)=>mix(0x11665d,0x35ac7d,.46+.39*y+.17*x),{rot:[0,-.27,.3],skin:LINEN})
  body.egg([-.145,.321,.389],[.05,.05,.017],0xb77833,{rot:[0,-.14,0],detail:16,rough:.46})
  body.egg([-.148,.322,.397],[.046,.046,.017],0xffcb58,{rot:[0,-.14,0],detail:17,rough:.58})
  for(let i=0;i<5;i++){
   const a=TAU*i/5
   body.egg([-.149+.022*sin(a),.321+.022*cos(a),.412+.003*sin(a)],[.009,.013,.004],0xfff0ad,{rot:[0,-.14,-a],detail:8})
  }
  body.egg([-.149,.322,.414],[.011,.011,.006],sea,{detail:10})
  body.done()
  const face=batch(head,'绒面 · 鼻尖 · 小雏菊')
  const coatTop=0x558eb0,coatRoot=0x223955
  // The cream muzzle, chubby cheeks and brow are one continuous surface.
  // Sampled again for mouth and whiskers so they stay on it in profile.
  const sculpt=(p,x,y,z)=>{
   const beak=exp(-((x/.41)**2+((y+.27)/.286)**2))
   const brow=exp(-(((abs(x)-.44)/.222)**2+((y-.182)/.186)**2))
   const cheek=exp(-(((abs(x)-.64)/.19)**2+((y+.175)/.252)**2))
   p.x*=1-.106*y+.086*(1-y*y)
   p.z+=max(z,0)*(.08*(1-y*y)+.274*beak+.049*cheek+.017*brow)-.06*y
  }
  const onFace=(a,b,d=0)=>{
   const y=(b-.045)/.462,x=a/(.49*(1-.106*y+.086*(1-y*y)))
   const z=Math.sqrt(max(0,1-x*x-y*y)),p=v(x,y,z)
   sculpt(p,x,y,z);return [a,b,.005+.427*p.z+d]
  }
  face.egg([0,.045,.005],[.49,.462,.427],(x,y,z)=>{
   const base=mix(coatRoot,coatTop,.44+y*.61+z*.15)
   const cream=smooth(.838,1.124,z-.67*y-.007+.043*cos(x*8.7))
   const color=base.lerp(mix(0xc5d7ce,0xffefd4,.29+.59*z),cream)
   const blush=exp(-(((abs(x)-.62)/.179)**2+((y+.179)/.153)**2))
   const eyes=exp(-(((abs(x)-.42)/.162)**2+((y-.097)/.221)**2))
   const nose=exp(-((x/.29)**2+((y+.19)/.23)**2))
   color.lerp(tint(0xff9571),.72*blush*max(z,0))
   color.multiplyScalar(1-(.34*eyes+.33*nose)*max(z,0))
   return color
  },{detail:88,skin:PILE,rough:.94,shape:sculpt})
  // Three tapered strands lean together, swept back by the same breeze
  // that lifts the flower in the gardener's left hand.
  for(let j=0;j<3;j++){
   const u=j-1
   face.lathe(12,14,(i,a,t)=>{
    const w=.101*pow(max(.001,sin(PI*t)),.65)*(1.12-.6*t)
    return [-.116+u*.082+.194*t*t+w*sin(a),
     .408+(.227-.034*abs(u))*t-.042*t*t+.017*sin(t*3.48),
     .072-.085*t-.057*u+.91*w*cos(a)]
   },(i,a,t)=>mix(0x264e6e,0x6b9fb4,.25+.61*t-.11*sin(a)+.06*u),{skin:PILE})
  }
  face.blade([-.367,.26,.238],[-.509,.245,.202],[-.558,.338,.133],.054,0xadd55f,0x377659,.21,-.1)
  face.blade([-.374,.278,.255],[-.394,.403,.156],[-.36,.495,.129],.049,0xcde366,0x3d8a46,.24,.1)
  bloom(face,[-.375,.318,.251],.104,8,.28)
  face.egg([0,-.017,.56],[.146,.12,.127],(x,y,z)=>mix(0x9e1c33,0xfc4735,.44+.56*y+.21*z-.17*x),
    {detail:46,rough:.397,radiance:.093,shape:(p,x,y,z)=>{p.x*=1+.22*y-.062*y*y;p.z+=.09*y}})
  face.egg([-.049,.048,.667],[.028,.012,.006],0xffe0c6,{detail:14,rot:[-.5,-.35,.27],rough:.56,radiance:.29})
  face.egg([-.089,.031,.658],[.006,.005,.005],0xffd0b2,{detail:9})
  const smile=[]
  for(let j=-8;j<=8;j++){
   const u=j/8
   smile.push(onFace(.133*u,-.176+.05*u*u+.004*u,.002))
  }
  face.line(smile,.0083,0x482e34,{steps:24,sides:8})
  for(const j of [-1,1]){
   face.egg(smile[j<0?0:16],[.009,.009,.009],0x482e34,{detail:10})
   face.egg(onFace(j*.223,.228,.002),[.054,.014,.014],0x233044,
    {rot:[-.29,j*.437,-j*.157],detail:16,skin:PILE,shape:(p,x,y)=>{p.y*=1-j*.41*x;p.y+=.25*(1-x*x)}})
   // Three short strokes of warm colour sit in the nap, not flat discs.
   for(let k=0;k<3;k++){
    const a=.307+.03*k,b=-.049+.012*sin(k*2.2)-.006*k
    face.egg(onFace(a*j,b,.0005),[.0067,.013,.0035],0xffb38c,{detail:8,rot:[.15,j*.55,-.43*j],skin:PILE})
   }
  }
  face.done()
  const eyelids=batch(head,'眼神',[0,.097,0],false)
  for(const j of [-1,1])eye(eyelids,...onFace(j*.219,.092,.002),.086,j*.434)
  const eyes=eyelids.done()
  // One hand waves; the other holds a freshly picked buttercup.
  const arms=[]
  for(const j of [-1,1]){
   const hinge=joint(upper,'前爪',.262*j,.313,.012)
   const B=batch(hinge,j<0?'采花':'招手')
   B.egg([.091*j,-.056,.024],[.108,.18,.119],(x,y)=>mix(0x294765,0x5b89ad,.6+y*.33),{rot:[-.05,0,j*.91],skin:PILE})
   B.egg([.187*j,-.109,.064],[.124,.114,.097],(x,y,z)=>mix(0xb66d58,0xffc894,.61+.27*y+.19*z),{rot:[0,.13*j,j*.38],detail:20,skin:PILE})
   B.egg([.187*j,-.096,.155],[.054,.045,.016],(x,y)=>mix(0xd36b56,0xe59471,.57+.41*y),{rot:[0,.12*j,j*.4],detail:16})
   for(let k=-1;k<=1;k++){
    const u=.222+.048*k,h=-.177+.024*k+.008*k*k
    B.egg([j*u,h,.098],[.037,.046,.043],0xf2ae7d,{rot:[0,.1*j,j*.38],detail:12,skin:PILE})
    B.egg([j*u,h+.01,.134],[.017,.021,.01],0xd57461,{rot:[0,.13*j,j*.38],detail:10})
    B.egg([j*(u+.014),h-.03,.101],[.017,.025,.017],0xffdeb2,{rot:[-.21,.15*j,j*.39],detail:10})
   }
   B.egg([.11*j,-.125,.123],[.051,.067,.047],0xf4b080,{rot:[0,0,-j*.34]})
   if(j<0){
    B.line([[-.185,-.196,.121],[-.219,-.068,.134],[-.303,.011,.165],[-.357,.115,.19]],.011,0x4c8b3a,{steps:12})
    B.blade([-.266,-.013,.138],[-.357,-.085,.15],[-.421,-.045,.13],.045,0xa4d354,0x438850,.28)
    bloom(B,[-.367,.131,.186],.096,7,.2)
   }
   B.done();arms.push(hinge)
  }
  return {x,y,z,base,upper,head,arms,eyes,feet}
 }
 function makeBud(x,z,k,scale){
  const [top,foot]=[[0x83e9ee,0x087ea9],[0xffd069,0xed631e],[0xffadb6,0xd54c6d]][k]
  const base=joint(root,['晨露','琥珀','紫苏'][k],x,ground(x,z),z)
  base.scale.setScalar(scale)
  const sprout=joint(base,'果壳',0,.275,0),B=batch(sprout,'种仁',[0,0,0],false)
  // Germinating seed: an asymmetrical crown, broad cheek-to-cheek plane
  // and a smooth, darker calyx under the body instead of limbs.
  B.egg([0,0,0],[.331,.277,.298],(x,y,z)=>{
   const c=mix(foot,top,.51+.48*y+.07*z-.095*x)
   c.lerp(tint(0xf8faeb),.44*smooth(.51,1.045,z-y*.19))
   c.lerp(tint(0xff9783),.81*exp(-((abs(x)-.572)**2*61+(y+.118)**2*75))*max(z,0))
   return c.multiplyScalar(1-.22*smooth(-.36,-.65,y))
  },{detail:k?40:56,shape:(p,x,y,z)=>{
   const tuck=smooth(-.29,-.64,y)
   p.x*=(1-.13*y)*(1-.12*tuck);p.z*=(1-.12*y)*(1-.12*tuck)
   p.y+=.087*y*y*y+.036*x*y+.024*tuck
  },rough:.64,radiance:.104,skin:DEW})
  // Fluted seed cup follows the germinating seed's shape; a narrow,
  // scalloped lip overlaps the germ and rounds down to a walnut foot.
  const rings=[
   [-.298,.001,.001,0x6b3728],[-.273,.148,.137,0x884a2d],
   [-.23,.223,.201,0x995b36],[-.19,.27,.244,0xb77243],
   [-.164,.29,.261,0x92532a],[-.16,.298,.269,0xc98d47],
   [-.154,.302,.272,0xdfa653],[-.145,.302,.272,0xfac16d],
   [-.14,.28,.251,0x92532a]
  ]
  B.lathe(rings.length-1,48,(i,a,t)=>{
   const [h,x,z]=rings[i],scallop=cos(8*a+.31)
   return [x*sin(a)*(1+.015*scallop),h+.009*scallop*t+.004*sin(a),z*cos(a)*(1+.015*scallop)]
  },(i,a)=>tint(rings[i][3]).clone().multiplyScalar(.887+.093*cos(8*a+.31)+.041*sin(24*a+.26)),{rough:.69})
  B.line([[-.041,.01,.298],[-.021,-.014,.302],[.002,-.018,.303],[.023,-.012,.302],[.041,.01,.298]],.0069,0x493035,{steps:10})
  for(const j of [-1,1])B.egg([j*.041,.011,.298],[.007,.007,.007],0x493035,{detail:7})
  for(let i=0;i<5;i++){
   const a=TAU*i/5
   B.egg([.039*sin(a),.294,.039*cos(a)],[.028,.012,.047],(x,y)=>mix(0x418e55,0x8aba38,.44+.53*y),{rot:[.11,a,0],detail:11})
  }
  B.done()
  const iris=batch(sprout,'眨眼',[0,.052,0],false)
  for(let j of [-1,1])eye(iris,j*.108,.054,.267,.044,j*.28)
  const eyes=iris.done()
  const leaves=batch(sprout,'三片卷叶',[0,.226,0],false)
  leaves.line([[0,.222,0],[-.011,.291,.01],[.021,.36,0],[.011,.409,.005]],.017,0x528329)
  leaves.blade([.01,.357,0],[-.144,.651,.003],[-.319,.498,-.049],.088,0xc3e348,0x3c9837,.29,-.65)
  leaves.blade([.006,.362,0],[.148,.546,-.052],[.318,.404,.072],.085,0xcdeb5f,0x278346,.26,.70)
  leaves.blade([.015,.337,-.004],[.093,.523,-.118],[.063,.675,-.033],.079,0xc4eb44,0x318839,.34,.18)

  // A tiny drop hangs on the folded edge rather than above the crown.
  leaves.egg([-.225,.552,.017],[.023,.02,.021],(x,y)=>mix(0x4a9e72,0xeaffc3,.57+.47*y),{detail:12,rough:.25,radiance:.14})
  leaves.egg([-.232,.561,.032],[.006,.004,.004],0xfffdd8,{detail:8,radiance:.44})
  const crown=leaves.done()
  return {x,z,base,sprout,eyes,crown,k,scale}
 }
 const mole=makeMole(),pet=makeBud(.35,19.82,0,.97),orchard=[makeBud(-20.54,-8.12,1,.83),makeBud(-19.37,-8.04,2,.74)]
 const followers=[pet,...orchard]
 // Contact gradients are sampled on the actual uneven trail. They retain
 // weight on devices where moving shadows are disabled.
 function contact(x,z,r,darkness){
  const R=24,G=7,P=[],C=[],I=[],pivot=ground(x,z)
  for(let i=0;i<=G;i++){
   const t=i/G,a=pow(1-t,1.17)
   for(let j=0;j<R;j++){
    const th=j*TAU/R,u=cos(th)*r*t,w=sin(th)*r*t*.76
    P.push(u,ground(x+u,z+w)-pivot+.022,w)
    C.push(.095,.052,.071,a*darkness)
    if(i){
     let p=(i-1)*R+j,n=(i-1)*R+(j+1)%R
     I.push(p,n,n+R,p,n+R,p+R)
    }
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('color',new T.Float32BufferAttribute(C,4))
  geo.setIndex(I)
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.9})
  const mesh=new T.Mesh(geo,mat);mesh.position.set(x,pivot,z);mesh.name='贴地影子';root.add(mesh);return mesh
 }
 const shade=contact(mole.x,mole.z,.624,.72)
 for(const b of followers)b.shadow=contact(b.x,b.z,.47*b.scale,.65)
 let follows=false,eventTime=-99,last=0,wasClose=false,treeTime=-99,treeNear=false
 function call(){
  follows=!follows;eventTime=last
  toast?.(follows?'小芽跟上来了。带它去老树下，那里还有两个朋友。':'小芽在花种坡等你。',3600)
 }
 near?.(mole.x,mole.z,mole.y+1,()=>follows?'让小芽留在这里':'带小芽去散步',call)
 return function update({t=0,dt=.016,player=env.player,camera=env.camera,night=0}={}){
  last=t
  const delta=clamp(dt,0,.1),dx=player.x-mole.x,dz=player.z-mole.z,dist=hypot(dx,dz)
  const nearHome=dist<4.0
  if(nearHome&&!wasClose)eventTime=t-.07
  wasClose=nearHome
  const treeDist=hypot(player.x+20,player.z+8.08)
  if(treeDist<5.1&&!treeNear){treeTime=t;if(follows)toast?.('两颗小芽从树根旁探出了头。',2450)}
  treeNear=treeDist<5.1
  shade.visible=mole.base.visible=dist<36
  const recent=clamp(1-(t-eventTime)/1.85)
  const greeting=sin(PI*recent)**.5
  if(mole.base.visible){
   const u=clamp(1-(dist-2.45)/5.4)
   const gaze=atan2(dx,dz)
   const heading=turn(-.321,gaze,u)
   mole.base.rotation.y=turn(mole.base.rotation.y,heading,1-exp(-delta*3.98))
   // Read both foot centres and the fore/aft slope. They do not hover
   // above the path, even when the visitor circles around the character.
   const a=mole.base.rotation.y,c=cos(a),s=sin(a)
   for(const ankle of mole.feet){
    const x=mole.x+ankle.position.x*c,z=mole.z-ankle.position.x*s
    ankle.position.y=ground(x,z)-mole.y+.002
    const r=a+ankle.rotation.y,dx=sin(r)*.135,dz=cos(r)*.135
    ankle.rotation.order='YXZ'
    ankle.rotation.x=atan2(ground(x-dx,z-dz)-ground(x+dx,z+dz),.27)
    ankle.rotation.z=atan2(ground(x+dz,z-dx)-ground(x-dz,z+dx),.27)
   }
   const lift=sin(t*2.28)*.006
   mole.upper.position.y=.279+lift+.021*greeting
   mole.upper.rotation.z=.018*sin(t*1.2)-.025*greeting
   mole.head.rotation.x=-.046-.12*u+.029*cos(t*1.78)+.083*greeting*sin(5.29*t)
   mole.head.rotation.y=clamp(atan2(sin(gaze-mole.base.rotation.y),cos(gaze-mole.base.rotation.y)),-.4,.4)*u*.72
   mole.head.rotation.z=.036*sin(t*1.33)+.045*u
   mole.eyes.scale.y=blink(t,.23)
   mole.arms[0].rotation.z=.097+.058*sin(t*1.91)
   mole.arms[1].position.x=.262+.085*greeting
   mole.arms[1].position.z=.012+.126*greeting
   mole.arms[1].rotation.z=.18+.063*cos(t*1.51)+(1.04+.245*sin((t-eventTime)*14))*greeting
   mole.arms[1].rotation.y=-.14-.31*greeting
  }
  // On narrow screens a low triangular formation at the wishing tree
  // keeps the two smaller buds visible behind their visitor.
  const narrow=smooth(.90,.51,camera?.aspect||1),atTree=narrow*smooth(6.8,4.25,treeDist)
  for(const b of followers){
   const k=b.k,free=!k&&follows,age=t+(k+1)*.934
   let tx=b.x,tz=b.z
   if(free){
    // Keep a low, peripheral silhouette. Following is an invitation, not
    // forced screen-space decoration. The sprout never steers the camera.
    const yaw=player.yaw||0
    // Approach from the unoccupied side so the first hop never masks
    // the gardener’s face. A wide curve leads back to the trail.
    const homeSide=-dx*cos(yaw)-dz*sin(yaw)
    const lane=1-2*smooth(-1.36,.0,homeSide)*smooth(7.3,5.6,dist)
    const along=2.12+.087*sin(t*1.7)+.45*(1-lane*lane)+.28*narrow-.39*atTree
    const side=lane*(1.12+.077*cos(t*1.21))*clamp((camera?.aspect||1)*.825,.26,1)*(1-atTree)
    tx=player.x+side*cos(yaw)+along*sin(yaw)
    tz=player.z+side*sin(yaw)-along*cos(yaw)
    if(wet?.(tx,tz)){
     tx=player.x-side*cos(yaw)+along*sin(yaw);tz=player.z-side*sin(yaw)-along*cos(yaw)
     if(wet?.(tx,tz)){tx=player.x;tz=player.z}
    }
   }
   const parent=b.base.position,V=hypot(tx-parent.x,tz-parent.z)
   const ease=V>14?1:1-exp(-delta*(free?3.65:4.5))
   parent.x+=(tx-parent.x)*ease
   parent.z+=(tz-parent.z)*ease
   const range=hypot(player.x-parent.x,player.z-parent.z)
   b.base.visible=b.shadow.visible=range<26
   if(!b.base.visible)continue
   const Y=ground(parent.x,parent.z)
   const jump=k?max(0,1-max(0,t-treeTime-(k-1)*.33)/1.89):clamp(1-(t-eventTime)/1.4)
   const jounce=pow(abs(sin((1-jump)*TAU)),1.8)*jump
   const step=free?smooth(.11,.88,V):0
   const bounce=.014+.027*(sin(age*2.85)+1)+jounce*.37+.076*step*(1+sin(t*6.5))
   const aim=Y+(free ? (.396+.074*step+.078*sin(t*2.32))*(1-.85*atTree):0)+bounce
   if(free){
    const held=typeof player.y==='number'?min(Y+.87,player.y+.34-.34*atTree):Y
    parent.y=V>14?max(aim,held):max(Y+.055,parent.y+(max(aim,held)-parent.y)*(1-exp(-delta*10)))
   }else parent.y=V>.1&&V<=14?max(Y+.024,parent.y+(aim-parent.y)*(1-exp(-delta*9))):aim
   const target=atan2(player.x-parent.x,player.z-parent.z)
   const face=k?turn(k===1 ? .48:-.43,target,smooth(8,2,range)):target
   b.base.rotation.y=turn(b.base.rotation.y,face,1-exp(-delta*6))
   b.sprout.rotation.z=.065*sin(age*2.44)+.077*step*sin(t*4.4)+.097*jounce
   b.sprout.rotation.x=-.105-.099*smooth(6,1.2,range)+.041*cos(age*1.74)
   b.sprout.scale.y=1+.028*sin(age*2.85)+jounce*.11
   b.sprout.scale.x=1-.017*sin(age*2.85)-jounce*.04
   b.eyes.scale.y=blink(t,1.4+k*.87)
   b.crown.rotation.z=.145*sin(t*2.9+.7*k)+.12*step*sin(t*5.42)
   b.crown.rotation.x=.073*cos(t*1.71+.71*k)
   b.shadow.position.set(parent.x,Y,parent.z)
   b.shadow.material.opacity=1-.79*clamp((parent.y-Y)*1.61)
   b.shadow.visible=!free&&!wet?.(parent.x,parent.z)
  }
 }
}
