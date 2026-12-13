// In the lee of the trees, seeds drift in three eddies. They are attached
// to the garden, not the glass: depth-tested, fading before they reach an eye.
export function makeAir(T,scene,height) {
 const {sin,cos,PI}=Math,tau=2*PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 let seed=46129731;const rng=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const clock={value:0},pos=[],data=[];
 const plumes=[
   [-8.3,-9.7,5.4,7.2,2.61,51],[12.33,-15.92,3.7,3.31,2.15,27],
   [-7.11,10.4,3.62,2.52,3.73,33],[5.75,8.8,3.42,3.27,2.7,38],
   [.06,.13,7.31,7.58,2.57,32],[-7.9,-2,4.15,3.55,3.42,26]
 ];
 for (const [x,z,w,d,h,n] of plumes)for(let i=0;i<n;i++){
   const a=i*2.3999,r=rng(.07,1),xx=x+cos(a)*r*w,zz=z+sin(a)*r*d;
   pos.push(xx,height(xx,zz)+rng(.34,h),zz);
   data.push(rng(0,tau),rng(.41,.97),rng(.55,1.64),rng());
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('blow',new T.Float32BufferAttribute(data,4));
 const dust=new T.Points(geo,new T.ShaderMaterial({
  uniforms:{moment:clock},transparent:true,depthWrite:false,
  blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
  blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  vertexShader:`
  uniform float moment;attribute vec4 blow;varying vec3 gleam;
  void main(){
    float t=moment*blow.y,phase=blow.x;
    vec3 p=position;
    p+=vec3(.69*sin(.51*t+phase)+.29*sin(t+phase*1.7),.27*cos(.83*t+.77*phase)+.14*sin(1.87*t+phase),.37*sin(.34*t+2.75*phase));
    vec4 eye=modelViewMatrix*vec4(p,1.);
    float distance=-eye.z;
    gl_Position=projectionMatrix*eye;
    float beat=.57+.43*cos(t*1.91+phase*3.45);
    float amp=(.22+.78*beat*beat)*smoothstep(.8,3.3,distance)*(1.-smoothstep(33.,61.,distance));
    gl_PointSize=clamp((154.+85.*beat)*blow.z/max(1.,distance),2.8,18.);
    gleam=mix(vec3(.24,.48,.43),vec3(.91,.66,.236),blow.w)*amp;
  }`,
  fragmentShader:`
  varying vec3 gleam;
  void main(){
    vec2 q=gl_PointCoord-.5;
    float r=dot(q,q);
    float spark=.83*exp(-r*177.)+.165*exp(-r*24.);
    gl_FragColor=vec4(gleam*spark,0.);
  }`
 }));
 dust.frustumCulled=false;dust.name='晴风 · 游丝与金色花粉';scene.add(dust);
 // Tiny brimstone butterflies. The folded wings are independently drawn,
 // not screen-facing sprites; they bank into a turn and skim the petals.
 const vs=[],col=[],clockwise=[],indices=[];
 const summer=[[-6.83,-4.12,1.37,.82],[-10.72,-11.82,1.04,.83],[-5.71,-10.38,1.69,.68],
  [5.73,6.69,1.2,.64],[6.39,6.31,.84,.58],[-5.94,10.8,1.61,.84],[8.21,-14.21,1.31,.69],
  [15.41,-15.82,1.51,.72],[10.4,2.37,1.8,.84],[-2.68,.16,2.67,.73]];
 for(const [x,z,dy,scale] of summer){
  const y=height(x,z)+dy,seed=rng(0,tau);
  for(const sign of [-1,1])for(let j=0;j<2;j++){
   const tint=new T.Color(j?0xffad3e:(x<0?0xffef9a:0xfff9d9)),rim=new T.Color(j?0xc95d31:0xc47833);
   const start=vs.length/3;
   function add(u,v,w,c){
    vs.push(x,y,z);clockwise.push(sign*u*scale,v*scale,w*scale,seed);col.push(c.r,c.g,c.b);
   }
   add(.01,.007,j?.026:-.062,new T.Color(0x833c2f));
   for(let k=0;k<=13;k++){
    const a=k*PI/13-.42,s=sin(a+.42),ext=(.1+.14*s)*(j?.74:1);
    const u=ext*sin(a+.42),v=.017*s,w=(j?.044:-.082)+.117*cos(a+.42)*(j?.58:1)-.047*s;
    add(u,v,w,k===5||k===6?rim:tint);
    if(k>0)indices.push(start,start+k,start+k+1);
   }
  }
 }
 const wings=new T.BufferGeometry();
 wings.setAttribute('position',new T.Float32BufferAttribute(vs,3));
 wings.setAttribute('color',new T.Float32BufferAttribute(col,3));
 wings.setAttribute('wing',new T.Float32BufferAttribute(clockwise,4));wings.setIndex(indices);
 const butterflies=new T.Mesh(wings,new T.ShaderMaterial({
  vertexColors:true,side:T.DoubleSide,uniforms:{moment:clock},
  vertexShader:`
   attribute vec4 wing;uniform float moment;varying vec3 dye;
   void main(){
    float phi=wing.w,t=moment+phi;
    vec3 p=position+vec3(.69*cos(t*.91+phi),.241*sin(t*2.24)+.083*cos(t*2.79),.43*sin(t*.91+phi));
    float cycle=t*18.31+1.5*sin(t*.68),angle=.51+.74*sin(cycle);
    float heading=-t*.91-phi;
    vec2 shift=mat2(cos(heading),sin(heading),-sin(heading),cos(heading))*vec2(wing.x*cos(angle),wing.z);
    p.xz+=shift;p.y+=wing.y+abs(wing.x)*sin(angle)+.36*wing.x*sin(heading);
    dye=color*(.94+.18*cos(angle));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,fragmentShader:`varying vec3 dye;void main(){gl_FragColor=vec4(dye,.54);}`
 }));
 butterflies.frustumCulled=false;butterflies.name='晴风 · 逐花的粉蝶';scene.add(butterflies);
 return t=>{clock.value=t;};
}
