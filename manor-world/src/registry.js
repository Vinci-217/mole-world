// Do not turn URL parameters into module paths. Add handmade rooms here,
// with identities and an authored destination pose for each one-way edge.
import {court} from './court.js'
import {river} from './neighbor-river.js'
import {market} from './neighbor-market.js'

export const rooms=Object.freeze({
 court:{id:'court',title:'风铃城庭',make:court,art:'bell',tone:0xffdc77,edges:{river:'gate',market:'gate'}},
 river:{id:'river',title:'麦穗河湾',make:river,art:'wheel',tone:0x6be9f4,edges:{court:'fork'}},
 market:{id:'market',title:'橙灯集市',make:market,art:'lamp',tone:0xff9941,edges:{court:'fork'}}
})
export const home='court'
export function lookup(key){
 return Object.hasOwn(rooms,key)?rooms[key]:rooms[home]
}
export function createPlace(key){
 const room=lookup(key)
 const place=room.make()
 if(!place || room.id!==place.id || room.title!==place.name)throw new Error('Place registration mismatch: '+key)
 if(!place.shots?.gate || !place.ribbon?.length)throw new Error('Missing arrival pose: '+key)
 const exits=new Set()
 for(const q of place.portals){
  const to=lookup(q.target)
  if(!Object.hasOwn(room.edges,q.target) || to.id!==q.target || !Object.hasOwn(to.edges,key) || exits.has(q.target))throw new Error('Broken world link: '+key)
  exits.add(q.target)
  q.label=to.title
  q.color=to.tone
  q.landAt=room.edges[q.target]
 }
 if(exits.size!==Object.keys(room.edges).length)throw new Error('Missing exit: '+key)
 place.hub=room.id===home
 return place
}
