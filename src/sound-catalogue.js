// Player archives (not official metadata). The p numbers are playlist
// positions, not soundtrack IDs. Only a user click opens any of these links.
const first=(p)=>'https://www.bilibili.com/video/BV1Qs411g7m5/?p='+p
const other=(p)=>'https://www.bilibili.com/video/BV13o4y197Rx/?p='+p
export const chartURL='https://home.gamer.com.tw/artwork.php?sn=6064161'
export const meadowURL='https://downloads.khinsider.com/game-soundtracks/album/moles-world-online-gamerip-2008/139.mp3'
// 'auto' is a conservative suggestion, never a claim about file contents.
// In particular 084 is shared, and the forest contains several distinct areas.
export const catalogue=[
 {name:'愛心廣場',note:'有与城堡、商街共用曲目的版本',links:[['广场',first(72)]]},
 {name:'城堡大廳',note:'BGM_002',auto:'002',links:[['大厅',other(8)]]},
 {name:'淘淘樂街',note:'BGM_001g / 084',auto:'001g',links:[['商街合辑',first(72)]]},
 {name:'摩爾拉雅雪山',note:'山顶 003 / 山脚 084',auto:'003',links:[['山顶',first(8)],['山脚',first(9)]]},
 {name:'黑森林',note:'荆棘丛林 073 / 千年榕树 077',links:[['荆棘丛林',other(91)]]},
 {name:'神秘花海',note:'BGM_131',auto:'131',links:[['花海',first(27)]]},
 {name:'神秘湖',note:'BGM_017b',auto:'017b',links:[['湖畔',first(25)]]},
 {name:'前哨站',note:'BGM_012',auto:'012',links:[['哨站',first(22)]]},
 {name:'拉姆學院',note:'BGM_008',auto:'008',links:[['学院',first(69)]]}
]
export function suggestions(files,names){
 const bins=catalogue.map(()=>[])
 files.forEach(({name},n)=>{
  const stem=name.normalize('NFKC').replace(/\.[^.]+$/,'').trim().toLowerCase()
  const id=stem.match(/^bgm[ _-]?(\d{3}[a-z]?)$/)?.[1]
  const i=catalogue.findIndex((row,i)=>stem===names[i]||stem===row.name||(id&&id===row.auto))
  if(i>=0)bins[i].push(n)
 })
 // Multiple candidate files for the same place? Let the listener choose.
 return bins.map(matches=>matches.length===1?matches[0]:-1)
}
