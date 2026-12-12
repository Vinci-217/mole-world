// Marble garden on the ridge: inlaid pavement, bevelled treads, an open
// lantern roof, the bronze bell and a long view between its columns.
import {modeller,TAU} from './cloudsteps-forms.js'
const {cos,sin,PI,abs,min,max,hypot}=Math
const ivory=0xffedce,cream=0xf7dabc,blush=0xe3aa9f,amber=0xd78f43,leafGold=0xf7c16a
const around=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))

function finish(T,field,metal){
 const m=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,specular:metal?0xffd992:0x221726,shininess:metal?31:22})
 m.customProgramCacheKey=()=>metal?'cloudsteps-metal':'cloudsteps-travertine'
 m.onBeforeCompile=s=>{
  s.uniforms.fleck={value:field}
  const varText='varying vec3 vCloudStone; varying vec3 vCloudNormal;\n'
  s.vertexShader=varText+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nvCloudStone=position;vCloudNormal=normal;')
  const ink=metal?`
   float fres=pow(1.-abs(dot(normalize(vCloudNormal),E)),2.7);
   outgoingLight+=vec3(.457,.174,.041)*fres*(.53+A.g);
   outgoingLight*=.84+.25*B.x;
   outgoingLight+=vec3(.112,.064,.017)*clamp(vCloudNormal.y+.25,0.,1.);
  `:`
   vec4 stone=texture2D(fleck,inlay*.49+.004*A.xy);
   float vein=sin(14.*inlay.y+5.7*inlay.x+4.*A.g+1.12*B.r+.31*stone.r);
   float frost=smoothstep(.87,.998,vein)*smoothstep(.44,.85,.65*A.b+.35*B.b);
   float lit=clamp(1.6*reflectedLight.directDiffuse.r/max(.043,diffuseColor.r),0.,1.);
   float front=clamp(vCloudNormal.y,0.,1.);
   outgoingLight*=.80+.175*A.b+.105*B.r+.051*stone.g;
   outgoingLight+=vec3(.13,.086,.065)*frost;
   float oil=pow(1.-abs(dot(normalize(vCloudNormal),E)),2.);
   float sheen=pow(max(dot(reflect(-E,normalize(vCloudNormal)),normalize(vec3(.346,.258,-.902))),0.),42.);
   outgoingLight+=front*oil*(.41+.61*B.b)*(vec3(.123,.069,.148)+sheen*vec3(.916,.436,.163)*lit);
  `
  s.fragmentShader=varText+'uniform sampler2D fleck;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   {
    vec2 inlay=vCloudStone.xz+vCloudStone.y*vec2(.443,.83);
    vec4 A=texture2D(fleck,inlay*.023);
    vec4 B=texture2D(fleck,inlay*.119+.003*A.xy);
    vec3 E=normalize(cameraPosition-vCloudStone);
    `+ink+`
   }
   #include <opaque_fragment>
  `)
 }
 return m
}

function stairs(env,a,b,model){
 const {trailX,tread,ground,width,seeded,T,mobile}=env
 const {co}=model,rand=seeded(77033)
 const tones=[0xf6e4d6,0xffebce,0xfcd9c6,0xffe4ce,0xf3dbd3,0xf7dccb,0xf8dcc2]
 const cStone=()=>co(tones[Math.floor(tones.length*rand())]).multiplyScalar(.87+.17*rand())
 const l=(s,z,offset=0)=>trailX(z)+s*(width(z)-offset)
 // At each riser the top is inset and caught by an individually shaded lip.
 function slab(xa,xb,xc,xd,z,q,h,col,gain=1){
  const top=[[xa,h,z],[xb,h,z],[xc,h,q],[xd,h,q]]
  const foot=[[xa-.009,h-.017,z+.01],[xb+.009,h-.017,z+.01],[xc+.009,h-.017,q-.01],[xd-.009,h-.017,q-.01]]
  a.face(top,col,gain)
  for(let j=0;j<4;j++){
   const k=(j+1)%4
   a.quad(foot[j],foot[k],top[k],top[j],col,(j===0?.79:1.015)*gain)
  }
 }
 function strip(q,z,u,v,h,c,kit=b){
  kit.quad([trailX(z)+u,h,z],[trailX(z)+v,h,z],[trailX(q)+v,h,q],[trailX(q)+u,h,q],c)
 }
 for(let row=0;row<85;row++){
  const z=21.25-row*.5,q=z-.5,m=z-.25,h=tread(m)
  const f0=trailX(z),f1=trailX(q),w0=width(z),w1=width(q)
  const step=tread(m)-tread(m+.5)>.1
  const top=h-.022
  a.quad([f0-w0,top,z],[f0+w0,top,z],[f1+w1,top,q],[f1-w1,top,q],0x906680)
  a.quad([f0-w0,top-.222,z],[f0+w0,top-.222,z],[f0+w0,top,z],[f0-w0,top,z],step?0xe7b188:0xf0ceb0,.78)
  if(step){
   b.quad([f0-1.94,h-.044,z+.002],[f0+1.94,h-.044,z+.002],[f0+1.94,h-.026,z+.002],[f0-1.94,h-.026,z+.002],amber)
  }
  const split=step?[-1.862,0,1.862]:row%2?[-1.862,-.48,.78,1.862]:[-1.862,-.96,.25,1.862]
  for(let i=1;i<split.length;i++){
   const left=split[i-1]+.011,right=split[i]-.011
   slab(f0+left,f0+right,f1+right,f1+left,z-.012,q+.012,h,cStone())
  }
  for(const side of [-1,1]){
   const n=s=>trailX(s)+side*1.877,outer=s=>trailX(s)+side*2.057
   strip(q,z,side*1.873,side*2.033,h-.005,0xc98a78,a)
   strip(q,z,side*1.883,side*1.912,h+.001,leafGold)
   strip(q,z,side*2.006,side*2.033,h+.001,leafGold)
   const count=max(1,Math.floor((w0+w1-3.81)/3))
   const at=(t,p)=>outer(p)+(l(side,p,.086)-outer(p))*t
   for(let j=0;j<count;j++){
    const i0=j/count,i1=(j+1)/count
    const ca=at(i0,z)+side*.011,cb=at(i1,z)-side*.011,cc=at(i1,q)-side*.011,cd=at(i0,q)+side*.011
    const tint=cStone()
    if(side>0)slab(ca,cb,cc,cd,z-.012,q+.012,h,tint,.86)
    else slab(cb,ca,cd,cc,z-.012,q+.012,h,tint,.86)
   }
   // Retaining wall and a low coping. The base vanishes beneath the clouds.
   const y0=ground(0,z),y1=ground(0,q)
   const P=(t,y,off=0)=>[l(side,t,off),y,t]
   a.quad(P(z,-13,.16),P(q,-13,.16),P(q,y1-.24),P(z,y0-.24),0xa97584,.52)
   a.quad(P(z,y0-.26),P(q,y1-.26),P(q,y1+.156),P(z,y0+.156),blush,.76)
   a.quad(P(z,y0+.156),P(q,y1+.156),P(q,y1+.156,.22),P(z,y0+.156,.22),cream)
   a.quad(P(z,y0+.155,.22),P(q,y1+.155,.22),P(q,y1-.17,.22),P(z,y0-.17,.22),0xe4b799,.81)
  }
 }
 // The cloud rim is deliberately open above a slender warm brass rail.
 for(const side of [-1,1]){
  const rail=offset=>around(85,t=>{const z=21.25-42.5*t;return [l(side,z,.14),ground(0,z)+offset,z]})
  b.tube(rail(.78),.038,leafGold,7)
  b.tube(rail(.39),.019,amber,5)
  for(let j=0;j<=34;j++){
   const z=21.25-1.25*j,x=l(side,z,.14),h=ground(x,z)
   if(j%3===0){
    a.lathe(x,h,z,[[.1,.132],[.21,.134],[.27,.088],[.67,.066],[.724,.117],[.81,.118],[.843,0]],ivory,8)
    b.lathe(x,h,z,[[.817,.084],[.855,.058],[.903,.072],[.946,.046],[.989,0]],leafGold,8)
   }else b.lathe(x,h,z,[[.11,.051],[.218,.045],[.271,.022],[.705,.022],[.766,.038],[.803,.025]],amber,6)
  }
 }
 for(const z of [-21.25,21.25]){
  const f=trailX(z),w=width(z),h=ground(0,z)
  a.quad([f-w,h-.16,z],[f+w,h-.16,z],[f+w,h+.14,z],[f-w,h+.14,z],cream)
  for(const y of [.35,.772])b.tube([[f-w,h+y,z],[f+w,h+y,z]],y>.6?.039:.018,leafGold,8)
  for(let j=0;j<=8;j++){
   const x=f-w+j*w/4
   a.lathe(x,h,z,[[0,.12],[.19,.114],[.23,.073],[.69,.059],[.72,.112],[.82,.112],[.82,0]],ivory,8)
   b.lathe(x,h,z,[[.822,.082],[.851,.081],[.87,.037],[.93,.073],[.991,0]],amber,8)
  }
 }
 // A stylised compass rose in the paving. Each ray has a light and a dark face.
 function compass(x,z,r,petals){
  const y=tread(z)+.008
  const P=(theta,d,alt=0)=>[x+r*d*cos(theta),y+alt,z+r*d*sin(theta)]
  for(const scale of [.18,.282,.905,.975]){
   for(let i=0;i<64;i++){
    const t=i*TAU/64,u=t+TAU/64
    b.quad(P(t,scale),P(t,scale+.018),P(u,scale+.018),P(u,scale),leafGold)
   }
  }
  for(let j=0;j<petals;j++){
   const t=j*TAU/petals,d=j%2?.61:.886
   const root=P(t,.286),tip=P(t,d),a=P(t+.113,.459),c=P(t-.113,.459)
   b.face([root,a,tip],0xeaab59);b.face([root,tip,c],0xc97851)
  }
  b.cap(x,y,z,.118*r,0xd7925e,16)
 }
 compass(0,14.42,1.34,16)
 compass(trailX(4.25),4.25,1.068,12)
 compass(trailX(-2.75),-2.75,1.065,12)
 compass(trailX(-14.49),-14.49,2.79,16)
}

function rotunda(e,a,b,c,model){
 const {T,trailX,ground,block,mobile}=e
 const z=-14.49,x=trailX(z),y=ground(x,z),r=3.22
 const under=3.27,sides=8,shift=PI/8
 const P=(angle,d,h)=>[x+d*cos(angle),y+h,z+d*sin(angle)]
 const pts=Array.from({length:sides},(_,i)=>P(i*TAU/sides+shift,r,0))
 e.bellGarden={x,y,z,r,posts:pts}
 for(const [px,py,pz] of pts){
  block(px,pz,.407)
  a.lathe(px,y,pz,[[0,.314],[.096,.314],[.143,.275],[.24,.264],[.253,.216],[.322,.206],[.416,.167],[2.858,.129],[2.916,.172],[2.975,.182],[3.07,.238],[3.178,.246],[3.23,.306],[3.284,.306],[3.31,0]],ivory,14)
  for(const [h,w,depth] of [[.151,.28,.028],[.318,.219,.032],[.421,.175,.074],[2.858,.168,.045],[3.083,.246,.031],[3.224,.311,.046]]){
   b.lathe(px,y,pz,[[h,w*.83],[h+.006,w],[h+depth,w],[h+depth+.008,w*.83]],leafGold,12)
  }
  if(!mobile)for(let i=0;i<10;i++){
   const theta=TAU*i/10,dx=cos(theta),dz=sin(theta)
   a.tube([[px+dx*.157,y+.48,pz+dz*.157],[px+dx*.127,y+2.855,pz+dz*.127]],.014,0xfff1d5,4)
  }
 }
 for(let i=0;i<sides;i++){
  const ang=i*TAU/sides+shift,d=TAU/sides
  function arch(t,dh=0,push=0){
   return P(ang+d*t,r+push,under+.78*sqrtArch(t)+dh)
  }
  a.tube(around(12,t=>arch(t)),.142,ivory,8)
  b.tube(around(13,t=>arch(t,-.148)),.027,leafGold,6)
  b.tube(around(12,t=>arch(t,.133)),.036,amber,6)
  const m=ang+d*.5
  // Each bay gets one suspended, gilded droplet and two botanical curls.
  const [cx,,cz]=P(m,r,0)
  b.lathe(cx,y,cz,[[3.535,.009],[3.732,.073],[3.813,.049],[3.863,.024],[4.126,.025]],leafGold,9)
  for(const sign of [-1,1]){
   const theta=m+.064*sign
   b.tube(around(12,t=>P(theta+sign*(.139*t+.056*sin(t*TAU)),r+.036,4.164-.176*sin(PI*t)-.080*sin(t*TAU))),.017,amber,4)
  }
  // Open ribs, not a solid roof: the lit cloud edge is visible through it.
  const rib=t=>P(ang,(r+.15)*cos(1.443*t),4.282+2.114*sin(1.305*t)+.21*t)
  a.tube(around(15,rib),.083,0xffeccd,7)
  b.tube(around(15,t=>P(ang,(r+.228)*cos(1.443*t),4.301+2.114*sin(1.305*t)+.237*t)),.022,amber,5)
  b.tube(around(19,t=>P(m,(r+.13)*cos(1.443*t),4.28+2.114*sin(1.305*t)+.21*t)),.031,leafGold,5)
 }
 for(const [h,w,rad] of [[4.12,r+.051,.096],[4.27,r+.113,.129],[4.49,r+.13,.042],[5.325,r*.934,.041],[6.44,.713,.062]]){
  const s=h<4.4?a:b
  s.circle(x,y+h,z,w,rad,s===a?ivory:leafGold,56)
 }
 for(const [h,w] of [[4.071,3.353],[4.218,3.454],[4.387,3.373]]){
  b.circle(x,y+h,z,w,.027,amber,62)
 }
 // Crown and weather-vane.
 a.lathe(x,y,z,[[6.47,.014],[6.512,.55],[6.601,.591],[6.68,.449],[6.822,.284],[6.99,.178],[7.16,.063]],ivory,22)
 b.lathe(x,y,z,[[6.56,.572],[6.58,.616],[6.625,.585],[6.647,.402],[6.72,.401],[6.782,.226],[6.922,.193],[7.077,.15],[7.14,.112],[7.23,.191],[7.42,.09],[7.868,0]],leafGold,20)
 // A true hollow bell profile with a rolled lip and visible interior.
 b.lathe(x,y,z,[[3.874,.029],[4.11,.043],[4.206,.096],[4.303,.049],[4.852,.021],[5.16,.049],[6.625,.042]],amber,10)
 const low=2.65
 b.lathe(x,y+low,z,[[.026,.648],[.074,.672],[.106,.663],[.15,.59],[.266,.561],[.354,.503],[.58,.44],[.957,.408],[1.043,.381],[1.159,.306],[1.22,.172],[1.29,.146],[1.314,.089]],0xc98638,30)
 c.lathe(x,y+low,z,[[.026,.653],[.021,.562],[.136,.513],[.332,.406],[.807,.317],[1.04,.001]],0x653544,26)
 for(const [h,w] of [[.081,.684],[.203,.582],[.352,.514],[.857,.43],[.947,.421],[1.046,.4],[1.273,.16]]){
  b.lathe(x,y+low,z,[[h,w-.02],[h+.012,w],[h+.032,w],[h+.041,w-.025]],leafGold,27)
 }
 b.lathe(x,y+low,z,[[-.179,.021],[-.092,.104],[-.017,.112],[.024,.071],[.069,.037],[.91,.031]],0xa65a3a,15)
 for(let i=0;i<16;i++){
  const t=TAU*i/16
  b.tube([P(t,.475,low+.494),P(t+.061,.447,low+.643),P(t,.434,low+.784),P(t-.061,.447,low+.643),P(t,.475,low+.494)],.016,leafGold,4)
 }
}
const sqrtArch=t=>Math.sqrt(max(0,4*t*(1-t)))

function lamps(e,a,b,glass){
 const {trailX,ground,block}=e
 for(const z of [10.36,5.26,3.17,-1.69,-3.77,-9.26]){
  for(const d of [-1,1]){
   const x=trailX(z)+d*2.12,y=ground(x,z)
   block(x,z,.293)
   a.lathe(x,y,z,[[0,.182],[.125,.178],[.164,.147],[.242,.118],[.72,.088],[.779,.196],[.824,.19]],cream,10)
   b.lathe(x,y,z,[[.772,.161],[.826,.211],[.871,.175],[.891,.109],[.945,.096]],amber,12)
   glass.lathe(x,y,z,[[.903,.084],[.945,.139],[1.059,.18],[1.164,.141],[1.23,.063]],0xffefb0,12)
   b.lathe(x,y,z,[[1.209,.106],[1.243,.121],[1.274,.084],[1.372,0]],leafGold,10)
   for(let i=0;i<4;i++){
    const t=TAU*i/4
    b.tube(around(6,u=>[x+cos(t)*(.081+.097*sin(u*PI)),y+.912+.323*u,z+sin(t)*(.081+.097*sin(u*PI))]),.011,amber,4)
   }
  }
 }
}

export function roseTerraces(e){
 const {T,scene,roseWeather}=e
 const model=modeller(T,scene)
 const a=model.batch('云阶 · 蜜色石灰岩',finish(T,roseWeather,false))
 const b=model.batch('花影 · 镀金曲线',finish(T,roseWeather,true))
 const c=model.batch('钟腔 · 古铜',new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 const lit=model.batch('路灯 · 温玉',new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 stairs(e,a,b,model)
 rotunda(e,a,b,c,model)
 lamps(e,a,b,lit)
 a.finish();b.finish();c.finish();lit.finish(false,false)
}
