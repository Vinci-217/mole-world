import {ink,tau} from './pinklake-ink.js'
import {seeded} from './layout.js'
const {sin,cos,abs,sqrt,PI}=Math

function skiff(e){
 const {T}=e
 const boards=ink(e,'晚渡 · 一只停泊的木舟')
 const light=ink(e,'船灯',new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
 const {v}=boards
 const a=-.37
 const p=(x,y,z)=>v(x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a))
 const ends=[]
 for(let i=0;i<=16;i++){
  const k=i/8-1,w=.571*(1-k*k)+.031,bow=.323+.253*abs(k)**2.64
  const row=[p(k*2.07,bow,-w),p(k*2,.065,-w*.76),p(k*1.78,-.07,-w*.52),
   p(k*1.78,-.07,w*.52),p(k*2,.065,w*.76),p(k*2.07,bow,w)]
  if(i)for(let j=0;j<5;j++)boards.face(ends.at(-1)[j],row[j],row[j+1],ends.at(-1)[j+1],j===0||j===4?0x694252:0x3f2740)
  ends.push(row)
 }
 for(const edge of [0,5])boards.sweep(ends.map(row=>row[edge]),.034,0xa86d68,6)
 for(const i of [1,4,8,12,15])boards.bar(ends[i][0],ends[i][5],.193,.053,0x85505a)
 boards.sweep([p(-1.4,.28,0),p(-1.39,1.24,0)],[.035,.024],0x4a2b41,7)
 boards.bar(p(-1.48,1.214,0),p(-.88,1.214,0),.048,.052,0x6f424a)
 boards.sweep([p(-.934,.833,0),p(-.934,1.24,0)],.01,0x513246,6)
 const l=p(-.934,.847,0)
 light.turn(l.x,l.y,l.z,[[-.201,.096],[-.116,.146],[.116,.146],[.201,.096]],0xffdf99,12)
 for(const k of [-1,1])boards.turn(l.x,l.y+k*.187,l.z,[[-.031,.123],[.029,.129]],0x8c4937,10)
 boards.sweep([p(.067,.51,.34),p(.83,.39,.46),p(2.14,.043,.96)],[.023,.024,.061],0x96504d,7)
 boards.sweep([p(.655,.32,0),p(1.37,1.284,.14),p(1.97,1.73,.21),p(2.61,1.913,.23),p(3.04,1.88,.236)],
  [.029,.021,.017,.012,.008],0x4e3047,6)
 boards.sweep([p(3.04,1.88,.236),p(3.06,.03,.238)],.005,0x96768e,4)
 const hull=boards.finish(false,true),lamp=light.finish(false,false)
 return t=>{
  for(const obj of [hull,lamp]){
   obj.position.set(6.17,.011+.027*sin(t*1.37),-10.83+.048*sin(t*.61))
   obj.rotation.z=.017*sin(t*.86)
   obj.rotation.x=.014*cos(t*.732)
  }
 }
}
function petals(e){
 const {T,scene,mobile}=e
 const r=seeded(70933),n=mobile?43:72
 const mesh=new T.BufferGeometry()
 const coords=[],colors=[],offsets=[],idx=[]
 const palette=[0xf59bb9,0xfdb9d5,0xffdbdd,0xbe5c92,0xffd7c7].map(c=>new T.Color(c))
 for(let i=0;i<n;i++){
  const side=i%2?1:-1
  const x=side*(.56+r()*6.94),z=12.91+r()*6.42
  const c=palette[i%palette.length],s=.014+.025*r(),j=coords.length/3
  const seed=r()
  for(const [dx,dy,w] of [[-.67,0,.25],[-.08,.515,0],[.47,.419,.18],[.89,.113,.32],[.444,-.438,.18],[0,-.535,0]]){
   coords.push(dx*s,dy*s,w*s)
   offsets.push(x,z,seed,.037+.034*seed)
   colors.push(.98*c.r,c.g,c.b)
  }
  idx.push(j,j+1,j+2,j,j+2,j+3,j,j+3,j+4,j,j+4,j+5)
 }
 mesh.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 mesh.setAttribute('off',new T.Float32BufferAttribute(offsets,4))
 mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 mesh.setIndex(idx)
 const time={value:0}
 const mat=new T.ShaderMaterial({
  uniforms:{clock:time},vertexColors:true,side:T.DoubleSide,
  vertexShader:`
   uniform float clock;
   attribute vec4 off;
   varying vec3 pigment;
   void main(){
    float age=fract(off.z+clock*off.w);
    float p=off.z*38.+clock*.84;
    vec3 root=vec3(off.x+age*1.1+.473*sin(p),5.134-age*4.34,off.y+.33*cos(p));
    float scale=smoothstep(.03,.19,age)*(1.-smoothstep(.78,1.,age));
    vec3 dx=vec3(cos(p),sin(p),.37*sin(.72*p));
    vec3 dy=vec3(-sin(p)*cos(1.27*p),cos(p)*cos(1.27*p),sin(1.27*p));
    vec3 q=root+scale*(position.x*dx+position.y*dy+position.z*cross(dx,dy));
    pigment=color*(.814+.186*cos(clock*.78+off.z*19.));
    gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
   }`,
  fragmentShader:`
   varying vec3 pigment;
   void main(){
    gl_FragColor=vec4(pigment,1.);
    #include <colorspace_fragment>
   }`
 })
 const obj=new T.Mesh(mesh,mat)
 obj.frustumCulled=false;obj.userData.noReflection=true;obj.name='一阵轻风 · 稀疏的花瓣'
 scene.add(obj)
 return t=>time.value=t
}
export function lakeDrift(e){
 const boat=skiff(e),fall=petals(e)
 return t=>{const phase=e.reduced?0:t;boat(phase);fall(phase+2.71)}
}
