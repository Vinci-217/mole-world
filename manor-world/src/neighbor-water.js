import {studio} from './neighbor-paint.js'
// A small reflection buffer tracks the actual mill and its moving paddles.
// The reflected camera mirrors about the stream's datum, y=0.
export function race(e){
 const {scene,T,camera,renderer,mobile}=e
 const target=new T.WebGLRenderTarget(mobile?332:558,mobile?232:340,{depthBuffer:true})
 const view=new T.PerspectiveCamera(),matrix=new T.Matrix4()
 const shader=new T.ShaderMaterial({
  uniforms:{bank:{value:target.texture},age:{value:0},fogTint:{value:scene.fog.color},proj:{value:matrix},paper:{value:e.grain}},
  vertexShader:`varying vec3 wp; varying vec4 reflected;uniform mat4 proj;
   void main(){wp=(modelMatrix*vec4(position,1.)).xyz;reflected=proj*vec4(wp,1.);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  fragmentShader:`
  varying vec3 wp; varying vec4 reflected; uniform sampler2D bank;uniform sampler2D paper;uniform float age;uniform vec3 fogTint;
  void main(){
   vec2 p=wp.xz;
   vec3 eye=normalize(cameraPosition-wp);
   vec2 q=p*vec2(.014,.06)+vec2(age*.007,.0);
   vec2 jig=texture2D(paper,q).rg+texture2D(paper,q*1.87+age*.008).gr-1.;
   float wave=sin(p.x*2.-p.y*5.+age*2.4+jig.x);
   vec2 ref=reflected.xy/reflected.w*.5+.5;
   vec3 copy=texture2D(bank,clamp(ref+jig*vec2(.006,.024),vec2(.001),vec2(.999))).rgb;
   vec3 depth=mix(vec3(.01,.136,.204),vec3(.055,.63,.58),.63+jig.y*.35+wave*.088);
   vec3 c=mix(depth,copy,clamp(.74-.34*eye.y+.083*jig.y,.31,.79));
   float ring=length((p-vec2(-6.3,-2.8))*vec2(.74,1.));
   float lip=smoothstep(.5,1.,sin(11.*ring+5.*jig.x-3.2*age))*(1.-smoothstep(.2,2.3,ring));
   c+=vec3(.79,.93,.93)*lip;
   c+=vec3(1.,1.115,.92)*smoothstep(.505,.78,jig.x+.134*wave);
   c+=vec3(.192,.224,.175)*smoothstep(.91,.987,sin(5.2*p.y+6.*jig.x+age*.54))*.35;
   c=mix(c,fogTint,smoothstep(8.,59.,length(cameraPosition-wp))*.43);
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 })
 const water=new T.Mesh(new T.PlaneGeometry(75,31),shader);water.rotation.x=-Math.PI/2;scene.add(water)
 const ahead=new T.Vector3(),up=new T.Vector3()
 const clip=[new T.Plane(new T.Vector3(0,1,0),0)]
 let changed=true,stamp=-1
 const previousCamera=new T.Matrix4(),previousLens=new T.Matrix4()
 const duck=studio(e,'ducklings')
 function bird(x,z,s,adult){
  duck.anchor(x,0,z,-.34)
  duck.boll(0,.13*s,0,.39*s,.212*s,.24*s,adult?0xffefc1:0xffbd3a,11,6)
  duck.boll(.243*s,.371*s,0,.193*s,.184*s,.182*s,adult?0xfffedc:0xffe36d,11,6)
  duck.boll(.412*s,.33*s,0,.126*s,.034*s,.112*s,0xe88029,8,4)
  for(let a of [-1,1]){
   duck.boll(.312*s,.403*s,a*.167*s,.032*s,.034*s,.024*s,0x43223d,5,3)
   duck.boll(-.09*s,.15*s,a*.145*s,.237*s,.118*s,.126*s,adult?0xead2aa:0xffa81d,9)
  }
 }
 bird(.8,0,1,true);bird(-.22,.23,.61);bird(-1.0,-.12,.58);bird(-1.7,.26,.54)
 const birds=duck.finish(false,false);birds.position.set(7,.0,1.58)
 return {
  update(t){let age=e.reduced?0:t
   shader.uniforms.age.value=age
   birds.position.x=8+1.71*Math.sin(age*.159)
   birds.position.y=.014*Math.sin(age*3.4)
   birds.rotation.y=.39*Math.cos(age*.16)
   if(age-stamp>.15){changed=true;stamp=age}
  },
  beforeRender(){
   if(!changed&&previousCamera.equals(camera.matrixWorld)&&previousLens.equals(camera.projectionMatrix))return
   previousCamera.copy(camera.matrixWorld);previousLens.copy(camera.projectionMatrix)
   changed=false;view.position.copy(camera.position);view.position.y*=-1
   ahead.set(0,0,-1).applyQuaternion(camera.quaternion);ahead.y*=-1
   up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1;view.up.copy(up)
   view.lookAt(ahead.add(view.position));view.updateMatrixWorld()
   view.projectionMatrix.copy(camera.projectionMatrix);view.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
   matrix.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
   const before=renderer.getRenderTarget(),planes=renderer.clippingPlanes
   water.visible=false;renderer.clippingPlanes=clip
   try{renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,view)}
   finally{renderer.setRenderTarget(before);water.visible=true;renderer.clippingPlanes=planes}
  },dispose(){target.dispose()}
 }
}

