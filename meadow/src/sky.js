// A looping cloud atlas. Bake the fractional octaves once; the shader can
// read density, local slopes and finer cirrus at different wind speeds.
// Keeping them in world space also makes the creek reflection line up.
import * as T from 'three'
export function weather(){
 const n=384,cloud=new Float32Array(n*n),grain=new Uint8Array(n*n*4)
 let seed=11383
 const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const lattice=new Float32Array(256*256).map(rnd)
 const mix=(a,b,t)=>a+t*(b-a),s=t=>t*t*(3-2*t)
 function value(x,y,l){
  let a=x*l+2*l,b=y*l+2*l
  let X=(a|0)%l,Y=(b|0)%l,i=(X+1)%l,j=(Y+1)%l
  const u=s(a%1),v=s(b%1)
  return mix(mix(lattice[X+256*Y],lattice[i+256*Y],u),mix(lattice[X+256*j],lattice[i+256*j],u),v)
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i/n,y=j/n
  const u=x+.09*value(x,y,4)+.019*value(y,x,16),v=y+.084*value(y,x,4)+.017*value(x,y,16)
  let f=.39*value(u,v,6)+.27*value(v,u,12)+.175*value(u,v,24)+.098*value(v,u,48)+.045*value(u,v,96)+.022*value(v,u,192)
  const k=i+j*n
  cloud[k]=f
  grain[k*4]=Math.round(f*255)
  grain[k*4+3]=Math.round(255*(.46*value(x,y,13)+.32*value(y,x,37)+.16*value(x,y,75)+.06*rnd()))
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=i+j*n
  const diff=(a,b)=>Math.max(0,Math.min(255,128+Math.round((a-b)*548)))
  grain[k*4+1]=diff(cloud[(i+3)%n+j*n],cloud[(i+n-3)%n+j*n])
  grain[k*4+2]=diff(cloud[i+(j+3)%n*n],cloud[i+(j+n-3)%n*n])
 }
 const tex=new T.DataTexture(grain,n,n,T.RGBAFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return {value:tex}
}

export const skyVertex=`
varying vec3 dir;
void main(){dir=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`
export const skyFragment=`
uniform vec3 zenith,horizon,source;
uniform float t,night,dusk;
uniform sampler2D weather;
varying vec3 dir;
float hash(vec2 p){vec3 b=fract(p.xyx*.1031);b+=dot(b,b.yzx+33.33);return fract((b.x+b.y)*b.z);}
void main(){
 vec3 d=normalize(dir);
 float y=max(0.,d.y),sun=max(0.,dot(d,source));
 float h=1.-exp(-4.12*pow(y,.986));
 vec3 c=mix(horizon,zenith,h);
 vec2 flow=vec2(.00081,.00032)*t;
 vec2 uv=(d.xz/(y+.23))*.147+flow+vec2(.218,.432);
 vec4 field=texture2D(weather,uv);
 float scud=texture2D(weather,uv*2.33-flow*1.5).a;
 float curtain=texture2D(weather,uv*vec2(.94,2.02)-flow*.45).r;
 float v=field.r+.082*(scud-.5);
 float cloud=smoothstep(.536,.607,v)*smoothstep(.023,.205,y);
 float scallop=dot(field.gb-.5,normalize(source.xz))*.62;
 float edge=1.-smoothstep(.561,.689,v);
 float key=clamp(.55*edge+.32+scallop*.69+.40*(scud-.5),0.,1.);
 vec3 white=mix(vec3(1.06,1.014,.894),vec3(1.32,.72,.322),dusk);
 vec3 base=mix(vec3(.394,.657,.824),vec3(.404,.293,.37),dusk);
 base=mix(base,vec3(.019,.051,.115),night);
 white=mix(white,vec3(.091,.171,.301),night);
 vec3 puff=mix(base,white,key);
 float solar=length(d-source);
 vec3 air=mix(vec3(1.,.786,.424),vec3(1.,.406,.099),dusk);
 air=mix(air,vec3(.137,.299,.58),night);
 float noon=pow(sun,33.),rim=pow(sun,430.);
 float silk=smoothstep(.51,.75,curtain+.116*(scud-.5))*smoothstep(.045,.27,y);
 c=mix(c,white,silk*.29);
 if(night>.01){
   vec2 stars=d.xz/(y+.38)*103.;float sparkle=hash(floor(stars));
   float w=length(fract(stars)-.5);
   float star=(1.-smoothstep(.0,.15,w))+.136*(1.-smoothstep(.0,.41,w));
   c+=night*step(.974,sparkle)*star*(.72+.24*sin(t*1.2+1200.*sparkle));
   c+=night*vec3(.032,.047,.073)*smoothstep(.28,.73,scud)*exp(-22.*pow(abs(d.x+.64*d.z-.7*d.y),2.));
 }
 c=mix(c,puff+air*(.1+.48*edge)*noon,cloud*(.934-.28*noon));
 c+=air*((.26+.37*dusk)*noon+.39*rim+.19*pow(sun,1200.))*(1.-cloud*.45);
 float disk=1.-smoothstep(.029,.033,solar);
 float maria=texture2D(weather,(d.xy-source.xy)*4.4).r;
 vec3 star=mix(vec3(2.76,2.31,1.50),vec3(.833,.967,1.157)*(.82+.35*maria),night);
 c=mix(c,star,disk*(1.-.24*cloud));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`
