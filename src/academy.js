let fan,spin=0,extra=0
function windWheel(x,y,z){
 fan=new T.Group();fan.position.set(x,y,z);scene.add(fan)
 function slat(g,x,y,w,h,z,c){
 let m=new T.Mesh(new T.BoxGeometry(w,h,.077),new T.MeshBasicMaterial({color:c}))
 m.position.set(x,y,z);g.add(m)
 }
 for(let i=0;i<4;i++){
 let b=new T.Group();fan.add(b);b.rotation.z=i*PI*.5
 slat(b,0,1.63,.132,3.34,0,0x723625)
 slat(b,.323,2.14,.762,2.07,.06,0xffecb6)
 for(let k=0;k<6;k++)slat(b,.334,1.14+.394*k,.79,.056,.114,0xc98d54)
 slat(b,.74,2.12,.074,2.12,.13,0x934429)
 slat(b,0,1.646,.12,3.42,.146,0x99462f)
 }
 orb(x,y,z+.261,.423,.421,.246,wood)
 orb(x,y,z+.434,.267,.27,.177,gilt,null,5)
 spin=.49;extra=0
 updates.push(t=>{spin-=frameDelta*(t<extra?1.68:.225);fan.rotation.z=spin})
}
function academy(){
 meadow()
 // The teaching mill
 let x=4.91,z=-6.36
 cyl(x,-.31,z,2.96,7.05,0xffe8bb,3,2.16)
 for(let y of [.25,.51,3.5,3.74,6.34,6.65]){
 let w=3.04-y*.104
 cyl(x,y,z,w,.161,y===.51?sand:wood)
 }
 for(let y of [1.33,4.96])for(let i=-4;i<=4;i++){
 let a=i*PI/5,w=2.97-y*.112
 for(let [ofs,b,h,c,t] of [[0,1.116,1.61,wood,0],[.047,.9,1.39,0xffe190,2],[.109,.075,1.4,trim,0],[.109,.93,.07,trim,0]])
 box(x+(w+ofs)*sin(a),y+.45,z+(w+ofs)*cos(a),b,h,.113,c,[0,a,0],t)
 }
 for(let i=0;i<9;i++){
 let R=j=>2.99*(1-j/9)**1.3+.11
 cyl(x,6.76+i*.37,z,R(i),.471,pick([0xda3425,0xc13c26,0xfc572a]),4,R(i+1),18)
 }
 cyl(x,10,z,.062,1.34,wood);banner(x,10.91,z,1.66,0xf85632)
 shade(x,z,4.33,4.14,.91)
 windowAt(x,0,z+2.98,1.91,3.02,true)
 for(let k of [-1,1]){
 box(x+1.53*k,1.73,z+2.82,.24,3.56,.39,wood)
 bush(x+1.94*k,.65,z+2.57,.76)
 lamp(x+1.44*k,2.78,z+3.2,1.125)
 }
 box(x,3.62,z+2.91,4.28,.24,1.87,wood)
 for(let j=0;j<11;j++)box(x+.39*(j-5),4.09,z+3.79,.13,.86,.132,ivory)
 box(x,4.55,z+3.79,4.26,.15,.174,wood)
 windWheel(x,7.26,z+3.34)
 // weather vane, window boxes and a sheltered annex
 shop(9.44,-6.69,4.74,4.11,0xb3452a)
 for(let i=0;i<2;i++)rail(v(1.43+i*1.42,0,-9.81),v(1.43+i*1.42,0,-12.19),2,true)
 // astronomy court and class bell
 let X=-4.63,Z=-3.81
 shade(X,Z,2.4,2.38,.81)
 cyl(X,0,Z,1.64,.145,sand);cyl(X,.14,Z,1.59,.142,ivory)
 cyl(X,.25,Z,.881,.84,0x18697a,0,.63)
 rim(X,1.12,Z,.64,.083,gilt,5)
 orb(X,2.35,Z,1.229,1.229,1.229,0x268aab)
 for(let j of [-1,0,1])rim(X,2.35+.69*j,Z,j===0?1.24:1.04,.037,0x7ee3e9)
 for(let j=0;j<4;j++)geom(new T.TorusGeometry(1.24,.034,7,48),v(X,2.35,Z),unit,0x72cace,[0,j*.79,0])
 for(let i=0;i<31;i++){
 let a=r(0,tau),b=r(-1.57,1.57)
 orb(X+1.224*sin(a)*cos(b),2.35+1.224*sin(b),Z+1.224*cos(a)*cos(b),.067,.068,.066,0xffef9b,null,2)
 }
 geom(new T.TorusGeometry(1.61,.092,8,60),v(X,2.35,Z),unit,gilt,[1.08,.25,-.34],5)
 geom(new T.TorusGeometry(1.47,.048,8,60),v(X,2.35,Z),unit,brass,[.07,.263,.29],5)
 star(X,4.04,Z,.47,gilt)
 block(X,Z,1.89)
 tree(-8.61,-4.95,7.97)
 for(let i=0;i<3;i++){
 let z=-.36+i*1.86
 box(-5.53,.83,z,2.44,.13,.856,wood)
 for(let j of [-1,1])box(-5.53+j*.926,.45,z,.194,.91,.54,trim)
 shade(-5.54,z,1.93,1.18,.71)
 for(let k=0;k<i+2;k++){
 box(-5.03,.965+k*.114,z,.62,.117,.44,pick([jade,red,blue,mid]),[0,k*.29,0])
 box(-5.03,.965+k*.114,z,.603,.075,.45,ivory,[0,k*.29,0])
 }
 block(-5.54,z,1.38)
 }
 for(let j of [-1,1]){
 rail(v(j*1.17,0,-11.24),v(13*j,0,-11.24),9,true)
 rail(v(2.7*j,0,4.81),v(10*j,0,4.81),7,true)
 for(let i=0;i<12;i++)bush(j*r(1.37,12),.47,r(-12,-10.43),r(.39,.85))
 tree(j*9.8,4.44,5.66,j>0)
 }
 for(let i=0;i<31;i++){
 let z=8.93-i*.362,x=.83+2.1*sin(.39*(4-z))
 geom(pebble,v(x,.011,z),v(r(.49,.98),.095,r(.24,.52)),pick([0xdbb285,0xd09b68,0xecbe84]),[0,r(-.44,.36),0],1)
 shade(x,z,.84,.43,.42)
 }
 // arch with streamers
 for(let j of [-1,1]){
 cyl(j*1.55,-.11,-10,.139,3.94,wood)
 orb(j*1.55,3.94,-10,.216,.26,.216,brass)
 }
 box(0,3.32,-10,3.92,.81,.274,0xe2995d)
 for(let i=-2;i<=2;i++)star(i*.657,3.32,-9.8,.247,i%2?red:chalk,0)
 pennants(v(-8.3,6.65,-4.01),v(1.49,3.87,-10.11),1.1,15)
 pennants(v(7.1,5.67,-6.6),v(10.86,6.2,3.52),1.43,14)
 for(let i=0;i<5;i++){
 let x=-2.81-i*.3,y=4.76+.62*sin(i*2.37),z=-9.02+i*.31
 orb(x,y,z,.336,.415,.331,[coral,0xffca28,0xf8948d,jade,lilac][i])
 curve([[x,y-.4,z],[x-.27,y-1.3,z-.31],[-2.33,.44,-9.4]],.012,.012,cream)
 }
 for(let i=0;i<3;i++)tree(r(-15,-11),r(-10,-2),r(4,8))
 boards(6.77,.84,2.134)
 action('拨动风车',4.9,7.23,-2.94,'fan',()=>{extra=time.value+8;chime([392,523,659,784],.63)},2.24)
 action('翻开校史',6.77,1.46,.84,'read',memory,1.22)
 action('点亮星球',X,2.37,Z,'globe',()=>{burst(X,3.56,Z,160,2.86);chime([392,494,588,782],.68)},1.61)
 way(5,0,2.33,-10);way(0,x,1.72,-3.25)
}
