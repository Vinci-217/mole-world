// A walk through the old schoolyard, not a flat reproduction of a game screen.
// A 2009 player album (dcard.tw/f/mole_world/p/239072581) informed the raised
// grass verge and rope posts. The oversized stationery also reads in the
// later album at dcard.tw/f/game/p/235201771. The paper mill, living clock
// and the timetable are new inventions for this three-dimensional schoolyard.
function academy(){
 meadow()
 const claret=0xb3351c,berry=0xe34f14,oak=0x874721,honey=0xd78331,flax=0xffc664,
       walnut=0x69391e,leaf=0x6dc02e,deep=0x287037,sea=0x07918a,marine=0x175d72
 const lime=0x9bda39,pearl=0xfffce5
 const X=-4.63,Z=-3.81,x=4.91,z=-6.36
 let boost=-1,lit=-1,swirl=.48
 const lowBall=new T.SphereGeometry(1,8,5)
 const bead=(x,y,z,w,h,d,c,t=0,turn=null)=>geom(lowBall,v(x,y,z),v(w,h,d),c,turn,t)
 const cord=(a,b,s,c)=>pole(v(...a),v(...b),s,s,c,7)
 const inkLine=(pts,c,s=.022)=>curve(pts,s,s,c,max(5,pts.length*2),5)
 const disk=(x,y,z,r,d,c,t=0,n=24)=>pole(v(x,y,z),v(x,y,z+d),r,r,c,n,t)
 // Solid curved petals, timber profiles and book pages have real returns.
 function cut(pts,c,x,y,z,d=.09,bevel=.025,rot=null,t=0){
  const sh=new T.Shape(pts.map(p=>new T.Vector2(...p)))
  geom(new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2}),v(x,y,z),unit,c,rot,t)
 }
 function leafTip(x,y,z,s,a,c){
  const g=new T.SphereGeometry(1,9,6),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const u=p.getX(i),k=p.getY(i),w=p.getZ(i)
   p.setXYZ(i,u*(1-.39*k),k,w+.81*k*k)
  }
  g.computeVertexNormals()
  geom(g,v(x,y,z),v(.37*s,.78*s,.166*s),c,[.13,0,a])
  inkLine([[x+sin(a)*s*.54,y-cos(a)*s*.54,z+.18*s],[x,y,z+.154*s],[x-sin(a)*s*.61,y+cos(a)*s*.61,z+.245*s]],deep,s*.015)
 }
 function sprout(x,y,z,s){
  leafTip(x-s*.245,y+s*.27,z,s*.61,1.03,leaf)
  leafTip(x+s*.22,y+s*.34,z+.014,s*.62,-.8,lime)
  cord([x,y-.21*s,z],[x,y+.22*s,z],.042*s,deep)
 }
 function bookIcon(x,y,z,s){
  for(let j of [-1,1]){
   for(let [o,k,c] of [[0,1,claret],[.042,.92,flax],[.066,.84,pearl]]){
    let path=[[0,-.49],[.32,-.36],[.93,-.35],[.93,.36],[.54,.39],[.21,.31],[0,.2]]
    cut(path.map(([u,w])=>[j*s*u*k,s*w*k]),c,x,y,z+o*s,.033*s,.013*s)
   }
   for(let i=0;i<3;i++)inkLine([[x+j*.17*s,y+(.042-i*.104)*s,z+.126*s],[x+j*.4*s,y+(.121-i*.104)*s,z+.126*s],[x+j*.68*s,y+(.13-i*.104)*s,z+.126*s]],sand,s*.016)
  }
  sprout(x,y+.28*s,z+.11*s,s*.87)
 }
 const {inscription,cap,oct,spun}=trailCraft
 // Painted oak frame, a cut-out porthole and two turned wooden pull handles.
 // Both buildings use the same student-height module at different scales.
 function classroomDoor(X,Y,Z,s,paint){
  const arch=(z,w,h,c,d,t=0)=>archedFrame(X,Y,Z+s*z,s*w,s*h,c,d*s,t)
  arch(-.205,2.479,3.196,0xac8159,.236)
  arch(.037,2.358,3.126,0xffe4ab,.116)
  arch(.158,2.094,2.958,0x327356,.083)
  arch(.248,1.93,2.874,walnut,.063)
  trailCraft.planks(X,Y,Z+.302*s,.938*s,1.901*s,8,.074*s,i=>col(paint,i%2?.964:1.043))
  const circle=(y,z,d,t,c)=>disk(X,Y+y*s,Z+z*s,d*s,t*s,c)
  circle(2.124,.373,.493,.062,walnut)
  circle(2.124,.441,.431,.044,flax)
  circle(2.124,.49,.361,.027,0x1f6976)
  sprout(X,Y+2.076*s,Z+.522*s,.467*s)
  for(let d of [-1,1]){
   let a=X+.181*s*d
   bead(a,Y+1.191*s,Z+.395*s,.122*s,.129*s,.077*s,marine)
   bead(a,Y+1.189*s,Z+.498*s,.094*s,.097*s,.111*s,flax)
   for(let h of [.351,1.885]){
    box(X+.794*s*d,Y+h*s,Z+.384*s,.264*s,.111*s,.072*s,honey)
    bead(X+.731*s*d,Y+h*s,Z+.435*s,.039*s,.041*s,.024*s,pearl)
   }
  }
 }
 // Collect dynamic parts into one indexed draw per moving assembly. They share
 // the time-of-day palette, but must not leave a frozen silhouette in the bake.
 function carousel(build){
  const n=P.length/3,l=I.length
  build()
  const g=new T.BufferGeometry()
  attr(g,'position',P.splice(n*3),3);attr(g,'normal',N.splice(n*3),3);attr(g,'pigment',C.splice(n*4),4)
  g.setIndex(I.splice(l).map(i=>i-n))
  return draw(g,`
   attribute vec4 pigment;varying vec3 W,A;varying vec4 K;
   void main(){W=(modelMatrix*vec4(position,1.)).xyz;A=mat3(modelMatrix)*normal;K=pigment;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
   varying vec3 W,A;varying vec4 K;void main(){
    vec3 n=normalize(A);float sunlit=dot(n,normalize(vec3(.64,.88,.59)));
    vec3 c=light(K.rgb*mix(vec3(.65,.6,.67),vec3(1.12,1.07,1.),clamp(sunlit+.43,0.,1.)));
    if(K.w>1.5&&K.w<2.5)c=K.rgb*(1.+.2*night);
    if(K.w>4.5)c+=vec3(.62,.41,.13)*pow(max(0.,dot(n,normalize(normalize(cameraPosition-W)+vec3(.64,.88,.59)))),14.);
    gl_FragColor=vec4(atmosphere(c,W),1.);
   }`)
 }
 // Four scalloped canvas sails and weathered ribs. Bolted bearing is static.
 const sails=carousel(()=>{
  for(let i=0;i<4;i++){
   let a=i*PI*.5
   function slat(u,w,d,b,h,th,c){
    box(u*cos(a)-w*sin(a),w*cos(a)+u*sin(a),d,b,h,th,c,[0,0,a])
   }
   slat(0,1.4,0,.144,2.88,.114,walnut)
   const path=[[.026,.78],[.412,.844],[.697,1.218],[.829,2.058],[.796,2.383],[.696,2.594],[.493,2.716],[.271,2.763],[.063,2.733]]
   cut(path,0xffefc2,0,0,.057,.041,.022,[0,0,a])
   cut([[.062,2.14],[.794,2.111],[.769,2.378],[.668,2.562],[.494,2.681],[.265,2.729],[.062,2.697]],i%2?0x008ea7:berry,0,0,.122,.02,.01,[0,0,a])
   star(.391*cos(a)-2.391*sin(a),2.391*cos(a)+.391*sin(a),.173,.157,pearl,0)
   for(let k=0;k<=2;k++)slat(.339+.024*k,1.149+.396*k,.133,.684+k*.046,.036,.053,0xf6c179)
   slat(0,1.409,.13,.12,2.81,.086,oak)
   const tip=(u,v)=>[u*cos(a)-v*sin(a),v*cos(a)+u*sin(a),.146]
   inkLine([tip(.409,.844),tip(.671,1.188),tip(.816,2.037),tip(.781,2.401),tip(.663,2.568),tip(.481,2.697),tip(.068,2.749)],oak,.033)
   for(let h of [.61,2.14,2.68])bead(-sin(a)*h,cos(a)*h,.194,.056,.056,.043,gilt,5)
  }
 })
 sails.position.set(x,7.23,-2.61)
 disk(x,7.23,z,.244,3.9,oak)
 for(let [d,w,c,t] of [[-.018,.457,walnut,0],[.092,.378,gilt,5],[.167,.299,marine,0],[.219,.247,0xff6c43,0]])disk(x,7.23,-2.411+d,w,.09,c,t)
 star(x,7.23,-2.088,.203,pearl)
 // The teaching mill rises out of a turf-covered library cut into the terrace.
 // Its entrance stays on the project's original clickable classroom threshold.
 function turf(){
  const front=-4.13
  // Solid return, visible from the side path; set back from the archway.
  for(let j=0;j<3;j++){
   let u=7.211+j*.196,w=4.826+.13*j,rise=3.41+j*.047
   const pts=[[-w,-.17],[-w*.97,rise*.73],[-w*.46,rise*1.054],[0,rise*1.11],[w*.71,rise*.91],[w,rise*.63],[w,-.21]]
   cut(pts,[0xbb8153,0xa56a4c,0xa06745][j],u,0,front-2.64-j*2.58,2.59,.065)
   for(let k=0;k<4;k++){
    let w=front-2.58*j-.125-k*.645,Y=2.653+.183*cos(w*1.87)
    box(2.74,Y*.471,w,.663,Y+.117,.683,k%2?0xb68355:0xcd9051,[0,0,-.064])
    orb(2.873,Y+.29,w,.717,.469,.649,k%2?0x70ae2d:0x83bf2c)
    if(k%2===1)for(let a=0;a<8;a++){
     spray(2.214+.044*sin(a*1.4),Y+.32-.168*a,w+.121*cos(a*1.193),.188,a%2?leaf:0x67a034,5)
     if(a===4||a===1)spray(2.164,Y+.35-.168*a,w+.03,.144,cream,1)
    }
   }
  }
  for(let k=0;k<5;k++){
   let u=2.38+.142*sin(k*2.1),w=front-.764-k*.792
   shade(u,w,.872,.611,.658)
   bush(u,.341,w,.429)
  }
  // Three sweeps of packed ochre and turf instead of an unbroken straight
  // wall. The lower lip is tucked outside the original walkable rectangle.
  for(let level=0;level<3;level++){
   const edge=[],undercut=[]
   for(let j=0;j<=23;j++){
    const t=j/23,u=7.03+5.34*t,w=-3.81+.273*sin(t*PI*1.6+.1)+.13*cos(19.1*t)
    const h=.435+level*1.386+.218*t+.101*sin(t*5.73)
    let px=w-level*.136
    edge.push([u,h,px]);undercut.push([u,h-.164,px+.047])
    if(level===1)continue // twin window returns open through the middle level
    if(level===0){
     box(u,h*.446-.063,px-.222,.251,h+.097,.514,j%3===1?0xb86920:0xc27728,[0,-.063,0])
    }else{
     box(u,h-.374,px-.262,.251,.669,.586,j%3===1?0xc87727:0xcf8b30)
     if(j%2===0)bead(u,h-.394,px+.071,.054,.042,.063,0x84471a)
    }
    if(level===2)orb(u,h+.284,px-.194,.414,.393,.714,j%2?0x82c02b:0x62ac24)
   }
   if(level!==1){
    inkLine(undercut,0x874314,.082)
    inkLine(edge,level===0?0x3e8d28:0x368336,.174)
    inkLine(edge.map(([u,h,w])=>[u,h+.105,w+.019]),level===0?0x73ba1b:0x88c927,.124)
   }
  }
  // A curled fern fossil picked out in the clay at the foot of the hill.
  // The two lips turn with the path rather than ending at the façade.
  for(let band of [0,1]){
   const line=[]
   for(let j=0;j<=22;j++){
    const w=front-.31-j*.337
    const y=.19+1.824*band+.166*sin(.91*w+.53*band)
    line.push([2.318-.067*cos(1.813*w),y,w])
   }
   inkLine(line,band?0x934a1e:0x964a17,.088)
   inkLine(line.map(([u,y,w])=>[u-.034,y+.074,w]),band?0xe19432:0xca7d28,.074)
  }
  for(let k=0;k<4;k++){
   const line=[],w=-4.943-k*1.531
   for(let i=0;i<=29;i++){
    const a=.22*i,d=.435-.012*i
    line.push([2.311,.983+.136*cos(k*1.487)+d*sin(a),w+d*cos(a)])
   }
   inkLine(line,0xe6a54b,.045)
  }
  // The drum embeds in the grassy ridge, above a thick projecting sill.
  cyl(x,1.863,z,2.384,2.058,0xe4be7f,0,2.263,32)
  cyl(x,3.727,z,2.41,.271,oak,0,2.403,36)
  rim(x,3.937,z,2.36,.078,flax)
  for(let i=0;i<19;i++){
   let X=2.643+.511*i,Y=2.71+.63*sin(.54+(X-2)*.317)+.26*cos(X*1.09)
   const light=i%2?0xb38152:0xd59b62
   cut([[-.4,-.14],[-.25,Y],[.31,Y+.16],[.36,Y*.53],[.18,-.14]],light,X,0,front-.33,.36,.026)
   orb(X,Y+.27,front,.62,.27,.54,0x398330)
   orb(X,Y+.55,front+.08,.64,.452,.69,i%2?leaf:0x85c036)
   if(i%3===1)sprout(X,Y+.7,front+.275,.67)
   if(i%4===2||i===0){
    for(let j=0;j<8;j++){
     let vy=Y+.39-j*.139
     spray(X+.083*cos(j*1.77),vy,front+.531,.124+.068*abs(sin(j)),j%2?leaf:0x56852b,5)
     if(j===2||j===5)spray(X+.075,vy,front+.613,.146,j===5?coral:cream,1)
    }
   }
  }
  for(let i=0;i<5;i++){
   let w=1+.41*i
   orb(8.3+i*.49,2.84+.23*i,-5.9-.94*i,3.98+w*.55,1.67,w+1,0x8abe32)
  }
  shade(7.41,-4,7.58,2.51,.85)
  // Steep little side dormer with a moss cap, twin arched panes and bean shoots.
  for(let X of [8.75,10.06]){
   windowAt(X,.83,-3.83,.77,1.58)
   box(X,.73,-3.621,1.14,.248,.45,oak)
   for(let k=0;k<6;k++)spray(X+r(-.43,.43),r(.82,1.11),-3.376,.14,k%2?gold:cream,1)
   sprout(X-.18,1.04,-3.334,.46)
  }
  // A seed-shaped porch cut straight into the turf, with thick chalk
  // returns and a scalloped moss mantle. No gable or half-timber façade.
  const arch=(X,Y,Z,w,h,c,d)=>{
   let outline=[[-w*.5,-.072],[w*.5,-.072]]
   for(let k=0;k<=24;k++){
    let a=k*PI/24
    outline.push([w*.5*cos(a),h-1.682+1.682*sin(a)])
   }
   cut(outline,c,X,Y,Z,d,.057)
  }
  arch(x,0,-4.793,4.139,4.451,0xb9c9a5,1.268)
  arch(x,.036,-3.57,3.866,4.164,0xf3dfb0,.257)
  arch(x,.051,-3.249,3.519,3.973,0xfdeecb,.149)
  const bridge=[]
  for(let i=0;i<=24;i++){
   const a=i*PI/24,q=2.141*cos(a),h=2.49+1.937*sin(a)
   bridge.push([x+q,h,-3.219])
   orb(x+q,h+.041,-4.021,.431+.027*sin(i*2.08),.327,1.223,i%2?0x78bb22:0x61a626,[0,0,a-PI/2])
   if(i%2===0)orb(x+q+.018,h+.187,-3.241,.282,.173,.399,0xa5d947)
   if(i%5===0){
    for(let k=0;k<5;k++){
     let t=k*PI*.4
     bead(x+q+.094*cos(t),h+.048+.091*sin(t),-2.823,.077,.079,.056,i%2?pearl:0xffd03f)
    }
    bead(x+q,h+.048,-2.775,.071,.074,.064,0xffbe4a)
   }
  }
  inkLine(bridge,0x609156,.169)
  classroomDoor(x,.107,-3.149,1.048,0xbc702c)
  for(let u of [-1,1]){
   const a=x+u*1.578
   for(let h of [.116,.388,2.445])oct(a,h,-3.231,.588,.179,.717,h===.116?0x627556:0xbe6d2c,0,0,.339)
   cyl(a,.297,-3.223,.209,2.204,0xab6523,6,.186,12)
   inkLine([[a,1.82,-3.091],[a,2.117,-2.943],[a,2.193,-2.722],[a,1.986,-2.65]],0x9d714c,.057)
   lamp(a,1.718,-2.682,1.042)
   bush(x+2.36*u,.393,-3.132,.72)
   for(let k=0;k<3;k++)sprout(a+.173*u,.767+k*.444,-2.941,.327+.049*k)
  }
  // Book-shaped glazed plaque, hanging on two cord loops.
  for(let j of [-1,1])inkLine([[x+.736*j,4.389,-3.114],[x+.674*j,3.917,-2.929],[x+.59*j,3.61,-2.914]],oak,.025)
  oct(x,3.725,-2.987,1.892,.644,.212,0x124839,0,0,.831)
  oct(x,3.723,-2.864,1.787,.526,.109,0x198074,0,0,.778)
  inscription(x,3.723,-2.761,1.513,.455,'拉姆课堂','#fff8d7','#317260')
  sprout(x,4.129,-2.889,.427)
  for(let i=0;i<2;i++)box(x,.051-i*.028,-3.15+i*.33,2.97+i*.186,.103,.6,i?0xe5bc7d:chalk)
  // Lantern windows set into the warm ceramic drum. Round jambs and a
  // concave ledge catch the sunlight on the side path between buildings.
  spun(x,3.801,z,[[2.23,0],[2.214,.926],[2.151,1.112],[2.068,1.461],[1.986,1.852],[1.887,2.671],[1.838,3.469],[1.952,3.956],[1.983,4.122]],p=>mix(0xc47a34,0xf8c96e,sm(p.y/3.918)),48)
  for(let [Y,R,w,c] of [[4.882,2.217,.111,honey],[5.032,2.192,.118,flax],[5.999,2.058,.104,0x057f81],[6.136,2.082,.126,pearl],[7.715,2.069,.135,0x579486],[7.824,2.134,.139,flax]]){
   cyl(x,Y,z,R,w,c,0,R+.022,42)
  }
  for(let k=0;k<10;k++){
   let a=k*PI/5
   const pt=(r,y,d=0)=>v(x+r*sin(a)+d*cos(a),y,z+r*cos(a)-d*sin(a))
   const pane=(w,h,R,Y,c,d,t=0)=>{
    let poly=[[-w*.5,0],[w*.5,0]]
    for(let i=0;i<=12;i++){
     let b=i*PI/12
     poly.push([w*.5*cos(b),h-w*.5+w*.5*sin(b)])
    }
    cut(poly,c,...pt(R,Y).toArray(),d,.021,[0,a,0],t)
   }
   pane(.925,1.324,1.783,6.224,0x7d4724,.131)
   pane(.806,1.241,1.927,6.265,0xffe8b4,.074)
   pane(.694,1.106,2.023,6.311,0x2b9cbb,.048,8)
   pole(pt(2.106,6.382),pt(2.106,7.413),.039,.042,0xffdf9a,8)
   pole(pt(2.11,6.986,-.351),pt(2.11,6.986,.351),.038,.037,0xffdf9a,8)
   oct(...pt(2.011,6.267).toArray(),.955,.122,.397,0xe6a144,a,0,.295)
   let b=a+.317
   bead(x+2.024*sin(b),5.579,z+2.024*cos(b),.117,.118,.113,0x67bcaa)
   for(let j of [-1,1])bead(...pt(2.057,5.664,j*.083).toArray(),.081,.138,.061,j<0?0x98d826:0x30982c,0,[0,a,-j*.943,'YXZ'])
  }
  // The school is set into a bank, not a medieval keep: a wide, wind-blown
  // hat of reed bundles overhangs the work room. Each twist has a dark
  // undercut, a bright cut end and one crooked strand catching the sun.
  const eaves=7.89,twists=34
  function roofBlade(a,b,h=0){
   const slouch=.17*sin(a*3+.67)+.063*cos(a*5)
   const radius=.12+2.594*pow(1-b,1.39)+.11*sin(b*PI)+h
   return v(x+radius*sin(a)-.24*b*b,eaves+2.583*b+slouch*(1-b)**2,z+radius*cos(a)+.062*b)
  }
  for(let i=0;i<twists;i++){
   const g=new T.PlaneGeometry(1,1,5,9),p=g.attributes.position
   const a=i*tau/twists
   const hues=[0xdb7012,0xec8722,0xf39b1b,0xeb7920,0xf2a126]
   for(let j=0;j<=9;j++)for(let k=0;k<=5;k++){
    const u=2*k/5-1,t=j/9,fold=1-u*u
    let pt=roofBlade(a+(u*.538+.4*t)*tau/twists,t,.076*fold*(1-t)+.03)
    pt.y-=(1-t)**5*(.147*fold+.088*cos(a*13.571))
    p.setXYZ(j*6+k,...pt.toArray())
   }
   g.computeVertexNormals()
   const normals=g.attributes.normal.array
   for(let i=0;i<normals.length;i++)normals[i]*=-1
   geom(g,v(),unit,(_,n,k)=>{
    let t=floor(k/6)/9,u=sin(PI*(k%6)/5)
    return mix(0xbc4b0b,mix(hues[i%5],0xffcd43,.84*t),.43+.54*u)
   })
   let q=[]
   for(let k=0;k<=9;k++)q.push(roofBlade(a+.057*k/9,k/9,.122-.069*k/9))
   curve(q,.022,.01,0xffbf41,10,4)
   let under=roofBlade(a,.006,-.13)
   let down=v(x+1.971*sin(a),7.684,z+1.971*cos(a))
   pole(down,under,.092,.064,i%2?oak:walnut,6,6)
  }
  cap(x,eaves-.129,z,[[1.41,-.113],[2.024,-.058],[2.57,.002],[2.47,.198],[2.16,.35],[1.34,.781],[.46,1.798],[.02,2.407]],15,.014,.072,0x8a431b,0xbc6121)
  for(let k=0;k<3;k++)rim(x-.209,10.08+k*.071,z,.39-.038*k,.063,k===1?marine:flax)

  for(let j of [-1,1])leafTip(x+.311*j,10.34+.067*j,z,.708,-j*.972,j>0?lime:leaf)
  bead(x,10.173,z,.243,.194,.243,honey)
  cyl(x,10.13,z,.058,1.913,oak)
  banner(x,11.64,z,1.61,0xd64a08)
 }
 turf()

 // A little orchard school built around the trunk of a single old tree.
 function orchard(){
  let A=-8.99,B=-5.91
  block(A,B,3.05);shade(A,B,4.85,4.48,.93)
  curve([[A,-.42,B],[A-.1,1.76,B-.1],[A+.24,3.52,B],[A,5.22,B]],1.27,.74,bark,16,14)
  for(let i=0;i<9;i++){
   let a=i*tau/9
   let pt=(d,h)=>[A+sin(a)*d,h,B+cos(a)*d]
   curve([pt(.693,2.81),pt(1.24,1.01),pt(1.86,.247),pt(2.82,-.15)],.348,.053,i%2?0x965030:oak,10,7)
   curve([pt(.21,.47),pt(1.38,1.5),pt(2.51,2.23)],.237,.098,oak,7,7)
   if(i===0)continue
   let [a1,,b1]=pt(2.694,0)
   cyl(a1,-.073,b1,.139,2.59,oak,0,.1,10)
   for(let y of [.16,2.083])cyl(a1,y,b1,.198,.16,honey)
  }
  cyl(A,2.206,B,3.11,.151,walnut,0,3.143,36)
  cyl(A,2.355,B,3.143,.146,honey,6,3.147,36)
  rim(A,2.428,B,3.142,.058,flax)
  // Deck, sills, lintels and arched casements all participate in sunlight.
  const panels=10
  cyl(A,2.467,B,2.508,2.46,0xfbe3b3,0,2.429,panels)
  for(let i=0;i<panels;i++){
   let a=i*tau/panels
   const panel=(u,d,y,w,h,b,c,t=0)=>box(A+d*sin(a)+u*cos(a),y,B+d*cos(a)-u*sin(a),w,h,b,c,[0,a,0],t)
   panel(.758,2.348,3.631,.167,2.39,.184,oak)
   panel(0,2.38,2.74,1.62,.19,.278,oak,6)
   panel(0,2.387,4.518,1.62,.19,.278,oak,6)
   if(i!==0){
    panel(0,2.43,3.585,1.026,1.144,.146,walnut)
    panel(0,2.512,3.568,.88,1.006,.09,0xf2aa46,8)
    panel(0,2.586,3.568,.087,1.101,.101,oak)
    panel(0,2.586,3.656,.968,.082,.101,oak)
    panel(0,2.56,2.954,1.241,.17,.454,honey,6)
    let sx=A+2.536*sin(a),sz=B+2.536*cos(a)
    if(i===1||i===2||i===9)sprout(sx,4.26,sz+.13,.711)
    for(let j=-1;j<=1;j++)spray(A+2.78*sin(a)+j*.23*cos(a),3.06,B+2.78*cos(a)-j*.23*sin(a),.154,j?leaf:coral,j?5:2)
   }
  }
  classroomDoor(A,2.491,B+2.452,.599,0x128b97)
  // Twisted staircase and railings. Keep the foot outside the desk aisle.
  let railL=[],railR=[]
  for(let i=0;i<11;i++){
   let x=A+.29*sin(.26*i),z=B+2.924+.334*i,h=2.398-.226*i
   box(x,h,z,1.492,.202,.379,i%2?honey:0xd68b4c,null,6)
   box(x,h+.062,z+.196,1.494,.064,.046,flax)
   for(let j of [-1,1]){
    let X=x+j*.716,Y=h+.904
    if(i%2===0){
     cyl(X,h-.186,z,.074,1.072,oak)
     bead(X,Y,z,.112,.12,.112,brass,5)
    }
    ;(j<0?railL:railR).push([X,Y-.107,z])
   }
   if(i%4==0)block(x,z,.842)
  }
  for(let rail of [railL,railR]){
   inkLine(rail,honey,.079)
   let a=v(...rail[0]),b=v(...rail.at(-1));a.y-=1.005;b.y-=1.005
   beam(a,b,.136,.176,oak)
  }
  for(let side of [-1,1]){
   let walk=[]
   for(let n=0;n<9;n++){
    let a=side*(.285+n*.334),u=A+sin(a)*3.016,w=B+cos(a)*3.016
    walk.push([u,3.11,w])
    cyl(u,2.484,w,.067,.711,wood,0,.049,8)
    bead(u,3.211,w,.109,.12,.109,flax)
   }
   inkLine(walk,oak,.077)
  }
  // A fruit-shaped roof; warped radial rings give the skin a lobed silhouette.
  const shape=new T.SphereGeometry(1,56,22),p=shape.attributes.position
  for(let i=0;i<p.count;i++){
   let u=p.getX(i),h=p.getY(i),w=p.getZ(i),a=Math.atan2(w,u)
   let f=(1+.086*cos(a*7+.15*h))*(1-.032*h+.038*sin(a*2.))
   p.setXYZ(i,u*f, h-.257*sm((h-.613)/.387)**2+.027*u,w*f)
  }
  shape.computeVertexNormals()
  geom(shape,v(A,6.649,B),v(3.442,2.197,3.365),(p,n)=>{
   let angle=Math.atan2(p.z,p.x),blush=.39+p.y*.152+.052*cos(7*angle)+.039*sin(angle*3)
   return mix(0xb4490d,0xf4a332,sm(blush+.13))
  })
  // Blush freckles sit on the actual lobes rather than a spherical proxy.
  for(let i=0;i<29;i++){
   let a=i*2.39996,h=.298+.402*sin(i*1.71),u=sqrt(1-h*h),f=u*(1+.086*cos(a*7+.15*h))*(1-.032*h+.038*sin(a*2))
   let r=.071+.024*cos(1.2*i)
   let pos=v(A+3.442*f*cos(a),6.649+2.197*(h-.257*sm((h-.613)/.387)**2+.027*u*cos(a)),B+3.365*f*sin(a))
   bead(...pos.toArray(),r,r*1.278,r,sin(i)>-.27?0xffdb58:0xffb327)
  }
  cyl(A,4.543,B,2.718,.394,honey,0,2.896,32)
  cyl(A,4.903,B,2.928,.267,walnut,0,3.096,32)
  rim(A,5.128,B,3.087,.109,flax)
  cyl(A,5.137,B,3.1,.294,0xcb5811,0,3.017,32)
  for(let i=0;i<32;i++){
   let a=i*tau/32
   bead(A+2.844*sin(a),4.928,B+2.844*cos(a),.224,.267,.216,i%2?0xffdf92:0xffb672)
  }
  for(let j of [-1,1]){
   const a=j*.589+.239
   const d=3.399*(1+.086*cos(7*(PI/2-a)))*(1+.038*sin(PI-2*a))
   let X=A+d*sin(a),Z=B+d*cos(a)
   let depth=(d)=>v(X+d*sin(a),6.617,Z+d*cos(a))
   pole(depth(-.583),depth(.28),.664,.544,0xb9601f,26)
   pole(depth(.28),depth(.378),.512,.512,0xffe4ac,28)
   pole(depth(.39),depth(.411),.423,.422,0x59bfd1,28,8)
   geom(new T.TorusGeometry(.414,.054,8,26),depth(.427),unit,0x518f88,[0,a,0])
   for(let k of [0,1])geom(cube,depth(.442),v(k?.759:.069,k?.07:.766,.081),0xffe8b4,[0,a,0])
  }
  curve([[A,8.042,B],[A-.213,8.767,B],[A+.173,9.474,B-.144],[A+.257,9.886,B-.219]],.333,.189,0x946047,14,12)
  curve([[A+.196,9.509,B-.129],[A+.031,9.959,B-.153],[A-.309,10.031,B-.179],[A-.407,9.819,B-.131],[A-.268,9.733,B-.097]],.061,.028,0x6baf5e,14,6)
  for(let j=0;j<8;j++){
   let a=j*PI*.25
   let pos=(u,y)=>[A+sin(a)*u,y,B+cos(a)*u]
   let blade=new T.SphereGeometry(1,12,8),p=blade.attributes.position
   for(let i=0;i<p.count;i++){
    let k=p.getZ(i)
    p.setXYZ(i,p.getX(i)*(1-.421*k),p.getY(i)-.908*k+.9*cos(2.018*k),k)
   }
   blade.computeVertexNormals()
   geom(blade,v(...pos(.954,8.271)),v(.702,.287,1.407),[0x5a9e2b,0x6db331,0x90c943][j%3],[0,a,0])
   inkLine([pos(.085,8.684),pos(.986,8.791),pos(1.77,8.496),pos(2.135,8.147)],deep,.025)
  }
  leafTip(A+1.188,9.763,B-.078,1.566,-1.112,leaf)
  leafTip(A-.473,9.381,B+.019,1.153,.961,0x8ccc58)
  // An asymmetric brim of overlapping leaves makes the classroom read as
  // part of its tree even from opposite the striped fence.
  for(let j=0;j<22;j++){
   const a=j*tau/22,g=new T.PlaneGeometry(1,1,6,9),pos=g.attributes.position
   const palm=(t,k)=>{
    const r=2.615+1.008*t+.173*sin(a*5.2)*t
    const width=(.432+.257*sin(PI*t)-.424*t**4)*k
    const h=5.56-.821*t*t+.123*sin(1.207*t*PI)+.152*sin(a*4.74)-.11*k*k
    return v(A+r*sin(a)+width*cos(a),h,B+r*cos(a)-width*sin(a))
   }
   let ribs=[]
   for(let k=0;k<=9;k++){
    let t=k/9,root=palm(t,0);root.y+=.022;ribs.push(root)
    for(let i=-3;i<=3;i++)pos.setXYZ(k*7+i+3,...palm(t,i/3).toArray())
   }
   g.computeVertexNormals()
   geom(g,v(),unit,(_,n,i)=>mix(j%3===0?0x126345:0x1c7840,0x91c231,.12+.51*floor(i/7)/9+.112*abs(i%7-3)/3))
   curve(ribs,.033,.012,0xa1ba30,9,5)
   if(j%4===2){
    let p=palm(.857,0)
    for(let k=0;k<7;k++){
     let s=.232-.014*k
     const X=p.x+.082*sin(k*2.5),Z=p.z+.069*cos(k*2.5)
     leafTip(X,p.y-.132*k,Z,s,k%2?2.261:4.14,k%3?deep:leaf)
     if(k===2||k===5)bead(X+.088,p.y-.112*k,Z+.114,.068,.105,.075,berry)
    }
   }
  }
  // Fresh-cut timber supports under the round platform.
  for(let i=0;i<10;i++){
   let a=tau*i/10+PI/10
   beam(v(A+sin(a)*2.228,4.044,B+cos(a)*2.228),v(A+sin(a)*2.83,4.647,B+cos(a)*2.83),.151,.146,oak)
  }
  let hang=B+2.733
  for(let side of [-1,1])cord([A+side*.772,4.661,hang],[A+side*.914,4.426,hang+.226],.041,oak)
  box(A,4.396,hang+.243,1.927,.437,.151,walnut)
  box(A,4.393,hang+.344,1.846,.358,.084,0x457932)
  inscription(A,4.395,hang+.399,1.406,.417,'自然课','#ffefc6','#154126')
  for(let j of [-1,1]){
   let ax=A+j*1.62,az=B+2.687
   lamp(ax,2.618,az,1.181)
   for(let i=0;i<6;i++){
    let sx=ax+.16*sin(i),sy=2.24-i*.28
    spray(sx,sy,az,.269,i%2?deep:leaf)
    if(i%3===0)spray(sx+.16,sy,az+.045,.133,white,1)
   }
  }
  for(let j=0;j<7;j++)bush(A-1.57+.42*cos(j),.43,B+2.83+.384*j,.531)
 }
 orchard()
 // Astronomy court: inset turquoise enamel, hinged meridian, etched celestial
 // paths and a moving moon. The second click winds the mechanism up again.
 const orrery=carousel(()=>{
  let sphere=new T.SphereGeometry(1.22,38,24)
  geom(sphere,v(),unit,(p,n)=>mix(0x183f7c,0x26c1c5,clamp(.42+.39*n.y+.112*sin(n.x*5+n.z*6))))
  for(let i=-2;i<=2;i++){
   let Y=1.22*sin(i*.457)
   geom(new T.TorusGeometry(1.226*cos(i*.457),.014,5,46),v(0,Y,0),unit,0x88eedb,[PI/2,0,0])
  }
  for(let i=0;i<5;i++)geom(new T.TorusGeometry(1.225,.014,5,46),v(),unit,0x93e2d4,[0,i*PI*.2,0])
  const sphereAt=(a,b,d=1.247)=>[sin(a)*cos(b)*d,sin(b)*d,cos(a)*cos(b)*d]
  for(let side=0;side<4;side++){
   let path=[[.06,.36],[.27,.53],[.519,.4],[.66,.162],[.99,.243],[1.26,.18]].map(([a,b])=>sphereAt(a+side*PI/2,b*(side%2?-1:1)+.251*sin(side*3.66)))
   inkLine(path,flax,.017)
   for(let p of path)bead(...p,.051,.051,.051,0xffef96,2)
  }
  for(let i=0;i<46;i++){
   let d=.014+.021*abs(sin(i*1.71))
   bead(...sphereAt(i*2.39996,Math.asin((i+.5)/23-1)),d,d,d,pearl,2)
  }
 })
 orrery.position.set(X,2.351,Z)
 orrery.rotation.z=-.331
 const moon=carousel(()=>{
  bead(1.668,0,0,.183,.183,.183,0xe96518,5)
  geom(new T.TorusGeometry(.249,.029,7,22),v(1.668,0,0),unit,0xffd068,[1.14,.17,.436],5)
  bead(-1.668,0,0,.095,.095,.095,0xe0feff,2)
 })
 moon.position.copy(orrery.position);moon.rotation.set(-.311,0,-.264,'ZXY')
 geom(new T.TorusGeometry(1.668,.036,8,64),v(X,2.351,Z),unit,brass,[PI/2-.311,0,-.264,'ZXY'],5)
 geom(new T.TorusGeometry(1.424,.074,8,56),v(X,2.351,Z),unit,gilt,[0,.54,-.27],5)
 for(let i=0;i<24;i++){
  let a=i*tau/24
  geom(cube,v(X+sin(a)*1.412*.858,2.351+cos(a)*1.412,Z-sin(a)*1.412*.514),v(.034,i%3===0?.137:.073,.153),chalk,[0,.54,-a])
 }
 const footing=[[0,.16,1.658,1.638,0x9d6440],[.151,.136,1.592,1.579,flax],[.282,.133,1.244,1.184,marine],[.407,.12,1.048,.871,brass],[.51,.366,.841,.573,sea],[.82,.114,.628,.773,gilt],[.928,.163,.733,.742,marine],[1.082,.078,.783,.72,brass]]
 for(let [y,h,b,a,c] of footing)cyl(X,y,Z,b,h,c,c===brass||c===gilt?5:0,a,32)
 for(let k=0;k<24;k++){
  let a=k*tau/24
  box(X+1.417*sin(a),.303,Z+1.417*cos(a),.048,.054,k%3===0?.257:.131,oak,[0,a,0])
  if(k%2===0)cord([X+.828*sin(a),.509,Z+.828*cos(a)],[X+.571*sin(a),.838,Z+.571*cos(a)],.034,gilt)
 }
 disk(X,4.033,Z,.234,.074,marine)
 star(X,4.043,Z+.086,.354,gilt);bead(X,4.043,Z+.157,.123,.123,.069,pearl,2)
 shade(X,Z,2.281,2.291,.883);block(X,Z,1.89)
 sails.name='academy-windmill'
 orrery.name='academy-star-map'
 moon.name='academy-orbit'
 let speed=dawn.value>.9?.109:night.value>.9?.039:.281,gear=.082
 updates.push(t=>{
  const dt=frameDelta,k=1-exp(-dt*2.3)
  // Still at first light, breezy after class. Winding the sails or the
  // orrery by hand still overrides the environmental motion for a few seconds.
  const gust=.89+.091*sin(1.093*t)+.068*cos(.34*t)
  const wind=.287+.147*dusk.value-.236*night.value-.176*dawn.value
  speed=lerp(speed,t<boost?1.694:wind*gust,k)
  gear=lerp(gear,t<lit?1.046:.046+.137*night.value+.041*dusk.value,k)
  swirl-=dt*speed;sails.rotation.z=swirl
  orrery.rotation.y+=gear*dt
  moon.rotation.y-=dt*(.289+gear*1.44)
 })
 // The inner fence has painted barber-pole stripes, sagging double ropes and
 // cream curbing; the outer fence loops back on itself in white wire arches.
 function stripedFence(side){
  let prior
  // Each post's inclined ribbon is built on its cylinder, including the back.
  const ribbon=new T.PlaneGeometry(1,1,7,54),pos=ribbon.attributes.position
  for(let i=0;i<pos.count;i++){
   let f=pos.getY(i)+.5,b=(f*2.92+.465*(pos.getX(i)+.5))*tau
   pos.setXYZ(i,.079*sin(b),.817*f,.079*cos(b))
  }
  ribbon.computeVertexNormals()
  for(let i=0;i<8;i++){
   let X=side*(2.674+1.079*i),Z=4.782
   cyl(X,.089,Z,.073,.87,0xe44827,0,.073,12)
   geom(ribbon,v(X,.121,Z),unit,pearl)
   for(let Y of [.186,.774,.952])cyl(X,Y,Z,.101,.059,Y===.186?marine:honey,0,.101,10)
   bead(X,1.094,Z,.133,.142,.133,pearl)
   shade(X,Z,.338,.32,.666)
   if(i>0){
    for(let d of [.52,.839])inkLine([[prior,d,Z],[(X+prior)/2,d-.084,Z+.028],[X,d,Z]],d<.65?0x126b95:0x067ed6,.036)
    for(let j=0;j<2;j++){
     let u=lerp(prior,X,.245+.5*j)
     box(u,.082,Z,.515,.184,.324,j?0xd2c6b2:0xeadcc2)
     box(u,.174,Z,.489,.046,.317,j?0xebe3cb:0xfff4d7)
    }
   }
   prior=X
  }
 }
 // Signposts are as much part of the walking route as the labelled stars.
 function arrows(side){
  let px=side*7.947,pz=2.209
  cyl(px,-.039,pz,.113,1.76,oak,0,.087,9)
  let sign=[[-.626,-.232],[.206,-.232],[.206,-.397],[.837,0],[.206,.397],[.206,.232],[-.626,.232]]
  cut(sign.map(([a,b])=>[a*side,b]),walnut,px,1.277,pz,.157,.052,[0,0,side*.097])
  cut(sign.map(([a,b])=>[a*side*.887,b*.809]),0xffc971,px,1.277,pz+.205,.041,.021,[0,0,side*.097])
  cut([[-.326,-.067],[.097,-.067],[.097,-.194],[.416,0],[.097,.194],[.097,.067],[-.326,.067]].map(([a,b])=>[a*side,b]),claret,px,1.277,pz+.268,.024,.009,[0,0,side*.097])
  shade(px,pz,.571,.398,.648);block(px,pz,.431)
 }
 for(let side of [-1,1]){
  stripedFence(side);arrows(side)
  for(let i=0;i<14;i++){
   let u=side*(2.69+i*.821),w=-11.491
   cyl(u,-.092,w,.073,1.637,pearl,0,.067,8)
   bead(u,1.596,w,.096,.124,.096,chalk)
   if(i>0)inkLine([[u-.821*side,.123,w],[u-.758*side,.896,w],[u-.41*side,1.191,w],[u-.078*side,.889,w],[u,.123,w]],pearl,.047)
   if(i%2===1)bush(u,.247,-11.913,.659)
  }
  for(let h of [.169,.687])cord([side*2.623,h,-11.491],[side*13.402,h,-11.491],.067,pearl)
  // Stone gate piers with carved fluting and sculptural wings, not characters.
  const sx=side*1.767
  for(let [y,r,h,d,c] of [[-.05,.587,.268,.533,0x888289],[.174,.513,.172,.434,0xf2e0c4],[.336,.399,2.25,.349,0xc7b5a0],[2.58,.425,.198,.519,0x96857f],[2.754,.533,.224,.527,stone],[2.941,.438,.273,.362,honey]]){
   cyl(sx,y,-10.07,r,h,c,0,d,8)
  }
  for(let k=0;k<8;k++){
   let a=k*PI/4
   box(sx+.36*sin(a),1.44,-10.07+.36*cos(a),.152,1.985,.076,0xe9d8ba,[0,a,0])
  }
  for(let k=0;k<3;k++){
   let X=sx+side*(.488+.162*k)
   cut([[0,-.73],[.19*side,-.45],[.225*side,.196],[.149*side,.691],[-.137*side,.381],[-.14*side,-.497]],k%2?0xc5bec3:0xfff9e7,X,3.13-k*.427,-10.169,.299,.061,[0,0,-side*(.32+.223*k)])
  }
  bead(sx,3.258,-10.047,.321,.34,.321,gilt,5);shade(sx,-10.07,.889,.834,.797)
  block(sx,-10.063,.598)
  if(side<0)tree(-12.17,2.267,6.197)
  else tree(10.669,3.124,6.957)
  for(let k=0;k<17;k++){
   let u=side*r(2.93,9.57),w=r(4.941,5.67)
   spray(u,.187,w,r(.094,.196),pick([white,coral,cream,gold]),1)
   for(let h=0;h<3;h++)spray(u+r(-.081,.081),.101,w,.12,0x529528,5)
  }
 }
 // The welcoming banner follows the light and stays readable up close.
 const plaque=[[-1.88,-.277],[-1.68,.46],[-.594,.623],[0,.773],[.594,.623],[1.68,.46],[1.88,-.277],[1.26,-.164],[0,-.113],[-1.26,-.164]]
 cut(plaque,oak,0,3.249,-10.111,.37,.052)
 cut(plaque.map(([a,b])=>[a*.977,b*.877]),gilt,0,3.267,-9.685,.074,.043,null,5)
 cut(plaque.map(([a,b])=>[a*.918,b*.739]),0x277c53,0,3.304,-9.56,.069,.032)
 inscription(0,3.469,-9.446,2.876,.762,'拉姆学院','#fffbdd','#1a4b33')
 bookIcon(0,4.105,-9.521,.656)
 for(let side of [-1,1])star(side*1.475,3.426,-9.451,.158,gold,5)
 for(let i=0;i<5;i++){
  let X=-2.727-i*.343,Y=4.481+.58*sin(i*2.33),W=-9.101+i*.219
  orb(X,Y,W,.326,.417,.328,[0xee440d,0xffc506,0x28a0ea,0x08ad73,0xf8aa19][i])
  bead(X-.088,Y+.166,W+.268,.069,.097,.027,0xffeed6)
  curve([[X,Y-.41,W],[X-.137,Y-1.26,W-.19],[-2.25,.543,-9.64]],.012,.012,chalk,11,5)
 }
 pennants(v(-7.43,5.628,-3.06),v(-1.492,3.885,-10.11),.947,10)
 pennants(v(8.524,5.742,-6.612),v(10.671,6.129,3.124),1.459,12)
 // Rounded orchard canopies break up the distant conifer silhouette.
 for(let [u,w,h] of [[-13.438,-4.258,6.537],[-6.892,-14.642,4.2],[-3.917,-17.46,5.184],[6.013,-16.526,5.36],[13.846,-3.479,5.5]]){
  cyl(u,-.133,w,.434,h,0x854833,0,.237,9)
  for(let i=0;i<4;i++){
   let a=PI*i*.5,X=u+1.533*sin(a),Z=w+1.69*cos(a),Y=h+.731*sin(i*4.041)
   cord([u,h*.47,w],[X,Y,Z],.155,bark)
   puff(X,Y,Z,2.081,1.841,2.038,i%2?0x5da446:0x79bb3e,.49)
  }
  puff(u,h+1.4,w,2.827,1.723,2.164,0x92bd3d,.62)
 }
 // Outdoor classroom. The rows retain their old circular collision bounds.
 function pencil(x,y,z,len,s,c,both){
  const q=(u,h,w)=>v(x+u,y+h,z+w)
  let b=len*.5
  pole(q(-b,0,0),q(b,0,0),s,s,c,8)
  for(let side of [-1,1]){
   if(side>0||both){
    pole(q(side*b,0,0),q(side*(b+s*1.588),0,0),s,s*.314,0xffdf9a,8)
    pole(q(side*(b+s*1.54),0,0),q(side*(b+s*2.27),0,0),s*.345,s*.034,ink,8)
   }else{
    pole(q(-b-s*.28,0,0),q(-b+s*.37,0,0),s*1.061,s*1.061,brass,10,5)
    pole(q(-b-s*1.14,0,0),q(-b-s*.28,0,0),s,s,0xed6026,10)
   }
  }
  box(x,y+s*.842,z+s*.307,len*.812,s*.091,s*.391,flax,[.398,0,0])
 }
 for(let i=0;i<3;i++){
  let w=-.36+i*1.86,u=-5.527
  shade(u,w,1.936,1.163,.781)
  for(let side of [-1,1]){
   let p=u+side*.898
   box(p,.46,w,.171,.878,.509,oak)
   box(p,.086,w,.352,.142,.713,honey)
   box(p,.732,w,.318,.128,.809,flax)
   bead(p,.644,w+.27,.053,.057,.041,gilt,5)
  }
  box(u,.299,w,1.849,.104,.116,walnut)
  if(i===2){
   pencil(u,.857,w,2.333,.224,0x288aff,true)
   for(let side of [-1,1])box(u+side*.781,.632,w,.252,.248,.709,oak)
  }else{
   for(let j=-1;j<=1;j++)box(u,.849,w+.282*j,2.269,.133,.267,j?honey:0xdf9851,null,6)
   // Small upholstered stools tucked inside the existing desk blockers.
   for(let side of [-1,1]){
    let a=u+side*.576,b=w+.574
    let palette=[0x269eae,0xf7b638,0xe55658,0x43ac74]
    for(let t=0;t<3;t++){
     let k=t*tau/3
     pole(v(a+.208*sin(k),.029,b+.208*cos(k)),v(a+.139*sin(k),.448,b+.139*cos(k)),.054,.039,oak,7,6)
    }
    cyl(a,.396,b,.268,.089,honey,6,.274,14)
    bead(a,.489,b,.283,.071,.282,palette[2*i+(side>0?1:0)],7)
    rim(a,.492,b,.271,.016,flax)
    shade(a,b,.468,.438,.694)
   }
   for(let k=0;k<i+2;k++){
    let a=.137*sin(k*9),b=1.009+k*.125
    for(let side of [-1,1])box(u+.636,b+side*.052,w,.579,.022,.423,[claret,sea,azure][k],[0,a,0])
    box(u+.636,b,w,.564,.094,.404,chalk,[0,a,0])
   }
   box(u-.21,.934,w,.788,.022,.521,pearl,[0,.11,0])
   for(let j=0;j<4;j++)box(u-.22,.948,w-.108+j*.051,.457,.008,.009,0x987a63,[0,.11,0])
   if(i===1){
    // A miniature model for flight class: glider, folded paper and chalk.
    let X=u+.153,Z=w+.183
    for(let j of [-1,1])cut([[0,.06],[.041,.013],[j*.251,.128],[j*.283,.183],[j*.162,.202],[j*.037,.171]],j===1?0x36a69b:0xffba37,X,1.02,Z,.113,.016,[0,.259,.137])
    sprout(X,1.137,Z+.051,.235)
    cyl(X,.926,Z,.178,.073,honey,0,.186,12)
   }
   pencil(u-.316,.973,w+.195,.547,.024,red,false)
   cyl(u-.908,.914,w-.11,.118,.168,marine,0,.119,10)
   cyl(u-.908,1.087,w-.11,.089,.05,gilt)
   curve([[u-.906,1.12,w-.11],[u-.943,1.28,w],[u-.836,1.49,w+.09]],.011,.009,walnut,8,4)
   bead(u-.876,1.36,w+.026,.054,.137,.033,0xfaefd4,0,[0,0,-.482])
  }
  block(u,w,1.38)
 }
 // One student's nature journal left open across the front of the desk.
 // Each page curls away from a bound gutter; its rules, leaf study and
 // stitched edge follow the same surface instead of floating at constant Y.
 function fieldBook(u,w){
  const t=.586,Y=.947
  function page(side,s,b,h=0){
   const curl=.084*sin(s*PI*.9)+.066*pow(s,6)+.051*b*s
   return v(u+side*.692*s,Y+.611*b+curl+h,w-.457*b+.228*curl+h*.971)
  }
  for(let side of [-1,1]){
   for(let j of [-1,0]){
    const g=new T.PlaneGeometry(1,1,10,4),p=g.attributes.position
    for(let k=0;k<=4;k++)for(let i=0;i<=10;i++){
     const s=i*.1,b=k/4
     const point=page(side,s*(1-.041*j),b*(1-.047*j)+.024*j,j*.046)
     p.setXYZ(k*11+i,...point.toArray())
    }
    g.computeVertexNormals()
    geom(g,v(),unit,(_,n,i)=>j?col(0xa03215):mix(0xdc9c53,0xfff4b8,sm((i%11)/2.5)),null,j?7:0)
   }
   for(let j=0;j<6;j++){
    if(side===1&&j>=2)continue
    let guide=[]
    for(let k=0;k<=8;k++)guide.push(page(side,.136+k*(j===5?.061:.091),.119+.144*j,.008))
    curve(guide,j===5?.017:.009,.009,j===5?0xc45823:0x916044,9,4)
   }
   for(let j of [0,1]){
    let row=[]
    for(let k=0;k<=10;k++)row.push(page(side,k/10,j,-.016))
    curve(row,.023,.022,0xf2cb75,10,5)
   }
  }
  // Pressed herb specimen with side veins, held by two little tabs.
  curve([page(1,.372,.429,.013),page(1,.521,.616,.013),page(1,.433,.842,.013)],.014,.009,0x2f762f,7,5)
  for(let k=0;k<3;k++){
   const q=page(1,[.337,.651,.351][k],.557+.133*k,.024)
   bead(...q.toArray(),.139,.057,.029,k===1?0x388233:0x8cb527,0,[0,0,k===1?.559:-.436])
  }
  for(let j=0;j<4;j++){
   geom(new T.TorusGeometry(.044,.011,5,12),page(1,0,.127+j*.244,.023),unit,brass,[.971,0,0],5)
  }
  for(let side of [-1,1]){
   const q=page(side,.71,.78,-.045)
   pole(q,v(q.x,.893,w-.473),.041,.049,oak,6,6)
  }
 }
 fieldBook(-5.89,1.791)
 // A noticeboard in illustrated, individual boards rather than one flat plane.
 function notice(){
  let u=6.77,w=.84
  for(let j of [-1,1]){
   const X=u+j*.949
   cyl(X,-.058,w,.094,2.597,oak,0,.086,9)
   cyl(X,0,w,.159,.256,walnut)
   bead(X,2.53,w,.151,.153,.14,gilt,5)
  }
  for(let i=0;i<7;i++)box(u,.861+.204*i,w,2.268,.2,.156,i%2?0xd89454:0xcd7c39,null,6)
  for(let X of [u-1.102,u+1.102])box(X,1.472,w+.014,.123,1.524,.251,walnut)
  for(let h of [.776,2.175])box(u,h,w+.026,2.462,.135,.263,oak)
  for(let i=-8;i<=8;i++){
   let X=u+i*.151,Y=2.435-.023*abs(i)
   box(X,Y,w,.164,.113,.677,i%2?0xc5460a:0xdc621d,[0,0,-.135*Math.sign(i)])
   bead(X,Y-.041,w+.347,.088,.081,.068,flax)
  }
  for(let i=-7;i<=7;i++)bead(u+i*.154,2.158,w+.177,.049,.049,.048,[0xf58b22,0xf4df32,0x7ccfea][(i+9)%3],2)
  box(u,1.565,w+.133,1.985,.948,.097,marine,null,6)
  box(u,1.562,w+.188,1.902,.868,.039,0x1b6559)
  inscription(u,1.734,w+.219,1.807,.471,'拉姆开学啦','#fff1bd','#17422b')
  // One chalk atlas, painted on entry; its four courses dissolve at the
  // same speed as the sky. It is attached to the board, not the viewport.
  const board=tex(512,544,(g,W,H)=>{
   g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
   g.font='900 100px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
   for(let [i,name] of ['飞行课','放学啦','观星课','早读课'].entries()){
    const h=68+136*i
    g.strokeStyle='#17422b';g.lineWidth=9;g.strokeText(name,256,h,478)
    g.fillStyle=['#fbffbb','#ffcf71','#abfaff','#d2ff95'][i];g.fillText(name,256,h,478)
   }
  })
  board.anisotropy=4
  const period=draw(new T.PlaneGeometry(1.368,.354),`
   varying vec2 U;varying vec3 W;
   void main(){U=uv;W=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
   varying vec2 U;varying vec3 W;uniform sampler2D lessons;
   void main(){
    vec2 q=vec2(U.x,.004+.242*U.y);
    float day=max(0.,1.-dusk-night-dawn);
    vec4 c=texture2D(lessons,q+vec2(0.,.75))*day+texture2D(lessons,q+vec2(0.,.5))*dusk
          +texture2D(lessons,q+vec2(0.,.25))*night+texture2D(lessons,q)*dawn;
    if(c.a<.025)discard;
    gl_FragColor=vec4(atmosphere(c.rgb,W),c.a);
   }`,{lessons:{value:board}},{transparent:true,depthWrite:false,side:T.FrontSide})
  period.position.set(u,1.34,w+.247);period.name='academy-lesson'
  period.material.addEventListener('dispose',()=>board.dispose())

  for(let j of [-1,1]){
   star(u+.621*j,1.326,w+.214,.088,0xffed86,5)
   inkLine([[u+j*.145,1.322,w+.22],[u+j*.32,1.256,w+.22],[u+j*.494,1.319,w+.22]],0xf7dfb0,.013)
  }
  // A rolled paper glider on the ledge beside the lesson schedule.
  for(let j of [-1,1]){
   const triangle=new T.BufferGeometry()
   attr(triangle,'position',[u-.693,.996,w+.201,u-.343,1.06,w+.202+j*.191,u-.251,1.092,w+.208],3)
   triangle.computeVertexNormals()
   geom(triangle,v(),unit,j>0?0xf1eed6:0xafdfce)
  }
  box(u,.966,w+.147,2.156,.097,.427,oak,null,6)
  for(let k=0;k<3;k++)box(u-.622+k*.119,1.049,w+.173,.063,.063,.228,[pearl,gold,blue][k],[0,.198*k,0])
  // Thumbtacks, spare chalk, a cork eraser and the drawer runners.
  for(let side of [-1,1]){
   for(let h of [1.165,1.938])bead(u+side*.881,h,w+.217,.043,.042,.037,brass,5)
   beam(v(u+side*.876,.952,w+.257),v(u+side*.873,.681,w),.075,.067,oak)
  }
  box(u+.603,1.065,w+.177,.419,.089,.238,claret,null,7)
  box(u+.603,1.131,w+.177,.398,.055,.215,sand,null,6)
  bookIcon(u,2.55,w+.314,.516)
  shade(u,w,2.191,.76,.889);block(u,w,1.255)
 }
 notice()
 // A thick, buckled sketchbook, propelling pencil and marked maple ruler.
 // They nest against the earth bank, behind the schoolyard collision edge.
 function studyKit(){
  const u=8.29,w=-3.29
  function pencilPost(X,Z,h,R,tilt,c){
   const q=(y,f=0,d=0)=>v(X+sin(tilt)*y+cos(tilt)*f,cos(tilt)*y-sin(tilt)*f,Z+d)
   const shell=(a,b,r,g,h,t=0,s=8)=>pole(q(a),q(b),r*R,g*R,h,s,t)
   shell(-.34,.371,.971,.98,claret)
   shell(.371,.847,1.04,1.041,brass,5,14)
   for(let t of [.41,.47,.718,.812])shell(t,t+.047,1.065,1.068,t>.69?0xffe33d:0xad6920,0,14)
   shell(.819,h,1,1,c)
   shell(h,h+1.694*R,1,.276,0xffe498)
   shell(h+1.665*R,h+2.419*R,.291,.053,ink)
   // The flats are burnished on the side the light catches.
   for(let k of [-1,1]){
    pole(q(.832,k*.329*R,.927*R),q(h,k*.329*R,.927*R),.013,.014,k===1?0xffdc57:0xfff28e,4)
   }
   for(let j=0;j<3;j++){
    let p=q(h-.37-.29*j,0,R)
    star(...p.toArray(),.112,0xffeb8d)
   }
   shade(X,Z,.658,.58,.81)
  }
  // Giant school pencil and the paired ruler are visible even when the
  // timetable is seen edge-on and the actual writing is unreadable.
  pencilPost(u-.21,w,4.194,.31,-.176,0xe85c0e)
  pencilPost(u+.053,w-.31,3.732,.244,.035,0x037f99)
  const p=v(10.841,0,-3.568),theta=.284
  const at=(u,h,d)=>v(p.x+cos(theta)*u+sin(theta)*h,cos(theta)*h-sin(theta)*u,p.z+d)
  const slat=(u,h,d,w,b,l,c,t=0)=>geom(cube,at(u,h,d),v(w,b,l),c,[0,0,-theta],t)
  slat(0,2.011,0,.711,4.651,.215,0xe9a839,6)
  slat(-.292,2.074,.111,.032,4.465,.04,0xffdf83)
  for(let k=0;k<42;k++){
   const width=k%5===0?.369:k%2?.13:.226
   slat(.344-width/2,.116+k*.097,.12,width,.027,.024,0x965427)
  }
  disk(...at(0,4.181,.11).toArray(),.097,.028,walnut)
  // A little stack of paw-worn primers. Chamfered leaves, individually
  // curved spines and an inset strip of gold on the covers catch side light.
  function volume(X,Y,Z,L,D,H,c,a){
   const pt=(u,h,w)=>v(X+cos(a)*u+sin(a)*w,h+Y,Z+cos(a)*w-sin(a)*u)
   const slab=(u,h,w,b,t,d,c)=>box(...pt(u,h,w).toArray(),b,t,d,c,[0,a,0])
   slab(0,0,0,L-.106,H-.08,D-.08,0xffe7ae)
   for(let j of [-1,1])slab(0,j*H*.5,0,L,.084,D,c)
   const spine=(u,t,r,c)=>pole(pt(u,0,D*.46),pt(t,0,D*.46),r,r,c,16)
   spine(-L*.498,L*.498,H*.54,c)
   for(let side of [-1,1]){
    for(let k=0;k<2;k++){
     const n=side*(L*.374+.084*k)
     spine(n-.019,n+.019,.56*H,flax)
    }
   }
   slab(0,.01,D*.47+H*.541,.706,.217,.041,flax)
   slab(0,.01,D*.47+H*.541+.023,.632,.159,.016,walnut)
   for(let k=-2;k<=2;k++)slab(k*.104,0,D*.47+H*.541+.036,.054,.055+.041*cos(k*1.7),.014,pearl)
  }
  volume(u-.014,.236,w+.093,1.915,1.29,.394,0xb5380e,.074)
  volume(u+.095,.639,w+.052,1.876,1.29,.319,0x197785,-.123)
  volume(u-.241,1.008,w+.061,1.593,1.319,.304,0x28734f,.056)
  shade(u,w+.411,1.537,.827,.78)
 }
 studyKit()
 for(let i=0;i<34;i++){
  let W=9.261-i*.389,U=.83+2.073*sin(.39*(4-W))
  geom(pebble,v(U,.011,W),v(r(.5,.944),.091,r(.278,.521)),pick([0xe8b971,0xf7d58a,0xf4cc8e]),[0,r(-.44,.36),0],1)
  shade(U,W,.846,.437,.42)
 }
 for(let i=0;i<11;i++){
  let w=-4.659-i*.439,u=.234*sin(i*.76)
  box(u,.027,w,1.454+.131*cos(i*1.871),.083,.294,i%2?sand:0xe4b166,[0,.048*sin(i*1.6),0],6)
  shade(u,w,.939,.28,.39)
 }
 action('拨动风车',4.9,7.23,-2.94,'fan',()=>{boost=time.value+8;chime([392,523,659,784],.63)},2.24)
 action('翻开校史',6.77,1.46,.84,'read',memory,1.22)
 action('点亮星球',X,2.37,Z,'globe',()=>{lit=time.value+6;burst(X,3.56,Z,160,2.86);chime([392,494,588,782],.68)},1.61)
 way(5,0,2.33,-10);way(0,x,1.72,-3.25)
}
