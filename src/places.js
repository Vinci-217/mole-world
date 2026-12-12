// Artisan street kit. Walls, railings, crests, etc. join the static batch.
// Only ink and tiny isolated effects get their own material.
function townPanel(x,y,z,w,h,d,R,c,type=0,rot=null){
 let X=w/2,Y=h/2,a=min(R,X*.98,Y*.98),sh=new T.Shape()
 sh.moveTo(-X+a,-Y);sh.lineTo(X-a,-Y);sh.quadraticCurveTo(X,-Y,X,-Y+a)
 sh.lineTo(X,Y-a);sh.quadraticCurveTo(X,Y,X-a,Y)
 sh.lineTo(-X+a,Y);sh.quadraticCurveTo(-X,Y,-X,Y-a)
 sh.lineTo(-X,-Y+a);sh.quadraticCurveTo(-X,-Y,-X+a,-Y)
 let b=min(.037,d*.19,R*.28)
 let g=new T.ExtrudeGeometry(sh,{depth:d-2*b,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:4})
 g.translate(0,0,-d*.5+b)
 geom(g,v(x,y,z),unit,c,rot,type)
}
function townInk(label,x,y,z,w,h,fill='#fff2b1',stroke='#5a2634',a=0){
 // Hand-set raised painted outlines on a solid frame, not a billboard.
 const tx=tex(768,288,(ctx,W,H)=>{
   ctx.translate(W/2,H/2);ctx.font='900 198px "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", "Arial Black", system-ui, sans-serif'
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round'
   let chars=Array.from(label),steps=chars.map(ch=>ctx.measureText(ch).width+6)
   let width=steps.reduce((a,b)=>a+b,0),pos=-width/2
   ctx.scale((W-99)/width,1.03)
   for(let i=0;i<chars.length;i++){
    const ch=chars[i],j=steps[i]/2
    ctx.save();ctx.translate(pos+j,stroke?1-5*sin(PI*(i+.5)/chars.length):0);ctx.rotate(stroke?sin(4.45*i-.52)*.049:0)
    for(let [sw,co,dy] of stroke?[[18,stroke,5],[11,stroke,1],[2,fill,-1]]:[]){
     ctx.strokeStyle=co;ctx.lineWidth=sw;ctx.strokeText(ch,0,dy)
    }
    let grad=ctx.createLinearGradient(0,-78,0,78)
    grad.addColorStop(0,fill);grad.addColorStop(.73,fill);grad.addColorStop(1,fill[1]==='f'?'#ffd089':fill)
    ctx.fillStyle=grad;ctx.fillText(ch,0,0);ctx.restore()
    pos+=steps[i]
   }
 })
 tx.anisotropy=4
 let m=draw(new T.PlaneGeometry(w,h),`varying vec2 U;varying vec3 W;void main(){U=uv;W=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec2 U;varying vec3 W;uniform sampler2D decal;
 void main(){vec4 ink=texture2D(decal,U);if(ink.a<.26)discard;gl_FragColor=vec4(atmosphere(mix(light(ink.rgb),ink.rgb,.59),W),ink.a);}`,{decal:{value:tx}},{transparent:true,depthWrite:false,side:T.FrontSide})
 m.position.set(x,y,z);m.rotation.z=a
 m.material.addEventListener('dispose',()=>tx.dispose())
 return m
}
// Lift a compact animated prop from the existing builders, in local coordinates.
// Detaching its triangles keeps it out of the baked static shadow buffer.
function townMobile(build){
 const p=P.length,c=C.length,n=N.length,i=I.length
 build()
 let g=new T.BufferGeometry()
 attr(g,'position',P.splice(p),3);attr(g,'normal',N.splice(n),3);attr(g,'tint',C.splice(c),4)
 g.setIndex(I.splice(i).map(k=>k-p/3))
 return draw(g,`attribute vec4 tint;varying vec4 K;varying vec3 W,B;void main(){
  W=(modelMatrix*vec4(position,1.)).xyz;B=mat3(modelMatrix)*normal;K=tint;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec4 K;varying vec3 W,B;void main(){
  vec3 n=normalize(B);float f=dot(n,normalize(vec3(.6,.79,.44)));
  vec3 base=K.rgb*mix(vec3(.58,.57,.65),vec3(1.16,1.1,1.05),clamp(.3+.46*smoothstep(-.22,.19,f)+.22*f,0.,1.));
  vec3 c=light(base);if(K.w>1.5&&K.w<2.5)c=K.rgb*1.05;
  c*=.73+.27*smoothstep(.025,.17,abs(dot(n,normalize(cameraPosition-W))));
  gl_FragColor=vec4(atmosphere(c,W),1.);}`)
}
function townFlower(x,y,z,s,c){
 const lean=.15*sin(x*5.28+z)
 pole(v(x-lean*s,y-.28*s,z-.15*s),v(x,y,z),.014*s,.011*s,0x4d883d,5)
 for(let i=0;i<6;i++){
 let a=i*PI/3+x*.37
 orb(x+sin(a)*.104*s,y+cos(a)*.094*s,z-cos(a)*.058*s,.064*s,.107*s,.042*s,c,[-.52,0,-a])
 }
 orb(x,y+.018*s,z+.051*s,.074*s,.066*s,.06*s,gold)
}
function townPennon(x,y,z,s=1,c=red){
 pole(v(x,y,z),v(x,y+1.78*s,z),.045*s,.035*s,brass,8,5)
 orb(x,y+1.81*s,z,.099*s,.099*s,.099*s,0xffce51,null,5)
 let g=new T.PlaneGeometry(1,1,14,4),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const f=p.getX(i)+.5,h=p.getY(i)
  p.setXYZ(i,x+f*1.31*s,y+(1.36+.65*h+.08*sin(f*6.8))*s,z+s*.11*sin(f*7))
 }
 draw(g,`varying vec3 W;varying vec2 U;void main(){W=position;U=uv;W.z+=.13*U.x*sin(8.*U.x-time*2.6);W.y+=.072*U.x*cos(4.*U.x-time*2.6);gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec3 W;varying vec2 U;uniform vec3 hue;
 void main(){float l=.96+.15*sin(7.*U.x-time*2.6);float e=min(U.y,1.-U.y);
 vec3 c=mix(vec3(1.,.76,.32),hue,smoothstep(.06,.09,e));
 gl_FragColor=vec4(atmosphere(light(c*l),W),1.);}`,{hue:{value:new T.Vector3(...col(c))}})
}

// Angle a stall toward the path before the global merge, including its ink.
// The normal array follows the positions in lockstep; no extra group to draw.
function townTurn(start,x,z,a,ink=null){
 let c=cos(a),s=sin(a)
 for(let i=start;i<P.length;i+=3){
  let u=P[i]-x,w=P[i+2]-z,n=N[i],b=N[i+2]
  P[i]=x+c*u+s*w;P[i+2]=z+c*w-s*u
  N[i]=c*n+s*b;N[i+2]=c*b-s*n
 }
 if(ink){
  let p=ink.position,u=p.x-x,w=p.z-z
  p.x=x+c*u+s*w;p.z=z+c*w-s*u
  ink.rotateOnWorldAxis(up,a)
 }
}
// Cross-sections are ordered from the foot to the tip. Stitch the last
// meridian to the first so normals stay continuous across the painted seam.
// A profile can be pinched (scallops), waved (snow) or bent without a skin.
function townLathe(x,y,z,profile,segments,c,type=0,warp=null){
 const points=[],index=[],mesh=new T.BufferGeometry()
 for(let j=0;j<profile.length;j++){
  const [h,r]=profile[j]
  for(let i=0;i<segments;i++){
   const a=i*tau/segments
   let [radius,level,dx=0,dz=0]=warp?warp(a,r,h,j):[r,h]
   points.push(radius*sin(a)+dx,level,radius*cos(a)+dz)
   if(!j)continue
   const m=(j-1)*segments+i,n=(j-1)*segments+(i+1)%segments
   index.push(m,n,m+segments,n,n+segments,m+segments)
  }
 }
 attr(mesh,'position',points,3);mesh.setIndex(index);mesh.computeVertexNormals()
 geom(mesh,v(x,y,z),unit,c,null,type)
}

// A pearl-edged recessed aperture with a reflected bit of sky at its top.
// It faces +z. Rotate the finished aperture onto a turret with townTurn.
function townGlass(x,y,z,w,h,sash=0xad6b54,glassTint=0x8ce3e4){
 let e=w*.081
 for(const [dw,dh,depth,face,t] of [[.43,.26,0,0xf3c488,0],[.33,.206,.71,0xfff5d7,0],[.12,.081,1.48,sash,0],[0,0,1.93,glassTint,8]])
  archedFrame(x,y,z+depth*e,w*(1+dw),h+w*dh,face,.86*e,t)
 let Z=z+e*2.84
 townPanel(x,y-.004,Z,1.54*w,.144*w,.354*w,.071*w,0xffecbd)
 box(x,y+h*.493,Z+.005,.078*w,h,.087*w,0xffebc0)
 box(x,y+h-w*.515,Z+.011,w,.079*w,.091*w,0xffedc9)
 if(h>w*1.51)box(x,y+h*.394,Z+.013,w,.065*w,.084*w,0xffedc9)
 for(let j of [-1,1])orb(x+j*.24*w,y+h-.234*w,Z+.044*w,.122*w,.039*w,.028*w,0xfcfff4,[0,0,-j*.704],2)
}

// Identical hardware and reveal depth across all trades, different paint.
// Planks stop at the springing of the arch. The curved fanlight closes it
// with a real semicircular profile, not stepped planks or a black cutout.
function townDoor(x,y,z,w,h,edge=0xb37559,lacquer=0xce8657,pane=0x9ddadb){
 const R=.5*w,top=y+h-R,m=clamp(w*.093,.091,.169)
 for(const [extra,depth,c,t] of [[.317,0,0xf2bc82,0],[.229,.73,0xffecc3,0],[.088,1.46,edge,0],[0,2.18,pane,8]]){
  archedFrame(x,y,z+depth*m,w*(1+extra),h+R*extra,c,m*.756,t)
 }
 const f=z+3.08*m
 box(x,(top+y)*.5,f-.052,w+.01,top-y,.084,edge)
 for(let i=-4;i<4;i++){
  const shift=(i+.5)*.125
  box(x+w*shift,(y+top)*.5,f,w*.119,top-y,.062,col(lacquer,i%2?1.03:.969),null,6)
 }
 townPanel(x,top,f+.048,w*1.068,m*.892,.118,m*.352,0xffdea1)
 for(let i=1;i<4;i++){
  const a=PI*i/4
  pole(v(x,top,f+.034),v(x+R*cos(a),top+R*sin(a),f+.034),m*.214,m*.169,0xffecbf,7)
 }
 heart(x,top,f+.118,m*1.188,0xffd568,5)
 for(let j of [-1,1]){
  const X=x+j*w*.248,Y=top-.163*h
  // The glass and the latch do not intersect, even on a wide, low door.
  townPanel(X,Y,f+.051,.317*w,.19*h,.058,m*.55,edge)
  townPanel(X,Y,f+.079,.273*w,.161*h,.043,m*.475,pane,8)
  box(X,Y,f+.112,.284*w,.045,.052,0xffe4ad)
  townPanel(X,y+.179*h,f+.041,.342*w,h*.226,.066,.058,edge,6)
  townPanel(X,y+.182*h,f+.081,.293*w,h*.198,.043,.05,mix(lacquer,0xffc68a,.32),6)
  const u=x+j*w*.087,latch=y+.368*h
  rim(u,latch,f+.134,.578*m,.029,0xffbf52,5,false)
  orb(u,latch+.485*m,f+.122,.427*m,.418*m,.347*m,0xffd578,null,5)
 }
}

// Rounded leaf blades with a raised crease; the arc is visible even from the back.
function townSprout(x,y,z,s=1){
 for(let j of [-1,1]){
  const sy=j===1?1.05:.87,c=j===1?0x9fd358:0x6dca84
  orb(x+j*.339*s,y+.251*s*sy,z,.474*s,.19*s*sy,.154*s,c,[.09,0,.557*j])
  curve([[x,y,z+.057*s],[x+.307*j*s,y+.234*sy*s,z+.152*s],[x+.644*j*s,y+.455*sy*s,z+.051*s]],.023*s,.007*s,0xe6ef94,7,5)
 }
}

// Ochre plaster drums and a dark eave under the upturned tile lip. Only the
// outward-facing windows get returns/mullions on the small rear turrets.
function townTurret(x,z,w,h,rise,c,flag=true){
 const hero=flag,apricot=0xeab056,milk=0xffefad,metal=0xffbe2d
 const a0=w>2?.85:1
 let plaster=[[0,w*1.06],[.26,w*1.06],[.57,w],[h*.43,w*.935],[h-.88,w*.91],[h-.46,w],[h-.33,w*1.11],[h,w*1.14]]
 townLathe(x,0,z,plaster,32,(p,n)=>mix(0xefab40,0xffdc74,clamp(.45+.36*p.y/h+.19*n.z)),3)
 for(const [y0,d0,l0,tint] of [[0,1.099,.26,0xa95525],[.27,1.079,.19,apricot],[h*.49,.965,.137,apricot],[h-.871,.994,.162,milk],[h-.742,1.012,.071,metal],[h-.37,1.132,.146,apricot],[h-.22,1.151,.174,milk]])
  cyl(x,y0,z,d0*w,l0,tint,0,d0*w,32)
 if(hero){
  // The front of the tall drum is occupied by the clock, not a third window.
  for(let i=0;i<8;i++){
   let a=PI*i/4
   if(i>2&&i<6)continue
   for(let k of [0,1]){
    if(i===0&&k===1)continue
    const start=P.length,H=min(1.44,h*.165)
    townGlass(x,k?h*.611:h*.241,z+w*(k?.906:.959),.346*w,H,0x9c4e22,0x389ace)
    townTurn(start,x,z,a)
   }
  }
 }
 // The canopy rolls under itself, then rises in a soft S into a gilt acorn.
 let W=w*1.283*a0
 const profile=[[-.075,.749],[-.028,.956],[.01,.997],[.064,.993],[.104,.947],[.163,.845],[.253,.715],[.37,.584],[.519,.455],[.642,.364],[.732,.28],[.816,.199],[.911,.119],[1,.046]]
 townLathe(x,h,z,profile.map(([b,r])=>[b*rise,r*W]),hero?72:36,
  (p,n,i)=>col(c,.961+.073*sin(Math.atan2(p.x,p.z)*12+.61)+.121*clamp(p.y/rise)),4,
  (a,r,y,k)=>[r*(1+.017*cos(12*a)), y+.043*cos(12*a)*(1-k/14)])
 cyl(x,h-.191,z,W*.801,.18,0x783925,0,W*.961,32)
 for(let [altura,ra,trim] of [[.006,.991,0xffc54c],[.086,.973,0xffdf85],[.747,.27,metal]])
  rim(x,h+rise*altura,z,W*ra,hero?.057:.043,trim,5)
 if(hero)for(let i=0;i<12;i++){
  const a=i*tau/12,d=cos(a),b=sin(a)
  box(x+W*.89*b,h-.178,z+W*.89*d,W*.261,.39,.344,0xffdc79,[0,a,0])
  box(x+W*.887*b,h-.337,z+W*.887*d,W*.268,.066,.347,0xb85f28,[0,a,0])
  if(w>2||i%2===0){
   const cord=profile.slice(4,-1).map(([q,rad])=>v(x+b*W*rad*1.025,h+rise*q+.035,z+d*W*rad*1.025))
   curve(cord,.026,.018,mix(c,0xffdc8b,.19),11,5)
  }
 }
 const top=h+rise
 orb(x,top,z,.191,.228,.191,metal,null,5)
 if(hero)townPennon(x,top+.065,z,w>2?1.05:.763,0xce2c13)
 // Keep the authored planting deterministic when replacing the old tile rings.
 for(let i=0;i<10;i++)r()
}

// A cross-section swept along the roof, with rolled lips and a slight upward
// turn at the corners. Fashion, furniture, snow and the lane use different
// profiles, fascia depths and rib rhythms instead of rigid triangular trusses.
function townCap(x,z,w,h,d,rise,c,trim,kind='lane'){
 const snow=kind==='ski',dress=kind==='dress',furniture=kind==='furniture'
 const R=w*(snow?.595:furniture?.568:.575),front=z+(snow?.82:dress?.621:.509)
 const back=z-d-.38,U=48,V=snow?8:14
 const pt=(a,t)=>{
  const u=sin(a),m=abs(u),forward=1-2*t
  let crown=posPow(cos(a),dress?.77:furniture?1.34:snow?1.51:1.04)
  let y=h+rise*crown+.146*forward*forward*(.12+.88*m)+.11*sin(PI*t)
  if(snow)y+=.107*sin(3.3*a+.82)*sin(2.3*t+.6)-.35*m
  else if(furniture)y+=.089*sin(4*a+.25)
  return v(x+R*u*(1-.037*sin(t*PI)),y,lerp(front,back,t)+forward*.091*crown)
 }
 function posPow(n,q){return pow(max(0,n),q)}
 let top=[],pts=[],idx=[],roof=new T.BufferGeometry()
 for(let j=0;j<=V;j++){
  for(let i=0;i<=U;i++){
   const a=PI*(i/U-.5),p=pt(a,j/V)
   if(!j)top.push([p.x,p.y])
   pts.push(p.x,p.y,p.z)
   if(i===U||j===V)continue
   let l=j*(U+1)+i
   idx.push(l,l+1,l+U+1,l+1,l+U+2,l+U+1)
  }
 }
 attr(roof,'position',pts,3);roof.setIndex(idx);roof.computeVertexNormals()
 geom(roof,v(),unit,(p,n,i)=>col(c,.964+.028*cos(PI*(i%(U+1))*.5)+.077*n.y),null,snow?0:4)
 let fill=snow?0xd98958:furniture?0xffd0aa:dress?0xffe5b9:0xffeacc
 poly([...top,[x+R*.858,h-.57],[x-R*.858,h-.57]],fill,z-d,d+.027,snow?6:0)
 // The underside returns to the wall on both the front and rear aprons.
 for(let side of [0,1]){
  const apron=new T.BufferGeometry(),coords=[],tri=[]
  for(let i=0;i<=U;i++){
   const a=PI*(i/U-.5),p=pt(a,side)
   coords.push(p.x,p.y-.096,p.z,p.x,p.y-.096,side?z-d:z)
   if(i<U){
    let n=2*i
    tri.push(n,n+1,n+2,n+1,n+3,n+2)
   }
  }
  if(side)tri.reverse()
  attr(apron,'position',coords,3);apron.setIndex(tri);apron.computeVertexNormals()
  geom(apron,v(),unit,mix(trim,0xffdfa9,.44))
 }
 // Rolled piping along the front and back edges.
 for(let i=0;i<2;i++){
  let t=i?1:0
  let rail=Array.from({length:U+1},(_,j)=>pt(PI*(j/U-.5),t))
  curve(rail.map(p=>v(p.x,p.y-.106,p.z)),snow?.19:.163,snow?.193:.163,trim,44,9)
  curve(rail.map(p=>v(p.x,p.y+.033,p.z+.079*(1-2*t))),snow?.173:.079,snow?.179:.079,snow?0xf9fcff:0xffedc1,44,8)
 }
 for(let j of [-1,1]){
  let a=pt(j*PI*.5,0),b=pt(j*PI*.5,1)
  pole(a,b,.137,.133,trim,10)
  orb(a.x,a.y-.098,a.z,.221,.211,.206,trim)
  orb(a.x,a.y-.084,a.z+.168,.096,.099,.065,snow?0xed718a:0xffce6a,null,5)
 }
 if(snow){
  for(let i=0;i<41;i++){
   const a=(i/40-.5)*PI,p=pt(a,0),r=.228+.04*sin(i*9.61)
   orb(p.x,p.y+.149,p.z+.068,r*1.31,r,r*1.19,i%3?0xf7fbff:0xe9f3ff,[0,0,-a])
   if(i%3===1)pole(v(p.x,p.y+.064,p.z+.244),v(p.x,p.y-.281-.453*cos(i)**2,p.z+.234),.077,.008,0xb2ecff,7,8)
   if(i%2===1)orb(p.x,p.y-.277,p.z+.127,.071,.106,.076,[0xff8578,0xffdb7c,0x7ae5ff][i%3],null,2)
  }
 }else{
  const folds=dress?9:furniture?6:5
  for(let i=1;i<folds;i++){
   let a=PI*(i/folds-.5),seam=[]
   for(let j=0;j<=9;j++){
    let p=pt(a,j/9)
    p.y+=.023
    seam.push(p)
   }
   curve(seam,.041,.037,mix(c,0xffedcb,.31),11,6)
  }
 }
}

// A scene-specific piece of print ephemera, painted onto the paper itself.
// Orient the board and both lines about the same pin so letters never float.
function townNotice(x,y,z,text,caption,edge,width=1.644,yaw=0){
 let start=P.length,w=width,h=.549*w
 townPanel(x,y,z,w,h,.126,h*.141,edge)
 townPanel(x,y,z+.075,w-.112,h-.102,.043,h*.11,0xffeac0)
 for(let j of [-1,1])orb(x+j*w*.411,y+h*.346,z+.116,.038,.038,.029,0xe99667,null,5)
 const heading=townInk(text,x,y+.111*h,z+.105,w*.937,h*.585,'#963e3c',null)
 const detail=townInk(caption,x,y-.231*h,z+.105,w*.796,h*.396,'#27716d',null)
 if(yaw){townTurn(start,x,z,yaw,heading);townTurn(P.length,x,z,yaw,detail)}
}

// At street height a path; from above, two banks and a fan of steps.
// This shape is shared with crossing logic. The left curb leaves a dry
// landing at the old mailbox lookout (-4.42, 3.12).
const quayLip=x=>2.16-.43*sin(.46*x)+1.34*sm((-x-2.47)/1.72)+.162*cos(1.6*x)
const bridgeCentre=z=>-1.29-.198*(z-2.25)
const footbridgeRise=z=>.274*sin(PI*clamp((z-1.26)/8.36))
const onQuay=(x,z)=>z<=quayLip(x)-.06||z>=8.9||abs(x)>9.64||abs(x-bridgeCentre(z))<1.69
function publicQuay(){
 const saveSeed=seed;seed=351417
 draw(new T.PlaneGeometry(20.3,8).rotateX(-PI/2).translate(0,-.52,5.32),
  `varying vec3 W;void main(){W=position;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,
  `varying vec3 W;void main(){
   vec2 p=W.xz;
   float f=noise(p*vec2(.63,2.)+vec2(time*.159,-time*.107));
   float edge=p.y-2.16+.43*sin(.46*p.x)-1.34*smoothstep(2.47,4.19,-p.x)-.162*cos(1.6*p.x);
   float span=abs(p.x+1.29+.198*(p.y-2.25))-2.02;
   float bank=min(edge,min(8.84-p.y,span));
   vec3 lake=mix(vec3(.144,.522,.634),vec3(.225,.773,.891),smoothstep(.17,.68,bank));
   lake+=vec3(.19,.14,.04)*smoothstep(.55,.661,f);
   lake+=vec3(.429,.448,.446)*(1.-smoothstep(.04,.11,abs(bank-.45+.153*f)));
   lake+=vec3(.28,.268,.267)*smoothstep(.735,.79,f);
   gl_FragColor=vec4(atmosphere(light(lake),W),1.);
  }`)
 function curb(x1,z1,x2,z2,low=false){
  const a=-Math.atan2(z2-z1,x2-x1),w=hypot(x2-x1,z2-z1),x=(x1+x2)*.5,z=(z1+z2)*.5
  box(x,-.324,z,w+.028,.62,.43,low?0x82938d:0xa19e82,[0,a,0])
  box(x,.016,z,w-.016,.169,.512,pick([0xead3aa,0xf7e8ca,0xd9c8b0,0xe2d5b7]),[0,a,0])
 }
 for(let i=0;i<24;i++){
  const x=(i-12)*.81,q=x+.81
  if(abs((x+q)*.5-bridgeCentre(quayLip(x)))>1.94)curb(x,quayLip(x),q,quayLip(q))
  if(abs((x+q)*.5-bridgeCentre(8.79))>1.92)curb(x,8.79,q,8.79)
 }
 for(let j of [-1,1]){
  const x=j*9.66,z0=quayLip(x)
  for(let i=0;i<7;i++)curb(x,lerp(z0,8.79,i/7),x,lerp(z0,8.79,(i+1)/7))
 }
 // A short bridge, with inset honey-coloured kerbs. No rail follows
 // the dry edge of the path, so walkers may step off on either side.
 const yaw=-Math.atan(.198),B=footbridgeRise
 for(let i=0;i<17;i++){
  const z=1.55+.487*i,x=bridgeCentre(z),h=B(z)
  box(x,h-.394,z,4.08,.782,.526,0xa89070,[0,yaw,0])
  box(x,h+.029,z,3.86,.122,.482,pick([0xf6deb2,0xf2d9a8,0xffe7bc,0xf9e6c5]),[0,yaw,0])
  for(let j of [-1,1]){
   const X=x+j*1.92,Z=z+j*.38
   box(X,h+.058,Z,.414,.32,.512,0x968578,[0,yaw,0])
   box(X,h+.237,Z,.476,.13,.498,0xf7e1bc,[0,yaw,0])
   if(i%4===1){
    cyl(X,h+.234,Z,.206,.524,0xcdb398,0,.188,8)
    cyl(X,h+.73,Z,.236,.146,0xffe7be,0,.24,8)
    orb(X,h+.93,Z,.182,.148,.182,0xe3af56)
   }
  }
 }
 for(let [x,z,s] of [[-6.12,5.483,.39],[-6.705,5.294,.241],[2.76,3.327,.44],[3.506,3.03,.354],[3.91,3.56,.222],[6.63,5.05,.293],[6.82,5.7,.216]]){
  const a=x*1.85
  let g=new T.CylinderGeometry(s,s,.048,20,1,false,a,tau-.54)
  geom(g,v(x,-.471,z),unit,x>3.5?0x6baf39:0x80bf35)
  if(s>.33){
   for(let i=0;i<7;i++)orb(x+.096*sin(i*.897),-.391,z+.096*cos(i*.897),.057,.069,.108,0xfffcde,[.33,i*.897,.04])
   orb(x,-.328,z,.069,.057,.069,0xffbb2e)
  }
 }
 seed=saveSeed
}
function ground(kind=0){
 if(kind===0)publicQuay()
 draw(new T.PlaneGeometry(85,85).rotateX(-PI/2),`varying vec3 W;void main(){W=position;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec3 W;uniform float kind;
 void main(){
  vec2 p=W.xz,q=p+vec2(0.,3.8);
  float d=length(q),a=atan(q.y,q.x);
  float pix=max(length(dFdx(p)),length(dFdy(p)));
  float fine=1.-smoothstep(.032,.183,pix);
  float fleck=(noise(p*3.1)-.5)*.048+(noise(p*21.)-.5)*.028*fine;
  float occ=shade(p)*(.59+.41*sunOcclusion(W));
  vec3 raw=vec3(.963,.869,.717);
  if(kind==0.||kind==2.){
   // A broad paint-fill rather than a procedural grid. The tiny oval
   // scuffs are grouped on the road, not spread evenly over every surface.
   bool square=kind==0.;
   float lip=2.16-.43*sin(.46*p.x)+1.34*smoothstep(2.47,4.19,-p.x)+.162*cos(1.6*p.x);
   if(square&&p.y>lip&&p.y<8.79&&abs(p.x)<9.66)discard;
   float n=noise(.51*p)+.183*noise(p*2.);
   vec3 field=mix(vec3(.475,.747,.254),vec3(.673,.848,.301),smoothstep(.481,.65,n));
   vec3 dust=square?vec3(.951,.744,.397):vec3(.979,.832,.581);
   float lawn=square?min(6.14+.551*sin(p.x*.7)-d,8.84-abs(p.x)):5.29-abs(p.y-.86+.73*sin(.448*p.x));
   if(square){
    lawn=max(lawn,2.44-abs(p.x+1.29+.198*(p.y-2.25)));
    lawn=max(lawn,1.77-abs(p.y+4.73+.33*sin(.89*p.x)));
    lawn=max(lawn,1.84-abs(p.x+.31*sin(.57*p.y)));
   }else lawn=max(lawn,2.56-abs(p.x-.31*sin(.76*p.y)));
   lawn+=1.21*(n-.498);
   vec2 cell=p*vec2(.977,1.49)+.15*noise(p);
   vec2 g=floor(cell);float k=hash(g);
   vec2 bump=fract(cell)-vec2(.26+.48*k,.265+.47*hash(g+3.));
   float mark=length(bump*vec2(.89,1.21));
   dust*=.987+.038*smoothstep(.375,.747,n);
   dust+=vec3(.063,.079,.078)*(1.-smoothstep(.109,.151+pix,mark))*step(.72,k);
   dust-=vec3(.087,.073,.067)*(1.-smoothstep(.019,.061+pix,length(bump+vec2(.164,.089))))*step(.52,k);
   field*=.876+.124*smoothstep(.01,.19,-lawn);
   raw=mix(field,dust,smoothstep(-.046,.046,lawn));
   raw*=1.-.189*(1.-smoothstep(.027,.135+pix,abs(lawn)));
   if(square){
    float band=abs(d-3.16);
    raw=mix(raw,mix(vec3(.714,.576,.367),vec3(.997,.886,.619),smoothstep(.024,.072,abs(sin(11.*a)))),1.-smoothstep(.22,.26,band));
    raw*=1.-.18*(1.-smoothstep(.118,.287,abs(lip-p.y)))*step(abs(p.x),9.66);
   }
  }else if(kind==1.){
   vec2 uv=p*.827,f=abs(fract(uv)-.5);
   float chess=mod(floor(uv.x)+floor(uv.y),2.);
   float seam=.5-max(f.x,f.y),id=hash(floor(uv));
   raw=mix(vec3(.998,.942,.828),vec3(.237,.32,.431),chess);
   raw*=.98+.045*id-.13*(1.-smoothstep(.002,.027,seam))*fine;
   float tip=dot(abs(fract(uv+.5)-.5),vec2(1.));
   raw=mix(raw,vec3(.99,.807,.579),fine*(1.-smoothstep(.045,.061,tip)));
   // Mirror the chandelier and columns in the glazed chessboard. Rather
   // than render the entire room a second time, intersect the reflected
   // sightline with their fixed-height planes. The reflection slides with
   // the observer. The joints and camera footprint break up its edges.
   vec3 V=normalize(cameraPosition-W);
   vec2 slope=V.xz/max(V.y,.12);
   vec2 look=p-slope*8.016;
   float dist=length(look-vec2(0.,-3.));
   float flame=night+.73*dusk+.29*dawn;
   float wet=(.11+.18*flame)*(1.-.39*chess);
   float glow=exp(-1.69*abs(dist-1.75))*(.7+.3*cos(10.*atan(look.x,look.y+3.)));
   vec2 wall=p-slope*3.73;
   wall=vec2(abs(wall.x)-6.34,mod(wall.y+3.1,4.2)-2.1);
   glow+=.54*exp(-1.54*dot(wall,wall));
   raw+=vec3(1.,.667,.211)*wet*glow;
   raw+=vec3(.126,.141,.141)*pow(clamp(1.-V.y,0.,1.),4.)*(.35+.49*id);
   raw*=1.-.13*smoothstep(4.,8.,abs(p.x));
   occ=.37+.63*shade(p);
  }else if(kind==3.){
   float fineSnow=noise(p*25.);
   raw=mix(vec3(.713,.845,.963),vec3(1.,1.042,1.08),noise(p*.57)*.38+.596);
   float lane=p.x-1.2*sin(.49*p.y-.7);
   float ski=abs(abs(lane+.69)-.225);
   raw-=vec3(.133,.094,.045)*(1.-smoothstep(.023,.062,ski))*(1.-smoothstep(4.,7.8,abs(p.y)));
   float id=floor((p.y+.35)/.7);
   vec2 boot=vec2(p.x+.74+.15*id+sin(id*.69)*.27+.125*(mod(id,2.)*2.-1.),p.y-.7*id);
   float stepD=length(boot*vec2(12.,6.5));
   float foot=(1.-smoothstep(.76,1.,stepD))*(1.-smoothstep(6.,8.,abs(id)));
   raw-=vec3(.16,.103,.037)*foot;
   raw+=.021*fineSnow;
   float spark=pow(max(0.,dot(normalize(cameraPosition-W),normalize(vec3(-.4,.5,.95)))),8.);
   raw+=.123*spark*step(.876,hash(floor(p*35.)))*fine;
   occ=.358+.642*occ;
  }
  vec3 c=raw*(.998+fleck)*mix(vec3(.628,.698,.809),vec3(1.012,1.004,.984),occ);
  gl_FragColor=vec4(atmosphere(light(c),W),1.);
 }`,{kind:{value:kind}})
}

function fountain(x,z){
 block(x,z,2.92);shade(x,z,3.68,3.6,.91)
 // Stepped plinth, alternating inlaid stones, scallops & gilded water lip.
 for(let [y,R,b,h,c] of [[0,2.81,2.74,.14,0xa77358],[.14,2.73,2.65,.15,sand],[.29,2.56,2.57,.31,0x238fa0],[.59,2.59,2.69,.135,chalk],[.72,2.46,2.46,.04,0x26bee1],[.75,.678,.374,.73,0x97c3b4],[1.42,.84,1.2,.21,stone],[1.64,1.23,1.24,.083,gilt],[1.73,1.14,1.14,.033,0x80f6ff],[1.7,.32,.15,.64,stone]])cyl(x,y,z,R,h,c,0,b,56)
 for(let [y,R,w,c] of [[.745,2.594,.117,chalk],[.275,2.64,.036,gilt],[.571,2.59,.042,gilt],[1.685,1.22,.045,0xffdc71],[1.34,.55,.062,brass]])
  rim(x,y,z,R,w,c,5)
 for(let i=0;i<24;i++){
  let a=tau*i/24,u=sin(a),w=cos(a)
  orb(x+2.57*u,.426,z+2.57*w,.17,.128,.08,i%2?0xffefac:gilt,[0,a,.03],i%2?0:5)
  orb(x+.817*u,1.518,z+.817*w,.14,.11,.295,i%2?0xf7c882:0xffe9b6,[0,a,.08])
  pole(v(x+.686*u,.767,z+.686*w),v(x+.394*u,1.41,z+.394*w),.077,.046,i%2?0xffecbf:0xf8ce80,6)
  if(i%2===0){
   const f=a+.12
   box(x+2.59*sin(f),.848,z+2.59*cos(f),.029,.021,.194,sand,[0,f,0])
  }
 }
 for(const [h,w] of [[.803,.696],[.905,.659],[1.279,.486]])rim(x,h,z,w,.051,0xe6a930,5)
 townLathe(x,1.309,z,[[0,.459],[.05,.69],[.134,.922],[.291,1.177],[.358,1.237],[.391,1.22],[.413,1.18]],96,
  (p,n)=>mix(0x208792,0x72ccab,clamp(.51+.4*n.y+.14*sin(12*Math.atan2(p.z,p.x)))),0,
  (a,r,h)=>[r*(1+.033*sin(12*a)),h+.07*cos(12*a)])
 // Celebrate the water with a row of softly scalloped lily leaves, not cut gems.
 for(let i=0;i<12;i++){
  const a=i*PI/6+.109
  for(let j of [-1,1]){
   let t=a+j*.063
   orb(x+2.611*sin(t),.427,z+2.611*cos(t),.166,.057,.051,0xfff5c9,[0,t,j*.45,'YXZ'])
  }
 }
 let water=draw(new T.CircleGeometry(2.48,72).rotateX(-PI/2),`varying vec2 p;varying vec3 W;void main(){p=position.xz;W=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec2 p;varying vec3 W;
 void main(){
  float t=time*1.3,r=length(p),a=atan(p.y,p.x);
  float u=floor(a*1.909859+.5),k=mod(u,2.);
  vec2 hit=vec2(cos(u*.523599),sin(u*.523599))*(2.24-.31*k);
  float d=length(p-hit);
  float wash=noise(p*6.+sin(p*5.+t));
  float f=wash*.32+sin(17.*r-4.*t)*.035+cos(35.*d-7.6*t)*.1*exp(-d*2.);
  vec3 c=mix(vec3(.048,.418,.685),vec3(.37,.926,.956),.19*r+f);
  c+=vec3(.52)*smoothstep(.6,.775,noise(4.*p+f))+.31*exp(-d*10.);
  c+=.42*pow(max(0.,sin(d*30.-t*6.+.15*wash)),5.)*exp(-4.*d);
  c*=.92-.31*smoothstep(2.29,2.5,r);
  c+=vec3(.27,.34,.37)*smoothstep(.14,.73,1.-abs(normalize(W-cameraPosition).y))*.76;
  // Underwater lamps light the twelve impacts in the evening. A long
  // amber streak crosses the basin in one direction at dawn, the other
  // at sunset. The morning pool is quietest.
  float lit=night+.43*dusk+.21*dawn;
  vec2 spark=vec2(p.x+.09*sin(18.*p.y-t)+1.26*(dusk-dawn),p.y);
  c+=vec3(1.,.75,.32)*(.43*dusk+.38*dawn)*exp(-abs(spark.x)*5.);
  vec3 beam=vec3(.032,.426,.617)*(.41+.36*f+1.1*exp(-4.*d));
  gl_FragColor=vec4(atmosphere(light(c)+vec3(.0,.033,.049)+lit*beam,W),1.);
 }`)
 water.position.set(x,.783,z)
 const pos=[],data=[],strands=[],dirs=[],jetPhase=[],jetTris=[]
 for(let j=0;j<12;j++){
  let a=j*PI/6,len=j%2?1.93:2.24
  let u=cos(a),w=sin(a),y=j%2?2.12:2.35
  let p0=v(x+.66*u,1.78,z+.66*w),p1=v(x+len*u,.798,z+len*w)
  pole(v(x+.59*u,1.674,z+.59*w),p0,.071,.093,gilt,9,5)
  let arc=new T.QuadraticBezierCurve3(p0,v(x+(1.19+.13*(j%2))*u,y+.32,z+(1.19+.13*(j%2))*w),p1)
  const geo=new T.TubeGeometry(arc,21,.032,6,false),first=strands.length/3
  strands.push(...geo.attributes.position.array);dirs.push(...geo.attributes.normal.array)
  for(const n of geo.index.array)jetTris.push(first+n)
  for(let n=0;n<geo.attributes.position.count;n++)jetPhase.push(geo.attributes.uv.getX(n),a)
  geo.dispose()
  for(let i=0;i<32;i++){
   pos.push(x,z,a)
   data.push(j%2,r(),r(),i>17?1:0)
  }
 }
 // A single animated glass skin for all twelve jets. Lighter streaks
 // travel along arc length; the ends pinch just before the spray breaks.
 const jets=new T.BufferGeometry()
 attr(jets,'position',strands,3);attr(jets,'normal',dirs,3)
 attr(jets,'along',jetPhase,2);jets.setIndex(jetTris)
 draw(jets,`
  attribute vec2 along;
  varying vec3 W,B;varying float streak;
  void main(){
   B=normal;
   float t=along.x;
   streak=sin(32.*t-9.71*time+along.y*2.);
   W=position+normal*(.004*streak-.012*t*t);
   gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
  }`,`
  varying vec3 W,B;varying float streak;
  void main(){
   vec3 n=normalize(B),view=normalize(cameraPosition-W);
   float rim=1.-clamp(abs(dot(view,n)),0.,1.);
   float glint=.75*rim+.35*smoothstep(.68,.97,streak)+.16*max(0.,n.y);
   vec3 water=mix(vec3(.112,.619,.811),vec3(.871,1.,1.),glint);
   water=mix(water,vec3(1.,.857,.488),.27*glint*(dusk+.56*dawn));
   water+=vec3(.04,.197,.191)*night;
   gl_FragColor=vec4(atmosphere(water,W),.67+.31*glint);
  }`,{},{transparent:true,side:T.FrontSide,depthWrite:false})
 let g=new T.BufferGeometry()
 attr(g,'position',pos,3);attr(g,'phase',data,4)
 let m=new T.Points(g,new T.ShaderMaterial({uniforms:{...shared,scale:pointScale},transparent:true,depthWrite:false,
 vertexShader:`uniform float time,scale;attribute vec4 phase;varying float opacity;
 void main(){
  float k=phase.x,t=fract(time*(.89+phase.z*.42)+phase.y),a=position.z;
  float end=2.24-.31*k,b=t*(1.-t),dy=1.78*(1.-t)*(1.-t)+.798*t*t+(2.67-.23*k)*2.*b;
  float dr=.66*(1.-t)*(1.-t)+end*t*t+(1.19+.13*k)*2.*b;
  float s=.074;
  if(phase.w>.5){
   dr=end+(phase.z-.5)*t*.77;dy=.79+b*(.36+phase.z*.61);a+=sin(phase.y*36.)*.085*t;
   s=.026+phase.z*.058;
  }else a+=(phase.z-.5)*.038*t;
  vec3 p=vec3(position.x+cos(a)*dr,dy,position.y+sin(a)*dr);
  opacity=.38+.61*sin(3.141592*t);
  vec4 mv=viewMatrix*vec4(p,1.);
  gl_PointSize=clamp(scale*s/max(-mv.z,.15),1.,17.);gl_Position=projectionMatrix*mv;
 }`,fragmentShader:`uniform float night,dawn,dusk;varying float opacity;
 void main(){float d=length(gl_PointCoord-.5);vec3 mist=mix(vec3(.88,.997,1.),vec3(.39,.903,1.),night);
  mist=mix(mist,vec3(1.,.825,.589),.67*dusk+.29*dawn);
  gl_FragColor=vec4(mist,opacity*(1.-smoothstep(.18,.49,d)));}`}))
 m.frustumCulled=false;scene.add(m)
 // A second stone rim, cut brass drain grilles and enamel droplet
 // medallions. They occupy the original plinth, not the walkable route.
 townLathe(x,.083,z,[[0,2.802],[.03,2.834],[.082,2.83],[.116,2.742]],72,0xbe803b)
 for(let k=0;k<12;k++){
  const a=k*PI/6,s=sin(a),c=cos(a),X=x+2.618*s,Z=z+2.618*c
  geom(pebble,v(X,.431,Z),v(.158,.168,.081),0x1b637d,[0,a,0])
  geom(pebble,v(X+.043*s,.453,Z+.043*c),v(.092,.086,.071),0xffeb90,[0,a,0],5)
  for(let j of [-1,0,1]){
   let w=a+.263+j*.032
   box(x+2.734*sin(w),.211,z+2.734*cos(w),.036,.067,.063,0x91502e,[0,w,.03])
  }
 }
 heart(x,2.76,z,.62,gilt,5);heart(x,2.76,z+.16,.477,0xd82a11);heart(x,2.76,z+.252,.302,0xff5533)
 orb(x-.124,2.94,z+.358,.084,.044,.024,white,null,2)
 for(let j of [-1,1])for(let i=0;i<4;i++){
  orb(x+j*(.644+.072*i),2.49+i*.132,z,.36+i*.065,.105,.123,0xffecb0,[0,0,j*(.13+i*.17)])
  orb(x+j*(.646+.075*i),2.523+i*.132,z+.046,.332+i*.065,.084,.106,chalk,[0,0,j*(.13+i*.17)])
 }
 cyl(x,2.16,z,.34,.12,gilt,5)
 action('许愿',x,1.8,z,'wish',wish,2.68)
}

function oldPost(x,z){
 // Enamel pillar mail box, a small news bulletin and a bundle of papers.
 shade(x,z,1.371,1.05,.78)
 block(x,z,.755)
 for(let [y,R,h,c,b] of [[0,.453,.119,0x623449,.426],[.113,.373,.185,0x933344,.341],[.284,.335,.909,0xd63e19,.339],[1.184,.401,.11,0x8b2616,.432],[1.289,.42,.613,0xda3113,.434],[1.853,.523,.129,0xa62212,.514],[1.961,.492,.083,0xe82b0c,.435]])cyl(x,y,z,R,h,c,0,b,21)
 orb(x,2.016,z,.419,.261,.406,0xec3823)
 cyl(x,2.16,z,.082,.228,0x9c2745)
 orb(x,2.413,z,.115,.141,.129,gilt,null,5)
 for(let y of [.311,1.221,1.898])rim(x,y,z,y<1?.333:y<1.8?.412:.515,.022,0xffac3b,5)
 townPanel(x,1.568,z+.413,.592,.154,.117,.073,0x582b35)
 townPanel(x,1.672,z+.453,.604,.061,.165,.023,0xf85528)
 townPanel(x,.799,z+.348,.441,.307,.074,.052,0xffdf9f)
 // The lip projects over the opening, with the beveled edge of an
 // envelope just visible below it and two diagonal folds in the enamel.
 townPanel(x-.043,1.538,z+.487,.355,.077,.019,.01,0xffedc9,0,[0,0,.066])
 for(let j of [-1,1])beam(v(x+j*.183,.688,z+.391),v(x,.817,z+.399),.016,.017,0xc65a24)
 geom(pebble,v(x,.779,z+.406),v(.059,.052,.029),0xb52c15)
 for(let j of [-1,1])beam(v(x+j*.186,.919,z+.392),v(x,.786,z+.402),.029,.029,red)
 // Winged envelope and little fresh sprout crown the letter box.
 for(let j of [-1,1])for(let k=0;k<3;k++){
  orb(x+j*(.439+.036*k),1.486+.135*k,z-.123,.196+.055*k,.092,.087,0xffedd0,[0,0,j*(.109+.18*k)])
 }
 townSprout(x,2.389,z,.478)
 let X=x-1.405
 for(let j of [-1,1]){
  cyl(X+j*.537,0,z,.067,2.215,wood,0,.081,8)
  orb(X+j*.537,2.221,z,.114,.101,.107,gilt)
 }
 townPanel(X,1.512,z,1.529,1.701,.134,.114,trim)
 townPanel(X,1.542,z+.094,1.422,1.586,.076,.092,0xffcd73)
 townPanel(X,1.482,z+.154,1.25,1.391,.045,.056,0xfff0c4)
 townInk('摩尔时报',X,2.007,z+.189,1.263,.406,'#ab473e',null)
 box(X,1.805,z+.187,1.106,.023,.028,red)
 for(let i=0;i<6;i++){
  box(X-.259,1.696-i*.091,z+.2,.543-.067*(i%3),.034,.016,0x88594a)
  if(i>3)box(X+.296,1.684-i*.099,z+.199,.432-.042*(i%3),.038,.014,0x92604a)
 }
 box(X+.295,1.565,z+.19,.446,.371,.028,0x64a9b2)
 star(X+.265,1.565,z+.215,.176,gold,5)
 for(let i=0;i<4;i++)box(X,.989-i*.048,z+.199,1.09-.039*i,.022,.017,0xb2684e)
 // The day's edition is tied up under the noticeboard. The stack
 // dwindles through the afternoon. A folded copy stays under the string.
 const bundle=townMobile(()=>{
  for(let k=0;k<5;k++){
   box(0,.075+.127*k,0,.929,.117,.538,k%2?0xffebaf:0xfff1c9,[0,.033*sin(k*6.7),0])
   box(-.043,.097+.127*k,.264,.741,.018,.025,0xac7951)
  }
  for(const a of [-1,1]){
   box(.247*a,.329,.289,.047,.642,.043,0x8b4923)
   box(.247*a,.654,0,.047,.034,.608,0xa5612f)
  }
  for(let j=-1;j<=1;j++)box(0,.656,j*.085,.333,.023,.031,0xb77238)
 })
 bundle.position.set(X,.049,z+.177)
 updates.push(()=>bundle.scale.y=.76+.23*dawn.value-.46*dusk.value-.59*night.value)
 shade(X,z,1.036,.61,.81);block(X,z,.807)
}
function squareKiosk(x,z,ice){
 const start=P.length,turn=ice?-.721:-.528
 const hue=ice?0x4792af:0x499358,e=ice?0x235b8a:0x146344
 shade(x,z,2.239,1.802,.87,-turn);block(x,z,1.764)
 townPanel(x,1.702,z,2.804,3.32,1.72,.307,hue)
 townPanel(x,1.97,z+.887,2.611,1.751,.127,.19,0xffd768)
 townPanel(x,1.97,z+.975,2.423,1.511,.094,.156,ice?0x87542f:0xbb8051,6)
 let Z=z+1.029
 // Scalloped cotton valance and chalkboard menus above the counter.
 for(let i=-4;i<=4;i++){
  let X=x+i*.293,h=i%2===0?ivory:(ice?0x2b81bd:0xe64a3e)
  box(X,2.657,Z+.199,.294,.098,.482,h,[.227,0,0],7)
  orb(X,2.55,Z+.417,.149,.17,.054,h,null,7)
 }
 for(let j of [-1,1]){
  let u=x+j*.591
  box(u,2.103,Z+.013,.892,.497,.065,0xd69253,null,6)
  box(u,2.103,Z+.061,.827,.42,.039,0x305558)
  for(let k=0;k<3;k++){
   box(u-.121,2.238-k*.129,Z+.086,.432+.061*sin(k+j),.031,.018,k>0?ivory:0xffd952)
   box(u+.274,2.238-k*.129,Z+.086,.139,.027,.018,0xffecbc)
  }
 }
 for(let j of [-1,1]){
  cyl(x+j*1.225,.054,Z,.078,3.01,0xffe4a6)
  for(let n=0;n<7;n++)orb(x+j*1.229,1.344+n*.232,Z+.061,.056,.061,.048,0xffdf6e,null,2)
 }
 townPanel(x,1.209,Z,3.096,.201,.639,.077,0xffebbe)
 for(let i=-3;i<=3;i++){
  let u=x+i*.347
  box(u,.702,Z,.34,.806,.12,i%2?hue:chalk)
  if(ice){
   cyl(u,1.298,Z,.042,.325,0xffb855,0,.135,9)
   orb(u,1.666,Z,.141,.154,.134,[0xe44623,0xfffbdc,0xf3a52d,0x88b854][(i+3)%4])
  }else{
   cyl(u,1.301,Z,.097,.216,red,0,.127,8)
   for(let j=-1;j<=1;j++)box(u+j*.06,1.578,Z,.057,.263+.056*sin(i+j),.064,gold,[0,0,-j*.186])
  }
 }
 townPanel(x,3.232,Z-.123,3.146,1.027,.253,.417,0xffdf9a)
 townPanel(x,3.21,Z,3.034,.931,.238,.394,e)
 for(let j of [-1,1]){
  let xx=x+j*1.297
  orb(xx,3.227,Z+.129,.068,.064,.058,gold,null,5)
  townFlower(xx,1.177,Z+.316,.689,ice?0xffcb38:0xffeb99)
 }
 let sign=townInk(ice?'冰淇淋':'薯条屋',x,3.222,Z+.128,2.629,.961,ice?'#fff3d9':'#fff3ae',ice?'#113447':'#732934')
 if(ice){
  cyl(x,3.386,z+.068,.344,1.095,0xd4853c,0,.849,22)
  for(let i=0;i<5;i++)rim(x,3.69+i*.197,z+.068,.507+i*.088,.04,ivory)
  for(let i=0;i<4;i++)orb(x+.065*i,4.46+i*.237,z+.094,.922-.142*i,.386,.859-.127*i,i%2?0xffce65:0xfff2dc)
  orb(x+.265,5.447,z+.075,.24,.243,.23,red)
  curve([[x+.24,5.55,z+.076],[x+.423,5.764,z+.086],[x+.585,5.755,z+.118]],.039,.026,0x588035,8,4)
 }else{
  for(let i=-4;i<=4;i++){
   let g=.175*sin(i*5.86),u=x+i*.246,p=3.527+.065*cos(i*3.57)
   box(u,p+.666,z+.296,.185,1.945+g,.269,i%2?0xff9924:0xffcd49,[0,0,-i*.091])
  }
  poly([[-.796,0],[.796,0],[1.104,1.096],[.598,.827],[0,.723],[-.57,.842],[-1.116,1.111]],red,z+.593,.21,0,x,3.609)
  star(x,4.002,z+.811,.315,gold)
 }
 townTurn(start,x,z,turn,sign)
}
function plazaBalloon(x,y,z){
 // Tethered canvas gas bag with scallop panels, bridle, basket & trim.
 let m=townMobile(()=>{
  const r1=1.113
  for(let i=0;i<12;i++){
   let g=new T.SphereGeometry(1,4,14,i*PI/6,PI/6,0,PI*.887),p=g.attributes.position
   for(let j=0;j<p.count;j++){
    let f=p.getY(j),k=.984+.12*f+.033*sin(PI*(j%5)/4)
    p.setXYZ(j,p.getX(j)*k,p.getY(j),p.getZ(j)*k)
   }
   g.computeVertexNormals()
   geom(g,v(0,0,0),v(r1,1.382,r1),[0xce2419,0xffe5a1,0xf68b42,0xffedc7][i%4])
   let a=tau*i/12
   pole(v(.341*cos(a),-1.271,.341*sin(a)),v(.224*cos(a),-1.861,.224*sin(a)),.017,.016,wood,5)
  }
  cyl(0,-1.357,0,.294,.124,gilt,5,.37,16)
  cyl(0,-2.188,0,.241,.361,0xc8863c,0,.309,12)
  for(let t=0;t<3;t++)cyl(0,-2.161+t*.147,0,.269+.029*t,.048,ivory,0,.274+.029*t,13)
  orb(0,1.343,0,.172,.111,.172,brass)
  heart(0,.07,1.113,.49,0xffdc79,5)
  heart(0,.098,1.223,.384,0xd32915)
  orb(-.13,.201,1.358,.076,.047,.026,0xfffbce,null,2)
 })
 m.position.set(x,y,z)
 // Early flight above the roofs, then the evening descent. The roofline
 // stays clear at each of the four walk-in cameras.
 updates.push(t=>{
  m.position.y=y+.19*sin(t*.77+x)+1.23*dawn.value-1.1*dusk.value-1.95*night.value
  m.position.x=x+.09*sin(t*.51)-.71*night.value+.34*dawn.value
  m.rotation.z=.061*sin(t*.95+z);m.rotation.y=.154*sin(t*.28)
 })
}
function plaza(){
 // Village deed: paper, oak & slate. The plaza is a civic courtyard. The
 // castle is across it, beyond a walk-through clock, not its entire facade.
 ground();fountain(0,-3.8)
 const creamWall=0xffedbe, brick=0xac422c,teak=0x79452a,lead=0x40546d
 // A low limestone passage. The negative space through it is real: the
 // distant keep and rising lane remain visible from the fountain.
 const z=-11.96
 for(let j of [-1,1]){
  const X=j*1.936
  box(X,1.425,z-.95,.993,2.869,2.11,0x948a70)
  for(let k=0;k<6;k++){
   const u=X+.031*j*(k%2)
   box(u,.245+.465*k,z-.9,.944+(k%2)*.068,.449,2.23,k%3===2?0xd0bf9a:0xedd5ae)
  }
  for(const y of [.21,2.79])box(X,y,z-.892,1.143,.28,2.39,0xf8e4bd)
  // Pair of little roadside bollards, outside the walking limit.
  cyl(j*2.46,0,-10.483,.52,.172,0xa5966a,0,.484,8)
  cyl(j*2.46,.159,-10.483,.372,.39,0xd6ba88,0,.339,8)
  orb(j*2.46,.661,-10.483,.367,.27,.367,creamWall)
  block(j*2.46,-10.483,.66)
  shade(X,z,.98,1.61,.689)
 }
 const arch=(r,a)=>[r*cos(a),2.751+r*sin(a)]
 for(let i=0;i<13;i++){
  const a=i*PI/13+.002,b=(i+1)*PI/13-.002
  const R=i===6?2.363:2.22
  poly([arch(1.48,a),arch(R,a),arch(R,b),arch(1.48,b)],i===6?0xf5b455:i%2?0xffebc2:0xe5c798,z-1.91,i===6?2.39:2.21)
 }
 // A timber saddle carries the enamel clock. Its hour and minute hands
 // follow the four existing light phases, also while the player is walking.
 const Y=5.208,Z=z+.463
 poly([[-2.393,2.83],[-2.393,4.34],[-1.31,4.34],[0,6.59],[1.31,4.34],[2.393,4.34],[2.393,2.83],
    ...Array.from({length:21},(_,i)=>arch(1.575,PI*i/20))],0xdaaa6a,z-1.987,2.033)
 for(const j of [-1,1]){
  beam(v(0,6.811,z-.795),v(1.537*j,4.251,z-.795),.229,2.77,0x44625d)
  beam(v(0,6.841,z+.585),v(1.537*j,4.28,z+.585),.115,.126,0xe7c68c)
 }
 for(let [w,d,c] of [[1.361,0,0x70432a],[1.266,.123,0xe6a238],[1.155,.176,lead],[1.028,.226,0xffedad]]){
  pole(v(0,Y,Z-.66),v(0,Y,Z+d),w,w,c,40,d>.2?2:0)
 }
 for(let i=0;i<12;i++){
  let a=i*PI/6
  box(.864*sin(a),Y+.864*cos(a),Z+.264,i%3?.064:.116,i%3?.108:.2,.049,lead,[0,0,-a])
 }
 const hands=[.824,.557].map((len,i)=>{
  const m=townMobile(()=>{
   const w=i?.069:.048
   poly([[-w,-.136],[-w,len*.749],[-.114,len*.696],[0,len],[.114,len*.696],[w,len*.749],[w,-.136]],lead,0,.033)
  })
  m.position.set(0,Y,Z+.301+.054*i);return m
 })
 updates.push(()=>{
  let m=10+10*dawn.value+25*dusk.value+35*night.value
  hands[0].rotation.z=-m*PI/30
  hands[1].rotation.z=-(10-4*dawn.value-5*dusk.value+m/60)*PI/6
 })
 orb(0,Y,Z+.404,.112,.112,.067,brick)
 // A glimpse of red gate and small, blue-roofed keeps far up the lane.
 box(0,1.769,-17.451,6.945,3.581,2.72,0xe8be76)
 for(let j of [-1,1])townTurret(j*2.89,-17.519,.814,3.841+j*.21,1.974,0x367ba8,false)
 for(let k=0;k<9;k++)box((k-4)*.822,3.781,-16.202,.58,.592,.581,0xf7db9b)
 windowAt(.031,.04,-16.084,2.743,3.415,true)
 for(let k=0;k<5;k++)box(0,.021,-11.875-k,2.492+.236*cos(k),.079,.921,k%2?0xe0c192:0xf3d6a2,[0,.057*sin(k),0])
 // Village watch. A stair and broad stone landing carry a stepped timber
 // gable with a tall blue enamel shield; the thumb of the roof bends down.
 {
  const x=-7.235,z=-11.457,S=P.length,w=7.01,d=4.643
  box(x,2.218,z-d/2,w,4.421,d,creamWall)
  for(let j=0;j<4;j++){
   box(x,.117+j*.187,z+.889-j*.354,3.322-.092*j,.202,.982,0xb2a98e)
   box(x,.199+j*.187,z+1.367-j*.354,3.349-.092*j,.076,.095,0xe4d8b8)
  }
  for(let k=0;k<3;k++)for(let i=-4;i<=4;i++)
   box(x+.753*i,.176+k*.31,z+.05,.732,.313,.231,(i+k)%2?0xada28a:0xc8b596)
  for(let j of [-1,1]){
   townGlass(x+j*2.287,1.488,z+.086,.92,1.999,0x855037,0x5997bd)
   box(x+j*3.362,2.479,z+.055,.198,3.914,.26,teak)
   beam(v(x+j*1.96,.332,z+1.26),v(x+j*1.96,.841,z-.013),.132,.172,lead)
   for(const k of [0,1])cyl(x+j*1.96,.042+.403*k,z+1.32-k*1.21,.108,.356,lead)
  }
  townDoor(x,.832,z+.079,2.322,2.68,teak,0xaa5533)
  // Tile courses drawn across a shallow pitched roof, not another hemisphere.
  const h=4.026
  poly([[x-w*.5,h],[x-.18,6.618],[x+w*.5,h]],0xe27442,z-d,d+.044)
  for(let j of [-1,1]){
   for(let k=0;k<6;k++){
    const pt=f=>v(x-.177+j*(3.94+.177*j)*f,6.729-2.527*f-.181*sin(f*PI),z-2.079)
    beam(pt(k/6),pt((k+1.129)/6),.232,5.821,k%2?0xb83c25:0xd45032)
   }
   beam(v(x-.179,6.824,z+.822),v(x+3.932*j,4.036,z+.822),.192,.221,teak)
  }
  box(x-.183,6.84,z-2.072,.393,.222,5.96,0xff9b5e)
  const shield=[[-1.271,.886],[0,1.145],[1.271,.886],[1.14,-.025],[.779,-.597],[0,-1.059],[-.779,-.597],[-1.14,-.025]]
  for(const [s,b,c] of [[1,0,0x6b3727],[.914,.107,0xffbf36],[.752,.167,0x245590]])
   poly(shield.map(([u,y])=>[u*s,y*s]),c,z+.633+b,.195,0,x,4.72)
  star(x,4.843,z+1.029,.687,0xffd142)
  for(const j of [-1,1])beam(v(x+1.157*j,3.609,z+.157),v(x+1.157*j,3.609,z+.962),.187,.138,teak)
  townPanel(x,3.599,z+1,3.289,.923,.225,.23,0x135076)
  const sign=townInk('警署',x,3.618,z+1.147,2.434,1.047,'#ffeaa6','#203a55')
  townTurn(S,x,z,.238,sign)
  shade(x,z,5.036,2.227,.7)
 }
 // Low first-aid lodge. A blue-green observation lantern looks toward the hills,
 // the octagonal bay and the ward fold toward the lane.
 {
  const x=6.812,z=-12.354,S=P.length
  box(x,1.944,z-2.34,6.982,3.912,4.762,0xfff4d9)
  for(const j of [-1,1]){
   const X=x+j*2.571
   townGlass(X,.875,z+.117,1.014,2.047,0x336b78,0x8dd9ea)
   for(let t=0;t<3;t++){
    box(X+.564*(j>0?1:-1),3.171+.189*t,z+.122,.573-.072*t,.103,.155,0x4897a1)
   }
  }
  for(let [y,h,c] of [[.14,.28,0x658697],[.393,.182,0xacccd0],[3.728,.336,0x3e8492],[3.95,.184,0xfffcde]])
   townPanel(x,y,z-2.271,7.331,h,4.956,.12,c)
  for(const j of [-1,1]){
   for(let i=0;i<5;i++){
    const t=i/5,span=5.076-2.322*t
    const a=v(x-3.68+1.184*t,3.999+1.68*t,z-2.301+j*span*.5)
    const b=v(x+3.68-1.184*t,3.999+1.68*t,z-2.301+j*span*.5)
    beam(a,b,.275,.685,j>0?(i%2?0x5db7ad:0x469d99):0x38878d)
   }
  }
  // Closed roof under rolled painted ribs, with a projecting porch over it.
  const lid=new T.CylinderGeometry(3.311,5.07,1.526,4,1,false,PI/4)
  geom(lid,v(x,4.635,z-2.292),v(1.058,1,.72),0x418c90)
  box(x,5.432,z-2.291,5.038,.188,3.394,0x4bb3a9)
  poly([[-1.744,0],[1.744,0],[1.746,3.662],[.214,5.561],[-.204,5.561],[-1.744,3.662]],0xfbf0ca,z-.323,1.412,0,x)
  for(const j of [-1,1]){
   beam(v(x,5.704,z+.384),v(x+2.025*j,3.642,z+.384),.232,2.181,0x286473)
   box(x+1.549*j,1.853,z+1.111,.196,3.841,.205,0x74aaa5)
  }
  const lintel=z+1.208
  townPanel(x,1.501,lintel,2.579,2.949,.173,.174,0x1a4d50)
  for(const j of [-1,1]){
   const u=x+j*.561
   townPanel(u,1.455,lintel+.136,1.086,2.715,.119,.095,0x36a293)
   townPanel(u,1.984,lintel+.229,.828,1.199,.082,.151,0x94dbed,8)
   townPanel(u,.674,lintel+.214,.818,.919,.071,.057,0x237969)
   for(let k=0;k<3;k++)box(u,.469+.162*k,lintel+.262,.617,.066,.053,0x59b6aa)
   box(u,1.963,lintel+.288,.887,.074,.071,0xc3edf1)
   pole(v(x+j*.233,1.162,lintel+.354),v(x+j*.233,1.501,lintel+.354),.042,.042,0xffda69)
  }
  // The ward ends in an octagonal bay with an open lantern above it.
  const X=x+3.548,B=z-1.363
  cyl(X,.01,B,1.51,3.883,0xf5eedb,0,1.396,8)
  for(const [y,r,h,c,end] of [[0,1.57,.282,0x7092a2,1.57],[3.91,1.68,.19,0x29616b,1.68],[4.09,1.68,1.8,0x398881,.814],[5.89,.881,.09,0x2e6264,.872],[6,.691,1.145,0xffed91,.688],[7.14,.912,.26,0x48978d,.806],[7.38,.811,1.262,0x34857e,.047]])
   cyl(X,y,B,r,h,c,y===6?8:0,end,8)
  for(let i=0;i<8;i++){
   const a=i*PI*.25
   cyl(X+.698*sin(a),5.917,B+.698*cos(a),.069,1.22,0x286370,0,.076,6)
   if(i===0||i===1||i===7){
    const beg=P.length
    townPanel(X,1.871,B+1.416,.674,1.631,.082,.305,0x397476)
    townPanel(X,1.871,B+1.477,.521,1.478,.069,.249,0x89d0e6,8)
    box(X,1.981,B+1.521,.609,.108,.07,0xd7ebd1)
    townTurn(beg,X,B,a)
   }
  }
  orb(X,8.61,B,.171,.195,.171,0xf5bc49)
  heart(x,4.15,z+1.127,.893,0x963f33)
  heart(x,4.154,z+1.28,.792,0xe04424)
  for(let j of [0,1])box(x,4.173,z+1.576,j?.656:.186,j?.186:.656,.075,0xfff9de)
  townPanel(x,3.043,z+1.546,3.255,.783,.181,.201,0x34776c)
  const sign=townInk('爱心医院',x,3.059,z+1.664,3.051,.906,'#fff8ce','#1e544b')
  townTurn(S,x,z,-.186,sign);shade(x,z+.793,4.537,2.462,.76)
 }
 // Postal counter on the former kiosk's exact footing. An envelope flap
 // frames the service window. Below it a stack waits for the afternoon run.
 {
  const x=7.47,z=-6.37,S=P.length
  shade(x,z,2.235,1.851,.808);block(x,z,1.764)
  box(x,1.34,z-.275,2.79,2.677,1.322,0x16715b)
  for(let j of [-1,1]){
   cyl(x+1.282*j,.023,z+.468,.089,2.73,0x783b19)
   beam(v(x,3.849,z-.118),v(x+1.772*j,2.429,z-.118),.206,2.342,0xc13f21)
  }
  poly([[-1.716,0],[0,1.44],[1.716,0]],0xffcb70,z-1.104,1.937,0,x,2.453)
  townPanel(x,1.838,z+.421,2.379,1.416,.189,.103,0x8b572d)
  townPanel(x,1.868,z+.531,2.111,1.203,.045,.073,0xf3d495)
  for(let j of [-1,0,1])box(x+j*.686,1.863,z+.609,.057,1.198,.083,teak)
  for(let k=0;k<3;k++)box(x,1.427+.431*k,z+.624,2.177,.066,.087,teak)
  townPanel(x,1.117,z+.611,3.038,.201,.851,.098,teak)
  for(let k=0;k<4;k++)box(x-.664+.054*sin(k),1.253+.072*k,z+.81,.604,.066,.387,k%2?0xfffbde:0xfcce86,[0,.14*sin(k),0])
  townPanel(x,2.427,z+.959,2.361,.655,.164,.193,0x19513e)
  const sign=townInk('邮局',x,2.427,z+1.05,1.678,.775,'#ffdf6c','#264f30')
  box(x,3.102,z+.919,1.212,.637,.098,0xfff4cc)
  for(let j of [-1,1])beam(v(x+.59*j,3.42,z+.98),v(x,3.076,z+.98),.063,.047,brick)
  townTurn(S,x,z,-.633,sign)
 }
 // The book-swap shelter has a low pitched awning and dog-eared books.
 {
  const x=8.54,z=-2.06,S=P.length
  block(x,z,1.764);shade(x,z,2,1.128,.721)
  box(x,1.018,z-.219,2.552,1.996,.459,teak)
  for(const j of [-1,1])box(x+j*1.241,1.046,z+.018,.176,2.098,.914,0x36675a)
  for(let k=0;k<3;k++){
   box(x,.34+.801*k,z+.076,2.777,.104,1.078,0xad733c)
   if(k===2)break
   for(let i=0;i<(k?8:6);i++){
    const h=.449+.176*cos(7.3*i+5*k)
    box(x-1+i*.203,.403+.801*k+h*.5,z+.308,.188,h,.353,[0x57959e,0xd86c32,0xe3b841,0x547156][(i+3*k)%4])
    box(x-1+i*.203,.492+.801*k,z+.499,.132,.049,.033,0xffde89)
   }
  }
  for(let j of [-1,1])beam(v(x,2.665,z+.033),v(x+j*1.57,1.982,z+.033),.143,1.641,0x326b61)
  poly([[-1.477,0],[0,.671],[1.477,0]],0x579054,z-.152,.818,0,x,1.96)
  townTurn(S,x,z,-.754)
 }
 // Framing is intentionally uneven. Only one large foreground canopy.
 for(let j of [-1,1]){
  const F=j<0?-9.707:11.426
  tree(F,j<0?2.139:1.044,j<0?4.756:3.192,false)
  const x=j*9.08
  block(x,-8.593,.89)
  for(let k=0;k<3;k++)bush(x+j*(k-.81)*.61,.371,-8.588-.25*k,.61,false)
  for(let a of [2.1,-3.71,-8.42]){
   const x=j*(a>0?7.28:6.29)
   if(a===2.1&&j<0)lightPost(x,a,2.846)
   else if(j>0&&a===-3.71)lightPost(5.038,-5.757,2.263)
   else{block(x,a,.4);bush(x,.235,a,.361,false)}
   if(a!==-3.71){
    const u=j*(a>0?8.094:7.64)
    block(u,a,1.17);bush(u,.483,a,.776,false)
   }
  }
  for(let i=0;i<4;i++)bush(j*(10.48+i*.963),.384,4.39+.247*sin(i*3+j),.72,false)
  for(let i=0;i<3;i++){
   const u=j*(5.95+i*.97)
   block(u,-9.49,.78);bush(u,.381,-9.49,.66,false)
  }
  lightPost(j*4.23,-10.2,2.75)
  block(j*7.03,-10.2,.4);bush(j*7.03,.231,-10.2,.371,false)
 }
 oldPost(-4.78,-1.034)
 plazaBalloon(-11.81,6.739,-4.536)
 for(const [x,z,u,t] of [[-11.53,-7.286,1,'雪山'],[10.142,-5.078,-1,'淘淘乐街']]){
  const S=P.length
  cyl(x,.025,z,.102,2.071,teak,6,.107,9)
  poly([[-1,.308],[.765,.308],[1.11,0],[.765,-.308],[-1,-.308]].map(([x,y])=>[-u*x,y]),0xc88440,z+.074,.173,6,x,1.647)
  const sign=townInk(t,x+.035*u,1.65,z+.261,1.541,.695,'#fff7cf','#72371e')
  townTurn(S,x,z,.357*u,sign)
 }
 // Keep peripheral tree positions stable when a civic detail changes.
 seed=3863488406
 way(1,0,2.06,-11.46);way(2,6.873,2.145,-5.345);way(3,-11.56,1.51,-7.04)
}

function reset(){
 for(let child of [...scene.children]){
 if(outside.includes(child))continue
 scene.remove(child)
 child.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})
 }
 wings.length=0; if(mirror){mirror.dispose();mirror=null;pool=null}
 actions=[];blocks=[];updates=[];moving=[];lamps.length=0;depth.fill(0)
 map.fillStyle='white';map.fillRect(-32,-32,64,64);shadow.needsUpdate=true
}
function royalHang(x,y,z,w,fall){
 // Cloth is a draped and pinched grid, not a flat red board.
 const rows=9, cols=56
 let geom0=new T.PlaneGeometry(1,1,cols,rows)
 const pos=geom0.attributes.position
 function fabric(t,k){
  let d=sin(t*PI),wobble=sin(t*tau*4+.39*k)
  return v(x+(t-.5)*w,y-k*.45-d*(.35+k*.65)*fall+.089*wobble*d,z+.33*d+.119*wobble+.187*k)
 }
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  let p=fabric(i/cols,j/rows)
  pos.setXYZ(j*(cols+1)+i,p.x,p.y,p.z)
 }
 geom0.index.array.reverse()
 geom0.computeVertexNormals()
 geom(geom0,v(),unit,(a,b,i)=>mix(0x8f1e12,0xf33d1b,.43+.27*sin(8*PI*(i%(cols+1))/cols)+.27*floor(i/(cols+1))/rows),null,7)
 curve(Array.from({length:36},(_,k)=>fabric(k/35,1)),.062,.062,0xffb61f,43,6)
 curve(Array.from({length:21},(_,k)=>fabric(k/20,.87).add(v(0,0,.042))),.016,.016,0xffc446,28,5)
 for(let k=1;k<=13;k++){
  const at=fabric(k/14,1)
  if(k%2){
   pole(at,v(at.x,at.y-.176,at.z),.022,.047,0xd77818,5)
   geom(pebble,v(at.x,at.y-.204,at.z),v(.076,.104,.06),0xffce49,null,5)
  }
 }
 for(let j of [-1,1]){
  let X=x+j*w/2
  pole(v(X,y+.08,z),v(X,y-1.35,z+.34),.035,.03,gilt,7)
  orb(X,y-.23,z+.28,.184,.207,.108,gilt,null,5)
  cyl(X,y-1.799,z+.33,.143,.42,gilt,5,.059,10)
  orb(X,y-1.34,z+.33,.113,.113,.113,0xf6c262)
 }
}
function royalDesk(x,z){
 shade(x,z,2.343,1.462,.87)
 block(x,z,1.34)
 townPanel(x,.62,z,2.531,1.126,1.17,.135,0xc67851,6)
 for(let i=-1;i<=1;i++){
  townPanel(x+i*.778,.617,z+.617,.687,.73,.092,.103,0xe99665)
  townPanel(x+i*.778,.606,z+.678,.594,.584,.056,.079,0x9f3018,7)
  orb(x+i*.778,.716,z+.727,.062,.06,.048,gilt,null,5)
 }
 for(let i of [-1,1]){
  cyl(x+i*1.251,.073,z+.556,.097,1.045,0xffcb6e,5,.062,12)
  orb(x+i*1.251,.104,z+.555,.135,.098,.127,gilt)
 }
 townPanel(x,1.164,z,2.927,.189,1.442,.083,0x74352b,6)
 townPanel(x,1.265,z,2.875,.036,1.406,.042,0xffce7b)
 // Tucked ribbon, open folio with uneven gilded edges, bookmarks and ink.
 for(let j of [-1,1]){
  let u=x+.22+j*.331
  box(u,1.324,z+.126,.679,.063,.842,0x7b1634,[0,0,j*.106])
  for(let k=0;k<3;k++)box(u,1.359+k*.024,z+.126,.648-k*.011,.027,.797,k%2?ivory:chalk,[0,0,j*.106])
  for(let k=0;k<7;k++)box(u-.036*j,1.428,z-.167+k*.078,.461-.026*(k%3),.009,.014,0x845a5e,[0,0,j*.106])
 }
 box(x+.129,1.443,z+.434,.07,.016,.402,0xa50048)
 let u=x-.703
 for(let [y,R,h,c,b] of [[1.289,.178,.061,brass,.168],[1.35,.179,.196,0x14446a,.116],[1.544,.116,.036,gilt,.113]])
  cyl(u,y,z+.087,R,h,c,5,b,12)
 let plume=(t)=>v(u-.443*t,1.546+t*.713,z+.102+t*.057)
 pole(plume(-.12),plume(1.075),.024,.009,0xc39c71,7)
 for(let k=0;k<11;k++){
  let f=(k+.5)/11,t=.215+f*.779
  for(let j of [-1,1]){
   let a=plume(t),s=.126*sin(f*PI)**.53
   pole(a,v(a.x+j*s-.068,a.y+.082+j*.046,a.z),.041,.014,k%3?chalk:0xffce89,6)
  }
 }
 for(let i=0;i<3;i++){
  let a=.142*sin(6.95*i+.33)
  box(x+1.091,1.342+i*.116,z-.346,.526,.097,.667,ivory,[0,a,0])
  for(let k of [-1,1])box(x+1.091,1.341+k*.055+i*.116,z-.346,.545,.019,.685,[jade,red,azure][i],[0,a,0])
 }
 // A gilt envelope and the princess’s invitation awaiting a reply.
 townNotice(x-.193,1.614,z+.634,'么么公主','舞会请柬',0x9d481d,1.362,-.116)
 for(let j of [-1,1]){
  const u=x-.193+j*.493
  box(u,1.411,z+.512,.067,.311,.08,0xae6021,[.26,0,0])
  box(u,1.303,z+.531,.229,.041,.286,0xf1b940)
 }
 for(let j of [-1,1])beam(v(x+.833+.241*j,1.649,z+.413),v(x+.833,1.462,z+.416),.035,.035,0xd28853)
 townPanel(x+.837,1.518,z+.361,.578,.381,.058,.041,0xffe4aa)
 heart(x+.836,1.463,z+.439,.086,0xd72b15)
}
function throneVase(x,z){
 shade(x,z,.968,.834,.83)
 for(let [y,R,b,h,c] of [[1.028,.38,.297,.165,gilt],[1.19,.295,.193,.249,ivory],[1.43,.213,.349,.335,ivory],[1.76,.377,.412,.079,gilt],[1.839,.393,.112,.232,0x224d79],[2.03,.125,.223,.103,gilt]])cyl(x,y,z,R,h,c,0,b,18)
 orb(x,2.399,z,.378,.424,.385,0x2777ac)
 cyl(x,2.532,z,.333,.228,0x2b617d,0,.211,16)
 rim(x,2.695,z,.244,.038,gilt,5)
 for(let i=0;i<13;i++){
  let a=i*2.4,r=.471*sqrt((i+.5)/13),b=x+r*cos(a),u=z+r*sin(a),h=3.489-r*.967
  pole(v(x,2.599,z),v(b,h,u),.021,.017,0x689330,6)
  orb((x+b)*.5,2.847,(u+z)*.5,.11,.245,.08,0x83b538,[.42*sin(a),0,-.68*cos(a)])
  townFlower(b,h,u,.833,[0xffaa15,0xe43b15,chalk,0xf6d326][i%4])
 }
}
function crownChair(){
 const x=0,z=-8.978
 for(let i=0;i<4;i++){
  let y=.274*i,R=3.604-i*.314
  // Stepped, scalloped dais: bands of warm limestone with a red runner.
  let g=new T.CylinderGeometry(R-.059,R,.278,72),p=g.attributes.position
  for(let n=0;n<p.count;n++){
   let a=Math.atan2(p.getZ(n),p.getX(n)),k=1.+.038*cos(8*a)
   p.setXYZ(n,p.getX(n)*k,p.getY(n),p.getZ(n)*k)
  }
  g.computeVertexNormals()
  geom(g,v(0,y+.14,z),v(1.064,1,.682),[0xc88b65,0xffedce,0xffd293,0xffe3b4][i])
  let center=z+.333+(R-.021)*.69
  box(0,y+.292,center-.489,3.178-i*.131,.051,.999,0xc9240e,null,7)
  box(0,y+.141,center-.249,3.178-i*.131,.28,.178,0xa11c0e,null,7)
  for(let j of [-1,1])box(j*(1.537-.064*i),y+.322,center-.48,.054,.018,1.01,brass,null,5)
 }
 // Openwork heart-backed seat with thick piping and buttoned velvet.
 townPanel(x,2.804,z,2.007,3.328,.504,.806,0xb86444)
 townPanel(x,2.855,z+.214,1.976,3.316,.333,.808,0xffcb55,5)
 townPanel(x,2.742,z+.412,1.721,3.058,.279,.71,ivory)
 townPanel(x,2.752,z+.553,1.394,2.725,.264,.621,0xcd2213,7)
 for(let i=0;i<4;i++)for(let j=0;j<2;j++){
  let u=-.441+j*.591+(i%2)*.27
  orb(u,2.35+i*.41,z+.699,.056,.062,.041,0xffc478,null,5)
 }
 for(let j of [-1,1]){
  let u=j*1.13
  curve([[.81*j,2.7,z+.276],[1.051*j,1.205,z+.502],[u,1.342,z+1.55],[u,2.144,z+1.66]],.126,.09,0xf7c76b,15,8)
  townPanel(u,2.227,z+1.061,.459,.395,1.427,.154,0xffd28d)
  orb(u,2.407,z+1.078,.247,.154,.799,0xe13a18,null,7)
  orb(u,2.239,z+1.797,.158,.158,.094,brass,null,5)
  curve([[j*.745,3.31,z+.198],[j*.979,4.295,z+.354],[j*.746,4.395,z+.426],[j*.632,4.203,z+.447]],.113,.088,gilt,13,8)
 }
 townPanel(0,1.634,z+1.09,2.194,.85,1.28,.134,0x215a76)
 for(let i=-4;i<=4;i++)box(i*.214,1.609,z+1.741,.069,.637,.084,0xffd072)
 townPanel(0,2.013,z+1.023,2.314,.234,1.64,.117,gilt,5)
 orb(0,2.171,z+1.123,1.078,.207,.822,0xd72d18,null,7)
 orb(0,4.498,z+.223,.473,.476,.262,0xffd165,null,5)
 orb(0,4.566,z+.419,.352,.38,.214,0xc52d12,null,5)
 orb(-.087,4.707,z+.585,.102,.092,.046,white,null,2)
 // A small five-point celebratory crown on the upholstered finial.
 for(let j=-2;j<=2;j++){
  let a=j*.577
  pole(v(.287*sin(a),4.714,z+.448+.091*cos(a)),v(.409*sin(a),4.883+.061*cos(a*5),z+.469+.123*cos(a)),.082,.037,0xffcf71,7,5)
  orb(.409*sin(a),4.883+.061*cos(a*5),z+.469+.123*cos(a),.048,.049,.051,0xffdd8c,null,5)
 }
 for(let j of [-1,1]){
  throneVase(j*2.081,-8.88)
  // The seat proper is raised on a footboard, with two carved uprights
  // standing clear of the upholstery, not a flat silhouette.
  for(const k of [-1,1]){
   let X=j*.842,Z=z+1.09+k*.518
   cyl(X,1.079,Z,.138,.514,0x833714,6,.114,8)
   cyl(X,1.14,Z,.173,.101,0xffb11b,5,.144,8)
   orb(X,1.562,Z,.132,.125,.131,0xf49827)
  }
  townLathe(1.071*j,1.151,z+.476,[[0,.111],[.368,.178],[.561,.104],[2.153,.097],[2.649,.139],[2.853,.086]],9,0xeb9127)
  orb(j*1.071,4.074,z+.476,.164,.202,.169,0xffbf3d,null,5)
  for(let i=0;i<5;i++){
   const a=i*.644-.919
   orb(j*(1.128+.153*cos(a)),3.78+i*.115,z+.458,.139,.282,.112,i%2?0xffce41:0xf29d1f,[0,0,j*(.866-.22*i)])
  }
 }
 box(0,1.124,z+2.04,1.739,.093,.397,0x9b3614,null,6)
 townPanel(0,1.212,z+2.059,1.828,.137,.451,.061,0xf1a22c,5)
 townPanel(0,1.296,z+2.059,1.733,.077,.382,.039,0xb71f0b,7)
}
function royalBench(x,z){
 // Raked, scrolled bench ends and quilted upholstery on both faces.
 townPanel(x,.704,z,2.629,.245,.828,.086,0x925038,6)
 townPanel(x,.871,z-.068,2.321,.181,.572,.082,0x971e0d,7)
 townPanel(x,1.096,z+.318,2.52,.826,.133,.201,0x783329,6)
 for(let side of [-1,1]){
  const Z=z+.318+side*.075
  townPanel(x,1.183,Z,2.287,.511,.047,.133,0xf3b858,5)
  townPanel(x,1.175,Z+.024*side,2.203,.423,.055,.113,0x902211,7)
  for(let n=-3;n<=3;n++)orb(x+n*.285,1.179+.05*(n%2===0?1:-1),Z+.058*side,.028,.032,.017,gilt,null,5)
  let X=x+1.16*side
  for(let b of [-1,1]){
   let u=x+side*1.031,w=z+b*.269
   cyl(u,.03,w,.096,.603,0x744130,6,.126,8)
   cyl(u,.042,w,.115,.094,0xe2a149,5,.112,8)
  }
  cyl(X,.624,z+.318,.089,1.034,0xa35239,6,.105,10)
  orb(X,1.646,z+.318,.114,.121,.109,gilt,null,5)
  curve([[X,1.282,z+.34],[X,1.114,z-.047],[X,1.109,z-.323],[X,.759,z-.351]],.065,.076,0xe69a46,11,7)
 }
 shade(x,z+.16,2.02,1.03,.68);block(x,z,1.35)
}
// The high round window is seated inside real mouldings. Lead lines follow
// the glass itself: no view-space overlay or external image is involved.
function hallSunGlass(){
 const center=6.978
 for(const [depth,r,c] of [[.13,2.946,0x733921],[.237,2.844,0xffc345],[.314,2.726,0x863f19],[.398,2.593,0x1e4768]]){
  pole(v(0,center,-10.595),v(0,center,-10.595+depth),r,r,c,64)
 }
 const m=draw(new T.CircleGeometry(2.55,80),`
  varying vec2 face;varying vec3 W;
  void main(){face=position.xy;W=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
  }`,`
  varying vec2 face;varying vec3 W;
  void main(){
   float r=length(face),a=atan(face.x,face.y);
   float sector=.78539816;
   float spoke=floor(a/sector+.5);
   float ang=mod(a+sector*.5,sector)-sector*.5;
   vec2 petal=vec2(sin(ang)*r,cos(ang)*r);
   float d=length((petal-vec2(0.,1.478))*vec2(2.26,1.212));
   float aa=clamp(fwidth(d),.012,.15);
   float glass=noise(face*5.17)+.27*noise(face*14.92);
   float hour=1.-.28*dusk-.26*dawn-.47*night;
   vec3 dark=mix(vec3(.054,.262,.476),vec3(.035,.124,.267),night);
   vec3 c=mix(vec3(.076,.572,.824),vec3(.999,.605,.157),mod(spoke,2.));
   c=mix(c,vec3(.968,.948,.667),.17+.32*smoothstep(.02,.94,d));
   c=mix(c,vec3(.24,.943,.908),night*(.21+.18*cos(a*4.)));
   c*=hour+.17*glass;
   c=mix(c,dark,1.-smoothstep(.019,.076+aa,abs(d-1.)));
   float shine=dot(face,normalize(vec2(.32+.94*dawn-1.17*dusk,.72)));
   c+=vec3(.27,.271,.111)*max(0.,1.-abs(shine-1.11))*(1.-night);
   float bars=abs(abs(ang)-.3926991)*r;
   float band=min(abs(r-2.327),abs(r-1.303)*.76);
   c=mix(c,dark,1.-smoothstep(.026,.049+aa*.18,min(band,bars)));
   if(r>2.36)c=mix(vec3(.933,.427,.082),vec3(1.,.887,.376),smoothstep(.2,.59,cos(48.*a)))*(.74+.26*hour);
   gl_FragColor=vec4(atmosphere(c,W),1.);
  }`)
 m.position.set(0,center,-10.157)
 for(let i=0;i<16;i++){
  const a=i*PI/8,b=sin(a),d=cos(a)
  if(i%2){
   beam(v(.856*b,center+.856*d,-10.104),v(2.399*b,center+2.399*d,-10.104),.085,.094,0xffbf43)
   orb(2.115*b,center+2.115*d,-10.024,.155,.28,.088,0xffde6a,[0,0,-a],5)
  }
  const t=i%2?0x793e1d:0xce7c1d
  orb(2.763*b,center+2.763*d,-10.274,.111,.144,.084,t,[0,0,-a])
  orb(2.763*b,center+2.763*d,-10.209,.066,.087,.063,0xffdc75,null,5)
 }
 rim(0,center,-10.103,2.334,.055,0xf4c565,5,false)
 rim(0,center,-10.058,1.262,.047,0x774825,0,false)
 pole(v(0,center,-10.051),v(0,center,-9.863),1.126,1.126,0xffb834,49)
 pole(v(0,center,-9.873),v(0,center,-9.811),.942,.942,0xffeab0,49)
 rim(0,center,-9.839,1.052,.053,0xed8223,0,false)
 heart(0,center,-9.803,.843,0x8a330e)
 heart(0,center+.047,-9.695,.747,0xe53b0f)
 orb(-.246,center+.306,-9.451,.141,.069,.037,0xffecaa,[0,0,.516],2)
 for(let j of [-1,1]){
  for(let i=0;i<3;i++){
   const u=2.54*j,c=8.652+.327*i
   curve([[u*.78,c-.15,-10.184],[u,c,-10.139],[j*(2.968+.086*i),c+.165,-10.178],[j*(2.912+.095*i),c+.379,-10.195]],.057,.013,0xffc354,11,6)
  }
 }
}

// One batch for all the flame ribbons. Each strip faces the eye but stays
// attached to its wick, even under the fixture. No transparent full-screen
// pass; the halos occupy about one candle-width.
function hallWax(){
 const pos=[],corners=[],idx=[]
 function candle(x,y,z,s){
  cyl(x,y-.063*s,z,.14*s,.084*s,0x8f4721,0,.184*s,9)
  cyl(x,y-.016*s,z,.184*s,.035*s,0xfabe39,5,.19*s,9)
  cyl(x,y,z,.097*s,.366*s,0xffe5a0,0,.092*s,9)
  cyl(x,y+.355*s,z,.014*s,.069*s,0x4c2e26,0,.013*s,5)
  const k=pos.length/3
  for(let [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   pos.push(x,y+.394*s,z);corners.push(a,b,s,x*31.9+z*9.21)
  }
  idx.push(k,k+1,k+2,k,k+2,k+3)
 }
 function post(x,z){
  // Three turned branches sprout from a carved stand at each side of the dais.
  const gold=0xf1a23d,bronze=0x924117
  townLathe(x,.012,z,[[0,.349],[.126,.349],[.196,.253],[.352,.176],[.487,.117],[2.257,.105],[2.409,.191],[2.571,.102],[2.811,.089]],12,bronze)
  for(const [y,r,h] of [[.11,.347,.103],[.415,.191,.151],[.661,.147,.05],[2.198,.159,.11],[2.394,.235,.076],[2.589,.173,.074]])cyl(x,y,z,r,h,gold,5,r,10)
  for(let k of [-1,1]){
   const u=x+.417*k
   curve([[x,2.255,z],[u,2.322,z],[u,2.635,z],[u-.034*k,2.68,z]],.059,.039,gold,12,6)
   candle(u-.034*k,2.697,z,1.227)
  }
  candle(x,2.838,z,1.364)
  lamps.push([x,3.422,z,1.04])
  shade(x,z,.871,.832,.91)
 }
 function finish(){
  const g=new T.BufferGeometry()
  attr(g,'position',pos,3);attr(g,'corner',corners,4);g.setIndex(idx)
  const flame=draw(g,`
   attribute vec4 corner;
   varying vec2 q;varying float amp;
   void main(){
    float k=corner.w,s=corner.z;
    float phase=night+.73*dusk+.28*dawn;
    float gust=.73*sin(time*4.47+k)+.24*cos(time*6.83+k);
    amp=smoothstep(.029,.64,phase+.081*gust)*(.935+.062*gust);
    vec4 mv=viewMatrix*vec4(position,1.);
    vec2 p=corner.xy;
    mv.xy+=vec2(.288*p.x,.39*p.y+.154)*s;
    q=p;q.x+=.073*gust*(.42+p.y);q.y=p.y+.041*gust;
    gl_Position=projectionMatrix*mv;
   }`,`
   varying vec2 q;varying float amp;
   void main(){
    vec2 v=vec2(q.x*(4.02+1.55*q.y),q.y*2.28);
    float core=1.-smoothstep(.55,1.,length(v));
    float glow=exp(-5.7*dot(q,q));
    vec3 c=mix(vec3(1.,.428,.074),vec3(1.,.984,.66),core);
    gl_FragColor=vec4(c,amp*min(1.,.48*glow+.83*core));
   }`,{},{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  flame.frustumCulled=false
 }
 return {candle,post,finish}
}

function hall(){
 ground(1)
 const wax=hallWax()
 // Great hall
 box(0,7,-11.1,28,15,1,0xf4b257,null,3)
 box(0,14,0,29,1,30,0x54402d,null,6)
 // The upper gallery terminates in a carved coffer instead of bare shafts.
 for(let z of [-9.62,-5.2,-1,3.2,7.4,11.6]){
  box(0,13.277,z,21.51,.468,.573,0x99552e,null,6)
  box(0,13.022,z,21.51,.053,.301,0xf0b66c)
  for(let x of [-4.777,0,4.777]){
   cyl(x,12.917,z,.358,.129,0xb86845,6,.462,10)
   cyl(x,12.867,z,.213,.061,gilt,5,.292,8)
  }
 }
 box(0,.015,2,3.83,.025,26,0xb5230e)
 // Double embroidered edge, each cartouche sewn to the edge of the runner.
 for(let j of [-1,1]){
  for(let d=0;d<14;d++){
   const z=8.835-d*1.046
   const x=1.516*j
   for(let k of [-1,1])orb(x+.036*k,.036,z,.044,.008,.112,0xffd7a1,[0,.303*k,0],7)
   orb(x,.041,z+.153,.035,.007,.032,0xffcc81)
  }
 }
 for(let j of [-1,1]){
 box(j*7.16,12.966,1.3,1.4,.779,23.15,0xac5c20,null,6)
 box(j*7.16,12.608,1.3,1.49,.117,23.22,0xe3a453)
 for(let x of [1.64,1.81])box(j*x,.037,1.21,.051,.018,24,brass)
 for(let i=0;i<19;i++)box(1.735*j,.047,5-i*.61,.093,.012,.093,gilt,[0,.78,0])
 box(j*11,7,1,.84,15,30,0xe5a453,null,3)
 for(let z of [-9.62,-5.2,-1,3.2,7.4,11.6]){
 let x=j*7.16
 cyl(x,0,z,.495,13.6,0xffda85,3,.43,12)
 for(let [y,R,c] of [[0,.78,sand],[.32,.625,gilt],[.54,.54,mid],[6,.56,mid],[6.27,.7,gilt],[6.56,.81,chalk],[10,.59,gilt]])cyl(x,y,z,R,.26,c)
 cyl(x,12.038,z,.472,.457,0xffd48d,0,.832,12)
 cyl(x,11.923,z,.554,.156,gilt,5,.564,12)
 box(x,12.41,z,1.588,.308,1.615,0xf5cd91)
 shade(x,z,1.38,1.38,.83)
 if(z<11){
  // Continuous, soft-edged gallery arches: a cream band over a peach reveal.
  for(let k=0;k<2;k++){
   let rail=Array.from({length:19},(_,i)=>{
    let a=i*PI/18
    return v(x-j*k*.114,6.813+2.019*sin(a)+k*.261,z+2.106+2.106*cos(a))
   })
   curve(rail,k?.156:.334,k?.156:.334,k?0xbc671d:0xffcc6a,25,9)
  }
  for(let i=-1;i<=1;i++)orb(x,8.81-.138*abs(i),z+2.101+i*.479,.387,.421,.493,0xf7c665)
  heart(x-j*.309,8.813,z+2.345,.276,0xd33210)
 }
 lamp(x-j*.82,3.74,z,1.73)
 beam(v(x,4.26,z),v(x-j*.82,4.26,z),.11,.11,gilt)
 if(z<3)herald(j*7.17,6,z+.6,1.06,2.65,0xa3210b)
 }
 for(let z of [-7.52,-3.29,.94,5.24]){
 box(9.79*j,3.48,z,.83,6.79,3.76,0x90554b)
 for(let i=0;i<6;i++){
 box(9.45*j,i+.57,z,.93,.15,3.76,wood,null,6)
 for(let n=0;n<15;n++){
  let h=r(.49,.834),c=pick([0xad3c16,0x23668c,0x297262,0xc88731,0x8c2811]),u=z+1.67-n*.236
  let a=9.426+.037*sin(7.34*n+3.8*z+i)
  box(a*j,i+.645+h/2,u,.74,h,.218,c)
  if((i+n)%4!==0){
   let t=(i+n)%3?0xf8c273:0xffe9ae
   for(let y of [.716,.565+h])box((a-.369)*j,i+y,u,.027,.032,.208,t,null,5)
   if(n%2===1)box((a-.37)*j,i+.652+h*.6,u,.028,.093,.146,ivory)
  }
 }
 }
 }
 townGlass(j*5.3,2.48,-10.55,1.41,6.06,0xa75719,0xffc451)
 for(let k=0;k<3;k++){
  const Y=3.641+1.771*k
  for(let t=0;t<4;t++){
   let a=t*PI/2+PI/4
   orb(j*5.3+.176*sin(a),Y+.202*cos(a),-10.187,.126,.249,.044,k%2?0x2772b6:0xff8526,[0,0,-a],8)
  }
  orb(j*5.3,Y,-10.123,.11,.11,.059,0xffce81,null,5)
 }
 herald(j*3.58,9.4,-10.25,1.31,5.65,0xb51a0c)
 for(let z of [-5.48,-1.1,3.02,7.12]){
  let x=7.108*j
  for(let k=0;k<6;k++){
   let y=6.621+sin(PI*(k+.5)/6)*.797
   box(x,y,z-1.02+.352*k,.781,.248,.624,k%2?0xe2ac7f:0xffe1a6)
  }
 }
 for(let z of (j>0?[1.28]:[-2.82,1.28]))royalBench(j*5,z)
 }
 for(let y of [.25,1.58,9.64,9.93,12])box(0,y,-10.54,23,.25,.38,0x9b4a19)
 // A recessed, panelled dado passes behind the reading globe and desk.
 for(let i=-8;i<=8;i++){
  const x=i*1.167
  box(x,.948,-10.468,1.156,1.116,.27,0x9c421b,null,6)
  box(x,.934,-10.284,1.034,.967,.144,0xe99d42)
  box(x,.938,-10.198,.923,.859,.08,0x9e3816,null,6)
  box(x,.938,-10.142,.475,.475,.071,0xf19a29,[0,0,PI/4])
  geom(pebble,v(x,.938,-10.06),v(.143,.147,.117),0xffcd46,null,5)
 }
 // A narrow lapis frieze, supported on corbels. At the high camera
 // it frames the sill; from below it gives scale to the roof timbers.
 for(let j of [-1,1]){
  box(j*7.055,10.882,.42,.474,1.025,23.63,0x1a4862)
  for(let y of [10.398,11.364])box(j*7.055,y,.42,.613,.108,23.7,0xf3ad42)
  for(let k=0;k<21;k++){
   let x=j*6.764,z=-10.115+1.059*k
   box(x,10.866,z,.186,.444,.444,k%2?0xffc648:0xef9123,[PI/4,0,0])
   box(x-j*.087,10.866,z,.129,.274,.274,0x1e627c,[PI/4,0,0])
  }
 }
 hallSunGlass()
 // A royal canopy is formed by the broadest folded panel and its
 // shorter side falls. Let the fabric's own shadow separate the layers.
 for(let j of [-1,1]){
  const x=j*5.108
  royalHang(x,12.361,-9.752,5.643,1.27)
  for(let k=0;k<4;k++){
   const z=-7.432+4.199*k
   const strt=P.length
   royalHang(j*7.196,10.158,z,3.872,.996)
   townTurn(strt,j*7.196,z,-j*PI/2)
  }
 }
 shade(0,-6.93,6,2.34,.91)
 crownChair()
 royalHang(0,11.967,-10.078,8.744,1.894)
 for(let j of [-1,1]){
  royalHang(j*6.632,10.551,-9.892,5.263,1.998)
  let x=j*5.94
  let pts=[[x,10.458,-9.491],[j*5.615,8.091,-9.503],[j*6.744,4.954,-9.342],[j*6.142,1.015,-9.584]]
  for(let k=0;k<5;k++){
   const c=pts.map(([x,y,z])=>[x+.177*k*j,y,z+.11*sin(k*1.82)])
   curve(c,.316,.273,k%2?0x911a0f:0xd52f0c,16,7)
  }
  cyl(j*6.996,4.288,-9.521,.787,.231,gilt,5,.748,12)
  for(let h of [4.199,4.542])rim(j*6.996,h,-9.521,.789,.063,0xffce31,5)
  const x0=j*6.459
  for(let k=0;k<2;k++){
   const X=x0+j*.228*k,Y=3.574-.278*k
   curve([[x0,4.491,-8.861],[X-j*.155,4.174,-8.712],[X,Y,-8.597]],.041,.031,gilt,11,6)
   orb(X,Y,-8.597,.104,.104,.11,gilt)
   cyl(X,Y-.421,-8.597,.146,.372,0xe29522,5,.055,9)
  }
  // Carved feathering at either edge of the recess.
  for(let i=0;i<3;i++)curve([[.551*j,1.178,-10.386],[1.89*j,1.827+i*.43,-10.368],[2.487*j,2.597+i*.42,-10.367],[2.263*j,2.862+i*.464,-10.367],[1.923*j,2.789+i*.404,-10.364]],.047,.08,0xffefa7,18,6)
  wax.post(j*2.893,-7.576)
 }
 royalDesk(4.984,-3.378)
 // A tilted brass reading globe with an atlas on the lectern opposite.
 const X=-4.998,Z=-5.98
 shade(X,Z,1.38,1.198,.84);block(X,Z,1.02)
 cyl(X,0,Z,.706,.108,trim);cyl(X,.106,Z,.603,.18,brass,5,.444,20)
 cyl(X,.217,Z,.224,.914,0xae673d,6,.128,16)
 cyl(X,1.079,Z,.327,.14,gilt)
 orb(X,2.071,Z,.779,.779,.772,0x309eae)
 for(let i=0;i<14;i++){
  let a=2.43*i,b=1.044*sin(i*5.712),u=.738*cos(a)*cos(b),w=.738*sin(a)*cos(b)
  geom(pebble,v(X+u,2.071+.74*sin(b),Z+w),v(.232,.174,.132),[0x87c852,0x96c755,0xffbe66][i%3],[0,1.57-a,b])
 }
 for(let i=-1;i<=1;i++)rim(X,2.071+i*.342,Z,i===0?.794:.709,.018,0xffde7c,5)
 geom(new T.TorusGeometry(.919,.039,7,44),v(X,2.071,Z),unit,brass,[.224,.464,.34],5)
 pole(v(X-.32,1.051,Z),v(X+.32,3.091,Z),.047,.047,brass,8,5)
 orb(X+.302,3.063,Z,.081,.083,.087,brass,null,5)
 // A fan of amber lights over the double doors on the way back out.
 archedFrame(0,0,13.026,4.19,6.923,0xa96745,.154,6)
 archedFrame(0,0,12.949,3.813,6.564,0xffc872,.112,8)
 for(let i=0;i<11;i++){
  let a=PI*i/10
  beam(v(0,4.709,12.901),v(1.865*cos(a),4.709+1.858*sin(a),12.901),.069,.081,0x8a4936)
 }
 for(let k=0;k<12;k++)box((k-5.5)*.304,2.38,12.865,.296,4.75,.168,k%2?0x713729:0x8b4933,null,6)
 box(0,4.753,12.786,3.877,.107,.29,0xffbd48)
 box(0,2.426,12.78,.059,4.737,.094,trim)
 rim(0,7.643,13.118,.992,.096,gilt,5,false)
 pole(v(0,7.643,13.197),v(0,7.643,13.122),.97,.97,0x904344,33)
 star(0,7.643,12.938,.776,0xffcf61,5,6)
 orb(0,7.643,12.917,.186,.186,.115,0xda224a,null,5)
 // Two catches of polished brass and wax-lit glass on the way back out.
 for(let j of [-1,1]){
  for(let y of [1.077,3.759])box(j*.867,y,12.71,1.444,.21,.127,trim)
  for(let y of [1.077,3.759])for(let i=0;i<3;i++)orb(j*(.397+i*.463),y,12.621,.047,.047,.061,brass,null,5)
  rim(j*.289,2.235,12.609,.143,.033,gilt,5,false)
  lamp(j*3.139,3.371,12.92,1.861)
  star(j*4,6.86,12.958,.591,gilt,5,6)
  for(let k of [-1,1])box(4*j+k*.856,6.642,13.146,.059,4.09,.044,gilt)
 }
 // The return view has the same scale as the throne end: corbelled
 // arch, chestnut-and-gold lower panelling and a pair of high swags.
 for(let j of [-1,1]){
  const x=4.611*j
  const start=P.length
  royalHang(x,10.976,12.984,5.534,1.326)
  townTurn(start,x,12.984,PI)
  for(let i=0;i<6;i++){
   const X=j*(2.839+i*1.253)
   box(X,.817,13.291,1.235,1.628,.201,0x853714,null,6)
   box(X,.833,13.161,1.026,1.286,.108,0xf6ad48)
   box(X,.833,13.085,.912,1.157,.081,0xb45421,null,6)
   box(X,.846,12.988,.439,.439,.078,0xe09028,[0,0,PI/4])
  }
  for(let y of [.141,1.619])box(j*5.934,y,13.061,7.551,.162,.294,0xe79c37)
  for(let k=0;k<7;k++){
   box(j*2.145,.329+k*.673,12.991,.454,.648,.436,k%2?0xffdb94:0xedb35d)
  }
  box(j*2.15,4.644,12.971,.731,.223,.588,0x90401a)
 }
 for(let k=0;k<19;k++){
  const a=(k+.5)*PI/19
  box(2.162*cos(a),4.706+2.162*sin(a),12.985,k===9?.739:.461,.337,.421,k%2?0xe8a236:0xffcf76,[0,0,a])
 }
 for(let h of [9.178,9.452,11.417])box(0,h,13.029,21.319,.191,.361,h===9.452?0xf6bd41:0xa4531f)
 for(let z of [-3,2,7.26]){
 let h=z<0?7.56:8.69
 rim(0,h,z,1.73,.074,gilt,5)
 cyl(0,h+1.07,z,.055,6,gilt)
 for(let i=0;i<10;i++){
 let a=i*PI/5,x=sin(a)*1.74,u=z+cos(a)*1.74
 if(i%2==0){
   beam(v(x,h,u),v(0,h+1.42,z),.047,.049,gilt)
   pole(v(x,h-.038,u),v(x,h-.36,u),.017,.031,brass,6,5)
   geom(pebble,v(x,h-.489,u),v(.096,.191,.096),i%4?0x439acd:0xffbc58,null,2)
  }
 wax.candle(x,h,u,.955)
 if(i%2===0)lamps.push([x,h+.493,u,.42])
 }
 }
 wax.finish()
 action('奏响钟声',0,3.16,-7.53,'bell',bells,2.1)
 way(0,0,1.8,13)
}

// An intentionally different roofline for each trade, from the curved tile
// gable to the dressmaker's lifted bow & the pond-green conservatory.
function townReed(x,z,h,c,hue=gilt){
 cyl(x,0,z,.231,h,c,0,.202,16)
 for(let k=0;k<8;k++){
  let a=tau*k/8
  pole(v(x+.206*cos(a),.29,z+.206*sin(a)),v(x+.18*cos(a),h-.286,z+.18*sin(a)),.038,.035,col(c,1.12),6)
 }
 for(let [y,R,b,dye] of [[0,.388,.15,c],[.15,.311,.099,c],[.24,.264,.058,hue],[h-.42,.249,.089,hue],[h-.34,.292,.124,c],[h-.19,.386,.186,c]])
   cyl(x,y,z,R,b,dye,0,R,16)
 shade(x,z,.61,.61,.72)
}
// Small shop lights share a point buffer. The opaque hardware is still part
// of the scene mesh, so lanterns go behind trees and under real eaves.
function laneGleam(sources){
 const g=new T.BufferGeometry(),p=[],q=[]
 for(let [x,y,z,s,warm=1] of sources){p.push(x,y,z);q.push(s,warm)}
 attr(g,'position',p,3);attr(g,'falloff',q,2)
 const m=new T.Points(g,new T.ShaderMaterial({
  uniforms:{...shared,scale:pointScale},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute vec2 falloff;varying vec3 rgb;
   uniform float scale,dusk,night,time;
   void main(){
    vec4 a=modelViewMatrix*vec4(position,1.);
    float pulse=.944+.056*sin(position.y+position.x*3.1+time*2.);
    vec3 c=mix(vec3(.16,.84,1.),vec3(1.,.52,.12),falloff.y);
    rgb=c*(.73*dusk+night)*pulse*smoothstep(.2,2.3,-a.z);
    gl_PointSize=clamp(falloff.x*scale/max(1.,-a.z),1.,189.);
    gl_Position=projectionMatrix*a;
   }`,
  fragmentShader:`varying vec3 rgb;
   void main(){
    vec2 uv=2.*gl_PointCoord-1.;float r2=dot(uv,uv);
    float a=(.49*exp(-5.*r2)+.46*exp(-38.*r2))*(1.-smoothstep(.73,1.,r2));
    gl_FragColor=vec4(rgb,a);
   }`
 }))
 m.renderOrder=3;scene.add(m)
 updates.push(()=>{m.visible=night.value+.73*dusk.value>.004})
}

// A retractable striped canvas. The scallops and the piping are cut out of
// the same cloth, on a curve following the counter instead of a flat cube.
function laneAwning(x,y,z,w,n,fabric){
 const g=new T.BufferGeometry(),a=[],b=[],k=[]
 for(let i=0;i<n;i++){
  const start=a.length/3
  for(let j=0;j<=10;j++)for(let l=0;l<=10;l++){
   const v=j/10,u=l/10,m=(i+u)/n-.5
   const hem=.19*sqrt(max(0,1-(2*u-1)**2))
   let e=min(v/.7,1),p=max(0,(v-.7)/.3)
   a.push(m*w,.13*(1-4*m*m)-.282*e-.159*e*e-(.119+hem)*p,
    .97*e+.062*sin(PI*p)+.036*sin(PI*u)+.03*cos(m*PI))
   b.push(u,v,i%2)
   if(j&&l){let o=start+j*11+l;k.push(o-12,o-1,o,o,o-11,o-12)}
  }
 }
 attr(g,'position',a,3);attr(g,'ribbon',b,3);g.setIndex(k)
 const m=draw(g,`attribute vec3 ribbon;varying vec3 Q,W;
  void main(){
   Q=ribbon;vec3 p=position;
   float e=smoothstep(.02,.83,night+.39*dusk+.543*dawn);
   p.z*=1.-.63*e;p.y*=1.-.38*e;
   p.z+=.054*Q.y*Q.y*sin(time*2.41+position.x*2.76);
   W=(modelMatrix*vec4(p,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
  }`,`uniform vec3 dye;varying vec3 Q,W;
  void main(){
   vec3 c=mix(vec3(1.,.92,.684),dye,Q.z);
   float seam=min(Q.x,1.-Q.x);
   c*=.833+.174*smoothstep(.0,.38,seam);
   c=mix(c,vec3(1.,.715,.214),smoothstep(.899,.96,Q.y));
   c*=1.055-.213*smoothstep(.62,.73,Q.y);
   gl_FragColor=vec4(atmosphere(light(c)+vec3(.22,.105,.022)*(night+.46*dusk),W),1.);
  }`,{dye:{value:v(...col(fabric))}})
 m.position.set(x,y,z)
 for(let j of [-1,1]){
  pole(v(x+j*(w/2-.026),y-.38,z-.09),v(x+j*(w/2-.026),y+.013,z),.044,.044,0x623326,7)
  orb(x+j*w*.5,y+.035,z,.096,.096,.081,0xffd83f,null,5)
 }
}

// On a long shot it is possible to pick a trade by roof silhouette alone:
// a cushion and turned wood, a spool and a thread hook, then a cat.
function laneTradeCrests(){
 const z=-8.63
 for(let j of [-1,1]){
  // Grosgrain thread rolls, painted grooves, needle through the yellow lid.
  let x=j*2.581,y=5.85+.13*j
  let dye=j<0?0x128d98:0xe33d28
  cyl(x,y,z,.452,1.281,dye,7,.448,22)
  for(let i=0;i<2;i++){
   cyl(x,y+i*1.208,z,.557,.176,0xe4902c,0,.56,24)
   rim(x,y+.146+i*1.196,z,.519,.041,0xffedac)
  }
  for(let i=0;i<7;i++)rim(x,y+.284+i*.142,z,.442,.034,i%3?col(dye,1.18):col(dye,.85),7)
  let p=v(x+.506*j,y+1.848,z)
  pole(v(x,y+.57,z),p,.028,.048,0x585044)
  orb(p.x,p.y,p.z,.148,.149,.146,j<0?0xe63114:0x11b7c4,null,5)
  orb(p.x-.051,p.y+.054,p.z+.101,.043,.041,.026,white,null,2)
 }
 // Keep the shop's hanger bold and leaf-like, with two short material tags.
 for(let j of [-1,1]){
  let x=1.376*j
  townPanel(x,5.561,-8.427,.296,.383,.109,.043,0xffcf45,0,[0,0,.239*j])
  orb(x,5.645,-8.351,.052,.053,.037,0x8c4220)
 }
 // The pet shop is a sunroom AND a large cat. Ears and a tail surround the
 // existing living plants without repeating the rectangular shops next door.
 for(let j of [-1,1]){
  const x=6.36+j*1.822,z=-8.52
  for(let k=0;k<3;k++){
   let d=1-k*.229
   const ear=[[-1.04,-.19],[-.991,.128],[-.595,.814],[.346,1.401],[.601,1.42],[.748,1.284],[.908,.224],[.905,-.447],[.672,-.672]]
   poly(ear.map(([u,t])=>[u*d*j,t*d+.08*k]),[0x713820,0xffaf1c,0xcd5c1f][k],z+.381*k,.399,0,x,5.514)
  }
 }
 const arc=[[8.32,3.951,-10.63],[9.656,4.627,-10.44],[10.361,6.249,-10.44],[9.738,6.781,-10.44],[9.303,6.341,-10.44]]
 curve(arc,.265,.196,0xed8123,24,11)
 orb(9.302,6.346,-10.44,.205,.216,.201,0xffd463)
 for(let j of [-1,1]){
  let X=6.36+j*.574
  orb(X,5.393,-8.202,.091,.16,.062,0x52302e)
  orb(X-.025,5.46,-8.153,.038,.047,.031,0xffffff,null,2)
  curve([[6.36,5.246,-8.143],[6.36+.181*j,5.113,-8.135],[6.36+.287*j,5.187,-8.125]],.035,.032,0x603427,8,6)
  for(let i=0;i<2;i++)
    curve([[6.36+.902*j,5.184+.23*i,-8.102],[6.36+1.728*j,5.167+.393*i,-8.102],[6.36+2.14*j,5.109+.518*i,-8.102]],.049,.023,0x724021,8,6)
 }
 orb(6.36,5.307,-8.12,.126,.098,.088,0xe45b27,null,5)
 // A cheerful bent chimney: thick seams, flared bell, brass binding.
 let x=-8.821,u=-9.237
 curve([[x,5.416,u],[x-.038,6.608,u],[x-.416,7.035,u],[x-.428,7.347,u]],.413,.372,0x86401c,18,10)
 for(let i=0;i<2;i++)cyl(x-.427,7.101+.242*i,u,.467,.149,i?0xf8ae29:0xbd461b,0,.477,16)
 cyl(x-.427,7.483,u,.344,.02,0x56383b,0,.337,16)
 // The open market breaks into separate islands of coloured light at dusk.
 let bulbs=[]
 for(let i=-4;i<=4;i++)bulbs.push([i*.489,3.812,-7.021,.712,1])
 for(let j of [-1,1])bulbs.push([2.417*j,4.413,-6.95,1.095,1],[-7.1+1.906*j,3.81,-7.69,1.218,1])
 for(let i=0;i<3;i++)bulbs.push([3.06,3.032+.52*i,-7.109,.767,1])
 bulbs.push([8.929,3.465,-6.695,2.382,0],[6.36,5.281,-8.014,1.16,1])
 laneGleam(bulbs)
}

// The thread from the blue spool continues up to a paper swallow. Both wings
// pivot about that knot, so the string stays attached even in a strong gust.
function laneSwallow(){
 const x=-6.816,y=10.572,z=-7.253
 curve([[-3.087,7.568,-8.63],[-4.22,8.239,-8.416],[-5.618,9.299,-7.852],[x,y,z]],.017,.011,0x734424,13,4)
 const bird=townMobile(()=>{
  const outline=0x162948,verm=0xc82d12,silk=0xffdc62,sea=0x009993
  for(let j of [-1,1]){
   let wing=(points,d,tone,glow=0)=>poly(points.map(([u,b])=>[j*u,b]),tone,d,.023,glow)
   wing([[.044,.428],[.619,.786],[1.236,.982],[1.531,.947],[1.739,.665],[1.846,.204],[1.416,.145],[1.079,.01],[.565,-.286],[.221,-.328]],0,outline)
   wing([[.163,.404],[.69,.744],[1.186,.889],[1.453,.882],[1.619,.696],[1.744,.313],[1.181,.177],[.61,-.126],[.219,-.261]],.034,silk)
   wing([[.301,.377],[.863,.683],[1.362,.791],[1.51,.614],[1.594,.364],[1.002,.18],[.379,-.021]],.063,verm)
   wing([[.079,-.24],[.287,-.235],[.522,-.579],[.96,-.854],[1.25,-1.419],[.663,-1.238],[.22,-.843],[.062,-.799]],0,outline)
   wing([[.208,-.298],[.866,-.883],[1.078,-1.252],[.694,-1.126],[.3,-.786]],.033,silk)
   wing([[.273,-.465],[.808,-.915],[.914,-1.105],[.614,-.958]],.062,sea)
   orb(.966*j,.399,.092,.398,.203,.046,outline,[0,0,.367*j])
   orb(.926*j,.381,.131,.295,.148,.046,sea,[0,0,.375*j])
   orb(.871*j,.369,.167,.127,.085,.038,0xffea73,null,2)
   for(let i=0;i<3;i++)orb((.621+.267*i)*j,.363+.207*i,.106,.047,.047,.034,0xffea73)
   let ribbon=[[j*1.734,.274,.024],[j*2.021,-.228,.062],[j*1.955,-.769,.061],[j*2.285,-1.624,-.215]]
   curve(ribbon,.043,.014,verm,16,5)
   for(let i=0;i<2;i++){
    orb(1.966*j,-.682,.072,.179,.079,.028,0xee8b12,[0,0,i*1.129-.548])
    orb(2.276*j,-1.616,-.188,.174,.079,.027,verm,[0,0,i*1.129-.548])
   }
  }
  orb(0,.397,.154,.45,.489,.166,outline)
  orb(0,-.165,.127,.379,.667,.137,outline)
  orb(0,-.179,.204,.284,.498,.089,0xfff2b3)
  orb(0,.091,.204,.365,.25,.096,verm)
  for(let j of [-1,1]){
   orb(.171*j,.49,.312,.127,.16,.062,0xffedbd)
   orb(.161*j,.483,.362,.079,.081,.038,outline)
   orb(.159*j-.02,.527,.392,.028,.026,.014,white,null,2)
  }
  poly([[-.132,.405],[.132,.405],[0,.19]],0xff9921,.384,.049)
  star(0,-.176,.312,.186,0xffb600)
 })
 bird.position.set(x,y,z)
 updates.push(t=>{
  let w=reducedMotion.matches?0:1
  bird.rotation.set(-.135+.162*w*sin(.846*t),.379+.287*w*cos(1.176*t),.258+.206*w*cos(1.439*t))
 })
}

function tradeShop(furniture){
 let x=furniture?-7.1:0,z=furniture?-9.13:-9.54,w=furniture?5.33:6.5,h=furniture?4.22:4.56,d=4.5
 let roof=furniture?0xf69019:0xce3a19,edge=furniture?0x854522:0x8d2f20,wall=furniture?0xffc750:0xffde88
 let X=(j,k)=>x+j*w*k
 box(x,h*.5,z-d*.5,w,h,d,wall,null,3)
 for(let [y,b,c] of [[.175,.34,sand],[.44,.184,chalk],[h-.404,.18,edge],[h-.122,.224,chalk]])
  box(x,y,z-d*.5,w+.146,b,d+.185,c)
 townCap(x,z,w,h,d,furniture?2.52:2.46,roof,edge,furniture?'furniture':'dress')
 // A second painted inner arch sets off the trade mark against the gable.
 const apron=(radius,rise,Y,Z,dye)=>{
  let a=Array.from({length:39},(_,j)=>{
   const k=PI*(j/38-.5)
   return [x+radius*sin(k),Y+rise*pow(max(0,cos(k)),furniture?1.34:.77)]
  })
  poly(a,dye,z+Z,.079)
 }
 const base=furniture?4.1:4.52
 apron(w*.514,2.36,base,.047,furniture?0xb75c17:0x793521)
 apron(w*.488,2.236,base,.135,furniture?0xffbe42:0x128590)
 // Large contrasting studs imitate stitching without obscuring the letters.
 for(let j=-8;j<=8;j++){
  const a=j*.158
  orb(x+w*.45*sin(a),base+2.046*pow(cos(a),furniture?1.34:.77),z+.242,.049,.049,.034,0xffda6c,null,5)
 }
 let lead=furniture?.62:1.93
 for(let j of [-1,1]){
  box(X(j,.453),2.14,z+.072,.22,4.23,.24,furniture?0x994815:0xb54719)
  townGlass(X(j,.311),.77,z+.125,w*.15,1.92,edge,0x62c4e9)
  townReed(X(j,.386),z+lead,h-.184,chalk)
  for(let k=0;k<4;k++){
   const u=X(j,.313)+(k-1.5)*.267
   cyl(u,.78,z+.544,.086,.199,mid,0,.139,8)
   townFlower(u,1.19,z+.62,.71,k%2?coral:cream)
  }
  box(X(j,.313),.769,z+.46,1.31,.126,.611,wood)
  // Apron rail and turned fastening studs.
  if(!furniture){
   beam(v(X(j,.386),h-.2,z-.08),v(X(j,.386),h-.2,z+lead),.27,.27,0x8a3313)
   beam(v(X(j,.386),h-1.16,z+lead),v(X(j,.386),h-.22,z+lead-.88),.155,.155,0xffedbf)
  }
 }
 let dw=furniture?1.61:2.2
 townDoor(x,.079,z+.135,dw,3.17,furniture?0x844018:0x8a371b,furniture?0xb86322:0x178481)
 for(let i=0;i<3;i++)box(x,.036+i*.058,z+1.24-i*.31,3.06-.33*i,.067,.995,i%2?stone:chalk)
 if(furniture){
  // Gilded shop sign set under the seat and above the door leaves.
  let Z=z+1.18
  townPanel(x,3.779,Z,4.66,1.079,.284,.45,0x853712)
  townPanel(x,3.803,Z+.171,4.51,.997,.142,.431,0xbc4813)
  townInk('家具店',x,3.803,Z+.264,3.285,1.209,'#fffbb3','#78320e')
  // A plump armchair crest with bent feet, pin-tucked upholstery, two rolled
  // bolsters and a heart cushion. Parcel stacks remain at the receiving door.
  let z0=z+.783
  townPanel(x,5.473,z0,1.711,1.269,.364,.494,0x8c4823)
  townPanel(x,5.514,z0+.121,1.579,1.153,.334,.431,0x4bac4c,7)
  for(let j of [-1,1]){
   orb(x+j*.899,5.138,z0+.158,.249,.419,.351,0x178e56)
   orb(x+j*.899,5.359,z0+.407,.205,.181,.131,0xb2e39c)
   curve([[x+j*.781,4.874,z0],[x+j*.749,4.628,z0],[x+j*.939,4.519,z0+.084]],.108,.066,0xcf7948,8,6)
   orb(x+j*.483,5.551,z0+.311,.063,.068,.061,0xffe8c0)
  }
  townPanel(x,4.984,z0+.249,1.677,.374,.624,.162,0x66b62c,7)
  heart(x,5.426,z0+.408,.371,0xed481e)
  townSprout(x,6.775,z+.452,1.134)
  for(let j of [-1,1])orb(x+1.906*j,3.81,Z+.277,.087,.085,.065,0xffe870,null,2)
  for(let [u,Y,Z,W,B,c] of [[-1.68,.38,1.36,.85,.74,0x357988],[-1.73,.955,1.33,.54,.47,0xf68942],[1.91,.284,1.789,.89,.566,0xcc3159],[1.914,.787,1.789,.621,.47,0x76b845]]){
   box(x+u,Y,z+Z,W,B,W*.86,c)
   box(x+u,Y+.42*B,z+Z,W+.056,.118,W*.91,ivory)
   box(x+u,Y,z+Z,W*.136,B+.105,W*.922,brass)
   for(let j of [-1,1])orb(x+u+j*.086,Y+B*.5+.06,z+Z,.103,.049,.054,brass,[0,0,.43*j])
  }
 }else{
  const D=z+2
  // Softly arched fabric fascia and a giant tailor's hanger over the ridge.
  for(let i=0;i<12;i++){
   let k=(i-5.5)*.458,hh=4.14+.28*(1-(k/2.8)**2)
   box(x+k,hh,z+1.06,.457,.128,2.24,i%2?0xd03817:0xffad20,[.14,0,0])
   orb(x+k,hh-.161,z+2.145,.23,.192,.146,i%2?0xc42c19:0xffd13f)
  }
  let trim=0x84300e
  townPanel(x,4.413,D+.196,5.2,1.274,.386,.52,trim)
  townPanel(x,4.413,D+.405,4.989,1.106,.159,.44,0xd83816)
  for(let j of [-1,1])orb(x+2.416*j,4.412,D+.505,.105,.105,.074,gilt,null,5)
  townInk('服装店',x,4.427,D+.538,3.969,1.409,'#fff09e','#74210e',.017)
  for(let i=-4;i<=4;i++)orb(x+i*.489,3.812,D+.431,.061,.061,.048,0xffefa4,null,2)
  for(let j of [-1,1]){
   curve([[x,6.39,z+.68],[x+j*.938,5.98,z+.73],[x+j*1.651,5.492,z+.75],[x,5.483,z+.77]],.11,.109,gilt,15,8)
   townPanel(x+j*.56,5.38,z+.683,.18,.32,.12,.055,gilt)
  }
  curve([[x,6.26,z+.74],[x,7.19,z+.75],[x+.486,7.622,z+.75],[x+.481,8.118,z+.72],[x-.08,8.267,z+.738],[x-.447,7.924,z+.75]],.132,.102,0xffdb63,26,9)
  // Three hanging ribbon loops above the two sleeves of the hanger.
  for(let j of [-1,1]){
   let X=x+.391*j,Y=6.328,Z=z+.965
   orb(X,Y,Z,.461,.251,.151,0x0ba590,[0,0,j*.264],7)
   orb(X+j*.12,Y+.021,Z+.126,.218,.106,.059,0x95efd1,[0,0,j*.313],7)
   curve([[x,Y,Z+.071],[x+.154*j,Y-.381,Z+.092],[x+.472*j,Y-.506,Z+.114]],.117,.089,0x147f89,10,7)
  }
  orb(x,6.31,z+1.148,.227,.207,.151,0xffcf75,null,5)
  // Jade ceremonial spool and hanging price medallion.
  townPanel(x+3.06,3.548,D+.08,.89,2.21,.27,.34,0x103e59)
  townPanel(x+3.06,3.548,D+.235,.77,2.044,.139,.3,0x135e89)
  for(let i=0;i<3;i++)orb(x+3.06,3.032+.52*i,D+.322,.21,.21,.05,0xffe282,null,2)
  for(let i=0;i<3;i++)for(let j of [-1,1])
    orb(x+3.06+j*.06,3.032+.52*i,D+.364,.04,.038,.016,0x672e15)
  beam(v(x+3.06,4.53,D),v(x+3.06,4.85,z),.094,.094,edge)
 }
 shade(x,z+1,w*.72,2.83,.74)
}
function conservatory(){
 const x=6.36,z=-9.51,d=4.91,R=3.163,h=2.32,bar=0x136f6c
 // Trade-specific position-aware glass, with interior shelves and nursery pots.
 function pane(g,p){
  let mesh=draw(g,`varying vec3 W,B;void main(){W=(modelMatrix*vec4(position,1.)).xyz;B=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
  varying vec3 W,B;void main(){
   vec3 eye=normalize(cameraPosition-W);
   float f=pow(1.-max(.01,abs(dot(eye,normalize(B)))),2.);
   float sheen=1.-smoothstep(.057,.109,abs(fract((W.x-.68*W.y)*.29)-.3));
   vec3 c=mix(vec3(.14,.78,.91),vec3(.97,.995,.87),.41*f+.29*sheen+.24*smoothstep(1.,5.,W.y));
   float paneGlow=(night+.48*dusk)*(.45+.36*cos(1.70*W.x+.08*sin(time)))*
     (1.-smoothstep(1.9,5.67,W.y));
   vec3 lit=mix(light(c),c,.17)+vec3(.74,.61,.117)*paneGlow;
   gl_FragColor=vec4(atmosphere(lit,W),.37+.31*f+.16*sheen);
  }`,{},{transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  mesh.position.copy(p)
 }
 box(x,1.57,z-d*.5,2*R,3.14,d,0x69b18a,null,0)
 // Remove the opaque front visually by bringing the glass gallery forward.
 const front=z+1.23
 box(x,.312,front-.56,R*2,.59,1.38,0xe0d694,null,3)
 for(let j of [-1,1]){
  box(x+j*(R-.11),1.55,front-.55,.239,2.94,1.322,bar)
  for(let w=0;w<3;w++){
   let X=x+j*(1.155+.66*w)
   for(let i=0;i<2;i++){
    let y=.63+1.02*i
    cyl(X,y,z+.604,.17,.32,i?0xc56053:0xe4a453,0,.243,10)
    cyl(X,y+.29,z+.604,.258,.077,ivory,0,.26,10)
    for(let k=-1;k<2;k++)orb(X+k*.122,y+.54+.11*i,z+.666,.107,.25+.10*i,.12,k===0?0x428836:0x92c53c,[.27,0,-.64*k])
    if(w%2===0)townFlower(X,y+.93,z+.692,.78,i===1?cream:rose)
   }
  }
  box(x+j*1.925,1.62,z+.55,2.35,.116,1.186,brass)
 }
 pane(new T.PlaneGeometry(2*R,2.57),v(x,1.78,front))
 for(let j=-3;j<=3;j++)box(x+R*j/3,1.721,front+.04,.108,2.765,.131,bar)
 for(let y of [.513,1.54,2.61,3.1])box(x,y,front+.057,2*R+.1,.12,.12,bar)
 const y0=3.07
 townDoor(x,.037,front+.112,1.781,2.821,0x155842,0xb26424,0x87daf0)
 let span=d+1.28
 let roof=new T.CylinderGeometry(R,R,span,36,1,true,-PI/2,PI)
 roof.rotateX(-PI/2)
 pane(roof,v(x,y0,front-span/2))
 let fan=new T.CircleGeometry(R,32,0,PI)
 pane(fan,v(x,y0,front));pane(fan.clone(),v(x,y0,front-span))
 for(let i=0;i<=5;i++){
  let Z=front-span*i/5
  curve(Array.from({length:17},(_,j)=>v(x+R*cos(PI*j/16),y0+R*sin(PI*j/16),Z)),.107,.107,i%5===0?bar:0x269f94,23,6)
 }
 for(let i=0;i<=9;i++){
  let p=v(x+R*cos(PI*i/9),y0+R*sin(PI*i/9),front+.02)
  pole(p,v(p.x,p.y,front-span),.059,.059,0x287e76,7)
  if(i>0&&i<9)pole(v(x,y0,front),p,.067,.044,bar,7)
 }
 for(let j of [-1,1])orb(x+.65*j,6.517,front-.487,.947,.337,.431,j===1?0x9bc954:0x48b875,[0,0,j*.49])
 let D=front+.357
 townPanel(x,4.038,D,4.167,1.409,.337,.66,0x064440,0,[0,0,.076])
 townPanel(x,4.044,D+.198,4.014,1.238,.112,.51,0x32893e,0,[0,0,.076])
 townInk('宠物店',x,4.08,D+.297,3.51,1.462,'#fff6c6','#254420',.066)
 // Enamel paw medallion hung from a separate bracket, not part of the glass.
 let u=x+2.569
 beam(v(u,4.87,front-.45),v(u,4.87,front+1.34),.083,.09,bar)
 pole(v(u,4.87,front+1.24),v(u,3.84,front+1.24),.042,.042,brass)
 for(let i=0;i<2;i++)pole(v(u,3.465,front+1.16+i*.18),v(u,3.465,front+1.34+i*.18),.705-.089*i,.705-.089*i,i===0?0x2e4c58:0x098cb0,25)
 orb(u,3.335,front+1.556,.324,.254,.066,chalk)
 for(let i=-1;i<=1;i++)orb(u+i*.272,3.764-.076*abs(i),front+1.56,.113,.133,.052,chalk)
 rim(u,3.465,front+1.513,.621,.037,0xffd482,5,false)
 shade(x,front,4.7,2.28,.76)
}
function beanCabinet(){
 let x=-3.761,z=-6.258
 shade(x,z,1.29,.971,.87);block(x,z,.969)
 townPanel(x,1.58,z,1.81,3.123,1.17,.226,0x305228)
 townPanel(x,1.669,z+.049,1.715,2.809,1.155,.207,0x7cb833)
 for(let j of [-1,1]){
  for(let n=0;n<5;n++)box(x+j*.876,1.746+n*.163,z,.033,.057,.791,0x285b3c)
  for(let n=0;n<3;n++)box(x+j*.62,.365+n*.107,z+.656,.209,.049,.043,0x1e6037)
 }
 townPanel(x,2.345,z+.643,1.413,.992,.155,.184,0x844e1e)
 townInk('摩尔豆',x,2.381,z+.736,1.427,.699,'#fff5aa','#5b2713')
 townPanel(x,.8,z+.678,1.023,.578,.178,.106,0xffdb8a)
 townPanel(x,.847,z+.789,.835,.332,.103,.08,0x40323b)
 box(x,.641,z+.906,1.062,.105,.445,0x2b623f)
 for(let i=0;i<3;i++)orb(x-.53+i*.335,1.531,z+.677,.116,.115,.057,[0xff7242,0xfaf088,0x64d5f6][i],null,2)
 townPanel(x+.491,1.515,z+.661,.305,.477,.101,.093,0xffbc49)
 box(x+.485,1.524,z+.719,.046,.283,.024,0x603932)
 for(let k=0;k<5;k++)orb(x+.451+.18*cos(k*tau/5),3.055+.194*sin(k*tau/5),z+.23,.103,.162,.133,gold,[0,0,k*tau/5])
 orb(x+.436,3.068,z+.368,.139,.128,.096,0xff9941)
}
function littleGreen(){
 let x=.14,z=1.56,R=2.28
 shade(x,z,R+.69,R+.69,.69)
 cyl(x,0,z,R,.191,0x978270,0,R,40)
 for(let i=0;i<38;i++){
  let a=tau*i/38,u=x+R*sin(a),w=z+R*cos(a)
  box(u,.158,w,.362,.318,.305,pick([0xeac7a1,0xffe8ba,0xd9b393]),[0,a,0])
 }
 cyl(x,.15,z,R-.13,.155,0x9cbf46,0,R-.15,44)
 orb(x,.24,z,R-.16,.239,R-.16,0x94c84a)
 // Low rosettes rather than unsupported flower heads along the bed edge.
 const leaf=new T.OctahedronGeometry(1)
 for(let i=0;i<49;i++){
  let a=tau*i/49,t=1.36+.541*sin(i*8.2),u=x+cos(a)*t,w=z+sin(a)*t
  let h=.24+.239*sqrt(1-(t/(R-.16))**2)
  for(let n=0;n<5;n++){
   let phi=1.26*n+a+.42*i
   geom(leaf,v(u+.119*sin(phi),h+.059,w+.119*cos(phi)),v(.094,.207,.054),[0x60b13b,0xa5d743,0x75af37][(n+i)%3],[1.166,phi,0,'YXZ'])
  }
  spray(u,h+.203+.032*sin(7.7*i),w,.166+.039*cos(i*4.61),i%7===0?0xf67227:i%4?white:gold,i%6===0?0:2)
 }
 block(x,z,R+.26)
 for(let j of [-1,1]){
  let a=j*.948,u=x+sin(a)*(R+.488),w=z+cos(a)*(R+.488)
  let at=(s,y,d)=>v(u+cos(a)*s+sin(a)*d,y,w-sin(a)*s+cos(a)*d)
  for(let i=0;i<6;i++){
   let y=i<3?.55:.778+.146*(i-3),d=i<3?-.18+i*.176:-.264-i*.023
   let p=at(0,y,d)
   box(p.x,p.y,p.z,2.224,.111,i<3?.164:.104,i%2?0xc67737:0xf8a648,[0,a,i<3?0:.018])
  }
  for(let k of [-1,1]){
   for(let i of [-1,1])pole(at(k*.843,.062,i*.237),at(k*.843,.543,i*.186),.088,.062,trim,7)
   beam(at(k*.843,.37,-.14),at(k*.843,1.21,-.402),.086,.085,trim)
   curve([at(k*1.062,.528,-.25),at(k*1.062,.805,-.316),at(k*1.062,.82,.161),at(k*1.062,.562,.241)],.041,.045,0x7b4534,10,6)
   for(let i=0;i<3;i++){
    let p=at(k*.842,.777+.146*i,-.246-i*.023)
    orb(p.x,p.y,p.z,.041,.041,.041,brass,null,5)
   }
  }
  shade(u,w,1.552,.71,.84,-a)
  block(u,w,1.109)
 }
}
function street(){
 // Village deed: paper, oak & slate. Three different trades, three different
 // roofs. Leave a clear alley between the tailor and the glass house.
 ground(2)
 const oak=0x80451e,steel=0x365574,creamTile=0xffdfa5
 // The repair counter is a reclaimed carpenter's loft. The side stair and
 // awning pitch toward the street while the tall gable follows the hill.
 {
  const x=-8.114,z=-8.994,S=P.length
  const section=[[-2.721,.028],[2.908,.028],[2.857,3.693],[-.317,6.783],[-2.721,3.61]]
  poly(section,0xffcd78,z-4.246,4.267,0,x)
  for(let i=0;i<2;i++)for(let k=0;k<8;k++)
   box(x-2.353+.682*k,.166+.269*i,z+.067,.666,.254,.176,k%2?0xafa98c:0xd0b99a)
  // Woven terracotta shingles overlap from the eave toward the ridge.
  for(let j of [-1,1]){
   const edge=j===1?3.263:-3.114
   const knot=(f,w)=>v(x+lerp(-.315,edge,f),6.91-3.547*f-.093*sin(PI*f),z+w)
   for(let i=0;i<7;i++){
    let a=i/7,b=(i+1.196)/7
    beam(knot(a,-2.084),knot(b,-2.084),.207,5.493,i%2?0xb43f28:0xc74e33)
    for(let k=0;k<9;k++){
     const h=-4.558+k*.609
     let p=knot((i+.921)/7,h)
     orb(p.x,p.y+.039,p.z,.246,.145,.301,k%3?0xd05a36:0xe67548,[0,0,-.655*j])
    }
   }
   beam(knot(0,.673),knot(1.033,.673),.399,.186,oak)
   beam(knot(0,.781),knot(1.033,.781),.199,.116,creamTile)
   box(x+2.599*j,1.941,z+.057,.282,3.902,.269,oak)
  }
  pole(v(x-.315,6.918,z-4.948),v(x-.315,6.918,z+.929),.171,.183,0xe5834a,12)
  for(let i=0;i<3;i++){
   const X=x-2.136+i*.943
   box(X,1.866,z+.141,.726,2.114,.132,oak)
   box(X,1.863,z+.226,.578,1.946,.111,0x80ccee,null,8)
   for(const k of [1.408,2.242])box(X,k,z+.303,.682,.092,.078,0xffe197)
  }
  townPanel(x+1.622,1.546,z+.169,1.651,3.046,.168,.211,oak)
  for(let k=-2;k<=2;k++)box(x+1.622+.265*k,1.516,z+.289,.252,2.79,.073,k%2?0xb45924:0xbd6e32,null,6)
  townPanel(x+1.622,2.124,z+.344,1.106,.894,.137,.153,0xffdfa5)
  townPanel(x+1.622,2.124,z+.438,.983,.787,.074,.153,0x82c3d4,8)
  orb(x+1.223,1.397,z+.381,.077,.087,.099,0xffc43d)
  // Separate street stair wraps around the side still visible in a short shot.
  for(let i=0;i<10;i++){
   const h=.217*(i+1),Z=z+1.501-i*.415
   box(x-3.341,h*.5,Z,1.479,h,.427,0xbc966e)
   box(x-3.341,h,Z,1.545,.087,.438,creamTile)
   if(i%3===0)cyl(x-4.019,h,Z,.083,.625,oak,0,.07,7)
  }
  pole(v(x-4.019,.869,z+1.519),v(x-4.019,2.841,z-2.254),.091,.091,oak)
  box(x-3.345,1.102,z-3.19,1.611,2.179,1.549,0xc68d50)
  townGlass(x-.289,4.491,z+.053,1.081,1.275,0x784626,0x6aaab8)
  for(let j of [-1,1])box(x-.288+j*.873,4.93,z+.223,.357,1.064,.127,0x4e8f80)
  // A tool rack, not another advertisement: two bronze hooks carry the board.
  const B=x+.396
  for(let j of [-1,1]){
   beam(v(B+j*1.187,4.199,z),v(B+j*1.187,4.199,z+1.243),.142,.126,oak)
   rim(B+j*1.187,4.073,z+1.204,.174,.049,0x6b4630,0,false)
  }
  townPanel(B,3.558,z+1.177,3.956,1.042,.212,.175,0x673b24)
  townPanel(B,3.564,z+1.307,3.812,.921,.158,.141,0xe4ab58)
  const sign=townInk('道具店',B+.344,3.59,z+1.399,2.664,1.107,'#fff6c3','#834018',.017)
  const U=B-1.262
  pole(v(U-.285,3.34,z+1.544),v(U+.203,3.873,z+1.548),.071,.062,oak,10)
  townPanel(U+.16,3.779,z+1.599,.62,.257,.132,.08,steel,0,[0,0,-.741])
  townPanel(U+.12,3.811,z+1.674,.556,.096,.062,.031,0x92bed3,0,[0,0,-.741])
  // A compact outdoor worktable, a vice and a row of cut wood.
  box(x-1.224,.74,z+.589,2.441,.195,.974,oak)
  for(let j of [-1,1])box(x-1.224+j*.954,.391,z+.643,.221,.779,.569,0x8c592c)
  box(x-1.937,.961,z+.773,.532,.268,.364,steel)
  for(let j of [-1,1])box(x-1.937+j*.146,1.114,z+.772,.126,.182,.345,0x688091)
  for(let k=0;k<3;k++)box(x-.706,.904+k*.123,z+.673,1.223,.108,.501,k%2?0xbf6b3a:0xeaad62,[0,k*.106,0])
  townTurn(S,x,z,.334,sign)
  shade(x,z,4.837,3.346,.761,-.334)
 }
 // Tailor's atelier: the green felt roof is pleated around a broad spool.
 // A single edge of yellow paper carries the shop name; no crest-filled arch.
 {
  const z=-9.579
  box(0,1.937,z-2.442,5.873,3.917,4.902,0xffe0a3)
  for(const j of [-1,1]){
   const x=j*2.059
   townPanel(x,1.803,z+.072,1.338,2.712,.184,.329,0x88472d)
   townPanel(x,1.792,z+.173,1.156,2.492,.094,.266,0x75c7de,8)
   box(x,2.493,z+.248,1.244,.126,.083,0xffecbc)
   box(x,1.717,z+.271,.093,2.464,.099,0xffecbc)
   box(x,.486,z+.226,1.531,.156,.495,oak)
   // Two samples hung in the windows: a blue coat and a vermilion jacket.
   const dye=j<0?0x294f96:0xba3a27,at=z+.341
   const coat=[[-.219,.497],[-.487,.337],[-.523,-.131],[-.377,-.181],[-.282,.081],[-.332,-.457],[.332,-.457],[.282,.081],[.377,-.181],[.523,-.131],[.487,.337],[.219,.497],[0,.364]]
   pole(v(x,2.561,at),v(x,2.238,at),.026,.032,oak,6)
   for(const b of [-1,1])beam(v(x,2.284,at),v(x+.362*b,2.049,at),.052,.05,0x924718)
   poly(coat,dye,at+.011,.063,7,x,1.687)
   for(const b of [-1,1])poly([[0,.35],[.162*b,.209],[.255*b,.434],[.142*b,.524]],0xffe5a5,at+.085,.033,0,x,1.687)
   for(let k=0;k<3;k++)orb(x,1.812-k*.186,at+.113,.039,.042,.032,0xffc433)
   for(let k=0;k<3;k++)townPanel(x-.027+.064*cos(3*k),.657+.156*k,at+.049,.826,.151,.233,.066,[0xffcb4f,0xfff2d7,dye][k],7)
  
   townReed(j*2.567,-7.923,3.995,0xffe8b5)
   beam(v(j*2.567,3.713,z+.123),v(j*2.567,3.713,-7.923),.242,.184,0x9f582a)
  }
  // Glazed double door with two crossing bands of thread and a brass pull.
  townPanel(0,1.621,z+.117,2.553,3.199,.213,.23,0x895022)
  for(let j of [-1,1]){
   const x=.551*j
   townPanel(x,1.57,z+.296,1.051,2.944,.139,.154,0xa36023)
   for(const t of [0,1])townPanel(x,1.434+t*.962,z+.381,.812,.828,.113,.126,0x7bc3cc,8)
   for(const k of [0,1])box(x,1.434+.961*k,z+.447,.081,.816,.051,0xf9d992)
   townPanel(x,.535,z+.421,.802,.632,.103,.072,0x82431e)
   orb(j*.193,1.071,z+.543,.087,.086,.086,0xffbd2d)
  }
  for(let i=0;i<3;i++)box(0,.036+i*.062,z+1.251-i*.324,3.099-.313*i,.093,.895,i%2?0xdabb82:0xf6dcac)
  // Build two creased, pitched planes and turn their ends up like folded felt.
  const fold=(j,t,w)=>v(j*3.564*t,6.241-2.142*t-.37*sin(PI*t)+.143*cos(w*.846),z+w)
  poly([[-3.314,3.735],[.012,6.231],[3.314,3.735]],0x4d9774,z-4.956,5.543)
  for(const j of [-1,1]){
   for(let k=0;k<6;k++){
    const w=.899-1.074*k
    for(let i=0;i<5;i++){
     const a=fold(j,i/5,w),b=fold(j,(i+1.12)/5,w)
     beam(a,b,.215,1.131,k%2?0x227762:0x31876d)
    }
    const a=fold(j,1,w)
    orb(a.x,a.y-.028,a.z,.167,.139,.552,0x245d53)
   }
   const line=Array.from({length:13},(_,i)=>fold(j,i/12,1.497))
   curve(line,.131,.148,0x195b58,16,7)
   curve(line.map(p=>p.clone().add(v(0,.089,.097))),.062,.068,0x97ca89,16,6)
   // Uneven reels of cotton, with the kite tied to the taller one.
   const x=j*2.582,y=4.526,R=j<0?.527:.425,h=j<0?2.179:1.426
   cyl(x,y,-8.632,R,h,j<0?0x1e8e93:0xd45129,7,R,20)
   for(const b of [y,y+h-.139])cyl(x,b,-8.632,R+.099,.169,0xe99c31,0,R+.099,20)
   for(let i=0;i<5;i++)rim(x,y+h*(i+1)/6,-8.632,R-.016,.04,j<0?0x4cb5ac:0xed7852,7)
  }
  pole(v(-2.487,5.737,-8.633),v(-3.087,7.568,-8.63),.044,.051,0x5f5653)
  orb(-3.087,7.568,-8.63,.134,.121,.133,0xe84221)
  // The wire hanger and the sign have independent brackets. The line of
  // the hanger has to clear the writing, even at the close-up camera.
  const D=-7.42
  curve([[0,5.916,D],[0,6.506,D],[.431,6.895,D],[.409,7.402,D],[.011,7.599,D],[-.401,7.264,D]],.103,.103,0x6e9eac,19,9)
  for(let j of [-1,1])curve([[0,5.998,D],[1.147*j,5.593,D],[1.87*j,5.237,D],[1.336*j,5.166,D],[0,5.166,D]],.095,.106,0xf6b335,16,8)
  for(let j of [-1,1]){
   beam(v(j*1.494,4.683,D-.417),v(j*1.494,5.341,D-1.391),.132,.113,oak)
   box(j*1.41,5.071,D-.029,.122,.496,.114,0xe99727)
   townPanel(j*.906,4.402,D-.222,2.217,1.253,.194,.293,0x9a3e26,0,[0,0,-j*.059])
   townPanel(j*.906,4.429,D-.109,2.113,1.149,.131,.223,0xde531f,0,[0,0,-j*.059])
  }
  townInk('服装店',0,4.427,D+.031,3.679,1.383,'#fff1a7','#873414')
  laneAwning(0,3.612,-7.693,4.91,9,0xe65c29)
  // Two buttons hold the pleats instead of a second matching sign.
  for(let j of [-1,1]){
   const u=2.177*j,y=4.359+.171*j
   pole(v(u,y,D-.36),v(u,y,D-.131),.419,.417,0x793911,20)
   pole(v(u,y,D-.131),v(u,y,D-.061),.364,.364,0xffcb4a,20)
   for(let k of [-1,1])orb(u+.107*k,y-.037*j*k,D-.03,.057,.068,.039,oak)
  }
  shade(0,z+1.21,3.864,2.36,.781)
  // Tip the swallow toward the court. The line still starts at the pin.
  const threadStart=P.length,kiteStart=scene.children.length
  laneSwallow()
  const shift=v(1.865,-2.029,1.52)
  for(let i=threadStart;i<P.length;i+=3){
   const f=clamp((P[i+1]-7.568)/(10.572-7.568))
   P[i]+=f*shift.x;P[i+1]+=f*shift.y;P[i+2]+=f*shift.z
  }
  const kite=scene.children[kiteStart]
  kite.position.add(shift);kite.scale.setScalar(.706)
 }
 // Turn the existing glasshouse, including its transparent panes and lettering,
 // toward the side court. The tailor no longer shares a party wall with it.
 {
  const p=P.length,k=scene.children.length,x=6.36,z=-8.34,angle=-.341
  conservatory()
  townTurn(p,x,z,angle)
  for(let i=p;i<P.length;i+=3){P[i]+=1.955;P[i+2]+=.369}
  for(const m of scene.children.slice(k)){
   townTurn(P.length,x,z,angle,m)
   m.position.x+=1.955;m.position.z+=.369
  }
  shade(8.339,-8.194,4.205,2.111,.644,.341)
  // The path narrows into a service lane, looking through a grass gate
  // rather than ending at the painted face of a fourth shop.
  for(let j of [-1,1]){
   const X=4.601+1.731*j,Z=-15.261
   cyl(X,0,Z,.253,2.712,0x8e4f22,6,.214,9)
   for(const y of [.31,2.39])cyl(X,y,Z,.254,.163,0xd9993e,0,.254,9)
   orb(X,2.764,Z,.271,.23,.264,0xf4c16b)
   for(let k=0;k<5;k++)bush(X+j*.46*k,.62,Z+.521*k,1.073,false)
   for(let k=0;k<4;k++)bush(X+j*.31*k,.42,Z-1.25*k,.744,false)
  }
  curve([[2.632,2.602,-15.26],[3.742,2.948,-15.261],[4.722,3.016,-15.261],[6.56,2.646,-15.261]],.151,.138,oak,16,7)
  for(let k=0;k<7;k++){
   const X=3.077+.483*k,Y=2.817+.231*sin(.52*k)
   orb(X,Y+.117,-15.211,.401,.277,.361,k%2?0x789f37:0x659838,[0,0,k*1.13])
   if(k>0&&k<6)orb(X,Y-.139,-15.093,.09,.112,.089,k%2?0xf5b936:0xdd632a)
  }
  for(let k=0;k<8;k++){
   const X=3.898+.633*sin(.571*k)
   box(X,.024,-8.019-k*.881,1.269+.256*sin(1.021*k),.068,.758,k%2?0xf0d5a3:0xe3c094,[0,-.164*cos(k),0])
  }
 }
 laneGleam([[-7.43,3.76,-7.76,1.5],[2.19,4.402,-7.335,1.14],[-2.19,4.229,-7.335,1.14],[7.829,4.23,-7.17,1.473,0]])
 beanCabinet();littleGreen()
 for(let j of [-1,1]){
  tree(j*9.57,1.54,j<0?3.115:3.85,false)
  for(let z of [-.93,2.79,-4.12]){
   let x=(z===-4.12?8.52:7.58)*j
   block(x,z,z===-4.12?1.058:1.062)
   bush(x,.357,z,z===-4.12?.611:.677,false)
  }
  for(let z of [-4.64,.82]){
   const X=j>0&&z<0?9.516:j*7.96
   if(j<0&&z>0)lightPost(X,z,2.558)
   else{block(X,z,.4);bush(X,.237,z,.371,false)}
  }
  for(let i=0;i<4;i++)bush(j*(7.99+i*.901),.37,4.89+.411*sin(i),.729,false)
 }
 // Preserve the same population of distant trees, independent of shop detail.
 seed=3476811759
 // A fabric cart with four thread spools, pins and planted baskets.
 const x=-1.773,z=-5.873
 shade(x,z,1.32,.758,.75)
 for(let j of [-1,1]){
  pole(v(x+j*.64,.07,z),v(x+j*.64,1.327,z),.052,.054,wood,7)
  for(let k of [-1,1]){
   pole(v(x+j*.611,.264,z+k*.268),v(x+j*.611,.264,z+k*.412),.239,.239,trim,13)
   orb(x+j*.611,.264,z+k*.431,.104,.107,.046,gilt)
  }
 }
 box(x,.826,z,1.575,.312,.664,0x883811)
 box(x,1.019,z,1.633,.115,.782,0xffda9a)
 for(let i=0;i<4;i++){
  let u=x+(i-1.5)*.342,y=1.067,c=[0xe9371d,0x009682,0xffb020,0x256abc][i]
  cyl(u,y,z,.132,.378,c,0,.132,12)
  for(let k=0;k<2;k++)cyl(u,y+k*.329,z,.161,.038,0xffe196,0,.161,12)
  for(let k=0;k<4;k++)cyl(u,y+.094+k*.052,z,.14,.018,col(c,1.21),0,.14,12)
 }
 block(x,z,.942)
 townNotice(x,1.789,z,'丝尔特','新衣上架',0x995219,1.615,.17)
 for(let j of [-1,1])cyl(x+j*.618,1.067,z-j*.106,.036,.398,0xf4b760,0,.044,7)
 // A tiny mannequin at the tailor's colonnade.
 let tx=1.63,tz=-5.826
 cyl(tx,0,tz,.444,.13,wood);cyl(tx,.12,tz,.052,1.781,mid)
 orb(tx,1.966,tz,.169,.19,.169,gilt)
 cyl(tx,.51,tz,.583,.771,red,0,.212)
 cyl(tx,.5,tz,.59,.091,gilt,5,.554)
 orb(tx,1.558,tz,.34,.383,.231,red)
 for(let j of [-1,1])orb(tx+j*.376,1.706,tz,.197,.162,.157,red)
 for(let i=0;i<12;i++){let a=i*PI/6;pole(v(tx+.51*sin(a),.6,tz+.51*cos(a)),v(tx+.241*sin(a),1.248,tz+.241*cos(a)),.034,.014,0xff9617,5)}
 star(tx,1.559,tz+.241,.12,gilt)
 shade(tx,tz,.814,.729,.8);block(tx,tz,.821)
 // Velvet collar, piped cuffs and a double-bow sash on the shop mannequin.
 for(let j of [-1,1]){
  orb(tx+j*.124,1.807,tz+.111,.111,.176,.094,0xffefc9,[.17,0,.542*j])
  orb(tx+j*.186,1.283,tz+.235,.163,.11,.074,0xffc544,[0,0,.388*j])
  orb(tx+j*.397,1.647,tz,.163,.104,.159,0xffdfbd,[0,0,.53*j])
 }
 orb(tx,1.287,tz+.287,.084,.076,.062,gilt,null,5)
 for(let i=0;i<17;i++){
  const a=i*tau/17
  orb(tx+.54*sin(a),.563,tz+.54*cos(a),.113,.086,.084,0xffedd4)
 }
 // Keep the user's original orange shop cat, add white socks & whiskers.
 shade(5.83,-5.57,1.39,1.213,.858)
 cyl(5.83,0,-5.57,.91,.48,sand);rim(5.83,.49,-5.57,.87,.134,wood)
 orb(5.83,1.19,-5.57,.665,.68,.63,0xffaa48)
 for(let i of [-1,1]){
  cyl(5.83+i*.332,1.59,-5.57,.32,.63,0xffa946,0,.024)
  orb(5.83+i*.243,1.27,-4.978,.071,.091,.057,ink)
  orb(5.811+i*.243,1.299,-4.928,.023,.024,.018,white,null,2)
  orb(5.83+i*.11,1.05,-4.94,.159,.121,.089,cream)
  orb(5.83+i*.34,.725,-5.051,.192,.191,.23,cream)
  for(let n=0;n<3;n++)pole(v(5.83+i*.238,1.068+n*.02,-4.902),v(5.83+i*.685,.96+n*.129,-4.889),.015,.007,trim,5)
 }
 orb(5.83,1.13,-4.83,.062,.045,.053,ink);block(5.83,-5.57,1.26)
 action('服装店',.02,2.806,-7.37,'coat',tailor,1.445)
 action('宠物店',5.83,2.88,-5.54,'pet',adopt,1.56)
 way(0,-4.94,2.862,-7.59);way(4,11.75,1.42,-2.8)
}

function pine(x,z,h,snowy){
 const R=h*.256,hero=snowy&&abs(x)<11&&z>-11
 cyl(x,0,z,R*.164,h*.68,bark);shade(x,z,R*1.47,R*1.36,.79)
 const n=hero?4:3
 for(let i=0;i<n;i++){
  const w=R*(1-i*.562/(n-1)),y=h*(.096+i*.578/(n-1)),H=h*(.457-.13*i/(n-1))
  const phase=x*.22+z*.57+i*1.431,swirl=a=>hero?.66*cos(6*a+phase)+.252*sin(3*a+phase*2)+.098*sin(9*a):.447*cos(4*a+phase)+.235*sin(3*a+phase*2)
  const bough=(a,r,b)=>{
   const t=clamp(b/H),lift=(1-t)**2
   return [r*(1+.115*swirl(a)*lift),b-.052*H*swirl(a)*lift,.063*w*t*sin(phase)+(hero&&i===n-1?.28*w*t*t:0),.061*w*t*cos(phase)]
  }
  const lower=[[0,.087],[.013,.81],[.043,1],[.133,.903],[.294,.704],[.551,.449],[.843,.151],[.986,.011]]
  const cap=[[.104,.306],[.091,.813],[.108,.942],[.132,.996],[.181,.979],[.24,.857],[.398,.677],[.552,.514],[.756,.362],[.916,.233],[.995,.121],[1.027,.011]]
  const levels=rows=>rows.map(([a,b])=>[a*H,b*w])
  const dark=snowy?0x154b69:0x286a58,sun=snowy?0x298d91:0x5f9d62
  townLathe(x,y,z,levels(lower),hero?36:15,(p,b)=>mix(dark,sun,clamp(b.y*.5+.36)),0,bough)
  if(snowy){
   townLathe(x,y,z,levels(cap),hero?36:15,(p,b)=>mix(0x87b4df,0xfffeff,clamp(.378+.54*b.y+.16*p.y/H)),0,bough)
   if(hero)for(let k=0;k<6;k++){
    const a=(tau*k-phase)/6,u=sin(a),v=cos(a),d=w*(1.019+.078*swirl(a))
    if(k%2===i%2){
     let Y=y+H*(.051-.052*swirl(a))
     cyl(x+u*d,Y-.084,z+v*d,.023,.112,0xe6b65b,5,.018,6)
     orb(x+u*d,Y-.154,z+v*d,.117,.134,.117,[0xe74018,0xffab14,0x0899b6][floor(k*.5)],null,5)
    }
   }
  }
 }
 block(x,z,R*.75)
}
// A continuous rising ski run past the gates. The ridge shields the pine
// trunks, while pairs of fine tracks converge toward the high pass.
function alpineRun(){
 function bank(u,t){
  const d=sm((t-.028)/.96)
  const Y=.079+5.917*pow(t,1.638)+.531*sin(t*8.27)*d
  const X=5.436+.68*sin(7.67*t)-2.85*d
  const width=4.672+3.673*d
  return v(X+u*width,Y+(.135+1.372*d)*pow(abs(u),3.)-.376*sm((abs(u)-.795)/.188),-10.32-15.78*t)
 }
 const a=[],idx=[],n=28,g=new T.BufferGeometry()
 for(let i=0;i<=44;i++)for(let j=0;j<=n;j++){
  const p=bank(j*2/n-1,i/44)
  a.push(p.x,p.y,p.z)
  let l=i*(n+1)+j
  if(i&&j)idx.push(l-n-2,l-n-1,l,l,l-1,l-n-2)
 }
 attr(g,'position',a,3);g.setIndex(idx);g.computeVertexNormals()
 geom(g,v(),unit,(p,b,i)=>{
  let m=abs((i%(n+1))*2/n-1)
  return mix(0xf1fcff,0x73b5db,.083+.59*sm((m-.373)/.56)+.22*sm(p.y/7.))
 })
 for(let j of [-1,1]){
  for(let m=0;m<15;m++){
   let t=m/14,p=bank(j*.89,t)
   orb(p.x,p.y-.724,p.z,1.84+t,.959+t*.257,1.45,0xbdddf4)
   if(m%3===1){
    const mark=j<0?0xda3d17:0x0688aa
    cyl(p.x,p.y,p.z,.055,1.772,0x294665,0,.045,7)
    for(let i=0;i<3;i++)cyl(p.x,p.y+.396+.324*i,p.z,.072,.164,i===1?0xfffecb:mark,0,.068,7)
    poly([[p.x,p.y+1.715],[p.x+j*.957,p.y+1.536],[p.x,p.y+1.203]],mark,p.z,.052)
   }
  }
 }
 for(let m of [-1,0,1])for(let j of [-1,1]){
  const pts=[]
  for(let k=0;k<=45;k++){
   let t=k/45
   let p=bank(.564*m+.083*sin(t*13.343+.23*m)+.038*j,t);p.y+=.012
   pts.push(p)
  }
  curve(pts,.036,.028,m===0?0x9ccee6:0x86bbdc,46,4)
 }
}

// Inside the house the sun's reflected stripe fades before the fire comes
// up. Frost clings to the edges; the wooden sash is real, not painted on.
function alpinePane(x,y,z){
 let win=draw(new T.PlaneGeometry(1.39,1.476),
 `varying vec3 W;varying vec2 U;
  void main(){W=(modelMatrix*vec4(position,1.)).xyz;U=uv;
   gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
  }`,
 `varying vec3 W;varying vec2 U;
 void main(){
  vec2 q=2.*abs(U-.5);
  float edge=max(q.x,q.y);
  vec3 eye=normalize(cameraPosition-W);
  float slant=fract(.86*U.x-.35*U.y+.17*eye.x);
  float shine=1.-smoothstep(.024,.052,abs(slant-.13));
  float rime=smoothstep(.63,.998,edge+.14*noise(12.*U));
  vec3 cold=mix(vec3(.108,.506,.716),vec3(.93,.948,.804),.69*(1.-U.y)+.47*shine+.18*edge);
  vec3 hot=mix(vec3(1.,.823,.242),vec3(1.,.426,.079),.71*edge);
  float d=clamp(night+.82*dusk+.43*dawn,0.,1.);
  hot+=vec3(.176,.117,.068)*(.68+.32*sin(4.*time+W.x))*(1.-edge);
  vec3 c=mix(mix(cold,light(cold),.41),hot,d);
  c=mix(c,vec3(.941,.998,1.),rime*(.78-.57*d));
  gl_FragColor=vec4(atmosphere(c,W),1.);
 }`)
 win.position.set(x,y,z)
}

function alpineHouseTrim(x,z){
 const gleams=[],blue=0x175d7c
 // Scalloped painted timber conceals the joint in the log wall; its surface
 // carries a little run of snow diamonds and beveled lap boards.
 let arc=(radius,rise,h,Z,color)=>{
  const pts=Array.from({length:33},(_,j)=>{
   let a=PI*(j/32-.5)
   return [x+radius*sin(a),h+rise*pow(max(0,cos(a)),1.51)-.26*abs(sin(a))]
  })
  pts.push([x+radius-.015,h-.27],[x-radius+.015,h-.27])
  poly(pts,color,z+Z,.052)
 }
 arc(3.32,2.531,3.497,.067,0x562b1c)
 arc(3.142,2.42,3.483,.126,blue)
 for(let i=-6;i<=6;i++){
  if(abs(i)<3)continue
  const a=i*.206,u=x+3.065*sin(a),y=3.479+2.262*pow(cos(a),1.51)-.252*abs(sin(a))
  box(u,y,z+.191,.176,.176,.079,i%2?0x50c2d6:0xffdf69,[0,0,PI*.25])
 }
 for(let j of [-1,1]){
  const u=x+j*1.933
  alpinePane(u,1.774,z+.354)
  gleams.push([u,1.862,z+.511,3.73,1])
  // Turned brace, decorative shutters and a little bent, snow-laden hood.
  for(let k of [-1,1]){
   let a=u+k*.891
   box(a,1.809,z+.28,.192,1.808,.218,blue)
   for(let i=0;i<3;i++)box(a,1.155+i*.599,z+.407,.168,.163,.055,i%2?0xffdaa3:0x3b94c1,[0,0,.78])
  }
  townPanel(u,2.652,z+.428,1.991,.145,.331,.062,blue)
  for(let i=-4;i<=4;i++)orb(u+i*.209,2.743+.026*cos(i*2.46),z+.47,.195,.076+.041*sin(i*3.42),.172,0xe4f6ff)
  for(let i=0;i<3;i++){
   const p=v(x+.83*j+i*.768*j,3.038-.379*sin(PI*i*.375),z+.643)
   gleams.push([p.x,p.y,p.z,.632,i%2])
  }
 }
 gleams.push([x,3.115,z+.782,2.269,1],[x,4.213,z+.748,2.336,1])
 laneGleam(gleams)
 // Beams from the panes fan out on the powder and move with the flame.
 let lightStrip=draw(new T.PlaneGeometry(7.13,3.229).rotateX(-PI/2),
 `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 `varying vec2 u;void main(){
   vec2 p=vec2(abs(u.x-.5)*2.,1.-u.y);
   float w=.217+.139*p.y,d=abs(p.x-.53-.099*p.y)/w;
   float mask=(1.-smoothstep(.694,1.013,d))*(1.-smoothstep(.49,.997,p.y));
   float sash=smoothstep(.0,.136,min(abs(p.y-.366),d));
   float a=(night+.61*dusk+.14*dawn)*mask*(.083+.157*sash)*(.965+.035*sin(time*3.126+u.x));
   gl_FragColor=vec4(1.,.537,.117,a);
  }`,{},{transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 lightStrip.position.set(x,.024,z+1.992)
}

// The folds follow viewing direction at sky distance. The lower edges are
// finer and brighter than their veil; foreground mountains occlude both.
function alpineVeil(){
 const veil=draw(new T.SphereGeometry(114,52,20),
 `varying vec3 D;void main(){
   D=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
 }`,
 `varying vec3 D;
 vec3 curtain(vec2 p,float turn,float t){
  float u=p.x+turn;
  float bend=.437+.096*sin(3.38*u+t)+.078*cos(6.1*u-.53*t)+.021*sin(15.92*u+2.*t);
  float h=p.y-bend+.013*cos(23.*u-t);
  float k=smoothstep(-.025,.007,h)*(1.-smoothstep(.042,.362,h));
  float w=u+.157*h-.112*turn+.022*sin(t*1.23+u*15.);
  float beams=.39+.38*noise(vec2(73.*w,.087*t))+.19*noise(vec2(228.*w,t*.416));
  float tint=smoothstep(.018,.235,h);
  vec3 light0=mix(vec3(.091,1.,.686),vec3(.051,.347,.737),tint);
  float a=.859-.283*cos(5.51*u-.49*t);
  float film=exp(-164.*h*h)+.43*exp(-39.*h*h);
  return a*(.62*k*light0*beams+.076*film*vec3(.08,.899,.918));
 }
 void main(){
  vec3 dir=normalize(D);
  if(dir.y<.122||dir.y>.964)discard;
  vec2 p=vec2(atan(dir.x,-dir.z),asin(dir.y));
  float t=.133*time;
  vec3 c=curtain(p,0.,t)+.493*curtain(p+vec2(.162,.107),3.4,-.681*t);
  float a=(night+.182*dawn+.112*dusk)*(.74+.26*smoothstep(-.73,.01,p.x));
  a*=1.-smoothstep(2.34,3.111,abs(p.x));
  gl_FragColor=vec4(c,.903*a);
 }`,{},{side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 veil.frustumCulled=false
 updates.push(()=>{veil.visible=night.value+dusk.value+dawn.value>.004})
 // Low sweeping snow only at the banks, kept clear of the central path.
 const points=[],g=new T.BufferGeometry()
 for(let i=0;i<166;i++){
  const u=(i*.6180339)%1,x=(i%2?1:-1)*(3.277+.893*sin(i*3.941))
  points.push(x,.121+.542*u**2,-7.931+14.426*((i*.15913)%1))
 }
 attr(g,'position',points,3)
 const drift=new T.Points(g,new T.ShaderMaterial({
  uniforms:{...shared,scale:pointScale},transparent:true,depthWrite:false,
  vertexShader:`uniform float time,night,dawn,dusk,scale;varying vec4 wave;
   void main(){
    float k=fract(163.17*position.z);
    float t=fract(k+time*(.112+.131*k));float wind=sin(3.14159*t);
    vec3 p=position+vec3((t-.5)*5.42,.304*wind*wind,.316*sin(k*15.+t*4.));
    vec4 a=modelViewMatrix*vec4(p,1.);
    float opacity=wind*wind*smoothstep(.304,2.39,-a.z)*(.087+.149*dawn+.086*night);
    wave=vec4(mix(vec3(.841,.959,1.),vec3(.362,.797,1.),night)+vec3(.14,-.08,-.157)*dusk,opacity);
    gl_Position=projectionMatrix*a;
    gl_PointSize=clamp((1.125+.598*k)*scale/max(-a.z,1.),4.,184.);
   }`,
  fragmentShader:`varying vec4 wave;void main(){
   vec2 d=(gl_PointCoord-.5)*vec2(2.,7.8);
   gl_FragColor=vec4(wave.rgb,wave.a*(1.-smoothstep(.023,1.,length(d))));
  }`
 }))
 drift.frustumCulled=false;drift.userData.airPoints=points.length/3;scene.add(drift)
}

function alpinePeaks(){
 // A single warped ridge profile per peak. The cornice bulges beyond
 // the blue clefts and bends across the wind instead of a hard pyramid.
 for(let i=0;i<15;i++){
  const a=i*tau/15+.024,R=32+2.5*sin(12.74*i),x=R*cos(a),z=R*sin(a)
  let h=12.7+6.4*(.5+.5*sin(i*1.94)),b=8.6+3.1*sin(7.6*i)
  if(i===10){h=14.61;b=11.54}
  if(i===11){h=21.336;b=12.812}
  if(i===12){h=15.364;b=9.851}
  const bands=[[-.11,1.06],[.13,.86],[.39,.643],[.537,.501],[.56,.495],[.582,.523],[.604,.509],[.71,.376],[.82,.268],[.91,.146],[.967,.092],[.996,.047],[1,.002]]
  function shape(u,r,t){
   const snout=.135*sin(3*u+i)+.039*sin(8*u+i*.78)+.018*cos(11*u+.768*i)
   const roll=clamp(1-abs(4.14*(t-.593)))
   const f=r*(1+.113*sin(5*u+.66*i+t)+.063*cos(9*u+i))
   return [f, t+roll*snout,1.81*t*t+.461*sin(.29*t*h+i),.891*max(0,t)**1.57]
  }
  townLathe(x,0,z,bands.map(([d,r])=>[d*h,r*b]),32,(p,n,l)=>{
   const row=floor(l/32),ivory=row>3
   const gain=clamp(.23+.487*n.y+.153*p.y/h+.073*n.x)
   const ridge=.119*sin(p.x*.71+p.y*.346+i)+.097*cos(p.x*1.498+i)
   const side=clamp(gain+.327*n.x+ridge)
   return ivory?mix(0x5393cc,0xfffffa,side):mix(0x265d9a,0x93c1d9,side)
  },0,(u,r,t)=>{
   const [R,y,dx,dz]=shape(u,r,t/h)
   return [R,y*h,dx,dz]
  })
 }
}
function alpineGondola(){
 let left=v(-19.3,13.98,-18.1),right=v(19.34,7.22,-4.24)
 function route(t){
  let p=left.clone().lerp(right,t);p.y-=4*t*(1-t)*1.879;return p
 }
 for(let k of [-1,1])curve(Array.from({length:25},(_,i)=>route(i/24).add(v(0,0,k*.238))),.045,.045,0x3b4354,31,6)
 // The two line ends terminate in turnback stations instead of cutting
 // off in open sky. Paired legs leave the swinging cabin a clear passage.
 for(let u of [0,1]){
  const p=route(u),x=p.x,y=p.y,z=p.z,start=P.length
  for(let j of [-1,1]){
   const Z=z+1.312*j
   for(let k of [-1,1]){
    pole(v(x+k*1.121,-.063,Z),v(x+k*.663,y+.183,Z),.221,.112,0x185278,8)
    pole(v(x+k*1.108,0,Z),v(x+k*1.066,1.447,Z),.263,.214,0xe19524,8)
   }
   for(let i=0;i<6;i++){
    let s=i%2?1:-1
    beam(v(x+s*(1.121-.076*i),i*y/6,Z),v(x-s*(1.045-.076*i),(i+1)*y/6,Z),.086,.081,0x407e98)
   }
   pole(v(x,y,z+j*.18),v(x,y,z+j*.338),.313,.313,0x263952,14)
   pole(v(x,y,z+j*.339),v(x,y,z+j*.37),.137,.137,0xf99c0e,10)
  }
  box(x,y+.285,z,2.111,.167,3.237,0x174868)
  box(x,y+.543,z,2.083,.389,3.163,0xbc3417)
  box(x,y+.798,z,2.198,.186,3.289,0xf4fbff)
  for(let j of [-1,1])orb(x+j*.716,y+.873,z,.414,.153,1.617,0xe7f8ff)
  townTurn(start,x,z,-.344)
 }
 for(let u of [.202,.835]){
  let a=route(u),x=a.x,z=a.z
  for(let j of [-1,1]){
   pole(v(x+j*.744,0,z),v(x+j*.234,a.y+.174,z),.189,.122,0x34678c,9)
   pole(v(x+j*.741,0,z),v(x+j*.691,1.684,z),.217,.244,0xf5ae28,10)
   for(let k=0;k<6;k++){
    beam(v(x+j*(.697-.074*k),1.599+k*(a.y-1.901)/6,z),v(x-j*(.697-.074*(k+1)),1.599+(k+1)*(a.y-1.901)/6,z),.078,.07,0x4487a7)
   }
  }
  box(x,a.y-.163,z,2.36,.334,.785,0x316887)
  box(x,a.y+.029,z,2.39,.106,.792,0xfafaff)
 }
 const g=townMobile(()=>{
   // Grip, offset hanger, rolled cabin shell and the dark gasket of each pane.
   for(let j of [-1,1]){
    box(0,.003,j*.248,1.01,.153,.097,0x273541)
    pole(v(.266*j,-.062,.471),v(.266*j,-.062,.547),.13,.13,0x9ca4bc,11)
    pole(v(.266*j,-.062,.543),v(.266*j,-.062,.579),.063,.063,0x28435e,11)
   }
   curve([[.271,-.006,0],[.245,-.42,0],[.069,-.492,0],[0,-.913,0]],.092,.085,0x2b476b,11,7)
   townPanel(0,-1.925,0,2.678,1.944,1.649,.439,0xe73c3a)
   townPanel(0,-1.927,0,2.789,.169,1.72,.083,0xffbf40)
   townPanel(0,-1.071,0,2.815,.38,1.717,.174,0x145c76)
   townPanel(0,-.922,0,2.866,.212,1.758,.079,0xe5f8ff)
   for(let j of [-1,1]){
    for(let k of [-1,1]){
     townPanel(k*.592,-1.587,j*.84,1.065,.711,.113,.161,0x343348)
     townPanel(k*.592,-1.595,j*.904,.953,.602,.047,.101,0x7fd3ec,0)
     box(k*.592-.224,-1.581,j*.937,.054,.496,.027,0xe6fffe,[0,0,-.347],2)
    }
    box(j*1.356,-1.608,0,.115,.691,1.17,0x253b63)
    box(j*1.424,-1.61,0,.036,.546,1.023,0x74c5eb)
    pole(v(0,-2.392,j*.836),v(0,-2.392,j*.906),.273,.273,0xffd143,17)
    orb(j*.991,-2.447,.773,.149,.132,.122,0xfffda9,null,2)
   }
   star(0,-2.387,.918,.184,red,0)
   box(0,-2.913,0,2.076,.152,1.22,0x304760)
  })
 // Ease at each terminal instead of a hard wrap in clear sky.
 updates.push(t=>{
  const k=.5+.482*sin(t*.121+.123),p=route(k)
  g.position.copy(p);g.rotation.y=-.34;g.rotation.z=.049*sin(t*.923)-.039*cos(t*.3)
 })
}
function pisteGate(x,z,s,num){
 const hue=[0x18aa35,0xe93511,0x006fc2][num-1],dark=[0x177044,0x892802,0x14376c][num-1]
 let R=1.256*s,h=.79*s
 for(let j of [-1,1]){
  let X=x+j*R
  cyl(X,0,z,.1*s,h,0x206396,0,.094*s,10)
  cyl(X,0,z,.207*s,.241*s,hue,0,.178*s,10)
  for(let i=0;i<3;i++)cyl(X,h*(.18+.263*i),z,.11*s,.063*s,i%2?chalk:hue,0,.114*s,9)
  for(let k=0;k<2;k++)orb(x+j*(.687-.032*k)*s,h+R+(.128+.232*k)*s,z,s*(.532-.091*k),.221*s,.127*s,hue,[0,0,.276*j])
 }
 for(let i=0;i<17;i++){
  let a=i*PI/17,b=(i+1)*PI/17
  let u=v(x+R*cos(a),h+R*sin(a),z),w=v(x+R*cos(b),h+R*sin(b),z)
  pole(u,w,.111*s,.111*s,i%2?hue:0xffefc0,8)
  if(i>3&&i<14)orb(u.x,u.y+.126*s,z,.204*s,.107*s,.149*s,0xf5fcff)
 }
 let y=h+R+.31*s
 orb(x,y,z,.626*s,.654*s,.178*s,dark)
 orb(x,y,z+.084*s,.549*s,.601*s,.172*s,hue)
 townInk(String(num),x,y,z+.266*s,.813*s,1.14*s,num===3?'#ffdd4d':'#fff4db','#2c3252')
 for(let i=0;i<5;i++)orb(x+(i-2)*.154*s,y+(.568-.027*(i-2)**2)*s,z+.084*s,.183*s,.128*s,.138*s,0xfaffff)
 let end=2.56*s
 for(let j of [-1,1]){
  let line=v(x+j*R,.147,z+.06)
  beam(line,v(x+j*(R+.352*s),.099,z+end),.104*s,.143*s,dark)
  for(let i=0;i<4;i++)orb(x+j*(R+.082*i*s),.239,z+(i+.31)*end*.24,.114*s,.099*s,.287*s,0xf4fbff)
 }
 shade(x,z,1.74*s,.517*s,.73)
}
function skiChalet(){
 const x=-2.582,z=-10.151,w=6.122,h=3.633,d=4.612
 // Deep horizontal hewn logs, staggered endgrain and snow dressed gable.
 box(x,h*.5,z-d*.5,w,h,d,0x824433)
 for(let i=0;i<12;i++){
  let y=.17+i*.298,c=i%2?0xc46b2c:0xe1893f
  pole(v(x-w/2-.168,y,z),v(x+w/2+.168,y,z),.177,.177,c,9,6)
  for(let j of [-1,1]){
   let u=x+j*(w/2-.076),e=z+.23+.127*(i%2)
   pole(v(u,y,z-d),v(u,y,e),.179,.179,c,9,6)
   pole(v(u,y,e),v(u,y,e+.02),.147,.147,0xeeb374,9)
   pole(v(u+.016,y,e+.021),v(u+.016,y,e+.028),.074,.074,0xb77142,9)
  }
 }
 townCap(x,z,w,h,d,2.596,0xf0f8ff,0x903618,'ski')
 alpineHouseTrim(x,z)
 for(let j of [-1,1]){
  const u=x+j*1.933
  townPanel(u,1.774,z+.18,1.596,1.733,.214,.172,0xbb7255)
  townPanel(u,1.774,z+.278,1.443,1.522,.147,.086,0xffb745,0)
  box(u,1.794,z+.377,1.497,.084,.08,0xb5744b)
  box(u,1.809,z+.377,.097,1.537,.08,0xb5744b)
  for(let k of [-1,1])box(u+k*.848,1.772,z+.285,.115,1.722,.178,0xefdbbf)
  box(u,.938,z+.324,1.941,.192,.504,0xc0733c)
  for(let k=0;k<6;k++)orb(u+(k-2.5)*.29,1.087,z+.45,.246,.105+.08*cos(k),.221,0xf4faff)
  for(let k=0;k<=8;k++){
   const p=v(x+.83*j+k*.256*j,3.164-.379*sin(PI*k/8),z+.458)
   orb(p.x,p.y,p.z,.188,.159,.172,k%2?0x149979:0x127665)
   if(k%3===0)orb(p.x,p.y-.126,p.z+.069,.079,.083,.089,k%2?0xff4861:gilt,null,2)
  }
 }
 townPanel(x,4.181,z+.327,2.731,1.144,.263,.263,0x622b13)
 townPanel(x,4.198,z+.492,2.537,.939,.126,.162,0xc83514)
 townInk('滑雪屋',x,4.213,z+.59,2.371,1.045,'#fff2ac','#73200b')
 // Crossed rounded skis and a stitched white snowflake under the eave.
 for(let j of [-1,1]){
  townPanel(x,5.344,z+.452+j*.053,.177,1.742,.094,.088,j===1?0x1f9bd4:0xe03a10,0,[0,0,j*.921])
  orb(x+j*.658,5.847,z+.527-j*.053,.129,.077,.117,0xffefa7,[0,0,.528*j])
 }
 orb(x,5.381,z+.578,.359,.359,.118,0x1695c2)
 for(let i=0;i<6;i++){
  let a=i*PI/3
  pole(v(x,5.381,z+.713),v(x+.267*cos(a),5.381+.267*sin(a),z+.713),.029,.024,0xfff6d9,6)
 }

 for(let i=-4;i<=4;i++)orb(x+i*.282,4.778+.043*cos(i*1.4),z+.456,.258,.112,.206,0xf5fbff)
 townDoor(x,.028,z+.167,1.34,2.52,0xac5b50,0xc3764b,0xffd58a)
 lamp(x,3.115,z+.579,1.151)
 for(let n=0;n<3;n++)box(x,.041+n*.081,z+1.031-.211*n,2.17-.14*n,.096,.697,0xbc6f43,null,6)
 let X=x-1.438,Z=z-1.76
 box(X,5.802,Z,.696,2.828,.726,0x9f3421,null,3)
 box(X,7.052,Z,.938,.224,.907,0x4f2e23)
 box(X,7.204,Z,.937,.137,.931,0xf5fdff)
 for(let i=0;i<5;i++)orb(X+.354*sin(1.256*i),7.301,Z+.391*cos(1.256*i),.264,.139,.234,0xf9fdff)
 let g=new T.BufferGeometry(),ps=[]
 for(let i=0;i<19;i++)ps.push(i/19,sin(i*95.33),cos(i*913.7))
 attr(g,'position',ps,3)
 let puffs=new T.Points(g,new T.ShaderMaterial({uniforms:{...shared,scale:pointScale},transparent:true,depthWrite:false,
 vertexShader:`uniform float time,scale;varying float k;void main(){
 float t=fract(position.x+time*.129);k=sin(3.1415926*t);
 vec3 p=vec3((2.8+.59*position.z)*t+.21*sin(t*13.),t*4.41,.37*t*position.y);
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp((.427+t*1.86)*scale/max(1.,-mv.z),2.,144.);
 }`,fragmentShader:`varying float k;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.96,.94,.179*k*(1.-smoothstep(.11,.49,r)));}`}))
 puffs.position.set(X,7.207,Z);puffs.frustumCulled=false;scene.add(puffs)
 shade(x,z,4.36,2.89,.82)
}
function skiRack(x,z){
 const start=P.length
 for(let j of [-1,1]){
  let u=x+j*.941
  cyl(u,0,z,.109,1.37,0x9d5635,6,.103,9);orb(u,1.409,z,.152,.07,.145,0xf7fcff)
 }
 box(x,1.21,z,2.134,.193,.186,0xaa613f,null,6)
 box(x,.187,z,2.113,.19,.349,wood,null,6)
 for(let i=0;i<4;i++){
  let u=x+.391*(i-1.5),k=i<2?0xd93a4b:0x318dc7,h=1.882+.143*(i>1)
  townPanel(u,h*.5,z+.16,.298,h,.145,.113,k)
  townPanel(u,h-.082,z+.193,.296,.191,.141,.092,k,0,[.44,0,0])
  for(let j of [0,1])box(u,h-.376-.128*j,z+.247,.292,.084,.053,0xffe579,[0,0,.182])
  box(u,.839,z+.237,.222,.951,.071,0x2a4260)
  for(let j of [0,1])townPanel(u,.586+j*.517,z+.332,.234,.197,.154,.043,0xd5edff)
 }
 for(let j of [-1,1]){
  pole(v(x+j*1.1,0,z+.284),v(x+j*1.332,1.88,z),.026,.029,0x27354b)
  pole(v(x+j*1.306,1.679,z+.025),v(x+j*1.356,1.944,z),.054,.047,red)
  cyl(x+j*1.119,.116,z+.261,.134,.034,navy)
 }
 townTurn(start,x,z,-.608)
 for(let j of [-1,1])cyl(x+j*.713,1.312,z+j*.493,.041,1.118,0xa36247,6,.038,8)
 townNotice(x,2.529,z,'凯文教练','滑雪课',0x136b96,1.936,-.608)
 for(let i=-3;i<=3;i++)orb(x+i*.226,3.052+.039*cos(i*1.439),z+i*.158,.191,.09,.183,0xf5fdff)
 shade(x,z,1.659,.733,.81,.608);block(x,z,1.328)
}
function snow(){
 ground(3);alpinePeaks();alpineRun();alpineVeil()
 for(let i=0;i<46;i++){
  let a=i*2.4,R=r(19,24),x=cos(a)*R,z=sin(a)*R
  if(z<-16&&x>-5.2&&x<11.432)x=x>3?x+10.754:x-9.167
  pine(x,z,(z<0&&x>-9&&x<11)?r(3.44,5.2):r(4,8.9),true)
 }
 skiChalet();alpineGondola();skiRack(4.964,-.641)
 for(let i=0;i<3;i++)pisteGate(2.316+i*3.24,-9.634-i*1.068,1.117-i*.106,3-i)
 for(let j of [-1,1]){
  for(let i=0;i<5;i++){
   let x=j*r(6.18,9.1),z=i*3.31-6.84
   if(i===0&&j===1)continue
   if(i===1&&j===1)x=8.91
   pine(x,z,r(4.46,7.96),true)
   orb(x,.04,z,2.132,.583,1.984,0xe2efff)
  }
  let u=j===1?6.876:-5.967,Z=-5.986
  lightPost(u,Z,3.25);lightPost(j*5.672,1.593,3.331)
  orb(u,3.691,Z,.304,.151,.299,0xf8fcff)
  for(let k=0;k<13;k++)orb(j*(5.47+.49*sin(k*2.1)),.043,-6.45+k*1.256,1.177,.367+.102*sin(k*6.54),1.299,k%2?0xdfefff:0xbfdffc)
 }
 let X=-3.173,Z=-3.479
 shade(X,Z,1.83,1.42)
 for(let [h,w] of [[.77,.96],[1.84,.724],[2.86,.58]])
  orb(X,h,Z,w,w,w,(p,n)=>mix(0xa0c7ed,0xfffeff,clamp(.76+.47*n.y+.161*n.x)))
 // Brim braid, knit fringe and carved jewel instead of flat hat and nose.
 for(let i=0;i<18;i++){
  let a=i*tau/18
  orb(X+.481*sin(a),3.398,Z+.481*cos(a),.059,.043,.028,0xffae1a,[0,a,-.52])
 }
 for(let j of [-1,1]){
  orb(X+j*.34,2.741,Z+.462,.091,.048,.043,0xf9a064)
  orb(X+1.238*j,2.249,Z,.186,.071,.133,0xffe68a,[0,0,.574*j])
 }
 for(let i=-2;i<=2;i++){
  let u=X+.287+i*.061
  pole(v(u,1.785,Z+.769),v(u+.035,1.623-.031*sin(i*8.4),Z+.778),.029,.022,i%2?0xffc214:0xc42616,6)
 }
 cyl(X,3.24,Z,.77,.11,navy);cyl(X,3.29,Z,.469,.67,navy);cyl(X,3.37,Z,.484,.18,red,7)
 orb(X,3.961,Z,.481,.099,.473,0xf3fcff)
 star(X+.171,3.433,Z+.453,.139,gilt)
 cyl(X,2.35,Z,.638,.22,red,7);box(X+.231,2.07,Z+.69,.3,.692,.14,red,[.17,0,.23],7)
 for(let k=0;k<3;k++)box(X+.21+.022*k,2.009-.106*k,Z+.792,.316,.061,.048,0xffd663,[0,0,.23])
 for(let j of [-1,1]){
  orb(X+j*.24,2.89,Z+.526,.069,.082,.066,ink)
  orb(X+j*.24-.011,2.919,Z+.584,.026,.026,.019,white,null,2)
  beam(v(X+.51*j,1.76,Z),v(X+1.36*j,2.34,Z),.088,.079,trim)
  orb(X+j*1.35,2.35,Z,.171,.24,.145,red,null,7)
  orb(X+j*1.207,2.32,Z+.033,.087,.119,.119,red,null,7)
 }
 for(let i=-2;i<=2;i++)orb(X+.114*i,2.582+.019*i*i,Z+.515,.035,.034,.027,ink)
 geom(new T.IcosahedronGeometry(.207,1),v(X,2.762,Z+.563),unit,(p,n)=>mix(0x861018,0xff2c09,clamp(.746+.362*n.y+.221*n.x)),[.16,0,-.218],5)
 laneGleam([[X,2.785,Z+.795,.71,1],[X+.171,3.433,Z+.542,.526,1]])
 orb(X-.047,2.836,Z+.718,.048,.034,.028,0xfff3e3,null,2)
 for(let y of [1.47,1.79,2.09])orb(X,y,Z+.72,.084,.084,.084,navy)
 block(X,Z,1.26)
 action('摇落初雪',X,3.637,Z,'snow',snowfall,1.884)
 way(0,-2.561,1.391,-9.257);way(4,5.556,2.443,-10.119)
 let g=new T.BufferGeometry(),a=[]
 for(let i=0;i<1672;i++)a.push(r(-14,14),r(0,14),r(-14,10))
 attr(g,'position',a,3)
 let snowflakes=new T.Points(g,new T.ShaderMaterial({uniforms:{...shared,scale:pointScale},vertexShader:`
 uniform float time,scale;varying float a;
 void main(){
 vec3 p=position;float k=fract(position.x*84.34+position.z*42.13);p.y=mod(p.y-time*(.46+.793*k),14.);
 p.x+=sin(time*.68+position.z+p.y*.43)*(1.+.45*k);p.z+=.48*cos(.471*time+p.y*.7+position.x);
 vec4 mv=viewMatrix*vec4(p,1.);a=(.43+.483*k)*smoothstep(.283,1.15,-mv.z)*smoothstep(0.,.36,p.y);
 gl_PointSize=clamp((.034+k*.071)*scale/max(.35,-mv.z),1.35,17.);gl_Position=projectionMatrix*mv;}`,fragmentShader:`
 varying float a;void main(){
 vec2 u=gl_PointCoord-.5;float r=length(u);
 float shine=max(0.,1.-r*3.2)*.81+.29*(1.-smoothstep(.19,.47,r));
 gl_FragColor=vec4(.94,.98,1.,a*shine);
 }`,transparent:true,depthWrite:false}))
 scene.add(snowflakes);updates.push(t=>g.setDrawRange(0,t<storm?1672:[87,232,378][airMode]))
}
