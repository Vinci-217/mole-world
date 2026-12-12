// Wet autumn, late light. The two banks have different rootstocks and very
// different silhouettes. Everything, including the brush/leaf atlas, is
// generated from the plot seed. No network assets or view-facing tree sprites.
const {sin,cos,PI,abs,hypot,max,min,floor,exp,sqrt}=Math
const tau=PI*2
const cap=(v,l=0,h=1)=>min(h,max(l,v))
const lerp=(a,b,t)=>a+(b-a)*t

// Half of a deeply incised palmate leaf, from the tip to the petiole.
// The other half is skewed and shortened by a different amount on each leaf.
const cut=[
 [0,1],[.085,.79],[.127,.82],[.127,.67],[.177,.706],[.151,.53],[.178,.557],
 [.126,.285],[.306,.51],[.32,.452],[.445,.612],[.453,.566],[.67,.702],
 [.59,.482],[.64,.496],[.489,.34],[.55,.334],[.211,.15],[.49,.19],[.445,.12],
 [.724,.183],[.658,.121],[.839,.092],[.61,-.064],[.679,-.066],[.481,-.108],
 [.52,-.139],[.186,-.07],[.34,-.199],[.273,-.187],[.357,-.317],[.098,-.152],[0,-.04]
]
function brushes(T,seeded,mobile){
 const tex=document.createElement('canvas')
 const c=tex.getContext('2d'),size=mobile?320:480
 tex.width=tex.height=size*4
 const r=seeded(170733),n=()=>r()-.5
 // One texture fetch supplies cutout, pigment and a leaf-specific relief.
 // R is the value left by the knife, G/B are the tilted blade's normal
 // in the local leaflet frame. B > .9 is reserved for woody petioles.
 const dab=seeded(1285101),chip=()=>dab()-.5
 function ink(v,g,b){return 'rgb('+floor(255*cap(v))+','+floor(255*cap(g))+','+floor(255*cap(b))+')'}
 function line(ax,ay,bx,by,w,l,h){
  c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.strokeStyle=ink(l,h,1);c.lineWidth=w;c.stroke()
 }
 function maple(x,y,a,scale,lum,hue,detail){
  // A dark underside, a folded central blade, two secondary strokes,
  // and a broken ridge of thick colour on the exposed teeth. No screen
  // noise: every mark has a physical scale and travels with that leaf.
  const long=detail<2?(dab()<.14?1.34:1.137):1.
  c.save();c.translate(x,y);c.rotate(-a);c.scale(scale*(.86+r()*.22)*(detail<2?1.126:1),scale*long)
  const skew=n()*.16,asym=.93+r()*.1,ca=cos(a),sa=sin(a)
  const lean=chip()*.81,tilt=chip()*.83,light=cap(.49+(lum-.49)*1.49+chip()*.18,.072,.921)
  function tone(delta,x,y){
   const nx=x+lean,ny=y+tilt
   return ink(light+delta,cap(.5+.408*(ca*nx+sa*ny),.03,.97),cap(.427+.39*(-sa*nx+ca*ny),.029,.83))
  }
  function knife(paint,...xy){
   c.beginPath();c.moveTo(xy[0],xy[1])
   for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
   c.closePath();c.fillStyle=paint;c.fill()
  }
  c.beginPath()
  for(const [x,y] of cut)c.lineTo(x+skew*y,y)
  for(let i=cut.length-2;i>=0;--i)c.lineTo(-cut[i][0]*asym+skew*cut[i][1],cut[i][1]*asym)
  c.closePath();c.fillStyle=tone(-.074,.21,-.13);c.fill()
  c.clip()
  const s=dab()<.44?1:-1
  knife(tone(.12,-s*.58,.18),0,-.49,skew*1.12,1.13,-1.33*s,1.16,-1.33*s,-.54)
  knife(tone(-.14+.096*chip(),s*.39,-.19),-.02,-.01,-.86*s,.41,-.47*s,.21,-.79*s,.17,-.81*s,-.43)
  const q=.395+chip()*.337
  knife(tone(.173+chip()*.23,s*.29,.51),-.97,q-.19,-.33,q+.053,-.187,q-.08,
   skew*.71,q+.165,.147,q-.087,.73,q-.267,.99,1.27,-.91,1.25)
  knife(tone(.084+chip()*.19,s*.48,-.28),s*.02,.084,s*.72,.78,s*.61,.39,s*.84,.21,s*.54,.29)
  const value=dab()
  if(value<.56||detail>0){
   const drag=chip()*.27+.63
   knife(tone(.31+s*.076,-.17,.71),-.82*s,.11,-.34*s,.22,-.32*s,.27,
    .02,drag,-.26*s,drag+.11,-.76*s,drag-.31)
   if(value<.3||detail>1){
    knife(tone(.41,.04,.77),-.141+skew*.8,.78,skew+.037,.95,skew-.097,1.17,-.22,.97)
    knife(tone(.408,s*.63,.18),s*.396,.147,s*.91,.123,s*.73,.286,s*.621,.217)
   }
  }
  if(detail>0){
   const vein=(x,y,w)=>{c.beginPath();c.moveTo(0,-.016);c.lineTo(x+skew*y,y)
    c.lineWidth=w;c.strokeStyle=tone(.244,.041,.05);c.stroke()}
   vein(0,.92,.022)
   for(const side of [-1,1]){vein(.587*side,.618,.015);vein(.683*side,.091,.012)}
   // Partially dry bristle traces break only the closer prints.
   for(let i=0;i<detail*3;i++){
    const x=chip()*.89,y=dab()*.7-.047,k=.011+.025*dab()
    knife(tone(i%3?.186:-.152,chip(),chip()),x,y,x+k,y+.04,x+k+x*.21,y+.11,x*.93,y+.04)
   }
  }
  c.restore()
 }
 c.lineJoin=c.lineCap='round'
 for(let row=0;row<4;row++)for(let v=0;v<4;v++){
  c.save();c.translate(size*v,size*(4-row));c.scale(size,-size)
  c.beginPath();c.rect(.003,.003,.994,.994);c.clip()
  // Four distances: dense back planes, broken clusters, branchlets, tips.
  const count=[13,7,4,2][row],len=[.083,.107,.153,.204][row]
  const petals=[14,10,6,3][row],offset=n()*.13
  const fans=[]
  for(let j=0;j<count;j++){
   const t=(j+.5)/count,rad=tau*(j*.61803399+v*.19)
   let x=.5+cos(rad)*sqrt(t)*(.353-row*.051),y=.51+sin(rad)*sqrt(t)*(.305-row*.048)
   if(row>=2){x=.5+(t-.5)*(.69-row*.023);y=.48+.11*(1-abs(2*t-1))+n()*.14}
   x+=offset*(y-.5)
   const q=.49+n()*.27+.16*(y-.5)
   fans.push({x,y,q,h:.5+n()*.3})
   let ax=.5+offset,ay=row<2?.33:.052
   const mx=lerp(ax,x,.53)+n()*.091,my=lerp(ay,y,.56)+n()*.055
   line(ax,ay,mx,my,.005+row*.002,.22,.27,199)
   line(mx,my,x,y,.004+row*.0013,.29,.27,150)
  }
  fans.sort((a,b)=>a.q-b.q)
  for(const {x,y,q,h} of fans){
   const heading=(x-.5)*2+n()*.55
   for(let k=0;k<petals;k++){
    const fan=k/max(1,petals-1)
    const a=heading+(fan-.5)*(row>=2?2.19:4.73)+n()*.35
    const s=len*(.69+r()*.46),rad=(.18+r()*.66)*(.168-row*.02)
    const bx=x+sin(a)*rad,by=y+cos(a)*rad
    const ox=sin(a)*s,oy=cos(a)*s
    if(bx+max(0,ox)>.98||bx+min(0,ox)<.02||by+max(0,oy)>.98||by+min(0,oy)<.02)continue
    if(row>=2)line(x,y,bx,by,.0041,.36,.36,113)
    maple(bx,by,a,s,q+n()*.24+.122*cos(a),h+n()*.28,row)
   }
  }
  c.restore()
 }
 const atlas=new T.CanvasTexture(tex)
 atlas.anisotropy=2;atlas.name='Hand-cut maple · canopy and terminal fronds'
 return atlas
}

function rainBark(T,seeded){
 const img=document.createElement('canvas'),w=640,h=1152
 img.width=w;img.height=h
 const c=img.getContext('2d'),r=seeded(280441),n=()=>r()-.5
 // Three oil layers in one unlit tile: the long red ridges of a mature
 // maple, the peeling undercoat of pale trunks, and pigment temperature.
 // One sweep covers ~1.5m of girth and ~4m of height on a hero tree.
 const ink=(v,p,b)=>'rgb('+floor(cap(v)*255)+','+floor(cap(p)*255)+','+floor(cap(b)*255)+')'
 c.fillStyle=ink(.36,.55,.61);c.fillRect(0,0,w,h)
 function stroke(tip,heel,paint,a){
  c.globalAlpha=a;c.fillStyle=paint
  c.beginPath()
  for(const p of tip)c.lineTo(...p)
  for(let k=heel.length-1;k>=0;k--)c.lineTo(...heel[k])
  c.closePath();c.fill()
 }
 function knife(x,y,W,L,lean,bow,value,peel,hue,strength,kind){
  const coarse=kind===0,short=kind===2
  const cuts=coarse?10:short?3:5,partial=short?.091:.18
  const edges=[]
  const s=n()<0?1:-1,tooth=n()*W*.18,grain=coarse?.112:.24
  for(let j=0;j<=cuts;j++){
   const f=j/cuts
   const X=x+f*lean+sin(f*PI)*bow+W*n()*grain
   const Y=y+f*L
   const end=j===0||j===cuts
   const R=W*(.48+n()*.18)*(end?(short?.48:.08)+r()*.44:1)
   const tilt=end?L*n()*partial:.071*W*n()
   edges.push([X-R,Y-tilt,X+R,Y+tilt])
  }
  function sweep(a,b,paint,opacity,start=0,stop=cuts){
   const l=[],m=[]
   for(let j=start;j<=stop;j++){
    const [x,y,X,Y]=edges[j],l0=lerp(x,X,a),l1=lerp(x,X,b)
    l.push([l0,lerp(y,Y,a)])
    m.push([l1,lerp(y,Y,b)])
   }
   stroke(l,m,paint,opacity)
  }
  // Each blade has one lifted lip; only the broken end shimmers.
  const lip=.17+r()*.16,pale=r()<.57,span=short?.46:.63
  const base=ink(value,peel,hue)
  const bevel=ink(value+.157,peel+.162,hue+.09)
  const slit=ink(value*.31,peel*.43,hue-.19)
  const knifeLight=ink(value+.32,peel+.285,hue+.06)
  for(const dx of [-w,0,w])for(const dy of [-h,0,h]){
   const bound=W*1.16+abs(bow)+abs(lean)
   if(x+dx< -bound||x+dx>w+bound||y+dy+L*1.23<0||y+dy-L*.19>h)continue
   c.save();c.translate(dx,dy)
   sweep(0,1,base,strength)
   if(!short||pale){
    sweep(s>0?.03:.58,s>0?lip:.944,bevel,strength*span)
    if(!short){
     sweep(s>0?.94:.032,s>0?1:.13,slit,strength*.94)
     sweep(s>0?.111:.78,s>0?.17:.832,knifeLight,strength*.47,2,cuts-1)
    }
   }
   if(short){
    const [u,v,U,V]=edges[0],[q,t,Q,H]=edges[1]
    stroke([[u,v],[U,V]],[[u+tooth,lerp(v,t,.32)],[U+tooth,lerp(V,H,.15)]],
      ink(value+.089,peel+.42,hue+.066),strength*.82)
    stroke([[q,t],[Q,H]],[[u,v],[lerp(u,U,.43),lerp(v,V,.43)]],
     ink(value-.053,peel-.19,hue-.11),strength*.51)
   }
   c.restore()
  }
 }
 // Broad wet-on-wet flutes, then shorter dry drags along their grain.
 for(let i=0;i<187;i++){
  const tall=i<41
  const X=w*r(),Y=h*r(),W=tall?74+r()*136:13+r()*84,L=tall?515+r()*641:84+r()*481
  const hue=r()<.27?.08+r()*.31:.56+r()*.45
  knife(X,Y,W,L,n()*L*.232,n()*W*.61,.117+.62*r(),.26+.55*r(),hue,.41+.37*r(),tall?0:1)
 }
 // Flakes fall in interrupted groups rather than a repeating scale grid.
 // On old bark these are soft rust plates; on the pale trunks the exposed
 // ledge and the blue-black cut below it have much higher contrast.
 for(let i=0;i<30;i++){
  const x=r()*w,y=r()*h,lean=n()*.7,size=.56+.77*r(),hot=r()<.34
  for(let j=0;j<6;j++){
   const W=(31+r()*99)*size,L=(23+r()*76)*size
   const p=j<2?.12+r()*.22:.38+r()*.52,q=r()
   knife(x+n()*74+lean*j*27,y+n()*52+j*34,W,L,W*n()*.74,W*n()*.24,
    .173+q*.474,p,hot?.642+r()*.33:.028+r()*.4,.38+r()*.47,2)
  }
 }
 // A little broken bristle on the large dark planes, never white noise.
 for(let j=0;j<87;j++){
  const X=w*r(),Y=h*r(),L=56+r()*224,hot=r()<.71
  for(let i=0;i<4;i++){
   const W=i===0?16+r()*31:2+r()*8
   knife(X+n()*37,Y+n()*L*.51,W,L*(.27+.72*r()),L*.058+W*n()*.51,W*n()*.32,
    .16+r()*.62,.15+r()*.71,hot?.86:.19,.25+.29*r(),i<2?1:2)
  }
 }
 const map=new T.CanvasTexture(img)
 map.name='Impasto · split ironbark and the silver undercoat'
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
 const mat=new T.MeshLambertMaterial({map,vertexColors:true})
 mat.name='Bark · cut umber, iris and copper leaf'
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 vWood;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vWood=position;')
  s.fragmentShader='varying vec3 vWood;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`
    vec2 strokes=vMapUv;
    strokes.x+=.046*sin(6.2831853*strokes.y+.6)+.015*sin(12.56637*strokes.y);
    vec3 temper=texture2D(map,strokes).rgb;
    float pearl=smoothstep(.165,.46,vColor.g);
    float plate=mix(temper.r,temper.g,pearl);
    float heat=smoothstep(.173,.821,temper.b);
    diffuseColor.rgb*=mix(vec3(.179,.1,.12),vec3(1.55,1.07,.746),plate*plate);
   `).replace('#include <normal_fragment_maps>',`
    // Relief per metre, from the same plate as its pigment. No extra
    // texture fetch; the blade catches light as the trunk turns.
    vec3 du=dFdx(-vViewPosition),dv=dFdy(-vViewPosition);
    vec3 tangent=cross(dv,normal),bitangent=cross(normal,du);
    float det=dot(du,tangent);
    vec3 rise=dFdx(plate)*tangent+dFdy(plate)*bitangent;
    vec3 lifted=normalize(normal-sign(det)*.0175*rise/max(abs(det),.000001));
    normal=normalize(mix(normal,lifted,.76));
   `).replace('#include <opaque_fragment>',`
    vec3 n=inverseTransformDirection(normal,viewMatrix);
    vec3 beam=normalize(vec3(.055,.145,-1.));
    vec3 ray=normalize(vWood-cameraPosition);
    float range=distance(vWood,cameraPosition);
    float backlit=pow(max(0.,dot(ray,beam)),13.);
    float face=smoothstep(-.59,.56,dot(n,beam));
    float facing=abs(dot(normal,normalize(vViewPosition)));
    float rim=pow(max(0.,1.-facing),2.27);
    float stain=smoothstep(-.94,.98,sin(vWood.x*1.82+.94*vWood.z)+cos(vWood.y*1.47+vWood.x));
    float cut=smoothstep(.155,.754,plate);
    float raised=smoothstep(.631,.9,plate);
    vec3 amber=mix(vec3(.068,.013,.038),vec3(.178,.016,.003),heat);
    vec3 red=mix(vec3(.01,.0012,.002),amber,cut*cut);
    vec3 pale=mix(vec3(.015,.003,.007),mix(vec3(.221,.092,.156),vec3(.49,.26,.143),heat),cut*cut);
    vec3 glaze=mix(red,pale,pearl);
    vec3 stainLight=mix(vec3(.075,.017,.052),vec3(.356,.083,.004),heat);
    glaze+=raised*stainLight*(.42+.48*stain+pearl*.36);
    vec3 direct=outgoingLight*mix(vec3(.924,.412,.368),vec3(.74,.533,.449),pearl);
    outgoingLight=glaze*(.527+.272*stain+face*.66)+direct;
    outgoingLight+=vec3(.521,.139,.012)*face*rim*(.49+.78*cut);
    // A broken line of amber light forms on the turned inner shoulder.
    float lift=smoothstep(.44,.77,plate)*smoothstep(-.67,.02,dot(n,beam));
    outgoingLight+=vec3(.212,.037,.003)*lift*(.16+.84*heat);
    float glow=smoothstep(7.,36.,range)*backlit;
    outgoingLight=mix(outgoingLight,vec3(1.13,.346,.023),glow*.43);
    outgoingLight+=vec3(.279,.088,.017)*pow(backlit,4.)*smoothstep(14.,47.,range);
    #include <opaque_fragment>
   `)
 }
 return mat
}

// UV space has 16 brush shapes. The depth pass uses exactly the same
// transformation and cutouts; the renderer can cache a static shadow map.
const folded=`
 attribute vec4 leafInfo;
 uniform float air;
 vec2 printUV(){return (uv+vec2(mod(leafInfo.w,4.),floor(leafInfo.w*.25)))*.25;}
 vec3 handFold(vec3 p){
  float tip=p.y+.5;
  p.z+=.22*(.25-p.x*p.x)-.182*tip*tip+.107*p.x*tip;
  vec3 anchor=instanceMatrix[3].xyz;
  float phase=anchor.x*.66+anchor.z*.28+anchor.y*.34;
  float swell=sin(air*1.57+phase)+.38*sin(air*2.09+phase*.65);
  float flutter=sin(leafInfo.z+air*3.1+p.x*2.3+tip);
  p.y+=.009*tip*swell;
  p.z+=tip*(.018*swell+.018*flutter)+.012*tip*tip*flutter;
  p.x+=.019*tip*swell;
  return p;
 }
`
function leafPaint(T,map,air,key){
 const uniforms={...T.UniformsUtils.clone(T.UniformsLib.fog),brush:{value:map},air,
  shadeMap:{value:null},shadeVP:{value:key?.shadow.matrix||new T.Matrix4()},hasShadow:{value:0}}
 const mat=new T.ShaderMaterial({
  name:'Amber over alizarin · wing folds and transmitted light',
  uniforms,fog:true,side:T.DoubleSide,
  vertexShader:`
   #include <common>
   #include <fog_pars_vertex>
   ${folded}
   uniform mat4 shadeVP;
   varying vec2 mark;
   varying vec3 solar,eye,lightSpace;
   varying vec4 printed;
   varying float seam;
   void main(){
    mark=printUV();
    vec4 world=modelMatrix*instanceMatrix*vec4(handFold(position),1.);
    vec3 w=world.xyz;
    vec3 toLeaf=normalize(w-cameraPosition);
    vec3 beam=normalize(vec3(.055,.145,-1.));
    vec3 blade=normalize(instanceMatrix[0].xyz);
    vec3 stem=normalize(instanceMatrix[1].xyz);
    vec3 front=normalize(instanceMatrix[2].xyz);
    // Resolve the sun into the moving, curved spray. The two axes of
    // each individual painted maple will tilt this normal a second time.
    float bend=.22*uv.x-.107*uv.y;
    float fall=.364*uv.y-.107*position.x+.039*sin(leafInfo.z+air*3.1+position.x*2.3+uv.y);
    vec3 flame=normalize(front+bend*blade+fall*stem);
    solar=vec3(dot(beam,blade),dot(beam,stem),dot(beam,flame));
    eye=vec3(dot(toLeaf,blade),dot(toLeaf,stem),dot(toLeaf,flame));
    lightSpace=(shadeVP*world).xyz;
    float ray=clamp(dot(toLeaf,beam),0.,1.);
    float frost=pow(ray,8.)*(.37+.63*smoothstep(4.,21.,length(w-cameraPosition)));
    float honey=pow(ray,61.)*(.36+.64*smoothstep(4.,23.,length(w-cameraPosition)));
    float sky=uv.y-.47;
    float pocket=sin(1.27*w.x+.67*w.z-.49*w.y)+.63*sin(.84*w.x-1.11*w.y);
    float heat=leafInfo.x+sky*.095+pocket*.069;
    float light=leafInfo.y+sky*.185+pocket*.069;
    printed=vec4(heat,light,frost,honey);
    // The amber break continues over the vault, in light-space metres.
    // It remains in the branches when the viewer turns or walks through.
    vec2 shaft=w.xy+w.z*vec2(.055,.145);
    float slit=abs(shaft.x-1.22+.34*(shaft.y-5.81)+.26*sin(1.67*shaft.y));
    seam=(1.-smoothstep(.32,2.14,slit))*smoothstep(2.,11.,w.z)*smoothstep(4.56,6.84,shaft.y);
    vec4 mvPosition=viewMatrix*world;
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }
  `,
  fragmentShader:`
   #include <common>
   #include <packing>
   #include <fog_pars_fragment>
   uniform sampler2D brush,shadeMap;
   uniform float hasShadow;
   varying vec2 mark;
   varying vec3 solar,eye,lightSpace;
   varying vec4 printed;
   varying float seam;
   void main(){
    vec4 stamp=texture2D(brush,mark,.524);
    if(stamp.a*smoothstep(.075,.295,abs(eye.z))<.316+.071*stamp.r)discard;
    vec3 relief=normalize(vec3((stamp.gb-vec2(.5,.427))*2.32,1.));
    float beam=clamp(dot(solar,relief),-1.,1.);
    float facing=clamp(dot(eye,relief),-1.,1.);
    float back=smoothstep(-.08,.48,beam*facing);
    float depth=unpackRGBAToDepth(texture2D(shadeMap,lightSpace.xy));
    vec2 bounds=min(lightSpace.xy,1.-lightSpace.xy);
    float open=1.-smoothstep(.0017,.066,lightSpace.z-depth);
    open=mix(.37,open,hasShadow*smoothstep(.004,.048,min(bounds.x,bounds.y)));
    float edge=1.-smoothstep(.34,.97,stamp.a);
    float ink=smoothstep(.069,.958,stamp.x);
    float chip=smoothstep(.64,.904,stamp.x);
    float twig=smoothstep(.86,.965,stamp.b);
    float through=(.21+.53*abs(beam)+.26*back)*(.49+.51*open);
    float litEdge=chip*(.45+.55*back)+edge*.74;
    float transmission=clamp((through*(.11+.81*ink)+litEdge*.55+seam*.17)*(1.-twig),0.,1.);
    float gold=clamp(printed.x+(ink-.46)*.348+printed.z*.311+printed.w*.246+seam*.457,0.,1.);
    float k=printed.y+.027+(ink-.52)*.515+printed.z*.146+printed.w*.198
       +.18*(open-.4)+.144*(abs(beam)-.484)+seam*.209;
    vec3 shadow=mix(vec3(.068,.003,.006),vec3(.184,.011,.003),gold);
    vec3 mid=mix(vec3(.513,.008,.006),vec3(.93,.126,.002),gold);
    vec3 peak=mix(vec3(1.02,.047,.002),vec3(1.116,.481,.012),gold);
    vec3 col=mix(shadow,mid,smoothstep(.092,.534,k));
    col=mix(col,peak,smoothstep(.478,.947,k));
    col=mix(col,vec3(1.14,.638,.058),smoothstep(.86,1.377,k)*.79);
    col+=vec3(.379,.208,.039)*printed.w*(.54+.46*through);
    col+=vec3(.437,.243,.039)*litEdge*(.19+.81*through)*(.58+.42*gold);
    col+=vec3(.213,.152,.056)*seam*transmission;
    col=mix(col,vec3(.043,.009,.017),twig*.926);
    gl_FragColor=vec4(col,.68-.52*clamp(transmission,0.,1.));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
   }
  `
 })
 function lightPass(){
  const map=key?.shadow.map
  uniforms.shadeMap.value=map?.texture||null
  uniforms.hasShadow.value=map?1:0
 }
 // WebGLShadowMap also copies map/alphaTest from the visible pass.
 mat.map=map;mat.alphaTest=.372
 const depth=new T.MeshDepthMaterial({
  depthPacking:T.RGBADepthPacking,map,alphaTest:.372,side:T.DoubleSide
 })
 depth.onBeforeCompile=shader=>{
  shader.uniforms.air=air
  shader.vertexShader=folded+shader.vertexShader
   .replace('#include <uv_vertex>','\n#include <uv_vertex>\nvMapUv=printUV();')
   .replace('#include <begin_vertex>','vec3 transformed=handFold(position);')
 }
 return {mat,depth,lightPass}
}

// Each run is staged from ankle to skyline. The first pair of old
// maples and their pale outriders frame a colonnade, not a circular grove.
// x, z, height, breast radius, lean x/z, reach, warmth (0 ruby, 1 gold).
const specimens=[
 [-4.57,17.03,12.42,.682,2.18,-.87,4.66,.109],
 [3.68,16.39,11.73,.581,-1.31,-.78,4.41,.173],
 [-5.54,17.62,11.61,.237,.37,-.45,3.41,.532],
 [7.49,14.71,11.48,.354,-.8,-.38,3.12,.618],
 [-4.16,12.91,10.69,.444,1.34,.76,4.44,.35],
 [4.05,12.37,10.43,.394,.18,-.09,4.04,.464],
 [-3.85,9.03,9.61,.437,-.39,.27,4.35,.46],
 [3.53,8.84,10.18,.481,-1.11,-.57,3.87,.638],
 [-7.24,11.64,11.9,.439,1.43,.68,4.42,.22],
 [6.98,10.25,10.54,.531,-1.21,.4,4.37,.21],
 [-5.42,-5.77,10.12,.583,1.01,1.14,4.74,.612],
 [4.32,-6.34,10.23,.477,-.69,.47,4.53,.72],
 [-3.06,-10.19,11.19,.496,.32,-.19,4.22,.293],
 [5.87,-11.86,10.86,.406,-.51,.49,4.18,.761],
 [-2.76,-16.32,10.09,.448,.41,-.82,4.27,.408],
 [6.54,-16.85,10.87,.583,-1.14,-.09,4.38,.36],
 [-3.44,-22.16,9.77,.406,-.13,-.12,4.66,.214],
 [6.27,-23.11,10.55,.512,-.96,.13,4.17,.471],
 [4.38,21.64,10.12,.563,-1.66,-.45,4.19,.105],
 [-4.11,22.78,11.58,.61,.97,-.39,4.06,.292],
 [-12.82,5.44,9.56,.54,1.11,-.52,4.46,.537]
]
const pearlBark=new Set([2,3,8,13,16])
// Lower branches cross obliquely. A few reach right over the walk,
// keeping the middle glowing gap at human height rather than blue sky.
const gestures=[
 [[3.45,4.67,-1.35],[2.38,4.73,1.41],[5.27,5.56,-1.79],[-2.18,5.39,-2.64]],
 [[-2.75,4.44,-1.24],[1.98,3.96,.87],[-4.78,5.66,-.65],[-3.45,6.21,2.42]],
 [[1.08,3.97,-2.26],[2.38,5.22,.39]],
 [[-2.21,3.86,-1.09],[.48,4.67,2.41]],
 [[3.79,4.53,-.36],[2.7,4.27,1.55],[-2.59,4.52,-1.08],[4.59,5.41,2.17]],
 [[-3.86,4.27,.56],[-2.89,4.53,-2.11],[1.16,4.44,2.59],[-4.64,5.57,.33]],
 [[3.17,4.8,-1.52],[-1.74,4.39,-1.17],[4.26,5.18,.72]],
 [[-3.29,4.71,-.9],[.54,4.21,2.61],[-4.33,5.49,1.11]]
]
function plot(env){
 const {seeded,trailDistance,streamCenter,streamWidth}=env,r=seeded(44562)
 const trees=specimens.map(s=>[...s,0])
 function plant(x,z,far){
  if(trailDistance(x,z)<2.72||abs(x)<2.13||abs(z-streamCenter(x))<streamWidth(x)+1.04)return
  if(hypot(x+10.1,z-5.58)<2.43)return
  if(z>7&&z<23&&abs(x)<5.8)return
  const gap=far?3.57:2.62
  for(const tree of trees)if(hypot(x-tree[0],z-tree[1])<gap+tree[3])return
  const gold=cap(.47+.28*cos(x*.307-.15*z)+.23*sin(x*.77+z*.38))
  const h=7.41+r()*(far?8.61:6.82),a=r()*tau,l=.63+r()*1.64
  trees.push([x,z,h,(.017+r()*.022)*h,cos(a)*l,sin(a)*l,3.03+r()*1.49,gold,far?2:1])
 }
 for(let i=0;i<1090;i++)plant((r()-.5)*44,54*r()-28,false)
 for(let i=0;i<1140;i++){
  const x=(r()-.5)*68,z=76*r()-41
  if(abs(x)>22||z>25||z< -28)plant(x,z,true)
 }
 // Leave the riverside lanterns and bridge arch visible from the bench.
  for(const tree of trees){
   const [x,z]=tree
   if(x< -2&&x> -6.36&&z>2&&z<4.57){
    tree[0]=-5.91;tree[1]=13.92;tree[3]=.233;tree[4]=.17
   }
  }
 return trees
}

export function canopy(env){
 const {T,scene,mobile,reduced,ground,block,seeded}=env,V=T.Vector3
 const trees=plot(env),batches=new Map()
 const bark=rainBark(T,seeded),air={value:0}
 const key=scene.getObjectByName('InkSun')||scene.children.find(s=>s.isDirectionalLight&&s.castShadow)
 const {mat,depth,lightPass}=leafPaint(T,brushes(T,seeded,mobile),air,key)
 const A=new V(0,ground(0,22)+1.20,22),S=new V(.055,.145,-1.).normalize()
 const frame=new T.Matrix4(),dim=new V(),cross=new V(),bit=new V(),ray=new V()
 let serial=0,prints=0,tris=0
 function batchFor(x,z,d){
  const name=d===2?'outer '+(x<0?'west':'east')+(z>0?' south':' north'):
   (d===0?'hero ':'grove ')+(z>6?'south':z< -9?'north':'ford')
  if(!batches.has(name))batches.set(name,{
   name,d,p:[],normal:[],color:[],uv:[],idx:[],frames:[],tint:[]
  })
  return batches.get(name)
 }
 for(let id=0;id<trees.length;id++){
  const [x,z,H,R,lx,lz,spread,warmth,d]=trees[id]
  const B=batchFor(x,z,d),y=ground(x,z)
  if(d<2)block(x,z,R*1.24+.16)
  const r=seeded(17820+id*2917),n=()=>r()-.5,near=!d,outer=d===2
  const base=new V(x,y,z),natural=warmth*.08+r()*.21
  const pale=pearlBark.has(id)||(!near&&id%19===5)
  const wood=pale?new T.Color('#f2caa8'):new T.Color('#784045').lerp(new T.Color('#983620'),natural)
  if(outer&&!pale)wood.lerp(new T.Color('#a44622'),.32)
  const at=(a,b,c)=>new V(x+a,y+b,z+c)
  // Continuous parallel-transport frames on a tapered centre-line. The
  // uneven flutes widen into the buttress roots instead of tube endcaps.
  function branch(points,radii,sides,seed,flute=0){
   if(near&&sides>=6&&points.length>2){
    const curve=new T.CatmullRomCurve3(points,false,'catmullrom',.54)
    const P=[],R=[]
    for(let j=0;j<points.length-1;j++){
     P.push(points[j],curve.getPoint((j+.5)/(points.length-1)))
     R.push(radii[j],(radii[j]+radii[j+1])*.5)
    }
    P.push(points[points.length-1]);R.push(radii[radii.length-1]);points=P;radii=R
   }
   const dir=new V(),u=new V(),v=new V(),radial=new V(),pos=new V()
   let dist=0
   const last=points.length-1,rad0=radii[0],repeat=max(1,Math.round(rad0*3.7))
   const origin=B.p.length/3
   for(let k=0;k<points.length;k++){
    const point=points[k],radius=radii[k],frac=k/last
    const lo=max(0,k-1),hi=min(last,k+1)
    if(k)dist+=point.distanceTo(points[k-1])
    dir.subVectors(points[hi],points[lo])
    const slope=(radii[hi]-radii[lo])/max(.001,dir.length())
    dir.normalize()
    if(!k){if(abs(dir.x)>.92)u.set(0,0,1);else u.set(1,0,0)}
    u.addScaledVector(dir,-u.dot(dir)).normalize();v.crossVectors(dir,u)
    const damp=.68+.32*cap((point.y-y+.09)/.84)
    for(let j=0;j<=sides;j++){
     const angle=tau*j/sides,twist=angle+frac*.26
     const ridge=sin(5*twist+seed)+.63*cos(3*twist-1.86*frac)
     const drag=1+ridge*(.04+flute*.112*exp(-frac*9))+.024*cos(twist*7+frac*3)
     radial.copy(u).multiplyScalar(cos(angle)).addScaledVector(v,sin(angle))
     pos.copy(point).addScaledVector(radial,radius*drag)
     B.p.push(pos.x,pos.y,pos.z)
     radial.addScaledVector(dir,-slope*.89).normalize()
     B.normal.push(radial.x,radial.y,radial.z)
     const value=(.79+ridge*.113+cos(3*twist+.5)*.09)*damp
     B.color.push(wood.r*value,wood.g*value,wood.b*value)
     B.uv.push(j/sides*repeat+seed,dist*(.287/max(.76,rad0*1.72))+.09*seed)
     if(k&&j){
      const a=origin+(k-1)*(sides+1)+j-1,b=a+sides+1
      B.idx.push(a,a+1,b,a+1,b+1,b)
     }
    }
   }
  }
  // Sparse airy branchlets and opaque core use one instanced mesh; cards
  // are rolled in 3-space and folded, never rotated to face the camera.
  function frond(center,az,elev,roll,w,h,row,k,heat){
   const variant=floor(r()*4)+4*row,phase=r()*tau
   ++serial
   if(mobile&&((row>1&&serial%3===0)||(d&&row>0&&serial%5===0)))return
   // A real break in the tree line admits one held shaft of sunshine.
   ray.subVectors(center,A)
   const t=ray.dot(S)
   if(t>0&&t<55&&ray.addScaledVector(S,-t).length()<.157+.023*t+.255*max(w,h))return
   if(center.y-ground(center.x,center.z)<2.45&&env.trailDistance(center.x,center.z)<1.74)return
   dim.set(cos(az)*cos(elev),sin(elev),sin(az)*cos(elev))
   bit.set(-sin(az),0,cos(az)).applyAxisAngle(dim,roll)
   cross.crossVectors(bit,dim)
   frame.makeBasis(bit.multiplyScalar(w),dim.multiplyScalar(h),cross.multiplyScalar(h)).setPosition(center)
   frame.toArray(B.frames,B.frames.length)
   B.tint.push(heat,k,phase,variant)
  }
  function crown(end,az,scale,light,heat,partial=false){
   const count=partial?2:outer?4:5
   const arm=scale*(outer?1.46:1)
   const canvas=arm*(partial?1.15:1.626)
   for(let j=0;j<count;j++){
    const a=az+j*2.39+n()*.48,radius=arm*(partial?.29:.42)*r()
    const center=new V(end.x+cos(a)*radius,end.y+n()*.46*arm,end.z+sin(a)*radius)
    const span=canvas*(.86+.36*r())
    // Painterly swathes clear of the dark, low filigree of branches.
    frond(center,a,.238+r()*.948,n()*1.04,span*1.084,span*(.79+.33*r()),0,
     light+n()*.216+.196*(center.y-end.y),heat+n()*.17)
   }
  }
  // The bark widens on a sloping cutbank; actual roots sample the same
  // height function as the character and dive into the earth at the toes.
  if(!outer){
   const count=near?8:4
   for(let j=0;j<count;j++){
    const a=tau*(j+n()*.57)/count,extent=R*(1.61+r()*1.085)
    const h=R*(.73+r()*.51),bend=n()*.56
    const roots=[.15,.43,.7,1].map((f,k)=>{
     const rad=a+bend*f,X=x+extent*cos(rad)*f,Z=z+extent*sin(rad)*f
     return new V(X,ground(X,Z)+[.67*h,.25*h,.081*h,-.09][k],Z)
    })
    branch(roots,[R*.48,R*.392,R*.204,.015],near?7:4,a)
   }
  }
  const bendX=n()*H*(id<4?.022:.075),bendZ=n()*H*(id<4?.027:.078),phase=r()*tau
  const trunk=[-.041,.059,.178,.299,.433,.56,.701,.814,.912].map((f,k)=>{
   const bend=sin(f*7)*.79,slide=sin(f*9+phase)*cap(f*4)
   const dx=(f+.23*sin(f*PI))*lx+bend*bendX+slide*H*.013, dz=f*lz+bend*bendZ-slide*H*.021
   return at(dx,f*H,dz)
  })
  const radii=[1.36,1.12,1,.94,.814,.637,.398,.178,.007].map(v=>v*R)
  branch(trunk,radii,outer?5:near?22:8,phase,1)
  const twigs=near?(gestures[id]?11:9):outer?5:7
  const acc=outer?1.13:1
  for(let j=0;j<twigs;j++){
   const frac=j/(twigs-1)
   const hand=gestures[id]?.[j],rootIndex=(near?3:2)+floor((near?3.91:4.65)*frac)
   const start=trunk[rootIndex]
   let angle=phase+j*2.399+n()*.68
   const reach=spread*(.73+r()*.36)*(1-.39*frac)
   let tip=hand?at(...hand):at(
    lx*frac+cos(angle)*reach,H*(.431+.485*frac+n()*.107),lz*frac+sin(angle)*reach
   )
   angle=Math.atan2(tip.z-start.z,tip.x-start.x)
   const target=tip.clone().sub(start)
   const len=target.length(),side=new V(-sin(angle),0,cos(angle))
   const arc=n()*.197*len
   const knots=outer?[0,.31,.69,1]:[0,.176,.352,.57,.79,1]
   const points=knots.map((f,i)=>{
    const p=start.clone().addScaledVector(target,f).addScaledVector(side,sin(f*PI)*(arc+n()*.108*len))
    p.y+=sin(f*PI)*(.07+.057*len*cos(f*4.9)+n()*.114*len)
    return p
   })
   const width=radii[rootIndex]*(.38+.127*r())*(hand?1.13:1)
   branch(points,(outer?[1,.65,.32,.055]:[1,.744,.468,.254,.089,.012]).map(k=>k*width),
    outer?4:near?8:5,angle)
   const heat=warmth+n()*.22
   const size=cap(spread*.396,.97,2.04)*(.87+r()*.26)*acc
   const light=.384+.344*frac+(.055*cos(angle)-.979*sin(angle))*.159+n()*.121
   crown(tip,angle,size,light,heat)
   if(outer)continue
   // Alternate lateral shoots along the long limbs; a few are bare. The
   // overhanging fine tips change silhouette in front of the gold sky.
   const lateral=near?3:1
   for(let j=0;j<lateral;j++){
    const sign=j%2?1:-1,az=angle+sign*(.61+r()*.901)
    const axis=points[2+j]
    const reach=(.67+r()*.72)*size
    const lift=.055+r()*.82
    const end=axis.clone().add(new V(cos(az)*reach,lift,sin(az)*reach))
    const fork=axis.clone().lerp(end,.41).add(new V(n()*.24,.118+n()*.27,n()*.25))
    const elbow=fork.clone().lerp(end,.56).add(new V(n()*.18,n()*.132,n()*.19))
    const w=.276*width*(1-j*.19)
    branch([axis,fork,elbow,end],[w,w*.772,w*.37,.0056],near?5:4,angle)
    const mass=size*(.85+r()*.266),shade=light+n()*.138-.043
    if(j<2)crown(end,az,mass,shade,heat,true)
    const fans=near?4:2
    for(let f=0;f<fans;f++){
     const a=az+f*2.36+phase+n()*.45
     const hang=.285+n()*1.22
     const edge=f===0?elbow:end
     const center=edge.clone().add(new V(cos(a)*.24*mass,sin(hang)*.31*mass,sin(a)*.24*mass))
     frond(center,a,hang,n()*1.08,mass*1.13,mass*.92,1,shade+n()*.249,heat+n()*.155)
    }
    if(!near||frac>.79)continue
    for(let s=0;s<2;s++){
     const a=az+n()*2.26
     const from=s?end:elbow
     const to=from.clone().add(new V(cos(a)*.78,n()*.466,sin(a)*.78))
     const mid=from.clone().lerp(to,.59).add(new V(n()*.163,.061,n()*.167))
     branch([from,mid,to],[.018,.012,.003],4,az)
     for(let q=0;q<3;q++){
      const a1=a+n()*1.68,drop=n()*1.27-.33
      const length=.52+r()*.51
      const center=(q===2?mid:to).clone().add(new V(
       cos(a1)*cos(drop),sin(drop),sin(a1)*cos(drop)
      ).multiplyScalar(.395*length))
      frond(center,a1,drop,n()*1.53,length*1.043,length,q===2?3:2,shade+n()*.28,heat+n()*.22)
     }
    }
   }
  }
  crown(trunk[8],phase,spread*.466,.713+n()*.123,warmth)
  // Little amber maples just below the colonnade, with the lowest
  // leaves plucking light from the grass. The two are of different ages.
  if(id<2){
   const qx=id?3.24:-2.82,qz=id?13.2:14.1,scale=id?.923:1.053
   const pos=new V(qx,ground(qx,qz)-.023,qz)
   const stem=[pos,pos.clone().add(new V(-.074,.376,.027)),
    pos.clone().add(new V(.061,.789,.049)),pos.clone().add(new V(-.123,1.19*scale,.036))]
   branch(stem,[.038,.027,.013,.0016],6,id)
   for(let j=0;j<11;j++){
    const t=j/10,az=tau*.383*j+phase
    const radius=(.61-.36*t+n()*.22)*scale
    const tip=pos.clone().add(new V(cos(az)*radius,(.52+.654*t+n()*.173)*scale,sin(az)*radius))
    const base=stem[j>7?2:j>2?1:0]
    const elbow=base.clone().lerp(tip,.56).add(new V(n()*.071,.124+n()*.116,n()*.071))
    branch([base,elbow,tip],[.0125,.0073,.0017],4,az)
    for(let i=0;i<6;i++){
     const a=az+n()*2.97,hang=n()*1.37+(.34*t-.22),mass=(.44+.178*r())*scale
     const center=tip.clone().add(new V(.128*cos(a),.141*sin(hang),.128*sin(a)))
     frond(center,a,hang,n()*1.93,mass*1.21,mass,i>1?2:1,.673+.163*t+n()*.342,.86+n()*.305)
    }
   }
  }
 }
 for(const b of batches.values()){
  const shadow=b.d!==2
  const woodG=new T.BufferGeometry()
  for(const [key,v,n] of [['position',b.p,3],['normal',b.normal,3],['color',b.color,3],['uv',b.uv,2]]){
   woodG.setAttribute(key,new T.Float32BufferAttribute(v,n))
  }
  woodG.setIndex(b.idx)
  const trunk=new T.Mesh(woodG,bark)
  trunk.name='Maple · rain-etched limbs · '+b.name
  trunk.castShadow=shadow;trunk.receiveShadow=shadow
  scene.add(trunk)
  const count=b.tint.length/4
  const segments=b.d===2?1:2
  const geo=new T.PlaneGeometry(1,1,segments,segments)
  geo.setAttribute('leafInfo',new T.InstancedBufferAttribute(new Float32Array(b.tint),4))
  const leaves=new T.InstancedMesh(geo,mat,count)
  leaves.instanceMatrix.array.set(b.frames);leaves.instanceMatrix.needsUpdate=true
  leaves.name='Maple · folded five-lobe sprays · '+b.name
  leaves.onBeforeRender=lightPass
  leaves.castShadow=shadow;leaves.customDepthMaterial=depth
  leaves.computeBoundingSphere();leaves.boundingSphere.radius+=.56
  scene.add(leaves)
  prints+=count;tris+=b.idx.length/3+count*segments*segments*2
 }
 scene.userData.maples={trees:trees.length,hero:specimens.length,prints,tris,batches:batches.size}
 return t=>{if(!reduced)air.value=t}
}
