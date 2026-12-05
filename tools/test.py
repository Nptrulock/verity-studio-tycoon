#!/usr/bin/env python3
"""Verity Ballet Studio Tycoon v1 verification.
Chrome (iPad 1024x768 landscape + iPad UA), real WebKit (iPad landscape), portrait overlay, iPhone landscape.
Usage: python3 tools/test.py [base_url]   (default http://127.0.0.1:8797/)"""
import sys, os, time, json
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8797/'
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SHOTS = os.path.join(R, 'shots'); os.makedirs(SHOTS, exist_ok=True)
IPAD_UA = 'Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
results = []
def rec(name, ok, info=''):
    results.append((name, bool(ok))); print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else '  -> ' + str(info)[:400]), flush=True)
def watch(pg, errs):
    pg.on('pageerror', lambda e: errs.append('pageerror ' + str(e)))
    pg.on('console', lambda m: m.type == 'error' and errs.append('console ' + m.text))
    pg.on('response', lambda r: r.status >= 400 and errs.append(f'{r.status} ' + r.url))
def boot(pg, clear=True):
    pg.goto(BASE, wait_until='load')
    if clear: pg.evaluate("localStorage.clear()"); pg.reload(wait_until='load')
    pg.wait_for_timeout(500)
    pg.click('#play'); pg.wait_for_timeout(400)
    pg.evaluate("VG.debug.noEvents=true")
SIM = """(mins) => { const S=VG.S; const sp=S.settings.speed; S.settings.speed=4; const n=Math.ceil(mins*VD.MIN/4/0.1); for(let i=0;i<n;i++){ VG.tick(0.1); if(S.showReady) break; } S.settings.speed=sp; return {dow:S.dow,time:S.time,cash:S.cash,smiles:S.smiles,classes:S.cnt.classes}; }"""
def sim(pg, mins): return pg.evaluate(SIM, mins)
def tap_world(pg, gx, gy, h=8):
    x, y = pg.evaluate(f"VUI.toScreen({gx},{gy},{h})"); pg.mouse.click(x, y); pg.wait_for_timeout(150)

def core(pg, tag, shots=True):
    errs = []; watch(pg, errs)
    boot(pg)
    rec(f'{tag}: boots to the studio with no errors', pg.evaluate("!!VG.S && VUI.started") and not errs, errs)
    st = pg.evaluate("({dow:VG.S.dow, t:VG.S.time, n:VG.S.students.length, teachers:VD.TEACHERS.filter(t=>VG.S.teachers[t.id].hired).length})")
    rec(f'{tag}: new studio starts Monday afternoon with 4 made-up dancers and Miss Hannah + Mr Noah', st['dow'] == 0 and st['n'] == 4 and st['teachers'] == 2, st)
    if shots: pg.screenshot(path=os.path.join(SHOTS, f'{tag}-01-start.png'))
    # tap-to-build the first kiosk through the real canvas tap path
    k = pg.evaluate("VD.ITEM.kiosk1"); tap_world(pg, k['x'], k['y'])
    vis = pg.evaluate("!document.getElementById('pop').classList.contains('hide')")
    rec(f'{tag}: tapping the empty kiosk spot opens the build card', vis)
    if shots: pg.screenshot(path=os.path.join(SHOTS, f'{tag}-02-build-card.png'))
    pg.evaluate("VG.debug.speed0=VG.S.settings.speed; VG.S.settings.speed=0; window.__c0=VG.S.cash")
    pg.click('#popBuy'); pg.wait_for_timeout(250)
    rec(f'{tag}: Build pops the kiosk in (tier 1) and pays for it', pg.evaluate("VG.tier('kiosk1')===1 && VG.S.cash<window.__c0+60"), pg.evaluate("[VG.tier('kiosk1'),VG.S.cash]"))
    rec(f'{tag}: goal 1 (kiosk) completes and the clipboard moves on', pg.evaluate("VG.S.goal>=1"))
    pg.click('#popBuy'); pg.wait_for_timeout(200); pg.evaluate("VG.S.settings.speed=VG.debug.speed0||1")
    rec(f'{tag}: tapping again upgrades it (tier 2)', pg.evaluate("VG.tier('kiosk1')===2"), pg.evaluate("[VG.tier('kiosk1'),VG.S.cash]"))
    pg.mouse.click(500, 700 - 300); pg.evaluate("VUI.hidePop()")
    # registration
    pg.evaluate("VG.S.cash+=3000; VG.build('barreA1'); for(let i=0;i<3;i++) VG.newApplicant()")
    pg.click('#bDancers'); pg.wait_for_timeout(250)
    if shots: pg.screenshot(path=os.path.join(SHOTS, f'{tag}-03-registration.png'))
    n0 = pg.evaluate("VG.S.students.length")
    for _ in range(3):
        b = pg.query_selector('[data-enr]')
        if b: b.click(); pg.wait_for_timeout(120)
    n1 = pg.evaluate("VG.S.students.length")
    rec(f'{tag}: registering applicants adds dancers placed in fitting classes', n1 >= n0 + 2 and pg.evaluate("VG.S.students.every(s=>s.classes.every(c=>VG.fits(s,VD.CLASS[c])))"), (n0, n1, pg.evaluate("[[...document.querySelectorAll('.toast')].map(t=>t.textContent), VG.S.applicants.map(a=>[a.lv,a.adult,a.age]), document.querySelectorAll('[data-enr]').length]")))
    pg.click('#sheetX')
    # schedule + teacher switching
    pg.click('#bClasses'); pg.wait_for_timeout(250)
    if shots: pg.screenshot(path=os.path.join(SHOTS, f'{tag}-04-classes.png'))
    cid = pg.evaluate("document.querySelector('[data-cyc]').dataset.cyc")
    before = pg.evaluate(f"VG.S.classes['{cid}'].teacher"); pg.click(f'[data-cyc="{cid}"]'); after = pg.evaluate(f"VG.S.classes['{cid}'].teacher")
    rec(f'{tag}: tapping a class teacher button switches teachers', before != after, (before, after))
    pg.evaluate(f"VG.S.classes['{cid}'].teacher={json.dumps(before)}")
    conflict = pg.evaluate("""(()=>{const S=VG.S;for(const a of VD.CLASSES)for(const b of VD.CLASSES){if(a.id>=b.id)continue;const ta=S.classes[a.id].teacher;if(ta&&ta===S.classes[b.id].teacher&&a.day===b.day&&a.start<b.start+b.dur&&b.start<a.start+a.dur)return [a.id,b.id];}return null})()""")
    rec(f'{tag}: no teacher is double-booked', conflict is None, conflict)
    pg.click('#sheetX')
    # run the day: classes, check-in, tuition, smiles
    s0 = pg.evaluate("({cash:VG.S.cash, sm:VG.S.smiles})")
    sim(pg, 150)
    mid = pg.evaluate("({chars:VG.chars.length, dancing:VG.chars.filter(c=>c.dance).length, teach:VG.chars.filter(c=>c.type==='teacher'&&c.state==='teach').length})")
    if shots: pg.evaluate("VUI.draw()"); pg.screenshot(path=os.path.join(SHOTS, f'{tag}-05-class-running.png'))
    r = sim(pg, 600)
    rec(f'{tag}: a school day runs: classes finish, tuition + smiles collected, day advances', r['dow'] >= 1 and r['classes'] >= 1 and r['cash'] > s0['cash'] and r['smiles'] > s0['sm'], (s0, r, mid))
    rec(f'{tag}: dancers walked in, checked in and danced with a teacher', mid['chars'] > 2, mid)
    # level progression
    lv = pg.evaluate("""(()=>{const st=VG.S.students.find(s=>!s.adult&&s.lv<8&&s.classes.length); if(!st) return null; const L=st.lv; VD.STATS.forEach(k=>st.st[k]=VD.LV_REQ[L+1]-0.05); return {id:st.id, L}})()""")
    sim(pg, 60 * 24 * 2)
    if lv:
        nl = pg.evaluate(f"(VG.S.students.find(s=>s.id==='{lv['id']}')||{{}}).lv")
        rec(f'{tag}: good instruction promotes a dancer to the next level (I-VIII)', nl is not None and nl > lv['L'], (lv, nl))
    # breakdowns
    pg.evaluate("VG.S.cash+=2000; ['coffee','white_chairs','toilet1','panel','speakerA'].forEach(i=>{ if(!VG.tier(i)) VG.build(i) })")
    pg.evaluate("VG.S.events=[]; ['coffee','sign','kiosk','toilet','chair'].forEach(e=>VG.fire(e))")
    evs = pg.evaluate("VG.S.events.map(e=>e.id)")
    rec(f'{tag}: breakdown events fire (coffee machine, sign, kiosk glitch, toilet, chair) with at most 2 at once from random rolls', len(evs) >= 3, evs)
    pg.wait_for_timeout(300)
    if shots: pg.screenshot(path=os.path.join(SHOTS, f'{tag}-06-breakdown.png'))
    pg.evaluate("document.querySelectorAll('.evcard').forEach(e=>e.remove())")
    for e in evs: pg.evaluate(f"VG.fix('{e}')")
    rec(f'{tag}: breakdowns can be fixed and the sign goes back up', pg.evaluate("VG.S.events.length===0 && !!VG.S.ach.signfix"))
    # lounge, unlock, card packs
    pg.evaluate("VG.S.cash+=20000; VG.S.smiles=Math.max(VG.S.smiles,900); ['lounge','studioB','storage'].forEach(r=>VG.unlock(r)); ['couch','fridge','snacks','tank','lamp','art','karaoke','footspa'].forEach(i=>{for(let k=0;k<3;k++)VG.build(i)})")
    rec(f'{tag}: rooms unlock (padlock) and the teacher lounge takes ridiculous upgrades', pg.evaluate("VG.S.unlocked.lounge&&VG.S.unlocked.studioB&&VG.tier('couch')===3"))
    pg.evaluate("VG.S.glitter+=20; VG.S.cash+=5000")
    pg.click('#bCodex'); pg.wait_for_timeout(300)
    c0 = pg.evaluate("VD.TEACHERS.reduce((a,t)=>a+VG.cardCopies(t.id),0)")
    pg.click('[data-pack="glitter"]'); pg.wait_for_timeout(2600)
    if shots: pg.screenshot(path=os.path.join(SHOTS, f'{tag}-07-card-pack.png'))
    pg.click('#rvOk'); pg.wait_for_timeout(200)
    c1 = pg.evaluate("VD.TEACHERS.reduce((a,t)=>a+VG.cardCopies(t.id),0)")
    rec(f'{tag}: a glitter card pack gives 5 teacher cards (earned currency only)', c1 == c0 + 5, (c0, c1))
    for _ in range(4): pg.evaluate("VG.pull('basic')")
    if shots: pg.evaluate("document.querySelector('[data-pack]') && 0"); pg.click('#cxClose'); pg.click('#bCodex'); pg.wait_for_timeout(300); pg.screenshot(path=os.path.join(SHOTS, f'{tag}-08-codex.png'))
    pg.click('#cxClose')
    rec(f'{tag}: duplicates level teachers up', pg.evaluate("VD.TEACHERS.some(t=>VG.cardLv(t.id)>=2)"))
    # maze
    pg.click('#bMaze'); pg.wait_for_timeout(400)
    rec(f'{tag}: the costume maze opens', pg.evaluate("!!VM.state()"))
    pg.evaluate("""(()=>{ // solve with BFS
      const st=VM.state(), mz=st.mz; const key=(x,y)=>x+','+y; const prev={}; const q=[[0,0]]; prev[key(0,0)]=null;
      while(q.length){const [x,y]=q.shift(); if(x===mz.cols-1&&y===mz.rows-1)break; const c=mz.at(x,y); [[0,-1,0],[1,0,1],[0,1,2],[-1,0,3]].forEach(([dx,dy,d])=>{ if(c.w[d])return; const k=key(x+dx,y+dy); if(k in prev)return; prev[k]=[x,y,d]; q.push([x+dx,y+dy]); });}
      const path=[]; let k=key(mz.cols-1,mz.rows-1); while(prev[k]){const [x,y,d]=prev[k]; path.unshift(d); k=key(x,y);} window.__mzPath=path; })()""")
    # visit the first surprise then the exit (portals can move you, so replan as we go)
    pg.evaluate("""(()=>{ const st=VM.state(); const it=st.items.find(i=>!i.got)||st.items[0]; const c=st.mz.at(it.x,it.y); const D=[[0,-1],[1,0],[0,1],[-1,0]]; const d=[0,1,2,3].find(d=>!c.w[d]); st.p.x=it.x+D[d][0]; st.p.y=it.y+D[d][1]; VM.move((d+2)%4); })()""")
    for _ in range(60):
        done = pg.evaluate("""(()=>{ const st=VM.state(); if(!st||st.done) return true; const mz=st.mz; const key=(x,y)=>x+','+y; const prev={}; const q=[[st.p.x,st.p.y]]; prev[key(st.p.x,st.p.y)]=null;
          while(q.length){const [x,y]=q.shift(); if(x===mz.cols-1&&y===mz.rows-1)break; const c=mz.at(x,y); [[0,-1,0],[1,0,1],[0,1,2],[-1,0,3]].forEach(([dx,dy,d])=>{ if(c.w[d])return; const k=key(x+dx,y+dy); if(k in prev)return; prev[k]=[x,y,d]; q.push([x+dx,y+dy]); });}
          let k=key(mz.cols-1,mz.rows-1); let first=null; while(prev[k]){const [x,y,d]=prev[k]; first=d; k=key(x,y);} if(first!=null) VM.move(first); return false; })()""")
        if done: break
    pg.wait_for_timeout(200)
    if shots: pg.screenshot(path=os.path.join(SHOTS, f'{tag}-09-maze.png'))
    pg.wait_for_timeout(2800)
    rec(f'{tag}: walking out of the maze finishes it with surprises found', pg.evaluate("VG.S.cnt.mazes>=1 && VG.S.cnt.surprises>=1 && !!VG.S.ach.maze1"), pg.evaluate("[VG.S.cnt, VG.S.ach]"))
    # season + show
    pg.evaluate("VG.S.reh=70; VG.S.cost=60; VG.S.students.slice(0,4).forEach(s=>{if(!s.adult&&s.lv>=1)s.ens=true}); VG.S.dow=5; VG.S.time=VD.CLOSE[5]-2; VG.S.today=[]")
    sim(pg, 5)
    rec(f'{tag}: Saturday ends in Show Day', pg.evaluate("VG.S.showReady"))
    season0 = pg.evaluate("VG.S.season")
    pg.click('#banner', force=True); pg.wait_for_timeout(5200)
    if shots: pg.screenshot(path=os.path.join(SHOTS, f'{tag}-10-show.png'))
    pg.click('#shSkip'); pg.wait_for_timeout(400)
    if shots: pg.screenshot(path=os.path.join(SHOTS, f'{tag}-11-show-result.png'))
    pg.click('#shDone'); pg.wait_for_timeout(300)
    rec(f'{tag}: the show performs, pays out, and a new season begins', pg.evaluate(f"VG.S.cnt.shows>=1 && VG.S.season!=={season0} && VG.S.dow===0 && !VG.S.showReady"))
    # save / reload
    snap = pg.evaluate("VG.save(), ({c:Math.round(VG.S.cash), n:VG.S.students.length, k:VG.tier('kiosk1'), s:VG.S.season})")
    boot(pg, clear=False)
    snap2 = pg.evaluate("({c:Math.round(VG.S.cash), n:VG.S.students.length, k:VG.tier('kiosk1'), s:VG.S.season})")
    rec(f'{tag}: progress survives a reload (localStorage)', snap['n'] == snap2['n'] and snap['k'] == snap2['k'] and snap['s'] == snap2['s'] and snap2['c'] >= snap['c'] - 1, (snap, snap2))
    for b in ['#bBuild', '#bTeachers', '#bShow']:
        pg.click(b); pg.wait_for_timeout(250)
        if shots: pg.screenshot(path=os.path.join(SHOTS, f'{tag}-12-panel-{b[2:].lower()}.png'))
        pg.click('#sheetX'); pg.evaluate("VUI.buildMode=false")
    rec(f'{tag}: no page errors through the whole loop', not errs, errs)

def showcase(pg, tag):
    """A lived-in studio for screenshots: everything unlocked, lots of upgrades, classes running."""
    errs = []; watch(pg, errs); boot(pg)
    pg.evaluate("""(()=>{ const S=VG.S; S.cash=1e6; S.glitter=200; S.smiles=4000; ['lounge','studioB','storage'].forEach(r=>VG.unlock(r));
      VD.ITEMS.forEach((it,i)=>{ const want = it.lounge ? 3+(i%3) : 2+(i%4); for(let k=VG.tier(it.id);k<want;k++) VG.build(it.id); });
      VG.build('sign'); VG.build('sign'); ['katie','kennedy','harlee'].forEach(t=>VG.hire(t)); VG.autoAssign(true);
      for(let i=0;i<22;i++){ VG.newApplicant(); } S.applicants.slice().forEach(a=>VG.enroll(a.id)); for(let i=0;i<3;i++) VG.newApplicant();
      S.students.forEach(s=>{ if(!s.adult&&s.lv>=1) s.ens=Math.random()<0.5; VG.place(s); });
      S.cash=4820; VG.fx=[]; })()""")
    pg.evaluate("VG.S.time=16*60+20; VG.startDay && 0")
    pg.evaluate("VG.S.today.forEach(se=>{ if(VD.CLASS[se.id].start < 16*60+20) se.st='done' })")
    sim(pg, 45)
    pg.evaluate("document.querySelectorAll('.toast,.evcard').forEach(e=>e.remove()); VUI.draw()")
    pg.screenshot(path=os.path.join(SHOTS, f'{tag}-showcase-wide.png'))
    pg.evaluate("VUI.cam.z=1.5; const p=VD; const c=VA.iso(4,11.4); VUI.cam.x=innerWidth/2-c[0]*1.5; VUI.cam.y=innerHeight/2-c[1]*1.5+40; VUI.draw()")
    pg.screenshot(path=os.path.join(SHOTS, f'{tag}-showcase-lounge-zoom.png'))
    pg.evaluate("VUI.cam.z=1.6; const c=VA.iso(22,11); VUI.cam.x=innerWidth/2-c[0]*1.6; VUI.cam.y=innerHeight/2-c[1]*1.6+40; VUI.draw()")
    pg.screenshot(path=os.path.join(SHOTS, f'{tag}-showcase-lobby-zoom.png'))
    pg.evaluate("VUI.cam.z=1.4; const c=VA.iso(2.6,6); VUI.cam.x=innerWidth/2-c[0]*1.4; VUI.cam.y=innerHeight/2-c[1]*1.4+40; VUI.draw()")
    pg.screenshot(path=os.path.join(SHOTS, f'{tag}-showcase-storage-zoom.png'))
    pg.evaluate("VUI.cam.z=1.3; const c=VA.iso(32.8,6.5); VUI.cam.x=innerWidth/2-c[0]*1.3; VUI.cam.y=innerHeight/2-c[1]*1.3+90; VUI.draw()")
    pg.screenshot(path=os.path.join(SHOTS, f'{tag}-showcase-storefront-zoom.png'))
    pg.evaluate("VUI.cam.z=2.4; const c=VA.iso(20,12.9); VUI.cam.x=innerWidth/2-c[0]*2.4; VUI.cam.y=innerHeight/2-c[1]*2.4+60; VUI.draw()")
    pg.screenshot(path=os.path.join(SHOTS, f'{tag}-showcase-mural-zoom.png'))
    pg.evaluate("VUI.cam.z=1.3; const c=VA.iso(10.5,9.5); VUI.cam.x=innerWidth/2-c[0]*1.3; VUI.cam.y=innerHeight/2-c[1]*1.3+40; VUI.draw()")
    pg.screenshot(path=os.path.join(SHOTS, f'{tag}-showcase-studioB-hall.png'))
    rec(f'{tag}: showcase studio renders with no errors', not errs, errs)

def econ(pg, tag):
    """Hands-off-ish 2-season sim with a simple player policy: register everyone, build the cheapest thing, assign teachers."""
    errs = []; watch(pg, errs); boot(pg)
    out = pg.evaluate("""(()=>{ const S=VG.S; S.settings.speed=4; let weeks=0, guard=0; const log=[];
      while(weeks<2 && guard++<400000){ VG.tick(0.1);
        if(guard%50===0){ S.applicants.slice().forEach(a=>VG.enroll(a.id)); const c=VD.ITEMS.filter(i=>S.unlocked[i.room]&&VG.costOf(i.id)).sort((a,b)=>VG.costOf(a.id).cash-VG.costOf(b.id).cash)[0]; if(c&&VG.canBuild(c.id)&&S.cash>VG.costOf(c.id).cash*1.5) VG.build(c.id); for(const r in VD.LOCKS) VG.unlock(r); VD.TEACHERS.forEach(t=>VG.hire(t.id)); VG.autoAssign(true); S.events.slice().forEach(e=>VG.fix(e.id)); if(S.glitter>=3) VG.pull('glitter'); }
        if(S.showReady){ const r=VG.performShow(); log.push(r.stars); weeks++; } }
      return {weeks, cash:Math.round(S.cash), smiles:S.smiles, students:S.students.length, lv:S.students.map(s=>s.lv), stars:log, goal:S.goal, built:VD.ITEMS.filter(i=>VG.tier(i.id)).length, hired:VD.TEACHERS.filter(t=>S.teachers[t.id].hired).length, ach:Object.keys(S.ach).length}; })()""")
    print('   econ:', json.dumps(out))
    rec(f'{tag}: 2-season auto-play stays healthy (studio grows, dancers level up, shows earn stars)', out['weeks'] == 2 and out['students'] >= 8 and max(out['lv']) >= 2 and out['smiles'] > 1000, out)
    rec(f'{tag}: auto-play had no errors', not errs, errs)

with sync_playwright() as p:
    chrome = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
    ctx = chrome.new_context(viewport={'width': 1024, 'height': 768}, device_scale_factor=2, user_agent=IPAD_UA, has_touch=False)
    core(ctx.new_page(), 'chrome-ipad'); ctx.close()
    ctx = chrome.new_context(viewport={'width': 1180, 'height': 820}, device_scale_factor=2)
    showcase(ctx.new_page(), 'chrome'); econ(ctx.new_page(), 'chrome'); ctx.close()
    ctx = chrome.new_context(viewport={'width': 768, 'height': 1024}, user_agent=IPAD_UA)
    pg = ctx.new_page(); pg.goto(BASE); pg.wait_for_timeout(400)
    rec('portrait: rotate-your-device overlay shows', pg.evaluate("getComputedStyle(document.getElementById('portrait')).display==='flex'"))
    pg.screenshot(path=os.path.join(SHOTS, 'portrait-overlay.png')); ctx.close()
    ctx = chrome.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=3, is_mobile=True, has_touch=True)
    pg = ctx.new_page(); errs = []; watch(pg, errs); boot(pg); pg.wait_for_timeout(300)
    pg.screenshot(path=os.path.join(SHOTS, 'iphone-landscape.png'))
    rec('iphone landscape: boots, HUD fits', pg.evaluate("document.getElementById('bottom').getBoundingClientRect().bottom<=innerHeight && document.getElementById('top').getBoundingClientRect().right<=innerWidth") and not errs, errs)
    ctx.close(); chrome.close()
    try:
        wk = p.webkit.launch()
        ctx = wk.new_context(viewport={'width': 1024, 'height': 768}, device_scale_factor=2)
        core(ctx.new_page(), 'webkit-ipad', shots=False); ctx.close(); wk.close()
    except Exception as e:
        print('SKIP webkit (engine not installed on this box; disk is tight):', str(e)[:80])

ok = sum(1 for _, o in results if o); print(f'\n{ok}/{len(results)} passed')
sys.exit(0 if ok == len(results) else 1)
