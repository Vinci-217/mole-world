// Garden landmarks. Every outline, blossom, scroll and shingle is constructed
// here from geometry. Static paint goes into indexed, vertex-coloured meshes.
export function makeLandmarks(T, groundY = () => 0) {
  if (typeof groundY !== 'function') groundY = groundY?.heightAt ?? (() => 0);
  const root = new T.Group(), obstacles = [], motions = [];
  root.name = 'Garden / bell bower and petal house';
  const p = Math.PI, tau = 2*p, {sin,cos,pow,abs} = Math, V = T.Vector3;
  const pigment = c => new T.Color(c);
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  // Periodic paper fibers. Each texel is authored here at initialization;
  // no camera-facing decal, and no external image request.
  function makeFiber(){
    const size=128,pixels=new Uint8Array(size*size*4);
    const layer=(u,v,n)=>{
      const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y);
      const ease=t=>t*t*(3-2*t);
      const sample=(i,j)=>{
        const m=Math.imul((i+n)%n+73,1427431)^Math.imul((j+n)%n+521,791917);
        const k=Math.imul(m^(m>>>13),6124129);return ((k^(k>>>16))>>>0)/4294967296;
      };
      const A=ease(x-i),B=ease(y-j);
      return ((1-A)*sample(i,j)+A*sample(i+1,j))*(1-B)+((1-A)*sample(i,j+1)+A*sample(i+1,j+1))*B;
    };
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const u=i/size,v=j/size,k=(i+j*size)*4;
      const wash=layer(u,v,6)*.59+layer(u,v,16)*.27+layer(u,v,32)*.14;
      const tooth=layer(u,v,48)*.72+layer(u,v,100)*.28;
      const grain=layer(u+.07*wash+.015*sin(v*tau),v,24);
      pixels[k]=wash*255;pixels[k+1]=grain*255;pixels[k+2]=tooth*255;pixels[k+3]=255;
    }
    const texture=new T.DataTexture(pixels,size,size);
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;
    texture.needsUpdate=true;return texture;
  }
  const paper=makeFiber();
  // Local style coordinates: lime plaster, walnut, unglazed clay, fieldstone,
  // stem, leaf, flower, leaded glass, nacre. One material for all batches.
  const LIME=1, WOOD=2, CLAY=3, STONE=4, STEM=5, LEAF=6, PETAL=7, GLASS=8, SHELL=9, PINE=10, LAMINA=11, FLORET=12;
  mat.customProgramCacheKey=()=> 'garden-fiber-v4';
  mat.onBeforeCompile=s=>{
    s.uniforms.fiberPaper={value:paper};
    s.vertexShader='attribute vec3 brush; varying vec3 vBrush; varying vec3 vLandmark;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBrush=brush; vLandmark=position;');
    s.fragmentShader='uniform sampler2D fiberPaper; varying vec3 vBrush; varying vec3 vLandmark;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      float sunny=dot(N,vec3(-.609,.747,.265));
      float bevel=1.-abs(dot(normal,normalize(vViewPosition)));
      float rim=smoothstep(.61,.98,bevel);
      vec2 washUV=vLandmark.xy+vec2(.761,-.173)*vLandmark.z;
      vec3 wash=texture2D(fiberPaper,washUV*vec2(.73,.82)).rgb-.5;
      vec3 ridge=texture2D(fiberPaper,vBrush.xy).rgb-.5;
      float low=smoothstep(.07,.24,sunny+.086*wash.r);
      float high=smoothstep(.54,.74,sunny+.074*wash.g);
      vec3 albedo=diffuseColor.rgb;
      vec3 lightBand=vec3(.69,.85,1.)+vec3(.25,.174,.110)*low+vec3(.218,.126,.027)*high;
      vec3 color=mix(outgoingLight,albedo*lightBand,.19);
      float kind=vBrush.z;
      if(kind<1.5){
        // Cool shadow under overhangs; trowel marks in limewash.
        float t=.17*wash.r+.098*wash.b+.083*ridge.r;
        color*=1.+t;
        color+=vec3(.029,.017,-.018)*(wash.r+high);
        color=mix(color,albedo*vec3(1.06,.98,.80),.25);
        // Indirect light is weakest in the timber reveals and at the foot.
        float bracket=1.-smoothstep(.025,.185,abs(abs(vLandmark.x+.21)-1.15));
        float frame=1.-smoothstep(.008,.169,abs(vLandmark.y-2.763));
        float lowWall=1.-smoothstep(.31,.75,vLandmark.y);
        float face=smoothstep(1.72,1.98,vLandmark.z);
        color*=1.-.151*lowWall-.23*bracket*face-.21*frame*face;
        color+=vec3(.062,.033,.009)*(.65+low*.29);
      }else if(kind<2.5){
        float stripe=.51*ridge.g+.19*ridge.r+.12*ridge.b;
        float antialiasGrain=1.-smoothstep(.032,.173,fwidth(vBrush.x));
        color*=.98+.28*wash.r+(.78*stripe-.215*smoothstep(.23,.33,-stripe))*antialiasGrain;
        color+=vec3(.043,.019,.006)*smoothstep(.17,.35,stripe)*antialiasGrain;
      }else if(kind<3.5){
        color*=.98+.28*wash.r+.17*ridge.b+.11*wash.b;
        color+=vec3(.025,.009,.004)*high;
      }else if(kind<4.5){
        color*=.94+.36*wash.r+.21*wash.b+.12*ridge.r;
      }else if(kind<5.5){
        // Cambium ridges follow the winding, transported frame of a shoot.
        // Short matte flecks cluster at the edges, but the hollows hold colour.
        float lit=smoothstep(.02,.72,sunny+.25*wash.r);
        float flowControl=1.-smoothstep(.022,.105,fwidth(vBrush.x));
        float fibre=.58*ridge.g+.31*ridge.r+.11*ridge.b;
        float line=smoothstep(.145,.31,-fibre)*flowControl;
        float scale=smoothstep(.21,.36,fibre+.33*wash.r)*flowControl;
        color*=1.+.30*wash.r+.49*fibre-.22*line+.15*wash.b;
        color+=vec3(.001,.016,.023)*(.34+.69*lit);
        color+=vec3(.046,.054,.006)*lit;
        color+=vec3(.116,.111,.019)*scale*(.29+.68*lit);
        float thread=sin(vBrush.x*37.699+vBrush.y*1.11+ridge.r*.94+.77*wash.r);
        float cork=smoothstep(.66,.98,thread)*smoothstep(.007,.19,wash.r+.57*fibre);
        color+=vec3(.059,.058,.018)*cork*flowControl;
        color=mix(color,color*vec3(.82,.99,1.11),.57);
        color+=vec3(.000,.019,.005)*smoothstep(3.6,5.,vLandmark.y);
      }else if(kind<6.5){
        color*=1.+.24*wash.r+.25*ridge.g;
        color+=vec3(.054,.068,.015)*high+vec3(.003,.029,.017);
      }else if(kind<7.5){
        color*=1.19+.227*wash.r+.107*wash.b;
        color+=vec3(.092,.104,.013)*(.32+low)+vec3(.045,.023,.004)*high;
      }else if(kind<8.5){
        vec3 reflected=reflect(normalize(-vViewPosition),normal);
        float sheen=smoothstep(.36,.93,reflected.y+.4+wash.r*.19);
        color+=sheen*vec3(.034,.13,.135);
        color+=vec3(.116,.057,.012)*smoothstep(.85,.96,reflected.z);
      }else if(kind<9.5){
        float ribs=.5+.5*sin(vBrush.y*185.+ridge.r*.57);
        color*=1.06+.16*wash.r+.13*ridge.b+.10*ribs*ribs;
        color+=vec3(.038,.014,.051)*(.21+high);
      }else if(kind<10.5){
        // Long dry white-pine fibers, with broken satin light on worn edges.
        vec3 halfVec=normalize(vec3(-.609,.747,.265)+inverseTransformDirection(normalize(vViewPosition),viewMatrix));
        float silk=pow(max(dot(N,halfVec),.0),10.);
        float split=smoothstep(.24,.355,-ridge.g)*(1.-smoothstep(.048,.22,fwidth(vBrush.x)));
        color*=1.03+.29*ridge.g+.15*wash.r-.148*split;
        color+=vec3(.061,.041,.012)*silk*(.56+ridge.r)+vec3(.017,.012,.003)*high;
      }else if(kind<11.5){
        // Secondary veins are local to each curled lamina. Tertiary cells
        // fade at small screen sizes rather than aliasing into a wire grid.
        vec2 uv=vBrush.xy;
        float side=(uv.x-.5)*2.,wing=abs(side);
        float back=smoothstep(.02,.78,-sunny);
        float t=uv.y-.212*pow(wing,1.43)-.021*side;
        float cell=t*5.4+.017*wash.g;
        float aa=max(.012,fwidth(cell)*.68);
        float vein=(1.-smoothstep(.003,aa+.029,abs(fract(cell+.5)-.5)))
          *smoothstep(.066,.17,t)*(1.-smoothstep(.792,.92,t))
          *(1.-smoothstep(.52,1.,wing))*(1.-smoothstep(.061,.36,aa));
        float edge=smoothstep(.932,.998,wing);
        float fold=smoothstep(.00,.38,wing)*(1.-smoothstep(.33,.96,wing));
        color*=.96+.26*wash.r+.104*ridge.g-.10*fold;
        color+=vec3(.062,.053,.001)*high+vec3(.003,.013,.011);
        float central=(1.-smoothstep(.009,.039+fwidth(side)*.46,wing))*(1.-uv.y*.73);
        color+=vec3(.095,.145,.029)*vein+vec3(.119,.134,.033)*central;
        color*=vec3(.94,1.017,1.08);
        color+=vec3(.001,.016,.023)*(1.-high);
        color+=vec3(.113,.126,.016)*edge*(.62+.24*wash.r);
        color+=vec3(.083,.116,.016)*back*(.61+.32*wing);
      }else{
        // Slowly fanning petal ribs and translucent, brighter open margins.
        float crimp=.5+.5*cos(vBrush.x*50.27+1.41*vBrush.y+.51*wash.r);
        float openEdge=smoothstep(.85,1.,vBrush.y)+smoothstep(.81,1.,abs(vBrush.x*2.-1.));
        color*=1.06+.31*wash.r+.11*ridge.b+.115*crimp;
        color+=vec3(.084,.064,.016)*(.24+low);
        color+=vec3(.153,.119,.051)*openEdge;
        color+=vec3(.104,.095,.032)*(1.-smoothstep(.012,.06+fwidth(vBrush.x),abs(vBrush.x-.506)))*vBrush.y;
      }
      color*=1.-rim*(.32-.17*low);
      color+=rim*high*vec3(.068,.058,.014);
      outgoingLight=max(color,vec3(.001));
      #include <opaque_fragment>`);
  };
  const disk = (x,z,r)=>obstacles.push({x,z,r});
  const unitBox = new T.BoxGeometry(),petalPin=new T.SphereGeometry(1,6,4);
  const egg = new T.SphereGeometry(1, 13, 9), dot = new T.SphereGeometry(1, 7, 5);
  let seed = 34521;
  function rand(){ seed = (Math.imul(seed,1664525) + 1013904223)>>>0; return seed / 4294967296; }
  function section(name, x=0, y=0, z=0, yaw=0) {
    const positions = [], normals = [], colors = [], indices = [], brushes=[];
    let surface=WOOD;
    const style=k=>{surface=k;};
    const v = new V(), n = new V(), trans = new T.Matrix4(), normalTransform = new T.Matrix3();
    function add(g, xyz, scale, rotate, a, b, gradient, uv) {
      const offset = positions.length/3, {position,normal} = g.attributes;
      const base = pigment(a), hi = pigment(b || a);
      trans.compose(new V(...xyz),rotate?.isQuaternion ? rotate : new T.Quaternion().setFromEuler(new T.Euler(...(rotate||[0,0,0]))),new V(...scale));
      normalTransform.getNormalMatrix(trans);
      for (let j=0;j<position.count;j++){
        v.fromBufferAttribute(position,j);
        const k=gradient?Math.max(0,Math.min(1,gradient(v,j))):0;
        v.applyMatrix4(trans); n.fromBufferAttribute(normal,j).applyNormalMatrix(normalTransform);
        const q=uv?uv(j):null;
        brushes.push(q?q[0]:(v.x+.735*v.z)*.77,q?q[1]:(v.y-.14*v.z)*.24,surface);
        positions.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z);
        colors.push(base.r+(hi.r-base.r)*k,base.g+(hi.g-base.g)*k,base.b+(hi.b-base.b)*k);
      }
      if(g.index)for(const j of g.index.array)indices.push(offset+j);
      else for(let j=0;j<position.count;j++)indices.push(offset+j);
    }
    function box(xyz,whd,c,r,hi=c){add(unitBox,xyz,whd,r,c,hi,v=>v.y+.5);}
    function oval(xyz,whd,c,r,hi=c){ add(Math.max(...whd)<.058?petalPin:Math.max(...whd)<.16?dot:egg,xyz,whd,r,c,hi,v=>v.y*.5+.5); }
    function rod(a,b,r,c,width=r,segments=9,hi=c) {
      const u=new V(...a),w=new V(...b).sub(u),len=w.length(); if(len<.00001)return;
      const q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),w.normalize());
      add(new T.CylinderGeometry(width,r,len,segments),u.addScaledVector(w,len/2).toArray(),[1,1,1],q,c,hi,v=>v.y/len+.5);
    }
    function tube(points, r, c, hi=c, steps=0, sides=9) {
      const curve = new T.CatmullRomCurve3(points.map(a=>new V(...a)));
      const count=steps||Math.max(10,points.length*4);
      const geom=new T.TubeGeometry(curve,count,1,sides,false);
      const P=geom.attributes.position,N=geom.attributes.normal;
      const pos=new V(),nor=new V();
      for(let i=0;i<P.count;i++){
        const t=Math.floor(i/(sides+1))/count;
        const rad=typeof r==='function'?r(t):r;
        pos.fromBufferAttribute(P,i).addScaledVector(nor.fromBufferAttribute(N,i),rad-1);
        P.setXYZ(i,pos.x,pos.y,pos.z);
      }
      add(geom,[0,0,0],[1,1,1],null,c,hi,(v,i)=>.48+N.getY(i)*.32+N.getZ(i)*.16,i=>[i%(sides+1)/sides*2,Math.floor(i/(sides+1))/count*count*.019]);
      return curve;
    }
    function plane(rows,cols,at,c,hi=c,grade=(s,t)=>t,paintUV=null,wrap=false) {
      const a=[],idx=[];
      for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
        a.push(...at(j/cols,i/rows));let k=i*(cols+1)+j;
        if(i&&j)idx.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(idx);g.computeVertexNormals();
      if(wrap){
        const N=g.attributes.normal,A=new V(),B=new V();
        for(let i=0;i<=rows;i++){
          const first=i*(cols+1),last=first+cols;
          A.fromBufferAttribute(N,first).add(B.fromBufferAttribute(N,last)).normalize();
          for(const j of [first,last])N.setXYZ(j,A.x,A.y,A.z);
        }
      }
      add(g,[0,0,0],[1,1,1],null,c,hi,(v,i)=>grade(i%(cols+1)/cols,Math.floor(i/(cols+1))/rows),i=>{
        const u=i%(cols+1)/cols,t=Math.floor(i/(cols+1))/rows;
        return paintUV?paintUV(u,t):[u,t];
      });
    }
    // Hand-hewn beam with a variable octagonal section and curved edges. The
    // small chamfer carries light, the deep face keeps the grain legible.
    function beam(start,end,W,D,base,lit,bow=[0,0,0],taper=.95,segments=6,phase=0){
      const a=new V(...start),d=new V(...end).sub(a),length=d.length(),axis=d.clone().normalize();
      const face=abs(axis.z)>.94?new V(1,0,0):new V(0,0,1);
      const X=axis.clone().cross(face).normalize(),Y=X.clone().cross(axis).normalize();
      // Subpixel joinery needs a silhouette and two cut edges, not dozens
      // of invisible splits in a hand-sized block.
      const passes=length<.3?1:length<.7?2:length<1.25?3:length<2.15?4:6;
      segments=Math.min(segments,passes);
      const ring=[[-.76,-1],[.72,-1],[1,-.7],[1,.61],[.74,1],[-.76,1],[-1,.71],[-1,-.72]];
      const boxPoint=(j,t)=>{
        const [u,v]=ring[j%8], knots=sin(t*p),thickness=1+(taper-1)*t;
        const U=W*.5*thickness*(u+.073*sin(phase+j*3.2+t*9)*knots);
        const F=D*.5*thickness*(v+.061*cos(j+phase*1.7+t*11)*knots);
        return a.clone().addScaledVector(d,t).addScaledVector(X,U).addScaledVector(Y,F).addScaledVector(new V(...bow),knots).toArray();
      };
      const pos=[],idx=[],uv=[],tints=[];
      const tint=[.14,.3,.44,.81,.58,.95,.62,.26];
      for(let j=0;j<8;j++){
        for(let i=0;i<=segments;i++)for(let side=0;side<2;side++){
          const t=i/segments,k=pos.length/3;
          pos.push(...boxPoint(j+side,t));uv.push([.2*phase+.24*j+.21*side,.2*t*length+phase*.09]);
          tints.push(tint[j]*(.59+.38*t)+.044*cos(5*t+j+phase));
          if(side&&i)idx.push(k-3,k-2,k,k-3,k,k-1);
        }
      }
      for(const end of [0,1]){
        const start=pos.length/3;
        for(let j=0;j<8;j++){
          pos.push(...boxPoint(end?7-j:j,end));uv.push(ring[j]);tints.push(.21+.29*end);
          if(j>1)idx.push(start,start+j-1,start+j);
        }
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
      add(g,[0,0,0],[1,1,1],null,base,lit,(v,i)=>tints[i],i=>uv[i]);
    }
    function finish(){
      const g = new T.BufferGeometry();
      for(const [key,attr] of [['position',positions],['normal',normals],['color',colors],['brush',brushes]])g.setAttribute(key,new T.Float32BufferAttribute(attr,3));
      g.setIndex(indices);g.computeBoundingSphere();
      const m = new T.Mesh(g,mat);m.position.set(x,y,z);m.rotation.y=yaw;m.name=name;
      m.castShadow=true;m.receiveShadow=true;m.userData.noBatch=true;root.add(m);
      return m;
    }
    return {box,oval,rod,tube,plane,finish,add,style,beam};
  }
  const green='#137860',leaf='#71bd4e',glow='#c6e568',deep='#08565b';
  const wine='#602737',rose='#cc5342',salmon='#f3a46a',maroon='#954137',cream='#fff2cf';
  const amber='#fabb52',teal='#286678',blue='#70c7d2';
  function bower(){
    const ax=-8.3,az=-2.9,ay=groundY(ax,az);
    const {tube,oval,plane,style,finish}=section('Bower / sunbent pea vine and rich green cambium',ax,ay,az);
    const point=(v)=>v.toArray();
    // Both sides of a leaf spring from one arched rib. The outer tip rolls
    // down, one edge is shorter, and the two folds twist independently.
    function blade(x,y,z,L,theta,forward,w=.28,hue='#8fca4d',detail=1){
      const bend=rand()-.5,twist=rand()-.5,drop=rand();
      const wave=.13+drop*.12;
      const side=sin(theta)>=0?1:-1;
      const rows=detail?18:12,cols=detail?10:6;
      function surface(s,t,bias=0){
        const v=sin(t*p),q=pow(Math.max(.00003,v),.66);
        const swing=theta+bend*.22*v+.171*side*t*t;
        const chord=L*(.97*t+.052*v);
        const curl=sin(6.2*t+twist*3.4+1.13*s);
        const taper=1.2-.44*t+.094*bend*s-.079*s*t;
        const ripple=sin(10.8*p*(t-.213*pow(abs(s),1.43)-.021*s));
        const half=s*w*L*q*taper*(1+.073*curl+.023*ripple*s*s);
        const width=half+.081*L*bend*v;
        const bridge=.17-.114*abs(s)-.021*s*s+.052*curl*s*s;
        const ramp=twist*.86+.21*sin(p*(t+.22))*side;
        return [x+chord*sin(swing)+width*cos(swing),
                y+chord*cos(swing)-width*sin(swing)+L*(wave*v-.094*t*t*t+.035*curl*s*s*q),
                z+forward*chord+L*q*(bridge+.013*ripple*abs(s))+half*ramp+bias];
      }
      style(LAMINA);
      plane(rows,cols,(u,t)=>surface(2*u-1,t),'#05574d',hue,(u,t)=>{
        const s=2*u-1;
        return .09+.42*t+.36*sin(p*t)+.15*sin(p*u)+.13*s*side+.073*cos(14*t+4*s);
      });
      style(LEAF);
      const mid=Array.from({length:rows+1},(_,k)=>surface(0,k/rows,L*.0028));
      tube(mid,t=>L*(.0115*(1-t)+.0016),'#3f7e36','#d2e679',rows,detail?5:4);
    }
    function bud(base,L,angle,openness,phase=0){
      const tilt=openness>.8?(angle<-2.3?1.26:.999):openness*.38;
      const at=(x,y,z)=>{
        const u=y*cos(tilt)-z*sin(tilt),v=y*sin(tilt)+z*cos(tilt);
        return [base[0]+L*(x*cos(angle)-u*sin(angle)),base[1]+L*(u*cos(angle)+x*sin(angle)),base[2]+L*v];
      };
      // The receptacle flares directly out of the pedicel. Its throat
      // meets the rolled sepals and the edge of the outer corolla.
      style(STEM);
      plane(7,10,(u,t)=>{
        const a=u*tau,r=.022+.099*pow(Math.max(0,sin(.793*p*t)),1.47)*(1+.047*cos(5*a));
        return at(r*cos(a),-.128+.211*t,r*sin(a));
      },'#23603a','#9cb84b',(u,t)=>.17+.56*t+.081*cos(u*tau*5),(u,t)=>[u,t*.11],true);
      style(PETAL);
      if(openness<.8)oval(at(0,.42,0),[.205*L,.414*L,.205*L],'#db761c',[0,0,angle],'#ffe98b');
      else{
        // Continuous amber throat below the overlapping corolla. It
        // occludes the far bank even at an oblique angle between two lips.
        plane(8,32,(u,t)=>{
          let a=u*tau,r=.067+.535*t+.016*cos(6*a)*t;
          return at(r*cos(a),.039+.22*t+.069*t*t+.035*sin(6*a)*t,r*sin(a));
        },'#d8650d','#ffbf2a',(u,t)=>.15+.61*t+.099*cos(6*tau*u),(u,t)=>[u,t],true);
        // The flower's style continues through the calyx and backs the
        // visible pollen cushion. A hollow corolla must still be attached.
        tube([at(0,-.128,0),at(0,.096,0),at(0,.362,0)],t=>(.066+.117*Math.sin(p*t))*L,'#cc7616','#ffc433',8,9);
        oval(at(0,.354,0),[.208*L,.218*L,.205*L],'#e6881f',[.23,0,angle],'#ffd43b');
        for(let j=0;j<13;j++){
          let a=j*2.4,r=.16+.033*cos(1.63*j);
          let f=at(r*cos(a),.491+.036*cos(6*a),r*sin(a));
          tube([at(0,.19,0),at(.71*r*cos(a),.394,.71*r*sin(a)),f],.016*L,'#dd7a17','#ffcb38',4,4);
          oval(f,[.043*L,.047*L,.046*L],'#ffa915',null,'#fff6bd');
        }
      }
      // Petal tips curl away, each drawn along its own axis. One end hangs
      // heavy, the opposite flower is only just opening.
      for(let j=0;j<6;j++){
        const a=j*tau/6+phase,open=openness*(.69+.35*cos(4.73*j)),bend=.39+.11*sin(5.1*j+phase);
        const tip=.855+.121*cos(7.6*j+phase);
        const petal=(u,t,offset=0)=>{
          const h=a+(u-.5)*(1.36-.15*t+.26*t*t*open)*(1-.53*Math.pow(t,5)*Math.min(1,open))+bend*t;
          if(openness>.8){
            const lip=.23*sin(u*p)*sin(p*t);
            const r=.058+(.423+.216*open)*pow(t,1.16)+.138*sin(t*p)+.164*open*pow(t,1.91)+lip*.18;
            const height=.05+(tip+.20*sin(u*p))*t-.398*open*t*t*t+.053*sin(t*p)*cos(u*5.2);
            return at(r*cos(h),height,r*sin(h));
          }
          const r=.089+(.238+.064*open)*pow(Math.max(0,sin(t*p)),.78)+open*pow(t,3)*.46+.084*sin(u*p)*sin(p*t)+offset;
          return at(r*cos(h),t*(tip+.14*sin(u*p))-.11*open*t*t+.038*sin(u*p*2)*t,r*sin(h));
        };
        style(FLORET);
        plane(14,10,petal,j%2?'#e87711':'#d95817',j===4?'#ffeb75':'#ffda35',(u,t)=>.02+.60*t+.33*sin(u*p)+.068*cos((u+t*.43)*10.2));
      }
      style(LEAF);
      for(let j=0;j<5;j++){
        const a=j*tau/5+phase;
        plane(7,4,(u,t)=>{
          const d=a+(u-.5)*1.5*(1-t),r=.088+.356*pow(t,.71);
          return at(r*cos(d),-.057+t*(.331+.134*cos(4*j))+.023*sin(p*u),r*sin(d));
        },'#0e6143','#92c64c',(u,t)=>.21+.56*t+.17*sin(p*u));
      }
      style(STEM);
    }
    // A drifting, asymmetric section along a transported frame. Sculpt the
    // pith and bark together; the flutes and grain turn with each bend.
    function branch(nodes,width,tint,segments=55,n=13,phase=0){
      const rail=new T.CatmullRomCurve3(nodes.map(v=>new V(...v)));
      const frames=rail.computeFrenetFrames(segments,false);
      const mature=n>=12;
      const sides=n+(n>=16?10:n>=12?5:2);
      const twist=t=>t*(mature?2.51:1.43)+.183*sin(t*13+phase)+phase*.42;
      const flute=(s,t)=>{
        const a=s*tau;
        return sin(4*a+phase+.42*cos(t*13))+.49*sin(7*a-4.1*t+phase)
          +.35*cos(2*a-1.72*t)+.14*sin(11*a+4.7*t);
      };
      // Local ridges swell around old growth scars; there are no separate
      // hair-thin lines competing for depth with the bark.
      const knots=mature?Array.from({length:9},(_,i)=>[i/9,.049+rand()*.81,.025+.039*rand()]):[];
      function scar(u,t){
        let k=0;
        for(const [v,at,spread] of knots){
          const a=abs(u-v),w=Math.min(a,1-a)*13,h=(t-at)/spread;
          const d=w*w+h*h;
          if(d<4.)k+=Math.exp(-1.42*d)*(.37+.52*w+.34*h);
        }
        return k;
      }
      const section=(s,t)=>{
        const i=Math.min(segments,Math.max(0,Math.round(t*segments)));
        const center=rail.getPointAt(t);
        const wave=flute(s,t),a=s*tau-twist(t);
        const R=width(t)*(1+.079*wave+.029*sin(t*36+phase)+.139*scar(s,t));
        const wide=1.+.072*sin(phase+t*7);
        return point(center.addScaledVector(frames.normals[i],R*cos(a)*wide).addScaledVector(frames.binormals[i],R*sin(a)/wide));
      };
      style(STEM);
      const arc=rail.getLength();
      plane(segments,sides,(u,t)=>section(u,t),'#024d45',tint,(u,t)=>{
        const a=u*tau,wave=flute(u,t);
        const swirl=sin(a*3+.81*cos(15*t)+phase+6.1*t);
        return .37+.247*wave+.214*sin(t*p)+.099*swirl+.066*sin(27*t+phase)
          -.111*pow(1-t,6)+.25*scar(u,t);
      },(u,t)=>[u*(n>=16?3:n>=11?2:1),t*arc*.249+phase],true);
      return rail;
    }
    // One trunk grows into a wind-raked canopy. The slender return stem
    // is rooted downhill, partly behind the first, rather than a twin arch.
    const G=(x,z)=>groundY(ax+x,az+z)-ay;
    const ground=(x,y,z)=>[x,G(x,z)+y,z];
    const baseL=ground(-3.8,-.74,.04),baseR=ground(3.8,-.83,0);
    const main=[baseL,ground(-3.83,.19,.11),[-4.06,1.19,.33],[-4.08,1.94,.51],[-3.61,3.25,.56],[-3.39,4.5,.29],[-2.83,5.39,-.01],[-2.1,5.71,-.19],[-.84,5.66,-.34],[.85,5.16,-.51],[2.39,4.37,-1.29],[3.38,3.73,-1.58],[3.997,3.08,-1.39]];
    branch(main,t=>.079+.443*pow(1-t,1.14)+.057*sin(15*t+.67)+.039*sin(33*t)+.197*pow(1-t,17),'#98ce4b',108,19,1.14);
    const right=[baseR,ground(3.81,.33,-.03),[3.94,1.17,-.47],[3.81,1.99,-1.04],[3.96,3.02,-1.34],[3.71,3.67,-1.25],[2.84,4.35,-.98],[1.99,4.34,-.92],[1.09,4.57,-.78],[.66,5.17,-.51],[.22,5.92,-.42],[-.31,6.08,-.43],[-.48,5.86,-.41],[-.28,5.74,-.38],[-.21,5.91,-.39]];
    branch(right,t=>.047+.345*pow(1-t,1.35)+.038*cos(t*19.1)+.174*pow(1-t,19),'#83c447',96,16,.37);
    // These shorter shoots occasionally overtake the parent, leaning away
    // from the surface to form open wedges of sky instead of a braided cord.
    branch([ground(-4.52,-.23,.36),[-4.07,.72,.65],[-3.72,1.32,.92],[-3.53,2.23,.47],[-3.62,3.08,.05],[-3.44,3.83,-.02],[-2.79,4.44,.04],[-2.02,4.92,.12],[-1.74,5.55,.21],[-1.48,6.18,.23],[-.97,6.63,.29],[-.32,6.64,.39]],t=>.036+.246*(1-t)+.037*sin(12*t+.32),'#94c94d',78,13,.69);
    bud([-.32,6.64,.39],1.03,-2.05,1.18,.16);
    branch([[-2.86,5.31,-.02],[-2.18,5.87,.19],[-1.51,5.72,.11],[-.62,5.37,.18],[.05,5.25,-.14],[.59,5.21,-.48],[1.34,5.22,-.89],[2.01,5.63,-1.27],[2.11,5.83,-1.52]],t=>.041+.136*(1-t)+.035*cos(10*t),'#a3d052',61,12,.74);
    bud([2.11,5.83,-1.52],.68,-.34,.125,.11);
    // The long low runner bends back over the slope, brushing the ground
    // before lifting its growing tip. Its lower edge follows the real grade.
    const runners=[
      [[-3.91,.78,.27],ground(-4.42,.65,.58),ground(-5.31,.18,.76),ground(-6.19,.28,.52),ground(-6.86,.11,-.19),ground(-7.28,-.13,-.99),ground(-7.46,-.24,-1.27)],
      [ground(3.77,.103,-.18),ground(4.37,.92,.046),ground(4.93,1.38,.216),ground(5.67,1.32,.29),ground(6.26,.89,.01),ground(6.71,.55,-.57),ground(7.33,.74,-.78),ground(7.93,1.66,-.79),ground(8.19,1.89,-.67),ground(8.51,1.91,-.63),ground(8.67,1.64,-.57),ground(8.47,1.52,-.51),ground(8.34,1.61,-.54)]
    ];
    for(let i=0;i<2;i++){
      const trail=branch(runners[i],t=>.026+.302*pow(1-t,1.21)+.022*sin(13*t),i?'#9bc94e':'#72aa57',i?57:32,11,.38);
      const count=i?7:4;
      for(let j=0;j<count;j++){
        const at=trail.getPointAt((j+.75)/count*.96);
        if(at.y-G(at.x,at.z)>.05)disk(ax+at.x,az+at.z,.427-.119*j/count);
      }
    }
    // Flattening buttresses begin *inside* the trunk. They hug the slope
    // rather than a horizontal plane and fork into separate buried fingers.
    // Old root wood and live green shoulders are parts of the same mesh.
    for(const side of [-1,1]){
      const x=side*3.8,scale=side===-1?1.:.848;
      const lobes=side===-1?6:4;
      for(let i=0;i<lobes;i++){
        const a=.217+i*tau/lobes+.223*sin(4*i+side);
        const extent=(1.68+.66*rand())*scale*(1.-.059*Math.max(0,sin(a))),dx=cos(a),dz=sin(a);
        const bend=.263*sin(i*7.32+side),diverge=i%2===0?1:-1;
        const rootAt=(t,s=0,fork=0)=>{
          const offset=bend*sin(p*t)+fork*diverge+.041*s*t+.096*sin(7.4*t+i)*t;
          const u=x+dx*extent*t-dz*offset+side*.15*(1-t);
          const v=dz*extent*t+dx*offset+(side<0?.26:-.056)*(1-t);
          return [u,v];
        };
        style(STEM);
        plane(15,10,(u,t)=>{
          const angle=u*tau,reach=pow(1-t,1.32),cross=sin(angle);
          const breadth=scale*(.397*reach+.008)*(1+.121*sin(17*t+i));
          const [cx,cz]=rootAt(t,cross);
          const px=cx-dz*cross*breadth,pz=cz+dx*cross*breadth;
          const shoulder=scale*(.82*pow(1-t,4.9)+.142*reach+.039*sin(t*9+i)*reach);
          const rib=.871+.109*cos(angle*4+t*3)+.074*sin(3*angle);
          const crown=(.478*reach+.01)*scale*rib*cos(angle);
          return ground(px,shoulder+crown-.076*pow(t,5)-.022,pz);
        },'#123035',i%2?'#8e953d':'#879749',(u,t)=>
          .11+.33*cos(u*tau)+.29*(1-t)+.137*cos(3*tau*u+3.1*t)+.06*sin(t*18+i),
          (u,t)=>[u,t*.54+i*.12],true);
        const forkAt=t=>{
          const [xx,zz]=rootAt(.352+t*.655,0,.62*pow(t,1.27)+.04*sin(t*8.7));
          return ground(xx,.099*(1-t)+.013*sin(t*9)-.056*t*t,zz);
        };
        const finger=Array.from({length:7},(_,j)=>forkAt(j/6));
        tube(finger,t=>(.108*pow(1-t,1.28)+.008)*scale,'#1a352f','#788c3a',10,7);
        // Small damp stones sit in the shaded hollows between fork tips.
        // They break the contact with the turf into irregular, quiet edges.
        style(STONE);
        for(let j=0;j<3;j++){
          const r=.075+.043*sin(i*3.17+j*9.74+side),u=.61+.075*j;
          const [sx,sz]=rootAt(u,0,.168+j*.018);
          oval(ground(sx,.007,sz),[r*1.36,r*.54,r*.887],'#183e3b',[.11,a,.152*sin(i)],j%2?'#8f9a62':'#6e8258');
        }
      }
      for(let i=0;i<(side===-1?10:7);i++){
        const x0=x+(.64+rand()*.59)*cos(2.48*i),z0=.221+.686*sin(2.48*i);
        blade(...ground(x0,-.072,z0),.31+rand()*.68,1.38*(rand()-.5)+side*.48,rand()*.62,.283,i%2?'#90c44b':'#5aab54',0);
      }
    }
    const spray=(x,y,z,a,L,tint)=>{
      blade(x,y,z,L,a,.22,.247,tint);
      blade(x,y,z+.023,L*.68,a+.75,.29,.297,'#8fc959',0);
      blade(x,y,z-.041,L*.51,a-.49,.34,.29,'#5daa58',0);
    };
    spray(...ground(-5.78,.193,.51),-1.11,1.08,'#94c852');
    blade(...ground(4.88,1.32,.197),1.23,.89,.16,.324,'#92c844');
    blade(...ground(5.43,1.39,.264),.69,1.93,.06,.32,'#6daf41',0);
    blade(...ground(7.56,1.09,-.74),.77,.142,.38,.239,'#a7da4a',0);
    // A young side shoot crosses toward the viewer before curling open.
    branch([[-4.04,1.71,.54],[-4.43,2.45,.63],[-4.91,2.94,.39],[-5.04,3.59,.24],[-4.92,3.98,.29]],t=>.061+.107*(1-t),'#93ca3d',23,10);
    bud([-4.92,3.98,.29],.94,-.44,.51,.06);
    spray(-4.63,2.74,.57,-1.25,1.48,'#76b747');
    blade(-4.12,1.83,.67,1.27,-1.564,.29,.31,'#6db655');
    branch([[3.85,1.38,-.64],[4.22,2.19,-.46],[4.86,2.68,-.27],[5.39,2.71,-.07],[5.85,2.49,.05]],t=>.081+.146*(1-t),'#8acb4a',27,12);
    bud([5.85,2.49,.05],1.115,-2.45,.92,.89);
    spray(4.24,2.21,-.38,.392,1.267,'#90cc45');
    blade(3.77,1.02,-.26,1.17,1.14,.38,.294,'#98cb55');
    spray(-3.22,4.68,.199,-1.33,1.44,'#80c64a');
    spray(-2.26,5.77,.043,-.34,1.17,'#9dd058');
    blade(-1.68,5.35,.17,.88,-1.59,.46,.26,'#8db742');
    blade(-.27,5.30,.057,.997,1.23,.59,.238,'#6fbb4d');
    spray(2.83,4.34,-.95,.922,1.45,'#91c957');
    blade(3.49,3.64,-1.26,1.03,.11,-.38,.29,'#6aa634',0);
    // Isolate these smaller growths from the deterministic seed used by
    // the cottage and fencing. The structure and walks outside are unchanged.
    const gardenSeed=seed;
    function whip(path,base,tip,steps=29){
      style(STEM);
      const curve=tube(path,t=>.003+(base-.003)*pow(1-t,1.23)*(1+.063*sin(t*19)),'#075044',tip,steps,7);
      const at=curve.getPointAt(1).toArray();
      oval(at,[.004,.005,.004],'#69a646',null,tip);
      return curve;
    }
    function pair(at,a,L,reach=.27,hue='#a3d457'){
      blade(...at,L,a,reach,.305,hue,L>.65?1:0);
      blade(...at,L*.69,a+(a>0?-1:1)*1.48,reach+.13,.29,'#6eb650',0);
    }
    // Stipules clasp the stem at a fork. Each one sweeps to a free point;
    // their shaded bases hide the hard turn from woody trunk to young shoot.
    function sheath(curve,start,length,radius){
      const run=length/curve.getLength();
      const startVec=curve.getTangentAt(start),basis=new V(0,0,1).cross(startVec).normalize();
      style(LAMINA);
      for(let j=0;j<4;j++){
        const phi=j*tau*.25+.3,reach=run*(.86+.217*cos(j*2.24));
        plane(8,6,(u,t)=>{
          const v=start+reach*t,a=phi+.29*t+(u-.5)*1.953*pow(1-t,.71);
          const rib=sin(p*u)*sin(t*p);
          const Y=curve.getTangentAt(v),U=basis.clone().cross(Y).normalize(),W=Y.clone().cross(U);
          const r=radius*(.64+.45*sin(t*p)+.47*t*t+.14*rib);
          return curve.getPointAt(v).addScaledVector(U,r*cos(a)).addScaledVector(W,r*sin(a)).toArray();
        },'#164d37',j%2?'#afd65e':'#77b44a',(u,t)=>.085+.73*t+.14*sin(u*p));
      }
    }
    // The left curl now starts deep in its parent. A leaf sheath sits
    // directly on its emerging node, not on a detached tubular cut.
    const upper=whip([[-3.58,3.42,.49],[-3.43,3.77,.67],[-2.92,4.11,.87],[-2.48,4.12,1.03],[-2.26,3.88,1.09],[-2.4,3.61,.99],[-2.57,3.75,.93],[-2.44,3.85,.96]],.105,'#c5de50',38);
    sheath(upper,.068,.573,.138);
    pair(upper.getPointAt(.252).toArray(),.335,.61,.51,'#c2dc63');
    const hook=whip([[1.99,4.34,-.92],[2.56,4.11,-.83],[2.96,3.79,-.63],[3.01,3.38,-.53],[2.88,3.23,-.59],[2.71,3.34,-.64],[2.8,3.46,-.64]],.082,'#a3d447',30);
    pair(hook.getPointAt(.303).toArray(),-1.92,.55,.57,'#8fca5a');
    // Embossed interlocking scions cross in front of, then dive back
    // into the mature trunk. Each free curl tapers from its own fork.
    branch([[-4.22,.46,.29],[-4.53,1.04,.64],[-4.24,1.66,1.035],[-3.65,1.99,1.08],[-3.32,2.53,.77],[-3.41,3.16,.35],[-3.61,3.32,.41]],t=>.038+.12*(1-t),'#9ac34c',30,9,.12);
    const left=whip([[-3.68,1.96,1.05],[-3.35,2.19,1.065],[-3.06,2.33,1.18],[-2.78,2.31,1.26],[-2.56,2.16,1.16],[-2.55,1.98,1.134],[-2.68,1.91,1.09],[-2.75,2.02,1.07],[-2.67,2.056,1.09]],.084,'#b1ca53',33);
    sheath(left,.001,.35,.094);
    pair(left.getPointAt(.302).toArray(),.86,.906,.22,'#9dce4e');
    blade(...left.getPointAt(.54).toArray(),.436,1.47,.12,.31,'#bad957',0);
    pair([-4.323,1.565,1.023],-1.736,.649,.35);
    branch([[3.88,.41,-.02],[3.65,.95,.021],[3.51,1.56,-.26],[3.82,1.96,-.69],[4.13,2.39,-.91],[4.03,2.83,-1.18],[3.87,3.02,-1.31]],t=>.034+.092*(1-t),'#9ece55',31,9,.69);
    // Curl toward the planted bank so the whole shoot stays inside the
    // trunk clearance at a walking eye height.
    const rightTip=whip([[3.64,1.02,-.016],[3.27,1.32,.266],[3.12,1.74,.397],[2.823,1.83,.461],[2.641,1.61,.503],[2.78,1.43,.442],[2.896,1.54,.432],[2.84,1.63,.463]],.073,'#d4df63',32);
    sheath(rightTip,.002,.305,.083);
    pair(rightTip.getPointAt(.34).toArray(),-.95,.74,.29,'#abd755');
    blade(...rightTip.getPointAt(.5).toArray(),.57,.28,.48,.23,'#76af44',0);
    const under=whip([[-2.14,5.68,-.19],[-1.721,5.31,-.01],[-1.192,5.079,.32],[-.795,5.112,.432],[-.632,4.932,.46],[-.715,4.727,.491],[-.857,4.737,.491],[-.872,4.858,.447],[-.791,4.86,.422]],.076,'#8fc04e',32);
    sheath(under,.071,.401,.082);
    blade(...under.getPointAt(.385).toArray(),.645,-2.412,.31,.276,'#9bcc6a',0);
    pair([.672,5.168,-.512],.51,.704,.29,'#a2c951');
    // Young leaves on the return runner hold the reflected hillside light.
    pair(ground(6.29,.87,.006),1.344,.62,.38,'#aed64c');
    const toe=whip([ground(4.27,.79,.032),ground(4.511,1.05,.33),ground(4.96,1.262,.56),ground(5.31,1.16,.66),ground(5.58,.985,.71),ground(5.697,.562,.665),ground(5.535,.379,.692),ground(5.4,.473,.711),ground(5.487,.61,.733)],.081,'#b9d859',35);
    blade(...toe.getPointAt(.506).toArray(),.626,1.912,.47,.254,'#87c65d',0);
    for(const [x,z,a] of [[-3.37,1.43,.84],[-4.51,1.39,-.55],[3.07,.702,-.49],[4.63,.774,1.21]]){
      const at=ground(x,-.028,z);
      blade(...at,.447,a,.28,.26,'#84c54d',0);
      blade(...at,.309,a-(a>0?1:-1)*1.69,.26,.34,'#a2d35e',0);
    }
    // The ivy flares in loose asymmetric pockets. Leave breathing room
    // across the crown; the blue valley should remain visible through it.
    function stars(x,y,z,S,angle,id){
      const axis=(u,v,w)=>[x+S*(u*cos(angle)-v*sin(angle)),y+S*(v*cos(angle)+u*sin(angle)),z+S*w];
      const shades=[['#dc7e2c','#fff9d0'],['#c55b1b','#ffd04a'],['#d95954','#ffc79d']][id];
      style(PETAL);
      for(let j=0;j<5;j++){
        const phi=tau*j/5,skew=1+.092*cos(3.41*j+angle);
        plane(5,4,(u,t)=>{
          const v=(u-.5)*2,b=.52*v*pow(sin(t*p),.53)*(1+.29*t),r=t*skew+.02;
          return axis(r*cos(phi)-b*sin(phi),r*sin(phi)+b*cos(phi),.16*t+.18*t*t-.07*sin(t*p)+.14*b*b);
        },...shades,(u,t)=>.16+.68*t+.25*sin(p*u));
      }
      tube([axis(0,0,-.061),axis(.001,.013,.082),axis(0,0,.156)],.107*S,'#ed8d13','#ffb632',4,6);
      oval(axis(0,0,.163),[.188*S,.191*S,.134*S],'#ec781c',null,'#ffc93f');
    }
    for(const [x,y,z,R,c] of [
      [-3.795,3.173,.988,.311,0],[-3.45,3.46,.836,.269,1],[-3.96,3.58,.777,.226,2],
      [-4.11,2.665,.924,.161,1],[-3.386,4.351,.684,.229,0],[-3.13,4.76,.584,.144,0],
      [-2.48,5.531,.288,.243,1],[-2.809,5.37,.397,.178,0],[2.36,4.533,-.78,.29,0],
      [2.04,4.782,-.705,.178,1],[2.75,4.298,-.876,.136,1],[3.67,2.093,-.648,.273,0],
      [3.92,2.378,-.667,.188,1],[3.824,1.671,-.505,.168,2],
      [4.91,1.47,.47,.281,1],[5.202,1.386,.575,.19,0]
    ]) {
      const y0=y<1.65&&x>4.1?G(x,z):0;
      const origin=[x,y+y0,z+.139];
      const anchor=x< -3.9&&y>3?[-3.56,3.49,.55]:[x,y+y0-.062,z-.357];
      style(STEM);tube([anchor,[x-.03,y+y0+.03,z-.17],origin],.023,'#116045','#8db63e',5,5);
      stars(...origin,R,x+y,c);
    }
    seed=gardenSeed;
    finish();
    disk(ax-3.8,az,.82);disk(ax-4.04,az+.46,.75);
    disk(ax+3.8,az,.72);disk(ax+3.91,az-.91,.56);
    disk(-10.99,-2.23,.377);disk(-5.28,-2.128,.259);
    disk(-14.99,-2.188,.334);
  }
  function house(){
    const hx=12.731,hz=-20.566,hy=groundY(hx,hz),scale=.875,yaw=.345;
    const toWorld=(u,v)=>[hx+(u*cos(yaw)+v*sin(yaw))*scale,hz+(v*cos(yaw)-u*sin(yaw))*scale];
    const block=(u,v,r)=>disk(...toWorld(u,v),scale*r);
    const {tube,rod,oval,box,plane,finish,add,style,beam}=section('Cottage / apricot tiles and tea windows',hx,hy,hz,yaw);
    function gable(x,z,w,d,h,rise,along=false){
      const point=(u,v,s)=>along?[x+s*d/2,v,z-u*w/2]:[x+u*w/2,v,z+s*d/2];
      style(LIME);
      const H=(u,s=0)=>h+rise*(1-pow(abs(u),1.27))+.098*pow(abs(u),4)+.081*sin(2.7*u)+.032*sin(3.8*s+.67*u);
      box([x,(h-.421)/2,z],along?[d,h+.49,w]:[w,h+.49,d],'#dab280',null,'#fff3ce');
      box([x,.21,z],along?[d+.065,.503,w+.065]:[w+.065,.503,d+.065],'#754a45',null,'#b58059');
      for(const edge of [-1,1]){
        style(LIME);
        // Continuous plaster relief: an ochre base and cooler scumbling under
        // the fascia; its actual cross-section follows the asymmetric roof.
        plane(9,20,(u,v)=>{
          const a=u*2-1;return point(a,.13+(H(a,edge)-.13)*v,edge*(1+.004+.004*sin(p*u)*sin(p*v)));
        },'#c98a68','#fff5d5',(u,v)=>.39+.53*sin(.7*v*p)-.19*pow(v,9)-.24*pow(abs(u-.5)*2,8)+.041*cos(12*u)*sin(9*v));
        // A recessed fascia and rolled clay trim. The board stays flat on its
        // broad face instead of reading as a polished cylinder.
        style(WOOD);
        const boardS=edge*(1+.595/d);
        for(const side of [-1,1]){
          const sideAt=(u,v,s)=>{const a=u*1.137*side;return point(a,H(a,s)+v,s);};
          plane(2,20,(u,v)=>sideAt(u,-.142+.262*v,boardS),wine,'#c76543',(u,v)=>.12+.68*v+.123*cos(9*u));
          plane(1,20,(u,v)=>sideAt(u,-.141,boardS-edge*.24*v/d),wine,'#85433a');
          const section=(height,s)=>Array.from({length:22},(_,i)=>sideAt(i/21,height,s));
          tube(section(-.125,boardS),t=>.038+.012*sin(p*t),wine,'#af5639',29,7);
          style(CLAY);
          tube(section(.129,boardS),t=>.094+.016*sin(12*t),wine,'#f88355',36,9);
          tube(section(.17,boardS+edge*.109/d),.022,rose,'#ffc174',24,5);
          style(WOOD);
        }
      }
      for(const sign of [-1,1]){
        style(WOOD);
        for(const v of [-.103,.026]){
          const a=point(sign*1.006,h+v,-1.072),b=point(sign*1.006,h+v,1.072);
          beam(a,b,.136,.171,wine,'#a75944',[.01,-.035,.009],.91,8,sign+v);
        }
        for(let j=0;j<=Math.ceil(d/.68);j++){
          const s=(2*j/Math.ceil(d/.68)-1)*.92;
          beam(point(sign*.943,h-.24,s),point(sign*1.115,H(sign*1.115,s)-.037,s),.106,.117,wine,'#e29455',[0,-.036,0],1.06,3,j);
        }
        style(CLAY);
        plane(15,5,(u,t)=>{
          const a=t*sign*1.11,s=(u*2-1)*(1+.55/d);
          return point(a,H(a,s),s);
        },'#682539','#a44733',(s,t)=>1-t*.48);
        // Individually slipped, uneven terracotta tiles. The dappled, raised
        // leading edges overlap the next row and occlude the seam below.
        const tiles=Math.ceil(d/.425)+1,rows=along?5:4;
        for(let k=0;k<rows;k++)for(let j=0;j<tiles;j++){
          const dye=['#eb8654','#e47c48','#cf5334','#e16b49','#dd684e','#ee9b67'][Math.floor(rand()*6)];
          const wear=rand()-.5,tilt=rand()-.5;
          const tile=(u,t,dip=0)=>{
            const rim=sin(u*p), overlap=k===rows-1?.028:.11;
            const a=sign*(k+t*(1+overlap+.139*rim+.035*wear))/rows*1.046;
            const s=((j+u+.046*(2*u-1)+.043*tilt*t)/tiles*2-1)*(1+.525/d);
            return point(a,H(a,s)+.047+.067*t+.076*rim+.017*wear+.012*tilt*u-dip,s);
          };
          plane(3,5,(u,t)=>tile(u,t),'#89333a',dye,(u,t)=>.23+.46*sin(p*u)+.31*t+.05*sin(5*t+j*.76));
          plane(1,5,(u,t)=>tile(u,1,.079*(1-t)),'#6b2830',dye,(u,t)=>.23+.68*t);
        }
        const fascia=Array.from({length:13},(_,i)=>{const s=(i/6-1)*(1+.6/d);return point(sign*1.056,H(sign*1.056,s)-.074,s);});
        tube(fascia,.079,'#542539','#c36442',26,8);
      }
      const steps=Math.ceil(d/.473);
      for(let j=0;j<steps;j++){
        const s0=(2*j/steps-1)*(1+.661/d),s1=(2*(j+1)/steps-1)*(1+.661/d);
        rod(point(0,H(0,s0)+.069,s0),point(0,H(0,s1)+.069,s1),.126,'#b34f39',.152,10,'#fa965f');
      }
    }
    gable(0,-.5,2.96,5.2,2.65,1.12,true);
    gable(-.21,.93,2.48,2.05,2.97,1.19);
    const wall=1.96;
    function arch(x,y,z,w,h,door=false,yaw=0){
      const pos=(a,b,c)=>[x+a*cos(yaw)+c*sin(yaw),y+b,z+c*cos(yaw)-a*sin(yaw)];
      const r=[0,yaw,0], base=h-w/2;
      const stile=(a,b,c,width,height,thick,dye,lit)=>box(pos(a,b,c),[width,height,thick],dye,r,lit);
      const stroke=(a,b,rad,shade)=>rod(pos(...a),pos(...b),rad,shade);
      const surround=(ra,rb,off,shade,light)=>{
        // A flat-cut architrave with eased radial reveal, not a tubular halo.
        for(const side of [-1,1]){
          stile(side*(ra+rb)*.5,base*.5,off-.033,rb-ra,base,.071,shade,light);
        }
        const arc=(u,rad,z)=>pos(-rad*cos(u*p),base+rad*sin(u*p),z);
        plane(2,28,(u,t)=>arc(u,ra+t*(rb-ra),off+t*.004),shade,light,(u,t)=>.6+.21*sin(u*p)-.28*t+.036*sin(19*u));
        plane(1,28,(u,t)=>arc(u,ra,off-.07*t),shade,light,(u,t)=>.43-.36*t);
        plane(1,28,(u,t)=>arc(u,rb,off+.004-.07*t),shade,light,(u,t)=>.38-.27*t);
      };
      style(door?WOOD:GLASS);
      const a=door?'#9f343b':teal,b=door?'#f5824b':blue;
      stile(0,base/2,.038,w,base,.112,a,b);
      oval(pos(0,base,.038),[w/2,w/2,.05],a,r,b);
      style(WOOD);
      surround(w/2-.025,w/2+(door?.125:.08),.14,'#542e37','#be7140');
      style(PINE);surround(w/2-.058,w/2-.019,.18,'#b17a44','#ffdf96');
      stile(0,.01,.121,w+.3,.129,.28,maroon,'#e9955f');
      if(door){
        // Larch door; splayed muntins frame a fanlight above the lintel.
        style(PINE);
        const size=(w-.107)/7;
        for(let i=-3;i<=3;i++){
          beam(pos(i*size,.021,.133),pos(i*size,base,.133),size-.002,.068,i%2?'#875036':'#7d4530',i%2?'#d49b56':'#cb854a',[.001*i,0,.005*sin(i*4)],1,9,i+1);
        }
        style(GLASS);
        plane(3,26,(u,t)=>pos(-.505*t*cos(p*u),base+.506*t*sin(p*u),.127),'#194357','#77c9bd',(u,t)=>.27+.49*t+.21*sin(u*p));
        style(PINE);
        for(let i=1;i<=3;i++)stroke([0,base,.15],[.50*cos(i*p/4),base+.5*sin(i*p/4),.143],.021,'#f2d197');
        stile(0,base,.168,w-.073,.081,.044,'#542930','#e29f64');
        style(WOOD);
        for(const q of [.315,base-.336]){
          beam(pos(-.562,q,.189),pos(-.091,q,.19),.065,.029,'#3e2b34','#93573c',[.003,-.007,.008],.71,5,q);
          for(const dx of [-.41,-.13])oval(pos(dx,q,.21),[.018,.019,.021],amber,null,cream);
        }
        oval(pos(.324,.914,.176),[.081,.12,.038],wine,r,'#9d643f');
        oval(pos(.324,.923,.216),[.066,.067,.081],'#88461d',r,'#f8d681');
      }else{
        for(const part of [-1,1]){
          const q=part*w*.246;
          stroke([q-.065,h*.67,.114],[q+.036,h*.77,.111],.009,'#96e8da');
          stroke([q+.019,h*.641,.105],[q+.097,h*.722,.105],.005,'#9bdacf');
          for(let i=0;i<3;i++)stile(part*w*.762,base*(.31+.135*i),.102,w*.248,.013,.023,'#285f66','#418475');
        }
        stroke([0,0,.147],[0,h-.06,.147],.033,cream);stroke([-.47*w,h*.51,.147],[.47*w,h*.51,.147],.034,cream);
        for(let s of [-1,1]){
          beam(pos(s*w*.75,0,.045),pos(s*w*.792,base*(s<0?1.04:.986),.051),w*.31,.081,'#194755','#65bba5',[.007*s,0,.011],.97,6,s+w);
          for(let i of [.19,.72])stile(s*w*.76,base*i,.078,w*.35,.056,.06,teal,teal);
        }
      }
    }
    arch(-.21,.19,wall,1.17,2.34,true);
    arch(-1.98,.91,.98,.66,1.02);arch(1.83,.91,.98,.66,1.02);
    for(const s of [-1,1]){
      arch(2.605*s,.94,-.54,.64,1.08,false,s*p/2);
      arch(s*1.46,.88,-1.98,.72,1.21,false,p);
      style(WOOD);
      const X=-.21+s*1.157;
      beam([X,.323,wall+.02],[X+.021*s,3.076,wall+.073],.17,.174,'#673139','#c67f4c',[-s*.027,.012,.014],.925,10,s+.49);
      beam([X,2.335,wall+.06],[X-s*.321,2.766,wall+.056],.11,.12,wine,'#b36341',[0,-.061,.01],1.02,6,s*.33);
      beam([X,.688,wall+.04],[X,.16,wall+.053],.171,.191,wine,'#96523c',[.016,0,.01],1.13,4,s);
      oval([X,2.773,wall+.161],[.03,.031,.031],'#503037',null,'#c27650');
      
    }
    beam([-1.438,2.764,wall+.087],[1.012,2.787,wall+.076],.156,.157,wine,'#d38b57',[.007,-.051,.025],1.05,12,.38);
    style(STONE);
    for(let k=0;k<2;k++)beam([-1.17+k*.08,.053+.097*k,2.42-.28*k],[.77-k*.08,.06+.097*k,2.42-.28*k],.194,.59,'#92634e','#efc78a',[.014,-.017,.039],1,9,k);
    // Creamwashed bricks meet the timber posts. Leave a soft reveal around
    // each window, not a flat painted rectangle or reflective metal.
    function brickwork(x,z,width,yaw){
      style(STONE);
      const n=Math.ceil(width/.5);
      for(let j=0;j<2;j++){
        const count=n+(j&&width>.99?1:0);let a=-width/2;
        for(let i=0;i<count;i++){
          const b=i===count-1?width/2:-width/2+(i+1+.28*(rand()-.5))*width/count;
          const at=(q,y)=>[x+q*cos(yaw),y,z-q*sin(yaw)];
          const tint=['#cf9f75','#dbac80','#b79276','#e2b47d','#aa8376'][Math.floor(rand()*5)];
          const y=.088+.232*j;
          beam(at(a+.008,y+.024*(rand()-.5)),at(b-.008,y+.025*(rand()-.5)),.222,.143+.045*rand(),'#845747',tint,[.005,.015*rand(),.015*rand()],.92+.15*rand(),2,rand());
          a=b;
        }
      }
      style(WOOD);
    }
    for(const side of [-1,1]){
      brickwork(side*1.92-.11,.999,1.22,0);
      brickwork(side*2.607,-.5,2.94,p/2);
      brickwork(-.21+side*.997,1.975,.465,0);
      for(const edge of [1,-1]){
        const x=side*2.563,z=-.5+edge*1.44;
        beam([x,.42,z],[x+.014*side,2.641,z],.178,.18,wine,'#cf8650',[.017*side,0,.016],.953,7,edge+side+.52);
        box([x,2.55,z],[.21,.192,.205],wine,null,rose);
      }
      if(side<0)continue;
      const lampX=-.21+side*.91;
      tube([[lampX,2.272,1.929],[lampX,2.316,2.197],[lampX,2.243,2.312],[lampX,2.127,2.344]],.029,wine,amber,12,6);
      const ring=(y,h,r0,r1,a,b)=>rod([lampX,y,2.34],[lampX,y+h,2.34],r0,a,r1,8,b);
      ring(2.039,.117,.138,.04,wine,rose);
      style(PETAL);ring(1.8,.24,.091,.12,amber,'#fff5ac');style(WOOD);
      ring(1.731,.069,.029,.113,wine,salmon);
      for(const d of [-1,1])rod([lampX+.067*d,1.79,2.41],[lampX+.091*d,2.05,2.41],.016,maroon);

    }
    brickwork(0,-1.987,5.17,0);
    function flowers(x,y,z){
      style(WOOD);
      beam([x-.531,y-.156,z+.204],[x+.531,y-.153,z+.205],.201,.274,'#793a39','#cb7643',[0,-.014,.02],.984,6,x);
      for(const k of [-1,1])beam([x+.39*k,y-.283,z+.08],[x+.39*k,y-.067,z+.369],.077,.044,'#482d34','#76443c',[0,-.016,.006],.911,4,k);
      style(WOOD);beam([x-.56,y-.055,z+.206],[x+.56,y-.056,z+.208],.067,.313,wine,'#b36342',[0,-.016,.019],1,6,.4);style(LEAF);
      for(let i=0;i<11;i++){
        const a=i*2.413,q=x+(i-5)*.084,h=y+.027+.078*cos(a),u=z+.244+.065*sin(a);
        oval([q,h,u],[.052,.126,.038],deep,[.87*cos(a),0,1.22*sin(a)],leaf);
        if(i%2)continue;
        const c=i%4?'#ffe889':'#feacb0';
        for(let k=0;k<5;k++){
          const b=tau*k/5+.26*i;
          oval([q+.059*cos(b),h+.071+.059*sin(b),u+.056],[.032,.054,.016],i%4?rose:'#d12a62',[.48*cos(b),-.12,-p/2+b],c);
        }
        oval([q,h+.068,u+.071],[.031,.031,.023],amber,null,cream);
      }
    }
    flowers(-1.98,.91,.98);
    style(PINE);
    for(const side of [-1,1]){
      const x=side*1.228-.21;
      beam([x,2.765,.914],[x,2.765,2.028],.102,.124,'#6d3b39','#c38755',[.006,-.017,.01],1.009,4,side);
    }
    // A dark reveal below an ivory circular attic frame; the gable stays low.
    const ox=-.21,oy=3.29;
    style(WOOD);
    rod([ox,oy,1.941],[ox,oy,2.036],.315,'#623534',.294,28,'#bf7a54');
    style(GLASS);
    rod([ox,oy,2.027],[ox,oy,2.041],.246,teal,.237,28,'#61aea1');
    style(PINE);
    // Sawn pine tracery, six slender loops of a leaf rosette over sea glass.
    for(let i=0;i<6;i++){
      const a=i*tau/6+.231;
      const lobe=Array.from({length:17},(_,k)=>{
        const r=.142+.097*cos(k*p/8),s=.063*sin(k*p/8)*(1+.39*cos(k*p/8));
        return [ox+r*cos(a)-s*sin(a),oy+r*sin(a)+s*cos(a),2.056];
      });
      tube(lobe,.012,'#ce8744','#ffe7a1',14,5);
    }
    style(GLASS);
    oval([ox,oy,2.068],[.064,.064,.031],'#d17524',null,'#ffda6a');
    // Tapered, limewashed chimney with a pair of plain slipped brick caps.
    const cx=1.946,cz=-.675;
    style(LIME);
    beam([cx,3.06,cz],[cx+.047,5.43,cz+.017],.588,.52,'#be8062','#fbdfaf',[.02,0,.011],.81,6);
    style(CLAY);
    for(let i=0;i<2;i++)beam([cx-.251,5.298+.147*i,cz],[cx+.339,5.313+.147*i,cz+.017],.146,.553+.079*i,'#853738','#e38351',[0,.014,.01],1,2);
    box([cx+.049,5.526,cz],[.314,.013,.303],'#563033');
    for(const [x,y,w] of [[-.112,3.84,.238],[.074,3.94,.166],[-.047,4.29,.173],[.057,4.53,.19],[.119,4.91,.12],[-.093,5.19,.22]])beam([cx+x-w*.5,y,cz+.252],[cx+x+w*.5,y+.012,cz+.252],.082,.031,'#aa664b','#cd8763');
    // Copper swallow vane on the ridge, a tiny living silhouette against
    // the blue. It stands behind, not through, the glazed rose.
    style(WOOD);rod([-.205,4.22,1.456],[-.205,4.998,1.456],.026,'#763d31',.019,6,'#ffbd5b');
    style(CLAY);oval([-.205,5.019,1.456],[.063,.062,.062],'#aa4b27',null,'#ffe06b');
    plane(6,6,(u,t)=>[-.205-.718*t,4.992-.329*u-.081*sin(t*4.53)-.075*sin(t*3.66+u*1.65)*t,.03+.089*sin(t*4.7+u*.92)+1.433],
      '#a82f32','#f99946',(u,t)=>.36+.29*sin(4.4*t)+.36*u);
    finish().scale.setScalar(scale);
    for(const x of [-1.56,0,1.58])block(x,-.5,1.59);
    block(-.21,1.07,1.23);
    for(const s of [-1,1]){
      block(-.21+s*.94,1.986,.46);
      block(-.035+s*2.026,.992,.524);
    }
    // Fence is level with the hill crest; the house is set obliquely behind it.
    const fence=section('Fencing / worn red cedar across the upper meadow',0,hy,0);
    fence.style(WOOD);
    for(const [start,end,count] of [[9.74,12.38,4],[14.16,17.75,5]]){
      let prev;
      for(let i=0;i<=count;i++){
        const x=start+(end-start)*i/count, z=-17.96+.133*sin(x*1.85)+.059*cos(x*.953);
        const y=groundY(x,z)-hy;
        const nick=.082*(rand()-.5),capY=y+.77+.144*rand(),ex=x+nick;
        fence.beam([x,y-.163,z],[ex,capY,z+.014],.139,.118,'#793937','#d56e41',[nick*.61,0,.012],.97,5,x);
        fence.beam([ex,capY-.021,z+.014],[ex+.013,capY+.071,z+.014],.141,.126,'#963d2f','#e08850',[0,.001,.004],.39,2,i);
        for(const h of [.231,.58])fence.oval([x+nick*h,y+h,z+.078],[.027,.027,.022],'#403040',null,'#ba784c');
        if(prev)for(const h of [.231,.58])fence.beam([prev[0],prev[1]+h,prev[2]-.055],[x,y+h,z-.058],.11,.077,'#783031','#da6841',[.008,-.023*rand(),.009],.96,4,x*h);
        disk(x,z,.23);
        prev=[x,y,z];
      }
    }
    // Fills at the two rail junctions: visually continuous corners, not
    // small, disconnected pockets that the click planner could target.
    disk(10.56,-18.65,.361);
    disk(11.37,-18.36,.141);
    fence.finish();
  }
  function swing(){
    const x=8.72,z=-19.4,y=groundY(x,z);
    const pa=section('Swing / weathered apricot beams',x,y,z);
    for(let s of [-1,1]){
      for(const side of [-1,1]){
        const bottom=[s*1.06,-.18,side*.72],top=[s*.922,2.74,0];
        pa.style(PINE);
        pa.beam(bottom,top,.196,.168,'#935e3f','#eab777',[s*.043,-.043,side*.039],.81,10,s+.6*side);
        pa.beam([s*1.064,-.058,side*.696],[s*1.054,.228,side*.626],.213,.202,'#5a3732','#93654c',[0,0,0],1.05,3);
        pa.beam([s*.964,2.03,side*.213],[s*.639,2.628,0],.102,.096,'#6e3030','#cd8551',[0,.006,-.011],.84,5,side);
        disk(x+s*1.06,z+side*.52,.26);
      }
      pa.beam([s*1.023,.98,-.438],[s*1.023,.968,.451],.102,.117,'#713039','#bb7044',[0,-.011,0],.947,4,s);
      pa.oval([s*.924,2.622,.124],[.059,.059,.035],'#47202e',null,'#9a614b');
    }
    pa.beam([-1.24,2.674,0],[1.23,2.66,0],.197,.184,'#825134','#e5a363',[.007,-.045,.012],.97,9,1.41);
    for(const s of [-1,1])for(const offset of [-.034,0,.034]){
      const turn=Array.from({length:13},(_,j)=>[s*.49+offset,2.631+.135*cos(j*tau/12),.12*sin(j*tau/12)]);
      pa.tube(turn,.018,'#8c532f','#e6b876',17,5);
    }
    pa.finish();
    const seat=section('Swing / hemp rope and suspended seat',x,y+2.64,z);
    for(const s of [-1,1]){
      seat.rod([s*.49,-.029,0],[s*.49,-1.98,0],.022,'#8d522d',.024,7,'#dfb16a');
      for(let j=0;j<3;j++){
        const pts=Array.from({length:40},(_,i)=>{
          const a=i*tau/5.36+j*tau/3;
          return [s*.49+.019*sin(a),-.055-i*.049,.019*cos(a)];
        });
        seat.tube(pts,.010,'#855733','#efd095',54,4);
      }
      seat.oval([s*.49,-2.019,.013],[.056,.055,.051],wine,null,'#dc9959');
    }
    for(const s of [-1,1])seat.beam([-.61,-1.94,s*.119],[.597,-1.938,s*.119],.112,.231,wine,'#d18b53',[0,-.014,s*.009],.988,5,s);
    disk(x,z,.52);
    const piece=seat.finish();motions.push(t=>piece.rotation.x=.13*sin(t*2.07)+.065*sin(t*.81));
  }
  function shell(){
    const sx=11.62,sz=.46;
    const {tube,oval,beam,rod,finish,add,plane,style}=section('Foxtail shell / curled rose and cedar sign',sx,groundY(sx,sz)-.43,sz,-.23);
    style(SHELL);
    // A continuous whorl, swept from a tight crown to a flared, rolled lip.
    function whorl(t,u,rim=0){
      const a=tau*(.076+1.486*t),b=u*tau;
      const width=.108+.372*t+.08*pow(t,18)+rim+.011*cos(17*t*tau)*sin(t*p);
      const centre=.042+.826*t+.498*t*t;
      const radius=centre+width*cos(b);
      const axial=.106+.626*pow(t,.91)+rim;
      return [.11+radius*cos(a),1.12+radius*sin(a),.675*(1-t)+axial*sin(b)];
    }
    plane(129,22,(u,t)=>whorl(t,u),'#603996','#e999d6',(u,t)=>{
      const light=.25+.32*sin(tau*u)+.22*sin(tau*(.076+1.486*t))+.21*cos(tau*u);
      return light+.157*pow(.5+.5*cos(22*tau*t),3);
    });
    for(const u of [.24,.39,.67]){
      const trace=Array.from({length:84},(_,j)=>whorl(.04+.95*j/83,u,.001));
      tube(trace,t=>.011+.009*t,u===.39?'#683c8a':'#c272c9',u===.39?'#a947a1':'#ffcfce',108,5);
    }
    const lip=Array.from({length:41},(_,j)=>whorl(1,j/40,.03));
    tube(lip,.053,'#ac4680','#ffd4b7',46,8);
    oval([.03,1.045,-.012],[.923,.94,.459],'#5f4692',null,'#b76abe');
    oval([.148,1.134,.68],[.117,.107,.118],'#d15388',null,'#f9a5bd');
    // A broad, broken sheen follows the shell's exposed crest.
    for(const [a,b] of [[.433,.517],[.593,.657],[.721,.794]]){
      plane(12,3,(u,t)=>whorl(a+(b-a)*t,.19+.021*(u-.51)*sin(p*t),.007),'#ff9cce','#ffe2cb',(u,t)=>.27+.7*sin(p*t));
    }
    style(WOOD);
    const a=[-2.27,-.48,1.12],b=[-1.88,1.982,1.21];
    beam(a,b,.219,.179,'#672a2a','#dd9555',[.035,0,.016],.84,8,.46);
    rod([-1.91,1.84,1.21],[-1.874,2.026,1.21],.155,maroon,.142,12,salmon);
    const signAt=(x,y,z)=>[-2.43+x*cos(-.12)-y*sin(-.12),1.32+x*sin(-.12)+y*cos(-.12),1.31+z];
    const outline=[[-1.12,.03],[-.52,.523],[-.514,.377],[.86,.35],[.898,.09],[.79,.033],[.917,-.02],[.925,-.351],[-.52,-.357],[-.526,-.483]];
    const shape=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)));
    shape.closePath();
    const signBoard=new T.ExtrudeGeometry(shape,{depth:.14,bevelThickness:.037,bevelSize:.028,bevelSegments:2});
    const signPos=signBoard.attributes.position;
    add(signBoard,signAt(0,0,-.079),[1,1,1],[0,0,-.12],maroon,'#e7a553',v=>v.y+.53,
        j=>[.69*signPos.getY(j),.151*signPos.getX(j)]);
    for(let j=0;j<6;j++){
      const y=.249-j*.096;
      const stroke=Array.from({length:8},(_,k)=>signAt(-.7+.208*k,y+.02*sin(j+2.14*k),.099));
      tube(stroke,t=>.002+.006*pow(sin(t*p),2),'#b5653c',j%2?'#efad54':'#d38a48',12,4);
    }
    style(CLAY);
    const arrow=[[-.679,0],[-.393,.187],[-.416,.06],[-.091,.062],[-.093,-.066],[-.427,-.066],[-.399,-.196]];
    const arr=new T.Shape(arrow.map(([x,y])=>new T.Vector2(x,y)));
    arr.closePath();
    add(new T.ExtrudeGeometry(arr,{depth:.03,bevelThickness:.008,bevelSize:.009,bevelSegments:2}),signAt(-.044,0,.114),[1,1,1],[0,0,-.12],'#ecac50','#fff593',v=>v.y*2+.58);
    // Raised ivory meadow emblem rather than a flat UI/text decal.
    for(let i=0;i<6;i++){
      const a=i*tau/6+.11;
      const stem=signAt(.212+.133*cos(a),.137*sin(a),.157);
      oval(stem,[.062,.112,.026],'#e88626',[0,0,-p/2+a-.12],'#fff4be');
    }
    oval(signAt(.212,0,.174),[.071,.069,.031],'#fb7c1d',null,'#ffe768');
    for(const side of [-1,1])oval(signAt(side*.739,.015,.132),[.049,.049,.04],wine,null,salmon);
    for(let k=0;k<5;k++){
      const a=k*tau/5;
      oval([-1.908+.089*cos(a),1.996+.089*sin(a),1.33],[.053,.088,.041],'#c93462',[.07,0,-p/2+a],'#fcaa77');
    }
    oval([-1.908,1.996,1.386],[.063,.063,.047],rose,null,'#fff07a');
    finish();disk(sx,sz,1.49);disk(sx-2.45,sz+.73,.498);disk(sx-3.355,sz+.58,.315);
  }
  bower();house();swing();shell();
  return {root,obstacles,update(time=0){for(const move of motions)move(time);}};
}
