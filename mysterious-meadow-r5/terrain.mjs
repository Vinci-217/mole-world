import {leafDabs} from './foliage.mjs';
import {growGlade} from './meadow.mjs';
// Original field geometry. All positions are modelling estimates, in local metres.
const {PI, abs, max, min, exp, hypot, sin, cos, floor, sqrt}=Math, TAU=PI*2;
const mix=(a,b,t)=>a+(b-a)*t, sat=t=>min(1,max(0,t)), s=t=>(t=sat(t),t*t*(3-2*t));
const bell=(x,z,u,v,a,b)=>exp(-(((x-u)/a)**2+((z-v)/b)**2));
// The walking surface is a continuous section through a valley. At the
// crossing two noses of land overlap in projection, not painted strips.
const shoulder=(x,z)=>bell(x,z+.264*x,12.67,4.77,11.42,6.74),
      leftBank=(x,z)=>bell(x,z-.155*x,-11.12,3.61,10.64,5.13),
      verge=(x,z)=>bell(x,z-.135*x,-6.7,11.93,11.6,3.27);
export function heightAt(x,z){
 const cx=abs(x-13.6),cz=abs(z+20.5),
       side=bell(x,z,13.8,-20.5,15.9,13.2),gorge=bell(x,z,-1,-4.18,8,6.8);
 let h=.06+.12*cos(x*.27+z*.18)+.044*sin(z*.58-x*.14)
   +4.13*shoulder(x,z)+3.38*leftBank(x,z)+1.89*verge(x,z)
   +2.24*bell(x,z,-18.5,-13.8,15.3,8.3)+4.73*side
   +.72*bell(x,z,2.76,5.64,4.96,3.1)-.57*gorge
   +.279*bell(x,z,9.5,11.,4.75,4.23)
   +1.31*bell(x,z,-9.81,-5.48,11.7,6.91)
   +.98*bell(x,z-.28*x,-1.1,14.64,11.43,3.41)
   +.48*bell(x,z+.26*x,-6.4,6.72,7.9,2.53)
   +1.36*bell(x,z,-25.6,-9.4,7.1,7.7)
   +.72*bell(x,z+.27*x,-7.84,-19.26,10.54,4.6)
   +1.24*bell(x,z-.274*x,-18.11,-17.23,9.41,6.69)
   +.12*bell(x,z,-5,-10.68,4.15,3.27)
   +1.25*bell(x,z,-15,16,8,5);
 const limit=max(abs(x),abs(z));
 h+=s((limit-22)/8)*(.62+.51*cos(x*.31-z*.095)+.34*sin(z*.54))-s((limit-32)/12)*8.3;
 const sill=s((hypot(max(0,abs(x+8.3)-3.82),max(0,abs(z+2.9)-.19))-.17)/4.71);
 h=mix(2.77,h,sill);
 return mix(4.65,h,s((hypot(max(0,cx-4.59),max(0,cz-2.88))-.17)/7.17));
}
// The first fork is an old cobble ford; the cottage is reached over grass.
export const trailX=z=>.03+5.26*s((4.8-z)/10.95)+7.87*s((-z-.24)/15.8)
  +3.33*bell(0,z,0,5.61,5,2.98)-1.11*bell(0,z,0,1.4,1,2.7)+.69*sin(.865*z-2)*s((z-7)/5)-1.39*bell(0,z,0,9.94,2,3.16)+2.77*s((z-11.55)/4.1);
export function makeTerrain(T,opts={}){
 const root=new T.Group(), obstacles=[], V=(x,y,z)=>new T.Vector3(x,y,z), C=h=>new T.Color(h);
 root.name='绮草坡 · 生长中的花园'
 let seed=70931;
 const rnd=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[floor(rnd(0,a.length))];
 const H=heightAt, gpos=(x,z,dy=0)=>V(x,H(x,z)+dy,z), time={value:0};

 // Multi-scale contact for the tiny forms below the directional light's
 // texel size. Rasterized once in yard metres from stem, leaf and stone
 // locations. A single channel under the turf avoids floating decals.
 const dabs=leafDabs(T);
 const sidePx=512,stepPx=40,contact=new Uint8Array(sidePx*sidePx);
 const shadeMap=new T.DataTexture(contact,sidePx,sidePx,T.RedFormat);
 shadeMap.minFilter=T.LinearMipMapLinearFilter;shadeMap.magFilter=T.LinearFilter;
 shadeMap.generateMipmaps=true;shadeMap.needsUpdate=true;
 const lawnSize=1024,lawnScale=lawnSize/52;
 const roots=new Uint8Array(lawnSize*lawnSize),rootMap=new T.DataTexture(roots,lawnSize,lawnSize,T.RedFormat);
 rootMap.minFilter=T.LinearMipMapLinearFilter;rootMap.magFilter=T.LinearFilter;
 rootMap.generateMipmaps=true;rootMap.needsUpdate=true;
 function imprint(x,z,rx,rz,power){
    let px=(x+26.0)*lawnScale-.5,pz=(z+28)*lawnScale-.5;
    let ax=max(rx*lawnScale,1.3),az=max(rz*lawnScale,1.3),x0=max(0,floor(px-ax)),y0=max(0,floor(pz-az));
    for(let j=y0;j<=pz+az&&j<lawnSize;j++)for(let i=x0;i<=px+ax&&i<lawnSize;i++){
      const k=((i-px)/ax)**2+((j-pz)/az)**2;if(k>=1)continue;
      let id=j*lawnSize+i;
      roots[id]+=floor((255-roots[id])*power*(1-k)*(1-k));
    }
 }
 function pocket(x,z,rx,rz,power){
   if(x<6.8||x>19.22||z> -10.88||z< -20.55)imprint(x,z,rx,rz,power);
   if(x<6.8||x>19.22||z> -10.88||z< -20.55)return;
   const u=(x-6.6)*stepPx-.5,v=(z+22.4)*stepPx-.5,
     a=max(.96,rx*stepPx),b=max(.96,rz*stepPx);
   const left=max(0,floor(u-a)),top=max(0,floor(v-b));
   for(let y=top;y<=v+b&&y<sidePx;y++)for(let x=left;x<=u+a&&x<sidePx;x++){
     const r=((x-u)/a)**2+((y-v)/b)**2;if(r>=1)continue;
     const idx=x+sidePx*y;
     contact[idx]+=floor((255-contact[idx])*power*(1-s(r)));
   }
 }

 let P=[],RGB=[],I=[],W=[],veins=[];
 function pt(v,c,bend=0){P.push(v.x,v.y,v.z);RGB.push(c.r,c.g,c.b);W.push(bend);return W.length-1}
 function fan(a,b,c){I.push(a,b,c)}
 function quad(a,b,c,d){I.push(a,b,c,a,c,d)}
 function flush(name,wind=false,nofog=false){
  if(!P.length)return;
  let geo=new T.BufferGeometry(); geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('color',new T.Float32BufferAttribute(RGB,3));geo.setIndex(I);
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false,fog:!nofog});
  if(wind){geo.setAttribute('sway',new T.Float32BufferAttribute(W,1));mat.onBeforeCompile=o=>{o.uniforms.windT=time;o.vertexShader='uniform float windT;attribute float sway;\n'+o.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=sway*(sin(position.x*.68+position.z*.41+windT*1.93)+.37*cos(position.z*1.7-windT*.92));')}}
  if(name.includes('草地')||name.includes('老树')||name.includes('路石')){
   const bark=name.includes('老树'),paving=name.includes('路石');
   mat.customProgramCacheKey=()=>bark?'bark-streaks-v1':paving?'sandstone-r3':'meadow-orchard-r4';
   mat.onBeforeCompile=o=>{
    o.vertexShader='varying vec3 fieldPt;\n'+o.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfieldPt=position;');
    if(!bark&&!paving){ o.uniforms.yardMask={value:shadeMap};o.uniforms.rootMask={value:rootMap}; }
    o.uniforms.ink={value:dabs};
    o.fragmentShader=`varying vec3 fieldPt;uniform sampler2D ink;
     ${bark||paving?'':'uniform sampler2D yardMask;uniform sampler2D rootMask;'} 
     float speck(vec2 p){
      vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
     }
     float stain(vec2 p){
      vec2 f=fract(p),t=f*f*(3.-2.*f),i=floor(p);
      return mix(mix(speck(i),speck(i+vec2(1.,0.)),t.x),mix(speck(i+vec2(0.,1.)),speck(i+1.),t.x),t.y);
     }
    `+o.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 p=fieldPt.xz;
     ${bark?`p=vec2(fieldPt.x+.41*fieldPt.z,fieldPt.y);
     if(diffuseColor.r>diffuseColor.g){
      p.x+=.043*sin(p.y*2.1+p.x*3.)+.017*sin(p.y*3.+p.x*9.);
      float stripe=.56*stain(p*vec2(19.,2.4))+.44*stain(p*vec2(7.,1.1));
      diffuseColor.rgb*=.72+.49*stripe;
      diffuseColor.rgb+=vec3(.09,.053,.024)*smoothstep(.72,.81,stripe);
      vec3 barkPaint=texture2D(ink,p*vec2(.73,.17)).rgb;
      float barkLow=texture2D(ink,p*vec2(.31,.07)+.09*barkPaint.gb).g;
      diffuseColor.rgb*=.79+.33*barkLow+.10*barkPaint.r;
      diffuseColor.rgb+=vec3(.07,.031,.013)*smoothstep(.59,.87,barkPaint.g);
     }else{
      // Interlocking spatulate strokes, grouped on the sun-facing lobes of
      // a crown. Stable in local space as the viewer walks around the tree.
      vec2 uv=vec2(fieldPt.x*.172+.079*fieldPt.z,fieldPt.y*.185+.055*fieldPt.z);
      vec3 broad=texture2D(ink,uv).rgb;
      vec3 small=texture2D(ink,mat2(.8,.6,-.6,.8)*uv*2.13+vec2(.074,.24)).rgb;
      float value=.69*broad.r+.31*small.r;
      float scatter=smoothstep(.48,.74,value);
      vec3 raw=diffuseColor.rgb;
      float foliage=smoothstep(.0,.099,raw.g-raw.r*.873);
      float spot=stain(uv*5.73+vec2(.3,.22));
      float seam=smoothstep(.65,.91,small.g+spot*.14);
      diffuseColor.rgb*=.71+.47*value+.29*(scatter-.27)+.14*broad.b;
      diffuseColor.rgb+=vec3(.036,.047,.004)*scatter*(.28+.91*spot);
      diffuseColor.rgb+=vec3(.059,.056,.009)*seam*foliage*(.22+.72*spot);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.81,1.0,1.14),.66*(1.-scatter));
     }`:paving?`
     // Flaked sandstone, mineral seams and ochre grains. Fade sub-pixel
     // cracks by footprint to keep the walking view stable in motion.
     vec2 q=mat2(.943,.332,-.332,.943)*p;
     float pRock=stain(q*6.7),fuzz=stain(q*23.+pRock);
     float vein=stain(q*vec2(3.9,19.)+pRock*1.94);
     float rime=1.-smoothstep(.018,.092+fwidth(vein)*.34,abs(vein*.93+.15*fuzz-.531));
     float pores=stain(q*57.8),local=1.-smoothstep(.008,.031,length(fwidth(q)));
     float face=smoothstep(.007,.15,diffuseColor.r-diffuseColor.b);
     diffuseColor.rgb*=.854+.125*pRock+.16*fuzz+.25*local*(pores-.5)-.21*local*smoothstep(.72,.78,pores);
     diffuseColor.rgb+=face*vec3(.043,.038,.009)*rime*local;
     diffuseColor.rgb+=face*vec3(.057,.044,.024)*smoothstep(.73,.86,fuzz);
     `:`
     // Each brush mark belongs to its own metre of ground, not the screen.
     // Crossed leaf strokes replace isotropic blur, retaining colour masses.
     float textureScale=length(fwidth(p));
     float nearFade=1.-smoothstep(.023,.087,textureScale);
     float grassland=smoothstep(-.021,.201,diffuseColor.g-diffuseColor.r);
     vec2 q=mat2(.914,.407,-.407,.914)*p;
     vec2 flurry=vec2(stain(p*2.04),stain(q*1.67))-.5;
     q+=flurry*.256;
     float tint=stain(q*vec2(5.6,8.7));
     float dab=stain(q*vec2(9.8,18.3));
     float fibre=stain(35.2*(p-.177*flurry));
     // A blade-shaped stipple; new seed and wind direction in each cell.
     vec2 cell=(q-p*.227)*9.6;
     vec2 id=floor(cell);
     float pick=speck(id);
     vec2 d=fract(cell)-vec2(.35+.3*speck(id+9.),.38+.24*speck(id+5.1));
     float angle=pick*2.8-1.4+2.55*flurry.x;
     vec2 dir=vec2(cos(angle),sin(angle));
     vec2 body=vec2(dot(d,dir)*2.95,dot(d,vec2(-dir.y,dir.x))*12.2);
     body.y-=.59*body.x*body.x;
     float mark=1.-smoothstep(.36,1.24,dot(body,body));
     float v=(.42*tint+.39*dab+.19*fibre)-.5;
     diffuseColor.rgb*=1.+.093*(tint-.5)+nearFade*(.14*v+.04*(fibre-.5)-.05*(1.-smoothstep(.21,.32,dab)));
     vec3 woodruff=texture2D(ink,p*vec2(.168,.198)+flurry*.029).rgb;
     vec3 grassPaint=texture2D(ink,mat2(.44,.898,-.898,.44)*(p*vec2(.264,.337))+.73).rgb;
     vec3 accents=texture2D(ink,p*vec2(.513,.708)-flurry*.01).rgb;
     float stroke=.38*woodruff.g+.33*grassPaint.g+.18*accents.g+.11*woodruff.r;
     float dabLight=smoothstep(.62,.77,stroke);
     float dabCool=1.-smoothstep(.19,.44,stroke);
     float sunWarm=.34+.66*smoothstep(.20,.51,diffuseColor.g);
     diffuseColor.rgb*=1.+(.9*(stroke-.472)-.134*dabCool)*(.32+.68*nearFade);
     diffuseColor.rgb+=vec3(.079,.083,.012)*dabLight*sunWarm*grassland;
     diffuseColor.rgb+=vec3(.024,.033,.008)*woodruff.b*(.26+.74*nearFade);
     diffuseColor.rgb*=1.-vec3(.89,.74,.56)*texture2D(rootMask,(p+vec2(26.,28.))/52.).r;
     diffuseColor.rgb*=1.+nearFade*(pick-.37)*mark*.39;
     diffuseColor.rgb+=nearFade*(.29+.71*grassland)*vec3(.039,.041,.009)*smoothstep(.64,.79,dab);
     // Wear derives from the same world-space centreline as the upper stones.
     // A swept dirt core, broken green lip and occasional exposed earth. Neither
     // the walk surface nor collision bounds depend on this material transition.
     if(p.y < -9.6 && p.y > -20.8 && p.x>6.5 && p.x<19.8) {
       float yard=(1.-smoothstep(3.4,6.5,abs(p.x-13.15)))*
         smoothstep(9.6,12.8,-p.y)*(1.-smoothstep(18.8,20.8,-p.y));
       float mottle=stain(p*vec2(2.06,1.58));
       float tuft=stain(7.23*q+flurry*2.19);
       float mottling=.65*mottle+.35*tuft;
       float garden=yard*(.46+.28*mottling);
       vec3 moss=mix(vec3(.058,.188,.045),vec3(.314,.547,.045),smoothstep(.26,.84,mottling));
       diffuseColor.rgb=mix(diffuseColor.rgb,moss,garden*(.77+.33*dab));
       float ascend=smoothstep(11.25,15.39,-p.y)*(1.-smoothstep(18.53,18.93,-p.y));
       float xPath=5.29+7.87*smoothstep(.24,16.04,-p.y)+.15*sin(1.714*p.y+1.452);
       float origin=p.x-xPath;
       float width=.23+.184*ascend+.072*cos(4.14*p.y)+.2*(.54-mottle);
       float lip=abs(origin+.14*flurry.y)-width;
       float h=lip+.31*(tuft-.5)+.117*(fibre-.5)+.088*(dab-.5);
       float earth=ascend*(1.-smoothstep(-.192,.089,h));
       float border=ascend*(1.-smoothstep(-.024,.289,h));
       vec3 lichen=mix(vec3(.085,.173,.032),vec3(.35,.391,.045),mottling);
       vec3 clay=mix(vec3(.237,.144,.07),vec3(.495,.327,.166),.45*mottle+.31*tuft+.24*dab);
       clay+=vec3(.037,.034,.02)*smoothstep(.62,.83,fibre)*nearFade;
       clay*=1.+.185*nearFade*(fibre-.55)+.106*(dab-.37)-.1*nearFade*smoothstep(.65,.77,mark);
       diffuseColor.rgb=mix(diffuseColor.rgb,lichen,.65*border);
       diffuseColor.rgb=mix(diffuseColor.rgb,clay,earth);
       // Tight, slightly irregular occlusion right under the rotated stone sill.
       vec2 house=p-vec2(12.731,-20.566);
       vec2 sill=vec2(dot(house,vec2(.9411,-.3382))+.18,dot(house,vec2(.3382,.9411))-2.129);
       float corner=length(max(abs(sill)-vec2(.81,.237),vec2(0.)));
       float anchor=texture2D(yardMask,(p-vec2(6.6,-22.4))/12.8).r;
       diffuseColor.rgb*=1.-vec3(.82,.668,.486)*anchor;
       diffuseColor.rgb*=1.-.56*(1.-smoothstep(.0,.193+.141*mottle,corner));
     }
`}
    `);
   }
  }
  if(name.includes('霞灯')){
   const uv=new Float32Array(W.length*3);
   for(const [index,u,v,mode] of veins)uv.set([u,v,mode],index*3);
   geo.setAttribute('lip',new T.BufferAttribute(uv,3));
   geo.computeVertexNormals();
   mat.customProgramCacheKey=()=> 'pressed-silk-v2';
   mat.onBeforeCompile=shader=>{
    shader.uniforms.windT=time;
    const gl='varying vec3 flowerPos; varying vec3 flowerNormal; varying vec3 lipUV;\n';
    shader.vertexShader=gl+'attribute vec3 lip;attribute float sway;uniform float windT;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed.x+=sway*(sin(position.x*.68+position.z*.41+windT*1.93)+.37*cos(position.z*1.7-windT*.92));
      flowerPos=transformed;flowerNormal=normal;lipUV=lip;`);
    shader.fragmentShader=gl+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if(lipUV.z>.5) {
        vec3 n=normalize(flowerNormal+vec3(.00001)),eye=normalize(cameraPosition-flowerPos);
        if(dot(n,eye)<0.)n*=-1.;
        vec3 sun=normalize(vec3(-.78,1.,.32));
        float u=lipUV.x,v=lipUV.y;
        float rim=pow(max(0.,1.-abs(dot(n,eye))),2.6);
        float halfLambert=.5+.5*dot(sun,n);
        float tip=smoothstep(.73,.99,u);
        float edge=smoothstep(.75,1.,abs(v));
        float fibre=sin(v*(38.-u*8.)+sin(u*13.+v*.3)*.38);
        float filament=smoothstep(.86,.97,fibre)*(1.-smoothstep(.032,.163,fwidth(v)));
        if(lipUV.z>1.5){
          float vein=.7*(1.-smoothstep(.004,.039,abs(v)))+.31*(1.-smoothstep(.004,.017,abs(fract((u-.25*abs(v))*9.5)-.5)));
          diffuseColor.rgb*=.69+.57*halfLambert;
          diffuseColor.rgb+=vec3(.108,.123,.016)*(vein*(1.-edge)*smoothstep(.03,.25,u)+rim*.27);
        }else{
          float depth=smoothstep(.02,.57,u);
          float folded=(.82+.22*halfLambert)*(.79+.21*depth);
          diffuseColor.rgb*=folded*(1.+.04*fibre);
          diffuseColor.rgb+=vec3(.37,.132,.032)*(rim*.83+tip*.56+edge*(.28+.4*tip)+.23*filament)*(.45+.55*depth);
          diffuseColor.rgb+=vec3(.238,.122,.054)*pow(max(0.,dot(n,normalize(sun+eye))),12.);
        }
      }`);
   }
  }
  const m=new T.Mesh(geo,mat);m.name=name;m.userData.bloomShadowReceiver=/草地|路石/.test(name);m.castShadow=/老树|霞灯/.test(name);root.add(m);P=[];RGB=[];I=[];W=[];return m;
 }
 function sphere(pos,rx,ry,rz,dark,lit,cols=11,rows=7,lump=.02){
  let k=W.length,f=rnd(0,TAU);
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
   let a=TAU*j/cols,b=PI*i/rows,y=cos(b),x=sin(b)*cos(a),z=sin(b)*sin(a),sc=1+lump*sin(3.1*b+f)*sin(4*a)*sin(b)
   const c=C(dark).lerp(C(lit),s(.38+.47*y-.23*x+.17*z+.03*cos(a*3)))
   let m=pt(V(pos.x+x*rx*sc,pos.y+y*ry*sc,pos.z+z*rz*sc),c)
   if(i&&j)quad(m,m-1,m-cols-2,m-cols-1);
  }
 }
 function wood(points,radii,dark,light,side=10,step=15,groove=.05){
  const curve=new T.CatmullRomCurve3(points),frames=curve.computeFrenetFrames(step,false)
  for(let i=0;i<=step;i++){
   let u=i/step,f=u*(radii.length-1),ix=min(radii.length-2,floor(f)),r=mix(radii[ix],radii[ix+1],f-ix),pos=curve.getPointAt(u)
   for(let j=0;j<=side;j++){
    let a=TAU*j/side,n=frames.normals[i].clone().multiplyScalar(cos(a)).addScaledVector(frames.binormals[i],sin(a)),stripe=sin(a*6+u*3)+.4*cos(11*a+4*u)
    let c=C(dark).lerp(C(light),s(.3+.35*n.y+.21*n.z-.29*n.x+.11*stripe+.11*cos(u*5)))
    let k=pt(pos.clone().addScaledVector(n,r*(1+groove*stripe)),c);
    if(i&&j)quad(k,k-1,k-side-2,k-side-1);
   }
  }
  return curve;
 }
 // Low-frequency colour layers stay tied to hill aspect and light direction.
 // Separate value bands: cool woodland foreground, lit path, the high meadow.
 const shadeGarden=(x,z)=>{
  const shadows=bell(x,z,-9.6,11.77,6.9,4.37)+.9*bell(x,z,13.7,11.98,6.04,4.3)+.77*bell(x,z,-1,16,15.7,3.5);
  const lace=s(.37+.24*sin(1.33*x+1.14*z)+.19*cos(1.11*z-x*2.34)+.15*sin(x*4.34+z*3.9));
  return sat(.87*shadows*(.85+.52*lace));
 }
 const meadow=(x,z)=>{
  const slope=(H(x-.21,z)-H(x+.21,z))*(-1.48)+(H(x,z-.23)-H(x,z+.23))*.63;
  let wave=.062*sin(.98*z+x*1.13)+.023*cos(3.2*x+3*z)+.025*sin(z*2.6-x*1.9)+.067*sin(.54*x+.38*z);
  let sunw=sat(.51+.49*slope+.21*sin(x*.16-z*.51)+wave);
  let c=C(0x347b66).lerp(C(0x70c65a),s(sunw*.87+.11));
  c.lerp(C(0x598f60),sat(.72*s((-z-10)/9)+.36*s((abs(x)-14)/13)));
  c.lerp(C(0x77ce88),s((-z-1)/8)*sat(.51+wave*.66));
  let A=shoulder(x,z)*1.14+.26*bell(x,z,2,4.7,4.5,3.3),B=leftBank(x,z)*1.17;
  c.lerp(C(0x108985),sat(.91*bell(x,z,-1,-5.99,14.4,7.4)+.58*bell(x,z,-2.36,5,4.07,3.58)));
  c.lerp(C(0x95d343),sat(B*(.48+.69*sunw)+wave-.093));
  c.lerp(C(0xaadd3e),sat(A*(.71+.73*sunw)+wave+.13*bell(x,z,2.2,4.2,3.1,1.9)));
  c.lerp(C(0x49c795),sat(bell(x,z,9.77,-17.39,11.4,7.68)*(.81+.25*sunw)+wave));
  c.lerp(C(0x9acc52),sat(bell(x,z+.113*x,13.,-16.5,8.91,5.6)*(.77+.16*sunw)));
  c.lerp(C(0x31805c),s((z-7.8+.08*x)/4.2)*.79);
  c.lerp(C(0x389b57),sat(verge(x,z)*.86+wave));
  c.lerp(C(0x43a363),sat(bell(x,z+.23*x,1.15,13.24,2.7,2.36)*.81));
  // Broad light on the far shoulder; the cool pocket below the bower
  // stays narrow enough to read as a hollow from the walking side.
  let sunbank=bell(x,z+.24*x,-10.46,-14.92,10.28,6.31);
  let rim=bell(x,z-.29*x,-12.7,-13.8,11.2,4.1);
  c.lerp(C(0x8fc444),sat(sunbank*(.87+.19*sunw)+.16*wave));
  c.lerp(C(0xc8d655),sat(rim*(.54+.24*sunw)));
  const path=abs(trailX(z)-x);
  c.lerp(C(0x98a549),s(1.36-path*1.39+wave*2)*(.13+.36*s((z-1.4)/4.1))*(1.-s((z-16.3)/2.4)));
  c.lerp(C(0x15545b),shadeGarden(x,z)*.83);
  const dk=.76*bell(x,z,13.6,-20.4,3.47,2.48)+.69*bell(x,z,-12.4,-2.3,1.87,1.48)+.69*bell(x,z,-5.1,-2.3,1.6,1.33)
   +.69*bell(x,z,11.62,.46,1.63,.97)+.55*bell(x,z,9.13,1.06,.59,.41)+.36*bell(x,z,8.75,-19.4,1.41,1.05)
   +.44*bell(x,z,11.06,-17.95,1.66,.255)+.45*bell(x,z,15.96,-17.95,1.99,.264)
   +.67*bell(x,z,10.09,11.35,3.2,1.72)+.68*bell(x,z,-10.84,10.19,2.43,2.01);
  c.multiplyScalar(.89+.26*sunw+wave*.77);
  return c.multiplyScalar(1-.8*sat(dk));
 }
 const countX=171,countZ=165;
 for(let j=0;j<=countZ;j++)for(let i=0;i<=countX;i++){
  const pad=v=>v*(1+.54*Math.pow(abs(v),13))*29.6
  const x=pad(i/countX*2-1),z=pad(j/countZ*2-1);
  const k=pt(gpos(x,z),meadow(x,z));
  if(i&&j)quad(k,k-1,k-countX-2,k-countX-1)
 }
 flush('七重渐色 · 起伏草地');
 // Flat eroded steps inset in the pitch of each slope. Small flanking
 // fragments slope underneath the turf. No flat contact-shadow cards.
 function stone(x,z,rx,rz,a,y,c){
  pocket(x+.019,z-.021,1.48*rx,1.57*rz,.91);
  imprint(x+.06,z-.05,rx*1.87,rz*1.96,.81);
  const n=rx>.35?19:9,basis=meadow(x,z),phase=rnd(0,TAU),phase2=rnd(0,TAU);
  const radial=u=>1+.119*cos(3*u+phase)+.087*sin(5*u+phase2)-.068*sin(4*u)+.109*cos(2*u+phase);
  const fill=C(c).multiplyScalar(1-.36*shadeGarden(x,z));
  for(let l=0;l<5;l++)for(let j=0;j<=n;j++){
   let b=j*TAU/n,r=radial(b)*[1.19,1,.959,.84,.44][l],dx=cos(b)*r*rx,dz=sin(b)*r*rz,p=x+dx*cos(a)-dz*sin(a),q=z+dx*sin(a)+dz*cos(a);
   let cut=sin(b+phase2),wear=.5+.34*sin(3*b-phase2)+.16*cos(5*b+phase);
   let exposure=(-.82*dx+.62*dz)/rx;
   let moss=basis.clone().lerp(C(0x586d31),wear*.59);
   let dye=[moss.clone().multiplyScalar(.68),moss.clone().lerp(C(0xa27c50),wear*.82),fill.clone().multiplyScalar(.72+.22*exposure).lerp(moss,.56*wear),
     fill.clone().multiplyScalar(1+.23*exposure).lerp(moss,.49*s((wear-.5)*3)),fill][l];
   let k=pt(gpos(p,q,[-.024,.018,y*(.63+.33*cut),y*(.86+.25*cut),y*(1+.13*cut)][l]),dye);
   if(l&&j)quad(k,k-1,k-n-2,k-n-1);if(l===4&&j>1)fan(k,k-1,k-j)
  }
 }
 for(const [z,off,span,aspect,angle,h] of [
   [-18.19,.0,.53,.65,.14,.051],[-16.74,.26,.29,.63,-.28,.035],
   [-11.6,-.07,.24,.71,.26,.035],[-10.42,-.2,.36,.63,-.21,.041],
   [.37,-.19,.32,.77,.14,.036],[1.72,-.13,.42,.53,-.13,.047],
   [2.26,.36,.34,.62,.14,.052],[3.14,.23,.68,.59,-.34,.069],
   [4.38,.31,.49,.69,.31,.073],[5.81,-.29,.54,.62,-.22,.058],
   [7.41,.14,.37,.72,.26,.044],[8.27,-.16,.43,.78,-.13,.069],
   [9.23,-.37,.29,.53,.29,.042],[10.46,-.36,.48,.58,-.08,.037],
   [11.73,.25,.36,.69,.17,.058],[13.38,.09,.53,.66,-.26,.083],[16.6,-.17,.37,.7,.22,.047]]){
  const x=trailX(z)+off;
  stone(x,z,span,span*aspect,angle,h,pick([0xe3d9a5,0xc9bc8d,0xe1d39e,0xbdb190,0xbdb593,0xd3c899]));
  for(let j=0;j<(span>.46?3:1);j++){
   let t=rnd(.045,.127);
   stone(x+(rnd()>.5?-1:1)*rnd(span+.064,span+.27),z+rnd(-.37,.31),t,t*.76,rnd(),.026,pick([0x888764,0xc8b982,0xb6a580]))
  }
 }

 // The last turn is *not* a paved drive. Thin, skewed, chipped fragments sit
 // partly below the existing slope. Heights follow the local surface normal.
 const vergeSeed=seed;seed=38173;
 const upperTrack=z=>trailX(z)+.15*sin(z*1.714+1.452);
 const shedPalette=[0xd6b77d,0xa5916e,0xc4a273,0xbba378,0xb29b62,0x95886e,0xc39c67];
 for(const [x,z,rx,rz,angle,h] of [
   [12.81,-14.57,.226,.149,-.46,.033],[13.304,-15.29,.302,.183,.241,.042],
   [13.001,-15.76,.132,.127,-.14,.025],[13.07,-17.42,.275,.166,-.31,.041],
   [12.86,-17.56,.095,.084,-.35,.029],[12.966,-16.47,.14,.082,.664,.024],
   [13.483,-17.765,.15,.104,-.83,.033],[12.64,-14.293,.134,.114,.56,.029]
 ])stone(x,z,rx,rz,angle,h,pick(shedPalette));
 // Broken trains of gravel with changes of scale within a patch. Not a
 // uniform scatter or a decorative edge extending all the way down the hill.
 for(let i=0;i<28;i++){
   const z=rnd(-18.27,-12.59),side=i%2?-1:1,x=upperTrack(z)+side*rnd(.29,.61);
   const n=2+floor(rnd(0,4));
   for(let j=0;j<n;j++){
     const az=2.4*j+i,r=.135*sqrt(j),size=rnd(.026,.087)*(1-.57*j/n),aspect=rnd(.52,.98);
     const xx=x+cos(az)*r,zz=z+sin(az)*r;
     const color=C(pick(shedPalette)), lift=size*rnd(.21,.445);
     pocket(xx+.17*size,zz-.14*size,size*1.71,size*aspect*1.94,.883);
     const base=W.length, sides=6;
     for(let k=0;k<sides;k++){
       const a=az+k*TAU/sides,dx=size*cos(a)*rnd(.82,1.21),dz=size*sin(a)*aspect*rnd(.81,1.24);
       const tint=.88-.23*cos(a)+.14*sin(a);
       pt(gpos(xx+dx,zz+dz,-.009),color.clone().multiplyScalar(.26*tint));
       pt(gpos(xx+.72*dx,zz+.72*dz,lift*rnd(.54,.93)),color.clone().multiplyScalar(tint));
     }
     const cap=pt(gpos(xx,zz,lift),color.clone().multiplyScalar(1.13));
     for(let k=0;k<sides;k++){
       const a=base+2*k,b=base+2*((k+1)%sides);
       quad(a,b,b+1,a+1);fan(cap,a+1,b+1);
     }
   }
 }
 seed=vergeSeed;
 flush('手凿路石 · 苔痕');
 // Distant rain-washed mountain flanks. The skylines are deliberately
 // broken into several unequal overlapping groups with room for sky.
 for(let d=0;d<3;d++)for(let j=0;j<=9;j++)for(let i=0;i<=350;i++){
  let t=j/9,a=TAU*i/350,h=.32*sin(a*9-d*3)+.19*sin(a*21+2*d)+.28*sin(13*a+1.45*d)+.11*sin(41*a)+.043*cos(a*119);
  const gap=bell(sin(a),0,-.023,0,.172,1)+.41*bell(sin(a),0,-.24,0,.112,1),high=bell(sin(a),0,-.367-.052*d,0,.231,1);
  let peak=(8.52+3.51*d)*(1+h*.49)*(1-.43*s((sin(a)+.04)*3.2))*(1-.22*gap+.197*high);
  let r=35+d*10.76+11.7*t+1.43*cos(a*16+3*t)+h*4;
  const yaw=a>PI?a-TAU:a;
  const valley=bell(sin(a),0,-.234,0,.151,1);
  let col=C([0x247f8b,0x447caa,0x557ed3][d]).lerp(C([0x6bbba9,0x77bbdb,0x7dc5ed][d]),s(.22+.37*t+.102*cos(9*a+1.54*t)));
  col.lerp(C(0xb7dfe7),.6*s(1.16-t)+.08*valley);
  const slope=sin(a*24.+(t-.50)*7.4+.45*sin(37*a+3.*t)+d*3.2);
  const mask=s(.39+.4*slope+.19*cos(a*78+t*7.2+1.1*d)+.06*sin(a*218-t*4));
  col.lerp(C(d===0?0x5ea79b:0xbce1ed),mask*.29*s((t-.52)/.4));
  // Broken wash on the lit, left-facing upper ridges. Each diagonal narrows
  // to one side of the crest instead of repeating a vertical period.
  let shoulder=0;
  for(const [u,v,w] of [[-.66,.081,-.24],[-.523,.053,.147],[-.406,.079,-.198],[-.257,.025,.121],[-.051,.051,-.158],[.148,.03,-.121]]){
    let rise=yaw-u-(1-t)*w+.023*d+.005*cos(23*t+13*u),mask=s((rise+w*.045)/.021)*s((v-rise)/.047);
    shoulder+=mask*s((t-.49)/.39)*(.75+.28*cos(u*5+d));
  }
  col.lerp(C(d===0?0x9addd5:0xc8ecec),.32*sat(shoulder));
  col.lerp(C(0x2a6692),.14*s((t-.51)/.49)*(1-sat(shoulder)));
  let k=pt(V(sin(a)*r,-4+t*peak,-cos(a)*r),col);
  if(i&&j)quad(k,k-1,k-352,k-351);
 }
 flush('碧山 · 远岚',false,true)
 function blade(base,a,r,h,w,c,bend=.035) {
  const dx=cos(a),dz=sin(a),pos=(k,l,y)=>base.clone().add(V(dx*k*r-l*w*dz,h*y,k*r*dz+l*w*dx))
  const first=pt(pos(0,0,0),C(c).multiplyScalar(.36)),a0=pt(pos(.39,-1,.58),C(c).multiplyScalar(.73),bend*.55),
    a1=pt(pos(.43,.04,.69),C(c).multiplyScalar(1.13),bend*.64),a2=pt(pos(.39,1,.58),C(c).multiplyScalar(.84),bend*.55),tip=pt(pos(1,0,1),C(c),bend);
  quad(first,a0,tip,a1);quad(first,a1,tip,a2);
 }
 function daisy(base,r,c,p=5,lean=.73){
  const a0=rnd(0,TAU),mid=pt(base,C(0xee8415),.03);
  const at=(a,m,y=0)=>V(base.x+cos(a)*m*r,base.y+(y+sin(a)*-lean*m)*r,base.z+sin(a)*m*r*(1.3-lean));
  for(let j=0;j<p;j++){
   const a=a0+j*TAU/p,u=TAU/p,radius=rnd(.85,1.14)
   const f=pt(at(a-u*.488,.64),C(c),.03);
   pt(at(a-u*.297,radius,.095),C(c),.03);
   pt(at(a+u*.297,radius,.12),C(c).multiplyScalar(1.05),.03);
   pt(at(a+u*.488,.64),C(c).multiplyScalar(.8),.03);
   pt(at(a,.32),C(c).lerp(C(0xffb322),.32),.03);
   fan(f,f+1,f+4);fan(f+1,f+2,f+4);fan(f+2,f+3,f+4);if(j>0){fan(f-1,f,f+4);fan(f-2,f,f-1)}else{fan(f+4,f+5*p-1,f);fan(f,f+5*p-1,f+5*p-2)}
   if(j>0)fan(mid,f+4,f-1);if(j===p-1)fan(mid,mid+5,f+4)
  }
 }
 // Crown skeleton and clumps are all opaque, rooted 3-D geometry. Every
 // bud breaks asymmetrically into a spray of smaller hanging leaflets.
 const trees=[[-10.84,10.19,1], [12.33,9.74,-1]];
 const sun=V(-.704,.755,.28).normalize();
 function sprig(p,d,length,width,clr,rim){
   const f=V(-d.z,0,d.x).normalize(),side=f.multiplyScalar(width),mid=p.clone().addScaledVector(d,.44*length),end=p.clone().addScaledVector(d,length);
   mid.y+=.21*length;end.y+=.035*length;
   if(length>.425){
    const start=pt(p,clr);
    let q=start;
    for(let i=1;i<=3;i++){
      let s=i*.25,k=sin(s*PI),h=p.clone().lerp(end,s).add(V(0,k*length*.18,0)),v=k**.62;
      let a=pt(h.clone().addScaledVector(side,.86*v),clr),b=pt(h.clone().addScaledVector(side,-v),clr.clone().lerp(rim,.64));
      if(i===1)fan(start,a,b);else quad(q,q+1,b,a);q=a
    }
    fan(q,q+1,pt(end,rim));return;
   }
   let a=pt(p,clr),b=pt(mid.clone().addScaledVector(side,.89),clr.clone().multiplyScalar(.92)),c=pt(mid.clone().addScaledVector(side,-1),clr.clone().multiplyScalar(.96)),
       d0=pt(mid.clone().add(V(0,.085*length,0)),rim),e=pt(end,rim);
   quad(a,b,e,d0);quad(a,d0,e,c)
 }
 function spray(p,rx,ry,rz,complexity,variant=0){
   const near=complexity===2,far=complexity===0,back=abs(p.x)>21||p.z>18;
   const orient=rnd(0,TAU),skew=rnd(-.25,.23),n=near?17:back?10:far?12:15,m=near?8:back?6:far?7:8;
   let dark=near?0x104844:far?0x2d766b:0x095253;
   let high=near?pick([0x5aab47,0x89b63a,0x6acc5c]):far?pick([0x448869,0x6eac73,0x9abb67]):pick([0x9ab652,0x73b653,0x9acf54]);
   let hue=C(dark),shine=C(high),middle=near?C(0x1b7850):far?C(0x4f8876):C(0x459456);
   function cluster(a,t,dir,point,col){
    const sb=sqrt(max(0,1-t*t)),x=cos(a)*sb,z=sin(a)*sb,f=1+(.105*sin(4*a+orient+t*3.4)+.09*sin(7*a-orient+t*2.9)+.061*cos(a*2+t*10.6))*sb;
    point.set(p.x+rx*(x*f+.17*t),p.y+ry*(t*f+skew*x+.19*z-.13*cos(4*a+t*2.1+orient)*sb),p.z+rz*z*f)
    dir.set(x,t,z);
    const lit=sat(.42+t*.4+dir.dot(sun)*.27+.085*cos(7*a+5*t+orient)+variant);
    col.copy(hue).lerp(middle,s(lit*1.55)).lerp(shine,s((lit-.42)/.62));
   }
   let dir=V(0,0,0),q=dir.clone(),col=shine.clone();
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const a=TAU*i/n,t=-cos(j*PI/m);
    cluster(a,t,dir,q,col);
    let k=pt(q,col);if(i&&j)quad(k,k-1,k-n-2,k-n-1);
   }
   const cnt=near?103:far?19:42;
   for(let j=0;j<cnt;j++){
    let a=j*2.399916+orient,t=1-2*(j+.5)/cnt;
    cluster(a,t,dir,q,col);
    let L=(near?.193:far?.137:.223)*rx*rnd(.73,1.37),stem=q.clone().lerp(p,near?.133:.157);
    let c=col.clone().multiplyScalar(rnd(.76,1.14)),lit=c.clone().lerp(shine,s((t+.61)*.83)*.23).multiplyScalar(rnd(1.17,1.5));
    if((back&&j%2!==0)||(near&&j%6===1))continue;
    const axis=dir.clone().multiplyScalar(.89).add(V(.06,.29-.31*sin(1.5+a*3),.1)).normalize();
    for(let k=0;k<(far||back?1:2);k++){
     let d=axis.clone().add(V((k?1:-1)*sin(a)*.55,.075, (k?-1:1)*cos(a)*.55)).normalize();
     sprig(stem,d,L*(k?1.45:1.23),L*(k?.605:.54),c,lit)
    }
   }
 }
 function tree(x,z,flip,scale=1,hero=true){
  const y=H(x,z),pos=(a,b,c=0)=>V(x+a*scale*flip,y+b*scale,z+c*scale),vivid=flip===1;
  const shade=vivid?0x2e2638:0x422d3a,lit=vivid?0x9e5e39:0xc9894e;
  const branch=(arr,r1,r2,d=9,f=12)=>wood(arr.map(a=>pos(...a)),[r1*scale,r1*.69*scale,r2*scale],shade,lit,d,f,.052);
  const spine=branch([[.31,-.61,0],[-.34,1.82,-.17],[-.52,4.13,.18],[.14,7.11,-.12],[-.46,10.68,.021],[-.37,13.77,.21] ],hero?1.17:1.04,.071,hero?27:9,hero?47:12);
  const orient=rnd(0,TAU);
  let knots=[];
  for(let j=0;j<(hero?9:6);j++){
   let a=j*2.4+orient,stretch=hero?.86:1.19,r=rnd(2.2,4.53)*stretch,mx=r*cos(a),mz=r*sin(a),yy=(hero?14.1:12.6)-r*.73+rnd(-.65,.86);
   if(hero&&mx>0&&mz>0)yy+=1.1;
   if(hero) yy+=vivid?-.637:1.64;
   let t=.34+j*(hero?.055:.075),start=spine.getPoint(t),tip=pos(mx,yy,mz),
    bend=pos(mx*.44,yy-2.4,mz*.5),sweep=pos(mx*.77,yy-1.12,mz*.81);
   let axis=wood([start,bend,sweep,tip],[.407*scale,.157*scale,.064*scale],shade,lit,hero?11:6,hero?16:7);
   const L=rnd(1.59,2.39)*scale*(hero?1.08:1.33);
   knots.push([tip,L,hero?2:1]);
   for(let side of [-1,1]){
    const q=axis.getPoint(side===1?.54:.78),peak=tip.clone().add(V(sin(a)*side*L*.91, L*rnd(-.65,.64),-cos(a)*side*L*.93));
    const elbow=q.clone().lerp(peak,.62).add(V(side*L*.16,.21*L,.11*L));
    wood([q,elbow,peak],[.156*scale,.021*scale],shade,lit,hero?7:5,hero?8:4);
    knots.push([peak,L*rnd(.73,.97),hero?2:1]);
   }
  }
  knots.push([pos(-.37,13.76,.21),2.69*scale,hero?2:1]);
  for(const [p,L,mode] of knots)spray(p,L*1.12,L*rnd(.61,.87),L*rnd(.81,1.04),mode,rnd(-.16,.09));
  if(!hero)return;
  obstacles.push({x,z,r:1.19*scale});
  for(let j=0;j<10;j++){
   let a=TAU*j/10,r=rnd(1.7,3.22);
   const foot=(t,h)=>{let q=pos(r*cos(a)*t,0,r*sin(a)*t);q.y=H(q.x,q.z)+h;return q};
   const p=foot(1,-.26);
   wood([pos(-.18,1.82),foot(.32,.43),foot(.61,.045),foot(.83,-.047),p],[.315,.28,.186,.02],shade,lit,10,15)
   // The fork lifts away from the root and sinks back into its own bank.
   if(j%2===0){
    const knuckle=foot(.52,.14),side=V(-sin(a)*flip,0,cos(a));
    let toe=foot(1,-.09).addScaledVector(side,.73*scale),elbow=foot(.83,.055).addScaledVector(side,.49*scale);
    elbow.y=H(elbow.x,elbow.z)+.051;toe.y=H(toe.x,toe.z)-.13;
    wood([knuckle,elbow,toe],[.127,.094,.012],shade,lit,8,8);
   }
   if(j===1||j===3||j===6){
    const tendril=Array.from({length:9},(_,k)=>{
     let t=k/8,f=foot(.21+.68*t,.34*(1-t)+.127);
     f.x+=.114*sin(2*PI*t+a);f.z+=.113*cos(2*PI*t-a);
     return f;
    });
    const creep=wood(tendril,[.061,.053,.019],0x153e38,0x71a950,6,13);
    for(let k=0;k<12;k++){
     let p=creep.getPoint(.1+.9*k/12),b=k*2.401+j;
     sprig(p,V(cos(b),.48,sin(b)).normalize(),.42+.136*cos(b+6),.143,C(0x134637),C(0x73b54c));
    }
   }
  }
 }
 seed=12010;
 for(const t of trees)tree(...t);
 seed=5077;
 for(let j=0;j<15;j++){
  let a=TAU*j/15,r=rnd(34.2,36.8),x=r*sin(a),z=-r*cos(a);
  if(z<0&&x<18&&x>-24||z>8&&Math.abs(x)<18.6)continue;
  tree(x,z,j%2?1:-1,rnd(.35,.59),false);
 }
 tree(1.94,-27.2,1,.386,false);tree(23.42,-27.4,-1,.506,false);
 for(let i=0;i<18;i++){
   const n=i%2===0?1:-1,x=n*rnd(21.47,32.11),z=rnd(-31.7,-25.9),S=rnd(1.06,1.83)*(x<0?.67:1);
   spray(gpos(x,z,.99*S),S*1.42,S*1.39,S,0,rnd(-.095,.08));
   const reserve=seed;
   for(let k=0;k<5;k++){
    let a=k*2.37,S1=rnd(.42,.77)*S;
    spray(gpos(x+cos(a)*S,z+sin(a)*S,.72*S+S1*1.1),S1,S1*.87,S1*.87,0,rnd(-.16,.04));
   }
   seed=reserve;
 }
 for(let i=0;i<88;i++){
  let x=rnd(-36,36),z=rnd(-33.8,-28.4),g=bell(x,z,-13,-25,4.5,14),r=rnd(.72,2.36)*(.97-.8*g);
  if(g>.49)continue;
  const base=gpos(x,z,.12+r*.32);
  spray(base,r*1.15,r*rnd(.59,1.36),r,0,sat((x+12)*.022)*.15-.11)
 }
 flush('老树 · 分叉树冠、叶丛与根系');
 // Open cup: each petal is a cupped surface, with a recessed seam,
 // a curling point, and independently shaded margins. No camera-facing cards.
 function lily(pos,size,rotation=0){
  const {x,y,z}=pos,U=V(1,0,0),N=V(-.484,.69,.637).normalize(),B=U.crossVectors(V(0,1,0),N).normalize().clone().cross(N).normalize(),world=(a,b,c)=>pos.clone().addScaledVector(U,a*size).addScaledVector(N,b*size).addScaledVector(B,c*size)
  for(let layer=0;layer<2;layer++)for(let i=0;i<7-layer;i++){
   let theta=i*TAU/(7-layer)+layer*.49+rotation+.041*sin(i*7.35),L=rnd(.89,1.11)*(layer?.775:1.13),slope=(layer?.61:.139)+rnd(-.052,.086)
   if(sin(theta)>0){L*=1-.326*sin(theta);slope*=1-.69*sin(theta)}
   let stem=C(layer?0xd62d6e:0x972361),edge=C(layer?0xffde83:0xffbe93),mid=C(layer?0xf85d80:0xea6692)
   const rows=26,cols=24;
   for(let k=0;k<=rows;k++)for(let n=0;n<=cols;n++){
    let t=k/rows,v=n/cols*2-1,r=L*(.018+t),w=(.035+.328*Math.pow(max(0,sin(t*PI)),.79))*v*(1-t*.15),h=(layer*.074*s(t*3.7)+slope*t+.104*t*t*t-.074*sin(t*PI)+.164*v*v*sin(PI*t)+.021*sin(v*4+theta*3)*t*t);
    let a=r*cos(theta)-w*sin(theta),b=r*sin(theta)+w*cos(theta);
    let dye=stem.clone().lerp(mid,s(t*2.09)).lerp(edge,s((t-.41)/.63)*(1-.47*abs(v)))
    dye.multiplyScalar(1-.155*abs(v)+.11*cos(v*3.3+theta)+.065*sin(v*9+t*2)+.066*sin(v*24+.68*sin(t*7)));
    if(n===0||n===cols||k===rows)dye.lerp(C(0xffb762),.42);
    let m=pt(world(a,h,b),dye,.027*t*t);veins.push([m,t,v,1]);
    if(n&&k)quad(m,m-1,m-cols-2,m-cols-1)
   }
  }
  sphere(world(0,.062,0),size*.215,size*.112,size*.222,0xea7229,0xffdf33);
  for(let n=0;n<37;n++){
   let a=n*2.413,r=.075+.129*sqrt(n/37);
   const p=world(r*cos(a),rnd(.127,.229),r*sin(a));
   wood([world(.76*r*cos(a),.07,.76*r*sin(a)),world(.9*r*cos(a),.13,.9*r*sin(a)),p],[.021*size,.011*size],0xf98c18,0xffed68,6,4,0);
   sphere(p,.021*size,.036*size,.022*size,0xff9a17,0xfff79d,8,5)
  }
 }
 let veinsEnabled=true;seed=82032;const fx=9.65,fz=11.;
 for(let j=0;j<21;j++){
  let a=j*2.41,s=rnd(2.32,3.74),b=gpos(fx+cos(a)*s,fz+sin(a)*s,rnd(.091,.48))
  leaf(gpos(fx,fz,.24),b,rnd(.35,.53),V(0,1,0),0x0d4c47,pick([0x287658,0x26825a,0x2d9c76]),10)
 }
 wood([gpos(fx,fz,-.045),gpos(fx+.18,fz-.41,1.03),gpos(fx,fz,1.86)],[.33,.22,.41],0x175b44,0x70bf61,13,12,.027);
 sphere(gpos(fx+.18,fz-.27,1.44),.81,.58,.58,0x0f564b,0x65bd52,15,10,.045)
 lily(gpos(fx,fz,1.91),2.85,.227);obstacles.push({x:fx,z:fz,r:1.33});
 flush('霞灯 · 重瓣、花托和花药',true);veinsEnabled=false;
 // The edges of the footpath are grassy but stay walkable. Wispy and
 // wide-leaved species cluster in different zones, aligned with the slope.
 seed=37011;
 function clear(x,z){
  return abs(x-trailX(z))<(.48+.19*sin(z*3))||abs(x-13.6)<2.84&&abs(z+20.5)<2.09||abs(x+8.3)<2.84&&abs(z+2.9)<1.56
 }
 function bladeFan(at,scale,clr,n=5){
  scale*=1-.81*bell(at.x,at.z,11.4,1.38,1.52,1.04);
  const porch=at.x>7.62&&at.x<18.2&&at.z< -11.72&&at.z> -20.14;
  if(porch){
   // No tuft through the stair or gravel. Consume the same random sample
   // budget so editing the yard cannot move a blade in the rest of the field.
   const lip=abs(at.x-upperTrack(at.z));
   if((at.z< -17.65&&abs(at.x-13.25)<1.24)||lip<.48){
    for(let i=0;i<1+4*n;i++)rnd();return;
   }
   scale*=.64+.165*cos(at.x*2.652+at.z*2.1);
   clr=clr.clone().lerp(C(0x8eb33b),.71);
   pocket(at.x,at.z,.58*scale,.51*scale,.42);
  }
  if(!porch)imprint(at.x,at.z,.56*scale,.56*scale,.41);
  const theta=rnd(0,TAU),base=pt(at,clr.clone().multiplyScalar(.36)),
        draft=V(.16+.26*sin(at.z*1.87-at.x),0,.17*sin(at.z*.68+at.x*.75)),
        detail=porch||at.z>-3&&abs(at.x)<16.4;
  for(let i=0;i<n;i++){
   const a=theta+2.4*i+sin(i),u=.178*scale*rnd(.53,1.21),
      r=scale*rnd(.26,1.03),h=scale*rnd(.47,1.23),v=V(sin(a)*r,0,cos(a)*r),
      curl=.43*cos(a*3.51),side=V(cos(a+curl),.22*sin(a),-sin(a+curl)),
      c=clr.clone().multiplyScalar(rnd(.85,1.22));
   c.lerp(C(0x44833b),.24+.09*cos(theta));
   const sharp=detail&&h>.185,stops=porch?4:sharp?3:1;
   for(let j=1;j<=stops;j++){
    const t=j/(stops+1),spread=u*(.32-.16*t+.044*sin(PI*t));
    const p=at.clone().addScaledVector(v,t*(.31+.69*t)).addScaledVector(draft,h*t*t).addScaledVector(side,curl*h*sin(t*PI)*.19);
    p.y+=h*t+.4*r*sin(t*PI)-.12*r*t;
    const left=c.clone().multiplyScalar(.42+.51*t);
    const right=c.clone().multiplyScalar(.67+.61*t).lerp(C(0xbcce51),.093*t);
    const k=pt(p.clone().addScaledVector(side,spread),left,h*.071*t);
    pt(p.clone().addScaledVector(side,-spread),right,h*.071*t);
    if(j===1)fan(base,k,k+1);else quad(k-2,k-1,k+1,k);
   }
   const tip=at.clone().add(v).addScaledVector(draft,h);
   tip.y+=h-.13*r;
   let end=pt(tip,c.lerp(C(0xc5da62),.143),h*.094);
   fan(end-1,end-2,end)
  }
 }
 for(let i=0;i<4300;i++){
   let x=rnd(-21,21),z=rnd(-23,18);
   if(i<1010)x=trailX(z)+rnd(.56,2.04)*(rnd()>.5?1:-1);
   if(clear(x,z))continue;
   let light=1-shadeGarden(x,z),s1=rnd(.11,.47),ground=meadow(x,z),shade=ground.clone().lerp(C(0xa6c343),rnd(.03,.34)*light),cadence=.5+.28*sin(.72*x-1.36*z)+.23*cos(1.87*x+.42*z);
   if(cadence<.29)continue;
   bladeFan(gpos(x,z,-.019),s1*(.75+.53*cadence),shade.multiplyScalar(rnd(.86,1.23)),6);
 }
 const seedBeforeVerge=seed;
 for(let i=0;i<390;i++){
   const z=rnd(-8,15),x=trailX(z)+rnd(.44,1.34)*(rnd()<.5?-1:1);
   const colour=meadow(x,z).lerp(C(0x79a541),rnd(.1,.48));
   bladeFan(gpos(x,z,-.028),rnd(.106,.324),colour,4)
 }
 // Thin blades touching the foot of the shell, leaving its centre legible.
 for(let i=0;i<21;i++){
  const x=rnd(10.87,12.45),z=1.31+.27*cos(4.55*x)+rnd(-.167,.166);
  bladeFan(gpos(x,z,-.024),rnd(.41,.72),C(pick([0x80ad3a,0x6c9f32,0xaccf43])),6);
 }
 seed=seedBeforeVerge;
 flush('风行草梢',true);
 // Ferns and broadleaf herbs populate eddies in the grass. Separate
 // values for inner/outer leaves let the viewer read the clump silhouette.
 const herb=(x,z,size,number=8)=>{
  size*=1-.95*bell(x,z,11.4,1.38,1.68,1.11);
  const shadow=shadeGarden(x,z),r=gpos(x,z,-.025),c=pick([0x4c9845,0x92b24d,0x679f4d,0x389269]);
  for(let i=0;i<number;i++){
   let a=i*2.39+.3*x,b=i/number,L=rnd(.74,1.3)*size,
    tip=r.clone().add(V(cos(a)*L*(1-b*.63),(.39+.68*b)*L,sin(a)*L*(1-b*.63))),
    hi=C(c).lerp(C(0x096957),.64*shadow).lerp(C(0xc3d94b),b*.34*(1-.77*shadow));
   leaf(r,tip,L*(.115+.086*(1-b)),V(.31,.9,.38),0x12493a,hi,5)
  }
 };
 for(const [X,Z,R,U,n] of [[-10.84,10.19,3.1,1.55,17],[11.9,10.1,3.71,1.58,21],[-4.5,13.06,3.2,.92,15],[5.97,13.12,2.82,1.17,13],[-12.2,-2.9,2.45,1.51,12],[-4.5,-2.89,2.13,.96,11],[11.83,1.59,2.38,.87,12],[-15.4,.2,2.2,2.7,12],[16.7,-18.02,2.4,1.3,15]]){
  for(let j=0;j<n;j++){
   let a=j*2.409,t=sqrt((j+.12)/n),x=X+cos(a)*t*R,z=Z+sin(a)*t*U;
   if(clear(x,z)||hypot(x-9.65,z-11)<1.96)continue;
   herb(x,z,rnd(.41,1.29)*(1-.52*t)*(X<-8&&Z>5?1.62:1),8);
  }
 }
 // Iris, hart's-tongue and fern occupy different strata of the understorey.
 // The strip follows the grain: a flared foot, a folded rib and a bowed tip.
 function ribbon(foot,angle,len,rise,returnY,w,pigment,twist,segments=10){
  let radial=V(cos(angle),0,sin(angle)),flank=V(-sin(angle),0,cos(angle)),
      cool=pigment.clone().lerp(C(0x003f3e),.72),gold=pigment.clone().lerp(C(0xebdd66),.32),
      forward=sin(angle)*.21-.13*cos(angle),bend=sin(angle*12.45)*.13*len;
  let edge=foot.clone().addScaledVector(radial,len);
  let land=max(returnY,H(edge.x,edge.z)+.055-foot.y);
  const axis=t=>{
    const p=foot.clone().addScaledVector(radial,len*t*(.19+.81*t)).addScaledVector(flank,bend*sin(PI*t));
    p.y+=mix(0,land,t)+rise*sin(PI*t*.94);
    return p;
  };
  for(let i=0;i<=segments;i++){
   let t=i/segments,p=axis(t),rot=twist*t+.19*sin(4.1*t+angle),
       arc=w*Math.pow(max(0,sin(PI*t)),.58)*(1.22-.55*t)*(.97+.061*sin(17*t+3*angle)),
       stem=flank.clone().multiplyScalar(cos(rot));stem.y+=sin(rot);
   for(let j=0;j<5;j++){
    let v=[-1,-.078,0,.081,1][j],q=p.clone().addScaledVector(stem,v*arc);
    q.y+=arc*(.34*(1-abs(v))+.08*cos(4.63*t+1.1*v));q.addScaledVector(radial,.24*arc*abs(v));
    let lit=sat(.28+t*.41+.35*sin(t*PI)-.2*v+.02*sin(7.67*t+angle*2)+forward);
    const c=cool.clone().lerp(pigment,lit).lerp(gold,s(t*1.46-.44)*(.33+.29*forward));
    if(j===2)c.lerp(gold,.49);
    if(j===4)c.multiplyScalar(.66);
    let k=pt(q,c,.029*t*t);if(i&&j)quad(k,k-1,k-6,k-5)
   }
  }
  return axis;
 }
 function swordPlant(x,z,size,base,count=8){
  const at=gpos(x,z,-.063),offset=rnd(0,TAU);
  imprint(x,z,.62*size,.64*size,.73);
  for(let j=0;j<count;j++){
   const t=j/count,d=offset+2.39*j,scale=size*rnd(.7,1.18);
   const L=(1.01-.62*t)*scale,R=(.32+.27*t)*scale,D=(.11+.94*t*t)*scale;
   const c=C(base).multiplyScalar(rnd(.83,1.24));
   ribbon(at,d,L,R,D,scale*(.151-.041*t),c,rnd(-.73,.87),8)
  }
 }
 function fern(x,z,L,pigment){
  let base=gpos(x,z,-.051),azimuth=rnd(0,TAU),dark=C(0x144f43);
  for(let i=0;i<6;i++){
   const a=azimuth+2.39*i,long=L*rnd(.67,1.12),t=i/6;
   let stem=ribbon(base,a,long*(1.17-.73*t),long*.38,long*(.22+.72*t),.023*long,C(pigment),.09,8);
   const axis=V(cos(a),0,sin(a)),side=V(-sin(a),0,cos(a));
   for(let j=2;j<=10;j++){
    const u=j/11,p=stem(u),size=long*.256*sin(2.87*u+.28);
    for(let sign of [-1,1]){
     let d=axis.clone().multiplyScalar(.32+.52*u).addScaledVector(side,sign*(1-.47*u));
     d.y=.32+.29*cos(2.42*u)+sign*.06;
     let c=C(pigment).lerp(C(0x94bf52),.47*u).multiplyScalar(rnd(.76,1.26));
     sprig(p,d.normalize(),size*(sign===1?1:.92),.31*size,dark.clone().lerp(c,.36+.27*u),c)
    }
   }
  }
 }
 seed=64110;
 for(const [x,z,n,c] of [
    [-9.22,11.53,1.69,0x278660],[-8.2,11.54,1.04,0x379154],[-10.18,12.14,1.14,0x2e8568],
    [-6.17,12.46,1.63,0x2e855a],[-6.77,13.91,1.63,0x206e5d],[-4.06,13.94,1.31,0x176c56],
    [-2.56,14.2,1.2,0x33815e],[-2.4,14.81,1.4,0x2b684d],[-2.02,15.47,1.22,0x2f845e],
    [2.69,15.08,1.66,0x166450],[4.37,14.34,1.49,0x278259],[5.26,13.66,1.15,0x397643],
    [6.73,13.25,1.47,0x216d52],[8.02,12.9,1.2,0x248971],[11.14,8.91,1.55,0x2a9965],
    [10.47,8.6,1.72,0x397f40],[12.46,8.43,2.1,0x3f873f],
    [-13.85,-1.72,1.16,0x358856],[-11.52,-2.01,.91,0x53a148],[-4.44,-1.77,1.01,0x519840],
    [10.68,.94,.91,0x538c43],[12.81,.16,.94,0x2e855a]]){
  swordPlant(x,z,n,c,8)
 }
 for(const p of [[-8.51,11.54,1.64,0x52a552],[-5.59,12.92,1.19,0x46934c],[-3.36,14.25,1.32,0x61a64e],[2.48,13.94,1.54,0x52914b],[5.76,13.44,1.24,0x408958],[6.61,14.25,1.27,0x519055],[11.96,8.45,1.36,0x73aa37],[-12.85,-1.89,1.22,0x419c4d],[-4.73,-2.26,1.18,0x689942]])fern(...p);

 // Edge pockets from short stonecrop leaves to arching ferns. Roof drip
 // and footsteps interrupt the bands before they reach the threshold.
 const saveUnderstory=seed;seed=671416;
 for(let i=0;i<75;i++){
   const z=rnd(-17.85,-12.47),x=upperTrack(z)+(i%2?1:-1)*rnd(.52,1.66);
   if(z< -17.55&&abs(x-13.253)<1.16)continue;
   const size=rnd(.067,.204)*(.84+.23*sin(z*3.5+x));
   pocket(x,z,size*.83,size*.68,.58);
   const base=gpos(x,z,-.022),az=rnd(0,TAU),color=C(pick([0x7caa38,0x528943,0x80ad47,0x558d39]));
   for(let k=0;k<5;k++){
     const theta=az+k*2.389,n=size*rnd(.78,1.21),rise=n*rnd(.27,.81),dir=V(cos(theta),rise/n,sin(theta)).normalize();
     sprig(base,dir,n,n*.23,C(0x20492c),color.clone().multiplyScalar(rnd(.93,1.34)))
   }
 }
 for(const [x,z,l,col] of [[12.084,-17.53,.414,0x91ae36],[12.291,-17.31,.254,0x7cb44f],[14.27,-17.66,.54,0x629035],[14.29,-16.93,.321,0x87ae37],[14.03,-16.24,.341,0x72962e],[11.59,-16.38,.425,0x8aaf38],[10.76,-15.24,.361,0x5b8e32],[13.91,-15.22,.34,0x52893d],[11.49,-14.37,.41,0x8faa34],[11.8,-13.55,.267,0x6b9a3a],[13.86,-13.82,.32,0x89ad36],[10.31,-14.08,.392,0x8db243]]){
   pocket(x,z,.73*l,.67*l,.61);swordPlant(x,z,l,col,6);
 }
 seed=saveUnderstory;
 flush('林缘 · 蕨叶暖阴与车前草',true);
 // Distinguishable species: multi-ray marguerites, four-cupped poppies,
 // five-lobed primrose and tiny forget-me-not sprays.
 function floret(base,r,h,petals,col,isNear){
  let a=rnd(0,TAU),lean=rnd(.27,.9),d=rnd(.08,.23),centre=base.clone().add(V(cos(a)*d,h,sin(a)*d)),
      dir=V(rnd(-.48,.41),1-lean*.55,lean+.15).normalize(),u=dir.clone().cross(V(1,0,0)).normalize(),v=dir.clone().cross(u).normalize(),
      t0=rnd(0,TAU),float=.077*h,tint=shadeGarden(base.x,base.z),pen=C(col).multiplyScalar((1-.57*tint)*rnd(.79,1.06));
  if(base.x>6.97&&base.x<18.8&&base.z< -11.54&&base.z> -20.48){
   // Preserve the remainder of the field's established deterministic sequence.
   for(let i=0;i<petals*2;i++)rnd();
   return;
  }
  imprint(base.x,base.z,.41*h,.38*h,.43);
  if((abs(base.x+7.74)<3.22&&abs(base.z-3.27)<2.29&&r>.089) ||
     (abs(base.x-.28)<4.52&&abs(base.z-9.62)<3.14&&r>.127)){
   for(let i=0;i<petals*2;i++)rnd();
   const germ=seed;seed=(germ^1507)>>>0;
   orchardFlower([base.x,base.z],r,h,min(7,petals),[col],a,.76);
   seed=germ;return;
  }
  const at=(a,j,z)=>centre.clone().addScaledVector(u,r*j*cos(a)).addScaledVector(v,r*j*sin(a)).addScaledVector(dir,r*z);
  const stemAt=t=>base.clone().lerp(centre,t).add(V(.23*h*sin(a)*sin(PI*t),0,-.22*h*cos(a)*sin(PI*t)));
  const bends=isNear?4:2,w=isNear?.0086:.0072;let stalkCrown;
  for(let i=0;i<=bends;i++){
   let t=i/bends,p=stemAt(t),side=V(.976,0,.195).multiplyScalar(w*(1.13-.34*t));
   let node=pt(p.clone().add(side),C(0x47692d).lerp(C(0x87a449),t),float*t);
   pt(p.clone().sub(side),C(0x365e37).lerp(C(0x689141),t),float*t);
   stalkCrown=node;
   if(i)quad(node-2,node-1,node+1,node)
  }
  if(isNear||base.z>-2)for(let j=0;j<2;j++){
   const t=a+2.78*j,b=.17+.21*j,dir=V(cos(t),.37+sin(t)*.14,sin(t)).normalize();
   const left=floor(b*bends)/bends;
   const base=stemAt(left).lerp(stemAt(left+1/bends),b*bends-floor(b*bends));
   const start=W.length;
   sprig(base,dir,h*(j?.53:.64),min(.107,max(h*.09,r*.31)),C(0x315f32),C(0x75ab43));
   for(let k=start;k<W.length;k++)W[k]=float*b;
  }
  const central=pt(centre.clone().addScaledVector(dir,r*.18),C(0xffcd39).multiplyScalar(1-.56*tint),float);
  fan(stalkCrown,stalkCrown+1,central);
  for(let i=0;i<petals;i++){
   let phi=t0+i*TAU/petals,b=PI/petals,L=rnd(.84,1.14),cup=petals===4?.37:.14;
   let lo=C(0xea9740).lerp(pen,.52).multiplyScalar(.66),warm=pen.clone().multiplyScalar(rnd(.85,1.05)),rim=warm.clone().lerp(C(0xfff5c6),.113*(1-tint));
   let f=pt(at(phi,.18,.058),lo,float);
   pt(at(phi-b*.94,.639,cup*.54),warm.clone().multiplyScalar(.75),float);
   pt(at(phi-b*.604,L*.899,cup*.96),warm,float);
   pt(at(phi-b*.325,L*.991,cup*1.16),rim,float);
   pt(at(phi,L*.98,cup*.86),warm,float);
   pt(at(phi+b*.316,L,cup*1.09),rim,float);
   pt(at(phi+b*.641,L*.875,cup*.918),warm,float);
   pt(at(phi+b*.926,.61,cup*.62),warm.clone().multiplyScalar(.78),float);
   const next=i?f-9:central+1+9*(petals-1);
   fan(f,f+1,f+2);fan(f,f+2,f+4);fan(f+2,f+3,f+4);
   fan(f,f+4,f+6);fan(f+4,f+5,f+6);fan(f,f+6,f+7);
   fan(f,f+1,next);fan(next,next+7,f+1);
   const pollen=pt(at(phi,.242,.15),C(0xf89b14),float);
   fan(central,pollen,next+8);quad(f,pollen,next+8,next);
  }
 }
 const ivory=[0xfff8d1,0xfbf4dc,0xffebae],sunny=[0xffc22d,0xfdd642,0xffb00b],coral=[0xf3663e,0xea6135,0xff8745],blue=[0x76c9d1,0x98dacc,0x86c4dc];
 const islands=[
  [-8.86,1.57,1.76,1.28,9,.105,blue,5],[-11.2,2.84,1.52,1.34,6,.116,sunny,6],[-4.72,.43,1.06,.82,4,.085,ivory,7],
  [-12.3,3.1,2.7,.84,9,.107,ivory,5],[5.23,4.24,1.29,.92,7,.139,sunny,6],[7.04,3.83,1.26,1.32,6,.134,coral,4],[9.6,5.71,1.59,.98,7,.123,sunny,6],
  [-7.57,10.92,1.59,1.28,6,.133,ivory,8],[-4.73,10.48,1.33,.89,7,.14,ivory,6],[-2.61,8.22,.84,.93,3,.108,sunny,7],
  [2.19,10.24,1.38,.99,5,.115,ivory,7],[5.7,10.9,.91,1.36,4,.13,coral,4],[4.64,13.28,1.56,.85,5,.11,sunny,7],
  [10.36,-15.78,3.6,1.72,12,.128,ivory,5],[14.36,-12.25,2.1,1.62,10,.121,sunny,6],[7.3,-15.87,1.12,2.23,8,.116,[0xfaa79c,0xffceb2],5]
 ];
 for(const [x,z,a,b,n,r,pal,petals] of islands)for(let j=0;j<n;j++){
   let phase=2.39*j,span=sqrt((j+.21)/n),x0=x+a*span*cos(phase),z0=z+b*span*sin(phase)+.29*cos(.71*x0),size=rnd(.64,1.27)*r;
   let count=rnd(2,6);
   for(let t=0;t<count;t++){
    let xx=x0+rnd(-.4,.4),zz=z0+rnd(-.41,.41);
    if(clear(xx,zz)||zz>8.38&&xx>-.5&&xx<3.4&&abs(xx-trailX(zz))<1.41)continue;
    let radius=size*rnd(.68,1.27);
    floret(gpos(xx,zz,-.012),radius,radius*1.56+rnd(.123,.331),petals,pick(pal),zz>1.42);
   }
 }
 for(let i=0;i<113;i++){
  let x=rnd(-21,21),z=rnd(-21,16);if(clear(x,z))continue;
  let pal=pick([ivory,ivory,sunny,blue]),r=rnd(.061,.11);
  for(let j=0;j<3;j++)floret(gpos(x+rnd(-.42,.42),z+rnd(-.34,.34)),r*rnd(.68,1.07),rnd(.17,.35),5,pick(pal),false)
 }
 // A late-flowering fringe on either side of the entry; clear at the ford.
 seed=41387;
 for(const [x,z,n,lo,hi] of [[-7.39,12.46,7,.42,.72],[-6.28,12.17,5,.53,.81],[-5.7,11.95,3,.51,.69],[-4.64,12.43,4,.39,.65],[3.06,12.58,7,.43,.66],[4.01,11.97,6,.54,.77],[4.51,12.25,4,.47,.6],[5.02,12.94,3,.48,.75]]){
  for(let i=0;i<n;i++){
   let a=i*2.39,l=.53*sqrt((i+.3)/n),p=gpos(x+cos(a)*l,z+sin(a)*l*.84,-.022);
   floret(p,rnd(.104,.169),rnd(lo,hi),i%2?7:8,pick([0xffefc0,0xfff5d5,0xffffee]),true);
  }
 }

 // Doorstep herbarium. A flower continues to have thickness, curl, a reverse
 // side and a leaf joint even when viewed from behind or below. The fixed stem
 // rings carry the same sway as their attached leaf roots and flower bases.
 function orchardFlower(root,r,h,n,palette,axis,slant){
   const rad=h*rnd(.164,.389),a=axis+rnd(-.55,.55),turn=rnd(-.17,.19),seedAngle=rnd(0,TAU);
   const origin=gpos(root[0],root[1],-.027);
   pocket(origin.x,origin.z,.47*h,.38*h,.39);
   pocket(origin.x,origin.z,stalkRadius(r),stalkRadius(r),.77);
   function stalkRadius(rad){return max(.052,.58*rad);}
   const lean=V(cos(a),0,sin(a)),side=V(-sin(a),0,cos(a));
   const stemAt=t=>origin.clone().addScaledVector(lean,rad*(t*t-.18*sin(PI*t)))
     .addScaledVector(side,h*turn*sin(PI*t)).add(V(0,h*t,0));
   const force=t=>h*.051*t*t;
   const minGreen=C(0x21422b),midGreen=C(0x467630),green=C(0x8cb42d);
   const stalk=min(.014,.0037+.044*r),rib=5,steps=8;
   for(let i=0;i<=steps;i++){
     const t=i/steps,q=stemAt(t),radius=stalk*(1.06-.39*t+.51*Math.pow(t,14));
     const level=W.length;
     for(let j=0;j<rib;j++){
       const d=j*TAU/rib+seedAngle,k=.5-.38*cos(d)+.23*sin(d);
       let col=minGreen.clone().lerp(midGreen,.29+.49*t).lerp(green,sat(k*.61+.16*t-.19));
       pt(q.clone().add(V(radius*cos(d),0,radius*sin(d))),col,force(t));
     }
     if(i)for(let j=0;j<rib;j++){
       let a=level+j,b=level+(j+1)%rib;
       quad(a-rib,b-rib,b,a);
     }
   }
   for(let l=0;l<3;l++){
     const t=[.25,.375,.625][l],node=stemAt(t),az=a+1.08+2.705*l+rnd(-.52,.52),
       R=V(cos(az),0,sin(az)),F=V(-sin(az),0,cos(az)),length=h*rnd(.45,.68)*(1.-.17*l),
       width=length*rnd(.155,.254),tilt=rnd(-.31,.47),shade=midGreen.clone().multiplyScalar(rnd(.74,1.14));
     const from=pt(node,minGreen,force(t));
     pocket(node.x+.79*h*t+.51*R.x*length,node.z-.35*h*t+.52*R.z*length,.59*length,.44*length,.33);
     for(let row=1;row<5;row++){
       const k=row/5,w=width*Math.pow(sin(k*PI),.78),y=length*(.35*k+.205*sin(k*PI)),
         q=node.clone().addScaledVector(R,length*k).addScaledVector(F,width*tilt*sin(k*PI)).add(V(0,y,0));
       for(let j=-1;j<=1;j++){
         const p=q.clone().addScaledVector(F,w*j);
         p.y+=w*(j*tilt+.29*(1-abs(j))-.11*k);
         const tint=shade.clone().lerp(green,sat(.19+.44*k+.085*j+.12*cos(az))).multiplyScalar(j===0?1.13:j>0?.66:.85);
         let m=pt(p,tint,force(t)+.019*k*length);
         if(j>-1){if(row===1)fan(from,m-1,m);else quad(m-4,m-3,m,m-1)}
       }
     }
     const tip=pt(node.clone().addScaledVector(R,length).add(V(0,length*.36,0)),green,force(t)+.019*length);
     fan(tip-3,tip-2,tip);fan(tip-2,tip-1,tip);
   }
   // Twist each corolla about its own oblique axis. Colour the back in
   // reflected violet light and let the scalloped margins catch the sky.
   const head=stemAt(1),rise=rnd(.19,.68),norm=V(.27*cos(a)+rnd(-.37,.37),rise,slant+rnd(-.18,.28)).normalize(),
     U=norm.clone().cross(V(1,0,0)).normalize(),B=norm.clone().cross(U).normalize(),
     at=(u,v,e)=>head.clone().addScaledVector(U,u*r).addScaledVector(B,v*r).addScaledVector(norm,e*r),
     polar=(th,L,w,y)=>at(L*cos(th)-w*sin(th),L*sin(th)+w*cos(th),y),
     d=force(1),rim=C(pick(palette)),rootColor=rim.clone().lerp(C(0xad5d36),.62),cold=C(0xaa8b99),cup=rnd(.08,.23),
     center=.175+.036*cos(a),halo=TAU/n;
   // Resolve a slightly broader imprint for the head than for its leaf
   // junctions, since its offset follows the sun vector much farther.
   for(let k=1;k<=6;k++){
     const stem=stemAt(k/6);pocket(stem.x+.79*h*k/6,stem.z-.35*h*k/6,.039+.078*h,.034+.045*h,.23);
   }
   pocket(head.x+.79*h,head.z-.35*h,1.36*r,1.18*r,.38);
   for(let i=0;i<n;i++){
     const phi=seedAngle+i*halo+rnd(-.045,.045),span=rnd(.93,1.13),curl=cup+rnd(-.11,.12),
       skew=rnd(-.115,.107),breadth=rnd(.78,1.12)*sin(PI/n)*.94,
       bounce=.85+.153*sat(.51+.46*sin(phi-.56)),paint=rim.clone().multiplyScalar(bounce),
       lip=paint.clone().lerp(C(0xfff6d0),.118),start=pt(polar(phi,.037,0,.036),rootColor,d);
     // Cross-sections widen late, then fold back to a scooped tip. Each
     // outside edge rolls away on a different radius instead of a star fan.
     for(let j=1;j<=5;j++){
       const t=[0,.225,.51,.799,.949,1][j],half=[0,.348,.74,.924,.66,.265][j]*breadth;
       const y=curl*t*t+.094*(1-sin(PI*t))-.068*sin(PI*t);
       const dye=rootColor.clone().lerp(paint,s((t-.031)*1.43)).lerp(lip,s((t-.67)*3.11));
       for(let k=-1;k<=1;k++){
         const l=span*(t+.046*k*skew-(j===5?(k===0?.028:0):.01*k*k));
         const w=k*half*(1+skew*k)+.58*skew*t;
         const lift=y+.07*k*k*sin(t*PI)+skew*k*t*.51+(j===5?.042*k*k:0);
         const col=dye.clone().lerp(cold,(k===-1?.21:k===1?.064:0)*(1.-.59*t));
         if(k===0)col.multiplyScalar(.94+.1*t);
         if(k===1&&j>=3)col.multiplyScalar(.94);
         const idx=pt(polar(phi,l,w,lift),col,d);
         if(k>-1){if(j===1)fan(start,idx-1,idx);else quad(idx-4,idx-3,idx,idx-1)}
       }
     }
   }
   // A domed amber pollen cushion, a darker green calyx, and unequal anthers.
   const rings=[[-.09,.039,0x4d7e29],[-.021,center*1.09,0x98a332],[.062,center*1.16,0xc75c15],[.161,center*.87,0xf79b12]],
     sides=9,begin=W.length;
   for(let i=0;i<rings.length;i++){
     const [y,rad,c]=rings[i];
     for(let j=0;j<sides;j++){
       const th=TAU*j/sides+seedAngle;
       pt(polar(th,rad*(1+.059*cos(3*th)),0,y),C(c).multiplyScalar(.91+.23*sin(th)),d);
       if(i){const ix=begin+i*sides,first=ix+j,next=ix+(j+1)%sides;quad(first-sides,next-sides,next,first)}
     }
   }
   const peak=pt(at(0,0,.22),C(0xffcf35),d),beginPollen=peak-sides;
   for(let j=0;j<sides;j++){
     const first=beginPollen+j,next=beginPollen+(j+1)%sides;
     fan(peak,first,next);
     if(!j||j%3===0)continue;
     const th=TAU*(j+.5)/sides+seedAngle;
     const fleck=pt(polar(th,center*.68,0,rnd(.202,.254)),C(0xffe596),d);
     fan(first,next,fleck);
   }
 }
 const fieldBeds=[
   // x,z; elliptical drift; count; mature radius/height; flower family.
   [11.37,-14.22,.65,.46,7,.135,.576,0],[10.48,-14.94,.71,.68,6,.122,.52,0],
   [11.69,-15.68,.51,.66,4,.105,.5,1],[9.57,-16.34,1.19,.71,8,.112,.56,0],
   [8.49,-14.43,.85,.61,4,.092,.398,2],[13.82,-13.87,.52,.45,5,.132,.487,1],
   [14.62,-15.01,.79,.46,6,.105,.43,0],[15.48,-14.01,.71,.89,5,.097,.42,1],
   [12.04,-17.14,.34,.49,5,.118,.52,0],[11.26,-17.43,.48,.24,5,.08,.385,1],
   [14.45,-17.26,.46,.47,5,.109,.56,2],[14.18,-16.61,.35,.29,3,.084,.378,0],
   [15.69,-17.37,.67,.49,5,.078,.43,0],[9.36,-18.18,.64,.39,4,.076,.348,1],
   [16.85,-15.65,1.11,.64,6,.097,.468,2],[12.2,-13.19,.31,.29,3,.074,.367,0]
 ];
 const gardens=[[0xfff8e9,0xfffce6,0xf8f2da,0xffefd3],[0xffb638,0xffcd47,0xeb8434],[0xff8a70,0xffb58c,0xff9c7c,0xffdad3]];
 seed=94459;
 for(const [x,z,u,v,n,size,h,family] of fieldBeds){
   const az=rnd(0,TAU);
   for(let j=0;j<n;j++){
     // Recess the tall plants by the rail, opening room beside the sill.
     const [dx,dz]=x===12.04?[[-.143,.045],[-.044,.136],[-.11,-.066],[.135,.053],[.075,-.071]][j]
      :x===11.37&&j===5?[-.18,.008]:[0,0];
     const t=az+j*2.389+rnd(-.21,.29),dist=sqrt((j+rnd(.06,.37))/n),
       xx=x+dx+cos(t)*dist*u,zz=z+dz+sin(t)*dist*v,scale=rnd(.72,1.08)*(1.16-.29*dist);
     if(abs(xx-upperTrack(zz))<.48)continue;
     orchardFlower([xx,zz],size*scale*rnd(.82,1.13),h*scale*rnd(.83,1.16),family===1?7:pick([5,5,6,7]),gardens[family],t,rnd(.38,.93));
   }
 }
 flush('繁花 · 金盏、雏菊和四瓣野罂粟',true)
 function leaf(a,b,w,normal,base=0x105744,tip=0x71c550,n=7){
  let dir=b.clone().sub(a).normalize(),across=dir.clone().cross(normal).normalize(),up=across.clone().cross(dir).normalize();
  for(let i=0;i<=n;i++)for(let j=0;j<5;j++){
   const u=i/n,v=j*.5-1,p=Math.pow(max(0,sin(u*PI)),.85),point=a.clone().lerp(b,u).addScaledVector(across,w*p*v).addScaledVector(up,w*p*(.51-.31*abs(v)+.15*cos(3*u)));
   let tint=C(base).lerp(C(tip),sat(.12+.74*u-.21*v+.29*(j===2?1:0)));
   if(j===0||j===4)tint.multiplyScalar(.81);
   let m=pt(point,tint,.026*u);if(veinsEnabled)veins.push([m,u,v,2]);
   if(i&&j)quad(m,m-1,m-6,m-5)
  }
 }
 // Overhead canopy: two climbing shoots coil around the same catenary.
 // The lower runner tightens around the old vine, then trails off to a
 // curling green point. Foliage appears at pairs of irregular nodes.
 function catenary(t){return V(mix(-11.2,12.41,t),10.51+8.02*(t-.332)**2+.39*sin(7*t-2.4),10.06+.48*sin(5*t)-.24*cos(7*t))}
 let rope=Array.from({length:28},(_,j)=>catenary(j/27));
 wood(rope,[.16,.101,.136,.228],0x075344,0x459c41,12,64,.03)
 let wrap=Array.from({length:52},(_,j)=>{let t=j/51;return catenary(t).add(V(0,.36*sin(t*20.6)-.31+.12*cos(16*t),.35*cos(t*20.6)))});
 const tendril=wood(wrap,[.079,.064,.082,.134],0x105a42,0x65b347,8,88,.01)
 seed=21283;
 for(let j=1;j<27;j++){
  let t=(j+.33*sin(6*j))/27,root=tendril.getPoint(t),a=rnd(0,TAU),r=rnd(.37,.72);
  if(abs(t-.62)<.055||abs(t-.33)<.041)continue;
  for(let axis of [a,a+2.3]){
   let dir=V(cos(axis),sin(axis)*.84,rnd(-.46,.48)),tip=root.clone().addScaledVector(dir,r);
   leaf(root,tip,r*rnd(.18,.32),V(0,.22,1),0x135c48,0x58b54f,5);
  }
 }
 for(const [u,l,sense] of [[.153,.74,-1],[.449,.81,1],[.787,.69,-1]]){
  let p=tendril.getPoint(u),path=[];
  for(let i=0;i<23;i++){
   let q=i/22,d=q*TAU*1.13,sh=.45*(1-.8*q)*l;
   path.push(p.clone().add(V(sense*(.45*l-sh*cos(d)),sh*sin(d)-l*s(q*1.94),-.29*l*q)));
  }
  wood(path,[.041,.032,.008],0x0c4a3b,0x6dad40,7,22,.03);
 }
 for(const [t,S] of [[.572,.86],[.282,.493],[.713,.314]]){
  const base=catenary(t),bloom=base.clone().add(V(.24*S,-1.18*S,.24));
  wood([base,base.clone().add(V(-.18,-.6*S,.04)),bloom],[.098*S,.07*S],0x0b6242,0x84c842,7,10);
  const N=V(t<.4?.47:-.34,-.48,.83).normalize(),U=V(0,1,0).cross(N).normalize(),B=N.clone().cross(U).normalize();
  for(let q=0;q<12;q++){
   let a=q*2.39996,L=S*rnd(.64,.95)*(q>=7?.8:1.2),up=U.clone().multiplyScalar(cos(a)).addScaledVector(B,sin(a)),edge=up.clone().cross(N);
   for(let i=0;i<=9;i++)for(let j=0;j<=6;j++){
    const u=i/9,v=j/3-1,p=Math.pow(max(0,sin(u*u*PI)),.37);
    let p0=bloom.clone().addScaledVector(up,L*u).addScaledVector(edge,v*.287*L*p).addScaledVector(N,L*(.063*(q%3)+.19*v*v*p+.41*u*u+.035*cos(v*6)));
    let c=C(0xe67d15).lerp(C(0xffd421),s(u*1.34)).lerp(C(0xfff27a),u*u*.87).multiplyScalar(1.06-.24*abs(v));
    const k=pt(p0,c,.018+.041*u);if(i&&j)quad(k,k-1,k-8,k-7);
   }
  }
  sphere(bloom.clone().addScaledVector(N,S*.11),.212*S,.19*S,.19*S,0xd55d11,0xffb30b,12,8)
  for(let j=0;j<10;j++){
   let a=j*2.39996,b=bloom.clone().addScaledVector(N,S*.271).addScaledVector(U,.174*S*cos(a)).addScaledVector(B,.19*S*sin(a));
   sphere(b,.054*S,.056*S,.053*S,0xeb7e18,0xffce28,6,4);
  }
 }
 // Living canopy: grouped laterals hang with the weight of the buds.
 // Their tips bend toward clear sky. They have distinct light and dark sides
 // when viewed from below; do not stamp leaf cards across the opening.
 for(const [u,dx,dy,dz,scale] of [
   [.085,.77,-1.04,.42,1.26],[.112,1.21,-.339,-.36,.94],[.173,1.05,.996,.35,1.12],
   [.233,.29,-.27,.31,.54],[.312,.963,.71,-.42,.83],[.42,.81,.926,.32,.87],
   [.49,-.81,-.74,.087,.58],[.603,.713,1.13,.53,.84],
   [.683,1.38,-1.47,.47,1.07],[.781,.763,-2.09,-.52,1.41],[.856,-1.46,-1.33,.61,1.07],
   [.918,-1.084,-1.18,.23,1.38],[.969,-.71,-.73,.56,1.07]
 ]){
  const a=catenary(u),v=V(dx,dy,dz),n=V(0,.2,1).normalize(),side=n.clone().cross(v).normalize();
  const runner=wood([a,a.clone().addScaledVector(v,.33).addScaledVector(side,.19),a.clone().addScaledVector(v,.72).addScaledVector(side,.21),a.clone().add(v)],[scale*.071,scale*.039,.011],0x125b3d,0x75ab31,7,10,.017);
  for(let i=0;i<6;i++){
   const s=.21+.148*i,dir=runner.getTangentAt(s),pal=i%2===0?1:-1;
   const root=runner.getPointAt(s),end=root.clone().addScaledVector(side,pal*scale*(.58-.26*s)).addScaledVector(dir,scale*(.27+.36*s));
   end.z+=.153*cos(i*2.39);end.y-=.2*s;
   leaf(root,end,.178*scale*(1-.23*s),n,i%2?0x114f42:0x177242,pick([0x61ba41,0x448b44,0x8cc845,0x93b537]),7);
  }
  if(dy<-.97){
   const p=runner.getPointAt(.93);
   for(let j=0;j<3;j++){
    const q=p.clone().add(V((j-1)*.133*scale,.15*sin(4.74*j)-.21*scale,.09*cos(j*4.46)));
    wood([p,p.clone().lerp(q,.36).add(V(-.03,.04,-.07)),q],[.027,.014],0x235644,0x99bf33,5,5);
    sphere(q,.092*scale,.153*scale,.089*scale,0xd98115,0xffdb52,7,6,.08)
   }
  }
 }
 flush('空中花蔓 · 双生藤、羽叶与三盏金钟',true)
 // A grove of translucent-white seed heads. Each floret is a radial
 // umbrella; arched stems and paired reddish leaves establish scale.
 function plume(x,z,sz){
  sz*=1.17;const a=gpos(x,z,-.012),b=a.clone().add(V(rnd(-.29,.29),sz,0)),mid=a.clone().lerp(b,.57).add(V(rnd(-.23,.23),0,.035));
  wood([a,mid,b],[sz*.038,sz*.021],0x783741,0xf07452,7,9,.012);
  for(let j=0;j<5;j++){
   let theta=j*2.41,u=sz*rnd(.24,.53);
   const at=a.clone().lerp(mid,rnd(.12,.52)),to=a.clone().add(V(cos(theta)*u,sz*rnd(.41,.87),sin(theta)*u));
   to.y-=sz*.08;to.x+=sz*.051*sin(theta*2.31);
   leaf(at,to,.097*sz,V(0,.42,1),0x923e58,0xf88a68,11);
  }
  sphere(b,sz*.186,sz*.164,sz*.187,0x5fab92,0xfff5d3,12,7,.08);
  for(let j=0;j<38;j++){
   let a=j*2.39996,h=1-2*(j+.45)/38,u=sqrt(max(0,1-h*h)),dir=V(cos(a)*u,h,sin(a)*u);
   let len=rnd(.19,.269)*sz,cap=b.clone().addScaledVector(dir,len),side=V(sin(a),0,-cos(a)),cross=dir.clone().cross(side);
   const stem=pt(b.clone().addScaledVector(dir,.12*sz),C(0xacdaca)),high=C(0xfaf2ce).lerp(C(0x9edbc4),.34-.24*h);
   let n=pt(cap.clone().addScaledVector(side,.014*sz),high);pt(cap.clone().addScaledVector(side,-.014*sz),high);fan(stem,n,n+1);
   for(let l=0;l<3;l++){
    const f=l*TAU/3,edge=side.clone().multiplyScalar(cos(f)).addScaledVector(cross,sin(f));
    let p=cap.clone().addScaledVector(edge,.059*sz).addScaledVector(dir,.017*sz),d=edge.cross(dir);
    let k=pt(p.clone().addScaledVector(d,.019*sz),high);pt(p.clone().addScaledVector(d,-.019*sz),high);fan(n,k,k+1)
   }
  }
 }
 for(const pos of [[-8.44,9.99,1.19],[-7.74,9.14,1.45],[-7.51,10.3,.74],[-6.89,9.91,1.07],[-6.44,10.18,1.72],[-5.88,10.03,1.29],[-5.62,10.83,.87],[-4.13,12.08,1.18],[-4.66,12.61,.76],[4.24,12.98,.63]])plume(...pos)
 flush('白绒铃 · 纸伞种子与朱蕉',true)
 growGlade({T,V,C,H,pt,fan,quad,wood,leaf,sphere,ribbon,fern,sprig,blade,bladeFan,floret,gpos,swordPlant,trailX,pocket,flush,meadow,orchardFlower});
 return {root,heightAt,obstacles,update(t){time.value=t},trailX};
}
