// This clearing joins three impressions of an old forest: the mist crossing,
// the bramble gardens and the ruined door. The crossing is real walkable space.
function grovePathY(x,z){
 let f=clamp((z-1.34)/6.28)
 return z>1.34&&z<7.62&&abs(x)<1.95?.073-.261*sin(f*PI):0
}
function grove(){
 const {oct,leaf,spun,ring}=trailCraft
 const bracken=[0x37764b,0x3d7a64,0x428e4e,0x7c983b]
 // Cut banks fall away under the walk, with colour pooling around the roots.
 function bankIsle(z,depth){
  let g=new T.PlaneGeometry(62,depth).rotateX(-PI/2).translate(0,0,z)
  draw(g,`varying vec3 W;void main(){W=position;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
  varying vec3 W;
  void main(){
   vec2 p=W.xz;
   float lo=noise(p*.79),mid=noise(p*3.5);
   float track=abs(p.x-.71*sin(p.y*.71));
   vec3 grass=mix(vec3(.064,.204,.193),vec3(.48,.67,.142),smoothstep(.16,.8,lo));
   vec3 path=mix(vec3(.438,.297,.229),vec3(.92,.65,.313),smoothstep(.24,.77,lo*.62+mid*.38));
   vec3 c=mix(grass,path,1.-smoothstep(1.12,1.53,track-.31*mid));
   c*=.914+.071*noise(p*22.)+.08*mid;
   // Pools of daylight move across the footpath under different canopy gaps.
   vec2 dap=(p-vec2(.167-2.31*sun.x,-1.8-1.4*sun.z))*vec2(.596,.324);
   float lace=noise(p*.893+vec2(.07,.033)*time)+.21*noise(p*3.7-.119*time);
   float d=length(dap)-.683*lace;
   c+=vec3(.142,.117,.041)*(1.-smoothstep(.0,1.51,d))*(1.-lampPhase);
   float oc=shade(p)*(.59+.41*sunOcclusion(W));
   c*=mix(vec3(.33,.44,.61),vec3(1.04,1.01,1.),oc);
   c=light(c)+vec3(.088,.095,.021)*smoothstep(.15,.89,lo)*(1.-smoothstep(.1,3.27,d));
   gl_FragColor=vec4(atmosphere(c,W),1.);
  }`)
 }
 bankIsle(-13.67,30.6);bankIsle(19.62,24.6)
 for(let edge of [1.63,7.32]){
  const dir=edge>3?1:-1
  for(let i=-12;i<13;i++){
   let x=i*1.03,z=edge+dir*r(.16,.58),u=r(.93,1.38)
   let h=r(2.9,4.63)
   geom(pebble,v(x,-h*.56,z),v(u*.85,h*.58,.765),pick([0x504459,0x794956,0x775c57]),[0,r(-.2,.2),.034])
   if(abs(i)<2)continue
   geom(pebble,v(x,-.066,z),v(u*.83,r(.19,.38),.861),pick(bracken))
   for(let k=0;k<8;k++)spray(x+r(-.61,.65),r(-.17,.34),z+r(-.53,.54),r(.154,.31),pick(bracken),5)
   if(i%2===0)curve([[x,.06,z],[x-.22,-.08,z-dir*.46],[x-.16,-.54,z-dir*.98],[x+.27,-.88,z-dir*.845]],.115,.025,0x654330,8,5)
  }
 }
 // Wind pulls two veils of mist through the gorge at different speeds.
 // Even from the side, a real rolling surface hides the bottom of the cut.
 for(let band=0;band<2;band++){
  let cloud=new T.PlaneGeometry(46,8,62,19).rotateX(-PI/2).translate(0,band?-.47:-1.02,4.48)
  draw(cloud,`uniform float upper;varying vec3 W;
  void main(){
   W=position;
   W.y+=.15*sin(.74*W.x+time*.46+W.z*.89)+.127*cos(1.25*W.z-W.x*1.21+time*.23);
   W.y-=.19*upper*(1.-smoothstep(1.41,2.58,abs(W.x)));
   gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
  }`,`uniform float upper;varying vec3 W;
  void main(){
   vec2 p=W.xz;
   float eddy=noise(p*vec2(.34,.73)+vec2(.114,-.028)*time);
   float mist=noise(p*vec2(.85,1.42)+eddy*.74-vec2(.094,.016)*time);
   float band=smoothstep(.23,.89,.64*eddy+.36*mist);
   vec3 c=mix(vec3(.165,.376,.504),vec3(.679,.873,.83),.86*band+.12*upper);
   c=mix(c,vec3(.548,.576,.804),.117+.214*mist);
   c=mix(c,vec3(.887,.884,.857),.287+.131*dawn);
   c=light(c);
   float d=length(W-cameraPosition);
   c=mix(c,vec3(.173,.287,.421),smoothstep(6.,21.,d));
   gl_FragColor=vec4(c,mix(1.,smoothstep(.284,.81,.61*mist+.39*eddy)*.63,upper));
  }`,{upper:{value:band}},{transparent:!!band,depthWrite:!band})
 }
 // Cloud banks are forms in the ravine, below the path. Closer lobes turn
 // over a little faster. An ink wash curls around the drafted leading edge.
 // A low central channel keeps both handrails, pegs and the drop readable.
 function valleyScrolls(){
  const body=new T.SphereGeometry(1,16,9),g=new T.BufferGeometry(),p=[],d=[],ids=[]
  const q=body.attributes.position
  for(const j of [-1,1])for(let i=0;i<11;i++){
   let k=i*2.47+j, x=j*(3.032+1.087*i), z=4.44+1.12*sin(k)
   const s=1.166+.236*cos(i+j*2.11),height=-.631-.131*cos(k)+.089*sin(11*k)
   for(let m=0;m<3;m++){
    const first=p.length/3,w=s*(m===1?1.216:m===2?.731:.92)
    const Z=z+[0,1.75,-1.306][m]
    for(let a=0;a<q.count;a++){
     const u=q.getX(a),v=q.getY(a),f=q.getZ(a)
     const X=x+j*(m===1?.227:m===2?.489:0)
     const y=height+w*v*.633+(m===2?.054:m===1?-.171:0)
     p.push(X+1.182*w*u,y,Z+w*f)
     d.push(j*u,v,f,k+2*m)
    }
    for(let u of body.index.array)ids.push(u+first)
   }
  }
  attr(g,'position',p,3);attr(g,'roll',d,4);g.setIndex(ids)
  const fog=draw(g,`
   attribute vec4 roll;
   varying vec3 W,D;varying float k;
   void main(){
    W=position;D=roll.xyz;k=roll.w;
    float swell=.387*dawn+.142*dusk+.202*night;
    W.y+=swell+.086*sin(time*.388+k)+.064*cos(.42*time+.82*position.z);
    W.x+=.129*sin(.29*time+k);
    gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
   }`,`
   varying vec3 W,D;varying float k;
   void main(){
    vec3 n=normalize(D);
    float a=.065*sin(k+.148*time);
    // Aim the curl up the bank rather than down the vertical cliff.
    vec2 p=vec2(dot(n,vec3(.73,0.,.684)),dot(n,vec3(.37,.84,-.395))-a);
    float radius=length(p);
    float turn=atan(p.y,p.x+.0001)+9.03*radius+.125*sin(k+time*.138);
    float curve=1.-smoothstep(.009,.031,abs(sin(.5*turn))*radius);
    float scroll=curve*smoothstep(.33,.74,dot(n,vec3(-.575,.542,.613)))*(1.-smoothstep(.49,.756,radius));
    float rim=smoothstep(-.41,1.06,n.y+.27*n.x);
    vec3 lo=mix(vec3(.492,.57,.698),vec3(.732,.709,.806),dawn+.45*dusk);
    vec3 hi=mix(vec3(.966,.956,.878),vec3(1.,.926,.659),dusk);
    // The top planes share one pale wash; darker, windward edges
    // appear only below them. Keeled curls belong to alternate clouds.
    lo=mix(lo,vec3(.448,.677,.827),page*.76);
    hi=mix(hi,vec3(.994,1.,.966),page*.87);
    vec3 c=light(mix(lo,hi,mix(rim,smoothstep(-.21,.703,n.y+.143*n.z),.68*page)));
    c=mix(c,horizonInk,.047+.115*night);
    c=mix(c,mix(c,vec3(.872,.969,1.),.51),page*(1.-.75*night-.36*dusk));
    c*=.984-.263*scroll*step(-.45,cos(k))+.027*cos(turn)*smoothstep(.114,.37,radius);
    gl_FragColor=vec4(c,1.);
   }`,{},{side:T.FrontSide})
  fog.name='valley-cloud-scrolls'
 }
 valleyScrolls()
 // The strange fruit is visible just above the mist, on the old vine.
 // A recessed shell, tiny light wells and the curling stem read at eye level.
 const husks=trailMoving(()=>{
  for(let j of [-1,1])for(let i=0;i<5;i++){
   const x=j*(2.706+i*1.473),z=3.71+.618*cos(i*1.7+j)+.99*sin(i*2.2),y=-.084+.12*sin(i*1.82+j)
   const scale=.322+.092*cos(i*3.4+.1)
   const point=(a,b,d)=>v(x+a*scale,y+b*scale,z+scale*d)
   orb(x,y,z,scale*.871,scale,scale*.72,(p,n)=>mix(0x406776,0x90bd99,sm(.44+.53*n.y)))
   for(let d of [-1,1]){
    let c=point(d*.263,.061,.615)
    orb(...c.toArray(),.126*scale,.214*scale,.126*scale,0x324b6a)
    orb(...point(.263*d,.116,.726).toArray(),.069*scale,.083*scale,.044*scale,0xb5efd4)
    leaf(point(0,.83,0),point(.82*d,1.26,-.13),v(.2,.02,1),v(d*.062,.31,.04),.239*scale,0x367574,0xa6cf7e)
   }
   curve([point(.04,.73,0),point(-.08,1.25,0),point(.21,1.64,0),point(.46,1.5,.06),point(.352,1.33,.145)],.066*scale,.025*scale,0xa7c899,9,5)
  }
 })
 updates.push(t=>{husks.position.y=.051*sin(t*1.24);husks.rotation.z=.013*cos(t*.855)})
 // Honey planks, pegs, endgrain and a braided rail curve as a single span.
 for(let i=0;i<20;i++){
  let z=1.471+i*.316,y=grovePathY(0,z),a=-.126*cos((z-1.34)/6.28*PI)
  let side=(i%2===1?-1:1),chip=i===8||i===12||i===4
  let x=chip?side*.382:r(-.068,.068)
  let w=chip?2.882:r(3.626,3.821)
  let color=pick([0xb97e53,0xd49b62,0xcf9264,0xe9b674])
  box(x,y-.068,z,w,.143,.299,color,[-a,r(-.009,.009),.007*sin(i)],6)
  for(let j of [-1,1]){
   if(chip&&side!==j)continue
   cyl(j*1.47,y+.018,z,.038,.016,0x52342d,0,.037,6)
   if(i%4===3)box(x+j*.884,y+.018,z,.542,.012,.017,0x774220,[0,r(-.009,.009),0])
  }
 }
 for(let j of [-1,1]){
  for(let radius of [1.46,1.768]){
   let p=[]
   for(let k=0;k<=8;k++){
    let z=1.381+k*.77
    p.push(v(j*radius,grovePathY(0,z)-.162,z))
   }
   curve(p,.092,.092,0x785047,16,6)
  }
  for(let i=0;i<5;i++){
   let x=j*1.739,z=1.486+i*1.486,y=grovePathY(x,z),big=i===0||i===4
   let R=big?.197:.08
   cyl(x,y-.17,z,R,big?1.68:1.21,0xa36844,0,R*.89,9)
   for(let k=0;k<3;k++)ring(x,y+.899+k*.064,z,R,.037,0xe6b874,false,0,10)
   if(big){
    let Z=z+.084
    pole(v(x,y+1.314,Z-.12),v(x,y+1.314,Z+.124),.254,.237,0x70504b,12)
    pole(v(x,y+1.314,Z+.125),v(x,y+1.314,Z+.151),.201,.201,0xedb15d,12)
    let curl=[]
    for(let k=0;k<=14;k++){let a=k*.55,r=.157*(1-.054*k);curl.push(v(x+cos(a)*r,y+1.314+r*sin(a),Z+.159))}
    curve(curl,.022,.009,0x713322,16,5)
    shade(x,z,.48,.46)
    // Living knots: small fans and pear-shaped amber lights, not metal finials.
    for(let k=-1;k<=1;k++){
     let a=k*.741+.171*j
     leaf(v(x,y+1.435,z),v(x+.26*j+.293*sin(a),y+1.642+.156*cos(a),z+.166*cos(a)),v(.661,.12,-.62),v(-.06,.212,.041),.113,0x47936d,0xc0e48a)
    }
    curve([[x,y+1.436,z],[x+.319*j,y+1.721,z],[x+.494*j,y+1.643,z+.05],[x+.504*j,y+1.516,z+.064]],.037,.017,0xa6b758,7,5)
    orb(x+.504*j,y+1.461,z+.061,.077,.113,.075,0xffc76d,null,2)
   }
   if(i>0)for(let drop of [.97,.323]){
    let pz=z-1.486,mid=z-.743
    let Y=grovePathY(x,pz)
    curve([[x,Y+drop,pz],[x+j*.02,(y+Y)*.5+drop-.086,mid],[x,y+drop,z]],drop>.34?.056:.033,drop>.34?.057:.034,drop>.34?0xe3b676:0xb6875e,7,6)
   }
  }
 }
 // Mature trees differ in bark colour, buttress mass, curved crowns and runners.
 function greatRoot(x,z,h,sign,hue){
  const woodCol=pick([0x735131,0x634d36,0x755932,0x745729])
  const trunk=[[x,-.17,z],[x+sign*.46,h*.31,z+.18],[x-sign*.47,h*.61,z-.077],[x-sign*1.26,h,z-.38]]
  curve(trunk,h*.157,h*.084,woodCol,16,11)
  shade(x,z,2.51,2.63,.91);block(x,z,1.18)
  for(let i=0;i<6;i++){
   let a=tau*i/6+.04*cos(z)
   let X=cos(a),Z=sin(a)
   curve([[x+X*.51,2.91,z+.22+Z*.49],[x+X*1.19,.918,z+Z*1.12],[x+X*1.87,.267,z+Z*1.88],[x+X*2.51,-.15,z+.26+Z*2.38]],.396,.072,col(woodCol,1.04+i*.023),11,7)
   let p=trunk.map(([u,h,w],k)=>v(u+X*(1.19-.17*k),h+r(-.34,.34),w+Z*(1.18-.17*k)))
   curve(p,.113,.053,i%2?0x96664f:0x57412e,11,5)
  }
  for(let i=0;i<3;i++){
   const limb=[[x,h*.415,z+.19],[x-sign*(1.26+i*.163),h*.657+i*.51,z-i*.27],[x-sign*(2.88+i*.23),h*.719+i*.31,z-i*.51],[x-sign*(3.52+i*.57),h*.913+i*.23,z-i*.763]]
   curve(limb,.47,.148,i===0?woodCol:0x745234,15,8)
   let crown=limb[3]
   puff(...crown,2.72,1.91,2.67,pick([0x39795f,0x429a74,0x5e9f64,0x608953]),.61)
   let L=limb[1],R=limb[3]
   curve([L,[L[0]-sign*.71,h*.531,L[2]+.17],[R[0]+sign*.55,h*.652,R[2]+.19],R],.053,.057,0x77732b,18,6)
  }
  for(let i=0;i<6;i++){
   let a=i*.84,t=r(.68,2.84)
   let X=x-sign*(1.23+i*.435),Y=h*(.817-.07*sin(i+.52))+.39,Z=z-.17*i
   curve([[X,Y+.62,Z],[X+.17*sign,Y-t*.45,Z+.23],[X+.17*cos(a),Y-t*.89,Z],[X-sign*.155,Y-t,Z+.039]],.044,.018,i%2?0x75952b:0x4c7b38,10,5)
   for(let l=0;l<4;l++)spray(X+.11*sin(i*l),Y-t*(l/4),Z+.061,.287,pick(bracken),5)
   if(i%3===0)orb(X-sign*.155,Y-t,Z+.039,.044,.074,.048,hue,null,2)
  }
  // A broken limb bears a cluster of folded seed lanterns. When seen
  // from the bridge these are a yellow-green silhouette against the bark.
  for(let i=0;i<3;i++){
   const a=.68*i,X=x-sign*(1.18+.506*i),Y=4.058+.439*cos(a*4.8+sign)+.108*i,Z=z+.385+.256*i
   const length=1.427+.67*i
   curve([[x-sign*.114,h*.537,z],[X+sign*.519,Y+length,Z-.298],[X-.056*sign,Y+.786,Z+.163],[X,Y+.281,Z]],.061,.026,0x80a066,10,6)
   for(let k=0;k<4;k++){
    const A=k*PI/2+sign*.26
    leaf(v(X,Y+.391,Z),v(X+.376*cos(A),Y+.014,Z+.376*sin(A)),v(-sin(A),.03,cos(A)),v(.098*cos(A),.164,.098*sin(A)),.158,0x499770,0xc0d879)
   }
   spun(X,Y,Z,[[.006,-.424],[.137,-.337],[.188,-.146],[.153,.105],[.087,.232],[.018,.33]],p=>mix(0xffbc68,0x8dd676,sm(.498+p.y)),12,2)
   for(let k of [-1,1])curve([[X,Y+.207,Z+.038],[X+.119*k,Y+.035,Z+.096],[X+.147*k,Y-.189,Z+.079],[X,Y-.404,Z+.022]],.016,.008,0xb88950,8,4)
  }
  // Lichen tracing the old roots.
  for(let i=0;i<35;i++){
   let a=r(-1.1,1.1),Y=r(.26,4.66)
   let X=x-sign*(1.31-.058*Y)*cos(a)+.238*sign*sin(Y*.68),Z=z+sin(a)+.26
   if(i%5===0)orb(X,Y,Z,.043,.069,.042,hue,null,2)
   else spray(X,Y,Z,r(.11,.306),pick(bracken),5)
  }
 }
 for(let j of [-1,1]){
  greatRoot(5.01*j,-1.23,j<0?8.69:9.22,j,0xd0ef55)
  greatRoot(6.33*j,-8.44,j<0?10.81:9.96,j,0x84ded9)
  greatRoot(10.72*j,12.57,8.07,j,0xc8ed93)
  for(let i=0;i<12;i++){
   let z=r(-13.7,.17),x=j*r(6.36,13.56)
   if(i%4===0)tree(x,z,r(7.4,10.68))
   bush(x,.31,z,r(.85,1.25),false)
  }
 }
 // Dark silhouettes trail deeper than the door so it never reads as a flat wall.
 for(let i=0;i<21;i++){
  let a=i*.32,R=r(17,21)
  if(abs(cos(a))<.364&&sin(a)<0)continue
  pine(cos(a)*R,sin(a)*R,r(6.3,12.2))
 }
 for(let j of [-1,1]){
  for(let i=0;i<6;i++){
   let X=(3.461+i*.916)*j
   curve([[X,.03,-11.6],[X+j*.43,2.86,-11.63],[X-j*1.23,5.1,-11.93],[X-j*2.379,8.1,-12.15]],.691,.344,0x443329,9,6)
   puff(X-j*2.379,8.1,-12.15,3.26,2.5,1.91,0x1c6b60,.53)
  }
 }
 // Striated bark with cut-over scar lines follows the actual bent trunk.
 for(let j of [-1,1]){
  let x=j*5.01,z=-1.23,h=j<0?8.69:9.22
  for(let i=-5;i<=4;i++){
   let a=PI*.154*i+.14,s=sin(a),c=cos(a)
   let pts=[]
   for(let k=0;k<=9;k++){
    let q=k/9,Y=q*h*.948
    let X=x+signum(q)*j
    let R=h*(.155-.069*q)
    pts.push(v(X+R*s+.098*sin(8*q+a*3),Y,z+R*c+.118*cos(6*q-.88)))
   }
   curve(pts,.116,.059,pick([0x8c6235,0x8c693c,0x483123,0x94582d]),18,5)
  }
  function signum(u){return .492*sin(PI*1.49*u)-u*u*1.013}
  let tendril=[[x-j*1.15,.22,z+1.23],[x-j*.57,1.22,z+1.572],[x+j*.49,1.79,z+1.31],[x+.78*j,3.4,z+1.45],[x-.32*j,4.6,z+1.29],[x-j*1.33,4.73,z+1.427],[x-j*1.59,4.23,z+1.259],[x-j*1.22,3.88,z+1.249],[x-j*.906,4.159,z+1.397],[x-j*1.107,4.272,z+1.426]]
  let stalk=curve(tendril,.128,.046,0x6c4229,45,8)
  for(let i=1;i<13;i++){
   let a=i*.073
   let p=stalk.getPoint(a),X=p.x,Y=p.y,Z=p.z
   let b=i%2?1:-1
   if(i%3!==0)leaf(p,v(X+.39*b,Y+.44,Z+.05),v(.75*b,-.54,0),v(.04,.09,.18),.142,0x4d7954,0x9bb832)
   else for(let d of [-1,0,1])orb(X+.067*d,Y+.06+.033*sin(i),Z+.112,.056,.089,.061,d===0?0xec852d:0xcdc545,null,2)
  }
  // Asymmetric saw-toothed crown, with tiny closed buds below the rim.
  for(let i=0;i<27;i++){
   let X=j*(.1+i*.239),Y=5.76+.39*sin(i*.73)+r(-.23,.51)+.15*abs(X),Z=r(-3.38,.28)
   let n=r(.616,1.529),q=r(-.48,.42)
   leaf(v(X,Y+n*.83,Z-.27),v(X+q,Y-n*.416,Z+.331),v(.96,q*.56,.019),v(-q*.421,.163,.245),r(.169,.421),pick([0x294954,0x203e39,0x354539]),pick([0x7ca94d,0x67955b,0x4abfa2,0xb5cf4a]))
   if(i%4===2)orb(X,Y-.228,Z+.312,.088,.194,.099,0x9d542c)
  }
 }
 // Layered, moss-edged cliffs disappear behind the two bridgeheads.
 // Amber bark flutes descend with the roots, instead of a row of round shrubs.
 for(let j of [-1,1]){
  for(let i=0;i<6;i++){
   const x=j*(2.7+i*1.47),z=1.203+.19*sin(1.33*i+j)
   const wall=v(x,-1.873,z-.149)
   geom(pebble,wall,v(.891,2.017,.833),pick([0x89634e,0x725541,0x654e45]),[-.096,.38*i,.04])
   for(let l=0;l<3;l++){
    const X=x+.343*(l-1),Z=z+.441+.06*sin(l*1.5)
    curve([[X,.111,z+.054],[X+.14*j,-.217,Z],[X+.117*j,-.935,Z-.023],[X-.174*j,-2.03,Z-.153]],
     l===0?.226:.135,l?.057:.097,l===0?0xa0734f:0x684d38,9,6)
   }
   geom(orchardLobe,v(x,.014,z),v(.956,.254,.737),i%2?0x669631:0x558b30,[.14,-.47,.03],11)
  }
  // The scarred lower branches keep a heavy outline even in long
  // views from the far side. Little overlapping bracket fungi catch the sun.
  const x=j*5.01,z=-1.23
  // A healed, lightning-broken branch: the sapwood shows behind two
  // curls of new growth. The shorter right fork makes an opening for sun.
  const neck=v(x+j*(j<0?2.414:2.174),5.16+.24*j,z+.646)
  const cut=v(x+j*(j<0?2.02:2.64),j<0?6.029:5.537,z+.964)
  const joint=v(x+1.53*j,3.68+.36*j,z+.517)
  curve([v(x+.61*j,4.23,z+.331),joint,neck,cut],.624,.268,0x503e30,16,9)
  const axis=cut.clone().sub(neck).normalize(),tip=cut.clone()
  for(let [R,C] of [[.276,0x774726],[.247,0xe2b673],[.194,0xba7743],[.166,0xe0ad68],[.081,0xb57b44]]){
   pole(tip,tip.clone().addScaledVector(axis,.034),R,R*.985,C,11)
   tip.addScaledVector(axis,.033)
  }
  for(let i=0;i<3;i++){
   const p=neck.clone().lerp(cut,i*.32)
   const q=p.clone().add(v(j*(.542-.21*i),.67+.421*i,.093))
   curve([p,p.clone().lerp(q,.5).add(v(j*.21,.024,.095)),q],.068,.026,0x718c37,7,5)
   for(let k=-1;k<2;k++){
    const tip=q.clone().add(v(.523*k,.724-.368*abs(k),.34*sin(i+k)))
    leaf(q,tip,v(.792,-.551*k,.203),v(.114*j,.166,.212),.228,0x326542,0xbacf58)
   }
  }
  for(let f of [-1,1]){
   const a=[[x+.18*j,4.23,z+.639],[x+1.34*j,2.186,z+.881],[x+2.037*j,.374,z+1.702],[x+3.389*j,-.26,z+1.881]]
   const rib=a.map((d,k)=>[d[0]+f*.152,d[1]+.105,d[2]+(.351-.068*k)])
   curve(a,.637,.22,0x624127,18,8)
   curve(rib,.167,.066,f>0?0x8c5b31:0x9e7643,17,6)
  }
  const patches=j===1?4:3
  for(let k=0;k<patches;k++){
   const X=x+j*(.603+.282*sin(2.47*k)),Y=1.264+1.063*k+.583*j,Z=z+1.308-.117*k
   for(let m=0;m<3;m++){
    const R=(.284+.123*cos(k))*(1-.211*m)
    const U=X+j*m*.253,V=Y+.146*m
    orb(U,V,Z,R,.121,R*.882,0xeebe77,[.044,-.261,j*.161])
    orb(U,V+.052,Z,R*.976,.146,R*.867,k%2?0xc07f3d:0xa96f2e,[.044,-.261,j*.161])
   }
  }
  // Long runners trail the broken edge, in the outer third of the frame.
  for(let k=0;k<4;k++){
   const X=x+j*(.47+.727*k),Z=z+1.178+.424*cos(k)
   const root=[[X-j*.28,1.77+.522*sin(k),Z-.123],[X+j*.324,.49,Z+.445],[X,.041,Z+1.429],[X-.177*j,-.794,Z+1.706],[X+.429*j,-1.621,Z+1.641]]
   const stem=curve(root,.223,.047,k%2===0?0x60432c:0x87733b,19,7)
   for(let l=1;l<7;l++){
    const P=stem.getPoint(l*.101)
    const end=P.clone().add(v((l%2?1:-1)*.312,-.211,.166))
    leaf(P,end,v(.56,.62,.21),v(.021,.139,.051),.158,0x476623,0xacbe48)
   }
  }
 }
 // A curved sliver of water through the far aperture suggests where it leads.
 for(let j of [-1,1]){
  for(let i=0;i<4;i++){
   let x=j*(2.19+.66*i),z=-12.94-i*.393
   bush(x,.54,z,1.046,false)
   for(let k=0;k<5;k++)spray(x+(k-2)*.32,.31+.12*i,z,.117,0x7aac53,1)
  }
  for(let i=0;i<5;i++){
   let x=j*(.869+i*.661),z=-14.16-.606*i
   puff(x,3.23-.21*i,z,1.489,1.16,1.136,0x246048,.41)
  }
 }
 // The pool beyond the arch lies below the distant water garden.
 // Keep a curved shoreline, not a vertical wall of shimmering blue.
 const gleam=draw(new T.PlaneGeometry(10.8,9.68).rotateX(-PI/2),`
 varying vec3 W;
 void main(){W=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,`
 varying vec3 W;
 void main(){
  vec2 p=W.xz;
  float shore=length((p-vec2(.19,-13.91))*vec2(.217,.253))+.048*sin(2.74*p.x)+.031*cos(2.96*p.y);
  if(shore>1.)discard;
  float ripple=noise(p*vec2(1.76,6.31)+vec2(time*.291,time*.571));
  float reflection=1.-smoothstep(.047,.687,abs(p.x-.131-1.71*sun.x+.293*(ripple-.5)));
  float gleaming=smoothstep(.64,.899,ripple);
  vec3 body=mix(vec3(.067,.236,.314),vec3(.123,.579,.536),.46*shore+.34*ripple);
  body=mix(body,vec3(.463,.727,.58),smoothstep(.837,1.,shore));
  vec3 beam=horizonInk*(.097+.53*gleaming)*reflection;
  gl_FragColor=vec4(atmosphere(light(body)+beam,W),1.);
 }`)
 gleam.position.set(0,.058,-13.91)
 for(const j of [-1,1])for(let k=0;k<8;k++){
  const x=j*(.933+1.492*sin(.365*k+.22)),z=-11.19-.448*k+.144*cos(k)
  const w=.164+.081*sin(k*4.021+j)
  geom(new T.CircleGeometry(w,13,k,tau-.446),v(x,.08+.002*k,z),unit,k%2?0x6d983a:0x328552,[-PI/2,0,0])
 }
 // Broken ring with recessed gold, chipped wedge stones, jeweled keystone,
 // curling roots and deliberately different ornament on each springer.
 for(let i=0;i<17;i++){
  let a=(i+.5)*PI/17
  let rad=3.366+r(-.066,.07),sa=sin(a),ca=cos(a)
  let Z=-8.163+.046*cos(i*6.23)
  // Real wedge stones with inward radial joints, a rolled front edge
  // and a second, thin course on the sheltered underside of the arch.
  for(let [radial,d,w,c] of [[-.473,1.019,.194,0x597876],[0,1.296,.822,pick([0xada484,0xcebc91,0x9caa91,0xabb493])],[.483,1.351,.19,0xabc4a1]]){
   let R=rad+radial,da=(PI/17)*.469
   let outline=[]
   for(let t of [-1,0,1])outline.push(new T.Vector2(cos(t*da)*(R+w*.5),sin(t*da)*(R+w*.5)))
   for(let t of [1,0,-1])outline.push(new T.Vector2(cos(t*da)*(R-w*.5),sin(t*da)*(R-w*.5)))
   const brick=new T.ExtrudeGeometry(new T.Shape(outline),{depth:d-.072,bevelSegments:2,bevelThickness:.036,bevelSize:.015})
   geom(brick,v(0,1.867,Z-d*.5+.036),unit,c,[0,0,a],3)
  }
  if(i%3===2)box(rad*ca,1.867+rad*sa,Z+.697,.316,.316,.096,0xcdb078,[0,0,a+PI/4])
  if(i!==8&&i%3===2)box(rad*ca,1.867+rad*sa,Z+.764,.14,.14,.061,0x63b899,[0,0,a+PI/4],2)
  for(let k=0;k<5;k++)spray((rad+.48)*ca+r(-.169,.185),1.86+(rad+.49)*sa+r(-.163,.236),Z+r(-.543,.743),r(.197,.41),pick(bracken),5)
 }
 for(let j of [-1,1]){
  let x=3.34*j,z=-8.103
  for(let k=0;k<4;k++)oct(x,.216+.461*k,z,1.184+r(-.03,.072),.447,1.32,0x907861,.028*cos(k))
  oct(x,.166,z,1.739,.34,1.678,0x877856,.07)
  oct(x,1.833,z,1.49,.219,1.494,0xc3af83)
  shade(x,z,1.96,1.22,.93)
  curve([[4.51*j,.09,-7.41],[3.91*j,2.66,-7.061],[3.144*j,4.129,-7.191],[3.69*j,5.463,-7.571],[5.981*j,7.77,-8.21]],.29,.113,0x5c3635,21,7)
  curve([[3.91*j,2.66,-7.01],[3.112*j,3.19,-7.112],[2.89*j,3.989,-7.122],[3.151*j,4.168,-7.15],[3.302*j,3.972,-7.123]],.121,.041,0x777743,16,6)
  for(let k=0;k<5;k++){
   let X=j*(1.58+.347*k),Y=2.29+sqrt(12.31-(X*.971)**2)
   let bottom=Y-r(.66,1.68)
   curve([[X,Y,-7.663],[X+.117,Y-.52,-7.23],[X-.087,bottom,-7.131]],.046,.013,0x609456,10,5)
   for(let l=0;l<5;l++){
    let t=l/5,h=lerp(Y,bottom,t),u=X+.09*sin(t*6.02),d=l%2?1:-1
    leaf(v(u,h,-7.175),v(u+d*.286,h-.276,-6.919),v(.681,-.493*d,.259),v(.021,.085,.057),.137,0x33765c,0x9cbc50)
   }
   if(k%2)orb(X-.067,bottom,-7.157,.069,.091,.067,0xffca62,null,2)
  }
 }
 for(let [w,z,c] of [[.877,-7.542,0x647f76],[.72,-7.418,0xf4ce7a],[.61,-7.288,0x317579]])box(0,5.17,z,w,w,.283,c,[0,0,PI/4])
 geom(new T.OctahedronGeometry(1),v(0,5.17,-7.021),v(.279,.41,.269),0x6bddce,null,2)
 for(let j of [-1,1])curve([[j*.233,5.51,-7.138],[j*.798,5.78,-7.162],[j*1.119,5.4,-7.21],[j*.871,5.233,-7.26],[j*.736,5.394,-7.219]],.118,.055,0xe9c58d,19,5)
 for(let i=0;i<32;i++){
  let x=r(-1.62,1.62),z=r(-8.6,.76)
  let f=r(.143,.443)
  geom(pebble,v(x,-.06,z),v(f,.096,f*.72),pick([0x8b6c53,0x9b7452,0x8a7259]),[0,r(-1,1),0])
 }
 // A natural pair of unfurling leaves crowns the stone. Their shadows
 // run across the arch; the through opening is never blocked.
 for(let j of [-1,1]){
  const tip=v(j*1.35,6.062+.119*j,-7.298)
  leaf(v(0,5.559,-7.328),tip,v(-.183*j,.607,.562),v(.06*j,.271,.155),.362,0x61ac73,0xc7df72)
  curve([[0,5.559,-7.307],[.632*j,6.088,-7.123],tip],.034,.008,0xd3e68c,9,5)
 }
 // Bell caps, gills, variegated leaf fans, lantern vines and glow grass.
 function mushroom(x,z,s,c){
  curve([[x,-.01,z],[x+.1*s,.4*s,z-.045],[x,.763*s,z]],.16*s,.087*s,0xffd3a2,8,6)
  spun(x,.695*s,z,[[.087*s,-.12*s],[.443*s,-.039*s],[.529*s,.028*s],[.464*s,.16*s],[.349*s,.327*s],[.147*s,.433*s],[.006*s,.451*s]],p=>col(p.y<0?0xf3af67:c,p.y<.034*s?.762:1.039+p.y*.177),19)
  for(let k=0;k<7;k++){
   let a=k*tau/7
   let R=k%2?.317:.393,H=k%2?1.043:.978
   orb(x+R*s*cos(a),s*H,z+R*s*sin(a),.072*s,.038*s,.062*s,0xffdaab,[0,-a,-.79,'YXZ'])
   pole(v(x+.076*s*cos(a),.612*s,z+.076*s*sin(a)),v(x+.416*s*cos(a),.673*s,z+.416*s*sin(a)),.019*s,.012*s,0xf8b359,5)
  }
  shade(x,z,.72*s,.57*s,.75)
 }
 for(let j of [-1,1]){
  for(let i=0;i<7;i++){
   let x=j*r(3.36,4.99),z=r(-7.1,.912),s=r(.75,1.83)
   if(i===0){x=j*3.07;z=.063;s=j<0?1.22:1.52}
   if(i>0&&hypot(x+2.9,z+2.3)<1.31)continue
   const c=pick([0xd65224,0x47689b,0x418c74,0xe27f1b,0xa74c20])
   mushroom(x,z,s,c);mushroom(x+j*.41,z+.344,s*.513,c)
  }
  for(let i=0;i<17;i++){
   let x=j*r(2.44,4.978),z=r(-7.22,1.09)
   if(i<4){x=j*r(2.028,3.719);z=r(7.41,10.85)}
   for(let k=0;k<7;k++){
    let a=tau*k/7,h=r(.46,1.31),D=v(cos(a),0,sin(a))
    leaf(v(x,.05,z),v(x+D.x*.67,h,z+D.z*.67),v(-D.z,.08,D.x),v(D.x*.16,.14,D.z*.16),h*.133,pick([0x305670,0x396c70,0x424f41,0x266a68]),pick([0x6db7b7,0xcad16e,0x72b597,0x93cc61]))
   }
   if(i%2===0)for(let k=0;k<3;k++){
    let X=x+r(-.184,.192),Y=r(.244,.817),Z=z+r(-.12,.193)
    curve([[x,.05,z],[X-.054,Y*.79,Z],[X,Y,Z]],.024,.01,0x89a045,5,4)
    orb(X,Y,Z,.052,.093,.051,k%2?0xfae366:0xc5e744,null,2)
   }
  }
  for(let i=0;i<2;i++){
   let x=j*(i?4.744:3.709),z=i?-6.167:-.181
   curve([[x+j*.21,.02,z],[x+j*.42,1.3,z],[x+j*.665,2.46,z-.113],[x,2.901,z],[x-j*.455,2.68,z+.13],[x-j*.594,2.11,z+.21]],.096,.043,0x775326,18,7)
   let X=x-j*.594,Z=z+.21
   spun(X,2.203,Z,[[.018,-.739],[.191,-.657],[.273,-.43],[.237,-.267],[.112,-.09],[.044,0]],p=>mix(0xffd968,0xb5671d,clamp(1+p.y*1.7)),12,2)
   for(let m=0;m<7;m++){
    let a=tau*m/7
    curve([[X,2.131,Z],[X+.24*cos(a),1.959,Z+.24*sin(a)],[X+.28*cos(a),1.768,Z+.278*sin(a)],[X+.141*cos(a),1.535,Z+.13*sin(a)]],.022,.02,0x765328,6,4)
   }
   lamps.push([X,1.792,Z,.87])
  }
 }
 // The three seeds are separate from the masonry: their veins and their
 // tips answer each other from the arch to the bridge. They also respond
 // to the lamp at noon, without simulating sunset over the rest of the grove.
 const seeds=new T.BufferGeometry(),dots=[],local=[],faces=[]
 const wake={value:-12}
 function glowSeed(x,y,z,f,n){
  const rows=[[.222,0],[.309,.109],[.371,.374],[.389,.548],[.331,.896],[.214,1.17],[.074,1.392],[.004,1.48]]
  for(let i=0;i<rows.length;i++){
   const [r,h]=rows[i]
   for(let k=0;k<24;k++){
    const a=tau*k/24+.26*h,R=r*f*(1.+.037*cos(6*a))
    const idx=dots.length/3,link=idx+(k===23?-23:1)
    dots.push(x+R*cos(a),y+h*f,z+R*sin(a))
    local.push(cos(a),h/1.481,sin(a),n)
    if(i)faces.push(idx-24,idx,link-24,idx,link,link-24)
   }
  }
 }
 function dewLight(){
  attr(seeds,'position',dots,3);attr(seeds,'leaf',local,4);seeds.setIndex(faces)
  const cluster=draw(seeds,`
   attribute vec4 leaf;varying vec4 L;varying vec3 W;
   void main(){ L=leaf;W=position;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.); }`,`
   uniform float wake;varying vec4 L;varying vec3 W;
   void main(){
    vec3 V=normalize(cameraPosition-W);
    vec3 N=normalize(vec3(L.x,L.y-.382,L.z));
    float u=atan(L.x,L.z)+.737*L.y;
    float pulse=.5+.5*cos(2.803*time-5.739*L.y-1.69*L.w);
    float vein=pow(abs(cos(3.*u)),21.);
    float rim=pow(1.-abs(dot(N,V)),1.821);
    float dew=pow(max(0.,dot(N,normalize(V+sun))),14.);
    float age=time-wake-.32*L.w;
    float aura=clamp(.08+.24*dawn+.56*dusk+.821*night+.908*smoothstep(-.03,.488,age)*(1.-smoothstep(2.,4.127,age)),0.,1.);
    vec3 green=mix(vec3(.098,.386,.291),vec3(.775,.931,.37),smoothstep(.06,.966,L.y));
    vec3 skin=light(green*(.726+.267*max(0.,dot(N,sun))+.18*vein+.244*rim));
    vec3 glow=mix(vec3(.157,.763,.573),vec3(.934,1.,.512),.14+.63*L.y+.226*pulse);
    vec3 c=mix(skin,glow*(.853+.297*pulse)+.135*vein,aura);
    gl_FragColor=vec4(atmosphere(c+vec3(.367,.418,.249)*dew,W),1.);
   }`,{wake},{side:T.FrontSide})
  cluster.name='grove-seed-light'
 }
 for(let [x,z,s] of [[-2.9,-2.3,1.8],[2.14,-5.97,1.57],[3.76,.65,1.14]]){
  let f=s/1.8
  oct(x,.16,z,1.41*f,.32,1.386*f,0x635a58,.053,0,.381)
  cyl(x,.313,z,.654*f,.583*f,0x837970,0,.48*f,7)
  for(let k=0;k<2;k++)cyl(x,.479+k*.301*f,z,(.632-.076*k)*f,.085*f,0xc89c60,0,(.638-.062*k)*f,7)
  const Y=.31+.61*f
  for(let m=0;m<6;m++){
   let a=m*PI/3
   pole(v(x+.381*f*sin(a),Y-.097*f,z+.381*f*cos(a)),v(x+.431*f*sin(a),Y+.359*f,z+.431*f*cos(a)),.094*f,.035*f,0xdfad62,6)
  }
  // An unfurling luminous pod rather than a straight-sided glass crystal.
  glowSeed(x,Y,z,f,x<0?0:z>0?1:2)
  for(let k=0;k<6;k++){
   const a=k*PI/3
   leaf(v(x,Y,z),v(x+.426*f*cos(a),Y+.824*f,z+.426*f*sin(a)),v(sin(a),.08,-cos(a)),v(.211*f*cos(a),.031,.211*f*sin(a)),.145*f,0x419376,0xb7d76c)
   if(k%2===0)curve([[x+.27*f*cos(a),Y+.762*f,z+.27*f*sin(a)],[x+.293*f*cos(a),Y+1.084*f,z+.293*f*sin(a)],[x,Y+1.476*f,z]],.018*f,.006*f,0xf2de8d,6,5)
  }
  ring(x,Y,z,.448*f,.047*f,0xf3c65e)
  lamps.push([x,s+.18,z,.44])
  block(x,z,.86)
 }
 dewLight()
 way(2,-6.31,2.31,-4.47);way(3,6.34,2.31,-4.47);way(6,0,2.32,-8.02)
 action('唤醒萤火',-2.9,2.46,-2.3,'light',()=>{wake.value=time.value;fireflies()},1.2)
}
