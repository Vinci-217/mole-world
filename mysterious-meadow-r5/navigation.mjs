// Tangential waypoint graph over padded circles (the walking body has radius r).
// Dijkstra is only needed when straight-line traversal is obstructed.
const d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const bound=(a,b,c)=>Math.max(b,Math.min(c,a));
export function planner({bounds,obstacles}, r=.32) {
  const [x0,x1,z0,z1]=bounds, area=[x0+r,x1-r,z0+r,z1-r];
  const blocks=obstacles.map(({x,z,r:rad})=>[x,z,Math.max(0,rad)+r]).filter(b=>b.every(Number.isFinite));
  function valid(p){
    if(!p||p[0]<area[0]||p[0]>area[1]||p[1]<area[2]||p[1]>area[3]||!p.every(Number.isFinite))return false;
    for(const [x,z,s] of blocks)if((x-p[0])**2+(z-p[1])**2<s*s)return false;
    return true;
  }
  function clear(p,q) {
    if(!valid(p)||!valid(q))return false;
    const dx=q[0]-p[0],dz=q[1]-p[1],l2=dx*dx+dz*dz;
    if(!l2)return true;
    for(const [x,z,s] of blocks){
      const t=bound(((x-p[0])*dx+(z-p[1])*dz)/l2,0,1);
      if((p[0]+t*dx-x)**2+(p[1]+t*dz-z)**2<s*s)return false;
    }
    return true;
  }
  const vertices=[],edges=[];
  function build(){
    for(const [x,z,s] of blocks){
      const n=s>2?14:10, rr=s/Math.cos(Math.PI/n)+.015;
      for(let i=0;i<n;i++){
        const a=2*Math.PI*i/n, p=[x+Math.cos(a)*rr,z+Math.sin(a)*rr];
        if(valid(p))vertices.push(p);
      }
    }
    for(let i=0;i<vertices.length;i++){
      const nearby=edges[i]=[],p=vertices[i];
      for(let j=0;j<i;j++)if(clear(p,vertices[j])){
        const v=d(p,vertices[j]);nearby.push([j,v]);edges[j].push([i,v]);
      }
    }
  }
  function route(start,end){
    if(!valid(start)||!valid(end))return null;
    if(clear(start,end))return [end];
    if(!edges.length)build();
    const costs=vertices.map(q=>clear(start,q)?d(start,q):Infinity);
    const from=vertices.map(()=>-1),visited=new Set(); let last=-1,best=Infinity;
    for(;;){
      let pick=-1,min=best;
      for(let i=0;i<vertices.length;i++)if(!visited.has(i)&&costs[i]<min){pick=i;min=costs[i];}
      if(pick<0)break;
      visited.add(pick);
      const p=vertices[pick],cost=min+d(p,end);
      if(cost<best&&clear(p,end)){last=pick;best=cost;}
      for(const [i,l] of edges[pick])if(costs[i]>min+l){costs[i]=min+l;from[i]=pick;}
    }
    if(last<0)return null;
    const path=[end];for(let i=last;i>=0;i=from[i])path.unshift(vertices[i]);
    return path;
  }
  function nearest(p) {
    let a=bound(p[0],area[0],area[1]), b=bound(p[1],area[2],area[3]);
    if(valid([a,b]))return [a,b];
    let best=null, distance=Infinity;
    for(const [x,z,s] of blocks){
      if((x-a)**2+(z-b)**2>(s+1.2)**2)continue;
      let angle=Math.atan2(b-z,a-x);
      for(let i=0;i<24;i++){
        let theta=angle+i*Math.PI/12,q=[x+(s+.035)*Math.cos(theta),z+(s+.035)*Math.sin(theta)];
        if(valid(q)&&distance>d(p,q)){best=q;distance=d(p,q);}
      }
    }
    return best;
  }
  return {valid,clear,route,area,blocks,nearest};
}
// Local metres. Structural pockets are defined alongside the meshes in
// landmarks.mjs: this runner never reuses the old house's footprint.
export const perimeter=[-25,26,-26,19];
export function gardenPlanner(terrain,landmarks){
  return planner({bounds:perimeter,obstacles:[...terrain.obstacles,...landmarks.obstacles]});
}
// Framing stops are deliberately set back from the object's footprint.
// The eye offset of 1.59 m is added separately by the walk camera.
export function viewsFor(nav){
  const views={
    arch:{label:'花拱',stop:[-6.86,6.14],focus:[-8.3,2.89,-2.9],lens:61,lift:.18},
    cottage:{label:'小屋',stop:[11.54,-11.68],focus:[13.75,2.28,-20.46],lens:57,lift:.44},
    bloom:{label:'大花',stop:[7.38,17.14],focus:[9.65,1.85,11],lens:61,lift:3.53}
  };
  for(const view of Object.values(views))view.stop=nav.nearest(view.stop);
  return views;
}
// Walk the meadow rather than an implausible beeline up the hillside.
// Guide points live in world space. Obstacle checks are repeated after all
// sampling; if a guide path is impossible, fall back to the safe shortest path.
export function guidedRoute(nav,from,goal,id,trailX){
  const straight=nav.route(from,goal);
  if(!straight||!id||d(from,goal)<7)return straight;
  const guides=[];
  const at=(x,z)=>{const p=nav.nearest([x,z]);if(p&&d(from,p)>1.05&&d(goal,p)>1.16)guides.push(p);};
  if(id==='cottage'&&from[1]>-6&&from[0]<15){
    const zstart=Math.min(from[1]-4,7.5);
    for(let z=zstart;z>goal[1]+1.45;z-=1.32){
      const progress=(from[1]-z)/(from[1]-goal[1]);
      const enter=bound(progress*2.75,0,1),exit=bound((1-progress)*4.3,0,1);
      let x=from[0]+progress*(goal[0]-from[0]);
      x+=(trailX(z)-x)*enter*exit;
      at(x,z);
    }
  }else if(id==='arch'&&from[1]<-6&&from[0]>1){
    at(4.28,-5.4);at(1.27,-.72);at(.01,2.19);at(-1.45,4.78);at(-3.45,6.06);
  }else if(id==='bloom'&&from[1]<-6&&from[0]>1){
    for(let z=Math.max(from[1]+3.5,-12);z<8;z+=1.72)at(trailX(z),z);
    at(3.94,9.83);at(4.26,13.65);
  }
  if(!guides.length)return straight;
  let prev=from,path=[];
  for(const g of [...guides,goal]){
    const leg=nav.route(prev,g);
    if(!leg)return straight;
    path.push(...leg);prev=g;
  }
  const length=points=>points.reduce((a,p,i)=>a+d(i===0?from:points[i-1],p),0);
  return length(path)<length(straight)*1.55?path:straight;
}
export function lookAhead(start,points,metres){
  let prev=start;
  for(const p of points){
    const len=d(p,prev);
    if(len>metres){
      const t=metres/len;
      return [prev[0]+(p[0]-prev[0])*t,prev[1]+(p[1]-prev[1])*t];
    }
    prev=p;metres-=len;
  }
  return prev;
}
