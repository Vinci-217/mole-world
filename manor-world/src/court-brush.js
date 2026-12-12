// Low-overhead painterly modelling tools. Quads and strips are collected by
// material, not by object, so hundreds of panes can share one draw call.
import {sheet,terrainMaterial} from './geometry.js'
export const tau=2*Math.PI
const {sin,cos,sqrt,hypot,PI}=Math
export function brush(e,name,kind='stone'){
 const {T}=e
 const colors=new Map()
 function dye(c){if(typeof c!=='string')return c;if(!colors.has(c))colors.set(c,new T.Color(c));return colors.get(c)}
 const coat=kind==='lit'?new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}):
 terrainMaterial(e,'court '+kind,
  `vec2 uv=vSite.xz+vec2(.54,-.29)*vSite.y;
  vec3 a=texture2D(uMottle,uv*.025).rgb;
  vec3 b=texture2D(uMottle,vec2(vSite.x+vSite.z*.53,vSite.y)*vec2(.067,.137)+a.xy*.005).bgr;
  float strokes=floor((a.b+b.r+.33*a.r)*6.)/6.-1.16;
  diffuseColor.rgb*=vec3(1.)+strokes*vec3(${kind==='leaf'?'.34,.28,.24':'.13,.125,.106'})+vec3(a.g-.5)*.05;`)
 const s=sheet(e,name,coat)
 function v(p,c,k=1){return s.v(...p,dye(c),k)}
 function tri(a,b,c,col,k=1){s.tri(v(a,col,k),v(b,col,k),v(c,col,k))}
 function face(a,b,c,d,col,k=1,j=k){s.quad(v(a,col,k),v(b,col,k),v(c,col,j),v(d,col,j))}
 function bar(x,y,z,w,h,d,col,a=0){
  let q=cos(a),r=sin(a),corners=[]
  for(const [i,j] of [[1,1],[-1,1],[-1,-1],[1,-1]]){
   const px=x+(w*q*i+d*r*j)*.5,pz=z+(d*q*j-w*r*i)*.5
   corners.push([[px,y-h*.5,pz],[px,y+h*.5,pz]])
  }
  for(let i=0;i<4;i++){
   const [a,b]=corners[i],[c,d]=corners[(i+1)%4]
   face(a,c,d,b,col,.86,1.025)
  }
  face(...corners.map(p=>p[1]),col,1.07)
  face(...corners.map(p=>p[0]),col,.76)
 }
 function rod(a,b,r,col,n=7,r2=r){
  const dir=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
  const u=new T.Vector3(Math.abs(dir.y)>.95?1:0,Math.abs(dir.y)>.95?0:1,0).cross(dir).normalize(),w=new T.Vector3().crossVectors(u,dir)
  const points=(i,p,s)=>{
   const x=cos(tau*i/n)*s,y=sin(tau*i/n)*s
   return [p[0]+x*u.x+y*w.x,p[1]+x*u.y+y*w.y,p[2]+x*u.z+y*w.z]
  }
  for(let i=0;i<n;i++){
   const ap=points(i,a,r),bp=points(i,b,r2),aq=points(i+1,a,r),bq=points(i+1,b,r2)
   face(ap,aq,bq,bp,col,.88,1.06)
   if(i>0&&i+1<n){tri(points(0,a,r),aq,ap,col);tri(points(0,b,r2),bp,bq,col)}
  }
 }
 function loft(x,y,z,profile,n=22,phase=0){
  for(let k=1;k<profile.length;k++){
   const [h,r]=profile[k-1],[h2,r2,col,c=1]=profile[k]
   const at=(i,rs,hs)=>[x+sin(i*tau/n+phase)*rs,y+hs,z+cos(i*tau/n+phase)*rs]
   for(let i=0;i<n;i++){
    const m=typeof col==='function'?col(i):col
    face(at(i,r,h),at(i+1,r,h),at(i+1,r2,h2),at(i,r2,h2),m,c*.93,c*1.07)
   }
  }
 }
 function cyl(x,y,z,r,h,col,n=16,rt=r){
  loft(x,y,z,[[0,.001],[0,r,col],[h,rt,col],[h,.001,col]],n)
 }
 function globe(x,y,z,w,h,d,col,n=9,m=6){
  const at=(i,j)=>{
   const a=i*tau/n,b=PI*(j/m-.5)
   return [x+w*sin(a)*cos(b),y+h*sin(b),z+d*cos(a)*cos(b)]
  }
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
   face(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),col,.61+j*.57/m,.61+(j+1)*.57/m)
  }
 }
 function arc(x,y,z,r,t,col,limit=2*PI,n=22,rot=0){
  const at=(i,rad)=>[x+cos(rot+limit*i/n)*rad,y+sin(rot+limit*i/n)*rad,z]
  for(let i=0;i<n;i++)face(at(i,r),at(i+1,r),at(i+1,r-t),at(i,r-t),col)
 }
 function arch(x,y,z,w,h,col,n=14){
  const r=w/2,t=y+h-r,o=[x,t,z]
  face([x-r,y,z],[x+r,y,z],[x+r,t,z],[x-r,t,z],col,.74,1.05)
  for(let i=0;i<n;i++){const a=PI*i/n,b=PI*(i+1)/n;tri(o,[x+r*cos(a),t+r*sin(a),z],[x+r*cos(b),t+r*sin(b),z],col,1.05)}
 }
 function crystal(x,y,z,rx,ry,col){
  const f=[x,y,z+rx*.46];let pts=[[x-rx,y,z],[x,y+ry,z],[x+rx,y,z],[x,y-ry,z]]
  pts.forEach((p,i)=>tri(f,p,pts[(i+1)%4],col,1.23-i*.13))
 }
 function done(cast=true,receive=true,parent=e.scene){return s.finish(cast,receive,parent)}
 return {bar,rod,cyl,loft,arc,globe,face,tri,arch,crystal,dye,done}
}
