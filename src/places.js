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

// Layered rose-petal plaster and a flared, stitched candy cap. Only the
// outward-facing windows get returns/mullions on the small rear turrets.
function townTurret(x,z,w,h,rise,c,flag=true){
 const hero=flag,apricot=0xffd897,milk=0xfff1ce,metal=0xffc754
 const a0=w>2?.85:1
 let plaster=[[0,w*1.06],[.26,w*1.06],[.57,w],[h*.43,w*.935],[h-.88,w*.91],[h-.46,w],[h-.33,w*1.11],[h,w*1.14]]
 townLathe(x,0,z,plaster,32,(p,n)=>mix(0xffd6a1,0xfff3d0,clamp(.45+.36*p.y/h+.19*n.z)),3)
 for(const [y0,d0,l0,tint] of [[0,1.099,.26,0xd19271],[.27,1.079,.19,apricot],[h*.49,.965,.137,apricot],[h-.871,.994,.162,milk],[h-.742,1.012,.071,metal],[h-.37,1.132,.146,apricot],[h-.22,1.151,.174,milk]])
  cyl(x,y0,z,d0*w,l0,tint,0,d0*w,32)
 if(hero){
  // The front of the tall drum is occupied by the clock, not a third window.
  for(let i=0;i<8;i++){
   let a=PI*i/4
   if(i>2&&i<6)continue
   for(let k of [0,1]){
    if(i===0&&k===1)continue
    const start=P.length,H=min(1.44,h*.165)
    townGlass(x,k?h*.611:h*.241,z+w*(k?.906:.959),.346*w,H,0xbb856a,0x94dceb)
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
 for(let [altura,ra,trim] of [[.006,.991,0xffd678],[.086,.973,0xffecb8],[.747,.27,metal]])
  rim(x,h+rise*altura,z,W*ra,hero?.057:.043,trim,5)
 if(hero)for(let i=0;i<12;i++){
  const a=i*tau/12,d=cos(a),b=sin(a)
  orb(x+W*.90*b,h-.081,z+W*.90*d,W*.217,.241,.136,0xffe3ac,[0,a,0])
  orb(x+W*.927*b,h-.174,z+W*.927*d,.061,.084,.056,metal,null,5)
  if(w>2||i%2===0){
   const cord=profile.slice(4,-1).map(([q,rad])=>v(x+b*W*rad*1.025,h+rise*q+.035,z+d*W*rad*1.025))
   curve(cord,.026,.018,mix(c,0xffefc0,.42),11,5)
  }
 }
 const top=h+rise
 orb(x,top,z,.191,.228,.191,metal,null,5)
 if(hero)townPennon(x,top+.065,z,w>2?1.05:.763,0xf44f62)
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

function ground(kind=0){
 draw(new T.PlaneGeometry(85,85).rotateX(-PI/2),`varying vec3 W;void main(){W=position;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec3 W;uniform float kind;
 // Petal rosette in floor coordinates. Fade the fine linework at a distance
 // instead of letting grout or the compass vanish into a shimmering grid.
 float townBlossom(vec2 q,float n,float spread){
  float a=atan(q.y,q.x),d=length(q);
  float petal=.708-.228*cos(n*a),aa=max(.019,fwidth(d));
  return 1.-smoothstep(petal-spread-aa,petal-spread+aa,d);
 }
 void main(){
  vec2 p=W.xz,q=p+vec2(0.,3.8);
  float d=length(q),a=atan(q.y,q.x);
  float pix=max(length(dFdx(p)),length(dFdy(p)));
  float fine=1.-smoothstep(.032,.183,pix);
  float fleck=(noise(p*3.1)-.5)*.048+(noise(p*21.)-.5)*.028*fine;
  float occ=shade(p)*(.59+.41*sunOcclusion(W));
  vec3 raw=vec3(.963,.869,.717);
  if(kind==0.||kind==2.){
   // Smaller stones on the lane, larger hand-cut blocks approaching the plaza.
   vec2 u=p*vec2(.82,1.08)+.103*vec2(noise(p*.83),noise(4.1-p*.89));
   vec2 grid=floor(u),f=fract(u);float da=5.,db=5.,seed=0.;
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 o=vec2(float(i),float(j)),id=grid+o;
    vec2 offset=o+.24+.52*vec2(hash(id),hash(id+18.13))-f;
    float e=dot(offset,offset);
    if(e<da){db=da;da=e;seed=hash(id-8.91);}else db=min(e,db);
   }
   float gap=sqrt(db)-sqrt(da);
   vec3 peb=mix(vec3(.908,.783,.656),vec3(1.,.945,.816),seed);
   float aa=clamp(fwidth(gap)*.56,.007,.085);
   raw=mix(vec3(.803,.671,.567),peb+.038*(1.-smoothstep(.047,.178,gap)),smoothstep(.021-aa,.048+aa,gap));
   if(kind==0.){
    float k=d*1.76,section=floor(k),wedges=4.*floor(.5+section*1.37);
    vec2 tile=vec2((a/6.283185+.5)*wedges+.5*mod(section,2.),k);
    float seed=hash(floor(tile));
    float joint=.5-max(abs(fract(tile.x)-.5),abs(fract(tile.y)-.5));
    vec3 marble=mix(vec3(.98,.862,.742),vec3(1.,.97,.856),seed);
    if(section==5.||section==10.)marble=mix(vec3(.718,.797,.788),vec3(.56,.763,.783),seed);
    if(section==8.)marble=mix(vec3(.943,.757,.56),vec3(.99,.86,.678),seed);
    marble*=1.-.184*(1.-smoothstep(.009,.053,joint))*fine+.034*(1.-smoothstep(.051,.113,joint));
    raw=mix(marble,raw,smoothstep(6.775,6.86,d));
    float trim=min(abs(d-3.46),abs(d-5.617));
    raw=mix(raw,vec3(.986,.761,.442),.82*(1.-smoothstep(.022,.049+pix*.46,trim)));
    float s=6.283185/12.,angle=mod(a+s*.5,s)-s*.5;
    vec2 motif=vec2(sin(angle)*d,cos(angle)*d-4.032);
    float flower=townBlossom(motif/.395,5.,.0);
    raw=mix(raw,vec3(.94,.657,.526),.46*flower);
    raw=mix(raw,vec3(1.,.939,.734),.95*(1.-smoothstep(.064,.108,length(motif))));
   }else{
    // A mint apron of small pavers beneath the street's semicircular benches.
    float s=length(p-vec2(.14,1.56));
    float t=1.-smoothstep(.27,.31+pix,abs(s-3.358));
    raw=mix(raw,raw*vec3(.772,1.005,1.037),.56*t);
   }
  }else if(kind==1.){
   vec2 uv=p*.827,f=abs(fract(uv)-.5);
   float chess=mod(floor(uv.x)+floor(uv.y),2.);
   float seam=.5-max(f.x,f.y),id=hash(floor(uv));
   raw=mix(vec3(1.,.951,.862),vec3(.482,.56,.661),chess);
   raw*=.98+.045*id-.13*(1.-smoothstep(.002,.027,seam))*fine;
   float tip=dot(abs(fract(uv+.5)-.5),vec2(1.));
   raw=mix(raw,vec3(.99,.807,.579),fine*(1.-smoothstep(.045,.061,tip)));
   // The coloured reflection comes from an imaginary light through the
   // overhead rosette. Gold scratches catch along the central runner.
   vec2 q0=(p-vec2(-2.67,-.02))*vec2(.548,.429);
   float a0=atan(q0.y,q0.x),d0=length(q0);
   float mask=townBlossom(q0,8.,-.11)*smoothstep(.21,.36,d0);
   vec3 jewel=mix(vec3(1.,.717,.735),vec3(.534,.898,1.),smoothstep(-.22,.14,sin(4.*a0)));
   raw=mix(raw,jewel,(.39+.023*sin(time*.77+a0))*mask);raw+=.122*exp(-d0*d0);
   vec3 V=normalize(cameraPosition-W);
   raw+=vec3(.17,.166,.129)*pow(clamp(1.-V.y,0.,1.),4.)*(.45+.45*id);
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
 for(let [y,R,b,h,c] of [[0,2.81,2.74,.14,0xa77358],[.14,2.73,2.65,.15,sand],[.29,2.56,2.57,.31,0x75b9b6],[.59,2.59,2.69,.135,chalk],[.72,2.46,2.46,.04,0x26bee1],[.75,.78,.39,.73,sand],[1.42,.84,1.2,.21,stone],[1.64,1.23,1.24,.083,gilt],[1.73,1.14,1.14,.033,0x80f6ff],[1.7,.32,.15,.64,stone]])cyl(x,y,z,R,h,c,0,b,56)
 for(let [y,R,w,c] of [[.745,2.594,.117,chalk],[.275,2.64,.036,gilt],[.571,2.59,.042,gilt],[1.685,1.22,.045,0xffdc71],[1.34,.55,.062,brass]])
  rim(x,y,z,R,w,c,5)
 for(let i=0;i<24;i++){
  let a=tau*i/24,u=sin(a),w=cos(a)
  orb(x+2.57*u,.426,z+2.57*w,.17,.128,.08,i%2?0xd5f6d7:gilt,[0,a,.03],i%2?0:5)
  orb(x+.817*u,1.518,z+.817*w,.14,.11,.295,i%2?0xf7c882:0xffe9b6,[0,a,.08])
  pole(v(x+.66*u,.767,z+.66*w),v(x+.35*u,1.41,z+.35*w),.077,.046,i%2?0xffecbf:0xf8ce80,6)
  if(i%2===0){
   const f=a+.12
   box(x+2.59*sin(f),.848,z+2.59*cos(f),.029,.021,.194,sand,[0,f,0])
  }
 }
 townLathe(x,1.309,z,[[0,.459],[.05,.69],[.134,.922],[.291,1.177],[.358,1.237],[.391,1.22],[.413,1.18]],96,
  (p,n)=>mix(0x78cac4,0xdcffdc,clamp(.51+.4*n.y+.14*sin(12*Math.atan2(p.z,p.x)))),0,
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
  vec3 c=mix(vec3(.147,.62,.851),vec3(.443,1.,.986),.19*r+f);
  c+=vec3(.52)*smoothstep(.6,.775,noise(4.*p+f))+.31*exp(-d*10.);
  c+=.42*pow(max(0.,sin(d*30.-t*6.+.15*wash)),5.)*exp(-4.*d);
  c*=.92-.31*smoothstep(2.29,2.5,r);
  c+=vec3(.27,.34,.37)*smoothstep(.14,.73,1.-abs(normalize(W-cameraPosition).y))*.76;
  gl_FragColor=vec4(atmosphere(light(c)+vec3(.015,.052,.075),W),1.);
 }`)
 water.position.set(x,.783,z)
 const pos=[],data=[]
 for(let j=0;j<12;j++){
  let a=j*PI/6,len=j%2?1.93:2.24
  let u=cos(a),w=sin(a),y=j%2?2.12:2.35
  let p0=v(x+.66*u,1.78,z+.66*w),p1=v(x+len*u,.798,z+len*w)
  pole(v(x+.59*u,1.674,z+.59*w),p0,.071,.093,gilt,9,5)
  let arc=new T.QuadraticBezierCurve3(p0,v(x+(1.19+.13*(j%2))*u,y+.32,z+(1.19+.13*(j%2))*w),p1)
  let geo=new T.TubeGeometry(arc,21,.035,6,false)
  geom(geo,v(),unit,(p,b,i)=>mix(0x24b7e0,0xc3faff,.57+.4*b.y),null,2)
  for(let i=0;i<32;i++){
   pos.push(x,z,a)
   data.push(j%2,r(),r(),i>17?1:0)
  }
 }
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
 }`,fragmentShader:`varying float opacity;
 void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.88,.997,1.,opacity*(1.-smoothstep(.18,.49,d)));}`}))
 m.frustumCulled=false;scene.add(m)
 heart(x,2.76,z,.62,gilt,5);heart(x,2.76,z+.16,.477,0xf96982);heart(x,2.76,z+.252,.302,0xff8ca6)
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
 for(let [y,R,h,c,b] of [[0,.453,.119,0x623449,.426],[.113,.373,.185,0x933344,.341],[.284,.335,.909,0xf46a70,.339],[1.184,.401,.11,0xc35064,.432],[1.289,.42,.613,0xf0526b,.434],[1.853,.523,.129,0xbf4a62,.514],[1.961,.492,.083,0xed2742,.435]])cyl(x,y,z,R,h,c,0,b,21)
 orb(x,2.016,z,.419,.261,.406,0xf83438)
 cyl(x,2.16,z,.082,.228,0x9c2745)
 orb(x,2.413,z,.115,.141,.129,gilt,null,5)
 for(let y of [.311,1.221,1.898])rim(x,y,z,y<1?.333:y<1.8?.412:.515,.022,0xffac3b,5)
 townPanel(x,1.568,z+.413,.592,.154,.117,.073,0x582b35)
 townPanel(x,1.672,z+.453,.604,.061,.165,.023,0xff6663)
 townPanel(x,.799,z+.348,.441,.307,.074,.052,0xffdf9f)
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
 shade(X,z,1.036,.61,.81);block(X,z,.807)
}
function squareKiosk(x,z,ice){
 const start=P.length,turn=ice?-.721:-.528
 const hue=ice?0xef95b0:0x62ba9f,e=ice?0xb95470:0x3e9982
 shade(x,z,2.239,1.802,.87,-turn);block(x,z,1.764)
 townPanel(x,1.702,z,2.804,3.32,1.72,.307,hue)
 townPanel(x,1.97,z+.887,2.611,1.751,.127,.19,0xffd768)
 townPanel(x,1.97,z+.975,2.423,1.511,.094,.156,ice?0xb16c72:0xbb8051,6)
 let Z=z+1.029
 // Scalloped cotton valance and chalkboard menus above the counter.
 for(let i=-4;i<=4;i++){
  let X=x+i*.293,h=i%2===0?ivory:(ice?0xfc77aa:0xe64a3e)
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
   orb(u,1.666,Z,.141,.154,.134,[0xff7e87,0xfef6d6,0xf3b653,0xbb74a3][(i+3)%4])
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
  townFlower(xx,1.177,Z+.316,.689,ice?0xff9594:0xffeb99)
 }
 let sign=townInk(ice?'冰淇淋':'薯条屋',x,3.222,Z+.128,2.629,.961,ice?'#fff3d9':'#fff3ae',ice?'#83214f':'#732934')
 if(ice){
  cyl(x,3.386,z+.068,.344,1.095,0xd4853c,0,.849,22)
  for(let i=0;i<5;i++)rim(x,3.69+i*.197,z+.068,.507+i*.088,.04,ivory)
  for(let i=0;i<4;i++)orb(x+.065*i,4.46+i*.237,z+.094,.922-.142*i,.386,.859-.127*i,i%2?0xffc7cf:0xfff2dc)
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
   geom(g,v(0,0,0),v(r1,1.382,r1),[0xff5274,0xffe5a1,0xf68b42,0xffedc7][i%4])
   let a=tau*i/12
   pole(v(.341*cos(a),-1.271,.341*sin(a)),v(.224*cos(a),-1.861,.224*sin(a)),.017,.016,wood,5)
  }
  cyl(0,-1.357,0,.294,.124,gilt,5,.37,16)
  cyl(0,-2.188,0,.241,.361,0xc8863c,0,.309,12)
  for(let t=0;t<3;t++)cyl(0,-2.161+t*.147,0,.269+.029*t,.048,ivory,0,.274+.029*t,13)
  orb(0,1.343,0,.172,.111,.172,brass)
  heart(0,.07,1.113,.49,0xffdc79,5)
  heart(0,.098,1.223,.384,0xeb5265)
  orb(-.13,.201,1.358,.076,.047,.026,0xfffbce,null,2)
 })
 m.position.set(x,y,z)
 updates.push(t=>{m.position.y=y+.19*sin(t*.77+x);m.position.x=x+.09*sin(t*.51);m.rotation.z=.061*sin(t*.95+z);m.rotation.y=.154*sin(t*.28)})
}
function plaza(){
 ground();castle();fountain(0,-3.8)
 box(0,.025,-8.523,2.74,.045,3.864,0xee6974,null,7)
 for(let j of [-1,1]){
  box(1.303*j,.052,-8.523,.051,.011,3.85,gilt)
  for(let k=0;k<12;k++)box(j*1.194,.057,-6.78-k*.312,.082,.013,.082,0xffdc77,[0,PI/4,0])
  for(let i=0;i<3;i++){
   let a=i*1.275
   beam(v(-1.092*j,.055,-6.63-a),v(1.092*j,.055,-7.798-a),.019,.019,0xef8151)
  }
  shop(j*12.18,-7.27,5.829,4.98,j<0?0x317797:0xc2412a)
  shop(j*13.31,-1.09,5.138,5.382,j<0?0xbe3933:jade)
  tree(j*9.08,-8.593,4.08);tree(j<0?-9.707:11.426,j<0?2.139:1.044,5.254,j<0)
  for(let a of [2.1,-3.71,-8.42]){
   if(j>0&&a===-3.71)lightPost(5.038,-5.757,2.983)
   else lightPost(j*(a>0?7.28:6.29),a,3.38)
   if(a!==-3.71)planter(j*(a>0?8.094:7.64),a,1.03)
  }
  for(let i=0;i<6;i++)bush(j*(4.86+i*.86),.479,4.39,.84)
  for(let i=0;i<3;i++)planter(j*(5.95+i*.97),-9.49,.64)
  for(let i=0;i<2;i++){let x=j*(4.23+i*2.8);lightPost(x,-10.2,2.68)}
  pennants(v(j*11,8.41,1.7),v(j*3.52,8.46,-11.28),1.72,18)
  pennants(v(j*13,6.84,-7.1),v(j*5.31,6.21,-11.5),1.31,12)
 }
 oldPost(-4.78,-1.034)
 squareKiosk(7.47,-6.37,false);squareKiosk(8.54,-2.06,true)
 plazaBalloon(-6.343,8.185,-4.872)
 // Markers remain on tall props; the walkable rings sit clear of the stalls.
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
 geom(geom0,v(),unit,(a,b,i)=>mix(0xdd4663,0xffa6a2,.43+.27*sin(8*PI*(i%(cols+1))/cols)+.27*floor(i/(cols+1))/rows),null,7)
 curve(Array.from({length:36},(_,k)=>fabric(k/35,1)),.057,.057,gilt,43,6)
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
  townPanel(x+i*.778,.606,z+.678,.594,.584,.056,.079,0xd6626d,7)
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
 townNotice(x-.211,1.686,z+.668,'么么公主','舞会请柬',0xd68565,1.652,-.136)
 for(let j of [-1,1])beam(v(x+.833+.241*j,1.649,z+.413),v(x+.833,1.462,z+.416),.035,.035,0xd28853)
 townPanel(x+.837,1.518,z+.361,.578,.381,.058,.041,0xffe4aa)
 heart(x+.836,1.463,z+.439,.086,0xf57974)
}
function throneVase(x,z){
 shade(x,z,.968,.834,.83)
 for(let [y,R,b,h,c] of [[1.028,.38,.297,.165,gilt],[1.19,.295,.193,.249,ivory],[1.43,.213,.349,.335,ivory],[1.76,.377,.412,.079,gilt],[1.839,.393,.112,.232,0xc55263],[2.03,.125,.223,.103,gilt]])cyl(x,y,z,R,h,c,0,b,18)
 orb(x,2.399,z,.378,.424,.385,0xff8eb4)
 cyl(x,2.532,z,.333,.228,0xf87fa3,0,.211,16)
 rim(x,2.695,z,.244,.038,gilt,5)
 for(let i=0;i<13;i++){
  let a=i*2.4,r=.471*sqrt((i+.5)/13),b=x+r*cos(a),u=z+r*sin(a),h=3.489-r*.967
  pole(v(x,2.599,z),v(b,h,u),.021,.017,0x689330,6)
  orb((x+b)*.5,2.847,(u+z)*.5,.11,.245,.08,0x83b538,[.42*sin(a),0,-.68*cos(a)])
  townFlower(b,h,u,.833,[0xffb633,0xf45575,chalk,0xe59cdd][i%4])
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
  box(0,y+.292,center-.489,3.178-i*.131,.051,.999,0xe4565f,null,7)
  box(0,y+.141,center-.249,3.178-i*.131,.28,.178,0xd44a58,null,7)
  for(let j of [-1,1])box(j*(1.537-.064*i),y+.322,center-.48,.054,.018,1.01,brass,null,5)
 }
 // Openwork heart-backed seat with thick piping and buttoned velvet.
 townPanel(x,2.804,z,2.007,3.328,.504,.806,0xb86444)
 townPanel(x,2.855,z+.214,1.976,3.316,.333,.808,0xffcb55,5)
 townPanel(x,2.742,z+.412,1.721,3.058,.279,.71,ivory)
 townPanel(x,2.752,z+.553,1.394,2.725,.264,.621,0xe1536d,7)
 for(let i=0;i<4;i++)for(let j=0;j<2;j++){
  let u=-.441+j*.591+(i%2)*.27
  orb(u,2.35+i*.41,z+.699,.056,.062,.041,0xffc478,null,5)
 }
 for(let j of [-1,1]){
  let u=j*1.13
  curve([[.81*j,2.7,z+.276],[1.051*j,1.205,z+.502],[u,1.342,z+1.55],[u,2.144,z+1.66]],.126,.09,0xf7c76b,15,8)
  townPanel(u,2.227,z+1.061,.459,.395,1.427,.154,0xffd28d)
  orb(u,2.407,z+1.078,.247,.154,.799,0xed7584,null,7)
  orb(u,2.239,z+1.797,.158,.158,.094,brass,null,5)
  curve([[j*.745,3.31,z+.198],[j*.979,4.295,z+.354],[j*.746,4.395,z+.426],[j*.632,4.203,z+.447]],.113,.088,gilt,13,8)
 }
 townPanel(0,1.634,z+1.09,2.194,.85,1.28,.134,0x82a899)
 for(let i=-4;i<=4;i++)box(i*.214,1.609,z+1.741,.069,.637,.084,0xffd072)
 townPanel(0,2.013,z+1.023,2.314,.234,1.64,.117,gilt,5)
 orb(0,2.171,z+1.123,1.078,.207,.822,0xe86376,null,7)
 orb(0,4.498,z+.223,.473,.476,.262,0xffd165,null,5)
 orb(0,4.566,z+.419,.352,.38,.214,0xd61547,null,5)
 orb(-.087,4.707,z+.585,.102,.092,.046,white,null,2)
 // A small five-point celebratory crown on the upholstered finial.
 for(let j=-2;j<=2;j++){
  let a=j*.577
  pole(v(.287*sin(a),4.714,z+.448+.091*cos(a)),v(.409*sin(a),4.883+.061*cos(a*5),z+.469+.123*cos(a)),.082,.037,0xffcf71,7,5)
  orb(.409*sin(a),4.883+.061*cos(a*5),z+.469+.123*cos(a),.048,.049,.051,0xffdd8c,null,5)
 }
 for(let j of [-1,1])throneVase(j*2.081,-8.88)
}
function royalBench(x,z){
 // Raked, scrolled bench ends and quilted upholstery on both faces.
 townPanel(x,.704,z,2.629,.245,.828,.086,0x925038,6)
 townPanel(x,.871,z-.068,2.321,.181,.572,.082,0xc52944,7)
 townPanel(x,1.096,z+.318,2.52,.826,.133,.201,0x783329,6)
 for(let side of [-1,1]){
  const Z=z+.318+side*.075
  townPanel(x,1.183,Z,2.287,.511,.047,.133,0xf3b858,5)
  townPanel(x,1.175,Z+.024*side,2.203,.423,.055,.113,0xad233f,7)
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
function hall(){
 ground(1)
 // Great hall
 box(0,7,-11.1,28,15,1,0xffe7bf,null,3)
 box(0,14,0,29,1,30,0xb2776a,null,6)
 // The upper gallery terminates in a carved coffer instead of bare shafts.
 for(let z of [-9.62,-5.2,-1,3.2,7.4,11.6]){
  box(0,13.277,z,21.51,.468,.573,0xbf8067,null,6)
  box(0,13.022,z,21.51,.053,.301,0xf0b66c)
  for(let x of [-4.777,0,4.777]){
   cyl(x,12.917,z,.358,.129,0xb86845,6,.462,10)
   cyl(x,12.867,z,.213,.061,gilt,5,.292,8)
  }
 }
 box(0,.015,2,3.83,.025,26,0xe05264)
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
 box(j*7.16,12.966,1.3,1.4,.779,23.15,0xdd9567,null,6)
 box(j*7.16,12.608,1.3,1.49,.117,23.22,0xe3a453)
 for(let x of [1.64,1.81])box(j*x,.037,1.21,.051,.018,24,brass)
 for(let i=0;i<19;i++)box(1.735*j,.047,5-i*.61,.093,.012,.093,gilt,[0,.78,0])
 box(j*11,7,1,.84,15,30,0xfde0ae,null,3)
 for(let z of [-9.62,-5.2,-1,3.2,7.4,11.6]){
 let x=j*7.16
 cyl(x,0,z,.495,13.6,0xffecbc,3,.43,12)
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
   curve(rail,k?.156:.334,k?.156:.334,k?0xffcd8c:0xffefd0,25,9)
  }
  for(let i=-1;i<=1;i++)orb(x,8.81-.138*abs(i),z+2.101+i*.479,.387,.421,.493,0xffedc5)
  heart(x-j*.309,8.813,z+2.345,.276,0xf89587)
 }
 lamp(x-j*.82,3.74,z,1.73)
 beam(v(x,4.26,z),v(x-j*.82,4.26,z),.11,.11,gilt)
 if(z<3)herald(j*7.17,6,z+.6,1.06,2.65)
 }
 for(let z of [-7.52,-3.29,.94,5.24]){
 box(9.79*j,3.48,z,.83,6.79,3.76,0x90554b)
 for(let i=0;i<6;i++){
 box(9.45*j,i+.57,z,.93,.15,3.76,wood,null,6)
 for(let n=0;n<15;n++){
  let h=r(.49,.834),c=pick([0xd88958,0x779dbb,0x85b396,0xfcc982,0xe5726f]),u=z+1.67-n*.236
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
 townGlass(j*5.3,2.48,-10.55,1.41,6.06,0xeaab75,0xffdfa6)
 for(let k=0;k<3;k++){
  const Y=3.641+1.771*k
  for(let t=0;t<4;t++){
   let a=t*PI/2+PI/4
   orb(j*5.3+.176*sin(a),Y+.202*cos(a),-10.187,.126,.249,.044,k%2?0x91dbdf:0xffb39e,[0,0,-a],8)
  }
  orb(j*5.3,Y,-10.123,.11,.11,.059,0xffce81,null,5)
 }
 herald(j*3.58,9.4,-10.25,1.31,5.65)
 for(let z of [-5.48,-1.1,3.02,7.12]){
  let x=7.108*j
  for(let k=0;k<6;k++){
   let y=6.621+sin(PI*(k+.5)/6)*.797
   box(x,y,z-1.02+.352*k,.781,.248,.624,k%2?0xe2ac7f:0xffe1a6)
  }
 }
 for(let z of (j>0?[1.28]:[-2.82,1.28]))royalBench(j*5,z)
 }
 for(let y of [.25,1.58,9.64,9.93,12])box(0,y,-10.54,23,.25,.38,mid)
 // Opal petals set into a low sunburst, with a carved enamel heart as the
 // common motif across the chair, palace gate, dais and wishing fountain.
 for(let [d,w,c] of [[.19,2.92,0xd29768],[.27,2.771,0xffdb89],[.34,2.606,0x74b9c6],[.387,2.394,0xd8efe3]])
  pole(v(0,6.84,-10.59),v(0,6.84,-10.59+d),w,w,c,64)
 for(let i=0;i<8;i++){
  let a=i*PI/4
  for(let [w,h,d,c,t] of [[.535,1.213,-10.134,0xffdf9d,0],[.441,1.143,-10.079,i%2?0x98ddec:0xffacaa,8]]){
   orb(1.348*sin(a),6.84+1.348*cos(a),d,w,h,.083,c,[0,0,-a],t)
  }
  let b=a+PI/8
  orb(2.018*sin(b),6.84+2.018*cos(b),-10.047,.183,.332,.082,0xffffde,[0,0,-b],2)
  orb(2.691*sin(b),6.84+2.691*cos(b),-10.004,.101,.107,.082,0xfff5be,null,2)
 }
 pole(v(0,6.84,-10.031),v(0,6.84,-9.897),1.163,1.163,0xffefc9,41)
 rim(0,6.84,-9.863,1.131,.092,0xffcb71,5,false)
 heart(0,6.83,-9.866,.898,0xffce72,5)
 heart(0,6.878,-9.713,.766,0xff879b)
 orb(-.235,7.15,-9.437,.157,.076,.044,0xffefcb,[0,0,.526],2)
 for(let k=0;k<2;k++){
  const f=(k?1.18:.93)
  for(let j of [-1,1]){
   curve([[j*2.092,8.617,-10.069],[j*2.646,8.601+.276*f,-10.062],[j*2.985,8.835+.264*f,-10.081],[j*2.948,8.991+.289*f,-10.021]],.052,.025,0xffda8b,13,6)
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
   curve(c,.316,.273,k%2?0xe6576e:0xff9098,16,7)
  }
  cyl(j*6.996,4.288,-9.521,.787,.231,gilt,5,.748,12)
  // Carved feathering at either edge of the recess.
  for(let i=0;i<3;i++)curve([[.551*j,1.178,-10.386],[1.89*j,1.827+i*.43,-10.368],[2.487*j,2.597+i*.42,-10.367],[2.263*j,2.862+i*.464,-10.367],[1.923*j,2.789+i*.404,-10.364]],.047,.08,0xffefa7,18,6)
  lamp(j*2.893,2.977,-7.576,1.62);cyl(j*2.893,.696,-7.576,.111,2,gilt)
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
 for(let z of [-3,2,7.26]){
 let h=z<0?6.63:8.54
 rim(0,h,z,1.73,.074,gilt,5)
 cyl(0,h+1.07,z,.055,6,gilt)
 for(let i=0;i<10;i++){
 let a=i*PI/5,x=sin(a)*1.74,u=z+cos(a)*1.74
 if(i%2==0){
   beam(v(x,h,u),v(0,h+1.42,z),.047,.049,gilt)
   pole(v(x,h-.038,u),v(x,h-.36,u),.017,.031,brass,6,5)
   geom(pebble,v(x,h-.489,u),v(.096,.191,.096),i%4?0x9ee2ff:0xffbbb5,null,2)
  }
 cyl(x,h,u,.1,.36,chalk);orb(x,h+.46,u,.083,.183,.087,0xffe599,null,2);lamps.push([x,h+.48,u,.61])
 }
 }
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
function tradeShop(furniture){
 let x=furniture?-7.1:0,z=furniture?-9.13:-9.54,w=furniture?5.33:6.5,h=furniture?4.22:4.56,d=4.5
 let roof=furniture?0xffa075:0x56c5bd,edge=furniture?0xce6962:0x4b979a,wall=furniture?0xffe1b8:0xffe8bd
 let X=(j,k)=>x+j*w*k
 box(x,h*.5,z-d*.5,w,h,d,wall,null,3)
 for(let [y,b,c] of [[.175,.34,sand],[.44,.184,chalk],[h-.404,.18,edge],[h-.122,.224,chalk]])
  box(x,y,z-d*.5,w+.146,b,d+.185,c)
 townCap(x,z,w,h,d,furniture?2.52:2.46,roof,edge,furniture?'furniture':'dress')
 let lead=furniture?.62:1.93
 for(let j of [-1,1]){
  box(X(j,.453),2.14,z+.072,.22,4.23,.24,furniture?0xc87a58:0xf0ba82)
  townGlass(X(j,.311),.77,z+.125,w*.15,1.92,edge,0x9fe1e7)
  townReed(X(j,.386),z+lead,h-.184,chalk)
  for(let k=0;k<4;k++){
   const u=X(j,.313)+(k-1.5)*.267
   cyl(u,.78,z+.544,.086,.199,mid,0,.139,8)
   townFlower(u,1.19,z+.62,.71,k%2?coral:cream)
  }
  box(X(j,.313),.769,z+.46,1.31,.126,.611,wood)
  // Apron rail and turned fastening studs.
  if(!furniture){
   beam(v(X(j,.386),h-.2,z-.08),v(X(j,.386),h-.2,z+lead),.27,.27,0x1b756f)
   beam(v(X(j,.386),h-1.16,z+lead),v(X(j,.386),h-.22,z+lead-.88),.155,.155,0xffedbf)
  }
 }
 let dw=furniture?1.61:2.2
 townDoor(x,.079,z+.135,dw,3.17,furniture?0xbb7253:0x649697,furniture?0xda9156:0xcc8765)
 for(let i=0;i<3;i++)box(x,.036+i*.058,z+1.24-i*.31,3.06-.33*i,.067,.995,i%2?stone:chalk)
 if(furniture){
  // Gilded shop sign set under the seat and above the door leaves.
  let Z=z+1.18
  townPanel(x,3.779,Z,4.66,1.079,.284,.45,0xc77253)
  townPanel(x,3.803,Z+.171,4.51,.997,.142,.431,0xf3806d)
  townInk('家具店',x,3.803,Z+.264,3.285,1.209,'#fff1bb','#a35049')
  // A plump armchair crest with bent feet, pin-tucked upholstery, two rolled
  // bolsters and a heart cushion. Parcel stacks remain at the receiving door.
  let z0=z+.783
  townPanel(x,5.473,z0,1.711,1.269,.364,.494,0xcc7558)
  townPanel(x,5.514,z0+.121,1.579,1.153,.334,.431,0x8dcfac,7)
  for(let j of [-1,1]){
   orb(x+j*.899,5.138,z0+.158,.249,.419,.351,0x5db699)
   orb(x+j*.899,5.359,z0+.407,.205,.181,.131,0xb2e39c)
   curve([[x+j*.781,4.874,z0],[x+j*.749,4.628,z0],[x+j*.939,4.519,z0+.084]],.108,.066,0xcf7948,8,6)
   orb(x+j*.483,5.551,z0+.311,.063,.068,.061,0xffe8c0)
  }
  townPanel(x,4.984,z0+.249,1.677,.374,.624,.162,0xa3d7a2,7)
  heart(x,5.426,z0+.408,.371,0xffac9e)
  townSprout(x,6.775,z+.452,1.134)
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
   box(x+k,hh,z+1.06,.457,.128,2.24,i%2?0x28aca5:0x66dfbd,[.14,0,0])
   orb(x+k,hh-.161,z+2.145,.23,.192,.146,i%2?0x20a599:0xc8ffe2)
  }
  let trim=0x4c9894
  townPanel(x,4.413,D+.196,5.2,1.274,.386,.52,trim)
  townPanel(x,4.413,D+.405,4.989,1.106,.159,.44,0x51bda8)
  for(let j of [-1,1])orb(x+2.416*j,4.412,D+.505,.105,.105,.074,gilt,null,5)
  townInk('服装店',x,4.427,D+.538,3.969,1.409,'#fff09e','#9c5943',.017)
  for(let i=-4;i<=4;i++)orb(x+i*.489,3.812,D+.431,.061,.061,.048,0xffefa4,null,2)
  for(let j of [-1,1]){
   curve([[x,6.39,z+.68],[x+j*.938,5.98,z+.73],[x+j*1.651,5.492,z+.75],[x,5.483,z+.77]],.11,.109,gilt,15,8)
   townPanel(x+j*.56,5.38,z+.683,.18,.32,.12,.055,gilt)
  }
  curve([[x,6.26,z+.74],[x,7.19,z+.75],[x+.486,7.622,z+.75],[x+.481,8.118,z+.72],[x-.08,8.267,z+.738],[x-.447,7.924,z+.75]],.132,.102,0xffdb63,26,9)
  // Three hanging ribbon loops above the two sleeves of the hanger.
  for(let j of [-1,1]){
   let X=x+.391*j,Y=6.328,Z=z+.965
   orb(X,Y,Z,.461,.251,.151,0xf3898c,[0,0,j*.264],7)
   orb(X+j*.12,Y+.021,Z+.126,.218,.106,.059,0xffbc9d,[0,0,j*.313],7)
   curve([[x,Y,Z+.071],[x+.154*j,Y-.381,Z+.092],[x+.472*j,Y-.506,Z+.114]],.117,.089,0xe76d7e,10,7)
  }
  orb(x,6.31,z+1.148,.227,.207,.151,0xffcf75,null,5)
  // Jade ceremonial spool and hanging price medallion.
  townPanel(x+3.06,3.548,D+.08,.89,2.21,.27,.34,0x7e334a)
  townPanel(x+3.06,3.548,D+.235,.77,2.044,.139,.3,0xf55085)
  for(let i=0;i<3;i++)orb(x+3.06,3.032+.52*i,D+.322,.21,.21,.05,0xffe282,null,2)
  for(let i=0;i<3;i++)for(let j of [-1,1])
    orb(x+3.06+j*.06,3.032+.52*i,D+.364,.04,.038,.016,0xcd4b5e)
  beam(v(x+3.06,4.53,D),v(x+3.06,4.85,z),.094,.094,edge)
 }
 shade(x,z+1,w*.72,2.83,.74)
}
function conservatory(){
 const x=6.36,z=-9.51,d=4.91,R=3.163,h=2.32,bar=0x4ba594
 // Trade-specific position-aware glass, with interior shelves and nursery pots.
 function pane(g,p){
  let mesh=draw(g,`varying vec3 W,B;void main(){W=(modelMatrix*vec4(position,1.)).xyz;B=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
  varying vec3 W,B;void main(){
   vec3 eye=normalize(cameraPosition-W);
   float f=pow(1.-max(.01,abs(dot(eye,normalize(B)))),2.);
   float sheen=1.-smoothstep(.057,.109,abs(fract((W.x-.68*W.y)*.29)-.3));
   vec3 c=mix(vec3(.29,.87,.87),vec3(.97,.995,.87),.41*f+.29*sheen+.24*smoothstep(1.,5.,W.y));
   gl_FragColor=vec4(atmosphere(mix(light(c),c,.23),W),.37+.31*f+.16*sheen);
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
 townDoor(x,.037,front+.112,1.781,2.821,0x4f8f80,0xcb935b,0xa9e8d3)
 let span=d+1.28
 let roof=new T.CylinderGeometry(R,R,span,36,1,true,-PI/2,PI)
 roof.rotateX(-PI/2)
 pane(roof,v(x,y0,front-span/2))
 let fan=new T.CircleGeometry(R,32,0,PI)
 pane(fan,v(x,y0,front));pane(fan.clone(),v(x,y0,front-span))
 for(let i=0;i<=5;i++){
  let Z=front-span*i/5
  curve(Array.from({length:17},(_,j)=>v(x+R*cos(PI*j/16),y0+R*sin(PI*j/16),Z)),.107,.107,i%5===0?bar:0x58aaa1,23,6)
 }
 for(let i=0;i<=9;i++){
  let p=v(x+R*cos(PI*i/9),y0+R*sin(PI*i/9),front+.02)
  pole(p,v(p.x,p.y,front-span),.059,.059,0x287e76,7)
  if(i>0&&i<9)pole(v(x,y0,front),p,.067,.044,bar,7)
 }
 for(let j of [-1,1])orb(x+.65*j,6.517,front-.487,.947,.337,.431,j===1?0x9bc954:0x48b875,[0,0,j*.49])
 let D=front+.357
 townPanel(x,4.038,D,4.167,1.409,.337,.66,0x589776,0,[0,0,.076])
 townPanel(x,4.044,D+.198,4.014,1.238,.112,.51,0xa3cf62,0,[0,0,.076])
 townInk('宠物店',x,4.08,D+.297,3.51,1.462,'#fff5d1','#915646',.066)
 // Pink paw medallion hung from a separate bracket, not part of the glass.
 let u=x+2.569
 beam(v(u,4.87,front-.45),v(u,4.87,front+1.34),.083,.09,bar)
 pole(v(u,4.87,front+1.24),v(u,3.84,front+1.24),.042,.042,brass)
 for(let i=0;i<2;i++)pole(v(u,3.465,front+1.16+i*.18),v(u,3.465,front+1.34+i*.18),.705-.089*i,.705-.089*i,i===0?0x813969:0xff75a1,25)
 orb(u,3.335,front+1.556,.324,.254,.066,chalk)
 for(let i=-1;i<=1;i++)orb(u+i*.272,3.764-.076*abs(i),front+1.56,.113,.133,.052,chalk)
 rim(u,3.465,front+1.513,.621,.037,0xffd482,5,false)
 shade(x,front,4.7,2.28,.76)
}
function beanCabinet(){
 let x=-3.761,z=-6.258
 shade(x,z,1.29,.971,.87);block(x,z,.969)
 townPanel(x,1.58,z,1.81,3.123,1.17,.226,0x538b60)
 townPanel(x,1.669,z+.049,1.715,2.809,1.155,.207,0xa2cc6a)
 for(let j of [-1,1]){
  for(let n=0;n<5;n++)box(x+j*.876,1.746+n*.163,z,.033,.057,.791,0x285b3c)
  for(let n=0;n<3;n++)box(x+j*.62,.365+n*.107,z+.656,.209,.049,.043,0x1e6037)
 }
 townPanel(x,2.345,z+.643,1.413,.992,.155,.184,0xaa6b55)
 townInk('摩尔豆',x,2.381,z+.736,1.427,.699,'#fff5aa','#9f6554')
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
  spray(u,h+.203+.032*sin(7.7*i),w,.166+.039*cos(i*4.61),i%7===0?0xff97a8:i%4?white:gold,i%6===0?0:2)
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
 ground(2)
 tradeShop(true);tradeShop(false);conservatory();beanCabinet();littleGreen()
 for(let j of [-1,1]){
  shop(j*12.73,-3.01,5.48,5.065,j<0?0x3a8184:0xea6147)
  tree(j*9.57,1.54,5.46,j>0)
  planter(8.52*j,-4.12,.918)
  for(let z of [-4.64,.82])lightPost(j>0&&z<0?9.516:j*7.96,z,3.141)
  for(let z of [-.93,2.79])planter(j*7.58,z,.922)
  for(let i=0;i<4;i++)bush(j*(5.87+i*.873),.43,4.89,.816)
 }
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
 box(x,.826,z,1.575,.312,.664,0xb04053)
 box(x,1.019,z,1.633,.115,.782,0xffda9a)
 for(let i=0;i<4;i++){
  let u=x+(i-1.5)*.342,y=1.067,c=[0xf1636b,0x41aea7,0xffb13a,0xac77a8][i]
  cyl(u,y,z,.132,.378,c,0,.132,12)
  for(let k=0;k<2;k++)cyl(u,y+k*.329,z,.161,.038,0xffe196,0,.161,12)
  for(let k=0;k<4;k++)cyl(u,y+.094+k*.052,z,.14,.018,col(c,1.21),0,.14,12)
 }
 block(x,z,.942)
 townNotice(x,1.789,z,'丝尔特','新衣上架',0xb65f67,1.615,.17)
 for(let j of [-1,1])cyl(x+j*.618,1.067,z-j*.106,.036,.398,0xf4b760,0,.044,7)
 // A tiny mannequin at the tailor's colonnade.
 let tx=1.63,tz=-5.826
 cyl(tx,0,tz,.444,.13,wood);cyl(tx,.12,tz,.052,1.781,mid)
 orb(tx,1.966,tz,.169,.19,.169,gilt)
 cyl(tx,.51,tz,.583,.771,red,0,.212)
 cyl(tx,.5,tz,.59,.091,gilt,5,.554)
 orb(tx,1.558,tz,.34,.383,.231,red)
 for(let j of [-1,1])orb(tx+j*.376,1.706,tz,.197,.162,.157,red)
 for(let i=0;i<12;i++){let a=i*PI/6;pole(v(tx+.51*sin(a),.6,tz+.51*cos(a)),v(tx+.241*sin(a),1.248,tz+.241*cos(a)),.034,.014,0xff8995,5)}
 star(tx,1.559,tz+.241,.12,gilt)
 shade(tx,tz,.814,.729,.8);block(tx,tz,.821)
 // Velvet collar, piped cuffs and a double-bow sash on the shop mannequin.
 for(let j of [-1,1]){
  orb(tx+j*.124,1.807,tz+.111,.111,.176,.094,0xffeef1,[.17,0,.542*j])
  orb(tx+j*.186,1.283,tz+.235,.163,.11,.074,0xffb39d,[0,0,.388*j])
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
  const dark=snowy?0x428b83:0x286a58,sun=snowy?0x71b59a:0x5f9d62
  townLathe(x,y,z,levels(lower),hero?36:15,(p,b)=>mix(dark,sun,clamp(b.y*.5+.36)),0,bough)
  if(snowy){
   townLathe(x,y,z,levels(cap),hero?36:15,(p,b)=>mix(0xb4d3e9,0xfffeff,clamp(.378+.54*b.y+.16*p.y/H)),0,bough)
   if(hero)for(let k=0;k<6;k++){
    const a=(tau*k-phase)/6,u=sin(a),v=cos(a),d=w*(1.019+.078*swirl(a))
    if(k%2===i%2){
     let Y=y+H*(.051-.052*swirl(a))
     cyl(x+u*d,Y-.084,z+v*d,.023,.112,0xe6b65b,5,.018,6)
     orb(x+u*d,Y-.154,z+v*d,.117,.134,.117,[0xf68285,0xffca69,0x79d7dd][floor(k*.5)],null,5)
    }
   }
  }
 }
 block(x,z,R*.75)
}
function alpinePeaks(){
 // A single warped ridge profile per peak. The cornice bulges beyond
 // the blue clefts and bends across the wind instead of a hard pyramid.
 for(let i=0;i<15;i++){
  const a=i*tau/15+.024,R=32+2.5*sin(12.74*i),x=R*cos(a),z=R*sin(a)
  let h=12.7+6.4*(.5+.5*sin(i*1.94)),b=8.6+3.1*sin(7.6*i)
  if(i===10||i===11)h-=4.2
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
   return ivory?mix(0xbae1f2,0xffffff,gain):mix(0x8fa9cc,0xc5d8e8,gain)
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
 const hue=[0x39af59,0xed6048,0x2784d4][num-1],dark=[0x177044,0xa83e41,0x1e4c94][num-1]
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
  let y=.17+i*.298,c=i%2?0xd7925d:0xecaa6f
  pole(v(x-w/2-.168,y,z),v(x+w/2+.168,y,z),.177,.177,c,9,6)
  for(let j of [-1,1]){
   let u=x+j*(w/2-.076),e=z+.23+.127*(i%2)
   pole(v(u,y,z-d),v(u,y,e),.179,.179,c,9,6)
   pole(v(u,y,e),v(u,y,e+.02),.147,.147,0xeeb374,9)
   pole(v(u+.016,y,e+.021),v(u+.016,y,e+.028),.074,.074,0xb77142,9)
  }
 }
 townCap(x,z,w,h,d,2.596,0xf0f8ff,0xd86265,'ski')
 for(let j of [-1,1]){
  const u=x+j*1.933
  townPanel(u,1.774,z+.18,1.596,1.733,.214,.172,0xbb7255)
  townPanel(u,1.774,z+.278,1.443,1.522,.147,.086,0xffbd62,2)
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
 townPanel(x,4.181,z+.327,2.731,1.144,.263,.263,0xbc6856)
 townPanel(x,4.198,z+.492,2.537,.939,.126,.162,0xe66663)
 townInk('滑雪屋',x,4.213,z+.59,2.371,1.045,'#fff2ac','#993e43')
 // Crossed rounded skis and a stitched white snowflake under the eave.
 for(let j of [-1,1]){
  townPanel(x,5.344,z+.452+j*.053,.177,1.742,.094,.088,j===1?0x5cbaca:0xf57073,0,[0,0,j*.921])
  orb(x+j*.658,5.847,z+.527-j*.053,.129,.077,.117,0xffefa7,[0,0,.528*j])
 }
 orb(x,5.381,z+.578,.359,.359,.118,0x72c7d7)
 for(let i=0;i<6;i++){
  let a=i*PI/3
  pole(v(x,5.381,z+.713),v(x+.267*cos(a),5.381+.267*sin(a),z+.713),.029,.024,0xfff6d9,6)
 }

 for(let i=-4;i<=4;i++)orb(x+i*.282,4.778+.043*cos(i*1.4),z+.456,.258,.112,.206,0xf5fbff)
 townDoor(x,.028,z+.167,1.34,2.52,0xac5b50,0xc3764b,0xffd58a)
 lamp(x,3.115,z+.579,1.151)
 for(let n=0;n<3;n++)box(x,.041+n*.081,z+1.031-.211*n,2.17-.14*n,.096,.697,0xbc6f43,null,6)
 let X=x-1.438,Z=z-1.76
 box(X,5.802,Z,.696,2.828,.726,0xb35241,null,3)
 box(X,7.052,Z,.938,.224,.907,0x692e34)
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
 townNotice(x,2.529,z,'凯文教练','滑雪课',0x50a8bf,1.936,-.608)
 for(let i=-3;i<=3;i++)orb(x+i*.226,3.052+.039*cos(i*1.439),z+i*.158,.191,.09,.183,0xf5fdff)
 shade(x,z,1.659,.733,.81,.608);block(x,z,1.328)
}
function snow(){
 ground(3);alpinePeaks()
 for(let i=0;i<46;i++){
  let a=i*2.4,R=r(19,24),x=cos(a)*R,z=sin(a)*R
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
  let u=j===1?6.876:-4.976,Z=-5.986
  lightPost(u,Z,3.25);lightPost(j*5.672,1.593,3.331)
  orb(u,3.691,Z,.304,.151,.299,0xf8fcff)
  for(let k=0;k<13;k++)orb(j*(5.47+.49*sin(k*2.1)),.043,-6.45+k*1.256,1.177,.367+.102*sin(k*6.54),1.299,k%2?0xe8f2ff:0xe8ebfa)
 }
 let X=-3.173,Z=-3.479
 shade(X,Z,1.83,1.42)
 for(let [h,w] of [[.77,.96],[1.84,.724],[2.86,.58]])orb(X,h,Z,w,w,w,0xf2faff)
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
 orb(X,2.762,Z+.563,.202,.186,.183,0xdf1634,null,5)
 orb(X-.047,2.836,Z+.718,.048,.034,.028,0xffece7,null,2)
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
 scene.add(snowflakes);updates.push(t=>g.setDrawRange(0,t<storm?1672:378))
}
