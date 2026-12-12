import {brush,tau} from './court-brush.js'
const {PI,sin,cos,sqrt,abs,max,hypot}=Math
const umber='#6f3d31',tan='#a5653c',moss='#3e7439',gold='#f6ba49',teal='#295764',ivory='#f8e2a9'
export function parterre(e){
 const {T,scene,ground,seeded,mobile,block,trailDistance}=e
 const r=seeded(7221),pick=a=>a[Math.floor(r()*a.length)],dev=()=>r()-.5
 const paint=brush(e,'Spread of the limes · leaf & blossom','leaf'),cut=brush(e,'Copper garden · posts, trunks and coping')
 const light=brush(e,'Wick and seeds','lit'),ink=paint.dye
 const {rod,cyl,loft,bar,globe,crystal}=cut
 // Clusters have their own deep masses, then progressively finer slashes
 // gather on the upper surface. The centre and underside stay cool.
 function leaflet(x,y,z,w,h,angle,tilt,col,k=1){
  const a=w*sin(angle),b=w*cos(angle),d=h*sin(tilt),f=h*cos(tilt),dx=f*cos(angle),dz=-f*sin(angle)
  const o=[x,y,z],p=[x+dx*.51-a,y+d*.57+w*.22,z+dz*.51-b]
  const q=[x+dx*.51+a,y+d*.57-w*.25,z+dz*.51+b],t=[x+dx,y+d,z+dz]
  paint.tri(o,p,t,col,k);paint.tri(o,t,q,col,k*.79)
 }
 function tuft(x,y,z,w,h,d,colors,count){
  const n=count>35?8:6,a0=r()*tau
  const rows=[]
  for(let j=0;j<=4;j++){
   let row=[],b=(j*.25-.5)*PI
   for(let i=0;i<n;i++){
    const a=i*tau/n+a0+j*.17,u=1+dev()*.29
    row.push([x+w*cos(a)*cos(b)*u,y+sin(b)*h*(.95+.11*r()),z+d*sin(a)*cos(b)*u])
   }
   rows.push(row)
  }
  for(let j=1;j<=4;j++)for(let i=0;i<n;i++){
   const a=rows[j-1],b=rows[j],k=(i+1)%n
   paint.face(a[i],a[k],b[k],b[i],colors[j-1],.69+r()*.16,.97+r()*.13)
  }
  for(let i=0;i<count;i++){
   const a=r()*tau,b=(r()-.43)*2.34,s=.99+r()*.14
   const dx=x+cos(a)*cos(b)*w*s,dz=z+sin(a)*cos(b)*d*s,dy=y+h*sin(b)*s
   const col=colors[Math.max(0,Math.min(4,Math.floor(2.18+1.48*sin(b)+dev()*2.3)))]
   const len=max(.085,w*(.119+r()*.184))
   for(let k=0;k<3;k++){
    const t=a+k*1.32+dev()*.65
    leaflet(dx,dy,dz,len*.335,len,t,.09+b*.45+dev()*1.28,col,.85+r()*.53)
   }
  }
 }
 const grove=[
 ['#16464c','#156255','#347c3d','#83ae32','#d5e844'],
 ['#194556','#115e48','#34823e','#69ae32','#b9db34'],
 ['#28505c','#28654a','#458639','#8abf47','#e4eb46']]
 function lime(x,z,w,h,near=false){
  const y=ground(x,z),x1=x+w*dev()*.75,top=y+h*.77
  const root=[x,y-.27,z],bend=[x1,y+.44*h,z+.41*dev()]
  rod(root,bend,.17*w,umber,10,.097*w)
  const c=pick(grove)
  for(let i=0;i<5;i++){
   const a=tau*i/5+dev()*.49
   rod([x+.375*w*cos(a),y-.1,z+.345*w*sin(a)],[x+.17*(x1-x),y+.79,z],w*.048,tan,5,.111*w)
   const u=i===0?0:1
   const p=[x1+cos(a)*w*u*.51,top+h*.19*(1-u)+dev()*.26*h,z+sin(a)*w*u*.51]
   const m=[p[0]*.65+bend[0]*.35,.44*p[1]+bend[1]*.56,p[2]*.65+bend[2]*.35]
   rod(bend,m,.099*w,umber,7,.067*w)
   rod(m,p,.067*w,tan,6,.024*w)
   const s=(.47+.181*r())*w
   tuft(...p,s,.79*s,s*.97,c,near?(mobile?110:163):(mobile?21:42))
   if(near)tuft(p[0]+w*.21*cos(a),p[1]-.176*h,p[2]+w*.245*sin(a),s*.54,s*.45,s*.65,c,56)
  }
  if(abs(x)<16&&z<22&&z>-10.3)block(x,z,.2*w+.32)
 }
 for(let i=0;i<39;i++){
  const a=i*tau/39
  const x=25*sin(a),z=5+cos(a)*25
  lime(x,z<-7?-36:z,3.3+r()*2.67,7.5+r()*5)
 }
 for(let s of [-1,1]){
  for(let i=0;i<6;i++)lime(s*(16.+dev()*1.5),-5.7+i*4.32,2.81+r()*1.58,6.1+r()*2.84)
  lime(7.31*s,10.6+(s>0?-.75:.6),3.44,8.79+s*.62,true)
  lime(11.33*s,2.46,3.32,6.54,true)
  lime(4.85*s,16.24,2.47,6.63,true)
  lime(7.09*s,21.92,4.92,7.13)
  lime(17.76*s,-8.65,3.29,6.57)
 }
 const sprigs=['#236140','#458f29','#75ad2b','#b7d845','#d1e441']
 const blossoms=[['#c83435','#ff4557','#ffa499'],['#f78324','#ffb733','#fff486'],['#be4662','#e7356a','#ffadbe'],['#aa8ee3','#beb4fa','#fffbf2']]
 function flowers(x,y,z,n,w,d,choice=null){
  const t=choice||pick(blossoms)
  for(let i=0;i<n;i++){
   const ang=r()*tau,f=sqrt(r()),u=x+sin(ang)*w*f,v=z+cos(ang)*d*f
   const h=.21+r()*.29
   for(let k=0;k<4;k++)leaflet(u,y,v,.046+r()*.029,h*.92,r()*tau,.58+r()*.79,pick(sprigs),1.12)
   const k=y+h,a=.074+r()*.055
   if(i%3===0)continue
   for(let j=0;j<5;j++){
    const b=j*tau/5,w=a*(1.18+.2*r())
    const m=[u+cos(b)*a*.60,k+.03,v+sin(b)*a*.56]
    const p=[u+cos(b+.5)*a,k+.066,v+sin(b+.5)*a]
    const q=[u+cos(b-.5)*a,k+.074,v+sin(b-.5)*a]
    const tip=[u+w*cos(b),k+.091,v+sin(b)*w]
    paint.face([u,k-.023,v],q,tip,p,t[j%2],.88,1.32)
    paint.tri(q,tip,p,t[2],1.15)
   }
   light.globe(u,k+.037,v,a*.31,a*.42,a*.32,'#ffdf6b',5,3)
  }
 }
 function lantern(x,z,h){
  const y=ground(x,z)
  block(x,z,.457)
  loft(x,y,z,[[0,.33],[.15,.34,teal],[.24,.205,teal],[.29,.218,gold],[.82,.134,teal],[.92,.149,gold],[h,.077,teal],[h+.12,.287,gold],[h+.19,.32,teal]],8)
  const b=y+h+.17
  light.cyl(x,b,z,.216,.475,'#ffdd8c',6,.290)
  light.cyl(x,b+.033,z,.23,.373,'#fff7bb',6,.29)
  for(let i=0;i<6;i++){
   const a=i*tau/6
   rod([x+.23*sin(a),b,z+.23*cos(a)],[x+.31*sin(a),b+.51,z+.31*cos(a)],.025,teal,5)
  }
  loft(x,b,z,[[.47,.29],[.508,.363,gold],[.59,.336,teal],[.825,.085,'#397379'],[.96,.045,gold]],6)
  globe(x,b+.983,z,.092,.113,.092,gold,6,5)
 }
 for(let s of [-1,1]){
  for(let i=0;i<8;i++){
   const z=9.52+1.55*i,y=ground(2.96*s,z)
   bar(s*2.357,y+.127,z,.31,.271,1.55,'#ceb58c')
   bar(s*2.357,y+.278,z,.367,.093,1.554,ivory)
   bar(s*2.98,y+.21,z,.994,.42,1.55,'#514734')
   flowers(s*2.96,y+.361,z,mobile?21:37,.56,.82,blossoms[[0,2,1,0,3,1,0,2][i]])
   tuft(s*3.89,y+.51,z,.83,.61,1.06,pick(grove),24)
  }
  for(let i=0;i<20;i++){
   const a=(i/19)*1.96-.40
   const x=s*(5.1+1.3*r())*cos(a),z=4+(5.61+r())*sin(a)
   if(trailDistance(x,z)>2.71)flowers(x,ground(x,z)+.09,z,16,.75,.62)
  }
  for(let [x,z,h] of [[2.54,14.18,1.68],[2.53,8.89,1.57],[7.62,3.12,1.48],[5.88,-6.35,1.53],[13.53,-6.15,1.72],[2.97,-11.04,2.17]])lantern(x*s,z,h)
  for(let i=0;i<18;i++){
   const x=s*(10.6+6*r()),z=1+19*r()
   tuft(x,ground(x,z)+.34,z,1.24,.63,.97,pick(grove),16)
  }
  for(let i=0;i<106;i++){
   const x=s*(2.3+13.54*r()),z=-5+25*r()
   if(trailDistance(x,z)<2.84)continue
   const y=ground(x,z)+.032
   for(let j=0;j<8;j++)leaflet(x+.5*dev(),y,z+.5*dev(),.029,.095+r()*.19,r()*tau,.59+r()*.89,pick(sprigs))
   if(i%4===0)flowers(x,y,z,5,.53,.4,blossoms[3])
  }
  for(let j=0;j<5;j++){
   const x=s*(4.98+j*.895),z=-10.95
   tuft(x,.71,z,.91,.78,.8,pick(grove),22)
   flowers(x,.22,z+.71,15,.69,.45)
  }
 }
 // Drum of fragrant groundcover around the fountain.
 for(let i=0;i<29;i++){
  const a=i*tau/29,x=sin(a)*2.91,z=-5.86+cos(a)*2.91
  flowers(x,.14,z,mobile?7:11,.42,.29,i%3===0?blossoms[2]:blossoms[3])
 }
 // Lanterns and silk banners announce the distinct side doors.
 for(const s of [-1,1]){
  const x=10.5*s,z=-8.67
  const tone=s<0?'#1c8889':'#c74b26'
  cut.arch(x,.04,z-.87,3.87,4.39,'#3d3146')
  cut.arch(x,.06,z-.834,3.71,4.28,tone)
  cut.arch(x,.14,z-.795,3.46,4.13,s<0?'#13435b':'#772e24')
  for(let i=0;i<22;i++){const px=dev()*2.8,py=.37+r()*2.73
   if(abs(px)<1&&py<1.8)continue
   light.crystal(x+px,py,z-.76,.044,.073,'#ffdb87')
  }
  for(const j of [-1,1]){
   const X=x+j*2.13
   bar(X,2.05,z+.072,.36,2.02,.08,tone)
   crystal(X,2.25,z+.13,.12,.23,gold)
   flowers(X,.3,z+.31,28,.55,.44,blossoms[s<0?3:1])
  }
 }
 // Festival bunting traces an outer arc over the two side gardens.
 for(const side of [-1,1]){
  for(let j=0;j<2;j++){
   const at=t=>{
    const x=(j?6.83+7.2*t:4.88+3.34*t)*side,z=j?10.26-14*t:16.6-5.33*t
    return [x,4.89-.45*j-.55*t-1.14*sin(t*PI),z]
   }
   for(let i=0;i<15;i++){
    const a=at(i/15),b=at((i+1)/15),c=at((i+.48)/15);c[1]-=.36+r()*.28
    rod(a,b,.018,umber,5)
    cut.tri(a,b,c,['#ef4c49','#ffe153','#1ea8a8','#ffd595'][i%4])
   }
  }
 }
 // Spun motes move in and out of the light, never in screen space.
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffef98}),mobile?58:103)
 const spots=Array.from({length:sparks.count},()=>[dev()*30,3.92*r()+.36,-9+29*r(),r()*tau,.012+r()*.016])
 const m=new T.Matrix4();sparks.frustumCulled=false;scene.add(sparks)
 paint.done();cut.done();light.done(false,false)
 return t=>{
  for(let i=0;i<spots.length;i++){
   const [x,y,z,p,k]=spots[i],s=k*(.52+.47*cos(t*2+p))
   m.makeScale(s,s*1.73,s*.72).setPosition(x+.26*sin(t*.41+p),y+.41*sin(p+t*.6),z+.46*cos(t*.25+p));sparks.setMatrixAt(i,m)
  }
  sparks.instanceMatrix.needsUpdate=true
 }
}
