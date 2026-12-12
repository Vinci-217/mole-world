// Optional vistas only. The shore, bridge, grotto and historical sightlines
// are never moved. All geometry is in world space, including the water mirror.
function storyHorizon(i){
 if(i!==6&&i!==4)return
 const forest=i===4,group=new T.Group(),wind={value:0},density={value:1}
 group.name=forest?'story-glade':'story-headlands'
 group.visible=false;scene.add(group)
 let ready=false
 updates.push(t=>{
  group.visible=storyWeight.value>0
  if(!group.visible)return
  if(!ready){ready=true;landscape();if(forest)glade()}
  wind.value=reducedMotion.matches?0:t
  density.value=airMode===0?.18:airMode===1?.58:1
 })
 // All strips are generated back to front in a single draw. Depth tests
 // against real foreground objects remain on even for translucent veils.
 function layer(g,vert,frag,order,additive=false){
  const mesh=draw(g,vert,frag,{amount:storyWeight,wind,density},
   {transparent:true,depthWrite:false,forceSinglePass:true,
    blending:additive?T.AdditiveBlending:T.NormalBlending})
  mesh.renderOrder=order;mesh.frustumCulled=false;group.add(mesh)
 }
 function landscape(){
  const geo=new T.BufferGeometry(),P=[],A=[],K=[],I=[]
  const span=forest?.96:1.69,center=forest?0:.58
  // Asymmetric saddles leave an open path for the changing sunlight.
  // Each summit: azimuth, half shoulder, height, and lean of the skyline.
  const ranges=[
   [[-.84,.15,.29,.4],[-.51,.23,.43,-.17],[-.216,.139,.319,.29],[-.009,.108,.519,.21],
    [.071,.084,.393,-.45],[.192,.149,.302,-.33],[.33,.062,.216,.17],
    [.69,.17,.263,.43],[.812,.089,.376,.29],[.96,.107,.281,-.39],
    [1.077,.068,.414,.31],[1.211,.161,.542,.43],[1.325,.062,.441,-.22],
    [1.673,.187,.291,-.23],[1.937,.085,.324,.13]],
   [[-.63,.168,.32,-.38],[-.14,.149,.39,-.125],[-.029,.05,.292,.47],
    [.145,.104,.349,-.47],[.24,.086,.269,-.38],[.351,.066,.193,-.37],
    [.804,.144,.227,.13],[.982,.114,.427,.36],[1.032,.069,.378,-.26],
    [1.179,.125,.321,-.31],[1.411,.141,.351,-.3],[1.846,.169,.35,0]],
   [[-.624,.16,.267,-.32],[-.23,.132,.31,.11],[-.097,.245,.283,.48],
    [.144,.104,.207,.42],[.72,.123,.223,-.22],[.832,.105,.243,.36],
    [1.113,.107,.306,-.27],[1.292,.154,.247,.49],[1.673,.139,.31,.29],[1.98,.16,.28,-.4]]
  ]
  const slopes=forest?[
   [[-.62,.138,.498,0],[-.31,.163,.414,-.23],[-.172,.071,.499,-.08],[.226,.141,.457,.23],[.371,.1,.51,.23],[.673,.175,.317,.113]],
   [[-.457,.149,.43,.28],[-.282,.113,.47,.3],[-.091,.074,.361,.38],[.185,.176,.414,-.14],[.536,.22,.42,-.38]],
   [[-.307,.123,.347,-.12],[.324,.165,.337,.182]]
  ]:ranges
  function quad(b,n){I.push(b-n-1,b-1,b,b-n-1,b,b-n)}
  for(let j=0;j<3;j++){
   const radius=forest?[80,63,44][j]:[123,94,71][j],n=forest?250:508,steps=5
   const profile=a=>{
    let h=(forest?.257:.14)-j*.009+.022*cos(12.4*a+1.7*j)+.017*sin(19*a+.56*j)
    for(const [x,w,y,lean] of slopes[j]){
     let t=(a-x)/w
     t/=1+(t>0?lean:-lean)
     if(abs(t)<1.7)h=max(h,y/(1+1.38*pow(abs(t),2.74)))
    }
    const b=a+j*3.42
    return h+(.014*sin(42*b)+.011*sin(91*b)+.006*cos(191*b)+.004*sin(397*b))*sm((h-.14)*5.3)
   }
   for(let m=0;m<=n;m++){
    const a=center+span*(m*2/n-1),b=a+1.54*j,h=profile(a)*(forest?1:.889)
    const facing=clamp(.5+(.45-a)*(profile(a+.007)-profile(a-.007))*29)
    for(let k=0;k<=steps;k++){
     const u=k/steps,d=radius*(.897+.105*u+.036*sin(18*b)+.011*cos(62*b+u))
     const ridge=a+.025*(1-u)*cos(13*b+u)
     const y=h*u-(1-u)*.044
     P.push(d*sin(ridge),d*y,-d*cos(ridge))
     K.push(a,y,u,j)
     A.push(facing,.5+.5*sin(87*b+u*4),sm(min(m,n-m)/18),0)
     if(k&&m)quad(P.length/3-1,steps+1)
    }
   }
   // The mountain flanks are separated by narrow bands of cloud at
   // different heights. Side ridges rise out of them, rather than all
   // ending on one continuous horizon.
   function cloud(a,width,y,rise,tilt,opacity,phase){
    const count=48,D=radius*.83
    for(let m=0;m<=count;m++){
     const u=m/count,t=u*2-1,b=a+width*t
     const H=y+tilt*t+.009*sin(6*u+phase)+.005*cos(14*u-phase)
     const w=rise*(1-t*t)*(.906+.22*cos(11*u+phase)+.157*sin(25*u-phase))
     const peak=.21+.82*pow(.5+.5*cos(10*u+phase),2)+.42*pow(.5+.5*cos(31*u-phase),3)
     for(let sign of [-1,1]){
      P.push(D*sin(b),D*(H+(sign>0?.39+peak:-.62)*w),-D*cos(b))
      K.push(b,y,u,j)
      A.push(phase,sign,opacity,1)
      if(m&&sign===1)quad(P.length/3-1,2)
     }
    }
   }
   if(forest){
    cloud(0,.58,.33-j*.024,.078,.014,.69,j*2)
    cloud(.064,.381,.27-j*.034,.058,-.008,.58,j*2.9)
   }else{
    const wisps=[
     [[-.019,.281,.365,.063,.026,.79],[1.119,.416,.354,.061,-.028,.82],[.255,.245,.257,.042,-.019,.67]],
     [[-.211,.356,.257,.069,-.028,.76],[.898,.413,.254,.062,.032,.84],[.291,.21,.207,.047,-.016,.83]],
     [[-.023,.443,.186,.072,-.013,.77],[1.296,.416,.192,.063,.012,.72],[.714,.40,.134,.047,.018,.78]]
    ]
    wisps[j].forEach((d,k)=>cloud(...d,2.7*k+1.19*j))
   }
  }
  // The old, much lower banks stay in place. Two shallower haze shelves
  // soften their silhouettes without washing the islands or the sail.
  if(!forest)for(let j=0;j<2;j++){
   const n=164
   for(let m=0;m<=n;m++){
    let a=center+span*(2*m/n-1),d=(j?36:51)+.39*sin(a*7.)
    for(let u of [0,1]){
     const y=u?.318:-.043
     P.push(d*sin(a),d*y,-d*cos(a))
     K.push(a,y,u,j);A.push(0,0,sm(min(m,n-m)/12),2)
     if(m&&u)quad(P.length/3-1,2)
    }
   }
  }
  attr(geo,'position',P,3);attr(geo,'note',K,4);attr(geo,'brush',A,4);geo.setIndex(I)
  layer(geo,`
   uniform float wind;
   attribute vec4 note,brush;varying vec4 K,A;
   void main(){
    vec3 p=position;
    if(brush.w>.5&&brush.w<1.5){
     float turn=.019*sin(wind*.044+brush.x);
     p.xz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p.xz;
     p.y+=.0032*length(p.xz)*sin(2.*brush.x+wind*.127+note.z*7.);
    }
    K=note;A=brush;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,`
   uniform float amount,wind;
   varying vec4 K,A;
   void main(){
    float a=K.x,y=K.y,u=K.z,nearBand=.5*K.w;
    float grove=region==4.?1.:0.;
    float east=exp(-3.*abs(a-.47+.22*dawn-.24*dusk));
    float ink=night;
    vec3 c;float alpha=A.z;
    if(A.w<.5){
     float slope=A.x;
     float stratum=noise(vec2(148.*a+3.1*u,76.4*y));
     float ridge=noise(vec2(48.*a+2.*u+stratum,45.*y));
     float terrace=noise(vec2(127.*a+3.2*ridge,218.*y+stratum));
     float crown=smoothstep(.79,.96,u+.12*stratum)*smoothstep(.36,.66,terrace);
     float facet=.258*slope+.101*A.y+.296*ridge+.2*stratum+.145*terrace;
     vec3 daylight=mix(vec3(.611,.763,.915),vec3(.268,.659,.698),nearBand);
     vec3 sunrise=mix(vec3(.792,.883,.813),vec3(.275,.592,.628),nearBand);
     daylight=mix(daylight,sunrise,dawn);
     vec3 sunset=mix(vec3(.849,.638,.471),vec3(.354,.427,.541),nearBand);
     vec3 stars=mix(vec3(.269,.346,.586),vec3(.112,.225,.388),nearBand);
     c=mix(mix(daylight,sunset,dusk),stars,ink);
     c+=vec3(.186,.144,.104)*(facet-.49);
     vec3 putty=mix(mix(vec3(.897,.962,.991),vec3(1.,.8,.689),dusk),vec3(.362,.515,.702),ink);
     float sunward=(.23+.77*east)*(.33+.67*slope);
     float rim=smoothstep(.91,.999,u+.072*stratum)*sunward;
     c=mix(c,putty,.19*sunward+.49*rim);
     c=mix(c,vec3(.227,.692,.645),crown*.25*nearBand*(1.-ink)*(1.-dusk));
     c=mix(c,putty,(.32+.32*(1.-nearBand))*(1.-smoothstep(.07,.31+.14*grove,y)));
     c=mix(c,vec3(.157,.458,.551),grove*.229);
    }else if(A.w<1.5){
     float p=A.x;
     float wav=noise(vec2(16.*u+p-.037*wind,1.83*A.y+.14*p));
     float f=noise(vec2(48.*u+1.3*wav,2.43*A.y-.03*wind));
     float x=A.y+.52*(wav-.5)+.195*(f-.5);
     float cloud=1.-smoothstep(-.08,.965,abs(x));
     alpha*=cloud*smoothstep(.0,.13,min(u,1.-u))*(.569+.311*wav+.215*f);
     float touch=smoothstep(-.48,.45,x)*.62+.22*wav+.16*east;
     vec3 milk=mix(vec3(.811,.919,.974),vec3(1.,.985,.913),touch);
     vec3 peach=mix(vec3(.859,.65,.42),vec3(1.,.877,.617),touch);
     vec3 mist=mix(vec3(.325,.453,.716),vec3(.627,.8,.905),touch);
     c=mix(mix(mix(milk,vec3(.99,.934,.737),dawn*touch),peach,dusk),mist,ink);
    }else{
     float low=K.w;
     vec2 q=vec2(13.38*a-wind*.016,39.*y+low);
     float eddy=noise(q);
     float curl=noise(2.67*q+.83*eddy+vec2(.024*wind,0.));
     float vapour=.68*eddy+.32*curl;
     float top=y+.073*low-.064*(vapour-.5);
     float fade=1.-smoothstep(.111,.241,top);
     float scatter=.069*east+.133*vapour;
     vec3 aqua=mix(vec3(.496,.785,.854),vec3(.679,.871,.891),low);
     vec3 peach=mix(vec3(.767,.58,.455),vec3(.927,.74,.525),low);
     vec3 indigo=mix(vec3(.178,.271,.482),vec3(.248,.425,.599),low);
     c=mix(mix(mix(aqua,vec3(.785,.917,.8),.73*dawn),peach,dusk),indigo,ink);
     c+=vec3(.73,.65,.525)*scatter*(1.-.63*ink);
     alpha*=fade*(.689-.281*low+.175*vapour)*smoothstep(-.021,.045,y);
    }
    gl_FragColor=vec4(c,alpha*amount);
   }`,-6)
 }
 // The light seen through the stone arch is a small floating water garden.
 // A curved veil of humid air catches it behind the bloom; all of this sits
 // beyond the walkable path, under the canopy and behind the masonry.
 function glade(){
  const veil=new T.PlaneGeometry(9.1,6.7,32,10),pos=veil.attributes.position
  for(let j=0;j<pos.count;j++){
   let x=pos.getX(j),y=pos.getY(j)+3.19
   pos.setXYZ(j,x,y,-12.69+.073*x*x-.045*y)
  }
  layer(veil,`varying vec2 q;
   void main(){q=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,`
   uniform float amount,wind;
   varying vec2 q;
   void main(){
    vec2 p=q-vec2(.074,1.86);
    float t=.11*wind;
    float a=noise(vec2(q.x*1.34-t,q.y*4.7));
    float b=noise(vec2(q.x*3.12+.74*a+t,q.y*11.3-.63*a));
    float vapour=.34+.39*a+.27*b;
    float garden=exp(-.58*p.x*p.x-.69*p.y*p.y);
    float path=exp(-11.*p.x*p.x)*(.41+.43*b)*smoothstep(-1.76,-.53,p.y);
    float lower=exp(-2.7*pow(abs(q.y-1.36+.174*a),2.));
    float axis=p.x-.282*p.y-.045*a;
    float ray=noise(vec2(4.13*axis-.18*t,.37))*.68+noise(vec2(11.*axis+.23*t,1.))*.32;
    float shaft=smoothstep(.34,.85,ray)*smoothstep(-.87,2.,p.y)*exp(-.287*axis*axis);
    float edge=(1.-smoothstep(2.42,4.39,abs(q.x)))*(1.-smoothstep(4.54,6.47,q.y))*smoothstep(-.1,.81,q.y);
    vec3 c=mix(vec3(.164,.832,.988),vec3(.303,.616,.94),smoothstep(1.7,3.9,q.y));
    c*=.32*lower*vapour+.22*exp(-.38*p.x*p.x)*vapour+.26*shaft;
    c+=mix(vec3(1.,.546,.287),vec3(1.,.418,.273),dusk)*(.31*garden+.148*path);
    gl_FragColor=vec4(c,amount*edge);
   }`,-3,true)
  // Reflected blossom colour breaks on small radial ripples. This is a
  // horizontal surface in the clearing, not an overlay on the entrance.
  const pond=new T.PlaneGeometry(5.75,5.1).rotateX(-PI/2).translate(0,.808,-11.6)
  layer(pond,`
   varying vec2 p;
   void main(){p=position.xz+vec2(-.04,11.09);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,`
   uniform float amount,wind;
   varying vec2 p;
   void main(){
    float t=wind*.67;
    float n=noise(vec2(4.1*p.x-t*.34,7.2*p.y+t));
    vec2 q=p+vec2(.17*n-.09,.086*n);
    float d=length(q);
    float wave=sin(10.41*d-2.2*t+.64*n);
    float rim=(1.-smoothstep(.11,.681,abs(wave)))/(1.+7.*fwidth(d));
    float edge=1.-smoothstep(.84,1.917,d);
    float stem=1.-smoothstep(.056,.29+1.16*n,abs(q.x+.13*wave));
    float flame=stem*(.31+.69*n)*(.74+.26*cos(9.*q.y+.76*t));
    float pool=exp(-1.26*d*d);
    vec3 c=mix(vec3(.189,.566,.599),vec3(.413,.75,.817),.64*n);
    c*=.398+.31*rim+.056*wave;
    c+=vec3(1.,.317,.228)*pool*(.276+.193*wave);
    c+=vec3(.91,.68,.414)*flame;
    gl_FragColor=vec4(c,amount*edge*.795);
   }`,0)
  const geo=new T.BufferGeometry(),xyz=[],petal=[],idx=[],buds=[]
  function bloom(x,y,z,R){
   for(let ring=0;ring<3;ring++){
    const count=[9,7,5][ring]
    for(let j=0;j<count;j++){
     const a=tau*j/count+ring*.557+.23,front=cos(a),side=sin(a)
     const l=R*[1.04,.718,.423][ring]*(1+.062*sin(j*2.7))
     const h=R*[.394,.634,.781][ring]*(1+.082*cos(j*4.24))-.15*R*front
     const f=()=>{for(let m=0;m<=10;m++){
      const u=m/10,b=sin(PI*u),extent=l*(.08+.92*u)
      for(let k=0;k<=6;k++){
       const v=k/3-1
       const width=R*[.36,.296,.231][ring]*v*pow(max(0,b),.69)
       const curl=y+h*(.72*u+.28*u*u)+R*b*(.155*v*v-.084+.057*ring)
       xyz.push(x+side*extent+front*width,curl,z+front*extent-side*width)
       petal.push(u,v,ring*.5,a)
       const q=xyz.length/3-1
       if(k&&m)idx.push(q-8,q-1,q,q-8,q,q-7)
      }
     }}
     buds.push([z+front*l,f])
    }
   }
  }
  bloom(.04,1.153,-11.09,1.18)
  bloom(-1.176,.951,-11.95,.424)
  bloom(1.274,1.05,-11.51,.293)
  buds.sort((a,b)=>a[0]-b[0]).forEach(([,f])=>f())
  attr(geo,'position',xyz,3);attr(geo,'petal',petal,4);geo.setIndex(idx);geo.computeVertexNormals()
  layer(geo,`
   uniform float wind;attribute vec4 petal;varying vec4 bud;varying vec3 N;
   void main(){
    vec3 p=position;
    p.y+=.047*sin(wind*.81+position.z*.37)+petal.x*.034*cos(petal.w+wind*.72);
    bud=petal;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,`
   uniform float amount;varying vec4 bud;varying vec3 N;
   void main(){
    float u=bud.x,v=abs(bud.y),inner=bud.z;
    float vein=.076*cos(12.57*v+2.61*u)*sin(3.1416*u);
    float edge=smoothstep(.76,.985,v)+.56*smoothstep(.83,1.,u);
    float gleam=abs(dot(normalize(N+vec3(0.,.00001,0.)),normalize(vec3(.62,.49,.89))));
    vec3 shell=mix(vec3(.136,.594,.548),vec3(.808,1.,.831),u);
    vec3 amber=mix(vec3(.973,.539,.312),vec3(1.,.928,.641),u);
    vec3 c=mix(shell,amber,.79*inner+.106*dusk+.08*dawn);
    c*=.796+.244*gleam+vein;
    c+=vec3(.219,.233,.162)*edge+vec3(.21,.076,.024)*(1.-v)*inner;
    gl_FragColor=vec4(c,amount*.966);
   }`,1)
  // A spiral of seeds beyond the door. Quads keep the halo radius stable
  // across pixel ratios. Motion pauses under preferred reduced motion.
  const seeds=new T.BufferGeometry(),origin=[],star=[],faces=[]
  for(let m=0;m<91;m++){
   let u=m/90
   for(let [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    origin.push(.04,2.037,-11.09)
    star.push(x,y,u,m)
   }
   const n=m*4
   faces.push(n,n+1,n+2,n,n+2,n+3)
  }
  attr(seeds,'position',origin,3);attr(seeds,'star',star,4);seeds.setIndex(faces)
  layer(seeds,`
   uniform float wind,density;attribute vec4 star;
   varying vec2 Q;varying float phase;varying vec3 C;
   void main(){
    vec3 p=position;
    float seed=star.w,u=star.z,t=wind*.061;
    if(seed>.5&&fract(seed*.61803399)>density){
     gl_Position=vec4(2.,2.,2.,1.);return;
    }
    float h=fract(u+t),a=6.2832*(1.42*h+.093*sin(8.*h))+.436*sin(seed*12.1)+.89;
    float swell=.5+.5*sin(7.8*seed+.81*wind);
    float R=.57+1.41*h+.372*cos(seed*21.9);
    float radius=(.055+.126*swell)*(.61+.39*sin(3.1416*h));
    Q=star.xy;
    C=mix(vec3(1.,.569,.202),vec3(.431,.962,1.),smoothstep(.32,.83,h));
    phase=smoothstep(.0,.18,h)*(1.-smoothstep(.73,1.,h))*(.27+.58*swell);
    if(seed<.5){
     radius=1.24;C=vec3(1.,.68,.247);phase=.878+.12*swell;
     p.y+=.074+.047*sin(.81*wind+p.z*.37);
    }else{
     p+=vec3(R*sin(a),3.016*h+.211*sin(seed*11.3),R*cos(a));
    }
    p.xy+=radius*Q;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,`
   uniform float amount;
   varying vec2 Q;varying float phase;varying vec3 C;
   void main(){
    float r=dot(Q,Q);
    vec3 light=C*(.56*exp(-4.33*r)+.91*exp(-68.*r));
    light+=vec3(.7,.659,.462)*exp(-181.*r);
    gl_FragColor=vec4(light,amount*phase);
   }`,2,true)
 }

}
