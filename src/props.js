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
 archedFrame(x,y,z,w,h,door?0x5a2c27:0xffd577,e*.36,door?0:2)
 z+=e*.4
 if(door){
 for(let i=-5;i<5;i++){
 let a=(i+.5)*.1,b=h-w*.5+w*sqrt(.25-a*a)-.035
 box(x+a*w,y+b*.5,z,e*.94,b,.065,i%2?0x994628:0xae552d)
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
 for(let [d,b,t,k,type] of [[.969,1.38,1.16,sand,0],[.993,1.1,1.05,navy,0],[1,.76,.88,0xffcb6a,2],[1.024,.11,.92,navy,0],[1.024,.96,.061,navy,0]])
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
 poly([[0,1.37],[.59,1.22],[1.09,1.21],[1.69,.97],[1.05,.85],[.52,.91],[0,.81]],red,z,.04,0,x,top)
 star(x+.36,top+1.1,z+.05,.145,ivory)
 }
}
function herald(x,y,z,w,h,c=red){
 poly([[-w/2,0],[w/2,0],[w/2,-h*.84],[0,-h],[-w/2,-h*.84]],c,z,.07,0,x,y)
 for(let i of [-1,1]){
 box(x+i*w*.438,y-h*.412,z+.075,.035,h*.82,.033,gilt)
 beam(v(x,y-h+.07,z+.076),v(x+i*w*.44,y-h*.82,z+.076),.043,.03,gilt)
 }
 beam(v(x-w*.65,y,z+.03),v(x+w*.65,y,z+.03),.08,.08,gilt)
 star(x,y-h*.42,z+.1,w*.37,gilt,5,6);orb(x,y-h*.42,z+.19,w*.119,w*.119,.048,chalk)
}
function castle(){
 let z=-13
 for(let j of [-1,1]){
 tower(j*7.42,-17.3,1.45,7.72,4.45,azure,false)
 tower(j*2.09,-19,1.34,10.16,4.18,azure,false)
 box(j*5,3.12,z-1.83,6,6.24,3.15,stone,null,3)
 for(let y of [.33,3.45,5.87,6.22])box(j*5,y,z-1.83,6.34,.21,3.57,chalk)
 for(let i=0;i<7;i++)box(j*(2.64+i*.84),6.57,z-.26,.56,.68,.45,stone)
 for(let i=0;i<5;i++)windowAt(j*(3+i),4,z-.245,.418,1.24)
 tower(j*4.35,z+.24,1.49,7.31,4.1)
 herald(j*4.35,6.83,z+1.815,1.22,3.08)
 for(let a of [-1,1])pole(v(j*4.35+a*.52,6.83,z+1.81),v(j*4.35+a*.52,6.83,z+1.32),.063,.063,gilt)
 }
 box(0,4.14,z-1.93,6,8.28,4.18,stone,null,3)
 for(let y of [.23,4.8,5.07,8.16])box(0,y,z-1.99,6.13,.22,4.6,y==5.07?sand:chalk)
 for(let j of [-1,1]){
 for(let a of [2.16,2.65]){box(j*a,4.02,z+.31,.28,8.04,.34,chalk);box(j*a,.67,z+.31,.4,1.34,.68,sand)}
 windowAt(j*1.82,5.81,z+.2,.46,1.52)
 }
 tower(0,-15.21,2.11,9.91,4.42,0x2154a1)
 for(let i=-4;i<=4;i++)box(i*.665,8.54,z+.16,.435,.68,.38,stone)
 windowAt(0,.02,z+.26,2.64,4.12,true)
 for(let i=0;i<15;i++){
 let a=(i+.5)*PI/15
 box(1.749*cos(a),2.8+1.749*sin(a),z+.745,.35,.325,.22,i%2?chalk:stone,[0,0,a])
 }
 for(let [d,w,c] of [[.392,1.61,sand],[.53,1.48,navy],[.66,1.23,gilt],[.73,1.14,0xffefb2]])
 pole(v(0,6.82,z+d-.14),v(0,6.82,z+d),w,w,c,48)
 for(let i=0;i<12;i++){let a=i*PI/6;box(sin(a)*.945,6.82+cos(a)*.945,z+.81,.074,.206,.07,navy,[0,0,-a])}
 for(let a of [-.92,.78])beam(v(0,6.82,z+.88),v(.835*sin(a),6.82+.835*cos(a),z+.88),.084,.077,ink)
 orb(0,6.82,z+.93,.131,.131,.095,gilt,null,5)
 for(let j of [-1,1]){
 box(5*j,.66,z+2.49,6.8,1.32,.96,stone,null,3)
 box(5*j,1.34,z+2.49,6.91,.18,1.1,chalk)
 for(let i=0;i<7;i++)bush(j*(2.23+i*.93),1.56,z+2.45,.52)
 }
}
function bush(x,y,z,s=1,fl=true){
 puff(x,y,z,s,s*.76,s,pick([0x52a439,0x709e2e,0x4c992c,0x388658]),.72)
 if(fl)for(let i=0;i<20;i++){
 let a=r(0,tau),b=r(-.18,1.03)
 spray(x+cos(a)*cos(b)*s,y+sin(b)*s*.86,z+sin(a)*cos(b)*s,s*r(.1,.235),pick([rose,0xff254c,white,gold,0xff6340]),pick([0,2,4]))
 }
}
function tree(x,z,h=5,pink=false){
 let c=place===4?[0x236452,0x2d7462,0x356859]:place===7?[0x588147,0x6e9942,0x558444]:pink?[0xff8fa8,0xffabc5,0xffc6c4]:[0x80b94a,0x8abc44,0x9ec24a]
 curve([[x,-.25,z],[x-.15,h*.33,z+.12],[x+.15,h*.65,z],[x,h,z]],h*.085,.062,bark)
 for(let i=0;i<8;i++){
 let a=tau*i/8,u=x+cos(a)*h*.27,w=z+sin(a)*h*.27,b=h*r(.76,1.08)
 pole(v(x,h*.48,z),v(u,b,w),h*.048,.061,bark)
 puff(u,b,w,h*.29,h*.28,h*.31,pick(c),.73)
 }
 puff(x,h*1.16,z,h*.42,h*.28,h*.42,pick(c),.74)
 shade(x,z,h*.37,h*.37,.85);shade(x-2.05,z+1.2,h*.61,h*.51,.83)
 for(let i=0;i<35;i++)shade(x+r(-4,.5),z+r(-2,4),.7,.68,.51)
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
 let points=[]
 for(let i=0;i<=n;i++){
 let p=a.clone().lerp(b,i/n);p.y-=sin(PI*i/n)*drop
 points.push(p)
 }
 curve(points,.019,.019,trim,n*2,4)
 for(let i=0;i<n;i++){
 let p=points[i].clone().lerp(points[i+1],.5),w=.388*p.distanceTo(points[i])
 let g=new T.BufferGeometry()
 let l=p.clone().lerp(points[i],.85),u=p.clone().lerp(points[i+1],.85)
 attr(g,'position',[...l.toArray(),...u.toArray(),p.x-.09,p.y-w*2.6,p.z+.11],3);g.computeVertexNormals()
 geom(g,v(),unit,[red,0xffb829,0x138ca0,ivory,0xf35870,0x2d6ec8][i%6])
 }
}
function shop(x,z,w,h,c=red,kind=0){
 let d=w*.77
 box(x,h*.5,z-d*.5,w,h,d,0xffe0ac)
 poly([[-w/2,0],[w/2,0],[0,w*.63]],0xffe4bb,z-d,d,0,x,h)
 let timber=0x713529
 for(let y of [.28,h*.55,h-.124])box(x,y,z-d*.5,w+.28,.227,d+.26,timber)
 for(let j of [-1,1]){
 let X=x+j*(w*.5-.11)
 box(X,h/2,z,.23,h,.24,timber)
 beam(v(x,h+.67*w,z-d*.5),v(X+j*.68,h-.27,z-d*.5),.32,d+.97,c)
 for(let i=0;i<11;i++){
 let f=i/11,u=x+(X+j*.68-x)*f,y=h+w*.67-(w*.67+.27)*f
 box(u+j*.15,y-.008,z-d*.5,.52,.24,d+.99,col(c,r(.81,1.07)),[0,0,-j*.87],4)
 }
 beam(v(x,h+.67*w,z+.53),v(X+j*.68,h-.27,z+.53),.24,.24,timber)
 beam(v(x,h-.13,z+.06),v(X,h*.62,z+.06),.17,.18,timber)
 beam(v(x,h-.13,z+.06),v(X,h-.13+w*.26,z+.06),.16,.15,timber)
 windowAt(x+j*w*.267,.79,z+.07,w*.22,h*.345)
 windowAt(x+j*w*.245,h*.62,z+.084,w*.141,h*.292)
 }
 windowAt(x,.04,z+.06,w*.195,h*.423,true)
 box(x,h*1.09,z,.206,w*.89,.23,timber)
 rim(x,h+w*.259,z+.22,w*.118,.089,timber,0,false)
 pole(v(x,h+w*.259,z+.15),v(x,h+w*.259,z+.215),w*.119,w*.119,0xffca51,22,2)
 star(x,h+w*.26,z+.27,w*.081,red,0,6)
 box(x-w*.334,h+w*.284,z-d*.5,.74,w*.52,.81,mid,null,3)
 box(x-w*.334,h+w*.542,z-d*.5,.95,.26,1.02,sand)
 for(let i=0;i<13;i++){
 let X=x+w*(i-6)/13,k=i%2?chalk:c
 box(X,h*.53-.24,z+.684,w/13+.01,.103,1.53,k,[.37,0,0])
 orb(X,h*.53-.56,z+1.38,w/26,.21,.074,k)
 }
 for(let j of [-1,1]){
 box(x+j*w*.244,h*.612,z+.28,w*.24,.22,.5,wood)
 for(let i=0;i<35;i++)spray(x+j*w*.244+r(-.116,.116)*w,h*.61+r(.023,.4),z+.53,r(.07,.19),i<19?0x5d9622:pick([rose,white,red]),i<19?5:2)
 }
 shade(x,z,w*.69,2.2,.8)
}
