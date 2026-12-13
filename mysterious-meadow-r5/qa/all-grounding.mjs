// Disjoint-set groups of actual mesh triangles. Union tri pairs with an
// intersecting edge or vertex-face distance below tolerance. Submerged or
// nearby vertices seed the ground-connected group. Nested surfaces and
// animation deformation are not detected. Doorstep filters by its local box.
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const T=createRequire(import.meta.url)('three');
const src=path.resolve(process.argv[2]||'.');
const from=s=>import(pathToFileURL(path.join(src,s)));
const {makeTerrain}=await from('terrain.mjs'),{makeLandmarks}=await from('landmarks.mjs');
const terrain=makeTerrain(T),marks=makeLandmarks(T,terrain.heightAt);
const root=process.argv[3]==='cottage'?terrain.root:marks.root,re=process.argv[3]==='cottage'?new RegExp(process.argv[5]||'繁花'):/Bower/;
root.updateMatrixWorld(true);
const m=root.children.find(e=>re.test(e.name)),p=m.geometry.attributes.position,idx=m.geometry.index.array;
const points=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld)),dsu=Int32Array.from({length:p.count+1},(_,i)=>i),ground=p.count;
function find(i){while(dsu[i]!==i)i=dsu[i]=dsu[dsu[i]];return i;}
function join(i,j){i=find(i);j=find(j);if(i!==j)dsu[j]=i;}
const groups=new Map(),triangles=[],epsilon=Number(process.argv[4]||.025),perCell=.29,vec=new T.Vector3(),ray=new T.Ray(),cross=new T.Vector3();
for(let i=0;i<idx.length;i+=3){
 const source=idx[i],b=idx[i+1],c=idx[i+2],a=points[source];

 join(source,b);join(source,c);
 if([source,b,c].some(j=>points[j].y-terrain.heightAt(points[j].x,points[j].z)<epsilon))join(ground,source);
 const tr=new T.Triangle(a,points[b],points[c]),box=new T.Box3().setFromPoints([a,points[b],points[c]]);
 triangles.push({source,tr,box});
}
function touch(a,b){
 const vs=[a.a,a.b,a.c];
 for(let i=0;i<3;i++){
   b.closestPointToPoint(vs[i],vec);
   if(vec.distanceToSquared(vs[i])<epsilon*epsilon)return true;
   ray.origin.copy(vs[i]);ray.direction.subVectors(vs[(i+1)%3],vs[i]);
   const len=ray.direction.length();if(len<1e-9)continue;
   ray.direction.normalize();
   const q=ray.intersectTriangle(b.a,b.b,b.c,false,cross);
   if(q&&q.distanceTo(vs[i])<=len)return true;
 }
 return false;
}
let tests=0;
for(let axis=0;axis<1;axis++){
 const grid=new Map();
 for(const {tr,source,box} of triangles){
  const a=box.clone().expandByScalar(epsilon),lo=a.min.clone().divideScalar(perCell).floor(),hi=a.max.clone().divideScalar(perCell).floor();
  for(let i=lo.x;i<=hi.x;i++)for(let j=lo.y;j<=hi.y;j++)for(let k=lo.z;k<=hi.z;k++){
   const key=(i*4096+j)*4096+k;
   let cells=grid.get(key);if(!cells)grid.set(key,cells=[]); 
   for(const pair of cells){
    if(find(source)===find(pair.source)||!a.intersectsBox(pair.box))continue;
    tests++;
    if(touch(tr,pair.tr)||touch(pair.tr,tr))join(source,pair.source);
   }
   cells.push({tr,source,box});
  }
 }
}
for(const {tr,source,box} of triangles){
 const own=find(source);if(own===find(ground))continue;
 const g=groups.get(own)||{area:0,n:0,box:new T.Box3()};
 g.area+=tr.getArea();g.n++;g.box.union(box);groups.set(own,g);
}
console.log('mesh',m.name,'tris',triangles.length,'tests',tests,'loose groups',groups.size,'tolerance',epsilon);
const eligible=[...groups.values()];console.log('eligible',eligible.length); const largest=eligible.sort((a,b)=>b.area-a.area).slice(0,12);
for(const g of largest)console.log(Math.round(g.area*1e4)+'cm2',g.n,g.box.min.toArray().map(v=>v.toFixed(2)).join('/'),g.box.max.toArray().map(v=>v.toFixed(2)).join('/'))

if(eligible.length)process.exitCode=1;
