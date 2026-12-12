// A bright fishing shore rather than a closed Alpine basin. The long wood
// walk connects the visitor to a lower masonry pier and the older beacon.
let terrain,refCam=new T.PerspectiveCamera(),refKey=''
function bank(x,z){
 let X=min(abs(x),13.4)
 let t=z-4.96+.058*X*X+.43*sin(x*.77)+.241*cos(x*1.47)
 let r=hypot(x*.89,z+3.14)
 let h=.316+.157*sin(x*.41+z*.135)+.088*cos(z*.771)+.17*sm((abs(x)-3.21)/4.3)
 // Keep the meadow just under the decking; blend back to the bank outside it.
 h=lerp(h,min(h,.284),sm((2.1-abs(x))/.484)*sm((12.93-z)/.91))
 let shell=lerp(-.739,h,sm((t+1.813)*.387))
 let hill=2.146+1.662*sin(x*.28)+1.17*cos(z*.281)+.83*cos(x*.62+z*.18)
 return lerp(shell,hill,sm((r-36)/8.76))
}
function fishingShore(){
 let g=new T.PlaneGeometry(94,94,192,192).rotateX(-PI/2),p=g.attributes.position
 for(let i=0;i<p.count;i++)p.setY(i,bank(p.getX(i),p.getZ(i)))
 g.computeVertexNormals()
 terrain=draw(g,`varying vec3 W,N;void main(){W=position;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec3 W,N;
 void main(){
  vec2 p=W.xz;
  float n=noise(p*.81)*.6+noise(p*1.71)*.28+noise(p*5.31)*.12;
  float X=min(abs(p.x),13.4);
  float d=p.y-4.96+.058*X*X+.43*sin(p.x*.77)+.241*cos(p.x*1.47);
  vec3 sand=mix(vec3(.86,.615,.36),vec3(1.,.899,.589),smoothstep(.21,.72,n));
  vec3 field=mix(vec3(.286,.634,.198),vec3(.777,.897,.349),smoothstep(.07,.954,n));
  float cut=1.714+.619*sin(p.x*.851)+.52*cos(p.x*.31+p.y*.514);
  vec3 col=mix(sand,field,smoothstep(cut-.02,cut+.211,d+.224*n));
  col*=mix(vec3(.851,.821,.633),vec3(1.),smoothstep(.02,.207,W.y));
  col*=.917+.036*noise(p*24.)+.049*noise(p*71.)+.041*max(0.,dot(N,vec3(.819,.68,.5)));
  if(p.y< -18.)col=mix(vec3(.064,.456,.447),vec3(.539,.758,.324),smoothstep(.12,.817,n));
  gl_FragColor=vec4(garden(col,W,shade(p)*(.5+.5*sunOcclusion(W))),1.);
 }`)
}
function lakeHeadlands(){
 // Broad banks of light and distant, pale blue peaks above an open lake.
 for(let band=0;band<3;band++){
  const N=113,A=[],C=[],indices=[]
  for(let i=0;i<=N;i++){
   let a=(i/N-.5)*PI*1.48,ra=34.7+band*11.286+3.13*sin(a*5.82+band*2.47)
   let h=2.17+1.89*band+1.04*sin(a*11.1+1.09*band)+.87*sin(a*6.5-band*3.2)+.383*sin(a*26.9)
   if(band===2)h+=2.96*pow(max(0,sin(a*7.2)),4)+1.15*cos(a*23.9)
   if(band===0)h*=.41+.69*sm((abs(a)-.167)*1.4)
   let c=[0x82be47,0x51a795,0x739ed1][band]
   for(let k=0;k<=3;k++){
    let t=k/3,rr=ra+4.58*t,u=sin(a)*rr,z=-cos(a)*rr
    A.push(u,-.884+t*(h+.884),z)
    let shade= .68+t*.32+.081*cos(3.14*a+band+t*1.8)
    C.push(...col(mix(c,band===2&&h>7.3?0xd1ecfc:0xb5d6cd,band===2?.352+t*.361:.077*t),shade))
    if(k&&i){let q=i*4+k;indices.push(q-5,q-4,q,q-5,q,q-1)}
   }
  }
  let g=new T.BufferGeometry();attr(g,'position',A,3);attr(g,'tint',C,3);g.setIndex(indices)
  draw(g,`attribute vec3 tint;varying vec3 D;
  void main(){D=mix(light(tint),haze(),.086+.0048*length(position-cameraPosition));gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,`
  varying vec3 D;void main(){gl_FragColor=vec4(D,1.);}`)
 }
 // Small, asymmetrical bays. A sand lip, paler wet shelf, bank, coppice
 // and the odd lonely tree leave a broad clear channel down the middle.
 const crown=new T.SphereGeometry(1,9,6)
 for(const [x,z,w,h] of [[-21,-14,8.8,1.16],[-16.2,-21.6,5.4,.72],[19,-17.87,9.1,1.34],[10.43,-27,4.7,.65],[-3.28,-33.4,3.15,.48]]){
  for(let k=0;k<6;k++){
   const u=sin(k*6.104+1.2)*.35+cos(k*3.7)*.594,X=x+w*u,Z=z+1.2*cos(k*.71),R=w*(.46+.09*cos(k*1.32))
   const mound=(Y,a,b,c,base,top)=>geom(crown,v(X,Y,Z),v(a,b,c),(p,n)=>mix(base,top,sm(.28+.681*n.y)))
   mound(-.14,R*1.13,h*.53,R*.61,0x98b7b2,0xf9dfa6)
   mound(.02,R,h,R*.53,0x60a772,0xb5d969)
   for(let i=0;i<4;i++){
    const a=k*1.652+i*.871,xx=X+.63*R*sin(a),zz=Z+.27*R*cos(a),H=h*(.97+.56*cos(i+a*.18))
    const height=h*.61
    if(i===2)pole(v(xx,.06,zz),v(xx,height+H,zz),.11,.063,0x93795a,6)
    // Forward-facing sprays break the rounded bank into shaded leaf fans.
    // Direct placement leaves the random stream for the near shore intact.
    if(H>.72)for(let j=0;j<8;j++){
     const a=.52*k+2.39996*j,F=.34+.24*cos(j*.31),u=H*.718*cos(a)
     let tint=mix(0x5aa27c,0xb6de68,.45+.42*sin(a))
     sprays.push([xx+u,height+H*((i===2?1.12:.24)+.689*sin(a)),zz+H*.48,.48*H*F+.134,...tint,5,a])
    }
    geom(crown,v(xx,height+H*(i===2?1.16:.25),zz),v(H*.84,H*.91,H*.81),(p,n)=>mix(i%2?0x438e83:0x4f9877,i%2?0xa1da91:0x97d354,sm(.39+.67*n.y+.16*n.x)))
   }
  }
 }
 // Distant triangular sails separate the horizontal bands of the lake.
 for(let [x,z,s] of [[13.46,-23.767,.764],[2.991,-28.448,.453],[-16.6,-14.98,.51]]){
  orb(x,.09,z,s,.192*s,.302*s,0x655749)
  cyl(x,.1,z,.036*s,2.58*s,0x704733,0,.019*s,6)
  poly([[0,0],[.114*s,2.178*s],[.923*s,0]],0xffedcd,z,.023,0,x+.05,.269)
  poly([[0,0],[-.774*s,.134*s],[0,1.547*s]],0xf28059,z,.024,0,x-.072,.291)
 }
}
function beacon(x,z){
 const {oct,ring,spun}=trailCraft
 const brick=[0xc2cebf,0xffecd0,0xe9d5bd,0xf0ded0,0xffe9c7]
 const fx=(R,a,h)=>v(x+R*sin(a),h,z+R*cos(a))
 // Low octagonal quay and hand-laid courses under a four-sided tapered shaft.
 for(let i=0;i<3;i++)cyl(x,-.792+i*.442,z,2.65-i*.147,.437,i===2?0xe3d2ae:0x81776a,0,2.641-i*.147,8)
 for(let i=0;i<12;i++){
  let t=i*PI/6
  oct(x+2.257*sin(t),.513,z+2.257*cos(t),1.126,.224,.568,i%2?0xdccbad:0xe8dfc5,t,0,.14)
 }
 let pedestal=new T.CylinderGeometry(1.235,1.724,3.737,4)
 geom(pedestal,v(x,2.448,z),unit,0xf8e3bf,[0,.81,0],3)
 for(let i=0;i<4;i++){
  let a=i*PI/2+.025
  for(let j=0;j<8;j++){
   let y=.697+j*.456,R=1.172-.084*j*.431
   for(let u of [-1,1]){
    let X=x+(R-.126)*u*cos(a)+R*sin(a),Z=z-(R-.126)*u*sin(a)+R*cos(a)
    box(X,y,Z,j%2?.374:.482,.428,.124,pick(brick),[0,a,.017*cos(j)])
   }
   if(j%3===0)box(x+R*sin(a),y,z+R*cos(a),.272,.078,.154,0xd5ad78,[0,a,0])
  }
 }
 for(let [y,w,h,c] of [[.643,2.718,.19,0x786a61],[.809,2.545,.182,0xe5c29b],[3.689,2.151,.179,0xbd9060],[3.866,2.335,.235,0xedbd7c]]){
  oct(x,y,z,w,h,w,c,.024,0,.044)
 }
 // Salt-blue planks and a brass-rimmed bubble window, set into a chalk reveal.
 const face=z+1.215
 archedFrame(x,.854,face-.17,1.165,1.944,0x7d9a9b,.211)
 archedFrame(x,.851,face+.042,1.071,1.816,0xfff4d9,.078)
 archedFrame(x,.858,face+.125,.912,1.703,0x3d727d,.036)
 trailCraft.planks(x,.864,face+.163,.439,1.232,7,.038,i=>i%2?0x4ca8aa:0x69baba)
 ring(x,2.084,face+.233,.218,.046,0xf8c47f,true,0,24)
 orb(x,2.084,face+.214,.197,.197,.035,0x26677f)
 orb(x-.064,2.16,face+.249,.063,.033,.008,0xcdeef0,[0,0,.55])
 orb(x+.283,1.469,face+.26,.067,.073,.073,0xfcd58c)
 oct(x,.718,face+.394,1.508,.37,.876,0xe9d6ae,0,0,.34)
 oct(x,.595,face+.939,1.786,.224,.494,0xcacbc1,0,0,.42)
 // A small enamel number tile and shell studs on the stone above it.
 ring(x,3.157,z+1.051,.273,.046,0x719f9c,true,0,24)
 orb(x,3.157,z+1.032,.264,.264,.057,0x61bbb0)
 for(let j of [-1,1])orb(x+.461*j,3.157,z+1.022,.061,.056,.049,0xffda91)
 star(x,3.157,z+1.092,.174,0xfffbdb)
 for(let side of [-1,1]){
  let X=x+side*.737
  for(let h of [2.49,2.84])box(X,h,z+1.064,.105,.133,.125,0xc79867)
 }
 // Coral overhang with scalloped brackets in deep and bright terracotta.
 for(let i=0;i<8;i++){
  let a=PI*i/4,s=sin(a),c=cos(a)
  let fx=x+s*1.266,fz=z+c*1.266
  box(fx,4.126,fz,1.041,.613,.341,0xd6755b,[0,a,0])
  orb(fx,3.879,fz,.497,.278,.169,0xef8565,[0,a,0])
  orb(fx+s*.088,3.796,fz+c*.088,.393,.179,.167,0xffb479,[0,a,0])
  pole(v(x+.881*s,3.64,z+.881*c),v(fx,4.02,fz),.131,.251,0x968175,6)
 }
 for(let [h,R,c] of [[4.296,1.642,0x7a9991],[4.396,1.677,0x60bcb4],[4.494,1.584,0xffedba]])cyl(x,h,z,R,.123,c,0,R,8)
 cyl(x,4.57,z,1.002,1.949,0x729592,0,1.04,12)
 const lantern=draw(new T.CylinderGeometry(1.031,1.021,1.609,32,1,true),`
 varying vec3 W,D;void main(){D=position;W=position+modelMatrix[3].xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec3 W,D;void main(){
 float f=pow(.5+.5*cos(atan(D.x,D.z)-time*.924),12.);
 vec3 c=mix(vec3(.86,.741,.56),vec3(1.,.986,.77),.436+f*.564);
 c+=vec3(1.,.62,.174)*(.12+.29*night)*f;
 gl_FragColor=vec4(atmosphere(c,W),1.);
 }`)
 lantern.position.set(x,5.587,z)
 for(let i=0;i<8;i++){
  let a=PI*i/4
  const bar=(y,R)=>fx(R,a,y)
  pole(bar(4.67,1.054),bar(6.17,1.054),.079,.065,0x436e79,8)
  for(let u of [-1,1]){
   let pts=[bar(5.67,1.107),fx(1.1,a+u*.122,5.957),fx(1.117,a+u*.244,6.127),fx(1.115,a+u*.396,6.173)]
   curve(pts,.057,.053,0x517582,7,5)
  }
  orb(...bar(4.861,1.049).toArray(),.125,.106,.125,0xffe9ae)
 }
 for(let y of [4.689,4.848,6.217]){
  cyl(x,y,z,1.167,.137,0x539599,0,1.21,16)
  ring(x,y+.122,z,1.18,.048,0xffe1a6)
 }
 for(let j of [-1,1]){
  let X=x+j*1.602
  pole(v(x+j*.69,6.274,z),v(X,6.254,z),.041,.041,0xb9713d)
  orb(X,6.25,z,.083,.084,.082,gilt,null,5)
  for(let k=0;k<4;k++)for(let n=0;n<2;n++)box(X-j*(n*.207+.119),6.12-k*.213,z,.208,.218,.056,(n+k)%2?0xe97665:0xffefd3)
  poly([[-.196,0],[.193,0],[0,-.21]],j>0?0xe9786f:0xffecc1,z-.017,.043,0,X-j*.211,5.369)
 }
 // A fluted, turned-under shell instead of a stepped conical roof.
 trailCraft.cap(x,6.382,z,[[.62,-.11],[1.383,-.074],[1.503,-.012],[1.541,.056],[1.514,.152],[1.369,.209],[1.266,.399],[1.132,.667],[.948,.916],[.737,1.105],[.462,1.228],[.22,1.286],[.014,1.301]],12,.05,.081,0xd65248,0xffae79)
 spun(x,7.618,z,[[.265,0],[.266,.094],[.178,.147],[.133,.232],[.078,.317]],0xfadd98,16)
 // The local vane has a real tail and fins; the wind turns the entire fish.
 cyl(x,7.829,z,.052,.651,0x608a85,0,.036,10)
 const vane=trailMoving(()=>{
  orb(0,0,0,.539,.281,.107,0x63beb7)
  orb(-.111,-.067,0,.382,.196,.112,0xffe7ac)
  for(let i of [-1,1]){
   orb(.502,.132*i,0,.293,.136,.069,0x80d5c5,[0,0,.632*i])
   orb(-.318,.074,.093*i,.043,.044,.029,0x334d5b)
   orb(.119,.044,.096*i,.196,.09,.049,0xf4b966,[0,0,.339])
  }
  orb(.019,.222,0,.239,.122,.041,0xff9368,[0,0,.34])
 })
 vane.position.set(x,8.194,z)
 updates.push(t=>vane.rotation.y=.24+.41*sin(t*.611)+.129*sin(t*1.06))
 lamps.push([x,5.537,z,3.684])
 // Short lantern spill moves over the water at night.
 let lightCone=draw(new T.PlaneGeometry(9.5,1,8,8),`varying vec2 V;varying vec3 W;
 void main(){
 V=uv;vec3 p=position;p.x=uv.x*9.5+.6;p.y*=.413+uv.x*2.68;
 W=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
 }`,`varying vec2 V;varying vec3 W;
 void main(){
 float a=pow(1.-V.x,1.67)*(1.-smoothstep(.0,.5,abs(V.y-.5)));
 gl_FragColor=vec4(1.,.818,.424,(.064*dusk+.24*night)*a);
 }`,{},{transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 lightCone.position.set(x,5.549,z);lightCone.frustumCulled=false
 updates.push(t=>{lightCone.rotation.set(0,t*.924-PI/2,-.054,'YXZ')})
}
function lakeCutter(bx,bz){
 // Cambered canvas panels and a continuous pinched hull, gunwales and braces.
 const {ring,barrel,coil}=trailCraft
 let length=2.023
 function hullAt(t,k,side){
  const b=(1-t*t),h=.136+.367*(1-b)
  return v(bx+t*length*(.76+.24*k),h+.548*k-.164-.147*(1-k),bz+side*(.334+.425*k)*pow(max(0,b),.59))
 }
 for(let j of [-1,1]){
  for(let i=0;i<5;i++){
   let g=new T.PlaneGeometry(1,1,24,1),p=g.attributes.position
   for(let q=0;q<p.count;q++){
    let k=(i+.5+p.getY(q))/5,f=hullAt(2*p.getX(q),k,j)
    f.z+=.013*j
    p.setXYZ(q,f.x,f.y,f.z)
   }
   g.computeVertexNormals()
   geom(g,v(),unit,i===4?0x245c6e:i===3?0xffe3a9:i%2?0x945552:0xc67256)
  }
  let points=[]
  for(let i=0;i<=18;i++)points.push(hullAt(i/9-1,1,j))
  curve(points,.05,.049,0xf8c06d,18,7)
 }
 for(let i=-7;i<8;i++){
  let t=i/8,f=hullAt(t,.863,1)
  box(f.x,f.y-.094,bz,.236,.075,max(.144,(f.z-bz)*1.86),i%2?0xb96b3d:0xd18c47,[0,0,.231*t],6)
 }
 for(let i of [-1,0,1])box(bx+.924*i,.553+.061*abs(i),bz,.233,.054,1.166,0xdd9c4d,[0,0,i*.21],6)
 const mastX=bx-.187
 cyl(mastX,.486,bz,.051,3.81,trim,0,.037,12)
 pole(v(mastX-1.54,1.159,bz),v(mastX+1.81,1.067,bz),.045,.046,wood,9)
 for(let j of [-1,1]){
  curve([[mastX,4.182,bz],[mastX+j*.891,2.548,bz-.106],[bx+j*1.873,.799,bz]],.013,.013,0x875435,12,4)
  for(let i=0;i<4;i++){
   let g=new T.PlaneGeometry(1,1,9,4),p=g.attributes.position
   for(let k=0;k<p.count;k++){
    let u=.5+p.getX(k),q=(i+.5+p.getY(k))*.25
    let width=(j>0?1.669:1.439)*(1-q)*u
    p.setXYZ(k,mastX+j*(.07+width),1.149+q*(j>0?2.809:2.387)+.066*j*u*(1-q),bz+.23*sin(PI*u)*(1-q)+.087*sin(q*PI))
   }
   g.computeVertexNormals();geom(g,v(),unit,j<0?(i===1?0xffccc1:0xf17b56):(i===2?0xffcf88:0xffefbf))
  }
 }
 for(let d of [1.233,1.36,3.714,3.832])ring(mastX,d,bz,.06,.018,0xf4cd89)
 const pennant=banner(mastX,4.267,bz,.926,0xed6151)
 ring(bx-.728,.621,bz+.739,.213,.051,0xe8513c,true)
 for(let a of [0,PI/2,PI,PI*1.5])box(bx-.728+.213*sin(a),.621+.213*cos(a),bz+.739,.089,.122,.103,0xffeacf,[0,0,-a])
 coil(bx+.167,.469,bz+.12,.62)
 barrel(bx+1.216,.518,bz-.097,.613)
 return pennant
}
function fishingQuay(){
 const {oct,ring,barrel,crate,coil}=trailCraft
 // Timber entrance and four red-banded moorings.
 for(let j of [-1,1]){
  rail(v(j*1.58,.36,10.1),v(j*1.58,.36,.122),5,false,true)
  for(let z of [.121,6.119,10.11])lamp(1.58*j,1.929,z,.975)
  for(let i=0;i<6;i++){
   let z=10.1-i*1.996,x=1.58*j
   for(let l=0;l<3;l++)ring(x,1.076+l*.052,z,.121,.029,0xeec470)
   for(let l of [.637,.831])cyl(x,l,z,.113,.101,l===.637?0xf2e2be:0xe87558,0,.112,9)
  }
 }
 for(let i=0;i<38;i++){
  let z=12.1-i*.315
  box(0,.338,z,3.472+r(-.052,.056),.164,.305,col(0xc98c5e,r(.852,1.154)),null,6)
  for(let j of [-1,1]){
   cyl(1.447*j,.421,z,.033,.014,0x703923,0,.029,6)
   let x=r(.245,1.27)*j
   box(x,.422,z+r(-.132,.117),r(.144,.511),.005,.011,0x9d6b52,[0,.033*sin(i),0])
  }
 }
 // An L of sunbleached stones meeting the beacon platform.
 for(let i=0;i<11;i++)for(let k=0;k<4;k++){
  let x=1.334-.829*i,z=-.113-k*.829
  let c=pick([0xe2ddd1,0xf9edcc,0xddd5c6,0xc2b9a6,0xdecbb1])
  oct(x,.294,z,.817,.264,.813,c,0,0,.089)
  if(i===0||i===10||k===3||k===0)oct(x,-.138,z,.792,.598,.787,0x727374,0,3,.17)
 }
 for(let j of [-1,1])for(let z of [-2.763,.118,2.15,4.08]){
  let x=j*1.574
  cyl(x,-1.096,z,.143,1.965,0x925e46,0,.147,10)
  cyl(x,.784,z,.156,.127,0xf1c572,0,.156,10)
  for(let i=0;i<2;i++)ring(x,.628+.073*i,z,.157,.024,0xd39853)
 }
 // Round enamel rod rests. A few stations are free, rather than every peg
 // sprouting identical gear. Thin fishing lines really terminate on the water.
 for(let i=0;i<5;i++){
  let x=-2.2-i*.917,z=-2.482
  cyl(x,.421,z,.336,.086,0x31585c,0,.36,20)
  cyl(x,.501,z,.35,.043,i%2?0x279789:0x3cbab2,0,.33,20)
  ring(x,.537,z,.293,.012,0xabfff0)
  cyl(x,.544,z,.089,.114,0xd84a36,0,.118,12)
  if(i%2===0)continue
  // Cast toward open water, clear of the lantern foundation.
  let reach=i===1?1.62:2.095,X=x+reach,Z=z-(i===1?2.527:1.906)
  curve([[x,.617,z],[x+.173*reach,.912,z-.353],[x+.547*reach,1.486,z-1.163],[X,1.734,Z]],.041,.012,0x934a2d,14,6)
  for(let k=0;k<4;k++)ring(x+(.013+.035*k)*reach,.641+.061*k,z-.027-.069*k,.051,.016,0xffc36c)
  curve([[X,1.734,Z],[X+.083,1.15,Z-.274],[X+.154,.026,Z-.512]],.007,.005,0xe2e2c6,9,4)
  orb(X+.154,.086,Z-.512,.061,.091,.058,0xed3a32)
 }
 for(let j of [-1,1]){
  for(let i=0;i<9;i++){
   let x=r(2.81,11.84)*j,z=4.93-.055*x*x+r(-.381,1.281)
   let s=r(.266,.593),y=bank(x,z)
   geom(pebble,v(x,y+.018,z),v(s,.59*s,.861*s),pick([0xfdcc72,0xd69b65,0xefbd7b]),[.03,r(-.32,.31),.069])
   shade(x,z,.671*s,s,.73)
  }
 }
 // Piles of supplies and rope at the grass boundary; the reverse angle has
 // a complete arrival alcove instead of an empty strip behind the camera.
 for(let x of [4.42,5.643,6.798]){
  let z=6.496-.163*x,y=bank(x,z)
  crate(x,y,z,1.043)
  if(x!==4.42)crate(x-.277,y+.943,z-.014,.894,0xb27043)
  else coil(x,y+.973,z,.736)
  block(x,z,.796)
 }
 for(let [x,z,s] of [[3.415,6.092,.978],[4.48,7.049,.823],[-5.444,8.231,1.198]]){
  barrel(x,bank(x,z),z,s);block(x,z,.551*s)
 }
 coil(-2.504,.443,-.62,.91)
 coil(-5.434,.44,-1.065,.772)
 // A visitor left a labelled tackle case, float box and rod on the quay.
 {
  const X=-3.972,Z=-.642
  oct(X,.683,Z,1.447,.506,.784,0x4e958f,0,0,.24)
  oct(X,.914,Z,1.501,.097,.833,0xffcf8e,0,0,.215)
  oct(X,.99,Z,1.519,.121,.853,0x63c3ac,0,0,.226)
  for(let d of [-1,1]){
   box(X+.546*d,.768,Z+.406,.113,.343,.033,0x9e6f49)
   box(X+.546*d,.919,Z+.443,.134,.149,.049,0xf7da92)
   orb(X+d*.546,.901,Z+.471,.019,.02,.009,0x906c54)
  }
  oct(X,.698,Z+.397,.864,.256,.043,0xffefc5,0,0,.31)
  trailCraft.inscription(X,.691,Z+.428,.807,.237,'菩提大伯','#3a705f','#fff5da')
  curve([[X-.236,1.05,Z],[X-.208,1.227,Z],[X,1.267,Z],[X+.208,1.227,Z],[X+.236,1.05,Z]],.033,.034,0x865744,10,6)
  for(let i=0;i<=2;i++){
   let u=X-.393+i*.265
   pole(v(u,1.116,Z+.106),v(u+.068,1.116,Z+.365),.013,.008,0xb06d36,5)
   orb(u+.024,1.116,Z+.183,.054,.054,.099,i===1?0x68bdb5:0xea6958,[0,.266,0])
   orb(u+.037,1.116,Z+.245,.046,.046,.073,0xffefbd,[0,.266,0])
  }
  block(X,Z,.687)
 }
 for(let j of [-1,1]){
  tree(j*9.337,7.117,6.862,j<0)
  tree(j*13.492,4.31,5.65)
  for(let k=0;k<6;k++)tree(j*r(4.42,14.6),r(15.1,19.24),r(4,7.32))
  for(let k=0;k<6;k++){
   let x=j*r(5.018,14.15),z=r(11.273,15.12)
   bush(x,bank(x,z)+.303,z,r(.52,1.34))
  }
  rail(v(j*1.94,.25,13.84),v(j*8.02,.24,13.84),5,true)
 }
 // A low fish relief on the timber shore sign.
 const x=-4.816,z=9.761,y=bank(x,z)
 cyl(x,y-.073,z,.093,2.579,0x75422d,0,.088,8)
 oct(x,y+1.866,z,1.389,.747,.123,0xc8863c,-.086,6,.133)
 for(let side of [-1,1]){
  orb(x+.02,y+1.876,z+.112*side,.338,.178,.069,0xd37839)
  poly([[-.155,0],[.132,.166],[.132,-.166]],0xe7923d,z+.124*side,.044,0,x+.397,y+1.867)
  orb(x-.151,y+1.91,z+.182*side,.043,.043,.032,0x36335d)
 }
 oct(x,y+1.216,z,1.311,.445,.124,0x438e89,0,0,.422)
 trailCraft.inscription(x,y+1.216,z+.105,1.036,.441,'神秘湖','#fffad8','#37696a')
 for(let j of [-1,1])curve([[x+.474*j,y+1.702,z+.114],[x+.511*j,y+1.481,z+.132],[x+.469*j,y+1.379,z+.081]],.027,.026,0xf9cd80,7,5)
 block(x,z,.34)
}
function lakePlants(){
 const {leaf,spun}=trailCraft
 for(let i=0;i<23;i++){
  let x=pick([-1,1])*r(2.68,8.69),z=r(-.217,3.981)-abs(x)*.191
  if(bank(x,z)>-.114)continue
  let R=r(.183,.443),angle=r(.2,6.19)
  let g=new T.CircleGeometry(R,18,angle,tau-.551)
  geom(g,v(x,.026+r(.003,.012),z),unit,pick([0x68ac3e,0x7fbb58,0x4c9c5a]),[-PI/2,0,0])
  for(let k=0;k<3;k++){
   let a=angle+k*1.856+.539
   pole(v(x,.045,z),v(x+cos(a)*R*.767,.044,z-sin(a)*R*.767),.007,.004,0xbcd76e,4)
  }
  if(i%4===0){
   for(let j=0;j<8;j++){
    let a=j*PI/4
    orb(x+.073*cos(a),.154,z+.073*sin(a),.056,.137,.077,j%2?0xff81b3:0xffc7d8,[0,-a,-.856,'YXZ'])
   }
   orb(x,.148,z,.075,.058,.075,gold)
  }
 }
 for(let j of [-1,1])for(let i=0;i<33;i++){
  let x=j*r(3.34,10.047),z=3.812-.058*x*x+r(-.632,.493),h=r(.464,1.261)
  let y=bank(x,z)
  if(y>.21)continue
  let base=v(x,y-.059,z),top=v(x+r(-.14,.12),h,z+r(-.11,.111))
  pole(base,top,.018,.011,0x8a9e33,5)
  if(i%5===0)spun(top.x,h-.132,top.z,[[.015,0],[.051,.027],[.057,.219],[.021,.264]],0xa15a39,7)
  for(let dir of [-1,1])leaf(base,v(x+dir*.384,h*.787,z+.096),v(.31,.083,.902),v(dir*.05,.23,.13),.073,0x22724a,0xafd141)
 }
}
function lake(){
 fishingShore();lakeHeadlands();fishingQuay();lakePlants()
 beacon(-6.21,-5.09)
 const bx=5.373,bz=-6.217
 let pennant
 const cutter=trailMoving(()=>{pennant=lakeCutter(bx,bz)})
 cutter.geometry.translate(-bx,0,-bz)
 cutter.position.set(bx,0,bz)
 const top=pennant.position.clone().sub(cutter.position)
 updates.push(t=>{
  cutter.position.y=.021*sin(t*1.74)+.019*cos(t*2.29)
  cutter.rotation.set(.023*sin(t*1.09),.026*cos(t*.617),.016*cos(t*1.42))
  pennant.position.copy(top).applyQuaternion(cutter.quaternion).add(cutter.position)
  pennant.quaternion.copy(cutter.quaternion)
 })
 // A lower perspective ripple layer preserves readable mirror silhouettes.
 mirror=new T.WebGLRenderTarget(768,448,{depthBuffer:true})
 refKey=''
 pool=draw(new T.PlaneGeometry(103,103).rotateX(-PI/2),`
 varying vec4 proj;varying vec3 W;
 void main(){W=position;gl_Position=proj=projectionMatrix*viewMatrix*vec4(position,1.);}`,`
 varying vec4 proj;varying vec3 W;uniform sampler2D surface;
 float wake(vec2 p,float phase){
  float d=length(p),r=fract(d*2.46-time*.472+phase);
  return (1.-smoothstep(.016,.078,abs(r-.5)))*(1.-smoothstep(.1,.932,d));
 }
 float cloudFish(vec2 p,float k){
  p.y+=.032*sin(time*4.+p.x*6.+k);
  float body=length(p*vec2(3.87,11.82));
  float fin=max(abs(p.y)*11.,abs(p.x+.271)*11.)-max(0.,(-p.x-.2)*2.);
  return 1.-smoothstep(.781,1.21,min(body,fin+.236));
 }
 void main(){
  vec2 p=W.xz;
  vec2 uv=proj.xy/proj.w*vec2(.5,-.5)+.5;
  float f=noise(p*vec2(1.7,7.4)+time*.481);
  float w=noise(p*vec2(.83,3.)-vec2(.142,.465)*time);
  float ripple=(f+w)*.5-.5;
  float wave=sin(p.x*.87+p.y*3.9+time*.95+w*.6);
  ripple=.74*ripple+.053*wave;
  uv+=vec2((f-w)*.011,ripple*.046);
  vec3 ref=texture2D(surface,clamp(uv,.003,.997)).rgb;
  vec3 d=normalize(cameraPosition-W);
  float fres=pow(1.-abs(d.y),2.);
  float X=min(abs(p.x),13.4);
  float coast=p.y-4.96+.058*X*X+.43*sin(p.x*.77)+.241*cos(p.x*1.47);
  float deep=smoothstep(1.94,16.,-coast+f);
  float shore=1.-smoothstep(.244,2.672,-coast+w*.316);
  vec3 base=mix(vec3(.179,.735,.754),vec3(.169,.515,.765),deep);
  base=mix(base,vec3(.396,.853,.756),shore*.728);
  float swell=noise(p*vec2(.83,1.856)+w*.463+time*.091);
  base+=vec3(.027,.069,.062)*smoothstep(.36,.72,swell);
  // Thin, crossing sunlight ripples are brightest on the sandy waterline.
  float bend=.35*wave+.46*w;
  vec2 q0=p*vec2(3.5,4.9);
  float sunlace=abs(sin(q0.x+sin(q0.y+time*.78)+bend)+cos(q0.y*.881+bend+sin(q0.x*.79-time*.412)));
  float caustic=(1.-smoothstep(.074,.247,sunlace))*(1.-smoothstep(2.4,7.,-coast));
  base+=vec3(.111,.089,.054)*caustic*(1.-night);
  float mask=1.-smoothstep(.062,.46,max(abs(p.y+1.366)-1.524,abs(p.x+2.789)-4.526));
  base*=1.-mask*.28;
  float pier=smoothstep(.18,.51,abs(p.x)-1.342);
  base*=mix(.69,1.,max(pier,smoothstep(2.43,4.,-p.y)));
  vec3 c=mix(light(base),ref,.206+.362*fres);
  float foam=(1.-smoothstep(.01,.08,abs(coast+.321+.112*sin(time*1.81+p.x*.96)+.116*w)))*.61;
  vec2 post=vec2(abs(p.x)-1.572,mod(p.y+1.-.107,2.)-1.);
  float trace=wake(post,0.)*step(-.468,p.y)*step(p.y,4.038)+wake(vec2(abs(p.x)-1.576,p.y+2.763),.367);
  vec2 boat=p-vec2(5.373,-6.217);float bd=length(boat*vec2(.49,1.356));
  trace+=smoothstep(.696,.964,bd)*(1.-smoothstep(.912,1.821,bd))*(.5+.5*sin(16.*bd-time*2.01+f));
  // Break the ellipse where the bow is dark and at rest.
  trace*=.44+.47*smoothstep(.24,.79,f);
  c*=1.-.113*(1.-smoothstep(.58,1.03,bd));
  float fleck=smoothstep(.744,.868,f*.443+w*.557);
  float banks=smoothstep(.95,1.,cos(17.*coast+w*4.12-time*1.137))*shore;
  float shimmer=smoothstep(.695,.761,swell)*smoothstep(.481,.64,f);
  c+=vec3(.79,.959,1.)*(fleck*.336+shimmer*.193+foam+banks*.173+trace*.328)*(1.-.661*night);
  // A small shoal crossing under the dock, tied to the water coordinate system.
  for(int i=0;i<3;i++){
   float k=float(i),a=time*(.25+k*.02)+2.59*k;
   vec2 q=p-vec2(3.76+sin(a)*1.627,-1.11+.31*k+cos(a*1.246)*1.138);
   vec2 tangent=normalize(vec2(cos(a)*1.627,-1.418*sin(a*1.246)));
   q=vec2(dot(tangent,q),dot(vec2(-tangent.y,tangent.x),q));
   c=mix(c,light(vec3(.967,.656,.363)),.479*cloudFish(q,k));
  }
  float ao=1.-smoothstep(2.26,2.73,length(p-vec2(-6.21,-5.09)));
  c*=1.-ao*.247;
  gl_FragColor=vec4(mix(c,haze(),smoothstep(19.,70.,distance(cameraPosition,W))*.518),1.);
 }`,{surface:{value:mirror.texture}})
 way(5,0,1.32,13.31)
 action('湖边往事',bx,1.78,bz,'read',memory,1.76)
}
function reflection(){
 if(!pool)return
 let key=[...camera.position.toArray(),camera.rotation.x,camera.rotation.y,camera.aspect,camera.fov,night.value,dusk.value].map(n=>n.toFixed(3)).join(',')
 if(key===refKey)return
 refKey=key
 pool.visible=terrain.visible=false
 refCam.copy(camera);refCam.position.y*=-1;refCam.rotation.set(-camera.rotation.x,camera.rotation.y,0,'YXZ')
 renderer.setRenderTarget(mirror);renderer.render(scene,refCam);renderer.setRenderTarget(null)
 pool.visible=terrain.visible=true
}
