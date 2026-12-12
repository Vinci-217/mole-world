// Reusable geometry for the old road, the crossing and the lakeside.
// Procedural meshes go through the scene's single static colour/shadow batch.
const trailCraft=(()=>{
 const ring=(x,y,z,R,s,c,standing=false,t=0,n=17)=>{
  geom(new T.TorusGeometry(R,s,5,n),v(x,y,z),unit,c,[standing?0:PI/2,0,0],t)
 }
 // Not a cube: edge breaks, rolled top chamfers and shaded end grain.
 const oct=(x,y,z,w,h,d,c,angle=0,t=0,bevel=.12)=>{
  const X=w*.5,Z=d*.5,B=min(X,Z)*bevel
  const sh=new T.Shape([[-X+B,-Z],[X-B,-Z],[X,-Z+B],[X,Z-B],[X-B,Z],[-X+B,Z],[-X,Z-B],[-X,-Z+B]].map(q=>new T.Vector2(...q)))
  const e=min(h*.24,.052,B*1.2)
  const g=new T.ExtrudeGeometry(sh,{depth:h-2*e,bevelEnabled:true,bevelSegments:1,bevelSize:e*.63,bevelThickness:e,curveSegments:1})
  g.translate(0,0,-h*.5+e)
  geom(g,v(x,y,z),unit,(p,n)=>col(c,.94+.076*n.y+.02*cos(2*p.x+p.z)),[-PI/2,angle,0,'YXZ'],t)
 }
 const spun=(x,y,z,profile,c,steps=16,t=0)=>{
  const g=new T.LatheGeometry(profile.map(e=>new T.Vector2(...e)),steps)
  geom(g,v(x,y,z),unit,c,null,t)
 }
 const leaf=(from,tip,axis,belly,w,c,tipC=null)=>{
  const g=new T.BufferGeometry(),pos=[],idx=[]
  let i=0
  for(const a of [0,.24,.58,.84,1]){
   let p=from.clone().lerp(tip,a).addScaledVector(belly,sin(a*PI))
   let u=w*pow(max(.001,sin(PI*a)),.66)
   for(let j of [-1,0,1])pos.push(...p.clone().addScaledVector(axis,u*j).addScaledVector(belly,j?0:.18*sin(a*PI)).toArray())
   if(i)for(let j=0;j<=1;j++){let k=i+j;idx.push(k-3,k-2,k,k-2,k+1,k)}
   i+=3
  }
  attr(g,'position',pos,3);g.setIndex(idx);g.computeVertexNormals()
  geom(g,v(),unit,(p,n,i)=>col(mix(c,tipC??c,i/14),i%3==1?1.12:.96))
 }
 const crate=(x,y,z,s,paint=0xc17c3b)=>{
  oct(x,y+.45*s,z,s*.96,s*.89,s*.94,col(paint,.67))
  for(let j=0;j<5;j++){
   let u=(j-2)*s*.18,k=col(paint,.89+.14*sin(j*12.7))
   box(x+u,y+.46*s,z+.478*s,.17*s,.77*s,.037*s,k)
   box(x+u,y+.91*s,z,.17*s,.03*s,.86*s,k)
  }
  for(let j of [-1,1]){
   box(x+j*.45*s,y+.47*s,z,.103*s,.93*s,1.035*s,paint)
   box(x,y+(.47+j*.385)*s,z+.506*s,.99*s,.123*s,.084*s,col(paint,1.08))
   for(let k of [-1,1])orb(x+j*.42*s,y+(.47+k*.385)*s,z+.556*s,.024*s,.025*s,.014*s,0x68452e)
  }
  beam(v(x-.35*s,y+.17*s,z+.526*s),v(x+.36*s,y+.76*s,z+.526*s),.111*s,.038*s,col(paint,1.07))
  shade(x,z,s,s*.98,.7)
 }
 const barrel=(x,y,z,s=1)=>{
  spun(x,y,z,[[.32*s,0],[.39*s,.134*s],[.423*s,.5*s],[.39*s,.86*s],[.32*s,.97*s]],(p,n,i)=>col(i%3?0xa4582b:0xe38c41,.96+.06*sin(p.x*8+p.z*7)),12)
  cyl(x,y+.947*s,z,.342*s,.03*s,0xce8039,0,.342*s,12)
  for(let t of [.16,.78])cyl(x,y+t*s,z,.411*s,.084*s,0x515763,0,.41*s,12)
  for(let t of [-.19,0,.19])box(x,y+.98*s,z+t*s,(t?.54:.636)*s,.009*s,s*.011,trim)
  shade(x,z,.68*s,.66*s,.76)
 }
 const coil=(x,y,z,s,c=0xedb854)=>{
  for(let j=0;j<3;j++)ring(x,y+.035*s+j*.052*s,z,(.38-.035*j)*s,.033*s,c)
  curve([[x+.35*s,y+.131*s,z],[x+.44*s,y+.05*s,z+.28*s],[x+.66*s,y+.038*s,z+.36*s],[x+.84*s,y+.03*s,z+.36*s]],.034*s,.024*s,c,7,5)
 }
 // Hand-painted signage is projected only onto the sign, never the environment.
 function inscription(X,Y,Z,w,h,caption,paint,edge,angle=0){
  const roster=Array.isArray(caption)
  let map=tex(roster?448:Math.min(768,153*caption.length+34),roster?448:192,(g,W,H)=>{
   g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
   g.font='900 130px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
   g.strokeStyle=edge||paint;g.fillStyle=paint;g.lineWidth=14
   if(roster){
    const line=(text,x,y,size,color)=>{
     g.font='800 '+size+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
     g.fillStyle=color;g.fillText(text,x,y,391)
    }
    line(caption[0],224,76,83,paint)
    g.fillRect(49,135,350,5)
    line(caption[1],224,198,61,'#674d3b')
    line(caption[2],224,284,61,'#674d3b')
    line(caption[3],298,393,77,'#a33831')
   }else{
    g.strokeText(caption,W/2,H/2,W-24);g.fillText(caption,W/2,H/2,W-24)
   }
  })
  map.anisotropy=4
  const mesh=draw(new T.PlaneGeometry(w,h),`
   varying vec2 U;varying vec3 W;void main(){U=uv;W=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
   varying vec2 U;varying vec3 W;uniform sampler2D glyphs;
   void main(){vec4 p=texture2D(glyphs,U);if(p.a<.05)discard;gl_FragColor=vec4(atmosphere(mix(light(p.rgb),p.rgb,.3),W),p.a);}`,
   {glyphs:{value:map}},{transparent:true,depthWrite:false,side:T.FrontSide})
  mesh.position.set(X,Y,Z);mesh.rotation.z=angle
  mesh.material.addEventListener('dispose',()=>map.dispose())
 }

 // Each board ends on the same arc as the surrounding frame. Sampling
 // the top edge prevents a staircase silhouette at close viewing distance.
 const planks=(x,y,z,R,rise,count,depth,paint)=>{
  let step=2*R/count
  for(let i=0;i<count;i++){
   let left=-R+step*(i+.023),right=left+.954*step
   let points=[[left,0],[right,0]]
   for(let k=0;k<=5;k++){
    let a=lerp(right,left,k/5)
    points.push([a,rise+sqrt(max(0,R*R-a*a))])
   }
   poly(points,paint(i),z,depth,6,x,y)
  }
 }
 // A single stitched, fluted skin, not a stack of cylinders. Profiles run
 // from a turned-under hem to the crown; flutes soften into the last seam.
 const cap=(x,y,z,profile,lobes,fold,scallop,shadeA,shadeB,material=0)=>{
  const n=lobes*6,m=profile.length-1
  const g=new T.CylinderGeometry(1,1,1,n,m,true),p=g.attributes.position
  for(let j=0;j<=m;j++){
   const [radius,h]=profile[m-j],u=j/m
   for(let i=0;i<=n;i++){
    let a=i*tau/n,f=sin(a*lobes*.5)**2
    const R=radius*(1+fold*(f-.42)*(.33+.67*u))
    p.setXYZ(j*(n+1)+i,R*sin(a),h-scallop*f*sm((u-.43)*2.2),R*cos(a))
   }
  }
  g.computeVertexNormals()
  // Equalise the normals on both sides of the cylinder's UV seam.
  let normal=g.attributes.normal
  for(let j=0;j<=m;j++){
   let k=j*(n+1),v0=v().fromBufferAttribute(normal,k).add(v().fromBufferAttribute(normal,k+n)).normalize()
   for(let i of [k,k+n])normal.setXYZ(i,v0.x,v0.y,v0.z)
  }
  geom(g,v(x,y,z),unit,(a,b,i)=>{
   const f=sin((i%(n+1))*PI/6)**2
   return col(mix(shadeA,shadeB,.21*f+.79*sm((a.y+.08)/(profile[m][1]+.08))),.95+.05*f)
  },null,material)
 }
 // The landing and the lighted crossing use the same short storm lanterns.
 // Water-blue glass by day; the flame appears inside its own lens at dusk.
 // All the lenses in a scene share a draw. The cage and lid cast real shadows.
 function watchLights(points){
  const G=new T.BufferGeometry(),pos=[],bulb=[],index=[]
  for(const [x,y,z,s] of points){
   const eye=(h,R=0,a=0)=>v(x+s*R*sin(a),y+s*h,z+s*R*cos(a))
   const patina=place===6?0x35656b:0x4e4843
   for(const [h,d,r,t,c] of [[-.349,.101,.12,.156,patina],[-.257,.052,.185,.166,0xc59248],
       [-.219,.042,.164,.157,patina],[.202,.041,.161,.19,patina],[.235,.044,.213,.239,0xdda353],
       [.273,.108,.248,.113,patina],[.375,.055,.083,.059,0xd29840]]){
    pole(eye(h),eye(h+d),s*r,s*t,c,12,c===patina?0:5)
   }
   for(let k=0;k<6;k++){
    const a=tau*(k+.5)/6
    curve([eye(-.216,.148,a),eye(-.104,.192,a),eye(.11,.176,a),eye(.235,.147,a)],s*.014,s*.015,patina,7,5)
   }
   ring(x,y+.478*s,z,.076*s,.014*s,0xae8447,true,5,12)
   const n=16
   for(const [b,[h,w]] of [[-.19,.139],[-.114,.177],[-.032,.183],[.13,.158],[.216,.139]].entries()){
    for(let i=0;i<n;i++){
     const a=i*tau/n,id=pos.length/3,l=id+(i===n-1?1-n:1)
     pos.push(...eye(h,w,a).toArray());bulb.push(sin(a),h/.205,cos(a),x*.8+z*1.69)
     if(b)index.push(id-n,l-n,id,id,l-n,l)
    }
   }
   lamps.push([x,y,z,.91*s])
  }
  attr(G,'position',pos,3);attr(G,'bulb',bulb,4);G.setIndex(index)
  const glass=draw(G,`attribute vec4 bulb;varying vec4 D;varying vec3 W;
   void main(){D=bulb;W=position;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
   varying vec4 D;varying vec3 W;
   void main(){
    vec3 eye=normalize(cameraPosition-W);
    vec2 N=normalize(D.xz),face=eye.xz/max(.001,length(eye.xz));
    float side=dot(N,vec2(face.y,-face.x));
    float reflected=1.-smoothstep(.045,.149,abs(side+.58-.12*D.y));
    float rim=pow(abs(side),3.);
    vec3 enamel=light(mix(vec3(.268,.559,.58),vec3(.828,.928,.849),.34+.23*D.y+.29*reflected+.19*rim));
    float u=time*5.1+D.w;
    float wave=sin(u)+.39*cos(u*2.3);
    float h=clamp(.43+.7*D.y,0.,1.);
    float r=length(vec2((side+.144*h*h*wave)*(1.05+1.2*h),D.y+.37-.079*wave));
    float fire=smoothstep(.053+.079*fract(D.w),.566+.082*sin(D.w),lampPhase);
    vec3 amber=mix(vec3(1.,.472,.114),vec3(1.,.844,.399),1.-smoothstep(.15,1.28,r));
    amber+=vec3(.14,.22,.59)*(1.-smoothstep(.164,.579,r))+.099*reflected;
    vec3 e=mix(enamel,amber*(.98+.033*wave),fire);
    gl_FragColor=vec4(atmosphere(e,W),1.);
   }`,{},{side:T.FrontSide})
  glass.name='watch-lanterns'
 }
 // Low grass around the supplies, with only small clusters of seedheads.
 // Keep the old scatter sequence intact, including the following tree layout.
 function smallHedge(x,y,z,s){
  const start=sprays.length
  bush(x,y,z,s)
  for(let i=start;i<sprays.length;i++){
   const a=sprays[i]
   if(a[7]===5)continue
   a[3]*=.721
   a.splice(4,3,...col([0xffdf64,0xfff2be,0x97c355,0xfab052,0xc3db77][i%5]))
  }
 }
 return {ring,oct,spun,leaf,crate,barrel,coil,inscription,cap,planks,watchLights,smallHedge}
})()
// Static scenery uses the same vertex colours, sunlight and flower atlas as the meadow.
function strand(x,y,z,len){
 const pts=[]
 let a=r(0,tau)
 for(let i=0;i<=len*6;i++){
 let t=i/6,u=x+.13*sin(t*3+a)
 pts.push(v(u,y-t,z+.15*sin(t*2)))
 spray(u,y-t,z+.1,.29*(1-.55*t/len),pick([0x589137,0x95bf3e,0x57a54b,0x276641]))
 if(r()<.28)spray(u+.11,y-t,z+.27,r(.064,.119),pick([cream,gold,0xe0b343]),1)
 }
 if(pts.length>2)curve(pts,.036,.008,0x387528,10,4)
}
// The signed duty roster is part of the noticeboard, not a HUD label.
function boards(x,z,w){
 const {oct,ring,inscription}=trailCraft
 for(let j of [-1,1]){
  let X=x+j*w*.428
  cyl(X,-.119,z,.101,2.394,0xa26b45,6,.081,10)
  cyl(X,2.132,z,.119,.133,0x7b5845,0,.11,10)
  orb(X,2.259,z,.128,.131,.128,0xffc783)
 }
 oct(x,1.497,z,w+.062,1.312,.152,0x946341,0,6,.32)
 for(let j=0;j<6;j++)box(x,1.013+.186*j,z+.071,w,.18,.073,col(0xca8653,r(.85,1.072)),null,6)
 for(let y of [.891,2.063])oct(x,y,z+.013,w+.164,.122,.28,0x9c6745,0,6,.21)
 for(let j of [-1,1]){
  const u=x+j*.41
  // Each leaf of the roster bows away from the pin at its top.
  const page=new T.PlaneGeometry(.756,.822,5,5),p=page.attributes.position
  for(let k=0;k<p.count;k++){
   let a=p.getX(k),b=p.getY(k)
   p.setZ(k,.037*(.42-b)+.091*a*a+.042*sm((-.117-b)*3.6)*sm((a*j-.074)*4.2))
  }
  page.computeVertexNormals()
  geom(page,v(u,1.46,z+.128),unit,j<0?0xffedcb:0xfdf2cd,[0,0,-.037*j])
  orb(u,1.815,z+.168,.045,.042,.043,0xea6950)
  const lines=j<0?['值勤表','清早巡桥','傍晚掌灯','']:['见习生','搬完沙袋','听钟集合','瑞琪']
  inscription(u,1.429,z+.216,.691,.682,lines,'#8e5538',null,-.037*j)
 }
 oct(x,2.162,z+.151,1.497,.385,.142,0x538888,0,0,.476)
 inscription(x,2.153,z+.275,1.254,.377,'皇家骑士团','#fff3c7','#356b6d')
 // Raised seal and a pair of scrolls on the shelf.
 orb(x-.613,1.167,z+.221,.106,.101,.034,0xdc5441)
 ring(x-.613,1.167,z+.252,.075,.009,0xf5c08d,true,0,12)
 star(x-.613,1.167,z+.256,.057,0xffd899)
 for(let k=0;k<2;k++){
  let y=.827+.117*k,Z=z+.226
  pole(v(x-.426,y,Z),v(x+.341-.067*k,y,Z),.061,.059,0xffe6af,9)
  for(let j of [-1,1])pole(v(x+.183*j,y,Z),v(x+.183*j+.048,y,Z),.064,.064,k?0x579a90:0xe67562,9)
 }
 shade(x,z,w,.73,.83);block(x,z,w*.59)
}
function rail(a,b,n,pale=false,roped=false){
 const c=pale?0xfff2c9:0x8d492d
 for(let i=0;i<=n;i++){
 let p=a.clone().lerp(b,i/n)
 let {x,y,z}=p
 cyl(x,y-.19,z,.109,1.36,c,0,.098,8)
 cyl(x,y+1.1,z,.135,.11,pale?chalk:trim,0,.14,8)
 cyl(x,y+1.21,z,.134,.118,c,0,.015,8);shade(x,z,.31,.35)
 if(i==0)continue
 let prev=a.clone().lerp(b,(i-1)/n)
 for(let u of [.37,.882]){
 let q=p.clone().add(v(0,u,0)),k=prev.clone().add(v(0,u,0))
 if(roped)curve([q,q.clone().lerp(k,.5).add(v(0,-.227,0)),k],.047,.047,0xbf8f58,10,5)
 else beam(q,k,.118,.129,c)
 }
 }
}
function banner(x,y,z,w,c){
 let flag=draw(new T.PlaneGeometry(w,w*.47,18,6),`
 varying vec2 U;varying vec3 W;uniform float w;
 void main(){U=uv;vec3 p=position;p.x+=w*.5;p.y-=w*.079*uv.x+abs(uv.y-.5)*.05;p.y+=.05*sin(uv.x*6.-time*3.)*uv.x;
 p.z+=.22*sin(uv.x*9.-time*2.8+position.y*.86)*uv.x;
 W=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec2 U;varying vec3 W;uniform vec3 cloth;
 void main(){
 float e=abs(U.y-.5);if(U.x>.77+e*.46)discard;
 vec3 c=cloth*(.91+.19*sin(U.x*9.-time*2.8));
 if(e>.414||abs(U.x-.26)+e*.57<.16)c=vec3(1.,.81,.37);
 gl_FragColor=vec4(atmosphere(light(c),W),1.);}`,{w:{value:w},cloth:{value:v(...col(c))}})
 flag.position.set(x,y,z);flag.frustumCulled=false
 return flag
}
// Warm lime-stone court, broken paving and a hill path to the darker treeline.
// The wood bell pavilion and supply tent remain part of this original walk.
function hedgeWall(){
 const {oct,ring}=trailCraft
 const stones=[0xf5e6ca,0xe2d8c8,0xd7cdbe,0xffeed4,0xd9d4c6]
 const ash=()=>pick(stones), crimson=0xda3525
 function arch(x,z,R,H,inner,gateDoor=false){
  const Y=H-R
  if(inner){
   archedFrame(x,.02,z,R*2+.081,H,0x523b34,.078)
   archedFrame(x,.056,z+.081,R*1.87,H-.057,inner,.046)
  }
  for(let j of [-1,1]){
   let count=Math.ceil(Y/.464),h=Y/count
   for(let i=0;i<count;i++)oct(x+(R+.179)*j,(i+.5)*h,z+.081,.361,h-.014,.39,ash(),.018*cos(i),0,.27)
  }
  for(let i=0;i<11;i++){
   let a=PI*(i+.5)/11,u=R+.18
   // Chamfer each wedge. Nonparallel joints close cleanly at the arch.
   const outer=u+(i===5?.265:.186),inner=u-(i===5?.236:.177),da=PI/22-.009
   let shape=new T.Shape([[inner,-da],[outer,-da],[outer,0],[outer,da],[inner,da],[inner,0]].map(([d,t])=>new T.Vector2(d*cos(t),d*sin(t))))
   const g=new T.ExtrudeGeometry(shape,{bevelThickness:.034,bevelSize:.013,bevelSegments:2,depth:.39})
   geom(g,v(x,Y,z-.13),unit,ash(),[0,0,a],3)
  }
  if(gateDoor){
   // A masonry tunnel over the working gate, not a flattened door panel.
   for(let i=0;i<17;i++){
    let a=PI*(i+.5)/17,u=R+.38
    box(x+cos(a)*u,Y+u*sin(a),z-.782,.826,u*.186,1.431,0xb7a383,[0,0,a])
   }
   return
  }
  if(!inner)return
  trailCraft.planks(x,.06,z+.099,.928*R,Y-.126,10,.101,i=>col(inner,1.12+.081*sin((i-5)*11.61)))
  for(let j of [-1,1]){
   for(let a of [.21,.64]){
    box(x+.562*R*j,a*H,z+.223,.682*R,.081,.052,0x5c6065)
    for(let b of [.306,.563,.786])orb(x+j*b*R,a*H,z+.269,.043,.045,.031,0xffe695,null,5)
   }
   ring(x+j*.162*R,H*.394,z+.271,.098,.026,0xffbb48,true,5)
   orb(x+j*.162*R,H*.394+.103,z+.262,.064,.064,.071,0xe8b24d,null,5)
  }
  box(x,.492*H,z+.208,.047,H*.931,.058,0x5e5c5e)
 }
 function oriel(x,z,y,w){
  archedFrame(x,y,z,w*1.18,w*1.59,0xa8957d,.072)
  archedFrame(x,y+.034,z+.077,w,w*1.509,0x3d6576,.072)
  oct(x,y+.061,z+.169,w*1.44,.158,.451,0xf5ddac)
  for(let i=0;i<5;i++){
   let t=(i+.5)*PI/5,rad=.656*w
   box(x+rad*cos(t),y+w+rad*sin(t),z+.12,.306*w,.376*w,.224,ash(),[0,0,t])
  }
 }
 // Dipped cloth banners, stitched hems and a small dawn-over-wings patch.
 function slitFlag(x,y,z,w,h){
  const fabric=new T.PlaneGeometry(w,h,16,13),p=fabric.attributes.position
  for(let k=0;k<p.count;k++){
   const u=p.getX(k)/w,t=.5-p.getY(k)/h
   const y0=-h*t+.306*h*pow(t,5)*pow(2*abs(u),2.884)
   p.setXYZ(k,u*w,y0,.088*sin(PI*t)+.047*cos(11*u)*(.27+.73*t)+.088*t*t)
  }
  fabric.computeVertexNormals()
  const cloth=w>1?0xc93721:0x337d89
  geom(fabric,v(x,y,z),unit,(a,b,k)=>{
   const u=abs(a.x)/w,v=floor(k/17)
   return col(u>.402||v===13?0xffe8ad:cloth,1+.064*sin(11*u))
  },null,7)
  pole(v(x-.58*w,y+.021,z),v(x+.58*w,y+.021,z),.049,.049,0xb47b51,9)
  for(let j of [-1,1]){
   orb(x+.62*w*j,y+.022,z,.074,.077,.075,0xffdc8b)
   for(let k=0;k<3;k++)orb(x+j*(.181+.035*k)*w,y-h*.411+.059*k,z+.185,(.125+.022*k)*w,.042,.021,0xfff5ce,[0,0,j*(.34+.067*k)])
  }
  ring(x,y-h*.401,z+.212,.146*w,.022*w,0xffedb9,true,0,16)
  orb(x,y-h*.401,z+.215,.127*w,.127*w,.041,0xffc46c)
 }
 function turret(x,z,R,h,round=true){
  const n=round?16:10
  cyl(x,-.137,z,R,h+.148,0xd7cdb9,3,R*.91,n*2)
  for(let [a,s,b,c] of [[.02,1.09,.218,0x92938a],[.239,1.053,.257,0xf0d9b9],[h-.701,.959,.189,0xb5aa99],[h-.592,.994,.384,0xd2c4af],[h-.241,1.044,.246,0xfbf0d8]]){
   cyl(x,a,z,R*s,b,c,0,R*s+.04,n)
  }
  for(let i=0;i<n;i++){
   let a=tau*i/n
   if(i%2===0){
    let X=x+R*.893*sin(a),Z=z+R*.893*cos(a)
    oct(X,h+.192,Z,R*6.72/n,.447,R*.412,ash(),a,3,.294)
    oct(X,h+.399,Z,R*6.94/n,.122,R*.433,0xfef0d3,a,0,.281)
   }
   if(cos(a)<-.27)continue
   for(let k=0;k<6;k++)if((i*6+k)%5<2){
    let Y=.639+.69*k,D=(.979-.061*Y/h)*R
    if(Y<h-.589)box(x+D*sin(a),Y,z+D*cos(a),.39+(k%2)*.14,.294,.139,ash(),[0,a,.021*cos(i*2)])
   }
   let u=.938*R
   box(x+sin(a)*u,h-.736,z+cos(a)*u,.254,.264,.179,0xb69a78,[0,a,PI/4])
  }
  shade(x,z,R*1.53,R*1.33,.86)
 }
 // Offset high court. Narrow, slightly crooked stone joints read at walking height.
 oct(-4.39,2.621,-6.021,7.137,5.28,3.55,0xd9cdb7,0,3,.038)
 for(let i=0;i<10;i++){
  let x=-7.6+.716*i
  oct(x,5.238,-4.237,.714,.248,.474,ash(),0,0,.196)
  if(i%2===0)oct(x,5.603,-4.292,.732,.567,.462,ash(),0,0,.17)
  box(x,4.971,-4.209,.352,.36,.296,0xc8a986,[0,0,PI/4])
 }
 for(let u of [-7.386,-1.414]){
  turret(u,-4.476,1.141,5.38,false)
  slitFlag(u,5.48,-3.228,1.059,2.252)
 }
 for(let j of [-1,1]){
  oriel(-4.396+2.119*j,-4.176,1.58,.635)
  slitFlag(-4.396+1.947*j,5.324,-3.927,.912,1.806)
 }
 arch(-4.349,-4.154,1.263,3.126,0x2968a1)
 const x=-4.349
 for(let [R,Z,c] of [[.901,-3.884,0x618682],[.784,-3.801,0xffdd9e],[.676,-3.742,0x408f95]]){
  pole(v(x,3.872,Z-.161),v(x,3.872,Z),R,R,c,28)
 }
 for(let j of [-1,1]){
  for(let k=0;k<3;k++){
   let a=.29+k*.282
   orb(x+j*(.707+.14*k),3.926+k*.17,-3.728,.453-k*.053,.12,.107,0xf8db9b,[0,0,j*a])
  }
 }
 // A round, winged delivery seal replaces the severe centre boss.
 ring(x,3.872,-3.693,.544,.041,0x9dd7c5,true,0,24)
 orb(x,3.85,-3.681,.382,.386,.136,0xffdec7)
 orb(x,3.913,-3.548,.227,.194,.162,0xf16a53)
 orb(x-.073,4.001,-3.416,.066,.039,.03,0xffe3bd,[0,0,.29])
 for(let i of [-1,1])orb(x+.16*i,3.729,-3.552,.114,.068,.033,0xc87853,[0,0,.343*i])
 for(let a of [-1,1]){
  let u=x+a*1.772
  beam(v(u,3.25,-4.051),v(u,3.25,-3.605),.064,.067,0x453643)
  lamp(u,2.893,-3.613,.975)
  strand(u*.949,4.98,-3.969,.806)
 }
 // Central round keep, then the smaller openwork gate to the right.
 turret(.036,-6.312,2.087,6.368)
 arch(.086,-4.213,.784,2.568,0xcb4022)
 for(let i=-1;i<=1;i++){
  let X=.081+i*.518,Y=3.498-.116*abs(i)
  box(X,Y,-4.24,.495,.614,.211,0x7e5736,[0,0,-i*.4])
  box(X,Y,-4.098,.412,.521,.089,0xf0b346,[0,0,-i*.4],5)
  box(X,Y,-4.026,.17,.173,.037,0xab632b,[0,0,PI/4-i*.4])
 }
 oriel(.019,-4.252,4.309,.711)
 for(let j of [-1,1]){
  let a=.81*j
  let X=.036+1.79*sin(a),Z=-6.312+1.866*cos(a)
  cyl(X,6.34,Z,.044,1.529,0xae6d36,0,.051,9)
  orb(X,7.929,Z,.093,.121,.092,gilt,null,5)
  banner(X,7.493,Z,1.439,crimson)
 }
 // Upper side wall above both stores, with a lookout on the high ridge.
 for(let i=0;i<6;i++){
  let x=-10.83+i*1.454
  box(x,2.797,-8.365,1.446,5.608,1.196,0xcacab9,null,3)
  box(x,5.936,-8.365,.736,.711,1.142,0xffe6bd)
 }
 for(let j of [-1,1]){
  let X=4.12+j*2.425
  turret(X,-6.889,.802,4.122,false)
  for(let i of [-1,1])strand(X+i*.479,3.94,-6.206,r(.469,.839))

 }
 // One silhouette, warm and pale toward the yard, cool beyond the threshold.
 arch(4.12,-6.139,1.647,3.367,null,true)
 for(let i=0;i<6;i++)oct(2.566+i*.604,4.22,-6.873,.343,.413,.955,0xf6e2ba)
 for(let i=0;i<5;i++){
  let X=7.276+i*1.728
  box(X,1.816,-6.92,1.721,3.639,1.127,ash(),null,3)
  box(X,3.699,-6.92,1.754,.186,1.264,0xffdfbc)
  for(let j of [-1,1])box(X+j*.388,4.026,-6.92,.48,.53,1.09,ash())
  strand(X,3.829,-6.209,r(.874,2.139))
 }
 for(let i=0;i<7;i++){
  let x=4.12+(i-3)*.573
  // A shallow curved parapet fills the negative space above the tunnel.
  let y=1.72+sqrt(max(0,3.0625-(x-4.12)**2))
  box(x,(y+4.014)*.5,-6.932,.581,4.014-y+.052,1.17,0xd5ceb8)
  box(x,4.016,-6.917,.584,.141,1.34,ash())
 }
 for(let i=0;i<3;i++){
  let u=4.12+(i-1)*1.174
  oct(u,4.196,-6.925,.466,.342,.52,0xf6ddb0)
 }
 // Inlaid plank above the actual moving gate. The lettering cannot mask
 // the opening below it, even when seen through the raised ironwork.
 oct(4.12,3.864,-5.917,2.064,.461,.164,0x65988b,0,6,.331)
 trailCraft.inscription(4.12,3.863,-5.779,1.271,.468,'黑森林','#fffae0','#426e65')
 for(let j of [-1,1]){
  orb(4.12+j*.83,3.859,-5.812,.084,.081,.044,0xffde91)
  for(let k=0;k<3;k++){
   let X=4.12+j*(1.34+.288*k)
   orb(X,3.924+.089*k,-6.026,.277,.226,.273,[0x8dbc69,0x66a456,0x94c965][k])
   orb(X+.067,4.021+.082*k,-5.797,.057,.066,.048,0xffb780)
  }
 }
 // A rise of grey masonry and a flag watch behind the
 // courtyard. Its stepped outline and swags break the line of the trees.
 {
  const X=-8.697,Z=-11.64
  for(let k=0;k<3;k++){
   const h=[4.563,1.719,1.067][k]
   const y=[-.017,4.51,6.202][k]
   oct(X,y+h*.5,Z,4.812-k*.442,h,3.225-k*.129,k===2?0xa9aea2:0x9f9c8d,-.126,3,.223)
   oct(X,y+h,Z,4.991-k*.494,.21,3.452-k*.131,0xe3cf9f,-.126,0,.178)
  }
  for(let k=-2;k<3;k++){
   const x=X+.786*k
   oct(x,7.572,Z+1.352+.093*k,.479,.601,.591,0xd7c399,-.126)
   box(x,6.819,Z+1.494+.094*k,.208,.637,.119,0x566468,[0,-.126,0])
  }
  for(let j of [-1,1]){
   const x=X+j*1.548
   cyl(x,7.119,Z,.079,2.822,0x905538,6,.048,8)
   orb(x,9.977,Z,.098,.146,.101,0xedbf73)
   banner(x,9.547,Z,1.792,0xcd3b19)
  }
  for(let m=0;m<3;m++){
   const x=X-1.256+1.27*m
   curve([[x-1.56,7.012,Z+1.569],[x-.72,6.232,Z+1.79],[x+.46,6.344,Z+1.825],[x+1.076,7.244,Z+1.958]],.043,.039,0x987446,11,5)
  }
 }
 // Recessed vents and staggered windowsills beneath the parapet.
 for(const [x,z,R,n] of [[-7.386,-4.476,1.141,3],[-1.414,-4.476,1.141,2],[.036,-6.312,2.087,4]]){
  for(let i=0;i<n;i++){
   const a=((i+.5)/n-.5)*2.47
   const y=R>2?5.229:2.536
   if(R>2&&abs(a)<.36)continue
   const X=x+.949*R*sin(a),Z=z+.948*R*cos(a)
   box(X,y,Z,.128,.569,.126,0x425866,[0,a,0])
   box(X,y-.318,Z,.315,.097,.17,0xeee4ba,[0,a,0])
  }
 }
 // Leaf drapery: the darkness beyond the grille remains readable at noon.
 for(let j of [-1,1]){
  for(let i=0;i<6;i++){
   let z=-8.369-i*1.463,X=4.121+j*(2.652+i*.346)
   curve([[X,.026,z],[X+.48*j,2.48,z+.193],[X-j*.64,4.86,z],[X-1.29*j,7.93,z-.538]],.647,.291,i%2?0x493243:0x43384a,11,8)
   curve([[X,2.88,z],[X-j*.756,3.636,z+.267],[X-j*2.26,4.149,z-.163],[X-j*3.366,5.46,z-.41]],.331,.132,0x382f3c,12,6)
   puff(X-j*1.34,5.192,z,2.57,1.719,1.955,0x1e5a50,.411)
   bush(4.12+j*r(1.68,2.946),.22,z,.867,false)
  }
 }
 shade(4.12,-6.794,3.486,1.461,.76)
}
// Animated metalwork occupies one batch per moving part, not one draw per rivet.
function trailMoving(make,clipGate=false){
 const p0=P.length,i0=I.length,c0=C.length
 make()
 const g=new T.BufferGeometry()
 attr(g,'position',P.splice(p0),3);attr(g,'normal',N.splice(p0),3);attr(g,'tint',C.splice(c0),4)
 g.setIndex(I.splice(i0).map(n=>n-p0/3))
 const mesh=draw(g,`
 attribute vec4 tint;varying vec4 C;varying vec3 W,B;
 void main(){C=tint;W=(modelMatrix*vec4(position,1.)).xyz;B=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec4 C;varying vec3 W,B;
 void main(){
 ${clipGate?'if(W.y>1.714+sqrt(max(0.,2.87-(W.x-4.12)*(W.x-4.12))))discard;':''}
 vec3 n=normalize(B);float k=dot(n,normalize(vec3(.52,.88,.73)));
 vec3 c=C.rgb*(.72+.38*max(k,.0)+.07*n.y);
 c+=vec3(.36,.25,.12)*pow(max(0.,dot(n,normalize(normalize(cameraPosition-W)+vec3(.5,.9,.55)))),12.);
 gl_FragColor=vec4(atmosphere(light(c),W),1.);
 }`)
 mesh.frustumCulled=false;return mesh
}
let iron,opened=false,lift=0
function portcullis(){
 const bronze=0xe6b968,steel=0x465e67
 iron=trailMoving(()=>{
  for(let i=-5;i<=5;i++){
   let u=.43*i
   box(u,2.98,0,.097,5.56,.161,steel)
   box(u-.027,2.98,.084,.023,5.52,.014,0x847c68)
   box(u,.19,.008,.196,.212,.215,steel,[0,0,PI/4])
   for(let y of [.41,1.68,3.21,4.43]){
    box(u,y,.122,.166,.166,.084,0x7b502d,[0,0,PI/4])
    pole(v(u,y,.16),v(u,y,.206),.066,.043,bronze,7)
   }
  }
  for(let y of [.41,1.68,3.21,4.43]){
   box(0,y,.039,4.76,.147,.142,steel)
   box(0,y+.052,.116,4.72,.023,.014,0x807773)
  }
  for(let j of [-1,1]){
   for(let f of [-1,1])beam(v(.73*j,1.76,.09),v(1.52*j,2.41+f*.066,.09),.099,.06,steel)
   curve([[j*.13,3.19,.067],[j*.67,2.95,.08],[j*.98,2.36,.08],[j*.74,2.16,.08],[j*.59,2.36,.08]],.066,.053,0x604437,12,6)
  }
  for(let [r,z,c] of [[.448,.23,0x302734],[.399,.26,bronze],[.338,.29,0x632428]]){
   pole(v(0,2.45,z-.13),v(0,2.45,z),r,r,c,16)
  }
  box(0,2.45,.328,.264,.264,.053,0xffc462,[0,0,PI/4])
 },true)
 iron.position.set(4.12,0,-6.87);iron.scale.set(.737,.682,1)
 const pulleys=[]
 for(let j of [-1,1]){
  let x=4.12+1.903*j,z=-5.81
  for(let k=0;k<12;k++){
   let y=1.39+.181*k
   const a=j*.038*sin(k*.72)
   box(x+a,y,z,.085,.224,.087,k%2?0x824432:0xbb7936)
  }
  const wheel=trailMoving(()=>{
   trailCraft.ring(0,0,0,.335,.061,0xa96339,true)
   for(let k=0;k<6;k++){
    let a=k*PI/3
    pole(v(0,0,0),v(.404*cos(a),.404*sin(a),0),.029,.035,gilt,6)
   }
   pole(v(0,0,-.08),v(0,0,.21),.123,.087,brass,9)
   pole(v(.341,0,0),v(.341,0,.162),.046,.054,wood,8)
  })
  wheel.position.set(x,1.52,z+.117)
  pulleys.push(wheel)
 }
 updates.push(()=>{
  lift=lerp(lift,opened?1:0,1-Math.exp(-frameDelta*2.2))
  iron.position.y=lift*3.91
  iron.visible=lift<.972
  pulleys.forEach((m,i)=>m.rotation.z=lift*(i?1:-1)*tau*2.53)
 })
}
function towerPost(x,z){
 // Wooden observation platform, tapering timbers, bell and canopy
 for(let i of [-1,1])for(let j of [-1,1]){
 let p=v(x+i*1.69,0,z+j*1.69),q=v(x+i*1.24,6.06,z+j*1.24)
 pole(p,q,.21,.148,wood,7);shade(p.x,p.z,.71,.72)
 for(let y of [1.1,4.2]){let u=p.clone().lerp(q,y/6);cyl(u.x,y,u.z,.23,.18,trim,0,.23,8)}
 beam(v(x+i*1.53,1.23,z+j*1.53),v(x-i*1.35,4.6,z+j*1.35),.176,.174,wood)
 }
 for(let i=0;i<14;i++)box(x-2.08+i*.315,4.93,z,.308,.23,4.14,col(wood,r(.8,1.07)))
 for(let j of [-1,1]){
 rail(v(x-1.87,5,z+j*1.86),v(x+1.87,5,z+j*1.86),4)
 rail(v(x+j*1.86,5,z-1.88),v(x+j*1.86,5,z+1.88),4)
 for(let i of [-1,1])cyl(x+i*1.55,5,z+j*1.55,.145,2.77,trim,0,.135,6)
 }
 // A quilted canvas lookout with a rolled brim. Each hanging strip has a
 // small downward curl, and its rope returns to an actual corner post.
 trailCraft.cap(x,7.382,z,[[.88,-.07],[2.83,-.058],[3.047,.023],[3.086,.119],[2.967,.233],[2.763,.269],[2.376,.51],[1.932,.858],[1.418,1.209],[.931,1.513],[.547,1.843],[.306,2.169],[.031,2.29]],8,.092,.137,0x345668,0x529883,7)
 for(let i=0;i<8;i++){
  const a=i*PI/4
  const rim=(h,d)=>v(x+d*sin(a),7.382+h,z+d*cos(a))
  curve([rim(.196,2.94),rim(.601,2.121),rim(1.206,1.393),rim(1.639,.765),rim(2.069,.37)],.038,.019,0x9ed6bc,12,5)
  if(i%2)curve([rim(-.976,2.14),rim(-.51,2.31),rim(-.061,2.83)],.084,.122,0xa7744a,7,7)
 }
 trailCraft.spun(x,9.498,z,[[.105,0],[.254,.066],[.223,.168],[.078,.218]],0xf6d08b)
 cyl(x,9.62,z,.061,1.69,wood);banner(x,10.84,z,2.34,0xdf411e)
 // A slung timber nameplate on the lookout, with two visible hanging ties.
 for(let j of [-1,1])pole(v(x+.845+.76*j,4.96,z+2.043),v(x+.845+.76*j,4.342,z+2.152),.033,.031,0xf9d390,6)
 trailCraft.oct(x+.845,4.284,z+2.146,2.197,.677,.19,0xa57357,0,6,.44)
 trailCraft.oct(x+.845,4.284,z+2.259,2.041,.544,.094,0x5f8e78,0,0,.38)
 trailCraft.inscription(x+.845,4.278,z+2.345,1.598,.596,'前哨站','#fff4cf','#386457')
 herBell(x,6.71,z+.47)
 for(let i of [-1,1])lamp(x+1.83*i,4.46,z+1.86,1.24)
 block(x,z,2.47)
}
let outpostBell,outpostBellAt=-10
function herBell(x,y,z){
 outpostBell=trailMoving(()=>{
  const {ring,spun}=trailCraft
  spun(0,0,0,[[.043,-.13],[.267,-.21],[.337,-.37],[.401,-.779],[.537,-1.079],[.623,-1.164],[.615,-1.265],[.543,-1.257],[.469,-1.114],[.36,-.978]],(p)=>col(0xfdb72d,.91+.126*sin(2.3*p.y)),22,5)
  for(let [h,r] of [[-.398,.352],[-.939,.492],[-1.17,.606]])ring(0,h,0,r,.036,0xffd256,false,5)
  cyl(0,-1.254,0,.035,1.253,0x492939,0,.035,8)
  orb(0,-1.303,0,.151,.18,.143,0x7c4227)
 })
 outpostBell.position.set(x,y+.669,z)
 outpostBellAt=-10
 updates.push(t=>{
  let u=t-outpostBellAt
  outpostBell.rotation.z=sin(u*6.9)*.583*exp(-1.2*u)
 })
 cyl(x,y+.605,z,.109,.572,trim,0,.12,8)
}
function soundPostBell(){outpostBellAt=time.value;bells()}
function pavilion(x,z){
 const V=(a,b,c)=>v(x+a,b,z+c)
 const level=(a,h,R)=>V(R*sin(a),h,R*cos(a))
 for(let i=0;i<16;i++){
  const c=(i===1||i===14||i===6||i===9)?0xc84620:(i%2?0xf8ca78:0xffe2a4),a=i*tau/16
  const segment=(point,n,m,c)=>{
   let g=new T.PlaneGeometry(1,1,n,m),p=g.attributes.position
   for(let k=0;k<p.count;k++){
    let f=point(p.getX(k)+.5,p.getY(k)+.5)
    p.setXYZ(k,f.x,f.y,f.z)
   }
   g.computeVertexNormals();geom(g,v(),unit,c,null,7)
  }
  segment((f,h)=>level((i+f)*tau/16,2.51+2.624*h-.126*sin(f*PI)*(1-h),2.62*(1-h)+.138*h-.121*sin(PI*h)+.119*sin(PI*f)*(1-h)),6,12,c)
  segment((f,h)=>level((i+f)*tau/16,2.531-.126*sin(f*PI)-h*(.131+.222*sin(f*PI)),2.618+h*.054+.123*sin(PI*f)),6,4,i%2?0xac3e1e:0xd95721)
  if(i>=2&&i<14)segment((f,h)=>level((i+f)*tau/16,.051+2.46*h,2.35+.3*h+.128*sin(f*PI)+.038*sin(PI*h*1.42)),5,5,i===2||i===13?0xb74226:col(c,.872))
  if(i%2===0){
   pole(level(a,0,2.51),level(a,2.54,2.51),.077,.06,trim,7)
   curve([level(a,2.516,2.634),level(a,3.417,1.669),level(a,4.291,.844),level(a,5.131,.138)],.026,.018,0xfabb6d,12,5)
  }
 }
 shade(x,z,3.58,3.58,.85);cyl(x,0,z,.079,6.29,wood)
 banner(x,6.16,z,1.34,0xd93820)
 trailCraft.spun(x,5.043,z,[[.32,0],[.331,.094],[.233,.181],[.219,.232],[.083,.29]],0x58aa9e,20)
 // Rolled flap and two loops under the clear entrance.
 pole(v(x-1.638,2.238,z+2.052),v(x+1.638,2.238,z+2.052),.139,.143,0xf9dbad,12,7)
 for(let j of [-1,1]){
  pole(v(x+.98*j-.052,2.238,z+2.052),v(x+.98*j+.052,2.238,z+2.052),.153,.153,0x57968b,12)
  for(let i=0;i<3;i++){
   let A=level(.781*j,1.39+.11*i,2.617),B=level(.719*j,.311,2.436),C=level(.672*j,1.398,2.698)
   curve([level(j*(.571+.079*i),2.31,2.602),C,A,B],.039,.025,i===1?0xbb441c:0xffdfab,9,5)
  }
 }
 lamp(x,2.19,z+2.342,1.16)
 for(let j of [-1,1]){
  let a=j*PI*.25
  let A=level(a,2.48,2.63),B=level(a,1.4,2.49),C=level(a,.1,2.468)
  curve([A,B.clone().add(v(-j*.299,0,0)),C],.114,.126,0xffc171,14,7)
  for(let t of [.26,1.06,1.97])trailCraft.ring(x+1.776*j,t,z+1.76,.133,.028,0xb56c37)
  trailCraft.crate(x+j*.744,0,z+.45,.877)
 }
}
function outpost(){
 const {oct,ring,barrel,crate,coil}=trailCraft
 meadow();hedgeWall();portcullis()
 trailCraft.watchLights([-1,1].flatMap(j=>[4.03,9.36].map(z=>[1.94*j,1.57,z,.94])))
 // The lamps in the yard are steady and hooded. On the far side of the
 // drawbridge two open watch-fires answer each other as the shadows lengthen.
 function fireBaskets(){
  const p=[],data=[],ids=[]
  for(const j of [-1,1]){
   const x=4.12+j*2.079,z=-5.439
   const pt=(a,h,d)=>v(x+d*sin(a),h,z+d*cos(a))
   pole(v(x+.14*j,2.161,z-.721),v(x,2.32,z),.066,.047,0x665447,8)
   pole(v(x+.14*j,1.904,z-.629),v(x,2.32,z),.034,.038,0x675244,8)
   pole(pt(0,2.255,0),pt(0,2.474,0),.101,.202,0x493e37,9)
   pole(pt(0,2.457,0),pt(0,2.519,0),.205,.222,0xbd7f39,10,5)
   pole(pt(0,2.532,0),pt(0,2.601,0),.159,.147,0x3b3736,9)
   for(let i=0;i<9;i++){
    const a=i*tau/9
    pole(pt(a,2.481,.19),pt(a,2.737,.231),.024,.021,0x694c39,6)
    orb(...pt(a,2.677,.235).toArray(),.027,.027,.027,0xffbf47,null,5)
   }
   ring(x,2.679,z,.224,.028,0xa16c35,false,5)
   lamps.push([x,2.77,z,1.11])
   // Three independently bending, tapered tongues share the same brazier.
   for(let k=0;k<3;k++)for(let i=0;i<=10;i++)for(let m=0;m<9;m++){
    const t=i*.1,a=tau*m/9,s=k===0?1:k===1?.742:.551
    const r=.153*(.824+.411*sin(PI*t*1.33))*(1.-t)*s
    const u=p.length/3,l=u+(m===8?-8:1)
    p.push(x+r*sin(a)+[0,.119,-.117][k],2.566+.807*t*s,z+r*cos(a)+.048*k)
    data.push(t,k,.85*j+1.786*k)
    if(i)ids.push(u-9,l-9,u,u,l-9,l)
   }
  }
  const g=new T.BufferGeometry()
  attr(g,'position',p,3);attr(g,'wick',data,3);g.setIndex(ids)
  const fire=draw(g,`attribute vec3 wick;varying vec3 F; varying vec3 W;
   void main(){
    float t=wick.x,q=time*6.7+wick.z;
    float s=smoothstep(.094+.14*step(4.1,position.x),.589,lampPhase);
    float drift=.638*sin(q+7.83*t)+.36*cos(3.83*q-t*13.);
    W=position;
    W.x+=t*t*(.134+.163*drift);
    W.y=2.549+s*(W.y-2.549)*(1.+.124*sin(q*1.6)+.089*drift);
    W.z+=.071*t*sin(q*.86+8.34*t);
    F=vec3(t,wick.y,s);
    gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
   }`,`varying vec3 F; varying vec3 W;
   void main(){
    if(F.z<.039)discard;
    vec3 fire=mix(vec3(1.,.976,.588),vec3(1.,.263,.038),smoothstep(.05,1.06,F.x+.088*F.y));
    gl_FragColor=vec4(fire,F.z*(1.-smoothstep(.64,1.021,F.x)));
   }`,{},{side:T.FrontSide,transparent:true,depthWrite:false})
  fire.name='gate-watch-fires'
 }
 fireBaskets()

 towerPost(-9.88,-2.634);pavilion(8.23,-2.834)
 boards(-1.194,-.88,1.802)
 for(let j of [-1,1]){
  let X=-1.194+j*.77
  for(let i=0;i<4;i++)ring(X,.413+i*.062,-.88,.107,.02,0xe5b66b)
  orb(X,.175,-.88,.21,.186,.184,0x8c7660)
 }
 for(let j of [-1,1]){
  tree((j<0?11.03:11.993)*j,5.622,8.3)
  rail(v(1.94*j,0,9.42),v(1.94*j,0,3.93),3,false,true)

  for(let i=0;i<8;i++){
   let x=r(3.36,7.233)*j,z=r(3.26,10.86)
   if(i%3===0)trailCraft.smallHedge(x,.291,z,r(.372,.632))
   else geom(pebble,v(x,.04,z),v(.392,r(.192,.455),.387),pick([0x998b77,0x8d9a69,0xb6ab84]))
  }
  for(let i=0;i<4;i++){
   let z=9.42-i*1.83
   for(let a=0;a<3;a++)ring(j*1.94,.699+a*.056,z,.119,.025,0xe5b571)
   for(let a=0;a<2;a++)ring(j*1.94,.172+a*.043,z,.122,.021,0x713e31)
   if(i===0||i===3)cyl(j*1.94,1.112,z,.077,.317,0x663427,0,.063,8)
  }
  for(let i=0;i<9;i++)box(j*2.019,.01,i*.65+3.892,.228,.213,.61,0x925f46,[.03,.03,.032*sin(i)],6)
 }
 for(let i=0;i<19;i++){
  let z=3.99+i*.29
  box(0,.048,z,3.84+r(-.08,.09),.15,.283,col(0xbe8b5f,r(.87,1.13)),null,6)
  for(let j of [-1,1]){
   cyl(j*1.74,.127,z,.037,.011,trim,0,.037,6)
   box(r(-1.36,1.28),.1241,z+r(-.088,.093),r(.1,.425),.007,.013,0x904126,[0,.037*sin(i*j),0])
  }
  if(i%4===1)geom(new T.TorusGeometry(.061,.009,4,10),v(r(-1.14,1.16),.125,z),v(1.7,.66,1),0x773c23,[PI/2,0,0])
 }
 // Real irregular flagstones from the blue door across the common to the gate.
 for(let i=0;i<15;i++){
  let t=i/14,x=-4.876+t*8.168,z=-3.481+2.571*sin(.794*PI*t+.238)
  for(let k=-1;k<2;k++){
   let w=r(.457,.639),h=r(.057,.123)
   oct(x-.191*k+.041*sin(i),h*.347,z+.491*k,w,h,.466,pick([0xd4c3a8,0xd7cdb3,0xe9dabe,0xffe2b9]),.34*cos(t*PI),0,.093)
  }
 }
 for(let i=0;i<12;i++){
  let z=-5.77+i*.756,x=4.12*sm((4.81-z)/9.12)
  for(let j of [-1,1]){
   if(j<0&&i>=5||j>0&&i===6)continue
   let X=x+j*r(1.48,1.764),s=r(.413,.616)
   geom(pebble,v(X,.162,z),v(s,r(.369,.519),.523),pick([0xb7a889,0xd8c8a1,0xe7cd96,0xa69986]),[.04,r(-.36,.42),.17])
   shade(X,z,s*1.433,.72,.765)
   for(let k=0;k<4;k++)spray(X+r(-.289,.152),.163+r(.01,.18),z+r(-.375,.419),r(.17,.288),pick([0x6a9b39,0x8eb73b,0x709733]),5)
  }
 }
 for(let i=0;i<85;i++){
  let z=r(-6.44,3.881),x=4.12*sm((4.81-z)/9.12)+r(-1.34,1.34),s=r(.04,.192)
  geom(pebble,v(x,.013,z),v(s,.042,s*.65),pick([0xdeb684,0xefd496,0xc8a777]),[0,r(-.5,.52),0],1)
 }
 // Tack boxes and the little messenger corner alongside the post board.
 crate(-2.11,.022,-2.481,1.156);crate(-3.26,.01,-2.642,.852)
 barrel(-6.073,.021,-1.489,1.06);barrel(-6.943,.007,-1.91,.868)
 barrel(1.557,.017,-2.942,.999)
 crate(-6.744,.014,-.551,.814)
 coil(-2.919,.022,-1.77,.698)
 coil(1.159,.054,-1.819,.786)
 block(-2.436,-2.523,1.012);block(-6.696,-1.195,1.019)
 for(let i=-1;i<=1;i++){
  let a=.26*i
  box(-3.261+i*.184,.926,-2.607,.364,.423,.292,0x637687,[0,a,a])
  oct(-3.26+i*.184,1.086-.042*i,-2.606,.401,.091,.391,0xddd8b6,.13*i)
 }
 for(let j of [-1,1]){
  let x=8.23+j*2.78
  pole(v(x-.11*j,-.14,-.755),v(x+.11*j,.56,-.64),.086,.055,trim,8)
  curve([[x,.4,-.722],[8.23+1.83*j,1.174,-.789],[8.23+1.36*j,2.51,-.762]],.031,.028,0xe5af63,8,5)
 }
 for(let row=0;row<3;row++)for(let i=0;i<3-row;i++){
  let x=5.529+.86*i+.42*row,y=.214+.341*row,z=.106+.064*sin(i*4+row)
  let angle=.074*sin(row*2+i)
  // Flour-sack form: squeezed ends, drawn corners and a raised stitched seam.
  const sack=new T.SphereGeometry(1,16,11),p=sack.attributes.position
  for(let k=0;k<p.count;k++){
   let u=p.getX(k),v=p.getY(k),d=p.getZ(k)
   p.setXYZ(k,u*(.97+.21*v*v+.23*d*d),v*(1-.39*u*u)+.09*cos(d*5.21+u*3.61),d*(1-.15*u*u))
  }
  sack.computeVertexNormals()
  geom(sack,v(x,y,z),v(.524,.243,.371),(p,n)=>mix(0xbe8b61,0xefd199,sm(.478+.55*n.y)),[0,angle,0],7)
  let d=i%2?-1:1
  curve([[x+.404*d,y+.027,z+.077],[x+.456*d,y+.055,z+.261],[x+.503*d,y+.104,z+.271]],.031,.067,0xd2a467,5,6)
  for(let k=-2;k<=2;k++)box(x+k*.126,y+.043-.055*k*angle,z+.369-.021*k*k-k*.126*angle,.062,.015,.026,0x966b4d,[0,k*.32,.237])
 }
 shade(6.38,.106,1.82,.83,.613);block(6.347,.175,1.022)
 // A short field post at the stacked mail, with a hinged letter flap and
 // two actual envelopes held by the strap. Kept inside the old crate bounds.
 {
  const X=-6.731,Z=-.493,Y=.751
  oct(X,Y+.271,Z,.783,.544,.541,0xdb4d25,0,0,.241)
  pole(v(X-.389,Y+.51,Z),v(X+.389,Y+.51,Z),.269,.269,0xdb4d25,18)
  oct(X,Y+.454,Z+.269,.573,.108,.042,0x77564e,0,0,.234)
  for(let i=0;i<2;i++){
   let u=X+.093*i,h=Y+.349+.035*i,D=Z+.299+.043*i
   box(u,h,D,.367,.219,.02,0xffefcf,[0,0,.121-.199*i])
   for(let j of [-1,1])pole(v(u+j*.182,h+.096,D+.017),v(u,h-.012,D+.017),.008,.008,0xc28662,5)
   orb(u,h-.009,D+.022,.034,.037,.013,0xe56656)
  }
  pole(v(X+.411,Y+.28,Z+.017),v(X+.411,Y+.915,Z+.017),.017,.016,0x8b6250,6)
  box(X+.293,Y+.88,Z+.017,.251,.159,.036,0xf7c465)
 }
 // Rope ladder and pins fitted for the open bell shelter.
 for(let j of [-1,1]){
  let x=-9.88+j*.505
  curve([[x,.13,.948],[x,2.56,-.254],[x,4.98,-.644]],.046,.043,0xd7b483,13,7)
  if(j===1)for(let k=0;k<10;k++){
   let f=k/10
   box(-9.88,.283+4.54*f,.878-2.834*f+1.287*f*f,1.144,.096,.16,0xf1be75,null,6)
  }
  x=-9.88+j*1.47
  for(let i=0;i<7;i++)ring(x,3.61+.07*i,-1.154-.003*i,.207,.034,i%2?0x935e33:0xdfab63)
  box(x,4.91,-.558,.441,.435,.137,0x643123,[0,0,PI*.25])
  orb(x,4.91,-.464,.114,.116,.06,gilt,null,5)
 }
 action('升起铁闸',4.12,1.896,-6.542,'gate',gate,1.961)
 action('读布告',-1.194,1.48,-.832,'read',memory,1.034)
 action('敲响塔钟',-9.88,6.51,-1.318,'bell',soundPostBell,1.359)
 way(8,8.23,2.1,-.405)
}
