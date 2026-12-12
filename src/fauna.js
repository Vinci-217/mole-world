// A quiet stop off the bend. All surfaces are authored here; each moving
// part is a stitched, vertex-painted mesh, not a stack of scene primitives.
export function init(env) {
  const {T, scene, ground, player, near, block, toast, camera} = env
  const {sin, cos, PI, atan2, exp, hypot, sqrt, abs, min, max} = Math
  const tau = PI * 2, X = -1.9, Z = 19, yaw = -1.388
  const V = (x,y,z) => new T.Vector3(x,y,z)
  const clamp = (x,a=0,b=1) => max(a,min(x,b))
  const soft = (a,b,v) => { const t = clamp((v-a)/(b-a)); return t*t*(3-2*t) }
  const hue = c => new T.Color(c)
  const dye = (c,d,w) => hue(c).lerp(hue(d),clamp(w))
  const node = (parent,name,x=0,y=0,z=0) => {
    const n = new T.Group()
    n.name = name; n.position.set(x,y,z); parent.add(n)
    return n
  }
  const top = ground(X,Z)
  const gardener = node(scene,'守花人',X,top,Z)
  gardener.rotation.y = yaw
  block(X,Z,.47)
  const worldY = (x,z) => ground(X + x*cos(yaw) + z*sin(yaw), Z + z*cos(yaw) - x*sin(yaw))
  const coat = node(gardener,'苎麻罩衫')
  const head = node(coat,'竹笠',0,1.016,.02)
  const arm = node(coat,'托起种子',-.202,.626,0)
  const seed = node(scene,'三叶种子')
  seed.rotation.order='YXZ'
  seed.rotation.y = yaw+.31
  // Fibres are evaluated in surface coordinates, so they stay attached to
  // the cloth when it moves. Suppress the weave before its first alias.
  const FUR=1, CLOTH=2, STRAW=3, LACQUER=4, GLOW=5
  const material = new T.MeshStandardMaterial({
    vertexColors:true, roughness:.84, metalness:0, side:T.DoubleSide
  })
  material.customProgramCacheKey = () => 'meadow-fibres-1'
  material.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec3 fibre; varying vec3 vFibre;\n' + s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vFibre = fibre;')
    s.uniforms.gardenDay = env.frame?.sunFlux || {value:1}
    s.uniforms.seedLight = {value:seed.position}
    s.uniforms.gardenSun = env.frame?.sunDir || {value:V(-.72,.66,-.2).normalize()}
    s.fragmentShader = 'uniform vec3 seedLight; uniform float gardenDay; uniform vec3 gardenSun; varying vec3 vFibre;\n' + s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 thread = 6.2831853 * vFibre.xy;
        float fit = 1.0 - smoothstep(.6, 3.8, max(fwidth(thread.x), fwidth(thread.y)));
        if(vFibre.z>0.5 && vFibre.z<3.5){
          float textureScale = .042;
          float yarn = sin(thread.x + .32*sin(thread.y)) * .65 + cos(thread.y)*.35;
          if(vFibre.z<1.5){
            yarn = .41*sin(thread.x + 2.2*sin(.38*thread.y + sin(thread.x*.71))) 
                 + .52*sin(thread.x * 1.85 + 3.0*sin(.13*thread.y+thread.x));
          }else if(vFibre.z>2.5){
            yarn = sin(thread.x*.5)*sin(thread.y*.5) - .4*cos(thread.y);
            textureScale = .155;
          }
          diffuseColor.rgb *= 1.0 + fit * yarn * textureScale;
        }
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        if(vFibre.z>3.5 && vFibre.z<4.5) roughnessFactor = .5;
      `)
      .replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        if(vFibre.z>4.5) totalEmissiveRadiance += diffuseColor.rgb * (.185 + .44*(1.-gardenDay));
      `)
      .replace('#include <opaque_fragment>',`
        // Warm indirect light from the surrounding flowering slope. It fills
        // faces under brim shade, but recedes in full sun or after dark.
        vec3 wn = inverseTransformDirection(normal,viewMatrix);
        float sunDot=dot(wn,gardenSun);
        float fill=(.90+.24*wn.y)*(.16+.84*gardenDay)*(1.-.60*smoothstep(.0,.58,sunDot));
        outgoingLight += diffuseColor.rgb * vec3(.29,.25,.185)*fill;
        // The lantern warms the hand and the nearest cheek only at dusk.
        // No extra point light, shadow map, or transparent glow planes.
        if (gardenDay<.99 && vFibre.z<4.5){
          vec3 ray = (viewMatrix*vec4(seedLight,1.)).xyz + vViewPosition;
          float bounce = (1.-smoothstep(.02,1.24,length(ray)))*(1.-gardenDay);
          float incidence = max(0.,dot(normal,normalize(ray)));
          outgoingLight += diffuseColor.rgb*vec3(.42,.21,.06)*incidence*bounce*bounce;
        }
        if (vFibre.z>3.5 && vFibre.z<4.5) {
          vec3 skyPatch=normalize(normalize(vViewPosition)+mat3(viewMatrix)*vec3(-.33,.89,-.24));
          float glint=pow(max(0.,dot(skyPatch,normal)),21.);
          outgoingLight += glint * vec3(.066,.044,.035)*(.32+.68*gardenDay);
        }
        if(vFibre.z>.5 && vFibre.z<3.5){
          float velvet=pow(1.0-max(0.,dot(normal,normalize(vViewPosition))),3.0);
          outgoingLight += .21*velvet*sqrt(max(outgoingLight,vec3(0.)))*vec3(1.,.94,.72);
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
        return [...p,col,u*122,p[1]*72,finish]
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
        return [p.x,p.y,p.z,base,u*28,v*36,finish]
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

  const base = new Skin(gardener), body = new Skin(coat)
  const indigo = 0x355e69, linen = 0xdaceaa
  for(const s of [-1,1]){
    const x=.132*s, y=worldY(x,.035)-top
    const shoe = [
      [-.027,.074,.122,.03],[.008,.095,.157,.041],[.032,.098,.164,.045],
      [.041,.096,.162,.045],[.049,.098,.166,.045],[.066,.099,.165,.044],
      [.099,.094,.153,.042],[.126,.088,.136,.026],[.142,.081,.101,.007],
      [.175,.084,.084,-.006],[.184,.09,.087,-.006],[.205,.091,.09,-.006],
      [.214,.072,.075,-.006],[.217,.001,.001,0]
    ]
    base.turn(shoe.map(([h,w,d,z])=>[h+y,w,d,z,x]),24,
      (x,h,z,a,k,j) => hue(j<3?0x483736:j===3?0x936642:j===10?0x604231:j===11?0xb07847:0x98603d)
        .multiplyScalar(.79+.18*cos(a)+.09*sin(4*a+6*k)),0,
      (a,h,z)=>[
        a+.105*z*s,
        h+(worldY(a,z)-top-y)*(1-soft(.04,.19,h-y)),z
      ])
    base.oval(x,.226+y*.69,.001,.082,.122,.081,0x435057,CLOTH)
  }
  base.bake()
  // A linen shirt and indigo work apron, fuller through the hip, with an
  // intentionally uneven gathered hem and one folded front pocket.
  const shirt=[
    [.23,.16,.13],[.25,.221,.179],[.285,.24,.198],[.37,.25,.201],
    [.46,.245,.2],[.55,.224,.167],[.617,.222,.15],[.66,.208,.137],
    [.699,.155,.122],[.729,.119,.108],[.75,.075,.08]
  ]
  body.turn(shirt,40,(x,y,z,a)=>hue(linen).multiplyScalar(
    (.98-.40*soft(.55,.71,y))*(.92+.04*cos(a*8))*(1-.23*soft(.135,.228,abs(x)))),CLOTH)
  const hem=[
    [.189,.20,.164],[.188,.264,.218],[.194,.27,.222],[.204,.269,.219],
    [.217,.265,.216],[.241,.267,.215],[.276,.263,.212],[.325,.259,.211],
    [.382,.258,.211],[.446,.254,.207],[.462,.257,.21],[.477,.256,.209],
    [.484,.241,.194]
  ]
  body.turn(hem,48,(x,y,z,a,v,j)=>{
    const shadow=z>.03?exp(-((x-.066)**2/.018+(y-.365)**2/.0054)):0
    return hue(j===3?0x77968c:j===9?0x34545b:indigo)
      .multiplyScalar((.84+.13*cos(8*a-2*v)+.13*v)*(1-.44*shadow))
    },CLOTH,(x,y,z,a,v)=>{
      const r=1+(.038-.033*v)*sin(a*9+v*.7)
      return [r*x,y+.011*(1-v)*sin(3*a+.5),r*z]
    })
  const bib=[
    [.465,.184,.209,.248],[.49,.171,.2,.241],[.538,.158,.182,.23],
    [.588,.148,.165,.228],[.636,.145,.159,.22],[.643,.149,.161,.22],
    [.65,.145,.153,.22]
  ]
  body.grid(18,bib.length-1,(u,v,i,j)=>{
    const [y,width,d,r]=bib[j], x=(u*2-1)*width
    const h=y+.009*(u-.5)
    const fold=sin(u*14-v*1.2)
    return [x,h,d*sqrt(1-(x/r)**2)+.004*fold,hue(j===5?0x709489:indigo)
      .multiplyScalar((1-.25*v)*(.9+.1*fold)),x*95,h*85,CLOTH]
  },false)
  for(const s of [-1,1]){
    const strap=[
      [.102,.616,.137],[.111,.639,.139],[.124,.674,.098],[.132,.703,.045],
      [.137,.711,.003],[.134,.696,-.056],[.108,.66,-.117],[.077,.629,-.148],
      [.007,.574,-.18],[-.075,.519,-.193],[-.128,.464,-.187]
    ]
    // Slightly rounded ribbon, eased into the bib at both ends.
    body.grid(8,strap.length-1,(u,v,i,j)=>{
      const [x,y,z]=strap[j], a=tau*u, t=clamp((j-2)/4)*PI
      const offset=.007*cos(a)*sin(t)
      return [s*(x+.025*sin(a)),y+offset,z+.009*cos(a)*cos(t)+s*.003,
        hue(indigo).multiplyScalar(.9+.13*cos(a)),u*8,v*44,CLOTH]
    })
  }
  const pocket = (q,v) => {
    const x=q*.108+.025, y=.302+.025*q*q+.112*v-.019*q
    const z=.211*sqrt(1-(x/.259)**2)+.006+v*.018*(1-q*q)
    return [x,y,z]
  }
  body.grid(16,6,(u,v,i,j)=>{
    const p=pocket(u*2-1,v)
    return [...p,hue(j===6?0x839f95:0x4c737a),p[0]*75,p[1]*69,CLOTH]
  },false)
  for(let i=0;i<11;i++){
    const stitch=q=>{ const [x,y,z]=pocket(q,.862); return [x,y,z+.0025] }
    const q=i*.169-.9
    body.sweep([stitch(q),stitch(q+.102)],[.0015,.0015],0xc5b58b,1,4)
  }
  // A sprig peeks over one pocket seam.
  body.sweep([[.064,.389,.209],[.079,.445,.21],[.071,.503,.193]],
    [.0027,.003,.001],0x6e783f,6,5)
  for(const s of [-1,1]){
    body.sweep([[.075,.448,.214],[.075+.025*s,.466,.213],[.079+.043*s,.482,.203]],
      [.001,.013,.01,.0001],s===1?0xa2b357:0x769355,7,5)
  }
  body.turn([[.652,.152,.138],[.66,.161,.147],[.674,.163,.151],[.685,.152,.143],
    [.705,.153,.141],[.727,.135,.127],[.74,.11,.108]],36,
    (x,y,z,a,v)=>hue(0xab7544).multiplyScalar(.93-.31*v+.068*sin(5*a+v)),CLOTH,
    (x,y,z,a,v)=>[x,y-.012*cos(a+3*v),z])
  const sleeve = (g,path,cuff) => {
    g.sweep(path,[.048,.087,.097,.089,.084,.087,.078,.071,.081,.073,.067],linen,18,18,CLOTH)
    g.sweep(cuff,[.069,.084,.085,.084,.077,.08,.063,.043],0xc1af86,9,18,CLOTH)
  }
  const fur = 0x64544c
  sleeve(body,[[.17,.624,0],[.254,.576,.018],[.302,.472,.065],[.284,.424,.151]],
    [[.303,.464,.074],[.299,.445,.114],[.286,.431,.15],[.281,.423,.177]])
  body.oval(.268,.42,.198,.073,.079,.084,fur,FUR)
  body.oval(.209,.454,.207,.039,.045,.04,fur,FUR,12,8)
  body.bake()
  const lift = new Skin(arm)
  sleeve(lift,[[-.005,0,0],[-.107,-.067,.022],[-.183,-.071,.121],[-.25,.009,.199]],
    [[-.209,-.044,.157],[-.23,-.018,.18],[-.255,.008,.207],[-.278,.026,.225]])
  lift.oval(-.319,.048,.249,.113,.061,.084,fur,FUR,22,14)
  for(const side of [-1,1]){
    lift.oval(-.388,.059,.249+side*.023,.048,.039,.032,fur,FUR,12,8)
  }
  lift.oval(-.268,.076,.185,.043,.049,.043,fur,FUR,12,8)
  lift.bake()

  // The cream mask and the two cheeks live in the SAME surface. Slight
  // forward displacement forms the muzzle rather than applying a second ball.
  const face=new Skin(head)
  const shape=(x,y,z)=>{
    const r=1+.052*exp(-((y+.096)**2)/.0121)
    const snout=.062*exp(-(x*x/.029+(y+.061)**2/.014))*soft(.08,.24,z)
    return [x*r,y,z+snout]
  }
  const surf=(x,y)=>{
    const w=x/(1+.052*exp(-((y+.096)**2)/.0121))
    return shape(w,y,.334*sqrt(max(0,1-(w/.364)**2-(y/.332)**2)))[2]
  }
  const rows=[]
  for(let j=0;j<=40;j++){
    const a=(j/40-.5)*PI,r=max(.0001,cos(a))
    rows.push([sin(a)*.332,.364*r,.334*r])
  }
  face.turn(rows,72,(x,y,z,a)=>{
    const cheek = soft(.05,.2,z)*exp(-((abs(x)-.221)**2/.0025+(y+.045)**2/.0017))
    const mask = soft(1.22,.77,x*x/.115+(y+.162)**2/.052
      -.28*exp(-((abs(x)-.141)**2/.006+(y-.035)**2/.006)))*soft(.011,.129,z)
    const warm = dye(0x4c4544,0x776255,.39+.22*cos(a)+y)
    const c = warm.lerp(hue(0xf2deba),mask).lerp(hue(0xec845b),cheek*.62)
    const shadow=1-.29*soft(.08,.231,y)-.32*exp(-((y+.065)**2/.0025+x*x/.013))*soft(0,.22,z)
      -.14*exp(-((abs(x)-.145)**2/.0022+(y-.028)**2/.002))*soft(0,.22,z)
    return c.multiplyScalar(shadow)
  },FUR,shape)
  // Tiny folded ears, tucked under the edge of the broad brim.
  for(const s of [-1,1]){
    face.oval(.323*s,.072,-.04,.065,.067,.058,0x625049,FUR)
    face.oval(.344*s,.077,-.008,.035,.043,.031,0x98685a,FUR,14,8)
  }
  const nose=[]
  for(let j=0;j<=15;j++){
    const a=(j/15-.5)*PI,r=max(.0002,cos(a))
    nose.push([.088*sin(a)-.008,.108*r*(1+.09*sin(a)),.084*r,.392-.007*sin(a)])
  }
  face.turn(nose,40,(x,y,z,a,v)=>dye(0x901b20,0xf1492f,v),LACQUER)
  const smile=[]
  for(let i=-5;i<=5;i++){
    const x=.0145*i+.01,y=-.151+.025*(i/5)**2+.006*i/5
    smile.push([x,y,surf(x,y)+.0025])
  }
  face.sweep(smile,[.0018,.006,.0062,.006,.0018],0x53382f,17,6)
  const lids=node(head,'眨眼',0,.03,0),eyes=new Skin(lids)
  for(const s of [-1,1]){
    const x=.144*s
    for(const spot of [false,true]){
      const r=spot ? .006:.026,h=spot ? .006:.039
      eyes.grid(24,8,(u,v)=>{
        const xx=x+sin(u*tau)*r*v-(spot ? .004:0), yy=cos(u*tau)*h*v+(spot ? .014:0)
        const zz=surf(xx,.03+yy)+.003+.01*(1-v*v)+(spot ? .011:0)
        return [xx,yy,zz,spot?hue(0xfff3de):dye(0x281e1e,0x734934,soft(.004,-.042,yy)),0,0,spot?GLOW:LACQUER]
      })
    }
    const brow=[]
    for(let i=0;i<=5;i++){
      const px=s*(.122+i*.012),py=.109+.008*sin(i*.64)-.0016*i
      brow.push([px,py,surf(px,py)+.002])
    }
    face.sweep(brow,[.002,.007,.007,.002],0x43342d,8,5)
  }
  eyes.bake()

  // Shallow woven bamboo rain hat. A non-circular undulating brim lifts
  // above the eyes; the underside is a separate, darker weave.
  const hat=[
    [.004,.283],[.145,.252],[.237,.206],[.297,.163],[.393,.129],[.516,.107],
    [.551,.106],[.555,.119],[.541,.128],[.504,.135],[.419,.16],[.314,.208],
    [.248,.254],[.181,.299],[.096,.346],[.041,.364],[.003,.369]
  ]
  const brim=(r,y,a)=>{
    const k=(r/.555)**2
    return [r*sin(a)-.018*(1-k), y+.023*(1-k)+k*(.035*cos(2*a+.29)+.109*cos(a)+.012*sin(5*a))
      +.016*r*sin(a),r*cos(a)*.93-.019]
  }
  face.grid(80,hat.length-1,(u,v,i,j)=>{
    const [r,y]=hat[j],a=tau*u
    const c=hue(j<6?0xae7e44:j<=7?0x9b5f2c:j===8?0xd6aa64:j===9?0xd2a558:0xddb970)
    return [...brim(r,y,a),c.multiplyScalar(.93+.047*sin(a*37)+.055*sin(a*14+.65*j)),u*124,r*69,STRAW]
  })
  // Narrow faded indigo hatband and the edge cord.
  face.grid(60,4,(u,v,i,j)=>{
    const r=.335-v*.086,a=tau*u
    const c=hue(j===4?0x83896b:0x4b6861)
    const h=.201+.05*v+.007*v*v+.002*sin(a*3)
    return [...brim(r,h,a),c,u*130,v*7,CLOTH]
  })
  // The thin bound rim catches the light without hardening the silhouette.
  for(const [r,h,tint] of [[.551,.122,0xb98043],[.544,.128,0xe7c687]]){
    face.grid(84,6,(u,v)=>{
      const p=brim(r+.004*cos(tau*v),h+.004*sin(tau*v),u*tau)
      return [...p,hue(tint),u*200,v*4,STRAW]
    })
  }
  face.bake()

  // A pendulous lantern seed with three independently breathing leaves.
  const bulb = new Skin(seed), leaves=[]
  const pod=[]
  for(let i=0;i<=17;i++){
    const a=(i/17-.5)*PI,r=max(.00001,cos(a))*(1-.19*sin(a))
    pod.push([.124*sin(a),.137*r,.111*r])
  }
  bulb.turn(pod,28,(x,y,z,a,v)=>dye(0xe8842b,0xffe59d,soft(-.136,.016,y))
      .multiplyScalar(.965+.035*cos(6*a)),GLOW,
    (x,y,z,a)=>[x*(1+.025*cos(6*a)),y,z*(1+.025*cos(6*a))])
  for(const s of [-1,1]){
    bulb.oval(s*.046,.003,.104,.009,.014,.008,0x412e25,0,10,6)
    bulb.oval(s*.068,-.017,.097,.012,.006,.004,0xf7aa51,GLOW,8,6)
  }
  bulb.sweep([[-.014,-.022,.115],[0,-.027,.116],[.014,-.022,.115]],[.001,.003,.001],0x674129,6,5)
  bulb.sweep([[0,.104,0],[.004,.136,-.008],[.009,.155,-.004]],[.014,.01,.005],0x719442,6,7)
  bulb.bake().castShadow=false
  for(let i=0;i<3;i++){
    const fan = node(seed,'嫩叶',.004,.137,-.007),leaf = new Skin(fan)
    leaves.push(fan)
    fan.rotation.y=[-1.04,1.15,3.27][i]
    const length=[.162,.131,.13][i]
    const curve=(u,v)=>{
      const q=u*2-1,w=.053*sin(v*PI)**.84
      return [w*q, (.32*v+.33*sin(v*PI))*length+.011*abs(q)*sin(v*PI),
        v*length+.002*sin(u*PI)]
    }
    leaf.grid(8,10,(u,v,i,j)=>[...curve(u,v),
      dye(0x40794a,0xbad861,v*.89+.1*sin(4*u)).multiplyScalar(i===4?1.18:1)],false)
    const vein=Array.from({length:9},(_,j)=>curve(.5,j/8))
    leaf.sweep(vein,[.0031,.002,.0005],0xc2d570,8,5)
    leaf.bake().castShadow=false
  }
  // Contact shade is accumulated by layout.block in the terrain pass.
  let follows=false, eager=0, look=0, greeting=0, initialized=false, departed=0
  let lastX=player.x, lastZ=player.z, lastYaw=player.yaw
  const rest=V(), aim=V()
  near(X,Z,()=>follows?'让小芽回去歇歇':'叫上小芽同行',()=>{
    follows=!follows
    greeting=1
    toast(follows?'小芽跟上了，回到草笠旁可以送它回家。':'小芽又落回了园丁的掌心。')
  },3.8)
  return ({dt,t})=>{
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
    const lean=clamp(atan2((player.y+(player.eye??1.67))-(top+1.016),dist),-.21,.39)
    head.rotation.set(.086*(1-eager)-lean*eager+.007*idle+.097*nod,look*.34-.23*(1-eager),.038+.027*idle,'YXZ')
    const beat=(t+.39)%4.53
    lids.scale.y=env.reduced?1:1-.93*exp(-((beat-2.3)**2)/.0029)
    arm.rotation.z=-.056*idle-.143*nod
    departed+=((follows?1:0)-departed)*blend
    arm.rotation.z+=.38*departed
    seed.rotation.z=.078*sin(t*1.96)*move
    for(let i=0;i<3;i++) leaves[i].rotation.x=-.23-.14*i+.078*sin(t*2.24+i*.92)*move
    rest.set(-.395,.288+.02*sin(t*2.3)*move,.224)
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
    seed.scale.setScalar(soft(.44,.83,d))
    gardener.visible=camera.position.distanceToSquared(gardener.position)<42*42
  }
}
