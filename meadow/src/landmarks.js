// These buildings share a small construction kit. Each piece is positioned by
// hand, then baked into its building's coloured mesh. Moving parts (the mill,
// press, and the petals in the glasshouse) keep their own centres of rotation.
export function init(env){
  const {T,scene,ground,block,near,toast}=env
  const {sin,cos,PI,abs,pow,min,max,hypot}=Math, tau=2*PI
  const v=(...p)=>new T.Vector3(...p)
  let seed=4213
  const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
  const pick=arr=>arr[Math.floor(rnd()*arr.length)]
  const cube=new T.BoxGeometry(), bead=new T.SphereGeometry(1,9,6)
  const spin=new T.Quaternion(),mat=new T.Matrix4(),nm=new T.Matrix3(),tmp=v(),normal=v()
  const pigment=new T.Color()
  const fabric=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  // A few close-range strokes cut across the warm wood. Use the object's
  // actual local axes, so turning a paddle never slides texture over its face.
  // Whitewash, stone and unpainted metals retain their calmer broad fields.
  fabric.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 timber;varying vec3 vCut;varying vec3 vBoard;varying vec3 vFace;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n vCut=timber;vBoard=position;vFace=normal;')
    shader.fragmentShader='varying vec3 vCut;varying vec3 vBoard;varying vec3 vFace;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      {
        vec3 k=diffuseColor.rgb;
        float stain=smoothstep(0.00,0.32,k.r-1.4*k.g)*(1.-smoothstep(.56,.93,k.r));
        float moss=smoothstep(.08,.39,k.g-k.r);
        float fine=1.-smoothstep(7.,19.,vViewPosition.z);
        vec3 q=vBoard;
        vec2 uv=abs(vFace.x)>.55?q.zy:(abs(vFace.y)>.55?q.zx:q.xy);
        if(abs(vCut.z)>.01)uv=vCut.xy;
        float w=sin(uv.x*4.17+uv.y*15.)+.57*sin(uv.x*7.31-2.52*uv.y)+.23*cos(uv.y*31.);
        float etched=.5+.5*sin(uv.y*133.+w*1.25+sin(uv.x*3.4));
        float whorl=.5+.5*sin(73.*uv.y+.85*w+.53*sin(uv.x*1.39));
        float dark=smoothstep(.72,.998,etched);
        float bands=whorl*.094-.236*dark+.037;
        // Cut ends show elliptical growth rings, not the longitudinal fibres.
        if(vCut.z>.01){
          vec2 p=uv+vec2(.02,-.04);
          float endGrain=length(p*vec2(1.,1.31))+.004*sin(32.*p.x)*sin(61.*p.y);
          bands=.094*cos(201.*endGrain+.318*sin(67.*endGrain))-.064;
        }
        float grain=fract(sin(dot(floor(uv*138.),vec2(29.1837,43.7231)))*28371.10)-.5;
        float pigment=sin(q.x*6.31+q.y*.74+q.z*2.46)*sin(3.71*q.y+q.x*1.61+q.z*1.97);
        float finish=.04*pigment+fine*(.055*grain+bands*min(1.,stain*1.66)+.033*moss*w);
        diffuseColor.rgb*=1.+finish;
      }`)
  }
  const wax=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0xffac49,emissiveIntensity:0.13})
  // Sky reflection follows the viewer while the paper lights stay warm.
  // The blue panes and ochre lanterns share one draw call per building.
  wax.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vGlass;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n vGlass=position;')
    shader.fragmentShader='varying vec3 vGlass;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      if(diffuseColor.b>diffuseColor.r){
        vec3 eye=normalize(vViewPosition);
        float lon=vGlass.x+.62*vGlass.z+.18*eye.x;
        float band=smoothstep(.04,.7,.5+.5*cos(2.57*lon+vGlass.y*3.));
        float shade=clamp(.83+.35*(vGlass.y-1.55)+.12*band,.55,1.24);
        float line=smoothstep(.886,1.,cos(19.1*lon-vGlass.y*11.77));
        diffuseColor.rgb*=shade+.126*line;
        totalEmissiveRadiance*=vec3(.86+.19*band,.85+.13*band,.86)*clamp(1.44-.264*vGlass.y,.48,1.18);
      }`)
  }
  const pane=new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.25,side:T.DoubleSide,depthWrite:false})
  const iron=0x374c54, fir=0x326766, jade=0x468778, pine=0x254e4c, bronze=0xa76a33, gold=0xffc45b
  const wood=0x8f5130, fruit=0xba6936, straw=0xeeb570, woodLow=0x613b32, deep=0x4f3434
  const shell=0xffedc3, cream=0xfff3d5, lemon=0xf7c64a, brick=0xb74626, grass=0x658832
  const materialGeo={}
  // Batches are local to a building, so frustum culling works from the valley.
  function batch(name,x,y,z,material=fabric){
    const pp=[],nn=[],cc=[],ii=[],grain=[]
    const painted=material===fabric
    function add(geo,color,px=0,py=0,pz=0,sx=1,sy=1,sz=1,rot=null,tint=1){
      if(!rot)spin.identity()
      else if(rot.isQuaternion)spin.copy(rot)
      else spin.setFromEuler(new T.Euler(...rot))
      mat.compose(tmp.set(px,py,pz),spin,normal.set(sx,sy,sz))
      nm.getNormalMatrix(mat)
      pigment.set(color).multiplyScalar(tint)
      const attr=geo.attributes.position,n=geo.attributes.normal,start=pp.length/3
      const board=painted&&geo===cube
      const longAxis=sx>=sy&&sx>=sz?0:sy>=sz?1:2
      for(let i=0;i<attr.count;i++){
        if(board){
          const a=attr.getX(i)*sx,b=attr.getY(i)*sy,c=attr.getZ(i)*sz
          const nx=abs(n.getX(i))>.5,ny=abs(n.getY(i))>.5
          const end=longAxis===(nx?0:ny?1:2)
          if(end)grain.push(nx?c:a,ny?c:b,1)
          else if(longAxis===0)grain.push(a,ny?c:b,-1)
          else if(longAxis===1)grain.push(b,nx?c:a,-1)
          else grain.push(c,nx?b:a,-1)
        }else if(painted)grain.push(0,0,0)
        tmp.fromBufferAttribute(attr,i).applyMatrix4(mat)
        normal.fromBufferAttribute(n,i).applyNormalMatrix(nm)
        pp.push(tmp.x,tmp.y,tmp.z);nn.push(normal.x,normal.y,normal.z)
        const bounce=.925+.075*normal.y
        cc.push(pigment.r*bounce,pigment.g*bounce,pigment.b*bounce)
      }
      if(geo.index)for(const j of geo.index.array)ii.push(start+j)
      else for(let j=0;j<attr.count;j++)ii.push(start+j)
    }
    function quad(a,b,c,d,color,tint=1){
      const start=pp.length/3
      normal.subVectors(v(...b),v(...a)).cross(tmp.subVectors(v(...c),v(...a))).normalize()
      pigment.set(color).multiplyScalar(tint)
      for(const vertex of [a,b,c,d]){
        if(painted)grain.push(0,0,0)
        pp.push(...vertex); nn.push(normal.x,normal.y,normal.z)
        cc.push(pigment.r,pigment.g,pigment.b)
      }
      ii.push(start,start+1,start+2,start,start+2,start+3)
    }
    function box(x,y,z,w,h,d,col,r=null,tint=1){add(cube,col,x,y,z,w,h,d,r,tint)}
    function ball(x,y,z,w,h,d,col,r=null){add(bead,col,x,y,z,w,h,d,r)}
    function cyl(x,y,z,rt,rb,h,col,r=null,n=10){
      const f=+(rt/rb).toFixed(4),k=f+'@'+n
      const shape=materialGeo[k]??=new T.CylinderGeometry(f,1,1,n)
      add(shape,col,x,y,z,rb,h,rb,r)
    }
    function ring(x,y,z,rad,gauge,col,r=null,n=24){
      const f=+(gauge/rad).toFixed(4),k='o'+f+'@'+n
      const shape=materialGeo[k]??=new T.TorusGeometry(1,f,6,n)
      add(shape,col,x,y,z,rad,rad,rad,r)
    }
    function beam(a,b,w,col,d=w,round=false){
      const t=v(...a),u=v(...b),delta=u.clone().sub(t),len=delta.length()
      if(len<1e-5)return
      const rot=new T.Quaternion().setFromUnitVectors(v(0,1,0),delta.normalize())
      const c=u.add(t).multiplyScalar(.5)
      if(round)cyl(c.x,c.y,c.z,w/2,d/2,len,col,rot,7)
      else box(c.x,c.y,c.z,w,len,d,col,rot)
    }
    function coat(points,w,col,round=true){
      for(let i=1;i<points.length;i++)beam(points[i-1],points[i],w,col,w,round)
    }
    function mesh(parent=scene){
      if(!pp.length)return null
      const g=new T.BufferGeometry()
      for(const [key,src] of [['position',pp],['normal',nn],['color',cc]])g.setAttribute(key,new T.Float32BufferAttribute(src,3))
      if(painted)g.setAttribute('timber',new T.Float32BufferAttribute(grain,3))
      g.setIndex(ii);g.computeBoundingSphere()
      const m=new T.Mesh(g,material);m.name=name;m.position.set(x,y,z)
      m.receiveShadow=material===fabric;m.castShadow=material===fabric
      parent.add(m)
      return m
    }
    return {add,box,ball,cyl,ring,beam,coat,quad,mesh}
  }
  const X=PI/2
  const disk=(o,x,y,z,r,d,c,n=16)=>o.cyl(x,y,z,r,r,d,c,[X,0,0],n)
  const row=(n,f)=>{for(let i=0;i<n;i++)f(i,i/n)}
  function line(X,Z,a,b,r=.32){
    const N=Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/(1.66*r))
    for(let i=0;i<=N;i++)block(X+a[0]+(b[0]-a[0])*i/N,Z+a[1]+(b[1]-a[1])*i/N,r)
  }
  function daisy(o,x,y,z,r,c,leaf=false){
    row(6,(i,u)=>{
      const t=tau*u
      o.ball(x+sin(t)*r*.54,y+cos(t)*r*.54,z,r*.27,r*.55,r*.155,c,[0,0,-t])
    })
    o.ball(x,y,z+r*.08,r*.36,r*.37,r*.24,lemon)
    if(leaf)o.beam([x,y-r*2.5,z-.07],[x,y,z-.07],.022,grass)
  }
  function bottle(o,x,y,z,s,color){
    o.cyl(x,y+.13*s,z,.085*s,.119*s,.26*s,color,null,9)
    o.cyl(x,y+.29*s,z,.054*s,.082*s,.065*s,color)
    o.cyl(x,y+.356*s,z,.054*s,.054*s,.077*s,color)
    o.cyl(x,y+.39*s,z,.064*s,.065*s,.033*s,straw)
    o.cyl(x,y+.14*s,z,.108*s,.112*s,.074*s,shell)
  }
  function plant(o,x,y,z,s,kind=0){
    o.cyl(x,y+.2*s,z,.225*s,.15*s,.40*s,kind?fir:0xb84e30)
    o.cyl(x,y+.36*s,z,.249*s,.247*s,.08*s,kind?jade:0xdf7847)
    o.cyl(x,y+.401*s,z,.194*s,.194*s,.018*s,woodLow)
    row(8,(i,t)=>{
      const a=t*tau,h=(.38+rnd()*.3)*s
      const end=[x+cos(a)*s*.19,y+.4*s+h,z+sin(a)*s*.19]
      o.beam([x,y+.4*s,z],end,.02*s,grass)
      o.ball(x+cos(a)*s*.22,y+.47*s+.5*h,z+sin(a)*s*.22,s*.137,.47*h,.046*s,pick([0x557e37,0x72963c,0x67a755]),[.25,a,a])
      if(i%3===0)o.ball(...end,.084*s,.131*s,.088*s,pick(kind?[0xffcc2c,0xffeedc]:[0xe34f35,0xff9b31,0xffecd3]))
    })
  }
  function roof(o,cx,z0,z1,half,top,fall,palette,rows=7,curl=.15){
    // Each pitched eave is a curve, including the painted fascia. Individual
    // overlapping tile courses have bevelled lower lips and broken running bond.
    const rise=(u,z)=>top-fall*(u+.15*sin(PI*u))+curl*pow(abs(2*(z-z0)/(z1-z0)-1),3)*(.5+.5*u)+.18*pow(u,7)
    for(const side of [-1,1]){
      const P=(u,z,d=0)=>[cx+side*half*u,rise(u,z)+d,z]
      for(let i=0;i<rows;i++){
        const u0=i/rows,u1=(i+1)/rows
        o.quad(P(u0,z0,-.095),P(u1,z0,-.095),P(u1,z1,-.095),P(u0,z1,-.095),woodLow)
        const m=Math.ceil((z1-z0)/.52)
        for(let j=0;j<=m;j++){
          const width=(z1-z0)/m
          const a=max(z0,z0+width*(j-.5*(i%2))),b=min(z1,z0+width*(j+1-.5*(i%2)))
          if(b-a<.01)continue
          const lip=u1+(rnd()-.5)*.018
          const col=pick(palette),val=.9+.1*rnd()
          o.quad(P(u0,a,.028),P(lip,a,.089),P(lip,b,.089),P(u0,b,.028),col,val)
          o.quad(P(lip,a,.086),P(lip,b,.086),P(lip,b,-.011),P(lip,a,-.011),col,.53)
          if(j%3!==0)o.beam(P(u0,a,.025),P(lip,a,.087),.028,col,.033,true)
        }
      }
      for(const z of [z0,z1]){
        let pts=[]
        for(let j=0;j<=rows;j++)pts.push(P(j/rows,z,.014))
        o.coat(pts,.31,woodLow,false)
        const dir=z===z1?1:-1
        o.coat(pts.map(([x,y,zz])=>[x,y+.041,zz+dir*.105]),.168,palette[0],true)
        o.coat(pts.map(([x,y,zz])=>[x,y-.068,zz+dir*.135]),.06,straw,true)
        let [x,y]=P(1,z,0)
        o.coat([[x,y,z],[x+side*.14,y+.023,z],[x+side*.24,y+.15,z],[x+side*.208,y+.267,z]],.161,palette[0])
        o.ball(x+side*.208,y+.267,z,.088,.09,.092,straw)
      }
      o.beam(P(1,z0,-.098),P(1,z1,-.098),.2,woodLow)
      row(8,(_,t)=>o.beam(P(.76,z0+(.06+.9*t)*(z1-z0),-.17),P(.99,z0+(.06+.9*t)*(z1-z0),-.17),.13,fruit))
    }
    o.beam([cx,top+.09,z0-.09],[cx,top+.09,z1+.09],.294,palette[1],.294,true)
  }
  function gable(o,cx,z,half,top,fall,col,base=top-fall-.27){
    for(const side of [-1,1]){
      for(let j=0;j<7;j++){
        const A=t=>[cx+side*half*t,top-fall*(t+.15*sin(PI*t))+.15*pow(t,7),z]
        const a=A(j/7),b=A((j+1)/7)
        o.quad(a,b,[b[0],base,z],[a[0],base,z],col)
      }
    }
  }
  function lantern(o,glow,x,y,z,s){
    o.beam([x,y+.18*s,z-.195*s],[x,y+.47*s,z+.07*s],.052*s,iron)
    o.beam([x,y+.41*s,z],[x,y+.22*s,z],.04*s,bronze)
    o.cyl(x,y+.18*s,z,.034*s,.178*s,.15*s,fir,null,6)
    glow.cyl(x,y-.015*s,z,.12*s,.153*s,.26*s,0xffb837,null,6)
    o.cyl(x,y-.18*s,z,.17*s,.096*s,.083*s,woodLow,null,6)
    row(3,(_,q)=>o.beam([x+.123*s*cos(q*tau),y+.124*s,z+.122*s*sin(q*tau)],[x+.151*s*cos(q*tau),y-.166*s,z+.15*s*sin(q*tau)],.024*s,bronze))
    o.ball(x,y-.246*s,z,.047*s,.082*s,.047*s,gold)
  }
  function frontWindow(o,glow,x,y,z,w,h,shutter=true){
    // Warm reflected shadow under the inset reveal and its sill.
    o.box(x+.023,y-.027,z-.007,w+.241,h+.246,.053,0xc19668)
    o.box(x,y,z,w+.15,h+.14,.13,woodLow)
    for(const i of [-1,1])for(const j of [-1,1]){
      let xx=x+i*w*.222,yy=y+j*h*.221
      glow.box(xx,yy,z+.074,w*.44,h*.441,.046,j===1?(i===1?0x97ced7:0x85bfc7):(i===1?0x5b8e90:0x659294))
    }
    // The breaks in the reflected sky stop at the muntins.
    for(const s of [-1,1]){
      if(s*x<0)continue
      const xx=x+.23*s*w
      o.beam([xx-.117*w,y+.159*h,z+.107],[xx+.028*w,y+.356*h,z+.107],.027,0xb9e5e3,.008)
      o.beam([xx-.033*w,y+.147*h,z+.108],[xx+.067*w,y+.283*h,z+.108],.014,0xadd6d2,.008)
    }
    for(const i of [-1,1]){
      o.box(x+i*(w*.5),y,z+.12,.086,h+.11,.099,wood)
      o.box(x,y+i*h*.5,z+.129,w+.1,.096,.091,fruit)
      if(shutter){
        o.box(x+i*w*.74,y,z+.058,w*.35,h+.066,.11,fir,[0,0,.04*i])
        row(5,(j,t)=>o.box(x+i*w*.74,y+h*(t-.4),z+.125,w*.3,.053,.036,j%2?jade:0x55988c,[.35,0,.04*i]))
      }
    }
    o.box(x,y,z+.134,.054,h,.044,shell)
    o.box(x,y+.05,z+.134,w,.061,.044,shell)
    o.box(x,y-h*.5-.095,z+.14,w+.33,.115,.35,woodLow)
  }
  function lattice(o,x,y,z,r){
    disk(o,x,y,z,r,.128,woodLow)
    disk(o,x,y,z+.061,r*.86,.08,0x426b77)
    o.ring(x,y,z+.112,r*.84,.066,shell)
    row(6,(_,t)=>{
      let q=t*tau
      o.beam([x,y,z+.125],[x+r*.82*sin(q),y+r*.82*cos(q),z+.125],.046,fruit)
    })
    disk(o,x,y,z+.145,r*.32,.13,gold)
  }
  let pressArm,impression,rotor,chime,wheelRate=1,open=0,isBloom=false,pressTime=0
  // ---- Hilltop cottage: a walk-in flower pressing workshop. ----
  {
    const x=12,z=-14,y=ground(x,z)
    const o=batch('花笺小屋 · 砖木与压花作坊',x,y,z),glow=batch('花笺小屋 · 窗与灯',x,y,z,wax)
    const pale=0xf5d7a0,tile=[0xd75a31,0xb84728,0xc54b2b,0xe5763a,0xcd542f,0xc95533]
    // The two work bays share one continuous interior.
    // Side walls lie well outside the player path, with no invisible front face.
    o.box(0,1.7,-2.1,5.96,3.48,.24,pale)
    for(const s of [-1,1]){
      o.box(2.86*s,1.7,0,.24,3.48,4.23,pale)
      o.box(1.98*s,1.675,2.1,1.995,3.47,.24,shell)
      for(const a of [-1,1]){
        o.box(2.86*s,1.73,2.09*a,.25,3.47,.27,wood)
        o.box(2.86*s,.42,2.09*a,.34,.8,.34,0x907761)
      }
      o.box(2.86*s,3.3,0,.34,.2,4.48,woodLow)
      o.box(2.86*s,.53,0,.35,.15,4.42,wood)
      o.box(2.86*s,.17,0,.345,.52,4.25,0xad9575)
      row(7,(j,q)=>o.box(s*2.895,.235,1.91-q*4.43,.335,.32,.594,pick([0xb2946e,0xaa8769,0xc39f7e])))
      line(x,z,[2.88*s,-2.08],[2.88*s,2.09])
      line(x,z,[2.83*s,2.09],[1.05*s,2.09])
    }
    line(x,z,[-2.86,-2.09],[2.86,-2.09])
    o.box(0,3.05,2.1,2.1,.71,.24,shell)
    o.box(0,3.35,0,5.79,.13,4.31,woodLow)
    for(const a of [-1,1]){
      o.box(0,3.32,2.14*a,6.2,.23,.265,woodLow)
      gable(o,-.04,2.13*a,3.38,5.87,2.54,shell)
      o.beam([-2.78,3.34,2.2*a],[-1.15,4.45,2.2*a],.12,fruit)
      o.beam([2.78,3.34,2.2*a],[1.15,4.45,2.2*a],.12,fruit)
      for(const s of [-1,1])o.box(1.19*s,3.98,a*2.171,.093,1.14,.094,fruit)
    }
    roof(o,-.04,-2.65,2.68,3.46,5.87,2.54,tile)
    // Offset second gable, stacked flues and a brass wind vane break the skyline.
    o.box(1.76,4.801,-1.41,.661,2.428,.667,0xf4d7ad)
    for(const h of [5.58,5.83,6.04])o.box(1.76,h,-1.41,.766,.106,.765,brick)
    for(const xx of [1.65,1.89]){
      o.cyl(xx,6.198,-1.41,.1,.142,.345,fruit)
      o.cyl(xx,6.375,-1.41,.127,.127,.09,brick)
    }
    o.cyl(-.04,6.228,-.51,.032,.053,.69,bronze)
    o.beam([-.62,6.46,-.51],[.51,6.46,-.51],.045,gold)
    o.cyl(-.61,6.46,-.51,0,.136,.29,0xe89829,[0,0,X],5)
    o.ball(.36,6.56,-.51,.229,.125,.035,jade,[0,0,.51])
    o.ball(.36,6.36,-.51,.229,.125,.035,pine,[0,0,-.51])
    o.ball(-.04,6.647,-.51,.082,.082,.082,gold)
    lattice(o,-.04,4.31,2.207,.56)
    for(const s of [-1,1]){
      frontWindow(o,glow,s*1.948,1.79,2.22,1.036,1.22,true)
      frontWindow(o,glow,s*1.88,1.875,-1.968,1.15,1.63,false)
      // Exterior limewash sillstones; small shutters have metal latches.
      o.box(1.94*s,.308,2.16,1.91,.397,.24,0xba986b)
      o.box(1.94*s,.551,2.19,1.95,.112,.3,wood)
      o.box(1.951*s,1.026,2.435,1.163,.222,.282,jade)
      for(let j=0;j<9;j++){
        const xx=1.493*s+j*.113*s
        o.ball(xx,1.17+rnd()*.06,2.462,.113,.139,.134,pick([pine,grass,jade]))
        o.ball(xx+.03,1.237+rnd()*.029,2.522,.052,.147,.046,pick([0x9fbe5a,0x68823c,0x759957]),[.76,.09,j%2?.722:-.591])
        if(j%2) daisy(o,xx,1.214+rnd()*.12,2.585,.074,pick([cream,0xf97738,gold]))
      }
      o.box(.99*s,1.25,2.177,.175,2.5,.314,wood)
      o.box(.99*s,.185,2.2,.243,.344,.377,0xb18a66)
      o.box(1.055*s,1.084,2.261,.146,2.02,.12,fruit)
      o.beam([1.076*s,2.221,2.282],[1.076*s,2.91,2.953],.119,wood)
      o.box(1.06*s,2.9,2.578,.13,.133,.93,woodLow)
    }
    roof(o,0,2.22,3.02,1.312,3.549,.879,[0x559687,0x327266,0x347964,0x498572],4,.053)
    gable(o,0,2.966,1.312,3.549,.879,0xffe8a9,2.778)
    o.box(0,2.78,2.966,2.49,.115,.111,wood)
    daisy(o,0,3.15,3.061,.199,0xffab42)
    lantern(o,glow,-1.094,2.168,2.539,1.25)
    // The arch's spandrels are actual curved geometry, not a painted door.
    for(let i=0;i<16;i++){
      const arc=k=>[.93*cos(k*PI/16),1.912+.793*sin(k*PI/16),2.23]
      const a=arc(i),b=arc(i+1)
      o.quad(a,b,[b[0],2.751,b[2]],[a[0],2.751,a[2]],shell)
      o.beam(a,b,.161,wood,.235)
      o.quad(a,b,[b[0],b[1],1.974],[a[0],a[1],1.974],woodLow)
    }
    // Wide plank floor, low round woven mat and open doors folded inward.
    row(16,(j,t)=>o.box((t-.5)*5.54+.176,.04,0,.341,.1,4.12,pick([0xc78241,0xd59255,0xc6884c,0xbf7843])))
    o.box(0,.046,2.328,1.846,.143,.58,0xc6a579)
    o.box(0,.025,2.778,2.15,.091,.353,0xf0cd9a)
    o.cyl(0,.101,.108,1.17,1.17,.014,0xcf6d37,null,28)
    for(const [r,c] of [[1.103,straw],[.95,shell],[.59,straw],[.551,shell]])o.ring(0,.115,.108,r,.018,c,[X,0,0],28)
    row(12,(_,t)=>o.ball(.756*cos(t*tau),.115,.108+.756*sin(t*tau),.116,.013,.048,pale,[0,-t*tau,0]))
    for(const s of [-1,1]){
      o.box(s*1,1.126,1.626,.107,2.081,.804,0x487668,[0,s*.14,0])
      o.box(s*1.01,1.117,1.635,.126,.102,.762,0x345e53,[0,s*.14,0])
      o.ball(s*.91,1.196,1.42,.085,.078,.072,gold)
      line(x,z,[1.022*s,1.349],[1.03*s,2.113],.24)
    }
    // Hand-hewn tie beams and small bundles of upside-down flowers.
    // The bottom of the flue stays above these ceiling boards.
    for(const z0 of [-1.83,-.47,.96,1.833]){
      o.box(0,3.191,z0,5.62,.193,.153,wood)
      for(const sign of [-1,1]){
        o.beam([sign*2.74,2.625,z0],[sign*2.169,3.163,z0],.101,fruit)
      }
    }
    for(let j=0;j<8;j++){
      o.box(-2.41+j*.693,3.281,-.006,.68,.054,3.982,j%2?0x875231:0x995e35)
    }
    for(const side of [-1,1]){
      o.beam([2.133*side,3.157,-1.835],[2.133*side,3.157,.961],.068,bronze,.057,true)
      for(let j=0;j<3;j++){
        const u=2.133*side,k=-1.367+.747*j,h=2.971-.072*j
        o.beam([u,3.141,k],[u,h,k],.022,straw)
        for(let e=-1;e<=1;e++){
          const f=u+.071*e,d=k-.1*sin(1.69*e+2.3*j)
          o.beam([u,h+.048,k],[f,h-.371,d],.024,grass)
          o.ball(f,h-.21,d,.035,.127,.042,e?0x719658:0x91a75b,[.18,.15,.31*e])
          o.ball(f,h-.379,d,.061,.101,.055,j%2?0xf4bc52:0xcd7041,[.18,.15,.23*e])
        }
        o.ring(u,h-.054,k,.032,.016,straw,[X,0,0],8)
      }
    }
    // Hand press at the back: two adjustable boards, a corkscrew, botanical cards.
    const tableZ=-1.377
    o.box(0,.843,tableZ,3.49,.16,.951,woodLow)
    o.box(0,.912,tableZ,3.546,.074,.981,fruit)
    for(const s of [-1,1])for(const u of [-1,1])o.box(1.547*s,.476,tableZ+u*.338,.106,.744,.132,wood)
    o.box(0,1.029,tableZ,1.1,.124,.661,wood)
    for(const e of [-1,1]){
      const x=1.533*e
      disk(o,x,.852,tableZ+.49,.054,.04,0xd89349,9)
      disk(o,x,.852,tableZ+.514,.025,.018,woodLow,8)
      o.beam([.26*e,.867,tableZ+.48],[.927*e,.824,tableZ+.48],.012,0xbe743d,.013)
      o.beam([.901*e,.824,tableZ+.48],[1.116*e,.851,tableZ+.48],.011,0xbe743d,.014)
    }
    for(const s of [-1,1])o.box(.447*s,1.38,tableZ,.083,.791,.107,woodLow)
    o.box(0,1.728,tableZ,1.12,.112,.145,wood)
    o.box(0,1.106,tableZ,.743,.052,.52,cream)
    o.ball(-.155,1.143,tableZ,.164,.03,.082,jade,[0,.535,0])
    const print=batch('花笺 · 叶拓',x+.124,y+1.135,z+tableZ)
    print.beam([-.134,0,.119],[.117,0,-.107],.011,0x78924d)
    for(const i of [-1,1])for(const k of [-1,1]){
      print.ball(i*.051+k*.043,0,-i*.042+k*.046,.066,.007,.023,0x6e9753,[0,-.691,0])
    }
    print.ball(.118,0,-.106,.04,.009,.044,0xf6af3e)
    impression=print.mesh()
    impression.visible=false
    const press=batch('压花木柄',x,y+1.807,z+tableZ)
    press.cyl(0,-.251,0,.045,.045,.518,bronze)
    press.box(0,0,0,.575,.071,.079,woodLow)
    for(const s of [-1,1])press.ball(.285*s,0,0,.055,.061,.056,gold)
    press.cyl(0,-.474,0,.145,.204,.083,wood)
    pressArm=press.mesh()
    for(const s of [-1,1]){
      const ax=s*.736
      o.box(ax+.024,2.118,-1.969,.69,.996,.041,0xc79766)
      o.box(ax,2.146,-1.951,.67,.97,.078,wood)
      o.box(ax,2.146,-1.904,.564,.853,.039,cream)
      daisy(o,ax,2.248,-1.879,.174,s===1?0xe77031:0xe9bd24,true)
      o.ball(ax-.09,2.023,-1.861,.094,.035,.017,grass,[0,0,-.51])
      o.ball(ax+.079,2.102,-1.861,.091,.044,.017,grass,[0,0,.44])
    }
    row(3,(i,t)=>bottle(o,.802+t*.853,.95,tableZ,.95+rnd()*.34,pick([fir,bronze,0x85b6ae])))
    plant(o,-1.21,.95,tableZ,.786,1)
    line(x,z,[-1.417,tableZ],[1.417,tableZ],.493)
    for(const i of [-1,1]){
      o.box(2.396*i,.891,-.479,.457,1.633,2.122,woodLow)
      for(const h of [.29,.908,1.409])o.box(2.301*i,h,-.474,.706,.09,2.16,fruit)
      row(6,(j,t)=>o.box(2.143*i,.601,-1.297+.138*j,.235,.43+rnd()*.086,.121,pick([fir,brick,straw,wood])))
      row(4,(j,t)=>bottle(o,2.112*i,.953,-.99+j*.315,.65+rnd()*.38,pick([fir,jade,0xbb6433,0x8dbcca])))
      plant(o,2.26*i,1.455,-.669,1,1)
      line(x,z,[2.322*i,-1.22],[2.322*i,.291],.369)
    }
    // The back and sides reward walking around the cottage: a rain barrel,
    // branch lattice, airing shelf, and painted transoms beyond the shutters.
    for(const s of [-1,1]){
      o.box(s*2.941,3.471,0,.176,.35,4.18,pale)
      o.box(2.952*s,3.535,0,.196,.128,4.243,woodLow)
      if(s<0)o.box(0,.481,-2.166,5.85,.158,.248,wood)
      const base=3.013*s
      for(const a of [-1,1]){
        const u=.819*a
        o.box(base,1.917,u,.126,1.555,1.095,woodLow)
        o.box(base+.074*s,1.932,u,.064,1.347,.922,0x537a7e)
        for(const l of [-1,1]){
          glow.box(base+.124*s,1.935+l*.312,u,.033,.574,.838,l===1?0x80bbc5:0x54878d)
          if(l===1)o.box(base+.148*s,1.915,u,.04,1.295,.063,shell)
          if(l===1)o.box(base+.145*s,1.917,u,.041,.065,.892,shell)
          o.box(base+.082*s,1.944+l*.758,u,.198,.082,1.225,fruit)
        }
        o.box(base+.136*s,1.117,u,.332,.093,1.263,wood)
        // A second window corresponds to the room's two rear panes inside.
        if(s<0)continue
        o.box(1.868*a,1.91,-2.239,1.394,1.721,.156,woodLow)
        for(const l of [-1,1]){
          glow.box(1.868*a,1.895+.396*l,-2.334,1.145,.725,.059,l<0?0x477481:0x80bac5)
          if(l===1)o.box(1.868*a,1.895,-2.376,1.171,.066,.064,shell)
          if(l===1)o.box(1.868*a,1.895,-2.377,.067,1.535,.046,shell)
          o.box(1.868*a+.657*l,1.877,-2.359,.102,1.78,.115,wood)
        }
        o.box(1.868*a,1.011,-2.319,1.594,.146,.446,fruit)
        o.box(1.868*a,2.794,-2.276,1.593,.106,.29,wood)
      }
      o.box(s*2.962,1.965,0,.236,2.871,.116,wood)
      o.box(s*2.962,1.107,.032,.282,.102,4.135,wood)
      for(const p of [-1,1])o.beam([3.022*s,2.657,1.885*p],[3.022*s,3.259,1.121*p],.121,wood)
      for(let j=0;j<7;j++)o.box(s*2.988,.281,-1.78+.577*j,.127,.303,.555,pick([0xb09169,0xae8c62,0x9d8563]))
    }
    o.box(.067,1.65,-2.253,1.4,2.216,.117,wood)
    row(7,(j,q)=>o.box(-.502+j*.183,1.611,-2.347,.162,2.182,.082,pick([0xb07041,0x9f6135,0x8f5032])))
    o.beam([-.545,.737,-2.415],[.691,2.302,-2.415],.097,woodLow)
    for(const off of [.711,2.323])o.box(.047,off,-2.395,1.35,.104,.078,woodLow)
    o.box(.07,2.848,-2.503,1.926,.141,.766,jade,[-.179,0,0])
    for(const side of [-1,1]){
      o.beam([side*.68,2.28,-2.312],[side*.68,2.851,-2.73],.095,fruit)
      o.box(side*1.78,.239,-2.169,2.136,.48,.25,0xba9678)
    }
    o.box(.05,.034,-2.38,1.69,.112,.406,0xc39e76)
    o.cyl(2.217,.447,-2.709,.398,.381,.919,wood)
    o.cyl(2.217,.892,-2.709,.349,.359,.08,0x458f92)
    for(let j=0;j<3;j++)o.ring(2.217,.12+.381*j,-2.709,.404,.038,iron,[X,0,0],13)
    o.coat([[3.314,3.48,-2.217],[3.303,3.072,-2.454],[2.899,2.889,-2.565],[2.884,1.365,-2.568],[2.336,1.033,-2.674]],.098,fir)
    block(x+2.216,z-2.704,.407)
    for(const [s,d] of [[-1,.86],[1,-.79]]){
      o.box(3.266*s,.725,d,.645,.11,1.424,woodLow)
      for(const a of [-1,1])o.box(3.419*s,.323,d+.55*a,.116,.805,.113,wood)
      // A clay pot and bundles of mint under the rail.
      plant(o,3.315*s,.773,d+.331,.692,1)
      plant(o,3.261*s,.773,d-.244,.565,0)
      o.box(3.037*s,1.499,-d,.176,2.394,.974,0x855231)
      for(let j=0;j<7;j++){
        const h=.683+.247*j
        o.box(3.177*s,h,-d,.127,.088,1.147,0xb38958)
        for(let w=0;w<3;w++){
          let a=.259*sin(j*4.937+w*3.93)
          o.ball(3.24*s,h+.021+w*.07,-d+a,.062,.153,.089,pick([0x5e9b55,0x436d3f,0x739b4a]),[sin(j+2*w),0,0])
        }
      }
      line(x,z,[3.263*s,d-.521],[3.263*s,d+.51],.257)
    }
    // Brass wind-bell on a real lanyard beside the entrance. The hanging
    // painted slips swing below the bell independently of the roof.
    o.beam([1.071,2.95,2.409],[1.071,2.901,2.99],.056,bronze)
    const bell=batch('屋檐下的风铃',x+1.075,y+2.873,z+2.836)
    bell.cyl(0,-.167,0,.013,.016,.367,iron,null,7)
    bell.cyl(0,-.411,0,.056,.145,.195,0xe4a639,null,12)
    bell.ring(0,-.512,0,.143,.021,wood,[X,0,0],12)
    bell.cyl(0,-.615,0,.012,.012,.243,bronze)
    bell.ball(0,-.564,0,.043,.061,.043,wood)
    bell.box(0,-.866,0,.111,.316,.012,0x53ab9f)
    bell.box(0,-.991,.011,.107,.026,.015,gold)
    chime=bell.mesh()
    o.mesh();glow.mesh()
    near(12,-14.95,y+1.4,'压一张花笺',()=>{impression.visible=false;pressTime=2.31;toast('翻开压花纸，叶脉留在了纸上。')})
  }
  // ---- Mill house. The wheel turns at the actual waterline, not against
  // the wall: both journals are supported, with a sluice spanning the gap.
  let wheelDrive=1, spray, lever
  {
    const x=-42,z=-15,y=1.32
    const o=batch('水碾坊 · 锯木、木闸与粮仓',x,y,z)
    const glow=batch('水碾坊 · 窗',x,y,z,wax)
    const slate=[0x326767,0x327574,0x3a7975,0x427e76,0x599585]
    const chalk=0xe8c68f
    o.box(-.26,.015,0,5.06,1.568,4.482,0x887864)
    // A rubble plinth: the upper end is dry; the wheel sits down at the creek.
    for(const side of [-1,1]){
      for(let j=0;j<4;j++){
        const h=.551-.362*j
        row(7,(i,t)=>o.box(-.26+side*2.511,h,-1.926+t*4.45,.167,.346,.607,pick([0x8a8170,0x998f78,0x776c62,0x9f907d])))
        row(8,(i,t)=>o.box(-2.4+t*5,h,side*2.24,.61,.338,.175,pick([0x8a8170,0x998f78,0x776c62,0x9f907d])))
      }
    }
    o.box(-.26,2.029,0,4.927,2.64,4.283,chalk)
    for(const side of [-1,1]){
      for(const k of [-1,1]){
        o.box(-.26+2.402*side,2.057,2.091*k,.216,2.915,.207,woodLow)
        o.box(-.26+2.402*side,.794,2.091*k,.293,.543,.297,wood)
      }
      for(const h of [.791,2.539,3.288]){
        o.box(-.26+side*2.444,h,0,.187,.163,4.418,wood)
        o.box(-.26,h,side*2.133,5.027,.159,.246,woodLow)
      }
      gable(o,-.26,2.142*side,2.813,4.758,1.365,chalk)
      o.box(-.26,2.923,side*2.152,.15,2.921,.152,wood)
      o.box(-.26+side*1.396,2.011,-2.121,.113,2.756,.158,wood)
      o.beam([-.26+side*1.345,1.166,-2.207],[-.26,2.524,-2.207],.105,wood)
      o.box(-.26+side*2.425,2.048,-.987,.194,2.77,.137,wood)
      o.box(-.26+side*2.425,2.048,.987,.194,2.77,.137,wood)
    }
    roof(o,-.26,-2.58,2.558,2.907,4.765,1.45,slate,6,.078)
    // A ventilating cupola at the ridge, and a louvred grain loft.
    o.box(-.26,4.769,-.285,1.288,.791,1.347,woodLow)
    row(4,(i,t)=>o.box(-.26,4.549+.145*i,-.285,1.391,.073,1.42,fruit))
    roof(o,-.26,-1.073,.519,.94,5.642,.621,slate,3,.022)
    gable(o,-.26,.399,.85,5.574,.513,fruit)
    gable(o,-.26,-.994,.85,5.574,.513,fruit)
    o.cyl(-.26,5.857,-.274,.039,.061,.381,bronze)
    o.ball(-.26,6.047,-.274,.113,.128,.113,gold)
    for(const side of [-1,1]){
      frontWindow(o,glow,-.299+side*1.6,1.731,2.16,.876,1.075,false)
      o.box(-.26+side*1.48,2.945,2.17,1.196,.47,.125,woodLow)
      row(5,(i,t)=>o.box(-.26+side*1.48+(t-.39)*1.132,2.951,2.259,.077,.442,.071,fruit))
      o.box(-2.82,1.699,1.5*side,.156,.731,.71,deep)
      glow.box(-2.905,1.697,1.5*side,.025,.62,.584,0xadcede)
      o.box(-2.926,1.686,1.5*side,.052,.638,.052,shell)
      o.box(-2.926,1.686,1.5*side,.052,.056,.681,shell)
    }
    // Planks, wrought latches, lintel and the six spokes on the mill insignia.
    o.box(-.233,1.279,2.207,1.535,2.416,.171,woodLow)
    row(8,(i,t)=>o.box(-.235+(t-.438)*1.272,1.297,2.319,.15,2.22,.081,pick([0xa45928,0x9c4a24,0x89442b])))
    for(let j of [.52,1.981]){
      o.box(-.229,j,2.398,1.234,.098,.061,iron)
      for(let s of [-1,1])disk(o,-.235+s*.512,j,2.448,.035,.027,straw,6)
    }
    o.ring(.176,1.173,2.426,.087,.018,gold)
    o.box(-.261,2.556,2.493,2.617,.127,1.182,wood,[.196,0,0])
    for(const s of [-1,1])o.beam([-.249+s*.971,1.917,2.247],[-.249+s*.971,2.482,2.968],.122,woodLow)
    lattice(o,-.263,3.67,2.237,.538)
    lantern(o,glow,.766,2.004,2.534,1.38)
    // Loading deck clamped under the door; its height follows the bank.
    for(let j=0;j<5;j++)o.box(-.117,.223-.018*j,2.546+j*.222,3.12,.165,.211,pick([0xa36339,0xc27a48,0x946037]))
    // Footings remain embedded on the steeper river side.
    o.box(-1.858,.082,2.659,1.044,.548,.943,woodLow)
    o.box(-1.858,.354,2.659,1.142,.126,.978,fruit)
    o.box(1.86,-.092,2.606,.526,.789,.524,0x8e8272)
    for(const a of [.63,1.19])o.box(a,-.121,2.952,.193,.672,1.106,woodLow)
    // Sacks under the eaves, rope, and drying rack.
    for(let j=0;j<4;j++){
      let u=-2.07+.357*(j%2),d=2.528+.254*(j>1?1:0),h=.611+.253*(j>1?1:0)
      o.ball(u,h,d,.286,.373,.245,pick([0xd7b774,0xc5975f,0xd8c58b]))
      o.cyl(u,h+.319,d,.141,.064,.101,straw)
      o.ring(u,h+.283,d,.11,.022,woodLow,[X,0,0],9)
    }
    const axle=[4.811,.94,.244]
    const blade=batch('大水轮 · 辐条与水斗',x+axle[0],y+axle[1],z+axle[2])
    for(const s of [-1,1]){
      for(const [r,w,c] of [[2.012,.124,woodLow],[1.938,.096,fruit],[1.835,.069,wood],[.511,.085,woodLow]]){
        blade.ring(s*.406,0,0,r,w,c,[0,X,0],28)
      }
      row(12,(j,t)=>{
        const a=t*tau,b=.412*s
        blade.beam([b,.23*cos(a),.23*sin(a)],[b,1.879*cos(a),1.879*sin(a)],.123,j%2?wood:fruit,.15)
        blade.cyl(s*.497,1.94*cos(a),1.94*sin(a),.057,.056,.105,straw,[0,0,X],6)
      })
      blade.cyl(s*.449,0,0,.302,.301,.172,bronze,[0,0,X],12)
    }
    row(18,(i,t)=>{
      const a=t*tau
      blade.box(0,2.01*cos(a),2.01*sin(a),.848,.324,.078,i%2?0xc5753a:0xbb7134,[a+.168,0,0])
      blade.box(0,2.151*cos(a),2.151*sin(a),.965,.073,.091,woodLow,[a+.17,0,0])
    })
    blade.cyl(0,0,0,.249,.248,1.402,woodLow,[0,0,X])
    rotor=blade.mesh()
    o.cyl(3.82,.94,.244,.128,.128,4.041,wood,[0,0,X])
    o.cyl(5.856,.94,.244,.174,.174,.171,bronze,[0,0,X])
    o.box(5.635,-.34,.244,.151,2.969,.207,woodLow)
    o.box(5.653,.877,.244,.237,.224,.561,wood)
    for(const s of [-1,1])o.beam([5.642,-1.34,.244+1.011*s],[5.642,.784,.244],.142,woodLow)
    // Narrow wooden chute and race feeding the wheel from the uphill side.
    for(const u of [2.305,3.009,3.718,4.412]){
      o.box(u,2.386,-1.625,.685,.105,.816,wood,[0,0,-.139])
    }
    for(const s of [-1,1]){
      o.box(3.448,2.607,-1.625+.436*s,2.878,.327,.069,woodLow)
      o.beam([2.233,1.318,-1.56+.289*s],[3.998,2.346,-1.56+.289*s],.116,wood)
    }
    o.box(3.46,2.559,-1.625,2.786,.069,.763,0x68beb5)
    o.quad([4.861,2.592,-2.012],[4.861,2.592,-1.254],[4.94,2.21,-1.221],[4.955,.735,-2.055],0x7dcfca)
    const drops=batch('水斗下的白沫',-37.11,.245,-13.6)
    row(27,()=>drops.ball((rnd()-.5)*1.006,rnd()*.227,rnd()*.831-.701,.041+rnd()*.046,.031+rnd()*.071,.044,pick([0xe9fff7,0x8bd8c5,0xace7e4])))
    spray=drops.mesh()
    o.box(1.86,.597,2.606,.356,1.21,.324,wood)
    o.box(1.86,1.167,2.606,.47,.111,.446,iron)
    const arm=batch('水闸 · 铜柄',x+1.86,y+1.223,z+2.606)
    arm.beam([0,0,0],[0,.505,0],.086,bronze,.081,true)
    arm.cyl(0,.41,0,.09,.052,.061,gold,null,8)
    arm.ball(0,.521,0,.114,.113,.109,0xef722f)
    lever=arm.mesh()
    lever.rotation.x=.341
    disk(o,1.86,1.228,2.605,.092,.219,bronze,8)
    disk(o,1.86,1.228,2.737,.057,.051,gold,8)
    // Keep the river crossing reachable to the west of the rear wall.
    for(const s of [-1,1])line(x,z,[-2.72,s*2.204],[2.228,s*2.204],.364)
    for(const a of [-2.727,2.192])line(x,z,[a,-2.197],[a,2.2],.354)
    line(x,z,[4.876,-1.66],[4.876,2.021],.562)
    line(x,z,[3.813,-.156],[3.813,.647],.392)
    block(x+1.868,z+2.647,.331)
    block(x-1.91,z+2.657,.437)
    o.mesh();glow.mesh()
    near(-40.08,-12.247,2.668,'拨动水闸',()=>{
      wheelDrive=wheelDrive>.4?.21:1
      toast(wheelDrive<.5?'水闸落下一半，木轮慢了下来。':'放开水闸，水轮又欢快地转起来。')
    })
  }

  // ---- The open-ended glasshouse is aligned with the east-west path. ----
  let bloom,heart
  {
    const x=36,z=25,y=4.65
    const o=batch('暖房 · 曲拱与育苗台',x,y,z),glass=batch('暖房 · 玻璃穹顶',x,y,z,pane),glow=batch('暖房 · 檐灯',x,y,z,wax)
    const paint=0x26635c,rim=0x629d84,brass=0xcd9645
    const span=3.084,depth=2.216,shoulder=1.753
    const arc=(a,x)=>[x,shoulder+2.164*sin(a),depth*cos(a)]
    for(let i=0;i<=6;i++){
      const u=span*(i/3-1)
      for(const s of [-1,1]){
        o.box(u,1.167,s*depth,.095,1.39,.116,paint)
        if(i<6){
          const right=u+span/3
          glass.quad([u,.48,s*depth],[right,.48,s*depth],[right,shoulder,s*depth],[u,shoulder,s*depth],0x7bcbca)
          if(i%3===0)o.beam([u,.49,s*depth],[right,shoulder,s*depth],.043,rim)
        }
      }
      const count=12
      const frame=[]
      for(let j=0;j<=count;j++){
        let a=PI*j/count
        frame.push(arc(a,u))
        if(j<count&&i<6){
          let b=a+PI/count,u1=u+span/3
          let c=pick([0x7cd9de,0xb4e5e4,0xb6e8d3,0x9fd6d5,0x85c8c9,0xd5f9ed])
          glass.quad(arc(a,u),arc(a,u1),arc(b,u1),arc(b,u),c)
          if(j%4===0&&i%2===1)o.beam(arc(a,u+.123),arc(a,u+.47).map((el,k)=>k===1?el+.035:el),.016,0xaaddd2)
        }
      }
      o.coat(frame,i===6||!i?.171:.092,!i||i===6?paint:rim,true)
    }
    for(let j=0;j<=12;j+=2)o.beam(arc(j*PI/12,-span),arc(j*PI/12,span),j===6?.171:.083,j===6?brass:paint,.085,true)
    for(const s of [-1,1]){
      o.box(0,.227,s*depth,6.322,.47,.257,0xaa8460)
      o.box(0,.513,s*depth,6.432,.151,.339,paint)
      o.box(0,.604,s*depth,6.414,.047,.344,brass)
      o.box(0,1.72,s*depth,6.313,.066,.103,0x387c77)
      o.box(0,1.189,s*depth,6.247,.044,.039,0x60a191)
      row(9,(j,t)=>o.box(-2.83+j*.707,.214,2.297*s,.684,.326,.118,pick([0xb09378,0xb6aa89,0xc9a26b])))
      // Troughs on either side leave a continuous aisle.
      for(let j=0;j<3;j++){
        const a=1.757*(j-1),k=s*1.641
        if(s===1&&j===1)continue
        o.box(a,.462,k,1.57,.141,.66,wood)
        for(const e of [-1,1]){
          o.box(a+e*.62,.225,k,.083,.531,.482,paint)
          o.box(a,.574,k+.299*e,1.57,.164,.079,fruit)
        }
        o.box(a,.566,k,1.485,.056,.544,0x5c372a)
        for(let i=0;i<5;i++){
          let xx=a-.584+.283*i,zz=k+(i%2?.082:-.082)
          for(let side of [-1,1])o.ball(xx+side*.097,.714+rnd()*.067,zz,.087,.211,.048,pick([0x488942,0x9ab837,0x5d9c35]),[0,.224,-side*.66])
          o.beam([xx,.578,zz],[xx,.966,zz],.027,grass)
          if(i%2)o.ball(xx,.952,zz,.081,.101,.082,pick([0xf2b62a,0xffdd9b,0xdc6744]))
        }
        o.box(a-.542,.91,k-.202*s,.033,.556,.031,wood)
        o.box(a-.542,1.095,k-.241*s,.242,.126,.033,shell,[0,0,.09])
        o.box(a-.542,1.112,k-.275*s,.153,.017,.014,grass)
      }
      // End mullions and brass trefoil motif over the two open passages.
      for(const u of [-1,1]){
        o.box(span*s,1.272,1.448*u,.138,2.55,.143,paint)
        o.box(span*s,.23,1.448*u,.246,.48,.24,0xb79569)
        o.box(span*s,2.38,1.448*u,.236,.094,.232,brass)
        o.beam([s*span,2.41,1.448*u],[s*span,3.045,1.042*u],.109,paint)
        o.box(span*s,1.36,1.912*u,.121,.071,.68,paint)
        glass.quad([s*span,.117,1.448*u],[s*span,.117,depth*u],[s*span,1.74,depth*u],[s*span,2.411,1.448*u],0x88d6c9)
      }
      o.beam([span*s,3.04,-1.347],[span*s,3.04,1.347],.145,paint)
      o.ring(s*span,3.345,0,.314,.057,brass,[0,X,0])
      for(let i=0;i<3;i++)o.ball(s*span,3.423-.114*abs(i-1),.132*(i-1),.043,.15,.081,0xe7b842,[.95*(i-1),0,0])
      o.cyl(s*span,4.045,0,.034,.079,.39,brass)
      o.ball(s*span,4.255,0,.077,.123,.077,0xffca4c)
      o.beam([3.069*s,2.487,1.45],[2.832*s,2.486,1.371],.053,brass)
      lantern(o,glow,2.832*s,2.165,1.391,.958)
      // Suspended baskets, with leaves that trail from a real chain.
      const cx=1.483*s,cz=-1.243*s
      for(const e of [-1,1])o.beam([cx,3.457,cz],[cx+e*.219,2.272,cz],.027,brass)
      plant(o,cx,1.969,cz,.836,1)
      row(3,(i,t)=>{
        let xx=cx+(t-.417)*.535,zz=cz+.168
        for(let j=0;j<5-i;j++)o.ball(xx+.046*sin(j*4),2.252-.099*j,zz,.051,.09,.038,pick([jade,grass,0x689934]),[0,.24,.51*sin(j*4)])
      })
      line(x,z,[-3.03,s*depth],[3.03,s*depth],.247)
      line(x,z,[-2.57,s*1.656],[2.57,s*1.656],.343)
      for(const dir of [-1,1])line(x,z,[3.07*dir,1.543*s],[3.07*dir,2.193*s],.187)
    }
    // Timber duckboards and a row of catching pots beneath the ridge.
    row(19,(j,t)=>{
      let xx=(t-.47)*6.183
      o.box(xx,.051,-.033,.309,.09,2.064,pick([0xb48458,0xd19d63,0xc2935e]))
      for(const s of [-1,1])o.cyl(xx,.098,.852*s,.015,.017,.012,iron,null,6)
    })
    // A cupped, double-whorl flower. Morphing actual petal meshes lets visitors
    // look beneath the petals as well as into the stamens from the aisle.
    const center=[x,y+1.371,z+1.52]
    o.cyl(0,.281,1.562,.462,.291,.55,0x93553c,null,14)
    o.cyl(0,.522,1.562,.502,.496,.129,0xcc794b,null,14)
    o.cyl(0,.593,1.562,.417,.442,.016,0x483129)
    o.ring(0,.321,1.562,.407,.025,gold,[X,0,0],14)
    o.beam([0,.44,1.56],[0,1.424,1.502],.071,pine,.113,true)
    for(let j=0;j<8;j++){
      let a=tau*j/8
      o.ball(.211*cos(a),.86+.071*(j%3),1.533+.211*sin(a),.376,.068,.123,pick([0x30774a,0x67963c,0x539750]),[0,-a,.419+j%3*.061])
    }
    const petals=batch('暖房 · 月光花',...center),unfolded=batch('open',...center)
    function flower(o,f){
      for(let n=0;n<2;n++){
        row(9,(i,t)=>{
          const az=t*tau+n*.372
          const tint=n?0xffb232:0xffd6a0
          const rad=.72-.212*n+.028*sin(i*45)
          const at=(u,w)=>{
            const spread=f*(1-n*.26)
            const side=sin(PI*u)**.64 *w*.196*(1-n*.241)
            let d=.045 + rad*(spread*u+(1-spread)*(.272*sin(u*PI)+.086*u))
            const h=rad*((1-spread)*u+spread*(.282*u+.082*sin(PI*2*u)+.093*u**9))+.033*w*w*sin(PI*u)+.018*n
            return [cos(az)*d-sin(az)*side,h,sin(az)*d+cos(az)*side]
          }
          row(8,(j,u)=>row(4,(k,r)=>{
            const w=r*2-1
            o.quad(at(u,w),at(u+.125,w),at(u+.125,w+.5),at(u,w+.5),j<2?0xef873d:j<6?tint:0xfff2bc,.782+.049*k)
          }))
        })
      }
    }
    flower(petals,0);flower(unfolded,1)
    bloom=petals.mesh()
    bloom.material=fabric.clone()
    bloom.material.onBeforeCompile=fabric.onBeforeCompile
    bloom.material.emissive.setHex(0xffd687)
    bloom.material.emissiveIntensity=.064
    bloom.castShadow=false
    const other=unfolded.mesh()
    for(const id of ['position','normal'])bloom.geometry.morphAttributes[id]=[other.geometry.attributes[id]]
    bloom.updateMorphTargets()
    scene.remove(other)
    const seeds=batch('暖房 · 花蕊',...center,wax)
    seeds.ball(0,.131,0,.124,.126,.128,0xe69335)
    row(18,(_,t)=>{
      const a=t*tau,r=.071+rnd()*.049,h=.168+.108*rnd()
      seeds.beam([0,.107,0],[r*cos(a),h,r*sin(a)],.011,gold)
      seeds.ball(r*cos(a),h,r*sin(a),.019,.026,.019,0xffdd7d)
    })
    heart=seeds.mesh()
    o.mesh();glass.mesh();glow.mesh()
    near(36,26.56,y+1.51,'轻触月光花',()=>{
      isBloom=!isBloom
      toast(isBloom?'两层花瓣展开了，中央藏着一圈金色花蕊。':'花瓣合拢，把光藏了起来。')
    })
  }

  return ({dt,t,night})=>{
   open+=((isBloom?1:0)-open)*(1-Math.exp(-dt*2.91))
   bloom.morphTargetInfluences[0]=open
   bloom.rotation.z=heart.rotation.z=.26+.036*sin(t*.91)
   bloom.rotation.x=heart.rotation.x=-.418-.223*open
   bloom.material.emissiveIntensity=.035+night*(.116+.326*open)
   heart.scale.setScalar(.385+.655*open)

   wheelRate+=(wheelDrive-wheelRate)*(1-Math.exp(-dt*2.1))
   lever.rotation.z=.89-1.35*wheelRate
   rotor.rotation.x+=dt*(.72*wheelRate)
   spray.position.y=.212+.087*wheelRate*sin(16*t)
   spray.scale.y=.46+wheelRate*.64
   wax.emissiveIntensity=.055+night*.82
   pressTime=max(0,pressTime-dt)
   if(pressTime>0&&pressTime<1.15)impression.visible=true
   const pressure=sin(PI*pressTime/2.31)**2
   pressArm.position.y=ground(12,-14)+1.807-.13*pressure
   pressArm.rotation.y=2*PI*pressure
   chime.rotation.z=.108*sin(t*1.77)+.017*sin(t*4.41)
   chime.rotation.y=.33*sin(t*.943)
  }
}
