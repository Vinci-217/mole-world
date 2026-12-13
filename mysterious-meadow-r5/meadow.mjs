// The glade beyond the bower. Patch positions are in local metres. None of
// this depends on a screen-space mask or the player's direction of travel.
export function growGlade(api){
 const {T,V,C,H,pt,fan,quad,wood,leaf,sphere,ribbon,fern,sprig,blade,bladeFan,floret,gpos,swordPlant,trailX,pocket,flush,meadow,orchardFlower}=api;
 const {PI,sin,cos,abs,hypot,min,max,sqrt,exp,floor}=Math,tau=PI*2;
 let seed=23882721;
 const rand=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pick=a=>a[floor(rand(0,a.length))];
 const sat=x=>min(1,max(0,x)),s=x=>(x=sat(x),x*x*(3-2*x));
 const path=z=>-8.67+.252*(z+6)+2.116*sin((z+6)*.365);
 const colors=[
 [0xffebaf,0xfffcdc,0xfff5cb,0xe9edf2,0xfffbf5],
 [0xffae21,0xffca36,0xf9911b,0xffdb5c],
 [0xf97256,0xff6550,0xff9979,0xf96659,0xffc69c],
 [0x7684fc,0x9189ef,0xbcb2ff,0x7ebdff,0x688bed],
 [0x93e2ee,0x85aaf8,0xbcdeff,0x66d3fc]
 ];
 // Low, broad saucers in the foxglove trail's understory. Imperfectly
 // radial petals point away from an orange heart. The two-sided stalk
 // and clasping leaves carry less wind than the head.
 function cup(x,z,r,h,heading,pen,season){
  if((z>4&&z<16.4&&r>.114&&x<5.21)||(z< -6.6&&z> -10.6&&abs(x+9.14)<3.89&&r>.151)){
    orchardFlower([x,z],r,h,season===2?5:6,[pen],heading,.66);return;
  }
  const p=gpos(x,z,-.021),lean=V(cos(heading)*h*.28+.08*h,h,sin(heading)*h*.25);
  const head=p.clone().add(lean),gust=h*.098,nn=V(.4*cos(heading),.66+rand(-.27,.33),.42+.412*sin(heading)).normalize();
  const u=V(nn.y,-nn.x,0).normalize(),v=u.clone().cross(nn).normalize(),axis=V(lean.z,.15*lean.y,-lean.x).normalize();
  const wet=C(0x165553).lerp(C(0x367137),rand(.15,.85)),edge=wet.clone().lerp(C(0xb8ce40),rand(.18,.65));
  let off=V(.009,0,.002);
  let m=pt(p.clone().sub(off),wet),mid=p.clone().lerp(head,.54).addScaledVector(axis,r*.24);
  pt(p.clone().add(off),wet);pt(mid.clone().sub(off),edge,.41*gust);pt(mid.clone().add(off),edge,.41*gust);
  pt(head.clone().sub(off),wet,gust);pt(head.clone().add(off),edge,gust);
  quad(m,m+1,m+3,m+2);quad(m+2,m+3,m+5,m+4);
  for(let j=0;j<2;j++){
   const off=V(cos(heading+j*2.9),rand(.24,.75),sin(heading+j*2.9)).normalize();
   const q=p.clone().lerp(mid,.42+j*.35),f=q.clone().addScaledVector(off,.61*h);
   const b=q.clone().lerp(f,.58).add(V(0,r*.58,0)),a=V(-off.z,0,off.x).multiplyScalar(.37*r);
   const k=pt(q,wet,gust*.11);
   pt(b.clone().add(a),edge,gust*.21);pt(f,edge,gust*.27);pt(b.clone().sub(a),wet.clone().lerp(edge,.58),gust*.21);
   quad(k,k+1,k+2,k+3);
  }
  const bloom=C(pen).multiplyScalar(rand(.88,1.09));
  const count=season===2?4:season===1?7:5;
  const heart=C(season===2?0x874861:0xffaa12),throat=bloom.clone().lerp(heart,.25).multiplyScalar(.62),lip=bloom.clone().lerp(C(0xfffffb),rand(.07,.26));
  const tip=pt(head.clone().addScaledVector(nn,r*.062),heart,gust);
  // The calyx binds the stamens and folded petals to the real stalk.
  // Share their vertex IDs and sway, including under strong gusts.
  fan(m+4,m+5,tip);
  const radial=(a,l,n)=>head.clone().addScaledVector(u,r*l*cos(a)).addScaledVector(v,r*l*sin(a)).addScaledVector(nn,r*n);
  for(let j=0;j<count;j++){
   const a=j*tau/count+heading,b=PI/count,L=rand(.85,1.17),deep=rand(.12,.37)+(season===2?.15:0);
   // Convex scalloped outer arc with a shallow notch at the very tip.
   // A single folded mid-seam reads at walking distance without 2D cards.
   const k=pt(radial(a-.79*b,.217,.044),throat,gust);
   pt(radial(a-.93*b,.613*L,deep*.45),bloom.clone().multiplyScalar(.76),gust);
   pt(radial(a-.66*b,.866*L,deep*.82),bloom.clone().lerp(lip,.67),gust);
   pt(radial(a-.409*b,.991*L,deep*1.11),lip,gust);
   pt(radial(a-.022*b,.97*L,deep*.83),bloom,gust);
   pt(radial(a+.36*b,L,deep*1.05),lip,gust);
   pt(radial(a+.641*b,L*.875,deep*.81),bloom,gust);
   pt(radial(a+.946*b,.548*L,deep*.417),bloom.clone().multiplyScalar(.77),gust);
   pt(radial(a+.97*b,.22,.038),throat,gust);
   const fold=pt(radial(a,.516,.015),bloom.clone().multiplyScalar(.862),gust);
   for(let k2=0;k2<8;k2++)fan(k+k2,k+k2+1,fold);
   fan(k+8,k,fold);fan(tip,k,k+8);
  }
  // A raised, domed pollen centre remains visible amid wind-lifted petals.
  const cap=pt(head.clone().addScaledVector(nn,r*.25),C(season===2?0xffac38:0xffdc57),gust);
  for(let k=0;k<7;k++){
    const i=pt(radial(k*tau/7,.276,.14),heart,gust);
    if(k){fan(cap,i-1,i);fan(tip,i,i-1);}
    if(k===6){fan(cap,i,cap+1);fan(tip,cap+1,i);}
  }
  pocket(x,z,r*1.43,r*1.07,.55);
 }
 // A broken stream of whites, coral, cool lavender and sunflowers sweeps
 // back to the horizon in warm groups separated by pockets of grass.
 const drifts=[
 // x, z, length, width, slope, heads, family, size, height
 [-13.92,-8.43,3.16,1.16,.23,48,1,.163,.63],
 [-12.61,-9.43,3.26,.94,.28,40,0,.152,.54],
 [-11.54,-10.23,1.96,.89,.31,29,2,.176,.71],
 [-9.01,-10.77,1.47,.77,.28,19,0,.103,.47],
 [-8.84,-8.05,1.08,.95,-.48,14,4,.112,.39],
 [-6.09,-8.71,1.59,1.03,.03,28,0,.133,.52],
 [-4.61,-8.36,1.74,.87,.14,26,2,.174,.63],
 [-4.47,-9.47,2.93,1.43,.26,40,1,.163,.66],
 [-6.52,-10.77,2.69,1.35,.28,54,3,.146,.64],
 [-3.02,-11.32,2.47,1.18,-.18,43,4,.141,.44],
 [-2.28,-13.88,3.04,1.64,-.37,47,0,.128,.53],
 [-6.71,-14.33,3.81,1.53,-.43,65,1,.136,.59],
 [-12.81,-14.79,4.73,1.22,.16,53,2,.157,.58],
 [-16.47,-14.73,3.17,1.36,.12,44,0,.134,.66],
 [-17.41,-15.62,4.71,1.77,.13,69,3,.155,.56],
 [-13.18,-16.17,4.39,1.57,.16,66,4,.155,.71],
 [-7.3,-17.42,3.6,1.17,-.39,53,0,.164,.62],
 [-4.41,-18.63,3.99,1.71,-.42,47,2,.18,.64],
 [-12.8,-20.15,6.14,1.6,-.35,94,1,.184,.74],
 [-20.7,-21.7,4.4,2.3,.17,44,0,.174,.73],
 [3.46,-9.24,3.77,.98,-.11,37,1,.117,.36],
 [1.36,-6.18,3.41,.84,.26,23,0,.118,.37],
 [-.64,-5.77,1.7,.63,.14,15,4,.104,.41],
 [-14.54,.43,2.04,1.13,-.17,32,2,.163,.63],
 [-9.88,2.41,1.78,.72,.28,23,0,.135,.45],
 [-4.18,-.32,1.18,.68,-.13,16,1,.14,.53],
 [-1.6,6.13,1.16,.59,.23,11,4,.117,.37],
 [1.18,5.81,.93,.51,-.23,11,0,.118,.42],
 [2.48,9.04,1.6,.44,-.39,12,1,.133,.44],
 [5.97,7.71,1.26,1.29,-.21,14,0,.135,.69],
 [4.83,9.17,1.24,.92,.16,11,2,.148,.57],
 [7.77,4.71,1.26,.68,.29,12,1,.155,.53]
 ];
 for(const [x,z,R,W,S,n,j,r,h] of drifts){
  for(let i=0;i<n;i++){
   const a=i*2.39996+rand(-.46,.46),d=sqrt((i+rand(.04,.93))/n);
   const dx=R*d*cos(a),dz=W*d*sin(a)+S*dx+.19*sin(dx*1.71+x);
   const xx=x+dx,zz=z+dz;
   if(zz<-5&&abs(path(zz)-xx)<.56||abs(xx-trailX(zz))<.64)continue;
   const sw=rand(.68,1.32)*(1.18-.32*d),heading=a+rand(-.84,.74);
   cup(xx,zz,r*sw,h*(.6+.4*sw)*rand(.71,1.17),heading,pick(colors[rand()<.09?0:j]),j);
  }
 }
 // Rosettes of foxtail and butterwort collect along the walk. Knee-high
 // stalks are kept off the stepping stones and out of the eye line.
 for(let i=0;i<730;i++){
  const x=rand(-20.42,1.87),z=rand(-22.87,-5.61);
  if(abs(x-path(z))<.37) continue;
  const q=rand(.24,.61)*(.79+.19*cos(.78*x-.43*z)+.23*cos(x*1.73+z*.52));
  const hue=C(pick([0x608e32,0x679751,0x23714b,0x457e37,0x40896c])).lerp(C(0xadca46),rand(.06,.41));
  const base=gpos(x,z,-.029);pocket(x,z,q*.34,q*.38,.36);
  for(let k=0;k<4;k++)blade(base,i*2.45+k*2.33,rand(.35,.94)*q,rand(.51,1.14)*q,rand(.061,.125)*q,hue,.049*q);
 }
 for(const [x,z,s,c] of [
  [-11.36,-7.91,.84,0x75aa4d],[-13.73,-9.52,.71,0x87b640],[-7.22,-9.61,.68,0x57a34d],[-5.42,-8.91,1.05,0x5e9648],
  [-14.34,-11.71,1.15,0x4da062],[-16.96,-10.61,1.36,0x53844c],[-6.56,-13.58,.82,0x8abb45],
  [-2.31,-10.15,.97,0x599245],[-11.37,-15.37,.76,0x52a367],[-9.71,-17.24,.96,0x72b450],
  [-1.96,-16.76,1.11,0x5da650],[2.91,-9.42,.63,0x65a552],[-16.21,-19.33,1.26,0x639c48],
  [-19.03,-12.41,1.42,0x3b8859],[-15.33,-8.68,1.08,0x428f57],
 ])swordPlant(x,z,s,c,7);
 for(const [x,z,size,c] of [[-14.51,-8.47,1.29,0x62b34b],[-10.68,-8.29,1.22,0x559242],[-5.2,-7.7,.91,0x70bb4a],[-6.15,-15.73,1.49,0x76af42]])fern(x,z,size,c);
 // Near the lower landing, the shade holds a few larger wildflowers.
 // A quiet channel remains between the drifts, open to the walking marker.
 for(const [x,z,R,W,N,h,family] of [
  [-9.07,14.12,1.86,.81,14,.68,4],[-7.58,14.63,1.8,.99,17,.56,0],
  [-6.36,14.68,1.74,.93,12,.62,1],[-4.31,15.41,1.61,.68,13,.68,4],
  [-3.06,15.63,1.27,.96,9,.52,0],[-2.11,15.71,.84,.61,6,.37,1],
  [5.67,15.26,1.42,.93,13,.33,3],[6.67,14.77,1.67,1.06,11,.46,0],
  [7.58,14.27,.91,.74,8,.49,1],[-8.11,4.09,1.46,.62,9,.33,0],
  [-6.94,4.36,1.08,.61,6,.31,3],[-5.61,4.13,.71,.31,4,.31,4]
 ]){
  for(let j=0;j<N;j++){
   const a=j*2.386+rand(-.21,.21),t=sqrt((j+.14)/N);
   const xx=x+R*cos(a)*t,zz=z+W*sin(a)*t;
   const col=C(pick(colors[family])).lerp(C(0x89b4d2),z>13?.12:.02);
   if(z>13) col.multiplyScalar(rand(.46,.77));
   if(z<5&&xx<-6.83)orchardFlower([xx,zz],rand(.107,.157),rand(.73,1.38)*h,5,[col],a,.57);
   else cup(xx,zz,rand(.107,.169),h*rand(.67,1.38),a,col,family);
  }
 }
 for(const [x,z,size,c] of [[-8.54,14.81,1.84,0x49945c],[-6.66,15.18,1.35,0x549b54],[-4.79,16.22,1.42,0x68a349],[-1.63,16.82,.91,0x56934e],[6.67,15.22,1.59,0x53a647],[8.11,14.81,1.73,0x6aa44b]])fern(x,z,size,c);
 // The front garden spills downhill past the starting position. This
 // keeps the first-person return and upright screens rooted in real foliage.
 for(const [x,z,R,W,N,h,family] of [
   [-2.15,18.77,2.8,1.6,42,.54,4],[.74,18.66,1.71,1.06,18,.51,0],
   [6.26,18.38,2.46,1.63,28,.44,1],[8.61,17.55,2.61,1.84,24,.56,0],
   [3.64,21.62,3.34,.86,42,.57,3],[6.17,22.01,2.18,1.24,20,.48,0],
   [1.55,21.36,1.81,1.15,18,.63,2]
 ]){
  for(let j=0;j<N;j++){
    let a=j*2.39+rand(-.24,.24),r=sqrt((j+.31)/N),xx=x+cos(a)*R*r,zz=z+sin(a)*W*r;
    if(zz<19.4&&abs(xx-trailX(zz))<.81)continue;
    cup(xx,zz,rand(.084,.148),h*rand(.69,1.28),a,C(pick(colors[family])).multiplyScalar(.56),family);
  }
 }
 for(let i=0;i<33;i++){
   const x=rand(-2.31,9.63),z=rand(18.97,23.82);
   if(abs(x-trailX(z))<.65&&z<20)continue;
   swordPlant(x,z,rand(.46,1.25),pick([0x307447,0x417951,0x62a652]),6);
 }
 flush('风铃谷 · 藤后斜坡的花带',true);
}
