import {clamp,smooth,random,manorSpur} from './layout.js'
import {air,outColor} from './common.js'

// Seamless material tile, not a screen-space overlay: each stone contributes
// height, mineral tone and footprint. Repeated in world metres and mipmapped.
function gravelTile(T){
 const n=256,size=n*n,h=new Float32Array(size),tone=new Float32Array(size),edge=new Float32Array(size)
 const rand=random(301779)
 for(let k=0;k<990;k++){
  const ox=rand()*n,oy=rand()*n,rad=(.64+Math.pow(rand(),1.78)*3.82),a=rand()*6.283,cs=Math.cos(a),sn=Math.sin(a)
  const ry=rad*(.52+.47*rand()),w=rand(),height=.12+.71*rand(),jag=.07+.09*rand()
  for(let y=Math.floor(oy-rad-1);y<=oy+rad+1;y++)for(let x=Math.floor(ox-rad-1);x<=ox+rad+1;x++){
   const u=(x-ox)*cs+(y-oy)*sn,v=(y-oy)*cs-(x-ox)*sn
   const r=Math.hypot(u/rad,v/ry)+jag*Math.sin(Math.atan2(v,u)*3+a)
   if(r>1.2)continue
   const i=(x+n)%n+((y+n)%n)*n
   edge[i]=Math.max(edge[i],.76*(1-smooth(1,1.22,r)))
   const f=height*(1-smooth(.23,1.01,r))
   if(f>h[i]){h[i]=f;tone[i]=w}
  }
 }
 const packed=new Uint8Array(size*4)
 for(let i=0;i<size;i++){packed[i*4]=255*h[i];packed[i*4+1]=255*tone[i];packed[i*4+2]=255*edge[i];packed[i*4+3]=255}
 const tex=new T.DataTexture(packed,n,n,T.RGBAFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}

// Bake contact from the actual uneven toes of all the flags instead of a
// blurry dot under each centre. The compact 45 × 90 m atlas covers only
// the routes (4.4 cm/texel), independently of the soft shadows of trees.
// Max blend keeps a tight corner between three stones from turning black.
function pavingContact({T,mobile,pathImprints=[]}){
 const w=mobile?640:1024,h=2*w,s=w/45,bytes=new Uint8Array(w*h)
 for(const loop of pathImprints)for(let i=0;i<loop.length;i++){
  const a=loop[i],b=loop[(i+1)%loop.length]
  const x0=a[0],z0=a[2],dx=b[0]-x0,dz=b[2]-z0,inv=1/(dx*dx+dz*dz+1e-9)
  const x1=Math.max(0,Math.floor((Math.min(x0,b[0])+26-.155)*s))
  const x2=Math.min(w-1,Math.ceil((Math.max(x0,b[0])+26+.155)*s))
  const z1=Math.max(0,Math.floor((Math.min(z0,b[2])+50-.155)*s))
  const z2=Math.min(h-1,Math.ceil((Math.max(z0,b[2])+50+.155)*s))
  for(let z=z1;z<=z2;z++)for(let x=x1;x<=x2;x++){
   const u=(x+.5)/s-26-x0,v=(z+.5)/s-50-z0,t=clamp((u*dx+v*dz)*inv)
   const d2=(u-dx*t)**2+(v-dz*t)**2
   if(d2>.024)continue
   const weight=188*Math.exp(-d2*980)+63*Math.exp(-d2*252)
   const j=x+z*w
   bytes[j]=Math.max(bytes[j],weight)
  }
 }
 const tex=new T.DataTexture(bytes,w,h,T.RedFormat)
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}

// The meadow and the plants now share the first edition's paper shadow.
// It is rasterised only once, after the parterre, trees and stepping stones
// have registered their footprints. Unlike the old 64-m image the new map
// covers the whole walk, including the far conservatory and both banks.
export function paperShadow(env){
 if(env.paperShadow)return env.paperShadow
 const {T,shades,mobile}=env,n=mobile?768:1280,s=n/128
 const pixels=new Uint8Array(n*n).fill(255)
 for(const q of shades){
  if(!(q.r>0&&q.s>0))continue
  const cx=(q.x+64)*s-.5,cz=(q.z+64)*s-.5,r=Math.max(.64,q.r*s)
  const x0=Math.max(0,Math.ceil(cx-r)),x1=Math.min(n-1,Math.floor(cx+r))
  const z0=Math.max(0,Math.ceil(cz-r)),z1=Math.min(n-1,Math.floor(cz+r))
  for(let j=z0;j<=z1;j++){
   const dz=(j-cz)/r
   for(let i=x0;i<=x1;i++){
    const dx=(i-cx)/r,d=dx*dx+dz*dz
    if(d>=1)continue
    const k=j*n+i
    pixels[k]=Math.round(pixels[k]*(1-clamp(q.s)*(1-d)**2))
   }
  }
 }
 const texture=new T.DataTexture(pixels,n,n,T.RedFormat)
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=true;texture.needsUpdate=true
 env.paperShadow=texture
 return texture
}

// garden.js @ bd64b3a, shade(), garden() and the value-noise basis.
// Pigment is still authored in the first meadow's display space. Convert
// exactly once to linear light for the valley's mirror and five times of day.
export const gardenPaint=air+`
uniform sampler2D shadowPaper;
float meadowHash(vec2 p){
 vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float meadowNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(meadowHash(i),meadowHash(i+vec2(1,0)),f.x),
            mix(meadowHash(i+vec2(0,1)),meadowHash(i+1.),f.x),f.y);
}
float sunOcclusion(){
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  DirectionalLightShadow l=directionalLightShadows[0];
  return getShadow(directionalShadowMap[0],l.shadowMapSize,l.shadowIntensity,
        l.shadowBias,l.shadowRadius,vDirectionalShadowCoord[0]);
 #else
  return 1.;
 #endif
}
float shade(vec2 p){
 float oc=texture2D(shadowPaper,p/128.+.5).r;
 return clamp(oc+.24*(meadowNoise(p*2.)-.5)+.15*(meadowNoise(5.*p)-.5),.04,1.);
}
vec3 garden(vec3 c,vec3 p,float oc){
 c*=mix(vec3(.28,.45,.69),vec3(1.06,1.02,1.),oc);
 vec3 noon=mix(vec3(1.),sunColor,.61);
 vec3 ink=pow(max(vec3(0.),c),vec3(2.12));
 ink*=mix(vec3(.134,.227,.42),noon,sunFlux);
 ink+=vec3(.004,.013,.023)*(1.-oc*.94)*(.83+.32*moonFlux);
 return horizon(ink,p);
}
`
const gridCount=mobile=>Math.ceil(51/(mobile?.475:.34))
// The analytic hill and its drawn triangles can differ by several cm on
// a convex bank. Sample exactly the same diagonal as the foreground mesh.
// Heights are cached only while the path is being built.
export function pavingFloor({land,mobile}){
 const step=51/gridCount(mobile),heights=new Map()
 function corner(i,j){
  const id=i+j*1024
  if(!heights.has(id))heights.set(id,land(i*step,j*step)-.005)
  return heights.get(id)
 }
 return (x,z)=>{
  const a=x/step,b=z/step,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j
  const A=corner(i+1,j),B=corner(i,j+1)
  return u+v<=1?(1-u-v)*corner(i,j)+u*A+v*B:
   (u+v-1)*corner(i+1,j+1)+(1-v)*A+(1-u)*B
 }
}
export function init(env) {
 const {T,scene,land,edge,trail,frame,mobile}=env
 const step=mobile?.475:.34,n=gridCount(mobile)
 const half=Array.from({length:n+1},(_,i)=>i*51/n)
 // Uniform near the visitor and progressively coarser outside the walking area.
 for(let x=51,dx=step;x<145;){dx=Math.min(dx*1.062,4.6);x+=dx;half.push(x)}
 const coords=half.slice(1).reverse().map(x=>-x).concat(half),w=coords.length
 const pos=new Float32Array(w*w*3),attr=new Float32Array(w*w*3)
 const idx=new Uint32Array((w-1)*(w-1)*6)
 let g=0
 for(let j=0;j<w;j++)for(let i=0;i<w;i++){
  const x=coords[i],z=coords[j],id=i+j*w, k=3*id
  const d=edge(x,z),height=land(x,z)
  pos[k]=x;pos[k+1]=height-.005;pos[k+2]=z
  const within=Math.abs(x)<24&&z>-58&&z<49
  attr[k]=within?Math.min(6,trail(x,z),1.315*manorSpur(x,z)):6
  attr[k+1]=clamp(d,-4,8)
  const valley=(land(x-.97,z)+land(x+.97,z)+land(x,z+.97)+land(x,z-.97))*.25-height
  const under=Math.exp(-((x+9)*(x+9))*.22)*smooth(10,7,Math.abs(z))
  attr[k+2]=(1-.54*under)*clamp(1-.46*Math.max(0,valley),.72,1)
  if(i+1<w&&j+1<w){
   idx[g++]=id;idx[g++]=id+w;idx[g++]=id+1
   idx[g++]=id+w;idx[g++]=id+w+1;idx[g++]=id+1
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(pos,3))
 geo.setAttribute('weave',new T.BufferAttribute(attr,3))
 geo.setIndex(new T.BufferAttribute(idx,1));geo.computeVertexNormals()
 const mat=new T.ShaderMaterial({
  lights:true,fog:true,uniforms:{
   ...T.UniformsUtils.merge([T.UniformsLib.lights,T.UniformsLib.fog]),...frame,
   pathGravel:{value:gravelTile(T)},pavingPrint:{value:pavingContact(env)},shadowPaper:{value:paperShadow(env)}
  },
  vertexShader:`
   #include <common>
   #include <shadowmap_pars_vertex>
   #include <fog_pars_vertex>
   attribute vec3 weave;
   varying vec3 W,bed;
   varying float L,up;
   void main(){
    W=position;bed=weave;
    L=.86+.42*normal.x+.14*normal.y;up=normal.y;
    vec3 transformedNormal=mat3(viewMatrix)*normal;
    vec4 worldPosition=vec4(W,1.);
    vec4 mvPosition=viewMatrix*worldPosition;
    gl_Position=projectionMatrix*mvPosition;
    #include <shadowmap_vertex>
    #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <common>
   #include <packing>
   #include <shadowmap_pars_fragment>
   #include <fog_pars_fragment>
   ${gardenPaint}
   varying vec3 W,bed;
   varying float L,up;
   uniform sampler2D pathGravel,pavingPrint;
   void main(){
    vec2 p=W.xz;
    // The actual three frequencies, side light, dry brush and soft path
    // threshold from meadow(). Only the wider valley trail is rescaled.
    float n=meadowNoise(p*.46)*.6+meadowNoise(p*1.6)*.26+meadowNoise(p*6.)*.14;
    vec3 grass=mix(vec3(.08,.39,.22),vec3(.76,.92,.28),smoothstep(.13,.88,n));
    vec3 dirt=mix(vec3(.60,.39,.23),vec3(1.,.83,.56),n);
    float d=bed.x*.754;
    float distanceToEye=length(W-cameraPosition);
    float footprint=length(fwidth(p));
    float focus=(1.-smoothstep(8.,26.,distanceToEye))*(1.-smoothstep(.021,.104,footprint));
    float fineFocus=focus*(1.-smoothstep(.006,.033,footprint));
    // A worn centre, a belt of loose sand and grass growing in at the sides.
    float wash=meadowNoise(twirl*p*1.94);
    float scuff=meadowNoise(p*8.3);
    float contact=texture2D(pavingPrint,(p+vec2(26.,50.))/vec2(45.,90.)).r;
    float rim=d+(n-.46)*.525+(wash-.5)*.217+focus*(scuff-.5)*.151;
    float margin=smoothstep(.505,1.093,rim);
    float sand=smoothstep(.16,.69,rim+.15*(scuff-.5))*(1.-margin);
    dirt=mix(dirt,vec3(.89,.73,.516),.28+.21*wash);
    dirt=mix(dirt,vec3(.845,.717,.453),.46*sand);
    dirt*=.914+.117*wash+.057*(scuff-.5)*focus;
    // Cool mint in gullies, celery in full light. Avoid acid-yellow peaks.
    float fold=rough(twirl*p*vec2(.096,.27));
    grass=mix(grass,vec3(.28,.641,.475),.213+.17*(1.-fold));
    grass*=mix(vec3(.83,.88,1.08),vec3(1.11,1.05,.97),smoothstep(.22,.76,fold));
    vec3 gravel=texture2D(pathGravel,twirl*p*.485).rgb;
    float pebble=smoothstep(.042,.28,gravel.r);
    float loose=focus*(.38+.62*smoothstep(.2,.81,scuff));
    dirt*=1.-.128*gravel.b*(1.-pebble)*loose;
    dirt=mix(dirt,mix(vec3(.49,.39,.29),vec3(.99,.876,.675),gravel.g),pebble*loose*.56);
    vec3 c=mix(dirt,grass,margin);
    // Mip-filtered grit disappears before the longer sand strokes. A cool
    // half tone runs immediately against the buried edges of each stone.
    float paper=.986+.108*(meadowNoise(p*24.)-.5)*focus+.081*(dn(p*76.).a-.5)*fineFocus;
    c*=mix(1.,L,.78)*paper;
    c*=mix(vec3(1.),vec3(.608,.632,.71),contact);
    float slick=1.-smoothstep(.08,.88,bed.y+.61*(n-.5));
    float rock=1.-smoothstep(.55,.805,up+.22*(n-.5));
    c=mix(c,mix(vec3(.235,.335,.32),vec3(.687,.604,.46),n),max(rock,.93*slick));
    c*=mix(vec3(.68,.92,1.03),vec3(1.),smoothstep(.09,1.28,bed.y));
    vec3 col=garden(c,W,shade(p)*bed.z*(.48+.52*sunOcclusion()));
    gl_FragColor=vec4(col,1.);
    ${outColor}
    #include <fog_fragment>
   }`
 })
 const obj=new T.Mesh(geo,mat)
 obj.name='晨野 · 首版草甸、碎砾与溪岸';obj.receiveShadow=true;obj.renderOrder=1;scene.add(obj)
 env.terrain=obj
}
