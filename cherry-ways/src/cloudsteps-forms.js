// A small batch modeller. Flat stone cuts, turned metal and profile sweeps
// share one buffer for each finish, including their little chamfers.
export const TAU=Math.PI*2
const {sin,cos,abs,max,min}=Math
export function modeller(T,parent){
 const v=(...p)=>new T.Vector3(...p),co=x=>x?.isColor?x:new T.Color(x)
 const arr=p=>p.isVector3?p:v(...p)
 const meshes=[]
 function batch(name,material){
  const vertices=[],normals=[],colors=[],indices=[]
  const point=(p,n,c,k=1)=>{
   colors.push(c.r*k,c.g*k,c.b*k);normals.push(n.x,n.y,n.z)
   return vertices.push(p.x,p.y,p.z)/3-1
  }
  const face=(row,col,gain=1)=>{
   const pts=row.map(arr),c=co(col)
   const n=pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize()
   const vertices=pts.map(p=>point(p,n,c,gain))
   for(let j=2;j<pts.length;j++)indices.push(vertices[0],vertices[j-1],vertices[j])
  }
  const quad=(a,b,c,d,col,k=1)=>face([a,b,c,d],col,k)
  const band=(a,b)=>{
   const n=a.length
   for(let j=0;j<n;j++){
    const k=(j+1)%n
    indices.push(a[j],a[k],b[k],a[j],b[k],b[j])
   }
  }
  function tube(path,r,color,n=6){
   if(path.length<2)return
   const c=co(color),ps=path.map(arr)
   let prev=null,up=v(0,1,0)
   for(let i=0;i<ps.length;i++){
    const p=ps[i],d=ps[min(ps.length-1,i+1)].clone().sub(ps[max(0,i-1)]).normalize()
    if(abs(up.dot(d))>.97)up=abs(d.z)<.94?v(0,0,1):v(0,1,0)
    const side=up.clone().cross(d).normalize();up=d.clone().cross(side).normalize()
    const radius=typeof r==='number'?r:r[i],ring=[]
    for(let j=0;j<n;j++){
     const t=j*TAU/n
     const normal=side.clone().multiplyScalar(cos(t)).addScaledVector(up,sin(t))
     ring.push(point(p.clone().addScaledVector(normal,radius),normal,c))
    }
    if(prev)band(prev,ring)
    prev=ring
   }
  }
  function lathe(x,y,z,profile,color,n=12){
   const c=co(color)
   let prev
   // Sweep clockwise viewed from above. Sharp breaks remain visible as
   // little catches of light rather than turning every edge into plastic.
   for(let k=0;k<profile.length-1;k++){
    const [a,r,t=1]=profile[k],[b,s]=profile[k+1]
    const lower=[],upper=[]
    for(let j=0;j<n;j++){
     const ang=TAU*j/n,dx=cos(ang),dz=-sin(ang)
     const normal=v(dx*(b-a),r-s,dz*(b-a)).normalize()
     lower.push(point(v(x+dx*r,y+a,z+dz*r),normal,c,t))
     upper.push(point(v(x+dx*s,y+b,z+dz*s),normal,c,t))
    }
    band(lower,upper);prev=upper
   }
  }
  function cap(x,y,z,r,col,n=12){
   const a=[]
   for(let i=0;i<n;i++)a.push([x+r*cos(TAU*i/n),y,z-r*sin(TAU*i/n)])
   face(a,col)
  }
  function circle(x,y,z,r,b,c,n=32){
   tube(Array.from({length:n+1},(_,i)=>[x+r*cos(i*TAU/n),y,z+r*sin(i*TAU/n)]),b,c,6)
  }
  function finish(shadow=true,receive=true){
   if(!indices.length)return
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
   geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   geo.setIndex(indices);geo.computeBoundingSphere()
   const mesh=new T.Mesh(geo,material)
   mesh.castShadow=shadow;mesh.receiveShadow=receive;mesh.name=name
   parent.add(mesh);meshes.push(mesh)
   return mesh
  }
  return {face,quad,tube,lathe,cap,circle,finish}
 }
 return {v,co,batch,meshes}
}
