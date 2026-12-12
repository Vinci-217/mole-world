// Water plants, adapted from the first source's lake() lily clusters.
// Individual petal cups and split leaves are real geometry, not a decal.
import {random} from './layout.js'

export function init({T,scene,river,breadth,mobile,reduced}){
 const rng=random(365428), tau=Math.PI*2
 const plants=[]
 // Leave most water untouched. Small islands line the near shallows and
 // leave the open ribbon of sun to the right of the bridge.
 for(const [x,f,n] of [[-5.48,.69,8],[-1.95,.76,7],[1.28,.75,6],[5.7,.7,6],[-16.7,.65,5]]){
  for(let i=0;i<(mobile?Math.floor(n*.7):n);i++){
   const z=x+(rng()-.5)*1.73
   const b=river(z)+breadth(z)*(f+(rng()-.5)*.18)
   if(Math.abs(z+9)<2.5)continue
   plants.push({x:z,z:b,scale:.68+rng()*.92,a:rng()*tau,bob:rng()*tau,flower:i===0||i===4})
  }
 }
 const position=[],colors=[],faces=[]
 const leafInk=new T.Color(0x234c39),leafLit=new T.Color(0x81ae64),line=new T.Color(0xb4c399)
 function geometry(ps,c,is){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(ps,3))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(is);g.computeVertexNormals()
  return g
 }
 function mesh(g,count,label,roughness){
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness,metalness:0})
  const o=new T.InstancedMesh(g,m,count);o.frustumCulled=false
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.name=label;scene.add(o);return o
 }
 const radial=40,rings=5
 for(let q=0;q<=rings;q++)for(let j=0;j<=radial;j++){
  const a=.16+j/radial*(tau-.32),t=q/rings
  const r=t*(.29+.015*Math.sin(a*6)+.012*Math.sin(a*11))
  const x=Math.cos(a)*r,z=Math.sin(a)*r
  position.push(x,.014*(1-t)*Math.sin(a*2)+.024*(t*t)*Math.cos(a+.6),z)
  const c=leafInk.clone().lerp(leafLit,.21+.41*t+.13*Math.cos(a+.8))
  if(j%5===0)c.lerp(line,.08*Math.sin(t*Math.PI))
  colors.push(c.r,c.g,c.b)
  if(q>0&&j>0){const k=q*(radial+1)+j;faces.push(k-radial-2,k,k-radial-1,k-radial-2,k-1,k)}
 }
 const leafMesh=mesh(geometry(position,colors,faces),plants.length,'浅滩 · 浮叶',.83)
 const ps=[],cs=[],is=[],nr=8,nc=7
 const pale=new T.Color(0xfff1d4),warm=new T.Color(0xffdfb1),shadow=new T.Color(0xc3b5cf)
 for(let j=0;j<11;j++){
  const a=j*tau/11+.17*Math.sin(j*2.1),inner=j>=7,l=inner?.099:.164,base=ps.length/3
  for(let i=0;i<=nr;i++)for(let k=0;k<=nc;k++){
   const t=i/nr,w=k/nc*2-1
   const v=w*.052*(.09+.91*Math.sin(Math.PI*t)**.67)*(inner?.69:1.)
   const x=.01+l*t,y=.026+.089*t*t+.019*Math.cos(w*1.2)*Math.sin(t*2.8)+(inner?.014*t:0)
   ps.push(Math.cos(a)*x-Math.sin(a)*v,y,Math.sin(a)*x+Math.cos(a)*v)
   const col=shadow.clone().lerp(warm,.09+.36*Math.sin(t*2.08)).lerp(pale,.35+.51*t-.13*Math.abs(w))
   cs.push(col.r,col.g,col.b)
   if(i&&k){const p=base+i*(nc+1)+k;is.push(p-nc-2,p,p-nc-1,p-nc-2,p-1,p)}
  }
 }
 const blossoms=plants.filter(p=>p.flower)
 const head=mesh(geometry(ps,cs,is),blossoms.length,'浅滩 · 睡莲',.79)
 const stamen=new T.SphereGeometry(.035,9,6)
 const centerMesh=new T.InstancedMesh(stamen,new T.MeshStandardMaterial({color:0xd78b50,roughness:.79}),blossoms.length)
 centerMesh.name='浅滩 · 暖色花蕊';centerMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);centerMesh.frustumCulled=false;scene.add(centerMesh)
 const q=new T.Object3D()
 function update({t}){
  const time=reduced?1.4:t
  let j=0
  for(const [i,p] of plants.entries()){
   const bob=Math.sin(time*.67+p.bob),lean=Math.sin(time*.84+p.bob*1.6)
   q.position.set(p.x+.062*Math.sin(time*.31+p.bob),.046+.008*bob,p.z+.027*lean)
   q.rotation.set(.028*bob,p.a+.068*lean,.03*lean)
   q.scale.setScalar(p.scale)
   q.updateMatrix();leafMesh.setMatrixAt(i,q.matrix)
   if(!p.flower)continue
   q.position.y+=.024+.034*p.scale;q.position.x-=.043*p.scale
   q.updateMatrix();head.setMatrixAt(j,q.matrix)
   q.position.y+=.039*p.scale;q.scale.set(p.scale,p.scale*.59,p.scale)
   q.updateMatrix();centerMesh.setMatrixAt(j++,q.matrix)
  }
  for(const m of [leafMesh,head,centerMesh])m.instanceMatrix.needsUpdate=true
 }
 update({t:0})
 return update
}
