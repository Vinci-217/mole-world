import {deposits} from './patina.js'
// Little indexed tool for terrain, its ground cover and small props. A single
// material can cover thousands of hand-shaped pieces without one mesh per leaf.
export function sheet({T,scene},name,mat){
 const pos=[],colors=[],idx=[],norm=[]
 function v(x,y,z,c,k=1,n){
  if(n)norm.push(...n)
  colors.push(c.r*k,c.g*k,c.b*k)
  return pos.push(x,y,z)/3-1
 }
 function tri(a,b,c){idx.push(a,b,c)}
 function quad(a,b,c,d){idx.push(a,b,c,a,c,d)}
 function finish(cast=false,receive=true,parent=scene){
  if(!idx.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(idx)
  if(norm.length===pos.length)g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  else g.computeVertexNormals()
  const o=new T.Mesh(g,mat)
  o.name=name;o.castShadow=cast;o.receiveShadow=receive;parent.add(o)
  return o
 }
 return {v,tri,quad,finish}
}
export function grainTexture({T,seeded}){
 const n=256,r=seeded(533),data=new Uint8Array(n*n*4)
 for(let i=0;i<data.length;i++)data[i]=Math.floor(r()*255)
 const t=new T.DataTexture(data,n,n,T.RGBAFormat)
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true
 return t
}
export function terrainMaterial(env,id,ink,light=''){
 const {T,grain}=env,{uDeposit}=deposits(env)
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 m.name=id
 m.customProgramCacheKey=()=>id
 m.onBeforeCompile=s=>{
  s.uniforms.uMottle={value:grain};s.uniforms.uDeposit=uDeposit
  s.vertexShader='varying vec3 vSite;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSite = position;')
  s.fragmentShader='varying vec3 vSite; uniform sampler2D uMottle,uDeposit;\n'+s.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\n'+ink)
   .replace('#include <opaque_fragment>',light+'\n#include <opaque_fragment>')
 }
 return m
}
