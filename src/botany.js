import {clamp,mix,smooth,random,noise,hill,manorSpur} from './layout.js'

import {parterre} from './parterre.js'

const TAU = Math.PI*2

// Ink studies drawn into a single mipmapped RGBA plate, not imported sprites.
// The four rows are pasture, understorey, high summer and river margin.
// Slender leaves have a separate catchlight on just one lip, never an outline.
function herbarium(T) {
  const canvas=document.createElement('canvas'), n=256
  canvas.width=canvas.height=4*n
  const b=canvas.getContext('2d'), r=random(287662), range=(a,c)=>mix(a,c,r())
  function grad(x,y,h,lo,hi){
    const g=b.createLinearGradient(x,y,x,y-h)
    g.addColorStop(0,lo);g.addColorStop(1,hi);return g
  }
  function berry(x,y,u,v,a,ink) {
    b.fillStyle=ink;b.beginPath();b.ellipse(x,y,u,v,a,0,TAU);b.fill()
  }
  function reed(x,y,w,h,d,lo,hi,sway,shine=true) {
    const xi=x+w*.38+sway, yi=y-h*.67, xo=xi-sway*.35
    b.beginPath();b.moveTo(x,y)
    b.quadraticCurveTo(xi-d,yi-d*.55,x+w,y-h)
    b.quadraticCurveTo(xo+d,yi+.28*d,x+d*.2,y)
    b.fillStyle=grad(x,y,h,lo,hi);b.fill()
    if(!shine)return
    b.beginPath();b.moveTo(x+w,y-h)
    b.quadraticCurveTo(xi-d,yi-d*.55,x,y)
    b.quadraticCurveTo(xi-d*.68,yi-d*.42,x+w,y-h)
    b.fillStyle='rgba(235,244,139,.20)';b.fill()
  }
  function pasture(t) {
    const rush=t===4, sky=t===3, cool=t===1
    const shade=cool?'#255d49':sky?'#4c622a':'#345728'
    const top=cool?['#95c467','#72aa66','#5b9e60']:sky?['#bdd85a','#d5df65','#a1c450']:['#a5c946','#8ab345','#bfd961','#76ac4c']
    for(let i=0;i<(rush?28:49);i++){
      const x=38+r()*178, h=(1-Math.pow((x-125)/115,2)*.47)*(i<15?range(115,215):range(35,148))
      const w=clamp(range(-36,73)+(x-128)*.18,6-x,250-x)
      reed(x,247-r()*3,w,h,range(3,10)*(rush?1.65:1.22),shade,top[i%top.length],range(-26,15),i%3!==0)
    }
  }
  function rosette(t){
    const cool=t===6, lo=cool?'#1b4d45':'#305533'
    const tips=cool?['#70a976','#61ac80','#81cfa0']:['#bbce57','#82ac46','#93c055']
    for(let i=0;i<14;i++){
      const x=129+range(-25,26), w=range(5,245)-x, h=(i<6?range(170,226):range(64,158))-Math.abs(w)*.23
      const d=range(17,32), a=range(-20,30)
      reed(x,247,w,h,d,lo,tips[i%3],a)
      b.beginPath();b.moveTo(x,245);b.quadraticCurveTo(x+w*.38+a*.9,247-h*.67,x+w,247-h)
      b.strokeStyle='rgba(215,239,156,.30)';b.lineWidth=1.6;b.stroke()
    }
  }
  function fern(){
    const draw=(x,w,h,c)=>{
      const p=f=>[x+w*Math.pow(f,1.6),247-h*f*(1.66-.66*f)]
      b.strokeStyle=c;b.lineWidth=2.5;b.beginPath();b.moveTo(x,247)
      for(let i=1;i<=20;i++)b.lineTo(...p(i/20))
      b.stroke()
      for(let j=0;j<12;j++){
        const f=.17+j*.072, [a,y]=p(f),[c,d]=p(f+.01), angle=Math.atan2(d-y,c-a)
        for(const k of [-1,1]){
          const lean=angle+k*(.92-.22*f), l=(1-f)**.6*39+r()*3
          b.save();b.translate(a,y);b.rotate(lean)
          b.beginPath();b.moveTo(-1,0);b.quadraticCurveTo(l*.48,-l*.37,l,0)
          b.quadraticCurveTo(l*.72,l*.31,-1,0)
          b.fillStyle=grad(0,124,129,'#2f7550','#96c262');b.fill();b.restore()
        }
      }
    }
    draw(123,-72,151,'#497c45');draw(126,94,176,'#508044')
    draw(117,12,225,'#78a551');draw(133,-103,105,'#85a951')
  }
  const flowers=[
    ['#bbbe87','#f9ebbb','#fffceb','#c07a23','#ffd24a'],
    ['#d37c1e','#ffc440','#fff994','#a75412','#ffce22'],
    ['#443b88','#8573e6','#d9cffa','#e8c357','#ffffbf'],
    ['#272c80','#4d4ec9','#b2a5ff','#efe6ef','#ffffde']
  ]
  function spray(k){
    const palette=flowers[k]
    const specs=[[-56,107,14],[50,143,21],[-66,183,23],[2,213,27],[77,196,15],[17,113,16],[-23,148,20],[91,90,10]]
    for(const [w,h,d] of specs){
      const x=125+range(-13,23), end=125+w, y=244-h
      const cx=x+w*.19-8
      b.strokeStyle=grad(x,240,h,'#446735','#8fa04b')
      b.lineWidth=2.7;b.beginPath();b.moveTo(x,246);b.quadraticCurveTo(cx,157,end,y);b.stroke()
      reed(mix(x,cx,.44),202,range(-23,47),range(22,66),range(5,12),'#46703e','#87ab4a',-6)
      b.save();b.translate(end,y);b.rotate(range(-.36,.42));b.scale(1,range(.49,.94))
      b.beginPath();b.moveTo(-d,1);b.quadraticCurveTo(0,d*1.5,d*1.04,0)
      b.fillStyle=palette[0];b.fill()
      for(let i=0;i<(k>1?5:10);i++){
        b.rotate(TAU/(k>1?5:10))
        berry(0,-d*.57,d*(k>1?.46:.206),d*.56,range(-.17,.17),grad(0,-d*.11,d*.8,palette[1],palette[2]))
      }
      berry(0,0,d*(k>1?.175:.33),d*(k>1?.175:.33),0,palette[3]);berry(-d*.066,-d*.09,d*(k>1?.143:.267),d*(k>1?.143:.272),0,palette[4]);b.restore()
    }
  }
  function heads(k){
    for(let i=0;i<9;i++){
      const x=57+r()*132, w=range(-38,44), y=range(63,171),q=range(-.07,.51),l=range(27,62)
      b.beginPath();b.moveTo(x,243);b.quadraticCurveTo(x+w*.18-10,mix(243,y,.7),x+w,y)
      b.strokeStyle=grad(x,243,243-y,'#596536','#c0ae5e');b.lineWidth=2;b.stroke()
      b.save();b.translate(x+w,y);b.rotate(q+w*.012);b.scale(l/50,l/50)
      for(let j=0;j<2;j++){
        for(let e=0;e<9;e++){
          const f=e/8, d=((1-f)**.68*7+3)*(j?1:-1), o=r()*2.8
          const col=k===2?['#4e447e','#8470c9','#b8a4fd']:['#8e923a','#bbbd68','#e2ea8c']
          b.beginPath();b.moveTo(0,-f*40)
          b.lineTo(d*(k===1?1.7:.87),-f*40-19-o);b.strokeStyle=col[j];b.lineWidth=.9;b.stroke()
          berry(d*.46,-f*40-6-o,(k===2?5:2.5)*(1-f*.62),k===2?6:9,.41*(j?1:-1),col[f>.77?2:j])
        }
      }
      b.restore()
      reed(x,243,(i%2?1:-1)*range(24,71),range(32,81),5,'#4a6b3f','#aba748',-5)
    }
  }
  for(let t=0;t<16;t++){
    b.save();b.translate((t%4)*n,(t>>2)*n)
    b.beginPath();b.rect(4,4,248,248);b.clip()
    if(t<=4)pasture(t)
    else if(t<7)rosette(t)
    else if(t===7)fern()
    else if(t<12)spray(t-8)
    else if(t<15)heads(t-12)
    else{
      for(let i=0;i<28;i++){
        const x=range(55,181), w=range(-40,62)
        reed(x,245,w,range(53,184),8,'#225c53','#53a477',-5)
        if(i%5===0){
          const y=range(17,86)
          b.beginPath();b.moveTo(x,247);b.lineTo(x+w*.52,y+31)
          b.strokeStyle='#808743';b.lineWidth=2.9;b.stroke()
          berry(x+w*.52,y+19,5,22,Math.atan(w/305),'#924e28')
          berry(x+w*.52-2,y+14,1.9,13,Math.atan(w/305),'#c68643')
        }
      }
    }
    b.restore()
  }
  const map=new T.CanvasTexture(canvas)
  map.premultiplyAlpha=true;map.anisotropy=2
  return map
}

// Separate pinwheel periwinkles and fine-rayed oxeyes. A cylindrical shaft,
// twisted lance leaves and young side shoots are grown from one centreline.
// Both LODs share the same receptacle, tilt and wind phase.
function windflower(T, young, detail, violet) {
  const xyz=[],index=[],ink=[],state=[], r=random(young?8812:227)
  const add=([x,y,z],hex,u=0,v=0,kind=0)=>{
    const c=new T.Color(hex)
    ink.push(c.r,c.g,c.b);state.push(u,v,kind)
    return xyz.push(x,y,z)/3-1
  }
  const strip=(cols,rows,fn)=>{
    const start=xyz.length/3
    for(let i=0;i<=rows;i++){
      for(let k=0;k<=cols;k++){
        fn(k/cols,i/rows,i,k)
        if(i&&k){
          const a=start+i*(cols+1)+k,b=a-cols-1
          index.push(b-1,b,a,a,a-1,b-1)
        }
      }
    }
  }
  const stem=t=>[.08*t*t-.046*Math.sin(t*3.1),t-.042,.034*Math.sin(t*5)]
  const tip=stem(1), lean=young?.41:.69, c=Math.cos(lean), s=Math.sin(lean)
  const head=(u,v,w)=>[tip[0]+u,tip[1]+c*v-s*w,tip[2]+s*v+c*w]
  const polar=(u,v,a)=>head(Math.cos(a)*u,v,Math.sin(a)*u)
  const R=violet?(young?.154:.186):(young?.138:.162)
  if(detail){
    strip(3,4,(u,v)=>{
      const d=.011-.0052*v,[x,y,z]=stem(v)
      add([x+d*Math.cos(TAU*u),y,z+d*Math.sin(TAU*u)],u<.6?'#708a37':'#93b148')
    })
    for(let i=0;i<4;i++){
      const a=i*2.399963+.6,b=Math.cos(a),d=Math.sin(a),l=(violet?.324:.286)-.027*i
      const [x,y,z]=stem(.24+i*.136)
      strip(2,5,(u,v)=>{
        const w=(u-.5)*l*(violet?.62:.37)*Math.pow(Math.max(.013,Math.sin(v*3.16)),violet?.68:.98)
        const h=l*(v*1.57-v*v*1.15+Math.abs(w)*1.22)+.016*Math.sin(6*v+i)
        add([x+v*l*b+w*d,y+h,z+v*l*d-w*b],u===.5?'#74a03e':u===0?'#90b34c':violet?'#245239':'#427139',u,v,2)
      })
    }
    if(young){
      const [x,y,z]=stem(.58)
      strip(1,3,(u,v)=>{
        add([x-.196*v*v,y+.25*v,z+.015*(u-.5)+.06*v],'#749047')
      })
      strip(5,3,(u,v,i)=>{
        const d=[.008,.038,.034,.002][i]
        add([x-.196+Math.sin(u*TAU)*d-.044*v,y+.25+.092*v,z+.06+Math.cos(u*TAU)*d],
          v<.6?'#829d40':'#ffcf6a',u,v,v>.6?1:0)
      })
    }
    // The five spatulate petals turn in one direction, with a pale eye.
    // The oxeye has a distinct silhouette: eleven separated spoon rays.
    const petals=violet?5:11
    for(let i=0;i<petals;i++){
      const angle=i/petals*TAU+.061*(r()-.5),open=(i%2?.907:1.01)*(.96+r()*.09)
      const rib=R*(.032+r()*.12),wave=r()*TAU
      strip(violet?6:3,5,(u,v,j)=>{
        const q=(u-.5)*2, a=angle+v*(violet?.29:.045)
        const length=R*(.079+v*open*(1-(violet?.177:.079)*q*q*v*v+.026*Math.sin(9*u+wave)))
        const width=R*q*(violet?[.063,.218,.412,.581,.603,.348]:[.031,.076,.116,.142,.156,.088])[j]
        const twist=violet?R*.187*v*q:0
        const cup=R*((young?.38:.109)*v+q*q*(.065+.041*v)+.19*Math.sin(Math.PI*v)-.03*Math.cos(q*6)*v)
        const y=cup+rib*v*v+twist+.006*Math.sin(v*4+i+5*q)*v
        add(head(Math.cos(a)*length-Math.sin(a)*width,y,Math.sin(a)*length+Math.cos(a)*width),
          i%2?'#faf8ef':'#ffffff',u,v,1)
      })
    }
    const disc=violet?.59:1.07
    strip(8,2,(u,v,i)=>{
      add(polar([.045,.038,.001][i]*disc,[.018,.048,.054][i]*disc,u*TAU),violet?'#fff5c0':v<.5?'#a4480f':v<1?'#f79713':'#ffcf38',u,v,3)
    })
    // Amber, split-tipped stamens sit above the calyx.
    for(let j=0;j<11;j++){
      const a=j*TAU/11,h=.052+r()*.019
      const i=add(polar(.022*disc,.023*disc,a),'#bc6910',.5,.2,3)
      add(polar(.05*disc,h*disc,a-.132),'#ffbb1d',.5,.25,3);add(polar(.05*disc,h*disc,a+.132),'#ffd649',.5,.25,3)
      add(polar(.052*disc,(h+.009)*disc,a),'#fff499',.5,.38,3)
      index.push(i,i+1,i+2,i+1,i+2,i+3)
    }
  } else {
    strip(1,1,(u,v)=>{
      const [x,y,z]=stem(v)
      add([x+(u-.5)*.025,y,z],'#6f8b3d')
    })
    const i=add(head(0,.034,0),violet?'#a298fd':'#eda62c',.5,.14,1)
    for(let j=0;j<10;j++){
      add(polar(R*(j%2?(violet?.72:.88):1.034),R*((young?.44:.17)+(j%2?.11:0)),j*TAU/10),'#ffffff',.5,.85,1)
      index.push(i,i+1+j,i+1+(j+1)%10)
    }
  }
  const geom=new T.InstancedBufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geom.setAttribute('pigment',new T.Float32BufferAttribute(ink,3))
  geom.setAttribute('surface',new T.Float32BufferAttribute(state,3))
  geom.setIndex(index)
  return geom
}

// Freestanding blades stitched across the roots of the painted sward. Each
// fan is 21 triangles. Narrow base, folded shoulder and tips clear of the
// ground give parallax at ankle height, especially on the steeper terraces.
function sweetgrass(T){
  const xyz=[],ink=[],state=[],faces=[],r=random(3071)
  function point(x,y,z,hex,u,v) {
    const c=new T.Color(hex)
    xyz.push(x,y,z);ink.push(c.r,c.g,c.b);state.push(u,v,2)
  }
  for(let i=0;i<7;i++){
    const a=2.4*i+.24, dx=Math.cos(a),dz=Math.sin(a)
    const x=(r()-.5)*.37,z=(r()-.5)*.21
    const h=.11+.178*r(), w=.011+.016*r(), l=.047+.13*r()
    const start=xyz.length/3
    for(const j of [-1,1])point(x+j*w*dz,-.062,z-j*w*dx,'#456235',0,0)
    for(const j of [-1,1])point(x+dx*l*.31+j*w*.73*dz,h*.66,z+dz*l*.31-j*w*.73*dx,
      j===1?'#8ba945':'#82a754',j===1?.54:.16,.63)
    point(x+l*dx,h,z+l*dz,i%3?'#b5ca65':'#cbcf68',.56,1)
    faces.push(start,start+1,start+2,start+2,start+1,start+3,start+2,start+3,start+4)
  }
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('pigment',new T.Float32BufferAttribute(ink,3))
  g.setAttribute('surface',new T.Float32BufferAttribute(state,3))
  g.setIndex(faces)
  return g
}

const vertexShader=`
#include <common>
#include <shadowmap_pars_vertex>
#include <fog_pars_vertex>
uniform float clock, wind;
attribute vec4 root;
attribute vec4 aux;
varying vec4 vField;
varying vec3 vWorld;
#ifdef PATCH
  varying vec2 vPlate;
#else
  attribute vec3 pigment, surface;
  varying vec3 vPigment, vSurface;
#endif
void main(){
  vec3 p;
  float rise;
  #ifdef PATCH
    rise=position.y;
    float tile=floor(aux.w);
    vec2 row=vec2(mod(tile,4.),3.-floor(tile*.25));
    vPlate=(row+vec2(position.x+.5,position.y))*.25;
    p=root.xyz+aux.xyz*position.x+vec3(0.,root.w*rise,0.);
    // Keep a readable strip of ground beneath each tuft, with tips crossing planes.
    p.xz+=vec2(-aux.z,aux.x)*(.19*rise*rise);
    vField=vec4(rise,fract(aux.w)*1.36,tile,0.);
  #else
    rise=position.y;
    mat2 spin=mat2(aux.x,aux.y,-aux.y,aux.x);
    vec3 plant=position;
    // Lift some cups, let others nod. Deform about the same central growing
    // point in the high and low meshes so their silhouette survives an LOD swap.
    float tilt=.34*sin(dot(root.xz,vec2(7.411,6.247)));
    vec2 off=plant.yz-vec2(.958,-.0326);
    float arc=tilt*smoothstep(.75,.93,plant.y);
    plant.yz+=mat2(cos(arc)-1.,sin(arc),-sin(arc),cos(arc)-1.)*off;
    p=root.xyz+plant*root.w;
    p.xz=root.xz+spin*plant.xz*root.w;
    vPigment=pigment;
    vSurface=surface;
    vField=vec4(rise,aux.w,aux.z,0.);
  #endif
  // Two crossing wave trains, rooted quadratic bend, short wake on either
  // side of the visitor. Frozen when reduced motion is requested.
  float gust=sin(dot(root.xz,vec2(.82,.44))-clock*1.72);
  float flutter=sin(dot(root.xz,vec2(-1.82,1.13))-clock*2.36+rise*.7);
  float sway=wind*rise*rise*root.w;
  vec2 offset=vec2(.128,.033)*(.13+.68*gust+.25*flutter)+vec2(.022,-.036)*flutter;
  vec2 delta=root.xz-cameraPosition.xz;
  vec2 part=delta*(1.-smoothstep(.04,.77,dot(delta,delta)))*.58;
  p.xz+=sway*offset+part*rise*root.w;
  p.y-=sway*abs(offset.x)*.14;
  vField.w=gust*.5+.5;
  vWorld=p;
  vec4 worldPosition=vec4(p,1.);
  vec4 mvPosition=viewMatrix*worldPosition;
  vec3 transformedNormal=mat3(viewMatrix)*vec3(0.,1.,0.);
  gl_Position=projectionMatrix*mvPosition;
  #include <shadowmap_vertex>
  #include <fog_vertex>
}`

const fragmentShader=`
#include <common>
#include <packing>
#include <shadowmap_pars_fragment>
#include <fog_pars_fragment>
uniform vec3 sunVec, sunInk;
uniform float day, lunar;
varying vec4 vField;
varying vec3 vWorld;
#ifdef PATCH
  uniform sampler2D plate;
  varying vec2 vPlate;
#else
  varying vec3 vPigment, vSurface;
#endif
void main(){
  float lift=clamp(vField.x,0.,1.);
  vec3 paint;
  float silk=0.;
  float crest=0.;
  #ifdef PATCH
    vec4 leaf=texture2D(plate,vPlate);
    float threshold=mix(.47,.30,smoothstep(4.,60.,length(cameraPosition-vWorld)));
    if(leaf.a<threshold) discard;
    paint=pow(clamp(leaf.rgb/leaf.a,0.,1.),vec3(2.18));
    paint*=mix(vec3(.52,.88,1.39),vec3(1.12,1.04,.89),smoothstep(.17,.85,lift));
    silk=step(8.,vField.z)*(1.-step(12.,vField.z))*smoothstep(.36,.62,lift);
    // A slightly lighter, broken root line makes the blade fans read as
    // individual tips instead of dark bars across the cut lawn.
    paint=mix(vec3(.086,.225,.061),paint,smoothstep(.066,.341,lift));
    crest=smoothstep(.56,.83,lift)*(.18+.36*vField.w);
  #else
    paint=vPigment;
    if(vSurface.z>.5 && vSurface.z<1.5){
      silk=1.;
      float v=vSurface.y, u=vSurface.x-.5;
      float amber=1.-smoothstep(.035,vField.z>1.5?.271:.46,v);
      vec3 hue=vField.z<.5?vec3(1.,.953,.816):
               vField.z<1.5?vec3(1.,.52,.05):
               vField.z<2.5?vec3(.443,.227,.891):
               vField.z<3.5?vec3(.154,.137,.803):vec3(1.,.173,.137);
      vec3 heart=vField.z<1.5?vec3(1.,.36,.025):
                 vField.z<3.5?vec3(.976,.811,.62):vec3(.76,.061,.115);
      float ridges=cos((u*6.7+.11*sin(3.8*v+u*2.))*6.283);
      // A continuous dye wash, then a broad second tone on upturned curls.
      // Opposite petals share the paper colour rather than a white rim.
      paint*=mix(heart,hue,1.-amber);
      float litFold=smoothstep(.15,.59,v+.16*u);
      paint*=mix(vec3(.76,.67,.9),vec3(1.03,1.,1.),litFold);
      #ifndef LOW
        // Veins diverge towards the rim. Damp contrast at grazing angles.
        float detail=1.-smoothstep(.025,.15,fwidth(u));
        vec3 area=cross(dFdx(vWorld),dFdy(vWorld));
        float facet=abs(dot(area,sunVec))*inversesqrt(max(1.e-22,dot(area,area)));
        float fold=smoothstep(.28,.72,facet+.21*u);
        paint*=.88+.17*fold+detail*(.027*ridges-.046*cos(13.*u+3.*v));
        crest=fold*smoothstep(.62,.93,v+.18*u);
        paint=mix(paint,vec3(1.,.86,.58),crest*(vField.z>3.5?.27:.073));
      #endif
    } else if(vSurface.z>1.5 && vSurface.z<2.5) {
      paint*=mix(vec3(.62,.85,1.34),vec3(1.06,1.,.91),smoothstep(.24,.81,vSurface.y));
      crest=smoothstep(.68,.92,vSurface.y);
    }
  #endif
  float lit=1.;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0 && !defined(LEAN)
    DirectionalLightShadow sunShadow=directionalLightShadows[0];
    lit=getShadow(directionalShadowMap[0],sunShadow.shadowMapSize,sunShadow.shadowIntensity,
       sunShadow.shadowBias,sunShadow.shadowRadius,vDirectionalShadowCoord[0]);
  #endif
  // Light is grouped in broad swathes. Distant flowers merge into their
  // own pigments instead of disappearing into desaturated green flecks.
  float sunlit=smoothstep(.20,.86,lit+.11*vField.w);
  vec3 open=mix(vec3(.25,.40,.63),mix(vec3(1.14,1.07,.91),sunInk,.46),sunlit);
  vec3 moon=mix(vec3(.052,.126,.237),vec3(.22,.31,.48),silk);
  vec3 sky=mix(moon,open,day);
  float ground=mix(.66,1.,smoothstep(.03,.64,lift));
  vec3 col=paint*sky*vField.y*ground;
  col+=day*sunlit*crest*paint*vec3(.19,.115,.035);
  col+=vec3(.004,.014,.022)*(1.-sunlit*day)*(1.-silk)*ground;
  float vista=smoothstep(13.,57.,length(cameraPosition-vWorld));
  col=mix(col,vec3(.118,.253,.069)*sky*vField.y,mix(.14,.025,silk)*vista);
  #ifndef PATCH
    // Warm pinpricks only along the gold rows. Preserve a cool blue mass
    // beneath the pearl-white cups and the sky's reflected violet on irises.
    float inside=1.-smoothstep(.19,.65,vSurface.y);
    float seed=step(2.5,vSurface.z);
    float gold=step(.5,vField.z)*(1.-step(1.5,vField.z));
    col+=lunar*(silk*vec3(.011,.024,.047)+vec3(.69,.252,.038)*
      ((.21+.48*gold)*seed+(.067+.19*gold)*inside*silk));
  #endif
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`

// The brush follows contours along the valley rather than painting a
// uniform distribution of dots. Short grass at the path, oxeye daisies in
// dappled shade, iris-blue periwinkles at the banks and broad drifts inland.
function plant(env) {
  const {mobile,land,trail,edge,canopy,obstacles}=env
  const r=random(721064), range=(a,b)=>mix(a,b,r())
  const tufts=[], stems=[[],[],[],[]]
  const shade=(x,z)=>canopy?.(x,z)||0
  // Stone hearth and its last short spur, from the trail to the eaves.
  function pavilion(x,z) {
    if(x>-16.8||z>-40)return false
    const u=x+21,v=z+44,f=clamp((3*u+2*v)/13)
    return u*u+v*v<2.57**2 || (u-3*f)**2+(v-2*f)**2<.92**2
  }
  function occupied(x,z,pad=.1){
    if(Math.abs(x+9)<2.12+pad&&Math.abs(z)<10+pad)return true
    for(const q of obstacles){
      if((q.x-x)**2+(q.z-z)**2<(q.r+pad)**2)return true
    }
    return false
  }
  function patch(x,z,tile,w,h,lum=1,a=range(-1.55,1.55)){
    const dx=Math.cos(a)*w*(r()<.5?-1:1), dz=Math.sin(a)*w
    if(pavilion(x,z)||manorSpur(x,z)<.85)return
    const dy=land(x+.5*dx,z+.5*dz)-land(x-.5*dx,z-.5*dz)
    const y=land(x,z)-h*.089-.025
    tufts.push(x,y,z,h,dx,dy,dz,tile+clamp(lum/1.36,.24,.99))
    // Stamp a low contact wash under the leaf fans, into the sloping
    // ground itself. No transparent planes cutting through the hillside.
    if(tile>=4&&h>.37&&Math.abs(x)<23&&Math.abs(z)<47)
      env.shade(x,z,.28+.27*w,tile<8?.28:.17)
  }
  function flower(x,z,h,hue,lum,direction=range(0,TAU)){
    const young=r()<.29
    if(pavilion(x,z)||manorSpur(x,z)<.85)return
    const groom=Math.hypot(x+1.9,z-19)
    const frame=hill(x,z,-1.89,35.55,.6,.56)+hill(x,z,1.79,35.71,.64,.64)
    const meadow=smooth(.33,.7,drift(x,z))
    const gate=hill(x,z,0,34.5,5,4.9)
    const overlook=hill(x,z,-1.8,29,3.35,4.1)
    h*=mix(.65,.98,smooth(1.5,3.12,groom))*(.85+.173*meadow)*(.97-.24*gate-.26*overlook+.40*frame)
    lum*=.73+.23*meadow+.07*frame
    stems[(hue>1?2:0)+(young?1:0)].push(x,land(x,z),z,h*(hue>1?.91:1),Math.cos(direction),Math.sin(direction),hue,lum)
  }
  // Rain channels emerge from beneath the entry tree, braid, and are
  // interrupted by a mown patch around the gardener.
  function drift(x,z){
    const contour=z+Math.sin(x*.24)*2.25+1.82*Math.sin(.15*x+.32*z)
    const streak=noise((x+.36*z)*.134+99,contour*.34+17)
    return .52*streak+.33*noise(x*.16,z*.091-36)+.15*noise(x*.7,z*.62)
  }
  function tint(x,z,bank){
    if(bank<2.6)return noise(x*.28,z*.19-2)<.32?0:3
    // Colors grow in connected sweeps rather than unrelated sparkle noise.
    const curve=z+Math.sin(x*.29)*2.2+.35*x
    const k=.65*noise(.106*x+7,.255*curve+20)+.35*noise(x*.172-8,z*.142+5)
    if(k<.45)return k<.39?3:2
    if(k>.69)return 1
    return 0
  }
  // Meadow surface and the taller, more widely spaced seed heads.
  const plots=mobile?22500:36500
  for(let i=0;i<plots;i++){
    const close=i<plots*.32
    const x=close?range(-22,19):range(-48,48),z=close?range(8,43):range(-58,51)
    if((x/49)**2+((z+4)/59)**2>1)continue
    const bank=edge(x,z)
    if(bank<-.05)continue
    const lane=trail(x,z), margin=lane-.99, groom=Math.hypot(x+1.9,z-19)
    if(margin<-.13||occupied(x,z,-.09))continue
    const light=shade(x,z),growth=drift(x,z)
    const width=range(.57,1.32)*(close?.859:.977)
    const verge=smooth(-.18,1.18,margin)*smooth(.27,2.08,groom)
    const wet=1-smooth(.1,2.15,bank)
    const glow=range(.87,1.11)*(1-light*.36)*(.72+.24*noise(.61*x,.54*z)+.151*smooth(.34,.76,growth))
    const h=range(.24,.65)*(.44+.61*verge)*(.55+.85*growth)
    const t=r()
    if(bank<.33&&t<.62)continue
    if(wet>.52&&t<.7){
      patch(x,z,t<.23?15:4,width*.79,range(.46,1.25),glow)
    }else if(t<.12&&verge>.59&&light>.29){
      patch(x,z,r()<.56?7:6,width*.79,range(.38,.85),glow)
    }else if(t<.102&&verge>.28){
      patch(x,z,light>.4?6:5,width*.64,h*1.26,glow)
    }else if(t<.14&&verge>.54&&growth>.52){
      patch(x,z,r()<.66?12:13,width*.66,h*1.5,glow)
    }else{
      const k=light>.35||wet>.2?1:growth>.63&&r()<.59?3:r()<.54?0:2
      patch(x,z,k,width,h,glow)
    }
    if(growth>.44&&verge>.29&&r()<smooth(.4,.7,growth)*.83){
      const hue=tint(x,z,bank)
      patch(x,z,8+hue,width*.77,range(.36,.772)*(.68+.37*verge),glow*.96)
    }
    if(growth>.57&&r()<.32&&verge>.58){
      patch(x,z,14,width*.61,range(.53,.99),glow)
    }
  }
  // Contour lines receive their own near-ground skirt so a moving camera
  // can see out across the flowers, not between disconnected clumps.
  for(let i=0;i<(mobile?1100:2200);i++){
    const p=env.at(r()*env.length),side=r()>.5?1:-1,d=range(1.01,1.96)*side
    const x=p.x-p.dz*d,z=p.z+p.dx*d
    if(edge(x,z)<.12||occupied(x,z)||trail(x,z)<.91)continue
    const k=r(),v=smooth(1.,1.89,Math.abs(d)), h=range(.17,.42)*(.72+.64*v)
    const glow=range(.91,1.19)*(1-shade(x,z)*.28)
    patch(x,z,k<.09&&v>.53?5:k<.31?1:2,range(.42,.93),h,glow,Math.atan2(p.dz,p.dx)+range(-.79,.79))
    if(k>.91&&v>.4)patch(x,z,8+tint(x,z,edge(x,z)),.56,h*1.28,glow)
  }
  // Irregular family groups. The species has both open and partially
  // cupped flowers; individual roots are indexed stably across both LODs.
  const families=mobile?1450:2250
  for(let i=0;i<families;i++){
    const close=i<families*.42
    const cx=close?range(-21,18):range(-39,39),cz=close?range(9,42):range(-53,46)
    if((cx/41)**2+((cz+4)/53)**2>1)continue
    const wet=edge(cx,cz),g=drift(cx,cz)
    if(wet<-.1||r()>smooth(.28,.66,g)*.94+.06)continue
    // Apricot poppies grow on warm dry folds, never in the iris marsh.
    const orchard=wet>3 && noise(.23*cx-6,.21*cz-1)>.686
    const hue=orchard?4:tint(cx,cz,wet),base=range(.59,.94),count=3+Math.floor(r()*6)
    const d=range(-1.1,1.1)
    for(let j=0;j<count;j++){
      const a=j*2.4, f=Math.sqrt(j)*range(.28,.58)
      const x=cx+f*Math.cos(a),z=cz+f*Math.sin(a)*.69+(x-cx)*d*.65
      if(edge(x,z)<.48||trail(x,z)<1.31||Math.hypot(x+1.9,z-19)<1.57||occupied(x,z))continue
      const lum=range(.91,1.11)*(1-.22*shade(x,z))
      flower(x,z,base*range(.68,1.19),r()<.048?0:hue,lum)
    }
  }
  const banks=[
    [-2.18,35.48,1.09,.98,3,34],[1.97,35.56,1.18,.88,0,25],
    [-3.25,31.64,1.11,.82,0,20],[1.06,32.22,1.51,.86,3,37],
    [-5.27,29.22,1.53,.73,0,21],[-1.46,26.52,1.51,.83,3,32],
    [-3.17,20.85,1.03,.67,0,15],[-.18,18.6,.86,.83,2,32],
    [-11.82,10.4,1.42,.84,3,25],[-5.9,9.4,1.11,.86,3,41],[-3.98,8.98,.94,.74,3,26],[-1.73,10.49,.82,.66,0,21],
    [-6.59,-10.6,1.68,.93,0,22],[-9.1,-14.2,1.82,.84,1,20],
    [5.1,-16.51,2,.79,2,39],[11.5,-23,2.67,.92,0,36],
    [-4,-46.1,1.85,.77,2,24],[-16,-40,2,.9,0,26],
    // Larger sweeps on the path bends frame a walk rather than tessellate it.
    [-2.79,34.81,.91,.93,4,19],[2.44,34.36,.95,.87,4,23],[-.16,29.74,1.06,.74,1,21],
    [-8.71,23.01,1.74,.81,4,34],[-3.25,22.34,1.84,.81,4,31],
    [-7.36,15.29,1.28,.82,4,25],[-1.74,15.81,1.19,.84,1,25],[-11.35,-13.83,1.55,.85,4,23],
    [7.46,-21.95,2.35,.78,4,32],[14.49,-27.8,2.56,.83,4,45],[-11,-46.44,1.8,.73,4,28],
    [-13.13,-12.49,1.12,.96,4,28],[-14.08,-12.63,.84,.86,0,19],[-13.62,-13.91,1.03,.97,2,23],
    [-15.92,-13.96,.80,.78,4,21],[-15.28,-9.37,.86,.71,1,21],[-17.02,-10.04,.89,.77,0,17],[-16.06,-13.41,.69,.68,1,19],
    [-16.47,-14.36,.82,.78,2,18],[-16.27,-15.61,1.16,.71,0,32],[-17.04,-16.13,.91,.76,4,20],
    [-16.48,-17.17,1.36,.71,1,22],[-18.09,-16.95,.91,.69,2,23],[-17.29,-18.27,.91,.68,0,21]
  ]
  for(const [cx,cz,radius,h,hue,count] of banks){
    env.shade(cx,cz,radius*1.14,.18)
    for(let i=0;i<count;i++){
      const a=(i+r()*.38)*2.4, d=radius*Math.sqrt(i/count)
      const x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d*.78
      if(edge(x,z)<.46||trail(x,z)<1.25||Math.hypot(x+1.9,z-19)<1.45||occupied(x,z,.04))continue
      const lum=range(.91,1.14)*(1-.2*shade(x,z))
      if(i%3===0)patch(x,z,i%2?5:0,.84,h*range(.48,.86),lum)
      if(i%5===0)patch(x,z,i%2?6:5,.53,h*range(.48,.79),lum)
      flower(x,z,h*range(.61,1.23),r()<.93?hue:hue===0?3:0,lum,range(-1.61,1.62))
    }
  }
  return {tufts,stems}
}

export function init(env) {
  const {T,scene,light,mobile,camera}=env
  const trim=parterre(env)
  const {tufts,stems}=plant(env)
  const shared={
    plate:{value:herbarium(T)},clock:{value:0},wind:{value:0},
    sunVec:{value:light.dir},sunInk:{value:light.color},
    day:{value:light.sun},lunar:{value:light.night}
  }
  function material(defines) {
    if(mobile)defines.LEAN=1
    const uniforms=T.UniformsUtils.merge([T.UniformsLib.lights,T.UniformsLib.fog])
    return new T.ShaderMaterial({
      defines,uniforms:Object.assign(uniforms,shared),vertexShader,fragmentShader,
      lights:true,side:T.DoubleSide,fog:true
    })
  }
  function batch(name,geom,values,mat,dynamic=false) {
    const buffer=new T.InstancedInterleavedBuffer(values,8)
    if(dynamic)buffer.setUsage(T.DynamicDrawUsage)
    geom.setAttribute('root',new T.InterleavedBufferAttribute(buffer,4,0))
    geom.setAttribute('aux',new T.InterleavedBufferAttribute(buffer,4,4))
    geom.instanceCount=values.length/8
    const mesh=new T.Mesh(geom,mat)
    mesh.name=name;mesh.frustumCulled=false;mesh.renderOrder=3
    mesh.receiveShadow=true;scene.add(mesh)
    return {buffer,geom,values}
  }
  const tuft=new T.InstancedBufferGeometry()
  tuft.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,-.5,1,0,.5,1,0],3))
  tuft.setIndex([0,1,2,2,1,3])
  const grassData=new Float32Array(tufts)
  const grass=batch('山风 · 草甸与花穗',tuft,new Float32Array(tufts.length),material({PATCH:1}),true)
  const detail=material({}),flat=material({LOW:1})
  const maxFans=mobile?514:1344
  const fans=batch('草径 · 近景草尖',sweetgrass(T),new Float32Array(maxFans*8),detail,true)
  const groups=stems.map((items,k)=>{
    const cap=Math.min((mobile?[89,44,74,32]:[188,89,172,77])[k],items.length/8)
    return {
      data:new Float32Array(items),cap,hist:new Uint16Array(48),ring:new Uint8Array(items.length/8),
      near:batch('滨菊与长春花 · 花冠与花蕊',windflower(T,k%2,true,k>1),new Float32Array(cap*8),detail,true),
      far:batch('滨菊与长春花 · 远景',windflower(T,k%2,false,k>1),new Float32Array(items.length),flat,true)
    }
  })
  // Moving LOD budget shared by all walks. No uploads when standing still;
  // no CPU animation for the tens of thousands of stems.
  const direction=new T.Vector3(), lastLook=new T.Vector3()
  let ax=Infinity,ay=Infinity,az=Infinity,aspect=0
  function upload(target,n){
    const {buffer,geom}=target
    geom.instanceCount=n
    if(!n)return
    buffer.clearUpdateRanges()
    buffer.addUpdateRange(0,n*8)
    buffer.needsUpdate=true
  }
  function select() {
    const {x,y,z}=camera.position
    camera.getWorldDirection(direction)
    if((ax-x)**2+(ay-y)**2+(az-z)**2<.72&&lastLook.dot(direction)>.996&&
      Math.abs(aspect-camera.aspect)<.03)return
    ax=x;ay=y;az=z;aspect=camera.aspect;lastLook.copy(direction)
    // A padded horizontal frustum contains both direct and reflected views.
    // At steep angles the footprint can extend behind the camera, so keep all.
    const beta=camera.fov*Math.PI/360, tan=Math.tan(beta)
    const tilt=Math.asin(Math.min(1,Math.abs(direction.y)))+.094
    const yaw=Math.atan2(direction.x,direction.z), fx=Math.sin(yaw), fz=Math.cos(yaw)
    const limit=Math.atan2(aspect*tan,Math.cos(tilt)-Math.sin(tilt)*tan)+.15
    const broad=limit>=Math.PI*.5||tilt+beta>=Math.PI*.5
    const sn=Math.sin(limit),cs=Math.cos(limit)
    function outside(dx,dz){
      return !broad&&Math.abs(dx*fz-dz*fx)*cs-(dx*fx+dz*fz)*sn>3.12
    }
    let active=0,fanCount=0
    const radiusSq=mobile?35:67
    for(let i=0;i<grassData.length;i+=8){
      if(outside(grassData[i]-x,grassData[i+2]-z))continue
      const o=active++*8
      for(let j=0;j<8;j++)grass.values[o+j]=grassData[i+j]
      if(fanCount>=maxFans||grassData[i+1]<.13)continue
      const gx=grassData[i], gz=grassData[i+2]
      const ds=((gx-x)**2+(gz-z)**2+(grassData[i+1]-y)**2)/radiusSq
      if(ds>=1)continue
      const h=grassData[i+3], dx=grassData[i+4], dz=grassData[i+6]
      const seed=grassData[i+7], ls=seed-Math.floor(seed)
      const w=Math.sqrt(dx*dx+dz*dz), a=dx/w,b=dz/w, data=fans.values
      const scale=clamp(.29+h*1.59,.48,1.19)*(1-smooth(.51,1,ds))
      for(let j=0;j<(w>1.06?2:1)&&fanCount<maxFans;j++){
        const off=w>1.06?(j?-.226:.25):.163*Math.sin(gx*41.4+gz*7.1)
        const p=fanCount++*8
        data[p]=gx+dx*off
        data[p+1]=grassData[i+1]+h*.089+.025+off*grassData[i+5]
        data[p+2]=gz+dz*off
        data[p+3]=scale
        data[p+4]=j?b:a
        data[p+5]=j?-a:b
        data[p+6]=0
        data[p+7]=ls*1.36
      }
    }
    upload(grass,active);upload(fans,fanCount)
    for(const {data,cap,hist,ring,near,far} of groups){
      hist.fill(0)
      for(let i=0,o=0;i<ring.length;i++,o+=8){
        const ds=(data[o]-x)**2+(data[o+1]-y)**2+(data[o+2]-z)**2
        const k=Math.min(hist.length,Math.floor(ds*(mobile?.55:.31)))
        ring[i]=k
        if(k<hist.length)hist[k]++
      }
      let end=0,n=0
      while(end<hist.length&&n+hist[end]<=cap)n+=hist[end++]
      let hi=0,lo=0
      for(let i=0,o=0;i<ring.length;i++,o+=8){
        if(outside(data[o]-x,data[o+2]-z))continue
        const high=ring[i]<end, out=high?near.values:far.values
        const p=(high?hi++:lo++)*8
        for(let j=0;j<8;j++)out[p+j]=data[o+j]
      }
      upload(near,hi);upload(far,lo)
    }
  }
  select()
  return ({t})=>{
    trim(env)
    shared.clock.value=env.reduced?0:t
    shared.wind.value=env.reduced?0:light.wind
    shared.day.value=light.sun
    shared.lunar.value=light.night
    select()
  }
}

