// Nine original arrangements. No recordings or external soundfonts. Pitches are
// scale degrees; '.' sustains, '-' rests, '8' is the octave and 'a' the tenth.
// Each score's last bar leads into its first. All note tails wrap at the seam.
export const zoneTitles = [
 '纸鸢与喷泉', '星窗圆舞曲', '彩线团', '第一趟缆车', '苔灯夜话',
 '小屋门前的风', '鱼鳞上的光', '去森林的信', '课间十分钟'
]

// Keep this function self-contained: it can run in a short-lived offline Worker.
// 24 kHz stereo rendered once per visit (cached), never scheduled per animation frame.
export function renderZone(id) {
 const zone = [
  // tonic (MIDI), tempo, quavers/bar, scale, harmonic rhythm, A / A' / B / return
  [62,104,8,0,'1563412515342615',
   '3.5.6.53 2.5..-21 6.86.53. 3..25.-- 46.8.6.4 3.21.35. 42.46.87 5...--12 '+
   '3.5.8.95 7..25.75 3.57.853 6..58.-- 4.69.864 3..186.3 5.32.1.2 5...--12'],
  [60,76,6,0,'1645251536412545',
   '5.3.12 3..16. 6.8.64 5...72 4..246 5.7.92 8...35 7..-52 '+
   '3.5.7. 8.68.a 9.86.4 5..-31 2.4689 7...52 4.6.43 2...-2'],
  [65,115,8,0,'1625142516364255',
   '35.3-2.1 6..586.- 42.46.42 5.-257.- 35.8-5.3 46.8a.86 4..26.42 7.5.-2.- '+
   '8.35-8.3 6.85.3-1 7.53-7.5 6..35.86 8.46-4.1 2.4.6.89 7.25-7.9 5...-52-'],
  [67,105,6,0,'1451632514564215',
   '31.58. 6..46. 52.75. 3...12 3.68.a 7.53.2 4.26.4 5..-72 '+
   '8.9a8. 6..864 5.72.5 6.3.1. 4.68.6 42.46. 3.21.3 2..-5-'],
  [62,61,6,1,'1471154714361425',
   '1..35. 6...-4 7..52. 3...-- 5.8.53 2...-5 6..48. 7...52 '+
   '3.5.8. 9..864 7.53.2 6...3- 1..35. 4.68.4 2..4.6 5...--'],
  [65,83,6,0,'1645132513564265',
   '3.5.62 3..168 6.5.43 2..-51 3.8.53 7..532 4.26.4 5...12 '+
   '3.58.9 a..753 5..27. 8.6.53 4.68.6 9..642 3.1.6. 5...-2'],
  [60,70,8,0,'1425164526352145',
   '5...3.12 6..8..64 2...4.69 7..5.... 3..58.95 6...3.12 4..68.6. 5...--32 '+
   '2...4.6. 8..a..86 7...5.3. 2.....5- 4...69.4 3..2.1.. 6...4.68 7..52...'],
  [62,99,8,2,'1145714514757125',
   '1.35.3-1 5...3.21 4..66.54 5...-2.5 7.5.2.57 8..535.1 6.84.6.8 5...32.- '+
   '5.88.5.3 6..846.4 7.52.57. 5..-2.35 7...5.72 8..535.1 2.46.4.2 5...-21-'],
  [60,116,8,0,'1425364515432615',
   '135.3-53 46.8.6.- 2.42-4.6 5..-7-52 35.7.5.- 68.a-8.6 4.64-3.1 2..-5--- '+
   '35.8.9.a 7.97-5.2 46.8.64. 3..-5-73 24.6.9.4 3.68-6.3 1.53-2.3 2...-5.-']
 ][id]
 const [tonic,tempo,n,mode,changes,music] = zone
 const scale = [[0,2,4,5,7,9,11],[0,2,3,5,7,9,10],[0,2,4,5,7,9,10]][mode]
 const rate = 24000, tick=30/tempo, length=Math.round(16*n*tick*rate)
 const left=new Float32Array(length),right=new Float32Array(length)
 const hz = k=>440 * 2**((k-69)/12)
 const pitch = d => tonic+12*Math.floor((d-1)/7)+scale[((d-1)%7+7)%7]
 const {PI,sin,exp,abs,min,max,floor,sqrt}=Math, tau=PI*2
 let state=0x7a1c400+id*521
 const rnd=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 const bank={}
 // Small modal instruments, with a different excitation and decay for each.
 // A note is resampled from its central pitch instead of building an oscillator
 // network on the audio thread. The separate attack noises are deterministic.
 function voice(name) {
  if(bank[name])return bank[name]
  const key={felt:64,harp:63,reed:69,flute:72,wood:65,star:76,glock:73,
   velvet:58,pizz:51,cello:48,horn:62,tick:60,brush:60,thump:60}[name]
  const sec=({tick:.13,brush:.17,thump:.32,wood:1.5,pizz:1.8,harp:3.25,
   felt:4.1,star:3.9,glock:3,cello:3.5,velvet:6,flute:5.1,horn:4.7,reed:3.7})[name]
  const a=new Float32Array(Math.ceil(sec*rate)+2)
  const step=tau*hz(key)/rate
  let smooth=0,breath=0,grain=0
  for(let j=0;j<a.length-2;j++){
   const t=j/rate,p=j*step,noise=rnd()*2-1
   smooth+=.26*(noise-smooth);breath+=.55*(smooth-breath)
   grain+=.05*(noise-grain)
   const dry=noise-smooth, drift=sin(t*29+.51)*min(1,t*3)
   let v
   switch(name){
   case 'felt':
    v=(.61*sin(p)+.31*sin(p*1.0018)+.22*sin(2.002*p)*exp(-1.8*t)+
       .21*sin(3.005*p)*exp(-3.2*t)+.078*sin(4.011*p)*exp(-4.65*t)+
       .047*sin(6.03*p)*exp(-7*t)+.1*breath*exp(-61*t))*exp(-1.34*t)
    break
   case 'harp':
    v=(.8*sin(p)+.38*sin(p*2.001)*exp(-1.9*t)+.16*sin(p*3.001)*exp(-3*t)+
       .12*sin(4.008*p)*exp(-4.8*t)+.06*sin(6.018*p)*exp(-7*t)+.21*smooth*exp(-80*t))*exp(-2.2*t)
    break
   case 'wood':
    v=(.74*sin(p)+.35*sin(3.006*p)*exp(-8*t)+.21*sin(6.77*p)*exp(-18*t)+.3*breath*exp(-72*t))*exp(-4.4*t)
    break
   case 'star':
    v=(.68*sin(p)+.26*sin(2.007*p)*exp(-1.2*t)+.27*sin(3.986*p)*exp(-2.34*t)+
       .09*sin(5.47*p)*exp(-3.61*t)+.1*breath*exp(-66*t))*exp(-1.44*t)
    break
   case 'glock':
    v=(.71*sin(p)+.32*sin(2.766*p)*exp(-2.7*t)+.19*sin(5.408*p)*exp(-4.2*t))*
      (1+.13*sin(t*18))*exp(-2.04*t)
    break
   case 'reed':{
    const a=p+.083*drift-.23*exp(-32*t)
    v=(.72*sin(a)+.08*sin(2*a)+.2*sin(3*a)+.048*sin(5*a)+.034*breath)*
      (1-exp(-44*t))*(.85+.15*exp(-2.3*t))*(1+.038*drift)
    break
   }
   case 'flute':{
    const a=p+.125*drift-.9*exp(-32*t)
    v=(.75*sin(a)+.15*sin(2*a)+.055*sin(3*a)+.12*(smooth-grain)+.09*grain)*
      (1-exp(-32*t))*(1+.043*drift+.026*sin(t*6.2))
    break
   }
   case 'velvet':
    v=(.35*sin(p)+.24*sin(.9967*p+.07*drift)+.25*sin(1.0031*p)+.1*sin(2.002*p)+
       .052*sin(2.991*p)+.062*grain)*(1-exp(-6.7*t))*(1+.057*sin(t*5.6))
    break
   case 'pizz':
    v=(.79*sin(p)+.44*sin(2.002*p)*exp(-2.1*t)+.19*sin(3.007*p)*exp(-5*t)+
       .09*sin(5*p)*exp(-7*t)+.2*breath*exp(-28*t))*exp(-3.56*t)
    break
   case 'cello':
    v=(.76*sin(p)+.32*sin(2.001*p)+.12*sin(3*p)*exp(-1.1*t)+.047*sin(4*p)+.036*grain)*
      (1-exp(-31*t))*exp(-.67*t)
    break
   case 'horn':{
    const a=p+.053*drift-.35*exp(-19*t)
    v=(.7*sin(a)+.32*sin(2*a)+.16*sin(3*a)+.062*sin(4*a)+.035*sin(5*a))*
      (1-exp(-20*t))*(.86+.14*exp(-5.4*t))
    break
   }
   case 'tick':v=(.61*sin(5.3*p)+.28*sin(7.89*p)+.36*dry)*exp(-48*t);break
   case 'brush':v=(.76*dry+.24*breath)*exp(-28*t);break
   case 'thump':v=(sin(tau*(81*t+1.74*(1-exp(-49*t))))+.12*breath)*exp(-15*t);break
   }
   a[j]=v*min(1,t*480,max(0,(sec-t)*10))
  }
  return bank[name]={a,key}
 }
 // Soft panning, small human timing and tuning fluctuations, and a pitch-independent
 // damper envelope preserve phrasing across octave changes.
 const swing=[.035,0,.23,0,.008,.03,0,.055,.10][id]
 function put(name,key,beat,duration,amount,pan=0) {
  const {a,key:base}=voice(name), pos=beat+((beat%2===1)?swing:0)
  let at=Math.round(((pos+.08)*tick+(rnd()-.5)*.018)*rate)%length
  const step=2**((key-base+(rnd()-.5)*.021)/12)
  const count=min(floor((a.length-2)/step),Math.round(duration*tick*rate))
  const release=min(Math.round(count*.56),Math.round(rate*({velvet:.68,flute:.13,reed:.10,horn:.18,cello:.32,star:.57,glock:.38,felt:.37,harp:.32}[name]||.079)))
  const amp=amount*(.963+rnd()*.074)
  const balance=.5+pan*.43+(rnd()-.5)*.058,vl=amp*sqrt(1-balance),vr=amp*sqrt(balance)
  const offset=count-release
  for(let j=0,u=0;j<count;j++,u+=step){
   const k=u|0
   let s=a[k]+(a[k+1]-a[k])*(u-k)
   if(j>offset){const w=(count-j)/release;s*=w*w*(3-2*w)}
   left[at]+=vl*s;right[at]+=vr*s
   if(++at===length)at=0
  }
 }
 const bars=music.split(' ')
 // Leads alternate orchestration across calls and responses, not just transposition.
 const lead=[['flute','felt'],['felt','harp'],['reed','wood'],['star','flute'],
  ['wood','flute'],['harp','flute'],['flute','felt'],['horn','reed'],['wood','star']][id]
 const lev={flute:.252,felt:.407,wood:.51,reed:.225,star:.332,glock:.255,harp:.45,horn:.256}
 const soft=[1,4,5,6].includes(id)
 for(let bar=0;bar<16;bar++){
  const line=bars[bar], at=bar*n, root=Number(changes[bar]), b=bar%4, rise=bar>=8&&bar<14
  const upper=root>4?root-7:root
  const base=pitch(root)-24+(root<3&&tonic<=62?12:0)
  const inv=[pitch(upper)-12,pitch(upper+2)-12,pitch(upper+4)-12,pitch(upper+7)-12].map(k=>k<49?k+12:k).sort((a,b)=>a-b)
  const chord=(j)=>inv[j%4]+12*floor(j/4)
  const arp=(voice,seq,gain,hold=2.7,pan=-.45)=>{
   for(let j=0;j<seq.length;j++){if(seq[j]!=='-')put(voice,chord(+seq[j]),at+j,hold,gain*(j===0?1.12:j%2?.77:.97),pan)}
  }
  const strike=(j,voice,gain,length,pan)=>{
   put(voice,inv[1],at+j,length,gain,pan)
   put(voice,inv[2],at+j+.042,length,gain*.82,pan)
  }
  const pad=(g,span=1)=>{
   for(let j=0;j<3;j++)put('velvet',inv[j],at+.024*j,n*span+.68,g*(j===1?.82:1),[-.58,.02,.58][j])
  }
  const taps=(seq)=>{
   for(let j=0;j<seq.length;j++){
    const d=seq[j]
    if(d==='o')put('thump',60,at+j,1.45,.133,-.1)
    if(d==='x')put('tick',bar%2?57:60,at+j,.7,.078,.54)
    if(d==='s'||d==='.')put('brush',d==='s'?61:67,at+j,.8,d==='s'?.092:.048,-.5)
   }
  }
  // Bar arrangements: dances, miniatures, and a slower pair of landscapes.
  switch(id){
   case 0: // square: springy duple, alternating bass and skipping piano.
    put('pizz',base,at,2.6,.38,-.08);put('pizz',base+7,at+4,2.15,.30,-.05)
    strike(2,'felt',.177,1.37,-.32);strike(6,'felt',.157,1.4,-.28)
    if(b===3||rise)arp('harp','--2-3-12',.119,2,.51)
    taps(b===3?'o-.sx.-s':'o.x-o.s-');break
   case 1: // hall: a softly ringing waltz with a harp in the upper gallery.
    put('cello',base,at,5.45,.205)
    strike(2,'harp',.184,2.2,-.4);strike(4,'harp',.155,2.2,-.4)
    if(rise||b===0)pad(.054)
    if(b===2)arp('star','----53',.118,3,.55)
    break
   case 2: // shops: swung syncopations and a wooden cash-drawer click.
    put('pizz',base,at,2.58,.36);put('pizz',base+7,at+3,1.27,.22)
    put('pizz',base+12,at+4,2.32,.254);put('pizz',base+7,at+7,1.08,.183)
    for(const j of [1,5])strike(j,'harp',.172,1.34,-.51)
    arp('felt',b===3?'--2-1234':'--1---2-',.153,1.95,.32)
    taps(b===3?'o-xso.xs':'o.s-o.x.');break
   case 3: // mountain: the lift in 6/8, answering bells on the second pulse.
    put('pizz',base,at,3,.28);put('pizz',base+7,at+3,2.34,.17)
    arp('felt',rise?'012323':'01-32-',.177,2.73,-.38)
    if(b===1||b===3)arp('glock',b===1?'---54-':'----45',.084,3.3,.56)
    taps('o.ss.s');break
   case 4: // grove: suspended air, hollow knocks, long spaces between calls.
    put('cello',base,at,6.56,.17,-.13);pad(.054)
    arp('harp',b===3?'---34-':'0--21-',.139,3.35,-.52)
    if(bar%2===0){put('wood',inv[0],at+4,1.78,.181,.65);put('wood',inv[1],at+5.5,1.21,.094,.66)}
    if(b===3)put('star',inv[2]+12,at+2,4.2,.10,.54)
    break
   case 5: // meadow: hand-plucked, a second voice over the second half.
    put('pizz',base,at,3.62,.256)
    arp('felt',b===3?'01-3--':'0-1321',.146,2.5,-.4)
    if(bar%2===0)pad(.046)
    if(b===1||b===3)arp('star','---4-3',.093,3.85,.43)
    break
   case 6: // lake: a low sustained line and alternating wavelets.
    put('cello',base,at,7.4,.142);pad(.041)
    arp('harp',b===3?'0-12-3--':'0-12-3-1',.153,3.36,-.47)
    if(bar%2===1)arp('star','---4--32',.078,3.86,.51)
    break
   case 7: // outpost: side drum and horn, answered by a different timbre.
    for(const j of [0,4])put('pizz',base+(j===4?7:0),at+j,2.7,.345,-.08)
    strike(2,'felt',.153,1.37,-.44);strike(6,'felt',.148,1.64,-.48)
    if(rise)arp('harp','0-2--321',.133,2.42,.38)
    taps(b===3?'o-s.oxss':'o-s.o-xs');break
   case 8: // academy: music box and mallet duet.
    put('pizz',base,at,2.77,.323);put('pizz',base+7,at+4,2.42,.258)
    arp('harp',b===3?'0123----':'0-21--32',.148,2.5,-.44)
    if(rise||b===1)strike(3,'felt',.143,2.19,.42)
    taps('o.s-x.-.');break
  }
  const instrument=lead[((bar>>2)+(b===3&&id!==4?1:0))%2]
  for(let i=0;i<n;i++){
   if(!line[i]||'.-'.includes(line[i]))continue
   let len=1;while(line[i+len]==='.')len++
   const k=pitch(parseInt(line[i],16))
   const light=['flute','horn','reed'].includes(instrument)
   const hold=light?len*(id===2?.88:.97)+.16:len+(soft?1.62:1.13)
   const amp=lev[instrument]*(i===0?1.03:i===n/2?.99:.9)*(b===3?.9:1)
   put(instrument,k,at+i,hold,amp,light?.13:-.02)
   if(i===0&&bar%2===0&&[0,1,3,5,8].includes(id))put(id===3?'glock':'star',k+12,at+.09,2.85,.064,.54)
   if(b===3&&i===0&&id!==2)put('felt',k-12,at+.08,2.55,.114,-.36)
   if(i===0&&rise&&[1,5,6].includes(id))put('harp',k-12,at+.07,2.85,.104,.57)
  }
 }
 // Four coupled, damped delay lines. Warm up cyclically before writing the
 // return, so the last bar leaves a natural room tail under the next downbeat.
 const wet=[.19,.263,.148,.235,.318,.244,.288,.194,.193][id]
 const dl=[751,1013,1291,1621].map(n=>new Float32Array(n))
 const [a,b,c,d]=dl
 let u=0,v=0,w=0,z=0,aa=0,bb=0,cc=0,dd=0
 let power=0,peak=0
 for(let j=-rate*2;j<length;j++){
  const i=j<0?j+length:j,L=left[i],R=right[i]
  aa+=.54*(a[u]-aa);bb+=.54*(b[v]-bb);cc+=.54*(c[w]-cc);dd+=.54*(d[z]-dd)
  a[u]=L+.307*(aa+bb+cc+dd);b[v]=R+.307*(aa-bb+cc-dd)
  c[w]=R-.307*(aa+bb-cc-dd);d[z]=L-.307*(aa-bb-cc+dd)
  if(++u===a.length)u=0;if(++v===b.length)v=0;if(++w===c.length)w=0;if(++z===d.length)z=0
  if(j>=0){
   left[i]=L+wet*(.75*aa+.44*bb-.26*dd)
   right[i]=R+wet*(.75*cc+.45*dd-.23*aa)
   peak=max(peak,abs(left[i]),abs(right[i]))
   power+=left[i]*left[i]+right[i]*right[i]
  }
 }
 const gain=min(.695/max(.001,peak),.104/sqrt(max(1e-7,power/(length*2))))
 for(let i=0;i<length;i++){left[i]*=gain;right[i]*=gain}
 return {left,right,rate}
}
