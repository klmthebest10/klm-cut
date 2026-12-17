import asyncio, json
from playwright.async_api import async_playwright
from test4 import ARGS, URL

FILES = """async (names) => { const fs = []; for (const n of names) { const b = await (await fetch('/__t/' + n)).blob(); fs.push(new File([b], n, { type: n.endsWith('.mp4') ? 'video/mp4' : n.endsWith('.mp3') ? 'audio/mpeg' : 'image/jpeg' })); } window.__files = fs; return fs.length; }"""

async def main():
    errs = []
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = await br.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        await pg.goto(URL); await pg.wait_for_timeout(800)
        R = lambda n, v: print(n, json.dumps(v, ensure_ascii=False), flush=True)
        await pg.evaluate("pickFiles = async () => (window.__files || []); window.__files = []; window.showSaveFilePicker = undefined;")
        R('counts', await pg.evaluate("[TEMPLATES.length, MOTION_TEMPLATES.length, MUSIC.length, MOTION_PRESETS.length, TEXT_MOTIONS.length]"))
        await pg.evaluate("Templates.open(); 0"); await pg.wait_for_timeout(400)
        R('gallery', await pg.evaluate("[$$('.tpl-grid .tile').length, $$('.tpl-cats .chip').length]"))
        await pg.screenshot(path='/home/claude/tests/gallery.png')
        await pg.click('.tpl-cats .chip >> text=Bisnis'); await pg.wait_for_timeout(100)
        R('bisnis', await pg.evaluate("$$('.tpl-grid .tile .nm').map(e=>e.textContent)"))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        # semua templat motion dengan slot kosong
        bad = []
        ids = await pg.evaluate("MOTION_TEMPLATES.map(t=>t.id)")
        for tid in ids:
            r = await pg.evaluate("""async (id) => { const t = TEMPLATES.find(x=>x.id===id); try { await Templates.use(t); } catch(e) { return {id, err: String(e)}; }
              const p = P(); const tot = projDuration(); for (const f of [.1, .5, .9]) await Engine.renderAt(tot * f);
              return { id, slots: p.clips.filter(c=>c.slot).length, texts: p.clips.filter(c=>c.tplText).length, music: p.clips.filter(c=>c.tplMusic).length, dur: +tot.toFixed(2), tracks: p.tracks.length }; }""", tid)
            if r.get('err') or not r['slots'] or (await pg.evaluate("!!TEMPLATES.find(x=>x.id==='%s').music" % tid) and not r['music']): bad.append(r)
            print(' ', r, flush=True)
        R('bad', bad)
        await pg.screenshot(path='/home/claude/tests/tpledit.png')
        # dengan file pengguna
        R('files', await pg.evaluate(FILES, ['v1.mp4', 'p1.jpg', 'p2.jpg']))
        r = await pg.evaluate("""async () => { await Templates.use(TEMPLATES.find(x=>x.id==='velocity')); const s = P().clips.filter(c=>c.slot); return s.map(c=>[c.type, c.curve ? c.curve.id : null, +c.dur.toFixed(2), c.motion]); }""")
        R('velocity w/ files', r)
        await pg.evaluate(FILES, ['p2.jpg'])
        r = await pg.evaluate("""async () => { const c = P().clips.find(c=>c.slot===1); const d0 = c.dur; await Templates.replaceSlot(c); return [c.type, mediaById(c.mediaId).name, +d0.toFixed(2), +c.dur.toFixed(2), c.motion, !!(c.kf && c.kf.scale)]; }""")
        R('replaceSlot', r)
        await pg.evaluate(FILES, ['p1.jpg', 'v1.mp4'])
        R('replaceAll', await pg.evaluate("Templates.replaceAll().then(()=>P().clips.filter(c=>c.slot).map(c=>mediaById(c.mediaId).name))"))
        R('replaceMusic', await pg.evaluate("Templates.replaceMusic('trap').then(()=>P().clips.filter(c=>c.tplMusic).map(c=>[c.name,+c.dur.toFixed(2)]))"))
        R('velocity durs', await pg.evaluate("P().clips.filter(c=>c.slot).map(c=>[c.type, +c.dur.toFixed(3), +c.start.toFixed(2)])"))
        await pg.evaluate("Templates.use(TEMPLATES.find(x=>x.id==='flashsale'))")
        await pg.evaluate("Panels.show('tplEdit')"); await pg.wait_for_timeout(200)
        ta = pg.locator('.tpl-ta').first
        await ta.fill('Teks baru saya')
        R('text edit', await pg.evaluate("P().clips.filter(c=>c.tplText).map(c=>c.text).slice(0,2)"))
        R('panel', await pg.evaluate("[$$('.slot-grid .tile').length, $$('.tpl-ta').length, $$('#asset-body .chips .chip').length]"))
        # preset gerak
        r = await pg.evaluate("""async () => { const v = P().clips.find(c=>c.slot && c.type==='video'), im = P().clips.find(c=>c.slot && c.type==='image'); const out = [];
          for (const m of MOTION_PRESETS) { for (const c of [v, im]) { if (!c) continue; Motion.apply(c, m.id, {quiet:true}); await Engine.renderAt(c.start + c.dur*.5); } out.push(m.id); }
          Motion.remove(v); return [out.length, v.motion, v.curve]; }""")
        R('motion presets', r)
        r = await pg.evaluate("""async () => { const t = P().clips.find(c=>c.type==='text'); for (const m of TEXT_MOTIONS) { TextMotion.apply(t, m.id); await Engine.renderAt(t.start + .3); } return t.anim; }""")
        R('text motions', r)
        # inspector tab Gerak
        R('insp', await pg.evaluate("(()=>{ const v=P().clips.find(c=>c.slot); App.select([v.id]); Insp.tabs[v.type]='Gerak'; Insp.render(); return $$('#inspector .mo-grid .tile').length; })()"))
        await pg.screenshot(path='/home/claude/tests/motion_insp.png')
        # ekspor templat jedag
        await pg.evaluate("window.__files=[]")
        await pg.evaluate("Templates.use(TEMPLATES.find(x=>x.id==='jedag'))")
        await pg.evaluate("Exporter.run({res:480,fps:30,q:'low',fmt:'mp4',audio:true,name:'jedag'}); 0")
        b = []
        for i in range(150):
            await pg.wait_for_timeout(1000)
            b = await pg.evaluate("$$('.modal .m-f .btn').map(x=>x.textContent)")
            if any('Simpan' in x for x in b): break
        R('export', [b, await pg.evaluate("$$('.modal .m-b').map(x=>x.innerText.replace(/\\n/g,' ').slice(0,80))")])
        await pg.keyboard.press('Escape')
        # mobile
        await pg.set_viewport_size({'width': 390, 'height': 800}); await pg.wait_for_timeout(500)
        await pg.evaluate("App.openPanel('tplEdit')"); await pg.wait_for_timeout(400)
        await pg.screenshot(path='/home/claude/tests/m_tpledit.png')
        R('ERRS', errs[:10])
        await br.close()

asyncio.run(main())
