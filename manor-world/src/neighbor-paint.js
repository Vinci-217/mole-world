// Paint all the tiny components into a small number of colour batches.
// The loose ridges of colour are sampled in object space; no screen noise.
import {sheet,grainTexture,terrainMaterial} from './geometry.js'
import {smooth,clamp} from './layout.js'
const {sin,cos,hypot,PI,min,max,sqrt,abs}=Math, tau=2*PI
const pigments=new Map()
export function studio(e,style,lit=true){
 const {T}=e
 const m=lit?terrainMaterial(e,'vale-'+style,`
  vec2 q=vec2(vSite.x+.56*vSite.z,vSite.y+.216*vSite.z);
  vec4 grain=texture2D(uMottle,(q*vec2(7.,17.)+2.9*texture2D(uMottle,q/118.).xy)/256.);
  float st=texture2D(uMottle,q*vec2(48.,28.)/256.).b;
  float t=grain.r*.64+grain.a*.36;
  float b=.72+.31*t+.18*st; ${e.id==='market'?`
    vec2 delta=vec2(abs(vSite.x)-4.36,mod(vSite.z-11.472+3.46,6.92)-3.46);
    float lamplight=exp(-.53*dot(delta,delta)*.32-.17*pow(abs(vSite.y-2.7),2.));
    diffuseColor.rgb=diffuseColor.rgb*(1.+lamplight*vec3(2.65,1.33,.23))+vec3(.089,.021,.005)*lamplight;
  `:`
    float glade=texture2D(uMottle,vSite.xz*.012).r*.59+texture2D(uMottle,vSite.xz*.036).a*.41;
    b*=.79+.31*smoothstep(.32,.54,glade)+.04*st;
  `}
  diffuseColor.rgb*=vec3(b+.041*t,b,b+.04*(1.-t));
  diffuseColor.rgb+=vec3(.038,.018,.005)*smoothstep(.74,.83,grain.y)*smoothstep(.38,.74,st);
 `):new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
 const {v,tri,quad,finish}=sheet(e,'vale-'+style,m)
 let X=0,Y=0,Z=0,C=1,S=0
 function color(c){
  if(typeof c!=='number')return c
  if(!pigments.has(c))pigments.set(c,new T.Color(c))
  return pigments.get(c)
 }
 function anchor(x=0,y=0,z=0,a=0){X=x;Y=y;Z=z;C=cos(a);S=sin(a)}
 function dot(x,y,z,c,b=1){return v(X+C*x+S*z,Y+y,Z+C*z-S*x,color(c),b)}
 function face(a,b,c,d,col,k=1){
  const i=dot(...a,col,k),j=dot(...b,col,k),l=dot(...c,col,k)
  if(d)quad(i,j,l,dot(...d,col,k));else tri(i,j,l)
 }
 function box(x,y,z,w,h,d,col,a=0,t=0,k=1){
  const c=cos(a),s=sin(a),ct=cos(t),st=sin(t)
  const vert=(i,j,l)=>{
   const dx=i*w*.5*ct-j*h*.5*st,dy=i*w*.5*st+j*h*.5*ct
   return [x+dx*c+l*d*.5*s,y+dy,z+l*d*.5*c-dx*s]
  }
  const A=vert(-1,-1,1),B=vert(1,-1,1),D=vert(-1,1,1),E=vert(1,1,1)
  const F=vert(-1,-1,-1),G=vert(1,-1,-1),H=vert(-1,1,-1),I=vert(1,1,-1)
  face(A,B,E,D,col,k);face(G,F,H,I,col,k);face(F,A,D,H,col,.91*k)
  face(B,G,I,E,col,.91*k);face(D,E,I,H,col,1.05*k);face(A,F,G,B,col,.74*k)
 }
 function stick(a,b,r,c,n=6,r2=r,k=1){
  let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
  const m=hypot(dx,dy,dz)
  if(m<1e-6)return
  dx/=m;dy/=m;dz/=m
  let ux=0,uy=0,uz=1
  if(abs(dz)>.95){ux=1;uz=0}
  let vx=dy*uz,vy=dz*ux-dx*uz,vz=-dy*ux
  const w=hypot(vx,vy,vz);vx/=w;vy/=w;vz/=w
  ux=vy*dz-vz*dy;uy=vz*dx-vx*dz;uz=vx*dy-vy*dx
  const p=[],q=[]
  for(let i=0;i<n;i++){
   const u=cos(i*tau/n),v=sin(i*tau/n),xx=u*ux+v*vx,yy=u*uy+v*vy,zz=u*uz+v*vz
   p.push(dot(a[0]+r*xx,a[1]+r*yy,a[2]+r*zz,c,k*.91))
   q.push(dot(b[0]+r2*xx,b[1]+r2*yy,b[2]+r2*zz,c,k))
  }
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   quad(p[i],q[i],q[j],p[j])
   if(i>0&&i<n-1){tri(p[0],p[i],p[j]);tri(q[0],q[j],q[i])}
  }
 }
 function boll(x,y,z,w,h,d,col,n=9,rings=5,k=1,crag=.018){
  let last
  for(let j=0;j<=rings;j++){
   const f=j/rings,a=(f-.5)*PI,p=[]
   for(let i=0;i<n;i++){
    const b=i*tau/n+j*.13,lo=cos(a),R=1+crag*sin(i*7.31+j*9.4+x*15)*lo
    p.push(dot(x+w*cos(b)*lo*R,y+h*sin(a)*R,z+d*sin(b)*lo*R,col,k*(.66+.48*f+.044*cos(15*b))))
   }
   if(last)for(let i=0;i<n;i++){
    const next=(i+1)%n
    if(j===1)tri(last[i],p[i],p[next]);else if(j===rings)tri(last[i],p[i],last[next]);else quad(last[i],p[i],p[next],last[next])
   }
   last=p
  }
 }
 function circle(x,y,z,r,w,col,n=24,a=0,b=tau,k=1){
  for(let j=0;j<n;j++){
   const q=a+(b-a)*j/n,u=q+(b-a)/n
   stick([x+r*cos(q),y+r*sin(q),z],[x+r*cos(u),y+r*sin(u),z],w,col,5,w,k)
  }
 }
 return {v:dot,tri,quad,anchor,face,box,boll,stick,circle,finish}
}

export function air(e){
 const {T,scene,mobile}=e,night=e.id==='market'
 e.grain=grainTexture(e)
 const key=new T.DirectionalLight(night?0xffbf96:0xffdf9c,night?1.54:2.35)
 key.position.set(night?10:-19,27,16);key.castShadow=true
 key.shadow.mapSize.setScalar(mobile?1024:2048);key.shadow.bias=-.00019;key.shadow.normalBias=.035
 Object.assign(key.shadow.camera,{left:-23,right:23,top:24,bottom:-24,near:.1,far:85})
 key.shadow.camera.updateProjectionMatrix()
 const sky=new T.HemisphereLight(night?0xc9d7ff:0xfff9f2,night?0xe3829b:0xffc799,night?1.48:1.94)
 const rim=new T.DirectionalLight(night?0x91c6ff:0xfff2ac,night?1.02:.75)
 rim.position.set(-8,11,-20)
 scene.add(key,sky,rim)
 scene.fog=new T.FogExp2(night?0x6c537f:0xffedd2,night?.020:.016)
 const shader=new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,depthTest:true,
 uniforms:{paint:{value:e.grain},night:{value:night?1:0},age:{value:0}},
 vertexShader:`varying vec3 ray;void main(){ray=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:`
 varying vec3 ray; uniform sampler2D paint; uniform int night; uniform float age;
 float f(vec2 a){vec3 q=texture2D(paint,a*.00390625).rgb;return q.r*.5+.3*q.g+.2*q.b;}
 void main(){
  vec3 d=normalize(ray);float h=max(d.y,0.);
  vec3 sun=normalize(night==1?vec3(.375,.393,-1.):vec3(.39,.31,-1.));
  float dist=length(d-sun);
  vec3 c=mix(night==1?vec3(.86,.328,.345):vec3(1.21,.89,.58),night==1?vec3(.134,.112,.344):vec3(.273,.665,1.),smoothstep(-.03,.32,h));
  c=mix(c,night==1?vec3(.013,.017,.094):vec3(.018,.185,.632),smoothstep(.17,.74,h));
  vec2 uv=d.xz/(.175+h)*5.5+vec2(age*.018,.0);
  float cover=f(uv)*.59+.27*f(uv*2.71)+.095*f(uv*7.)+.045*f(uv*13.3);
  float w=smoothstep(.482,.656,cover)*smoothstep(.015,.17,h);
  vec3 cloud=mix(night==1?vec3(.31,.147,.372):vec3(.668,.777,1.),night==1?vec3(.79,.328,.437):vec3(1.15,1.05,.884),smoothstep(.48,.645,cover));
  c=mix(c,cloud,w*(night==1?.56:.9));
  if(night==1){
   vec3 p=d*195.;vec3 u=fract(p)-.5;
   float star=fract(sin(dot(floor(p),vec3(31.679,64.771,19.9)))*38883.5);
   c+=vec3(.78,.9,1.)*(1.-smoothstep(.03,.21,length(u)))*step(.928,star)*smoothstep(.21,.43,h);
  }
  c+=vec3(1.,.933,.76)*(night==1?.158:.60)*exp(-dist*5.3);
  c+=vec3(1.1,1.,.81)*(1.-smoothstep(.046,.048,dist));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`})
 const dome=new T.Mesh(new T.SphereGeometry(350,38,24),shader);dome.frustumCulled=false;dome.renderOrder=-90;scene.add(dome)
 // Compressed layer of shadow-blue, violet and yellow-green foothills.
 const bushes=studio(e,'far-valley',false),r=e.seeded(49)
 for(let j=0;j<3;j++)for(let i=0;i<39;i++){
  const a=(i+.39*j)*tau/39,L=34+j*11+r()*4,h=(5+10*r())*(.5+j*.32)
  const col=(night?[[0x38274d,0x372546],[0x493259,0x5e4164],[0x764674,0x775185]]:[[0x80a469,0x729962],[0x6c9690,0x70a797],[0x5c87a1,0x6f8ea3]])[j][i%2]
  bushes.boll(L*cos(a),-2,L*sin(a),5+6*r(),h,6+6*r(),col,13,7,1,.083)
 }
 bushes.finish(false,false)
 return t=>{shader.uniforms.age.value=e.reduced?0:t}
}

// Small glints: one soft halo per actual bulb, not a screen-wide bloom pass.
export function halos(e,items){
 if(!items.length)return
 const {T,scene}=e,g=new T.BufferGeometry(),pos=[],colors=[],sizes=[]
 for(let [x,y,z,size,col] of items){pos.push(x,y,z);sizes.push(size);const c=new T.Color(col);colors.push(c.r,c.g,c.b)}
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('tint',new T.Float32BufferAttribute(colors,3));g.setAttribute('radius',new T.Float32BufferAttribute(sizes,1))
 const mat=new T.ShaderMaterial({blending:T.AdditiveBlending,transparent:true,depthWrite:false,
 uniforms:{res:{value:800}},vertexShader:`attribute float radius; attribute vec3 tint; varying vec3 vTint; uniform float res;void main(){vTint=tint;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(155.,radius*res*projectionMatrix[1][1]/max(.1,-p.z));p.z+=min(.62,radius*.47);gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec3 vTint;void main(){float u=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(vTint,pow(max(0.,1.-u),3.)*.48);}`})
 const obj=new T.Points(g,mat);obj.renderOrder=2;scene.add(obj)
 return ()=>{mat.uniforms.res.value=e.canvas.height}
}

export function trees(e,b,x,z,h,palette,r){
 const y=e.ground(x,z)-.1
 b.anchor(x,y,z,r()*tau)
 b.stick([0,-.4,0],[.06,h*.65,0],.064*h,0x573327,7,.024*h)
 for(let i=0;i<5;i++){
  const a=tau*(i+r()*.38)/5,u=cos(a)*h*(.10+.065*r()),v=sin(a)*h*(.10+.065*r()),c=h*(.58+.13*r())
  b.stick([0,.35*h,0],[u,c,v],h*.026,0x684029,5,h*.009)
  b.boll(u,c,v,.153*h,.189*h,.158*h,palette[i%3],9,6,.8,.16)
  plume(u,c,v,.192,.231,.184,i)
  for(let j=0;j<6;j++){
   const angle=tau*r(),f=r()*.05+.035
   b.boll(u+cos(angle)*.145*h,c+(.16*r()-.05)*h,v+sin(angle)*.145*h,h*f,h*f,h*f,palette[(i+j)%3],6,3,.96+r()*.16,.13)
  }
 }
 b.boll(.042*h,.808*h,.02*h,.19*h,.233*h,.192*h,palette[1],10,7,.9,.16)
 plume(.042*h,.808*h,.02*h,.22,.275,.214,0);b.anchor()
 function plume(x,y,z,sx,sy,sz,p){
  let n=(e.mobile?71:108)*(Math.abs(x)>18||Math.abs(z)>17?.44:1)
  const ratio=.032*h
  for(let j=0;j<n;j++){
   const a=j*2.39996,l=2*(j+.27)/n-1,lat=sqrt(1-l*l)
   const U=lat*cos(a),V=lat*sin(a)
   const X=x+sx*h*U,Y=y+sy*h*l,Z=z+sz*h*V
   let size=ratio*(.75+.61*r()),alpha=.64+.42*l+.26*r()
   for(let m=0;m<3;m++){
    const angle=a+(m-1)*1.57,dx=size*cos(angle),dz=size*sin(angle),dy=size*(.25+r()*1.2)
    const colour=palette[(j+m+p)%3],k=(alpha+.18*m)
    const A=b.v(X-dx*.49,Y-dy*.65,Z-dz*.49,colour,k*.74)
    const B=b.v(X+dz*.92+dx*.83,Y+.11*dy,Z-dx*.92+dz*.83,colour,k*.89)
    const C=b.v(X+dx*2.22,Y+dy,Z+dz*2.22,colour,k*1.42)
    const D=b.v(X-dz*.99+dx*.86,Y+.29*dy,Z+dx*.99+dz*.86,colour,k*1.09)
    b.quad(A,B,C,D)
   }
  }
 }
 e.block(x,z,.071*h+.23)
}

