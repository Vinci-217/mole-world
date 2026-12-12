// Long-lens tableaus. The camera looks across the stage rather than at a
// postcard texture. The walker's feet are kept separately; stepping off a
// page therefore always lands on real ground, never on a cutaway roof.
// [subject x,y,z; yaw, downward tilt; distance; picture height; near extent]
const pageSet=[
 [ -.28, 3.48, -2.53, -.059, .407, 35, 16.76, 14 ],
 [ 0, 2.53, -1.4, .013, .229, 16.5, 11.52, 13 ],
 [ .29, 3.34, -1.46, .028, .406, 35, 15.32, 8.9 ],
 [ .3, 2.32, -3.13, -.081, .268, 22.1, 14.6, 13 ],
 [ -.1,.527, 2.09,.363, .521, 23.6, 13.45, 10.9 ],
 [ -.46,2.68, .78, -.05, .074, 15.29, 14.02, 15 ],
 [-2.59,1.37, .72, -.726, .407, 34, 14.43, 15 ],
 [ -.15,2.82,-2.13,.187, .458, 28.2, 16.19, 13.6 ],
 [ -.24,3.43,-1.32, .122, .416, 30, 16.78, 14 ]
]
const folioButton=$('#folio'),folioHint=$('#folioHint')
let framed=false,panX=0,panY=0,plateZoom=0
function frameIsOn(){
 return lensMode==='walk'&&framed
}
function chooseFrame(value){
 framed=!!value;panX=0;panY=0;plateZoom=0;refKey=''
 const on=frameIsOn()
 document.body.dataset.folio=on?'map':'eye'
 folioHint.textContent=on?'走入画面':'场景全景'
 folioButton.title=folioButton.ariaLabel=folioHint.textContent+' (Q)'
 folioButton.setAttribute('aria-pressed',String(on))
}
function toggleFolio(){
 if(book.open||transition||passing)return
 if(frameIsOn())return leaveFolio()
 if(lensMode!=='walk')returnToWalk()
 beforeLookout('framed')
 if(auto||flight){flight=null;auto=false;walk=false;pose=home(current);armGates()}
 chooseFrame(true);labels();clearGesture();caption(null);explainGate()
}
function leaveFolio(){
 if(!framed)return
 beforeLookout('framed')
 chooseFrame(false);labels();armGates()
}
folioButton.onclick=toggleFolio
function folioCamera(){
 const [x,y,z,yaw,tilt,range,H,extent]=pageSet[place]
 const w=wide(),portrait=sm((1.48-w)/1.04)
 const length=H*(1+portrait*.452)*Math.pow(2,plateZoom/38)
 const height=length*.5/range,axis=range*cos(tilt)
 const px=panX*cos(yaw),pz=-panX*sin(yaw)
 camera.position.set(x+axis*sin(yaw)+px,y+range*sin(tilt)+panY,z+axis*cos(yaw)+pz)
 camera.rotation.set(-tilt,yaw,0)
 const field=Math.atan(height)*360/PI,near=max(.12,range-extent)
 if(camera.fov!==field||camera.near!==near){
  camera.near=near;camera.fov=field;camera.updateProjectionMatrix()
 }
}

// Edge lettering comes from *visible depth breaks* between surfaces. Straight
// slopes in a roof, the lake and a snowfield must not produce ruled lines.
// Drawing one tint derived from the foreground pigment keeps trees green,
// masonry ochre and ice ink-blue. The two vista lenses stay uninked.
const paperPass=(()=>{
 const depth=new T.DepthTexture(1,1,T.UnsignedIntType)
 const sheet=new T.WebGLRenderTarget(1,1,{depthTexture:depth,samples:min(4,renderer.capabilities.maxSamples)})
 const values={art:{value:sheet.texture},zpass:{value:depth},stepUV:{value:new T.Vector2()},clipping:{value:new T.Vector2()},inkWeight:{value:1}}
 const brush=new T.ShaderMaterial({uniforms:values,depthWrite:false,depthTest:false,
  vertexShader:`varying vec2 uvPaper;
   void main(){uvPaper=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 uvPaper;
  uniform sampler2D art,zpass;
  uniform vec2 clipping,stepUV;uniform float inkWeight;
  float field(vec2 at){
   float f=texture2D(zpass,at).r;
   return clipping.x*clipping.y/mix(clipping.y,clipping.x,f);
  }
  void main(){
   vec2 x=vec2(stepUV.x,0.),y=vec2(0.,stepUV.y);
   vec3 p=texture2D(art,uvPaper).rgb;
   float L=field(uvPaper-x),R=field(uvPaper+x),U=field(uvPaper+y),D=field(uvPaper-y);
   float m=field(uvPaper);
   float a=max(.077,.0029*m);
   float edge=max(L+R-2.*m,U+D-2.*m);
   float one=smoothstep(a,a*4.7,edge);
   float weight=1.-smoothstep(1.3,6.8,min(L,R)-m);
   float two=smoothstep(.183,.447,max(length(texture2D(art,uvPaper+x).rgb+texture2D(art,uvPaper-x).rgb-2.*p),
      length(texture2D(art,uvPaper+y).rgb+texture2D(art,uvPaper-y).rgb-2.*p)));
   vec3 ink=vec3(.085,.056,.077)+p*vec3(.312,.286,.394);
   float d=dot(p,vec3(.28,.58,.14));
   float rim=max(.71*one*mix(.54,1.,weight),two*.349)*(1.-.66*smoothstep(32.,54.,m));
   gl_FragColor=vec4(mix(p,min(ink,p),inkWeight*rim*smoothstep(.062,.31,d)),1.);
  }`})
 const print=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),brush);plane.frustumCulled=false;print.add(plane)
 return ()=>{
  if(lensMode==='vista'){renderer.render(scene,camera);return}
  const w=canvas.width,h=canvas.height
  sheet.setSize(w,h)
  const width=clamp(h/712,1,1.9)
  values.stepUV.value.set(width/w,width/h)
  values.clipping.value.set(camera.near,camera.far)
  values.inkWeight.value=frameIsOn()||lensMode==='reference'?.97:.73
  renderer.setRenderTarget(sheet);renderer.render(scene,camera)
  renderer.setRenderTarget(null);renderer.render(print,cam)
 }
})()
