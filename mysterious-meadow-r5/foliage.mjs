// Paint lattice in UV metres. A dab contains a curved midrib, pointed tip,
// asymmetric shoulders and an umber underside. Red is tonal variation;
// green is the low-frequency interlock; blue is the highlight edge.
export function leafDabs(T){
 const n=512,out=new Uint8Array(n*n*4),a=new Float32Array(n*n),b=new Float32Array(n*n),c=new Float32Array(n*n);
 let seed=82068057;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const {sin,cos,abs,max,min,floor}=Math;
 // Retain only one field per scale. Later strokes cover what lay beneath.
 function stroke(canvas,x,y,angle,L,W,amount,curl,rim){
  const X=cos(angle),Y=sin(angle),r=Math.ceil(L+W+1);
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
   const u=(i*X+j*Y)/L;
   if(u< -1||u>1)continue;
   const v=(j*X-i*Y)/W+curl*(u*u-.35);
   const d=1-abs(v)-u*u*(1+u*.076);
   if(d<0)continue;
   const id=((x+i+n)%n)+((y+j+n)%n)*n,alpha=min(1,d*W*.81);
   const tone=amount+v*.105-.087*u+.079*(1-min(1,abs(v)*6));
   canvas[id]+=(tone-canvas[id])*alpha;
   if(rim)c[id]+=(.08+.71*max(0,.69-d)*max(0,1-.74*v)-c[id])*alpha;
  }
 }
 a.fill(.5);b.fill(.5);c.fill(.13);
 for(let j=0;j<3550;j++){
  const x=floor(random()*n),y=floor(random()*n),h=sin(x*.02454-y*.01227)+.64*sin(x*.01227+y*.036815+1.72);
  const L=5.92+6.63*random(),W=(.37+.29*random())*L;
  stroke(a,x,y,h*.6+2.3*random()-.85,L,W,.16+.71*random(),.83*random()-.43,true);
 }
 for(let j=0;j<4900;j++){
  const x=floor(random()*n),y=floor(random()*n);
  const angle=.37*sin(x*.036815)+.59*sin(x*.01227+y*.02454)+1.52*random()-.68;
  const L=5.42+6.45*random();
  stroke(b,x,y,angle,L,L*(.143+.15*random()),.11+.81*random(),.85*random()-.31,false);
 }
 for(let j=0;j<n*n;j++){
  out[j*4]=max(0,min(255,a[j]*255));out[j*4+1]=max(0,min(255,b[j]*255));
  out[j*4+2]=max(0,min(255,c[j]*255));out[j*4+3]=255;
 }
 const tex=new T.DataTexture(out,n,n,T.RGBAFormat,T.UnsignedByteType);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter;
 tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 return tex;
}
