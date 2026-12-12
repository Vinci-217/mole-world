// Pigment laid in short overlapping passes of a palette knife. A stroke
// points across the bank, scoops inward, then curls up at its trailing lip.
// RG : tangent slope of the two faces, B : load of orange, A : dry film.
// Store *linear* data, not colour: the distant mip levels average the
// slopes to zero, so a moving viewpoint never samples single-pixel sparks.
import {clamp} from './layout.js'
const {sin,cos,abs,max,floor,ceil}=Math
export function knifeGround({T,seeded,mobile}){
 const n=mobile?448:720,r=seeded(53076)
 // A tiny lookup table keeps the initial lay-in cheap on a phone.
 const wave=Float32Array.from({length:1024},(_,i)=>sin(i*Math.PI/512))
 const s0=a=>wave[(a*162.97466173)&1023]
 const paint=new Uint8Array(4*n*n).fill(128)
 function stroke(x,z,w,h,angle,load,depth){
  const c=cos(angle),s=sin(angle),rx=ceil(1.25*w*abs(c)+1.56*h*abs(s)),rz=ceil(1.25*w*abs(s)+1.56*h*abs(c))
  const lift=.29+.48*r(),worn=.12+.37*r(),juice=.76+.38*r(),roll=(r()-.5)*.67
  const flip=r()<.24?-1:1
  const tint=.31+.49*r(),tongue=r()*.41-.17
  const pitch=(r()-.5)*.38
  const a0=4*r(),a1=9*r(),a2=6*r()
  const sideWidth=.82+.36*r()
  const scratch=.74+.24*r(),knee=.45+.19*r()
  const unitX=c/w,unitZ=s/w,rowX=-s/h,rowZ=c/h
  for(let j=-rz;j<=rz;j++){
   const to=(((z+j+n)%n)*n)<<2
   let u=j*unitZ-rx*unitX,v=j*rowZ-rx*rowX
   for(let i=-rx;i<=rx;i++,u+=unitX,v+=rowX){
    if(abs(u)>1.13||abs(v)>1.49)continue
    // Taper to a chipped corner rather than a repeated elliptical stamp.
    const curl=u*u*lift-.19+roll*u
    const d=v-curl*flip
    if(abs(d)>1.21)continue
    const slub=.069*s0(15*u+3*v+a0)+.041*s0(29*u+a1)+.048*s0(11*u-7*d+a2)
    const edge=1.-max(abs(d)*sideWidth+.18*abs(u),abs(u)+.36*abs(d+u*.17))+slub
    if(edge<0)continue
    const lip=max(0,1.-edge*4.53)
    const flank=clamp((d-tongue)*1.62,-1,1)
    const stria=.053*s0(30*d+6.9*u+a1)+.035*s0(46*d-9*u+a0)
    const slope=pitch+.23*flank+lip*.49*flank+stria
    const slopeX=.23*u-slope*(2.*lift*u+roll)*flip+.22*lip*u
    const value=clamp((tint+.11*u-worn*lip*.29+stria*.47+slub*.46)*depth)
    const k=to+(((x+i+n)%n)<<2)
    const rough=flank<-.27&&edge<.29?lip*(.94+3*slub):0
    const scuff=(abs(d+u*.13)>knee&&stria>.052)?(stria-.052)*2.44:0
    paint[k]=clamp(.5+.56*(c*slopeX-s*slope))*255
    paint[k+1]=clamp(.5+.56*(s*slopeX+c*slope))*255
    paint[k+2]=clamp(load*juice+rough*.23+scuff+.22*slub)*255
    paint[k+3]=clamp((value+rough*.27+scuff)*scratch)*255
   }
  }
 }
 for(const [count,length,thickness] of [[322,.047,.78],[1051,.026,1.05],[2048,.012,1.12],[2240,.0056,1.07]]){
  for(let i=0;i<count;i++){
   const x=floor(n*r()),z=floor(n*r()),w=n*length*(.49+.79*r())
   const angle=(r()-.5)*1.91+.42*cos(12*z/n-7*x/n)
   stroke(x,z,w,w*(.27+.53*r()),angle,.09+.83*r(),thickness)
  }
 }
 const atlas=new T.DataTexture(paint,n,n,T.RGBAFormat)
 atlas.wrapS=atlas.wrapT=T.RepeatWrapping
 atlas.minFilter=T.LinearMipmapLinearFilter;atlas.magFilter=T.LinearFilter
 atlas.generateMipmaps=true;atlas.anisotropy=mobile?2:6;atlas.needsUpdate=true
 atlas.name='秋坡 · 刮刀与翻边'
 return atlas
}
