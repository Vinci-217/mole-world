import {makeAir} from './air.mjs';
import * as T from 'three';
import {gardenPlanner,viewsFor,guidedRoute,lookAhead} from './navigation.mjs';
import {makeLandmarks} from './landmarks.mjs';
import * as land from './terrain.mjs';
import {daylight,visitor,shade} from './sky.mjs';
import {createFinish} from './pigment.mjs';
const $=s=>document.querySelector(s),canvas=$('#world'),loading=$('#loading');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),V=T.Vector3,PI=Math.PI;
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
let timeout;
function note(msg,time=2600){const hint=$('#hint');hint.textContent=msg;hint.classList.remove('hide');clearTimeout(timeout);timeout=setTimeout(()=>hint.classList.add('hide'),time);}
function begin(){
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'});
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info'),gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'';
 const software=/swiftshader|llvmpipe|software rasterizer/i.test(gpu),coarse=matchMedia('(pointer:coarse)').matches;
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NoToneMapping;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const camera=new T.PerspectiveCamera(40,1,.06,220),ray=new T.Raycaster(),scene=new T.Scene();
 const air=daylight(T,scene,coarse||software);
 const terrain=land.makeTerrain(T,{coarse,software}),height=terrain.heightAt||land.heightAt,marks=makeLandmarks(T,height);
 const nav=gardenPlanner(terrain,marks);
 const spirit=visitor(T),breeze=makeAir(T,scene,height);
 scene.add(terrain.root,marks.root,spirit.root);
 shade(T,terrain.root,marks.root);
 scene.userData.surfaceContacts=true;
 const finish=createFinish(T,renderer,camera,coarse||software);let stats={};
 const origin=nav.nearest([land.trailX?.(11)??0,11]);
 const views=viewsFor(nav);
 const goal=new T.Mesh(new T.RingGeometry(.26,.34,42),new T.MeshBasicMaterial({color:0xfff6cb,transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide}));
 goal.rotation.x=-PI/2;goal.visible=false;scene.add(goal);
 let actor=[...origin],path=[],keys=new Set(),phase=0,yaw=0,pitch=.3,ratio=1,frames=0,speed=5.4,clean=false;
 let last=performance.now(),dirty=true,lastRender=-1e6,standing=false,to=null,eyeFov=62,focus=new V(),extraHeight=0;
 let travel=null;
 // Transition in 3D, preserving the current camera pose on interruption.
 // Reduced-motion uses a cut; motion never controls the player's coordinates.
 function crossing(){
   if(reduced||!frames){travel=null;return;}
   travel={time:performance.now(),from:camera.position.clone(),rotation:camera.quaternion.clone(),fov:camera.fov};
   dirty=true;
 }
 function cancelCrossing(){travel=null;dirty=true;}
 const initial={look:new V(-.54,3.84,-2),distance:Math.hypot(3.43,32.2,2.71),pitch:Math.atan2(3.43,Math.hypot(32.2,2.71)),angle:Math.atan2(-2.71,32.2),fov:41.95};
 function resize(){
   const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);
   const dpr=Math.min(devicePixelRatio||1,coarse?1.55:1.8,Math.sqrt((software?1800000:4200000)/(w*h)));
   renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);camera.aspect=w/h;dirty=true;
 }
 function controls(){
   $('#eye').setAttribute('aria-pressed',String(standing&&!to));$('#wide').setAttribute('aria-pressed',String(!standing));
   for(const b of document.querySelectorAll('[data-go]'))b.setAttribute('aria-pressed',String(b.dataset.go===to));
   spirit.root.visible=!clean&&!standing;goal.visible=!clean&&!!path.length;dirty=true;
 }
 function halt(){keys.clear();path=[];to=null;extraHeight=0;controls();}
 function wide(){if(standing)crossing();halt();standing=false;yaw=0;pitch=initial.pitch;ratio=1;controls();}
 function reset(){cancelCrossing();actor=[...origin];standing=false;wide();}
 function eye(){if(standing&&!to){wide();return;}crossing();halt();standing=true;eyeFov=62;pitch=.045;controls();note('拖动转身 · 点地行走 · V 回全景');}
 function frameCamera(t){
   const h=height(...actor);
   if(standing){
     camera.position.set(actor[0],h+1.59+extraHeight,actor[1]);
     focus.set(-Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(6).add(camera.position);
     const mobileView=clamp((.94-camera.aspect)/.48,0,1);
     camera.fov=eyeFov+(to?32:7)*mobileView;
   }else{
     const zoom=clamp((1-ratio)/.57,0,1);
     const phone=clamp((.96-camera.aspect)/.5,0,1)*(1-zoom);
     const shoulder=clamp((1.47-camera.aspect)/.60,0,1)*(1-zoom);
     focus.copy(initial.look);
     focus.x+=phone*(1.79+.42*(actor[0]-origin[0]));
     focus.y-=phone*.21;
     focus.x+=(actor[0]-focus.x)*zoom;
     focus.y+=(h+.95-focus.y)*zoom;focus.z+=(actor[1]-1.3-focus.z)*zoom;
     const r=(initial.distance+shoulder*1.3+phone*2.05)*ratio;
     const a=yaw+initial.angle*(1-zoom)+phone*.251,tilt=pitch+phone*.041,cp=Math.cos(tilt);
     camera.position.set(Math.sin(a)*cp*r,Math.sin(tilt)*r,Math.cos(a)*cp*r).add(focus);
     camera.fov=initial.fov+shoulder*12+phone*27.5;
     // Keep the walking butterfly in the frame even at the outer meadow.
     const dx=actor[0]-focus.x,dz=actor[1]-focus.z;
     const lateral=dx*Math.cos(a)-dz*Math.sin(a),near=dx*Math.sin(a)+dz*Math.cos(a);
     const limit=Math.max(1.8,(r-near*cp)*Math.tan(camera.fov*PI/360)*camera.aspect*.67);
     const side=lateral-clamp(lateral,-limit,limit),push=Math.max(0,near-13.6);
     const shift=new V(side*Math.cos(a)+push*Math.sin(a),0,-side*Math.sin(a)+push*Math.cos(a));
     camera.position.add(shift);focus.add(shift);
   }
   camera.lookAt(focus);
   if(travel){
     const u=clamp((t-travel.time)/935,0,1),ease=u*u*u*(u*(u*6.-15.)+10.);
     if(u>=1)travel=null;
     else{
       const here=camera.position;
       here.lerp(travel.from,1-ease);
       here.y=Math.max(here.y+.75*Math.sin(PI*ease),height(here.x,here.z)+.80);
       camera.quaternion.slerp(travel.rotation,1-ease);
       camera.fov=travel.fov+(camera.fov-travel.fov)*ease;
     }
   }
   camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 }
 function face(p,blend=1){
   const [x,y,z]=p;
   const dir=Math.atan2(actor[0]-x,actor[1]-z)-yaw;
   yaw+=Math.atan2(Math.sin(dir),Math.cos(dir))*blend;
   const target=Math.atan2(height(...actor)+1.59+extraHeight-height(x,z)-y,Math.max(.3,Math.hypot(actor[0]-x,actor[1]-z)));
   pitch+=(target-pitch)*blend;
 }
 function destination(point,id=null){
   const p=nav.nearest(point);
   const line=p&&guidedRoute(nav,actor,p,id,land.trailX);
   if(!line){note('这里走不到，试试旁边的草地');return;}
   keys.clear();path=line;to=id;
   if(id){
     if(!standing)crossing();standing=true;eyeFov=views[id].lens;
     const v=views[to];const ahead=lookAhead(actor,path,5.7);face([ahead[0],1.45,ahead[1]]);note('前往'+v.label+' · 拖动可自由看',1800);
   }
   goal.position.set(p[0],height(...p)+.08,p[1]);controls();
 }
 function go(id){destination(views[id].stop,id);}
 function project(x,y,z){const p=new V(x,y,z).project(camera);return [(p.x*.5+.5)*innerWidth,(.5-p.y*.5)*innerHeight,Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1];}
 function tap(x,y){
   ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera);
   const o=ray.ray.origin,d=ray.ray.direction;
   let prev=0,found=false;
   const above=t=>o.y+d.y*t-height(o.x+d.x*t,o.z+d.z*t);
   for(let i=1;i<=440;i++){
     const u=i*.23;
     if(above(u)>0){prev=u;continue;}
     let a=prev,b=u;
     for(let j=0;j<9;j++){let m=(a+b)/2;if(above(m)>0)a=m;else b=m;}
     const q=[o.x+d.x*b,o.z+d.z*b];
     if(q[0]<nav.area[0]-2.5||q[0]>nav.area[1]+2.5||q[1]<nav.area[2]-2.5||q[1]>nav.area[3]+2.5)break;
     destination(q);found=true;break;
   }
   if(!found)note('请点花园里的地面',1350);
 }
 const pointers=new Map();let drag=false,pinch=0;
 const gap=()=>{const [a,b]=Array.from(pointers.values());return Math.hypot(a.x-b.x,a.y-b.y);};
 canvas.addEventListener('pointerdown',e=>{
   if(e.button>0)return;
   cancelCrossing();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,ax:e.clientX,ay:e.clientY});
   if(pointers.size===1)drag=false;
   if(pointers.size>=2){pinch=gap();drag=true;}
 });
 canvas.addEventListener('pointermove',e=>{
   const p=pointers.get(e.pointerId);if(!p)return;
   const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
   if(pointers.size>1){const g=gap();if(g>5&&pinch>5)zoom(pinch/g);pinch=g;return;}
   if(Math.hypot(p.x-p.ax,p.y-p.ay)>4)drag=true;
   if(drag){
     if(to){to=null;controls();}
     yaw-=dx*.006;pitch=clamp(pitch+dy*.005,standing?-1.25:.092,standing?1.36:1.12);dirty=true;
   }
 });
 canvas.addEventListener('pointerup',e=>{
   if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);
   if(!drag&&!pointers.size)tap(e.clientX,e.clientY);
 });
 for(const ev of ['lostpointercapture','pointercancel'])canvas.addEventListener(ev,e=>pointers.delete(e.pointerId));
 function zoom(factor){cancelCrossing();if(standing)eyeFov=clamp(eyeFov*factor,30,85);else ratio=clamp(ratio*factor,.24,1.18);dirty=true;}
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*.0016,-.38,.38)));},{passive:false});
 function toggleClean(){clean=!clean;document.body.classList.toggle('clean',clean);controls();}
 function btn(selector,fn){$(selector).addEventListener('click',()=>{fn();canvas.focus({preventScroll:true});});}
 btn('#eye',eye);btn('#wide',wide);btn('#reset',reset);btn('#hide',toggleClean);btn('#restore',toggleClean);
 for(const b of document.querySelectorAll('[data-go]'))b.addEventListener('click',()=>{go(b.dataset.go);canvas.focus({preventScroll:true});});
 btn('#full',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{note('当前浏览器不支持全屏');}});
 $('#help').addEventListener('click',()=>{keys.clear();$('#guide').showModal();});
 const codes=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
 addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||$('#guide').open)return;
   if(codes.includes(e.code)){e.preventDefault();const fresh=!keys.has(e.code);keys.add(e.code);path=[];to=null;controls();if(fresh){step(.035);last=performance.now();}return;}
   if(e.repeat)return;
   if(e.code==='Escape'){if(clean)toggleClean();else if(path.length)halt();else wide();return;}
   if(e.code==='KeyV')eye();
   if(['Digit1','Digit2','Digit3'].includes(e.code))go(Object.keys(views)[Number(e.code.slice(-1))-1]);
   if(e.code==='KeyR')reset();
   if(e.code==='KeyH')toggleClean();
 });
 addEventListener('keyup',e=>keys.delete(e.code));
 addEventListener('blur',()=>{keys.clear();pointers.clear();});
 addEventListener('resize',resize);
 function step(dt){
   if($('#guide').open)return;
   const key=(a,b)=>Number(keys.has(a)||keys.has(b));
   let dx=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),dz=key('KeyS','ArrowDown')-key('KeyW','ArrowUp');
   let input=!!(dx||dz),moving=input||path.length>0;if(!to&&extraHeight>.0001){
     extraHeight*=Math.exp(-dt*6);dirty=true;
     if(extraHeight<.011)extraHeight=0;
   }
   if(!moving)return;
   if(input){
     const norm=Math.hypot(dx,dz);
     [dx,dz]=[(dx*Math.cos(yaw)+dz*Math.sin(yaw))/norm,(dz*Math.cos(yaw)-dx*Math.sin(yaw))/norm];
   }
   let left=speed*dt;
   while(left>.00001&&(input||path.length)){
     let length=Math.min(left,.12);
     if(!input){
       const v=path[0],r=Math.hypot(v[0]-actor[0],v[1]-actor[1]);
       if(r<.00002){path.shift();continue;}
       dx=(v[0]-actor[0])/r;dz=(v[1]-actor[1])/r;
       length=Math.min(length,r);
     }
     const sx=dx*length,sz=dz*length,q=[actor[0]+sx,actor[1]+sz];
     if(nav.clear(actor,q))actor=q;
     else if(input&&Math.abs(sx)>.00001&&nav.clear(actor,[actor[0]+sx,actor[1]]))actor[0]+=sx;
     else if(input&&Math.abs(sz)>.00001&&nav.clear(actor,[actor[0],actor[1]+sz]))actor[1]+=sz;
     else{if(!input)path=[];break;}
     spirit.pivot.rotation.y=Math.atan2(dx,dz);left-=length;phase+=length;dirty=true;
   }
   if(to){
     const v=views[to],dist=Math.hypot(v.stop[0]-actor[0],v.stop[1]-actor[1]);
     const u=clamp((dist-.22)/7.15,0,1);const p=lookAhead(actor,path,5.9);
     const weight=(1-u)*(1-u)*(1+2*u);
     const lift=v.lift*weight;
     const blend=path.length&&!reduced?1-Math.exp(-dt*6):1;
     extraHeight+=(lift-extraHeight)*blend;
     face([v.focus[0]*weight+p[0]*(1-weight),v.focus[1]*weight+1.47*(1-weight),v.focus[2]*weight+p[1]*(1-weight)],blend);
   }
   if(!path.length){goal.visible=false;dirty=true;}
 }
 function draw(t){
   frameCamera(t);
   spirit.root.position.set(actor[0],height(...actor)+.055,actor[1]);
   const time=reduced?0:t*.001,dt=Math.min(.12,Math.max(0,(t-lastRender)*.001));
   air(time,camera);breeze(time);spirit.update(time,phase);
   terrain.update?.(time,dt);marks.update?.(time,dt);
   stats=finish(scene);frames++;lastRender=t;dirty=false;
 }
 function tick(t){
   const dt=Math.min(software?.48:.13,Math.max(0,(t-last)*.001));last=t;
   if(!document.hidden){
     step(dt);
     if(dirty||travel||(!software&&!reduced&&t-lastRender>28))draw(t);
   }
   requestAnimationFrame(tick);
 }
 window.bloomProject=project;
 window.bloomSurface=(x,z)=>project(x,height(x,z),z);
 window.bloomSnapshot=()=>({
   x:actor[0],z:actor[1],y:height(...actor),angle:yaw,pitch,zoom:ratio,moving:!!(path.length||keys.size),
   drawCalls:stats.drawCalls,triangles:stats.triangles,origin,
   camera:camera.position.toArray(),target:focus.toArray(),frames,pixelRatio:renderer.getPixelRatio(),webgl2:renderer.capabilities.isWebGL2,
   standing,transition:!!travel,pathLength:path.length,eyeFov,cameraHeight:camera.position.y-height(...actor),to,
   clear:nav.valid(actor),blocks:nav.blocks,views,viewport:[innerWidth,innerHeight],clean
 });
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();loading.hidden=false;loading.textContent='图形设备暂停，正在恢复…';});
 canvas.addEventListener('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;dirty=true;loading.hidden=true;});
 resize();reset();draw(performance.now());loading.hidden=true;
 note(coarse?'点地行走 · 拖动转身 · 双指缩放':'点地或 WASD 行走 · 拖动转身 · V 漫步',4200);
 requestAnimationFrame(tick);
}
try{begin();}catch(e){console.error(e);loading.hidden=false;loading.textContent='3D 画面未能加载。请在支持 WebGL 2 的浏览器中打开，或尝试重新载入。';}
