import assert from 'node:assert/strict';
import {planner} from './navigation.mjs';
const nav=planner({bounds:[-24,24,-18,20],obstacles:[{x:10,z:-12,r:3.3},{x:-13.8,z:-2,r:1},{x:-6.2,z:-2,r:.96},{x:9,z:-10,r:1.21}]});
assert(!nav.valid([10,-12]));assert(!nav.valid([24,2]));
assert(!nav.clear([9,-5],[9,-16]));assert(!nav.route([4,4],[10,-12]));
assert(nav.route([-10,3],[-10,-6]).length===1);
let count=0;
for(const start of [[-10,3],[0,10],[10,-6],[4,-7]]){
  for(let x=-23;x<=23;x+=.72)for(let z=-17;z<=19;z+=.81){
    let target=nav.nearest([x,z]);
    assert(target);
    const steps=nav.route(start,target);
    assert(steps);
    let p=start;for(const q of steps){assert(nav.clear(p,q));p=q;}
    assert.deepEqual(p,target);count++;
  }
}
console.log(count,'sampled paths clear');
