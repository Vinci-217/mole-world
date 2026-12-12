import {deposits} from './patina.js'
// Rain, cedar and paper. Every piece of joinery belongs to the bridge;
// the arched deck and the collision surface share the same analytic profile.
const { sin,cos,PI,abs,max,min,hypot,pow }=Math
const TAU=2*PI
const clamp=x=>max(0,min(x,1))

function paint(T,w,h,draw,repeat=false){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 if(repeat){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4}
 return tex
}

// Fibres seep around the knots. A plank samples a continuous strip of this
// sheet, cut at a different origin for each length of wood.
function cedar(T,rand){
 return paint(T,1024,512,(g,w,h)=>{
  g.fillStyle='#eceae5';g.fillRect(0,0,w,h)
  const knots=Array.from({length:13},()=>[w*(.1+.8*rand()),h*(.07+.86*rand()),3+rand()*6])
  function grain(x,y){
   let v=1.8*sin(x*TAU/w+y*.102)+.66*sin(x*TAU*3/w+y*.13)
   for(const [kx,ky,s] of knots){
    const dx=(x-kx)/(s*6.8),dy=(y-ky)/(s*1.25)
    if(abs(dx)<2.9&&abs(dy)<3)v+=s*dy*3*Math.exp(-dx*dx-dy*dy*.8)
   }
   return y+v
  }
  for(let i=0;i<910;i++){
   const x=rand()*w,y=rand()*h,len=28+rand()**2*w*.87
   g.lineWidth=.22+rand()**3*1.9
   g.globalAlpha=.05+.31*rand()**3
   g.strokeStyle=rand()<.5?'#fffdf5':'#663831'
   for(const dx of (x+len>w?[0,-w]:[0])){
    g.beginPath()
    for(let j=0;j<=30;j++){const u=x+j*len/30;g.lineTo(u+dx,grain(u+dx,y))}
    g.stroke()
   }
  }
  for(const [x,y,r] of knots){
   for(let k=0;k<6;k++){
    g.beginPath()
    g.ellipse(x,y,r*(.66+k*.79),r*(.26+.14*k),.025*sin(x),0,TAU)
    g.strokeStyle=k%2?'#8b5c4e':'#6a3e2e';g.lineWidth=k===0?2:1;g.globalAlpha=.29-.025*k
    if(!k){g.fillStyle='#5d291c';g.fill()}else g.stroke()
   }
  }
  for(let i=0;i<5500;i++){
   g.globalAlpha=rand()*.25;g.fillStyle=rand()<.47?'#552825':'#fffeec'
   g.fillRect(rand()*w,rand()*h,.7+rand()**3*18,.2+rand())
  }
  g.globalAlpha=1
 },true)
}

function paper(T,r){
 return paint(T,192,256,(g,w,h)=>{
  const grad=g.createRadialGradient(100,116,22,95,126,166)
  grad.addColorStop(0,'#fffce3');grad.addColorStop(.48,'#ffe7a2')
  grad.addColorStop(.84,'#ffb657');grad.addColorStop(1,'#c75926')
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  for(let i=0;i<2900;i++){
   g.globalAlpha=.04+r()*.09;g.fillStyle=r()<.5?'#9b3517':'#fffade'
   g.fillRect(r()*w,r()*h,r()*2+1,r()*4+.5)
  }
  for(let i=10;i<h;i+=9){g.fillStyle='rgba(136,51,30,.5)';g.fillRect(0,i,w,1)}
  // One rust-coloured maple stamp on the washi; the light still comes through.
  g.globalAlpha=.53;g.translate(w*.5,h*.525);g.rotate(-.19)
  g.fillStyle='#c44713';g.beginPath()
  for(const [x,z] of mapleOutline())g.lineTo(x*54,-z*54)
  g.closePath();g.fill()
  g.strokeStyle='#bc420e';g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-1,19,-10,35);g.stroke()
 })
}

// In raking light a wet board is darkest straight on and briefly reflects
// the sky at grazing angles. The clear varnish gathers unevenly in the grain;
// an amber echo on a cap comes from its actual nearest lantern, not a LUT.
function rain(T,rand,uDeposit){
 const size=128,bytes=Uint8Array.from({length:size*size*4},()=>rand()*256)
 const tex=new T.DataTexture(bytes,size,size)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.magFilter=T.LinearFilter;tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true
 const wood=`
  vec2 p=vCrossing.xz+vCrossing.y*vec2(.04,.37);
  vec4 bronze=texture2D(coatNoise,p*vec2(.017,.095));
  vec4 dents=texture2D(coatNoise,p*vec2(.085,.163));
  vec4 varnish=texture2D(coatNoise,p*vec2(.011,.018));
  float oil=smoothstep(.38,.68,.37*varnish.y+.46*bronze.a+.17*dents.b);
  // UV is continuous along the arched rail, regardless of its direction.
  // A wide split-ferrule brush wears back to the underpainting along wet edges.
  vec2 cut=vMapUv*vec2(.63,1.12)+vec2(.02,.009)*(varnish.rg-.5);
  vec4 drag=texture2D(uDeposit,cut);
  vec4 nick=texture2D(uDeposit,cut*vec2(2.17,1.86)+.47);
  float scrape=dot(vec2(drag.g,nick.g)-.5,vec2(1.17,.64));
  float grain=.70*(drag.b-.49)+.33*(nick.b-.49);
  float sizeOfBrush=1.-smoothstep(7.,23.,length(cameraPosition-vCrossing));
  float groove=1.-.59*smoothstep(.134,.32,-scrape);
  float fillet=smoothstep(.108,.32,scrape)*smoothstep(.24,.61,drag.a);
  float wet=(.24+.76*oil)*(.82+.33*drag.b);
  vec2 smear=(bronze.xy-.5)*vec2(.023,.093)+(dents.rg-.5)*vec2(.021,.084);
  vec3 coat=normalize(vJoinNormal+vec3(smear.x,0.,smear.y));
  vec3 eye=normalize(cameraPosition-vCrossing);
  vec3 sky=reflect(-eye,coat);
  float edge=pow(1.-clamp(dot(eye,coat),0.,1.),2.);
  float rim=smoothstep(.12,.9,vJoinNormal.y);
  float streak=clamp(dot(sky,normalize(vec3(.055,.145,-1.))),0.,1.);
  float sunstep=clamp(reflectedLight.directDiffuse.r*2.2/max(.032,diffuseColor.r),.0,1.);
  float scatter=pow(streak,26.)*.168+pow(streak,105.)*.63;
  float edgeShade=1.-.44*smoothstep(1.31,1.622,abs(vCrossing.x))*(1.-smoothstep(1.45,1.57,vCrossing.y));
  outgoingLight*=mix(.88,1.07,bronze.y)*edgeShade;
  outgoingLight+=vec3(.117,.168,.313)*wet*edge*rim*(.72+.3*varnish.y);
  outgoingLight+=vec3(1.,.565,.19)*scatter*wet*rim*(.07+.93*sunstep);
  float glancing=.29+.28*rim+.47*edge+.34*sunstep;
  vec3 oldSap=mix(vec3(.046,.021,.071),vec3(.29,.096,.018),smoothstep(.2,.87,drag.b+.37*sunstep));
  vec3 along=outgoingLight*groove*max(.16,1.+1.21*grain+.29*scrape);
  along+=oldSap*glancing*(.094+.81*fillet+.51*smoothstep(.11,.47,grain));
  outgoingLight=mix(outgoingLight,along,sizeOfBrush);
 `
 const metal=`
  vec3 eye=normalize(cameraPosition-vCrossing);
  float bevel=pow(1.-clamp(dot(eye,vJoinNormal),0.,1.),3.);
  float sky=smoothstep(.03,.88,vJoinNormal.y);
  float gold=smoothstep(.13,.39,diffuseColor.r);
  float patina=texture2D(coatNoise,vCrossing.xz*.241+vCrossing.y*.211).r;
  outgoingLight*=.85+.26*patina;
  outgoingLight+=(.21+.79*bevel)*mix(vec3(.048,.076,.163),vec3(.511,.219,.049),gold)*(.27+sky*.92);
 `
 const stone=`
  vec2 p=vCrossing.xz+vCrossing.y*vec2(.354,.804);
  vec4 mark=texture2D(coatNoise,p*.052);
  vec4 lichen=texture2D(coatNoise,p*.168);
  float wear=smoothstep(.47,.73,.6*mark.b+.4*lichen.x);
  float toe=smoothstep(.02,.58,vCrossing.y+.18*(mark.g-.5));
  outgoingLight*=mix(.54,1.0,toe)*(.65+.4*mark.g+.19*lichen.a);
  outgoingLight=mix(outgoingLight,outgoingLight*vec3(.825,1.063,.51),.67*wear);
  vec4 chips=texture2D(uDeposit,p*vec2(.24,.42));
  float bevel=dot(chips.rg-.5,vec2(-.42,1.07));
  float grain=1.-smoothstep(4.,17.,length(cameraPosition-vCrossing));
  outgoingLight*=1.+grain*((chips.b-.49)*1.25+.52*bevel);
  outgoingLight+=grain*mix(vec3(.05,.032,.122),vec3(.235,.137,.051),wear)*(.37*smoothstep(.53,.83,chips.b)+.73*smoothstep(.1,.34,bevel));
 `
 const lamp=`
  vec3 distanceToLamp=vec3(abs(vCrossing.x)-1.723,vCrossing.y-2.331,abs(vCrossing.z)-4.176);
  float amber=exp(-3.45*dot(distanceToLamp,distanceToLamp));
  outgoingLight+=vec3(.144,.034,.004)*amber*(.38+diffuseColor.r);
 `
 return (material,kind)=>{
  material.customProgramCacheKey=()=>('mapleRain:'+kind)
  material.onBeforeCompile=s=>{
   s.uniforms.coatNoise={value:tex};s.uniforms.uDeposit=uDeposit
   const vary='varying vec3 vCrossing; varying vec3 vJoinNormal;\n'
   s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCrossing=position;vJoinNormal=normal;')
   const variation=kind==='masonry'?stone:kind==='cedar'?wood+lamp:metal+lamp
   s.fragmentShader=vary+'uniform sampler2D coatNoise,uDeposit;\n'+s.fragmentShader
     .replace('#include <opaque_fragment>','{'+variation+'}\n#include <opaque_fragment>')
  }
  return material
 }
}

// Few draws even looking lengthwise across the entire bridge. Bevelled
// extrusions, roof skins and turned brass pieces are batched by finish.
function workshop(T,root,rand,uDeposit){
 const V=(x,y,z)=>new T.Vector3(x,y,z)
 const C=c=>new T.Color(c)
 function batch(name,material){
  const positions=[],uvs=[],colors=[],indices=[]
  function face(pts,col,uv,gain=1){
   const index=positions.length/3
   for(let k=0;k<pts.length;k++){
    const p=pts[k],c=Array.isArray(col)?col[k]:col
    positions.push(p.x,p.y,p.z)
    colors.push(c.r*gain,c.g*gain,c.b*gain)
    uvs.push(uv?.[2*k]??0,uv?.[2*k+1]??0)
   }
   for(let i=2;i<pts.length;i++)indices.push(index,index+i-1,index+i)
  }
  function finish(casts=true){
   const geometry=new T.BufferGeometry()
   geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
   geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere()
   const mesh=new T.Mesh(geometry,material)
   mesh.name=name;mesh.castShadow=casts;mesh.receiveShadow=true
   root.add(mesh)
   return mesh
  }
  return {face,finish}
 }
 const wet=rain(T,rand,uDeposit)
 const wood=batch('Oiled cedar • timbers and mortises',wet(new T.MeshPhongMaterial({
  vertexColors:true,map:cedar(T,rand),specular:0x211a18,shininess:39
 }),'cedar'))
 const stone=batch('Shale and moss • abutments',wet(new T.MeshLambertMaterial({vertexColors:true}),'masonry'))
 const metal=batch('Hammered brass and indigo iron',wet(new T.MeshPhongMaterial({
  vertexColors:true,specular:0x948965,shininess:19
 }),'brass'))
 const paperLight=batch('Maple seals • lit washi',new T.MeshBasicMaterial({
  vertexColors:true,map:paper(T,rand),toneMapped:false,side:T.DoubleSide
 }))
 const linen=batch('Overlook • cloth and pages',new T.MeshLambertMaterial({
  vertexColors:true,side:T.DoubleSide
 }))

 // Cross sections in the plane perpendicular to each strip. A continuous
 // tangent, not a chain of cylinders, keeps the top rail smooth at sunset.
 function beam(batch,points,width,height,col,round=.01){
  const w=width*.5,h=height*.5,b=min(round,h*.82,w*.82)
  const profile=b>0?[[h-b,w],[-h+b,w],[-h,w-b],[-h,-w+b],[-h+b,-w],[h-b,-w],[h,-w+b],[h,w-b]]:
                    [[h,w],[-h,w],[-h,-w],[h,-w]]
  const paint=C(col),origin=rand(),row=rand()
  let last=null,u=origin
  const path=points.map(p=>V(...p))
  for(let k=0;k<path.length;k++){
   const p=path[k],dir=path[min(k+1,path.length-1)].clone().sub(path[max(k-1,0)]).normalize()
   const normal=(abs(dir.y)<.92?V(0,1,0):V(1,0,0))
   const side=dir.clone().cross(normal).normalize()
   normal.crossVectors(side,dir).normalize()
   const ring=profile.map(([y,z])=>p.clone().addScaledVector(normal,y).addScaledVector(side,z))
   if(last){
    const du=p.distanceTo(path[k-1])*.235
    let v=row
    for(let j=0;j<ring.length;j++){
     const t=(j+1)%ring.length,dv=ring[j].distanceTo(ring[t])*.63
     const tint=b>0&&j%2===1?1.085:1
     batch.face([last[j],last[t],ring[t],ring[j]],paint,[u,v,u,v+dv,u+du,v+dv,u+du,v],tint)
     v+=dv
    }
    u+=du
   }else batch.face([...ring].reverse(),paint,undefined,.82)
   if(k===path.length-1)batch.face(ring,paint,undefined,.82)
   last=ring
  }
 }
 function plank(...args){beam(wood,...args)}
 function iron(...args){beam(metal,...args)}
 function level(batch,x,y,z,w,h,d,c,b=.009){
  beam(batch,[[x-w/2,y,z],[x+w/2,y,z]],d,h,c,b)
 }
 // Revolved rings are useful for pegs, copper pin caps and flared shoes.
 function turn(batch,x,y,z,profile,col,n=10){
  const c=C(col)
  const rows=profile.map(([h,r])=>Array.from({length:n},(_,i)=>V(x+r*cos(i*TAU/n),y+h,z+r*sin(i*TAU/n))))
  for(let j=1;j<rows.length;j++){
   const a=rows[j-1],b=rows[j]
   for(let i=0;i<n;i++){const t=(i+1)%n;batch.face([a[i],b[i],b[t],a[t]],c)}
  }
  batch.face(rows[0],c);batch.face(rows.at(-1).reverse(),c)
 }
 return {V,C,wood,stone,metal,paperLight,linen,beam,plank,iron,level,turn}
}

function bridge(env,root,shop,rand){
 const {T,deck,block}=env
 const {V,C,wood,stone,metal,paperLight,beam,plank,iron,level,turn}=shop
 const span=4.45,fence=1.723,post=4.176
 const timber=0x623729,ironBlack=0x282735,brass=0xe6aa4d
 const timberArc=(x,z0,len,dy,camber=0,n=21)=>Array.from({length:n},(_,i)=>{
  const z=z0+len*i/(n-1)
  return [x,deck(z)+dy+camber*(1-(z/span)**2),z]
 })
 // Flared rock abutments hold up the arch. Leave a clean opening above
 // water for a line of glints to pass under the deck.
 for(const s of [-1,1]){
  for(let course=0;course<4;course++){
   const w=course===3?4.06:3.92,base=course===3?0xaaa4a0:[0x524957,0x685b63,0x8c7b7b][course]
   const n=course===3?3:course%2?6:5
   const z=s*(3.434+.084*course)
   let previous=-w/2
   for(let k=0;k<n;k++){
    const end=k===n-1?w/2:-w/2+w*(k+1)/n+(rand()-.5)*.136
    const c=C(base).multiplyScalar(.82+.3*rand())
    level(stone,(end+previous)*.5,-.135+course*.253,z,end-previous-.012,.252,1.73+rand()*.06,c,.03)
    previous=end
   }
   // Stagger the bank-side returns rather than repeating one smooth block.
   for(const facing of [-1,1]){
    const count=course%2?3:2
    for(let i=0;i<count;i++){
     const d=1.718/count,x=facing*(w*.5+.009+rand()*.029)
     const c=C(base).multiplyScalar(.74+rand()*.53)
     level(stone,x,-.138+course*.253,z-.861+(i+.5)*d,.14,.249,d-.011,c,.033)
    }
   }
  }
  // Thresholds sit flush with the walking surface.
  level(stone,0,.823,s*4.53,3.84,.16,.234,0xb19983,.021)
  level(metal,0,.916,s*4.411,3.707,.032,.062,ironBlack,.006)
 }
 // Five bent stringers and a laminated outer arch, with through tenons.
 for(const x of [-1.62,-.84,0,.84,1.62]){
  const profile=[]
  for(let k=0;k<=28;k++){
   const u=k/14-1,z=3.59*u
   profile.push([x,deck(z)-.325-.24*pow(u,4),z])
  }
  plank(profile,.233,.32,0x563332,.026)
  if(abs(x)>1.5){
   const rib=profile.map(([x,y,z])=>[x+Math.sign(x)*.032,y-.173,z])
   plank(rib,.274,.074,0x945139,.012)
  }
 }
 for(let k=-3;k<=3;k++){
  const z=k*1.025
  level(wood,0,deck(z)-.189,z,3.91,.142,.16,timber,.012)
  for(const s of [-1,1]){
   level(metal,s*1.912,deck(z)-.189,z,.074,.152,.173,ironBlack,.013)
   level(metal,s*1.956,deck(z)-.189,z,.019,.05,.061,brass,.007)
  }
 }
 // Forty individually cut planks. Their edges meet on the shared curve
 // and the grain follows the board rather than the world UV axes.
 const boardColors=[0xc28c69,0xbc8058,0xc89269,0xc1845c,0xd49b74,0xb78166]
 const n=40,gap=.008,step=2*span/n
 for(let i=0;i<n;i++){
  const z=-span+step*(i+.5),rise=deck(z+step*.5)-deck(z-step*.5)
  const angle=-Math.atan2(rise,step),color=boardColors[Math.floor(rand()*boardColors.length)]
  // Establish the top face sharing its end points with the walkable arc.
  const h=.124,dx=1.86+.012*rand()
  const c=C(color)
  const y=deck(z),s=sin(angle),k=cos(angle),half=.5*(hypot(step,rise)-gap),ch=.008
  const ring=[[-half+ch,0],[half-ch,0],[half,-ch],[half,-h],[-half,-h],[-half,-ch]]
  const sides=[-dx,dx].map(x=>ring.map(([q,t])=>V(x,y+t*k-q*s,z+q*k+t*s)))
  const v=rand(),u=rand()
  for(let j=0;j<ring.length;j++){
   const t=(j+1)%ring.length,u1=u+dx*.472
   const dv=hypot(ring[j][0]-ring[t][0],ring[j][1]-ring[t][1])*.61
   // x cross z points down, hence increasing z before increasing x.
   wood.face([sides[0][j],sides[0][t],sides[1][t],sides[1][j]],c,[u,v,u,v+dv,u1,v+dv,u1,v],j===0?1:j===1||j===5?1.07:.74)
  }
  wood.face(sides[0].slice().reverse(),c,undefined,.86)
  wood.face(sides[1],c,undefined,.86)
  for(const dir of [-1,1]){
   turn(metal,dir*1.426,y+.002,z,[[-.015,.022],[.003,.019],[.005,.014]],0x544345,7)
  }
 }
 const halo=paint(T,96,96,(g,w,h)=>{
  const a=g.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,w*.5)
  a.addColorStop(0,'rgba(255,211,105,.94)');a.addColorStop(.25,'rgba(255,176,68,.55)')
  a.addColorStop(.55,'rgba(255,132,46,.13)');a.addColorStop(1,'rgba(255,111,16,0)')
  g.fillStyle=a;g.fillRect(0,0,w,h)
 })
 const haze=new T.SpriteMaterial({map:halo,transparent:true,opacity:.61,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
 function lamp(x,y,z){
  const hood=0x253040,trim=0xd9923b,side=.168
  level(metal,x,y,z,.365,.069,.365,ironBlack,.012)
  level(metal,x,y+.04,z,.408,.027,.408,trim,.006)
  level(metal,x,y+.076,z,.363,.047,.363,hood,.006)
  // Four warm translucent-looking faces. Frames keep a compact silhouette
  // even at the entrance, where they are only a few pixels across.
  const white=C(0xffffff)
  for(let i=0;i<4;i++){
   const a=i*PI/2,px=cos(a),pz=sin(a)
   const q=(u,h)=>V(x+px*side-pz*u,y+h,z+pz*side+px*u)
   paperLight.face([q(-side,.093),q(side,.093),q(side,.501),q(-side,.501)],white,[1,0,0,0,0,1,1,1])
   const fx=x+side*(px-pz),fz=z+side*(px+pz)
   iron([[fx,y+.091,fz],[fx,y+.506,fz]],.029,.029,hood,.004)
  }
  for(const y0 of [.136,.451]){
   for(const d of [-1,1]){
    level(metal,x,y+y0,z+side*d,.342,.012,.011,ironBlack,.002)
    level(metal,x+side*d,y+y0,z,.011,.012,.342,ironBlack,.002)
   }
  }
  level(metal,x,y+.508,z,.396,.048,.396,hood,.011)
  // Upturned, folded eaves with a narrow warm flashing beneath.
  const roof=(depth,rise,drop)=>{
   const a=[]
   for(let k=0;k<4;k++){
    const u=k*PI*.5
    for(const f of [-1,0])a.push(V(x+depth*(cos(u)-f*sin(u)),y+rise+(f?drop:0),z+depth*(sin(u)+f*cos(u))))
   }
   return a
  }
  const layers=[roof(.222,.518,.028),roof(.267,.527,.038),roof(.268,.552,.038),roof(.175,.583,.019),roof(.068,.676,0)]
  const roofTints=[0x402c2c,0xc98a42,0x283346,0x344356]
  for(let k=1;k<layers.length;k++)for(let j=0;j<8;j++){
   const next=(j+1)%8,lo=layers[k-1],hi=layers[k]
   metal.face([lo[j],hi[j],hi[next],lo[next]],C(roofTints[k-1]))
  }
  level(metal,x,y+.68,z,.139,.025,.139,brass,.005)
  turn(metal,x,y+.69,z,[[0,.061],[.04,.043],[.055,.036],[.081,.049],[.105,.037],[.136,.008]],brass)
  const mist=new T.Sprite(haze)
  mist.name='Aureole • lantern';mist.position.set(x,y+.289,z)
  mist.scale.set(1.98,1.98,1);mist.renderOrder=6;mist.userData.noReflection=true;root.add(mist)
 }

 for(const d of [-1,1]){
  const x=d*fence
  plank(timberArc(x,-4.38,8.76,.066),.211,.125,0x652f2a,.014)
  plank(timberArc(x,-4.22,8.44,.294,.026),.105,.105,0xbb4929)
  plank(timberArc(x,-4.24,8.48,.666,.052),.12,.114,0xc74621,.012)
  plank(timberArc(x,-4.34,8.68,.875,.08),.176,.153,0xa53421,.016)
  plank(timberArc(x,-4.402,8.804,.965,.08),.205,.06,0x342b32,.015)
  iron(timberArc(x,-4.354,8.708,.925,.08),.183,.014,0xd98843,.002)
  for(let j=-3;j<=3;j++){
   const z=post*j/3,h=deck(z),end=abs(j)===3
   const w=end?.251:j===0?.206:.164,top=end?1.065:1.066+.083*(1-(z/span)**2)
   plank([[x,h-.14,z],[x,h+top,z]],w,w,end?0xa63826:0xb7401d,.014)
   level(metal,x,h+.12,z,w+.042,.194,w+.038,ironBlack,.018)
   level(metal,x,h+.23,z,w+.04,.025,w+.04,brass,.005)
   level(metal,x,h+top-.051,z,w+.028,.071,w+.028,ironBlack,.008)
   level(metal,x,h+top-.002,z,w+.052,.031,w+.052,brass,.006)
   if(end){
    lamp(x,h+top+.018,z)
    block(x,z,.35)
   }else{
    level(metal,x,h+top+.039,z,w+.037,.056,w+.037,ironBlack,.009)
    turn(metal,x,h+top+.057,z,[[0,.064],[.019,.073],[.029,.062],[.041,.04],[.053,.055],[.068,.065],[.086,.067],[.105,.058],[.121,.034],[.128,.023],[.15,.007]],0xc78b3a,12)
   }
   for(const s of [-1,1]){
    level(metal,x+s*(w*.5+.008),h+.515,z,.017,.074,.074,0x673a30,.005)
    level(metal,x+s*(w*.5+.018),h+.515,z,.011,.035,.035,brass,.004)
   }
   if(j<3){
    const m=z+post/6,hy=deck(m)
    plank([[x,hy+.298,m],[x,hy+.87,m]],.063,.063,0x984225,.006)
   }
  }
 }
 return haze
}

// A quiet side story. On the seat facing the stream someone has left a
// pocket book with a red ribbon and a striped scarf still hanging off the edge.
function overlook(env,shop){
 const {ground,block}=env
 const {C,V,wood,stone,metal,linen,beam,level,plank}=shop
 const X=-10.1,Z=5.58,Y=ground(X,Z)+.444
 const point=(x,y,z)=>[X+x,Y+y,Z+z]
 const timber=0x795044,hardware=0x374150
 for(const f of [-1,1]){
  const x=.682*f
  for(const d of [-1,1]){
   const z=.146*d
   const base=ground(X+x,Z+z)
   beam(stone,[[X+x,base-.2,Z+z],point(x,-.129,z)],.124,.131,0x666069,.022)
   level(metal,X+x,Y-.172,Z+z,.145,.049,.148,hardware)
  }
  level(wood,X+x,Y-.108,Z,.138,.101,.528,timber)
  plank([point(x,-.115,.176),point(x,.454,.296)],.072,.076,timber)
  block(X+x,Z,.55)
 }
 block(X,Z,.57)
 for(let k=-1;k<=1;k++){
  const z=k*.169
  level(wood,X,Y-.0315,Z+z,1.918,.063,.157,[0xad7145,0xb1784c,0xba7c4f][k+1],.011)
 }
 for(let k=0;k<2;k++){
  const y=.202+k*.153,z=.176+.225*y
  level(wood,X,Y+y,Z+z,1.905,.141,.067,k?0xad7345:0x956040,.014)
  for(const side of [-1,1])level(metal,X+.682*side,Y+y,Z+z-.035,.022,.022,.011,hardware,.003)
 }
 // Folded knit: same fabric is drawn over the seat and down the front.
 const course=[[.19,.031],[.098,.018],[.01,.013],[-.133,.02],[-.222,.018],[-.248,.006],
   [-.265,-.026],[-.278,-.068],[-.284,-.153],[-.28,-.205],[-.28,-.219],[-.275,-.241],[-.276,-.245],[-.28,-.264]]
 let prev
 for(let j=0;j<course.length;j++){
  const [z,y]=course[j],corner=j>5
  const verts=[]
  for(let k=0;k<=9;k++){
   const f=k/9,a=.04*sin(PI*(j/9))+.013*cos(k*.49)
   const p=.008*sin(k*2.48+j*.27)+.005*cos(k*1.41)
   verts.push(V(...point(.239+f*.224+a,y+(corner?0:p),z+(corner?p:0))))
  }
  if(prev)for(let k=0;k<9;k++){
   const c=C(j===10||j===12?0xffda92:k===1||k===8?0x478c97:0x1b6e86)
   linen.face([prev[k],prev[k+1],verts[k+1],verts[k]],c,undefined,.89+.12*sin(k*1.23))
  }
  prev=verts
 }
 for(let j=0;j<10;j++){
  const p=prev[j]
  beam(linen,[[p.x,p.y,p.z],[p.x+.01,p.y-.031-.016*sin(j*1.1),p.z-.01]],.004,.006,0x32819b,0)
 }
 const x=X-.208,z=Z-.043
 level(linen,x,Y+.009,z,.171,.013,.223,0x84392e,.004)
 level(linen,x,Y+.026,z,.165,.025,.213,0xf3d7a7,.003)
 level(linen,x,Y+.042,z,.171,.01,.222,0x9d4130,.004)
 level(linen,x-.082,Y+.025,z,.017,.049,.219,0x713126,.006)
 level(linen,x+.055,Y+.048,z,.014,.002,.224,0x49262e,0)
 level(linen,x-.012,Y+.049,z+.025,.067,.004,.039,0xf0d299,0)
 level(linen,x-.026,Y+.025,z-.132,.013,.003,.057,0xcb291a,0)
}

// Five lobes with small teeth, a folded rib and a bowed petiole. This is
// real double-sided geometry so it still reads edge-on when a leaf tumbles.
function mapleOutline(){
 const points=[]
 const lobe=[[-25,.28],[-16,.61],[-13,.54],[-10,.75],[-7,.659],[0,1],
             [7,.697],[10,.756],[13,.553],[17,.588]]
 for(let k=-2;k<=2;k++){
  const len=abs(k)===2?.699:abs(k)===1?.913:1.066
  for(const [angle,ratio] of lobe){
   const a=(angle+k*50)*PI/180
   points.push([sin(a)*ratio*len,cos(a)*ratio*len])
  }
 }
 points.push([.209,-.2],[.091,-.118],[0,-.077],[-.113,-.114],[-.207,-.187])
 return points
}

function mapleLeaf(T){
 const outline=mapleOutline(),p=[],c=[],uv=[],ids=[]
 function at(x,y,z,tone){
  p.push(x,y,z);c.push(tone,tone*.936,tone*.837);uv.push(.5+x*.5,.5+z*.5)
  return p.length/3-1
 }
 const base=at(0,0,0,.725)
 const curl=(x,z)=>.104*z*z+.055*x+.074*abs(x)+.064*sin(x*11+z*2)
 const edge=outline.map(([x,z],i)=>at(x,curl(x,z),z,.83+.175*hypot(x,z)+.074*sin(i*26)))
 for(let i=0;i<edge.length;i++)ids.push(base,edge[i],edge[(i+1)%edge.length])
 for(let k=0;k<5;k++){
  const [x,z]=outline[k*10+5],a=at(-.013*z,.009,.013*x,1.2),b=at(.013*z,.009,-.013*x,1.13)
  const end=at(x*.875,curl(x,z)*.875+.009,z*.875,1.25)
  ids.push(a,end,b)
 }
 const stem=[at(-.017,0,-.011,.74),at(.017,0,-.011,.81),at(.05,.069,-.49,.91),at(.023,.069,-.49,.84)]
 ids.push(stem[0],stem[1],stem[2],stem[0],stem[2],stem[3])
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ids);geo.computeVertexNormals()
 return geo
}

// A few leaves ride the current. Their centreline is the actual meander used
// by the water mesh, including where it curves away beyond the bridge.
function rafts(env,root,geo,leafMat){
 const {T,streamCenter,streamWidth,seeded,mobile}=env
 const rand=seeded(9562771),obj=new T.Object3D()
 const seeds=[[-4.6,.28,0xf64812],[-4.87,.339,0xff9324],[-5.93,-.23,0xff5b28],[-6.27,.34,0xffab25],
              [3.3,-.23,0xe42c18],[4.63,.24,0xe96913]]
 const count=mobile?26:42
 const fleet=new T.InstancedMesh(geo,leafMat,count)
 fleet.name='Paper boats • drifting on the current'
 fleet.receiveShadow=true;fleet.userData.noReflection=true
 fleet.frustumCulled=false;fleet.instanceMatrix.setUsage(T.DynamicDrawUsage)
 root.add(fleet)
 const meta=[]
 for(let j=0;j<count;j++){
  const [x,f,colour]=seeds[j]||[rand()*52-26,(rand()-.5)*1.26,rand()<.6?0xe22d16:0xfba620]
  meta.push({x,f,phase:rand()*TAU,speed:.184+rand()*.073,size:.061+rand()**2*.068})
  fleet.setColorAt(j,new T.Color(colour))
 }
 const float=t=>{
  for(let j=0;j<count;j++){
   const m=meta[j],x=((m.x+26+m.speed*t)%52)-26
   const z=streamCenter(x)+m.f*streamWidth(x)+.106*sin(m.phase+x*.71+t*.32)
   const a=m.phase+t*1.13
   obj.position.set(x,.011+.0015*sin(a),z)
   obj.rotation.set(.019*sin(2.1*a),a*.178+.76*sin(x*.68+m.phase),.019*cos(1.44*a))
   const s=m.size*clamp((26-abs(x))*.45)
   obj.scale.set(s,.29*s,s);obj.updateMatrix()
   fleet.setMatrixAt(j,obj.matrix)
  }
  fleet.instanceMatrix.needsUpdate=true
 }
 float(0)
 return float
}

function leaves(env,root,rand){
 const {T,ground,deck,camera,mobile,reduced,trailX,sidePath}=env
 const geo=mapleLeaf(T)
 const leafMat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,emissive:0x260707,emissiveIntensity:.31})
 leafMat.customProgramCacheKey=()=>'mapleLeaves:stainedGlass'
 leafMat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 vFeather;varying vec2 vFrond;\n'+s.vertexShader.replace('#include <worldpos_vertex>',
   '#include <worldpos_vertex>\nvFrond=uv;vFeather=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;')
  s.fragmentShader='varying vec3 vFeather;varying vec2 vFrond;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float peeking=pow(max(0.,dot(normalize(vFeather-cameraPosition),normalize(vec3(.055,.145,-1.)))),3.);
    // Let light pierce the lobes before it reaches the folded, thicker stem.
    float tapered=smoothstep(.106,.422,length(vFrond-.5));
    float rich=smoothstep(.007,.23,diffuseColor.g);
    outgoingLight*=.76+.41*tapered;
    outgoingLight+=diffuseColor.rgb*(.12+.26*peeking)*vec3(1.,.73,.34);
    outgoingLight+=vec3(1.,.23+.32*rich,.041)*tapered*peeking*(.29+1.57*rich);
    #include <opaque_fragment>
  `)
 }
 const palette=[0xff4021,0xe63220,0xff7b20,0xffad37,0xffc951,0xc51631,0xff6230]
 const obj=new T.Object3D()
 const color=()=>new T.Color(palette[Math.floor(rand()*palette.length)])
 const count=mobile?66:94
 const resting=new T.InstancedMesh(geo,leafMat,count)
 resting.name='Leaf drifts • caught against the curbs';resting.receiveShadow=true;resting.castShadow=true
 for(let i=0;i<count;i++){
  const x=(i%2===1?-1:1)*(i<.76*count?1.522-.39*rand()**2:1.38*rand())
  const z=(i%3===0?3.6*rand()-1.55:rand()*8.54-4.27),size=.042+rand()*.059
  obj.position.set(x,deck(z)+.008+rand()*.003,z)
  obj.rotation.set(Math.atan(.94*z/(4.45*4.45)),rand()*TAU,0)
  obj.scale.set(size,.6*size,size*.95);obj.updateMatrix()
  resting.setMatrixAt(i,obj.matrix);resting.setColorAt(i,color())
 }
 root.add(resting)
 const float=rafts(env,root,geo,leafMat)
 if(reduced)return null
 const baseCount=mobile?92:164,N=baseCount+(mobile?16:26)
 const falling=new T.InstancedMesh(geo,leafMat,N),meta=[]
 falling.name='Wind • maple leaves in the gullies'
 falling.instanceMatrix.setUsage(T.DynamicDrawUsage)
 falling.frustumCulled=false
 root.add(falling)
 for(let i=0;i<N;i++){
  if(i>=baseCount){
   const z=8.9+rand()*9.87,x=trailX(z)+(rand()-.5)*8.7
   const height=2.93+rand()*3.65
   meta.push({x,y:ground(x,z),z,height,phase:rand(),angle:rand()*TAU,
    speed:(.31+rand()*.41)/height,span:.15+rand()*.57,swirl:1.27+.72*rand(),
    scale:.047+rand()**1.91*.062})
   falling.setColorAt(i,i%6===2?new T.Color(0xffc24b):color())
   continue
  }
  const near=i%5<3,overlook=i%10===4
  const z0=rand()*51-28,x=overlook?-2-rand()*11:near?trailX(z0)+(rand()-.52)*9.8:rand()*29-14.5
  const z=overlook?sidePath(x)+(rand()-.55)*3.6:z0
  const height=near?4.1+rand()*4.3:6+rand()*5
  const y=abs(z)<4.45&&abs(x)<1.89?deck(z):max(0,ground(x,z))
  meta.push({x,y,z,height,phase:rand(),angle:rand()*TAU,speed:(.39+rand()*.46)/height,
    span:.37+rand()*.72,swirl:.85+rand()*.86,scale:.053+rand()**1.7*.078})
  falling.setColorAt(i,color())
 }
 function drift(t){
  float(t)
  const breeze=.46*sin(t*.55)+.15*sin(.923*t)
  for(let k=0;k<N;k++){
   const m=meta[k],u=(m.phase+t*m.speed)%1,theta=t*m.swirl+m.angle
   const x=m.x+(u-.5)*(2.2+m.span)+m.span*.59*cos(theta)+breeze
   const z=m.z+.37*sin(.69*theta)+m.span*.27*cos(.74*t+m.angle)
   const y=m.y+m.height*(1-u)+.109*sin(2.1*theta)
   // Fade in the crowns, out at the ground and before hitting the lens.
   const dist=(x-camera.position.x)**2+(y-camera.position.y)**2+(z-camera.position.z)**2
   const sz=m.scale*min(1,u*8,(1-u)*12,clamp((dist-.74)*.35))
   obj.position.set(x,y,z)
   obj.rotation.set(.82*sin(theta*1.77)+.37,m.angle+t*.69+.53*cos(theta*.95),.52*cos(1.39*theta)+m.span*.4)
   obj.scale.setScalar(max(.00001,sz));obj.updateMatrix()
   falling.setMatrixAt(k,obj.matrix)
  }
  falling.instanceMatrix.needsUpdate=true
 }
 drift(0)
 return drift
}

export function passage(env){
 const {T,scene,seeded,reduced}=env
 const root=new T.Group()
 root.name='Maple crossing • after the rain'
 scene.add(root)
 const shop=workshop(T,root,seeded(321126),deposits(env).uDeposit)
 const haze=bridge(env,root,shop,seeded(40146))
 overlook(env,shop)
 for(const group of [shop.wood,shop.stone,shop.metal,shop.linen])group.finish()
 shop.paperLight.finish(false)
 const drift=leaves(env,root,seeded(18773))
 return (elapsed)=>{
  if(reduced)return
  drift?.(elapsed)
  haze.opacity=.61+.014*sin(elapsed*1.65)+.008*sin(elapsed*2.97)
 }
}
