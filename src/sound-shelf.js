import {catalogue,suggestions,chartURL,meadowURL} from './sound-catalogue.js'

// The scene map is already keyboard- and touch-accessible. Keep the music
// controls here, not in another floating bar over the scenery.
const shelfStyle=`
#score{display:block;border-top:1px solid #fff4bf30;padding-top:6px;line-height:1.45}
#score :is(.record,.localNote,.sources,.actions){display:flex;align-items:center;gap:4px 9px;flex-wrap:wrap}
#score :is(.localNote,.sources){color:#e0e8de;margin-top:4px;font-size:12px}
#score .record>span{flex:1 1 154px;font-size:14px}
#score button,#score a{padding:6px 3px;color:var(--gold);letter-spacing:.01em;white-space:nowrap;border:0;text-decoration:underline;text-decoration-color:#e4c27d70;text-underline-offset:4px}
#score button{font-size:13px}
#score .sources>span{min-width:0;flex:1 1 118px;white-space:normal;overflow:visible}
#score .localNote>span{flex:1 1 155px;white-space:normal;overflow-wrap:anywhere}
#score .localNote button,#score #applyMix{background:#ffdf9a;color:#473422;border-radius:20px;padding:7px 12px;text-decoration:none}
#score [hidden]{display:none!important}
#score button:disabled{opacity:.6;cursor:not-allowed}
#score .notice:not(:empty){font-size:13px;color:#fff4ce;margin-top:5px;overflow-wrap:anywhere}
#score .batch{padding:8px 2px 2px}
#score .batch h3{font-weight:500;margin:0 0 6px;font-size:17px}
#score .batch p{font-size:13px;line-height:1.55;letter-spacing:0;color:#e0e8de;margin:5px 0 12px}
#score .batch fieldset{border:none;min-width:0;padding:0;margin:0}
#score .pair{display:grid;grid-template-columns:98px minmax(0,1fr);align-items:center;gap:7px;margin:5px 0}
#score .pair select{font:inherit;font-size:14px;min-width:0;width:100%;max-width:100%;text-overflow:ellipsis;border:1px solid #fff4bf4d;border-radius:7px;color:#fff9e9;background:#29464a;padding:7px}
#score .pair select.filled{background:#fce7ae;color:#43361d}
#score .actions{margin:10px 0}
#score .actions label{display:flex;align-items:center;gap:4px;flex:1 1 130px}
#score .actions input{accent-color:#deaa58;height:16px;width:16px;margin-left:0}
@media(max-width:480px){
 #score .record>span,#score .sources>span{flex-basis:100%;margin:2px 0 0}
 #score .record {gap:0 10px}
 #score button,#score a{padding:7px 1px}
 #score .sources{gap:0 10px}
 #score .pair{grid-template-columns:86px minmax(0,1fr);gap:4px}
 #score .pair select{font-size:16px}
}
@media(pointer:coarse){#score :is(button,a){min-height:36px;display:inline-flex;align-items:center}}
`

function outLink(caption,url){
 const a=document.createElement('a')
 a.href=url;a.target='_blank';a.rel='noopener noreferrer'
 a.textContent=caption+' ↗';a.title='打开外部资料 · '+caption
 return a
}
export function mountShelf(sound,{panel,names,choose,toggle,book}){
 const $=selector=>panel.querySelector(selector)
 const id=sound.state().zone,row=catalogue[id]
 panel.setAttribute('role','group');panel.setAttribute('aria-label',names[id]+'配乐')
 panel.innerHTML=`<style>${shelfStyle}</style>
 <div class="record">
  <span id="nowTrack"></span>
  <button id="playAudio"></button>
  <button id="chooseAudio">本地换曲</button>
  <button id="batchAudio">批量配曲</button>
  <button id="clearAudio" title="清除本地点的本机副本，恢复内置原创配乐" hidden>恢复配乐</button>
 </div>
 <div class="localNote" hidden><span></span><button id="rememberAudio">存到本机</button></div>
 <div class="sources"><span></span></div>
 <div role="status" class="notice" aria-live="polite"></div>
 <input type="file" multiple hidden id="mixFiles" accept="audio/*">
 <div class="batch" hidden></div>`
 const links=$('.sources')
 $('.sources span').textContent='旧版线索 · '+row.note
 for(const [name,url] of row.links)links.append(outLink('试听'+name,url))
 links.append(outLink('玩家对照表',chartURL))
 if(id===5){
  links.append(outLink('花海曲目 139',meadowURL))
  $('.sources span').textContent='BGM_131 · 选 139.mp3 时请手动指给花海'
 }
 const status=msg=>{$('.notice').textContent=msg}
 const update=()=>{
  if(!panel.isConnected||!book.open)return
  const {enabled,source,saved}=sound.state(id),has=sound.hasLocal(id)
  $('#nowTrack').textContent='♫ '+names[id]+' · '+source+' · '+sound.title(id)
  $('#nowTrack').title=$('#nowTrack').textContent
  $('#playAudio').textContent=enabled?'暂停':'播放'
  $('#playAudio').setAttribute('aria-pressed',String(enabled))
  $('#clearAudio').hidden=!(has||saved)
  $('#rememberAudio').hidden=!has||source==='本机已存'
  $('.localNote').hidden=!(has||saved)
  $('.localNote span').textContent=source==='本机已存'?'已保存在此浏览器，恢复配乐时一并删除。':
   saved?'本机另存有「'+saved+'」。保存会覆盖，恢复配乐会删除。':'默认只在本页使用。存到本机后，同站点可以读取。'
  for(const cell of book.querySelectorAll('#grid [data-scene]')){
   const i=+cell.dataset.scene
   cell.title=names[i]+' · '+sound.title(i)+'（'+sound.state(i).source+'）'
  }
 }
 sound.repaint=update;sound.status=status
 book.addEventListener('close',()=>{
  if(sound.repaint===update){sound.repaint=null;sound.status=null}
  // Release temporary File references even if a preview was cancelled with Esc.
  $('.batch').replaceChildren()
 },{once:true})
 $('#playAudio').onclick=()=>toggle()
 $('#chooseAudio').onclick=()=>choose.click()
 $('#clearAudio').onclick=()=>toggle(null,true)
 $('#rememberAudio').onclick=async()=>{
  const b=$('#rememberAudio')
  b.disabled=true
  try{await sound.remember();status('本机已保存，刷新后点播放即可。')}
  catch{status('本机保存失败，仍可在本页听。请检查站点储存权限和剩余空间。')}
  finally{b.disabled=false}
 }
 $('#batchAudio').onclick=()=>$('#mixFiles').click()
 $('#mixFiles').onchange=e=>{
  const files=Array.from(e.target.files);e.target.value=''
  if(!files.length)return
  if(files.length>512){status('请分批选择，每次不超过 512 个文件。');return}
  status('')
  pairFiles(sound,files,names,$('.batch'),status,book,panel)
 }
 update()
}

function pairFiles(sound,files,names,box,status,book,panel){
 const picks=suggestions(files,names)
 box.hidden=false
 box.innerHTML=`<h3 tabindex="-1">为各地选曲</h3>
 <p>按地名或 BGM_131 这类编号预选。目录序号不是曲号，共用曲、重名和没认出的文件请手动选。每首不超过 32 MB。</p>
 <fieldset><div class="pairs"></div><div class="actions">
  <label><input type="checkbox" id="saveMix">同时存到本机</label>
  <button id="cancelMix">取消</button><button id="applyMix"></button>
 </div></fieldset>
 <p>不勾选时只在本页生效。保存会覆盖所选地点的副本，同站点可以读取。</p>
 <div class="notice" role="status" aria-live="polite"></div>`
 const $=selector=>box.querySelector(selector)
 const apply=$('#applyMix')
 const selections=names.map((name,i)=>{
  const tag=document.createElement('label'),select=document.createElement('select')
  tag.className='pair';tag.textContent=name
  select.dataset.mix=String(i)
  select.add(new Option('不变 · '+sound.title(i),'-1'))
  files.forEach((f,n)=>select.add(new Option(f.name,String(n))))
  select.value=String(picks[i])
  tag.append(select);$('.pairs').append(tag)
  return select
 })
 const selected=()=>selections.flatMap((s,i)=>s.value==='-1'?[]:[[i,files[+s.value]]])
 function count(){
  for(const s of selections)s.classList.toggle('filled',s.value!=='-1')
  const n=selected().length
  apply.textContent=n?'应用到 '+n+' 处':'请先选曲';apply.disabled=!n
 }
 for(const s of selections)s.onchange=count
 count()
 $('h3').focus({preventScroll:true})
 box.scrollIntoView({block:'start'})
 const close=()=>{
  box.hidden=true;box.replaceChildren()
  panel.querySelector('#batchAudio').focus({preventScroll:true})
  panel.scrollIntoView({block:'nearest'})
 }
 $('#cancelMix').onclick=close
 apply.onclick=async()=>{
  const pairs=selected(),save=$('#saveMix').checked
  $('fieldset').disabled=true
  const others=[...panel.querySelectorAll('.record button,.localNote button')]
  for(const b of others)b.disabled=true
  const notice=$('.notice')
  try{
   const result=await sound.assign(pairs,save,i=>{notice.textContent='正在检查 · '+names[i]})
   if(!book.open||!panel.isConnected)return
   const {count,bad,stored}=result
   let msg=count?'已为 '+count+' 处换曲。'+(stored?'已存到本机。':save?'本机保存失败，仅本页可用。':'仅本页生效。'):''
   if(bad.length)msg+=bad.map(i=>names[i]).join('、')+'：音频无法解码或过大，保留原曲。'
   status(msg)
   close()
  }catch{notice.textContent='换曲未完成。请检查浏览器音频权限后再试。'}
  finally{
   for(const b of others)b.disabled=false
   if($('fieldset'))$('fieldset').disabled=false
  }
 }
}
