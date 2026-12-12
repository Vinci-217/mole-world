import {studio,trees,halos} from './neighbor-paint.js'
const {PI,abs,sin,cos,sqrt,min,max,hypot}=Math,tau=2*PI
const trim=0x5e3533,hot=0xbf462e,stone=0xa68b77,cream=0xffdfa2,brass=0xffb647,teal=0x27847b

export function mill(e){
 const {scene,ground,deck,T}=e, r=e.seeded(189),b=studio(e,'bricks'),sun=studio(e,'sugar',false)
 // Face of the mill has an inset dark timber cross brace and an outboard
 // waterwheel.  Red cap tiles run in separate staggered raised courses.
 b.anchor(-6.3,0,-7.8);sun.anchor(-6.3,0,-7.8)
 const box=b.box
 box(0,1.01,0,8.44,2.02,7.01,stone)
 box(0,4.1,0,8.2,5.25,6.7,cream)
 for(let h of [1.58,2.18,4.2,4.43,6.43])box(0,h,0,8.46,.15,6.91,trim)
 for(let x of [-4,-2.12,0,2.12,4])for(let z of [-3.34,3.34]){
  box(x,4.03,z,.22,5.04,.26,trim)
 }
 for(let i=0;i<4;i++)for(let z of [-3.406,3.406]){
   box(-3+i*2,5.32,z,2.57,.167,.16,trim,0,i%2?.74:-.74)
 }
 for(let z of [-3.5,3.5]){
  b.face([-4.1,6.48,z],[4.1,6.48,z],[0,10,z],null,cream)
  for(let i=-4;i<=4;i++){
   let k=3.7-.80*abs(i)
   box(i,6.48+k*.5,z,.13,k,.14,trim)
  }
  const sign=Math.sign(z)
  b.stick([0,7.95,z],[0,7.95,z+.15*sign],.89,trim,22)
  b.stick([0,7.95,z],[0,7.95,z+.19*sign],.73,teal,22)
  b.circle(0,7.95,z+.2*sign,.64,.047,brass,18)
  for(let i=0;i<8;i++){
   const a=tau*i/8
   box(.38*cos(a),7.95+.38*sin(a),z+.22*sign,.48,.085,.093,cream,0,a)
  }
  sun.stick([0,7.95,z],[0,7.95,z+.24*sign],.18,0xffed99,16)
 }
 for(let side of [-1,1]){
  const a=-side*.691
  box(2.46*side,8.03,0,6.53,.35,8.34,trim,0,a)
  for(let j=0;j<13;j++){
   const x=(j+.5)*.394,h=10.35-.83*x
   for(let i=0;i<17;i++){
    box(side*x,h,-3.94+i*.493,.63,.174,.492,[0xba3b27,0xc54a2b,0xd45436,0xb9432c][~~(r()*4)],0,a,.85+r()*.3)
   }
  }
  for(let z of [-4.18,4.18]){
   box(2.52*side,8.18,z,6.66,.22,.22,0x853d29,0,a)
   box(2.52*side,8.35,z,.12+6.66,.096,.24,cream,0,a)
  }
  for(let x of [-2.7,-.4,2.3])box(side*4.1,4,x,.21,5.1,.27,trim)
  for(let zz of [-1.52,1.07])for(let yy of [3.24,5.52]){
   box(side*4.145,yy,zz,.13,1.43,1.67,trim)
   box(side*4.224,yy,zz,.09,1.19,1.38,0x5da2ab)
   box(side*4.282,yy,zz,.09,1.23,.061,cream)
   box(side*4.292,yy,zz,.07,.055,1.42,cream)
   box(side*4.32,yy-.7,zz,.47,.17,1.89,trim)
  }
 }
 b.stick([0,10.33,-4.25],[0,10.33,4.25],.203,hot,10)
 for(let x of [-3.02,-1,1,3.02]){
  box(x,5.32,3.57,1.21,1.5,.137,trim)
  box(x,5.32,3.68,1.01,1.21,.083,0x4a919d)
  box(x,5.32,3.73,.066,1.24,.088,cream)
  box(x,5.31,3.734,1.02,.075,.082,cream)
  for(let s of [-1,1])box(x+s*.759,5.33,3.663,.31,1.46,.14,teal)
  box(x,4.6,3.79,1.75,.2,.46,trim)
  for(let i=0;i<11;i++)b.boll(x+r()*1.5-.75,4.76+r()*.14,3.82,.126,.142,.113,[0x758a37,0x426735,0xff644f,0xe65471,0xf9c64a][~~(5*r())],6,3)
 }
 box(-2.42,9.31,-1.43,1.13,4.26,1.25,0x9e4932)
 for(let j=0;j<7;j++)box(-2.42,8.73+j*.413,-1.43,1.14,.051,1.27,0xd27d56)
 box(-2.42,11.42,-1.43,1.46,.47,1.58,trim)
 box(-2.42,11.71,-1.43,1.27,.13,1.38,cream)
 b.stick([0,10.36,.15],[0,11.9,.15],.044,brass)
 b.boll(0,11.81,.15,.17,.17,.17,brass)
 b.face([0,11.68,.15],[1.83,11.36,.07],[0,11.01,.15],null,hot)
 // The mill race: fixed stone ledge, central iron shaft, turning oak wheel.
 b.stick([0,2.74,3.1],[0,2.74,6.31],.235,trim,12)
 for(let x of [-3.8,3.8]){
  b.stick([x,-.4,4.27],[x,3.7,4.27],.28,trim,8)
  b.stick([x,3.76,4.27],[x,3.97,4.27],.39,brass)
 }
 b.anchor();sun.anchor()
 const wheel=studio(e,'waterwheel')
 for(let z of [-.59,.59]){
  wheel.circle(0,0,z,2.92,.149,0x7d3c25,48)
  wheel.circle(0,0,z,2.43,.099,0x91451f,48)
  for(let i=0;i<12;i++){
   const a=i*tau/12
   wheel.box(1.49*cos(a),1.49*sin(a),z,2.86,.199,.227,0x794029,0,a)
   wheel.boll(2.64*cos(a),2.64*sin(a),z+.119,.073,.073,.079,brass,6,4)
  }
 }
 for(let i=0;i<32;i++){
  const a=i*tau/32
  wheel.box(2.69*cos(a),2.69*sin(a),0,.53,.11,1.58,i%2?0x964a28:0xae5b31,0,a+.13)
 }
 wheel.stick([0,0,-.83],[0,0,.81],.574,0x5d3730,15)
 wheel.stick([0,0,.81],[0,0,.943],.43,brass,15)
 wheel.stick([0,0,.96],[0,0,1.02],.23,teal,9)
 const rotor=wheel.finish();rotor.position.set(-6.3,2.74,-2.8)
 // The knuckle of the bridge follows the same parabolic centreline as the player.
 const tiles=[0xa36642,0xb57344,0xa15b36,0xb17446]
 for(let i=0;i<48;i++){
  const z=-4.7+11.6*(i+.5)/48,h=deck(z)
  const p=(x,d)=>[1.2+x,deck(z+d),z+d]
  let a=p(-1.88,-.12),d=p(1.88,-.12),f=p(1.88,.12),g=p(-1.88,.12)
  b.face(g,f,d,a,tiles[~~(r()*4)])
  for(let s of [-1,1]){
   const A=p(s*1.8,-.122),B=p(s*1.8,.122)
   b.face(A,B,[B[0],B[1]-.35,B[2]],[A[0],A[1]-.35,A[2]],trim)
   for(let q of [.11,.54,1.036]){
    A[0]=B[0]=1.2+s*1.68
    b.stick([A[0],A[1]+q,A[2]],[B[0],B[1]+q,B[2]],q===.54?.05:.085,q===1.036?0x7b412a:trim)
   }
  }
 }
 for(let s of [-1,1])for(let i=0;i<=8;i++){
  let x=1.2+s*1.68,z=-4.7+11.6*i/8,y=deck(z)
  box(x,y-.185,z,.234,2.78,.234,trim)
  box(x,y+1.11,z,.32,.14,.32,brass)
  if(i%4===0){
   box(x,y+1.43,z,.443,.61,.45,trim)
   sun.box(x,y+1.43,z,.411,.479,.47,0xffdf85)
   sun.box(x,y+1.43,z,.483,.477,.398,0xffdf85)
   b.stick([x,y+1.735,z],[x,y+2.01,z],.432,teal,4,.03)
   b.boll(x,y+2.02,z,.063,.11,.063,brass)
  }
 }
 b.finish(true);sun.finish(false,false)
 return t=>{rotor.rotation.z=e.reduced?-.35:-.35+t*.184}
}

export function meadow(e){
 const {bank,ground,trailX}=e,r=e.seeded(674)
 const b=studio(e,'meadow'),f=studio(e,'florets'),a=studio(e,'forest')
 let prev
 for(let j=0;j<=200;j++){
  const z=j*.34-34,line=[]
  for(let i=0;i<=200;i++){
   const x=i*.34-34,d=abs(x-trailX(z)),c=abs(z-bank(x))
   const k=(sin(x*1.1+sin(z*.41))*.039+sin(z*.84+x*.32)*.092+r()*.058)+.97
   const clr=d<(1.69+.091*cos(z*2.84))?0xecc280:c<5.6?0x899345:d<2.22?0x9cb645:0x87ad45
   line.push(b.v(x,ground(x,z),z,clr,k))
   if(i&&j)b.quad(prev[i-1],line[i-1],line[i],prev[i])
  }
  prev=line
 }
 for(let i=0;i<690;i++){
  const z=-21+r()*44,x=trailX(z)+(r()-.5)*3.6,y=ground(x,z)+.003
  if(abs(z-1.1)<5.99||abs(z-bank(x))<5.59)continue
  const d=r()**2
  b.boll(x,y,z,.037+.17*d,.019+.026*d,.03+.107*d,r()>.5?0xf1d18e:0xc0986b,6,3)
 }
 for(let i=0;i<225;i++){
  const x=r()*48-24,z=bank(x)+(i%2?-1:1)*(3.63+1.07*r())
  if(abs(x-1.2)<2.1)continue
  const R=.11+r()**2*.63
  b.boll(x,ground(x,z),z,R,.78*R,R*.89,[0x827874,0x6e695e,0xb39977,0x777e5b][i%4],8,4,1,.148)
 }
 b.finish()
 const green=[0x4b7e36,0x88b436,0x689e39], gold=[0xca7929,0xffb731,0xe99729]
 for(let i=0;i<48;i++){
  const x=i<31?(i%2?-1:1)*(9+r()*17):r()*44-22,z=i<31?r()*51-25:(i%2?-1:1)*(18+r()*9)
  if(abs(z-bank(x))<6||abs(x-trailX(z))<4||x<0&&x>-13&&z<0&&z>-14)continue
  trees(e,a,x,z,r()*5.3+3.8,i%5===1?gold:green,r)
 }
 for(let [x,z,h] of [[-6.5,12,7.66],[7.44,12.9,8.33],[7.5,-7.1,6.12],[10,10.2,5],[-12.8,5.94,6.8],[-4.8,-19,6],[8.8,-18.4,6]])
  trees(e,a,x,z,h,green,r)
 a.finish(true)
 for(let i=0;i<(e.mobile?5000:9500);i++){
  const z=r()*43-21,x=r()*32-16,c=abs(z-bank(x)),d=abs(x-trailX(z))
  if(c<4.86||d<1.53||hypot(x+4.75,z-17.4)<1.76)continue
  const y=ground(x,z)-.044
  const gold=(z>7.1&&d>2.17&&d<8.5)||(z< -10&&x>-2&&d>2.9)
  const h=gold?.74+r()*.4:.17+r()*.34
  const cc=gold?[0xe2a43f,0xedb134,0xc99130,0xedbd48]:[0x699932,0x799c28,0x528739,0x447735]
  const shade=r()*.27+.87
  for(let n=0;n<4;n++){
   const phi=r()*tau,X=x+.18*cos(phi),Z=z+.13*sin(phi),u=cos(phi)*.037,v=sin(phi)*.037
   const tip=[X+v*3.6+.051,y+h*(n===0?1:.53+r()*.46),Z-u*3.6]
   f.face([X+u,y,Z+v],[X-u,y,Z-v],tip,null,cc[n],shade)
   if(!n&&gold){
    const [x1,y1,z1]=tip
    const wheat=r()>.48?0xffdc74:0xf2c45a
    for(let j=0;j<6;j++){
     const angle=phi+2.399*j,p=(j-2.5)*.041,u=cos(angle)*.039,v=sin(angle)*.039
     let x2=x1+.35*p
     f.face([x2,y1+p,z1],[x2+v,y1+p+.036,z1-u],[x2+u+.031,y1+p+.087,z1+v],[x2-v,y1+p+.052,z1+u],wheat,shade*(.8+j*.08))
     f.face([x2+v*.32,y1+p+.051,z1-u*.32],[x2-v*.32,y1+p+.044,z1+u*.32],[x2+u*1.51+.064,y1+p+.224,z1+v*1.51],null,0xffe47b,shade)
    }
   }
   if(!n&&!gold&&r()<.33){
    const [x2,y2,z2]=tip,col=[0xffebbc,0xe35b45,0xffca32,0xde8ee1][~~(4*r())]
    f.boll(...tip,.049,.038,.041,0xf4b837,5,3,1.21)
    for(let j=0;j<6;j++){let u=.125*cos(j*tau/6),v=.125*sin(j*tau/6)
      f.face([x2,y2,z2],[x2+.66*u-.28*v,y2+.012,z2+.66*v+.28*u],[x2+u,y2+.033,z2+v],[x2+.66*u+.28*v,y2+.012,z2+.66*v-.28*u],col,1.42)
    }
   }
  }
 }
 f.finish()
}

