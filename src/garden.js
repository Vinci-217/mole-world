import * as T from 'three'
import {sound} from './sound'
const $=s=>document.querySelector(s), canvas=$('#world'),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance",preserveDrawingBuffer:true})
const scene=new T.Scene(), camera=new T.PerspectiveCamera(62,1,.045,230)
let seed=72456
function r(a=0,b=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*(seed/4294967296)}
const {cos,sin,pow,sqrt,PI,hypot,abs,exp,max,min,floor}=Math, tau=2*PI,pick=a=>a[floor(r(0,a.length))],v=(...x)=>new T.Vector3(...x),clamp=(x,a=0,b=1)=>min(b,max(x,a)),lerp=(a,b,t)=>a+(b-a)*t,sm=t=>clamp(t)**2*(3-2*clamp(t))
const col=(h,k=1)=>typeof h=='number'?[(h>>16)*k/255,(h>>8&255)*k/255,(h&255)*k/255]:h.map(c=>c*k)
const mix=(a,b,t)=>col(a).map((c,i)=>lerp(c,col(b)[i],t))
function tex(w,h,paint){let el=document.createElement('canvas');el.width=w;el.height=h;paint(el.getContext('2d'),w,h);return new T.CanvasTexture(el)}
let map;const shadow=tex(1536,1536,(g,w)=>{map=g;g.fillStyle='white';g.fillRect(0,0,w,w);g.translate(w/2,w/2);g.scale(24,24)})
function shade(x,z,w,d,a=.5,ang=0){
 const g=map;g.save();g.translate(x,z);g.rotate(ang);g.scale(w,d);let gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,'rgba(0,0,0,'+a+')');gr.addColorStop(.6,'rgba(0,0,0,'+a*.6+')');gr.addColorStop(1,'transparent');g.fillStyle=gr;g.fillRect(-1,-1,2,2);g.restore()
}
let time={value:0},night={value:0},dusk={value:0}
const shared={smap:{value:null},time,night,dusk,shadow:{value:shadow}}
const ambient={value:new T.Vector2(0,.023)};shared.ambient=ambient
shared.region={value:5}
const gl=`
uniform vec2 ambient;uniform float region;
uniform float time,night,dusk;uniform sampler2D shadow;
float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
vec3 sun=normalize(vec3(.49,.47,-1.));
vec3 haze(){return mix(mix(vec3(.98,.95,.92),vec3(1.,.71,.56),dusk),vec3(.25,.36,.65),night);}
vec3 light(vec3 c){return c*mix(mix(vec3(1.),vec3(1.07,.73,.63),dusk),vec3(.34,.44,.69),night)+vec3(.016,.004,.046)*night;}
vec3 atmosphere(vec3 c,vec3 pos){
 vec3 dir=pos-cameraPosition;
 float dist=length(dir),h=1.-exp(-pow(max(0.,dist-ambient.x)*ambient.y,2.));
 float sunlit=pow(max(0.,dot(normalize(dir),sun)),7.);
 c=mix(c,mix(mix(vec3(.49,.73,.98),vec3(.26,.31,.61),night),haze(),clamp(h*1.6,0.,1.)*.76+night*.22),h*.83);
 c+=vec3(1.,.76,.4)*sunlit*(.078+dusk*.32)*(1.-night);
 if(region==7.)c=mix(c,vec3(.08,.19,.21),smoothstep(7.,17.,-pos.z)*.74);
 if(region==4.)c=mix(c,vec3(.07,.23,.28),smoothstep(4.,25.,dist)*.79);
 return c;
}
uniform sampler2D smap;
float sunOcclusion(vec3 p){
 vec2 uv=(p.xz+p.y*vec2(-.86,.58))/46.+.5;
 if(max(abs(uv.x-.5),abs(uv.y-.5))>.498)return 1.;
 float res=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
 float h=texture2D(smap,uv+vec2(float(i),float(j))*.00077).r*17.-4.;
 res+=smoothstep(-.17,-.055,p.y-h);
 }
 return res/9.;
}
float shade(vec2 p){
 float oc=texture2D(shadow,p*vec2(1.,-1.)/64.+.5).r;
 return clamp(oc+.24*(noise(p*2.)-.5)+.15*(noise(5.*p)-.5),.04,1.);
}
vec3 garden(vec3 c,vec3 p,float oc){
 c*=mix(vec3(.28,.45,.69),vec3(1.06,1.02,1.),oc);
 return atmosphere(light(c),p);
}`
function draw(geo,vert,frag,uniforms={},params={}){
 let m=new T.Mesh(geo,new T.ShaderMaterial({vertexShader:gl+vert,fragmentShader:gl+frag,uniforms:{...shared,...uniforms},side:T.DoubleSide,...params}));scene.add(m);return m
}
let sky=draw(new T.SphereGeometry(175,48,24),`varying vec3 D;void main(){D=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,`
varying vec3 D;
void main(){
 vec3 d=normalize(D);
 float y=max(d.y,0.);
 vec3 hi=mix(mix(vec3(.065,.36,.84),vec3(.35,.29,.67),dusk),vec3(.026,.04,.19),night);
 vec3 mid=mix(mix(vec3(.24,.68,.966),vec3(.96,.49,.55),dusk),vec3(.12,.17,.46),night);
 vec3 c=mix(haze(),mid,smoothstep(.01,.37,y));
 c=mix(c,hi,smoothstep(.2,.83,y));
 vec2 p=d.xz/(abs(d.y)+.06);
 float n=noise(p*vec2(1.,3.)+time*.009)*.5+noise(p*vec2(3.,7.))*.3+noise(p*vec2(6.,15.))*.2;
 c=mix(c,haze(),smoothstep(.56,.85,n)*.35);
 float s=distance(d,sun);
 vec2 st=d.xy*290./(.8+abs(d.z));float id=hash(floor(st));
 c+=night*step(.985,id)*(1.-smoothstep(.0,.22,length(fract(st)-.5)))*(.7+.3*sin(time*2.+200.*id));
 c+=mix(vec3(1.,.84,.55),vec3(.65,.87,1.),night)*(.5*exp(-s*5.)+1.3*exp(-s*23.)+1.-smoothstep(.042,.045,s));
 if(region!=5.){
   vec3 blue=region==7.?vec3(.55,.79,.88):region==8.?vec3(.52,.83,.98):vec3(.44,.74,.97);
   if(region==4.)blue=vec3(.12,.32,.4);
   c=mix(c,mix(blue,vec3(.96,.96,.85),1.-smoothstep(-.04,.57,y)),(region==4.?.94:.69)*(1.-max(dusk,night)));
 }
 gl_FragColor=vec4(c,1.);
}`,{},{depthWrite:false});sky.frustumCulled=false;sky.renderOrder=-9
// Soft-edged cumulus banks, built from illuminated billows
function cloudTexture(){
 return tex(1024,512,g=>{
 let balls=[]
 for(let i=0;i<25;i++){
 let x=r(-390,390),rad=r(40,100)*(1-abs(x)*.00085),y=abs(x)*.34+r(-80,70)
 balls.push([x,y,rad*1.32])
 for(let j=0;j<13;j++){let a=r(0,tau);balls.push([x+cos(a)*rad,y+sin(a)*rad,rad*r(.18,.63)])}}
 balls.sort((a,b)=>a[1]-b[1])
 for(let [x,y,s] of balls){
 x+=512;y+=192;let b=clamp((y-90)/300)
 let q=g.createRadialGradient(x+s*.34,y-s*.6,s*.1,x,y,s)
 for(let [k,c] of [[0,1],[.68,.62],[.92,.38],[1,.28]]){
 let f=clamp(1-b*.95+c*.5)
 q.addColorStop(k,'rgba('+[lerp(130,255,f),lerp(188,255,f),255,k==1?0:.95].join(',')+')')}
 g.fillStyle=q;g.fillRect(x-s,y-s,2*s,2*s)}
 })
}
const clouds=Array.from({length:4},cloudTexture)
for(let i=0;i<20;i++){
 let a=i*tau/20,w=r(33,72)
 let cloud=draw(new T.PlaneGeometry(w,w/2),`varying vec2 U;void main(){U=uv;vec3 p=(modelMatrix*vec4(position,1.)).xyz+cameraPosition; p.x+=sin(time*.017+p.z)*1.8;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,`
 uniform sampler2D pic;varying vec2 U;void main(){vec4 c=texture2D(pic,U);c.rgb+=vec3(1.-c.a);c.rgb*=mix(mix(vec3(1.),vec3(1.,.72,.63),dusk),vec3(.23,.27,.53),night);gl_FragColor=vec4(c.rgb,c.a*smoothstep(.01,.34,U.y)*.96);}`,{pic:{value:pick(clouds)}},{transparent:true,depthWrite:false,depthTest:true})
 cloud.position.set(122*sin(a),i==0?25:r(13,36),-122*cos(a));cloud.rotation.y=-a;cloud.renderOrder=-7;cloud.frustumCulled=false
}
// Geometry batches for solid forms
const outside=[...scene.children]
const P=[],C=[],N=[],I=[]
function geom(g,pos,size,h,rot=null,type=0){
 const start=P.length/3,{position:p,normal:n}=g.attributes
 let q=Array.isArray(rot)?new T.Quaternion().setFromEuler(new T.Euler(...rot)):rot
 const a=v(),b=v()
 for(let i=0;i<p.count;i++){
 a.fromBufferAttribute(p,i).multiply(size);b.fromBufferAttribute(n,i).divide(size).normalize()
 if(q){a.applyQuaternion(q);b.applyQuaternion(q)}
 P.push(a.x+pos.x,a.y+pos.y,a.z+pos.z);N.push(b.x,b.y,b.z);C.push(...(typeof h=='function'?h(a,b,i):col(h)),type)
 }
 if(g.index)for(let k of g.index.array)I.push(start+k)
 else for(let i=0;i<p.count;i++)I.push(start+i)
}
const unit=v(1,1,1),cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,8),pebble=new T.DodecahedronGeometry(1,0),up=v(0,1,0)
function box(x,y,z,w,h,d,c,rot,t){geom(cube,v(x,y,z),v(w,h,d),c,rot,t)}
function orb(x,y,z,w,h,d,c,rot,t){geom(ball,v(x,y,z),v(w,h,d),c,rot,t)}
function pole(a,b,base,tip,h,count=9,t){
 let dir=b.clone().sub(a),len=dir.length()
 geom(new T.CylinderGeometry(tip,base,len,count),a.clone().lerp(b,.5),unit,h,new T.Quaternion().setFromUnitVectors(up,dir.normalize()),t)
}
function beam(a,b,w,d,c){let dir=b.clone().sub(a);geom(cube,a.clone().lerp(b,.5),v(w,dir.length(),d),c,new T.Quaternion().setFromUnitVectors(up,dir.normalize()))}
function curve(points,w1,w2,h,steps=18,count=9){
 let path=new T.CatmullRomCurve3(points.map(p=>Array.isArray(p)?v(...p):p)),g=new T.TubeGeometry(path,steps,1,count,false),p=g.attributes.position,n=g.attributes.normal
 for(let i=0;i<p.count;i++){let a=v().fromBufferAttribute(p,i).addScaledVector(v().fromBufferAttribute(n,i),lerp(w1,w2,floor(i/(count+1))/steps)-1);p.setXYZ(i,a.x,a.y,a.z)}
 geom(g,v(),unit,h);return path
}
function attr(g,n,a,k){g.setAttribute(n,new T.Float32BufferAttribute(a,k))}
// Project the static geometry onto a light-space height map just once.
const size=1536,depth=new Uint8Array(size*size)
function bake(){
 const proj=new Float32Array(P.length)
 for(let i=0;i<P.length;i+=3){
 proj[i]=(P[i]-P[i+1]*.86+23)*size/46;proj[i+1]=(P[i+2]+P[i+1]*.58+23)*size/46;proj[i+2]=(P[i+1]+4)*15
 }
 for(let i=0;i<I.length;i+=3){
 let a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,x=proj[a],y=proj[a+1],u=proj[b],w=proj[b+1],e=proj[c],f=proj[c+1]
 let x0=max(0,Math.ceil(min(x,u,e))),z0=max(0,Math.ceil(min(y,w,f))),x1=min(size-1,max(x,u,e)),z1=min(size-1,max(y,w,f))
 if(x0>x1||z0>z1)continue
 let d=(u-x)*(f-y)-(w-y)*(e-x)
 if(!d)continue
 for(let j=z0;j<=z1;j++)for(let k=x0;k<=x1;k++){
 let p=((k-x)*(f-y)-(j-y)*(e-x))/d,q=((j-y)*(u-x)-(k-x)*(w-y))/d
 if(p<0||q<0||p+q>1)continue
 let h=proj[a+2]*(1-p-q)+proj[b+2]*p+proj[c+2]*q
 depth[j*size+k]=min(255,max(depth[j*size+k],h))
 }}
 let tex=new T.DataTexture(depth,size,size,T.RedFormat);tex.needsUpdate=true;shared.smap.value?.dispose();shared.smap.value=tex
}

function oldFinish(){
 bake();
 let g=new T.BufferGeometry();attr(g,'position',P,3);attr(g,'normal',N,3);attr(g,'tint',C,4);g.setIndex(I)
 draw(g,`attribute vec4 tint;varying vec4 color;varying vec3 W,B;void main(){W=position;B=normal;color=tint;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec4 color;varying vec3 W,B;void main(){
 vec3 n=normalize(B),c=color.rgb;
 float dif=dot(n,normalize(vec3(.87,.91,.28)));
 vec2 p=W.xz+W.y*vec2(.64,.45);
 float pat=noise(p*3.)*.1+noise(p*15.)*.075+noise(p*70.)*.06;
 c*=.84+pat;
 c*=mix(vec3(.40,.37,.51),vec3(1.32,1.21,1.09),clamp(.37+dif*.56+n.y*.18,0.,1.));
 if(color.w>.5&&color.w<1.5)c*=mix(vec3(.36,.48,.71),vec3(1.),shade(W.xz));
 if(max(abs(W.x),abs(W.z))<17.)c*=mix(vec3(.67,.65,.78),vec3(1.),sunOcclusion(W));
 c=light(c);
 if(color.w>1.5)c=color.rgb*(1.+night*.24);
 gl_FragColor=vec4(atmosphere(c,W),1.);
 }`)
 P.length=N.length=C.length=I.length=0
}
function finish(){
 if(place===5)return oldFinish()
 bake();
 let g=new T.BufferGeometry();attr(g,'position',P,3);attr(g,'normal',N,3);attr(g,'tint',C,4);g.setIndex(I)
 draw(g,`attribute vec4 tint;varying vec4 color;varying vec3 W,B;void main(){W=position;B=normal;color=tint;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec4 color;varying vec3 W,B;void main(){
 vec3 n=normalize(B),c=color.rgb;
 float dif=dot(n,normalize(vec3(.73,.96,.57)));
 vec2 p=W.xz+W.y*vec2(.64,.45);
 float pat=noise(p*3.)*.1+noise(p*15.)*.075+noise(p*70.)*.06;
 c*=.956+pat*.26;
 c*=mix(vec3(.64,.59,.62),vec3(1.16,1.11,1.02),clamp(.34+.41*smoothstep(-.16,.18,dif)+n.y*.18+dif*.14,0.,1.));
 if(color.w>.5&&color.w<1.5)c*=mix(vec3(.36,.48,.71),vec3(1.),shade(W.xz));
 if(max(abs(W.x),abs(W.z))<17.)c*=mix(vec3(.68,.66,.8),vec3(1.),sunOcclusion(W));
 c=light(c);
 if(color.w>1.5 && color.w<2.5)c=color.rgb*(1.+night*.24);
 if(color.w>2.5 && color.w<3.5){
 vec2 block=vec2((W.x+W.z)/.72,W.y/.34);
 block.x+=.5*mod(floor(block.y),2.);
 vec2 b=abs(fract(block)-.5);
 c*=1.02-.07*hash(floor(block))-.115*smoothstep(.43,.49,max(b.x,b.y));
 }
 if(color.w>3.5 && color.w<4.5){
 float line=fract(W.y*4.);float u=fract((W.x+W.z)*3.+floor(W.y*4.)*.5);
 c*=.89+.19*line-.24*step(.915,line)-.105*step(.94,u);
 }
 if(color.w>4.5)c+=vec3(.55,.39,.12)*pow(max(0.,dot(n,normalize(normalize(cameraPosition-W)+vec3(.5,.9,.55)))),10.);
 
 float edge=abs(dot(n,normalize(cameraPosition-W)));
 c=mix(c,vec3(.31,.17,.098),.46*(1.-smoothstep(.025,.105,edge)));
 gl_FragColor=vec4(atmosphere(c,W),1.);
 }`)
 P.length=N.length=C.length=I.length=0
}
const hill=(x,z,a,b,s)=>exp(-((x-a)**2+(z-b)**2)/s)
function H(x,z){
 if(place!==5)return place===6?bank(x,z):0
 let y=.45*sin(x*.32+z*.22)+.42*cos(z*.36-x*.13)+.9*sin(x*.22-z*.13)+.13*sin(x*.74+z*.32)
 y*=.45+.55*sm((abs(x)-2)/7)
 y+=1.2*hill(x,z,-7,-3,36)+.6*hill(x,z,7,3,17)+.96*hill(x,z,9,-12,125)+.42*sm((6-z)/12)
 y+=sm((hypot(x,z)-12)/20)*(2.6+2*sin(x*.26+z*.08)+1.7*cos(z*.4))
 return lerp(y,2.03,1-sm((hypot((x-7)*.85,z+11)-3.5)/4.5))
}
const road=z=>.83*sin(.6*z+1.5)+.35+(6.45*sm((4-z)/13))
function dist(x,z){if(place!==5)return flowersHere(x,z);return min(abs(x-road(z))*.9,z<5?abs(x+5.4-5.9*sm((z+2)/7))*.77+(max(0,-z-4))*.3:80)}
function meadow(){
 let g=new T.PlaneGeometry(94,94,192,192).rotateX(-PI/2),p=g.attributes.position,A=[]
 for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i);p.setY(i,H(x,z));A.push(dist(x,z))}
 g.computeVertexNormals();attr(g,'path',A,1)
 draw(g,`attribute float path;varying vec3 W;varying float d,L;void main(){W=position;d=path;L=.86+.42*normal.x+.14*normal.y;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec3 W;varying float d,L;void main(){
 vec2 p=W.xz;
 float n=noise(p*.46)*.6+noise(p*1.6)*.26+noise(p*6.)*.14;
 vec3 grass=mix(vec3(.08,.39,.22),vec3(.76,.92,.28),smoothstep(.13,.88,n));
 vec3 dirt=mix(vec3(.60,.39,.23),vec3(1.,.83,.56),n);
 vec3 c=mix(dirt,grass,smoothstep(.48,1.13,d+n*.59-.26));c*=L*(.89+.14*noise(p*27.)+.05*noise(p*80.));
 if(region!=5.){
 vec3 field=region==8.?vec3(.71,.81,.32):region==7.?vec3(.48,.67,.34):vec3(.52,.74,.39);
 vec3 earth=region==8.?vec3(.98,.835,.55):vec3(.84,.68,.47);
 c=mix(earth,field,smoothstep(.69,.79,d+n*.29-.13))*(.945+.089*smoothstep(.39,.57,n));
 }
 gl_FragColor=vec4(garden(c,W,shade(p)*(.48+.52*sunOcclusion(W))),1.);
 }`)
}
// Textured petal cups, leaf sprays and stems
function petalAtlas(){
 return tex(1536,1024,(g)=>{
 for(let k=0;k<6;k++){
 g.save();g.translate(256+512*(k%3),256+512*floor(k/3))
 if(k==5){
 for(let i=0;i<95;i++){
 let a=r(0,tau),d=190*sqrt(r()),s=r(18,51)
 g.save();g.translate(d*cos(a),d*sin(a));g.rotate(a+r(-1.8,1.8))
 let b=r(68,108);g.fillStyle='hsl(0 0% '+b+'%)'
 g.beginPath();g.moveTo(-s,0);g.quadraticCurveTo(0,-s*.98,s,0);g.quadraticCurveTo(0,s*.91,-s,0);g.fill();g.restore()
 }
 }else{
 let count=[8,13,5,6,9][k]
 for(let layer=0;layer<=(k==0||k==4?1:0);layer++){
 if(layer)g.scale(.72,.72)
 for(let j=0;j<count;j++){
 g.rotate(tau/count+r(-.035,.035))
 let w=[76,40,119,97,77][k],s=r(210,243)
 let gr=g.createLinearGradient(0,0,0,-s)
 gr.addColorStop(0,'#9f4441');gr.addColorStop(.27,'#dbada9');gr.addColorStop(.6,'#fff5ec');gr.addColorStop(1,'white')
 g.fillStyle=gr;g.beginPath();g.moveTo(0,0)
 g.bezierCurveTo(-w*.4,-30,-w*1.6,-s,0,-s+10);g.bezierCurveTo(w*1.4,-s-13,w*.54,-49,0,0)
 g.shadowBlur=8;g.shadowColor='#90424c66';g.fill();g.shadowBlur=0
 for(let i=0;i<11;i++){g.strokeStyle='rgba(153,76,80,.116)';g.lineWidth=r(1,4);g.beginPath();g.moveTo(0,-20);g.quadraticCurveTo(r(-w,w)*.4,-105,r(-w,w)*.48,-s*r(.65,.92));g.stroke()}
 }}
 let rad=[45,62,43,33,53][k]
 for(let i=0;i<130;i++){let a=r(0,tau),d=sqrt(r())*rad;g.fillStyle=pick(['#ffb100','#fff197','#ffdb24','#fa8b00']);g.beginPath();g.arc(cos(a)*d,sin(a)*d,r(3,11),0,tau);g.fill()}
 }
 g.restore()
 }})
}
const atlas=petalAtlas(),initialSeed=seed,sprays=[],flowers=[],farFlowers=[]
atlas.premultiplyAlpha=true;
function spray(x,y,z,s,color,k=5){sprays.push([x,y,z,s,...col(color),k,r(0,tau)])}
function puff(x,y,z,w,h,d,c,density=1,k=5){
 let size=min(w,h,d)*.55
 for(let i=0;i<min(200,48*density*w*h*d/size**3*.23);i++){
 let a=r(0,tau),j=r(-1,1),m=sqrt(1-j*j),b=r(.56,1),u=cos(a)*m,f=sin(a)*m
 let tint=col(c,r(.88,1.06)*(.97+.27*j+.18*u))
 spray(x+u*w*b,y+j*h*b,z+f*d*b,size*r(.73,1.36),tint,k)
 }
}
// Divide foliage into cells so off-screen plants need no vertex processing.
function cards(list,mode){
 const cells=new Map()
 let idx=0
 for(let plant of list){
  // Thin the back layers of foliage without altering the seeded layout.
  if(mode===0&&place!==5&&plant[7]===5&&plant[3]>.34){
   const step=hypot(plant[0],plant[2])>12.5?4:2
   if((idx++%step)!==0)continue
  }
  let key=100*floor(plant[0]/9)+floor(plant[2]/9)
  if(!cells.has(key))cells.set(key,[])
  cells.get(key).push(plant)
 }
 list.length=0
 for(let group of cells.values())cardGroup(group,mode)
}
function cardGroup(list,mode){
 let g=new T.InstancedBufferGeometry(),data=[],colors=[],info=[]
 const near=mode==1
 let pts=near?[0,0,0]:[-1,-1,0,1,-1,0,1,1,0,-1,1,0],idx=near?[]:[0,1,2,0,2,3]
 if(near)for(let i=0;i<8;i++){let a=i*PI*.25;pts.push(cos(a)*1.096,sin(a)*1.096,.34);idx.push(0,i+1,(i+1)%8+1)}
 attr(g,'position',pts,3);g.setIndex(idx)
 for(let a of list){data.push(...a.slice(0,4));colors.push(...a.slice(4,8));info.push(a[8],a[9]||0,a[10]||0)}
 for(let [n,A,k] of [['loc',data,4],['paint',colors,4],['extra',info,3]])g.setAttribute(n,new T.InstancedBufferAttribute(new Float32Array(A),k))
 g.instanceCount=list.length
 let mesh=draw(g,`attribute vec4 loc,paint;attribute vec3 extra;varying vec3 c;varying vec2 U;varying float kind;
 void main(){
 vec3 p=loc.xyz;
 kind=paint.a;
 U=(vec2(mod(kind,3.),1.-floor(kind/3.))+position.xy*.5+.5)/vec2(3.,2.);
 float t=extra.x;
 vec2 q=mat2(cos(t),sin(t),-sin(t),cos(t))*position.xy*loc.w;
 float wind=sin(1.8*time+p.x*.83+p.z*.64)+.38*sin(3.2*time+p.z*2.);
 ${near?`vec3 axis=normalize(vec3(extra.y,1.,extra.z+wind*.095));
 vec3 X=normalize(cross(axis,vec3(0.,0.,1.)));
 p+=X*q.x+cross(axis,X)*q.y+axis*loc.w*position.z;
 p.x+=wind*loc.w*.25;`:`
 p+=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x)*q.x+vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y)*q.y;
 p.x+=wind*min(.036,loc.w*.12);`}
 c=${mode==0?'atmosphere(light(paint.rgb),p)':'garden(paint.rgb,p,shade(p.xz)*.8+.2)'};
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,`varying vec3 c;varying vec2 U;uniform sampler2D petals;varying float kind;
 void main(){
 vec4 p=texture2D(petals,U);if(p.a<.41)discard;p.rgb=min(vec3(1.),p.rgb/max(.01,p.a));
 vec3 a=c*p.rgb;
 if(kind<4.5 && p.b<.63 && p.r>.65)a=mix(a,light(p.rgb),.98);
 gl_FragColor=vec4(a,1.);}`,{petals:{value:atlas}})
 let bounds=new T.Box3()
 for(let [x,y,z,w] of list){bounds.expandByPoint(v(x-w,y-w,z-w));bounds.expandByPoint(v(x+w,y+w,z+w))}
 g.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
 g.boundingSphere.radius+=.23
}
const rose=0xff6d9f,cream=0xfff4cf,gold=0xffc637,white=0xfffffe,blue=0x96c5ff,coral=0xff745d,lilac=0xc493ff
function gardens(){
 let parts=new Map()
 function blade(x,y,z,dx,h,dz,w,c,bend=0){
 let a=r(0,tau),u=w*cos(a),f=w*sin(a)
 let key=100*floor(x/8)+floor(z/8)
 if(!parts.has(key))parts.set(key,[[],[]])
 let [A,B]=parts.get(key)
 A.push(x-u,y,z-f,x+u,y,z+f,x+dx,y+h,z+dz)
 B.push(...col(c,.46),0,...col(c,.59),0,...col(c),bend)
 }
 for(let i=0;i<(place===5?73000:13800);i++){
 let x=r(-21,21),z=r(-20,20),d=dist(x,z)
 if(d<r(.65,1.18))continue
 let y=H(x,z)-.032,s=r(.07,.33)*(place===5?1:.61),c=mix(0x4baf43,0xc8e752,r(.1,.83)+.2*sin(x*1.3+z))
 blade(x,y,z,r(-.16,.16),s,r(-.13,.13),r(.011,.046),c,s*.2)
 }
 let species=[[rose,0],[cream,1],[gold,4],[white,1],[lilac,2],[0xff9eb8,2],[blue,3],[coral,0],[0xffbe4b,3],[0xffdae3,0],[0xa473ff,3],[0xff5185,2]]
 if(place===7)species=[[0xf4d679,1],[cream,1],[0xf5a371,4]]
 if(place===8)species=[[cream,1],[0xffca48,1],[0xff8f80,1]]
 if(place===4)species=[[0x7fffd5,1],[0x77caff,1]]
 for(let i=0;i<(place===5?2800:place===7?105:place===8?241:place===4?80:460);i++){
 let X=r(-26,28),Z=r(-27,24),base=pick(species),s=r(.62,1.3)
 for(let j=0;j<13;j++){
 let x=X+r(-1,1)*r(),z=Z+r(-1,1)*r(),d=dist(x,z)
 if(d<r(.74,1.38)||place===8&&hypot(x-4.91,z+3.13)<1.1||place===5&&hill(x,z,7,-11,17)>.47)continue
 let [color,k]=r()<.8?base:pick(species)
 let close=hypot(x,z-2)<17,front=z>6&&z<12&&abs(x)<6
 let y=H(x,z),h=r(.25,.68)*s*(front?1.18:1),a=r(0,tau),dx=.19*cos(a),dz=.19*sin(a),w=r(.072,.157)*s*(front?1.22:1)
 let c=col(color,r(.93,1.21))
 if(!close){farFlowers.push([x,y+h*.67,z,w*1.25,...c,k,a]);continue}
 flowers.push([x+dx,y+h,z+dz,w,...c,k,a,r(-.9,.9),r(-.26,1.25)])
 blade(x,y-.015,z,dx,h+.022,dz,.023,0x779c38,w*.25)
 for(let l=0;l<3;l++){
 let u=r(.13,.48),b=a+2.3*l
 blade(x+dx*u,y+h*u,z+dz*u,.2*cos(b),r(.09,.28),.2*sin(b),r(.03,.084),pick([0x8bcc40,0xb1d933,0x70b735]))
 }
 }}
 for(let [A,B] of parts.values()){let g=new T.BufferGeometry();attr(g,'position',A,3);attr(g,'base',B,4)
 draw(g,`attribute vec4 base;varying vec3 c;void main(){
 vec3 p=position;p.x+=(sin(1.8*time+p.x*.83+p.z*.64)+.38*sin(3.2*time+p.z*2.))*base.a;
 c=garden(base.rgb,p,shade(p.xz));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,`varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}`)
 }
 cards(flowers,1);cards(farFlowers,2)
}
// The far ridge
function wilderness(){
 for(let i=0;i<3;i++){
 let g=new T.PlaneGeometry(1,1,340,18),p=g.attributes.position
 for(let j=0;j<p.count;j++){
 let a=p.getX(j)*tau,t=p.getY(j)+.5,u=sin(7*a+i*8)+.8*sin(12*a+i)+.35*sin(a*23+i*4)+.13*cos(a*62)
 let R=33+i*16+(t-.5)*19+u*2+r(-.74,.74),h=9+5*i+u*(2.4+i)
 p.setXYZ(j,R*sin(a),-4+t*h+r(-.24,.24),R*cos(a))
 }
 g.computeVertexNormals()
 draw(g,`varying vec3 c;void main(){vec3 p=position;float d=length(p-cameraPosition);vec3 n=normal;if(dot(n,p)>0.)n=-n;
 c=mix(vec3(.09,.45,.36),vec3(.23,.47,.72),smoothstep(27.,50.,length(p.xz)));
 c+=.14*dot(n,sun)+.09*max(0.,n.y);c=mix(light(c),haze(),clamp(.24+d*.006-p.y*.016,.15,.74));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,`varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}`)
 }
 for(let i=0;i<(place===5?620:380);i++){
 let a=r(0,tau),R=r(18,36),x=R*cos(a),z=R*sin(a),y=H(x,z)-.3,h=place===5?r(1,3.8):r(3,7.8),c=pick([0x247563,0x3b9071,0x1d684e,0x467e59])
 for(let j=0;j<3;j++)pole(v(x,y+h*.236*j,z),v(x,y+h*(.53+.24*j),z),h*(.277-.052*j),.01,col(c,1+j*.08),6)
 }
}
const bark=0x603342,wood=0xa75932,trim=0x692f2b,ivory=0xffdf9f,brass=0xffbd47
function trees(){
 for(let i=0;i<46;i++){
 let a=r(0,tau),R=r(13,24),x=R*cos(a),z=R*sin(a),y=H(x,z),h=r(2.5,6)
 if(z<0&&x>-12&&x<12||abs(x)<4)continue
 pole(v(x,y-.5,z),v(x+.2,y+h,z),h*.082,.08,bark)
 puff(x,y+h,z,h*.45,h*.44,h*.48,pick([0x72b94e,0x399057,0x549945,0x87c949]),.54)
 shade(x,z,h*.53,h*.48)
 }
 const X=-8.05,Z=4.15,Y=H(X,Z)
 let V=(x,y,z)=>v(x+X,y+Y,z+Z)
 curve([V(-.48,-.4,0),V(0,1.5,0),V(-.34,3.8,.2),V(.06,5.7,.18),V(-.72,8,0)],.86,.19,bark)
 for(let i=0;i<9;i++){
 let a=i*2.4
 curve([V(0,1,0),V(.74*cos(a),.24,.74*sin(a)),V(2*cos(a),-.19,2*sin(a))],.36,.024,bark)
 }
 for(let i=0;i<16;i++){
 let a=i*2.4,j=r(2.1,5),x=.8*j*cos(a),z=.8*j*sin(a),y=9.1-j*.56+r(-.4,.75)
 let b=curve([V(-.24,r(2,4),.1),V(x*.33,y-.97,z*.44),V(x*.75,y-.68,z*.75),V(x,y+.42,z)],.33,.04,bark)
 for(let l=0;l<4;l++){
 let t=l*.18+.44,p=b.getPoint(t),q=p.clone().add(v(r(-1.3,1.3),r(.32,1.58),r(-1.5,1.5)))
 pole(p,q,.105,.025,bark)
 puff(q.x,q.y,q.z,r(.91,1.56),r(.64,1.24),1.46,pick([0xf983ad,0xffacc3,0xff89b4,0xffcfdd,0xec74a3]),.86)
 if(l==3)for(let m=0;m<9;m++){
 let w=r(-.7,.7),u=r(-.52,.52),L=r(.5,2.25)
 for(let t=0;t<L;t+=.17)spray(q.x+w+.16*sin(t*2),q.y-t,q.z+u,.2*(1-t/L)+.075,col(0xff98bc,r(.78,1.3)))
 }
 }
 }
 shade(-3,7,6,4,.73);shade(5,9,3.6,4.5,.53);shade(X,Z,2,2,.94);shade(X-1,Z+1,6,5,.86)
 for(let i=0;i<150;i++)shade(X+r(-5,5),Z+r(-3,6),r(.2,1.36),r(.3,1.12),.52)
}
function path(){
 for(let j=0;j<2;j++)for(let a=j?-5:-8;a<(j?4:21);a+=r(.49,.82)){
 let x=j?-5.4+5.9*sm((a+2)/7):road(a)
 for(let i=0;i<3;i++){
 let X=x+(i-1)*.57+r(-.12,.12),Z=a+r(-.17,.17)
 if(r()<.2)continue
 let w=r(.24,.46),d=r(.21,.37),y=H(X,Z)
 let rz=Math.atan((H(X+.1,Z)-H(X-.1,Z))*5),rx=Math.atan((H(X,Z-.1)-H(X,Z+.1))*5)
 geom(pebble,v(X,y+.004,Z),v(w,r(.047,.094),d),pick([0xe6c38b,0xeacd9f,0xd2a57e,0xe1b580]),[rx,r(-.45,.45),rz,'ZXY'],1)
 shade(X-.06,Z+.04,w*1.43,d*1.54,.77)
 }}
 for(let i=0;i<360;i++){
 let z=r(-8,18),x=road(z)+r(-1.17,1.17),s=r(.016,.078)
 geom(pebble,v(x,H(x,z)+.023,z),v(s,s*.52,s*.86),pick([0xa88058,0xeeba85,0xffe0ad]),null,1)
 }
}
const lamps=[]
function lamp(x,y,z,s=1){
 let pt=(h)=>v(x,y+h*s,z)
 pole(pt(-.25),pt(.24),.14*s,.19*s,0xffe67b,8,2)
 for(let i=0;i<4;i++){
 let a=i*PI/2+.8
 pole(v(x+cos(a)*.14*s,y-.25*s,z+sin(a)*.14*s),v(x+cos(a)*.19*s,y+.24*s,z+sin(a)*.19*s),s*.018,s*.018,trim,5)
 }
 pole(pt(.24),pt(.4),.26*s,.06*s,trim,8);pole(pt(-.32),pt(-.23),.1*s,.2*s,wood,8);orb(x,y-.35*s,z,.055*s,.09*s,.055*s,brass)
 lamps.push([x,y,z,s])
}
function cottage(){
 const Y=2.03,X=7,Z=-10
 const tiles=[0xc64237,0xe04b2b,0xc2372d,0xdd3828,0xeb5a33,0xf46438]
 const tile=()=>pick(tiles)
 function window(x,y,z,s,door=false){
 let h=door?1.58:.78
 function round(w,d,c,t=0){
 box(x,y+h*s*.5,z+d,h*.0+2*w*s,h*s,.08,c,null,t)
 pole(v(x,y+h*s,z+d-.041),v(x,y+h*s,z+d+.041),w*s,w*s,c,24,t)
 }
 round(.61,.0,trim);round(.51,.05,ivory);round(.45,.10,door?0x703a21:0xffca53,door?0:2)
 if(door)for(let i=-3;i<4;i++)box(x+i*.117*s,y+.77*s,z+.15,.105*s,1.54*s,.056,0xb45d2a)
 box(x,y+h*s,z+.16,1*s,.064*s,.05,trim)
 box(x,y+(h+.43)*s*.5,z+.16,.063*s,(h+.46)*s,.05,trim)
 if(door){
 orb(x+.26*s,y+.72*s,z+.24,.07,.07,.07,brass)
 for(let h of [.31,1.28]){
 box(x-.31*s,y+s*h,z+.186,.31*s,.064,.036,trim)
 for(let n of [-1,1])orb(x-(.31+.085*n)*s,y+s*h,z+.218,.023,.023,.023,brass)
 }
 for(let i=-1;i<2;i++)beam(v(x,y+h*s,z+.204),v(x+.46*s*sin(PI*i*.24),y+s*(h+.46*cos(PI*i*.24)),z+.204),.053,.037,wood)
 }
 else{
 box(x,y+.42*s,z+.18,.92*s,.05,.07,wood)
 box(x,y-.05,z+.14,1.32*s,.15,.38,wood)
 for(let j=0;j<22;j++)spray(x+r(-.53,.53)*s,y+r(-.24,.26),z+.3,r(.08,.2),j<14?0x679934:pick([rose,gold,white]),j<14?5:2)
 }
 }
 function wing(x,z,w,d,h,peak){
 let y=Y+h,front=z+d*.5
 box(x,Y+h*.5-.12,z,w,h+.24,d,0xffe6b4)
 box(x,Y+.19,z,w+.25,.46,d+.28,0xa3735e)
 box(x,y-.25,z,w+.12,.17,d+.12,wood)
 let sh=new T.Shape();sh.moveTo(-w/2,0);sh.lineTo(0,peak);sh.lineTo(w/2,0);sh.closePath()
 geom(new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false}),v(x,y,z-d/2),unit,0xffdaa4)
 for(let side of [-1,1]){
 let x0=x+side*(w/2-.09)
 box(x0,Y+h*.5,front,.19,h,.17,wood)
 beam(v(x0,y-1.18,front+.1),v(x0-side*.75,y-.27,front+.1),.14,.15,wood)
 let prev=v(x,y+peak+.22,front+.46)
 for(let i=0;i<13;i++){
 let k=(i+1)/13,x2=x+side*k*(w/2+.66),y2=y+peak+.22-(peak+.66)*(k+.13*sin(PI*k))
 let end=v(x2,y2,front+.46)
 let angle=Math.atan((y2-prev.y)/(x2-prev.x)),len=end.distanceTo(prev),u=(x2+prev.x)/2,b=(y2+prev.y)/2
 box(u,b,z,len+.08,.24,d+.96,trim,[0,0,angle])
 box(u,b,front+.54,len+.07,.177,.14,wood,[0,0,angle])
 box(u,b-.032,front+.62,len+.036,.06,.03,ivory,[0,0,angle])
 for(let zz=front+.32;zz>=z-d/2-.56;zz-=.36)
 box(u+side*.065,b+.16,zz,len+.15,.19,.354,tile(),[0,0,angle+side*.105])
 prev=end
 }
 }
 pole(v(x,y+peak+.31,front+.61),v(x,y+peak+.31,z-d/2-.57),.2,.2,0xc4432e)
 orb(x,y+peak+.31,front+.65,.135,.135,.135,brass)
 }
 shade(6,-10,7,5,.93);shade(3,-9,5,4,.72)
 wing(7.65,-11.2,6.3,3.95,3.24,2.25)
 wing(6.75,-9.72,3.34,3,3.92,2.84)
 window(6.75,Y,-8.18,1.32,true);window(6.75,Y+4.03,-8.18,.92)
 window(9.45,Y+1.02,-9.185,1.23)
 for(let j=0;j<3;j++)box(6.75,Y+.19-.1*j,-7.93+j*.31,2.36+j*.25,.21,.54,0xbe8d68)
 for(let i of [-1,1]){lamp(6.75+i*1.18,Y+2.18,-7.95,.86);box(6.75+i*1.18,Y+2.48,-8.04,.06,.08,.4,trim)}
 // Observatory
 let x=4.53,z=-10.68
 let tower=(a,b,c,d,e,n=32)=>pole(v(x,Y+a,z),v(x,Y+b,z),c,d,e,n)
 tower(-.18,5.85,1.4,1.22,0xffdb9c)
 for(let y of [.38,3.03,5.68])tower(y,y+.19,1.43-y*.023,1.44-y*.023,wood)
 for(let j=0;j<10;j++){
 let a=tau*j/10
 for(let y of [1.65,4.42]){
 let rad=y>3?1.275:1.36
 function slit(w,h,d,c,t){box(x+sin(a)*d,Y+y,z+cos(a)*d,w,h,.09,c,[0,a,0],t)}
 slit(.55,1.34,rad,trim);slit(.41,1.17,rad+.04,0xffc14e,2);slit(.048,1.23,rad+.1,wood);slit(.47,.07,rad+.1,wood)
 }}
 tower(5.79,6,1.4,2,trim)
 for(let i=0;i<16;i++)tower(5.98+i*.205,6.28+i*.205,1.89*(1-i/16)**1.5+.086,1.85*(1-(i+1)/16)**1.5,tile())
 tower(9.12,10.16,.053,.034,brass,9)
 orb(x,Y+9.28,z,.18,.22,.18,brass)
 let flag=new T.Shape();flag.moveTo(0,0);flag.lineTo(-1.36,-.3);flag.lineTo(0,-.57);geom(new T.ShapeGeometry(flag),v(x,Y+10.06,z),unit,0xff5637)
 for(let i=0;i<10;i++)box(9.45,Y+4.2+i*.26,-11,.62,.253,.62,i%2?wood:0xb6573b)
 box(9.45,Y+6.8,-11,.87,.23,.82,trim)
 for(let i=0;i<23;i++){
 let a=i*2.4,x=7+cos(a)*r(4.8,8),z=-11+sin(a)*r(3,5)
 if(z>-10&&x>3&&x<11)continue
 let h=r(2.6,5.45)
 puff(x,H(x,z)+h*.31,z,.64,h*.52,.74,pick([0x699638,0x4f972d,0x388343]),.87)
 }
}
function arch(){
 let X=-5.4,Z=-1.7,Y=H(X,Z)-.34
 function pt(t,m=0,d=0){let a=PI*(.5+t*.6);return v(X+cos(a)*(2.48+m),Y+1.42+sin(a)*(3.08+m),Z+d)}
 for(let j=0;j<5;j++){
 let A=[];for(let i=-24;i<=24;i++){
 let a=i*.56+j*tau/5;A.push(pt(i/24,.236*sin(a),.26*cos(a)))
 }
 curve(A,.16,.16,pick([0x498528,0x79ab38,0x3b7b32,0x457531]),90)
 }
 for(let i=0;i<105;i++){
 let p=pt(r(-1,1),r(-.33,.45),r(-.27,.32))
 puff(p.x,p.y,p.z,.47,.46,.48,pick([0x73b83d,0x479749,0x96bd35]),.29)
 }
 for(let i=0;i<162;i++){
 let p=pt(r(-1,1),r(-.54,.66),r(.43,.72))
 spray(p.x,p.y,p.z,r(.103,.275),pick([rose,cream,0xffd149,0xff9bad,0xffb343]),pick([0,2,4]))
 }
 for(let i=-2;i<=2;i++){
 let p=pt(i*.098,-.13,0),len=i==0?1.13:r(.4,.84)
 let q=p.clone();q.y-=len+.29;pole(p,q,.022,.021,wood,6);lamp(q.x,q.y,q.z,i==0?1.25:.65)
 }
 for(let j of [-1,1]){
 shade(X+j*2.5,Z,1.45,1.32,.89)
 let points=[]
 for(let i=0;i<=42;i++){let a=i*.174;points.push(v(X+j*(3.5-(1.23-i*.023)*cos(a)),Y+.88+(1.23-i*.023)*sin(a),Z))}
 curve(points,.27,.02,0x599327,64)
 }
 shade(X-1,Z+1.2,4.25,1.45,.66)
}
function features(){
 for(let [x,z,w,d,n] of [[2.1,6,1.31,-.75,6],[-2.27,5.36,-1.36,-.38,5],[2.48,-5.9,-1.46,-.28,4],[9.13,-6.2,1.52,.13,4],[-9.2,-4,-1.36,-.35,5]]){
 let prev
 for(let i=0;i<n;i++){
 let X=x+w*i,Z=z+d*i,p=v(X,H(X,Z)-.21,Z),q=p.clone();q.y+=i==0?1.5:r(1.39,1.64);q.x+=i==0?0:r(-.11,.11)
 pole(p,q,.143,.114,wood,7);pole(q,q.clone().add(v(0,.15,0)),.127,.026,0xdf9454,7)
 shade(X,Z,.47,.49,.72);shade(X-.49,Z+.35,1.12,.19,.68,-.64);for(let l of [.34,.71])shade(X+w*.5-l,Z+d*.5+l*.66,1,.11,.42,Math.atan(d/w))
 if(prev)for(let y of [.55,1.13]){
 beam(prev.clone().add(v(0,y,0)),p.clone().add(v(0,y,0)),.156,.106,0xc98049)}
 prev=p
 }
 }
 for(let i=0;i<174;i++){
 let x=r(-16,16),z=r(-14,13)
 if(dist(x,z)<2.34||hypot(x,z-10)<4.4)continue
 let s=r(.22,1.05),y=H(x,z)
 shade(x,z,s*1.64,s*1.34,.86)
 if(i%3)geom(pebble,v(x,y,z),v(s,s*r(.56,1.2),s*.78),pick([0x819678,0x9a967d,0x7d877f]),[0,r(0,5),r(-.35,.35)],1)
 else puff(x,y+.2,z,s,.76*s,s,pick([0x70ac36,0x65a43a,0x388244]))
 }
 let x=2.46,z=6.31,y=H(x,z)
 pole(v(x,y-.26,z),v(x+.08,y+1.88,z),.107,.09,wood,9)
 let shape=new T.Shape()
 shape.moveTo(-.81,.18);shape.lineTo(.41,.18);shape.lineTo(.41,.32);shape.lineTo(.86,0);shape.lineTo(.41,-.32);shape.lineTo(.41,-.18);shape.lineTo(-.81,-.18);shape.closePath()
 geom(new T.ExtrudeGeometry(shape,{depth:.118,bevelThickness:.022,bevelSize:.022,bevelSegments:2}),v(x,y+1.47,z+.086),unit,0xbb6734,[0,-.24,.09])
 for(let i=0;i<5;i++){let a=i*tau/5;orb(x+.06+.093*cos(a),y+1.46+.093*sin(a),z+.266,.081,.081,.047,ivory)}
 orb(x+.064,y+1.46,z+.324,.055,.055,.05,brass)
 for(let i of [-1,1])beam(v(x+.32,y+1.5+i*.1,z+.326),v(x+.51,y+1.5,z+.377),.04,.04,ivory)
 shade(x,z,.52,.51,.68)
 for(let [x,z] of [[-2.27,5.36],[2.48,-5.9],[9.13,-6.2]])lamp(x,H(x,z)+1.56,z,.94)
}
function details(){
 let restore=seed
 function vine(path){
 let c=curve(path,.056,.02,0x3e752e)
 for(let j=0;j<72;j++){
 let p=c.getPoint(j/72),x=p.x+r(-.13,.13),y=p.y+r(-.13,.13)
 spray(x,y,p.z,.158,pick([0x71aa42,0x3b7d37,0x508629]))
 if(j%6==0)spray(x,y,p.z+.105,r(.056,.134),pick([0xffb17b,cream,rose]),0)
 }}
 vine([[5.08,2,-7.91],[5.1,3.6,-7.9],[5.32,5.2,-7.95],[6.12,5.65,-7.89],[7.34,5.63,-7.86],[8.14,5.25,-7.89],[8.37,3.82,-7.9]])
 vine([[8.4,2,-7.94],[8.36,3,-7.88],[8.41,4,-7.86],[8.21,5.2,-7.86]])
 vine([[5.11,3.86,-7.89],[5.26,5.11,-7.91],[5.52,6.1,-7.92],[5.96,6.68,-7.88]])
 geom(new T.TorusGeometry(.245,.024,7,22),v(6.75,4.96,-7.94),unit,brass)
 for(let a=0;a<tau;a+=PI*.2)orb(6.75+.206*sin(a),4.96+.206*cos(a),-7.94,.049,.045,.026,brass)
 orb(6.75,4.96,-7.91,.112,.115,.06,brass)
 for(let x of [5.54,7.95]){
 pole(v(x,4.36,-7.925),v(x,4.74,-7.925),.023,.023,trim)
 }
 // hanging cherry bough and chimes
 let root=curve([[-8,3.51,4.19],[-6.9,4.46,4.34],[-5.78,4.64,4.1],[-4.46,5.5,4.27]],.19,.064,bark)
 for(let i of [.41,.57,.73]){
 let p=root.getPoint(i),q=p.clone();q.y-=i==.57?1.51:.97
 pole(p,q,.014,.014,wood,5)
 lamp(q.x,q.y,q.z,i==.57?.93:.62)
 }
 seed=restore
}
// Lantern halos, falling petals and golden seeds
function motes(n,mode){
 let loc=[],args=[]
 for(let i=0;i<n;i++){
 let [x,y,z,s]=mode==0?lamps[i]:[r(-14,14),r(0,9),r(-16,17),r(.55,1.45)]
 loc.push(x,y,z);args.push(r(0,6.28),s,r(),r())
 }
 let g=new T.BufferGeometry();attr(g,'position',loc,3);attr(g,'args',args,4)
 let cloud=new T.Points(g,new T.ShaderMaterial({uniforms:shared,transparent:true,blending:mode==2?T.NormalBlending:T.AdditiveBlending,depthWrite:false,vertexShader:gl+`
 attribute vec4 args;varying vec3 val;uniform float scale;
 void main(){
 vec3 p=position;float a=args.x,s=args.y;
 float t=time;
 float k=.62+.38*sin(t*1.84+a*17.);
 ${mode==1?`p.y=mod(p.y+t*.113,7.);p.x+=cos(t*.4+a)*1.2;p.z+=sin(t*.5+a);s*=.165;`:mode==2?`p.y=mod(p.y-time*(.36+args.z*.27),9.);p.x+=sin(t*.62+a)*.72+p.y*.53;p.z+=cos(t*.46+args.z*32.);s*=.097;`:`s*=(region==5.?2.1:1.14)+night*1.3;p+=normalize(cameraPosition-p)*.23;`}
 vec4 mv=viewMatrix*vec4(p,1.);
 gl_PointSize=clamp(scale*s/max(.15,-mv.z),1.,420.);
 gl_Position=projectionMatrix*mv;
 val=vec3(k,sin(t*2.+a),a+t*.92);
 }`,fragmentShader:gl+`
 varying vec3 val;void main(){
 vec2 p=2.*gl_PointCoord-1.;float d=length(p);
 ${mode==0?`gl_FragColor=vec4(1.,.59,.137,exp(-4.3*d)*(.66+night*.48)*(1.-smoothstep(.8,1.,d)));`:mode==1?`
 float sparkle=pow(max(0.,1.-abs(p.x*p.y)*38.),4.)*pow(max(0.,1.-d),2.);
 gl_FragColor=vec4(1.,.86,.36,(sparkle+exp(-4.3*d)*.8+1.-smoothstep(.0,.24,d))*val.x);
 `:`
 float t=val.z;p=mat2(cos(t),sin(t),-sin(t),cos(t))*p;p.x*=1.27+abs(val.y)*2.65;
 if(length(p)>.93)discard;
 gl_FragColor=vec4(light(mix(vec3(1.,.51,.69),vec3(1.,.98,.95),.64+.36*p.y)),.94);
 `}
 }`}))
 cloud.material.uniforms.scale=pointScale;cloud.frustumCulled=false;cloud.renderOrder=5;scene.add(cloud)
}
const pointScale={value:600}
const wings=[]
function butterfly(x,y,z,s,c){
 let group=new T.Group();scene.add(group)
 for(let i of [-1,1]){
 let shape=new T.Shape()
 shape.moveTo(0,0);shape.bezierCurveTo(.19,.8,1.36,1.24,.95,.4);shape.quadraticCurveTo(.84,.07,.5,-.04);shape.bezierCurveTo(.98,-.32,.47,-1,0,-.16)
 let geo=new T.ShapeGeometry(shape,10),colors=[],p=geo.attributes.position
 for(let j=0;j<p.count;j++){
 let a=p.getX(j),b=p.getY(j),f=Math.atan2(b,a)
 colors.push(...col(a>.83+.055*sin(f*13)||a<.13?0x482843:c,.89+.21*sin(f*19)))
 }
 attr(geo,'tint',colors,3)
 let m=draw(geo,`attribute vec3 tint;varying vec3 C;void main(){C=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,`varying vec3 C;void main(){gl_FragColor=vec4(light(C)+vec4(.2,.17,.11,0.).rgb,1.);}`)
 group.add(m);m.scale.set(i*s,s,s)
 }
 wings.push({x,y,z,group,a:r(0,tau)})
}
function firstGarden(){
meadow();wilderness();trees();path();cottage();arch();features();details();finish();gardens();cards(sprays,0)
motes(lamps.length,0);motes(420,1);motes(200,2)
for(let [x,y,z,s,c] of [[-1.45,1.55,8,.147,0xffae1e],[1.56,1.23,6.94,.135,0x54dafa],[-3.7,2,2,.165,0xff971a],[2.58,3.65,-3.4,.14,0xffa724],[-6.85,2.43,1.7,.13,0x81efff],[5.1,3.52,-5,.145,0xff785e]])butterfly(x,y,z,s,c)
}
function animate(t){
 time.value=t
 for(let {x,y,z,group,a} of wings){
 let u=t+a;group.position.set(x+.59*sin(u*.9),y+.33*sin(u*1.5)+.11*cos(u*3.3),z+.45*cos(u*.8));group.rotation.set(-.54+.26*cos(u*2.5),.48*sin(u),.49*cos(u*1.45))
 let flap=.27+.97*sin(t*18+a)
 group.children[0].rotation.y=flap;group.children[1].rotation.y=-flap
 }
}
