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
let time={value:0},night={value:0},dusk={value:0},dawn={value:0}
const shared={smap:{value:null},time,night,dusk,dawn,shadow:{value:shadow}}
const ambient={value:new T.Vector2(0,.023)};shared.ambient=ambient
shared.region={value:5};shared.page={value:0}
// Four swatches per location: noon, sunset, moonlight, sunrise. Each row holds
// zenith, sky band, horizon, reflected colour, lamp fraction, ground vapour.
// Values are painted in display space just like the pigments on the models.
// The sun moves in world space: instruments and water use the same vector.
const sunPlates=[
 [ // open court · cobalt, ivory, cinnabar
  [0x207de2,0x70cbf7,0xfff6cb,0xfffdf6,.00,.03],
  [0x155593,0xf69137,0xffdf8e,0xffcf9c,.73,.10],
  [0x061b48,0x11498c,0x4c88ab,0x537eb4,.98,.06],
  [0x247fb9,0x80d5d5,0xffeaa1,0xd4e9e9,.26,.28]],
 [ // vaulted hall · lazurite and amber
  [0x337fbe,0x5dd6ef,0xfff0c1,0xfff8e9,.03,.01],
  [0x245283,0xde8736,0xffd065,0xf9c88d,.75,.01],
  [0x0e1d52,0x314b7d,0x587e99,0x7584ad,1,.01],
  [0x2175a6,0x71cddd,0xffefab,0xbfdde8,.31,.01]],
 [ // stalls · persimmon, vermilion, turquoise shadows
  [0x1f8eda,0x67d4f4,0xe5f7e5,0xfffdf1,.01,.03],
  [0x144482,0xe87824,0xffcf6c,0xffbb83,.92,.12],
  [0x06234a,0x155281,0x3c889c,0x55869e,1,.04],
  [0x1e81b8,0x8bd8db,0xffeebe,0xd0e0e6,.36,.20]],
 [ // clouds above the alpine tree line
  [0x1359ca,0x70c5ff,0xe3fbff,0xf5fbff,0,.02],
  [0x113e83,0xc88649,0xffd573,0xfccdb8,.49,.08],
  [0x08245b,0x0b537e,0x639aac,0x6897c2,.98,.08],
  [0x216fb0,0x7bc4ed,0xffedb4,0xc3e4fa,.19,.25]],
 [ // light scattered through an evergreen canopy
  [0x147688,0x44b9ac,0xc6f0b9,0xd8fcda,.33,.12],
  [0x0b4e5a,0xc49a36,0xe0cf75,0xd3bf7d,.68,.23],
  [0x041e35,0x065063,0x228483,0x398490,1,.18],
  [0x116e80,0x65bdae,0xddebad,0x8fd4c6,.45,.46]],
 [ // morning dew over the river meadow
  [0x1779d1,0x6ccdee,0xf5fad3,0xfcfff1,0,.04],
  [0x26568b,0xf09c36,0xffe38c,0xffce90,.56,.13],
  [0x061d4d,0x154679,0x488a9c,0x5c8baf,.93,.12],
  [0x2489b7,0x7ad6cb,0xf9f5a9,0xbce5da,.12,.37]],
 [ // long sky and luminous water line
  [0x145ab8,0x58bdf1,0xd6f6f8,0xf6fcff,0,.05],
  [0x124880,0xd87b2d,0xffdf7a,0xffcc8d,.65,.16],
  [0x021738,0x073667,0x3d809d,0x4580b5,1,.08],
  [0x1764a2,0x5cc4d5,0xffeab0,0xa6d9ea,.25,.43]],
 [ // garrison and the edge of the wild
  [0x116cbd,0x6bc9dd,0xffefbd,0xf6fbed,.01,.06],
  [0x114657,0xd58529,0xffd064,0xeac37f,.81,.16],
  [0x061e36,0x0f4268,0x377889,0x467a97,1,.11],
  [0x16668c,0x78c6bc,0xe7efac,0xadd5cd,.40,.35]],
 [ // schoolyard · clear sun, the last lit classroom
  [0x147ade,0x5ec7f1,0xf6facd,0xfefff1,0,.03],
  [0x2c5496,0xe28d2d,0xffdf83,0xffce95,.61,.08],
  [0x081c4d,0x185795,0x558fa7,0x5685bd,.78,.07],
  [0x2778b8,0x7bd3dd,0xffefa9,0xcce7f0,.08,.26]]
].map(rows=>rows.map(([high,mid,haze,ink,lamp,mist])=>[...col(high),...col(mid),...col(haze),...col(ink),lamp,mist]))
// Shift the sky's main clearing around each skyline. The hall uses this
// bearing only for the oculus and the light it throws on the chequered floor.
const skyLanes=[
 [.49,.54,.65,.38,-.25,.54,-.39,.43],
 [.38,.62,.76,.29,-.63,.66,-.72,.24],
 [.30,.63,.25,.39,-.66,.62,-.59,.42],
 [.61,.59,.46,.29,-.445,.545,-.68,.37],
 [.23,.58,.32,.42,-.25,.47,-.28,.33],
 [.56,.51,.35,.41,-.32,.54,-.20,.34],
 [.47,.49,.42,.22,-.18,.37,-.16,.24],
 [.38,.63,.24,.47,-.24,.53,-.16,.43],
 [.55,.57,.39,.48,-.27,.53,-.39,.43]]
for(const key of ['sun','daylightKey','zenithInk','skyBand','horizonInk','reflectedInk'])shared[key]={value:v()}
shared.lampPhase={value:0};shared.valleyMist={value:0}
const plateMix=new Float32Array(14)
function sunDial(i){
 const a=dawn.value,b=dusk.value,c=night.value,d=max(0,1-a-b-c)
 const rows=sunPlates[i],s=skyLanes[i],p=plateMix
 for(let j=0;j<14;j++)p[j]=d*rows[0][j]+b*rows[1][j]+c*rows[2][j]+a*rows[3][j]
 shared.zenithInk.value.fromArray(p)
 shared.skyBand.value.fromArray(p,3)
 shared.horizonInk.value.fromArray(p,6)
 shared.reflectedInk.value.fromArray(p,9)
 shared.lampPhase.value=p[12];shared.valleyMist.value=p[13]
 const x=s[0]*d+s[2]*b+s[4]*c+s[6]*a,y=s[1]*d+s[3]*b+s[5]*c+s[7]*a
 shared.sun.value.set(x,y,-1).normalize()
 // A broad upward fill keeps the painted shopfronts readable, even when
 // the low grazing key is behind them. Never grade the canvas or the UI.
 shared.daylightKey.value.set(1.62*x,.26+1.26*y,.31-.69*(a+b)-.38*c).normalize()
}
sunDial(5)

// Local pools of light are projected onto nearby paving and low foliage. Bake
// a single camera-independent irradiance atlas on entry, not one draw per lamp.
const lamplight=tex(512,512,g=>g.scale(16,16))
lamplight.generateMipmaps=false;lamplight.minFilter=T.LinearFilter
shared.lamplight={value:lamplight}
function bakeLamplight(i){
 const g=lamplight.image.getContext('2d')
 g.globalCompositeOperation='copy';g.fillStyle='#000';g.fillRect(0,0,32,32)
 g.globalCompositeOperation='lighter'
 function wash(x,z,r,c,intensity){
  const point=g.createRadialGradient(16+x,16+z,0,16+x,16+z,r)
  for(const [p,t] of [[0,1],[.34,.68],[.72,.18],[1,0]])point.addColorStop(p,'rgba('+c+','+(intensity*t)+')')
  g.fillStyle=point;g.fillRect(x+16-r,z+16-r,2*r,2*r)
 }
 for(const [x,y,z,k] of lamps){
  const warm=i===4&&k<.5?'66,210,241':'255,153,68'
  wash(x,z,clamp(.91+y*.349+k*.486,1.32,3.85),warm,clamp(.26+k*.177,.27,.58))
 }
 const amber='255,164,71',blue='37,176,244',mint='59,242,179'
 const accents=[
  [[0,-3.8,4.4,blue,.75],[0,-11.2,3.4,amber,.74]],
  [[0,-7.49,4.63,amber,.66],[-4.4,-4.27,2.63,blue,.37]],
  [[0,-6.61,3.54,amber,.67],[6.38,-6.37,3.6,mint,.6],[-6.47,-6.89,3.09,'247,136,97',.75]],
  [[-2.56,-7.99,4.32,amber,.73],[3.02,-8.82,2.64,blue,.32]],
  [[-2.88,-2.3,3.24,blue,.88],[0,-8.18,3.51,mint,.73],[3.57,.42,2.54,mint,.55]],
  [[6.25,-7.81,4.37,amber,.55],[-5.58,-1.74,3.42,'243,126,88',.48]],
  [[-6.24,-4.33,3.84,amber,.74]],
  [[-4.03,-4.51,2.73,amber,.54],[7.86,-.86,3.1,amber,.85]],
  [[4.96,-2.68,3.8,amber,.77],[-3.74,-.39,3.47,blue,.75]]
 ]
 for(const light of accents[i])wash(...light)
 lamplight.needsUpdate=true
}
const gl=`
uniform vec2 ambient;uniform float region,page;
uniform float time,night,dusk,dawn;uniform sampler2D shadow,lamplight;
float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
uniform vec3 sun,daylightKey,horizonInk,skyBand,zenithInk,reflectedInk;
uniform float lampPhase,valleyMist;
vec3 haze(){return horizonInk;}
// The inking curve only acts on pigment. Lanterns, lettering, reflected
// sunlight and atmospheric scattering stay independent of it.
vec3 pastelInk(vec3 a){
 vec3 c=max(a,vec3(0.));
 float v=dot(c,vec3(.264,.646,.09));
 float chroma=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
 c=mix(c,vec3(v),.018+.044*smoothstep(.47,.89,chroma));
 vec3 shoulder=max(c-.865,vec3(0.));
 c=c-shoulder+shoulder/(1.+3.97*shoulder);
 return c+vec3(.011,.021,.027)*(1.-smoothstep(.11,.59,v));
}
vec3 light(vec3 c){
 vec3 base=pastelInk(c);
 float photo=dot(base,vec3(.245,.677,.078));
 vec3 bounce=vec3(.019,.046,.079)*night+vec3(.012,.035,.037)*dawn+vec3(.032,.018,.007)*dusk;
 return base*reflectedInk + bounce*(1.-photo*.69);
}
// Sunward plane and the cool side are separate pigments, not a multiply
// filter. Near the horizon the sun just catches lips of roofs and leaves.
vec3 porcelain(vec3 n,float direct,float occ){
 float sky=.5+.5*n.y;
 vec3 indirect=mix(vec3(.706,.665,.631),vec3(.781,.891,.986),sky);
 vec3 key=mix(vec3(.883,.948,1.038),vec3(1.157,1.141,1.098),direct);
 float grazing=dawn+dusk;
 vec3 uplight=mix(vec3(.508,.716,.924),vec3(.743,.783,.994),dusk);
 indirect=mix(indirect,uplight, .37*grazing);
 key+=vec3(.105,.065,-.045)*dusk*smoothstep(.46,.92,direct);
 key+=vec3(.184,.028,-.076)*dawn*smoothstep(.38,.92,direct);
 vec3 result=mix(indirect,key,.126+.874*occ);
 vec3 volume=result*(.812+.212*direct+.046*sky);
 // Separate two large shadow transfers from a little warm reflected light.
 // A drawn face stays the colour of the paint rather than a glossy white.
 float sunSpot=smoothstep(.441,.656,occ)*smoothstep(.267,.423,direct);
 vec3 cel=mix(vec3(.782,.824,.916),vec3(1.,1.,.997),sunSpot);
 cel+=vec3(.069,.064,.034)*smoothstep(.82,.925,direct)*sunSpot;
 return mix(volume,cel,.43+.35*page);
}
// A stripe of reflected sky remains on the upper lip of each pane. When
// a building lights up, amber grows from the lintel, then fills the room.
vec3 paneInk(vec3 base,vec3 w,float rim,float glint){
 float panel=.5+.5*cos(2.63*w.x+1.59*w.z);
 float local=clamp(1.29*lampPhase-.265*panel,0.,1.);
 float gold=clamp(.62+.25*sin(4.31*w.y+.68*w.z)+.16*panel,0.,1.);
 vec3 glass=mix(base,mix(skyBand,horizonInk,.26),min(.84,.29+.22*rim+.23*glint));
 vec3 inside=mix(vec3(1.,.565,.122),vec3(1.,.941,.566),gold);
 if(region==4.)inside=mix(vec3(.087,.668,.674),vec3(.735,1.,.494),gold);
 if(region==1.)inside=mix(inside,base,.59);
 vec3 warm=mix(light(glass),inside,local*(.917-.25*rim));
 return warm+vec3(.097,.104,.093)*glint*(.85-.54*local);
}
uniform highp sampler3D cavityVolume;
vec3 cavityShade(vec3 w,vec3 n){
 vec3 unit=vec3(1./34.,1./17.,1./34.);
 vec3 p=w*unit+vec3(.5,.125,.5);
 // Smooth mip footprints keep the effect continuous across bevels. A normal
 // offset prevents a large flat wall from occluding itself.
 float fade=1.-smoothstep(.462,.496,max(max(abs(p.x-.5),abs(p.z-.5)),abs(p.y-.5)));
 vec3 d=n*unit;
 float join=textureLod(cavityVolume,p+.224*d,0.).r;
 float broad=textureLod(cavityVolume,p+.392*d,1.).r;
 float above=textureLod(cavityVolume,p+.316*d+vec3(0.,.026,0.),1.).r;
 float cover=smoothstep(.056,.65,.514*join+.55*broad+.617*above);
 return mix(vec3(1.),vec3(.676,.709,.796),fade*cover);
}
vec3 matteDoll(vec3 c,vec3 n,vec3 pos,float occ){
 vec3 eye=normalize(cameraPosition-pos);
 float wrap=.44+.56*dot(n,normalize(daylightKey+vec3(.0,.14,.62)));
 float rim=pow(1.-clamp(abs(dot(n,eye)),0.,1.),2.4);
 vec3 porcelainLight=mix(vec3(.50,.568,.669),vec3(1.16,1.13,1.089),smoothstep(.0,1.,wrap));
 porcelainLight*=.84+.16*occ;
 return light(mix(c,c*porcelainLight,.30)+vec3(.051,.047,.044)*rim*(.55+.45*wrap));
}
vec3 atmosphere(vec3 c,vec3 pos){
 vec3 dir=pos-cameraPosition;
 float dist=mix(length(dir),length(pos-vec3(0.,1.,3.))*.72,page);
 float h=1.-exp(-pow(max(0.,dist-ambient.x)*ambient.y,2.));
 float sunlit=pow(max(0.,dot(normalize(dir),sun)),9.)*(1.-page);
 float glow=lampPhase*(1.-smoothstep(1.22,4.14,pos.y));
 if(glow>.005&&max(abs(pos.x),abs(pos.z))<15.95){
  vec3 pool=texture2D(lamplight,pos.xz*vec2(1.,-1.)/32.+.5).rgb;
  float diffusion=.966+.034*sin(time*1.83+.39*pos.x)*cos(time*.74-.53*pos.z);
  c+=pool*glow*diffusion*(.282+.31*c);
 }
 // Long views desaturate into the local sky band, not into pink. Vapour
 // gathers above the ground and the lake, never in front of near objects.
 float outdoor=region==1.?0.:1.;
 vec3 vapour=mix(skyBand,haze(),.26+.53*smoothstep(.09,.89,h));
 float aerial=outdoor*(.046*smoothstep(4.,23.,dist)+.71*h);
 if(region==1.)aerial=.017*smoothstep(5.,21.,dist);
 if(region==5.)aerial*=.83;
 if(region==4.)aerial*=.52;
 float ground=1.-smoothstep(-.75,region==6.?1.4:3.75,pos.y);
 float layer=(.36+.64*ground)*smoothstep(4.65,24.,dist);
 aerial*=1.-.73*page;
 float mist=layer*valleyMist*outdoor*(1.-.53*page);
 if(region==4.)vapour=mix(vapour,vec3(.139,.461,.445),.31);
 c=mix(c,vapour,min(.865,aerial+mist));
 vec3 warm=mix(vec3(1.,.857,.611),vec3(.78,.893,1.),night);
 c+=warm*sunlit*(.015+dusk*.147+dawn*.139+night*.016)*outdoor*smoothstep(1.,11.,dist);
 if(region==7.)c=mix(c,mix(vec3(.135,.384,.303),vec3(.069,.203,.241),night),smoothstep(8.,21.,-pos.z)*.444);
 if(region==4.){
  // The canopy breaks sunlight into pools on the bridge and the path.
  // Project onto the ray, not ground UV, so the same pool meets the rails.
  vec2 leafPos=pos.xz-pos.y*sun.xz;
  float leafLight=noise(leafPos*.98+vec2(.07,.043)*time);
  float leafPatch=smoothstep(.56,.831,leafLight);
  float beam=leafPatch*(1.-night)*smoothstep(2.,6.,dist)*(1.-smoothstep(6.5,17.,dist));
  c+=vec3(.088,.076,.019)*beam;
  c=mix(c,mix(vec3(.093,.388,.302),vec3(.039,.192,.249),night),smoothstep(5.,30.,dist)*.72);
 }
 return c;
}
uniform sampler2D smap;
uniform sampler2D grazingMap;
uniform vec2 noonCast,eastCast,westCast;
float sampleOcclusion(vec3 p,vec2 slope,int pass){
 vec2 uv=(p.xz+p.y*slope)/46.+.5;
 if(max(abs(uv.x-.5),abs(uv.y-.5))>.497)return 1.;
 // A small tent kernel, with its height test before the interpolation.
 float res=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec2 tap=vec2(float(i),float(j));
  float h;
  if(pass==0)h=texture2D(smap,uv+tap*.00089).r;
  else {
   vec2 a=uv+tap*.00142;
   a.x=.5*a.x+(pass==1?0.:.5);
   h=texture2D(grazingMap,a).r;
  }
  float delta=p.y-(h*17.-4.);
  res+=smoothstep(-.24,-.052,delta)*(2.-abs(tap.x))*(2.-abs(tap.y));
 }
 return res/16.;
}
float sunOcclusion(vec3 p){
 float e=dawn+night,w=dusk,q=max(0.,1.-e-w),o=0.;
 // Only the two neighbouring plates are required during a dissolve, and
 // only one plate once the sky has settled. Moon shadows are much softer.
 if(q>.0001)o+=sampleOcclusion(p,noonCast,0)*q;
 if(e>.0001)o+=sampleOcclusion(p,eastCast,1)*(dawn+.44*night)+.56*night;
 if(w>.0001)o+=sampleOcclusion(p,westCast,2)*w;
 return clamp(o,0.,1.);
}
float shade(vec2 p){
 float oc=texture2D(shadow,p*vec2(1.,-1.)/64.+.5).r;
 float textureGrain=.106*(noise(p*1.63)-.5)+.056*(noise(4.*p)-.5);
 return clamp(oc+textureGrain*min(1.,(1.-oc)*5.),.04,1.);
}
vec3 garden(vec3 c,vec3 p,float oc){
 vec3 penumbra=region==4.?vec3(.409,.616,.711):vec3(.486,.615,.743);
 penumbra=mix(penumbra,vec3(.442,.604,.796),.61*(dawn+dusk));
 c*=mix(penumbra,vec3(1.031,1.016,1.001),oc);
 return atmosphere(light(c),p);
}`
// A small R8 voxel field for the space BETWEEN pieces. Unlike a screen-space
// edge darkener this keeps the same shadows when standing under the eaves,
// in the reflection, or looking away from the thing that casts the shade.
const cavityTexture=new T.Data3DTexture(new Uint8Array(128*64*128),128,64,128)
cavityTexture.format=T.RedFormat
cavityTexture.generateMipmaps=true
cavityTexture.minFilter=T.LinearMipmapNearestFilter
cavityTexture.magFilter=T.LinearFilter
shared.cavityVolume={value:cavityTexture}
// Each byte records eight 13 cm subvoxels; collapse them into coverage
// values before upload. The scene reuses a single 1 MiB R8 texture.
const cavityCoverage=Uint8Array.from({length:256},(_,n)=>{
 let total=0
 for(;n;n>>=1)total+=n&1
 return Math.round(255*total/8)
})
function bakeCavities(){
 const data=cavityTexture.image.data
 data.fill(0)
 const pixels=256/34
 // Triangles are traversed along their shortest edge first. This matters
 // for thin handrails, otherwise one long side wastes a square of samples.
 const span=(a,b)=>max(abs(P[a]-P[b]),abs(P[a+1]-P[b+1]),abs(P[a+2]-P[b+2]))
 function seed(u,v,w){
  const x=floor(128+u*pixels),y=floor(16+v*pixels),z=floor(128+w*pixels)
  if(x>=0&&x<256&&z>=0&&z<256&&y>=0&&y<128){
   const bit=(x&1)|((y&1)<<1)|((z&1)<<2)
   data[(x>>1)+((y>>1)<<7)+((z>>1)<<13)]|=1<<bit
  }
 }
 for(let i=0;i<I.length;i+=3){
  let a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3
  if(min(P[a],P[b],P[c])>17||min(P[a+2],P[b+2],P[c+2])>17||
     max(P[a],P[b],P[c])< -17||max(P[a+2],P[b+2],P[c+2])< -17)continue
  const A=span(b,c),B=span(a,c),D=span(a,b)
  if(max(A,B,D)>22)continue
  if(B<=A&&B<=D){const t=a;a=b;b=t}
  else if(D<=A){const t=a;a=c;c=t}
  const rows=Math.ceil(max(A,B,D)*pixels*1.27),width=min(A,B,D)*pixels*1.33
  const x=P[a],y=P[a+1],z=P[a+2]
  seed(x,y,z)
  if(rows<=1){seed(P[b],P[b+1],P[b+2]);seed(P[c],P[c+1],P[c+2]);continue}
  const ux=(P[b]-x)/rows,uy=(P[b+1]-y)/rows,uz=(P[b+2]-z)/rows
  const vx=(P[c]-P[b])/rows,vy=(P[c+1]-P[b+1])/rows,vz=(P[c+2]-P[b+2])/rows
  for(let r=1;r<=rows;r++){
   const n=max(1,Math.ceil(r*width/rows)),step=r/n
   const X=x+r*ux,Y=y+r*uy,Z=z+r*uz
   for(let f=0;f<=n;f++)seed(X+f*step*vx,Y+f*step*vy,Z+f*step*vz)
  }
 }
 for(let i=0;i<data.length;i++)data[i]=cavityCoverage[data[i]]
 cavityTexture.needsUpdate=true
}
function draw(geo,vert,frag,uniforms={},params={}){
 let m=new T.Mesh(geo,new T.ShaderMaterial({vertexShader:gl+vert,fragmentShader:gl+frag,uniforms:{...shared,...uniforms},side:T.DoubleSide,...params}));scene.add(m);return m
}
let sky=draw(new T.SphereGeometry(175,48,24),`varying vec3 D;void main(){D=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,`
varying vec3 D;
float starField(vec2 uv,float ceiling,float size){
 vec2 id=floor(uv);
 float seed=hash(id);
 vec2 ctr=.26+.48*vec2(hash(id+.42),hash(id-4.7));
 vec2 p=(fract(uv)-ctr)/size;
 float pulse=.64+.36*sin(time*(1.13+seed)+seed*1253.);
 return step(ceiling,seed)*pulse*(exp(-dot(p,p)*2.61)+.17*exp(-(.46*abs(p.x)+7.94*abs(p.y))));
}
void main(){
 vec3 d=normalize(D);
 float y=max(d.y,0.),hill=smoothstep(0.,.44,y);
 float low=dawn+dusk;
 vec3 high=zenithInk;
 vec3 mid=mix(skyBand,zenithInk,.054+.13*low);
 vec3 c=mix(haze(),mid,smoothstep(-.045,.286-.044*low,y));
 c=mix(c,high,smoothstep(.108-.04*low,.68-.134*low,y));
 // Fine cirrus in separate brush directions. The cloudlets drift without
 // chopping up the lower silhouette of the solid painted banks.
 vec2 p=d.xz/(.245+abs(d.y));
 p=mat2(.95,-.31,.31,.95)*p;
 p+=.046*noise(p*4.+time*.002);
 float curl=noise(p*vec2(1.4,4.8)+time*.0027)*.53+noise(p*vec2(3.4,11.2))*.31+noise(p*vec2(9.,27.))*.16;
 float feather=smoothstep(.538,.834,curl)*(.108+.24*hill)*(1.-night*.77);
 vec3 silk=mix(vec3(.995,1.,.984),horizonInk,low*.86);
 c=mix(c,silk,feather*(1.-page));
 // Off-axis scattering and soft beams above the sunrise. Everything is
 // locked to a direction, including in the mirror, not to screen pixels.
 float s=distance(d,sun);
 vec3 amber=mix(mix(vec3(1.,.957,.663),vec3(1.,.778,.389),dusk),vec3(1.,.914,.605),dawn);
 float radius=.031+.019*low;
 float disc=(1.-smoothstep(radius-.002,radius+.002,s))*(1.-page);
 float aura=.173*exp(-s*5.3)+.46*exp(-s*19.1);
 if(low>.001){
  vec2 streak=d.xy-sun.xy;
  float arc=atan(streak.x+.0001,max(.01,streak.y));
  float beam=noise(vec2(arc*9.,region+time*.022));
  float cone=smoothstep(.04,.28,streak.y)*(1.-smoothstep(.35,.71,s));
  c+=cone*amber*(.057+.108*beam)*low;
  vec3 heated=mix(vec3(1.,.921,.476),vec3(1.,.611,.194),dusk);
  c=mix(c,heated,low*.52*exp(-s*2.67));
  aura+=low*(.261*exp(-s*2.47)+.26*exp(-s*12.));
 }
 c+=amber*aura*(1.-night)*(1.-page);
 c=mix(c,vec3(1.,1.,.932),disc*(1.-night));
 if(night>.002){
  vec2 starUV=d.xz/(1.02+y);
  float belt=dot(d,normalize(vec3(.91,-.37,-.02)));
  float cloud=noise(starUV*18.76+26.43)*.7+noise(starUV*44.2)*.3;
  float thread=exp(-27.*belt*belt)*smoothstep(.094,.59,y);
  vec3 river=mix(vec3(.053,.194,.316),vec3(.091,.412,.403),step(4.,region));
  c+=night*river*thread*(.062+.71*cloud*cloud);
  c+=night*smoothstep(.075,.36,y)*vec3(.857,.942,1.)*
    ((.73+.44*thread)*starField(starUV*64.,.914,.106)+(.43+.57*thread)*starField(starUV*142.,.944,.141));
  // A single shooting star is occasionally visible above open water and
  // fields. At night it crosses the zenith, not the buildings or the HUD.
  if(region==5.||region==6.||region==8.){
   float phase=mod(time+.71*region,29.);
   if(phase<1.45&&d.z<0.){
    vec2 tangent=normalize(vec2(-.92,-.38));
    vec2 q=d.xy-vec2(.67,.58)-tangent*phase*.68;
    float along=dot(q,tangent);
    float line=dot(q,vec2(-tangent.y,tangent.x));
    float wt=(1.-smoothstep(.0002,.0028,abs(line)))*smoothstep(-.17,0.,along)*step(along,0.);
    wt+=.92*exp(-length(q)*216.);
    c+=vec3(.7,.92,.98)*wt*night*smoothstep(.01,.21,phase)*(1.-smoothstep(1.,1.44,phase));
   }
  }
  float disk=1.-smoothstep(.042,.046,s);
  vec2 moonUV=d.xy-sun.xy;
  float fleck=noise(moonUV*49.+.7*region)*.57+noise(moonUV*173.)*.43;
  float edge=smoothstep(.014,.038,s);
  vec3 lunar=mix(vec3(.984,1.,.852),vec3(.592,.864,.979),.34*fleck+.35*edge);
  c+=vec3(.352,.731,1.)*(.209*exp(-s*7.)+.28*exp(-s*31.))*night;
  c=mix(c,lunar,night*disk);
 }
 gl_FragColor=vec4(c,1.);
}`,{},{depthWrite:false});sky.frustumCulled=false;sky.renderOrder=-9
// The billows are a height field of overlapping ellipsoids with one continuous
// normal field. It is painted just once; no network sky, cutout or particle fog.
function cloudTexture(index){
 const W=648,H=324
 let state=2463509+index*15113
 const random=(a=0,b=1)=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return a+(b-a)*state/4294967296}
 const relief=new Float32Array(W*H)
 function lobe(cx,cy,rx,ry,t){
  const x0=max(1,floor(cx-rx)),x1=min(W-2,Math.ceil(cx+rx))
  for(let y=max(1,floor(cy-ry));y<=min(H-2,Math.ceil(cy+ry));y++){
   const inner=1-((y-cy)/ry)**2
   for(let x=x0;x<=x1;x++){
    const d=inner-((x-cx)/rx)**2
    if(d<=0)continue
    const k=x+y*W,q=relief[k],r=t*sqrt(d)
    const rim=max(0,1-abs(q-r)/4)
    relief[k]=max(q,r)+(q>0?rim*rim:0)
   }
  }
 }
 const epicentre=[.36,.59,.52,.44,.71,.53][index],amp=[1,.78,.53,.95,.68,.48][index]
 for(let i=0;i<13;i++){
  const x=.085+i*.069,height=exp(-(((x-epicentre)/.236)**2)),size=7+height*46*amp+random(8,23)
  const z=228-height*amp*48-random(-7,16)
  lobe(W*x,z,size*1.46,size,size*.76)
  if(i>1&&i<11)lobe(W*x+8,220,size*1.64,size*.54,size*.37)
  for(let j=0;j<10;j++){
   const a=random(-3.26,.16),r=size*random(.124,.391)
   lobe(W*x+cos(a)*size*1.192,z+sin(a)*size*.848,r*1.3,r,r*.86)
  }
 }
 return tex(W,H,g=>{
  const pixels=g.createImageData(W,H),data=pixels.data
  for(let i=W+1;i<W*(H-1)-1;i++){
   const F=relief[i]
   if(!F)continue
   const y=floor(i/W),x=i%W,dx=(relief[i+1]-relief[i-1])*.427,dy=(relief[i+W]-relief[i-W])*.37
   const volume=(.68*dy-.42*dx+.56)/sqrt(1+dx*dx+dy*dy)
   const strength=clamp(.637-(y-140)*.0024+.314*volume+.128*F/40)
   const a=sm(F/4.4)*sm(y/32)*sm((290-y)/52)*sm((x-9)/47)*sm((W-x-9)/47)
   data[4*i]=149+108*strength;data[4*i+1]=201+58*strength;data[4*i+2]=245+11*strength
   data[4*i+3]=255*a
  }
  g.putImageData(pixels,0,0)
 })
}
// Six silhouettes form one padded atlas; all banks are drawn in a single call.
const skyCloudAtlas=tex(1944,648,g=>{
 for(let i=0;i<6;i++){
  const tx=cloudTexture(i)
  g.drawImage(tx.image,(i%3)*648,floor(i/3)*324)
 }
})
skyCloudAtlas.premultiplyAlpha=true
function skyBanks(){
 const geo=new T.BufferGeometry(),P=[],U=[],I=[]
 // Overlay the nearer, lower clouds last. The view follows translation only
 // so the reflection meets the real sky exactly on the horizon.
 for(let i=26;i>=0;i--){
  const high=i>=18,a=high?(i-17.72)*tau/9:(i+.17)*tau/18
  const w=high?36+16*cos(i*.91):59+16*cos(i*.714)
  const y=high?49+13*sin(i*1.53):27.5+5.9*cos(i*2.7)
  const mist=high?.27:.064+.42*(.5+.5*sin(i*4.1))
  const frame=(i*5+floor(i/4))%6
  const n=P.length/3
  for(const [u,t] of [[0,0],[1,0],[1,1],[0,1]]){
   P.push(119*sin(a)+(u-.5)*w*cos(a),y+(t-.5)*w*.5,-119*cos(a)+(u-.5)*w*sin(a))
   U.push((frame%3+u)/3,(1-floor(frame/3)+t)/2,mist,i*.713)
  }
  I.push(n,n+1,n+2,n,n+2,n+3)
 }
 attr(geo,'position',P,3);attr(geo,'bank',U,4);geo.setIndex(I)
 const mesh=draw(geo,`
 attribute vec4 bank;varying vec3 K;
 void main(){
  K=bank.xyz;
  vec3 p=position;
  float a=.025*sin(.014*time+bank.w);
  p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
  gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);
 }`,`
 uniform sampler2D pic;varying vec3 K;
 void main(){
  vec4 raw=texture2D(pic,K.xy);
  if(raw.a<.004)discard;
  vec3 cloud=raw.rgb/max(.002,raw.a);
  float height=fract(2.*K.y);
  float tip=smoothstep(.18,.796,height);
  float luma=clamp((cloud.r-.55)*2.18,0.,1.);
  vec3 duskBase=mix(vec3(.361,.376,.512),vec3(1.,.824,.432),.54*tip+.46*luma);
  vec3 dawnBase=mix(vec3(.325,.625,.711),vec3(1.,.976,.734),.43*tip+.57*luma);
  vec3 moonBase=mix(zenithInk,skyBand,.51+.49*luma)+vec3(.092,.17,.212)*tip;
  cloud=mix(cloud,duskBase,dusk);
  cloud=mix(cloud,dawnBase,dawn);
  cloud=mix(cloud,moonBase,night);
  cloud=mix(cloud,haze(),K.z*.25);
  float thin=1.-smoothstep(.23,.97,raw.a);
  cloud+=vec3(.138,.133,.092)*thin*(dawn+dusk);
  gl_FragColor=vec4(cloud,raw.a*(.924-.21*K.z)*(1.-.31*night));
 }`,{pic:{value:skyCloudAtlas}},{transparent:true,depthWrite:false,depthTest:true,side:T.FrontSide})
 mesh.renderOrder=-7;mesh.frustumCulled=false
}
skyBanks()
// Freeze the historical seed at the start of petal painting. Adding a cloud
// must not shuffle old trees, collision positions, or hand-placed blossoms.
seed=3228010525
// A tile of folded, paired leaves. Painted in a single channel so the same
// brushwork works on a rose tree, a lime shoot and the blue leaves in shade.
const orchardBrush=tex(512,512,(g,w,h)=>{
 let state=6673
 function varied(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
 g.fillStyle='#777';g.fillRect(0,0,w,h)
 function leaflet(x,y,r,a,t){
  g.save();g.translate(x,y);g.rotate(a);g.scale(r,r)
  g.fillStyle='hsl(0 0% '+(47+t*36)+'%)'
  g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.46,-.46,1,.1)
  g.quadraticCurveTo(.44,.49,0,0);g.fill()
  g.fillStyle='hsl(0 0% '+(35+t*29)+'%)'
  g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.41,.04,1,.1)
  g.quadraticCurveTo(.44,.49,0,0);g.fill()
  g.restore()
 }
 for(let i=0;i<470;i++){
  const x=w*varied(),y=h*varied(),s=10+30*varied(),a=varied()*tau,t=varied()
  for(let dx=-w;dx<=w;dx+=w)for(let dy=-h;dy<=h;dy+=h){
   const X=x+dx,Y=y+dy
   if(X< -s||X>w+s||Y< -s||Y>h+s)continue
   leaflet(X,Y,s,a,t)
   leaflet(X,Y,.75*s,a+1.09,t*.77)
   if(i%3===0)leaflet(X,Y,.53*s,a-.89,t*.69)
  }
 }
})
orchardBrush.wrapS=orchardBrush.wrapT=T.RepeatWrapping
shared.orchardPigment={value:orchardBrush}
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
// A unit cuboid has six completely separate normal seams. For larger exposed
// beams, boards and walls replace those seams with a true 24-vertex rolled edge.
// All 44 triangles still land in the static batch. One scratch buffer is shared.
const turnedStock=(()=>{
 const geom0=new T.BufferGeometry(),xyz=[],faces=[],idx=[],N0=[],dirs=[]
 function tri(a,b,c){
  const at=i=>v().fromArray(xyz,3*i)
  const A=at(a),B=at(b),C=at(c)
  const side=B.sub(A).cross(C.sub(A)).dot(A)
  if(side<0)idx.push(c,b,a);else idx.push(a,b,c)
 }
 function quad(a,b,c,d){tri(a,b,c);tri(a,c,d)}
 for(let s=0;s<8;s++){
  let dirs0=[s&1?1:-1,s&2?1:-1,s&4?1:-1]
  for(let k=0;k<3;k++){
   dirs.push(dirs0)
   for(let i=0;i<3;i++){xyz.push(dirs0[i]*(k===i?1:.8));N0.push(dirs0[i]*(k===i?1:.034))}
  }
  tri(3*s,3*s+1,3*s+2)
 }
 for(let j=0;j<3;j++){
  const u=(j+1)%3,w=(j+2)%3
  for(let k=0;k<2;k++){
   const a=3*(k<<j)+j
   quad(a,a+3*(1<<u),a+3*(1<<u)+3*(1<<w),a+3*(1<<w))
  }
  for(let k=0;k<8;k++)if(!(k&(1<<j))){
   const a=3*k,b=3*(k|(1<<j))
   quad(a+u,b+u,b+w,a+w)
  }
 }
 attr(geom0,'position',xyz,3);attr(geom0,'normal',N0,3);geom0.setIndex(idx)
 return (w,h,d,r)=>{
  const p=geom0.attributes.position,a=w*.5,b=h*.5,c=d*.5
  for(let j=0;j<24;j++){
   const s=dirs[j],axis=j%3
   p.setXYZ(j,s[0]*(axis===0?a:a-r),s[1]*(axis===1?b:b-r),s[2]*(axis===2?c:c-r))
  }
  return geom0
 }
})()
function box(x,y,z,w,h,d,c,rot,t){
 const slim=min(w,h,d)
 if(slim>.073&&max(w,h,d)>.214&&y<14&&x*x+z*z<660&&t!==2&&t!==8&&typeof c!=='function'){
  const radius=min(.049,.117*slim,max(.007,.062*(w+h+d)))
  geom(turnedStock(w,h,d,radius),v(x,y,z),unit,c,rot,t)
 }else geom(cube,v(x,y,z),v(w,h,d),c,rot,t)
}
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
// Occlusion is derived after all static models have been placed or rotated.
// Project only short upright triangles where they actually meet the ground.
// This avoids floating feet under stools, old posts and narrow handrails.
function footprintOcclusion(){
 const level=new Float32Array(P.length/3)
 const uneven=place===5||place===6
 for(let i=0;i<P.length;i+=3){
  const y=P[i+1],x=P[i],z=P[i+2]
  level[i/3]=uneven&&y<4&&abs(x)<18&&abs(z)<18?y-H(x,z):y
 }
 map.save();map.beginPath()
 let segments=0
 for(let i=0;i<I.length;i+=3){
  const a=I[i],b=I[i+1],c=I[i+2]
  const low=min(level[a],level[b],level[c]),high=max(level[a],level[b],level[c])
  if(low>.11||high<.065||high-low<.056||abs(N[a*3+1])>.85)continue
  const p=3*a,q=3*b,t=3*c
  const x=P[p],z=P[p+2]
  if(abs(x)>17.5||abs(z)>17.5)continue
  const span=max(abs(x-P[q]),abs(x-P[t]),abs(z-P[q+2]),abs(z-P[t+2]))
  if(span>10.)continue
  let xs,zs
  function cut(ia,ib){
   const L=level[ia],R=level[ib],height=max(.061,low+.001)
   if((L<=height)===(R<=height))return
   const f=(height-L)/(R-L)
   const a=ia*3,b=ib*3
   const u=lerp(P[a],P[b],f),v0=lerp(P[a+2],P[b+2],f)
   if(xs===undefined){xs=u;zs=v0}
   else {map.moveTo(xs,zs);map.lineTo(u,v0);segments++}
  }
  cut(a,b);cut(b,c);cut(c,a)
 }
 if(segments){
  map.lineCap='round'
  for(const [width,opacity] of [[.256,.09],[.148,.16],[.063,.25]]){
   map.lineWidth=width;map.strokeStyle='rgba(0,0,0,'+opacity+')';map.stroke()
  }
 }
 map.restore();shadow.needsUpdate=true
}
// Keep noon at native resolution. Two lower-frequency grazing plates share
// a single sampler and 1.125 MiB of R8 data. Never bake on a clock tick.
const lowerSize=size/2,lowDepth=new Uint8Array(lowerSize*lowerSize*2)
const grazingMap=new T.DataTexture(lowDepth,2*lowerSize,lowerSize,T.RedFormat)
shared.grazingMap={value:grazingMap}
for(const name of ['noonCast','eastCast','westCast'])shared[name]={value:new T.Vector2()}
function bake(){
 footprintOcclusion()
 bakeCavities()
 const proj=new Float32Array(P.length)
 function plate(cast,span,stride,offset,buffer){
  for(let i=0;i<P.length;i+=3){
   proj[i]=(P[i]+P[i+1]*cast.x+23)*span/46
   proj[i+1]=(P[i+2]+P[i+1]*cast.y+23)*span/46
   proj[i+2]=(P[i+1]+4)*15
  }
  for(let i=0;i<I.length;i+=3){
   let a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,x=proj[a],y=proj[a+1],u=proj[b],w=proj[b+1],e=proj[c],f=proj[c+1]
   let x0=max(0,Math.ceil(min(x,u,e))),z0=max(0,Math.ceil(min(y,w,f))),x1=min(span-1,max(x,u,e)),z1=min(span-1,max(y,w,f))
   if(x0>x1||z0>z1)continue
   let d=(u-x)*(f-y)-(w-y)*(e-x)
   if(!d)continue
   for(let j=z0;j<=z1;j++)for(let k=x0;k<=x1;k++){
    let p=((k-x)*(f-y)-(j-y)*(e-x))/d,q=((j-y)*(u-x)-(k-x)*(w-y))/d
    if(p<0||q<0||p+q>1)continue
    let h=proj[a+2]*(1-p-q)+proj[b+2]*p+proj[c+2]*q,at=j*stride+k+offset
    if(h>buffer[at])buffer[at]=min(255,h)
   }
  }
 }
 // Shallow exaggerated lateral shadows mark early and late hours, but
 // limit their length so the small courtyard is never completely dark.
 const lanes=skyLanes[place]
 const day=shared.noonCast.value.set(-1.43*lanes[0],.66)
 const east=shared.eastCast.value.set(1.08-.71*lanes[6],1.14)
 const west=shared.westCast.value.set(-.94-.86*lanes[2],1.18)
 plate(day,size,size,0,depth)
 lowDepth.fill(0)
 plate(east,lowerSize,size,0,lowDepth)
 plate(west,lowerSize,size,lowerSize,lowDepth)
 grazingMap.needsUpdate=true
 let tex=new T.DataTexture(depth,size,size,T.RedFormat);tex.needsUpdate=true;shared.smap.value?.dispose();shared.smap.value=tex
}
function oldFinish(){
 bake();
 let g=new T.BufferGeometry();attr(g,'position',P,3);attr(g,'normal',N,3);attr(g,'tint',C,4);g.setIndex(I)
 draw(g,`attribute vec4 tint;varying vec4 color;varying vec3 W,B;void main(){W=position;B=normal;color=tint;
 // Hinged brass chimes and the cloth pennant have a motion field of their own.
 if(tint.a < -3.){
   float arm=clamp(-tint.a-10.-W.y,0.,1.4);
   float ph=1.84*time+W.x*.61+W.z*.31;
   W.x+=arm*(.126*sin(ph)+.06*sin(ph*1.72+arm*4.3));
   W.z+=arm*.093*cos(ph*1.32+arm*.4);
   color.w=5.;
 }else if(tint.a<-.5){
   float d=max(0.,5.382-W.x);
   W.z+=.18*d*sin(2.86*time-4.12*d);
   W.y+=.063*d*cos(3.13*time-5.28*d);
 }
 gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec4 color;varying vec3 W,B;void main(){
 vec3 n=normalize(B),c=color.rgb;
 float dif=dot(n,daylightKey);
 vec2 p=W.xz+W.y*vec2(.64,.45);
 float D=max(length(dFdx(W)),length(dFdy(W)));
 float pat=(noise(p*2.6)-.5)*.069+(noise(p*14.)-.5)*.054+(noise(p*61.)-.5)*.067*(1.-smoothstep(.007,.039,D));
 c*=1.+pat*(.34-.31*page);
 float occlusion=max(abs(W.x),abs(W.z))<17.?sunOcclusion(W):1.;
 float direct=clamp(.46+.43*dif+n.y*.18,0.,1.);
 c*=porcelain(n,direct,occlusion)*mix(cavityShade(W,n),vec3(1.),.52*page);
 if(color.w>.5&&color.w<1.5)c*=mix(vec3(.591,.683,.797),vec3(1.),shade(W.xz));
 c=light(c);
 float k=color.w;
 // Pigment follows the stock of the timber, rather than camera UVs.
 if(k>2.5 && k<3.5){
   float u=23.*(W.x+.6*W.z)+noise(W.xy*1.36)*2.1+noise(W.yz*3.9)*.75;
   c*=.94+.078*noise(vec2(u,W.y*1.5))+.04*sin(4.*u);
   c+=light(vec3(.051,.021,.013));
 }
 if(k>1.5 && k<2.5){
   float honey=.5+.5*sin(W.y*4.8+W.x*.9);
   c=pastelInk(color.rgb)*vec3(1.,.933+.061*honey,.81+.193*honey)*(.91+lampPhase*.26);
 }
 if(k>3.5 && k<4.5){
   float glint=smoothstep(.76,.87,sin(W.y*14.-W.x*10.-W.z*8.));
   c=paneInk(color.rgb,W,.084,glint);
 }
 if(k>4.5 && k<5.5){
   vec3 eye=normalize(cameraPosition-W);
   float flake=pow(max(dot(n,normalize(daylightKey+eye)),0.),18.);
   c+=vec3(.273,.214,.122)*(.26+.32*night+.55*flake);
 }
 if(k>5.5 && k<6.5)c=mix(c,light(color.rgb),.56);
 if(k>6.5 && k<7.5){
   c=mix(c,light(color.rgb),.81);
   c*=1.015+.047*max(0.,dot(n,normalize(cameraPosition-W)));
 }
 if(k>7.5 && k<8.5){
   vec2 q=vec2((W.x*.56+W.z*.87)*17.,W.y*1.24);
   float swirl=noise(q*.104+W.xy*.37);
   c*=.95+.07*noise(q+swirl*9.4)+.054*sin(2.6*q.x+swirl*17.6);
 }
 if(k>8.5&&k<9.5)c=matteDoll(color.rgb,n,W,occlusion);
 if(k>9.5&&k<10.5)c=color.rgb;
 // Low warm bounce from the eaves and amber panes after sunset.
 float porch=exp(-.52*dot(W-vec3(6.75,4.12,-7.63),W-vec3(6.75,4.12,-7.63)));
 c+=vec3(.24,.085,.016)*porch*(.068+lampPhase);
 float crown=exp(-.22*dot(W-vec3(5.2,7.2,-8.5),W-vec3(5.2,7.2,-8.5)));
 c+=vec3(.081,.041,.009)*crown*(.69+.4*night);
 gl_FragColor=vec4(atmosphere(c,W),1.);
 }`)
 P.length=N.length=C.length=I.length=0
}
function finish(){
 if(place===5)return oldFinish()
 bake();
 let g=new T.BufferGeometry();attr(g,'position',P,3);attr(g,'normal',N,3);attr(g,'tint',C,4);g.setIndex(I)
 draw(g,`attribute vec4 tint;varying vec4 color;varying vec3 W,B;void main(){W=position;B=normal;color=tint;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 uniform sampler2D orchardPigment;
 // Facade materials share one draw. Distances are in walkable metres, not pixels.
 // Fall back to the average albedo once a seam/thread is smaller than a pixel.
 varying vec4 color;varying vec3 W,B;
 void main(){
  vec3 n=normalize(B),base=color.rgb,V=normalize(cameraPosition-W);
  float mode=color.w,edge=clamp(abs(dot(n,V)),0.,1.);
  float footprint=max(length(dFdx(W)),length(dFdy(W)));
  float fine=(1.-smoothstep(.006,.041,footprint))*(1.-.87*page);
  float mid=(1.-smoothstep(.035,.18,footprint))*(1.-.62*page);
  vec2 p=W.xz+W.y*vec2(.64,.45);
  float cloud=noise(p*2.48)-.5;
  float chalk=noise(p*13.7)-.5;
  float grain=noise(p*63.)-.5;
  base*=1.+.039*cloud+.04*chalk*mid+.052*grain*fine;
  vec3 key=daylightKey;
  float dif=dot(n,key);
  float direct=clamp(.378+.314*smoothstep(-.44,.55,dif)+n.y*.15+dif*.192,0.,1.);
  float occlusion=max(abs(W.x),abs(W.z))<17.?sunOcclusion(W):1.;
  vec3 tone=porcelain(n,direct,occlusion)*mix(cavityShade(W,n),vec3(1.),.56*page);
  if(region==1.)tone=mix(tone,vec3(.969,.94,.928),.26);
  // Gentle grounded bounce: feet are darker but there is no black outline.
  if(region!=6.)tone*=.926+.074*smoothstep(-.025,.166,W.y);
  float rim=pow(1.-edge,3.);
  float lobe=max(0.,dot(n,normalize(V+key)));
  vec3 reflected=reflect(-V,n),gloss=vec3(0.);
  float paneGlint=0.;
  vec2 face=vec2(W.x+W.z,W.y);
  if(mode>.5&&mode<1.5)tone*=mix(vec3(.514,.634,.763),vec3(1.),shade(W.xz));
  if(mode>2.5&&mode<3.5){
   // Pitted limestone, mortared courses, pale bevels and a faint warm undercut.
   vec2 grid=face/vec2(.72,.34);
   grid=grid+vec2(.013,.021)*chalk;
   grid.x+=.5*mod(floor(grid.y),2.);
   vec2 cell=fract(grid);
   float joint=min(min(cell.x,1.-cell.x)*1.76,min(cell.y,1.-cell.y));
   float mortar=(1.-smoothstep(.009,.049,joint))*mid;
   float faceTint=hash(floor(grid));
   base*=1.+(.078*faceTint-.039)*mid-.109*mortar;
   base+=vec3(.064,.052,.034)*mid*smoothstep(.027,.049,cell.y)*(1.-smoothstep(.049,.122,cell.y));
   base*=1.-.078*step(.358,grain)*fine;
  }else if(mode>3.5&&mode<4.5){
   // Curved, overlapping glazed roof tiles, aligned by course even on a cone.
   vec2 uv=face*vec2(2.83,3.82);
   uv.x+=.5*mod(floor(uv.y),2.);
   vec2 f=fract(uv);
   float arc=sqrt(max(0.,1.-pow(2.*abs(f.x-.5),2.)));
   float lip=f.y+.34*arc;
   float low=1.-smoothstep(.024,.112,fract(lip));
   float scallop=smoothstep(.78,.98,fract(lip));
   float valley=1.-smoothstep(.018,.094,abs(f.x-.5-.5));
   valley+=1.-smoothstep(.018,.094,f.x);
   base*=1.+mid*(.12*(arc-.5)+.075*(hash(floor(uv))-.5)-.123*valley-.19*low+.097*scallop);
   gloss=vec3(.105,.079,.062)*pow(lobe,10.)*(.4+.6*arc);
  }else if(mode>4.5&&mode<5.5){
   // Beaten brass. Grazing edges pick up a sky band without an environment map.
   float skyline=smoothstep(-.29,.18,reflected.y);
   base*=.865+.168*skyline+.118*rim;
   float glint=pow(lobe,28.)*.36+pow(lobe,9.)*.143;
   float band=1.-smoothstep(.023,.19,abs(reflected.y-.17-.044*chalk));
   gloss=vec3(1.,.861,.504)*(glint+.145*band+.11*rim);
  }else if(mode>5.5&&mode<6.5){
   // Directional timber ribbons; tops run across the span, uprights follow the post.
   vec2 wood=abs(n.y)>.54?W.zx:face;
   wood+=vec2(.046*noise(wood*vec2(3.,.66))+.009*chalk,0.);
   float layers=sin(wood.x*186.+noise(wood*vec2(26.,5.))*6.);
   float fibre=noise(wood*vec2(51.,4.))-.5;
   float heart=noise(wood*vec2(7.,1.3))-.5;
   base*=1.+.139*heart*mid+(.16*fibre+.057*layers)*fine;
   gloss=vec3(.069,.049,.038)*pow(lobe,11.);
  }else if(mode>6.5&&mode<7.5){
   // Cloth pile catches light on the folds and threads dissolve in the distance.
   float weave=sin(640.*face.x)*sin(521.*face.y);
   float fold=sin(14.9*face.x+W.y*.19+.34*cloud);
   base*=1.+.074*weave*(1.-smoothstep(.002,.011,footprint))+.036*fold*mid;
   gloss=(vec3(.145,.094,.135)+base*.14)*pow(1.-edge,1.57);
  }else if(mode>7.5&&mode<8.5){
   // Honey glass: frame-relative streaks and a cooler reflected sky move with the eye.
   float image=face.x-.64*face.y+reflected.x*.66-reflected.y*.39;
   float glint=1.-smoothstep(.029,.135,abs(fract(.78*image)-.36));
   paneGlint=glint;
   base*=.906+.084*smoothstep(-.82,.66,reflected.y)+.064*glint;
   tone=vec3(1.);
  }
  vec3 c=light(base*tone);
  if(mode>1.5&&mode<2.5){
   // Flat enamel numerals and sparks share this mode too: only yellow
   // glass is darkened when the wick is out, never lettering or eye glints.
   float bulb=smoothstep(.32,.48,base.r-base.b)*smoothstep(.57,.82,base.g);
   vec3 shadeGlass=mix(light(base)*.72,mix(skyBand,vec3(1.,.934,.653),.5),.37);
   c=mix(base*(.977+lampPhase*.134),shadeGlass,bulb*(1.-lampPhase));
  }
  if(mode>7.5&&mode<8.5)c=paneInk(base,W,rim,paneGlint);
  c+=gloss*(.33+.67*occlusion)*(1.-night*.53)*(.65-.55*page);
  // A small directional edge catches the rising and setting sun. Cavities
  // stay cool even on white limestone.
  float edgeSun=rim*max(0.,dot(n,sun))*(.21+.79*occlusion);
  c+=vec3(.362,.24,.078)*edgeSun*(dawn+.82*dusk);
  c=mix(c,vec3(.123,.203,.257),.164*(1.-smoothstep(.016,.107,edge)));
  if(mode>8.5&&mode<9.5)c=matteDoll(color.rgb,n,W,occlusion);
  if(mode>9.5&&mode<10.5)c=color.rgb;
  if(mode>10.5&&mode<11.5){
   vec3 wt=abs(n);wt*=wt;wt/=max(.001,wt.x+wt.y+wt.z);
   vec3 u=W*.32;
   float brush=dot(wt,vec3(texture2D(orchardPigment,u.zy).r,
       texture2D(orchardPigment,u.xz).r,texture2D(orchardPigment,u.xy).r))-.48;
   bool russetLeaf=color.r>color.g+.083;
   float sunLeaf=.436+.452*dot(n,daylightKey)+.14*brush+.173*cloud;
   vec3 cool=russetLeaf?vec3(.783,.641,.537):vec3(.457,.733,.771);
   vec3 warm=russetLeaf?vec3(1.123,1.176,.955):vec3(1.098,1.111,.961);
   vec3 leaf=mix(color.rgb*cool,color.rgb*warm,smoothstep(-.053,.846,sunLeaf));
   leaf*=.984+.363*brush+.064*cloud;
   vec3 wash=mix(color.rgb*cool,color.rgb*warm,.17+.73*smoothstep(.32,.435,sunLeaf));
   leaf=mix(leaf,wash,.65*page);
   vec3 tip=russetLeaf?vec3(.092,.055,.022):vec3(.111,.112,.009);
   c=light(leaf*(.924+.076*occlusion)+tip*sunLeaf);
  }
  gl_FragColor=vec4(atmosphere(c,W),1.);
 }
 `)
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
function dist(x,z){if(place!==5)return flowersHere(x,z);return min(hypot(x-clamp(x,0,3.21),z-7.33)+.1,abs(x-road(z))*.9,z<5?abs(x+5.4-5.9*sm((z+2)/7))*.77+(max(0,-z-4))*.3:80)}
function meadow(){
 let g=new T.PlaneGeometry(94,94,192,192).rotateX(-PI/2),p=g.attributes.position,A=[]
 for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i);p.setY(i,H(x,z));A.push(dist(x,z))}
 g.computeVertexNormals();attr(g,'path',A,1)
 draw(g,`attribute float path;varying vec3 W;varying float d,L;void main(){W=position;d=path;L=.86+.38*normal.x*daylightKey.x+.14*normal.y-.23*normal.z*(dawn+dusk);gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec3 W;varying float d,L;void main(){
 vec2 p=W.xz;
 float n=noise(p*.46)*.6+noise(p*1.6)*.26+noise(p*6.)*.14;
 vec3 grass=mix(vec3(.169,.591,.363),vec3(.693,.905,.362),smoothstep(.17,.86,n));
 if(region==5.){
  vec2 grove=(p-vec2(-8.,4.))*vec2(.17,.193);
  float cover=1.-smoothstep(.28,1.23,length(grove)+.22*n);
  grass=mix(grass,mix(vec3(.072,.377,.367),vec3(.263,.679,.379),n),cover);
  grass=mix(grass,vec3(.124,.363,.392),.34*smoothstep(7.,12.,p.y)*smoothstep(2.,8.,abs(p.x)));
 }
 vec3 dirt=mix(vec3(.72,.557,.386),vec3(.979,.848,.689),n);
 vec3 c=mix(dirt,grass,smoothstep(.48,1.13,d+n*.59-.26));c*=mix(1.,L,.62)*(.953+.071*noise(p*21.)+.021*noise(p*57.));
 // In raking light the grasses run as little brushy bands beside the path.
 float swatch=noise(p*vec2(1.15,3.56)+vec2(n*.29,0.))-.5;
 c+=vec3(.081,.066,.051)*swatch*smoothstep(.61,1.87,d);
 if(region==5.){
  // The two branches are foot-worn grass, not a regimented brown road.
  float alcove=smoothstep(3.7,8.1,length((p-vec2(-7.,5.))*vec2(1.,.87)));
  float crest=smoothstep(-.24,.23,W.y-1.17+.43*sin(.63*p.x)+n*.568);
  vec3 slope=mix(vec3(.246,.678,.257),vec3(.495,.804,.219),crest*.56+.42*smoothstep(.31,.624,n));
  vec3 tread=mix(vec3(.663,.846,.243),vec3(.814,.883,.366),n);
  vec3 sunlit=mix(slope,tread,1.-smoothstep(.059,1.94,d+.52*n-.23));
  c=mix(mix(vec3(.128,.466,.334),sunlit,.213+.249*crest),sunlit,alcove);
  c*=mix(1.,L,.425)+.027*swatch;
 }else{
 vec3 field=region==8.?vec3(.568,.825,.347):region==7.?vec3(.419,.674,.353):vec3(.412,.721,.338);
 vec3 earth=region==8.?vec3(.97,.836,.625):vec3(.887,.746,.552);
 float close=1.-smoothstep(.018,.083,max(length(dFdx(p)),length(dFdy(p))));
 float patchwork=noise(p*7.)-.5;
 float dust=noise(p*39.)-.5;
 float between=smoothstep(.56,.94,d+n*.43-.22+patchwork*.12);
 c=mix(earth,field,between)*(.945+.093*smoothstep(.34,.67,n));
 c*=1.+(.075*patchwork+.067*dust+.086*step(.324,dust)*(1.-between))*close;
 c*=1.-.083*exp(-12.*abs(d+n*.34-.79));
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
 let b=r(68,108);g.fillStyle='hsl(0 0% '+(.77*b+20)+'%)'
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
 let gain=r(.9,1.035)*(.99+.18*j+.131*u)
 let tint=col(c,gain)
 if(k===5&&tint[1]>tint[0]){
  // Canopy tops catch lemon sunlight, the inner leaves retain a teal tint.
  tint=mix(tint,j>.18?0xdef58c:0x5ebba0,j>.18?.082:.112)
 }
 spray(x+u*w*b,y+j*h*b,z+f*d*b,size*r(.73,1.36),tint,k)
 }
}
// Divide foliage into cells so off-screen plants need no vertex processing.
function cards(list,mode){
 const cells=new Map()
 let idx=0
 for(let plant of list){
  // Thin the back layers of foliage without altering the seeded layout.
  if(mode===0&&plant[7]===5&&plant[3]>.19){
   const step=place===5?3:hypot(plant[0],plant[2])>12.5?6:4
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
 if(kind>4.5){
  a*=.97+.041*smoothstep(.37,.87,p.r);
  a+=vec3(.016,.023,.019);
 }
 gl_FragColor=vec4(a,1.);}`,{petals:{value:atlas}})
 let bounds=new T.Box3()
 for(let [x,y,z,w] of list){bounds.expandByPoint(v(x-w,y-w,z-w));bounds.expandByPoint(v(x+w,y+w,z+w))}
 g.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
 g.boundingSphere.radius+=.23
}
const rose=0xff6d9f,cream=0xfff4cf,gold=0xffc637,white=0xfffffe,blue=0x96c5ff,coral=0xff745d,lilac=0xc493ff
function gardens(){
 const atMeadow=place===5
 let parts=new Map()
 function blade(x,y,z,dx,h,dz,w,c,bend=0){
 let a=r(0,tau),u=w*cos(a),f=w*sin(a)
 let key=100*floor(x/8)+floor(z/8)
 if(!parts.has(key))parts.set(key,[[],[]])
 let [A,B]=parts.get(key)
 A.push(x-u,y,z-f,x+u,y,z+f,x+dx,y+h,z+dz)
 B.push(...col(c,.46),0,...col(c,.59),0,...col(c),bend)
 }
 for(let i=0;i<(place===5?14250:5700);i++){
 let x=r(-21,21),z=r(-20,20),d=dist(x,z)
 if(d<r(.65,1.18))continue
 let y=H(x,z)-.032,s=r(.07,.33)*(atMeadow?.68:.61),c=mix(atMeadow?0x39974d:0x4baf43,atMeadow?0xbfe344:0xc8e752,r(.1,.83)+.2*sin(x*1.3+z))
 blade(x,y,z,r(-.16,.16),s,r(-.13,.13),r(.011,.046),c,s*.2)
 }
 let species=[[rose,0],[cream,1],[gold,4],[white,1],[lilac,2],[0xff9eb8,2],[blue,3],[coral,0],[0xffbe4b,3],[0xffdae3,0],[0xa473ff,3],[0xff5185,2]]
 // Small, legible ribbons of chicory blue, buttercup and chalk. The cool
 // mass in shade is a foil for the cottage, not a second red focal point.
 if(atMeadow)species=[[0x649fef,3],[cream,1],[0xffc52e,4],[white,1],[0x7eccee,2],[0x86cbea,2],[0xabdaff,3],[0xf8803a,0],[0xffdb5d,3],[0xd2f3fd,0]]
 if(place===7)species=[[0xffc427,1],[cream,1],[0xafd961,4]]
 if(place===8)species=[[cream,1],[0xffbf25,1],[0x86c2e5,1]]
 if(place===4)species=[[0x96de97,1],[0xd9f4ce,1],[0x98ddbe,3]]
 if(place===6)species=[[0xffebae,4],[cream,1],[0xbfdc70,1],[0x83cfee,2]]
 for(let i=0;i<(place===5?740:place===7?61:place===8?91:place===4?48:108);i++){
 let X=r(-26,28),Z=r(-27,24),base=pick(species),s=r(.62,1.3)
 // Clusters of co-flowering plants in place of a uniform confetti carpet.
 if(atMeadow){
  let band=sin(X*.84+Z*.56)+.66*cos(X*.59-Z*.97)+.53*cos(X*1.13+Z*.65)
  if(band<-.681&&r()<.85)continue
  if(hypot(X+1.48,Z-4.45)<1.19||hypot(X-3.05,Z-7.25)<1.46)continue
  let bank=sin(.35*X+.59*Z)+.41*cos(.67*X-.27*Z)
  if(bank<-.54)base=species[floor(abs(X*2+Z*2.9))%2?0:6]
  else if(bank>.73)base=species[X<0?2:8]
  else if(abs(bank)<.51)base=species[Z>4?1:9]
  s*=(.69+.146*sm(band))*(Z>3?.99:.81)
  if(Z<4&&Z>-6&&X>-.7&&X<6.4)s*=.65
 }
 for(let j=0;j<13;j++){
 let x=X+r(-1,1)*r(),z=Z+r(-1,1)*r(),d=dist(x,z)
 if(d<r(atMeadow?.97:.74,atMeadow?1.51:1.38)||place===8&&hypot(x-4.91,z+3.13)<1.1||place===5&&hill(x,z,7,-11,17)>.47)continue
 let [color,k]=r()<(atMeadow?.93:.8)?base:pick(species)
 let close=hypot(x,z-2)<17,front=z>6&&z<12&&abs(x)<6
 let y=H(x,z),h=r(.25,.68)*s*(front?1.18:1),a=r(0,tau),dx=.19*cos(a),dz=.19*sin(a),w=r(.072,.157)*s*(front?1.22:1)
 // Shorter companions below the two broad cups; leave the petals clear.
 if(atMeadow&&x< -2.2&&x> -4.31&&z>7.046&&z<9.23){h*=.31;w*=.52}
 let c=col(color,r(.93,atMeadow?1.11:1.21))
 if(!close){farFlowers.push([x,y+h*.67,z,w*1.25,...c,k,a]);continue}
 flowers.push([x+dx,y+h,z+dz,w,...c,k,a,r(-.9,.9),r(-.26,1.25)])
 blade(x,y-.015,z,dx,h+.022,dz,.023,atMeadow?0x59a353:0x779c38,w*.25)
 for(let l=0;l<3;l++){
 let u=r(.13,.48),b=a+2.3*l
 blade(x+dx*u,y+h*u,z+dz*u,.2*cos(b),r(.09,.28),.2*sin(b),r(.03,.084),pick(atMeadow?[0x52b453,0x94bf3e,0x4da965]:[0x8bcc40,0xb1d933,0x70b735]))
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
 let R=33+i*16+(t-.5)*19+u*2+r(-.34,.34),h=10+5*i+u*(2.04+i*.83)
 p.setXYZ(j,R*sin(a),-4+t*h+r(-.12,.12),R*cos(a))
 }
 g.computeVertexNormals()
 draw(g,`varying vec3 c;void main(){vec3 p=position;float d=length(p-cameraPosition);vec3 n=normal;if(dot(n,p)>0.)n=-n;
 c=mix(vec3(.238,.671,.504),vec3(.269,.641,.794),smoothstep(29.,59.,length(p.xz)));
 if(region==3.)c=mix(vec3(.41,.65,.81),vec3(.926,.965,1.),smoothstep(1.3,7.5,p.y+2.7*n.y));
 c+=.079*dot(n,sun)+.052*max(0.,n.y);
 c=mix(light(c),haze(),clamp(.158+d*.006-p.y*.012,.13,.74));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,`varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}`)
 }
 // At the skyline each tree is an instanced whorl of curved boughs. No card
 // faces the camera. The same deterministic seed sequence keeps all foreground
 // landmarks fixed when this LOD changes. One draw for the whole ring.
 const instances=[],colours=[],geo=new T.InstancedBufferGeometry()
 for(let i=0;i<(place===5?620:380);i++){
  const a=r(0,tau),R=r(18,36),x=R*cos(a),z=R*sin(a),y=H(x,z)-.32
  const height=place===5?r(1,3.8):r(3,7.8)
  const c=pick(place===3?[0x486988,0x5089a0,0x326682,0x36677e]:
   place===4?[0x154953,0x245f50,0x255765,0x2c4e4d]:
   [0x3d8c69,0x489878,0x328263,0x60985a])
  instances.push(x,y,z,height)
  colours.push(...col(c),35.7*i+height*.921)
 }
 const xyz=[],tone=[],idx=[]
 function tier(layer,y,h,w,sides=14){
  const start=xyz.length/3,phase=layer*1.627
  for(let k=0;k<3;k++)for(let j=0;j<sides;j++){
   const a=phase+j*tau/sides,odd=j%2,radius=w*(1.+.093*cos(a*3.+phase)-.238*odd)*[1,.62,.094][k]
   xyz.push(radius*cos(a),y+h*([0,.285,1][k]+(k===0?.254*odd-.059*cos(a*2.):.009*odd)),radius*sin(a))
   tone.push((layer+1)/6,k*.5,odd)
  }
  for(let k=0;k<3;k++)for(let j=0;j<sides;j++){
   const p=start+k*sides+j,q=start+k*sides+(j+1)%sides
   if(k<2)idx.push(p,q,q+sides,p,q+sides,p+sides)
   else if(j>0&&j<sides-1)idx.push(start+2*sides,p,q)
  }
 }
 for(let j=0;j<5;j++)tier(j,.071+j*.163,.406-j*.031,.264-j*.037)
 attr(geo,'position',xyz,3);attr(geo,'band',tone,3);geo.setIndex(idx)
 geo.setAttribute('root',new T.InstancedBufferAttribute(new Float32Array(instances),4))
 geo.setAttribute('palette',new T.InstancedBufferAttribute(new Float32Array(colours),4))
 geo.instanceCount=instances.length/4
 const ridges=draw(geo,`
 attribute vec4 root,palette;attribute vec3 band;varying vec3 C,W;
 void main(){
  float a=palette.w,theta=a+.17*position.y;
  vec3 p=position;
  p.xz=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*p.xz*(1.+.19*sin(a));
  float shimmer=.052*sin(a*.81+time*.42);
  p.x+=p.y*p.y*(.053*sin(a*4.)+shimmer*.16);
  float sunward=dot(normalize(vec3(p.x,.096,p.z)),sun);
  W=root.xyz+p*root.w;
  C=palette.rgb*(.777+.13*band.x+.279*band.y+.082*band.z+.137*sunward);
  if(region==3.)C=mix(C,vec3(.79,.887,.984)+.102*sunward,smoothstep(.13,.52,band.y));
  float mist=smoothstep(11.,33.,length(W-cameraPosition));
  C=mix(C,region==4.?vec3(.19,.365,.458):vec3(.573,.759,.801),mist*.27);
  gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
 }`,`
 varying vec3 C,W;
 void main(){
  float fleck=noise(W.xz*2.+W.y*4.)-.5;
  gl_FragColor=vec4(atmosphere(light(C*(1.+.114*fleck)),W),1.);
 }`)
 ridges.frustumCulled=false
}
const bark=0x603342,wood=0xa75932,trim=0x692f2b,ivory=0xffdf9f,brass=0xffbd47
function trees(){
 const bark=0x514039
 for(let i=0;i<46;i++){
 let a=r(0,tau),R=r(13,24),x=R*cos(a),z=R*sin(a),y=H(x,z),h=r(2.5,6)
 if(z<0&&x>-12&&x<12||abs(x)<4)continue
 pole(v(x,y-.5,z),v(x+.2,y+h,z),h*.082,.08,bark)
 puff(x,y+h,z,h*.45,h*.44,h*.48,pick([0x72b94e,0x399057,0x549945,0x87c949]),.54)
 shade(x,z,h*.53,h*.48)
 }
 const X=-8.05,Z=4.15,Y=H(X,Z)
 let V=(x,y,z)=>v(x+X,y+Y,z+Z)
 curve([V(-.48,-.4,0),V(0,1.5,0),V(-.34,3.8,.2),V(.06,5.7,.18),V(-.72,8,0)],.58,.19,bark)
 for(let i=0;i<9;i++){
 let a=i*2.4
 curve([V(0,1,0),V(.74*cos(a),.24,.74*sin(a)),V(2*cos(a),-.19,2*sin(a))],.36,.024,bark)
 }
 for(let i=0;i<16;i++){
 let a=i*2.4,j=r(2.1,5),x=.714*j*cos(a),z=.8*j*sin(a),y=9.87-j*.405+r(-.4,.75)
 let b=curve([V(-.24,r(2,4),.1),V(x*.33,y-.97,z*.44),V(x*.75,y-.68,z*.75),V(x,y+.42,z)],.33,.04,0x594431)
 for(let l=0;l<4;l++){
 let t=l*.18+.44,p=b.getPoint(t),q=p.clone().add(v(r(-1.3,1.3),r(.49,1.64),r(-1.5,1.5)))
 pole(p,q,.105,.025,bark)
 let w=r(.91,1.56),h=r(.64,1.24)
 let pigment=pick([0x176f52,0x317e41,0x246645,0x518e31,0x146258])
 // Deep leaves at the threshold; backlit upper edges look into sunlight.
 const tint=mix(pigment,0x103955,clamp((7.75-q.y)*.205+(q.z-3.2)*.078,.09,.76))
 puff(q.x,q.y,q.z,w,h,1.46,tint,.86)
 geom(orchardLobe,q,v(w*.918,h,1.387),(_,n)=>mix(tint,n.y<.18?0x163f5e:0x609b25,abs(n.y)*.31),[.12,a,.19])
 if(l==3)for(let m=0;m<9;m++){
 let w=r(-.7,.7),u=r(-.52,.52),L=r(.5,2.25)
 for(let t=0;t<L;t+=.17)spray(q.x+w+.16*sin(t*2),q.y-t,q.z+u,.2*(1-t/L)+.075,col(m%3===1?0x246554:0x2c813a,r(.78,1.26)))
 }
 }
 }
 shade(-3,7,6,4,.34);shade(5,9,3.6,4.5,.33);shade(X,Z,2,2,.81);shade(X-1,Z+1,6,5,.64)
 for(let i=0;i<150;i++)shade(X+r(-5,5),Z+r(-3,6),r(.2,1.36),r(.3,1.12),.253)
}
function path(){
 // Skip stones so the winding grass path has pauses. Every footprint is
 // tangent to the local slope; the lakeside fork has its own lower run.
 const keep=seed;seed=42782
 function pave(X,Z,w,d,yaw){
  let y=H(X,Z),rz=Math.atan((H(X+.1,Z)-H(X-.1,Z))*5),rx=Math.atan((H(X,Z-.1)-H(X,Z+.1))*5)
  let tint=pick([0xf7dcb1,0xfce6bf,0xeaca9a,0xeee0b7,0xf5dab3])
  let profile=[[.017,-.137],[.827,-.064],[1,-.016],[.959,.037],[.741,.066],[.028,.074]].map(([x,y])=>new T.Vector2(x,y))
  let g=new T.LatheGeometry(profile,10),p=g.attributes.position
  for(let n=0;n<p.count;n++){
   let f=1+.067*sin(floor(n/6)*tau*.3+yaw*4)+.045*cos(floor(n/6)*tau*.2+yaw*3)
   p.setXYZ(n,p.getX(n)*f,p.getY(n),p.getZ(n)*f)
  }
  g.computeVertexNormals()
  geom(g,v(X,y-.006,Z),v(w,1,d),(_,b,k)=>mix(0xb48b70,tint,sm((k%6)/3.4)),[rx,yaw,rz,'ZXY'],1)
  shade(X-.023,Z+.013,w*1.31,d*1.42,.48)
 }
 for(let j=0;j<2;j++)for(let a=j?-4.5:-7;a<(j?4:21);a+=r(.686,1.086)){
  let x=j?-5.4+5.9*sm((a+2)/7):road(a)
  if(abs(a-7.33)<.42||j&&abs(a+1.55)<.87||a>-.81&&a<2.54||!j&&a>-5.94&&a<-3.07)continue
  let X=x+r(-.33,.4)
  pave(X,a,r(.32,.52),r(.223,.337),r(-.46,.46))
  if(r()<.26)pave(X+(X>x?-.64:.64),a+r(.03,.28),r(.161,.249),r(.156,.219),r(-.56,.56))
 }
 for(let [x,z,w] of [[-.014,7.34,.311],[.568,7.265,.228],[1.241,7.281,.363],[1.854,7.49,.21],[2.356,7.28,.25]])pave(x,z,w,.278,-.182)
 for(let i=0;i<216;i++){
  let z=r(-8,18),x=road(z)+r(-1.042,1.042),s=r(.018,.059)
  geom(pebble,v(x,H(x,z)+.016,z),v(s,s*.431,s*.822),pick([0xe2b587,0xffd9ad,0xf5dba7]),null,1)
 }
 seed=keep
}
const lamps=[]
function lamp(x,y,z,s=1){
 let pt=(h)=>v(x,y+h*s,z)
 if(place===5){
  // Paper lantern envelope with a soft floral cap and a tiny pendant.
  const wrap=(start,end,a,b,c,t=0)=>pole(pt(start),pt(end),a*s,b*s,c,16,t)
  const f=(h,w,d,c,t=0)=>orb(x,y+h*s,z,w*s,d*s,w*s,c,null,t)
  f(-.013,.211,.261,0xffeda4,2)
  for(let j=0;j<5;j++){
   let a=tau*j/5+.44
   let hub=(rad,h)=>v(x+s*rad*cos(a),y+h*s,z+s*rad*sin(a))
   curve([hub(.096,-.231),hub(.195,-.121),hub(.211,.013),hub(.164,.16)],.011*s,.007*s,0xe2a36c,7,5)
   geom(ball,hub(.141,.191),v(.105*s,.053*s,.154*s),j%2===0?0xdf6925:0xf39b20,[.386,PI/2-a,0,'YXZ'],9)
  }
  f(.223,.195,.078,0xd77b20,9);wrap(.244,.343,.146,.054,0x75ac6b)
  wrap(.334,.376,.056,.048,brass,5);wrap(-.26,-.218,.082,.137,0xf7b556,5)
  f(-.278,.092,.052,0xc86a56);f(-.364,.044,.062,brass,5)
  lamps.push([x,y,z,s])
  return
 }
 pole(pt(-.25),pt(.24),.14*s,.19*s,0xffe67b,8,2)
 for(let i=0;i<4;i++){
 let a=i*PI/2+.8
 pole(v(x+cos(a)*.14*s,y-.25*s,z+sin(a)*.14*s),v(x+cos(a)*.19*s,y+.24*s,z+sin(a)*.19*s),s*.018,s*.018,trim,5)
 }
 pole(pt(.24),pt(.4),.26*s,.06*s,trim,8);pole(pt(-.32),pt(-.23),.1*s,.2*s,wood,8);orb(x,y-.35*s,z,.055*s,.09*s,.055*s,brass)
 lamps.push([x,y,z,s])
}
// The cottage is built in three stages (shell, doorway, roof ironwork).
// Bake each one in the same local frame before joining it to the hillside.
// The stoop stays level, sculpture and roof tiles retain their normals,
// and no nearby flowers or portal props are transformed accidentally.
function hillHouseStart(){return [P.length,sprays.length,lamps.length]}
function hillHouseEnd([first,s,l]){
 const a=.792,b=.678,fx=x=>7.14+(x-6.75)*a,fy=y=>2.03+(y-2.03)*b
 for(let i=first;i<P.length;i+=3){
  P[i]=fx(P[i]);P[i+1]=fy(P[i+1])
  N[i+1]*=a/b
  const j=i/3*4+3
  if(C[j]<-3)C[j]=-10-fy(-C[j]-10)
 }
 for(let [list,index] of [[sprays,s],[lamps,l]])for(let j=index;j<list.length;j++){
  const q=list[j];q[0]=fx(q[0]);q[1]=fy(q[1]);q[3]*=a
 }
}
function cottage(){
 const shellFrame=hillHouseStart()
 const Y=2.03,trim=0x76432c,wood=0xc57a32,ivory=0xffeeb5
 const tiles=[0xc04119,0xdf521b,0xd35b13,0xd4490b,0xe76817]
 function window(x,y,z,s,door=false){
 let h=door?1.58:.78
 function round(w,d,c,t=0){
 box(x,y+h*s*.5,z+d,h*.0+2*w*s,h*s,.08,c,null,t)
 pole(v(x,y+h*s,z+d-.041),v(x,y+h*s,z+d+.041),w*s,w*s,c,24,t)
 }
 round(.61,.0,trim);round(.51,.05,ivory);round(.45,.10,door?0x38858e:0x49b8c0,4)
 if(door)for(let i=-3;i<4;i++)box(x+i*.117*s,y+.77*s,z+.15,.105*s,1.54*s,.056,i%2?0x1d6d69:0x248476,null,3)
 box(x,y+h*s,z+.16,1*s,.064*s,.05,ivory)
 box(x,y+(h+.43)*s*.5,z+.16,.063*s,(h+.46)*s,.05,ivory)
 if(door){
 orb(x+.26*s,y+.72*s,z+.24,.075,.074,.073,brass,null,5)
 for(let h of [.31,1.28]){
 box(x-.31*s,y+s*h,z+.186,.31*s,.064,.036,trim)
 for(let n of [-1,1])orb(x-(.31+.085*n)*s,y+s*h,z+.218,.023,.023,.023,brass)
 }
 for(let i=-1;i<2;i++)beam(v(x,y+h*s,z+.204),v(x+.46*s*sin(PI*i*.24),y+s*(h+.46*cos(PI*i*.24)),z+.204),.053,.037,wood)
 }
 else{
 box(x,y+.42*s,z+.18,.92*s,.05,.07,wood)
 box(x,y-.05,z+.14,1.32*s,.15,.38,wood)
 for(let j=0;j<22;j++)spray(x+r(-.53,.53)*s,y+r(-.24,.26),z+.3,r(.08,.2),j<14?0x679934:pick([0xf88625,gold,white]),j<14?5:2)
 }
 }
 // The gables wear two bending, scalloped layers over a plaster shell.
 // Geometry follows the curve right through to each upturned corner.
 function wing(x,z,w,d,h,peak){
  const y=Y+h,front=z+d*.5,back=z-d*.5,span=w*.5+.66
  const ridge=t=>y+peak+.22-(peak+.66)*(t+.123*sin(PI*t))+.177*t**8
  const plaster=0xffdf95
  box(x,Y+h*.5-.1,z,w,h+.2,d,plaster,null,9)
  box(x,Y+.13,z,w+.114,.28,d+.11,0xad8449)
  box(x,Y+.29,z,w+.168,.089,d+.131,0xffdeaa)
  const sh=new T.Shape(),end=w*.5/span
  sh.moveTo(-w/2,-.02)
  for(let k=-16;k<=16;k++)sh.lineTo(w*k/32,ridge(abs(k)*end/16)-y-.011)
  sh.lineTo(w/2,-.02);sh.closePath()
  geom(new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false}),v(x,y,back),unit,plaster,null,9)
  for(let side of [-1,1]){
   for(let j=0;j<3;j++)box(x+side*w*.5,Y+.486+j*.195,front-.069,.29+.103*(j%2),.152,.191,0xe89c4c)
   // Broad flat field under the shingled canopy.
   const base=new T.PlaneGeometry(1,1,26,1),bp=base.attributes.position
   for(let n=0;n<bp.count;n++){
    const u=.5+bp.getX(n)
    bp.setXYZ(n,x+side*u*span,ridge(u),z+bp.getY(n)*(d+.96))
   }
   base.computeVertexNormals();geom(base,v(),unit,0x8f4015)
   const rows=9,cols=Math.ceil((d+.9)/.55),width=(d+.9)/cols
   for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
    // Each tile is individually cupped and eased towards its lower lip.
    const g=new T.PlaneGeometry(1,1,5,3),p=g.attributes.position
    const paint=tiles[(j*3+k*7+floor(j*.32))%tiles.length]
    for(let l=0;l<p.count;l++){
     let s=p.getX(l)*2,t=.5-p.getY(l),o=1-s*s
     const u=(j+t*(1.12+.14*o)-.07)/rows
     const a=Math.atan2(ridge(u-.01)-ridge(u+.01),.02*span)
     const thick=.093+.043*o+.081*t
     p.setXYZ(l,x+side*(u*span+thick*sin(a)),ridge(u)+thick*cos(a),back-.45+(k+.5+s*.51)*width)
    }
    g.computeVertexNormals()
    geom(g,v(),unit,(_,n,k)=>mix(paint,0xffb175,.066+.116*(1-floor(k/6)/3)+.076*sin((k%6)*PI/5)),null,9)
   }
   for(const [z0,rad,offset,c] of [[front+.482,.174,-.011,0xc24216],[front+.563,.115,.011,0xed771e],[front+.586,.057,-.082,0xffe8b0],[back-.484,.151,.017,0xe7775d]]){
    let points=[]
    for(let j=0;j<=17;j++){
     const t=j/17
     points.push(v(x+side*span*t,ridge(t)+offset,z0))
    }
    curve(points,rad,rad,c,30,10)
   }
   const corner=x+side*span
   pole(v(corner,ridge(1),back-.45),v(corner,ridge(1),front+.44),.147,.154,0x873417,14)
   orb(corner,ridge(1),front+.49,.17,.159,.175,0xffad73)
  }
  pole(v(x,y+peak+.31,front+.598),v(x,y+peak+.31,back-.54),.195,.195,0xbe4015,18)
  orb(x,y+peak+.31,front+.65,.151,.15,.115,0xffcf67)
 }
 shade(6,-10,7,5,.93);shade(3,-9,5,4,.72)
 wing(7.65,-11.2,6.3,3.95,3.24,2.25)
 wing(6.75,-9.72,3.34,3,3.92,2.84)
 window(6.75,Y,-8.18,1.32,true);{
 // Keep the original hanging window-box sequence: later flower locations
 // share its seeded stream, so changing the carpentry must not reseed them.
 const x=6.75,y=Y+3.961,z=-8.18,s=.92
 box(x,y-.078,z+.174,1.49,.163,.341,wood,null,3)
 box(x,y-.016,z+.341,1.525,.053,.058,0xe7aa62)
 for(let j=0;j<22;j++)spray(x+r(-.596,.596)*s,y+r(-.26,.171),z+.352,r(.075,.157),j<14?0x679934:pick([0xf88625,gold,white]),j<14?5:2)
 }
 window(9.45,Y+1.02,-9.185,1.23)
 for(let j=0;j<3;j++)box(6.75,Y+.19-.1*j,-7.93+j*.31,2.36+j*.25,.21,.54,0xbe8d68)
 for(let i of [-1,1]){lamp(6.75+i*1.18,Y+2.18,-7.95,.86);box(6.75+i*1.18,Y+2.48,-8.04,.06,.08,.4,trim)}
 // Wind-bell tower. The pleats are modelled, not a texture: an opening
 // scallop, a wide peach rim, twelve strawberry-red lobes and a leaf crown.
 let x=4.53,z=-10.68
 let tower=(a,b,c,d,e,n=32,t=0)=>pole(v(x,Y+a,z),v(x,Y+b,z),c,d,e,n,t)
 tower(-.18,5.85,1.4,1.22,0xffe1a6,40,9)
 for(let y of [.38,3.03,5.68])tower(y,y+.185,1.433-y*.023,1.449-y*.023,0xb46e32)
 for(let j=0;j<8;j++){
  let a=tau*j/8
  for(let y of [1.64,4.26]){
   let rad=y>3?1.272:1.357
   let V=(s,b,t)=>v(x+sin(a)*t+s*cos(a),Y+y+b,z+cos(a)*t-s*sin(a))
   function pane(w,h,d,c,t=0){
    let q=V(0,-.118,d)
    box(q.x,q.y,q.z,w,h,.114,c,[0,a,0],t)
    pole(V(0,h*.5-.12,d-.058),V(0,h*.5-.12,d+.059),w*.5,w*.5,c,16,t)
   }
   pane(.764,1.09,rad,0xd77e58);pane(.659,.996,rad+.043,0xfff5ce);pane(.524,.895,rad+.101,0x559ba4,4)
   beam(V(0,-.571,rad+.172),V(0,.561,rad+.172),.041,.036,0xfff4d3)
   beam(V(-.264,.088,rad+.172),V(.264,.088,rad+.172),.041,.035,0xfff4d3)
   beam(V(-.428,-.675,rad+.068),V(.428,-.675,rad+.068),.162,.171,0xffd19d)
  }
 }
 tower(5.76,6.042,1.39,1.885,0xfaa977)
 tower(6.028,6.17,1.84,1.738,0xc25525)
 const lobes=12
 const skin=(t,a,o=0)=>{
  let seam=.5+.5*cos(a*lobes),r=1.789*sqrt(max(0,1-t**1.68))+.069+.09*seam*(1-t)+o
  return v(x+r*sin(a),Y+6.17+2.152*t-.212*seam*(1-t)**6,z+r*cos(a))
 }
 for(let j=0;j<lobes;j++){
  const g=new T.PlaneGeometry(1,1,8,16),p=g.attributes.position
  for(let k=0;k<p.count;k++){
   let pt=skin(p.getY(k)+.5,(j+p.getX(k))*tau/lobes)
   p.setXYZ(k,pt.x,pt.y,pt.z)
  }
  g.computeVertexNormals()
  geom(g,v(),unit,(_,n,k)=>{
   let s=sin((k%9)*PI/8),t=1-floor(k/9)/16
   return mix(j%2?0xc24110:0xd64504,0xff9619,.55*s*(.63+t*.37)+.143*t)
  },null,9)
  let trim=[]
  for(let k=-5;k<=5;k++)trim.push(skin(0,(j+k/10)*tau/lobes,.009))
  curve(trim,.063,.063,0xffcc88,12,7)
  const center=skin(.18,j*tau/lobes,.029)
  geom(ball,center,v(.057,.087,.06),0xffd699,[0,j*tau/lobes,0],9)
  if(j%2===0){
   const tip=skin(.933,j*tau/lobes,.046)
   const mid=v(x,Y+8.335,z).lerp(tip,.62)
   geom(ball,mid,v(.207,.116,.483),j%4?0x76c37b:0x53b285,[.305,j*tau/lobes,0,'YXZ'],9)
  }
 }
 tower(8.281,8.496,.338,.239,0x59ac7b,20)
 tower(8.492,8.583,.261,.23,0xffc760,20)
 tower(8.576,9.183,.139,.067,0x44a68c,18)
 for(let j of [-1,1])orb(x+j*.167,Y+8.882,z,.104,.31,.091,j>0?0x77c766:0x9ad061,-1===j?[0,-.25,.76]:[0,.25,-.76],9)
 tower(9.12,10.16,.053,.034,brass,9)
 orb(x,Y+9.28,z,.18,.22,.18,brass)
 let flag=new T.PlaneGeometry(1,1,17,5),p=flag.attributes.position
 for(let i=0;i<p.count;i++){
   const f=p.getX(i)+.5,t=p.getY(i)
   p.setXYZ(i,-f*1.57+.37*f**6*(1-abs(t*2)),t*.68-.19*f+.087*sin(5.86*f),0)
 }
 flag.computeVertexNormals()
 geom(flag,v(x,Y+9.84,z),unit,(a,b,i)=>col(i<18||i>=90?0xffd366:0xf35345),null,-1)
 for(let i=0;i<10;i++)box(9.45,Y+4.2+i*.26,-11,.62,.253,.62,i%2?wood:0xb6573b)
 box(9.45,Y+6.8,-11,.87,.23,.82,trim)
 hillHouseEnd(shellFrame)
 for(let i=0;i<23;i++){
 let a=i*2.4,x=7+cos(a)*r(4.8,8),z=-11+sin(a)*r(3,5)
 if(z>-10&&x>3&&x<11)continue
 let h=r(1.79,3.92)
 puff(x,H(x,z)+h*.31,z,.82,h*.468,.79,pick([0x99ce68,0x69bb7f,0x5bad86]),.77)
 }
}
function arch(){
 let X=-5.4,Z=-1.7,Y=H(X,Z)-.34
 function pt(t,m=0,d=0){let a=PI*(.5+t*.6);return v(X+cos(a)*(2.48+m),Y+1.42+sin(a)*(3.08+m),Z+d)}
 for(let j=0;j<5;j++){
 let A=[];for(let i=-24;i<=24;i++){
 let a=i*.376+j*tau/5;A.push(pt(i/24,.227*sin(a),.243*cos(a)))
 }
 curve(A,.191,.182,[0x397d42,0x58a52c,0x156743,0x82b433,0x297636][j],112,12)
 }
 for(let i=0;i<63;i++){
 let p=pt(r(-1,1),r(-.33,.45),r(-.27,.32))
 puff(p.x,p.y,p.z,.311,.292,.288,pick([0x70b527,0x279042,0x93bd2f]),.244)
 }
 for(let i=0;i<68;i++){
 let p=pt(r(-1,1),r(-.319,.343),r(.342,.492))
 spray(p.x,p.y,p.z,r(.087,.204),pick([0xffd949,cream,0xffcf4f,0xfff6c2,0xffdb64]),pick([0,2,4]))
 }
 for(let i=-2;i<=2;i++){
 let p=pt(i*.098,-.13,0),len=i==0?1.13:r(.4,.84)
 let q=p.clone();q.y-=len+.29;pole(p,q,.022,.021,wood,6);lamp(q.x,q.y,q.z,i==0?1.25:.65)
 }
 for(let j of [-1,1]){
 shade(X+j*2.5,Z,1.45,1.32,.89)
 let points=[]
 for(let i=0;i<=42;i++){let a=i*.174;points.push(v(X+j*(3.5-(1.23-i*.023)*cos(a)),Y+.88+(1.23-i*.023)*sin(a),Z))}
 curve(points,.289,.031,0x51b773,64,12)
 }
 shade(X-1,Z+1.2,4.25,1.45,.66)
}
function features(){
 const wood=0xcd8555,ivory=0xffedbf
 for(let [x,z,w,d,n] of [[3.55,5.91,1.39,-.53,3],[-3.55,5.36,-1.36,-.38,3],[2.48,-5.9,-1.46,-.28,4],[9.13,-6.2,1.52,.13,4],[-9.2,-4,-1.36,-.35,5]]){
 let prev
 for(let i=0;i<n;i++){
 let X=x+w*i,Z=z+d*i,p=v(X,H(X,Z)-.21,Z),q=p.clone();q.y+=i==0?1.5:r(1.39,1.64);q.x+=i==0?0:r(-.11,.11)
 pole(p,q,.13,.112,0xb36d2d,10,3)
 pole(q,q.clone().add(v(0,.09,0)),.153,.143,0xffbd59,8)
 pole(q.clone().add(v(0,.09,0)),q.clone().add(v(0,.181,0)),.138,.056,0x76432b,8)
 // A carmine heart finial marks the bend. Other stakes are
 // deliberately left as cut pegs; repeat the rhythm of rails, not jewelry.
 if(x===3.55&&i===1)for(let [S,color,Z] of [[.193,0x803e21,-.042],[.153,0xf04720,.028]]){
  const sh=new T.Shape()
  sh.moveTo(0,-.94);sh.bezierCurveTo(-2.09,.57,-.55,1.31,0,.57)
  sh.bezierCurveTo(.55,1.31,2.09,.57,0,-.94)
  geom(new T.ExtrudeGeometry(sh,{depth:.43,bevelEnabled:false,curveSegments:6}),v(q.x,q.y+.212,q.z+Z),v(S,S,S),color)
 }
 for(let a of [-.037,-.16])pole(q.clone().add(v(0,a,0)),q.clone().add(v(0,a+.036,0)),.12,.12,brass,8,5)
 shade(X,Z,.47,.49,.72);shade(X-.49,Z+.35,1.12,.19,.68,-.64);for(let l of [.34,.71])shade(X+w*.5-l,Z+d*.5+l*.66,1,.11,.42,Math.atan(d/w))
 if(prev)for(let y of [.55,1.13]){
 beam(prev.clone().add(v(0,y,0)),p.clone().add(v(0,y,0)),.158,.101,0xc8813a)
 beam(prev.clone().add(v(0,y+.048,.057)),p.clone().add(v(0,y+.048,.057)),.035,.021,0xf4bb68)
 for(let f of [.08,.92]){let n=prev.clone().lerp(p,f);geom(pebble,v(n.x,n.y+y,n.z+.06),v(.037,.037,.024),0x7d4229)}}
 prev=p
 }
 }
 for(let i=0;i<174;i++){
 let x=r(-16,16),z=r(-14,13)
 if(dist(x,z)<2.34||hypot(x,z-10)<4.4||hypot(x+4.8,z+1.6)<3.97||hypot(x+1.39,z-4.38)<1.22)continue
 let s=r(.19,.87),y=H(x,z)
 shade(x,z,s*1.64,s*1.34,.86)
 if(i%3)geom(pebble,v(x,y,z),v(s,s*r(.56,1.2),s*.78),pick([0xaac6ad,0xbbbea3,0xa2bdb8]),[0,r(0,5),r(-.35,.35)],1)
 else puff(x,y+.2,z,s,.76*s,s,pick([0x8ac84c,0xaac956,0x51ae77]))
 }
 let x=2.46,z=6.31,y=H(x,z)
 pole(v(x,y-.26,z),v(x+.08,y+1.88,z),.107,.09,wood,9)
 let shape=new T.Shape()
 shape.moveTo(-.81,.18);shape.lineTo(.41,.18);shape.lineTo(.41,.32);shape.lineTo(.86,0);shape.lineTo(.41,-.32);shape.lineTo(.41,-.18);shape.lineTo(-.81,-.18);shape.closePath()
 geom(new T.ExtrudeGeometry(shape,{depth:.118,bevelThickness:.022,bevelSize:.022,bevelSegments:2}),v(x,y+1.47,z+.086),unit,0xdc8745,[0,-.24,.09])
 for(let i=0;i<5;i++){let a=i*tau/5;orb(x+.06+.093*cos(a),y+1.46+.093*sin(a),z+.266,.081,.081,.047,ivory)}
 orb(x+.064,y+1.46,z+.324,.055,.055,.05,brass)
 for(let i of [-1,1])beam(v(x+.32,y+1.5+i*.1,z+.326),v(x+.51,y+1.5,z+.377),.04,.04,ivory)
 shade(x,z,.52,.51,.68)
 for(let [x,z] of [[-2.27,5.36],[2.48,-5.9],[9.13,-6.2]])lamp(x,H(x,z)+1.56,z,.94)
}
function details(){
 let restore=seed
 const trim=0xab6951,bark=0x553731,wood=0xb77e35
 function vine(path){
 let c=curve(path,.056,.02,0x3e752e)
 for(let j=0;j<72;j++){
 let p=c.getPoint(j/72),x=p.x+r(-.13,.13),y=p.y+r(-.13,.13)
 spray(x,y,p.z,.158,pick([0x87cd59,0x58af67,0x57bb6c]))
 if(j%6==0)spray(x,y,p.z+.105,r(.056,.134),pick([0xf0aa28,cream,gold]),0)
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
 // hanging bough and chimes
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
 ${mode==1?`p.y=mod(p.y+t*.113,7.);p.x+=cos(t*.4+a)*1.2;p.z+=sin(t*.5+a);s*=.165;`:mode==2?`p.y=mod(p.y-time*(.36+args.z*.27),9.);p.x+=sin(t*.62+a)*.72+p.y*.53;p.z+=cos(t*.46+args.z*32.);s*=.097;`:`s*=(region==5.?1.13:.65)+lampPhase*1.58;p+=normalize(cameraPosition-p)*.23;`}
 vec4 mv=viewMatrix*vec4(p,1.);
 gl_PointSize=clamp(scale*s/max(.15,-mv.z),1.,420.);
 gl_Position=projectionMatrix*mv;
 val=vec3(k,sin(t*2.+a),a+t*.92);
 }`,fragmentShader:gl+`
 varying vec3 val;void main(){
 vec2 p=2.*gl_PointCoord-1.;float d=length(p);
 ${mode==0?`gl_FragColor=vec4(1.,.59,.137,exp(-4.3*d)*(.08+lampPhase*.86)*(1.-smoothstep(.8,1.,d)));`:mode==1?`
 float sparkle=pow(max(0.,1.-abs(p.x*p.y)*38.),4.)*pow(max(0.,1.-d),2.);
 gl_FragColor=vec4(mix(vec3(1.,.86,.36),vec3(.39,.886,1.),dawn),(sparkle+exp(-4.3*d)*.8+1.-smoothstep(.0,.24,d))*val.x*(region==5.?.49+.35*night+.23*dusk:1.));
 `:`
 float t=val.z;p=mat2(cos(t),sin(t),-sin(t),cos(t))*p;p.x*=1.27+abs(val.y)*2.65;
 if(length(p)>.93)discard;
 gl_FragColor=vec4(light(mix(vec3(.63,.821,.369),vec3(1.,.937,.631),.64+.36*p.y)),.94);
 `}
 }`}))
 cloud.userData.airPoints=mode?n:0;cloud.material.uniforms.scale=pointScale;cloud.frustumCulled=false;cloud.renderOrder=5;scene.add(cloud)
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
// Original relief and motion for the walkable flower garden.  The placement
// stream for landscape, camera points and scene transitions must stay stable.
function meadowAtelier(){
 const keep=seed;seed=0x514d38
 const amber=0xffcc64,cream=0xfff3da,umber=0x704023,leaf=0x368c33
 const disk=(x,y,z,s,b,c,t=0)=>pole(v(x,y,z),v(x,y,z+b),s,s,c,32,t)
 const loop=(x,y,z,S,w,c,t=0,f=1)=>geom(new T.TorusGeometry(S,w,5,28),v(x,y,z),v(1,f,1),c,null,t)
 const bead=(x,y,z,s,c=amber,t=5)=>geom(pebble,v(x,y,z),v(s,s,s),c,null,t)
 const circ=(x,y,z,d,h,c,t=0,n=24)=>pole(v(x,y,z),v(x,y+h,z),d,d,c,n,t)
 // One curved rib and one fluted petal profile.  Their sides hold highlights
 // even at grazing angles and do not turn to face the camera.
 function blade(leaf){
  const g=new T.BufferGeometry(),A=[],K=[]
  let width=leaf?[.026,.45,.71,.57,.36,.015]:[.105,.336,.513,.539,.407,.121]
  for(let i=0;i<=5;i++)for(let k=-1;k<=1;k++){
   let u=i*.2
   A.push(k*width[i],u-(leaf?0:k===0&&i===5?.036:0),leaf?.21*sin(u*PI)+.13*(1-k*k)-.19*u*u:.226*u*u+.074*k*k*sin(u*PI)-.05*u)
   if(i!==0&&k!==-1){let a=i*3+k+1;K.push(a-4,a-3,a,a-4,a,a-1)}
  }
  attr(g,'position',A,3);g.setIndex(K);g.computeVertexNormals()
  return g
 }
 const pet=blade(false),sepal=blade(true)
 const putLeaf=(p,s,a,tint,tilt=0,yaw=0)=>geom(sepal,p,v(.61*s,s,s),(_,n,i)=>col(tint,.72+.049*floor(i/3)+(i%3===1?.176:0)),[tilt,yaw,a,'YXZ'],6)
 function bloom(p,s,c,spin=0,tilt=-.2,yaw=0,count=5){
  const q=new T.Quaternion().setFromEuler(new T.Euler(tilt,yaw,0,'YXZ'))
  for(let j=0;j<count;j++){
   let a=spin+j*tau/count
   let rot=q.clone().multiply(new T.Quaternion().setFromAxisAngle(v(0,0,1),a))
   geom(pet,p,v(s*4.81/count,s*(1+.045*sin(a*3)),s),(_,n,i)=>{
    let d=floor(i/3)/5
    return mix(0xf1714c,c,.135+.865*sm(d*1.414)).map(k=>k*(i%3===0?.96:1.085)+d*.055)
   },rot,7)
  }
  let h=p.clone().add(v(0,0,.136*s).applyQuaternion(q))
  geom(pebble,h,v(s*.23,s*.23,s*.136),0xffbe36,q,7)
  if(s>.205)for(let j=0;j<6;j++){
   let a=spin+j*tau/6,n=v(.21*s*cos(a),.21*s*sin(a),.16*s).applyQuaternion(q).add(p)
   bead(n.x,n.y,n.z,s*.057,0xffef85,7)
  }
 }
 function scroll(points,base=.045,tip=.021,c=amber){
  return curve(points,base,tip,c,14,5)
 }
 const facadeFrame=hillHouseStart()
 // The circular upper window is a layered stained-glass rosette. The
 // projecting sill and curled eaves stay readable from the lowest path.
 const X=6.75,Y=2.03,CY=6.81
 for(let [rad,z,d,h,t] of [[.815,-8.204,.104,umber,0],[.736,-8.10,.061,0xe9a56a,0],[.651,-8.04,.041,0xb86654,0],[.58,-7.998,.026,0x279a9c,4]])disk(X,CY,z,rad,d,h,t)
 loop(X,CY,-8.016,.697,.036,0xffda77,5)
 loop(X,CY,-7.967,.576,.037,cream)
 for(let j=0;j<8;j++){
  let a=j*PI/4,b=a+PI/8
  let A=v(X+sin(a)*.052,CY+cos(a)*.052,-7.914),B=v(X+sin(a)*.555,CY+cos(a)*.555,-7.914)
  beam(A,B,j%2?.031:.068,.074,0xa25b1c)
  geom(pet,v(X,CY,-7.958),v(.29,.52,.095),j%2?0xd07423:0xb6dc85,[0,0,-b],4)
  bead(X+sin(b)*.694,CY+cos(b)*.694,-7.963,.035,cream)
 }
 disk(X,CY,-7.917,.167,.049,0xbe7650);loop(X,CY,-7.857,.154,.022,amber,5)
 bloom(v(X,CY,-7.846),.156,0xffdd73,.55,0,0,6)
 for(let j of [-1,1]){
  const U=(a,b,z=-7.69)=>v(X+j*a,b,z)
  scroll([U(2.236,5.715),U(2.52,5.55),U(2.635,5.694),U(2.55,5.817),U(2.418,5.786),U(2.42,5.688)],.106,.027,0xb86329)
  scroll([U(2.223,5.721,-7.564),U(2.512,5.55,-7.566),U(2.591,5.706,-7.566),U(2.5,5.788,-7.566),U(2.43,5.716,-7.566)],.034,.017,cream)
  scroll([U(.144,8.503),U(.432,7.86),U(.604,7.617),U(.74,7.7),U(.62,7.765)],.051,.028,0xeebc65)

  // Inlaid wood pilasters and the little entrance fanlight.
  const px=X+1.51*j
  box(px,3.729,-8.068,.255,3.164,.214,0x955329,null,3)
  box(px,3.74,-7.94,.056,2.72,.033,0xde9741)
  for(let [h,c,w] of [[2.29,0xc9846a,.421],[2.467,0xf3b97e,.383],[5.06,0xffc076,.315],[5.217,0xca7858,.364]])box(px,h,-8.072,w,.143,.361,c)
  for(let h of [2.65,3.18,4.76])bead(px,h,-7.901,.041)
  scroll([U(.85,2.398,-8.009),U(.86,4.224,-8.009),U(.645,4.691,-8.009),U(.238,4.936,-8.009)],.065,.044,0xdfac68)
  for(let [a,h] of [[1.097,2.643],[1.233,2.761],[1.02,3.328],[1.303,4.838],[.966,4.999]]){
    box(X+j*a,h,-8.181,.213,.106,.064,0xd49269)
  }
  // Brass curved mounting arm connecting each original light to the wall.
  scroll([U(1.358,4.624,-8.18),U(1.353,4.72,-7.957),U(1.214,4.68,-7.92),U(1.18,4.545,-7.92)],.035,.029,0x7c4237)
  for(let [f,h,c] of [[.61,2.459,0xffd181],[.73,2.395,0x8a4d3f]])box(X+j*f,h,-7.961,.055,.298,.097,c)
  // Rounded shutters either side of the rose window.
  for(let k=0;k<6;k++){
   let h=6.487+.108*k
   box(X+j*.857,h,-8.113,.265,.101,.071,k%2?0x55a968:0x27755e,[.17,0,0])
  }
  for(let k of [.752,.95])box(X+j*k,6.751,-8.049,.055,.715,.078,0xd8996d)
 }
 // A letter slot and a door knocker, deliberately modeled above the wood.
 box(X,2.636,-7.956,.389,.102,.065,0xf4a447)
 box(X,2.634,-7.917,.305,.045,.017,0x502738)
 for(let j of [-1,1])bead(X+j*.167,2.636,-7.892,.014)
 disk(7.094,2.979,-7.974,.138,.035,umber)
 loop(7.094,2.918,-7.831,.103,.022,brass,5,1.26)
 for(let i=-3;i<=3;i++){
  let x=X+i*.154
  box(x,2.487,-7.997,.013,.305,.017,0xacddbc)
  bead(x,3.957,-7.986,.021,0xf1be73)
 }
 // Recessed panels mask the illuminated fan above the boarded door.
 for(let j of [-1,1]){
  box(X+j*.569,Y+1.181,-8.016,.126,1.848,.082,0x134c49,null,3)
  box(X+j*.846,Y+.483,-8.036,.182,.291,.183,0x9b5a43,null,3)
  box(X+j*.846,Y+.641,-8.026,.216,.058,.191,0xeabd72)
 }
 for(let j=0;j<3;j++){
  let y=Y+.19-.1*j,z=-7.93+j*.31
  box(X,y+.106,z,2.395+j*.25,.051,.532,0xe4b58e)
  box(X,y+.061,z+.267,2.355+j*.25,.053,.042,0x955336)
  for(let k=-2;k<=2;k++)box(X+(k+j*.35)*.457,y+.131,z,.014,.009,.52,0xb27a61)
 }
 // Short living roof with bell flowers in pots at the threshold.
 for(let j of [-1,1]){
   const x=X+j*1.592,z=-7.407,y=H(x,z)-.046
   pole(v(x,y,z),v(x,y+.526,z),.221,.34,0xbb5a43,13)
   circ(x,y+.457,z,.367,.126,0xe58d5e,0,13);circ(x,y+.582,z,.314,.018,0x5a342e,0,13)
   circ(x,y+.252,z,.288,.058,amber,5,13)
   for(let i=0;i<14;i++){
    let a=2.4*i
    putLeaf(v(x+.13*sin(a),y+.6,z+.131*cos(a)),r(.198,.444),a,0x74ac39,-.54+.4*sin(a),.57*sin(a))
   }
   for(let k=0;k<5;k++){
    let a=k*2.4,b=v(x+.24*sin(a),y+.85+.13*cos(2*a),z+.25*cos(a))
    pole(v(x,y+.56,z),b,.012,.009,0x4e8d42,4)
    bloom(b,.141,[0xf05722,0xffd052,0xffeee1][k%3],a,-.42,.57*sin(a))
   }
 }
 // Enameled collar and carved brackets beneath the bell roof.
 const tx=4.53,tz=-10.68
 for(let [y,w,h,c,t] of [[5.52,1.347,.111,0x68b999,0],[5.652,1.43,.062,amber,5],[5.991,1.911,.045,0xf0a05b,0],[3.02,1.43,.072,0xfcb75c,5],[3.191,1.394,.133,0x52b699,0]])circ(tx,Y+y,tz,w,h,c,t,36)
 for(let i=0;i<26;i++){
  let a=tau*i/26
  let u=(s,y)=>v(tx+s*sin(a),Y+y,tz+s*cos(a)),p=u(1.687,5.78)
  beam(u(1.235,5.428),p,.123,.14,0xd68d5b)
  bead(p.x,p.y,p.z,.061,0xffcb74)

 }
 for(let x of [9.107,9.793])for(let j=0;j<4;j++)box(x,Y+5.11+j*.41,-10.68,.101,.079,.12,0xffc172)
 // A warm band at the base of the hearth pot.
 circ(9.45,Y+6.93,-11,.428,.156,0xdf8b6a,0,10)
 circ(9.45,Y+7.06,-11,.465,.079,0xf6ac6d,0,10)
 circ(9.45,Y+7.135,-11,.363,.012,0x442739,0,10)
 hillHouseEnd(facadeFrame)
 // Almost-wild portal. Closed-back blossoms and leaf fans are arranged on
 // both faces, framing the gate even after walking through it and looking back.
 const ey=H(-5.4,-1.7)-.34
 const archPt=(u,o,d)=>{let a=PI*(.5+.6*u);return v(-5.4+(2.48+o)*cos(a),ey+1.42+(3.08+o)*sin(a),-1.7+d)}
 for(let back of [false,true]){
  let side=back?-1:1,n=back?11:18
  for(let j=0;j<n;j++){
   let u=(j+.39)/n*2-1,h=.286*sin(8.38*PI*u),p=archPt(u,h,.412*side)
   let a=1.85*u,tint=pick([0xffc34c,0xffd841,0xfff6be,0xffaa78,0xffdf83])
   for(let k of [-1,1]){
    let t=p.clone();t.z-=.23*side
    putLeaf(t,r(.344,.532),a+k*(1.89+.33*cos(j)),pick([0x30a976,0x9ed444,0x65bb58]),-.38+.51*k,.21*cos(j)+(back?PI:0))
   }
   bloom(p,r(.093,.183),tint,r(0,tau),r(-.343,.31),.432*sin(2.32*j)+(back?PI:0),j%4?5:7)
  }
 }
 for(let sign of [-1,1]){
   // Delicate arch curls and climbing side shoots rising from the root loops.
   const A=(u,y,z=0)=>v(-5.4+u*sign,ey+y,-1.7+z)
   const small=scroll([A(2.27,1,.37),A(3.15,2.13,.25),A(4.18,2.02,.167),A(4.24,1.36,.082),A(3.55,1.39,.137),A(3.812,1.743,.144)],.106,.024,0x599739)
   for(let j=0;j<18;j++){
    let t=j/18,a=sign*(2.58*t-(j%2?.72:2.53))
    let p=small.getPoint(t);p.z+=.029
    putLeaf(p,r(.237,.478),a,pick([leaf,0x88b936,0x34844e]),r(-.62,.28),r(-.33,.35))
    if(j%4===1)bloom(p.clone().add(v(0,.021,.08)),r(.108,.162),pick([gold,cream,0xff8228]),j*1.13,-.21,sign*.24)
   }
   // Follow the actual outer coiled root with blades and tendrils. The
   // entrance stays clear while the sides gain detail at arm’s length.
   for(let j=0;j<15;j++){
    const u=.43+j*.276,k=u/.174,R=1.23-k*.023
    let p=A(3.5-R*cos(u),.88+R*sin(u),.142)
    putLeaf(p,.249+.071*cos(j*2.31),sign*(u*1.017+(j%2?.42:2.954)),j%2?0x5c9b3e:0x78b443,-.22,.12)
    if(j%3===1)bloom(p.clone().add(v(0,.03,.067)),.113+.032*cos(j*1.63),j%2?0xff9237:0xffe992,j*1.36,-.27,.22*sign)
   }
   // Pearl-like droplets carried by a low strand just beneath the arch.
   let row=[]
   for(let j=0;j<=18;j++){
    let t=j/18,p=archPt(sign*(.094+.312*t),-.631-.243*sin(t*PI),-.233)
    row.push(p)
    if(j%2===1)bead(p.x,p.y,p.z,j%4===1?.032:.023,cream)
   }
   scroll(row,.014,.011,0x8d5f3b)
   // A drooping flower stem near the upper corners, never across the opening.
   for(let k=0;k<5;k++){
    let p=archPt(sign*(.286+.065*k),r(-.46,-.22),r(.23,.53)),L=r(.358,.854)
    let q=scroll([p,p.clone().add(v(.042*sign,-.389*L,.04)),p.clone().add(v(.088*sign,-L,.09))],.013,.005,0x4d8030)
    for(let j=1;j<=5;j++){
      let h=q.getPoint(j/5),s=.165*(1-j*.113)
      putLeaf(h,s,j%2?2.52:3.72,0x6eba57,.42)
      if(j%2===1)bloom(h,s*.861,pick([gold,blue,cream]),j*.55,.303,sign*.47)
    }
   }
 }
 // Shade is the entrance to the clearing. The silhouette is drawn by
 // individual ribbed leaves, not a pink cloud pasted over the corner.
 function frond(p,q,w,lift,colour,turn=0){
  const g=new T.PlaneGeometry(1,1,4,12),xyz=g.attributes.position,paints=[]
  const axis=q.clone().sub(p),side=axis.clone().cross(v(0,0,1)).normalize()
  side.applyAxisAngle(axis.clone().normalize(),turn)
  const middle=[]
  for(let j=0;j<=12;j++){
   const t=j/12,bow=sin(PI*t),hook=.27*sin(2.4*PI*t)
   const vein=p.clone().addScaledVector(axis,t)
   vein.y+=lift*(bow+hook)
   vein.z+=w*(.284*bow+.175*t)
   vein.x+=.082*w*sin(t*tau)
   middle.push(vein)
   for(let k=-2;k<=2;k++){
    const f=.5*k,s=.025+pow(max(.0001,bow),.732)*(1.09-.222*t)
    const here=vein.clone().addScaledVector(side,f*s*w)
    here.z+=w*s*(.09-.4*f*f);here.y+=f*f*.061*sin(2*tau*t)
    xyz.setXYZ(j*5+k+2,here.x,here.y,here.z)
    let c=mix(colour,0x9abc45,.029+.257*t*t)
    paints.push(col(c,k===0?1.237:k<0?.837:1.088))
   }
  }
  g.computeVertexNormals()
  geom(g,v(),unit,(_,n,i)=>paints[i],null,6)
  if(w>.212)curve(middle,max(.013,w*.044),.004,mix(colour,0x99c33c,.28),10,5)
 }
 for(let side of [-1,1]){
  for(let [cx,cz,s] of [[4.831,7.94,1.061],[4.108,8.897,.622],[3.01,9.072,.436],[6.22,4.17,.661]]){
   const b=v(side*cx,H(side*cx,cz)-.118,cz)
   for(let k=0;k<10;k++){
    let a=tau*k/10+.26,dx=sin(a)*(1.333+.45*cos(k+.3)),dz=cos(a)*1.021
    const lift=dx*side<-.16&&cz>7?.31:.8
    const tip=b.clone().add(v(dx,.37+lift*abs(cos(k*1.47))+.179*sin(k),dz).multiplyScalar(s))
    frond(b,tip,s*(.183+.14*abs(cos(2.5*k))),s*(.239+.12*sin(4.2*k)),[0x105756,0x15645a,0x1d8641,0x347b28][k%4],k*.416)
   }
   shade(b.x,b.z,1.081*s,.813*s,.65)
  }
 }
 // High, loose sprays frame the view from the path; clear the walking arc
 // between the tree hollow and the gate.
 const arching=scroll([[-8.019,4.732,4.192],[-6.637,6.509,5.128],[-4.766,6.278,5.728],[-3.339,5.88,5.632],[-2.424,5.642,5.398]],.434,.038,0x38322b)
 for(let j=0;j<21;j++){
  const k=j/21,a=j*2.4,p=arching.getPoint(k),d=1.131-.34*k
  frond(p,p.clone().add(v(d*.815*cos(a)+.486,-d*(.52+.51*sin(a)),.51*cos(a+.52))),d*.409,.124,[0x104854,0x175733,0x216d3b,0x113f48][j%4],.391*sin(a))
  if(j===6||j===11||j===16){
   let l=j===6?1.322:j===11?1.16:.817,m=[]
   for(let k=0;k<=16;k++)m.push(p.clone().add(v(.123*sin(k*.181),-l*k/16,.285*sin(k*.147))))
   curve(m,.036,.011,0x18482a,17,6)
   for(let t=2;t<=16;t+=2){
    let s=t%4?1:-1,f=m[t]
    frond(f,f.clone().add(v(.262*s,-.227,.05)),.133,.049,t%4?0x2b743b:0x4d8e2a)
    if(t===14)bloom(f,.128,0xffc42f,t,.024)
   }
  }
 }
 for(let j of [-1,1])for(let i=0;i<4;i++){
  const p=archPt(j*(.321+i*.082),.16,.214)
  frond(p,p.clone().add(v(-j*(.412-i*.091),.639-.077*i,.025)),.184,.071,i%2?0x62a52a:0x468830,-j*.142)
  if(i===2)bloom(p.clone().add(v(.03,.09,.303)),.246,0xffd849,-.139,-.02,.211,7)
 }
 // A spring tendril opens over the arch. Follow its actual curve with leaves
 // and little nectar buds: no camera-facing flowers drifting off the stems.
 for(let side of [-1,1]){
  const root=archPt(side*.225,.124,.23),branch=[root]
  for(let j=0;j<=34;j++){
   const a=PI*(-.577+j*.063),r=.488-j*.0116
   branch.push(root.clone().add(v(side*(.13+r*cos(a)),.36+r*sin(a),.15*j/34)))
  }
  const coil=curve(branch,.094,.018,side<0?0x47bc78:0x39a673,47,8)
  for(let j=0;j<6;j++){
   let p=coil.getPoint(.076+.115*j)
   putLeaf(p,.255-.022*j,side*(j%2?1.03:-.86),j%2?0x79cc5a:0xa5d951,-.245,.072)
   if(j%3===2)bloom(p.clone().add(v(0,.061,.043)),.094,0xffdc54,.2,-.24)
  }
 }
 for(let j=-6;j<=6;j++){
  let point=archPt(j*.127,.212*cos(j*2.61),.404)
  const guard=point.clone().add(v(.036,.043,-.117))
  for(let k of [-1,1])putLeaf(guard,.46+.16*sin(j*1.92+k),.218*j+1.02*k,k===1?0x81d457:0x56be83,-.56,.136*k)
  if(j%4===0){
   let w=j===0?.307:.249
   bloom(point,w,0xffd455,j*.118,-.213,.343*sin(j*.618),6)
  }
 }
 const joineryFrame=hillHouseStart()
 // Gable stock and a projecting bird ledge break up the blank plaster
 // triangle at the head of the slope. The rounded heel of each joist enters
 // the masonry; no ornamental curls hovering in front of the frame.
 for(let side of [-1,1]){
  let braces=[]
  for(let i=0;i<13;i++){
   const u=(i/12)*.958
   const h=9.01-3.5*(u+.123*sin(PI*u))+.177*u**8
   braces.push(v(X+side*2.33*u,h-.175,-7.951))
  }
  scroll(braces,.134,.104,0x683623)
  for(let i=0;i<6;i++){
   let h=i/6,base=braces[2*i+1]
   box(base.x,base.y+.01,-7.883,.171,.214,.528,0x834426,[0,0,side*(.42+.19*h)],3)
   bead(base.x,base.y+.01,-7.614,.035,0xe89f28,5)
  }
  let j=X+side*.836
  box(j,5.927,-8.103,.251,.183,.462,0x80512b,null,3)
  beam(v(j,5.5,-8.156),v(j,5.907,-7.788),.121,.144,0x9c5e27)
  box(j,5.652,-8.116,.133,.445,.131,0x875027,null,3)
  for(let h of [2.384,3.836,5.394]){
   let pillar=X+1.508*side
   box(pillar,h,-8.092,.364,.127,.321,0x814627,null,3)
   box(pillar,h+.102,-8.092,.339,.049,.309,0xe4a141)
  }
 }
 box(X,5.89,-8.097,2.107,.119,.427,0x754123,null,3)
 // A scalloped shadow below a broad clay cap; every flying rafter has
 // a copper rivet, visible from the two sides of the tower.
 for(let k=0;k<16;k++){
  const a=k*tau/16,T=(r,h)=>v(tx+r*sin(a),h,tz+r*cos(a))
  const low=T(1.236,7.187),high=T(1.68,7.783)
  beam(low,high,.147,.203,0x64351c)
  geom(pebble,T(1.744,7.721),v(.076,.069,.056),0xe2a52a,[0,a,0],5)
  if(k%2===1){
   const link=[]
   for(let j=-6;j<=6;j++){
    const b=a+j*.033
    link.push(v(tx+1.37*sin(b),7.346+.173*(j/6)**2,tz+1.37*cos(b)))
   }
   scroll(link,.062,.062,0x743c21)
  }
 }
 circ(tx,7.65,tz,1.519,.144,0x7d4122,3,48)
 circ(tx,7.792,tz,1.762,.077,0x904420,3,48)
 // A lower timber water table runs around the bell house at child height.
 for(let side of [-1,1]){
  let x=6.75+1.659*side
  box(x,2.647,-8.564,.126,.118,.772,0x8b4e21,null,3)
 }
 box(9.701,2.642,-9.119,2.258,.106,.159,0x87491a,null,3)
 for(let h of [2.598,5.01])circ(tx,h,tz,h>4?1.438:1.487,.064,0x734634,3,36)
 hillHouseEnd(joineryFrame)
 // Carry the eye from the old tree towards the bell roof. An overhead
 // vine descends again into the far embankment so it is grounded in reverse.
 const rope=[
  [-8.17,6.55,4.31],[-6.21,6.67,4.79],[-4.39,6.45,4.98],
  [-1.99,6.41,5.35],[.124,6.826,5.65],[2.185,7.33,5.83],
  [5.51,7.98,6.24],[8.242,7.957,6.71],[9.736,6.344,6.935],
  [10.25,3.247,7.112],[10.34,H(10.34,7.178)-.12,7.178]
 ]
 const trellis=curve(rope,.082,.139,0x219048,93,12)
 let companion=[]
 for(let k=0;k<=94;k++){
  const t=k/94,spin=k*.486,p=trellis.getPoint(t),q=trellis.getTangent(t)
  const left=q.clone().cross(v(0,0,1)).normalize()
  p.addScaledVector(left,.192*sin(spin)+.183*abs(sin(spin*.551)))
  p.z+=.191*cos(spin)
  companion.push(p)
  if(k%3!==0||k<6)continue
  const side=k%2?1:-1
  let ang=side*(1.744+.544*cos(k*2.3))
  putLeaf(p,.26+.131*sin(k*1.61),ang,side>0?0x359656:0x428236,-.21,side*.48)
  if(k%12===0)bloom(p,.101,k%24?0xffdf72:cream,k*.071,-.184,side*.23)
 }
 curve(companion,.041,.095,0x357038,148,8)
 const crook=trellis.getPoint(.387),flower=crook.clone().add(v(-.087,-.431,.113))
 scroll([crook,crook.clone().add(v(.013,-.28,.089)),flower],.044,.029,0x68b965)
 putLeaf(flower,.57,-.914,0x65bf6b,-.17,-.068)
 putLeaf(flower,.455,.742,0xaece59,-.456,.324)
 bloom(flower,.441,0xffce33,.243,.139,-.411,6)
 bloom(flower.clone().add(v(0,-.039,.044)),.317,0xffe678,-.258,.274,-.376,6)
 for(let k=0;k<5;k++){
  let n=tau*k/5,q=flower.clone().add(v(.109*cos(n)-.084,.109*sin(n)-.078,.149))
  pole(flower,q,.009,.012,0xf2ae40,5);bead(q.x,q.y,q.z,.032,0xf69136,7)
 }
 // Dainty articulated chimes. Moving vertices share a hanging height and
 // phase so their little caps, clappers and gilded vanes stay linked.
 function bell(x,y,z,s,tint,drop=.42){
   const mark=-10-y
   const B=h=>v(x,y-h*s,z)
   const segment=(a,b,m,n,c)=>pole(B(a),B(b),s*m,s*n,c,10,mark)
   segment(0,drop,.009,.008,0x623834)
   segment(drop,drop+.081,.032,.044,0xffd456)
   segment(drop+.08,drop+.16,.064,.119,tint)
   segment(drop+.155,drop+.288,.116,.151,tint)
   segment(drop+.279,drop+.311,.161,.156,0xffc452)
   segment(drop+.31,drop+.417,.012,.012,0xcc7636)
   bead(x,y-(drop+.405)*s,z,.038*s,0xffc96b,mark)
   segment(drop+.437,drop+.535,.021,.012,0x895132)
   // enamel wind sail
   const rect=new T.PlaneGeometry(.099*s,.22*s,2,4)
   geom(rect,B(drop+.626),unit,0x70cdca,[.043,.23,.062],mark)
   geom(pebble,v(x,y-(drop+.593)*s,z+.012*s),v(.027*s,.038*s,.01*s),0xffe37f,null,mark)
 }
 for(let [x,y,z,s] of lamps){
   if(z>3.9&&x<-4.28 || abs(z+1.7)<.35){
    let q=y-.414*s
    if(abs(z+1.7)<.35){
     let w=s>.85?.72:.51
     bell(x,q,z,w,s>.85?0xa03928:0x31918e,.17)
    }else bell(x,q,z,.88,0xa64835,.15)
   }
 }
 for(let j of [-1,1]){
   let x=6.75+2.199*j
   pole(v(x,5.584,-7.742),v(x,5.289,-7.742),.017,.016,umber,6)
   for(let k of [-1,0,1])bell(x+k*.203,5.404-.026*k*j,-7.727,.696,k?0x369d91:0xbd5235,k?.324:.62)
   beam(v(x-.231,5.4,-7.742),v(x+.231,5.4,-7.742),.054,.063,0x9b4533)
 }
 // Fluted bark with an inset knot hollow on the old tree.
 const bx=-8.05,bz=4.15,by=H(bx,bz)
 const trunk=new T.PlaneGeometry(1,1,62,32),tp=trunk.attributes.position,tc=[]
 for(let i=0;i<tp.count;i++){
  let a=tp.getX(i)*tau,f=tp.getY(i)+.5,y=-.42+f*5.168
  let spiral=.064*sin(7*a+y*1.56)+.04*sin(12*a-y)+.024*sin(18*a+y*1.74)
  let rad=1.063-.123*y+.525*(1-sm(y/1.24))+spiral
  let t=hypot((a+.212)/.529,(y-1.49)/.77)
  rad+=.139*exp(-28*(t-1)**2)-.233*(1-sm((t-.556)/.45))
  tp.setXYZ(i,sin(a)*rad-.195*sm((y-1.43)/1.92),y,cos(a)*rad+.158*sm((y-1.438)/2.35))
  tc.push(mix(0x181d36,0x574036,sm((t-.637)/.461)).map(c=>c*(.966+spiral*1.2+.023*sin(y*11+a*3.2))))
 }
 trunk.computeVertexNormals()
 geom(trunk,v(bx,by,bz),unit,(_,n,i)=>tc[i],null,8)
 for(let j=0;j<14;j++){
   let a=j*tau/14+.16
   let points=[]
   for(let k=0;k<=5;k++){
    let t=k/5,l=a+.172*sin(t*3.93+j*.632),f=1.65-1.241*sqrt(t)
    points.push(v(bx-.16*t+f*sin(l),by-.21+t*(2.475+.923*cos(j)),bz+f*cos(l)))
   }
   if(abs(a-PI)>.38&&abs(a-.16)>.717&&a<5.31)scroll(points,.136,.029,j%2?0x574030:0x4c3930)
 }
 // An old hollow has a lip of sapwood, climbing trifoliate leaves and
 // sunlit shelf fungi rather than an ellipse pasted onto the trunk.
 function barkPt(a,y,lift=0){
   const rad=1.063-.123*y+.525*(1-sm(y/1.24))+.064*sin(7*a+y*1.56)+.04*sin(12*a-y)+.024*sin(18*a+y*1.74)
   const t=hypot((a+.212)/.529,(y-1.49)/.77),d=rad+.139*exp(-28*(t-1)**2)-.233*(1-sm((t-.556)/.45))+lift
   return v(bx+sin(a)*d-.195*sm((y-1.43)/1.92),by+y,bz+cos(a)*d+.158*sm((y-1.438)/2.35))
 }
 for(let j of [-1,1]){
   const contour=[]
   for(let i=0;i<=27;i++){
    let a=PI*i/27
    contour.push(barkPt(-.212+j*.511*sin(a),1.49+.751*cos(a),-.003))
   }
   curve(contour,.029,.056,j<0?0x744933:0x925f36,26,6)
   let vine=[]
   for(let i=0;i<=35;i++){
    let h=.32+i*(j<0?.084:.101),u=-.109+j*(.813+.18*sin(h*2.54+1.91))
    let p=barkPt(u,h,.018)
    vine.push(p)
    if(i%2===0){
     let L=.145+.073*sin(i*.74+j)
     for(let f of [-1,1])putLeaf(p,L,2.41*f+j*.24,0x80ae3f,i*.016,u)
     if(i%6===0)bloom(p.clone().add(v(.031*j,.012,.036)),.073,0xeefaba,2.41*i,-.12,u)
    }
   }
   curve(vine,.034,.011,0x568236,27,5)
 }
 for(let [a,y,s] of [[.29,.84,.196],[.47,1.043,.122],[-.681,.433,.146],[.022,.623,.076],[-.99,2.206,.085]]){
   let p=barkPt(a,y)
   orb(p.x,p.y,p.z,s,.31*s,.79*s,0xe6a668)
   orb(p.x,p.y+.021,p.z,.964*s,.319*s,.77*s,0xce6436)
 }
 // Flowering bough sprays, extending across the underside of the canopy.
 let bough=scroll([[-8.119,3.148,4.477],[-7.487,3.86,4.968],[-6.725,4.974,5.3],[-5.466,5.344,5.604]],.181,.031,0x46372c)
 for(let i=0;i<10;i++){
   let p=bough.getPoint(.41+.057*i),a=(i%2?-1:1),q=p.clone().add(v(.17*a,.026+i*.018,.23+.238*sin(i)))
   pole(p,q,.023,.008,0x46372c,5)
   for(let k=0;k<4;k++){
    let t=q.clone().add(v(.148*cos(k*1.663),.127*sin(k*1.663),.076*sin(k)))
    bloom(t,r(.079,.144),pick([0xffd353,0xfff5bf,0x98dbc5]),r(0,tau),r(-.24,.87),r(-.9,.72))
   }
   putLeaf(q,.26,i*.89,0x85b451,-.27)
   if(i===3||i===7)bell(p.x,p.y,p.z,.85,0x3b9491,1.36)
 }
 // A blue enamel lake token on the original fork sign. Its sail and little
 // breaking waves show where the flower sign leads without overlay text.
 const sx=2.46,sz=6.31,sy=H(sx,sz)
 const S=(a,b,d)=>v(sx+a-.063*(b-1.47),sy+b+.073*a,sz+d+.24*a)
 for(let j of [-1,1]){
  beam(S(-.743,1.47+j*.128,.234),S(.424,1.47+j*.128,.234),.024,.018,0xffcc70)
  beam(S(.424,1.47+j*.248,.234),S(.762,1.47,.234),.024,.018,0xffcc70)
  bead(...S(-.694,1.47+j*.068,.25).toArray(),.021)
 }
 let Hx=sx-.462,Hy=sy+1.43,Hz=sz+.164
 disk(Hx,Hy,Hz,.161,.064,0x7b4230);disk(Hx,Hy,Hz+.068,.146,.04,0x2f9197)
 loop(Hx,Hy,Hz+.092,.162,.018,0xffce65,5)
 for(let j of [-1,1])poly([[0,0],[.093*j,0],[0,j<0?.126:.092]],j<0?0xfff3d9:0xffb958,Hz+.114,.016,0,Hx+j*.009,Hy-.016)
 poly([[-.106,0],[-.056,-.051],[.054,-.051],[.102,0]],0xffd885,Hz+.11,.018,0,Hx,Hy-.038)
 for(let i=0;i<=3;i++){
  let h=1.239-i*.037,p=v(sx+.08*(h+.26)/2.14,sy+h,sz)
  circ(p.x,p.y,p.z,.129,.029,i%2?0xd69651:0xffcb6d,0,8)
 }
 circ(sx+.08,sy+1.852,sz,.133,.051,0x91593b,0,9)
 circ(sx+.08,sy+1.902,sz,.107,.041,amber,5,9)
 pole(v(sx+.08,sy+1.935,sz),v(sx+.08,sy+2.098,sz),.101,.011,0x9d5543,9)
 for(let j=0;j<9;j++){
  let a=j*.83
  putLeaf(v(sx+.059,sy+.784+j*.061,sz+.015),.347,1.42*sin(a)*2.42,0x7ba744,-.176,a)
 }
 // A whole group of morning cups is a single indexed mesh, not a row of
 // camera-facing cards. The two end shapes share a root and a midrib: after
 // sunset the outer petals fold UP, never through the stem or a neighbour.
 const cups=new T.BufferGeometry(),openedCup=[],foldedCup=[],petalInk=[],petalVein=[],tri=[]
 function lily(x,z,s,angle,tilt,phase){
  const stem=v(x,H(x,z)-.03,z),root=stem.clone().add(v(-.165*s,.879*s,.071*s))
  const stalk=curve([stem,stem.clone().add(v(.117,.412*s,-.138*s)),root],.041*s,.033*s,0x196e51,14,7)
  for(let i=0;i<8;i++){
   let u=i*2.3997,k=(i+.4)/10,p=stalk.getPoint(k)
   putLeaf(p,s*(.826-.393*k),1.27+.16*sin(1.77*i),i%2?0x146543:0x339340,-.216,u)
  }
  const pivot=new T.Quaternion().setFromEuler(new T.Euler(tilt,angle,.09,'YXZ'))
  const local=(x,y,z)=>v(x*s,y*s,z*s).applyQuaternion(pivot).add(root)
  for(let j=0;j<11;j++){
   const az=j*tau/6+(j>=6?.497:0),inner=j>=6
   for(let b=0;b<=10;b++)for(let k=0;k<=6;k++){
    const a=k/3-1,t=b/10,crimp=sin(PI*t),g=clamp(1-a*a)
    const w=(.012+(inner?.293:.386)*pow(max(0,sin(PI*t**1.14)),.628))*(1+.057*sin(az*4))
    const ridge=g*(.013+.061*crimp)
    const d=(inner?.469:.841)*pow(t,1.18)+.181*crimp+.037+ridge
    const h=(inner?.727:.43)*t+.21*crimp+.114*t*t*cos(az*3.11)+.051*a*a
    const fold=(inner?.096:.122)*t+.17*crimp+.046+ridge
    const pt=(u,h,w)=>local(sin(az)*u+w*cos(az),h,cos(az)*u-w*sin(az)).toArray()
    const n=openedCup.length/3
    openedCup.push(...pt(d,h,a*w));foldedCup.push(...pt(fold,.99*t+.075*crimp+.045*a*a,a*w*.64))
    const tint=phase>2.4?0xffba21:inner?0x31c8dc:0x3682d3
    const tone=mix(mix(phase>2.4?0xe65e10:0x173986,tint,sm(t*1.7)),0xfdfcdb,sm((t-.352)*1.47)*(.613+.372*g))
    petalInk.push(...tone);petalVein.push(a,t,phase,+inner)
    if(k&&b)tri.push(n-8,n-7,n,n-8,n,n-1)
   }
  }
  for(let j=0;j<8;j++){
   const a=j*tau/8,tip=local(.111*sin(a),.51+.083*sin(2.61*j),.111*cos(a))
   curve([root,local(.069*sin(a),.36,.069*cos(a)),tip],.016*s,.013*s,0xffda5b,8,5)
   geom(ball,tip,v(.043*s,.088*s,.044*s),0xffaf18,[0,a,.126],7)
  }
  shade(x,z,.77*s,.791*s,.55)
 }
 lily(4.104,7.583,1.143,-.731,.563,.17)
 lily(4.369,7.065,.591,-.554,.377,1.535)
 lily(-3.49,6.994,.819,.592,.513,1.15)
 lily(-3.143,7.68,.529,.528,.48,2.78)
 lily(-7.416,5.731,.631,-.51,.62,2.61)
 lily(-3.21,-.661,.568,.22,.49,.7)
 lily(-7.564,-.93,.703,.33,.43,2.922)
 lily(4.972,-6.153,.528,.691,.41,1.223)
 lily(8.312,-6.621,.492,-.49,.36,2.682)
 attr(cups,'position',openedCup,3);attr(cups,'closed',foldedCup,3)
 attr(cups,'pigment',petalInk,3);attr(cups,'rib',petalVein,4);cups.setIndex(tri)
 cups.computeBoundingSphere();cups.boundingSphere.radius+=1.
 const living=draw(cups,`
  attribute vec3 closed,pigment;attribute vec4 rib;
  varying vec3 W,Tint;varying vec4 R;
  void main(){
   R=rib;Tint=pigment;
   float wake=.11+.147*sin(rib.z*2.49);
   float open=clamp(1.-night-(.61-wake)*dusk-(.819+wake)*dawn,.0,1.);
   float wind=sin(2.25*time+rib.z*9.1)+.32*sin(3.1*time);
   W=mix(closed,position,smoothstep(.02,.99,open));
   W.x+=rib.y*rib.y*.02*wind;
   gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
  }`,`
  varying vec3 W,Tint;varying vec4 R;
  void main(){
   vec3 eye=normalize(cameraPosition-W);
   vec3 n=normalize(cross(dFdx(W),dFdy(W)));
   float t=R.y,u=R.x,crease=exp(-u*u*117.);
   float veins=.039*cos(29.*u+sin(8.*t))*sin(3.14159*t);
   float rim=1.-smoothstep(.16,.74,abs(dot(n,eye)));
   vec3 ink=Tint*(.80+.17*(1.-u*u)+.14*dot(n,vec3(.42,.76,.46))+veins);
   ink+=vec3(.07,.11,.09)*crease+.075*rim;
   vec3 c=light(ink);
   c+=vec3(.097,.39,.45)*night*(.3+.7*t)*(.78+.22*sin(2.4*time+R.z*8.));
   // Sky glints and a displaced lower caustic sit on the unfolding petal.
   vec2 bead=vec2((u-.36*sin(R.z*11.))*1.02,(t-.67)*2.36);
   float wet=dawn*(1.-smoothstep(.087,.11,length(bead)));
   vec3 dew=mix(ink*.55,vec3(.56,.94,1.),smoothstep(-.09,.053,bead.y));
   dew+=.95*(1.-smoothstep(.008,.046,length(bead+vec2(.023,.041))));
   c=mix(c,dew,wet);
   gl_FragColor=vec4(atmosphere(c,W),1.);
  }`)
 living.name='meadow-morning-cups'
 // A tuft of parachute seeds on the shaded side of the entrance.
 for(let k=0;k<3;k++){
  let x=-4.294+k*.249,z=7.97+.267*sin(k*2.53),y=H(x,z)
  let p=v(x,y-.051,z),q=v(x+.173*sin(2.261*k),y+1.337+.27*cos(k*3.45),z+.086)
  curve([p,p.clone().lerp(q,.56).add(v(-.138,.024,-.065)),q],.019,.008,0x7eb764,9,6)
  for(let j=0;j<5;j++)putLeaf(p.clone().add(v(0,.54+.124*sin(j),0)),.473,1.019+.124*j,0x66b77e,.15,j*2.41)
  const rad=.159+.059*cos(k*1.522)
  geom(ball,q,v(rad*.56,rad*.557,rad*.57),0xffcc64,null,7)
  for(let j=0;j<45;j++){
   let a=2.4*j,f=1-2*j/45,b=sqrt(1-f*f)
   let tip=q.clone().addScaledVector(v(cos(a)*b,f,sin(a)*b),rad*(1+.123*sin(j*2.85)))
   pole(q,tip,.004,.003,0xffedb5,4,7)
   geom(pebble,tip,v(.037,.033,.037),j%2?0xfffce4:0xfbf6ff,null,7)
  }
 }
 // On the path only three-dimensional blossoms at the walking scale; all
 // background fields retain the efficient original instancing and culling.
 for(let z of [-5.53,-3.22,-.76,3.97,5.81,7.26,9.56,10.19,11.77]){
  for(let j of [-1,1])for(let i=0;i<3;i++){
   let a=r(0,tau),x=road(z)+j*r(1.17,1.52),d=z+r(-.33,.33),y=H(x,d),b=v(x+.153*cos(a),y+r(.49,.851),d+.13*sin(a))
   pole(v(x,y-.05,d),b,.013,.008,0x679337,4)
   bloom(b,r(.105,.177),pick([0x6bc7ed,0xffba23,0xfff7cc,0xdbefe5,0x548bdb]),a,r(-1.146,-.55),r(-.998,.994),i===1?7:5)
   for(let k of [-1,1]){
    let p=b.clone().lerp(v(x,y,d),.38+.127*k)
    putLeaf(p,.321,k*(1.27+.126*i),0x89c641,-.25,.33)
   }
  }
 }
 seed=keep
 meadowBreeze()
}
// A single instanced field of tumbling pearly petals, and a low
// translucent thread of stove smoke. Neither needs per-frame CPU allocations.
function meadowBreeze(){
 let keep=seed;seed=67143
 let g=new T.InstancedBufferGeometry(),a=[]
 attr(g,'position',[0,-.91,.23,-.72,-.04,0,-.57,.68,.21,-.23,.91,.36,0,.71,.4,.27,.92,.38,.62,.59,.23,.71,-.09,0,0,.15,-.16],3)
 g.setIndex([8,0,1,8,1,2,8,2,3,8,3,4,8,4,5,8,5,6,8,6,7,8,7,0])
 for(let i=0;i<74;i++)a.push(r(-3.12,3.1),r(-3.35,2.84),r(),r(.025,.074))
 g.setAttribute('motion',new T.InstancedBufferAttribute(new Float32Array(a),4));g.instanceCount=a.length/4
 const petals=draw(g,`attribute vec4 motion;varying vec3 ink;
 void main(){
   float phase=motion.z*129.8, t=time+phase;
   float u=fract(motion.z+time*(.052+.017*abs(cos(phase))));
   vec3 base=vec3(-8.+motion.x+7.23*u,6.53-6.56*u,4.+motion.y+u*1.38);
   base+=vec3(.515*sin(t*1.15)+u*.43*cos(t*2.),.22*cos(t*.98),.49*sin(t*.66+phase));
   float f=cos(t*2.39),s=sin(t*2.39);
   vec3 p=position;
   p.xy=mat2(f,s,-s,f)*p.xy;
   float w=sin(t*2.)*2.32;
   p.zy=mat2(cos(w),sin(w),-sin(w),cos(w))*p.zy;
   float strength=smoothstep(0.,.11,u)*(1.-smoothstep(.81,1.,u));
   p=base+p*motion.w*strength;
   ink=atmosphere(light(mix(vec3(.68,.87,.63),vec3(1.,.979,.757),.25+.46*motion.z+position.y*.22)),p);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,`varying vec3 ink;void main(){gl_FragColor=vec4(ink,1.);}`)
 petals.name="meadow-sakura"
 g.boundingSphere=new T.Sphere(v(-4.45,3.56,4.94),9.08)
 let plume=new T.InstancedBufferGeometry(),f=[]
 attr(plume,'position',[-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)
 plume.setIndex([0,1,2,0,2,3])
 for(let i=0;i<12;i++)f.push(i/12,r(.27,.57))
 plume.setAttribute('drop',new T.InstancedBufferAttribute(new Float32Array(f),2));plume.instanceCount=12
 const steam=draw(plume,`attribute vec2 drop;varying vec2 E;varying float amount;
 void main(){
  float u=fract(time*.164+drop.x);
  E=position.xy;amount=.25*smoothstep(0.,.14,u)*(1.-smoothstep(.39,.98,u));
  vec3 p=vec3(9.278+u*u*1.03+.111*u*sin(3.75*u+time),6.88+u*2.27,-11.+u*.26*cos(time*.57+u*12.));
  vec4 q=viewMatrix*vec4(p,1.);
  q.xy+=E*(.12+drop.y*1.71*u);
  gl_Position=projectionMatrix*q;
 }`,`varying vec2 E;varying float amount;void main(){
  float d=length(E)+.13*noise(E*3.41+time*.23);
  gl_FragColor=vec4(mix(vec3(1.,.95,.891),vec3(.49,.535,.784),night),amount*(1.-smoothstep(.17,.96,d)));
 }`,{},{transparent:true,depthWrite:false})
 steam.name="meadow-chimney"
 plume.boundingSphere=new T.Sphere(v(10.39,10.72,-11),3.1);steam.renderOrder=2
 seed=keep
}

function firstGarden(){
meadow();wilderness();trees();path();cottage();arch();features();details();meadowAtelier();addResidents(5);finish();gardens();cards(sprays,0)
motes(lamps.length,0);motes(128,1);motes(46,2)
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
