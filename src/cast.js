// Original pocket-sized residents. All shapes, lines and poses are local to
// this project; a scene takes one indexed character draw and no asset requests.
function addResidents(i){
 // x, z, ground, opening angle, scale, coat, hat, accent, name, greeting.
 const [X,Z,Y,turn,S,fur,felt,ribbon,who,line]=[
  [3.53,-6.053,.024,-.45,1.02,0xc27c55,0x398fb5,0xffb63b,'信差·杏仁','你在喷泉边等人吗？我刚送完一封只写着「老地方见」的信。'],
  [1.36,-5.82,.04,-.38,1.01,0xd78b71,0xb54432,0xffca62,'司钟人·绒绒','听，钟响第三下，彩窗里的星星就落在红毯上了。'],
  [2.87,-5.32,.025,-.45,1,0xc2826c,0x216d8b,0xf4b63b,'小裁缝·棉桃','试试这卷金线？把太阳缝进领口，下雨天也能带着它。'],
  [1.39,-5.313,.02,-.16,1.04,0x7398b7,0x388cba,0xff8456,'领滑员·雪糕','滑到那棵歪歪的雪松就停一停，能看到下一班缆车。'],
  [-1.27,-.04,0,.31,1,0x686d78,0x318b78,0xf9ca63,'采光员·小烛','别怕，树影里一眨一眨的，是萤火草在跟你打招呼。'],
  [-1.39,4.38,H(-1.39,4.38)-.012,.29,1,0xca795e,0x3cb19b,0xff985f,'花种邮差·芽芽','风铃一响，花就要寄信了。你想把春天捎给谁？'],
  [-.9,-.38,.43,.17,1,0xb97a54,0x3c91bb,0xff765c,'摆渡人·小篙','很久以前，大家从黑森林来到湖边。今晚也给晚归的船留盏灯吧。'],
  [.46,-.63,.03,-.31,1.05,0xa76858,0x546da4,0xf57b52,'见习哨兵·栗米','把小旗挂高一点，过桥的伙伴就知道我在这儿等他们。'],
  [-3.06,2.2,.04,.4,.96,0x97665d,0x5769b1,0xffb743,'值日生·米粒','今天拉姆上课，我来给它记笔记。第一行写的是「抬头看星星」。']
 ][i]
 // Noon lines are the original local greetings. The other three are rooted
 // in what each host was doing at this very spot earlier or later in the day.
 const [evening,afterDark,morning]=[
  ['还有一封信。说好在喷泉边见的人，终于来啦。','信箱已经空了。只有喷泉还在给夜班的我鼓掌。','嘘，今天的第一封信，收件人写的是「第一个路过的朋友」。'],
  ['最后一块金光爬上了台阶。听，快到敲晚钟的时候了。','今晚我轻轻敲，免得把书架上打盹的故事吵醒。','你比晨钟还早。来，帮我数数彩窗上的星星。'],
  ['店猫把最后一团毛线拖到门口，看来它也想收摊。','橱窗里的灯还亮着。我在给一件小外套补最后一颗扣子。','我刚把布料搬出来，阳光一照，才发现两块蓝不一样。'],
  ['认准回去的雪道，等山影盖过屋顶，我们就收板。','你听，雪落在帽檐上，一粒一粒的。','刚铺好的雪还没人踩。第一条弧线，留给你。'],
  ['天一暗，藏在叶子里的小灯就轮到自己发光了。','先别出声。桥那头亮了一点，又亮了一点，看见了吗？','露水还挂在绳子上，过桥时，袖口可得卷高一点。'],
  ['收种子的时候到了。你帮我扶好袋口，别让风抢先了。','白天忙着看花，到了晚上，才听得见屋檐下的风铃。','小路上的草尖都是露水。第一阵风一来，鞋子就湿啦。'],
  ['把缆绳绕好，灯塔就快接过太阳的班了。','岸上那盏灯是给船的。水里那一盏，大概是给鱼的。','我把钓竿摆好了。你来得早，最靠水的位子还空着。'],
  ['换岗前，得再检查一遍桥绳。你听，铁闸那边有回声。','今夜我值守。等你回来，记得在桥头挥挥手。','布告刚贴好，浆糊还没干。先别碰右下角。'],
  ['都放学了，我还没等到那架纸飞机落地。','课本上画的星星只有五个角，天上的可数不清。','我来开窗透透气。别急，第一节课还没打铃。']
 ][i]
 const greeting=[line,evening,afterDark,morning]
 const start=P.length/3,startI=I.length
 const milk=0xfff1ce,biscuit=0xffda99,gild=0xffbe43,berry=0xf26570,ink=0x422643,sole=0x884945
 const dark=h=>mix(h,ink,.33),lit=h=>mix(h,0xfff3d8,.33)
 // Bone number 0 lower body; 1 head; 2 blinking eye; 3 clapper;
 // 4 floating seed; 5 pupil in seed; 6 greeting hand.
 let bone=0
 const frame=(a,b,c)=>[b,c,a,'YXZ']
 const smoothBall=new T.SphereGeometry(1,24,16),tiny=new T.SphereGeometry(1,8,6)
 const egg=(x,y,z,w,h,d,c,a=0,b=0,l=0)=>geom(max(w,h,d)>.285?smoothBall:max(w,h,d)<.043?tiny:ball,v(x,y,z),v(w,h,d),c,frame(a,b,l),bone)
 const bar=(x,y,z,w,h,d,c,a=0,b=0,l=0)=>geom(cube,v(x,y,z),v(w,h,d),c,frame(a,b,l),bone)
 const pipe=(a,b,r,s,c,n=12)=>pole(v(...a),v(...b),r,s,c,n,bone)
 const stitch=(points,s,c,n=10)=>{
  const w=new T.CatmullRomCurve3(points.map(p=>v(...p)))
  geom(new T.TubeGeometry(w,n,s,6,false),v(),unit,c,null,bone)
 }
 const ring=(x,y,z,r,w,c,stretch=1,pitch=0,tilt=0)=>geom(new T.TorusGeometry(r,w,7,28),v(x,y,z),v(1,stretch,1),c,frame(tilt,pitch,0),bone)
 const rosette=(x,y,z,s,c,n=5)=>{
  for(let j=0;j<n;j++){
   let a=tau*j/n
   egg(x+.55*s*sin(a),y+.55*s*cos(a),z,.375*s,.53*s,.23*s,c,-a)
  }
  egg(x,y,z+.18*s,.4*s,.38*s,.25*s,gild)
 }
 const glow=(x,y,z,s,col=milk)=>{
  const sh=new T.Shape()
  for(let j=0;j<8;j++){
   const a=j*PI/4,len=j%2?.4:1
   sh[j?'lineTo':'moveTo'](len*sin(a),len*cos(a))
  }
  sh.closePath()
  geom(new T.ExtrudeGeometry(sh,{depth:.15,bevelEnabled:false}),v(x,y,z),v(.84*s,s,s),col,null,bone)
 }
 // Soft clogs with contrast welts, a little overcoat, and a canvas satchel.
 for(const j of [-1,1]){
  egg(.142*j,.21,.005,.103,.134,.103,fur)
  egg(.158*j,.059,.052,.143,.058,.176,sole,0,0,j*.16)
  egg(.158*j,.091,.058,.148,.061,.184,milk,0,0,j*.16)
  egg(.157*j,.133,.055,.145,.084,.189,dark(felt),0,0,j*.16)
  egg(.177*j,.145,.209,.082,.035,.034,lit(felt))
 }
 egg(0,.472,-.237,.268,.267,.126,0xb06544)
 egg(0,.531,-.28,.252,.176,.118,0xf2ac58)
 bar(0,.442,-.399,.061,.089,.021,gild)
 egg(0,.465,.0,.326,.323,.254,felt)
 egg(0,.32,0,.3,.112,.239,dark(felt))
 egg(0,.414,.138,.217,.167,.134,lit(felt))
 for(let j of [-1,1]){
  egg(.18*j,.557,.147,.05,.136,.037,dark(felt),.31*j)
  egg(.154*j,.501,.224,.029,.03,.026,gild)
 }
 // Neckerchief: two little envelope folds, a knot and separate tails.
 egg(0,.657,.017,.347,.118,.264,dark(ribbon))
 egg(0,.693,.038,.35,.114,.266,ribbon)
 egg(-.068,.573,.275,.047,.141,.027,ribbon,-.5)
 egg(.066,.601,.276,.061,.114,.029,ribbon,.72)
 egg(0,.648,.298,.065,.066,.043,lit(ribbon))
 const reading=i===8||i===2, waving=i===5||i===0||i===1
 for(let j of [-1,1]){
  let wave=j===1&&waving
  bone=wave?6:0
  let x=j*(reading?.254:wave?.485:.372),y=reading?.51:wave?.72:.417,z=reading?.349:wave?.324:.136
  pipe([j*.235,.591,.045],[x,y,z],.115,.093,felt)
  egg(x,y,z,.102,.098,.092,dark(ribbon))
  egg(x+j*.011,y+(wave?.056:reading?0:-.04),z+.042,.108,.118,.095,milk,wave?-.35:.42*j)
  egg(x-j*.069,y+(wave?.07:.013),z+.106,.047,.058,.045,biscuit,.31*j)
  if(wave){
   egg(x+.022,y+.066,z+.128,.047,.047,.018,0xf8a18a)
   for(let t=-1;t<=1;t++)egg(x+t*.038,y+.119+.018*cos(t*1.68),z+.113,.017,.021,.014,0xf8a18a)
  }
 }
 bone=0
 if(i===8){
  for(let j of [-1,1]){
   bar(.103*j,.543,.394,.217,.236,.037,0xbb5c47,0,-.19,.19*j)
   bar(.103*j,.549,.415,.196,.213,.021,milk,0,-.19,.19*j)
   for(let k=-1;k<2;k++)bar(.106*j,.538+k*.038,.428-k*.007,.115-.021*k,.009,.012,k?0xc69168:0x6098a8,0,-.19,.19*j)
  }
  bar(.006,.444,.451,.027,.1,.01,ribbon)
 }else if(i===2){
  for(let h of [.379,.648])pipe([0,h,.372],[0,h+.024,.372],.147,.147,0xffce68,20)
  pipe([0,.401,.372],[0,.65,.372],.118,.118,ribbon,20)
  for(let j=0;j<4;j++)ring(0,.442+.052*j,.372,.121,.009,lit(ribbon),1,PI/2)
 }else if(i===4||i===7){
  // Carried firefly lantern, not a point light: one warm interior and a loop.
  ring(-.401,.359,.213,.08,.012,gild,1.09)
  egg(-.401,.231,.213,.113,.119,.112,0xffe283)
  for(let j of [-1,1])egg(-.401,.231+j*.102,.213,.116,.041,.114,gild)
 }else if(i===3){
  for(let j of [-1,1]){
   pipe([j*.37,.56,.24],[j*.496,.055,.331],.018,.012,0x334673)
   egg(j*.48,.108,.322,.07,.021,.067,ribbon)
   egg(j*.37,.565,.241,.035,.071,.036,gild,.2*j)
  }
 }else if(i===6){
  ring(0,.446,.287,.14,.045,milk)
  for(let j=0;j<4;j++)egg(.14*cos(j*PI/2),.446+.14*sin(j*PI/2),.288,.046,.047,.048,ribbon)
 }else{
  bar(-.263,.391,.249,.23,.153,.023,milk,-.21)
  stitch([[-.374,.485,.261],[-.264,.386,.267],[-.141,.434,.264]],.008,0xe59e67,6)
  egg(-.26,.398,.27,.027,.027,.015,berry)
 }
 bone=1
 // Single continuous pear-shaped head. The short lower muzzle is separate so
 // its edge is still legible from 3/4 and when walking behind the character.
 const shell=smoothBall.clone(),a=shell.attributes.position
 for(let n=0;n<a.count;n++){
  let x=a.getX(n),y=a.getY(n),z=a.getZ(n)
  a.setXYZ(n,x*(1-.11*y),y,z*(1-.09*y))
 }
 shell.computeVertexNormals()
 geom(shell,v(0,1.048,-.007),v(.472,.413,.395),(_,n,j)=>mix(fur,lit(fur),.08+.26*sm(a.getY(j)+.2)),null,bone)
 for(let j of [-1,1]){
  egg(j*.419,1.144,-.043,.103,.128,.085,fur,-.37*j)
  egg(j*.449,1.15,.006,.063,.085,.041,0xffaa91,-.41*j)
  egg(j*.158,1.037,.214,.243,.247,.185,milk,.15*j)
 }
 egg(0,.898,.255,.246,.145,.149,milk)
 for(let j of [-1,1]){
  egg(j*.282,.978,.367,.061,.031,.016,0xff9f8e,-.17*j,0,.31*j)
  for(let k of [-1,1])egg(j*.28+k*.014,.984,.383-.004*j*k,.006,.011,.006,0xffdcc6,-.26)
  stitch([[j*.14,1.238,.33],[j*.177,1.25,.31],[j*.208,1.243,.306]],.011,dark(fur),6)
  if(i===1||i===2&&j===-1){
   // Upturned eyes for the bell keeper, a wink at the tailor's window.
   stitch([[j*.084,1.06,.405],[j*.109,1.115,.402],[j*.165,1.136,.387],[j*.213,1.111,.379],[j*.234,1.075,.377]],.021,ink,12)
   stitch([[j*.212,1.114,.38],[j*.239,1.122,.378],[j*.261,1.145,.372]],.009,ink,6)
   continue
  }
  bone=2
  egg(j*.154,1.086,.38,.077,.108,.036,0x423239)
  egg(j*.154,1.083,.391,.069,.096,.033,0x262435)
  egg(j*.154,1.032,.414,.042,.026,.009,0x975960)
  egg(j*.154-.019,1.125,.42,.02,.024,.011,0xfff7e7)
  egg(j*.154+.024,1.053,.42,.008,.009,.007,0xffe9d5)
  bone=1
 }
 // A rounded strawberry-pink triangular nose and the two dimples of a smile.
 egg(0,1.009,.401,.117,.077,.084,0xe2515d)
 egg(0,1.024,.408,.115,.068,.08,berry)
 egg(-.033,1.055,.474,.027,.013,.008,0xffbbac,.26)
 if(i===1||i===3||i===7){
  egg(0,.912,.403,.067,.047,.016,ink)
  egg(0,.894,.414,.046,.022,.009,berry)
 }else if(i===2||i===6||i===8){
  stitch([[-.06,.92,.407],[0,.897,.409],[.064,.926,.404]],.01,ink,10)
 }else stitch([[-.086,.93,.398],[-.06,.905,.4],[0,.924,.411],[.054,.905,.403],[.085,.932,.398]],.009,ink,14)
 // Above the ears the silhouettes diverge: each trade has a different hat.
 if(i===3){
  egg(0,1.315,-.027,.442,.246,.397,felt)
  egg(0,1.335,-.008,.476,.131,.41,ribbon)
  egg(.015,1.577,-.061,.118,.115,.114,milk)
  for(let j of [-1,1]){
   egg(j*.146,1.326,.336,.157,.095,.05,ink,.1*j,0,.32*j)
   egg(j*.146,1.329,.35,.141,.079,.046,0x7bdbe8,.1*j,0,.32*j)
   egg(j*.144,1.348,.392,.044,.011,.009,milk,.37)
   egg(j*.449,1.13,0,.092,.135,.138,ribbon)
   rosette(j*.456,1.135,.112,.066,milk,6)
  }
 }else if(i===1){
  egg(0,1.382,-.043,.327,.175,.27,felt)
  for(let j of [-1,1])egg(.276*j,1.34,-.067,.135,.174,.131,ribbon,-.27*j)
  ring(0,1.485,0,.138,.026,gild,1,PI/2)
  for(let j=-1;j<=1;j++){
   pipe([j*.099,1.474,.099],[j*.164,1.656-.051*abs(j),.11],.058,.006,gild)
   egg(j*.164,1.656-.051*abs(j),.11,.029,.031,.028,gild)
  }
  glow(0,1.503,.173,.073,milk)
  rosette(.291,1.313,.206,.121,milk)
 }else if(i===8){
  egg(0,1.348,-.013,.31,.161,.279,felt)
  bar(0,1.471,-.018,.652,.063,.652,felt,-.057,0,PI*.25)
  bar(0,1.496,-.017,.641,.027,.64,lit(felt),-.057,0,PI*.25)
  egg(0,1.518,-.019,.037,.028,.036,gild)
  stitch([[0,1.525,0],[.409,1.504,.011],[.447,1.341,.03],[.467,1.268,.04]],.011,ribbon)
  pipe([.467,1.268,.042],[.473,1.171,.048],.023,.049,ribbon)
  for(let j of [-1,1])ring(j*.154,1.086,.429,.119,.012,dark(felt),1.07)
  bar(0,1.117,.431,.086,.014,.013,dark(felt))
 }else if(i===4||i===6){
  const h=i===4?felt:0xf4c268
  egg(-.007,1.329,-.039,.576,.084,.48,h,.024)
  egg(0,1.397,-.041,.355,.19,.337,h)
  egg(0,1.378,-.041,.376,.066,.354,i===4?gild:felt)
  if(i===4){
   for(let k of [-1,1])egg(.134*k,1.607,.03,.077,.186,.049,k<0?0x82cf7f:0xb8dd59,-.988*k,-.17)
   egg(-.01,1.611,-.01,.038,.041,.039,ribbon)
   glow(.25,1.405,.311,.063,milk)
  }else{
   for(let j=0;j<3;j++)ring(0,1.401+.049*j,-.043,.349-j*.029,.008,0xd69948,.934,PI/2)
   rosette(-.262,1.401,.275,.086,ribbon,6)
  }
 }else if(i===7||i===0){
  egg(0,1.36,0,.454,.161,.389,felt)
  egg(0,1.294,.02,.433,.069,.404,dark(felt))
  egg(0,1.263,.261,.389,.041,.254,felt,.009,.02)
  egg(0,1.303,.014,.437,.026,.413,ribbon)
  egg(0,1.393,.364,.101,.101,.034,gild)
  glow(0,1.393,.401,.073,milk)
  if(i===7){
   egg(-.084,1.583,-.127,.096,.204,.057,ribbon,.69,.1)
   egg(-.158,1.633,-.12,.057,.119,.049,lit(ribbon),1.13,.11)
  }else{
   for(let j of [-1,1])for(let k=0;k<3;k++)egg(j*(.48-.027*k),1.392-.037*k,0,.038,.144-.012*k,.054,milk,-j*(.92+.24*k))
  }
 }else{
  egg(-.073,1.354,-.029,.46,.184,.394,felt,.137)
  egg(-.055,1.292,.011,.411,.067,.358,dark(felt),.086)
  egg(-.102,1.537,-.021,.056,.076,.044,felt,.11)
  if(i===5){
   egg(.195,1.534,.073,.072,.232,.049,0x8ac64b,-.937,-.17)
   stitch([[.015,1.403,.15],[.114,1.49,.134],[.337,1.62,.104]],.008,0x578c4f)
   rosette(-.256,1.369,.298,.139,milk,6)
   egg(-.363,1.412,.244,.049,.128,.03,0x99d951,.915)
  }else{
   for(let j of [-1,1]){
    egg(.214+.093*j,1.401,.316,.109,.082,.057,ribbon,.23*j)
    egg(.214+.122*j,1.398,.368,.062,.023,.018,dark(ribbon),.24*j)
   }
   egg(.214,1.4,.381,.049,.056,.041,lit(ribbon))
  }
 }
 // A little suspended lantern seed. Two fan wings, asymmetric tassel and
 // curved suspension loop distinguish it from the ground-dwelling cast.
 if(i===5||i===8||i===4){
  bone=4
  const cx=i===5?-.71:.708,cy=1.294,tint=i===5?0xff9257:i===4?0x5be7be:0x90ceff
  for(let j of [-1,1]){
   for(let n=0;n<2;n++)egg(cx+j*(.203-.023*n),cy+.037-.055*n,-.007,.05,.116-.018*n,.038,milk,-j*(.9+n*.49))
  }
  egg(cx,cy,0,.177,.173,.149,tint)
  egg(cx,cy-.003,.084,.149,.119,.086,0xffefb9)
  ring(cx,cy+.194,.008,.062,.013,gild,1.21)
  egg(cx,cy+.142,0,.104,.049,.103,gild)
  for(let j of [-1,1]){
   bone=5
   egg(cx+j*.056,cy,.164,.017,.029,.014,ink)
   bone=4
   egg(cx+j*.085,cy-.03,.15,.023,.013,.009,0xf68f78)
  }
  egg(cx,cy-.022,.17,.015,.01,.011,0xd47447)
  bone=3
  pipe([cx,cy-.134,.002],[cx,cy-.224,.002],.009,.007,0xbe884a)
  glow(cx,cy-.214,.014,.046,gild)
 }
 // Peel this articulated mesh out of the surrounding scenery's staging
 // arrays before the static bake. No per-frame changes to geometry buffers.
 const g=new T.BufferGeometry(),idx=I.slice(startI).map(k=>k-start)
 attr(g,'position',P.slice(start*3),3);attr(g,'normal',N.slice(start*3),3);attr(g,'skin',C.slice(start*4),4)
 g.setIndex(idx);P.length=start*3;N.length=start*3;C.length=start*4;I.length=startI
 const looking={value:0},wake={value:0},quiet={value:reducedMotion.matches?0:1}
 const puppet=draw(g,`
 attribute vec4 skin;
 uniform float looking,awake,playful;
 varying vec3 W,B,paint;varying float lightSeed;
 mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
 void main(){
  vec3 p=position,n=normal;
  float tag=skin.a,t=time*playful;
  float lantern=(region==4.||region==7.)&&distance(position,vec3(-.401,.231,.213))<.15?.39:0.;
  lightSeed=tag>3.5&&tag<4.5?.18:lantern;
  float breath=.013*sin(t*2.71);
  float blink=1.-.91*(1.-smoothstep(.016,.103,abs(mod(t+1.32,4.13)-2.)));
  if(tag>2.5 && tag<5.5){
   if(tag>4.5)p.y=1.294+(p.y-1.294)*blink;
   if(tag<3.5)p.x+=.029*sin(t*4.17);
   p.y+=.073*sin(t*3.02)+.04*awake;
   p.x+=.03*sin(t*1.91);
  }else{
   if(tag>5.5){
    mat2 wave=spin(.42*awake*sin(t*8.71)+.13*sin(t*2.47));
    p.xy=wave*(p.xy-vec2(.257,.594))+vec2(.257,.594);n.xy=wave*n.xy;
   }
   if(tag>.5 && tag<2.5){
    if(tag>1.5)p.y=1.086+(p.y-1.086)*blink;
    mat2 tip=spin(.038*sin(1.97*t)-.065*awake);
    p.xy=tip*(p.xy-vec2(0.,.744))+vec2(0.,.744);n.xy=tip*n.xy;
    mat2 face=spin(-looking-.076*sin(1.23*t));
    p.xz=face*p.xz;n.xz=face*n.xz;
   }
   p.y+=breath*smoothstep(.1,.65,p.y);
  }
  paint=skin.rgb;W=(modelMatrix*vec4(p,1.)).xyz;B=mat3(modelMatrix)*n;
  gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
 }`,`
 varying vec3 W,B,paint;varying float lightSeed;
 void main(){
  vec3 n=normalize(B),eye=normalize(cameraPosition-W);
  // Keep the face readable while the grazing sun and rim follow the sky.
  vec3 key=normalize(.58*daylightKey+vec3(.04,.27,.397));
  float d=dot(n,key);
  float edge=abs(dot(n,eye)),ink=1.-smoothstep(.048,.264,edge);
  // Three hand-picked shadow bands instead of a glossy specular lobe.
  float band=.59+.192*smoothstep(-.49,-.261,d)+.174*smoothstep(-.123,.15,d)+.092*smoothstep(.51,.93,d);
  vec3 tint=mix(vec3(.101,.085,.18),vec3(.009,.003,.003),smoothstep(-.85,.46,d));
  vec3 c=paint*band+tint*(.43+.46*paint);
  c=mix(c,c*vec3(.66,.53,.64)+vec3(.063,.021,.05),ink*.75);
  float cloud=sunOcclusion(W);
  c*=mix(vec3(.821,.858,.95),vec3(1.),cloud);
  c+=vec3(.039,.035,.021)*smoothstep(.12,.86,d)*cloud;
  c=mix(light(c),c,.20*night+.08*dusk+.07*dawn);
  float rim=smoothstep(.05,.7,dot(n,sun))*pow(1.-clamp(edge,0.,1.),1.94);
  c+=rim*mix(vec3(.191,.155,.067),vec3(.058,.138,.157),night);
  // The seed-lantern and the two hand-held lamps catch the twilight first.
  vec3 lumens=vec3(.998,.638,.186);
  c+=lumens*lampPhase*lightSeed;
  gl_FragColor=vec4(atmosphere(c,W),1.);
 }`,{looking,awake:wake,playful:quiet})
 puppet.position.set(X,Y,Z);puppet.rotation.y=turn;puppet.scale.setScalar(S)
 puppet.name=who
 // Baked shade grounds the figure on grass. The second feathered ellipse
 // follows paving, rug, snow or raised decking as well as the meadow slope.
 shade(X,Z,.57*S,.4*S,.65);shade(X-.32*S,Z+.22*S,.71*S,.341*S,.32,-.57)
 const contact=new T.PlaneGeometry(1.79,1.166,10,8).rotateX(-PI/2),cp=contact.attributes.position
 for(let k=0;k<cp.count;k++){
  const u=cp.getX(k),w=cp.getZ(k)
  const floor=i===5?H(X+u,Z+w)+.015:Y+[.016,.015,.022,.019,.036,0,.01,.063,.017][i]
  cp.setXYZ(k,X+u,floor,Z+w)
 }
 const groundShadow=draw(contact,`
 varying vec2 F;
 void main(){
  F=(uv-.5)*vec2(1.79,-1.166);
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
 }`,`
 varying vec2 F;
 uniform vec2 heading;
 void main(){
  vec2 q=mat2(heading.y,heading.x,-heading.x,heading.y)*F;
  vec2 feet=vec2(abs(q.x)-.164,q.y-.064)/vec2(.185,.17);
  vec2 oval=(q-vec2(0.,.056))/vec2(.438,.27);
  vec2 sunward=(F+.324*daylightKey.xz)/vec2(.62,.308);
  float core=exp(-dot(feet,feet)*1.3);
  float shade=.385*core+.292*exp(-dot(oval,oval)*1.33)+.105*exp(-dot(sunward,sunward)*1.96);
  gl_FragColor=vec4(mix(vec3(.26,.154,.184),vec3(.046,.086,.179),night),shade);
 }`,{heading:{value:new T.Vector2(sin(turn),cos(turn))}},{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 groundShadow.name='resident-contact'

 updates.push(()=>{
  puppet.visible=groundShadow.visible=lensMode==='walk'
  quiet.value=reducedMotion.matches?0:1
  const u=camera.position.x-X,w=camera.position.z-Z,angle=Math.atan2(u,w)-turn
  const aim=sm((5.6-hypot(u,w))/3.63)*quiet.value,k=1-exp(-frameDelta*6)
  wake.value+=k*(aim-wake.value)
  looking.value+=k*(clamp(Math.atan2(sin(angle),cos(angle)),-.83,.83)*aim-looking.value)
 })
 neighbor(X,Z,Y+1.78*S,who,greeting)
}
