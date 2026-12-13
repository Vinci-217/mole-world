"""Run against the self-contained artifact, offline, with Chromium/Playwright."""
from pathlib import Path
import sys,os,json,time,math,hashlib,shutil
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
entry=root/'index.html'
qa=root/'qa'
qa.mkdir(exist_ok=True)
def sha():
 return hashlib.sha256(entry.read_bytes()).hexdigest()
report={'sha256':sha(),'checks':[],'external':[],'errors':[]}
def ok(m):
 print(m,flush=True)
 report['checks'].append(m)
def state(p):
 return p.evaluate('bloomSnapshot()')
def launch(b,w,h,touch=False,motion=False):
 p=b.new_page(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,reduced_motion='no-preference' if motion else 'reduce',offline=True)
 p.set_default_timeout(120000)
 p.on('pageerror',lambda e: report['errors'].append(str(e)))
 p.on('console',lambda m: report['errors'].append(m.text[:520]) if m.type=='error' else None)
 p.on('request',lambda r: report['external'].append(r.url) if r.url.startswith(('https:','http:','ws:','wss:')) else None)
 t=time.perf_counter()
 p.goto(entry.as_uri());p.wait_for_function('!!window.bloomSnapshot && bloomSnapshot().frames>0')
 s=state(p)
 assert s['webgl2'] and s['triangles']>25000 and s['clear'] and not report['errors'],report
 report['initial']={k:s[k] for k in ('viewport','origin','camera','target','drawCalls','triangles','views')}
 ok('offline WebGL2 first frame on %d x %d, %.2fs' % (w,h,time.perf_counter()-t))
 return p
def shoot(p,name):
 p.wait_for_timeout(100)
 p.screenshot(path=qa/(name+'.png'),animations='disabled')
 print('Shot',name,flush=True)
def arrival(p,id):
 p.wait_for_function('id=>bloomSnapshot().to===id&&!bloomSnapshot().moving',arg=id)
 s=state(p)
 assert s['standing'] and s['clear'] and math.dist([s['x'],s['z']],s['views'][id]['stop'])<.015,s
 ok('walked to '+id+' without intersecting solid geometry')
def desktop(b):
 p=launch(b,1390,838)
 shoot(p,'interface')
 s=state(p);p.keyboard.press('h');assert state(p)['clean']
 shoot(p,'overview')
 p.keyboard.press('v');p.wait_for_function('bloomSnapshot().standing')
 shoot(p,'first-person')
 p.keyboard.press('v');p.wait_for_function('!bloomSnapshot().standing')
 for i,id in enumerate(['arch','cottage','bloom'],1):
  p.keyboard.press(str(i));arrival(p,id);shoot(p,id)
 p.keyboard.press('h')
 p.set_viewport_size({'width':864,'height':540});p.wait_for_timeout(100)
 p.locator('#reset').click();p.wait_for_function('!bloomSnapshot().standing&&bloomSnapshot().camera[2]>25')
 p.mouse.move(410,270);p.mouse.down();p.mouse.move(342,292,steps=2);p.mouse.up()
 p.wait_for_function('bloomSnapshot().angle>.26')
 p.mouse.wheel(0,-180);p.wait_for_function('bloomSnapshot().zoom<.88')
 ok('orbit-drag and wheel zoom')
 p.locator('#reset').click();p.wait_for_function('bloomSnapshot().zoom===1')
 p.keyboard.press('v');p.wait_for_function('bloomSnapshot().standing&&Math.abs(bloomSnapshot().cameraHeight-1.59)<.01')
 p.keyboard.down('w');p.wait_for_function('s=>bloomSnapshot().z<s.z-.15',arg=s);p.keyboard.up('w')
 assert state(p)['clear'];ok('V enters 1.59 m eye view, WASD moves player')
 p.locator('#reset').click();p.wait_for_function('!bloomSnapshot().standing&&bloomSnapshot().camera[2]>25')
 point=p.evaluate('bloomSurface(3.2425339,6)');assert point[2],point
 p.mouse.click(*point[:2]);p.wait_for_function('!bloomSnapshot().moving && bloomSnapshot().z<7.5')
 assert state(p)['clear']
 ok('world-space terrain pick and walk from projected ground')
 p.locator('#help').click();assert p.locator('#guide').is_visible();p.keyboard.press('Escape')
 p.locator('#hide').click();assert state(p)['clean']
 p.locator('#restore').click();assert not state(p)['clean']
 ok('help and hidden scene mode both restore')
 p.close()
def mobile(b):
 p=launch(b,390,844,True)
 shoot(p,'phone')
 p.locator('[data-go=bloom]').tap();arrival(p,'bloom');shoot(p,'phone-bloom')
 p.set_viewport_size({'width':844,'height':390});p.wait_for_timeout(180)
 p.locator('#reset').tap();p.wait_for_function('!bloomSnapshot().standing')
 shoot(p,'landscape')
 p.locator('[data-go=arch]').tap();arrival(p,'arch');shoot(p,'landscape-arch')
 for w,h in [(320,545),(390,844),(844,390),(480,320),(768,1024),(1220,750)]:
  p.set_viewport_size({'width':w,'height':h});p.wait_for_timeout(90)
  assert p.evaluate('''Array.from(document.querySelectorAll('.tools button,.routes button,.brand')).every(e=>{const r=e.getBoundingClientRect();return r.width===0||(r.top>=-1&&r.left>=-1&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1)})'''),(w,h)
 ok('six UI sizes fit; portrait and landscape touch routes')
 p.close()
def walking(b):
 p=launch(b,660,420,motion=True)
 # Ensure Chromium has presented the expensive first WebGL frame. When
 # competing software renderers are running together, queued GPU commands
 # can otherwise consume the entire 935 ms transition before the first RAF.
 p.screenshot(path=qa/'walk-first-frame.png')
 p.evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
 p.evaluate("""window.poses=[];function watchPose(){const s=bloomSnapshot();poses.push([s.transition,s.cameraHeight,s.x,s.z,s.clear]);if(poses.length<500)requestAnimationFrame(watchPose)};watchPose()""")
 p.keyboard.press('v');p.wait_for_function('bloomSnapshot().standing && !bloomSnapshot().transition && Math.abs(bloomSnapshot().cameraHeight-1.59)<.01')
 poses=p.evaluate('poses')
 assert any(s[0] for s in poses),poses
 assert all(s[-1] for s in poses)
 ok('continuous overview to 1.59 m ground transition')
 for id,end in [('arch',-4.46),('cottage',-17.75)]:
  p.locator('[data-go='+id+']').click();arrival(p,id)
  p.keyboard.down('w');p.wait_for_function('e=>bloomSnapshot().z<e',arg=end,timeout=30000);p.keyboard.up('w')
  pose=state(p)
  assert pose['clear']
  if id=='arch':
   assert abs(pose['x']+8.3)<2.6,pose
  if id=='cottage':
   assert abs(pose['x']-13.14)<.64,pose
  ok('physical W: '+id+' '+str([round(pose[k],2) for k in ('x','z')]))
  shoot(p,'through-'+id)
 p.locator('#reset').click();p.wait_for_function('!bloomSnapshot().standing&&!bloomSnapshot().transition')
 assert all(s[-1] for s in p.evaluate('poses'))
 p.close()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage'])
 job=sys.argv[1] if len(sys.argv)>1 else 'all'
 if job in ('desktop','all'):desktop(b)
 if job in ('mobile','all'):mobile(b)
 if job in ('walk','all'):walking(b)
 b.close()
assert report['sha256']==sha() and not report['errors'] and not report['external'],report
ok('immutable artifact; no network requests or console errors')
(qa/(job+'.json')).write_text(json.dumps(report,indent=2,ensure_ascii=False))
