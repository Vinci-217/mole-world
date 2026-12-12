import {studio,halos,trees} from './neighbor-paint.js'
import {clamp,smooth} from './layout.js'
const {PI,hypot,sin,cos,sqrt,abs,max,min,pow}=Math, tau=2*PI
const gold=0xf6a740, plum=0x492749,red=0xb53235,teal=0x29717d,ink=0x2f2545,light=0xffecac,wood=0x72412e,ginger=0xc96b36
// The street opens around the guild clock. All light pools are fixed to the
// dusk masonry; the whole avenue is shaded in a handful of colour batches.
export function bazaar(e){
 const {scene,T,ground}=e,r=e.seeded(480)
 const b=studio(e,'brick-work'), f=studio(e,'glass',false),h=studio(e,'pavers'),glints=[]
 const {box,boll,circle,stick,face}=b
 let X=0,Y=0,Z=0,A=0
 function base(x=0,y=0,z=0,angle=0){for(let painter of [b,f])painter.anchor(x,y,z,angle);X=x;Y=y;Z=z;A=angle}
 function halo(x,y,z,s,c){glints.push([X+cos(A)*x+sin(A)*z,Y+y,Z+cos(A)*z-sin(A)*x,s,c])}
 function lamp(x,y,z,s=1,i=0){
  const co=[0xff731e,0xffcb58,0xfc523e,0xffa633][i%4]
  f.boll(x,y,z,s*.265,s*.326,s*.265,co,12,7,1.53,0)
  for(let j=0;j<8;j++){
   const a=j*tau/8
   for(let k=0;k<4;k++){
    const pos=n=>[x+s*.268*cos(a)*sin(PI*n/4),y+s*.321*cos(PI*n/4),z+s*.268*sin(a)*sin(PI*n/4)]
    stick(pos(k),pos(k+1),.009*s,red,4)
   }
  }
  for(let sign of [-1,1]){
   stick([x,y+sign*s*.293,z],[x,y+sign*s*.362,z],s*.14,plum,9)
   stick([x,y+sign*s*.353,z],[x,y+sign*s*.366,z],s*.145,gold,9)
  }
  stick([x,y-s*.341,z],[x,y-s*.578,z],.023*s,red,6,.044*s)
  f.boll(x,y-s*.462,z,.054*s,.05*s,.054*s,gold,5,3)
  halo(x,y,z+.07*s,1.06*s,0xff5808)
 }
 function tower(){
  base(0,ground(0,-17),-19)
  // Stepped tea-roofed guildhall with brass star and pendulum.
  box(0,3.42,0,12.6,6.97,6.8,0xb6685a)
  for(let sign of [-1,1]){
   const u=sign*5.35
   box(u,4.12,.73,3.83,8.31,6.7,0xe9a265)
   for(let y of [1,4.45,7.77,8.05])box(u,y,.73,4.08,.18,6.91,plum)
   for(let dx of [-1.82,1.82])box(u+dx,4.11,4.09,.19,8.29,.2,wood)
   for(let y of [2.62,6.09])for(let dx of [-.728,.728]){
    box(u+dx,y,4.193,1.12,2.31,.19,plum)
    f.box(u+dx,y,4.311,.886,2.04,.069,0xf69840)
    box(u+dx,y,4.384,.074,2.11,.061,wood)
    for(let d of [-.44,.44])box(u+dx,y+d,4.385,1.02,.082,.079,wood)
    halo(u+dx,y,4.43,1.95,0xff771a)
   }
   for(let i=0;i<7;i++)box(u,8.3+.37*i,.75,4.6-i*.58,.457,7.74-i*.45,teal,0,0,1-i*.038)
   boll(u,10.93,.75,.227,.37,.227,gold)
  }
  box(0,5.14,.39,6.4,10.48,7.54,0xb74949)
  for(let s of [-1,1])for(let x of [2.814,3.214])box(s*x,5.08,4.22,.152,10.54,.276,plum)
  for(let y of [.28,4.74,5.1,10.41,10.69])box(0,y,.43,7.13,.195,8.34,plum)
  for(let y of [4.55,10.5])box(0,y,.45,7.24,.089,8.4,gold)
  box(0,1.53,4.324,3.88,3.27,.43,plum)
  stick([0,2.54,4.27],[0,2.54,4.54],1.94,plum,24)
  box(0,1.35,4.609,3.42,2.73,.15,wood)
  f.stick([0,2.42,4.565],[0,2.42,4.668],1.579,0xffb743,22)
  for(let s of [-1,1]){
   box(.803*s,1.32,4.745,1.57,2.592,.14,teal)
   for(let j of [0,1,2,3])box(.803*s,.42+j*.566,4.87,1.46,.058,.044,0x75b4ae)
   boll(.344*s,1.22,4.89,.124,.124,.14,gold)
   lamp(s*2.34,3.19,4.89,1.59,1);stick([s*2.34,4.54,4.89],[s*2.34,3.69,4.89],.035,plum)
  }
  for(let j=-3;j<=3;j++){
   const a=PI*.5+j*PI*.13
   stick([0,2.6,4.763],[1.56*cos(a),2.6+sin(a)*1.4,4.763],.043,plum)
  }
  stick([0,7.777,4.254],[0,7.777,4.643],2.54,plum,42)
  circle(0,7.777,4.63,2.394,.119,gold,50)
  f.stick([0,7.777,4.654],[0,7.777,4.698],2.23,0xffdc7d,44)
  circle(0,7.777,4.693,1.63,.038,ginger,42)
  for(let j=0;j<12;j++){
   const a=j*tau/12
   box(1.948*cos(a),7.777+1.948*sin(a),4.787,j%3?.222:.368,j%3?.078:.142,.14,plum,0,a)
  }
  for(let [a,d] of [[.846,1.82],[2.58,1.13]])box(cos(a)*d*.5,7.777+sin(a)*d*.5,4.842,d,.157,.16,plum,0,a)
  boll(0,7.777,4.944,.218,.218,.131,teal);halo(0,7.777,5.44,4.88,0xff8226)
  for(let j=0;j<12;j++){
   const y=10.88+.38*j
   stick([0,y,0],[0,y+.45,0],5.505-.43*j,j%3?0x3a6685:0x4e7390,8,5.0-.43*j)
  }
  stick([0,15.1,0],[0,16.96,0],.083,gold);boll(0,15.632,0,.414,.431,.414,gold)
  for(let i=0;i<8;i++) {
   let a=i*PI/4
   f.face([0,16.83,0],[cos(a-.34)*.342,16.83+sin(a-.34)*.342,0],[cos(a)*(i%2?.65:1),16.83+sin(a)*(i%2?.65:1),0],[cos(a+.34)*.342,16.83+sin(a+.34)*.342,0],0xffd772)
  }
  halo(0,16.86,.1,2.442,gold);base()
 }
 function shop(x,z,sgn,index){
  const t=[red,teal,0xb74b69,0xc87332,0x697f52,0x893857][index%6]
  const food=index%3
  base(x,ground(x,z),z,-sgn*PI/2)
  box(0,.525,0,4.299,1.071,2.16,wood)
  for(let i=-10;i<=10;i++)box(i*.197,.516,1.098,.184,.914,.046,0x9e4e26,0,0,.72+r()*.62)
  for(let y of [.166,.965,1.067])box(0,y,0,4.47,.113,2.32,plum)
  for(let s of [-1,1]){
   for(let q of [-.922,1.026]){box(s*2.021,1.747,q,.124,3.661,.124,wood);box(s*2.021,1.14,q,.205,.145,.205,gold)}
   stick([s*2.05,2.24,1.033],[s*2.05,3.61,0],.068,wood)
   lamp(s*1.902,2.474,1.342,.984,index)
   stick([s*1.902,2.771,1.342],[s*1.902,3.193,1.342],.026,plum)
  }
  box(0,1.969,-1.024,4.201,1.763,.103,0x632533)
  for(let y of [1.49,2.105,2.733]){
   box(0,y,-.787,4.17,.125,.613,wood)
   for(let i=0;i<7;i++){
    if((i+index+y*4)%4<.78)continue
    const x=.51*(i-3),c=[0x9ebec7,0x87aa8d,0xc36a57][(index+i)%3]
    b.boll(x,y+.236,-.716,.151,.175+.06*r(),.150,c,7,4)
    stick([x,y+.317,-.716],[x,y+.466,-.716],.074,c)
    stick([x,y+.445,-.716],[x,y+.518,-.716],.089,gold)
   }
  }
  // Scalloped stripe canopy; orange and ivory alternate around a curved sail.
  for(let i=0;i<13;i++){
   const u=-2.355+i*.363,v=u+.366,c=i%2?0xffdc93:t
   const p=(x,j)=>[x,3.899-.944*j*j,j*1.595]
   for(let j=-6;j<6;j++)face(p(u,j/6),p(v,j/6),p(v,(j+1)/6),p(u,(j+1)/6),c)
   const a=p(u,1),d=p(v,1)
   face(a,d,[v,2.731,1.59],[u,2.731,1.59],c)
   boll((u+v)*.5,2.76,1.59,.183,.146,.044,c,8,4)
  }
  for(let i=0;i<13;i++)f.boll(-2.184+.363*i,2.683,1.654,.034,.036,.036,light,6,4)
  for(let j=-1;j<=1;j++){
   const x=1.216*j
   box(x,1.179,.528,1.152,.192,1.093,ginger)
   for(let k=-1;k<=1;k++)for(let l=-1;l<=1;l++){
    const u=x+k*.345,v=.543+l*.324
    if(food===1){
     // Bakery boules cut just under the crust.
     boll(u,1.397,v,.174,.145,.17,0xffac4c,8,5)
     for(let n=-1;n<=1;n++)box(u+n*.065,1.525,v,.022,.016,.142,creamColor,0,.19*n)
    }else if(food===0){
     boll(u,1.411,v,.172,.166,.165,[0xf06724,0xffbc33,0xf8b938][j+1],8,5)
     boll(u+.02,1.576,v,.054,.022,.041,0x597431,6,3)
    }else{
     boll(u,1.421,v,.122,.184,.111,0x40958d,8,4)
     for(let i=0;i<4;i++)boll(u+.099*cos(i*1.17),1.756+r()*.123,v+.083*sin(i*1.17),.091,.107,.088,[0xf46183,0xe45137,0xffce52][j+1],6,4)
    }
   }
  }
  stick([0,3.905,0],[0,4.738,0],.041,gold);boll(0,4.172,0,.106,.12,.11,gold)
  face([0,4.717,0],[.99,4.398,.13],[0,4.161,0],null,t)
  base()
 }
 const creamColor=0xffda90
 tower()
 for(let side of [-1,1]){
  for(let j=0;j<4;j++)shop(side*5.845,11.472-6.92*j,side,(side===1?0:1)+j)
  // Shuttered merchant houses stand beyond the covered stalls.
  for(let j=-3;j<=3;j++){
   const z=j*6.19+3,h=5.8+3.34*r()
   base(side*14.39,0,z,-side*PI*.5)
   box(0,h*.47,0,6.218,h,4.13,[0x743353,0xaa5843,0x984256,0xa56547][(j+3)%4])
   for(let y of [1.02,4.1,h-.12])box(0,y,0,6.44,.21,4.46,plum)
   for(let x of [-2.918,-.985,.985,2.918]){
    box(x,h*.47,2.078,.143,h,.158,plum)
   }
   for(let dx of [-2,0,2])for(let y of [2.73,h-1.487]){
    box(dx,y,2.13,1.27,1.778,.143,ink)
    f.box(dx,y,2.228,1.04,1.439,.049,r()<.72?0xea8749:0x6f4a74)
    box(dx,y,2.276,1.1,.057,.053,plum);box(dx,y,2.294,.083,1.49,.068,plum)
   }
   for(let k of [-1,1]){
    box(k*1.64,h+.947,0,4.35,.23,5.12,0x354561,0,-k*.612)
    box(k*3.35,h-.14,0,.183,.26,5.23,plum)
   }
   b.face([-3.1,h-.16,2.092],[3.1,h-.16,2.092],[0,h+2.11,2.092],null,0x713850)
   box(1.78,h+1.287,-.57,.635,2.46,.688,wood)
  }
 }
 base()
 for(let z of [4.96,10.85,20.66]){
  const ht=z<7?7.29:6.495
  const p=t=>[t*6.86,ht+1.75*t*t+.11*sin(t*4),z+.873*t]
  for(let s of [-1,1]){
   stick([s*6.86,0,z+.873*s],p(s),.122,wood,8,.087)
   boll(...p(s),.2,.225,.2,gold)
  }
  for(let j=-28;j<28;j++)stick(p(j/28),p((j+1)/28),.023,ink,4)
  for(let j=-6;j<=6;j++){
   if(z===10.85&&j===-5)continue
   const [x,y,q]=p(j/6.98)
   if(j%2){
    const k=.79+.31*r();lamp(x,y-.46,q,k,((j+7)/2+Math.floor(z)+9)%4)
    stick([x,y,q],[x,y-.303,q],.014,ink)
   }else{
    face([x-.324,y,q],[x+.324,y,q],[x,y-.831,q+.087],null,[teal,red,gold,0xc85c77][~~(r()*4)])
   }
  }
 }
 // A lantern arch marks the approach from the pasture.
 base(0,ground(0,24),24,PI)
 for(let x of [-5.2,5.2]){
  box(x,4,0,.473,8.03,.56,plum)
  for(let y of [.25,1.33,5.3,6.25,7.9])box(x,y,0,.73,.29,.76,gold)
  boll(x,8.35,0,.44,.71,.44,ginger)
 }
 for(let q of [0,.51])box(0,6.44+q,0,12.5,.28,.43,plum)
 for(let j=-4;j<=4;j++){
  const k=(j%2===0?1.4:1)
  lamp(j*1.16,5.43-.39*cos(j*.83),0,k,j+8)
  stick([j*1.16,5.47-.39*cos(j*.83),0],[j*1.16,6.41,0],.034,wood)
 }
 base()
 for(let side of [-1,1]){
  for(let i=0;i<5;i++){
   const x=side*(9.411+.17*cos(i*4.25)),z=-13.08+7.394*i,h=3.93+1.38*r()
   trees(e,b,x,z,h,[0x624166,0x884553,0xca6339],r)
  }
  trees(e,b,side*7.823,19.091,6.26,[0x714255,0xb0464f,0x82385c],r)
  for(let i=0;i<8;i++){
    const x=side*(7.99+.39*r()),z=21.8+r()*6
    trees(e,b,x,z,3.56+2.71*r(),[0x353450,0x554066,0x72374f],r)
  }
 }
 // Warm scalloped chalk and cool slate in a fan pattern.
 for(let j=-29;j<49;j++){
  const z=j*.647
  for(let i=-14;i<15;i++){
   const x=i*1.036+(j%2)*.5,dist=hypot(x,z)
   let c=[0x6e5272,0x644a66,0x675372,0x776282][~~(4*r())]
   if(abs(abs(x)-3.725)<.462||abs(dist-4.147)<.421)c=0xac6a54
   let k=.69+.38*r()+1.9*Math.exp(-.188*(abs(x)-3.68)**2)*(.64+.36*cos(.914*(z-11.46)))+.42*Math.exp(-.4*(abs(z+12))**2)
   const a=(xx,zz)=>[xx,ground(xx,zz)+.032,zz]
   h.face(a(x-.513,z+.318),a(x+.513,z+.318),a(x+.513,z-.318),a(x-.513,z-.318),c,k)
  }
 }
 let prev
 for(let j=-36;j<=36;j++){
  const line=[]
  for(let i=-36;i<=36;i++){
   line.push(h.v(i,ground(i,j),j,abs(i)>13?0x293253:0x503451))
   if(j>-36&&i>-36)h.quad(prev[i+35],line[i+35],line[i+36],prev[i+36])
  }
  prev=line
 }
 for(let j=0;j<24;j++){
  const a=tau*j/24
  const point=(u,t)=>[u*cos(t),.414,u*sin(t)]
  h.face(point(1.56,a-.124),point(2.95+(j%2)*.644,a),point(1.56,a+.124),point(1.21,a),j%2?0xbd8551:0x51889b)
  h.face(point(.691,a-.131),point(1.07,a-.131),point(1.07,a+.131),point(.691,a+.131),0xbb7c52)
 }
 h.finish(false,true)
 b.finish(true);f.finish(false,false)
 const glow=halos(e,glints)
 const skyLamps=studio(e,'rise',false)
 for(let j=0;j<96;j++){
  const x=(r()-.5)*97,z=(r()-.5)*88,y=8+r()**2*27
  if(abs(x)<6.22&&z> -19.2)continue
  skyLamps.boll(x,y,z,.142,.238,.136,j%2?0xff9741:0xffbe61,8,4,1.71)
 }
 const lights=skyLamps.finish(false,false)
 return t=>{glow();lights.position.y=.73*sin(t*.29);lights.position.x=1.3*sin(t*.151)}
}

