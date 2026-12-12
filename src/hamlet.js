// The cottages sit well beyond walking range. Pitch, eaves, lit dormers,
// chimney pots and a garden wall are modelled in one static mesh.
import {air,outColor} from './common.js'
import {profile} from './atmosphere.js'
export function village(env){
 const {T,land,scene,frame}=env,p=[],c=[],windowLight=[],index=[]
 function level(x,z){
  const d=Math.hypot(x,z),a=Math.atan2(x,-z)
  let u=0,v=1
  for(let i=0;i<10;i++){
   const m=(u+v)*.5
   if(profile(a,0,m)[0]<d)u=m;else v=m
  }
  return Math.max(land(x,z),profile(a,0,u)[1])
 }
 function house(x,z,yaw,size,paint,roof,high){
  const y=level(x,z),cs=Math.cos(yaw),sn=Math.sin(yaw)
  function polygon(color,list,lit=false){
   const id=p.length/3,tint=new T.Color(color)
   for(const [u,h,v] of list){
    p.push(x+size*(u*cs+v*sn),y+h*size,z+size*(v*cs-u*sn))
    const f=h<.2?.56:1
    c.push(tint.r*f,tint.g*f,tint.b*f);windowLight.push(lit?1:0)
   }
   for(let i=1;i<list.length-1;i++)index.push(id,id+i,id+i+1)
  }
  function box(u,h,v,w,dy,b,color){
   const a=u-w*.5,z0=v-b*.5,r=u+w*.5,z1=v+b*.5,t=h+dy
   polygon(color,[[a,h,z1],[r,h,z1],[r,t,z1],[a,t,z1]])
   polygon(color,[[r,h,z0],[a,h,z0],[a,t,z0],[r,t,z0]])
   polygon(color,[[r,h,z1],[r,h,z0],[r,t,z0],[r,t,z1]])
   polygon(color,[[a,h,z0],[a,h,z1],[a,t,z1],[a,t,z0]])
   polygon(color,[[a,t,z1],[r,t,z1],[r,t,z0],[a,t,z0]])
  }
  function windowBox(u,h,w,b,lit){
   box(u,h-.085,2.94,w+.29,b+.17,.22,0x414a45)
   polygon(0x243d47,[[u-w/2,h,3.06],[u+w/2,h,3.06],[u+w/2,h+b,3.06],[u-w/2,h+b,3.06]],lit)
   box(u,h-.15,3.01,w+.44,.11,.31,0xffe7be)
   box(u,h,3.06,.06,b,.04,0xfbe5b9)
  }
  const t=high?5.22:3.46
  box(0,-3,0,8.4,t+3,5.9,paint)
  box(0,-1.87,0,8.53,2.05,6.02,0x968370)
  for(const side of [-1,1]){
   const base=side*4.2
   polygon(paint,[[base,t,-2.95],[base,t,2.95],[base,t+2.9,0]])
   polygon(roof,[[-4.48,t+2.94,0],[-4.48,t-.26,side*3.37],[4.48,t-.26,side*3.37],[4.48,t+2.94,0]])
   box(0,t-.4,side*3.29,9.03,.17,.23,0x524539)
   box(side*4.08,-.31,2.96,.22,t+.1,.13,0xc2ab95)
   windowBox(side*2.48,.91,.96,1.22,side>0||high)
   if(high)windowBox(side*2.48,3.28,.96,1.14,side<0)
  }
  box(0,-.38,2.99,1.34,2.7,.17,0x69543a)
  box(0,t+2.91,0,9,.18,.24,0xc09165)
  box(2.9,t+1.45,.62,.78,2.27,.7,0x9e5f43)
  box(2.9,t+3.63,.62,.99,.26,.91,0xd4b394)
  if(high)windowBox(0,3.3,.92,1.1,false)
 }
 house(41.4,-76.1,-.32,.89,0xf2dcb3,0xc06036,true)
 house(50.2,-73.55,-.97,.89,0xd9b586,0x486777,false)
 house(53.4,-83.7,-.22,.71,0xefd7a3,0x974b2d,true)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 g.setAttribute('windowLight',new T.Float32BufferAttribute(windowLight,1));g.setIndex(index);g.computeVertexNormals()
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:frame,side:T.DoubleSide,vertexColors:true,
  vertexShader:air+`
   attribute float windowLight;
   varying vec3 tint;
   void main(){
    float fill=.45+.34*normal.y;
    float key=max(0.,dot(normal,sunDir));
    vec3 ink=color*(fill*zenith*lum.x+(key+.175)*sunColor*lum.y);
    vec3 warm=vec3(2.,.97,.14)*moonFlux*windowLight;
    tint=horizon(ink,position)+warm;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }
  `,
  fragmentShader:`
   varying vec3 tint;
   void main(){
    gl_FragColor=vec4(tint,1.);
    `+outColor+`
   }
  `
 }))
 m.name='春谷 · 山坡农舍';m.renderOrder=1;scene.add(m)
}
