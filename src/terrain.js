import {mix,clamp,noise,smooth,random,manorSpur} from './layout.js'
import {air} from './common.js'

// Seamless material tile, not a screen-space overlay: each stone contributes
// height, mineral tone and footprint. Repeated in world metres and mipmapped.
function gravelTile(T){
 const n=256,size=n*n,h=new Float32Array(size),tone=new Float32Array(size),edge=new Float32Array(size)
 const rand=random(301779)
 for(let k=0;k<1450;k++){
  const ox=rand()*n,oy=rand()*n,rad=(.72+Math.pow(rand(),1.9)*4.6),a=rand()*6.283,cs=Math.cos(a),sn=Math.sin(a)
  const ry=rad*(.52+.47*rand()),w=rand(),height=.12+.71*rand(),jag=.07+.09*rand()
  for(let y=Math.floor(oy-rad-1);y<=oy+rad+1;y++)for(let x=Math.floor(ox-rad-1);x<=ox+rad+1;x++){
   const u=(x-ox)*cs+(y-oy)*sn,v=(y-oy)*cs-(x-ox)*sn
   const r=Math.hypot(u/rad,v/ry)+jag*Math.sin(Math.atan2(v,u)*3+a)
   if(r>1.2)continue
   const i=(x+n)%n+((y+n)%n)*n
   edge[i]=Math.max(edge[i],.76*(1-smooth(1,1.22,r)))
   const f=height*(1-smooth(.23,1.01,r))
   if(f>h[i]){h[i]=f;tone[i]=w}
  }
 }
 const packed=new Uint8Array(size*4)
 for(let i=0;i<size;i++){packed[i*4]=255*h[i];packed[i*4+1]=255*tone[i];packed[i*4+2]=255*edge[i];packed[i*4+3]=255}
 const tex=new T.DataTexture(packed,n,n,T.RGBAFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}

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
  attr[k]=within?Math.min(6,trail(x,z),1.65*manorSpur(x,z)):6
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
 const gravel=gravelTile(T)
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,frame)
  s.uniforms.pathGravel={value:gravel}
  s.vertexShader='attribute vec3 weave; varying vec3 bed; varying vec3 lawn; varying vec3 turf;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   bed=weave;lawn=position;turf=normal;
  `)
  s.fragmentShader=air+'\nuniform sampler2D pathGravel; varying vec3 bed; varying vec3 lawn; varying vec3 turf;\n'+s.fragmentShader
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   vec2 field=lawn.xz;
   float fine=rough(field*4.8+2.2);
   float fleck=rough(field*38.);
   float cloud=mist(field*.14+.34*dn(field*.06).xy);
   float tuft=rough(field*1.03);
   float leafPatch=smoothstep(.19,.74,cloud+.26*tuft-.11);
   float ochre=smoothstep(.43,.73,rough(field*.078+33.2)+cloud*.22-.1);
   vec3 green=mix(vec3(.053,.108,.025),vec3(.255,.368,.087),leafPatch);
   green=mix(green,vec3(.35,.357,.089),ochre*.43);
   green*=.78+.23*tuft+.2*fine+.04*fleck;
   vec3 dune=mix(vec3(.23,.148,.082),vec3(.59,.443,.276),.38*cloud+.38*tuft+.24*fine);
   float centerline=bed.x+(tuft-.5)*.31+(fine-.5)*.27+.09*fleck;
   float trailMask=1.-smoothstep(.91,1.45,centerline);
   vec2 stoneUv=field*.44;
   vec3 gravelBits=texture2D(pathGravel,stoneUv).rgb;
   float closeness=1.-smoothstep(9.,29.,distance(lawn,cameraPosition));
   float pebble=smoothstep(.035,.25,gravelBits.r);
   float grains=smoothstep(.54,.88,.34*fine+.66*fleck);
   vec3 stone=mix(vec3(.26,.19,.125),vec3(.82,.71,.52),gravelBits.g*.85+.02);
   dune*=.78+.29*fine+.13*fleck+.18*grains;
   dune*=1.-.19*gravelBits.b*(1.-pebble)*closeness;
   dune=mix(dune,stone,pebble*closeness*.62);
   vec3 ground=mix(green,dune,trailMask*.97);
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
   float p0=gravelBits.r;
   vec2 relief=vec2(texture2D(pathGravel,stoneUv+vec2(.004,0.)).r-p0,
                    texture2D(pathGravel,stoneUv+vec2(0.,.004)).r-p0);
   vec2 detail=bumps*.067-relief*trailMask*closeness*.77;
   normal=normalize(normal+mat3(viewMatrix)*vec3(detail.x,0.,detail.y));
  `)
 }
 const obj=new T.Mesh(geo,mat)
 obj.name='庄园小径 · 细砾、溪岸与花田';obj.receiveShadow=true;obj.renderOrder=1;scene.add(obj)
 env.terrain=obj
}

