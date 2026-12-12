// Two optional scenic lenses. The ordinary routes, camera stops and portal graph
// remain independent; a lookout is not a new walking surface or an extra stop.
const storyWeight={value:0}, compareAspect=639/373
let lensMode='walk',horizonBuilt=false
let backTrail=null
const lenses=$('#lenses')
function initialLens(i){
 const tail=location.hash.slice(1).split('/')[1]
 if(i===6&&tail==='reference')return 'reference'
 if((i===6||i===4)&&tail==='vista')return 'vista'
 return 'walk'
}
function vistaPan(ratio){return -.608-.145*sm((1.20-ratio)/.69)}
function lookoutPose(){
 if(lensMode==='reference')return lakeReference()
 return place===6?[-.8,-1.56,2.1,vistaPan(wide()),.043,0]:[0,-2.61,1.92,0,.212,0]
}
function lensUI(){
 document.body.dataset.lens=lensMode
 lenses.hidden=false
 for(const b of lenses.querySelectorAll('button[data-lens]')){
  b.setAttribute('aria-pressed',String(b.dataset.lens===lensMode))
  b.hidden=(b.dataset.lens==='vista'&&place!==6&&place!==4)||(b.dataset.lens==='reference'&&place!==6)||(b.dataset.lens==='walk'&&lensMode==='walk')
 }
 $('#vistaLabel').textContent=place===4?'林间花灯':'云水归帆'
 $('#vistaLabel').parentElement.setAttribute('aria-label',$('#vistaLabel').textContent)
 const label=lensMode==='walk'?'':lensMode==='reference'?' · 湖岸俯瞰':' · '+$('#vistaLabel').textContent
 document.title=names[place]+label+' · '+english[place]
 canvas.setAttribute('aria-label',names[place]+'三维场景'+label)
}
// A brief in-engine dissolve between the two authored camera positions avoids
// a straight-line flight through walls. Only the WebGL scene enters the
// transient canvas; buttons and text remain crisp during the change.
let oldLookout=null
function beforeLookout(kind){
 oldLookout?.remove();oldLookout=null
 if(!active||kind===lensMode||reducedMotion.matches||!canvas.animate)return
 const old=document.createElement('canvas'),scale=min(1,1400/canvas.width,980/canvas.height)
 old.width=Math.round(canvas.width*scale)
 old.height=Math.round(canvas.height*scale)
 const g=old.getContext('2d',{alpha:false})
 if(!g)return
 g.drawImage(canvas,0,0,old.width,old.height)
 old.className='old-lookout'
 old.setAttribute('aria-hidden','true')
 canvas.after(old)
 oldLookout=old
}
function showLookout(){
 if(!oldLookout)return
 const old=oldLookout;oldLookout=null
 const effect=old.animate([{opacity:1},{opacity:0}],{duration:480,easing:'ease-in-out',fill:'forwards'})
 effect.onfinish=effect.oncancel=()=>old.remove()
}
function setLookout(kind,fromRoute=false){
 if(!fromRoute&&(transition||passing||book.open))return
 // Keep a click on the active lens useful: it restores the intended frame.
 dismissHours()
 if(fromRoute)backTrail=null
 else{
  beforeLookout(kind)
  if(lensMode==='walk'&&kind!=='walk'){
   backTrail={pose:pose.slice(),walk,zoom,current}
  }
 }
 lensMode=kind
 chooseFrame(fromRoute&&kind==='walk'&&!location.hash.slice(1).split('/')[1]&&startParams.get('view')!=='walk')
 if(!fromRoute){
  const hash='#'+slug[place]+(kind==='walk'?'':'/'+kind)
  if(location.hash!==hash){
   try{history.replaceState(history.state,'',hash)}
   catch{location.hash=hash;return}
  }
 }
 if(kind==='vista'&&!horizonBuilt){
  storyHorizon(place);horizonBuilt=true
 }
 storyWeight.value=kind==='vista'?1:0
 if(!fromRoute){
  keys={};joy=[0,0];clearGesture();auto=walk=false;flight=null;tip.hidden=true
  caption(null);explainGate();speaking=null
 }
 pose=kind==='walk'?home(current):lookoutPose()
 zoom=0;refKey=''
 if(kind==='walk'&&backTrail){
  walk=backTrail.walk;current=backTrail.current;zoom=backTrail.zoom
  pose=walk?backTrail.pose:home(current);backTrail=null
 }
 lensUI();labels();armGates()
 if(!fromRoute)resize()
}
function returnToWalk(){if(lensMode!=='walk')setLookout('walk')}
for(const b of lenses.querySelectorAll('button[data-lens]'))b.onclick=()=>setLookout(b.dataset.lens)
function lensField(){
 const base=62+(pose[5]||0)
 if(lensMode!=='reference')return clamp(base+sm((1.36-wide())/.9)*16+zoom,36,98)
 // Keep the central bay legible on upright screens.
 const factor=min(2.18,max(.93/wide(),min(1.39,max(1,compareAspect/wide()))))
 return clamp(360/PI*Math.atan(Math.tan(base*PI/360)*factor*Math.pow(2,zoom/35)),7,93)
}
