// Indexed batches, supporting both flat-carved facets and smooth bent
// surfaces. Timber, metalwork and eaves cost one draw each, not one per rib.
export const tau=Math.PI*2
const {cos,sin}=Math
export function ink(env,name,mat){
 const {T,scene}=env,V=T.Vector3,positions=[],colors=[],indices=[],uv=[]
 const cache=new Map()
 const v=(x,y,z)=>new V(x,y,z)
 function tint(c){
  if(c.isColor)return c
  if(!cache.has(c))cache.set(c,new T.Color(c))
  return cache.get(c)
 }
 function pt(p,c,k=1,u=0,w=0){
  const col=tint(c)
  colors.push(col.r*k,col.g*k,col.b*k);uv.push(u,w)
  return positions.push(p.x,p.y,p.z)/3-1
 }
 function tri(i,j,k){indices.push(i,j,k)}
 function quad(i,j,k,l){indices.push(i,j,k,i,k,l)}
 function face(a,b,c,d,color,k=1,s=1,t=1){
  quad(pt(a,color,k,0,0),pt(b,color,k,s,0),pt(c,color,k,s,t),pt(d,color,k,0,t))
 }
 // A beam may slope, bridge a skew join, or run along a curved roof.
 function bar(a,b,w,h,c,k=1){
  const axis=b.clone().sub(a),L=axis.length()
  if(L<1e-6)return
  const left=v(0,1,0)
  if(Math.abs(axis.y/L)>.99)left.set(1,0,0)
  left.cross(axis).normalize()
  const top=axis.clone().cross(left).normalize()
  left.multiplyScalar(w*.5);top.multiplyScalar(h*.5)
  const at=(base,r,s)=>base.clone().addScaledVector(left,r).addScaledVector(top,s)
  const rings=[a,b].map(o=>[at(o,-1,-1),at(o,1,-1),at(o,1,1),at(o,-1,1)])
  const [f,g]=rings
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   face(f[i],f[j],g[j],g[i],c,k*(i===0?.64:i===2?1:.83),i%2?h:w,L)
  }
  face(f[3],f[2],f[1],f[0],c,.77*k,w,h)
  face(g[0],g[1],g[2],g[3],c,.82*k,w,h)
 }
 function sweep(path,radius,color,sides=8,startAngle=0,closed=true){
  let u
  const rings=[]
  for(let j=0;j<path.length;j++){
   const center=path[j],q=path[Math.min(path.length-1,j+1)].clone().sub(path[Math.max(0,j-1)]).normalize()
   if(!u)u=Math.abs(q.y)<.97?v(0,1,0):v(1,0,0)
   const b=q.clone().cross(u).normalize()
   u=b.clone().cross(q).normalize()
   const r=Array.isArray(radius)?radius[j]:radius
   const ring=[]
   for(let i=0;i<sides;i++){
    const angle=startAngle+tau*i/sides
    const p=center.clone().addScaledVector(u,r*cos(angle)).addScaledVector(b,r*sin(angle))
    ring.push(pt(p,color,.96+.04*cos(2*angle),i/sides,j/path.length))
   }
   rings.push(ring)
   if(j){
    const prev=rings[j-1]
    for(let i=0;i<sides;i++){
     const k=(i+1)%sides;quad(prev[i],prev[k],ring[k],ring[i])
    }
   }
  }
  if(closed){
   const f=rings[0],g=rings.at(-1)
   for(let i=1;i<sides-1;i++){
    tri(f[0],f[i+1],f[i]);tri(g[0],g[i],g[i+1])
   }
  }
 }
 function turn(x,y,z,profile,c,n=10){sweep(profile.map(p=>v(x,y+p[0],z)),profile.map(p=>p[1]),c,n)}
 function finish(cast=true,receive=true){
  if(!indices.length)return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const obj=new T.Mesh(geo,mat||new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
  obj.castShadow=cast;obj.receiveShadow=receive
  obj.name=name;scene.add(obj)
  return obj
 }
 return {v,tint,pt,tri,quad,face,bar,sweep,turn,finish,material:mat}
}
