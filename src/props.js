// All static props are merged into one indexed mesh per place.
const stone=0xffe1ad, chalk=0xfff1cf, sand=0xd49d6b, mid=0xba7652, sienna=0x863c2d, ink=0x29243f, navy=0x253966, azure=0x2561ae, gilt=0xffb331, red=0xda2644, glass=0x89d6f9, jade=0x128878
let place=0,actions=[],updates=[],blocks=[],moving=[]
function action(text,x,y,z,id,fn,reach=.88){
 actions.push({text,at:v(x,y,z),id,fn,reach})
}
function way(i,x,y,z){action(names[i],x,y,z,'go',()=>change(i),1.58)}
function block(x,z,r){blocks.push([x,z,r])}
function cyl(x,y,z,r,h,c,t=0,b=r,n=28){pole(v(x,y,z),v(x,y+h,z),r,b,c,n,t)}
function rim(x,y,z,R,s,c,t=0,flat=true){
 geom(new T.TorusGeometry(R,s,7,40),v(x,y,z),unit,c,[flat?PI/2:0,0,0],t)
}
function poly(pts,c,z,d=.06,t=0,x=0,y=0,angle=0){
 let sh=new T.Shape(pts.map(p=>new T.Vector2(...p)))
 geom(new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false}),v(x,y,z),unit,c,[0,0,angle],t)
}
function heart(x,y,z,s,c,t=0){
 let sh=new T.Shape();sh.moveTo(0,-.84);sh.bezierCurveTo(-2, .55,-.62,1.34,0,.54);sh.bezierCurveTo(.62,1.34,2,.55,0,-.84)
 geom(new T.ExtrudeGeometry(sh,{depth:.26,bevelSegments:3,bevelSize:.069,bevelThickness:.09}),v(x,y,z),v(s,s,s),c,null,t)
}
function star(x,y,z,s,c,t=5,n=5){
 let pts=[]
 for(let i=0;i<n*2;i++){let a=PI*i/n,d=s*(i%2?.48:1);pts.push([sin(a)*d,cos(a)*d])}
 poly(pts,c,z,s*.19,t,x,y)
}
function archedFrame(x,y,z,w,h,c,d=.12,t=0){
 let R=w/2,pts=[[-R,0],[R,0]]
 for(let i=0;i<=16;i++){let a=i*PI/16;pts.push([R*cos(a),h-R+sin(a)*R])}
 poly(pts,c,z,d,t,x,y)
}
function windowAt(x,y,z,w,h,door=false){
 let e=w*.1
 archedFrame(x,y,z,w+3.7*e,h+1.9*e,sand,e)
 archedFrame(x,y,z+e,w+2.7*e,h+1.4*e,chalk,e*.7)
 archedFrame(x,y,z+e*1.7,w+e,h+.55*e,ink,e*.49)
 z+=e*2.17
 archedFrame(x,y,z,w,h,door?0x5a2c27:0xffd577,e*.36,door?6:8)
 z+=e*.4
 if(door){
 for(let i=-5;i<5;i++){
 let a=(i+.5)*.1,b=h-w*.5+w*sqrt(.25-a*a)-.035
 box(x+a*w,y+b*.5,z,e*.94,b,.065,i%2?0x994628:0xae552d,null,6)
 }
 for(let j of [-1,1]){
 for(let a of [.18,.69]){
 box(x+w*j*.276,y+h*a,z+.052,w*.425,.11,.07,ink)
 for(let i of [.12,.38])orb(x+w*j*i,y+h*a,z+.108,.044,.044,.038,gilt)
 }
 rim(x+j*e*.84,y+h*.425,z+.12,e*.54,.031,gilt,5,false)
 orb(x+j*e*.84,y+h*.425+e*.54,z+.13,.064,.064,.063,gilt)
 }
 box(x,y+h*.5,z+.052,.067,h,.08,trim)
 }else{
 box(x,y+h*.5,z,e*.64,h,.075,trim)
 for(let k of [.38,.71])box(x,y+k*h,z,w,e*.7,.085,trim)
 box(x,y,z,w*1.54,.122,e*3.3,stone)
 }
}
function tower(x,z,w,h,roof,c=azure,flag=true,y=0){
 const ring=(a,b,rad,t,k=0,u=rad)=>cyl(x,y+a,z,w*rad,b,t,k,w*u,24)
 ring(0,h,1,stone,3,.92)
 for(let a of [0,.4,h*.5,h-.82,h-.45,h-.24])ring(a,.18,1.04,a==h-.45?sand:chalk)
 ring(h-.14,.29,1.16,navy)
 ring(h+.1,.18,1.26,gilt,5)
 for(let i=0;i<10;i++){
 let a=i*tau/10
 for(let f of [.26,.69]){
 let Y=y+f*h,W=.36*w,H=min(1.68,h*.171)
 for(let [d,b,t,k,type] of [[.969,1.38,1.16,sand,0],[.993,1.1,1.05,navy,0],[1,.76,.88,0xffcb6a,8],[1.024,.11,.92,navy,0],[1.024,.96,.061,navy,0]])
 box(x+sin(a)*d*w,Y,z+cos(a)*d*w,W*b,H*t,.076,k,[0,a,0],type)
 }
 }
 for(let j=0;j<10;j++){
 let R=i=>1.29*pow(1-i/10,1.42)+.03
 ring(h+.26+roof*j/10,roof*.102,R(j)+.028,col(c,r(.88,1.15)),4,R(j+1))
 }
 let top=y+h+roof+.29
 orb(x,top,z,.162,.198,.162,gilt,null,5)
 if(flag){
 cyl(x,top,z,.034,1.39,gilt,5)
 orb(x,top+1.4,z,.068,.092,.068,gilt)
 banner(x,top+1.027,z,1.48,red)
 }
}
function herald(x,y,z,w,h,c=red){
 poly([[-w/2,0],[w/2,0],[w/2,-h*.84],[0,-h],[-w/2,-h*.84]],c,z,.07,7,x,y)
 for(let i of [-1,1]){
 box(x+i*w*.438,y-h*.412,z+.075,.035,h*.82,.033,gilt)
 beam(v(x,y-h+.07,z+.076),v(x+i*w*.44,y-h*.82,z+.076),.043,.03,gilt)
 }
 beam(v(x-w*.65,y,z+.03),v(x+w*.65,y,z+.03),.08,.08,gilt)
 star(x,y-h*.42,z+.1,w*.37,gilt,5,6);orb(x,y-h*.42,z+.19,w*.119,w*.119,.048,chalk)
}
// Warm plaster, a glazed fanlight and scalloped glazed caps at the square.
function castle(){
 const cool=0xd98f40, slate=0x975737, cap=0xffefbc, lime=0xffcd65, scarlet=0xd73722
 for(let j of [-1,1]){
  townTurret(j*7.62,-17.7,1.38,j===1?8.37:7.26,4.39,j===1?0x387bb8:0x216da0,false)
  townTurret(j*2.72,-19.65,1.18,9.85+j*.58,4.46,j===1?0xbd3124:0xee6028,false)
  box(j*5.7,2.9,-14.27,6.14,5.81,2.54,lime,null,3)
  for(let y of [.31,4.71,5.33,5.75])box(j*5.7,y,-14.23,6.16,y===.31?.61:.27,2.66,y>5?cap:cool)
  for(let n=0;n<7;n++){
   let x=j*(3.4+n*.86)
   box(x,6.12,-13.14,.53,.67,.501,cool,null,3)
   box(x,6.48,-13.14,.58,.11,.56,cap)
  }
  for(let n=0;n<4;n++)townGlass(j*(5.07+n*.918),2.49,-12.983,.468,1.38)
  townTurret(j*4.4,-12.74,1.473,7.66-j*.23,4.12+j*.22,j===1?0x277da8:0x317ac0)
  herald(j*4.4,6.51,-11.22,1.18,2.73,0xc52215)
  for(let s of [-1,1]){
   pole(v(j*4.4+s*.47,6.51,-11.19),v(j*4.4+s*.47,6.51,-11.74),.056,.056,gilt)
   cyl(j*4.4+s*.57,.44,-11.19,.087,1.68,cool,0,.087,7)
  }
  // Two squat, crenellated parapets flank the route to the lower courtyard.
  const X=j*7.05,Z=-11.96
  cyl(X,0,Z,1.34,4.49,lime,3,1.13,16)
  for(let [y,w,d,c] of [[0,1.461,.44,cool],[.41,1.41,.18,cap],[3.68,1.21,.19,cool],[3.83,1.41,.42,slate],[4.11,1.54,.52,cool],[4.58,1.61,.14,cap]])cyl(X,y,Z,w,d,c,0,w,16)
  for(let i=0;i<10;i++){
   let a=i*tau/10
   townPanel(X+sin(a)*1.36,4.94,Z+cos(a)*1.36,.584,.573,.446,.134,cool,0,[0,a,0])
   townPanel(X+sin(a)*1.36,5.21,Z+cos(a)*1.36,.626,.147,.51,.072,cap,0,[0,a,0])
  }
  townDoor(X,.11,Z+1.23,1.14,2.45,0x703729,0xb95430)
  // Sandstone arrow loops and alternating sun-baked blocks hug the drum.
  for(let k=-2;k<=2;k++){
   const a=k*.78,start=P.length
   if(k){
    townPanel(X,2.192,Z+1.238,.319,.939,.151,.143,cool)
    townPanel(X,2.194,Z+1.326,.147,.768,.056,.071,0x604534)
    box(X,2.306,Z+1.361,.352,.111,.056,0x604534)
   }
   box(X,3.348,Z+1.189,.496,.173,.121,k%2?cap:cool)
   townTurn(start,X,Z,a)
  }
  for(let i=0;i<12;i++){
   const a=tau*i/12
   box(X+1.31*sin(a),3.864,Z+1.31*cos(a),.317,.401,.285,cap,[0,a,0])
  }
 }
 // Clock kept from the first walk, raised back behind the gatehouse.
 townTurret(0,-16.01,2.47,10.67,4.29,0xdf3517)
 const clockY=8.667,clockZ=-13.25
 for(const [d,w,c] of [[0,1.59,slate],[.127,1.491,gilt],[.19,1.35,navy],[.28,1.246,0xffedb5]])
  pole(v(0,clockY,clockZ+d-.16),v(0,clockY,clockZ+d),w,w,c,44,d===.28?2:0)
 for(let i=0;i<12;i++){
  let a=tau*i/12
  box(sin(a)*1.067,clockY+cos(a)*1.067,clockZ+.316,i%3?.069:.128,i%3?.164:.264,.07,navy,[0,0,-a])
 }
 // The clock has two pivoted enamel hands. Each dial reading is tied to
 // the same daylight weights as the sky, including the in-between frames.
 const minute=townMobile(()=>{
  poly([[-.038,-.126],[-.044,.741],[-.10,.732],[0,1.027],[.10,.732],[.044,.741],[.038,-.126]],ink,0,.034)
 })
 const hour=townMobile(()=>{
  poly([[-.064,-.122],[-.067,.423],[-.151,.463],[0,.765],[.151,.463],[.067,.423],[.064,-.122]],navy,0,.058)
  poly([[-.058,.499],[0,.597],[.058,.499],[0,.474]],gilt,.062,.019)
 })
 for(const [a,n] of [[minute,.36],[hour,.402]])a.position.set(0,clockY,clockZ+n)
 updates.push(()=>{
  const mins=10+10*dawn.value+25*dusk.value+35*night.value
  const reading=10-4*dawn.value-5*dusk.value+mins/60
  hour.rotation.z=-reading*PI/6
  minute.rotation.z=-mins*PI/30
 })
 orb(0,clockY,clockZ+.473,.154,.154,.105,gilt,null,5)
 rim(0,clockY,clockZ+.294,1.24,.033,0xac5e2a,0,false)
 for(let i=0;i<60;i++){
  if(i%5===0)continue
  const a=tau*i/60
  box(1.154*sin(a),clockY+1.154*cos(a),clockZ+.307,.021,.053,.037,0x8e5531,[0,0,-a])
 }
 heart(0,clockY-.464,clockZ+.296,.161,scarlet)
 for(let j of [-1,1]){
  curve([[1.28*j,clockY+.388,clockZ-.154],[1.856*j,clockY+.272,clockZ-.197],[2.536*j,clockY+.477,clockZ-.239]],.082,.096,gilt,12,6)
  for(let i=0;i<3;i++){
   const x=j*(1.42+i*.453),Y=clockY+.207-.089*sin(i*1.7)
   pole(v(x,Y,clockZ-.202),v(x,Y-.616,clockZ-.202),.026,.028,0xffda75,5)
   orb(x,Y-.67,clockZ-.202,.123,.18,.128,i===1?0xe14623:0xffd167)
  }
 }
 // Lower gateway, recessed ruby doors, split ribs and tile ridge.
 const wall=-11.89
 box(0,2.925,wall-1.21,6.26,5.85,2.42,lime,null,3)
 for(let j of [-1,1]){
  townGlass(2.588*j,2.69,wall+.024,.419,1.076)
  for(let n=0;n<6;n++)box(2.972*j,.435+n*.72,wall+.028,.26+(n%2)*.22,.66,.18,n%2?stone:cap)
 }
 for(const [y,h,w,c] of [[5.23,.31,6.16,0xf8c482],[5.45,.347,6.38,slate],[5.83,.59,6.55,cool],[6.13,.144,6.7,cap]])box(0,y,wall-.99,w,h,2.84,c)
 for(let i=-4;i<=4;i++){
  townPanel(i*.728,6.409,wall+.134,.474,.501,.64,.139,cool)
  townPanel(i*.728,6.656,wall+.134,.513,.144,.717,.065,cap)
 }
 for(const [w,h,z,c] of [[4.39,4.91,.031,slate],[4.06,4.76,.122,cap],[3.78,4.62,.22,cool],[3.39,4.47,.31,0xa95353]])
  archedFrame(0,.02,wall+z,w,h,c,.116)
 for(let j of [-1,1]){
  for(let k=0;k<6;k++){
   const x=.143+k*.269,h=2.82+sqrt(1.66*1.66-x*x)-.087
   box(x*j,h*.5,wall+.445,.256,h,.058,k%2?0xca331f:0xb82917,null,6)
  }
  for(let row of [.44,1.873]){
   box(.89*j,row,wall+.505,1.53,.086,.091,0x733029)
   for(let x of [.267,.84,1.49])orb(x*j,row,wall+.572,.049,.051,.044,gilt,null,5)
  }
  for(let n=0;n<4;n++){
   townPanel(j*1.93,.348+n*.69,wall+.37,.413,.663,.384,.063,n%2?0xffd99f:cap)
  }
  box(j*1.923,2.711,wall+.382,.57,.176,.49,slate)
  rim(.238*j,1.169,wall+.613,.137,.028,gilt,5,false)
  orb(.24*j,1.312,wall+.603,.071,.072,.054,gilt)
 }
 for(let i=0;i<17;i++){
  const a=PI*(i+.5)/17
  townPanel(1.94*cos(a),2.8+1.94*sin(a),wall+.37,.422,.327,.451,.067,i%2?0xffd895:cap,0,[0,0,a])
 }
 // A fanlight cut to fit the two red door leaves, with a shell of cream
 // moulding. No silver grille across the walk-in entrance.
 const fanZ=wall+.607,fanY=2.683
 const fan=(a,r,depth=0)=>v(r*cos(a),fanY+r*sin(a),fanZ+depth)
 for(let [R,depth,pigment,mode] of [[1.677,0,0xffdd94,0],[1.529,.068,0x2586a9,8]]){
  let sector=Array.from({length:33},(_,i)=>fan(PI*i/32,R).toArray().slice(0,2))
  poly(sector,pigment,fanZ+depth,.072,mode)
 }
 for(let i=1;i<8;i++){
  let a=i*PI/8
  curve([fan(a,.12,.147),fan(a+.099*sin(2*a),.94,.16),fan(a,1.565,.149)],.054,.033,0xffecc4,8,5)
 }
 townPanel(0,fanY,fanZ+.143,3.454,.149,.154,.067,0xffedb1)
 heart(0,fanY+.042,fanZ+.216,.343,gilt,5)
 heart(0,fanY+.054,fanZ+.301,.246,0xed3520)
 // Blacksmith work: paired bronze latch plates, raised pins and curled
 // hinge straps. Read them in silhouette against the red plank doors.
 for(let j of [-1,1]){
  for(let h of [.45,1.875]){
   const p=1.605*j,tip=.797*j
   box(p,h,wall+.573,.126,.399,.105,0x60362e)
   for(let k of [-1,1])
    curve([[p,h,wall+.545],[1.096*j,h+.02*k,wall+.593],[tip,h+.126*k,wall+.598],[.895*j,h+.202*k,wall+.618]],.042,.026,0xf1aa36,9,5)
  }
  for(let h of [.799,1.532,2.318])for(let k=1;k<5;k++){
   const xx=(.067+.344*k)*j
   geom(pebble,v(xx,h,wall+.486),v(.051,.049,.043),0xffc75a,null,5)
  }
 }
 // Paired relief birds on small plinths, made of layered slate and sandstone.
 for(let s of [-1,1]){
  const x=2.46*s,Z=-10.483
  for(const [y,w,h,c] of [[0,.622,.18,slate],[.18,.568,.18,cap],[.36,.48,.21,cool],[.56,.55,.12,cap]])cyl(x,y,Z,w,h,c,0,w,8)
  orb(x,1.21,Z,.444,.63,.4,0x93babe)
  orb(x,1.24,Z+.241,.344,.438,.232,0xffefca)
  for(let j of [-1,1]){
   orb(x+.427*j,1.23,Z,.167,.493,.24,0x6899ac,[.15,0,-j*.195])
   orb(x+j*.22,.73,Z+.206,.183,.102,.26,cap)
  }
  orb(x,1.827,Z+.011,.488,.442,.441,cap)
  // White cheek plates are tucked under the brim, rather than floating eyes.
  for(let j of [-1,1]){
   orb(x+j*.168,1.746,Z+.319,.196,.171,.124,0xfff1d2)
   orb(x+j*.278,1.669,Z+.412,.063,.034,.021,0xf58576)
  }
  cyl(x,1.851,Z,.491,.252,0x7098ab,0,.451,12)
  cyl(x,2.08,Z,.458,.214,0x8cb3c0,0,.241,12)
  cyl(x,1.835,Z,.535,.082,slate,0,.519,12)
  for(let j of [-1,1]){
   orb(x+j*.161,1.757,Z+.437,.048,.067,.036,0x43384d)
   orb(x+j*.161-.012,1.778,Z+.469,.014,.018,.011,ivory)
  }
  orb(x,1.703,Z+.455,.106,.068,.139,0xffba47)
  cyl(x,1.5,Z,.418,.131,0xc52215,7,.405,19)
  star(x,1.474,Z+.431,.107,0xffda79,5)
  for(let j=0;j<2;j++)orb(x,1.282-.157*j,Z+.484,.034,.039,.024,0xdba754,null,5)
  star(x,2.019,Z+.476,.121,0xffdb75)
  orb(x,2.318,Z,.099,.141,.11,brass)
  for(let j=0;j<3;j++)orb(x+s*(.129+.047*j),2.419+j*.056,Z-.043*j,.261,.084,.078,0xe03c15,[0,.16,-.46*s])
  shade(x,Z,.9,.81,.92)
  block(x,Z,.66)
 }
 // A festival crown above the clock and a winged name plaque. The enamel
 // heart on the lintel and the fountain share a single visual language.
 const y=5.358
 for(let j of [-1,1]){
  for(let k=0;k<3;k++){
   let a=.19+.164*k
   orb((2.119+.136*k)*j,y-.285+.194*k,wall+.74,.763,.138,.142,0xffd280,[0,0,a*j])
   orb((2.118+.136*k)*j,y-.236+.186*k,wall+.83,.728,.109,.115,0xfff1c9,[0,0,a*j])
  }
 }
 townPanel(0,y,wall+.721,4.426,1.181,.397,.506,0xc56251)
 townPanel(0,y+.043,wall+.859,4.33,1.154,.233,.492,0xffd382,5)
 townPanel(0,y+.049,wall+.981,4.126,.995,.136,.449,0xcf2b18)
 townInk('摩尔城堡',0,y+.07,wall+1.066,3.751,1.068,'#fff6d3','#671e13')
 const cy=y+.623
 poly([[-.771,.035],[-.973,.762],[-.395,.433],[0,.996],[.395,.433],[.973,.762],[.771,.035]],0xffcf62,wall+.818,.211,5,0,cy)
 townPanel(0,cy+.077,wall+.954,1.683,.147,.23,.061,0xffcf62,5)
 for(let j of [-1,0,1])orb(j*.968,cy+(j?.769:.992),wall+.922,.117,.117,.109,0xffe47a,null,5)
 heart(0,cy+.424,wall+1.085,.264,0xe63817)
 orb(-.071,cy+.489,wall+1.165,.063,.032,.028,0xffefd5,null,2)
 for(let j of [-1,1]){
  box(5.24*j,.366,-10.05,4.08,.732,.89,stone,null,3)
  box(5.24*j,.786,-10.05,4.18,.118,.991,cap)
  for(let n=0;n<5;n++)bush(j*(3.59+n*.81),1.055,-10.05,.458)
 }
}
function bush(x,y,z,s=1,fl=true){
 const base=pick([0x65b351,0x79b851,0x4bab57,0x449965])
 puff(x,y,z,s,s*.76,s,base,.72)
 // A shaped interior keeps a plant solid even if its leaf sprites turn edge-on.
 if(abs(x)<13&&abs(z)<14&&s>.47)
  geom(orchardLobe,v(x,y-.053*s,z),v(.893*s,.727*s,.884*s),base,[.09,x+z,.15],11)
 if(fl)for(let i=0;i<20;i++){
  let a=r(0,tau),b=r(-.18,1.03)
  let size=s*r(.089,.172),tone=pick([0xffeab4,0xffdc55,white,white,0xff8e49]),k=pick([0,2,4])
  if(i%3===1||i===11)spray(x+cos(a)*cos(b)*s,y+sin(b)*s*.86,z+sin(a)*cos(b)*s,size,tone,k)
 }
}
// Turned leaves have rounded shoulders and smaller flutes. Their highlights
// stay attached to the branch, rather than rotating to follow the camera.
const orchardLobe=(()=>{
 const g=new T.SphereGeometry(1,10,7),pos=g.attributes.position
 for(let j=0;j<pos.count;j++){
  const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j)
  const a=Math.atan2(z,x)
  const d=1+.081*sin(5*a+1.91*y)*(1-y*y)+.044*cos(x*4.11+z*4.62)
  pos.setXYZ(j,d*x,y+.026*sin(5*a)*(1-y*y),z*d)
 }
 // Keep the broad sphere normals, with a little shape in the silhouette only.
 return g
})()
const orchardBud=new T.SphereGeometry(1,7,5)
function orchardCluster(x,y,z,w,h,d,c,density,theta,near){
 const start=sprays.length
 puff(x,y,z,w,h,d,c,density)
 // Retain the authored scatter sequence. Tuck interior cards under the crown,
 // so the solid lit lobes show through between sprays of fine terminal leaves.
 for(let j=start;j<sprays.length;j++){
  const leaf=sprays[j]
  const spread=j%3?.802:1.059
  leaf[0]=lerp(x,leaf[0],spread);leaf[1]=lerp(y,leaf[1],spread);leaf[2]=lerp(z,leaf[2],spread)
  leaf[3]*=.66
 }
 geom(orchardLobe,v(x,y,z),v(.848*w,.821*h,.864*d),c,[.13,theta,-.118],11)
 if(!near)return
 for(let k=0;k<5;k++){
  const a=k*tau/5+.9*theta,u=cos(a),t=sin(a),b=.23+.42*sin(k*9.3+theta)
  const scale=.317+.062*cos(k+theta)
  const warm=(c>>16)>(c>>8&255)
  const tint=mix(c,warm?(b<0?0x92632a:0xffefb1):b<0?0x38767e:0xd2ee8c,b<0?.141:.135)
  geom(orchardBud,v(x+w*.752*u,y+h*b,z+d*.752*t),v(w*scale*1.15,h*scale,d*scale),tint,[0,-a,.25],11)
 }
}
function tree(x,z,h=5,apricot=false){
 const c=place===4?[0x286a57,0x2f8063,0x397963]:place===7?[0x679d4d,0x72b151,0x58a362]:apricot?[0xc39341,0xe3b963,0xb4b750]:[0x68b357,0x83c352,0x96ca5d]
 const near=x*x+z*z<14.12**2
 const wood=place===4?0x684151:0x995e49
 const ring=(p,n)=>col(wood,.97+.066*sin(21.36*p.x+1.75*p.y+18.45*p.z)+.056*sin(8.9*p.z-2*p.y))
 curve([[x,-.25,z],[x-.15,h*.33,z+.12],[x+.15,h*.65,z],[x,h,z]],h*.085,.062,ring)
 if(near)for(let j=0;j<5;j++){
  const a=tau*j/5+x*.56,dx=h*cos(a),dz=h*sin(a)
  curve([[x-.078,h*.183,z+.034],[x+.061*dx,.058*h,z+.061*dz],[x+.112*dx,.017*h,z+.106*dz],[x+.15*dx,-.028,z+.145*dz]],.052*h,.012,ring,6,7)
 }
 for(let i=0;i<8;i++){
  let a=tau*i/8,u=x+cos(a)*h*.27,w=z+sin(a)*h*.27,b=h*r(.76,1.08)
  if(near){
   const foot=[x-.038,h*(.374+.071*cos(a)),z+.082]
   const elbow=[lerp(x,u,.631),h*.57-cos(3*a)*.09,lerp(z,w,.63)]
   curve([foot,elbow,[u,b,w]],h*.048,.037,ring,8,7)
   pole(v(...elbow),v(u+.106*h*sin(a),b-.103*h,w+.105*h*cos(a)),.029*h,.055,wood,7)
  }else pole(v(x,h*.48,z),v(u,b,w),h*.048,.061,wood)
  orchardCluster(u,b,w,h*.29,h*.28,h*.31,pick(c),.73,a,near)
 }
 orchardCluster(x,h*1.16,z,h*.42,h*.28,h*.42,pick(c),.74,x*.26,near)
 shade(x,z,h*.34,h*.34,.73);shade(x-2.05,z+1.2,h*.61,h*.51,.639)
 for(let i=0;i<35;i++)shade(x+r(-4,.5),z+r(-2,4),.72,.74,.385)
 block(x,z,.89)
}
function planter(x,z,w=1.25){
 cyl(x,0,z,w*.63,.69,mid,0,w*.81,14);cyl(x,.61,z,w*.86,.16,stone)
 rim(x,.17,z,w*.69,.043,sand)
 bush(x,.94,z,w);shade(x,z,w*1.4,w*1.3,.87);block(x,z,w+.14)
}
function lightPost(x,z,h=3.1){
 cyl(x,0,z,.23,.54,ink,0,.15);cyl(x,.52,z,.103,h-.52,ink,0,.079)
 for(let y of [.14,.5,.65,h-.54,h-.36])cyl(x,y,z,.151,.081,gilt,5)
 lamp(x,h,z,1.41);shade(x,z,.53,.51,.67);block(x,z,.4)
}
function pennants(a,b,drop,n){
 const points=[],xyz=[],colour=[],meta=[],idx=[],geo=new T.BufferGeometry()
 for(let i=0;i<=n;i++){
  const p=a.clone().lerp(b,i/n)
  p.y-=sin(PI*i/n)*drop
  points.push(p)
 }
 curve(points,.019,.019,trim,n*2,4)
 for(let i=0;i<n;i++){
  const A=points[i],B=points[i+1],h=A.distanceTo(B)*.94
  const c=col([red,0xffb829,0x138ca0,ivory,0xf35870,0x2d6ec8][i%6])
  const k=xyz.length/3
  for(let row=0;row<=4;row++){
   const t=row*.25
   for(let col=0;col<4;col++){
    const u=col/3,p=A.clone().lerp(B,.5+(u-.5)*.85*(1.-t*.98))
    xyz.push(p.x-t*.04,p.y-h*t,p.z+.091*t)
    colour.push(...c)
    meta.push(u,t,i*1.96)
    if(row>0&&col>0){const q=k+4*row+col;idx.push(q-5,q-4,q-1,q-1,q-4,q)}
   }
  }
 }
 attr(geo,'position',xyz,3);attr(geo,'weave',meta,3);attr(geo,'tone',colour,3);geo.setIndex(idx)
 // The stitched edge stays on its catenary. Only the tips catch each gust.
 draw(geo,`
 attribute vec3 weave,tone;
 varying vec3 C,W;varying vec2 uvw;
 void main(){
  float gust=sin(time*1.87+position.x*.46+weave.z+.52*sin(time*1.22+position.z));
  float fold=sin(7.43*weave.x+3.32*weave.y+gust);
  float s=weave.y*weave.y;
  W=position+vec3(.124*gust,.091*abs(gust),.26*gust+.089*fold)*s;
  uvw=weave.xy;C=tone*(.947+.11*fold+.079*weave.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
 }`,`
 varying vec3 C,W;varying vec2 uvw;
 void main(){
  float hem=min(uvw.x,1.-uvw.x)*(1.-uvw.y);
  float line=1.-smoothstep(.008,.034,abs(hem-.05));
  vec3 skin=mix(C,vec3(1.,.874,.611),line*.66+.19*(1.-smoothstep(.0,.09,uvw.y)));
  gl_FragColor=vec4(atmosphere(light(skin),W),1.);
 }`)
}
function shopSide(x,z,w,h,d,c,timber){
 const inside=x<0?1:-1,edge=x+inside*w*.5
 // A side elevation is visible from almost every oblique street view: return
 // the timberwork, add inset upper windows and aprons, then tie in the roof.
 for(const k of [.056,.52,.945])
  box(edge,h*.5,z-d*k,.18,h,.166,timber,null,6)
 for(const k of [.264,.752]){
  const Z=z-d*k,Y=h*.764,W=d*.205,H=h*.273
  for(const [dx,r,s,col,t] of [[.044,1.28,1.17,stone,0],[.085,1.098,1.09,timber,6],[.114,.88,.902,0xffd275,8]]){
   box(edge+inside*dx,Y,Z,.063,H*s,W*r,col,null,t)
  }
  box(edge+inside*.156,Y,Z,.067,H,.051,timber,null,6)
  for(const s of [-1,1]){
   box(edge+inside*.161,Y+.161*H*s,Z,.078,.048,W,timber,null,6)
   const Zs=Z+W*.794*s
   box(edge+inside*.124,Y,Zs,.127,H*.981,W*.361,c,null,6)
   for(const k of [-.32,.32])box(edge+inside*.203,Y+k*H,Zs,.033,.072,W*.385,trim)
  }
  box(edge+inside*.193,Y-H*.559,Z,.327,.114,W*1.758,0xcc8452,null,6)
  const apex=v(edge+inside*.062,h*.113,Z)
  for(const s of [-1,1])beam(apex,v(apex.x,h*.541,Z+d*s*.207),.103,.134,timber)
 }
 for(let j=0;j<7;j++){
  const Z=z+.1-(d+.18)*j/6
  box(edge+.144*inside,h+.05,Z,.79,.158,.133,timber,null,6)
  box(edge+.502*inside,h+.073,Z,.22,.202,.179,0xffc578)
 }
 box(edge+.171*inside,.234,z-.5*d,.36,.454,d+.15,0xb48d76,null,3)
}
function shop(x,z,w,h,c=red){
 const d=w*.77,roseRoof=c===red||c===0xc2412a||c===0xbe3933||c===0xea6147
 const roof=roseRoof?0xf17f77:c===azure||c===0x317797?0x70bddd:0x5cc5af
 const edge=roseRoof?0xc86368:0x478e9a
 const plaster=roseRoof?0xffe4c5:0xffedc4
 townPanel(x,h*.495,z-d*.5,w,h*.998,d,.395,plaster)
 townCap(x,z,w,h,d,w*(roseRoof?.423:.478),roof,edge)
 for(let [y,thick,tone] of [[.189,.351,0xe2ae81],[.426,.108,0xffefc8],[h*.565,.14,0xffebc3],[h-.147,.28,edge],[h,.113,0xffefc4]])
  townPanel(x,y,z-d*.5,w+.17,thick,d+.175,.09,tone)
 for(let j of [-1,1]){
  const X=x+j*w*.272
  townGlass(X,.721,z+.076,w*.197,h*.322,edge,0x99e3f2)
  townGlass(X,h*.637,z+.069,w*.136,h*.249,edge,0xffdd96)
  // Return both floors of rounded windows onto the elevation facing the lane.
  const inside=x<0?1:-1,k=P.length,Z=z-d*(.5+j*.241),side=x+w*inside*.5
  townGlass(side,.747,Z,w*.192,h*.363,edge,0x9fe2e7)
  townGlass(side,h*.626,Z,w*.151,h*.246,edge,0xffde96)
  townTurn(k,side,Z,PI*inside*.5)
  cyl(x+j*w*.477,0,z,.159,h,0xf9c694,0,.13,14)
  cyl(x+j*w*.477,h*.539,z,.222,.216,0xffefc4,0,.22,14)
  townPanel(X,h*.612,z+.281,w*.248,.22,.5,.109,0xe1a573,6)
  for(let i=0;i<35;i++)spray(X+r(-.116,.116)*w,h*.611+r(.023,.4),z+.524,r(.07,.179),i<19?0x84bf5b:pick([0xff91aa,white,0xfb7162]),i<19?5:2)
 }
 townDoor(x,.04,z+.038,w*.204,h*.441,edge)
 let Y=h+.173*w
 pole(v(x,Y,z+.083),v(x,Y,z+.204),w*.114,w*.114,edge,28)
 pole(v(x,Y,z+.17),v(x,Y,z+.252),w*.094,w*.094,0x8dd8dc,28,8)
 rim(x,Y,z+.289,w*.092,.074,0xffedbd,0,false)
 box(x,Y,z+.303,.081,w*.173,.063,0xfff1ca);box(x,Y,z+.311,w*.172,.081,.063,0xfff1ca)
 townSprout(x,h+w*(roseRoof?.429:.48),z-.46,.85)
 // A puffy striped awning sewn on a quarter-circle, rather than a flat board.
 for(let i=-5;i<=5;i++){
  const X=x+w*i/11,width=w/11,tint=i%2?0xfff1cb:roof
  for(let j=0;j<4;j++){
   const a=(j+.5)*PI/8
   box(X,h*.546-.663*(1-cos(a)),z+.136+1.117*sin(a),width+.015,.099,.488,tint,[.61*a,0,0],7)
  }
  orb(X,h*.546-.617,z+1.241,width*.512,.225,.094,tint,null,7)
 }
 shade(x,z,w*.69,2.2,.8)
}
