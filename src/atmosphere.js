import {air,outColor} from './common.js'
import {clamp,smooth,noise,random,mix} from './layout.js'

const tau=2*Math.PI

// Bake a rounded cloud bank once rather than ray-marching half the display.
// R is a slope lit from above, G a sideways slope for the travelling sun,
// B the optical thickness, A coverage. All quantities are linear.
function cumulus(T,mobile){
 const width=mobile?1920:3584, height=width*3/16, scale=width/tau
 const foam=new Float32Array(width*height)
 const bytes=new Uint8Array(foam.length*4),seed=random(771592)
 function lobe(x,y,r,h,f,t){
  const l=Math.max(0,Math.floor(y-h)),u=Math.min(height,Math.ceil(y+h))
  for(let j=l;j<u;j++){
   const d=(j-y)/h,half=Math.sqrt(Math.max(0,1-d*d))
   for(let i=Math.floor(x-r*half);i<=x+r*half;i++){
    const ax=(i-x)/r
    const k=j*width+(i+width)%width
    const depth=Math.sqrt(Math.max(0,1-ax*ax-d*d))*(h+t)
    const z=depth*smooth(f-.022*scale,f+.027*scale,j)
    const q=Math.max(0,.012*scale-Math.abs(foam[k]-z))
    foam[k]=Math.max(foam[k],z)+q*q/(.048*scale)
   }
  }
 }
 // The large towers are drawn in angular coordinates. Broad, low skirts
 // and small side-lit daughter clouds share a sunward edge, not a row of
 // identical overlapping circles. Keep a clear run for the sun and moon.
 function billow(az,level,r,h,limit,depth=0,order=2){
  const x=az*scale,y=level*scale,t=depth*scale
  lobe(x+width*.5,y,r*scale,h*scale,limit*scale,t)
  if(!order)return
  const count=order===2?10:6
  for(let j=0;j<count;j++){
   const a=(j+seed()*.8)*tau/count
   const rise=Math.sin(a), drift=.65+.27*seed()
   const rad=.19+.24*seed()
   const height=h*(.21+.23*seed())
   const ay=level+h*drift*rise
   if(ay+height<limit)continue
   billow(az+r*drift*Math.cos(a),ay,r*rad,height,limit,
           (depth+h)*(Math.sqrt(1-drift*drift)+.093*seed()+.025)-height,order-1)
  }
 }
 const towers=[
  // Near the roof: a wind-blown tower over the blossom tree.
  [-1.24,.258,.264,.103],[-1.08,.317,.17,.139],[-.865,.275,.22,.109],
  [-.994,.389,.119,.128],[-.939,.467,.099,.102],[-.812,.363,.078,.079],
  [-.659,.254,.127,.066],[-.705,.332,.043,.034],
  // Above the valley: irregular rising shoulders, side lit by the sun.
  [-.468,.239,.205,.083],[-.37,.307,.116,.091],[-.328,.338,.064,.065],
  [-.291,.246,.136,.083],[-.206,.268,.067,.057],[-.142,.208,.083,.049],
  [-.076,.221,.039,.03],[-.56,.353,.045,.021],
  [.397,.196,.206,.068],[.465,.285,.179,.094],[.521,.327,.079,.081],
  [.322,.26,.073,.051],[.239,.215,.055,.036],[.655,.252,.109,.049]
 ]
 for(const [az,level,r,h] of towers){
  billow(az,level,r,h,Math.min(.205,level-h*.9))
 }
 // Secondary banks form a complete panorama, including the south ridge.
 for(const [az,level,w,h] of [[1.06,.301,.33,.19],[1.52,.15,.42,.16],
  [2.08,.175,.34,.218],[2.65,.176,.51,.14],[3.12,.24,.33,.088],
  [-2.93,.19,.24,.13],[-2.33,.222,.34,.128],[-1.95,.36,.26,.092],
  [-1.62,.162,.33,.162]]){
  for(let i=0;i<11;i++){
   const q=i*.2-1,r=h*(.36+.34*seed())*(1-.77*q*q)
   billow(az+q*w,level+(.15+seed()*.54)*h*(1-q*q),r*1.21,r,level-.016,0,1)
  }
 }
 for(let k=width;k<foam.length-width;k++){
  const v=foam[k]
  if(!v)continue
  const dy=(foam[k-width]-foam[k+width])*.34+(foam[k-3*width]-foam[k+3*width])*.053
  const dx=(foam[k-1]-foam[k+1])*.34+(foam[k-3]-foam[k+3])*.053
  const d=1/Math.sqrt(1+dx*dx+dy*dy)
  bytes[k*4]=255*(.5+.5*dy*d)
  bytes[k*4+1]=255*(.5+.5*dx*d)
  // Thickness + local occlusion. The dark undersides are cast by the
  // upper shelves, rather than a vertical gradient painted on the dome.
  let shelter=0
  for(let n=1;n<=3;n++){
   const step=Math.round(.006*scale*(1<<n))
   const a=k+step*width
   const top=foam[a]*.5+.25*(foam[a-step]+foam[a+step])
   shelter=Math.max(shelter,clamp((top-v)/step))
  }
  bytes[k*4+2]=255*clamp(.53*v/(.119*scale)+.47*shelter)
  bytes[k*4+3]=255*smooth(.0019*scale,.017*scale,v)
 }
 const tex=new T.DataTexture(bytes,width,height,T.RGBAFormat)
 tex.wrapS=T.RepeatWrapping
 tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true
 return tex
}
function firmament(env){
 const {T,scene,frame,mobile}=env
 const dome=new T.Mesh(new T.SphereGeometry(765,36,18),new T.ShaderMaterial({
  uniforms:{...frame,moonDir:{value:env.moonDir},cumulusTex:{value:cumulus(T,mobile)}},side:T.BackSide,depthWrite:false,
  vertexShader:`
   varying vec3 aiming;
   void main(){
    aiming=position;
    gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
    gl_Position.z=gl_Position.w*.99995;
   }`,
  fragmentShader:air+`
   varying vec3 aiming;
   uniform sampler2D cumulusTex;
   uniform vec3 moonDir;
   void main(){
    vec3 d=normalize(aiming);
    float elev=max(0.,d.y),facing=sat(dot(d,sunDir));
    // Pigment rises from a strip of reflected sunset into deep lapis.
    // The cool evening is illuminated from the side, not a grey day filter.
    float dusk=amber*sunFlux;
    float openSky=smoothstep(.085,.525,elev);
    vec3 sky=mix(airColor,skyColor,.14+.86*openSky);
    vec3 peach=mix(vec3(1.23,.53,.22),vec3(.36,.264,.525),smoothstep(.068,.274,elev));
    vec3 west=mix(peach,skyColor,smoothstep(.174,.398,elev));
    sky=mix(sky,west,dreamAmount);
    float ribbon=exp(-sqr((elev-.21)*8.9));
    sky+=vec3(.065,.115,.095)*ribbon*sunFlux;
    // A higher belt of clear turquoise skylight above the western roofs.
    sky+=vec3(.036,.138,.115)*exp(-sqr((elev-.54)*4.5))*sunFlux;
    // Low turquoise air, a short gradient to cobalt and a deeper zenith.
    // Work in scene-linear colour: high clouds can still exceed sky value.
    vec3 clear=mix(vec3(.43,.781,1.056),vec3(.009,.314,1.043),
                   smoothstep(.019,.388,elev));
    clear=mix(clear,vec3(.005,.076,.481),smoothstep(.365,.934,elev));
    clear+=vec3(.002,.083,.046)*exp(-sqr((elev-.266)*8.7));
    sky=mix(sky,clear,brightDay);
    float a=atan(d.x,-d.z);
    vec2 p=vec2(a-airTime*.00122,elev);
    // Fine angulated rolls on the edge of a large illuminated cumulus.
    vec2 tile=d.xz*vec2(23.,29.)+p.y*vec2(5.,44.)+vec2(-.019*airTime,0.);
    vec2 sway=vec2(rough(tile),rough(tile+7.48+airTime*.044))-.5;
    vec2 uv=(p+sway*vec2(.022,.015))*vec2(.15915494,.84882636)+vec2(.5,0.);
    vec4 cloud=textureLod(cumulusTex,uv,.48);
    float facingSky=dot(sunDir,vec3(cos(a),0.,sin(a)));
    float incident=sat(-.25+1.39*cloud.x+.55*(cloud.y-.5)*facingSky+.19*sway.y);
    float edge=smoothstep(.009,.955,cloud.w);
    // Three brushed value families: reflected blue, apricot body, thin
    // sunlit cap. The bands follow baked cloud normals, not screen height.
    float scatter=sat(.037+.73*incident+.175*(1.-cloud.b)+.16*sway.x);
    float pane=.43*scatter+.36*smoothstep(.24,.41,scatter)+.21*smoothstep(.62,.72,scatter);
    float cap=smoothstep(.62,.93,incident+.24*(1.-cloud.b)+.08*sway.y);
    vec3 body=mix(vec3(.24,.48,.91),vec3(1.18,1.29,1.42),pane);
    // The billow reads at three distances: bright scalloped cap,
    // reflected underside and the occluded fold just under the cap.
    vec2 grad=cloud.rg*2.-1.;
    float side=clamp(facingSky*2.3,-.86,.86);
    float beam=grad.x*.93+grad.y*side;
    float height=smoothstep(.205,.45,elev);
    float trough=cloud.b;
    float sculpt=.44+.40*beam+.18*height-.48*trough+.19*sway.y;
    float fold=smoothstep(.02,.24,sculpt);
    float light=smoothstep(.37,.51,sculpt);
    float pearl=smoothstep(.57,.82,sculpt);
    vec3 shadow=mix(vec3(.196,.383,.825),vec3(.367,.613,.967),fold);
    vec3 halfLight=mix(shadow,vec3(.75,.936,1.157),.35*fold+.65*light);
    vec3 silver=mix(halfLight,vec3(1.84,1.79,1.72),pearl);
    float lining=smoothstep(.25,.95,.27+beam+.46*(1.-cloud.a));
    silver+=lining*vec3(.26,.21,.146)*(1.-trough);
    body=mix(body,silver,brightDay);
    vec3 sunset=mix(vec3(.145,.19,.43),vec3(1.33,.73,.38),pane);
    sunset=mix(sunset,vec3(1.91,1.25,.69),cap*.69);
    vec3 cloudLit=mix(body,sunset,dusk*.81);
    cloudLit=mix(cloudLit,vec3(.037,.068,.176)*(.47+incident*.77),moonFlux);
    vec3 amethyst=mix(vec3(.085,.114,.326),vec3(.72,.409,.45),pane);
    amethyst=mix(amethyst,vec3(1.49,.773,.445),cap*.85);
    cloudLit=mix(cloudLit,amethyst,dreamAmount);
    vec2 cir=d.xz/max(.16,.19+elev)*vec2(1.6,5.2)+vec2(.014,-.003)*airTime;
    float cirrus=smoothstep(.49,.72,mist(cir*1.34+sway*.38));
    // Long sloping cirrus strokes, above and behind the denser clouds.
    // Two spatial scales keep a snapped edge and a soft trailing fringe.
    vec2 high=d.xz/max(.17,elev+.12);
    vec2 stroke=vec2(1.7*high.x+high.y,high.y-.122*high.x);
    float fibre=mist(stroke*vec2(.98,24.)+sway*.21+airTime*vec2(-.007,.003));
    float brush=smoothstep(.42,.73,cirrus*.44+fibre*.56);
    sky=mix(sky,mix(sunColor,vec3(.12,.16,.29),moonFlux),
            mix(.21*cirrus, .021*cirrus+.109*brush,brightDay));
    vec3 glow=sunColor*sunFlux*(pow(facing,6.)*.43+pow(facing,85.)*.91);
    vec3 offset=d-sunDir;
    float radiusSun=length(offset);
    float brightness=1./(1.+sqr(radiusSun*23.));
    vec3 solar=vec3(.13,.848,1.028)*brightness;
    solar+=vec3(1.,.988,.867)*3.61/(1.+sqr(radiusSun*57.));
    // Resolve diffraction in the sun's own tangent plane. Projecting
    // against world XY alone drew a second cross on the opposite sky.
    vec3 solarRight=normalize(vec3(-sunDir.z,0.,sunDir.x));
    vec2 delta=vec2(dot(offset,solarRight),dot(offset,cross(solarRight,sunDir)));
    delta.y+=.048*delta.x;
    float streak=exp(-abs(delta.y)*410.-sqr(delta.x*8.4));
    streak+=.32*exp(-abs(delta.x+.12*delta.y)*420.-sqr(delta.y*12.));
    streak+=.38*exp(-abs(delta.x-delta.y)*357.-sqr(delta.y*19.));
    solar+=streak*smoothstep(.86,.97,facing)*vec3(.587,.653,.653);
    glow=mix(glow,solar,brightDay);
    vec2 starUV=vec2(a,asin(clamp(d.y,-1.,1.)))*136.;
    vec2 key=floor(starUV);
    vec3 r=dn(key+.5).rgb;
    float glint=1.-smoothstep(.02,.17,length(fract(starUV)-.21-.59*r.xy));
    float galaxy=mist(d.xy*vec2(7.,16.)+13.)*pow(sat(1.-abs(d.y+.24*d.x-.58)),8.);
    sky+=vec3(.014,.032,.094)*galaxy*moonFlux;
    sky+=(step(.974,r.z)*glint*(.9+.27*sin(airTime*1.3+r.x*35.)))*moonFlux*elev*2.;
    float penumbra=max(.0011,fwidth(radiusSun));
    float sunDisc=1.-smoothstep(.016-penumbra,.016+penumbra,radiusSun);
    sky+=sunColor*sunDisc*6.9*sunFlux+glow;
    // The valley-facing sky opens into translucent, folded curtains. Low
    // and high filaments have separate hue and dissolve at their ends.
    if(dreamAmount>.002){
     float t=airTime*.085;
     float wing=exp(-pow(abs((a+.18)/1.33),4.));
     float bands=.26+.09*sin(a*3.51+.3*t)+.035*sin(a*9.-t);
     float yy=(elev-bands)*5.3;
     float folds=.55+.45*sin(a*38.+1.8*sin(a*14.+t)*sin(a*3.8+.4*t));
     float pleats=.53+.47*rough(vec2(a*43.-t,elev*5.+4.));
     float green=exp(-sqr((yy+.05)*4.8))*(.22+.66*folds);
     float blue=exp(-sqr((yy-.24)*2.7))*(.3+.70*pleats);
     float purple=exp(-sqr((yy-.51)*2.4))*(.37+.63*folds*pleats);
     float scratch=exp(-sqr((yy+.14+.12*sin(a*8.2-t))*15.))*.42;
     sky+=dreamAmount*wing*vec3(.056*blue+.116*purple+.035*green,.21*green+.084*blue+.09*scratch,.22*blue+.17*purple+.085*green);
    }
    // A second body, not a magically reversed key. It rises through the
    // clear part of the sky and is occluded by the moving clouds.
    if(moonFlux>.001){
     float radius=.026+.006*dreamAmount;
     vec3 radial=(d-moonDir)/radius;
     float distanceToMoon=length(radial);
     float halo=.54/(1.+.59*sqr(distanceToMoon))+.16*exp(-.12*sqr(distanceToMoon));
     float silver=smoothstep(.09,.64,moonFlux);
     vec3 moonAir=vec3(.49,.73,1.07)*silver*halo;
     sky+=moonAir;
     float width=max(.022,fwidth(distanceToMoon));
     float disc=1.-smoothstep(1.-width,1.+width,distanceToMoon);
     float mare=rough(radial.xy*3.34+vec2(11.3,2.1));
     vec3 moon=mix(vec3(.94,1.19,1.37),vec3(1.79,1.61,1.22),smoothstep(.29,.66,mare)+radial.x*.064);
     sky=mix(sky,moon,silver*disc);
     cloudLit+=moonAir*.29;
    }
    sky=mix(sky,cloudLit+glow*.16,(.988-.176*moonFlux)*edge);
    sky=mix(highHaze(d),sky,smoothstep(-.038,.096,elev));
    gl_FragColor=vec4(sky,1.);
    `+outColor+`
   }`
 }))
 dome.name='晴空 · 团云';dome.renderOrder=5;dome.frustumCulled=false;scene.add(dome)
}

// Distances expand over four ranges: summer pasture, beech, spruce, high
// ridges. The nearest range has a hand-shaped limestone terrace feeding two
// falls. Keep the stream lip and the rock at exactly the same world height.
export const fallAzimuth=.245
const shelf=a=>1-smooth(.056,.231,Math.abs(a-fallAzimuth))
export function profile(a,layer,v) {
 const x=Math.sin(a),z=-Math.cos(a),off=17+layer*4.31
 const wood=noise(x*4.1+off,z*4.1+5.2)
 const cut=noise(x*10+41.5,z*10+off)-.5
 const gully=noise(x*18+off,z*18-29.2)-.5
 const spur=noise(x*51+13,z*51+off)-.5
 const step=layer?0:shelf(a)
 const crest=[111,164,256,365][layer], depth=[51,78,112,139][layer]
 const radius=crest-depth*(1-v)
 const r=mix(radius+depthed(v,wood,cut,gully,spur)*depth,radius,step)+step*(.6*noise(x*72,v*6)-.47)*smooth(.025,.057,Math.abs(a-fallAzimuth))
 const height=[20,29,46,65][layer]*(1+wood*.69+cut*.30+gully*.10+spur*.033)
 const roll=noise(x*15+v*6.2+off,z*15+v*6.2)
 const lines=(.055*roll+.018*spur+.025*cut+.02*gully)*v
 const crestShape=smooth(.018,.94,v)-.365*smooth(.94,1,v)
 let y=mix(3.4,height,crestShape+lines)
 // Two distant slate shoulders leave a valley of open sky above the
 // path. Change only the far watershed, never the waterfall geometry.
 if(layer===3){
  const crag=(centre,width)=>Math.exp(-2.6*Math.pow(Math.abs(a-centre)/width,1.65))
  const west=Math.max(crag(-.373,.169),crag(-.293,.178)*.85,crag(-.435,.154)*.78)
  const east=Math.max(crag(.291,.147),crag(.343,.145)*.81,crag(.213,.146)*.55)
  const divide=Math.max(west,east)
  const stone=noise(x*83+34,z*67+14)-.5
  y+=divide*(28+10*cut+7*spur+3*stone)*smooth(.52,.914,v)
 }
 if(step>0){
  const cliff=7.+9.*smooth(.0,.445,v)+13.*smooth(.445,.55,v)+1.6*smooth(.54,.695,v)+4.1*smooth(.69,.745,v)+2.1*smooth(.745,.914,v)-12.*smooth(.914,1.,v)
  const chisel=(1.29*spur+1.53*gully+.81*(roll-.5)+1.97*(noise(x*63+v*.11,v*5)-.5))*smooth(.029,.070,Math.abs(a-fallAzimuth))
  y=mix(y,cliff+chisel,step)
 }
 return [r,y,wood,roll]
}
function depthed(v,w,c,g,s){
 return (.261+.72*v)*(.115*(w-.5)+.078*c+.04*g+.024*s)
}
function hills(env){
 const {T,scene,mobile,frame}=env,rand=random(7402081)
 const geometry=new T.BufferGeometry(),pos=[],normInfo=[],idx=[],trees=[]
 for(let layer=0;layer<4;layer++){
  const m=Math.floor([1104,692,512,802][layer]*(mobile?.76:1))
  const n=Math.floor([42,19,12,12][layer]*(mobile?.83:1))
  for(let i=0;i<=m;i++){
   const a=(i/m-.5)*tau,ux=Math.sin(a),uz=-Math.cos(a)
   for(let j=0;j<=n;j++){
    const v=j/n,[r,y,wood,roll]=profile(a,layer,v)
    const x=ux*r,z=uz*r,q=pos.length/3
    pos.push(x,y,z)
    normInfo.push(v,wood,roll)
    if(i&&j)idx.push(q-1,q-n-2,q-n-1,q-n-1,q,q-1)
    if(j<3||v>.964||layer>2||layer===0&&Math.abs(a-fallAzimuth)<.101&&v<.766&&v>.402)continue
    if(layer===0&&x>35&&x<58&&z<-71&&z>-87)continue
    const copse=noise(x*.089+112,z*.078+36)*.55+noise(x*.17+16,z*.13+12)*.45
    const cover=smooth(.32,.68,copse)
    if(v<.868&&cover<.16)continue
    const chance=(layer===0?.34:layer===1?.37:.35)*(v>.85?.76:.035+cover*.94)
    if(rand()>chance||layer===0&&y<9.5)continue
    const size=(1.51+rand()**1.5*2.36)*(.859+.20*layer)
    const pine=layer>0||rand()<.40+.31*v
    trees.push([x,y-.37,z,size,rand(),pine])
   }
  }
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('facet',new T.Float32BufferAttribute(normInfo,3))
 geometry.setIndex(idx);geometry.computeVertexNormals()
 const mat=new T.ShaderMaterial({uniforms:frame,side:T.DoubleSide,
  vertexShader:`
   attribute vec3 facet;
   varying vec3 wPos,cove,norm;
   void main(){cove=facet;wPos=position;norm=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
  `,
  fragmentShader:air+`
   varying vec3 wPos,cove,norm;
   void main(){
    vec3 n=normalize(norm);if(n.y<0.)n*=-1.;
    vec2 stone=vec2(atan(wPos.x,-wPos.z)*length(wPos.xz),wPos.y);
    float seam=rough(stone*vec2(.83,.24));
    float block=rough(stone*vec2(.17,.96)+seam*.41);
    float meadow=mist(.066*wPos.xz+vec2(51.,-2.));
    float pane=rough(.197*wPos.xz+2.1*meadow);
    float vigour=smoothstep(.24,.66,meadow+.47*(cove.z-.5));
    float spruce=smoothstep(.36,.66,.81*cove.z+.44*pane+.22*meadow-.2);
    vec3 grass=mix(vec3(.037,.15,.061),vec3(.36,.46,.108),vigour);
    grass=mix(grass,vec3(.017,.086,.045),spruce*.76);
    float chisel=rough(stone*vec2(.82,.085)+1.54*seam);
    vec3 slate=mix(vec3(.039,.072,.080),vec3(.50,.454,.354),smoothstep(.13,.83,.36*seam+.29*block+.35*chisel));
    slate*=.59+.59*smoothstep(.22,.62,chisel);
    slate=mix(slate,grass,.62*smoothstep(.50,.71,block-.21*seam+.26*pane));
    float rock=1.-smoothstep(.43,.72,n.y+.25*(seam-.5)+.09*(pane-.5));
    vec3 base=mix(grass,slate,rock)*(.78+.215*pane+.26*seam);
    // Hills are painted in broad strokes; small changes in the normal
    // alone should not split a whole hillside into grey salt and pepper.
    vec3 sky=zenith*(.32+.50*sat(n.y))*lum.x;
    float clouds=smoothstep(.34,.54,rough(wPos.xz*.028+vec2(.009,.003)*airTime+.13*cove.xy));
    float nl=sat(dot(n,sunDir));
    float brush=.36*nl+.42*smoothstep(.24,.44,nl)+.22*smoothstep(.66,.85,nl);
    // An open strip of pasture catches the low reflected court light.
    // Adjacent slopes still turn away from the sun into a blue half shade.
    float grazing=sat(dot(n,normalize(vec3(-.54,.65,.58))));
    float lee=.082+.221*smoothstep(.31,.73,grazing);
    float direct=(.085+.93*brush+brightDay*lee)*(.36+.64*clouds);
    vec3 color=base*(sky+sunColor*lum.y*direct);
    color=mix(color,color*vec3(.49,.93,1.35)+vec3(.008,.013,.036),
              (.34+.39*(1.-direct))*dreamAmount);
    float overRidge=smoothstep(182.,296.,length(wPos.xz));
    vec3 ridge=mix(vec3(.018,.055,.118),vec3(.131,.22,.28),.71*brush+.29*block);
    // Broken sun catches the far ridgeline and a handful of high facets.
    float crest=smoothstep(86.,117.,wPos.y+5.*pane+4.*chisel);
    float edge=.09+.66*smoothstep(.19,.78,nl-.12*(seam-.5));
    vec3 chalk=mix(vec3(.149,.232,.456),vec3(1.07,1.03,1.02)*sunColor,edge);
    ridge=mix(ridge,chalk,crest);
    color=mix(color,ridge*(.32+.68*sunFlux+.43*dreamAmount),overRidge);
    color=horizon(color,wPos);
    gl_FragColor=vec4(color,1.);
    `+outColor+`
   }`
 })
 const mesh=new T.Mesh(geometry,mat)
 mesh.name='远山 · 林间牧场';mesh.renderOrder=2;scene.add(mesh)
 forest(env,trees)
}
function forest(env,trees){
 const {T,scene,frame}=env
 const geom=new T.BufferGeometry(),v=[],a=[],idx=[]
 for(const [x,y,z,h,seed,pine] of trees){
  const width=h*(pine?.221+seed*.055:.334+.080*seed)
  const base=v.length/3
  for(const row of [0,1])for(const side of [-1,1]){
   v.push(x,y,z);a.push(side*width,row*h,pine?1:0,seed)
  }
  idx.push(base,base+1,base+2,base+2,base+1,base+3)
 }
 geom.setAttribute('position',new T.Float32BufferAttribute(v,3))
 geom.setAttribute('sprig',new T.Float32BufferAttribute(a,4));geom.setIndex(idx)
 const m=new T.Mesh(geom,new T.ShaderMaterial({side:T.DoubleSide,uniforms:frame,
  vertexShader:air+`
   attribute vec4 sprig;
   varying vec3 leaf;
   varying vec4 frond;
   void main(){
    frond=vec4(sign(sprig.x),step(.1,sprig.y),sprig.zw);
    vec3 p=position;
    p.y+=sprig.y;
    p.xz+=vec2(viewMatrix[0][0],viewMatrix[2][0])*sprig.x;
    float rise=frond.y;
    float light=sat(.31+rise*.64+sprig.w*.33+frond.x*sunDir.x*.24);
    vec3 color=mix(vec3(.011,.081,.077),vec3(.154,.29,.088),sprig.w*.82*(1.-.44*frond.z));
    color*=zenith*lum.x*.71+light*light*sunColor*lum.y*(.45+.56*sprig.w);
    color=mix(color,color*vec3(.55,.90,1.46)+vec3(.004,.008,.021),dreamAmount*.78);
    leaf=horizon(color,p);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }
  `,
  fragmentShader:air+`
   varying vec3 leaf;
   varying vec4 frond;
   void main(){
    float u=frond.x,t=frond.y,j=frond.w;
    float pine=min(1.,1.28-1.21*t)*(.68+.28*fract(7.*t+u*.56+j));
    vec2 q=vec2(u,t*2.21-1.34);
    vec3 sub=dn(q*4.5+vec2(j*162.,j*417.)).rgb-.5;
    float branch=dot(sub,vec3(.37,.76,.54));
    float width=1.-length(q)+.29*branch+.08*sin(4.*u-11.*t-j*37.);
    if(mix(width,pine-abs(u),frond.z)<0.&&abs(u)>.048*(1.-t))discard;
    gl_FragColor=vec4(leaf*(.965+.23*branch+.19*sub.r+.21*(t-.5)+.17*(.5-abs(u))),1.);
    `+outColor+`
   }`
 }))
 m.name='远林 · 山毛榉与杉';m.renderOrder=3;scene.add(m)
}
export function init(env){
 firmament(env);hills(env)
}
