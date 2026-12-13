// Independent geometry QA for the last metres of the two walk routes.
// Navigation's circle checks alone do not see stray or detached polygons.
// Sweep a 64 cm shoulder corridor 0.50...1.83 m above the ground and a
// narrow solids-only 0.24...1.83 m column through each route. Sample the
// real terrain height at 3 cm intervals; intersect world-space triangles
// rather than collision proxies. This test covers static mesh poses only.
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const T=createRequire(import.meta.url)('three');
const src=path.resolve(process.argv[2]||'.');
const from=s=>import(pathToFileURL(path.join(src,s)));
const {makeTerrain}=await from('terrain.mjs'), {makeLandmarks}=await from('landmarks.mjs'), {gardenPlanner,viewsFor}=await from('navigation.mjs');
const terrain=makeTerrain(T), marks=makeLandmarks(T,terrain.heightAt), nav=gardenPlanner(terrain,marks), views=viewsFor(nav);
const meshes=[],solid=new Set(),stats={};
for(const group of [terrain.root,marks.root]){
 group.updateMatrixWorld(true);
 group.traverse(o=>{
  if(!o.isMesh)return;
  meshes.push(o); if(group===marks.root)solid.add(o);
  const geo=o.geometry,attrs=geo.attributes;
  for(const [n,a] of Object.entries(attrs)){
   assert(a.count===attrs.position.count,o.name+' mismatched '+n);
   assert(a.array.every(Number.isFinite),o.name+' bad '+n);
  }
  assert(geo.index.array.every(i=>i>=0 && i<attrs.position.count));
  stats[o.name]=geo.index.count/3;
 });
}
const result={sha256:createHash('sha256').update(fs.readFileSync(path.join(src,'index.html'))).digest('hex'),meshFaces:stats,routes:[]};
for(const [id,end] of [['arch',-5.5],['cottage',-18.215]]){
 const {stop:[x0,z0],focus:[xf,,zf]}=views[id];
 const d=Math.hypot(xf-x0,zf-z0),dx=(xf-x0)/d,dz=(zf-z0)/d;
 const len=(end-z0)/dz;
 const pathPoint=s=>[x0+s*dx,z0+s*dz];
 assert(nav.clear(pathPoint(0),pathPoint(len)),id+' failed actual W corridor check');
 const n=Math.ceil(len/.03),pad=len/n;
 const record={id,from:pathPoint(0),until:pathPoint(len),length:len,sections:n,hard:[],soft:[]};
 for(const [tol,bottom,report] of [[.32,.50,record.soft],[.20,.24,record.hard]]){
  const boxes=Array.from({length:n},(_,k)=>{
   const h=terrain.heightAt(...pathPoint((k+.5)*pad));
   return new T.Box3(new T.Vector3(-tol,h+bottom,k*pad),new T.Vector3(tol,h+1.83,(k+1)*pad));
  });
  for(const mesh of meshes){
   if(bottom<.5&&!solid.has(mesh))continue;
   const {attributes:{position},index:{array:indices}}=mesh.geometry,M=mesh.matrixWorld;
   const pts=Array.from({length:position.count},(_,i)=>{
    const v=new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(M),x=v.x-x0,z=v.z-z0;
    return v.set(-x*dz+z*dx,v.y,x*dx+z*dz);
   });
   const tri=new T.Triangle();
   for(let i=0;i<indices.length;i+=3){
    const a=pts[indices[i]],b=pts[indices[i+1]],c=pts[indices[i+2]];
    if(Math.min(a.x,b.x,c.x)>tol||Math.max(a.x,b.x,c.x)<-tol)continue;
    const min=Math.max(0,Math.floor(Math.min(a.z,b.z,c.z)/pad)),max=Math.min(n-1,Math.floor(Math.max(a.z,b.z,c.z)/pad));
    if(max<min)continue;
    tri.set(a,b,c);
    for(let k=min;k<=max;k++)if(boxes[k].intersectsTriangle(tri)){
      const p=pathPoint((k+.5)*pad);
      report.push({object:mesh.name,where:p,maxHeight:Math.max(a.y,b.y,c.y)-terrain.heightAt(...p)});
      break;
    }
   }
  }
 }
 result.routes.push(record);
}
console.log(JSON.stringify(result,null,2));
// Soft wildflowers may brush the leg. Keep *all* >50 cm contacts
// in the report, and reject anything hard or approaching the waist.
assert(result.routes.every(r=>!r.hard.length&&r.soft.every(t=>t.maxHeight<.8&&/花|草|叶/.test(t.object))),'Possible protrusion in body corridor; inspect JSON');
