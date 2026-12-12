// A planar reflection is recomputed from the observer's eye on the opposite side of the lake.
let terrain,refCam=new T.PerspectiveCamera(),refKey=''
function bank(x,z){
 let t=z-5.25+.066*x*x+.45*sin(x*.77)
 let shore=sm((t+1.6)*.4)
 let beach=.44+.17*sin(x*.54)+.16*cos(z*.51)+.4*sin(x*.29-z*.36)
 if(t>-3)return lerp(-.68,beach,shore)
 let d=hypot(x*.91,z+4.5)
 return lerp(-.85,2.62+1.7*sin(x*.36)+.98*cos(z*.6),sm((d-12.52)/5))
}
function lake(){
 let k=scene.children.length;meadow();terrain=scene.children[k]
 for(let j of [-1,1]){
 for(let i=0;i<18;i++){
 let a=j*i*.102,R=r(16.4,19.51)
 pine(R*sin(a),-4.5-R*cos(a),r(4,9))
 }
 for(let i=0;i<20;i++){
 let x=r(2.3,11)*j,z=5.3-.065*x*x+r(-.47,.51)
 let s=r(.27,1.08)
 geom(pebble,v(x,.01,z),v(s,.47*s,.85*s),pick([0x9b9579,0x778878,0xb27753]))
 }
 tree(7.84*j,5.33,6.84,j<0);tree(12*j,3.78,5.2)
 for(let i=0;i<5;i++)tree(j*r(4,16),r(15,18),r(4,7))
 rail(v(j*1.58,.36,10.1),v(j*1.58,.36,.11),5,false,true)
 for(let z of [.05,6.14,10.04])lamp(1.58*j,1.92,z,.975)
 }
 for(let i=0;i<48;i++){
 let z=12.1-i*.315
 box(0,.33,z,3.49+r(-.12,.12),.174,.305,col(wood,r(.91,1.29)),null,1)
 for(let j of [-1,1])cyl(1.45*j,.418,z,.031,.016,trim,0,.031,6)
 }
 for(let j of [-1,1])for(let z of [-2.7,-.15,2.15,4.08]){
 cyl(j*1.56,-1.14,z,.136,1.96,trim)
 cyl(j*1.56,.76,z,.152,.1,brass)
 }
 for(let i=0;i<91;i++){
 let x=pick([-1,1])*r(2.31,8.31),z=r(-4.51,4.64)-abs(x)*.42
 if(bank(x,z)>-.16)continue
 let w=r(.17,.48)
 cyl(x,.01,z,w,.019,pick([0x78b441,0x6fba72,0x529549]),0,w,12)
 if(i%4===0){
 for(let j=0;j<8;j++){
 let a=j*PI/4
 orb(x+.09*cos(a),.16,z+.09*sin(a),.054,.142,.085,j%2?0xff85aa:0xffd0d4,[0,-a,-.86,'YXZ'])
 }
 orb(x,.135,z,.08,.063,.08,gold)
 }
 }
 for(let i=0;i<22;i++){
 let x=r(5,9),z=r(-2,2)
 cyl(x,0,z,.027,r(.65,1.44),0x6a982b)
 }
 // Shoreline lighthouse and fishing dinghy
 let x=8.38,z=-16.19
 cyl(x,-1,z,1.88,7.5,stone,3,1.26)
 cyl(x,3.4,z,1.558,1.15,red,0,1.46)
 cyl(x,6.49,z,1.77,.27,navy)
 cyl(x,6.74,z,.95,1.62,0xffe686,2)
 for(let i=0;i<9;i++){let a=i*tau/9;cyl(x+.97*sin(a),6.65,z+.97*cos(a),.066,1.88,trim)}
 cyl(x,8.33,z,1.54,1.46,red,4,.064)
 orb(x,9.92,z,.18,.186,.18,brass)
 lamps.push([x,7.61,z,4.6])
 for(let j of [-1,1])bush(x+j*2.26,1.27,z+1.2,1.77)
 for(let i=0;i<14;i++)pine(-12+i*.95,-16,r(2,5))
 const bx=-4.7,bz=-4.69
 for(let i=0;i<6;i++)orb(bx,.033+i*.104,bz,1.58+i*.09,.071,.596+i*.052,i%2?wood:0xb56c3b)
 orb(bx,.611,bz,1.71,.063,.7,trim)
 cyl(bx,.56,bz,.042,3.21,trim)
 poly([[0,0],[0,2.81],[1.54,0]],cream,bz,.039,0,bx+.05,.76)
 poly([[0,.02],[-1.37,.02],[0,2.21]],0xff8054,bz,.036,0,bx-.11,.79)
 banner(bx,3.64,bz,.74,red)
 mirror=new T.WebGLRenderTarget(600,352,{depthBuffer:true})
 refKey=''
 pool=draw(new T.PlaneGeometry(64,64).rotateX(-PI/2),`
 varying vec4 proj;varying vec3 W;
 void main(){W=position;gl_Position=proj=projectionMatrix*viewMatrix*vec4(position,1.);}`,`
 varying vec4 proj;varying vec3 W;uniform sampler2D surface;
 void main(){
 vec2 p=W.xz;
 vec2 uv=proj.xy/proj.w*vec2(.5,-.5)+.5;
 float f=noise(p*vec2(1.7,7.4)+time*.83);
 float w=noise(p*vec2(.83,3.)-vec2(.14,.66)*time);
 float h=(f+w)*.5-.5;
 uv+=vec2(h*.031,h*.089);
 vec3 ref=texture2D(surface,clamp(uv,.003,.997)).rgb;
 vec3 d=normalize(cameraPosition-W);
 float fres=pow(1.-abs(d.y),2.);
 vec3 base=light(mix(vec3(.025,.38,.57),vec3(.08,.77,.73),.54+.39*w));
 vec3 c=mix(base,ref,.28+fres*.57);
 float glint=smoothstep(.76,.88,f*.51+w*.49);
 c+=vec3(.74,.91,.99)*glint*.61+vec3(.11,.15,.17)*smoothstep(.67,.75,f);
 gl_FragColor=vec4(c,1.);}`,{surface:{value:mirror.texture}})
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
