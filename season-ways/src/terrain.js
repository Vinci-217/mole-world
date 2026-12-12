import {lerp,clamp,smooth,span} from './layout.js'
import {sheet,grainTexture,terrainMaterial} from './geometry.js'
const {cos,sin,abs,min,max,hypot,PI,exp}=Math
const tau=2*PI
function plateau(e){
 const {T,ground,streamCenter,streamWidth,trailDistance,barriers,mobile}=e
 const mat=terrainMaterial(e,'Moss and schist',`
 vec2 e0=vSite.xz+vSite.y*vec2(.11,-.45);
 vec4 palette=texture2D(uMottle,e0*.023);
 vec4 chip=texture2D(uMottle,e0*vec2(.147,.266));
 vec4 vein=texture2D(uMottle,(e0+.09*palette.xy)*.053);
 float lichen=.46*palette.x+.29*vein.b+.25*chip.r;
 float fleck=smoothstep(.66,.84,chip.x*.72+palette.y*.28);
 diffuseColor.rgb*=.78+.31*lichen+.11*vein.y;
 diffuseColor.rgb+=vec3(.041,.023,.009)*fleck;
 diffuseColor.rgb+=vec3(.013,.013,.009)*smoothstep(.62,.72,lichen);
 `)
 const land=sheet(e,'Basin  ·  wet limestone and moss',mat)
 const axis=(at,n1,n2,n3)=> {
  let r=[],x=0
  for(let i=0;i<n1;i++)r.push(x+=at)
  for(let i=0;i<n2;i++)r.push(x+=at*1.8)
  for(let i=0;i<n3;i++)r.push(x+=.82+i*.3)
  return [...r.map(x=>-x).reverse(),0,...r]
 }
 const xs=mobile?axis(.31,37,25,17):axis(.226,49,42,17)
 const zs=mobile?axis(.29,94,12,17):axis(.237,118,14,17)
 const ochre=new T.Color('#ad6a35'),moss=new T.Color('#596239'),cedar=new T.Color('#473330')
 const earth=new T.Color('#775144'),stream=new T.Color('#60525c'),clay=new T.Color('#885743')
 const olive=new T.Color('#847128'),deep=new T.Color('#232e38'),c=new T.Color()
 const shade=barriers.filter(b=>b.r>.28&&b.r<3)
 const cols=xs.length
 for(let j=0;j<zs.length;j++)for(let i=0;i<cols;i++){
  const x=xs[i],z=zs[j],y=ground(x,z),d=trailDistance(x,z)
  const bank=abs(z-streamCenter(x))-streamWidth(x)
  const seams=.5+.18*sin(x*.47+z*.67)+.16*cos(x*1.61-z*.82)+.14*sin(z*.76-x*1.87)
  const detail=sin(z*4.5+.78*sin(3.37*x))*sin(x*5.4-z*4.82)
  const blend=clamp(.27+.68*seams+.09*detail)
  c.copy(cedar).lerp(moss,smooth(.08,.92,seams)).lerp(olive,.46*blend)
  c.lerp(ochre,.74*(1-smooth(1.3,2.74,d+.18*detail)))
  c.lerp(earth,.95*(1-smooth(1,1.81,d+.13*detail)))
  c.lerp(clay,.51*(1-smooth(.49,1.45,d+.3*detail)))
  c.lerp(stream,1-smooth(.15,.83,bank)).lerp(deep,1-smooth(-.65,.23,bank))
  let k=.86+.21*seams+.08*detail
  for(const b of shade){
   const a=abs(x-b.x)
   if(a>2.2*b.r+.3)continue
   const h=hypot(a,z-b.z)
   k*=.41+.59*smooth(.6*b.r,2.2*b.r+.34,h)
  }
  const n=land.v(x,y,z,c,k)
  if(i&&j)land.quad(n-cols-1,n-1,n,n-cols)
 }
 land.finish()
}

// The slate is cut to fit its neighbours, not scaled copies of one rock.
// Half-plane clipping produces worn, interlocking cells on irregular courses.
function clipped(poly,cx,cz,qx,qz){
 const a=qx-cx,b=qz-cz,c=(qx+cx)*a*.5+(qz+cz)*b*.5
 let p=poly[poly.length-1],dp=p[0]*a+p[1]*b-c,out=[]
 for(const q of poly){
  let dq=q[0]*a+q[1]*b-c
  if((dq<0)!==(dp<0)){
   const u=dp/(dp-dq);out.push([lerp(p[0],q[0],u),lerp(p[1],q[1],u)])
  }
  if(dq<=0)out.push(q)
  p=q;dp=dq
 }
 return out
}
function slate(e){
 const {T,ground,trailX,sidePath,seeded}=e,rand=seeded(83310)
 const mat=terrainMaterial(e,'Lacquered rain',`
 vec2 q=vSite.xz+vec2(.17,.67)*vSite.y;
 vec4 strata=texture2D(uMottle,q*vec2(.021,.039));
 vec4 chip=texture2D(uMottle,(q+.046*strata.xy)*vec2(.089,.231));
 vec4 grit=texture2D(uMottle,q*vec2(.41,.61));
 float cloud=.49*strata.z+.27*chip.g+.24*grit.b;
 float pores=smoothstep(.68,.89,chip.a*.59+grit.r*.41);
 diffuseColor.rgb*=.74+.49*cloud-.17*pores+.12*grit.g;
 float puddle=smoothstep(.312,.66,.46*strata.y+.23*strata.w+.21*chip.a+.1*grit.r);
 diffuseColor.rgb*=1.-.17*puddle;`,`
 vec3 nWorld=inverseTransformDirection(normal,viewMatrix);
 vec3 V=normalize(cameraPosition-vSite);
 vec3 ray=normalize(vec3(.42,.35,-.85));
 float lamp=clamp(2.55*reflectedLight.directDiffuse.r/max(.06,diffuseColor.r),0.,1.);
 float plane=smoothstep(.49,.97,nWorld.y);
 // Sky sheen remains in shadow; a narrow, broken echo of the sun is visible
 // only in gaps in the canopy. Both follow the eye instead of the viewport.
 vec2 drift=(chip.yx-.5)*.21+(grit.gb-.5)*.082;
 vec3 damp=normalize(mix(nWorld,vec3(drift.x,1.,drift.y),.51));
 float glint=pow(max(0.,dot(reflect(-V,damp),ray)),17.);
 float glint2=pow(max(0.,dot(reflect(-V,damp),ray)),92.);
 float f=pow(1.-clamp(dot(V,damp),.0,1.),2.);
 float ribbon=.36+.64*smoothstep(.28,.77,strata.y*.67+chip.a*.33);
 outgoingLight+=vec3(.097,.123,.167)*f*plane*(.16+.78*puddle)*ribbon;
 outgoingLight+=vec3(1.5,.84,.33)*plane*lamp*(.42*glint+.81*glint2)*(.25+puddle)*ribbon;
 `)
 const stones=sheet(e,'Slate walk  ·  broken highlights',mat)
 const palette=['#ac9491','#9f8f8e','#ac9d95','#aaa0a0','#948898','#b89e90','#93878c','#b9a592'].map(s=>new T.Color(s))
 const cells=[]
 function cell(x,z,poly,edge){
  const count=poly.length
  if(count<3)return
  const base=palette[Math.floor(rand()*palette.length)].clone().multiplyScalar(.71+.11*cos(x*1.6+z*.82))
  if(edge)base.multiplyScalar(.57+rand()*.27)
  const width=.924-rand()*.073-(edge?rand()*.25:0)
  const y=.024+rand()*.026-(edge?.018:0)
  const h=ground(x,z),gx=(ground(x+.14,z)-ground(x-.14,z))/.28,gz=(ground(x,z+.14)-ground(x,z-.14))/.28
  const cy=h+y
  const c=stones.v(x,cy,z,base,1)
  const trim=[]
  for(let j=0;j<count;j++){
   const p=poly[j],q=poly[(j+1)%count],s=poly[(j+count-1)%count]
   for(const nb of [s,q]){
    const trimFactor=.05+.135*rand()
    trim.push([lerp(p[0],nb[0],trimFactor),lerp(p[1],nb[1],trimFactor)])
   }
  }
  const n=trim.length,top=[],lip=[],foot=[]
  const inside=.836+rand()*.065
  for(const [px,pz] of trim){
   const dx=(px-x)*width,dz=(pz-z)*width
   const gy=ground(x+dx,z+dz),dy=lerp(h+dx*gx+gz*dz,gy,.61)-h
   const shade=.91+.11*rand(),chip=.005+rand()*.012
   const bevel=inside-.055*rand(),k=1-.018*rand()
   top.push(stones.v(x+dx*bevel,cy+dy*bevel-chip*.7,z+dz*bevel,base,shade))
   lip.push(stones.v(x+dx*k,cy+dy-chip-.017,z+dz*k,base,shade*.74))
   foot.push(stones.v(x+dx,min(gy-.025,cy+dy-.125),z+dz,base,.31))
  }
  for(let j=0;j<n;j++){
   const m=(j+1)%n
   stones.tri(c,top[m],top[j])
   stones.quad(top[j],top[m],lip[m],lip[j])
   stones.quad(lip[j],lip[m],foot[m],foot[j])
  }
  cells.push({x,z,y,poly:trim,width})
 }
 function lane(length,width,z0,xz,secondary=false){
  const strip=[]
  let d=.3
  while(d<length){
   let n=secondary?2:rand()<.25?4:3,delta=width/n
   for(let j=0;j<n;j++){
    const u=(j+.5)*delta-width*.5+(rand()-.5)*delta*.65
    const v=d+(rand()-.5)*.33
    strip.push({u,v,edge:j===0||j===n-1})
   }
   d+=secondary?.54+rand()*.23:.58+rand()*.32
  }
  for(const {u,v,edge} of strip){
   if(edge&&rand()<.214&&v>1.2)continue
   const a=-width*.5+rand()*.24+.13*sin(v*.67),b=width*.5-rand()*.21+.12*sin(v*1.32)
   let p=[[a,0],[b,0],[b,length],[a,length]]
   for(const other of strip){
    if((u===other.u&&v===other.v)||abs(other.v-v)>2.18)continue
    p=clipped(p,u,v,other.u,other.v)
    if(!p.length)break
   }
   if(!p.length)continue
   const [x,z]=xz(u,v)
   // Local coordinates can flip in the northbound strip.
   const world=p.map(([a,b])=>xz(a,b))
   if(z0<0)world.reverse()
   cell(x,z,world,edge)
  }
 }
 lane(23.55,3.02,1,(u,v)=>[trailX(span+v)+u,span+v])
 lane(24.4,2.89,-1,(u,v)=>[trailX(-span-v)+u,-span-v])
 lane(9.31,1.79,1,(u,v)=>[-1.73-v,sidePath(-1.73-v)+u])
 stones.finish()
 // Fallen leaves can rest on actual stone crowns instead of floating at a
 // uniform height over the whole path.
 e.stoneHeight=(x,z)=>{
  let hit=0
  for(const cell of cells) {
   if(abs(cell.x-x)>1.55||abs(cell.z-z)>1.28)continue
   const p=cell.poly
   const u=(x-cell.x)/cell.width+cell.x,v=(z-cell.z)/cell.width+cell.z
   let a=p[p.length-1],inside=true
   for(const b of p){
    if((b[0]-a[0])*(v-a[1])-(b[1]-a[1])*(u-a[0])<0){inside=false;break}
    a=b
   }
   if(inside){hit=cell.y;break}
  }
  return hit
 }
}
function crags(e){
 const {T,ground,trailDistance,streamCenter,streamWidth,block,seeded,mobile}=e
 const rand=seeded(5952)
 const mat=terrainMaterial(e,'River granite',`
 vec2 plane=vSite.xz+vSite.y*vec2(.47,.94);
 vec4 grains=texture2D(uMottle,plane*.041);
 vec4 flakes=texture2D(uMottle,plane*vec2(.15,.35));
 float mossPatch=smoothstep(.52,.76,.54*grains.y+.31*grains.b+.15*flakes.x);
 diffuseColor.rgb*=.71+.36*grains.a+.21*flakes.r;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.113,.136,.028),.38*mossPatch);`)
 const rock=sheet(e,'Flint  ·  river and verge',mat)
 const colors=['#847581','#755964','#544751','#736560','#84705e','#645158','#6c6470'].map(h=>new T.Color(h))
 const moss=new T.Color('#829043')
 function boulder(x,z,r,ry,bank=false){
  if(trailDistance(x,z)<r+1.86||abs(x)<2.85&&abs(z)<5.15||hypot(x+8,z-4.6)<r+1.68)return
  const y=ground(x,z),a=rand()*tau,rx=.73+rand()*.58,rz=.68+rand()*.45
  if(bank&&y+ry<.02)return
  const base=colors[Math.floor(rand()*colors.length)],n=r>.21?7+Math.floor(rand()*5):6
  const top=base.clone().lerp(moss,rand()**3*.67)
  const tl=rand()*.21-.105
  const apex=rock.v(x+r*.14,y+ry,z,top,1.09)
  const crown=[],hip=[],root=[]
  for(let j=0;j<n;j++){
   const theta=tau*(j+rand()*.39)/n,signal=r*(.76+rand()*.32)
   const dx=cos(theta)*signal*rx,dz=sin(theta)*signal*rz
   const u=dx*cos(a)-dz*sin(a),v=dz*cos(a)+dx*sin(a)
   const shrink=.46+rand()*.31,tilt=cos(theta)*tl
   crown.push(rock.v(x+u*shrink+r*.1,y+ry*(.79+tilt+.165*rand()),z+v*shrink,top,.86+.12*rand()))
   hip.push(rock.v(x+u,y+ry*(.16+.3*rand()+tilt),z+v,base,.64+.34*rand()))
   root.push(rock.v(x+u*.93,min(y-ry*.62,ground(x+u,z+v)-.07),z+v*.93,base,.24))
  }
  for(let j=0;j<n;j++){
   const k=(j+1)%n;rock.tri(apex,crown[k],crown[j]);rock.quad(crown[j],crown[k],hip[k],hip[j]);rock.quad(hip[j],hip[k],root[k],root[j])
  }
  if(ry>.46)block(x,z,r*.81+.25)
 }
 for(let i=0;i<124;i++){
  const x=rand()*57-28.5,z=streamCenter(x)+(i%2?1:-1)*(streamWidth(x)+rand()*1.14-.74)
  const r=.18+.88*rand()**2
  boulder(x,z,r,r*(.58+rand()*.43),true)
  for(let j=0;j<3;j++){const r2=.048+rand()*.26;boulder(x+(rand()-.5)*2.4,z+(rand()-.5)*1.73,r2,r2*.85,true)}
 }
 for(let i=0;i<106;i++){
  const x=rand()*48-24,z=rand()*57-28.5,r=.22+rand()**1.6*1.2
  if(abs(z)<4.79)continue
  boulder(x,z,r,r*(.43+.48*rand()))
  for(let j=0;j<3;j++){const r2=.15+rand()*.39;boulder(x+(rand()-.5)*r*3.7,z+(rand()-.5)*r*3.2,r2,r2*.75)}
 }
 rock.finish(true)
}
export function terrain(e){
 e.grain=grainTexture(e)
 crags(e)
 plateau(e)
 slate(e)
}
