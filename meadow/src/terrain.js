import * as T from 'three'
import {hill,waterDistance,baseLand,waterLevel,river,path,smooth,clamp} from './layout.js'
const {sin,cos,PI}=Math
const vec=(x,y,z)=>new T.Vector3(x,y,z)
const rgb=n=>new T.Color(n)
function geometry(P,C,I){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(P,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(C,3))
 geo.setIndex(I)
 geo.computeVertexNormals()
 return geo
}
const forestTints=[0xc4d868,0x83bc43,0x9dd147,0xa8d24e,0x72b948,0x5d9b47].map(rgb)
const earth=rgb(0xcda16b),sand=rgb(0xebcc87),loam=rgb(0xb78b51)
function tint(x,z){
 const field=.54+.18*sin(x*.42+z*.376+.94*sin(z*.8))+.19*sin(x*.31+.82*sin(z*.4))+.08*sin(x*1.7+z*1.28)+.13*sin(z*.48+.89*sin(x*1.04))
 const n=clamp(field*4,0,4.99)
 const c=forestTints[n|0].clone().lerp(forestTints[1+(n|0)],n%1)
 let trail=path(x,z),g=waterDistance(x,z)
 const shade=.1*cos(1.17*x-z*.19)+.09*cos(2.65*z+sin(x*5))+.12*sin(.48*x+.26*z)
 const tread=smooth(1.35+shade,.71+shade,trail)
 if(tread>.01&&g>0)c.lerp(earth.clone().lerp(sand,.6+.23*cos(2.3*x+1.6*z)),tread)
 if(g<1.1){
  c.lerp(loam.clone().lerp(rgb(0x789360),smooth(.1,-1.44,g)),smooth(1.1,.09,g))
 }
 const shadow=1-.38*hill(x,z,-20,-12,6)-.22*hill(x,z,-8,21,4)-.19*hill(x,z,6,6,4)
 return c.multiplyScalar(shadow)
}
function land(scene){
 const l=462,dist=80,P=[],C=[],I=[]
 for(let j=0;j<=l;j++)for(let i=0;i<=l;i++){
  const x=dist*(i*2/l-1),z=dist*(j*2/l-1),height=baseLand(x,z)
  const c=tint(x,z)
  const a=i+(l+1)*j
  P.push(x,height,z);C.push(c.r,c.g,c.b)
  if(j&&i)I.push(a-l-2,a-1,a-l-1,a-1,a,a-l-1)
 }
 const m=new T.MeshLambertMaterial({vertexColors:true});m.name='ValleySoil'
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 vGround;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vGround=position;')
  s.fragmentShader='varying vec3 vGround;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 p=vGround.xz;
   vec2 l=p*vec2(4.2,6.8)+.6*vec2(sin(p.y*2.8),sin(p.x*2.1))+vec2(-.9*p.y,1.65*p.x);
   vec2 cell=floor(l);
   vec2 q=fract(l)-.5-.26*cos(vec2(1.13,5.28)+dot(cell,vec2(37.67,5.3)));
   float noise=fract(sin(dot(cell,vec2(12.8898,78.233)))*43758.5453);
   float chip=(1.-smoothstep(.035,.23,length(q)))*noise;
   float fall=1.-smoothstep(7.,28.,distance(cameraPosition,vGround));
   diffuseColor.rgb*=1.+fall*(chip*.13-.012+sin(p.x*47.+p.y*22.)*.013+.025*cos(p.x*5.7+cos(p.y*7.14)*2.08+sin(p.x*3.5))*sin(p.y*3.22+p.x*1.83));
  `)
 }
 // The same vertex grid is lightly indexed in 42 tiles. Adjacent terrain
 // shares normals (no seam), but tiles behind the camera cost zero triangles.
 const source=geometry(P,C,I),row=77,col=66
 for(let z=0;z<l;z+=row)for(let x=0;x<l;x+=col){
  const g=new T.BufferGeometry(),idx=[]
  for(const name of ['position','normal','color'])g.setAttribute(name,source.getAttribute(name))
  for(let i=0;i<row;i++){
   const offset=6*((z+i)*l+x)
   for(let k=offset;k<offset+6*col;k++)idx.push(I[k])
  }
  g.setIndex(idx)
  g.boundingSphere=new T.Sphere(vec(dist*((x+col*.5)*2/l-1),5.8,dist*((z+row*.5)*2/l-1)),
   Math.hypot(dist*col/l,dist*row/l,7.25))
  const terrain=new T.Mesh(g,m)
  terrain.receiveShadow=true;scene.add(terrain)
 }
}
function blue(scene){
 const tex=new T.PlaneGeometry(31,161,2,32),p=tex.attributes.position
 for(let j=0;j<p.count;j++){
  const z=-p.getY(j);p.setXYZ(j,p.getX(j)+river(z),waterLevel,z)
 }
 tex.computeVertexNormals()
 const u={t:{value:0},glow:{value:1},moon:{value:0},dusk:{value:0}}
 const material=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:`
 varying vec3 pos; varying vec2 corner;
 void main(){pos=position;corner=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);}
 `,fragmentShader:`
 uniform float t,glow,moon,dusk;
 varying vec3 pos;varying vec2 corner;
 float phase(vec2 p){return .55*sin(1.4*p.x+2.8*p.y+t*1.2+sin(2.8*p.x+t))+.28*sin(5.*p.y-1.8*p.x+t*.77)+.21*sin(8.*p.x+7.3*p.y+t*1.89);}
 void main(){
  vec2 uv=pos.xz;vec3 eye=normalize(cameraPosition-pos);
  vec3 n=normalize(vec3(.06*phase(uv),1.,.075*phase(uv*1.1+2.4)));
  float f=pow(1.-max(0.,dot(n,eye)),2.);
  float r=distance(uv.x,-29.+4.4*sin(uv.y*.078-.73)+1.2*sin(uv.y*.194));
  float width=2.12+1.32*exp(-pow(abs((uv.y+13.)/8.),2.))+3.45*exp(-pow(abs((uv.y-32.)/9.),2.));
  float rim=1.-smoothstep(.0,1.25,width-r);
  float wave=phase(uv*2.+.36*vec2(sin(uv.y*1.43+t*.36),sin(uv.x*1.1+t*.21)));
  float bands=sin((width-r+.025*wave)*16.-t*.93);
  vec3 deep=mix(vec3(.035,.31,.365),vec3(.18,.61,.54),.43+.22*cos(pos.z*1.01)+wave*.055);
  vec3 shallow=vec3(.29,.69,.53);
  vec3 col=mix(deep,shallow,rim);
  col=mix(col,vec3(.53,.83,.85),.8*f)+.051*wave;
  float white=pow(max(0.,dot(reflect(-eye,n),normalize(vec3(-.4,.6,.1)))),100.);
  float shine=smoothstep(.78,.97,wave)*.41+.73*white+.45*smoothstep(.72,.97,bands)*rim;
  col=mix(col,vec3(.95,1.,.85),min(.85,shine));
  col*=mix(vec3(.116,.29,.52),vec3(1.),glow);
  col+=vec3(.228,.034,.002)*dusk*f;
  gl_FragColor=vec4(max(vec3(0.),col),1.);
  #include <colorspace_fragment>
 }`})
 const water=new T.Mesh(tex,material);scene.add(water)
 return ({t,sun,night,phase})=>{u.t.value=t;u.glow.value=sun;u.moon.value=night;u.dusk.value=phase==='dusk'?1:0}
}
const skyVertex=`
varying vec3 dir;
void main(){dir=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`
const skyFragment=`
uniform vec3 zenith,horizon,source;
uniform float t,night,dusk;
varying vec3 dir;
float hash(vec2 p){vec3 t=fract(vec3(p.xyx)*.1031);t+=dot(t,t.yzx+33.33);return fract((t.x+t.y)*t.z);}
float value(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float clouds(vec2 p){
 float v=value(p)*.62;p=mat2(1.72,1.34,-1.34,1.72)*p;
 v+=value(p)*.236;p=mat2(1.67,1.43,-1.43,1.67)*p;
 return v+.098*value(p)+.046*value(p*2.42);
}
void main(){
 vec3 d=normalize(dir);
 float y=max(0.,d.y),h=pow(y,.55),sun=max(0.,dot(d,source));
 vec3 c=mix(horizon,zenith,smoothstep(.04,.94,h));
 float solar=length(d-source);
 c+=vec3(1.,.70,.27)*(.18+.42*dusk)*pow(sun,13.)*(1.-.92*night);
 c+=mix(vec3(1.,.91,.52),vec3(.32,.57,.92),night)*.42*pow(sun,220.);
 vec3 rim=mix(vec3(1.55,1.32,.76),vec3(.85,.95,1.1),night);
 c=mix(c,rim,1.-smoothstep(.027,.032,solar));
 if(y>.015){
  vec2 ro=d.xz/(y+.14)*.91;ro+=vec2(.014,.009)*t;
  float weather=clouds(ro);
  float cloud=smoothstep(.55,.661,weather)*smoothstep(.015,.18,y);
  float blush=smoothstep(.53,.75,weather);
  vec3 puffy=mix(vec3(1.,.981,.86),vec3(.65,.815,.88),blush);
  puffy=mix(puffy,vec3(.027,.066,.163),night);
  puffy=mix(puffy,vec3(1.,.46,.22),dusk*.68);
  c=mix(c,puffy,cloud*(1.-.54*pow(sun,48.))*.88);
  vec2 stars=d.xz/(y+.38)*130.;float sparkle=hash(floor(stars));
  float s=length(fract(stars)-.5);
  c+=night*step(.981,sparkle)*(1.-smoothstep(.00,.16,s))*(.7+.28*sin(t*2.+1200.*sparkle));
 }
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`
function distant(scene){
 // Painted horizon bands are actual closed ridgelines. Overlap separates the
 // cool back silhouettes from sunlit nearby shoulders when turning around.
 const bands=[]
 for(let k=0;k<4;k++){
  const P=[],C=[],I=[],L=428,d=91+k*37
  for(let j=0;j<=L;j++){
   const a=2*PI*j/L,twist=a+k*1.27
   const h=d*(.075+k*.042+.046*sin(twist*4)+.034*cos(twist*8.0)+.014*sin(twist*17)+.008*cos(twist*35)+.018*sin(a*2)+.007*cos(twist*49)+.006*sin(72*a)+.003*cos(121*twist))
   const shade=.90+.09*sin(twist*13)+.033*cos(a*42)+.020*sin(twist*28)
   for(const [level,w] of [[-64,1.08],[h*.65,.87],[h,1.08]]){
    const dist=d-(h-level)*.29
    P.push(dist*sin(a),level,dist*cos(a));C.push(w*shade,w*shade,w*shade)
   }
   if(j)for(let along=0;along<2;along++){
    const i=j*3+along;I.push(i,i-2,i+1,i-2,i,i-3)
   }
  }
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false})
  scene.add(new T.Mesh(geometry(P,C,I),mat))
  bands.push(mat)
 }
 return bands
}
export function init({scene,camera}){
 land(scene)
 const water=blue(scene)
 const u={t:{value:0},night:{value:0},dusk:{value:0},source:{value:vec(-.4,.28,-.9).normalize()},horizon:{value:rgb(0xe1f4e5)},zenith:{value:rgb(0x298ac4)}}
 const dome=new T.Mesh(new T.SphereGeometry(229,36,22),new T.ShaderMaterial({depthWrite:false,depthTest:false,side:T.BackSide,uniforms:u,vertexShader:skyVertex,fragmentShader:skyFragment}))
 dome.frustumCulled=false;dome.renderOrder=-1000;scene.add(dome)
 const bands=distant(scene)
 const positions={dawn:vec(-.76,.235,-.67).normalize(),day:vec(-.41,.375,-.84).normalize(),dusk:vec(.55,.245,-.8).normalize(),night:vec(.28,.36,-.87).normalize()}
 return state=>{
  const {t,night,phase,light}=state
  water(state);dome.position.copy(camera.position)
  u.t.value=t;u.night.value=night;u.dusk.value=light.dusk
  u.zenith.value.copy(light.sky);u.horizon.value.copy(light.haze)
  u.source.value.copy(positions[phase])
  bands.forEach((m,k)=>m.color.copy(light.ridge).lerp(light.haze,.22+.16*k))
 }
}
