import {skyVertex,skyFragment,weather} from './sky.js'
import {blue} from './water.js'
import * as T from 'three'
import {hill,waterDistance,baseLand,path,smooth,clamp} from './layout.js'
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
function land(scene,grain){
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
  s.uniforms.marl=grain
  s.fragmentShader='uniform sampler2D marl; varying vec3 vGround;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 p=vGround.xz;
   vec2 l=p*vec2(4.2,6.8)+.6*vec2(sin(p.y*2.8),sin(p.x*2.1))+vec2(-.9*p.y,1.65*p.x);
   vec2 cell=floor(l);
   vec2 q=fract(l)-.5-.26*cos(vec2(1.13,5.28)+dot(cell,vec2(37.67,5.3)));
   float noise=fract(sin(dot(cell,vec2(12.8898,78.233)))*43758.5453);
   float chip=(1.-smoothstep(.035,.23,length(q)))*noise;
   float fall=1.-smoothstep(7.,28.,distance(cameraPosition,vGround));
   // Soil mottling and grains use the same packed tile as the sky,
   // anchored in the soil rather than drifting with the clouds.
   vec2 soil=texture2D(marl,p*.173).ra-.5;
   vec2 fleck=texture2D(marl,p*.781).ra-.5;
   float trail=smoothstep(-.19,.14,diffuseColor.r-diffuseColor.g);
   float grit=.132*soil.r+.198*soil.g+.163*fleck.r+.144*fleck.g;
   diffuseColor.rgb*=1.+fall*(chip*.079-.019+grit*(.44+.62*trail));
   diffuseColor.b+=fall*trail*(.018+.075*soil.g);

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
function distant(scene){
 // Painted horizon bands are actual closed ridgelines. Overlap separates the
 // cool back silhouettes from sunlit nearby shoulders when turning around.
 const bands=[]
 for(let k=0;k<4;k++){
  const P=[],C=[],I=[],L=792,d=91+k*37
  for(let j=0;j<=L;j++){
   const a=2*PI*j/L,twist=a+k*1.27
   const h=d*(.075+k*.042+.046*sin(twist*4)+.034*cos(twist*8.0)+.014*sin(twist*17)+.008*cos(twist*35)+.018*sin(a*2)+.007*cos(twist*49)+.006*sin(72*a)+.003*cos(121*twist)+.00185*sin(302*twist)+.00132*cos(379*a))
   // Thin, leaning foothill strata. The creases break into broad
   // planes at the bottom and fine highlights along the high ridge.
   const ridge=.984+.064*sin(twist*13)+.032*cos(a*42)+.024*sin(twist*28)
   const face=sin(31*a+1.6*sin(a*8.))+cos(74*a+.449*sin(23*twist))*.52+sin(123*twist)*.29
   let m=0
   for(const [level,w] of [[-64,1.02],[h*.13,1.065],[h*.61,.89],[h*.889,.946],[h,.996]]){
    const dist=d-(h-level)*.29
    const bend=.015*(4-m)*sin(twist*6.)
    const value=w*ridge+(m>1?.057:.011)*face*(1.-.158*k)
    P.push(dist*sin(a+bend),level,dist*cos(a+bend))
    C.push(value*(m<2?1.03:.959),value,value*(m<3?1.043:.99))
    m++
   }
   if(j)for(let along=0;along<4;along++){
    const i=j*5+along;I.push(i,i-4,i+1,i-4,i,i-5)
   }
  }
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false})
  scene.add(new T.Mesh(geometry(P,C,I),mat))
  bands.push(mat)
 }
 return bands
}
export function init({scene,camera,mobile}){
 const grain=weather()
 land(scene,grain)
 const u={weather:grain,t:{value:0},night:{value:0},dusk:{value:0},source:{value:vec(-.4,.28,-.9).normalize()},horizon:{value:rgb(0xe1f4e5)},zenith:{value:rgb(0x298ac4)}}
 const dome=new T.Mesh(new T.SphereGeometry(229,36,22),new T.ShaderMaterial({depthWrite:false,depthTest:true,side:T.BackSide,uniforms:u,vertexShader:skyVertex,fragmentShader:skyFragment}))
 dome.frustumCulled=false;dome.renderOrder=900;scene.add(dome)
 const water=blue(scene,camera,dome,u.source.value,mobile)
 const bands=distant(scene)
 return state=>{
  const {t,night,light}=state
  water(state);dome.position.copy(camera.position)
  u.t.value=t;u.night.value=night;u.dusk.value=light.dusk
  u.zenith.value.copy(light.sky);u.horizon.value.copy(light.haze)
  u.source.value.copy(light.source)
  bands.forEach((m,k)=>m.color.copy(light.ridge).lerp(light.haze,.22+.16*k))
 }
}
