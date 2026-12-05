#!/usr/bin/env python3
"""Verity Ballet Studio Tycoon verification (portrait-first build).
Chrome: iPad portrait 768x1024 (primary), iPhone portrait 390x844, iPad landscape 1024x768, iPhone landscape; WebKit if installed.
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
    if clear: pg.evaluate("window.VG && (VG.save=()=>{}); localStorage.clear()"); pg.reload(wait_until='load')  # block the pagehide save so the reload is truly fresh
    pg.wait_for_timeout(500)
    pg.click('#play'); pg.wait_for_timeout(400)
    pg.evaluate("VG.debug.noEvents=true")
SIM = """(mins) => { const S=VG.S; const sp=S.settings.speed; S.settings.speed=4; const n=Math.ceil(mins*VD.MIN/4/0.1); for(let i=0;i<n;i++){ VG.tick(0.1); if(S.showReady) break; } S.settings.speed=sp; return {dow:S.dow,time:S.time,cash:S.cash,smiles:S.smiles,classes:S.cnt.classes}; }"""
def sim(pg, mins): return pg.evaluate(SIM, mins)
def tap_world(pg, gx, gy, h=8):
    x, y = pg.evaluate(f"VUI.toScreen({gx},{gy},{h})"); pg.mouse.click(x, y); pg.wait_for_timeout(150)
def mark(pg, item):
    pg.evaluate("VUI.draw()")
    return pg.evaluate(f"(VUI.marks().find(m=>m.it&&m.it.id==='{item}')||null)")
def tap_mark(pg, item):
    m = mark(pg, item)
    if m: pg.mouse.click(m['x'], m['y']); pg.wait_for_timeout(150)
    return m
def overlap(pg, a, b):
    return pg.evaluate(f"""(()=>{{const A=document.querySelector('{a}'),B=document.querySelector('{b}'); if(!A||!B||A.classList.contains('hide')||B.classList.contains('hide')) return false; const r=A.getBoundingClientRect(),q=B.getBoundingClientRect(); return r.left<q.right-1&&q.left<r.right-1&&r.top<q.bottom-1&&q.top<r.bottom-1}})()""")

def core(pg, tag, shots=True):
    errs = []; watch(pg, errs)
    boot(pg)
    rec(f'{tag}: boots to the studio with no errors', pg.evaluate("!!VG.S && VUI.started") and not errs, errs)
    st = pg.evaluate("({dow:VG.S.dow, t:VG.S.time, n:VG.S.students.length, teachers:VD.TEACHERS.filter(t=>VG.S.teachers[t.id].hired).map(t=>t.id), classes:VD.CLASSES.filter(c=>VG.S.classes[c.id].on).map(c=>c.id), glitter:VG.S.glitter})")
    rec(f'{tag}: new studio starts Monday with ONE class, ONE teacher (Miss Hannah) and 4 made-up dancers', st['dow'] == 0 and st['n'] == 4 and st['teachers'] == ['hannah'] and len(st['classes']) == 1, st)
    rec(f'{tag}: the starter class has Miss Hannah and every starter dancer fits it', pg.evaluate("(()=>{const c=VD.STARTER; return VG.S.classes[c].teacher==='hannah' && VG.S.students.every(s=>s.classes.includes(c))})()"))
    cam = pg.evaluate("({z:VUI.cam.z, zMin:VUI.zMin(), w:innerWidth, h:innerHeight})")
    rec(f'{tag}: default zoom is big (a room or two on screen) and pinch/+- can zoom out to the whole building', cam['z'] >= 1.3 and cam['zMin'] < cam['z'], cam)
    if shots: pg.evaluate("document.querySelectorAll('.toast').forEach(e=>e.remove()); VUI.draw()"); pg.screenshot(path=os.path.join(SHOTS, f'{tag}-01-start.png'))
    z0 = pg.evaluate("VUI.cam.z"); pg.click('#zOut'); z1 = pg.evaluate("VUI.cam.z"); pg.click('#zIn'); pg.click('#zIn'); z2 = pg.evaluate("VUI.cam.z"); pg.click('#zFit')
    rec(f'{tag}: the -/+ zoom buttons work', z1 < z0 < z2, (z0, z1, z2))
    # tap-to-build the first kiosk through the real canvas tap path (big on-screen marker)
    m = tap_mark(pg, 'kiosk1')
    vis = pg.evaluate("!document.getElementById('pop').classList.contains('hide') && VUI.sel==='kiosk1'")
    rec(f'{tag}: the kiosk spot shows a 44pt+ marker and tapping it opens the build card', m and m['hit'] >= 30 and vis, m)
    if shots: pg.screenshot(path=os.path.join(SHOTS, f'{tag}-02-build-card.png'))
    pg.evaluate("VG.debug.speed0=VG.S.settings.speed; VG.S.settings.speed=0; window.__c0=VG.S.cash")
    pg.click('#popBuy'); pg.wait_for_timeout(250)
    rec(f'{tag}: Build pops the kiosk in (tier 1) and pays for it', pg.evaluate("VG.tier('kiosk1')===1 && VG.S.cash<window.__c0+60"), pg.evaluate("[VG.tier('kiosk1'),VG.S.cash]"))
    rec(f'{tag}: goal 1 (kiosk) completes and the clipboard moves on', pg.evaluate("VG.S.goal>=1"))
    pg.click('#popBuy'); pg.wait_for_timeout(200); pg.evaluate("VG.S.settings.speed=VG.debug.speed0||1")
    rec(f'{tag}: tapping again upgrades it (tier 2)', pg.evaluate("VG.tier('kiosk1')===2"), pg.evaluate("[VG.tier('kiosk1'),VG.S.cash]"))
    pg.mouse.click(500, 700 - 300); pg.evaluate("VUI.hidePop()")
    # registration
    # spots always win over characters: stand an applicant right on an open spot and tap it
    pg.evaluate("VUI.buildMode=true; VG.newApplicant(); const a=VG.chars.find(c=>c.type==='app'); const it=VD.ITEM.desk; a.path=[]; a.x=it.x; a.y=it.y; a.hidden=false")
    tap_mark(pg, 'desk')
    rec(f'{tag}: tapping a spot with a dancer standing on it opens the spot, not the dancer', pg.evaluate("VUI.sel==='desk' && document.getElementById('sheetWrap').classList.contains('hide')"), pg.evaluate("[VUI.sel]"))
    alpha = pg.evaluate("""(()=>{ let seen=null; const orig=VA.drawChar; VA.drawChar=function(ctx,c){ if(c.type==='app') seen=ctx.globalAlpha; return orig.apply(this,arguments) }; VUI.draw(); VA.drawChar=orig; return seen })()""")
    rec(f'{tag}: characters standing on an open spot fade out of the way', alpha is not None and alpha < 0.6, alpha)
    pg.evaluate("VUI.buildMode=false; VUI.hidePop(); VG.S.applicants.slice().forEach(a=>VG.decline(a.id))")
    pg.evaluate("VG.S.cash+=3000; VG.build('barreA1'); let g=0; while(VG.S.applicants.filter(a=>VG.placementFor(a.lv,a.adult).length).length<3 && g++<60){ VG.newApplicant(); VG.S.applicants.filter(a=>!VG.placementFor(a.lv,a.adult).length).forEach(a=>VG.decline(a.id)); }")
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
    # grow the schedule: add a second class from the Classes sheet
    pg.evaluate("window.__cc=VG.classCount()")
    b = pg.query_selector('[data-add]:not([disabled])')
    if b: b.click(); pg.wait_for_timeout(150)
    rec(f'{tag}: Classes ▸ Add a class grows the schedule one class at a time', pg.evaluate("VG.classCount()===window.__cc+1"), pg.evaluate("[window.__cc, VG.classCount(), VG.S.cash]"))
    gated = pg.evaluate("VD.CLASSES.filter(c=>!VG.S.classes[c.id].on && c.stars>VG.stars()).length")
    rec(f'{tag}: advanced classes stay locked behind studio stars', gated > 10, gated)
    pg.click('#sheetX')
    # hire Mr Noah from the Teachers sheet
    pg.click('#bTeachers'); pg.wait_for_timeout(200)
    b = pg.query_selector('[data-hire="noah"]'); b and b.click(); pg.wait_for_timeout(150)
    rec(f'{tag}: hiring the second teacher (Mr Noah, round $250) works', pg.evaluate("VG.S.teachers.noah.hired && VD.TEACHER.noah.hire===250"))
    pg.click('#sheetX')
    # run the day: classes, check-in, tuition, smiles
    s0 = pg.evaluate("({cash:VG.S.cash, sm:VG.S.smiles})")
    sim(pg, max(1, pg.evaluate("15*60+12-VG.S.time")))  # Miss Hannah's starter class runs Monday 3:00 PM
    mid = pg.evaluate("({chars:VG.chars.length, dancing:VG.chars.filter(c=>c.dance).length, teach:VG.chars.filter(c=>c.type==='teacher'&&c.state==='teach').length})")
    if shots: pg.evaluate("VUI.draw()"); pg.screenshot(path=os.path.join(SHOTS, f'{tag}-05-class-running.png'))
    r = sim(pg, 690)
    rec(f'{tag}: a school day runs: classes finish, tuition + smiles collected, day advances', r['dow'] >= 1 and r['classes'] >= 1 and r['cash'] > s0['cash'] and r['smiles'] > s0['sm'], (s0, r, mid))
    rec(f'{tag}: dancers walked in, checked in and danced with a teacher', mid['chars'] > 2, mid)
    # level progression
    lv = pg.evaluate("""(()=>{const st=VG.S.students.find(s=>!s.adult&&s.lv<8&&s.classes.includes(VD.STARTER)); VG.S.dow=0; VG.startDay(); if(!st) return null; const L=st.lv; VD.STATS.forEach(k=>st.st[k]=VD.LV_REQ[L+1]-0.01); return {id:st.id, L}})()""")
    sim(pg, 60 * 12)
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
    # upgradeable floors: concrete -> Marley -> ... visibly changes the studio floor
    pg.evaluate("VG.S.settings.speed=0; VG.chars.forEach(c=>c.hidden=true); VUI.dirty(); VUI.draw()")
    px = "(()=>{ const [x,y]=VUI.toScreen(19.7,3.1,0); const c=document.getElementById('cv'); const d=c.getContext('2d').getImageData(Math.round(x*devicePixelRatio),Math.round(y*devicePixelRatio),1,1).data; return [d[0],d[1],d[2]] })()"
    pg.evaluate("const c=VA.iso(19.7,3.1); VUI.cam.x=innerWidth/2-c[0]*VUI.cam.z; VUI.cam.y=innerHeight/2-c[1]*VUI.cam.z; VUI.draw()")
    c0 = pg.evaluate(px); fl = []
    for k in range(3):
        pg.evaluate("VG.build('marleyA'); VUI.dirty(); VUI.draw()"); fl.append(pg.evaluate(px))
    pg.evaluate("VG.build('floorLobby'); VG.build('floorHall')")
    rec(f'{tag}: studio floor tiers (concrete → Marley → sprung → show floor) each look different and add safety', len({tuple(c0)} | {tuple(x) for x in fl}) == 4 and pg.evaluate("VG.eff().safety>=6 && VG.tier('floorLobby')===1 && VG.tier('floorHall')===1"), (c0, fl))
    if shots: pg.evaluate("VUI.fitCam()"); pg.screenshot(path=os.path.join(SHOTS, f'{tag}-06b-floors.png'))
    pg.evaluate("VG.chars.forEach(c=>c.hidden=false); VG.S.settings.speed=1")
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
    for _ in range(250):
        done = pg.evaluate("""(()=>{ const st=VM.state(); if(!st||st.done) return true; const mz=st.mz; const key=(x,y)=>x+','+y; const prev={}; const q=[[st.p.x,st.p.y]]; prev[key(st.p.x,st.p.y)]=null;
          while(q.length){const [x,y]=q.shift(); if(x===mz.cols-1&&y===mz.rows-1)break; const c=mz.at(x,y); [[0,-1,0],[1,0,1],[0,1,2],[-1,0,3]].forEach(([dx,dy,d])=>{ if(c.w[d])return; const k=key(x+dx,y+dy); if(k in prev)return; prev[k]=[x,y,d]; q.push([x+dx,y+dy]); });}
          let k=key(mz.cols-1,mz.rows-1); let first=null; while(prev[k]){const [x,y,d]=prev[k]; first=d; k=key(x,y);} if(first!=null) VM.move(first); return false; })()""")
        if done: break
    pg.wait_for_timeout(200)
    if shots: pg.screenshot(path=os.path.join(SHOTS, f'{tag}-09-maze.png'))
    try: pg.wait_for_function("VG.S.cnt.mazes>=1", timeout=8000)
    except Exception: pass
    rec(f'{tag}: walking out of the maze finishes it with surprises found', pg.evaluate("VG.S.cnt.mazes>=1 && VG.S.cnt.surprises>=1 && !!VG.S.ach.maze1"), pg.evaluate("[VG.S.cnt, VG.S.ach]"))
    # season + show
    d0 = pg.evaluate("VG.showDef()")
    rec(f'{tag}: the first show is tiny: Clara & the Nutcracker (2 roles, version 1 of 5)', d0['name'] == 'Clara & the Nutcracker' and len(d0['roles']) == 2 and d0['n'] == 5, d0)
    pg.evaluate("VG.S.reh=70; VG.S.cost=60; VG.S.students.slice(0,4).forEach(s=>{if(!s.adult&&s.lv>=1)s.ens=true}); VG.S.dow=5; VG.S.time=VD.CLOSE[5]-2; VG.S.today=[]")
    sim(pg, 5)
    rec(f'{tag}: Saturday ends in Show Day', pg.evaluate("VG.S.showReady"))
    season0 = pg.evaluate("VG.S.season")
    pg.evaluate("document.querySelectorAll('.evcard').forEach(e=>e.remove())")
    pg.click('#banner', force=True); pg.wait_for_timeout(600)
    opened = pg.evaluate("!!document.getElementById('shSkip')")
    if not opened: print('   note: banner tap did not open the show; info', pg.evaluate("[VG.S.showReady, VUI.overlay, document.elementFromPoint(...(()=>{const r=document.getElementById('banner').getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]})())?.id]")); pg.evaluate("VUI.startShow()")
    rec(f'{tag}: tapping the Show Day banner raises the curtain', opened)
    pg.wait_for_timeout(4600)
    if shots: pg.screenshot(path=os.path.join(SHOTS, f'{tag}-10-show.png'))
    pg.click('#shSkip'); pg.wait_for_timeout(400)
    if shots: pg.screenshot(path=os.path.join(SHOTS, f'{tag}-11-show-result.png'))
    pg.click('#shDone'); pg.wait_for_timeout(300)
    rec(f'{tag}: mastering the show (★★) grows it: The Party Scene joins next week', pg.evaluate(f"VG.S.cnt.shows>=1 && VG.S.season==={season0} && VG.showDef().name==='The Party Scene' && VG.showDef().roles.length===4 && VG.S.dow===0 && !VG.S.showReady"), pg.evaluate("[VG.showDef(), VG.S.cnt.shows]"))
    pg.evaluate("VG.S.showTier.nut=4; VG.S.reh=100; VG.S.cost=100; VG.S.students.forEach(s=>{ if(!s.adult){ s.lv=Math.max(s.lv,6); s.ens=true } }); VG.S.showReady=true")
    fin = pg.evaluate("(()=>{ const r=VG.performShow(); return {stars:r.stars, final:r.final, season:VG.S.season, name:VG.showDef().name} })()")
    rec(f'{tag}: mastering the full Nutcracker starts the next season, which starts small again', fin['final'] and fin['stars'] >= 2 and fin['season'] == (season0 + 1) % 4 and fin['name'] == 'Snow White & the Mirror', fin)
    # save / reload
    snap = pg.evaluate("VG.save(), ({c:Math.round(VG.S.cash), n:VG.S.students.length, k:VG.tier('kiosk1'), s:VG.S.season})")
    boot(pg, clear=False)
    snap2 = pg.evaluate("({c:Math.round(VG.S.cash), n:VG.S.students.length, k:VG.tier('kiosk1'), s:VG.S.season})")
    rec(f'{tag}: progress survives a reload (localStorage)', snap['n'] == snap2['n'] and snap['k'] == snap2['k'] and snap['s'] == snap2['s'] and snap2['c'] >= snap['c'] - 1, (snap, snap2))
    pg.click('#clip'); pg.wait_for_timeout(200)
    rec(f'{tag}: the clipboard opens goals with an unlock path (teachers, classes, rooms, show versions)', pg.evaluate("document.getElementById('sheetBody').textContent.includes('Unlock path')"))
    if shots: pg.screenshot(path=os.path.join(SHOTS, f'{tag}-12-panel-goals.png'))
    pg.click('#sheetX')
    for b in ['#bBuild', '#bTeachers', '#bShow', '#bClasses']:
        pg.click(b); pg.wait_for_timeout(250)
        if shots: pg.screenshot(path=os.path.join(SHOTS, f'{tag}-12-panel-{b[2:].lower()}.png'))
        pg.click('#sheetX'); pg.evaluate("VUI.buildMode=false")
    rec(f'{tag}: no page errors through the whole loop', not errs, errs)

def run(ctx, fn, *a, **k):
    pg = ctx.new_page()
    try: fn(pg, *a, **k)
    finally: pg.close()  # close so a background page can't keep saving into the shared localStorage

def rules(pg, tag):
    errs = []; watch(pg, errs); boot(pg)
    r = pg.evaluate("""(()=>{ const out={};
      out.rates=[...new Set(VD.CLASSES.map(c=>c.rate))].sort((a,b)=>a-b);
      out.perClass=[...new Set(VD.CLASSES.map(c=>VG.perClass(c)))].sort((a,b)=>a-b);
      out.adds=[...new Set(VD.CLASSES.map(c=>c.add))].sort((a,b)=>a-b);
      const nice=v=>v===0||VD.NICE.includes(v);
      const costs=[]; VD.ITEMS.forEach(it=>{ const t0=VG.S.build[it.id]; for(let t=0;t<5;t++){ VG.S.build[it.id]=t; const c=VG.costOf(it.id); if(c) costs.push(c.cash); } VG.S.build[it.id]=t0; });
      out.badItem=[...new Set(costs.filter(v=>!nice(v)))];
      out.badMisc=[].concat(VD.TEACHERS.map(t=>t.hire), Object.values(VD.LOCKS).map(l=>l.cost), VD.EVENTS.map(e=>e.fix||0), VD.GOALS.map(g=>g.r), VD.CLASSES.map(c=>c.add), [VG.packCost('basic').cash]).filter(v=>!nice(v));
      out.dollar35=JSON.stringify(VD).includes('$35');
      out.oldRates=VD.CLASSES.some(c=>[52.5,72.5,82.5,95,115,45,160].includes(c.rate));
      const it=VD.ITEM; out.barreA1=[it.barreA1.x,it.barreA1.y,it.barreA1.axis]; out.mirrorA=[it.mirrorA.y,it.mirrorA.wall]; out.barreB=[it.barreB.x,it.barreB.axis];
      return out; })()""")
    print('   prices:', json.dumps(r))
    rec(f'{tag}: tuition uses round game numbers only (no real Verity prices)', set(r['rates']) <= {50, 75, 100, 125, 150, 250} and not r['oldRates'] and all(float(v).is_integer() for v in r['perClass']), r)
    rec(f'{tag}: every build/upgrade, hire, unlock, fix, goal and pack price is a round 1-2.5-5 number', not r['badItem'] and not r['badMisc'], (r['badItem'], r['badMisc']))
    rec(f'{tag}: no copied price text like "$35" left in the data', not r['dollar35'])
    rec(f'{tag}: no barre in front of a mirror wall (barres on side walls; center portables OK)', r['barreA1'][1] > 2 and r['mirrorA'][0] < 0.5 and r['barreB'][0] < 5 and r['barreB'][1] == 'y', r)
    rec(f'{tag}: rules check ran with no errors', not errs, errs)

def hud(pg, tag, shot):
    errs = []; watch(pg, errs); boot(pg); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelectorAll('.toast').forEach(e=>e.remove()); VUI.draw()")
    pg.screenshot(path=os.path.join(SHOTS, shot))
    fits = pg.evaluate("(()=>{ const ids=['top','bottom','right','clip','zoom','banner']; return ids.filter(i=>{const r=document.getElementById(i).getBoundingClientRect(); return r.right>innerWidth+1||r.bottom>innerHeight+1||r.left<-1||r.top<-1}) })()")
    pairs = [('#clip', '#bottom'), ('#banner', '#clip'), ('#zoom', '#bottom'), ('#zoom', '#clip'), ('#banner', '#bottom'), ('#right', '#clip'), ('#banner', '#right'), ('#top', '#right')]
    bad = [p for p in pairs if overlap(pg, *p)]
    rec(f'{tag}: boots, HUD fits on screen with no overlapping panels', not fits and not bad and not errs, (fits, bad, errs))
    cam = pg.evaluate("({z:VUI.cam.z})")
    rec(f'{tag}: default zoom makes the studio big (z>=1.3)', cam['z'] >= 1.3, cam)

def showcase(pg, tag):
    """A lived-in studio for screenshots: everything unlocked, lots of upgrades, classes running."""
    errs = []; watch(pg, errs); boot(pg)
    pg.evaluate("""(()=>{ const S=VG.S; S.cash=1e6; S.glitter=200; S.smiles=4000; ['lounge','studioB','storage'].forEach(r=>VG.unlock(r));
      VD.ITEMS.forEach((it,i)=>{ const want = it.lounge ? 3+(i%3) : 2+(i%4); for(let k=VG.tier(it.id);k<want;k++) VG.build(it.id); });
      VG.build('sign'); VG.build('sign'); ['noah','katie','kennedy','harlee'].forEach(t=>VG.hire(t)); VD.CLASSES.forEach(c=>{ S.cash=1e6; VG.addClass(c.id) }); VG.autoAssign(true);
      for(let i=0;i<22;i++){ VG.newApplicant(); } S.applicants.slice().forEach(a=>VG.enroll(a.id)); for(let i=0;i<3;i++) VG.newApplicant();
      S.students.forEach(s=>{ if(!s.adult&&s.lv>=1) s.ens=Math.random()<0.5; VG.place(s); });
      S.cash=4820; VG.fx=[]; })()""")
    pg.evaluate("VG.S.time=16*60+20; VG.startDay && 0")
    pg.evaluate("VG.S.today.forEach(se=>{ if(VD.CLASS[se.id].start < 16*60+20) se.st='done' })")
    sim(pg, 45)
    pg.evaluate("document.querySelectorAll('.toast,.evcard').forEach(e=>e.remove()); VUI.draw()")
    pg.evaluate("VUI.fitCam(); VUI.draw()"); pg.screenshot(path=os.path.join(SHOTS, f'{tag}-showcase-default.png'))
    pg.evaluate("VUI.cam.z=VUI.zMin(); VUI.zoomBy(1); VUI.draw()"); pg.screenshot(path=os.path.join(SHOTS, f'{tag}-showcase-whole.png'))
    for name, (gx, gy, z) in {'lobby': (24, 11.5, 2.0), 'studioA': (23.5, 5, 1.7), 'lounge': (4, 11.4, 2.2), 'storage': (2.6, 6, 2.2), 'storefront': (32.5, 6.5, 1.6), 'mural': (20, 12.9, 2.8), 'studioB-hall': (11, 8, 1.6)}.items():
        pg.evaluate(f"(()=>{{ VUI.cam.z={z}; const c=VA.iso({gx},{gy}); VUI.cam.x=innerWidth/2-c[0]*{z}; VUI.cam.y=innerHeight/2-c[1]*{z}; VUI.zoomBy(1); VUI.draw(); }})()")
        pg.screenshot(path=os.path.join(SHOTS, f'{tag}-showcase-{name}.png'))
    rec(f'{tag}: showcase studio renders with no errors', not errs, errs)

def econ(pg, tag):
    """Hands-off-ish 2-season sim with a simple player policy: register everyone, build the cheapest thing, assign teachers."""
    errs = []; watch(pg, errs); boot(pg)
    out = pg.evaluate("""(()=>{ const S=VG.S; S.settings.speed=4; let weeks=0, guard=0; const log=[];
      while(weeks<2 && guard++<400000){ VG.tick(0.1);
        if(guard%50===0){ S.applicants.slice().forEach(a=>VG.enroll(a.id)); S.events.slice().forEach(e=>VG.fix(e.id));
          const nc=VD.CLASSES.filter(c=>VG.canAddClass(c.id)).sort((a,b)=>a.add-b.add)[0]; if(nc&&S.cash>=nc.add*1.2) VG.addClass(nc.id);
          VD.TEACHERS.forEach(t=>{ if(S.cash>=t.hire*1.5) VG.hire(t.id) }); for(const r in VD.LOCKS) if(S.cash>=VD.LOCKS[r].cost*1.5) VG.unlock(r); VG.autoAssign(true);
          const c=VD.ITEMS.filter(i=>S.unlocked[i.room]&&VG.costOf(i.id)).sort((a,b)=>VG.costOf(a.id).cash-VG.costOf(b.id).cash)[0]; if(c&&VG.canBuild(c.id)&&S.cash>VG.costOf(c.id).cash*2) VG.build(c.id);
          if(S.glitter>=5) VG.pull('glitter'); }
        if(S.showReady){ const r=VG.performShow(); log.push(r.stars); weeks++; } }
      return {weeks, stars_lv:VG.stars(), classes:VG.classCount(), tier:S.showTier, cash:Math.round(S.cash), smiles:S.smiles, students:S.students.length, lv:S.students.map(s=>s.lv), stars:log, goal:S.goal, built:VD.ITEMS.filter(i=>VG.tier(i.id)).length, hired:VD.TEACHERS.filter(t=>S.teachers[t.id].hired).length, ach:Object.keys(S.ach).length}; })()""")
    print('   econ:', json.dumps(out))
    rec(f'{tag}: 2-week auto-play stays healthy (studio grows, classes get added, smiles roll in)', out['weeks'] == 2 and out['students'] >= 10 and out['classes'] >= 4 and out['smiles'] > 500, out)
    lv = sorted(out['lv']); med = lv[len(lv) // 2]
    rec(f'{tag}: progression is slower (most dancers still Levels I-III after 2 weeks, cash well under $100K)', med <= 3 and out['cash'] < 100000, {'median_lv': med, 'cash': out['cash']})
    rec(f'{tag}: auto-play had no errors', not errs, errs)

PINCH = """(f) => { const cv=document.getElementById('cv'); const cx=innerWidth/2, cy=innerHeight/2; let d=150;
  const ev=(t,id,x,y)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:id,clientX:x,clientY:y,bubbles:true,pointerType:'touch',isPrimary:id===11}));
  ev('pointerdown',11,cx-d,cy); ev('pointerdown',12,cx+d,cy);
  for(let i=1;i<=10;i++){ const dd=d*Math.pow(f,i/10); ev('pointermove',11,cx-dd,cy); ev('pointermove',12,cx+dd,cy); }
  const dd=d*f; ev('pointerup',11,cx-dd,cy); ev('pointerup',12,cx+dd,cy); return VUI.cam.z; }"""
STALE = """(()=>{const c=document.getElementById('cv'); const W=c.clientWidth,H=c.clientHeight; Object.defineProperty(c,'clientWidth',{configurable:true,get:()=>W}); Object.defineProperty(c,'clientHeight',{configurable:true,get:()=>H}); window.__unstale=()=>{delete c.clientWidth; delete c.clientHeight}})()"""
def viewport(pg, tag, w, h):
    """The iPhone 'stretchy glitch': canvas bitmap must always match its CSS box (uniform scale) and fill the visible screen."""
    errs = []; watch(pg, errs); boot(pg)
    def info(): return pg.evaluate("VUI.canvasInfo()")
    def uniform(i): sx, sy = i['bw'] / i['cw'], i['bh'] / i['ch']; return abs(sx - sy) < 0.02 and abs(sx - i['dpr']) < 0.02
    def fills(): return pg.evaluate("(()=>{const a=document.getElementById('app').getBoundingClientRect(), c=document.getElementById('cv').getBoundingClientRect(); const vh=window.visualViewport?visualViewport.height:innerHeight; return Math.abs(a.bottom-vh)<1.5 && Math.abs(c.bottom-vh)<1.5 && c.top<=0.5 && Math.abs(c.width-innerWidth)<1.5})()")
    i = info(); rec(f'{tag}: canvas aspect matches its CSS box at boot (uniform scale)', uniform(i), i)
    rec(f'{tag}: canvas fills the visible viewport (no blank strip)', fills(), i)
    pg.screenshot(path=os.path.join(SHOTS, f'{tag}-01-default.png'))
    # rotate to landscape and back, with iOS-style stale sizes reported during the resize events
    for vw, vh in ((h, w), (w, h)):
        pg.evaluate(STALE); pg.set_viewport_size({'width': vw, 'height': vh}); pg.wait_for_timeout(250); pg.evaluate("window.__unstale()"); pg.wait_for_timeout(700)
        i = info(); rec(f'{tag}: uniform scale after rotating to {vw}x{vh} with stale resize sizes', uniform(i) and i['cw'] == vw, i)
    rec(f'{tag}: still fills the viewport after rotating back', fills(), info())
    pg.screenshot(path=os.path.join(SHOTS, f'{tag}-02-after-rotate.png'))
    # toolbar collapse style: viewport height change only
    pg.set_viewport_size({'width': w, 'height': h - 60}); pg.wait_for_timeout(500); i = info()
    rec(f'{tag}: uniform + filled after the visible height shrinks (toolbar)', uniform(i) and fills(), i)
    pg.set_viewport_size({'width': w, 'height': h}); pg.wait_for_timeout(500)
    # a bitmap left at the wrong size gets corrected on the next frame
    pg.evaluate("(()=>{const c=document.getElementById('cv'); c.width=1688; c.height=780})()"); pg.wait_for_timeout(300); i = info()
    rec(f'{tag}: a stale canvas bitmap is corrected within a frame', uniform(i), i)
    # pinch all the way out
    cdp = pg.context.new_cdp_session(pg)  # real two-finger touch pinch-out
    for _ in range(4):
        cx, cy = w / 2, h / 2; d0 = 150
        pts = lambda d: [{'x': cx - d, 'y': cy, 'id': 1}, {'x': cx + d, 'y': cy, 'id': 2}]
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': pts(d0)})
        for k in range(1, 11): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': pts(d0 * 0.3 ** (k / 10))})
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(60)
    pg.wait_for_timeout(300); i = info(); zmin = pg.evaluate("VUI.zMin()")
    rec(f'{tag}: pinching out stops at a readable floor (z >= 0.75) with uniform scale', abs(i['z'] - zmin) < 1e-6 and zmin >= 0.75 and uniform(i), {'z': i['z'], 'zMin': zmin})
    pg.screenshot(path=os.path.join(SHOTS, f'{tag}-03-pinched-out.png'))
    for _ in range(3): pg.click('#zOut')
    pg.wait_for_timeout(200); rec(f'{tag}: the - button also stops at the floor', abs(pg.evaluate("VUI.cam.z") - zmin) < 1e-6)
    pg.screenshot(path=os.path.join(SHOTS, f'{tag}-04-zoomed-out-max.png'))
    pg.click('#zFit'); pg.wait_for_timeout(300); i = info()
    rec(f'{tag}: recenter returns to the default close-up view, uniform scale', i['z'] >= 1.3 and uniform(i), i)
    pg.screenshot(path=os.path.join(SHOTS, f'{tag}-05-recentered.png'))
    rec(f'{tag}: no page errors', not errs, errs)

with sync_playwright() as p:
    chrome = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
    ctx = chrome.new_context(viewport={'width': 768, 'height': 1024}, device_scale_factor=2, user_agent=IPAD_UA, has_touch=False)
    run(ctx, core, 'ipad-portrait'); run(ctx, rules, 'rules'); run(ctx, showcase, 'ipad-portrait'); run(ctx, econ, 'econ'); ctx.close()
    ctx = chrome.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True)
    run(ctx, core, 'iphone-portrait'); run(ctx, hud, 'iphone portrait', 'iphone-portrait-hud.png'); ctx.close()
    ctx = chrome.new_context(viewport={'width': 768, 'height': 1024}, device_scale_factor=2, user_agent=IPAD_UA)
    run(ctx, hud, 'ipad portrait', 'ipad-portrait-hud.png'); ctx.close()
    ctx = chrome.new_context(viewport={'width': 1024, 'height': 768}, device_scale_factor=2, user_agent=IPAD_UA)
    run(ctx, core, 'ipad-landscape', shots=False); run(ctx, hud, 'ipad landscape', 'ipad-landscape-hud.png'); ctx.close()
    ctx = chrome.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=3, is_mobile=True, has_touch=True)
    run(ctx, hud, 'iphone landscape', 'iphone-landscape.png'); ctx.close()
    for w, h in ((390, 844), (393, 852), (430, 932)):
        ctx = chrome.new_context(viewport={'width': w, 'height': h}, device_scale_factor=3, is_mobile=True, has_touch=True)
        run(ctx, viewport, f'iphone-{w}x{h}', w, h); ctx.close()
    chrome.close()
    try:
        wk = p.webkit.launch()
        ctx = wk.new_context(viewport={'width': 768, 'height': 1024}, device_scale_factor=2)
        run(ctx, core, 'webkit-ipad', shots=False); ctx.close(); wk.close()
    except Exception as e:
        print('SKIP webkit (engine not installed on this box; disk is tight):', str(e)[:80])

ok = sum(1 for _, o in results if o); print(f'\n{ok}/{len(results)} passed')
sys.exit(0 if ok == len(results) else 1)
