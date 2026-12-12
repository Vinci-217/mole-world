// Static scenery uses the same vertex colours, sunlight and flower atlas as the meadow.
function strand(x,y,z,len){
 const pts=[]
 let a=r(0,tau)
 for(let i=0;i<=len*6;i++){
 let t=i/6,u=x+.13*sin(t*3+a)
 pts.push(v(u,y-t,z+.15*sin(t*2)))
 spray(u,y-t,z+.1,.29*(1-.55*t/len),pick([0x589137,0x95bf3e,0x57a54b,0x276641]))
 if(r()<.28)spray(u+.11,y-t,z+.27,r(.064,.119),pick([cream,gold,lilac]),1)
 }
 if(pts.length>2)curve(pts,.036,.008,0x387528,10,4)
}
function boards(x,z,w,d,h=0,angle=0){
 for(let j=0;j<2;j++){
 let X=x+(j-.5)*w*.86
 cyl(X,h-.12,z,.096,2.21,wood,0,.077,8)
 cyl(X,h+2.04,z,.113,.13,trim,0,.111,8)
 }
 for(let j=0;j<6;j++)box(x,h+1.02+.186*j,z,w,.18,.146,col(wood,r(.71,1.04)))
 for(let y of [.9,2.065])box(x,h+y,z,w+.15,.091,.27,trim)
 for(let j of [-1,1])box(x,h+2.23,z,w*.58,.104,.54,0x974323,[0,0,j*.4])
 for(let j of [-1,1]){
 let u=x+j*w*.218
 box(u,h+1.52,z+.086,w*.355,.79,.046,j<0?0xffedbf:0xebc58d,[0,0,-j*.072])
 orb(u,h+1.87,z+.125,.052,.051,.035,red)
 for(let k=0;k<5;k++)box(u,h+1.41-k*.055,z+.113,w*r(.148,.28),.015,.009,0x975c39,[0,0,-j*.072])
 if(j==1)star(u,h+1.625,z+.114,.162,red,0,6)
 else heart(u,h+1.623,z+.12,.122,red)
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
}
function hedgeWall(){
 for(let j of [-1,1]){
 let x=3.91*j
 for(let i=0;i<9;i++){
 let d=i%2?.42:0
 for(let k=0;k<10;k++){
 let u=6.17+k*1.17+d
 box(u*j,.26+i*.484,-7.42,1.147,.475,1.36,pick([0x9f9781,0xac9a83,0xaaa58e,0xb4ab9a,0x8b9382]))
 }
 }
 for(let k=0;k<10;k++){
 let u=6.01+k*1.18
 box(j*u,4.43,-7.39,1.19,.23,1.54,0xbaaa90)
 box(j*u,4.89,-7.43,.74,.79,1.39,0xc6b595,null,3)
 strand(u*j,4.68,-6.56,r(1.18,3.43))
 }
 // octagonal stone piers
 cyl(x,-.3,-6.91,1.46,6.87,0xe3c69d,3,1.38,8)
 for(let [y,w,c] of [[.25,1.63,sand],[.68,1.56,0xb59573],[4.77,1.47,0xae9075],[5.97,1.5,0xbda378],[6.24,1.63,stone]])cyl(x,y,-6.91,w,.236,c,0,w+.031,8)
 for(let m=0;m<8;m++){
 let a=m*PI/4
 box(x+1.23*cos(a),6.91,-6.91+1.23*sin(a),.61,.91,.73,0xe6cda2,[0,-a,0],3)
 }
 herald(x,5.78,-5.467,1.44,3.02,j<0?0x13558e:0xa91c32)
 for(let b of [-1,1])strand(x+b*1.09,6.53,-5.95,r(.77,2.68))
 let k=x+.17
 cyl(k,6.44,-6.9,.055,2.22,trim)
 orb(k,8.64,-6.9,.115,.16,.115,gilt,null,5)
 banner(k,8.16,-6.91,1.69,j<0?0x2482ae:0xce2836)
 let l=x-j*1.01
 beam(v(l,3.02,-5.92),v(l,3.02,-5.24),.09,.09,trim)
 lamp(l,2.51,-5.23,1.47)
 shade(x,-6.83,2.5,2.62,.91);block(x,-6.82,2.15)
 }
 // stone voussoirs and inset trim
 for(let i=0;i<19;i++){
 let a=(i+.5)*PI/19,x=cos(a),y=sin(a)
 for(let [rad,depth,thick,c] of [[2.58,1.75,.28,0x75655e],[3.01,1.63,.72,i%2?0xe5c7a4:0xd1b793],[3.43,1.87,.2,0xb69677]])
 box(rad*x,2.99+rad*y,-6.95,thick,2*rad*Math.tan(PI/38)*.99,depth,c,[0,0,a])
 if(i%2==0)strand(x*3.61,3+y*3.57,-5.91,r(.39,1.16))
 }
 for(let j of [-1,1]){
 box(2.56*j,1.5,-6.88,.36,3,1.64,0x977456)
 box(2.56*j,2.98,-6.88,.54,.24,1.87,stone)
 }
 for(let [s,z,c] of [[.932,-6.09,0x725039],[.811,-5.94,gilt],[.73,-5.86,0x184c68]]){
 pole(v(0,6.17,z-.31),v(0,6.17,z),s,s,c,36)
 }
 star(0,6.17,-5.76,.61,gilt,5,8);orb(0,6.17,-5.61,.216,.216,.097,0x75fff1,null,2)
 shade(0,-6.9,5,2.35,.66)
}
let iron,opened=false,lift=0
function portcullis(){
 let g=new T.Group();scene.add(g);iron=g
 const m=new T.MeshBasicMaterial({color:0x302e38}),bronze=new T.MeshBasicMaterial({color:0xb18849})
 function bar(x,y,z,w,h,d,mat=m,a=0){
 let q=new T.Mesh(new T.BoxGeometry(w,h,d),mat)
 g.add(q);q.position.set(x,y,z);q.rotation.z=a
 }
 for(let i=-5;i<=5;i++){
 let u=.43*i,h=3+sqrt(6.26-u*u)
 bar(u,h*.5,0,.086,h,.142)
 for(let y of [.28,1.47,2.98,4.08])bar(u,y,.132,.142,.142,.045,bronze,.785)
 }
 for(let y of [.28,1.47,2.98,4.08])bar(0,y,.019,4.75,.119,.18)
 for(let i of [-1,0,1,2])for(let j of [-1,1])bar((i-.5)*1.01+j*.23,2.23,.005,.079,1.52,.09,m,j*.34)
 iron.position.z=-6.91
 updates.push(()=>{
 lift=lerp(lift,opened?1:0,1-Math.exp(-frameDelta*2))
 iron.position.y=lift*5.8
 iron.scale.y=1-lift*.99
 iron.visible=lift<.977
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
 for(let i=0;i<6;i++)cyl(x,7.39+i*.41,z,3.18-i*.48,.421,col(0x237881,r(.8,1.1)),4,2.56-i*.48>0?2.56-i*.48:.025,8)
 cyl(x,9.62,z,.061,1.69,wood);banner(x,10.84,z,2.34,red)
 herBell(x,6.71,z+.47)
 for(let i of [-1,1])lamp(x+1.83*i,4.46,z+1.86,1.24)
 block(x,z,2.47)
}
function herBell(x,y,z){
 cyl(x,y-.63,z,.61,1.01,gilt,5,.33)
 rim(x,y-.6,z,.61,.065,brass,5);orb(x,y-.69,z,.14,.145,.14,wood)
 cyl(x,y+.36,z,.099,.71,trim)
}
function pavilion(x,z){
 const V=(a,b,c)=>v(x+a,b,z+c)
 for(let i=0;i<16;i++){
 let a=tau*i/16,b=tau*(i+1)/16
 let c=i%2?0xe45937:cream
 let p=V(2.57*sin(a),2.51,2.57*cos(a)),q=V(2.57*sin(b),2.51,2.57*cos(b))
 const tri=(a,b,c,k)=>{
 let g=new T.BufferGeometry();attr(g,'position',[...a.toArray(),...b.toArray(),...c.toArray()],3);g.computeVertexNormals();geom(g,v(),unit,k)
 }
 tri(p,q,V(0,5.57,0),c)
 let u=p.clone().lerp(q,.5);u.y-=.39;tri(p,q,u,c)
 if(i>=2&&i<14){
 let k=V(2.3*sin(a),0,2.3*cos(a)),l=V(2.3*sin(b),0,2.3*cos(b))
 tri(p,q,k,c);tri(k,l,q,c)
 }
 if(i%2===0)pole(p,V(2.51*sin(a),0,2.51*cos(a)),.071,.066,trim)
 }
 shade(x,z,3.58,3.58,.85);cyl(x,0,z,.077,6.24,wood)
 banner(x,6.04,z,1.34,red)
 lamp(x,2.19,z+2.33,1.16)
 for(let i of [-1,1])box(x+i*.7,.39,z+.75,1.2,.79,1.11,wood)
}
function outpost(){
 meadow();hedgeWall();portcullis()
 towerPost(-7.84,-4.72);pavilion(7.19,-2.91)
 boards(-4.67,.29,2.06)
 for(let j of [-1,1]){
 tree(9.01*j,3.54,7.57)
 for(let i=0;i<6;i++)tree(j*r(3.23,14),r(-16,-11),r(5,9))
 rail(v(1.94*j,0,9.42),v(1.94*j,0,3.93),3,false,true)
 for(let z of [4.03,9.36])lamp(j*1.94,1.57,z,.94)
 for(let i=0;i<12;i++){
 let a=r(2.97,6.41),z=r(.4,9.12)
 if(i%3===0)bush(j*a,.31,z,r(.39,.79))
 else geom(pebble,v(j*a,.03,z),v(.58,r(.3,.75),.59),pick([0x787871,0x8d8b68,0xa6a188]))
 }
 for(let i=0;i<11;i++)bush(j*r(2.7,13),.26,r(-5.69,-4.12),r(.4,.91),false)
 }
 for(let i=0;i<19;i++){
 let z=3.99+i*.29
 box(0,.048,z,3.84+r(-.08,.09),.15,.283,col(0xb17448,r(.87,1.13)),null,1)
 for(let j of [-1,1])cyl(j*1.74,.127,z,.037,.011,trim,0,.037,6)
 }
 for(let i=0;i<134;i++){
 let z=r(-7,3.91),x=r(-1.96,1.96),s=r(.04,.314)
 geom(pebble,v(x,.015,z),v(s,.065,s*.64),pick([0xdfb780,0xeacc9b,0xc9a173]),[0,r(-.5,.5),0],1)
 }
 for(let j of [-1,1]){
 for(let i=0;i<6;i++){
 let z=-8.7-i*1.37
 pine(j*(2.09+i*.17),z,r(7,13));bush(j*r(1.77,3.57),.14,z,.86,false)
 }
 }
 // Canvas sacks stored beside the tent
 for(let row=0;row<3;row++)for(let i=0;i<3-row;i++){
 let x=4.12+.86*i+.42*row,y=.214+.341*row,z=.15+.064*sin(i*4+row)
 let angle=.074*sin(row*2+i)
 orb(x,y,z,.514,.244,.357,0xc49156,[0,angle,0])
 orb(x,y+.022,z,.509,.238,.342,0xe6bc7f,[0,angle,0])
 for(let k of [-1,1])box(x+k*.206,y+.066,z+.326-k*.206*angle,.037,.148,.022,0x9d643d,[0,k*.32,0])
 }
 shade(5,.13,1.96,.83,.55);block(5,.16,1.39)
 action('升起铁闸',0,2.1,-6.72,'gate',gate,2.67)
 action('读布告',-4.67,1.48,.3,'read',memory,1.22)
 action('敲响塔钟',-7.84,6.54,-3.42,'bell',bells,1.5)
 way(8,7.19,2.1,-.48)
}
