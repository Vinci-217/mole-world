// South creek crossing. Three indexed meshes plus lanterns shared with the
// garden. Only this crossing carries the lotus crest and painted jade bands.
import * as T from 'three'
import {creekDeck} from './layout.js'
const {sin,cos,PI,max,min,abs,floor}=Math,TAU=2*PI
const V=(...p)=>new T.Vector3(...p)
const rot=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const paint=x=>new T.Color(x)
function cedar(start,step){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.88})
 mat.name='溪桥 · 雨后杉木'
 mat.onBeforeCompile=s=>{
  s.uniforms.stock={value:new T.Vector2(start,step)}
  s.vertexShader='varying vec3 board;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nboard=position;')
  s.fragmentShader='varying vec3 board; uniform vec2 stock;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float across=(board.x-stock.x)/stock.y;
   float index=floor(across),u=fract(across)-.5,v=board.z-24.;
   float seed=fract(sin(273.75*index+1.37)*352.43);
   float bend=.065*sin(3.71*v+seed*7.)+.018*cos(v*9.3+seed*24.);
   float grain=u+.63*bend+.017*sin(30.*u+v*3.+seed*12.);
   vec2 eye=vec2(u-.29*sin(index*4.634),v-.83*cos(index*2.4));
   float knot=length(eye*vec2(1.,1.22));
   float warp=(1.-smoothstep(.03,.52,knot))*smoothstep(.31,.62,seed);
   grain-=.55*warp*eye.x;
   float saw=sin(37.*grain+7.1*seed+2.1*v);
   float bevel=smoothstep(.36,.49,abs(u));
   float close=1.-smoothstep(5.,21.,distance(cameraPosition,board));
   float tooth=1.-smoothstep(.04,.12,fwidth(grain));
   float thread=sin(grain*108.+seed*9.+2.*sin(v*1.9+grain*12.));
   float ring=sin(52.*knot+.52*sin(v*22.));
   float light=.048*saw+.022*cos(54.*grain+4.*v)+.027*thread*tooth;
   light+=warp*(.119*ring-.28*(1.-smoothstep(.015,.088,knot)));
   light-=.13*bevel+.053*smoothstep(.82,1.4,abs(v));
   diffuseColor.rgb*=1.+close*light;
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.89,.82),
    smoothstep(1.08,1.55,abs(v))*(.26+.25*sin(7.*board.x+4.1*v)));
  `)
 }
 mat.customProgramCacheKey=()=> 'rain-cedar'
 return mat
}
export function buildCrossing({scene,x,z,r,n,Batch,lamps,glints}){
 const planks=new Batch(),rail=new Batch(),mounts=new Batch()
 const step=2*r/n,start=x-r
 const brown=0x7a412c,dark=0x4e352a,rust=0x9e5733,gold=0xe3aa52,jade=0x246e68,light=0x65b79a
 const cedarTones=[0xa85f3e,0xae6c43,0xb9764c,0xad6741,0xb77347,0xc18150,0xac6642]
 let seed=25597
 const rnd=(a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*(seed/4294967296)}
 const pick=a=>a[floor(rnd()*a.length)]
 const heights=[],lightSources=[]
 // The top runs across the slope of the bank, then flattens out over the
 // channel. Each side and end has a hand-planed roundover and end grain.
 function board(j){
  const u=start+(j+.5)*step,top=.032+rnd(-.004,.004),span=1.46+rnd(-.029,.034)
  const w=step*.5-rnd(.003,.006),th=.135+rnd(.002,.013),b=rnd(.012,.019)
  const shade=paint(pick(cedarTones)),grain=rnd(0,TAU)
  const profile=[
   [-w+b,top,0,1],[w-b,top,0,1],[w-b*.29,top-.29*b,.707,.707],
   [w,top-b,1,0],[w,-th+b,1,0],[w-b,-th,0,-1],
   [-w+b,-th,0,-1],[-w,-th+b,-1,0],[-w,top-b,-1,0],[-w+b*.29,top-.29*b,-.707,.707]]
  const cuts=[-span,-span+b,-1.215,-.76,0,.76,1.215,span-b,span]
  const count=profile.length,base=planks.p.length/3
  for(let h=0;h<cuts.length;h++){
   const d=cuts[h],Z=z+d,end=h===0||h===cuts.length-1
   for(let i=0;i<count;i++){
    const [offset,y,nx,ny]=profile[i]
    const X=u+offset*(end?.94:1)+.0019*sin(5.15*d+grain)*abs(offset)/w
    const h0=creekDeck(X,Z),slopeX=(creekDeck(X+.019,Z)-creekDeck(X-.019,Z))/.038
    const slopeZ=(creekDeck(X,Z+.019)-creekDeck(X,Z-.019))/.038
    const Y=h0+y-(end?ny*.014:0)
    const normal=V(nx-ny*slopeX,ny,-ny*slopeZ+(end?Math.sign(d):0)).normalize()
    const k=(end?.72:1)*(.754+.231*ny)*(.944+.048*sin(4.3*d+grain))
    planks.vertex(V(X,Y,Z),normal,shade,k)
    if(h){
     const a=base+(h-1)*count+i,c=base+(h-1)*count+(i+1)%count
     planks.i.push(a,a+count,c,c,a+count,c+count)
    }
   }
  }
  for(const side of [-1,1]){
   const off=base+(side===-1?0:count*(cuts.length-1))
   for(let i=1;i<count-1;i++){
    if(side<0)planks.i.push(off,off+i,off+i+1)
    else planks.i.push(off,off+i+1,off+i)
   }
  }
  heights.push(top)
  // Flush copper pegs with recessed washers, not black pinheads.
  for(const side of [-1,1]){
   const X=u+rnd(-.011,.011),Z=z+side*rnd(1.057,1.095),y=creekDeck(X,Z)+top
   mounts.egg(V(X,y-.003,Z),V(.041,.009,.041),dark)
   mounts.egg(V(X,y+.004,Z),V(.029,.01,.029),0xae7850)
  }
 }
 for(let j=0;j<n;j++)board(j)
 const deck=planks.finish(scene,cedar(start,step));deck.name='浅水桥 · 顺拱铺板'
 // A turned post with chamfered end grain and a lower ferrule. The silk
 // lamp cap carries the flower clasp motif from the gardener's kerchief.
 function spindle(X,Y,Z,levels,segments=14,flutes=0){
  const first=mounts.p.length/3
  for(let i=0;i<levels.length;i++){
   const [y,r,c]=levels[i],prev=levels[max(0,i-1)],next=levels[min(i+1,levels.length-1)]
   const dr=(next[1]-prev[1])/max(.00001,next[0]-prev[0])
   for(let j=0;j<segments;j++){
    const a=TAU*j/segments,rad=r*(1+flutes*cos(6*a))
    mounts.vertex(V(X+sin(a)*rad,Y+y,Z+cos(a)*rad),V(sin(a),-dr,cos(a)).normalize(),paint(c),.955+.045*cos(7*a))
    if(i){
     const k=first+(i-1)*segments+j,l=first+(i-1)*segments+(j+1)%segments
     mounts.i.push(k,l,k+segments,l,l+segments,k+segments)
    }
   }
  }
 }
 function lamp(X,Y,Z){
  spindle(X,Y,Z,[
   [1.01,.074,dark],[1.073,.081,brown],[1.091,.143,jade],
   [1.105,.168,light],[1.12,.153,gold],[1.125,.126,0xac6833],
   [1.132,.065,0x875535]])
  const center=V(X,Y+1.26,Z)
  lightSources.push(center)
  lamps.egg(center,V(.151,.163,.151),p=>paint(0xffc560).lerp(paint(0xffeda0),1-abs(p.y)))
  glints.push(X,Y+1.256,Z)
  for(let i=0;i<6;i++){
   const a=i*TAU/6
   const rib=(w,y)=>V(X+w*sin(a),Y+y,Z+w*cos(a))
   mounts.curve([rib(.093,1.115),rib(.153,1.226),rib(.152,1.288),rib(.104,1.384)],.009,.009,0xbd6f31,7,4)
  }
  spindle(X,Y,Z,[
   [1.377,.09,dark],[1.386,.157,0x76502d],[1.396,.186,gold],[1.411,.182,0x237066],
   [1.435,.15,0x4f9f81],[1.493,.085,0x277166],[1.502,.069,gold],[1.512,.009,rust]],24,.06)
  mounts.egg(V(X,Y+1.522,Z),V(.04,.062,.04),gold)
 }
 // Braided fibre strands take separate paths round the sagging handline.
 function rope(p,q){
  for(let k=0;k<3;k++){
   const points=[]
   for(let i=0;i<=42;i++){
    const t=i/42,a=TAU*(t*7+k/3),at=p.clone().lerp(q,t)
    at.y+=-.18*4*t*(1-t)+.022*cos(a)
    at.z+=.022*sin(a)
    points.push(at)
   }
   rail.curve(points,.025,.025,[0xb67c43,0xd59e5c,0xf6ce87][k],42,5)
  }
 }
 for(const side of [-1,1]){
  const Z=z+side*1.278
  const poles=[]
  for(let j=0;j<=6;j++){
   const X=x+(j-3)*(r-.172)/3,Y=creekDeck(X,Z),end=j===0||j===6
   rail.post(V(X,-.3,Z),V(X,Y+.958,Z),.126,.104,brown,14)
   spindle(X,Y,Z,[
    [.012,.142,dark],[.053,.139,0x643e32],[.064,.131,gold],[.071,.122,rust],
    [.127,.126,jade],[.14,.12,light],[.152,.113,0xa76b45]])
   spindle(X,Y,Z,[
    [.633,.101,dark],[.65,.109,rust],[.733,.11,0xba7749],[.842,.11,brown],
    [.886,.11,brown],[.902,.12,0xd09442],[.915,.127,0xffcf68],[.928,.124,jade],
    [.951,.116,0x2d8b78],[.972,.124,light],[.984,.113,gold],[.99,.109,brown],
    [1.017,.092,rust],[1.041,.056,0xc48a54],[1.052,.009,gold]])
   const spiral=[]
   for(let k=0;k<=56;k++){
    const a=k*TAU/14
    spiral.push(V(X+.119*sin(a),Y+.706+k*.00295,Z+.119*cos(a)))
   }
   rail.curve(spiral,.022,.022,0xeab567,56,5)
   if(end||j===2||j===4)lamp(X,Y,Z)
   if(j%2){
    const a=V(X,Y+.655,Z-.116*side)
    mounts.egg(a,V(.048,.063,.024),0xe2a04b)
    mounts.egg(a.clone().add(V(0,.002,-.016*side)),V(.03,.043,.019),jade)
    rail.curve([a,a.clone().add(V(.014,-.097,-.04*side)),a.clone().add(V(-.016,-.207,-.048*side))],.014,.01,0xa93c24,8,5)
    mounts.egg(a.clone().add(V(-.016,-.213,-.048*side)),V(.026,.03,.026),gold)
    mounts.post(a.clone().add(V(-.016,-.221,-.048*side)),a.clone().add(V(.005,-.358,-.052*side)),.018,.042,0xd9542e,8)
   }
   const p=V(X,Y+.789,Z)
   if(j)rope(poles[j-1],p)
   poles.push(p)
  }
  // Curved stringers prevent the deck from reading as floating planks.
  const beam=[]
  for(let i=0;i<=28;i++){
   const X=start+2*r*i/28,Z0=z+side*1.122
   beam.push(V(X,creekDeck(X,Z0)-.191,Z0))
  }
  rail.curve(beam,.136,.136,0x734127,32,8)
 }
 // Last night's wind left leaves and a few pale petals near the curbs.
 for(let j=0;j<36;j++){
  const n0=floor(rnd(1,n-1)),X=start+(n0+.5)*step+rnd(-.072,.072)
  const v=j%5===0?.59:1.02,Z=z+(j%2?-1:1)*rnd(v,1.235)
  const R=rnd(.023,.051),a=rnd(0,TAU),y=creekDeck(X,Z)+heights[n0]
  if(j%3){
   mounts.egg(V(X,y+.009,Z),V(.59*R,.009,R),pick([0xffdb7e,0xfff0b0,0xffb14e,0xffe8a8]),rot(.041,a,.03))
  }else{
   const to=V(X+R*2.5*sin(a),y+.012,Z+R*2.5*cos(a))
   mounts.leaf(V(X,y+.017,Z),to,R,pick([0x98b33b,0xc2b741,0x829034]),.053,.2)
  }
 }
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,side:T.DoubleSide})
 const metal=mounts.finish(scene,mat);metal.name='浅水桥 · 玉釉灯与穗结'
 const jute=rail.finish(scene,new T.MeshLambertMaterial({vertexColors:true}))
 jute.name='浅水桥 · 编绳与杉木桥桩'
 // Bake the actual lamp geometry's warm spill onto nearby vertices.
 // The three batches share a single time-of-day control, never eight
 // full-screen point lights or an additive, depth-fighting surface decal.
 const wick={value:0}
 for(const object of [deck,jute,metal]){
  const geo=object.geometry,m=object.material
  const {position,normal}=geo.attributes
  const field=new Float32Array(position.count)
  const here=V(),axis=V(),towards=V()
  for(let i=0;i<field.length;i++){
   here.fromBufferAttribute(position,i);axis.fromBufferAttribute(normal,i)
   for(const light of lightSources){
    towards.subVectors(light,here)
    const d2=towards.lengthSq()
    if(d2>4.84)continue
    const exposure=.25+.75*max(0,axis.dot(towards.normalize()))
    field[i]+=exposure*(1-d2/4.84)**2/(.62+d2)
   }
  }
  geo.setAttribute('pool',new T.BufferAttribute(field,1))
  const base=m.onBeforeCompile
  m.onBeforeCompile=(shader,renderer)=>{
   base.call(m,shader,renderer)
   shader.uniforms.wick=wick
   shader.vertexShader='attribute float pool; varying float vPool;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n vPool=pool;')
   shader.fragmentShader='uniform float wick; varying float vPool;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vPool*wick*vec3(1.,.49,.14)*(diffuseColor.rgb+vec3(.054));')
  }
  m.customProgramCacheKey=()=>object===deck?'creekCedar':'creekSilk'
 }
 return ({night,t})=>{wick.value=.018+night*(.98+.033*sin(3.18*t))}

}
