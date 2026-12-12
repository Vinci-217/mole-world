import {ink,tau} from './pinklake-ink.js'
import {smooth,clamp,lerp,seeded} from './layout.js'
const {abs,cos,sin,hypot,pow,sqrt,max,min,PI,floor}=Math
const palette=[0xee87a8,0xffbdd0,0xdd769a,0xf49dba,0xfdb2c2]
function canvasBrush(T,w,h,draw){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d')
 draw(c,w,h)
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=2
 return tex
}
// Thousands of brush dabs coalesce into three distinct optical textures:
// far evergreens, a loose cherry bough, and a feathered reed plume.
function leaves(T,cedar){
 const rand=seeded(cedar?2210:39723)
 return canvasBrush(T,512,312,(c,w,h)=>{
  for(let i=0;i<119;i++){
   const a=rand()*tau,r=sqrt(rand())
   const rootX=w*.5+cos(a)*r*w*.371,rootY=h*.51+sin(a)*r*h*.292
   const broad=cedar?1.25:1,d=.5+rand()*.7
   const shade=clamp(.88-.56*rootY/h+.26*rand())
   for(let j=0;j<(cedar?18:35);j++){
    const phi=rand()*tau,u=sqrt(rand()),x=rootX+cos(phi)*u*47*d*broad,y=rootY+sin(phi)*u*43*d
    const value=floor(255*clamp(.095+shade+.18*rand()-.21*sin(phi)*u))
    c.fillStyle='rgb('+value+','+value+','+value+')'
    const q=rand()*6+3
    if(cedar){
     c.beginPath();c.moveTo(x-q*1.61,y+q*.49);c.lineTo(x+q*.42,y-q*1.53);c.lineTo(x+q*2.207,y+q*.79);c.fill()
    }else{
     for(let k=0;k<4;k++){
      const b=k*PI*.5+phi
      c.beginPath();c.ellipse(x+cos(b)*q*.48,y+sin(b)*q*.48,q*.647,q*.437,b,0,tau);c.fill()
     }
    }
   }
  }
 })
}
function feather(T){
 const r=seeded(923312)
 return canvasBrush(T,192,416,(c,w,h)=>{
  c.lineCap='round'
  const spine=u=>w*(.48+.108*u*u)
  for(let j=0;j<690;j++){
   const u=r()*.858,side=j%2?1:-1,y=h*(.996-u)
   const a=spine(u),d=side*w*(.021+.446*r()**.79)*pow(sin(PI*(u+.061)),.67)
   const tilt=12+61*r()+34*abs(d/w)
   const light=floor(255*clamp(.984-.395*(1-u)+r()*.286))
   c.strokeStyle='rgb('+light+','+light+','+light+')';c.lineWidth=.97+2.51*r()
   c.beginPath();c.moveTo(a,y)
   c.bezierCurveTo(a+d*.23,y-5,a+d*.65,y-tilt*.27,a+d,y-tilt);c.stroke()
  }
  c.strokeStyle='#eee2da';c.lineWidth=1.45
  c.beginPath();c.moveTo(w*.48,h);c.quadraticCurveTo(w*.48,h*.5,w*.588,11);c.stroke()
 })
}
function washMaterial(T,map=null){
 return new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,map,alphaTest:map?.31:0})
}
function land(e,earth){
 const {T,shore,ground}=e,{v}=earth
 const r=seeded(617),color=new T.Color(),inked=new T.Color(0x44324f),sage=new T.Color(0x686066)
 const sand=new T.Color(0xc68a86),wine=new T.Color(0x6b3653)
 const rows=[]
 for(let j=0;j<=86;j++){
  const row=[]
  for(let i=0;i<=182;i++){
   const x=(i-91)*.447,d=-1.64+j*(.196+.0047*j),z=shore(x)+d
   const y=ground(x,z)
   const pixel=.47+.14*cos(.76*x-.4*z)+.18*sin(2.13*x+.917*z)+r()*.25
   color.copy(inked).lerp(sage,pixel)
   color.lerp(wine,.31+.17*cos(x*1.43-z*.713))
   color.lerp(sand,.72*(1-smooth(1.83,4.44,d+.34*sin(.77*x))))
   color.lerp(inked,1-smooth(-.42,1.26,d))
   row.push(earth.pt(v(x,y,z),color,.81+.32*pixel))
   if(i&&j)earth.quad(rows[j-1][i-1],row[i-1],row[i],rows[j-1][i])
  }
  rows.push(row)
 }
}
// Broad shallow islands leave luminous breaks between distant hills and
// water. Different ripple frequencies prevent repeated elliptical shores.
function shoal(earth,x,z,rx,rz,h,r,c){
 const {v}=earth
 const steps=rx>2?49:11,levels=[]
 for(const [d,y,k] of [[.11,1,1],[.56,.77,.92],[.92,.29,.78],[1.03,-.24,.52]]){
  const row=[]
  for(let i=0;i<steps;i++){
   const a=tau*i/steps,n=d*(1+.053*sin(5*a)+.085*sin(3*a+.61)+r()*.094)
   row.push(earth.pt(v(x+rx*n*cos(a),h*(y+.117*r()),z+rz*n*sin(a)),c,k*(.83+.27*r())))
  }
  levels.push(row)
 }
 const center=earth.pt(v(x,h*1.076,z),c)
 for(let i=0;i<steps;i++){
  const j=(i+1)%steps
  earth.tri(center,levels[0][j],levels[0][i])
  for(let l=1;l<levels.length;l++)earth.quad(levels[l-1][i],levels[l-1][j],levels[l][j],levels[l][i])
 }
}
function banks(e,earth,limbs,bloom,pines){
 const {T,ground,block,shore}=e,{v}=earth
 const r=seeded(59527),pick=list=>list[floor(r()*list.length)]
 function leafCloud(sheet,at,rx,ry,tilt,c,k){
  const n=tilt,dx=cos(n)*rx,dz=sin(n)*rx,lean=(r()-.5)*ry*.57
  const a=v(at.x-dx,at.y-ry-lean,at.z-dz),b=v(at.x+dx,at.y-ry+lean,at.z+dz)
  const d=v(at.x-dx*.95,at.y+ry-lean,at.z-dz*.95),g=v(at.x+dx*.95,at.y+ry+lean,at.z+dz*.95)
  sheet.face(a,b,g,d,c,k)
 }
 function pine(x,y,z,h,seed){
  const lean=(r()-.5)*.31*h,a=seed
  const trunk=t=>v(x+h*.048*sin(t*5+a)+lean*t,y+h*t,z+h*.039*cos(t*3+a))
  const color=pick([0x382845,0x372c50,0x443354])
  limbs.sweep([trunk(0),trunk(.37),trunk(.62),trunk(.94)],[.046*h,.035*h,.024*h,.007*h],color,6)
  for(let n=0;n<7;n++){
   const t=.256+.109*n+r()*.072,arm=.403*(1.27-t)*(.49+.54*r())*h
   const u=a+n*2.018,to=trunk(t)
   to.x+=cos(u)*arm;to.z+=sin(u)*arm
   limbs.sweep([trunk(t-.127),to],[.019*h,.007*h],color,4)
   const span=h*(.17+.18*r())*(1.38-.49*t)
   const leaf=pick([0x473055,0x24254b,0x432a52,0x60335e])
   for(let j=0;j<3;j++){
    const anchor=to.clone().add(v((r()-.5)*span,.14*span*j,(r()-.5)*span))
    leafCloud(pines,anchor,span,.26*span+.214*span*r(),u+j*1.766,leaf,.96+.53*r())
   }
  }
 }
 function cherry(x,y,z,h,lean,near){
  const core=t=>v(x+lean*h*t+.08*h*sin(t*3.7),y+h*t,z+.053*h*sin(t*5.7))
  const dark=0x623951
  limbs.sweep([core(-.052),core(.07),core(.343),core(.478),core(.75),core(.966)],
   [.092,.061,.046,.036,.018,.004].map(a=>a*h),dark,8)
  const count=near?21:11
  for(let i=0;i<count;i++){
   const a=i*2.4+r()*.46,t=.23+.57*r(),branch=core(t)
   const span=(.268+.367*r())*(1.21-t*.62)*h
   const tip=branch.clone().add(v(span*cos(a),h*(.134+.224*r()),span*sin(a)))
   const elbow=branch.clone().lerp(tip,.43).add(v(-.071*h*sin(a),.047*h,.064*h*cos(a)))
   limbs.sweep([branch,elbow,tip],[.021*h,.014*h,.003*h],dark,5)
   const col=pick(palette)
   for(let j=0;j<(near?7:4);j++){
    const theta=j*2.176+i,s=h*(.112+.156*r())
    const end=tip.clone().add(v(.139*h*cos(theta),h*(.135*r()-.04),h*.15*sin(theta)))
    if(j%3===0)limbs.sweep([elbow,end],[.0064*h,.001*h],dark,4)
    leafCloud(bloom,end,s*1.35,s*(.51+r()*.36),theta+1.52*r(),col,.76+.53*r())
    if(near)leafCloud(bloom,end,s*1.12,s*.57,theta+1.76,pick(palette),1.2+.28*r())
   }
  }
 }
 const islands=[
  [-23.5,-7.7,8.93,3.94,1.24,13],[-14.6,-16.8,4.82,2.04,.78,8],
  [19.7,-5.6,7.94,3.54,1.29,13],[26,-18.6,7.21,5.21,1.03,12],
  [12.4,-29.7,4.63,1.48,.61,7],[-30.52,-31.6,9.14,2.21,1.28,18],
  [43.4,14.74,12.93,4.3,3.03,14],[-45.65,6.02,11.75,5.38,2.4,11],
  [-19.21,4.51,4.26,1.72,.64,6],[34.5,-44,14.86,4.6,2.52,15]
 ]
 for(const [x,z,rx,rz,h,n] of islands){
  shoal(earth,x,z,rx,rz,h,r,0x624464)
  for(let i=0;i<n;i++){
   const u=(r()*2-1)*.884,tx=x+rx*u,tz=z+rz*(r()-.5)*.61
   const ty=h*(.851-.66*u*u),H=(1.2+r()*3.31)*(1-.61*abs(u))
   if(i%5===1)cherry(tx,ty,tz,H*.76,.27*r()-.14,false)
   else pine(tx,ty,tz,H,r()*tau)
  }
 }
 for(let j=0;j<91;j++){
  const x=(r()-.5)*57,z=shore(x)+.014+r()*.78,h=.075+.49*r()**2
  if(abs(x)<1.69||abs(x+11.49)<1.06)continue
  shoal(earth,x,z,h*(.91+r()*.57),h*(.7+r()*.47),h,r,pick([0x7b647b,0x614563,0x836271]))
 }
 const bankTrees=[[-6.78,15.78,5.11,.222],[5.74,16.18,5.12,-.28],
   [-14.31,16.65,5.21,.14],[12.85,15.99,5.55,.17],[-11.63,21.7,5.28,.19],
   [4.02,24.03,6.62,-.12],[10.03,22.68,5.05,-.14],[-3.41,24.46,5.77,-.19]]
 for(const [x,z,h,l] of bankTrees){
  cherry(x,ground(x,z)-.06,z,h,l,true);block(x,z,h*.077+.183)
 }
 for(let j=0;j<26;j++){
  const x=(r()-.5)*47,z=25.9+r()*6.21
  if(j%3)pine(x,ground(x,z)-.2,z,3.1+r()*5.42,r()*tau)
  else cherry(x,ground(x,z)-.17,z,4.17+r()*2.76,r()*.27-.14,false)
 }
}
function reeds(e,leaves,plumes){
 const {shore,ground,mobile}=e,{v}=leaves
 const r=seeded(9231),pick=list=>list[floor(r()*list.length)]
 const tones=[0x8d536b,0x5c5467,0xa26b7a,0xd99186,0x68475d,0x563958]
 const silks=[0xffc4ce,0xffccd6,0xfb96b0,0xf682a4,0xffb39e,0xfaa0ba]
 function patch(x,z,h,n){
  const y=ground(x,z)
  if(y<-.48)return
  for(let j=0;j<n;j++){
   const a=tau*r(),d=r()*.36,xx=x+d*cos(a),zz=z+d*sin(a)
   const foot=ground(xx,zz)-.055,height=h*(.57+.61*r()),bend=h*(.068+.416*r())
   const w=.012+.023*r(),left=v(-sin(a)*w,0,cos(a)*w),root=v(xx,foot,zz)
   const col=pick(tones)
   const top=v(xx+cos(a)*bend,foot+height*.53,zz+sin(a)*bend)
   const mid=root.clone().lerp(top,.38).add(v(0,.104*h,0))
   const l=leaves.pt(root.clone().sub(left),col,.31),b=leaves.pt(root.clone().add(left),col,.38)
   const c=leaves.pt(mid.clone().add(left),col,.68),g=leaves.pt(mid.clone().sub(left),col,.621)
   leaves.quad(l,b,c,g);leaves.tri(g,c,leaves.pt(top,col,1.32))
   if(j%3!==0||height<.39)continue
   const stem=v(xx+.11*height+cos(a)*.066*h,foot+height*.71,zz+.073*h*sin(a))
   const bow=root.clone().lerp(stem,.536).add(v(-.04*h,.025,0))
   const u=v(.006,0,.002)
   leaves.face(root.clone().sub(u),root.clone().add(u),bow.clone().add(u),bow.clone().sub(u),col,.67)
   leaves.face(bow.clone().sub(u),bow.clone().add(u),stem.clone().add(u),stem.clone().sub(u),col,.91)
   const tip=stem.clone().add(v((.06+.085*r())*h,.381*height,.04*sin(a)*h))
   const plume=pick(silks)
   for(let k=0;k<2;k++){
    const t=a+k*PI*.5,w=.077*height
    const side=v(w*cos(t),0,w*sin(t))
    plumes.face(stem.clone().sub(side),stem.clone().add(side),tip.clone().add(side),tip.clone().sub(side),plume,.981)
   }
  }
 }
 for(let i=0;i<(mobile?264:374);i++){
  const x=r()*37-18.5,z=shore(x)+r()**1.77*2.36-.21
  if(abs(x)<1.57||abs(x+11.48)<1.19||hypot(x+5.2,z-19.45)<3.06)continue
  patch(x,z,(.59+r()*1.055)*(.471+.55*smooth(1.34,4.85,abs(x))),19)
 }
 for(let i=0;i<209;i++){
  const x=r()*39-19.5,z=16+r()*11.79
  if(abs(x)<1.77&&z<22||hypot(x+5.2,z-19.45)<3.06||hypot(x+11.49,z-15.09)<1.68)continue
  patch(x,z,.24+r()**2*.58,17)
 }
}
// A few worn slates bridge the last inches of pale earth before the
// timber starts. Their offsets align with the little path to the portal.
function threshold(e,earth){
 const {v}=earth,r=seeded(6329)
 function step(x,z,rx,rz,a){
  const top=[],bottom=[],c=[0x967181,0x8d707d,0x775e73,0xa48189][floor(4*r())]
  const y=e.ground(x,z)
  const pts=[[-.99,-.61],[-.76,-.92],[.71,-.93],[.93,-.62],[1,.45],[.74,.92],[-.8,.94],[-.96,.61]]
  const center=earth.pt(v(x,y+.044,z),c,1.09)
  for(const [dx,dz] of pts){
   const u=(dx+.061*(r()-.5))*rx,w=(dz+.094*(r()-.5))*rz
   const i=u*cos(a)-w*sin(a),k=u*sin(a)+w*cos(a)
   top.push(earth.pt(v(x+i*.96,y+.029+.009*r(),z+k*.96),c,.85+.16*r()))
   bottom.push(earth.pt(v(x+i,y-.021,z+k),c,.39))
  }
  for(let i=0;i<8;i++){
   const j=(i+1)%8;earth.tri(center,top[j],top[i]);earth.quad(top[i],top[j],bottom[j],bottom[i])
  }
 }
 for(let j=0;j<9;j++){
  const z=16.637+.536*j,split=(r()-.5)*1.08
  for(const side of [-1,1]){
   const x=(split+side*1.134)*.5
   step(x,z,.51*(1.136-split*side),.266,.024*(r()-.5))
  }
 }
 for(let i=0;i<5;i++)step(-1.46-.533*i,19.69-.052*i,.261,.612+r()*.13,.016*r())
 for(let i=0;i<250;i++){
  const a=r()*tau,x=(i%2?1:-1)*(1.211+r()**2*1.635),z=16.43+3.9*r()
  if(z<e.shore(x)+1.41)continue
  const y=e.ground(x,z)+.021,s=.012+.047*r()
  const col=palette[i%palette.length]
  earth.face(v(x-s*cos(a),y,z-s*sin(a)),v(x+.42*s*sin(a),y+.005,z-.42*s*cos(a)),
   v(x+s*cos(a),y,z+s*sin(a)),v(x-.47*s*sin(a),y+.007,z+.47*s*cos(a)),col,1.61)
 }
}
export function lakeRose(e){
 const {T}=e
 const earth=ink(e,'芦汀 · 玄石与浅湾'),limbs=ink(e,'岸樱与松枝')
 const bloom=ink(e,'水边晚樱',washMaterial(T,leaves(T,false)))
 const pines=ink(e,'远浦青松',washMaterial(T,leaves(T,true)))
 const blades=ink(e,'芦叶',washMaterial(T)),plumes=ink(e,'玫色芦花',washMaterial(T,feather(T)))
 land(e,earth);threshold(e,earth);banks(e,earth,limbs,bloom,pines);reeds(e,blades,plumes)
 const tick={value:0}
 plumes.material.onBeforeCompile=s=>{
  s.uniforms.wind=tick
  s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   transformed.x+=uv.y*.049*sin(wind*1.4+position.x*.67+position.z*.58);
   transformed.z+=uv.y*.038*cos(wind*1.73+position.z*.47);
  `)
 }
 earth.finish(false,true);limbs.finish();bloom.finish(true,false)
 pines.finish(false,false);blades.finish(false,false);plumes.finish(false,false)
 return t=>{tick.value=e.reduced?0:t}
}
