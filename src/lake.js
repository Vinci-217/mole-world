// A working fishing shore: the beacon stands on the old quay; a shorter foot
// bridge now joins its sheltered side to the landing. All modelling is local.
let terrain,refCam=new T.PerspectiveCamera(),refKey=''
function lakeReference(){
 // Look across, not down the length of the timber entry bridge. h is relative
 // to the ground at the tripod; moving the bank must not move the horizon.
 const x=-19.15,z=16.2
 return [x,z,10.084-bank(x,z),-.722,-.319,-32.34]
}
// One shore profile for the dry mesh, collision, wet fringe and planted edge.
// The western bank pulls back behind the pier; the east points into the lake.
function shoreLine(x){
 const east=min(13.4,max(x,0))
 return 4.62-.061*east*east+.31*sin(.87*x)-.147*cos(1.35*x)
   +6.03*sm((-x-5)/7)-2.66*sm((-x-14)/8)-3.43*sm((x+5.1)/2.7)*sm((-x+.42)/2)-2.69*sm((x+1.13)/4.82)*sm((10.61-x)/4.32)
}
const coastGL=`
 float shoreLine(float x){
  float east=clamp(x,0.,13.4);
  return 4.62-.061*east*east+.31*sin(.87*x)-.147*cos(1.35*x)
    +6.03*smoothstep(5.,12.,-x)-2.66*smoothstep(14.,22.,-x)-3.43*smoothstep(-5.1,-2.4,x)*(1.-smoothstep(-1.58,.42,x))-2.69*smoothstep(-1.13,3.69,x)*(1.-smoothstep(6.29,10.61,x));
 }
`
function bank(x,z){
 let t=z-shoreLine(x),r=hypot(x*.89,z+3.14)
 let h=.347+.129*sin(x*.41+z*.135)+.061*cos(z*.771)+.178*sm((abs(x)-3.21)/4.3)
 // Level aprons below both walkable bridges and under the freight.
 h=lerp(h,.333,sm((4.8-abs(x+1.6))/.8)*sm((7.71-z)/1.43))
 h=lerp(h,min(h,.284),sm((2.1-abs(x))/.484)*sm((12.93-z)/.91))
 h=lerp(h,.341,sm((1.54-abs(x+5.41))/.48)*sm((7.43-z)/1.2))
 let shell=lerp(-.739,h,sm((t+1.813)*.387))
 let hill=2.146+1.662*sin(x*.28)+1.17*cos(z*.281)+.83*cos(x*.62+z*.18)
 return lerp(shell,hill,sm((r-36)/8.76)*sm((z+14.8)/9.7))
}
function lakeGarden(x,z){
 if(abs(x)<1.95||z-shoreLine(x)<5.58||bank(x,z)<.14)return 0
 if(z<7.65&&x<.1&&x>-6.67||x<0&&hypot(x+4.82,z-9.76)<1.03)return 0
 if(hypot(x-5.73,z-5.73)<2.14)return 0
 return 1.1+.82*sin(.795*x+1.4*z)+.29*cos(x*3.61-z)
}
function fishingShore(){
 let g=new T.PlaneGeometry(94,94,204,204).rotateX(-PI/2),p=g.attributes.position
 for(let i=0;i<p.count;i++)p.setY(i,bank(p.getX(i),p.getZ(i)))
 g.computeVertexNormals()
 terrain=draw(g,`varying vec3 W,N;void main(){W=position;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 ${coastGL}
 varying vec3 W,N;
 void main(){
  vec2 p=W.xz;
  float n=noise(p*.81)*.6+noise(p*1.71)*.28+noise(p*5.31)*.12;
  float d=p.y-shoreLine(p.x);
  vec3 sand=mix(vec3(.836,.642,.442),vec3(.997,.88,.641),smoothstep(.21,.72,n));
  vec3 field=mix(vec3(.283,.613,.298),vec3(.692,.84,.323),smoothstep(.07,.954,n));
  // Two pale sand shelves below the soft rolled edge of the meadow.
  float cut=5.82+.51*sin(p.x*.851)+.37*cos(p.x*.31+p.y*.514);
  float apron=(1.-smoothstep(2.41,3.04,abs(p.x+3.54)))*(1.-smoothstep(5.,8.4,p.y));
  float lip=mix(d-cut,p.y-6.78,apron)+.224*n;
  sand*=1.-.091*smoothstep(-.311,-.041,lip);
  field*=.84+.16*smoothstep(-.1,.322,lip);
  sand=mix(sand,vec3(.992,.862,.648),.77);
  field=mix(field,mix(vec3(.47,.735,.296),vec3(.72,.878,.373),smoothstep(.31,.54,n)),.82);
  vec3 col=mix(sand,field,smoothstep(-.035,.091,lip));
  col*=1.-.19*(1.-smoothstep(.02,.12,abs(lip)));
  col*=mix(vec3(.721,.777,.72),vec3(1.),smoothstep(.02,.26,W.y));
  col*=.926+.037*noise(p*24.)+.034*noise(p*71.)+.041*max(0.,dot(N,vec3(.819,.68,.5)));
  col=mix(col,vec3(.418,.641,.563),.81*smoothstep(26.,46.,length(p)));
  gl_FragColor=vec4(garden(col,W,shade(p)*(.5+.5*sunOcclusion(W))),1.);
 }`)
}
function lakeHeadlands(){
 // Three staggered rows above a shallow, misty waterline. Outlying ridges
 // are cool and close in value; they must not read as a second, solid wall.
 for(let band=0;band<3;band++){
  const N=426,A=[],C=[],indices=[],steps=5
  const pigment=[0x55967c,0x559da2,0x729ccd][band]
  for(let i=0;i<=N;i++){
   const a=(i/N-.5)*PI*1.48,ra=34.7+band*10.65+3.13*sin(a*5.82+band*2.47)
   const breaks=.073*sin(a*49.45)+.049*sin(a*77.67+band)+.037*cos(a*135.65)
   let h=1.44+1.86*band+1.04*sin(a*11.1+1.09*band)+.87*sin(a*6.5-band*3.2)+.332*sin(a*26.9)+breaks
   if(band===2)h+=2.425*pow(max(0,sin(a*7.2)),4)+.817*cos(a*23.9)
   if(band===0)h*=.356+.602*sm((abs(a)-.167)*1.4)
   // Give the narrow opening above the beacon enough blue air to breathe.
   h=max(.19,h*(.515+.485*sm(abs(a-.676)/.62)))
   for(let k=0;k<=steps;k++){
    const t=k/steps,rr=ra+5.43*t+.4*sin(31.*a)*t,u=sin(a)*rr,z=-cos(a)*rr
    const y=lerp(-.431,h,sm(t*.958))
    A.push(u,y,z)
    const sun=.51+.246*sin(a*11+band*4+t*1.4)+.109*sin(a*21+4*t)+.067*cos(23*a+t*2.)
    const upper=band===2?0xc4dfee:band===1?0x9ecdc4:0xa7ca85
    C.push(...mix(pigment,upper,.095+.691*t*sun))
    if(k&&i){const q=i*(steps+1)+k;indices.push(q-steps-2,q-steps-1,q,q-steps-2,q,q-1)}
   }
  }
  let g=new T.BufferGeometry();attr(g,'position',A,3);attr(g,'tint',C,3);g.setIndex(indices)
  draw(g,`attribute vec3 tint;varying vec3 D,W;
  void main(){D=tint;W=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,`
  varying vec3 D,W;void main(){
    float lakeFog=1.-smoothstep(.05,2.57,W.y);
    float brush=noise(W.xz*.536+W.y*.41)-.5;
    float air=smoothstep(32.,67.,length(W.xz));
    vec3 cloud=light(mix(vec3(.66,.856,.925),vec3(.948,.985,.987),.43*lakeFog+.33*air));
    vec3 c=light(D)*(.985+.058*brush);
    float mist=.124+.379*air+lakeFog*(.457+.11*brush);
    c=mix(c,mix(cloud,haze(),.22),min(mist,.875));
    float rim=smoothstep(.881,.995,dot(normalize(W.xz),normalize(sun.xz)));
    c=mix(c,horizonInk,(.42*dawn+.31*dusk)*(.34+.66*rim)*(.21+.56*lakeFog+.23*air));
    gl_FragColor=vec4(c,1.);
  }`)
 }
 // Small bluffs rise out of the water in three continuous contours. The wet
 // clay at the bottom stays dark and the grass follows a wind-ruffled rim.
 const crown=new T.SphereGeometry(1,10,7)
 for(const [x,z,w,h] of [[-25.3,-15.9,8.41,1.23],[-16.2,-21.6,5.4,.74],[20.16,-19.1,8.43,1.35],[10.43,-27,4.15,.62],[-3.28,-33.4,3.13,.43]]){
  const band=(y,H,lo,hi,clrA,clrB)=>{
   const g=new T.CylinderGeometry(1,1,1,48,4,true),p=g.attributes.position
   for(let idx=0;idx<p.count;idx++){
    const u=p.getY(idx)+.5,a=idx%49*tau/48
    const coast=1+.174*sin(a*3.0+x)+.091*cos(7*a+z)+.049*cos(11*a+z)
    const radius=lerp(lo,hi,u)+.038*sin(u*PI)
    const height=H*u+h*.095*sin(a*3.0+z)*min(1.,(y+H*u+.04)*1.33)
    p.setXYZ(idx,w*radius*coast*sin(a),height,w*.486*radius*coast*cos(a))
   }
   g.computeVertexNormals()
   geom(g,v(x,y,z),unit,(p,n,i)=>col(mix(clrA,clrB,1.-floor(i/49)*.25),.967+.062*sin(.77*p.x+.52*p.z+z)))
  }
  band(-.237,.323,1.076,1.016,0x42757c,0x7c9a84)
  band(.079,.173,1.025,.941,0xa1af85,0xe3cd94)
  band(.22,h*.72,.966,.001,0x6ea255,0xb5d471)
  // Irregular fan groups sit in clumps, flattened on the windward side.
  for(let k=0;k<14;k++){
   const a=2.39996*k+x,R=.68*sqrt(k/14),X=x+w*R*sin(a),Z=z+w*R*.452*cos(a)
   const Y=.194+h*.66*(1.-R),H=h*(.69+.31*cos(a+z)+.45*sin(a*2.7)**2)
   const tall=k%4===1
   if(tall)pole(v(X,Y-.173,Z),v(X+.114,Y+H*1.126,Z),.076,.031,0x705942,6)
   for(let n=0;n<3;n++){
    const theta=a+n*2.094,d=n?.415:0,T=n?.63:1
    const px=X+H*d*sin(theta),pz=Z+H*d*cos(theta),py=Y+H*((tall?1.14:.254)+(n?0:.286))
    const low=k%2?0x39766d:0x488761,high=k%3?0xa2c856:0x84bd89
    geom(crown,v(px,py,pz),v(H*.831*T,H*(tall?.692:.486)*T,H*.613*T),
     (p,n)=>col(mix(low,high,sm(.39+.713*n.y+.24*n.x)),1+.054*sin(p.x*4+p.y*3)))
    for(let m=0;m<5;m++){
     const beta=a+m*2.39996
     const tint=mix(low,high,.5+.407*sin(beta))
     sprays.push([px+H*T*.659*cos(beta),py+H*T*.528*sin(beta),pz+H*T*.415,.266*H*T+.094,...tint,5,beta])
    }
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
 // The keeper's tide dial: two needles under a brass rim. From a distance
 // the blue enamel echoes the door, not a stack of coloured trim bands.
 const dialY=3.146,dialZ=z+1.085
 orb(x,dialY,dialZ-.02,.286,.286,.06,0x36666a)
 ring(x,dialY,dialZ+.017,.283,.039,0xc89655,true,5,32)
 for(let i=0;i<12;i++){
  const a=tau*i/12
  box(x+.213*sin(a),dialY+.213*cos(a),dialZ+.021,.013,i%3?.033:.064,.026,0xffefb7,[0,0,-a])
 }
 for(const a of [-.29,1.96])pole(v(x,dialY,dialZ+.042),v(x+.177*sin(a),dialY+.177*cos(a),dialZ+.042),.02,.009,0xffffff,6)
 orb(x,dialY,dialZ+.058,.048,.048,.026,0xf3af51,null,5)
 // A pair of arched vents, a reveal and two louvres on each sea-facing side.
 for(const j of [-1,1]){
  const X=x+j*1.105
  for(let k of [-1,1]){
   box(X,2.45,z+.178*k,.114,.804,.083,0xcfbd9c)
   box(X+j*.011,2.45,z+.123*k,.083,.696,.077,0x48615e)
  }
  box(X,2.443,z,.113,.755,.31,0x376473)
  for(let k=0;k<4;k++)box(X+j*.082,2.179+.155*k,z,.049,.076,.318,0x6c9995,[0,0,-.39*j])
  box(X,2.08,z,.263,.132,.549,0xe9d6a8)
  box(X,2.863,z,.179,.114,.461,0xf9e8be)
 }
 // The octagonal gallery has deep shadows under its carved knee-braces,
 // curved undersides and a shallow lip to throw rain clear of the lantern.
 for(let i=0;i<8;i++){
  const a=PI*i/4,s=sin(a),c=cos(a)
  const point=(R,h,d=0)=>v(x+R*s+d*c,h,z+R*c-d*s)
  const timber=(R,h,w,t,d,paint)=>box(...point(R,h).toArray(),w,t,d,paint,[0,a,0],6)
  timber(1.262,4.051,1.102,.563,.295,0xa83f30)
  timber(1.414,4.188,1.165,.133,.173,0xd7593b)
  for(let k of [-1,1]){
   const side=.37*k
   curve([point(.872,3.456,side),point(1.01,3.617,side),point(1.232,3.816,side),point(1.387,3.991,side)],.084,.096,0x8d3f31,8,6)
   orb(...point(1.436,4.029,side).toArray(),.044,.045,.047,0xffc676,null,5)
  }
 }
 for(const [h,R,t,c] of [[4.226,1.605,.116,0x963727],[4.329,1.653,.117,0xd86141],[4.446,1.587,.065,0xf3b667],[4.499,1.478,.088,0x78594d],[4.576,1.342,.119,0xf1dfbc]])
  cyl(x,h,z,R,t,c,0,R,8)
 // Open metal frame and a real lens. The glass is a separate transparent
 // surface; through it one can see the horizon between the far uprights.
 const bronze=0x79604b,cream=0xffe5ba,frame=0x4f675e
 for(let i=0;i<8;i++){
  const a=PI*i/4,bar=(y,R)=>fx(R,a,y)
  pole(bar(4.663,1.076),bar(6.228,1.076),.061,.055,frame,8)
  for(let u of [-1,1]){
   const pts=[bar(5.754,1.076),fx(1.077,a+u*.073,5.977),fx(1.077,a+u*.22,6.122),fx(1.076,a+u*.403,6.182)]
   curve(pts,.054,.051,bronze,7,6)
  }
  pole(bar(4.721,1.076),bar(4.94,1.076),.106,.069,cream,8)
  pole(bar(4.916,1.076),bar(4.939,1.076),.091,.09,bronze,8)
 }
 for(const [h,R,t,c] of [[4.688,1.194,.104,0xbd9568],[4.775,1.134,.083,cream],[6.15,1.212,.091,bronze],[6.245,1.35,.077,0xf9cb83]])
  cyl(x,h,z,R,t,c,0,R,16)
 spun(x,4.826,z,[[.475,0],[.473,.042],[.26,.115],[.21,.22],[.375,.244],[.387,.286]],bronze,24,5)
 spun(x,5.874,z,[[.366,0],[.36,.04],[.193,.131],[.156,.342]],bronze,24,5)
 for(const y of [5.111,5.886])ring(x,y,z,.343,.03,0xc99045,false,5,32)
 const lens=draw(new T.SphereGeometry(1,26,19),`
 varying vec3 W,D;void main(){D=position;W=(modelMatrix*vec4(D,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec3 W,D;void main(){
  float beam=pow(.5+.5*cos(atan(D.x,D.z)-time*.924),9.);
  float ridges=.86+.14*sin(37.*D.y);
  float fire=1.-smoothstep(.19,.73,abs(D.y));
  vec3 amber=mix(vec3(.704,.412,.163),vec3(1.,.879,.546),.59*fire+.36*beam);
  amber=mix(amber*ridges,vec3(1.,.983,.797),(.31+.24*night+.24*beam)*fire);
  vec3 cold=light(mix(vec3(.289,.514,.547),vec3(.879,.978,.892),.311+.391*beam+.114*ridges));
  vec3 glow=mix(cold,amber+vec3(.09,.053,.024)*night,smoothstep(.0,.599,lampPhase));
  gl_FragColor=vec4(atmosphere(glow,W),1.);
 }`)
 lens.position.set(x,5.505,z);lens.scale.set(.394,.497,.394)
 const panes=draw(new T.CylinderGeometry(1.073,1.073,1.319,8,1,true),`
 varying vec3 W,N; varying vec2 U; void main(){
 W=(modelMatrix*vec4(position,1.)).xyz;N=normal;U=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec3 W,N; varying vec2 U; void main(){
  vec3 eye=normalize(cameraPosition-W);
  float grazing=pow(1.-max(0.,dot(N,eye)),1.9);
  float panel=fract(U.x*8.);
  float fleck=abs(panel-.24-.33*U.y-.14*eye.x);
  float streak=1.-smoothstep(.048,.092,fleck);
  streak+=.69*(1.-smoothstep(.009,.032,abs(fleck-.132)));
  float edge=1.-smoothstep(.03,.19,min(panel,1.-panel));
  vec3 sky=mix(vec3(.349,.748,.815),vec3(.808,.938,1.),streak);
  float opacity=(.123+.391*grazing+.21*edge+.33*streak)*(1.-.56*night);
  gl_FragColor=vec4(atmosphere(light(sky),W),opacity);
 }`,{},{side:T.FrontSide,transparent:true,depthWrite:false})
 panes.position.set(x,5.506,z)
 // Slender signal streamers, secured at the top only. Keep the motion tied to
 // a shared wind phase rather than rotating an ornament on the roof.
 for(const j of [-1,1]){
  const X=x+j*1.543
  pole(v(x+j*.658,6.047,z),v(X+j*.094,6.047,z),.034,.034,bronze)
  orb(X+j*.091,6.049,z,.065,.068,.063,gilt,null,5)
  const cloth=draw(new T.PlaneGeometry(.377,1.002,6,12),`
   varying vec2 U;varying vec3 W;void main(){
    U=uv;vec3 p=position;float d=1.-uv.y;
    float phase=2.38*time-d*6.41+.298*modelMatrix[3].x;
    p.z+=.118*d*sin(phase)+.083*sin(6.28*uv.x+.075)*(.4+.6*d);
    p.x+=d*(.109+.09*sin(phase-.37));p.y+=.036*d*cos(phase*1.7+uv.x);
    W=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
   }`,`varying vec2 U;varying vec3 W;void main(){
   float u=abs(U.x-.5);
   if(U.y<.166-.31*u)discard;
   vec3 paint=(abs(U.y-.54)<.128||u>.437||U.y>.944)?vec3(.99,.924,.782):vec3(.897,.235,.139);
   gl_FragColor=vec4(atmosphere(light(paint*(.924+.076*sin(U.x*6.28))),W),1.);
   }`)
  cloth.position.set(X-.103*j,5.538,z)
 }
 // Directional seams meet under a small brass vent. The roof is built from
 // individually curved courses with turned-under clay edges, not a solid ball.
 spun(x,6.26,z,[[.26,0],[1.487,.014],[1.571,.044],[1.577,.13],[1.422,.164],[.22,1.362],[0,1.374]],0x8b3d31,32)
 const radii=[1.591,1.321,1.091,.865,.649,.394,.112],levels=[.0,.189,.411,.661,.919,1.152,1.343]
 for(let k=0;k<6;k++){
  const count=[22,20,18,14,12,8][k]
  for(let i=0;i<count;i++){
   const a=(i+.37*(k%2))*tau/count
   const tile=new T.PlaneGeometry(1,1,5,4),p=tile.attributes.position
   for(let m=0;m<p.count;m++){
    const s=p.getX(m),b=.5+p.getY(m),t=sm((b-.095)*1.16)
    const u=a+tau*s*.995/count,roll=cos(s*PI)
    const R=lerp(radii[k],radii[k+1]-.056,t)+.039*roll+.014*sin(PI*b)
    const Y=6.344+lerp(levels[k],levels[k+1]+.021,t)+.029*roll+.047*sm(b*4)-.032*(1.-t)
    p.setXYZ(m,R*sin(u),Y,R*cos(u))
   }
   tile.computeVertexNormals()
   const hue=mix(0xb33729,0xe55d39,.276+.255*sin(i*1.347+k)+k*.043)
   geom(tile,v(x,0,z),unit,(p,n)=>col(hue,.924+.107*n.y+.029*sin(7.4*p.y)))
  }
 }
 spun(x,7.656,z,[[.253,0],[.268,.076],[.227,.128],[.114,.171],[.094,.263],[0,.289]],0xecac58,20,5)
 lamps.push([x,5.537,z,3.684])
 // Volumetric silhouette of the lens beam. The axis and cadence are also
 // used by the glitter on the water. Keep a short core even at blue hour.
 const lightCone=draw(new T.CylinderGeometry(1,1,1,24,19,true),`
 varying vec3 W,N;varying float U;
 void main(){
  U=uv.y;
  vec3 p=vec3(.337+U*16.12,position.x*(.233+U*1.714),position.z*(.245+U*2.21));
  vec3 n=vec3(-.136,position.x,position.z);
  N=mat3(modelMatrix)*n;
  W=(modelMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
 }`,`
 varying vec3 W,N;varying float U;
 void main(){
  float face=abs(dot(normalize(N),normalize(cameraPosition-W)));
  float shaft=(.132+.868*pow(1.-U,1.784))*smoothstep(.0,.68,face);
  float fog=.85+.15*noise(W.xz*.626+time*.147);
  float a=smoothstep(.03,.219,U)*(1.-smoothstep(.842,1.,U));
  gl_FragColor=vec4(1.,.859,.455,lampPhase*(.109+.184*night)*a*shaft*fog);
 }`,{},{side:T.BackSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 lightCone.position.set(x,5.515,z);lightCone.frustumCulled=false
 lightCone.name='lantern-sweep'
 updates.push(t=>{
  lightCone.rotation.set(0,t*.924-PI/2,-.292,'YXZ')
  lightCone.visible=shared.lampPhase.value>.018
 })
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
   geom(g,v(),unit,i===4?0x245c6e:i===3?0xffe3a9:i%2?0x945552:0xc67256,null,6)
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
 // Cross-grain seams follow the actual curved canvas on both sides; the
 // waist is fuller than the head. Edges, boom lashings and sheets read up
 // close without drawing a screen-space outline on the distant sails.
 const mastX=bx-.187
 cyl(mastX,.456,bz,.067,3.83,trim,6,.036,12)
 pole(v(mastX-1.54,1.132,bz),v(mastX+1.81,1.071,bz),.051,.046,wood,9,6)
 orb(mastX,4.318,bz,.066,.077,.066,0xe1a03d,null,5)
 for(let j of [-1,1]){
  const palette=j<0?[0xd7663b,0xffd9b2,0xdc6040,0xda593f]:[0xffe9b6,0xffeac2,0xf1bf70,0xffefc9]
  function sail(u,q){
   const b=(1.-q),width=(j>0?1.669:1.439)*b*u
   return v(mastX+j*(.079+width+.092*sin(q*PI)*u),
            1.148+q*(j>0?2.862:2.414)+.033*j*u*b-.074*sin(PI*u)*b,
            bz+.327*sin(PI*u)*b+.094*sin(q*PI)+.024*sin(u*11.+q*5.)*b)
  }
  const fastening=v(bx+j*1.871,.799,bz)
  curve([[mastX,4.177,bz],[mastX+j*.891,2.56,bz-.138],fastening],.014,.011,0x875435,16,5)
  const line=(fn,thick,color)=>curve(Array.from({length:13},(_,n)=>fn(n/12)),thick,thick*.823,color,15,5)
  for(let i=0;i<4;i++){
   let g=new T.PlaneGeometry(1,1,15,6),p=g.attributes.position
   for(let k=0;k<p.count;k++){
    const pos=sail(.5+p.getX(k),min(.998,(i+.5+p.getY(k))*.25))
    p.setXYZ(k,pos.x,pos.y,pos.z)
   }
   g.computeVertexNormals()
   geom(g,v(),unit,(p,n)=>col(palette[i],.879+.114*abs(n.z)+.036*sin(16*p.x+.81*p.y)))
   line(u=>sail(u,i*.25),i?.009:.014,i?col(palette[i],.81):0xc3884b)
  }
  line(q=>sail(.983,q),.016,j<0?0xeb9c68:0xd9a563)
  line(q=>sail(.013,q),.012,0xd5a663)
  for(let k=0;k<6;k++){
   const point=sail(.012,k/6)
   pole(v(mastX,point.y,bz),point,.018,.019,0xffd99d,6)
  }
  const clew=sail(.912,.043)
  ring(clew.x,clew.y,clew.z+.011,.036,.012,0xad6d39,true,5,11)
  const end=fastening.clone()
  end.z+=.117
  curve([clew,clew.clone().lerp(end,.51).add(v(.036,-.111,.041)),end],.011,.014,0xdeaa5f,7,5)
  for(let q of [.039,.091,.147]){
   const u=(1.-q)*.919
   const patch=sail(u,q)
   orb(patch.x,patch.y,patch.z+.011,.013,.014,.008,0xffdb91)
  }
 }
 for(let d of [.687,.742,.79,1.165,1.225,1.294,3.742,3.822,4.115])ring(mastX,d,bz,.065,.015,0xf4cd89)
 // Plank plugs, toe rail and an oar tied against the port bulwark.
 for(let j of [-1,1]){
  const edge=[]
  for(let k=0;k<=20;k++){
   const p=hullAt(k/10-1,.831,j)
   p.z+=.026*j;edge.push(p)
   if(k%2===1)orb(p.x,p.y+.03,p.z+.019*j,.023,.023,.012,0xf1bc69)
  }
  curve(edge,.021,.021,0x81462e,20,5)
 }
 pole(v(bx-.26,.732,bz-.48),v(bx+1.618,.609,bz-.456),.031,.038,0xa9683d,8,6)
 orb(bx+1.528,.595,bz-.452,.323,.037,.121,0xd9a35b,[0,.018,-.09],6)
 const pennant=banner(mastX,4.267,bz,.926,0xed6151)
 ring(bx-.728,.621,bz+.739,.213,.051,0xe8513c,true)
 for(let a of [0,PI/2,PI,PI*1.5])box(bx-.728+.213*sin(a),.621+.213*cos(a),bz+.739,.089,.122,.103,0xffeacf,[0,0,-a])
 coil(bx+.167,.469,bz+.12,.62)
 barrel(bx+1.216,.518,bz-.097,.613)
 return pennant
}
function fishingQuay(){
 const {oct,ring,barrel,crate,coil}=trailCraft
 // A restrained pair of lamps at the landward end. Nothing tall sits across
 // the character, little boat or tower when looking along the first bridge.
 for(let j of [-1,1]){
  for(let i=0;i<6;i++){
   let z=10.1-i*1.996,x=1.58*j
   cyl(x,-.4,z,.129,1.667,0x834a35,6,.111,10)
   for(let l=0;l<3;l++)ring(x,1.028+l*.052,z,.122,.027,0xe2ac68)
   cyl(x,1.206,z,.128,.111,0xb25a3d,6,.135,10)
   cyl(x,1.317,z,.132,.037,0xe7b579,0,.121,10)
   if(i<5)curve([[x,1.02,z],[x,.769,z-.998],[x,1.02,z-1.996]],.036,.034,0xdca465,9,6)
   if(i===1){
    cyl(x,1.28,z,.077,.337,0x584135)

   }
  }
 }
 trailCraft.watchLights([-1,1].map(j=>[1.58*j,1.662,8.104,.84]))
 for(let i=0;i<38;i++){
  let z=12.1-i*.315
  box(0,.338,z,3.472+r(-.052,.056),.164,.305,col(0xc98c5e,r(.852,1.154)),null,6)
  for(let j of [-1,1]){
   cyl(1.447*j,.421,z,.033,.014,0x703923,0,.029,6)
   let x=r(.245,1.27)*j
   box(x,.422,z+r(-.132,.117),r(.144,.511),.005,.011,0x9d6b52,[0,.033*sin(i),0])
  }
 }
 // A basalt foundation is set back under the light limestone coping. Only
 // the perimeter stones extend below water; the stagger is in the joints.
 const slabs=[0xd3d1c9,0xe9e2cc,0xd4d3c6,0xc3c3bc,0xeae4d8,0xbfc3c4]
 function slab(x,z,w,d,edge){
  const tint=pick(slabs)
  box(x,.287,z,w-.023,.272,d-.019,col(tint,.923),null,1)
  if(edge){
   box(x,-.102,z,w-.038,.527,d-.052,pick([0x717d80,0x777d89,0x5d7881]))
   box(x,.122,z,w-.04,.06,d-.047,0x8a9198)
  }
  if(r()<.36){
   const X=x+r(-.26,.16),Z=z+r(-.22,.24)
   for(let j=0;j<3;j++)box(X+.064*j,.424,Z-.019*j,.049,.003,.017,col(tint,.862),[0,.29+.19*j,0])
  }
 }
 box(-5.525,.221,-1.4,14.5,.239,3.316,0x777375)
 for(let k=0;k<4;k++){
  let edge=-12.801,z=-.137-k*.842
  for(let i=0;i<15;i++){
   const next=i===14?1.754:-12.801+.97033*(i+1)+.056*sin(4*i+k)+.072*(k%2)
   slab((edge+next)*.5,z,next-edge,.842,!k||k===3||i===0||i===14)
   edge=next
  }
 }
 // A short perpendicular cut-through: clear at the top and flush at both ends.
 for(let i=0;i<7;i++)for(let j of [-1,1])
  slab(-5.41+.511*j,.725+.88*i,1.021,.88,true)
 for(let j of [-1,1]){
  const x=-5.41+j*.986
  for(let k=1;k<4;k++){
   const z=.296+1.757*k
   cyl(x,-.461,z,.095,1.554,0x665746,6,.087,9)
   for(let n=0;n<3;n++)ring(x,.903+.044*n,z,.095,.023,0xeac582)
   cyl(x,1.084,z,.097,.049,0xcebe9f,0,.101,9)
   if(k!==1)curve([[x,.936,z],[x,.746,z-.88],[x,.936,z-1.757]],.024,.024,0xd7b67f,9,5)
  }
 }
 // Round ceramic rod rests, line guides and floats. Several remain empty.
 for(const [x,z,reach,dir] of [
   [-11.99,-2.46,0,-1],[-10.82,-2.46,-.444,-1],[-9.62,-2.46,0,-1],
   [-11.99,-.36,-.687,1],[-10.82,-.36,0,1],[-9.62,-.36,0,1],[-8.41,-.36,.577,1],[-7.20,-.36,0,1],
   [-3.331,-2.46,1.03,-1],[-2.31,-2.46,0,-1]
 ]){
  shade(x,z,.527,.496,.58)
  cyl(x,.418,z,.365,.063,0x2b6571,0,.372,20)
  cyl(x,.481,z,.373,.052,0x34b9af,0,.342,24)
  ring(x,.532,z,.31,.015,0x95ebd7)
  ring(x,.539,z,.128,.022,0xffdf95)
  cyl(x,.536,z,.085,.077,0xd94c3a,0,.101,16)
  if(!reach)continue
  const X=x+reach,Z=z+dir*2.34
  const rod=curve([[x,.612,z],[x+.21*reach,.974,z+.416*dir],[x+.56*reach,1.473,z+1.19*dir],[X,1.692,Z]],.038,.011,0x884030,15,6)
  const handle=rod.getPoint(.17)
  pole(v(x,.609,z),handle,.044,.047,0xca8950,9)
  orb(handle.x-.054,handle.y-.057,handle.z,.064,.117,.113,0x396778)
  orb(handle.x-.109,handle.y-.057,handle.z,.034,.073,.072,0xeabe73)
  for(let k of [.38,.64,.89]){
   const p=rod.getPoint(k)
   ring(p.x,p.y+.019,p.z,.019,.009,0xedb84d,true,0,8)
  }
  curve([[X,1.692,Z],[X+.076,1.046,Z+.234*dir],[X+.13,.024,Z+.39*dir]],.007,.005,0xe2e2d8,9,4)
  orb(X+.13,.092,Z+.39*dir,.056,.113,.056,0xe74e43)
  cyl(X+.13,.076,Z+.39*dir,.057,.033,0xffedc0,0,.053,8)
 }
 for(let j of [-1,1]){
  for(let i=0;i<12;i++){
   let x=r(2.81,13.26)*j,z=shoreLine(x)+r(-.377,.71)
   if(x<0&&x>-7.1)continue
   let s=r(.127,.434),y=bank(x,z)
   geom(pebble,v(x,y+.014,z),v(s,.57*s,.861*s),pick([0xe3c69b,0xd3af8f,0xffe5b6]),[.03,r(-.32,.31),.069])
   shade(x,z,.84*s,s,.73)
  }
 }
 // The yard and stacked provisions are east of the footbridge, not on it.
 // The two facing sides of each crate have battens, nails and wood grain.
 function supplies(x,y,z,s,color){
  crate(x,y,z,s,color)
  for(let j of [-1,1]){
   for(let u of [-1,1])box(x+j*.483*s,y+.461*s,z+u*.391*s,.05*s,.77*s,.093*s,col(color,.84),null,6)
   for(let u of [-1,1])box(x+j*.49*s,y+(.455+.39*u)*s,z,.053*s,.104*s,.958*s,col(color,1.08),null,6)
   for(let u of [-1,1])orb(x+j*.516*s,y+.855*s,z+u*.403*s,.011*s,.023*s,.023*s,0x5d473a)
  }
 }
 for(const [x,z,s,t] of [[-3.66,3.18,.831,1],[-2.57,3.193,.823,1],[-3.024,4.19,.885,1],[4.61,5.36,1,1],[5.71,5.17,1.01,2],[6.8,5.32,.91,1]]){
  let y=bank(x,z)
  for(let i=0;i<t;i++)supplies(x+.013*i,y+.93*i*s,z,s,i?0xc88a49:0xb87b43)
  if(t===1&&(x>4.6||x< -3.5))coil(x,y+.945*s,z,.66)
  block(x,z,.674*s)
 }
 for(const [x,z,s] of [[3.823,5.93,.846],[4.756,6.517,.78],[-5.782,9.262,1.08]]){
  barrel(x,bank(x,z),z,s);block(x,z,.551*s)
 }
 coil(-2.462,.433,-.46,.833)
 coil(-11.068,.432,-1.458,.62)
 // A visitor left a labelled tackle case, float box and rod on the quay.
 {
  const X=-3.447,Z=-.826
  oct(X,.683,Z,1.447,.506,.784,0x4e958f,0,0,.24)
  oct(X,.914,Z,1.501,.097,.833,0xffcf8e,0,0,.215)
  oct(X,.99,Z,1.519,.121,.853,0x63c3ac,0,0,.226)
  for(let d of [-1,1]){
   box(X+.546*d,.768,Z+.406,.113,.343,.033,0x9e6f49)
   box(X+.546*d,.919,Z+.443,.134,.149,.049,0xf7da92)
   orb(X+d*.546,.901,Z+.471,.019,.02,.009,0x906c54)
  }
  oct(X,.698,Z+.397,.864,.256,.043,0xffefc5,0,0,.31)
  trailCraft.inscription(X,.691,Z+.428,.807,.237,'借用钓具','#3a705f','#fff5da')
  curve([[X-.236,1.05,Z],[X-.208,1.227,Z],[X,1.267,Z],[X+.208,1.227,Z],[X+.236,1.05,Z]],.033,.034,0x865744,10,6)
  for(let i=0;i<=2;i++){
   let u=X-.393+i*.265
   pole(v(u,1.116,Z+.106),v(u+.068,1.116,Z+.365),.013,.008,0xb06d36,5)
   orb(u+.024,1.116,Z+.183,.054,.054,.099,i===1?0x68bdb5:0xea6958,[0,.266,0])
   orb(u+.037,1.116,Z+.245,.046,.046,.073,0xffefbd,[0,.266,0])
  }
  shade(X,Z,.983,.54,.775);block(X,Z,.687)
 }
 for(let j of [-1,1]){
  if(j>0){tree(10.144,7.721,6.471);tree(13.492,4.31,5.65)}
  else{tree(3.84,15.28,4.42);tree(-21.63,19.389,3.87)}
  for(let k=0;k<6;k++)tree(j*r(4.42,13.11),r(20.1,23.42),r(4,6.32))
  for(let k=0;k<6;k++){
   let x=j*r(5.018,14.15),z=r(11.273,15.12)
   trailCraft.smallHedge(x,bank(x,z)+.303,z,r(.52,1.34))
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
  let x=pick([-1,1])*r(3.01,13.22),z=shoreLine(x)-r(.33,2.55)
  if(bank(x,z)>-.114||x<0&&x>-7.08)continue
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
    orb(x+.073*cos(a),.154,z+.073*sin(a),.056,.137,.077,j%2?0xffe39b:0xfff6db,[0,-a,-.856,'YXZ'])
   }
   orb(x,.148,z,.075,.058,.075,gold)
  }
 }
 for(let j of [-1,1])for(let i=0;i<33;i++){
  let x=j*r(3.34,12.047),z=shoreLine(x)+r(-.784,.118),h=r(.392,.981)
  if(x<0&&x>-7.06)continue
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
 ${coastGL}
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
  uv+=vec2((f-w)*.008,ripple*.033);
  vec3 ref=texture2D(surface,clamp(uv,.003,.997)).rgb;
  vec3 d=normalize(cameraPosition-W);
  float fres=pow(1.-abs(d.y),2.);
  float coast=p.y-shoreLine(p.x);
  float deep=smoothstep(.68,8.7,-coast+f);
  float shore=1.-smoothstep(.244,2.672,-coast+w*.316);
  vec3 base=mix(vec3(.107,.545,.694),vec3(.075,.322,.593),deep);
  base=mix(base,vec3(.218,.737,.767),shore*.897);
  float swell=noise(p*vec2(.83,1.856)+w*.463+time*.091);
  base+=vec3(.022,.052,.073)*smoothstep(.36,.72,swell);
  // Thin, crossing sunlight ripples are brightest on the sandy waterline.
  float bend=.35*wave+.46*w;
  vec2 q0=p*vec2(3.5,4.9);
  float sunlace=abs(sin(q0.x+sin(q0.y+time*.78)+bend)+cos(q0.y*.881+bend+sin(q0.x*.79-time*.412)));
  float caustic=(1.-smoothstep(.074,.247,sunlace))*(1.-smoothstep(2.4,7.,-coast));
  base+=vec3(.079,.071,.059)*caustic*(1.-night);
  float cut=max(abs(p.x+5.41)-1.,abs(p.y-3.33)-3.17);
  float wall=max(abs(p.y+1.4)-1.656,abs(p.x+5.52)-7.24);
  float mask=1.-smoothstep(.062,.46,min(wall,cut));
  base*=1.-mask*.28;
  float pier=smoothstep(.18,.51,abs(p.x)-1.342);
  base*=mix(.69,1.,max(pier,smoothstep(2.43,4.,-p.y)));
  // Under the map camera a broad shelf of blue enamel, with a short
  // turquoise line where the shallow shelf meets the fishing steps.
  vec3 plate=mix(vec3(.119,.496,.647),vec3(.145,.341,.59),smoothstep(-.4,9.,-coast));
  plate+=vec3(.026,.052,.043)*smoothstep(.71,.762,swell)*.26;
  plate*=1.-.27*mask;
  vec3 c=mix(light(base),ref,.153+.242*fres);
  c=mix(c,mix(light(plate),ref,.055),page);
  float foam=(1.-smoothstep(.01,.097,abs(coast+.321+.112*sin(time*1.81+p.x*.96)+.116*w)))*.61;
  vec2 post=vec2(abs(p.x)-1.572,mod(p.y+1.-.107,2.)-1.);
  float trace=wake(post,0.)*step(-.468,p.y)*step(p.y,4.038)+wake(vec2(abs(p.x+5.41)-.986,p.y-2.053),.367);
  vec2 boat=p-vec2(5.373,-6.217);float bd=length(boat*vec2(.49,1.356));
  trace+=smoothstep(.696,.964,bd)*(1.-smoothstep(.912,1.821,bd))*(.5+.5*sin(16.*bd-time*2.01+f));
  // Break the ellipse where the bow is dark and at rest.
  trace*=.44+.47*smoothstep(.24,.79,f);
  c*=1.-.189*(1.-smoothstep(.48,1.03,bd));
  float keel=length(boat*vec2(.711,2.167));
  float bow=smoothstep(.826,1.,keel)*(1.-smoothstep(1.,1.284,keel));
  c+=vec3(.389,.788,.911)*bow*(.19+.22*wave)*(1.-.56*night);
  float fleck=smoothstep(.744,.868,f*.443+w*.557);
  float banks=smoothstep(.95,1.,cos(17.*coast+w*4.12-time*1.137))*shore;
  float shimmer=smoothstep(.695,.761,swell)*smoothstep(.481,.64,f);
  float glintRange=.246+.754*smoothstep(6.,19.,distance(W,cameraPosition));
  c+=vec3(.79,.959,1.)*((fleck*.168+shimmer*.071)*glintRange*(1.-.88*page)+foam*.52+banks*.099+trace*.166)*(1.-.661*night);
  // A path of broken speculars follows the true solar or lunar bearing,
  // never the centre of the screen. The lee of the quay stays sheltered.
  vec2 along=normalize(sun.xz+vec2(.00001,0.));
  vec2 eyeToLake=normalize(p-cameraPosition.xz+vec2(0.,.0001));
  float bearing=dot(eyeToLake,along);
  float crosswind=dot(eyeToLake,vec2(-along.y,along.x))+.136*ripple+.026*wave;
  float lightPath=(1.-smoothstep(.022,.291,abs(crosswind)))*smoothstep(.57,.912,bearing);
  float silver=smoothstep(.412,.829,f*.517+w*.306+.177*wave);
  float range=smoothstep(1.74,7.44,distance(cameraPosition,W))*(1.-smoothstep(23.,34.,length(p)));
  float waterlight=lightPath*range*(1.-mask)*(.37+.63*deep);
  vec3 glitter=mix(vec3(.753,.935,1.),vec3(1.,.762,.26),dawn*.76+dusk);
  glitter=mix(glitter,vec3(.546,.842,1.),night);
  float streak=pow(1.-smoothstep(.002,.193,abs(crosswind)),2.);
  c+=glitter*waterlight*(.036+.387*silver+.124*streak+.46*fleck)*(.68+.41*(dawn+dusk))*(1.-.91*page);
  c=mix(c,horizonInk,range*smoothstep(5.,19.,length(p))*(.157*dawn+.094*dusk)*(.79+.21*wave));
  // The beacon sweeps across the open lake. Its light breaks on individual
  // wavelets at the same azimuth as the rotating glass above the quay.
  vec2 beam=p-vec2(-6.21,-5.09);
  float reach=length(beam);
  float crossBeam=dot(beam,vec2(cos(time*.924),-sin(time*.924)));
  float facing=dot(beam,vec2(sin(time*.924),cos(time*.924)));
  float gain=smoothstep(6.,12.,facing)*(1.-smoothstep(15.,22.,reach));
  float hot=1.-smoothstep(.091,.106*reach+.26,abs(crossBeam+.211*wave));
  c+=vec3(1.,.73,.267)*gain*hot*(.065+.322*silver+.28*fleck)*lampPhase;
  // The submerged current lifts two crescent-shaped eddies, then subsides.
  // Keep this small world-space mark in the water, never on the camera.
  vec2 vtx=(p-vec2(-11.86,-8.06))*vec2(.921,1.05);
  float radial=length(vtx);
  if(radial<2.6){
   float phase=time*.436;
   float pulse=.52+.44*sin(phase);
   float angle=atan(vtx.y,vtx.x+.00001);
   float spiral=radial-.081*cos(3.*angle+phase+1.46*radial)-.087*sin(phase*.637);
   float twists=sin(angle*2.+phase*4.18+9.04*spiral);
   float eddy=(1.-smoothstep(.136,.763,abs(twists)))*smoothstep(.136,.561,radial)
              *(1.-smoothstep(.985,2.314,radial))*(.63+.37*sin(5.*angle-1.28*phase+spiral*2.));
   c*=1.-.22*pulse*(1.-smoothstep(.39,1.763,radial));
   c+=vec3(.348,.637,.74)*eddy*pulse*(.594-.316*night);
  }
  // Soft cross-waves where each real float touches the meniscus.
  float bob=wake(p-vec2(-11.134,-5.19),.33)+wake(p-vec2(-12.547,2.37),.63)
           +wake(p-vec2(-7.703,2.37),.25)+wake(p-vec2(-2.171,-5.19),.88);
  c+=vec3(.696,.879,.983)*.285*bob*(1.-.699*night);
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
  float farBank=smoothstep(24.,39.,length(p));
  vec3 fog=mix(light(vec3(.379,.734,.874)),haze(),.267);
  c=mix(c,fog,farBank*.619);
  // The horizon dissolves in the same blue air behind the first ridge.
  vec3 veil=mix(light(vec3(.676,.833,.852)),haze(),.237);
  c=mix(c,veil,smoothstep(30.,39.,length(p)));
  gl_FragColor=vec4(mix(c,haze(),smoothstep(31.,85.,distance(cameraPosition,W))*.295),1.);
 }`,{surface:{value:mirror.texture}})
 way(5,0,1.32,13.31)
 action('湖边往事',bx,1.78,bz,'read',memory,1.76)
}
function reflection(){
 if(!pool)return
 // No stale sunrise after a light change. If the camera has stopped,
 // refresh moving sails and the glass at most twice per second. On a
 // slow device, keep camera-driven updates and skip the idle animation.
 let beat=frameDelta>.12?0:floor(time.value*(shared.lampPhase.value>.18?2:1))
 let key=[beat,...camera.position.toArray(),camera.rotation.x,camera.rotation.y,camera.aspect,camera.fov,night.value,dusk.value,dawn.value].map(n=>n.toFixed(3)).join(',')
 if(key===refKey)return
 refKey=key
 pool.visible=terrain.visible=false
 refCam.copy(camera);refCam.position.y*=-1;refCam.rotation.set(-camera.rotation.x,camera.rotation.y,0,'YXZ')
 renderer.setRenderTarget(mirror);renderer.render(scene,refCam);renderer.setRenderTarget(null)
 pool.visible=terrain.visible=true
}
