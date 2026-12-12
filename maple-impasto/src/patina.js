// Palette-knife relief is a stamped surface, not a grain pass over a frame.
// The four channels are two relief slopes, a pigment ID and deposited paint.
// Every stamp is cut once with a seeded gesture. Its leading edge catches
// light, its trailing end scrapes away the previous colour in falling teeth.
const {sin,cos,abs,sqrt,min,max,round,floor,ceil}=Math
const clamp=x=>max(0,min(1,x)),TAU=Math.PI*2

function mill({T,seeded,mobile}){
 const n=mobile?512:768
 const rand=seeded(580811),N=n*n
 const ridges=new Float32Array(N),stain=new Float32Array(N),load=new Float32Array(N)
 const pixels=new Uint8Array(N*4)
 stain.fill(.47);ridges.fill(.16);load.fill(.41)
 for(const [number,size,pressure] of [[434,.059,.91],[1226,.032,.93],[1828,.014,.72]]){
  for(let k=0;k<number;k++){
   const a=rand(),b=rand()
   const x=a*n,y=b*n
   const r=n*size*(.44+.74*rand()),h=r*(.26+rand()*.46)
   const angle=.36*sin(TAU*(a+2*b))+.38*cos(TAU*(a*2-b))+.89*(rand()-.5)+(rand()<.083?1.44:0)
   const cx=cos(angle),cy=sin(angle),broad=ceil(abs(cx*r)*1.15+abs(cy*h)*1.33)
   const high=ceil(abs(cy*r)*1.15+abs(cx*h)*1.33)
   const flow=.38+.6*rand(),tilt=(rand()-.5)*.41
   const tooth=.38+.31*rand(),pinch=.09+.42*rand(),cut=rand()*.36-.12
   const phase=rand()*TAU,swirl=(rand()-.5)*.28,shade=.028+.943*rand()
   const lay=pressure*(.76+.24*rand())
   for(let j=floor(y-high);j<y+high;j++) {
    const row=((n+j)%n)*n,yy=j-y
    let u=((floor(x-broad)-x)*cx+yy*cy)/r
    let v=(yy*cx-(floor(x-broad)-x)*cy)/h
    for(let i=floor(x-broad);i<x+broad;i++,u+=cx/r,v-=cy/h){
     if(abs(u)>1.19||abs(v)>1.26)continue
     const q=v+swirl*(2.1*u*u-.72)
     const spine=abs(q)-.051*sin(5.8*u+phase)
     const end=1.-abs(u+q*tilt)-(.53-.42*u)*q*q*tooth-pinch*max(0,u-.46)
     const near=1.-spine+cut*u
     if(min(end,near)<0)continue
     const fibres=sin(21.*q+phase+u*1.4)*.5+sin(13.*q+.83*u)*.42
     const border=min(end+.054*fibres,near*.67+.024*fibres)
     if(border<=0)continue
     const edge=clamp(border*min(29,r*.96))
     const height=flow*(.35+.41*(1.-u*u)+.064*fibres+.23*(1.-q*q))
     const rim=clamp(1.-abs(near-.12)*5.1)+clamp(1.-abs(end-.079)*9.8)*.54
     const at=row+(i+n)%n,weight=edge*lay
     const old=ridges[at]
     const fresh=.08+height+.21*rim+.19*max(0.,-q)
     ridges[at]=old+(fresh-old)*weight
     stain[at]+=weight*(shade+.047*fibres+.065*rim-stain[at])
     load[at]+=weight*(.26+.47*height+.37*rim-load[at])
    }
   }
  }
 }
 const set=(i,f)=>pixels[i]=round(255*clamp(f))
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=x+y*n,j=4*i
  const dx=ridges[(x+n-1)%n+y*n]-ridges[(x+1)%n+y*n]
  const dy=ridges[x+((y+n-1)%n)*n]-ridges[x+((y+1)%n)*n]
  set(j,.5+dx*.93);set(j+1,.5+dy*.93)
  set(j+2,stain[i]);set(j+3,load[i])
 }
 const t=new T.DataTexture(pixels,n,n,T.RGBAFormat)
 t.name='Blade relief · pressed ridges in linseed oil'
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
 t.anisotropy=mobile?1:2;t.needsUpdate=true
 return t
}
export function deposits(e){
 if(!e.paintDeposit)e.paintDeposit={uDeposit:{value:mill(e)}}
 return e.paintDeposit
}

// Reconstruct the visible surface at its true metric depth. Close horizontal
// strokes spread along a bank, vertical strokes on wood. Block any contribution
// across a silhouette or a distant plane. No history, pixel hash or frame seed.
export const patina=`
 uniform sampler2D uDeposit;
 vec3 paintTrace(vec3 c,vec2 uv,vec3 forward,float metres){
  vec3 hit=world[3].xyz+metres*forward;
  vec3 vx=dFdx(hit),vy=dFdy(hit);
  float stepMax=max(length(vx),length(vy));
  vec3 normal=cross(vx,vy);
  normal*=inversesqrt(max(1e-21,dot(normal,normal)));
  vec3 triplane=normal*normal;
  triplane*=triplane;
  triplane/=max(.001,dot(triplane,vec3(1.)));
  vec4 ceiling=texture2D(uDeposit,vec2(hit.x*.198,hit.z*.148)+hit.y*.018);
  vec4 face=texture2D(uDeposit,vec2(hit.y*.234,-hit.x*.284)+hit.z*.033);
  vec4 flank=texture2D(uDeposit,vec2(hit.y*.233,hit.z*.271)-hit.x*.031);
  vec4 imp=triplane.y*ceiling+triplane.z*face+triplane.x*flank;
  float relief=dot(imp.rg-.5,vec2(-.62,-.83));
  float clean=1.-smoothstep(.029,.136,stepMax);
  float luma=dot(c,vec3(.2126,.7152,.0722));
  float solids=smoothstep(.003,.051,luma)*(1.-smoothstep(.51,.93,luma));
  float juice=clean*solids*(1.-smoothstep(11.,32.,metres));
  float raised=smoothstep(.076,.37,relief)*smoothstep(.32,.72,imp.a);
  float sunk=smoothstep(.09,.379,-relief);
  float variation=(imp.b-.492)*.34+relief*.28-.082*sunk;
  float gold=smoothstep(.02,.381,c.r);
  vec3 shade=mix(vec3(.06,.058,.146),vec3(.247,.127,.039),gold);
  vec3 glaze=c*(1.+variation)+shade*raised*(.34+.57*imp.b);
  return mix(c,glaze,juice);
 }
`
