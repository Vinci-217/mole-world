import {brush,tau} from './court-brush.js'
const {sin,cos,PI}=Math
export function palace(e){
 const {T,scene}=e,rng=e.seeded(532813),stone=brush(e,'Chime keep · ivory & kiln-fired tile')
 const {face,bar,cyl,loft,globe,rod,arc,arch,tri,crystal}=stone
 const glass=brush(e,'Leadlight · lapis & marigold','lit')
 const cream='#fff3d2',limestone='#e8cb9f',rose='#de8363',bronze='#9f562a',slate='#636390',blue='#263761',azure='#318fa0',green='#008080',brass='#e59627',gold='#ffda68',tile='#bb3843',sun='#ffb63f',wine='#753148'
 const pin=(x,y,z,s,ink)=>{
  const mast=1.85*s
  cyl(x,y,z,.051*s,mast,brass,9);globe(x,y+mast,z,.13*s,.2*s,.13*s,gold)
  // Forked wind vane. The tenons are fixed; the pennon's tail ripples.
  const grp=new T.Group(),b=brush(e,'Pennon')
  const p=[0,1.72*s,0],q=[0,.96*s,0]
  b.face(p,q,[1.02*s,.92*s,.14*s],[1.02*s,1.65*s,.14*s],ink)
  b.tri([1.02*s,.92*s,.14*s],[1.7*s,.94*s,-.085*s],[1.02*s,1.32*s,.14*s],ink)
  b.tri([1.02*s,1.32*s,.14*s],[1.7*s,1.71*s,-.085*s],[1.02*s,1.65*s,.14*s],ink)
  b.crystal(.482*s,1.32*s,.105*s,.184*s,.245*s,gold)
  b.done(false,true,grp);grp.position.set(x,y,z);scene.add(grp);flags.push([grp,x])
 }
 const flags=[]
 function crown(x,y,z,r,h,ink,highlight,back,boss=true){
  const rows=Math.ceil(5+h)
  loft(x,y,z,[[0,r*.94],[.18,r*1.06,back],[.29,r*1.05,gold],[.35,r,bronze]])
  const radius=t=>r*(Math.pow(1-t,1.49)*.868+.13*(1-t)+.03)
  const angular=r>2?36:24
  // Overhanging mermaid shingles in staggered rings, not stretched cylinders.
  for(let k=0;k<rows;k++){
   const a=k/rows,b=(k+1)/rows,base=y+.32+h*a,height=y+.35+h*b
   const ra=radius(a),rb=radius(b)
   const phase=(k%2)*PI/angular
   loft(x,0,z,[[base-.046,ra-.086],[base,ra,back],[base+.068,ra,(i)=>i%4===2?highlight:ink],[height,rb-.021,i=>rng()<.24?highlight:ink]],angular,phase)
   for(let i=0;i<angular;i++){
    const aa=tau*(i+.5)/angular+phase
    const q=(an,w,h)=>[x+Math.sin(an)*w,h,z+Math.cos(an)*w]
    const tint=rng()<.54?back:highlight
    tri(q(aa-PI/angular,ra+.008,base+.015),q(aa+PI/angular,ra+.008,base+.015),q(aa,ra+.018,base-.079),tint)
   }
  }
  for(let i=0;i<8;i++){
   const a=PI/8+i*PI/4
   let prev
   for(let k=0;k<=rows;k++){
    const d=k/rows,rho=radius(d)+.046
    const p=[x+sin(a)*rho,y+.32+h*d,z+cos(a)*rho]
    if(prev)rod(prev,p,.029+(.017*r)*(1-d),i%2?back:brass,5)
    prev=p
   }
  }
  globe(x,y+h+.49,z,.215,.27,.215,gold)
  if(boss)pin(x,y+h+.51,z,.58+.17*r,ink===tile?azure:'#ed4852')
 }
 function pane(x,y,z,w,h,lit=false,rim=cream){
  arch(x,y-.08,z,w+.31,h+.36,bronze)
  arch(x,y,z+.025,w+.18,h+.21,rim)
  arch(x,y+.03,z+.055,w,h-.02,blue)
  glass.arch(x,y+.12,z+.073,w-.15,h-.21,lit?'#ffbc55':'#3c88a2')
  bar(x,y+h*.48,z+.089,.055,h*.9,.06,gold)
  bar(x,y+h*.53,z+.095,w-.07,.054,.055,cream)
  bar(x,y+.039,z+.034,w+.38,.12,.25,rim)
  glass.crystal(x,y+h*.72,z+.128,w*.112,h*.112,lit?'#fff9df':'#9ff3f9')
  arc(x,y+h-w*.5,z+.08,w*.5+.055,.066,gold,PI,10)
 }
 function tower(x,z,r,h,ink,a,b,roof,windows=true){
  loft(x,0,z,[[0,r*1.11],[.64,r*1.09,slate],[.82,r*1.08,limestone],[.98,r,cream],[h*.56,r*.975,cream],
   [h*.56+.14,r*1.022,limestone],[h*.56+.28,r*.99,rose],[h-.96,r*.982,'#ffe5bd'],[h-.52,r*1.076,limestone],
   [h-.4,r*1.08,cream],[h-.03,r*1.074,rose],[h,r*1.15,gold]],32)
  for(let i=0;i<24;i++){
   const a=i*tau/24
   bar(x+sin(a)*r*1.046,h-.65,z+cos(a)*r*1.046,.19,.56,.18,cream,a)
  }
  if(windows){
   for(let f=0;f<3;f++){
    const y=1.43+f*(h-3.8)*.493,ap=f===2
    pane(x,y,z+r-.026,.71*r*.58,ap?1.74:1.55,f===0)
   }
   for(let j=0;j<8;j++){
    const a=j*tau/8+.36
    rod([x+sin(a)*r,1,z+cos(a)*r],[x+sin(a)*r*.99,h-.89,z+cos(a)*r*.99],.082,limestone)
   }
  }
  crown(x,h,z,r*1.24,roof,ink,a,b)
 }
 function wing(side){
  const x=8.2*side
  bar(x,3.3,-19.1,10,6.6,4.25,'#efbb84')
  for(const [y,h,d,c] of [[.69,1.38,4.63,slate],[1.42,.16,4.73,cream],[3.75,.24,4.62,cream],[6.3,.44,4.92,rose],[6.59,.24,5.17,cream]])
    bar(x,y,-19.1,10.34,h,d,c)
  for(let n=0;n<8;n++){
   const u=(n+.5)/8
   bar(x,6.74+u*2.63,-19.1,10.83-u*1.6,.43,5.62-u*5.1,n===7?brass:n%2?'#b84143':'#d45639')
  }
  for(let i=0;i<6;i++){
   const px=side*(4.03+1.58*i)
   pane(px,1.69,-16.928,.82,1.79,i%3===0)
   if(i%2===0){
    bar(px,1.527,-16.72,1.266,.325,.371,'#aa5730')
    bar(px,1.687,-16.66,1.39,.105,.406,gold)
    for(let j=-4;j<=4;j++){
     const u=px+j*.14
     globe(u,1.84+.078*cos(j*2),-16.65,.162,.187,.175,'#679a38',6,4)
     globe(u,1.945+.067*cos(j*1.3),-16.52,.11,.106,.096,j%2?'#eb3d44':'#ffca42',5,4)
    }
   }
   pane(px,4.18,-16.928,.81,1.59,i%3!==0)
   if(i<5)bar(px+.79*side,3.7,-16.86,.21,5.27,.22,cream)
  }
  tower(12.52*side,-16.48,2.54,8.36,tile,'#ed7342',wine,4.46)
  tower(8.16*side,-22.1,2.08,10.13,green,'#29a99c','#184363',5.21)
  tower(4.9*side,-15.76,1.16,7.46,tile,'#fa6947',wine,3.05,false)
  // Sun-awning galleries end at gilded side portals.
  for(let i=0;i<5;i++){
   const x=side*(15.8+2.86*i),z=-14.85+1.29*i
   bar(x,2.37,z,3.54,4.74,2.12,'#e79561',side*.37)
   bar(x,4.89,z,3.9,.51,2.65,cream,side*.37)
   bar(x,5.36,z,3.9,.46,2.79,green,side*.37)
   pane(x,.77,z+1.33,2.1,3.29,i%2===1)
  }
 }
 wing(-1);wing(1)
 // Pentagonal keep, copper roofs and a raised open belfry.
 bar(0,5.63,-18,7.05,11.26,5.56,'#ffe2ae')
 for(const [y,w,h,d,c] of [[.63,7.5,1.26,5.98,slate],[1.34,7.5,.27,6.01,limestone],[6.49,7.35,.31,5.9,rose],[6.69,7.62,.24,6.35,cream],[10.65,7.45,.23,6.12,brass],[10.93,7.65,.42,6.3,cream]])bar(0,y,-18,w,h,d,c)
 for(const side of [-1,1]){
  for(let i=0;i<19;i++){
   bar(side*3.38,.41+i*.553,-15.237,i%2?.43:.62,.536,.32,i%2?limestone:cream)
  }
  tower(side*3.485,-15.76,.69,10.61,green,'#33c2b3',blue,2.04,false)
  const x=side*2.69
  bar(x,7.91,-15.03,.67,3.96,.07,tile)
  tri([x-.335,5.94,-14.982],[x+.335,5.94,-14.982],[x,5.21,-14.982],tile)
  for(const s of [-1,1])bar(x+s*.274,7.88,-14.974,.04,3.94,.031,gold)
  crystal(x,7.64,-14.939,.21,.43,gold)
 }
 for(const s of [-1,1]){
  for(let j=0;j<16;j++){
   const x=s*(2.1+Math.sin(j*1.46)*.45),y=1.63+j*.261
   bar(x,y,-15.205,.205+.22*(1+Math.sin(j*2.37)),.158,.094,'#dfb57c')
  }
 }
 arch(0,0,-15.134,5.32,6.24,bronze)
 arch(0,0,-15.09,5.04,6.12,limestone)
 arch(0,0,-15.04,4.64,5.96,cream)
 arch(0,0,-14.98,4.14,5.63,blue)
 arch(0,.02,-14.94,3.91,5.42,'#923937')
 for(let i=-7;i<=7;i++){
  const x=i*.254
  const h=3.44+Math.sqrt(3.58-x*x)
  bar(x,h/2,-14.903,.224,h,.11,i%3?'#9b4230':'#b9522e')
 }
 for(const s of [-1,1]){
  for(const y of [1.73,3.2]){
   bar(s*1.29,y,-14.78,1.31,.12,.12,bronze)
   crystal(s*.69,y,-14.65,.19,.19,gold)
  }
  arc(s*.28,2.42,-14.726,.206,.065,gold)
 }
 arc(0,3.54,-14.764,2.43,.158,gold,PI,26)
 for(let i=0;i<=16;i++){
  const a=PI*i/16
  bar(2.48*cos(a),3.58+2.48*sin(a),-14.875,.31,.32,.33,cream)
 }
 crystal(0,5.91,-14.47,.36,.54,brass)
 // Marker dial, inset stained enamel, moving sweep hand and compass rays.
 const y=8.66,z=-15.08
 for(const [outer,w,c] of [[2.257,.38,rose],[2.07,.221,gold],[1.89,1.9,blue],[1.74,.054,brass],[1.41,1.424,'#2b868c']])arc(0,y,z+(2.39-outer)*.17,outer,w,c,tau,52)
 for(let i=0;i<48;i++){
  const a=i*tau/48,r=1.58
  if(i%4===0)crystal(r*cos(a),y+r*sin(a),z+.27,.094,.126,gold)
  else bar(r*cos(a),y+r*sin(a),z+.254,.035,.051,.076,cream)
 }
 for(const [a,l] of [[2.51,.85],[.55,1.37]])rod([0,y,z+.34],[cos(a)*l,y+sin(a)*l,z+.34],.097,gold,8,.055)
 globe(0,y,z+.36,.194,.194,.16,gold)
 const arm=new T.Group(),hand=brush(e,'Sweep hand','lit')
 hand.bar(0,.554,0,.036,1.72,.04,'#fff4bb');hand.done(false,false,arm)
 arm.position.set(0,y,z+.427);scene.add(arm)
 cyl(0,11.16,-18,3.49,.65,green,32,2.03)
 for(let i=0;i<8;i++){
  const a=(i+.5)*PI/4,x=1.83*sin(a),z=-18+1.83*cos(a)
  cyl(x,11.68,z,.18,2.98,cream,10,.136)
  for(const h of [11.86,14.31])cyl(x,h,z,.257,.185,brass)
 }
 loft(0,11.86,-18,[[.48,.025],[.52,.98,bronze],[.65,.99,gold],[.88,.79,brass],[1.71,.638,sun],[2.06,.54,brass],[2.18,.31,gold],[2.5,.22,bronze]],27)
 globe(0,12.16,-18,.22,.22,.22,gold)
 crown(0,14.51,-18,2.79,4.32,green,'#26bfa3',blue)
 for(const s of [-1,1]){
  const x=s*10.5,z=-9.1
  for(let i of [-1,1]){
   const px=x+2.14*i
   bar(px,2.04,z,.68,4.1,.73,cream)
   for(const y of [.31,.78,3.49,3.99])bar(px,y,z,.94,.21,.97,limestone)
   crown(px,4.14,z,.66,1.07,s<0?green:tile,s<0?'#5cacb8':'#ff9d5b',blue,false)
   e.block(px,z,.72)
  }
  for(const [r,w,col] of [[2.55,.83,limestone],[2.42,.57,cream],[1.97,.13,brass]])arc(x,2.54,z+.37+(2.6-r)*.06,r,w,col,PI,28)
  crystal(x,4.88,z+.53,.34,.54,gold)
  rod([x,4.55,z+.49],[x,4.06,z+.49],.028,bronze)
  cyl(x,3.71,z+.49,.241,.42,gold,14,.127)
  globe(x,3.66,z+.49,.079,.086,.079,bronze)
 }
 stone.done();glass.done(false,false)
 return t=>{arm.rotation.z=-.92-t*.10472;for(const [g,x] of flags)g.rotation.y=.13+.26*sin(t*1.67+x)}
}
