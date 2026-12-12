function ground(kind=0){
 let m=draw(new T.PlaneGeometry(85,85).rotateX(-PI/2),`varying vec3 W;void main(){W=position;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec3 W;uniform float kind;void main(){
 vec2 p=W.xz,q=p+vec2(0.,3.8);
 float d=length(q),a=atan(q.y,q.x);
 vec2 b=p*vec2(1.3,2.1);
 float section=floor(d*2.08);
 if(d<7.2&&kind==0.)b=vec2((a/6.283185+.5)*floor(section*3.8+1.),d*2.08);
 else b.x+=mod(floor(b.y),2.)*.5;
 if(kind==1.)b=p*.9;
 vec2 f=abs(fract(b)-.5);
 float m=max(f.x,f.y);
 float value=hash(floor(b));
 float pat=noise(p*4.)*.115+noise(p*31.)*.056;
 vec3 tile=mix(vec3(.82,.67,.541),vec3(1.,.91,.74),value);
 if(kind==0.&&(section==6.||section==12.||section==14.))tile*=vec3(.74,.62,.53);
 if(kind==0.&&section==9.)tile=mix(tile,vec3(1.,.965,.82),.64);
 if(kind==1.)tile=mod(floor(b.x)+floor(b.y),2.)==0.?vec3(.98,.864,.72):vec3(.25,.26,.36);
 tile*=1.02-.12*smoothstep(.41,.485,m)-.18*smoothstep(.46,.5,m)+.08*smoothstep(.35,.46,fract(b.y)-.0);
 if(kind==3.)tile=mix(vec3(.65,.8,.95),vec3(1.,1.,1.1),noise(p*.77)*.85+.21);
 if(kind==4.)tile=mix(vec3(.055,.28,.27),vec3(.33,.57,.26),noise(p*.93));
 if(kind==4.||kind==3.){
 float path=abs(p.x-1.1*sin(.63*p.y));
 tile=mix(tile,kind==4.?vec3(.62,.47,.32):vec3(.71,.79,.89),smoothstep(1.4,1.95,3.42-path+noise(p*3.)*.5)*.82);
 }
 vec3 c=tile*(.88+pat);float occ=shade(p)*(.49+.51*sunOcclusion(W));
 c*=mix(vec3(.45,.53,.72),vec3(1.07,1.045,1.),occ);
 gl_FragColor=vec4(atmosphere(light(c),W),1.);
 }`,{kind:{value:kind}})
}
function fountain(x,z){
 block(x,z,2.92);shade(x,z,3.68,3.6,.91)
 for(let [y,R,b,h,c] of [[0,2.71,2.7,.18,sand],[.18,2.57,2.53,.29,stone],[.45,2.56,2.62,.14,sand],[.59,2.69,2.69,.135,chalk],[.728,2.45,2.45,.033,0x26bee1],[.75,.74,.45,.73,sand],[1.48,1.09,1.17,.18,chalk],[1.66,.31,.16,.65,stone]])cyl(x,y,z,R,h,c,0,b,48)
 rim(x,.74,z,2.572,.118,chalk);rim(x,.31,z,2.581,.042,gilt,5)
 rim(x,1.665,z,1.13,.057,gilt,5)
 for(let i=0;i<22;i++){
 let a=tau*i/22;orb(x+2.56*sin(a),.419,z+2.56*cos(a),.122,.125,.124,gilt,null,5)
 }
 let water=draw(new T.CircleGeometry(2.49,60).rotateX(-PI/2),`varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`
 varying vec2 p;void main(){float t=time*1.3;float r=length(p);float f=noise(p*6.+sin(p*5.+t))*.26+sin(18.*r-4.*t)*.06;
 vec3 c=mix(vec3(.0,.53,.79),vec3(.34,1.,.94),.19*r+f);c+=vec3(.43)*smoothstep(.55,.72,noise(4.*p+f));gl_FragColor=vec4(light(c)+vec3(.0,.08,.086),1.);}`)
 water.position.set(x,.785,z)
 for(let j=0;j<12;j++){
 let a=j*PI/6,len=j%2?1.94:2.24
 let line=curve([v(x+.52*cos(a),1.61,z+.52*sin(a)),v(x+1.26*cos(a),j%2?1.77:1.98,z+1.26*sin(a)),v(x+1.7*cos(a),1.61,z+1.7*sin(a)),v(x+len*cos(a),.82,z+len*sin(a))],.031,.017,0x6ce9ff,16,5)
 for(let i=0;i<13;i++){
 let p=line.getPoint(r(.6,1))
 orb(p.x+r(-.11,.11),p.y+r(-.11,.15),p.z+r(-.11,.11),.026,.039,.026,0xc7ffff,null,2)
 }
 }
 heart(x,2.76,z,.62,gilt,5);heart(x,2.76,z+.16,.477,0xff3a58);heart(x,2.76,z+.252,.311,0xff92a7)
 for(let j of [-1,1])for(let i=0;i<3;i++)orb(x+j*(.645+.088*i),2.53+i*.14,z,.35+i*.07,.094,.123,ivory,[0,0,j*(.17+i*.19)])
 cyl(x,2.16,z,.34,.12,gilt,5)
 action('许愿',x,1.8,z,'wish',wish,2.68)
}
function plaza(){
 ground();castle();fountain(0,-3.8)
 for(let j of [-1,1]){
 shop(j*11.56,-7.17,6.25,5.42,j<0?0x317797:0xc2412a)
 shop(j*12.8,-1.72,5.13,5.68,j<0?0xbe3933:jade)
 tree(j*7.8,-6.97,4.5);tree(j*8.86,.03,5.56,j<0)
 for(let a of [2.1,-3.71,-8.42]){
 lightPost(j*(a>0?5.97:6.29),a,3.38)
 planter(j*(a>0?6.89:7.64),a,1.03)
 }
 for(let i=0;i<6;i++)bush(j*(4.86+i*.86),.479,4.39,.84)
 for(let i=0;i<3;i++)planter(j*(5.95+i*.97),-9.49,.64)
 for(let i=0;i<2;i++){let x=j*(4.23+i*2.8);lightPost(x,-10.2,2.68)}
 pennants(v(j*11,8.41,1.7),v(j*3.52,8.46,-11.28),1.72,18)
 pennants(v(j*13,6.84,-7.1),v(j*5.31,6.21,-11.5),1.31,12)
 }
 way(1,0,2.06,-11.46);way(2,11.56,1.51,-7.04);way(3,-11.56,1.51,-7.04)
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
function hall(){
 ground(1)
 // Great hall
 box(0,7,-11.1,28,15,1,0xf1c68d,null,3)
 box(0,14,0,29,1,30,0x4a2628)
 box(0,.015,2,3.83,.025,26,0xa81136)
 for(let j of [-1,1]){
 for(let x of [1.64,1.81])box(j*x,.037,1.21,.051,.018,24,brass)
 for(let i=0;i<19;i++)box(1.735*j,.047,5-i*.61,.093,.012,.093,gilt,[0,.78,0])
 box(j*11,7,1,.84,15,30,0xc78e61,null,3)
 for(let z of [-9.62,-5.2,-1,3.2,7.4]){
 let x=j*7.16
 cyl(x,0,z,.495,13.6,0xf2d498,3,.43,12)
 for(let [y,R,c] of [[0,.78,sand],[.32,.625,gilt],[.54,.54,mid],[6,.56,mid],[6.27,.7,gilt],[6.56,.81,chalk],[10,.59,gilt]])cyl(x,y,z,R,.26,c)
 shade(x,z,1.38,1.38,.83)
 for(let n=0;n<7;n++){
 let a=PI*(n+.5)/7
 box(x,6.84+2.1*sin(a),z+2.1+2.1*cos(a),.72,.67,1.03,stone,[-a,0,0])
 }
 lamp(x-j*.82,3.74,z,1.73)
 beam(v(x,4.26,z),v(x-j*.82,4.26,z),.11,.11,gilt)
 if(z<3)herald(j*7.17,6,z+.6,1.06,2.65)
 }
 for(let z of [-7.52,-3.29,.94,5.24]){
 box(9.79*j,3.48,z,.83,6.79,3.76,0x4b2527)
 for(let i=0;i<6;i++){
 box(9.45*j,i+.57,z,.93,.15,3.76,wood)
 for(let n=0;n<15;n++)box(9.43*j,i+.99,z+1.67-n*.236,.74,r(.48,.84),.218,pick([0x983c28,navy,0x48674d,mid,red]))
 }
 }
 windowAt(j*5.3,2.48,-10.55,1.41,6.06)
 herald(j*3.58,9.4,-10.25,1.31,5.65)
 for(let z of [-6,-2.82,1.28]){
 box(j*5,.72,z,2.53,.21,.78,mid);box(j*5,1,z+.32,2.56,.87,.15,wood)
 for(let k of [-1,1])box(j*5+k,.36,z,.22,.72,.54,trim)
 shade(5*j,z+.16,2.02,1.03,.68);block(5*j,z,1.35)
 }
 }
 for(let y of [.25,1.58,9.64,9.93,12])box(0,y,-10.54,23,.25,.38,mid)
 // Rose window
 for(let [d,w,c] of [[.19,2.91,trim],[.27,2.74,gilt],[.34,2.55,navy]])pole(v(0,6.84,-10.59),v(0,6.84,-10.59+d),w,w,c,60)
 for(let i=0;i<12;i++){
 let a=i*PI/6
 for(let [w,h,d,c] of [[.417,1.209,-10.24,gilt],[.36,1.166,-10.18,i%2?0x61daff:0xff6578]]){
 orb(1.33*sin(a),6.84+1.33*cos(a),d,w,h,.062,c,[0,0,-a],2)
 }
 }
 rim(0,6.84,-10.01,1.19,.066,gilt,5,false);star(0,6.84,-10,1.18,gilt,5,8);orb(0,6.84,-9.7,.477,.477,.17,0xfffa94,null,2)
 shade(0,-6.93,6,2.34,.91)
 for(let i=0;i<4;i++){
 box(0,.143+i*.28,-8.97,7-i*.75,.28,5.3-i*.77,stone)
 box(0,.288+i*.28,-8.97,3.32-i*.14,.025,5.24-i*.77,red)
 }
 box(0,2.76,-8.98,2.35,3.28,.3,gilt)
 box(0,2.74,-8.78,2.03,3.01,.18,0xa30c37)
 box(0,1.72,-8.18,2.34,.85,1.37,sienna)
 box(0,2.13,-8.16,2.37,.36,1.48,red)
 for(let j of [-1,1]){
 cyl(1.23*j,1.15,-8.92,.15,3.41,gilt,5)
 orb(1.23*j,4.58,-8.92,.211,.243,.211,brass)
 box(1.08*j,2.38,-8.08,.3,.46,1.55,gilt)
 lamp(j*2.8,2.97,-7.71,1.63);cyl(j*2.8,.71,-7.71,.111,2,gilt)
 }
 star(0,3.67,-8.61,.51,brass,5,6)
 for(let z of [-3,2]){
 let h=z<0?6.63:8.54
 rim(0,h,z,1.73,.074,gilt,5)
 cyl(0,h+1.07,z,.055,6,gilt)
 for(let i=0;i<10;i++){
 let a=i*PI/5,x=sin(a)*1.74,u=z+cos(a)*1.74
 if(i%2==0)beam(v(x,h,u),v(0,h+1.42,z),.047,.049,gilt)
 cyl(x,h,u,.1,.36,chalk);orb(x,h+.46,u,.083,.183,.087,0xffe599,null,2);lamps.push([x,h+.48,u,.61])
 }
 }
 action('奏响钟声',0,3.16,-7.53,'bell',bells,2.1)
 way(0,0,1.8,13)
}
function street(){
 ground(2)
 for(let i=-2;i<=2;i++)shop(i*6.32,-9.5,6.12,i?5.76:6.33,[0x954f54,red,azure,jade,mid][i+2])
 for(let j of [-1,1]){
 shop(j*11.21,-2.92,5.15,6.23,j<0?jade:red)
 tree(j*9.23,1.2,5.61,j>0)
 planter(7.44*j,-5.57,.937)
 for(let z of [-6.29,.28])lightPost(j*7.21,z,3.31)
 for(let z of [-1.68,2.28])planter(j*6.7,z,1.11)
 pennants(v(j*10,7.26,-1.9),v(0,8.21,-9.32),1.79,14)
 for(let i=0;i<4;i++)bush(j*(5+i*.91),.42,4.61,.8)
 for(let y of [0,.49]){
 let x=3.71*j,z=-5.7-y*1.56
 box(x,.256+y,z,1.89,.51,1,mid);shade(x,z,1.39,.82)
 for(let k=0;k<3;k++)box(x,.125+k*.18+y,z+.52,1.93,.142,.096,wood)
 for(let k=0;k<22;k++)orb(x+r(-.86,.86),.59+y+r(0,.178),z+r(-.41,.41),.142,.142,.142,y==0?0xe02432:gold)
 block(x,z,1.14)
 }
 }
 // Tailor's dress stand and a paw-shaped shop sign
 cyl(-5.72,0,-5.72,.53,.15,wood);cyl(-5.72,.12,-5.72,.056,1.92,mid)
 orb(-5.72,2.04,-5.72,.19,.21,.19,gilt)
 cyl(-5.72,.56,-5.72,.63,.86,red,0,.219)
 cyl(-5.72,.565,-5.72,.64,.091,gilt,5,.596)
 orb(-5.72,1.63,-5.72,.371,.398,.246,red)
 for(let j of [-1,1])orb(-5.72+j*.396,1.78,-5.72,.211,.18,.169,red)
 star(-5.72,1.62,-5.44,.127,gilt)
 block(-5.72,-5.72,1.07)
 cyl(5.83,0,-5.57,.91,.48,sand);rim(5.83,.49,-5.57,.87,.134,wood)
 orb(5.83,1.19,-5.57,.665,.68,.63,0xffaa48)
 for(let i of [-1,1]){
 cyl(5.83+i*.332,1.59,-5.57,.32,.63,0xffa946,0,.024)
 orb(5.83+i*.243,1.27,-4.978,.061,.077,.057,ink)
 orb(5.83+i*.11,1.05,-4.94,.159,.121,.089,cream)
 orb(5.83+i*.34,.725,-5.051,.192,.191,.23,cream)
 }
 orb(5.83,1.13,-4.83,.062,.045,.053,ink);block(5.83,-5.57,1.26)
 action('服装店',-5.72,2.84,-5.76,'coat',tailor,1.51)
 action('宠物店',5.83,2.88,-5.54,'pet',adopt,1.56)
 way(0,0,1.38,-8.54);way(4,11.21,1.42,-2.8)
}
function pine(x,z,h,snowy){
 let R=h*.253
 cyl(x,0,z,R*.16,h*.69,bark);shade(x,z,R*1.44,R*1.36,.79)
 for(let i=0;i<5;i++){
 let w=R*(1-.14*i),y=h*(.12+.147*i),m=h*.318
 cyl(x,y,z,w,m,0x176350,0,.028,11)
 cyl(x,y+.075*h,z,w*.953,m*.824,snowy?0xf2faff:0x2e7851,0,.02,11)
 if(snowy&&abs(x)<11&&z>-11){
 let st=seed
 for(let k=0;k<13;k++){
 let a=k*tau/13+i
 let dx=x+w*.63*sin(a),dz=z+w*.63*cos(a)
 geom(pebble,v(dx,y+.106*h,dz),v(.21*w,.105*w,.376*w),pick([0xe2edff,0xfeffff,0xd4e8ff]),[.54,a,0,'YXZ'])
 if(i<4&&k%3===0)orb(x+w*.939*sin(a),y+.068*h,z+w*.939*cos(a),.106,.134,.106,k%2?red:gilt,null,k%2?0:5)
 }
 seed=st
 }
 }
 block(x,z,R*.75)
}
function snow(){
 ground(3)
 for(let i=0;i<54;i++){
 let a=i*2.4,R=r(18,24)
 pine(cos(a)*R,sin(a)*R,r(4,11),true)
 }
 shop(0,-9.75,6.73,5.4,0xa42e28)
 for(let j of [-1,1])for(let i=0;i<11;i++){
 let t=i/10
 orb(j*3.93*t,10.08-4.67*t,-9.24,.47,.41,.46,0xf7fcff)
 orb(j*3.18*t,2.45,-8.41,.46,.18,.31,0xfaffff)
 }
 for(let j of [-1,1]){
 for(let i=0;i<6;i++){
 let x=j*r(5.45,9.9),z=i*2.92-9
 pine(x,z,r(4.68,8.57),true)
 orb(x,.04,z,2,.58,1.94,0xc7eaff)
 }
 lightPost(j*4.17,-5.99);lightPost(j*5.85,1.58)
 pennants(v(j*7.4,4.31,-4.3),v(0,7.38,-9.41),1.22,11)
 }
 let X=-2.73,Z=-3.56
 shade(X,Z,1.83,1.42)
 for(let [h,w] of [[.77,.96],[1.84,.724],[2.86,.58]])orb(X,h,Z,w,w,w,0xf2faff)
 cyl(X,3.24,Z,.77,.11,navy);cyl(X,3.29,Z,.469,.67,navy);cyl(X,3.37,Z,.484,.18,red)
 cyl(X,2.35,Z,.638,.22,red);box(X+.231,2.07,Z+.69,.3,.692,.14,red,[.17,0,.23])
 for(let j of [-1,1]){
 orb(X+j*.24,2.89,Z+.526,.069,.082,.066,ink)
 beam(v(X+.51*j,1.76,Z),v(X+1.36*j,2.34,Z),.088,.079,trim)
 orb(X+j*1.35,2.35,Z,.171,.24,.145,red)
 }
 pole(v(X,2.75,Z+.51),v(X+.12,2.75,Z+1.03),.101,.014,0xf9601d)
 for(let y of [1.47,1.79,2.09])orb(X,y,Z+.72,.084,.084,.084,navy)
 block(X,Z,1.26)
 action('摇落初雪',X,4.59,Z,'snow',snowfall,1.9)
 way(0,.02,1.35,-8.32);way(4,5.71,2.63,-2.26)
 let g=new T.BufferGeometry(),a=[]
 for(let i=0;i<1200;i++)a.push(r(-14,14),r(0,13),r(-14,8))
 attr(g,'position',a,3)
 let snowflakes=new T.Points(g,new T.ShaderMaterial({uniforms:{...shared},vertexShader:`uniform float time;void main(){vec3 p=position;p.y=mod(p.y-time*.87,13.);p.x+=sin(time*.68+position.z+p.y*.43);vec4 mv=viewMatrix*vec4(p,1.);gl_PointSize=clamp(46./-mv.z,1.,12.);gl_Position=projectionMatrix*mv;}`,fragmentShader:`void main(){if(length(gl_PointCoord-.5)>.5)discard;gl_FragColor=vec4(.94,.98,1.,.85);}`,transparent:true,depthWrite:false}))
 scene.add(snowflakes);updates.push(t=>g.setDrawRange(0,t<storm?1200:205))
}
function grove(){
 ground(4)
 for(let i=0;i<42;i++){
 let a=i*2.4,R=r(18,23)
 pine(cos(a)*R,sin(a)*R,r(6,13))
 }
 for(let j of [-1,1]){
 for(let i=0;i<5;i++){
 let x=r(5.8,9.6)*j,z=i*3.36-9
 tree(x,z,r(5.3,8.2))
 lamp(x-j*.81,2.57,z,1.22)
 pole(v(x-j*.81,2.82,z),v(x-j*.81,6.2,z),.023,.023,brass)
 for(let u=0;u<5;u++)bush(j*r(4.4,10.7),.37,z+r(-1,1),r(.59,1.33),false)
 }
 }
 for(let i=0;i<21;i++){
 let a=i*PI/20
 box(3.41*cos(a),1.76+3.41*sin(a),-8.13,.64,.83,1.21,0x7e9789,[0,0,a])
 bush(3.74*cos(a),1.96+3.74*sin(a),-8.13,.44,false)
 }
 for(let j of [-1,1])cyl(j*3.41,0,-8.13,.64,1.81,0x6e8375)
 for(let i=0;i<52;i++){
 let x=pick([-1,1])*r(3.87,7.38),z=r(-9,4),h=r(.24,.92)
 cyl(x,0,z,.164,h,stone,0,.12)
 orb(x,h,z,h*.58,h*.36,h*.58,pick([0xde473a,0xaa57ef,0x2aa3f3]),null,2)
 for(let k=0;k<6;k++){let a=k*PI/3;orb(x+cos(a)*h*.42,h*1.21,z+sin(a)*h*.42,h*.089,h*.083,h*.089,cream,null,2)}
 orb(x,h*1.341,z,h*.134,h*.059,h*.131,white,null,2)
 }
 for(let [x,z,s] of [[-2.9,-2.3,1.8],[2.14,-5.97,1.57],[3.76,.65,1.14]]){
 geom(pebble,v(x,.24,z),v(.76,.55,.76),0x61847a)
 pole(v(x,.24,z),v(x,s,z),.37,.25,0x39a3ca,6,2);pole(v(x,s,z),v(x,s+.56,z),.25,.01,0x95fff4,6,2)
 block(x,z,.86)
 }
 way(2,-6.31,2.31,-4.47);way(3,6.34,2.31,-4.47);way(6,0,2.32,-8.02)
 action('唤醒萤火',-2.9,3.01,-2.3,'light',fireflies,1.2)
 motes(394,1)
}
