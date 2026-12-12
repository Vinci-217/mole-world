// The glass garden estate. All profiles are real geometry. Broad, flat masonry
// uses profiled corner pieces and metre-space joints rather than tiled images.
const {PI,sin,cos,abs,max}=Math,tau=2*PI
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
const ROCK=0,WOOD=1,METAL=2,LEAF=3,WALL=6,SLATE=7,PANE=8
const iron=0x244743,copper=0x486962,cream=0xf7dfb6,sill=0xe6cea3,umber=0x8e5637,
 plaster=0xf2ce98,slate=0x385886,zinc=0x405574,brass=0xd7a557
const plinth=0xcab795
export function estate(env,tools){
 const {T,scene,mobile}=env
 const {face,wire,ashlar,spindle,leaf,fronds,shade,flush,lamp,blossom,block,ground,seq,f,pick,add,sub,at,scale,cross,unit}=tools
 const around=(x,y,z)=>(u,v,w)=>[x+u,y+v,z+w]
 const outline=(x,y,z,w,h,d,color=cream,kind=ROCK,wear=0,shade=1)=>{
  // Flat-faced masonry with an occlusion gradient on the soffit and sides.
  const A=x-w/2,B=x+w/2,C=y-h/2,D=y+h/2,E=z-d/2,F=z+d/2
  const a=[A,C,F],b=[B,C,F],c=[B,D,F],q=[A,D,F],e=[A,C,E],g=[B,C,E],k=[B,D,E],l=[A,D,E]
  face(a,b,c,q,color,kind,wear,shade)
  face(g,e,l,k,color,kind,wear,shade)
  face(b,g,k,c,color,kind,wear,.96*shade)
  face(e,a,q,l,color,kind,wear,.96*shade)
  face(q,c,k,l,color,kind,wear,shade)
  face(a,e,g,b,color,kind,wear,.66*shade)
 }
 const toWorld=(org,R,U,V)=>(u,v,w)=>at(at(at(org,R,u),U,v),V,w)
 // Compact stick for the fine bars: the silhouette, ends and side faces are
 // solid, even when looking through the conservatory windows from close up.
 function bar(a,b,width,depth,color,k=METAL,up=Y,wear=.132){
  const axis=unit(sub(b,a))
  if(abs(axis[0]*up[0]+axis[1]*up[1]+axis[2]*up[2])>.995)up=Z
  const d=scale(unit(cross(up,axis)),width/2),n=scale(unit(cross(axis,d)),depth/2)
  const profile=o=>[add(add(o,n),d),add(sub(o,n),d),sub(sub(o,n),d),add(sub(o,d),n)]
  const p=profile(a),q=profile(b)
  for(let j=0;j<4;j++){
   const n=(j+1)%4
   face(p[j],p[n],q[n],q[j],color,k,wear,j===3?1.07:j===1?.73:.94)
  }
  face(...p,color,k,wear)
  face(...q,color,k,wear)
 }
 function solid(x0,x1,z0,z1){
  // The footprint guards both navigation and planted-object clearance.
  // Closely spaced edge circles avoid an unjustified large keep-out radius.
  const split=(lo,hi)=>seq(Math.max(2,Math.ceil((hi-lo)/1.5)+1),(_,t)=>lo+(hi-lo)*t)
  for(const u of split(x0+.71,x1-.71))for(const v of split(z0+.71,z1-.71)) block(u,v,.91)
 }
 const wall=(x,y,z,w,h,d,c=plaster,m=1.29)=>outline(x,y,z,w,h,d,c,WALL,m)
 const marble=(x,y,z,w,h,d,c=cream,e=.02)=>ashlar(around(x,y,z),w,h,d,e,c,-.033,.053)
 const centre=-21.9,axisZ=-29.6,front=-25,back=-34.2
 solid(-30.4,-13.4,-34.3,-24.83)
 solid(-24.17,-19.63,-24.90,-22.16)
 wall(centre,4.65,axisZ,17.01,3.57,9.37,plinth,1.5)
 wall(centre,8.504,axisZ,16.8,4.77,9.2)
 // Return the stone bands around the corners and break up the plinth.
 for(let [y,over,h,c] of [[6.24,.136,.063,0xaa8a67],[6.32,.162,.15,sill],[6.441,.168,.09,cream],[6.538,.097,.055,sill],
  [10.48,.06,.11,0xceb78f],[10.569,.105,.076,cream],[10.68,.19,.146,sill],[10.78,.271,.09,cream],[10.84,.315,.041,0x9f7b56],[10.91,.403,.121,sill]])
  outline(centre,y,axisZ,16.8+over*2,h,9.2+over*2,c)
 for(let side of [-1,1])for(let d of [-1,1]){
  for(let j=0;j<10;j++){
   const width=j%2?.632:.412,depth=j%2?.407:.613
   outline(centre+side*(8.475-width/2),6.74+.388*j,axisZ+d*(4.676-depth/2),width,.372,depth,j%2?0xf0d5a7:0xecd6b1)
  }
 }
 for(let side of [-1,1])for(let i=0;i<25;i++){
  const x=centre+(i-12)*.663
  outline(x,10.399,axisZ+side*4.692,.181,.248,.219,sill)
  outline(x,10.513,axisZ+side*4.724,.222,.105,.276,cream)
 }
 // A bay has a deep stone reveal, a projecting cap and sill, glazed casements,
 // and separately modelled rails / mullions. Its orientation may turn a corner.
 function casement(center,base,h,w,R=X,sign=1,box=false,detail=true){
  const N=scale(cross(R,Y),sign),L=toWorld(center,R,Y,N)
  const trim=(a,b,width,depth,col=cream,k=ROCK,up=N)=>bar(L(...a),L(...b),width,depth,col,k,up,-.042)
  const p=(a,b,o,c,k)=>face(L(-a,0,o),L(a,0,o),L(a,b,o),L(-a,b,o),c,k,f(.17,.86))
  const u=w/2
  p(u+.097,h+.08,.024,0x67513b,ROCK)
  p(u,h,.058,0x3b5559,PANE)
  // Dark oak casements sit inside the pale stone reveals: rim, mullions
  // and backlight should still separate when the whole house is 100px wide.
  for(let s of [-1,1]){
   const r=u*s
   trim([r,0,.092],[r,h,.092],.083,.099,0x8a5535,WOOD)
   trim([r+s*.095,-.041,.108],[r+s*.095,h+.076,.108],.139,.207,0xefd3a2)
   trim([r+s*.079,h-.052,.14],[r+s*.079,h+.088,.14],.239,.246,cream)
   trim([r+s*.086,.003,.142],[r+s*.086,.163,.142],.213,.224,cream)
   if(detail)trim([r*.477,.03,.089],[r*.477,h-.022,.089],.034,.052,0x9e633a,WOOD)
  }
  trim([0,0,.119],[0,h,.119],.101,.139,0x9a613d,WOOD)
  for(let t of detail?[.017,.235,.466,.698,.982]:[.025,.339,.685,.978]){
   const thick=t>.66
   trim([-u,h*t,thick?.121:.08],[u,h*t,thick?.121:.08],thick?.095:.036,thick?.128:.067,thick?0xb47c49:0x8f5938,WOOD)
  }
  for(let [b,t,w,d,col] of [[-.073,.152,.231,.351,sill],[-.16,.059,.174,.258,0xd3b083],[h+.096,.122,.244,.261,cream],[h+.19,.071,.304,.303,0xf0daaf]]){
   trim([-u-w,b,.127],[u+w,b,.127],t,d,col)
  }
  if(box){
   const top=base-center[1],depth=detail?.332:.363
   trim([-u,top-.113,depth-.02],[u,top-.113,depth-.02],.185,.341,0xb38155,WOOD)
   trim([-u-.04,top-.039,depth],[u+.04,top-.039,depth],.076,.38,0xe4c495)
   trim([-u+.01,top-.002,depth],[u-.01,top-.002,depth],.023,.289,0x473928)
   for(let s of [-1,1])trim([s*u*.7,top-.52,.074],[s*u*.7,top-.168,depth+.044],.081,.08,0x4a5750,METAL)
  }
 }
 for(let x of [-27.9,-25.1,-18.7,-15.9]){
  casement([x,7.385,front],7.34,2.335,1.646,X,1,true,true)
  casement([x,7.479,back],0,2.204,1.47,X,-1,false,false)
 }
 for(let s of [-1,1])for(let z of [-32.29,-29.6,-26.91]){
  if(s===1)continue
  casement([centre+s*8.4,7.654,z],0,2.108,1.355,Z,-s,false,false)
 }
 casement([centre,7.44,back],0,2.3,1.622,X,-1,false,true)
 // Round-headed oak entrance. Each wedge is cut radially, not simply turned
 // on its centre, leaving the joint depth consistent around the reveal.
 function frontDoor(){
  const left=centre-.997,right=centre+.997,base=6.45,spring=8.58,z=front+.17
  const arch=(angle,r,w)=>[centre+r*cos(angle),spring+r*sin(angle),z+w]
  const hands=[0x975433,0x884b2c,0xa76037,0x975435,0x895032]
  for(let i=0;i<14;i++){
   const x=left+.1425*(i+.5),h=spring-base
   outline(x,base+h*.5,z-.052,.142,h,.203,pick(hands),WOOD)
  }
  for(let i=0;i<28;i++){
   const a=i*PI/28,b=(i+1)*PI/28
   face(arch(a,1.016,.037),arch(b,1.016,.037),[centre,spring-.005,z+.037],null,0x4b726d,PANE,.82)
  }
  for(let r of [1.013,.954,.25])wire(seq(29,(_,t)=>arch(PI*t,r,.101)),r>.958?.053:.029,0xa7693c,WOOD,7)
  for(let j=1;j<8;j++){
   const a=j*PI/8
   bar(arch(a,.205,.093),arch(a,.945,.093),.038,.054,0xdec48c,METAL,Z)
  }
  for(let x of [left,centre,right]){
   outline(x,7.49,z+.08,.121,2.153,.097,0x60371e,WOOD)
   outline(x,7.48,z+.14,.031,2.01,.025,0xc38a4c,WOOD)
  }
  for(let h of [base+.159,base+.934,spring-.037])outline(centre,h,z+.1,2.066,.101,.151,0x713e24,WOOD)
  for(let s of [-1,1]){
   const x=centre+.493*s
   for(let [h,l] of [[7.007,.47],[7.956,.882]]){
    outline(x,h,z+.075,.632,l,.108,0xaf7246,WOOD)
    for(let side of [-1,1]){
     outline(x+.327*side,h,z+.139,.052,l+.057,.066,0x764222,WOOD)
     outline(x,h+(.5*l+.019)*side,z+.143,.693,.049,.063,0xb47841,WOOD)
    }
   }
   outline(centre+.151*s,7.486,z+.162,.122,.324,.048,0x463b2b,METAL)
   wire(seq(19,(_,t)=>[centre+.151*s+.067*cos(t*tau),7.471+.092*sin(t*tau),z+.223]),.016,brass,METAL,5)
   const pilaster=centre+s*1.235
   for(let j=0;j<5;j++)marble(pilaster,base+.215+j*.424,z+.068,.423,.416,.534,j%2?0xe6c8a0:0xf0daac,.024)
   for(let [h,w,v] of [[6.588,.608,.275],[6.747,.524,.083],[8.468,.534,.101],[8.581,.589,.122]]){
    marble(pilaster,h,z+.068,w,v,.638,cream)
   }
   const bracket=centre+s*1.705
   outline(bracket,8.19,z+.02,.18,.637,.232,iron,METAL)
   wire(seq(9,(_,t)=>[bracket,8.018+.212*sin(t*PI/2),z+.1+.48*t]),.037,iron,METAL,7)
   lamp(bracket,8.204,z+.533,.812)
  }
  for(let i=0;i<15;i++){
   const m=PI*(i+.5)/15,L=PI*1.227/15,key=i===7
   ashlar((u,v,w)=>arch(m+v/1.227,1.236+u,w+.051),key?.574:.436,L+.012,key?.658:.551,.022,key?cream:pick([cream,sill,0xdec097]),-.048,.13)
  }
  wire(seq(41,(_,t)=>arch(PI*t,1.463,.304)),.052,0xf7ddb0,ROCK,7,-.06)
  wire(seq(41,(_,t)=>arch(PI*t,.994,.284)),.036,0xe3cc9e,ROCK,7,-.096)
  blossom([centre,9.854,z+.391],X,Y,.155)
  for(let i=0;i<6;i++){
   const t=i/5,u=4.307+t*.426,y=6.454-.16*i,depth=i===0?.906:.357
   const z=i===0?-24.438:-23.817+(i-1)*.358
   wall(centre,y-.632,z,u,1.173,depth-0.01,plinth)
   marble(centre,y-.052,z,u+.106,.125,depth+.049,cream,.023)
  }
 }
 frontDoor()
 flush('香梨庄园 · 石砌立面与扇窗橡木门')
 // A gently bell-shaped hipped roof. The velocity of each pitch changes at
 // the sprocket and at the shoulders; the tiles retain their metric spacing.
 const profile=[
  [10.948,8.981,5.158,0],[11.072,8.959,5.140,.127],
  [11.36,8.745,4.891,.502],[12.04,8.331,4.434,1.325],
  [13.28,7.792,3.802,2.72],[14.04,7.383,3.314,3.617],
  [14.485,7.012,2.814,4.285],[15.15,6.528,1.711,5.571],[15.98,5.74,.036,7.443]
 ]
 for(let d of [-1,1]){
  for(let i=1;i<profile.length;i++){
   const [h,w,r,u]=profile[i-1],[hh,ww,rr,v]=profile[i]
   for(const side of [false,true]){
    const q=(s,x,z,y)=>side?[centre+d*x,y,axisZ+s*z]:[centre+s*x,y,axisZ+d*z]
    const len1=side?r:w,len2=side?rr:ww
    face(q(-1,w,r,h),q(1,w,r,h),q(1,ww,rr,hh),q(-1,ww,rr,hh),side?0x2d4668:slate,SLATE,0,
     [.93,.93,1.03,1.03],[[-len1,u],[len1,u],[len2,v],[-len2,v]])
   }
  }
  for(let s of [-1,1]){
   const hip=profile.map(([h,w,r])=>[centre+s*w,h+.055,axisZ+d*r])
   wire(hip,.111,zinc,METAL,8)
   wire(hip.map(p=>at(p,Y,.079)),.038,0x9bb2ac,METAL,6)
  }
  outline(centre,10.953,axisZ+d*5.079,17.944,.139,.137,zinc,METAL)
  outline(centre+d*8.911,10.958,axisZ,.124,.131,10.232,zinc,METAL)
  for(let s of [-1,1]){
   const x=centre+s*8.035,z=axisZ+d*4.773
   const low=ground(x,z)-.13
   wire([[x,low,z+.19*d],[x,low+.24,z],[x,10.164,z],[x,10.299,z],[x,10.61,z+.305*d],[x,10.886,z+.305*d]],.065,zinc,METAL,8)
   for(let h of [7.064,8.98,10.13])
    spindle([x,h,z],[[0,.072],[.043,.084],[.116,.072]],0x93845e,METAL,8)
  }
 }
 const ridge=15.995
 for(let j=0;j<26;j++){
  const x=centre-5.724+j*.442
  bar([x,ridge,axisZ],[x+.435,ridge,axisZ],.196,.132,j%2?0xb99664:0xc8a173,METAL)
 }
 const finial=(x,y,z,s=1)=>{
  const p=[x,y,z]
  spindle(p,[[0,.117],[.113,.143],[.188,.132],[.327,.054],[.482,.081],[.576,.088],[.667,.036],[1.026,.006]].map(([h,r])=>[h*s,r*s]),iron,METAL,10)
  spindle(p,[[.222,.086],[.278,.117],[.33,.106],[.38,.052]].map(([h,r])=>[h*s,r*s]),brass,METAL,10)
 }
 for(let s of [-1,1])finial(centre+s*5.73,15.97,axisZ,1.22)
 function chimney(x,z,h,w,n,c){
  const base=11.609
  wall(x,(base+h)*.5,z,w,h-base,.777,c,.622)
  for(let [offset,width,t,col] of [[-.71,.025,.091,0xc08657],[-.443,.057,.137,0xa85f45],[-.194,.131,.141,0xdfb277],[-.072,.163,.114,0xf7cf94]]){
   outline(x,h+offset,z,w+width*2,t,.78+width*2,col)
  }
  for(let i=0;i<n;i++){
   const u=x+(i-(n-1)/2)*w/n,r=w/n*.307
   spindle([u,h,z],[[0,r*1.21],[.067,r*1.18],[.131,r],[.472,r*.84],[.509,r*1.089],[.604,r*1.03]],0xbd603d,ROCK,10,-.3)
   spindle([u,h+.605,z],[[0,r*.86],[.011,r*.86]],0x452518,ROCK,10,-.3)
  }
 }
 chimney(-18.43,-30.75,16.99,1.275,3,0xb96143)
 chimney(-26.623,-30.83,16.544,.947,2,0xc97551)
 // Front-gabled dormers break through the slate at the lower pitch; each has
 // a working sill, pilasters, a triangular pediment and a recessed roundel.
 function dormer(x,d,detail){
  const z=axisZ+4.395*d,sillH=11.371,head=13.185
  const q=(a,b,c)=>[x+a,b,z+d*c]
  const w=1.073
  wall(x,(11.033+head)/2,z-1.246*d,2*w,head-11.033,2.515,0xeed2ab,.92)
  casement([x,sillH,z+.019*d],11.30,1.548,1.467,X,d,detail,false)
  for(let s of [-1,1]){
   outline(x+w*.902*s,12.211,z+.157*d,.132,1.985,.346,cream)
   outline(x+w*.902*s,13.016,z+.203*d,.236,.147,.397,sill)
   outline(x+w*.902*s,11.232,z+.156*d,.215,.276,.362,sill)
   const a=q(s*1.305,13.13,.491),b=q(0,14.246,.491)
   const u=q(s*1.305,13.13,-2.466),v=q(0,14.246,-2.466)
   face(a,u,v,b,slate,SLATE,.02,1,[[0,0],[3,0],[3,1.72],[0,1.72]])
   bar(at(a,Y,-.115),at(b,Y,-.115),.166,.133,cream,ROCK,Z,-.12)
   bar(a,b,.191,.054,zinc,METAL,Z)
   bar(q(s*1.117,13.113,.287),q(0,14.035,.287),.092,.121,0xd7b785,ROCK,Z,-.025)
   bar(a,u,.139,.074,zinc,METAL,Y)
  }
  face(q(-1.338,13.081,.189),q(1.338,13.081,.189),q(0,14.227,.189),null,plaster,WALL,.82,.98)
  outline(x,13.121,z+.236*d,2.536,.146,.413,cream)
  outline(x,13.219,z+.181*d,2.28,.081,.337,sill)
  wire(seq(17,(_,t)=>q(.175*cos(t*tau),13.478+.175*sin(t*tau),.228)),.036,cream,ROCK,6,-.02)
  wire([q(0,14.246,.54),q(0,14.246,-2.548)],.062,zinc,METAL,8)
  if(detail)finial(x,14.228,z+.295*d,.595)
 }
 for(let d of [-1,1])for(let x of [-27.08,-21.9,-16.72])dormer(x,d,d>0)
 flush('香梨庄园 · 鳞片青瓦与阁楼山花')
 // Fine panes carry a second, transparent highlight surface. Frame, sills and
 // the plants behind them stay opaque; sky and warm glass reflections drift
 // over them as the camera turns. No screen-space texture is required.
 const v=[],norm=[],coords=[],idx=[]
 function glass(a,b,c,d){
  const i=v.length/3,N=unit(cross(sub(b,a),sub(d,a)))
  for(let p of [a,b,c,d]){v.push(...p);norm.push(...N)}
  coords.push(0,0,1,0,1,1,0,1)
  idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 function glazing(name){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  g.setIndex(idx);g.computeBoundingSphere()
  const shader=new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,depthWrite:false,
   uniforms:env.frame,
   vertexShader:`
   varying vec3 w,n;varying vec2 st;
   void main(){w=position;n=normal;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}
   `,
   fragmentShader:`
    uniform vec3 skyColor,airColor,sunDir,sunColor;
    uniform sampler2D dustTex;
    uniform float moonFlux;
    varying vec3 w,n;varying vec2 st;
    void main(){
     vec3 look=w-cameraPosition;
     vec3 eye=normalize(look);
     vec3 N=normalize(n);
     vec3 R=reflect(eye,N);float fres=pow(1.-abs(dot(eye,N)),3.);
     float field=texture2D(dustTex,R.xz*.042+R.y*.034).g;
     float cloud=texture2D(dustTex,R.xy*.058+.36).b;
     float height=smoothstep(-.25,.74,R.y+.27*(field-.5));
     // A reflection is a long brush mark carried over *several* panes. It
     // moves as you approach, without concealing the potted plants inside.
     float stripe=R.x-.58*R.y+.23*R.z+.026*field;
     float width=min(.17,max(.005,fwidth(stripe)));
     float wash=1.-smoothstep(.032,.052+width,abs(stripe+.22));
     wash+=.77*(1.-smoothstep(.004,.008+.67*width,abs(stripe+.128)));
     wash+=.54*(1.-smoothstep(.017,.027+width,abs(stripe-.34)));
     wash*=smoothstep(.17,.47,cloud+.36*field);
     float flare=pow(max(dot(R,sunDir),.0),132.);
     vec2 edges=min(st,1.-st);
     float rim=1.-smoothstep(.002,.038,min(edges.x,edges.y));
     vec3 sky=mix(vec3(.011,.065,.082),mix(airColor,skyColor,.70),height);
     vec3 lit=sky*(.69+.38*cloud)+sunColor*flare*1.53+vec3(.28,.416,.47)*wash;
     float room=(1.-smoothstep(.0,.82,height))*(.23+.77*cloud);
     vec3 warm=mix(vec3(.027,.072,.175),vec3(1.,.389,.085),room);
     vec3 res=mix(lit,warm+vec3(.082,.184,.311)*wash,moonFlux);
     float a=clamp(.119+.39*fres+.192*height+.124*rim+.44*flare+.318*wash,.115,.82);
     gl_FragColor=vec4(res,a);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }
   `
  })
  shader.forceSinglePass=true
  const group=new T.Mesh(g,shader);group.name=name;group.renderOrder=3;scene.add(group)
  v.length=norm.length=coords.length=idx.length=0
 }
 function pot(x,y,z,s,blossoms=true){
  const center=[x,y,z]
  spindle(center,[[0,.264],[.073,.29],[.088,.234],[.158,.181],[.259,.251],[.422,.354],[.483,.384],[.574,.417],[.615,.396],[.66,.478],[.716,.479],[.723,.427]].map(([y,r])=>[s*y,s*r]),0xe6c9a0,ROCK,12,-.012)
  spindle(center,[[.701*s,.412*s],[.731*s,.417*s]],0x63412a,ROCK,10,.018)
  const p=at(center,Y,.72*s)
  const n=mobile?8:13
  for(let i=0;i<n;i++){
   const a=2.39996*i,len=s*f(.381,.895)
   const ux=cos(a),uz=sin(a),h=f(.8,1.75),slope=sin(i*1.34)*.112
   leaf(p,[ux*len*.82,len*h,uz*len*.82],-len*(.67+slope),len*.149,pick([0x38744a,0x80a137,0x387246,0x618437,0x539248]))
   if(blossoms&&i%3===0){
    const tip=add(p,[ux*len*.48,len*h*.62,uz*len*.48])
    wire([p,tip],.014*s,0x588440,LEAF,4)
    const c=pick([0xf6b942,0xc295ef,0xf6ede1,0xf9efd5,0x9655bf])
    for(let j=0;j<6;j++){
     const b=j*PI/3,off=.176*s
     leaf(tip,[cos(b)*off,off*.61,sin(b)*off],-.41*off,off*.393,c)
    }
    spindle(tip,[[0,s*.046],[s*.061,s*.058],[s*.089,s*.041]],0xe2a445,LEAF,6)
   }
  }
 }
 // The greenhouse is attached to the eastern wall and sits one storey down
 // the hillside. Its cast iron arched ribs carry a glazed barrel roof.
 function conservatory(){
  const x0=-13.609,x1=-5.20,cx=(x0+x1)*.5,rx=(x1-x0)/2
  const za=-24.604,zb=-33.878,cz=(za+zb)*.5,depth=za-zb
  const y=4.539,head=7.772,top=10.372
  solid(x0,x1,zb,za)
  wall(cx,3.233,cz,rx*2,2.632,depth,0xc2ac86,1.13)
  for(let [b,h,w,col] of [[3.225,.164,.136,plinth],[4.039,.121,.055,0xa78963],[4.166,.124,.096,0xe0c095],[4.314,.221,.189,cream],[4.486,.121,.221,sill],[4.574,.093,.141,0x7a775b]]){
   outline(cx,b,cz,2*(rx+w),h,depth+2*w,col)
  }
  // Integrated planting beds and pots can be seen from both the near bank
  // and from behind the orangery as the path rises towards the rotunda.
  outline(cx,y+.088,cz,rx*2-.15,.145,depth-.131,0xb7a584)
  for(let j=0;j<4;j++)for(let side of [-1,1]){
   const u=cx+(j-1.5)*1.787,z=cz+side*3.53
   pot(u,y+.145,z,.971+f(0,.346),true)
   pot(u+.374,y+.146,z-side*1.529,f(1.23,1.58),false)
  }
  for(let s of [-1,1]){
   const z=cz+s*1.015
   pot(cx,y+.15,z,2.024,true)
   for(let i=0;i<4;i++)fronds([cx+f(-.33,.33),y+.462,z+f(-.47,.47)],9,f(2.061,3.395))
  }
  for(let [h,w,d,color] of [[y+.101,.144,.138,iron],[y+.387,.065,.106,copper],[y+1.616,.061,.084,iron],[head-.898,.067,.095,iron],[head-.194,.076,.157,iron],[head-.052,.166,.238,iron],[head+.069,.071,.258,0x62857a],[head+.106,.035,.261,brass]]){
   for(let s of [-1,1]){
    outline(cx,h,cz+s*depth/2,rx*2+d,w,d,color,METAL)
    outline(cx+s*rx,h,cz,d,w,depth+d,color,METAL)
   }
  }
  const rail=(a,b,r=.042,k=iron)=>bar(a,b,r,r,k,METAL)
  const division=(p,span,steps)=>{
   const len=span/steps
   for(let i=0;i<=steps;i++){
    const a=i*len
    rail(p(a,y),p(a,head),.113)
    const m=p(a,y)
    spindle(m,[[.028,.095],[.39,.093],[.52,.073]],iron,METAL,8)
    spindle(p(a,head-.357),[[0,.076],[.065,.087],[.117,.086],[.188,.136]],copper,METAL,8)
    if(i===steps)continue
    const peak=head-.933
    glass(p(a,y+.072),p(a+len,y+.072),p(a+len,head-.089),p(a,head-.089))
    rail(p(a+len*.5,y),p(a+len*.5,head-.202))
    const arch=seq(15,(_,t)=>p(a+len*(.5-.5*cos(t*PI)),peak+.73*sin(PI*t)))
    wire(arch,.037,iron,METAL,5)
    for(let k=1;k<4;k++){
     rail(p(a+len*.5,peak),p(a+len*(.5-.5*cos(PI*k/4)),peak+.73*sin(PI*k/4)),.026,copper)
    }
   }
  }
  division((u,h)=>[x1,h,zb+u],depth,6)
  for(let z of [za,zb])division((u,h)=>[x0+u,h,z],rx*2,5)
  const pt=(t,z,b=.0)=>[cx-(rx+b)*cos(PI*t),head+(top-head+b)*sin(PI*t),z]
  for(let j=0;j<=6;j++){
   const z=zb+depth*j/6
   const path=seq(21,(_,t)=>pt(t,z,.016))
   wire(path,j===0||j===6?.096:.069,iron,METAL,7)
   if(j===6||j===0){
    for(let i=0;i<20;i++){
     const a=i/20,b=(i+1)/20,p=pt(a,z),q=pt(b,z)
     glass([p[0],head,z],[q[0],head,z],q,p)
     if(i%2===0)rail([p[0],head,z],p,.044)
    }
    const arc=(t,r,w)=>[cx-r*cos(t*PI),head+r*sin(t*PI),z+w]
    for(let r of [1.535,1.678])wire(seq(21,(_,t)=>arc(t,r,.031)),.046,iron,METAL,6)
    for(let i=1;i<8;i++)rail(arc(i/8,.0,.028),arc(i/8,1.55,.037),.039,copper)
    finial(cx,top,z,.69)
    continue
   }
  }
  for(let i=0;i<=20;i++){
   const a=i/20,b=(i+1)/20
   rail(pt(a,za,.012),pt(a,zb,.012),i%2===0?.056:.033,iron)
   if(i===20)break
   for(let j=0;j<6;j++){
    const z=zb+depth*j/6,zz=z+depth/6
    glass(pt(a,z),pt(a,zz),pt(b,zz),pt(b,z))
   }
  }
  // Hanging baskets glow between the roof ribs. The same potting benches
  // can be seen through the tall glass from the way down to the river.
  for(let side of [-1,1]){
   const x=cx+side*2.427,z=za-.709,h=6.162
   for(let i=0;i<3;i++){
    const a=i*tau/3
    wire([[x+.277*cos(a),h+.43,z+.277*sin(a)],[x,h+1.18,z],[x,head,z]],.012,iron,METAL,4)
   }
   pot(x,h,z,.644,true)
   for(let j=0;j<7;j++){
    const a=j*2.39996,vx=cos(a),vz=sin(a)
    leaf([x+vx*.16,h+.422,z+vz*.16],[vx*.36,.204,vz*.36],-.562,.102,j%2?0x678f38:0x9aad46)
   }
   const q=cx+side*.981
   wire([[q,head+1.141,cz],[q,head-.222,cz]],.024,brass,METAL,5)
   lamp(q,head-1.184,cz,.938,true)
  }
  // Ridge lantern with iron mullions and a brass finial.
  outline(cx,top+.027,cz,1.82,.197,2.29,iron,METAL)
  for(let s of [-1,1]){
   const z=cz+s*1.019
   glass([cx-.77,top,z],[cx+.77,top,z],[cx+.77,top+.936,z],[cx-.77,top+.936,z])
   for(let i=-1;i<=1;i++){
    outline(cx+i*.762,top+.489,z,.098,.98,.114,iron,METAL)
    outline(cx+s*.765,top+.49,cz+i*1.002,.107,.966,.104,iron,METAL)
   }
   const x=cx+s*.764
   glass([x,top,cz-1.011],[x,top,cz+1.011],[x,top+.928,cz+1.011],[x,top+.928,cz-1.011])
  }
  outline(cx,top+.939,cz,1.911,.162,2.339,iron,METAL)
  spindle([cx,top+.95,cz],[[0,1.033],[.18,.969],[.463,.68],[.631,.372],[.706,.111]],copper,METAL,16,.3,
   (a,r,h)=>[cx+r*cos(a),top+.959+h,cz+1.227*r*sin(a)])
  finial(cx,top+1.623,cz,.841)
  flush('温室 · 孔雀绿铸铁、盆植与采光天窗')
  glazing('温室 · 透光拱顶和扇形玻璃')
 }
 conservatory()
 // A second, open garden structure is walk-through. The keystone at the centre
 // of the route is a brass armillary, visible through the scalloped iron arches.
 function rotunda(){
  const sx=-21,sz=-44,y=ground(sx,sz),eave=y+3.288
  const turn=Math.atan2(3,2),R=3.064,N=8,sector=tau/N,theta=i=>turn+(i-.5)*sector
  const radial=(a,r,h)=>[sx+r*sin(a),h,sz+r*cos(a)]
  const tile=(a,r,dy)=>{
   const [x,,z]=radial(a,r,0)
   return [x,ground(x,z)+dy,z]
  }
  shade(sx,sz,4.037,.46)
  // The tile mosaics conform to the actual surface, including the last step.
  for(let i=0;i<48;i++){
   const a=i*tau/48,b=(i+1)*tau/48
   for(let [r,s,c] of [[0,.755,0xe2ce97],[.756,.869,0x418b85],[.867,1.074,0xe8ca89],[1.075,1.171,0x436e69],[1.168,1.957,0xd6bf98],[1.957,2.47,0xe3ceaa],[2.47,2.577,0x63776b],[2.577,3.191,0xd8bf98],[3.191,3.282,0xeacf9a]]){
    const l=i%2?.961:.852
    face(tile(a,r,.037),tile(a,s,.039),tile(b,s,.039),tile(b,r,.037),c,ROCK,-.14,l)
   }
   if(i%3===0){
    const m=a+tau/32
    face(tile(m-.135,1.53,.062),tile(m,1.197,.062),tile(m+.135,1.53,.062),tile(m,1.933,.062),0x407466,ROCK,-.12)
    face(tile(m-.107,.403,.07),tile(m,.075,.069),tile(m+.107,.403,.07),tile(m,.742,.075),0xc7933e,METAL,.033)
   }
  }
  // Paired gold collars, fluted shafts and curled iron spandrels.
  for(let j=0;j<N;j++){
   const a=theta(j),b=theta(j+1),p=radial(a,R,0),base=ground(p[0],p[2]),H=eave-base
   const origin=radial(a,R,base),loc=(t,h,r=R)=>add(scale(radial(a,r,eave+h),1-t),scale(radial(b,r,eave+h),t))
   block(p[0],p[2],.263)
   spindle(origin,[[-.124,.297],[.085,.296],[.14,.315],[.23,.241],[.471,.231],[.49,.256],[.566,.261],[.598,.205]],cream,ROCK,8,-.065)
   spindle(origin,[[.574,.184],[.658,.205],[.708,.141],[.784,.124],[H-.74,.097],[H-.581,.134],[H-.493,.185],[H-.41,.207],[H-.29,.206]],iron,METAL,12,.28)
   for(let k=0;k<8;k++){
    const angle=k*PI/4
    wire([[.774,.121],[H-.75,.099]].map(([h,r])=>[p[0]+r*sin(angle),base+h,p[2]+r*cos(angle)]),.016,copper,METAL,5)
   }
   for(let h of [.704,.853,H-.764,H-.577,H-.462]){
    const radius=h>H-.63?.175:.141
    spindle(origin,[[h,radius],[h+.032,radius+.014],[h+.065,radius]],brass,METAL,10)
   }
   const arc=(t,k=0)=>loc(.5-.5*cos(PI*t),-1.081+.728*sin(PI*t)+k)
   wire(seq(23,(_,t)=>arc(t)),.071,iron,METAL,8)
   wire(seq(23,(_,t)=>arc(t,-.083)),.021,brass,METAL,6)
   for(let s of [-1,1]){
    const path=seq(23,(_,t)=>{
     const r=.196*(1.03-.84*t),a=1.3+t*PI*2.297
     return loc(.5+s*(.366+.431*r*cos(a)),-.501+r*sin(a))
    })
    wire(path,.023,copper,METAL,6)
   }
   for(let [r,h,t,w,c] of [[R,-.293,.162,.176,iron],[R,-.197,.189,.053,brass],[R,-.093,.215,.186,copper],[R+.071,.007,.267,.09,iron],[R+.176,.068,.146,.041,brass]]){
    bar(loc(-.032,h,r),loc(1.032,h,r),t,w,c,METAL)
   }
   if(j===2||j===6||j===4){
    for(let k=0;k<2;k++){
     const [x,,z]=loc(k?.76:.24,0,3.43)
     block(x,z,.31)
     pot(x,ground(x,z)-.025,z,.885,true)
    }
   }
   finial(p[0],eave+.07,p[2],.571)
  }
  const crown=(a,h,r,hx=0)=>{
   const s=h*PI*.5
   return radial(a,r*(.121+.879*cos(s)),eave+.06+1.974*sin(s)+hx)
  }
  // Twenty-four individually glazed ribs; every third is paired with a wider
  // cast-iron structural rib that bears directly on the masonry post below.
  for(let i=0;i<24;i++){
   const a=theta(i/3),b=theta((i+1)/3)
   wire(seq(12,(_,t)=>crown(a,t,3.182,.026)),i%3===0?.057:.031,iron,METAL,6)
   if(i%3===0)wire(seq(11,(_,t)=>crown(a,t,3.214,.053)),.017,brass,METAL,5)
   for(let c=0;c<10;c++){
    const h=c*.1,k=h+.1
    glass(crown(a,h,3.182),crown(b,h,3.182),crown(b,k,3.182),crown(a,k,3.182))
   }
  }
  for(let h of [0,.205,.446,.648,.82,1]){
   wire(seq(49,(_,t)=>crown(theta(t*8),h,3.188,.009)),h===0?.107:.034,copper,METAL,6)
  }
  const top=eave+2.032
  spindle([sx,top,sz],[[-.032,.434],[.067,.491],[.118,.462],[.21,.259],[.269,.223],[.321,.145]],iron,METAL,16)
  finial(sx,top+.269,sz,.86)
  wire([[sx,top,sz],[sx,eave+.808,sz]],.034,brass,METAL,8)
  flush('鎏金花房 · 铸铁拱廊与黄铜天顶')
  glazing('鎏金花房 · 透光圆顶')
  // The brass star globe revolves on its own axle above head height.
  const orb=[sx,eave-.252,sz]
  spindle(orb,[[-1.014,.03],[-.946,.089],[-.889,.099],[-.84,.029],[.799,.036],[.86,.137],[.94,.144],[1.003,.053],[1.087,.04]],brass,METAL,10)
  spindle(orb,seq(14,(_,t)=>[-.263*cos(PI*t),.263*max(.018,sin(PI*t))]),0xeeb34e,4,18)
  for(let [i,tilt,r,c] of [[0,.263,.466,brass],[1,1.131,.639,copper],[2,2.013,.759,brass],[3,PI*.5,.869,brass]]){
   const orbit=t=>add(orb,[r*cos(t),r*sin(t)*sin(tilt),r*sin(t)*cos(tilt)])
   wire(seq(49,(_,t)=>orbit(t*tau)),.021,c,METAL,7)
   if(i===3){
    for(let k=0;k<24;k++){
     const p=orbit(k*tau/24)
     wire([p,add(orb,scale(sub(p,orb),k%3===0?.88:.947))],.012,c,METAL,5)
    }
   }else{
    const p=orbit(i*2.4+1.21),rad=.07+.014*i
    spindle(p,seq(8,(_,t)=>[-rad*cos(PI*t),rad*max(.01,sin(PI*t))]),i===1?0xa56034:0x4c8d87,METAL,10)
   }
  }
  const sphere=flush('黄铜天球仪 · 太阳与三条行星轨道',false)
  sphere.geometry.translate(-sx,-orb[1],-sz)
  sphere.position.set(...orb)
  return sphere
 }
 return rotunda()
}
