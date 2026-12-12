let bgm,src
export async function sound(file){
 if(file){
  if(bgm)bgm.pause()
  if(src)URL.revokeObjectURL(src)
  src=URL.createObjectURL(file)
  bgm=null
 }
 if(!bgm){bgm=new Audio(src||'data:audio/mpeg;base64,__MUSIC__');bgm.loop=true;bgm.volume=.5}
 if(bgm.paused){await bgm.play();return true}
 bgm.pause();return false
}
