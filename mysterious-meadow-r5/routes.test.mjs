import {makeLandmarks} from './landmarks.mjs';
import {makeTerrain,trailX} from './terrain.mjs';
import {gardenPlanner,viewsFor,guidedRoute} from './navigation.mjs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const T=createRequire(import.meta.url)('three');
const t=makeTerrain(T),l=makeLandmarks(T,t.heightAt);
const nav=gardenPlanner(t,l),g=viewsFor(nav);
const views=[[trailX(11),11],g.arch.stop,g.cottage.stop,g.bloom.stop,[-8.3,-5.6],[13.17,-18.08]];
let count=0,slopes=0,guided=0,steepSpot=null;
for(const origin of views){
 assert(nav.valid(origin),'inaccessible stop '+origin);assert(Number.isFinite(t.heightAt(...origin)));
 for(let x=nav.area[0]+.12;x<nav.area[1];x+=.84)for(let z=nav.area[2]+.27;z<nav.area[3];z+=.82){
   let p=[x,z];if(!nav.valid(p))continue;
   assert(Number.isFinite(t.heightAt(...p)));
   const steps=nav.route(origin,p);assert(steps,x+','+z);
   let s=origin;for(const q of steps){assert(nav.clear(s,q));s=q;}
   assert.deepEqual(s,p);count++;
 }
 for(const [id,v] of Object.entries(g)){
   const path=guidedRoute(nav,origin,v.stop,id,trailX);
   assert(path);
   let prev=origin;
   for(const next of path){
     assert(nav.clear(prev,next));
     const delta=[next[0]-prev[0],next[1]-prev[1]],dist=Math.hypot(...delta);
     if(!dist)continue;
     let h=t.heightAt(...prev);const steps=Math.ceil(dist/.11);
     for(let k=1;k<=steps;k++){
       const x=prev[0]+delta[0]*k/steps,z=prev[1]+delta[1]*k/steps;
       const y=t.heightAt(x,z),degree=Math.atan(Math.abs(y-h)*steps/dist)*180/Math.PI;
       assert(nav.valid([x,z])&&Number.isFinite(y));
       if(degree>slopes){slopes=degree;steepSpot=[x,z];}
       h=y;
     }
     prev=next;
   }
   assert.deepEqual(v.stop,prev);guided++;
 }
}
assert(nav.clear([-8.3,1],[-8.3,-5.4]));
console.log('Verified',count,'walkable grid paths,',nav.blocks.length,'obstacles, arch passage,',guided,'guided routes, peak incline',slopes,'at',steepSpot);
