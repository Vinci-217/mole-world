import {grainTexture} from './geometry.js'
// Painted early-summer clouds, wrapped on the sky and anchored to the eye.
export function courtDay(e){
 const {scene,T,renderer,mobile,seeded}=e,rand=seeded(442)
 const hemi=new T.HemisphereLight(0xfff5ed,0xdbc1ea,1.86)
 const sun=new T.DirectionalLight(0xffe4b6,2.29)
 sun.position.set(-25,40,16);sun.target.position.set(0,4,-2)
 sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?1536:3072)
 sun.shadow.bias=-.00032;sun.shadow.normalBias=.043
 Object.assign(sun.shadow.camera,{left:-32,right:32,bottom:-30,top:31,near:1,far:111})
 sun.shadow.camera.updateProjectionMatrix()
 const rim=new T.DirectionalLight(0xd1efff,.72);rim.position.set(8,7,-12)
 scene.add(hemi,sun,sun.target,rim)
 scene.fog=new T.Fog(0xcdeafa,32,133)
 e.grain=grainTexture(e)
 const cc=document.createElement('canvas'),W=4096,H=1024
 cc.width=W;cc.height=H
 const g=cc.getContext('2d')
 const sky=g.createLinearGradient(0,0,0,H)
 ;[[0,'#2459ab'],[.21,'#3283d1'],[.42,'#67c5fa'],[.65,'#bbeef5'],[.79,'#fff5e6'],[1,'#87bcce']].forEach(q=>sky.addColorStop(...q))
 g.fillStyle=sky;g.fillRect(0,0,W,H)
 const bloom=g.createRadialGradient(1400,410,10,1400,410,615)
 bloom.addColorStop(0,'#fff8ddfc');bloom.addColorStop(.26,'#fff7dca1');bloom.addColorStop(1,'#faf3e400')
 g.fillStyle=bloom;g.fillRect(0,0,W,H)
 const line=(x,y,w,h,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(x-w/2,y);g.lineTo(x+w*.33,y-h);g.lineTo(x+w*.56,y+h*.33);g.lineTo(x-w*.21,y+h*.54);g.fill()}
 const cloud=(x,y,w,d)=>{
  const lumps=Array.from({length:19},()=>[rand(),rand()*.15+.04,.14+rand()*.87])
  for(let j=0;j<3;j++){
   g.beginPath();g.moveTo(x-w*.5,y);g.lineTo(x+w*.5,y)
   for(let n=139;n>=0;n--){
    let u=n/139,val=0
    for(let [q,s,t] of lumps)val=Math.max(val,t*Math.sqrt(Math.max(0,1-((u-q)/s)**2)))
    g.lineTo(x+w*(u-.5),y+(.5-u)*6-d*(.12+val)*Math.pow(Math.sin(Math.PI*u),.53)*[1,.81,.52][j]+rand()*3)
   }
   g.fillStyle=['#fffdf1f8','#edf6fafa','#c7dbf7a3'][j];g.fill()
  }
  for(let i=0;i<55;i++)line(x+w*(rand()-.5),y+5-d*rand()*.18,w*rand()*.31,rand()*2.3+.6,rand()<.4?'#fffdf1af':'#b4d8ef55')
 }
 for(let i=0;i<92;i++)line(rand()*W,rand()*540+180,rand()*296+25,rand()*4+1,'#ffffff56')
 for(let i=0;i<31;i++)cloud(rand()*(W-350)+175,440+rand()*280,180+rand()*345,24+rand()*100)
 cloud(1690,568,426,153);cloud(2377,586,407,139);cloud(2170,464,194,39)
 for(let k=0;k<3;k++){
  g.beginPath();g.moveTo(0,H)
  for(let i=0;i<=W;i++){
   const a=i*Math.PI*2/W
   const y=669+42*k+25*Math.sin(a*11+k*2)+17*Math.cos(22*a+2*k)+9*Math.cos(41*a+k)-rand()*6
   g.lineTo(i,y)
  }
  g.lineTo(W,H);g.fillStyle=['#95b2df','#82adc9','#6c9baf'][k];g.fill()
 }
 const skyMap=new T.CanvasTexture(cc);skyMap.colorSpace=T.SRGBColorSpace;skyMap.wrapS=T.RepeatWrapping
 const mat=new T.ShaderMaterial({uniforms:{wash:{value:skyMap}},side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D wash;varying vec3 dir;void main(){vec3 d=normalize(dir);float v=.244+asin(clamp(d.y,-1.,1.))*.64;
 vec3 c=texture2D(wash,vec2(.5+atan(d.x,-d.z)*.15915494,v)).rgb;
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`})
 const skyMesh=new T.Mesh(new T.SphereGeometry(370,36,18),mat)
 skyMesh.name='Summer frescos · six winds';skyMesh.renderOrder=-50;scene.add(skyMesh)
 return t=>{skyMesh.position.copy(e.camera.position)}
}
