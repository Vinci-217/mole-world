// Browser-local, explicit opt-in. Store an independent Blob, not a path to a
// user's device. No microphone, filesystem handles, remote requests or upload.
// A different preview on the same origin gets its own library, not a claim of
// security isolation: any script from the same origin can in principle read it.
const area=location.protocol==='file:'?'offline':location.pathname.replace(/\/index\.html$/,'/')
const dbName='mole-world:tracks:v1:'+area
const table='tracks'
const open=()=>new Promise((resolve,reject)=>{
 const ticket=indexedDB.open(dbName,1)
 let abandoned=false
 const fail=()=>{abandoned=true;reject(new Error('Browser storage unavailable'))}
 ticket.onblocked=fail
 ticket.onerror=fail
 ticket.onupgradeneeded=()=>{ticket.result.createObjectStore(table)}
 ticket.onsuccess=()=>{
  if(abandoned)return ticket.result.close()
  resolve(ticket.result)
 }
})
async function transaction(mode,act){
 const db=await open()
 try{
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction(table,mode)
   let req
   tx.oncomplete=()=>resolve(req?.result)
   tx.onabort=()=>reject(tx.error||new Error('Local storage transaction failed'))
   // A synchronous exception (e.g. a Blob clone failure on a particular
   // browser) must also roll back the earlier rows in this batch.
   try{req=act(tx.objectStore(table))}catch(error){tx.abort();reject(error)}
  })
 }finally{db.close()}
}
export async function loadTracks(){
 // Do not create an empty database on browsers that can check its existence.
 if(indexedDB.databases){
  const names=await indexedDB.databases().catch(()=>null)
  if(names&&!names.some(d=>d.name===dbName))return []
 }
 const rows=await transaction('readonly',store=>store.getAll())
 const tracks=[]
 for(const r of rows){
  if(!r||typeof r.name!=='string'||!(r.blob instanceof Blob)||!r.blob.size)continue
  tracks.push([r.zone,new File([r.blob],r.name,{type:r.blob.type})])
 }
 return tracks
}
export async function keepTracks(tracks){
 const rows=[]
 for(const [zone,file] of tracks){
  // Copy only after an explicit save. A file-backed Blob can disappear if the
  // original is moved, and promises can't be awaited inside an IDB write tx.
  const blob=new Blob([await file.arrayBuffer()],{type:file.type})
  rows.push({zone,name:file.name,blob})
 }
 await transaction('readwrite',store=>{for(const row of rows)store.put(row,row.zone)})
}
export const forgetTrack=zone=>transaction('readwrite',store=>store.delete(zone))
