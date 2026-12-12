import {mix,clamp,noise,smooth} from './layout.js'
import {air} from './common.js'

export function init(env) {
 const {T,scene,land,edge,shades,trail,frame,mobile}=env
 const step=mobile?.475:.34,n=Math.ceil(51/step)
 const half=Array.from({length:n+1},(_,i)=>i*51/n)
 // Uniform near the visitor and progressively coarser outside the walking area.
 for(let x=51,dx=step;x<145;){dx=Math.min(dx*1.062,4.6);x+=dx;half.push(x)}
 const coords=half.slice(1).reverse().map(x=>-x).concat(half),w=coords.length
 const pos=new Float32Array(w*w*3),attr=new Float32Array(w*w*3)
 const idx=new Uint32Array((w-1)*(w-1)*6)
 let g=0
 // Stamp occlusion into the ground itself rather than drawing lots of flat dark
 // discs. This keeps the contact shadow conformal on the steep stone stairs.
 const ao=new Float32Array(w*w).fill(1)
 for(const {x,z,r,s} of shades){
  if(!Number.isFinite(x+z+r+s)||r<=0)continue
  for(let j=0;j<w;j++){
   const dz=(coords[j]-z)/r
   if(Math.abs(dz)>1)continue
   for(let i=0;i<w;i++){
    const dx=(coords[i]-x)/r, d=dx*dx+dz*dz
    if(d<1)ao[j*w+i]*=1-s*((1-d)**2)
   }
  }
 }
 for(let j=0;j<w;j++)for(let i=0;i<w;i++){
  const x=coords[i],z=coords[j],id=i+j*w, k=3*id,r=Math.hypot(x,z)
  const d=edge(x,z),height=land(x,z)
  pos[k]=x;pos[k+1]=height-.005;pos[k+2]=z
  const within=Math.abs(x)<24&&z>-58&&z<49
  attr[k]=within?Math.min(6,trail(x,z)):6
  attr[k+1]=clamp(d,-4,8)
  const valley=(land(x-.97,z)+land(x+.97,z)+land(x,z+.97)+land(x,z-.97))*.25-height
  const under=Math.exp(-((x+9)*(x+9))*.22)*smooth(10,7,Math.abs(z))
  attr[k+2]=clamp(ao[id],.27,1)*(1-.32*under)*clamp(1-.46*Math.max(0,valley),.72,1)
  if(i+1<w&&j+1<w){
   idx[g++]=id;idx[g++]=id+w;idx[g++]=id+1
   idx[g++]=id+w;idx[g++]=id+w+1;idx[g++]=id+1
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(pos,3))
 geo.setAttribute('weave',new T.BufferAttribute(attr,3))
 geo.setIndex(new T.BufferAttribute(idx,1));geo.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({color:0xffffff})
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,frame)
  s.vertexShader='attribute vec3 weave; varying vec3 bed; varying vec3 lawn; varying vec3 turf;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   bed=weave;lawn=position;turf=normal;
  `)
  s.fragmentShader=air+'\nvarying vec3 bed; varying vec3 lawn; varying vec3 turf;\n'+s.fragmentShader
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   vec2 field=lawn.xz;
   float fine=rough(field*4.8+2.2);
   float fleck=rough(field*38.);
   float cloud=mist(field*.14+.34*dn(field*.06).xy);
   float tuft=rough(field*1.03);
   float leafPatch=smoothstep(.19,.74,cloud+.26*tuft-.11);
   float ochre=smoothstep(.43,.73,rough(field*.078+33.2)+cloud*.22-.1);
   vec3 green=mix(vec3(.068,.144,.052),vec3(.315,.401,.091),leafPatch);
   green=mix(green,vec3(.54,.461,.115),ochre*.50);
   green*=.75+.24*tuft+.24*fine+.05*fleck;
   vec3 dune=mix(vec3(.245,.133,.069),vec3(.635,.456,.234),.36*cloud+.4*tuft+.24*fine);
   float centerline=bed.x+(tuft-.5)*.58+(fine-.5)*.39+.12*fleck;
   float trailMask=1.-smoothstep(.92,1.52,centerline);
   float pebbles=smoothstep(.59,.83,.35*fine+.65*fleck);
   dune*=.69+.46*fine+.2*fleck+.27*pebbles;
   vec3 ground=mix(green,dune,trailMask*.95);
   float slick=1.-smoothstep(.08,.83,bed.y+.7*(tuft-.5));
   float talus=1.-smoothstep(.58,.82,turf.y+.18*(fine-.5));
   vec3 rock=mix(vec3(.083,.092,.083),vec3(.29,.257,.183),tuft*.6+fine*.4);
   ground=mix(ground,rock,max(talus,.92*slick));
   ground*=mix(vec3(.72,.92,1.03),vec3(1.),smoothstep(.09,1.28,bed.y));
   float speckle=1.-smoothstep(16.,36.,distance(lawn,cameraPosition));
   ground*=1.+speckle*(fleck-.5)*.14;
   diffuseColor.rgb*=ground*bed.z;
  `).replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   vec2 bumps=dn(field*32.0).rg-.5;
   normal=normalize(normal+mat3(viewMatrix)*vec3(bumps.x,0.,bumps.y)*(.04+.105*trailMask));
  `)
 }
 const obj=new T.Mesh(geo,mat)
 obj.name='山径 · 岸线与花田';obj.receiveShadow=true;obj.renderOrder=1;scene.add(obj)
 env.terrain=obj
}

