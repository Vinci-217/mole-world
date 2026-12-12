// Shared math, in metres. Every world owns its own shoreline and walking surfaces.
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b))
export const lerp=(a,b,u)=>a+(b-a)*u
export function smooth(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
export function seeded(seed=1){
 let k=seed>>>0
 return ()=>{k|=0;k=k+0x6D2B79F5|0;let t=Math.imul(k^k>>>15,1|k);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
}
