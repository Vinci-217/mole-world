function remove(o){
 o.removeFromParent()
 o.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})
}
function chime(seq,sustain=.8){
 try{
 if(muted)return
 let ctx=stampSound??=new AudioContext()
 ctx.resume()
 seq.forEach((key,j)=>{
 let at=ctx.currentTime+.018+j*sustain*.31
 for(let [part,lvl] of [[1,.093],[2,.028],[3.012,.012],[4.16,.009]]){
 let osc=ctx.createOscillator(),env=ctx.createGain()
 osc.frequency.value=key*part
 env.gain.setValueAtTime(.0001,at);env.gain.exponentialRampToValueAtTime(lvl,at+.016);env.gain.exponentialRampToValueAtTime(.0001,at+sustain*1.55)
 osc.connect(env);env.connect(ctx.destination);osc.start(at);osc.stop(at+sustain*1.58)
 }
 })
 }catch{}
}
function burst(x,y,z,n=84,spread=1.9){
 let g=new T.BufferGeometry(),a=[]
 for(let i=0;i<n;i++)a.push(r(-1,1),r(.03,1),r(-1,1))
 attr(g,'position',a,3)
 let t0=time.value
 let m=new T.Points(g,new T.ShaderMaterial({uniforms:{age:{value:0},radius:{value:spread}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
 uniform float age,radius;varying float weight;void main(){
 float t=age;vec3 p=position*radius*(1.-exp(-t*1.51));p.y+=t*(1.87-t*.42);weight=(1.-smoothstep(.21,3.2,t))*(.6+.4*sin(t*8.+position.x*100.));
 vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(438./-q.z,2.,74.);gl_Position=projectionMatrix*q;}`,fragmentShader:`
 varying float weight;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float k=exp(-d*10.)+pow(max(0.,1.-abs(p.x*p.y)*82.),3.)*max(0.,1.-d*2.);gl_FragColor=vec4(1.,.74,.18,k*weight);}`}))
 m.position.set(x,y,z);m.frustumCulled=false;scene.add(m)
 moving.push(t=>{if(t-t0>3.25){remove(m);return false}m.material.uniforms.age.value=t-t0;return true})
}
let stampSound,muted=false
function bells(){chime([392,294,392,523],1.85);toast(place===7?'钟声越过了树梢':'钟声在长廊里回响')}
function gate(){
 if(opened){change(4);return}
 opened=true;const latch=actions.find(a=>a.id==='gate');latch.text=latch.el.title='走进黑森林'
 chime([147,196,293,392],1.23);toast('铁闸升起了，走进光圈就能去黑森林')
}
function snowfall(){storm=time.value+12;chime([880,659,587,440]);toast('雪下大了')}
function fireflies(){for(let j of [-1,0,1])burst(j*2.95,.86,-3+j*1.5,96,2.45);chime([523,659,784,988])}
function wish(){burst(0,1.8,-3.8,148);chime([392,494,587,784]);toast('许个愿吧')}
function tailor(){visit(1);chime([587,659,784]);toast('走近服装店的橱窗')}
function adopt(){visit(2);chime([784,659,587]);toast('小猫在门口等你')}
const shots=__SHOTS__
const slug=['square','hall','street','snow','forest','meadow','lake','outpost','academy']
const book=$('dialog'),pages=$('#pages')
const player='https://www.bilibili.com/read/cv124329',historyPage='https://zh.moegirl.org.cn/摩尔庄园/世界观'
const guide=[
 ['喷泉边等你','走到喷泉前，抬头就能望到城堡。那时约人见面，常常得先问一句「你在哪个服务器？」再说好在什么地方等。','点喷泉许愿，绕过池畔，走进钟楼下的光圈到大厅。','2008 年城堡影像','https://www.bilibili.com/video/BV1xW411F765/',1],
 ['从红毯走过','老影像里的大厅，红毯从黑白格的地面上一路铺开。这里的彩窗、长廊和书架是重新建造的，留了一条能独自走到尽头的路。','轻点彩窗下方听钟声，转身沿着红毯走进光圈，回到广场。','2009 年大厅影像','https://www.bilibili.com/video/BV1i8411P7cu/',0],
 ['橱窗里的星期五','在早年的淘淘乐街，买衣服和去宠物店看拉姆，是两趟可以顺路办完的事。逛到橱窗前，会想起攒了好久的摩尔豆。','点正中的服装店或右边的宠物小铺，凑近看看橱窗。当前可逛街景，尚未开放店内。','2009 年 3 月街景','https://www.bilibili.com/video/BV1bK41117fb/',3],
 ['山顶的白雪','想起摩尔拉雅雪山，也许会先想起滑雪时从身边飞过去的树。这里把镜头留在雪松之间，能绕到小屋背光的一面。','点雪人的帽子，让雪下大一点。','早期地图回顾','https://www.taptap.cn/moment/152513051701022273',7],
 ['雾里是谁的脸','一位老玩家记得，过桥时雾里有一张张脸，后来才知道那是果实。林子里还有会发亮的萤火草。更早的故事里，这片森林曾是摩尔和拉姆的家。','点左边发光的种荚唤醒萤火，选「林间花灯」看石门后的水花。回到步道走进光圈，就能去湖边。','黑森林探险回忆',player,6],
 ['再走一次花径','沿着坡上的小路，往左能看见花藤拱门，往右是小屋。熟悉的四个视角还在。靠近拱门，能看见花朵间的空隙，也能从花丛之间望见屋顶。','走入花门下的光圈去前哨站，小屋通往学院，路牌通往湖边。','花海影像资料','https://www.bilibili.com/video/BV1YnLP6uE64/',7],
 ['从森林到湖边','故事里，摩尔原来住在黑森林的地洞里，拉姆住在大榕树上。一场大火毁了家园。幸存者逃出森林，到神秘湖畔重新安了家。','沿栈桥看帆船倒影，点帆船重读往事。选「湖岸俯瞰」看港湾全景，或换到「云水归帆」看群山。','世界观资料整理',historyPage,5],
 ['铁闸打开的暑假','2009 年暑假，一位玩家记得自己还在做见习骑士的训练，搬着沙袋，等着通往黑森林的铁闸打开。等真能进去了，听见林子里的音乐，脚步反倒慢了下来。','走近右侧铁闸，等它升起后踏进光圈，穿过门洞去黑森林。左边的塔钟也能敲响。','玩家回忆 · 2009 年暑假',player,4],
 ['九月，开学了','一张老截图里，彩旗下面拉着一条横幅，上面写着「2008年9月拉姆学院开学啦！」。那时带拉姆来上课，选好课程，就开始盼着它学成回家。','点风车让叶片转快，点蓝色星球，看一阵星光散开。','开学画面 · 玩家存档','https://www.zhihu.com/question/376670442/answer/1055191482',5]
]
function display(html){
 keys={};joy=[0,0];clearGesture();$('#tip').hidden=true
 pages.innerHTML=html
 for(let b of pages.querySelectorAll('[data-scene]'))b.onclick=()=>change(+b.dataset.scene)
 for(let b of pages.querySelectorAll('[data-air]'))b.onclick=()=>chooseAir(+b.dataset.air)
 if(!book.open)book.showModal()
 book.scrollTop=0
}
function chart(){
 display('<h2 id="heading">想去哪儿？</h2><div id="grid">'+[7,8,5,4,6,0,1,2,3].map(i=>'<button data-scene="'+i+'" class="'+(place===i?'here':'')+'"><img src="'+shots[i]+'" alt="">'+names[i]+'</button>').join('')+'</div><div id="air" role="group" aria-label="环境细节"><span>环境细节</span>'+airModes.map((s,j)=>'<button data-air="'+j+'" aria-pressed="'+(j===airMode)+'">'+s+'</button>').join('')+'</div><div id="score"><span></span><button id="chooseAudio">本地换曲</button><button id="clearAudio">恢复配乐</button></div><div class="note">走进光圈换景，点星光互动，靠近邻居读对白。滚轮或双指缩放，点下方地名复位。点时段图标或按 T 换时辰。<br>非官方原创漫游 · 本地音频只在当前页面使用</div>')
 // A file name is arbitrary text. Never interpolate it into page markup.
 const labelMusic=()=>{
  if(!book.open||!$('#score'))return
  $('#score span').textContent='♫　'+sound.title()
  $('#clearAudio').hidden=!sound.hasLocal()
  for(const cell of pages.querySelectorAll('#grid [data-scene]')){
   const i=+cell.dataset.scene
   cell.title=names[i]+' · '+sound.title(i)+(sound.hasLocal(i)?'（本地）':'')
  }
 }
 labelMusic()
 $('#chooseAudio').onclick=()=>{book.close();choose.click()}
 $('#clearAudio').onclick=async()=>{await toggle(null,true);labelMusic()}
}
function memory(){
 const [name,body,hint,ref,url,next]=guide[place]
 const note=place===7?'可在<a target="_blank" rel="noopener noreferrer" href="https://www.07073.com/webgame/communities-develop/moerzhuangyuan/xinde/273567.html">2009 年带批注的截图 ↗</a>里看到浅石墙和消息板。未见完整全景，塔楼、营帐和桥为本项目设计。':place===8?'开学年月来自截图。星球、课桌和教学楼为原创设计。':'文字综合旧影像、玩家回忆与游览随笔。画面为非官方原创三维场景。'
 display('<div id="book"><h2 id="heading">'+name+'</h2><img src="'+shots[place]+'" alt=""><p>'+body+'</p><div>'+hint+'</div><div class="note">'+note+' <a href="'+url+'" target="_blank" rel="noopener noreferrer">'+ref+' ↗</a></div><div id="turn"><button id="resume">继续漫步</button><button data-scene="'+next+'">去'+names[next]+' →</button></div></div>')
 if(residents.length){
  const who=residents[0],quote=document.createElement('blockquote'),name=document.createElement('strong')
  name.textContent=who.name
  quote.append(name,document.createTextNode(who.line))
  $('#book .note').before(quote)
 }
 $('#resume').onclick=()=>book.close()
}
$('#close').onclick=()=>book.close()
book.onclick=e=>{if(e.target!==book)return
 const r=book.getBoundingClientRect()
 if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)book.close()}
$('#read').onclick=memory;$('#chart').onclick=chart
const ray=new T.Raycaster(),tip=$('#tip')
function hit(e){
 if(lensMode!=='walk'||flight||!active||book.open||transition)return
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
 let best=1,found
 for(let a of actions){
 if(!a.visible)continue
 let score=ray.ray.distanceToPoint(a.at)/min(a.reach,camera.position.distanceTo(a.at)*.43)
 if(score<best){best=score;found=a}
 }
 return found
}
function hover(e){
 const a=drag?null:hit(e)
 canvas.style.cursor=drag?'grabbing':a?'pointer':'grab'
 tip.hidden=!a
 if(a){tip.textContent=a.text;tip.style.left=clamp(e.clientX,70,innerWidth-70)+'px';tip.style.top=max(e.clientY,60)+'px'}
}
const projected=v()
function glints(){
 const points=$('#points')
 points.hidden=auto||!!flight||lensMode!=='walk'
 if(points.hidden)return
 for(let a of actions){
 projected.copy(a.at).project(camera)
 const {x,y,z}=projected
 a.visible=z>0&&z<1&&abs(x)<1.06&&abs(y)<1.06
 a.el.hidden=!a.visible
 if(a.visible){a.el.style.left=(50+50*x)+'%';a.el.style.top=(50-50*y)+'%'}
 }
}
