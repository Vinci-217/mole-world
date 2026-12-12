// Run with node audio-checks.js; no browser, network, sound card or extra
// packages are required. The ESM score is the one imported by sound.js.
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const {createHash}=require('node:crypto')
const assert=require('node:assert/strict')
async function run(){
 const module=readFileSync(join(__dirname,'audio-score.js')).toString('base64')
 const {renderZone,zoneTitles}=await import('data:text/javascript;base64,'+module)
 assert.equal(zoneTitles.length,9)
 assert.equal(new Set(zoneTitles).size,9)
 const prints=new Set()
 for(const [i,title] of zoneTitles.entries()){
  const {left,right,rate}=renderZone(i), n=left.length, duration=n/rate
  assert.equal(n,right.length,title+' has mismatched stereo lengths')
  assert(duration>=24&&duration<=70,title+' unexpected loop length')
  let energy=0,side=0,peak=0,jump=0,seam=0,bias=0
  for(const channel of [left,right]){
   seam=Math.max(seam,Math.abs(channel[0]-channel[n-1]))
   for(let j=0;j<n;j++){
    const x=channel[j]
    energy+=x*x
    bias+=x
    peak=Math.max(peak,Math.abs(x))
    if(j)jump=Math.max(jump,Math.abs(x-channel[j-1]))
   }
  }
  for(let j=0;j<n;j++)side+=(left[j]-right[j])**2
  const rms=Math.sqrt(energy/(2*n))
  // NaN or infinite samples cannot pass these bounds.
  assert(peak>.2&&peak<.78,title+' clipped or inaudible')
  assert(rms>.085&&rms<.13,title+' loudness out of range')
  assert(Math.abs(bias)/(2*n)<.005,title+' DC offset')
  assert(side/energy>.006,title+' stereo field has collapsed')
  assert(seam<.04&&seam<=jump,title+' abrupt jump at loop boundary')
  // Compare the same-length opening for all songs, not just the durations.
  const key=createHash('sha256').update(left.subarray(0,rate*4)).digest('hex')
  assert(!prints.has(key),title+' shares a four-second opening')
  prints.add(key)
  console.log(i,title,duration.toFixed(1)+'s','peak',peak.toFixed(3),'RMS',rms.toFixed(3),'seam',seam.toFixed(4))
 }
 console.log('PASS: 9 distinct original stereo cues')
}
run().catch(err=>{console.error(err.message);process.exitCode=1})
