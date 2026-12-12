// The flower keeper and 小芽. Geometry is sewn in local coordinates; no
// extracted characters, sprite planes or external texture downloads.
export function init(env) {
  const {T,scene,ground,player,near,block,toast,camera} = env
  const {sin,cos,PI,atan2,exp,hypot,sqrt,abs,min,max,floor} = Math
  const tau = PI * 2, X = -1.9, Z = 19, yaw = -1.388
  const V = (x,y,z) => new T.Vector3(x,y,z)
  const clamp = (x,a=0,b=1) => max(a,min(x,b))
  const soft = (a,b,v) => { const t = clamp((v-a)/(b-a)); return t*t*(3-2*t) }
  const hue = c => new T.Color(c)
  const dye = (c,d,w) => hue(c).lerp(hue(d),clamp(w))
  const signs=[-1,1]
  const node = (parent,name,x=0,y=0,z=0) => {
    const n = new T.Group()
    n.name = name; n.position.set(x,y,z); parent.add(n)
    return n
  }
  const top=ground(X,Z)
  const gardener=node(scene,'守花人',X,top,Z)
  gardener.rotation.y=yaw
  block(X,Z,.47)
  const worldY = (x,z) => ground(X + x*cos(yaw) + z*sin(yaw), Z + z*cos(yaw) - x*sin(yaw))
  const coat=node(gardener,'靛蓝背带裤')
  const head=node(coat,'雏菊帽',0,1.036,.026)
  const arm=node(coat,'托起种子',-.202,.611,0)
  const seed=node(scene,'三叶种子')
  seed.rotation.order='YXZ'
  seed.rotation.y=yaw+.31
  const FUR=1, CLOTH=2, TWEED=3, LEATHER=4, GLOW=5, MASK=6, EYE=7, BRASS=8, STRIPE=9, WOOL=10, NOSE=11
  // Identical attribute layouts let a whole limb including its embroidery,
  // jewellery, shirt and fur share a draw call. No per-frame texture uploads.
  // The shared Lambert pass keeps real cast shadows and skylight without
  // laying the same white dielectric reflection over every kind of pigment.
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const clock=env.frame?.airTime || {value:0}
  const eyeAim={value:new T.Vector2()}, lid={value:0}
  material.customProgramCacheKey=()=>'flower-keeper-gouache-1'
  material.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec3 fibre; varying vec3 vFibre, vLocal;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vFibre=fibre; vLocal=position;')
    s.uniforms.gardenDay=env.frame?.sunFlux||{value:1}
    s.uniforms.spell=env.frame?.dreamAmount||{value:0}
    s.uniforms.seedLight={value:seed.position}
    s.uniforms.gardenSun=env.frame?.sunDir||{value:V(-.72,.66,-.2).normalize()}
    s.uniforms.gardenTime=clock
    s.uniforms.eyeAim=eyeAim
    s.uniforms.closeLid=lid
    s.fragmentShader = `
      uniform vec3 seedLight,gardenSun;
      uniform vec2 eyeAim;
      uniform float gardenDay,gardenTime,closeLid,spell;
      varying vec3 vFibre, vLocal;
      float ring(vec2 p,float r,float blur){
        return 1.-smoothstep(r-blur,r+blur,length(p));
      }
      float stain(vec2 q,vec2 center,vec2 radii){
        vec2 p=(q-center)/radii; return exp(-dot(p,p));
      }
    ` + s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float fabric=vFibre.z;
        vec2 thread=6.2831853 * vFibre.xy;
        float fit=1.-smoothstep(.6,3.8,max(fwidth(thread.x),fwidth(thread.y)));
        float gloss=0.;
        if(fabric>.5 && fabric<3.5){
          float textureScale=.058;
          float yarn=.62*sin(thread.x+thread.y*.75)+.39*cos(thread.y*1.5);
          yarn+=.29*sin(thread.x*.32+thread.y*.39);
          if(fabric<1.5){
            yarn=.41*sin(thread.x+2.2*sin(.38*thread.y+sin(thread.x*.71)))
              + .52*sin(thread.x*1.85+3.*sin(.13*thread.y+thread.x));
          }else if(fabric>2.5){
            // Woven herringbone, anchored to a curved panel not to the view.
            float chevron=abs(fract(vFibre.x*.15)-.5)*6.6667;
            yarn=.78*sin(6.2831853*chevron+thread.y)+.31*cos(thread.x*2.);
            textureScale=.105;
          }
          diffuseColor.rgb*=1.+fit*yarn*textureScale;
        }else if(fabric>5.5 && fabric<6.5){
          vec2 p=vec2(abs(vLocal.x),vLocal.y);
          float front=smoothstep(.04,.22,vLocal.z);
          // The face is one continuous sculpt. The blaze and freckles curve
          // with the cheek and lower jaw; no floating face decals.
          float curl=sin(124.*p.x+44.*p.y)+.6*cos(376.*p.x-36.*p.y);
          float saddle=.028+.186*stain(p,vec2(.175,.032),vec2(.132,.41))
             -.62*max(p.x-.29,0.)+.0028*curl;
          float beard=smoothstep(-.012,.012,saddle-p.y)*front;
          float edgeAA=clamp(.65*fwidth(p.y),.001,.012);
          vec3 cream=mix(vec3(.91,.49,.325),vec3(1.,.776,.503),
             smoothstep(-.303,-.102,p.y));
          // Two washes of peach and three short, sloping marks under the eyes.
          vec2 cheek=p-vec2(.244,-.089);
          float blush=stain(cheek,vec2(0.),vec2(.088,.045));
          float dab=smoothstep(.49,.71,blush+.04*sin(162.*cheek.x+71.*cheek.y));
          float hatch=0.;
          for(int k=-1;k<=1;k++)
            hatch+=ring(vec2((cheek.x-.43*cheek.y-.018*float(k))*2.5,cheek.y+.008),.010,edgeAA*1.8);
          cream=mix(cream,vec3(1.,.228,.146),.55*blush+.135*dab+.24*min(1.,hatch));
          cream+=vec3(.083,.088,.057)*stain(cheek,vec2(-.046,.021),vec2(.029,.008));
          float fleck=ring(p-vec2(.227,-.061),.0065,edgeAA)
              +ring(p-vec2(.251,-.052),.0046,edgeAA)
              +ring(p-vec2(.264,-.074),.0075,edgeAA);
          cream=mix(cream,vec3(.79,.264,.024),min(1.,fleck)*.81);
          vec3 fur=mix(diffuseColor.rgb,cream,beard);
          float occlusion=.21*stain(p,vec2(.156,.051),vec2(.079,.095))
            +.47*stain(p,vec2(0.,-.099),vec2(.093,.031))
            +.22*stain(p,vec2(0.,-.159),vec2(.099,.057));
          // A soft band beneath the visor anchors the brow to the cap.
          float shade=smoothstep(.077,.105,p.y+.078*vLocal.x-.218*p.x*p.x);
          diffuseColor.rgb=fur*(1.-front*occlusion)*mix(vec3(1.),vec3(.85,.63,.64),front*shade);
        }else if(fabric>6.5 && fabric<7.5){
          // A domed eye with pigment under the cornea. The iris can follow
          // the seed while the lid closes independently.
          vec2 p=vFibre.xy;
          float feather=clamp(.5*fwidth(p.y),.014,.115);
          vec2 q=(p-eyeAim)*vec2(1.,1.04);
          q.y=q.y*(1.-closeLid*.92)+closeLid*(.16-.22*p.x*p.x);
          q.x+=sign(vLocal.x)*.049;
          float r=length(q);
          float value=.15+.85*smoothstep(-.32,.67,-q.y);
          float grain=sin(atan(q.y,q.x)*31.+4.*r)*.045;
          vec3 iris=mix(vec3(.019,.007,.005),vec3(.524,.183,.028),value+grain);
          vec3 pupil=vec3(.009,.004,.008);
          iris=mix(iris,pupil,ring(q,.624,feather));
          iris=mix(vec3(.062,.019,.008),iris,ring(q,.829,feather));
          vec3 sclera=mix(vec3(.83,.633,.40),vec3(.43,.226,.196),smoothstep(.4,1.,p.y));
          vec3 eye=mix(sclera,iris,ring(q,.937,feather));
          float edge=ring(p,.958-.058*p.y,feather)*(1.-smoothstep(.35,.85,closeLid));
          diffuseColor.rgb=mix(vec3(.016,.006,.009),eye,edge);
          gloss=(ring(q-vec2(-.238,.332),.196,feather)+.75*ring(q-vec2(.186,.108),.077,feather)
            +.061*stain(q,vec2(0.,.369),vec2(.48,.193)))*edge;
        }else if(fabric>8.5 && fabric<9.5){
          float ink=abs(fract(vFibre.x)-.5);
          diffuseColor.rgb*=.898+.080*sin(thread.x*.43+thread.y*.041)+.028*cos(thread.y*.46);
          float aa=clamp(fwidth(vFibre.x),.015,.22);
          float line=1.-smoothstep(.127-aa,.127+aa,ink);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.91,.223,.113),line);
        }else if(fabric>10.5){
          // A red wash, a berry-coloured lower plane and a curved, tapered
          // brush mark anchored to the snout, not a travelling white specular.
          vec2 q=(vLocal.xy+vec2(0.,.023))/vec2(.098,.088);
          float a=clamp(.52*fwidth(q.y),.026,.18);
          float level=q.y-.42*q.x-.36*q.x*q.x;
          float rose=.42*smoothstep(-.52-a,-.23+a,level)+.58*smoothstep(-.93,.31,level);
          float coral=smoothstep(-.24,.76,level);
          diffuseColor.rgb=mix(vec3(.49,.012,.042),vec3(.907,.035,.026),rose)
             +coral*vec3(.145,.081,.035);
          vec2 mark=q-vec2(-.306,.465);
          float crescent=ring(vec2(mark.x*.57,mark.y-.49*mark.x+1.19*mark.x*mark.x),.119,a);
          float point=ring(q-vec2(-.595,.209),.065,a);
          gloss=(.88*crescent+.5*point)*smoothstep(.414,.447,vLocal.z);
        }
      `)
      .replace('#include <opaque_fragment>',`
        // Two sources: sunlight with real occlusion, and the broad, soft
        // lantern key on the side of the path where the little seed hovers.
        vec3 wn=inverseTransformDirection(normal,viewMatrix);
        vec3 key=normalize(mix(vec3(-.65,.58,-.55),gardenSun,.24));
        vec3 pigment=diffuseColor.rgb;
        vec3 paper=vec3(.3,.5,.2);
        float solar=dot(reflectedLight.directDiffuse,paper)/max(.011,dot(pigment,paper));
        float plane=.68*dot(wn,key)+.38*smoothstep(.02,.68,solar);
        float air=clamp(.45*fwidth(plane),.018,.14);
        float wash=smoothstep(-.016-air,.097+air,plane);
        float sun=smoothstep(.515-air,.607+air,plane);
        float light=.53*wash+.18*sun+.29*smoothstep(-.45,.73,plane);
        float hour=min(1.,gardenDay+.29*spell);
        vec3 shade=mix(vec3(.409,.489,.761),vec3(1.,.986,.939),hour);
        vec3 ramp=mix(vec3(.396,.39,.547),vec3(1.074,1.057,.962),light);
        if(fabric>5.5 && fabric<6.5){
          // Use the broad plane of the head rather than the tiny changes
          // in normal around each cheek, dimple, eye socket and smile.
          float arc=dot(vLocal,vec3(-1.11,1.62,1.76));
          float jaw=mix(plane,arc,.69);
          float tone=.48*smoothstep(-.066-air,.207+air,jaw)+.52*smoothstep(-.37,.67,jaw);
          ramp=mix(vec3(.573,.368,.414),vec3(1.056,.995,.927),tone);
          shade=mix(shade,vec3(1.,.858,.787),.29);
        }else if(fabric>2.5 && fabric<3.5){
          ramp*=mix(vec3(.90,.88,1.03),vec3(1.,1.25,1.115),wash);
        }else if(fabric>3.5 && fabric<4.5){
          ramp*=vec3(.76,.655,.619)*mix(.54,1.,smoothstep(.016,.139,vLocal.z));
        }else if(fabric>1.5 && fabric<2.5){
          // A darker blue at the trouser cuffs, where the folds meet.
          float blue=smoothstep(.032,.16,pigment.b-pigment.r);
          ramp*=1.-.41*blue*(1.-smoothstep(.21,.49,vLocal.y));
        }
        outgoingLight=mix(pigment*ramp*shade,outgoingLight,.294);
        vec3 ray=(viewMatrix*vec4(seedLight,1.)).xyz+vViewPosition;
        float bounce=(1.-smoothstep(.11,1.22,length(ray)))*(1.-gardenDay);
        float incidence=max(0.,dot(normal,ray)/max(.012,length(ray)));
        outgoingLight+=pigment*vec3(.81,.351,.127)*incidence*bounce*bounce;
        float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        float daylight=.59+.41*hour;
        if(fabric>10.5){
          outgoingLight=mix(outgoingLight,pigment*daylight,.764)
            +gloss*daylight*vec3(.32,.475,.348);
        }else if(fabric>6.5 && fabric<7.5){
          // The two authored glints are the only whites on the iris.
          outgoingLight=pigment*daylight+gloss*daylight*vec3(1.32,1.22,1.18);
        }else if(fabric>4.5 && fabric<5.5){
          float pulse=.967+.033*sin(gardenTime*4.1);
          float gold=smoothstep(-.115,-.054,vLocal.y-.34*vLocal.x);
          vec3 lantern=mix(vec3(1.03,.79,.72),vec3(1.21,1.12,.878),gold);
          outgoingLight=mix(outgoingLight,pigment*lantern*pulse,.83);
        }else if(fabric>7.5 && fabric<8.5){
          float flash=smoothstep(.74,.88,plane);
          outgoingLight+=vec3(.89,.485,.115)*daylight*(.118+.44*flash);
        }else if(fabric>.5){
          // A thin gold edge on sun-facing cloth only. Other silhouettes
          // stay slightly inkier than their interior, without an outline mesh.
          float edgeLight=smoothstep(.24,.66,dot(wn,gardenSun));
          float fringe=smoothstep(.53,.83,edge);
          outgoingLight*=1.-.18*fringe;
          outgoingLight+=fringe*edgeLight*sqrt(max(pigment,vec3(0.)))*vec3(.35,.28,.18)*daylight;
        }
        #include <opaque_fragment>
      `)
  }

  class Skin {
    constructor(parent) {
      this.parent=parent; this.p=[]; this.c=[]; this.f=[]; this.i=[]; this.seams=[]
    }
    grid(w,h,point,wrap=true) {
      const base = this.p.length/3
      for(let j=0;j<=h;j++){
        for(let i=0;i<=w;i++){
          const [x,y,z,c,u=0,v=0,f=0] = point(i/w,j/h,i,j)
          this.p.push(x,y,z); this.c.push(c.r,c.g,c.b); this.f.push(u,v,f)
          const k = base + j*(w+1) + i
          if(i<w && j<h)this.i.push(k,k+1,k+w+1, k+1,k+w+2,k+w+1)
        }
        if(wrap)this.seams.push([base+j*(w+1),base+j*(w+1)+w])
      }
    }
    // Profile rows: height, width, depth, center-offset z, center-offset x.
    turn(rows,w,paint,finish=0,warp=null) {
      this.grid(w,rows.length-1,(u,v,i,j)=>{
        const [y,rx,rz,cz=0,cx=0]=rows[j], a=u*tau
        let p=[cx+rx*sin(a),y,cz+rz*cos(a)]
        if(warp)p=warp(...p,a,v,j)
        const col=typeof paint==='function'?paint(...p,a,v,j):hue(paint)
        return [...p,col,u*(finish===STRIPE?19:122),p[1]*72,finish]
      })
    }
    oval(x,y,z,rx,ry,rz,paint,finish=0,w=16,h=10) {
      const rows=[]
      for(let i=0;i<=h;i++) {
        const a=PI*(i/h-.5), s=max(.0002,cos(a))
        rows.push([y+ry*sin(a),rx*s,rz*s,z,x])
      }
      this.turn(rows,w,paint,finish)
    }
    // A swept tapered section with a transported normal, used for both
    // organic stems and the folded cuffs that follow the elbows.
    sweep(points,radii,color,steps=12,sides=8,finish=0) {
      const path = new T.CatmullRomCurve3(points.map(p=>V(...p)))
      const frames = path.computeFrenetFrames(steps,false)
      const rows = Array.from({length:steps+1},(_,j)=>path.getPointAt(j/steps))
      const base = hue(color)
      this.grid(sides,steps,(u,v,i,j)=>{
        const k = v*(radii.length-1), l=min(radii.length-2,Math.floor(k))
        const r = radii[l]+(radii[l+1]-radii[l])*(k-l)
        const p = rows[j].clone().addScaledVector(frames.normals[j],r*sin(tau*u))
          .addScaledVector(frames.binormals[j],-r*cos(tau*u))
        return [p.x,p.y,p.z,base,u*(finish===STRIPE?9:28),v*36,finish]
      })
    }
    bake() {
      const geo = new T.BufferGeometry()
      for(const [key,val] of [['position',this.p],['color',this.c],['fibre',this.f]]){
        geo.setAttribute(key,new T.Float32BufferAttribute(val,3))
      }
      geo.setIndex(this.i); geo.computeVertexNormals()
      const normals=geo.getAttribute('normal')
      for(const [a,b] of this.seams){
        const n = V().fromBufferAttribute(normals,a).add(V().fromBufferAttribute(normals,b)).normalize()
        normals.setXYZ(a,n.x,n.y,n.z); normals.setXYZ(b,n.x,n.y,n.z)
      }
      const m = new T.Mesh(geo,material)
      m.castShadow=true; m.receiveShadow=true
      this.parent.add(m)
      return m
    }
  }

  // The garment cuts share a small set of rails. A stitched edge follows
  // the same curve as the folded lip instead of sitting on a flat decal.
  const base=new Skin(gardener), body=new Skin(coat), lift=new Skin(arm)
  const denim=0x244581, denimDark=0x17315b, seam=0xffcf75, brass=0xe29a2e
  const fur=0x353951, linen=0xffdfa7, glove=0xffeed0
  function sew(g,edge,count,color=seam,r=.00175) {
    for(let i=0;i<count;i++){
      const p=(i+.135)/count,q=(i+.805)/count
      g.sweep([edge(p),edge(q)],[r*.6,r,r*.6],color,2,4)
    }
  }
  function rivet(g,x,y,z,r){
    g.oval(x,y,z,r*1.16,r*1.16,r*.46,0x683413,0,12,6)
    g.oval(x,y,z+r*.38,r,r,r*.47,brass,BRASS,14,7)
    g.oval(x,y,z+r*.74,r*.51,r*.51,r*.26,0xf3b443,BRASS,10,5)
  }
  for(const s of signs){
    // Soft leather boots, flared rubber soles, laces and rolled cuffs.
    const x=.139*s, y=worldY(x,.035)-top
    const sole=[
      [-.031,.096,.129,.035],[.006,.123,.17,.052],[.038,.125,.175,.055],
      [.045,.125,.174,.055],[.051,.123,.172,.055],[.064,.12,.169,.054],
      [.099,.117,.158,.052],[.131,.103,.139,.034],[.145,.095,.108,.009],
      [.17,.098,.098,-.009],[.184,.109,.101,-.008],[.198,.106,.1,-.008],
      [.21,.078,.072,-.006],[.211,.0001,.0001,0]
    ]
    const shoeShape=(a,h,z)=>[
      a+.139*z*s,h+(worldY(a,z)-top-y)*(1-soft(.039,.155,h-y)),z
    ]
    base.turn(sole.map(([h,w,d,z])=>[h+y,w,d,z,x]),24,
      (x,h,z,a,k,j)=>hue(j<3?0x422431:j===3?0x82442a:j===4?0xd09446:j===10?0x81321b:0xc16432)
        .multiplyScalar(.86+.08*cos(a)+.09*sin(3*a+8*k)),LEATHER,shoeShape)
    sew(base,u=>{
      const a=(u*2-1)*1.47
      return shoeShape(x+.121*sin(a),y+.063,.054+.17*cos(a))
    },13,0xe9a254,.0021)
    for(const h of [.125,.147]){
      const d=h<.13?.18:.132
      base.sweep([[-.067,d-.038],[0,d+.004],[.064,d-.034]].map(([a,z])=>shoeShape(x+a,y+h,z)),
        [.005,.009,.005],0x783218,7,6)
      for(const t of signs)base.oval(...shoeShape(x+t*.058,y+h,d-.029),.012,.011,.008,brass,BRASS,8,5)
    }
    base.turn([
      [.169,.099,.086],[.179,.111,.097],[.188,.124,.104],[.214,.128,.112],
      [.227,.119,.11],[.236,.123,.12],[.258,.121,.125],[.289,.134,.146],
      [.33,.132,.134],[.38,.1,.111]
    ].map(([h,r,d])=>[h+y*(1-soft(.198,.384,h)),r,d,.001,x]),21,
      (x,h,z,a,v,j)=>hue(j<2?denimDark:j===2?0x7694ab:j<5?0x587ca7:denim)
        .multiplyScalar(.92+.075*cos(8*a)+.088*sin(18*v+a)),CLOTH)
  }
  base.bake()
  const shirt=[
    [.374,.208,.165],[.435,.236,.186],[.486,.232,.185],
    [.56,.222,.169],[.617,.222,.152],[.664,.205,.139],
    [.696,.154,.119],[.73,.118,.1],[.768,.066,.066]
  ]
  body.turn(shirt,56,(x,y,z,a)=>hue(linen).multiplyScalar(
    (.96-.45*soft(.56,.659,y))*(.94+.06*cos(a*8))*(1-.18*soft(.18,.227,abs(x)))),STRIPE)
  const trousers=[
    [.253,.185,.111],[.27,.232,.148],[.302,.254,.184],[.332,.263,.199],
    [.369,.267,.21],[.397,.26,.21],[.439,.255,.201],[.46,.255,.2],
    [.47,.264,.207],[.48,.261,.207],[.486,.251,.197],[.49,.237,.188]
  ]
  body.turn(trousers,48,(x,y,z,a,v,j)=>hue(j===7?denimDark:j===9?0x3f689f:denim)
    .multiplyScalar(.9+.08*cos(a*8-v*2)+.1*v-.27*exp(-(x*x/.004+(y-.26)**2/.003))),CLOTH,
    (x,y,z,a,v)=>[x,y+.009*(1-v)*sin(a*2+.2),z*(1+.032*sin(a*9+3*v))])
  const bib=[
    [.411,.179,.215,.257],[.469,.168,.214,.257],[.49,.158,.201,.24],
    [.54,.153,.188,.234],[.584,.15,.175,.228],[.593,.151,.179,.228],[.601,.149,.171,.228]
  ]
  body.grid(20,bib.length-1,(u,v,i,j)=>{
    const [y,w,d,r]=bib[j],x=(u*2-1)*w
    const h=y+.008*(u-.5)
    return [x,h,d*sqrt(1-(x/r)**2)+.003*sin(10*u),hue(j===5?0x6792bc:denim)
      .multiplyScalar(.98-.11*v),x*111,h*99,CLOTH]
  },false)
  for(const s of signs){
    const strap=[[.109,.578,.154],[.111,.617,.148],[.123,.658,.12],[.133,.691,.074],
      [.134,.709,-.004],[.126,.695,-.08],[.091,.651,-.139],[.023,.593,-.17],
      [-.041,.542,-.183],[-.116,.475,-.186]]
    body.grid(10,strap.length-1,(u,v,i,j)=>{
      const [x,y,z]=strap[j],a=tau*u,t=clamp((j-2)/4)*PI
      return [s*(x+.031*sin(a)),y+.012*cos(a)*sin(t),z+.013*cos(a)*cos(t)+s*.005,
        hue(denim).multiplyScalar(.86+.14*cos(a)),u*8,v*44,CLOTH]
    })
    const bx=s*.11
    body.sweep([[bx-.032,.615,.151],[bx-.029,.584,.163],[bx,.577,.171],
      [bx+.029,.584,.155],[bx+.032,.615,.148]], [.006,.007,.007,.006],brass,9,7,BRASS)
    rivet(body,bx,.577,.163,.02)
    // Rounded hip pockets curl around the back. Gold thread is set off the
    // contact seam so that the denim does not shimmer at grazing angles.
    const hip=(u,v)=>{
      const a=s*(.609+u*1.058),r=.258+.016*sin(PI*v)+.007*v
      return [r*sin(a),.333+.057*u+.095*v-.022*sin(PI*u),.209*cos(a)*(1+.018*sin(v*PI))]
    }
    body.grid(12,5,(u,v)=>[...hip(u,v),hue(0x315e93),u*30,v*16,CLOTH],false)
    sew(body,u=>{const [x,y,z]=hip(u,.86);return[x*1.007,y,z*1.007]},10)
    rivet(body,...hip(.077,.865),.0125)
  }
  const pocket=(u,v)=>{
    const f=u*2-1,x=f*.089,y=.357+.038*abs(f)+(.513-.357-.038*abs(f))*v
    const z=.217*sqrt(1-(x/.271)**2)+.012+.003*cos(PI*f)-.013*soft(.45,.52,y)
    return [x,y,z]
  }
  body.grid(14,7,(u,v,i,j)=>[...pocket(u,v),hue(j===6?0x4479ad:0x2a548e)
    .multiplyScalar(.91+.07*sin(17*u+v)),u*22,v*16,CLOTH],false)
  for(const v of [.055,.966])body.sweep(
    Array.from({length:13},(_,i)=>pocket(i/12,v)),[.001,.003,.003,.001],0x365b8e,13,6,CLOTH)
  // Workwear needs to read from the far bank as well as from the front.
  for(const s of signs){
    const backPocket=(u,v)=>{
      const q=2*u-1,x=s*(.113+.079*q)
      const y=.305+.03*abs(q)+v*(.137-.026*abs(q))
      return [x,y,-(.205+.012*sin(PI*v))*sqrt(1.-(x/.27)**2)-.01]
    }
    body.grid(12,7,(u,v,i,j)=>[...backPocket(u,v),hue(j===6?0x42699b:0x2b5184),u*19,v*16,CLOTH],false)
    for(const v of [.084,.913])sew(body,u=>{
      const [x,y,z]=backPocket(.028+.944*u,v)
      return [x,y,z-.0025]
    },8,0xf5b068)
    for(const u of [.046,.954])sew(body,v=>{
      const [x,y,z]=backPocket(u,v)
      return [x,y,z-.0025]
    },6,0xf5b068)
  }
  for(const s of [0,1]){
    sew(body,u=>{const [x,y,z]=pocket(u,s?.93:.069);return [x*.978,y,z+.002]},9)
    sew(body,u=>{const [x,y,z]=pocket(s*.948+.026,u);return [x,y,z+.002]},6)
  }
  // An embroidered seedling on the bib mirrors the companion's crown.
  body.sweep([[0,.399,.231],[.003,.442,.233],[-.006,.473,.232]],[.003,.004,.001],0x83b76c,5,5)
  for(const s of signs)body.sweep([[.002,.431,.233],[.022*s,.453,.234],[.044*s,.464+.017*s,.234]],
    [.001,.015,.012,.0001],s<0?0xdbe76f:0x98d953,7,7)
  // A twisted golden neckerchief. Folded ribbons rather than round ropes.
  body.turn([[.632,.152,.143],[.643,.181,.161],[.653,.211,.18],[.665,.216,.185],
    [.679,.202,.177],[.688,.217,.182],[.707,.221,.19],[.725,.206,.17],[.743,.162,.149]],
    44,(x,y,z,a,v,j)=>hue(j===4?0xd87512:0xffad16).multiplyScalar(.87+.125*cos(a*3-6*v)),CLOTH,
    (x,y,z,a,v)=>[x,y-.034*cos(a+.52+.38*v)+.003*cos(5*a+v),z])
  body.oval(.156,.657,.156,.06,.052,.059,0xf59513,CLOTH)
  body.sweep([[.128,.608,.158],[.14,.631,.2],[.165,.67,.209],[.191,.688,.159]],
    [.006,.008,.009,.005],0xffb223,10,8,CLOTH)
  for(const j of [0,1]){
    body.grid(6,13,(u,v)=>{
      const w=sin(PI*v)**.72*(u-.5)
      return [.169+v*(j?.258:.159),.651+sin(v*PI)*(.058-j*.05)-(.035+.059*j)*v+.098*w,
        .132+.03*sin(v*PI+.8*j)+.014*sin(tau*u)-.166*j*v,
        hue(j?0xe4850a:0xffb517).multiplyScalar(.91+.12*cos(tau*u)),u*9,v*28,CLOTH]
    },false)
  }
  function sleeve(g,path,cuff,forearm){
    g.sweep(path,[.054,.102,.105,.103,.093,.083,.082,.081],linen,14,32,STRIPE)
    g.sweep(cuff,[.077,.09,.094,.089,.093,.077,.063],0xffddae,9,32,STRIPE)
    g.sweep(forearm,[.058,.066,.06,.052,.041],fur,9,14,FUR)
  }
  const greetArm=node(coat,'挥手',.177,.607,0),right=new Skin(greetArm)
  sleeve(right,[[.167,.611,-.011],[.265,.567,.012],[.311,.515,.039],[.332,.471,.068]],
    [[.299,.53,.031],[.321,.49,.055],[.332,.472,.066],[.337,.456,.074]],
    [[.325,.481,.062],[.357,.404,.103],[.346,.341,.146]])
  right.sweep([[.36,.424,.095],[.355,.407,.105],[.353,.384,.119],[.349,.36,.134]],
    [.048,.069,.071,.068,.054],0xfadbb4,10,16,CLOTH)
  const wrist=node(greetArm,'手套',.175,-.258,.136), fingers=new Skin(wrist)
  fingers.oval(0,-.016,.007,.079,.073,.061,glove,CLOTH,17,10)
  for(let i=0;i<3;i++){
    const x=(i-1)*.041
    fingers.sweep([[x,-.034,.022],[x*1.08,-.072,.023],
      [x*1.19,-.111+.013*abs(i-1),.029]],
      [.021,.029,.029,.024,.018,.001],glove,10,9,CLOTH)
    fingers.oval(x*1.17,-.096+.013*abs(i-1),.026,.023,.019,.023,glove,CLOTH,10,7)
  }
  fingers.sweep([[.04,-.002,.011],[.073,-.008,.025],[.102,-.043,.025]],
    [.031,.035,.033,.023,.002],glove,9,9,CLOTH)
  fingers.bake()
  const waveMesh=right.bake()
  waveMesh.position.copy(greetArm.position).negate()
  body.bake()
  sleeve(lift,[[0,0,0],[-.112,-.053,.019],[-.18,-.056,.082],[-.222,-.025,.137]],
    [[-.189,-.053,.095],[-.222,-.028,.143],[-.236,-.006,.161]],
    [[-.22,-.022,.141],[-.288,.049,.202],[-.353,.082,.241]])
  lift.sweep([[-.294,.048,.206],[-.311,.06,.218],[-.328,.07,.227],[-.348,.075,.236]],
    [.056,.069,.067,.068,.054],0xfadbb4,10,16,CLOTH)
  lift.oval(-.382,.086,.247,.092,.053,.085,glove,CLOTH,20,11)
  for(let i=0;i<3;i++){
    const z=.204+.046*i,dx=.016*abs(i-1)
    lift.sweep([[-.403,.077,z],[-.454+dx,.094,z],[-.496+dx,.118+.005*i,z+.006*i]],
      [.023,.031,.03,.025,.017,.001],glove,10,9,CLOTH)
    lift.oval(-.48+dx,.109+.005*i,z+.005*i,.022,.022,.023,glove,CLOTH,10,7)
  }
  lift.oval(-.338,.122,.188,.037,.058,.036,glove,CLOTH,12,8)
  lift.bake()
  // The cheeks, short snout, brow and chin form a single uninterrupted mesh.
  const face=new Skin(head),lids=node(head,'眼睑',0,.046,0),eyes=new Skin(lids)
  const width=y=>.402*(1+.064*exp(-((y+.088)**2)/.008)-.078*soft(.02,.232,y))
  const relief=(x,y)=>
    .062*exp(-(x*x/.014+(y+.039)**2/.0069))+
    .042*exp(-((abs(x)-.196)**2/.012+(y+.102)**2/.0052))-
    .014*exp(-((abs(x)-.157)**2/.0037+(y-.052)**2/.004))-
    .011*exp(-(x*x/.0067+(y+.169)**2/.0016))
  const surf=(x,y)=>{
    const origin=.349*sqrt(max(0,1-(x/width(y))**2-(y/.336)**2))
    return origin+relief(x,y)*soft(.046,.19,origin)
  }
  face.grid(84,50,(u,v)=>{
    const a=tau*u,b=PI*(v-.5),r=max(.00001,cos(b))
    const y=.336*sin(b),x=width(y)*r*sin(a),z=.349*r*cos(a)
    return [x,y,z+relief(x,y)*soft(.046,.19,z),dye(0x24243c,0x564865,.41+.46*cos(a)+sin(5*a)*.09)
      .multiplyScalar(.92+.12*sin(b*3)-.12*cos(a*9+sin(4*b))),u*190,v*132,MASK]
  })
  for(const s of signs){
    // Folded semicircular ears with a dark lip and a shallow rose concha.
    const ear=[[.002,-.056],[.78,-.041],[.94,-.02],[1,.003],[.975,.019],[.83,.039],
      [.79,.041],[.705,.036],[.61,.022],[.53,.008],[.34,-.005],[.002,-.011]]
    face.grid(30,ear.length-1,(u,v,i,j)=>{
      const [r,d]=ear[j],a=tau*u
      return [s*(.376+.111*r*sin(a)+.27*d),-.016+.099*r*cos(a)+.014*r*sin(a),
        .003+d-.027*r*sin(a),hue(j<6?fur:j===6?0xe89c80:j===7?0xf29b78:j<10?0xdb735a:0x813840),
        u*61,v*39,FUR]
    })
    // Soft interrupt in the cheek contour, tangent to the pelt.
    for(let i=0;i<2;i++){
      const x=.386-.018*i,y=-.095-.041*i
      face.sweep([[s*(x-.061),y+.032,.045],[s*(x-.018),y+.006,.047],[s*(x+.031-i*.008),y-.003,.056]],
        [.014,.034,.021,.0001],0x4a3b4c,7,8,FUR)
    }
    const cx=.15*s
    eyes.grid(40,12,(u,v)=>{
      const a=tau*u,qx=sin(a)*v,qy=cos(a)*v
      const x=cx+.0525*qx*(1+.083*qy),dy=.072*qy+.002*s*qx+.006*qx*qx
      return [x,dy,surf(x,.046+dy)+.0038+.032*(1-v*v),hue(0xffffff),qx,qy,EYE]
    })
    const brow=[]
    for(let i=0;i<9;i++){
      const q=i/8,x=s*(.121+.087*q),y=.126+.014*sin(PI*q)-.003*q
      brow.push([x,y,surf(x,y)+.004])
    }
    face.sweep(brow,[.001,.009,.009,.007,.0001],0x462429,11,7,FUR)
  }
  const lens=eyes.bake()
  lens.castShadow=false
  const glass=lens.geometry.attributes.position
  const open=glass.array.slice(),shut=open.slice()
  for(let i=0;i<glass.count;i++){
    const x=open[i*3],q=eyes.f[i*3],v=eyes.f[i*3+1]
    const y=.016*(1.-q*q)+v*.0055
    shut[i*3+1]=y; shut[i*3+2]=surf(x,.046+y)+.005+.007*(1.-q*q-v*v)
  }
  // Close both lids over the iris and keep the curved contact line flush
  // with the face. Only update the tiny lens buffer during an actual blink.
  function blink(k){
    if(lid.value===k)return
    lid.value=k
    for(let i=0;i<glass.array.length;i++)glass.array[i]=open[i]+(shut[i]-open[i])*k
    lids.position.z=.015*sin(PI*k)
    glass.needsUpdate=true
  }
  const nose=[]
  for(let i=0;i<=20;i++){
    const t=PI*(i/20-.5),h=sin(t),r=max(.0001,cos(t))
    nose.push([-.023+.088*h,.098*r*(1+.075*h),.092*r,.395-.005*h])
  }
  face.turn(nose,36,0xff4439,NOSE)
  const mouth=(q,v)=>{
    const x=.089*q+.003,y=-.144+.019*(q*q)+.005*q-.052*(1-q*q)*v
    return [x,y,surf(x,y)+.003]
  }
  face.grid(24,11,(u,v)=>{
    const q=u*2-1
    return [...mouth(q,v),dye(0x4f1820,0xff9376,soft(.551,.673,v-.42*(q+.13)**2))]
  },false)
  face.sweep(Array.from({length:13},(_,i)=>mouth(i/6-1,0)),[.003,.004,.004,.003],0x55222c,14,6)
  for(const s of signs){
    const [x,y,z]=mouth(s,0)
    face.oval(x,y,z,.005,.005,.004,0x823927,0,8,5)
  }

  // Eight bias-cut panels with eased lower folds. The cap leans toward the
  // flower pin; the crown and visor use separate pattern coordinates.
  const cap=[
    [.124,.268],[.112,.354],[.118,.391],[.134,.396],[.196,.389],[.205,.398],
    [.195,.426],[.214,.449],[.25,.473],[.307,.477],[.361,.438],[.412,.361],
    [.45,.265],[.477,.172],[.49,.088],[.491,.025],[.49,.001]
  ]
  const capAt=(r,h,a,extra=0)=>{
    const lo=soft(.125,.368,h)
    const seam=sin(4*a)**2
    const folds=(.014*sin(23*a+8*h)+.012*sin(12*a-6*h))*exp(-((h-.23)**2/.003))
    const drift=(.052*seam-.029)*soft(.176,.26,h)
    const radial=r*(1+folds+drift)+extra
    const x=radial*sin(a)-lo*.067
    const z=radial*cos(a)*.936-.013-.053*lo
    return [x,h-.119*x+.043*cos(a)*(1-lo)+.005*sin(a*3)+
      .012*seam*soft(.208,.36,h)*soft(0,.181,r),z]
  }
  const evergreen=0x116259,shade=0x0d383a
  face.grid(96,cap.length-1,(u,v,i,j)=>{
    const [h,r]=cap[j],a=tau*u
    return [...capAt(r,h,a),hue(j<3?shade:j===3?0x2b7566:j<6?0x12544e:j<8?shade:evergreen)
      .multiplyScalar(.824+.196*(sin(4*a)**2)+.065*sin(24*a+3*v)),u*216,v*61,TWEED]
  })
  for(let k=0;k<8;k++){
    const a=k*PI*.25
    face.sweep(cap.slice(6,16).map(([h,r])=>capAt(r,h,a,.0006)),
      [.003,.004,.0045,.002],0x103f43,13,5,TWEED)
  }
  face.oval(-.067,.51,-.065,.041,.018,.039,0x124139,TWEED,16,8)
  const brim=(u,v,h=0)=>{
    const a=u*1.306,c=cos(a)
    const r=.272+(.099+.129*(1-u*u))*v
    const x=r*sin(a)
    return [x,.176+c*.067-.046*u*u+.022*sin(PI*v)-.044*v-.064*x+h,
      r*c+.018*v]
  }
  for(const side of signs){
    face.grid(46,8,(u,v)=>{
      const q=u*2-1
      return [...brim(q,v,.009*side),hue(side===1?0x226754:0x0c3834)
        .multiplyScalar(.95+.08*sin(q*11)),u*85,v*13,TWEED]
    },false)
  }
  face.sweep(Array.from({length:27},(_,i)=>brim(i/13-1,1)),[.008,.011,.008],0x1b5244,40,7,TWEED)
  sew(face,u=>brim((u*2-1)*.924,.901,.011),34,0xbaa85d,.0018)
  // A copper wave of hair, visible under the peak even from the side.
  for(const [i,[a,b,r]] of [[-.092,-.016,.038],[-.079,.057,.045],[-.03,.059,.048],[.023,.084,.026]].entries()){
    const z=.284+.009*i
    face.sweep([[a,.198,z-.039],[a+.033,.172,z-.004],[b,.151-.009*i,z+.014],
      [b+.009,.122-.01*i,z+.015]],[.007,r,r*.8,r*.41,.001],i%2?0x98421b:0xb85824,13,10,FUR)
  }
  const pin=V(-.242,.341,.352),tangent=V(.925,0,.38),up=V(0,1,0),normal=V(-.38,0,.925)
  function daisy(x,y,z){
    return pin.clone().addScaledVector(tangent,x).addScaledVector(up,y).addScaledVector(normal,z).toArray()
  }
  for(let i=0;i<11;i++){
    const a=(i+.2)*tau/11,b=i===10?-2.25:a
    const petal=i!==10
    const len=petal?.098+.01*sin(3*a):.153
    face.grid(9,9,(u,v)=>{
      const q=sin(PI*v)**.615
      const w=(petal?.025:.034)*sin(tau*u)*q,l=v*len
      const depth=(petal?.013:.006)*cos(tau*u)*q+.009*sin(v*PI)*q+(petal?.026*v:-.009)
      return [...daisy(sin(b)*l+cos(b)*w,cos(b)*l-sin(b)*w,depth),
        petal?dye(0xffbd56,0xfff4d2,soft(.08,.58,v)):dye(0x4d822f,0x9aba38,v),u*9,v*11,WOOL]
    })
  }
  face.oval(...daisy(0,0,.022),.038,.037,.033,0xffb212,CLOTH,15,9)
  face.oval(...daisy(-.111,-.058,-.021),.026,.026,.026,brass,BRASS,14,8)
  face.bake()
  // A small lamp-pip with a fluted, glowing base. Paired curling stamens and
  // the folded leaf crown give it a recognizable profile from the path.
  const bulb=new Skin(seed), leaves=[], wings=[]
  const pipRad=y=>sqrt(max(.00001,1-(y/.129)**2))*(1-.145*y/.129)
  const pipZ=(x,y)=>.122*sqrt(max(.00001,pipRad(y)**2-(x/.142)**2))
  bulb.grid(44,25,(u,v)=>{
    const angle=tau*u,y=.129*sin((v-.5)*PI)
    const ribs=cos(8*angle),k=pipRad(y)*(1+.025*ribs*soft(.02,-.11,y))
    const x=.142*sin(angle)*k,z=.122*cos(angle)*k
    const light=soft(-.13,.012,y)+.18*soft(.065,.122,y)
    const c=dye(0xf2700e,0xffcc4e,light)
    const bloom=soft(-.013,.04,z)*soft(1.18,.42,x*x/.015+(y+.016)**2/.009)
    c.lerp(hue(0xffef9f),bloom)
    c.lerp(hue(0xff8233),.73*exp(-((abs(x)-.077)**2/.00045+(y+.024)**2/.00018))*soft(0,.03,z))
    c.multiplyScalar(.954+.048*ribs*soft(.017,-.112,y)-.225*soft(.078,.128,y))
    return [x,y,z,c,u*18,v*11,GLOW]
  })
  for(const s of signs){
    const x=s*.046
    bulb.oval(x,.006,pipZ(x,.006)-.001,.0141,.0217,.011,0x492213,0,14,10)
    bulb.oval(x-.003,.014,pipZ(x,.008)+.01,.0047,.0047,.003,0xfff9dc,GLOW,9,6)
    bulb.sweep([[s*.022,.082,-.009],[s*.067,.147,-.019],[s*.109,.157,-.024],[s*.118,.134,-.027]],
      [.004,.0037,.0021],0xb77622,11,6)
    bulb.oval(s*.118,.134,-.027,.009,.009,.009,0xffd239,GLOW,10,6)
  }
  bulb.grid(12,5,(u,v)=>{
    const q=u*2-1,x=q*.025,y=-.023+.006*q*q-v*.016*(1-q*q)
    return [x,y,pipZ(x,y)+.002,v>.62?dye(0x672a12,0xe36114,(v-.62)/.38):hue(0x672a12)]
  },false)
  bulb.sweep([[0,.098,0],[.004,.128,-.005],[.013,.148,-.005]],[.019,.013,.007],0x489136,7,7)
  // A calyx nestled into the top of the fruit.
  for(let i=0;i<6;i++){
    const a=i*tau/6
    bulb.grid(6,7,(u,v)=>{
      const x=(u-.5)*.078*sin(v*PI)**.75
      const z=v*(.086+.014*sin(5*a))
      const y=.132-.041*v*v+.008*sin(v*PI)+.004*abs(u-.5)
      return [x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a),dye(0x347540,0x9fc83d,v+.09*cos(tau*u))]
    },false)
  }
  bulb.bake().castShadow=false
  for(let i=0;i<3;i++){
    const fan=node(seed,'嫩叶',.004,.135,-.007),leaf=new Skin(fan)
    leaves.push(fan)
    fan.rotation.y=[-1.05,1.22,3.24][i]
    const length=[.143,.122,.117][i]
    const curve=(u,v)=>{
      const q=u*2-1,w=.055*sin(v*PI)**.747
      return [w*q+.022*v*v, (.38*v+.36*sin(v*PI))*length+.012*abs(q)*sin(v*PI),
        v*length+.004*sin(u*PI)]
    }
    leaf.grid(10,11,(u,v,i,j)=>[...curve(u,v),dye(0x137c4d,0xb6e54f,v*.84+.1*sin(4*u))
      .multiplyScalar(i===5?1.18:.9+.09*cos(PI*u*4))],false)
    const vein=Array.from({length:9},(_,j)=>curve(.5,j/8))
    leaf.sweep(vein,[.0031,.002,.0005],0xd6e989,8,5)
    leaf.bake().castShadow=false
  }
  for(const s of signs){
    const root=node(seed,'金翅',s*.095,.002,-.036),wing=new Skin(root)
    wings.push(root)
    for(const upper of [true,false]){
      const petal=(u,v)=>{
        const q=u*2-1,w=(upper?.032:.024)*sin(PI*v)**.67
        const x=(upper?.133:.101)*v,y=(upper?.068:-.046)*v+w*q
        return [s*(x-.31*w*q),y,-.029*v+.015*sin(PI*v)*sin(PI*u)]
      }
      wing.grid(8,9,(u,v)=>[...petal(u,v),dye(0xffbf31,0xffebb0,sin(PI*u)*.47+.49*v),0,0,GLOW],false)
      wing.sweep(Array.from({length:6},(_,k)=>petal(.5,k/5)),
        [.0035,.002,.0001],0xfff7ca,6,5,GLOW)
    }
    wing.bake().castShadow=false
  }
  // Warm grains shed from the wing tips. Each fades before looping; the
  // coordinates are local so a turn in portrait mode keeps the trail small.
  const dust=new T.BufferGeometry(),seeds=[]
  for(let i=0;i<17;i++)seeds.push((i%2===0?1:-1)*(.13+.089*(.5+.5*cos(3*i))),i/17,cos(23.4*i)*.108)
  dust.setAttribute('position',new T.Float32BufferAttribute(seeds,3))
  const sparks=new T.Points(dust,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{time:clock,sun:env.frame?.sunFlux||{value:1},resolution:{value:1}},
    vertexShader:`
      uniform float time,sun,resolution;
      varying float halo;
      void main(){
        float t=fract(position.y+time*.47);
        vec3 p=vec3(position.x*(1.+.27*t),.064-.30*t,position.z+.043*sin(t*6.283));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        halo=sin(3.14159*t)*(.94-.39*sun);
        gl_PointSize=clamp((.016+halo*.027)*resolution/max(.3,-eye.z),1.,18.);
      }`,
    fragmentShader:`
      varying float halo;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float r=dot(q,q);
        gl_FragColor=vec4(1.,.75,.24,halo*(exp(-r*4.)*.45+exp(-r*32.)*.81));
      }`
  }))
  sparks.name='花露'; sparks.visible=!env.reduced
  if(!env.reduced)seed.add(sparks)
  // Contact shade is accumulated by layout.block in the terrain pass.
  let follows=false, eager=0, look=0, greeting=0, initialized=false, departed=0
  let lastX=player.x, lastZ=player.z, lastYaw=player.yaw
  const rest=V(), aim=V()
  near(X,Z,()=>follows?'让小芽回去歇歇':'叫上小芽同行',()=>{
    follows=!follows
    greeting=1
    toast(follows?'小芽跟上了，回到园丁身旁可以送它回家。':'小芽又落回了园丁的掌心。')
  },3.8)
  return ({dt,t})=>{
    if(!env.frame)clock.value=t
    sparks.material.uniforms.resolution.value=(env.canvas?.height||720)*.6
    const dist=hypot(player.x-X,player.z-Z)
    const blend=initialized?1-exp(-dt*5):1
    const move=env.reduced ? .24 : 1
    const a=atan2(player.x-X,player.z-Z)-yaw
    const interest=soft(5.2,2.9,dist)*soft(2.55,1.35,abs(atan2(sin(a),cos(a))))
    if(interest>.82 && eager<.21) greeting=1
    eager+=(interest-eager)*blend
    look+=(clamp(atan2(sin(a),cos(a)),-1.43,1.43)*interest-look)*blend
    greeting=max(0,greeting-dt*.66)
    const nod=sin(greeting*tau)*greeting*move
    const idle=move*sin(t*1.75)
    coat.position.y=.004*idle
    // Feet stay on their individual slope contours. Turning at the waist
    // keeps the cradled seed clear of the face around the whole bend.
    coat.rotation.y=look*.66
    const lean=clamp(atan2((player.y+(player.eye??1.67))-(top+1.036),dist),-.21,.39)
    head.rotation.set(.086*(1-eager)-lean*eager+.007*idle+.097*nod,look*.34-.23*(1-eager),.038+.027*idle,'YXZ')
    // A small anticipatory glance toward the hovering pip, then eye contact.
    const glance=soft(.91,.995,sin(t*.96+.14))*(1-departed)
    eyeAim.value.x=move*(-.182*glance-.092*(1-eager)+.014*sin(2.069*t))
    eyeAim.value.y=.018+move*(-.112*glance-.052*(1-eager)+.018*sin(t*1.62))
    const beat=(t+.39)%4.53
    const smile=soft(.154,.075,abs(greeting-.565))
    blink(env.reduced?0:max(soft(.122,.016,abs(beat-2.3)),smile))
    // Turn towards a visitor first; the other hand remains free for a wave.
    const wave=env.reduced?0:soft(0,.24,greeting)*soft(1,.79,greeting)
    greetArm.rotation.z=wave*(1.531+.135*sin(6*PI*greeting))
    wrist.rotation.z=.067+wave*(1.449+.31*sin(6*PI*greeting-.38))
    greetArm.rotation.y=.046*idle-.18*wave
    arm.rotation.z=-.056*idle-.129*nod
    departed+=((follows?1:0)-departed)*blend
    arm.rotation.z+=.38*departed
    seed.rotation.z=.078*sin(t*1.96)*move
    for(let i=0;i<3;i++) leaves[i].rotation.x=-.23-.14*i+.078*sin(t*2.24+i*.92)*move
    const flutter=sin(t*19.82+.44*sin(3.52*t))*move
    for(let i=0;i<2;i++){
      wings[i].rotation.z=(i===0?-1:1)*(.114+flutter*.36)
      wings[i].rotation.y=(i===0?-1:1)*(.29+.43*flutter)
    }
    rest.set(-.49,.331+.02*sin(t*2.3)*move,.224)
    arm.localToWorld(rest)
    if(follows){
      // Carry some of the walker's motion before damping the last stretch.
      // Pure world-space lag would pull the seed out of a portrait frame.
      const turn=player.yaw-lastYaw, dx=seed.position.x-lastX,dz=seed.position.z-lastZ
      const catchup=soft(.0,.9,departed)
      const spin=clamp(atan2(sin(turn),cos(turn)),-.42,.42)*catchup*(camera.aspect<.85 ? .92 : .68)
      seed.position.x=lastX+(player.x-lastX)*.84*catchup+dx*cos(spin)+dz*sin(spin)
      seed.position.z=lastZ+(player.z-lastZ)*.84*catchup+dz*cos(spin)-dx*sin(spin)
      // Leave on the same side as the gardener's hand. A cross-screen
      // flight would briefly mask his face, especially on a narrow phone.
      const ahead=1.92+.13*sin(t*.83)*move
      const width=clamp(Math.tan(camera.fov*PI/360)*camera.aspect*ahead,.36,1.88)
      const left=width*(.6+.036*idle)
      const x=player.x-sin(player.yaw)*ahead-cos(player.yaw)*left
      const z=player.z-cos(player.yaw)*ahead+sin(player.yaw)*left
      const lift=.69+.48*soft(.8,1.65,env.trail(x,z))
      aim.set(x,max(ground(x,z)+lift,player.y+.99)+.06*idle,z)
    } else aim.copy(rest)
    lastX=player.x; lastZ=player.z; lastYaw=player.yaw
    const distance=seed.position.distanceTo(aim)
    if(!initialized || distance>7)seed.position.copy(aim)
    else seed.position.lerp(aim,1-exp(-dt*(follows?5.2:9)))
    initialized=true
    const facing=follows?atan2(player.x-seed.position.x,player.z-seed.position.z):yaw+.18+look*.98
    seed.rotation.y+=atan2(sin(facing-seed.rotation.y),cos(facing-seed.rotation.y))*blend
    const leanSeed=clamp(atan2(player.y+(player.eye??1.67)-seed.position.y,hypot(player.x-seed.position.x,player.z-seed.position.z)),-.28,.58)
    seed.rotation.x+=(-leanSeed*(follows?1:eager)-seed.rotation.x)*blend
    const d=camera.position.distanceTo(seed.position)
    seed.visible=d>.44 && d<26
    const scale=soft(.44,.83,d), pulse=.025*move*sin(t*3.86)
    seed.scale.set(scale*(1-.5*pulse),scale*(1+pulse),scale*(1-.5*pulse))
    gardener.visible=camera.position.distanceToSquared(gardener.position)<42*42
  }
}
