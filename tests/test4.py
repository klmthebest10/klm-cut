import asyncio, json, sys
from playwright.async_api import async_playwright

URL = 'http://127.0.0.1:8765/'
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-gl=angle', '--no-sandbox', '--autoplay-policy=no-user-gesture-required']

LOAD = """async (names) => {
  const fs = [];
  for (const n of names) { const b = await (await fetch('/__t/' + n)).blob(); fs.push(new File([b], n, { type: b.type || (n.endsWith('.mp4') ? 'video/mp4' : 'audio/mpeg') })); }
  await App.receiveFiles(fs);
  for (let i = 0; i < 100 && P().media.some(m => !m.duration); i++) await sleep(100);
  return P().media.map(m => [m.name, m.type, +m.duration.toFixed(2), m.hasAudio]);
}"""

async def main():
    errs = []
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = await br.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
        pg = await ctx.new_page()
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(800)
        R = lambda name, v: print(name, json.dumps(v, ensure_ascii=False))
        R('hub cards', await pg.evaluate("$$('#hub .hub-card').length"))
        await pg.keyboard.press('Control+k'); await pg.wait_for_timeout(200)
        R('palette home', await pg.evaluate("$$('.pal-it').length"))
        await pg.keyboard.press('Escape')
        R('media', await pg.evaluate(LOAD, ['talk.mp4']))
        await pg.wait_for_timeout(600)
        R('clips', await pg.evaluate("P().clips.map(c=>[c.type,c.start,+c.dur.toFixed(2)])"))
        # palette in editor
        await pg.keyboard.press('Control+k'); await pg.wait_for_timeout(200)
        await pg.fill('.pal-in', 'hapus jeda')
        R('palette filter', await pg.evaluate("$$('.pal-it').map(e=>e.textContent)"))
        await pg.keyboard.press('Escape')
        # silence detection
        sil = await pg.evaluate("Smart.findSilences({db:-40,min:.6,pad:.12,auto:true}).then(r=>r.map(x=>x.map(v=>+v.toFixed(2))))")
        R('silences', sil)
        R('cut', await pg.evaluate("(()=>{Hist.save(); const t=Smart.cutRanges(%s,{allTracks:true}); App.changed({tl:true}); return [+t.toFixed(2), +projDuration().toFixed(2), P().clips.length];})()" % json.dumps(sil)))
        await pg.evaluate("Hist.doUndo()"); await pg.wait_for_timeout(300)
        R('undo dur', await pg.evaluate("+projDuration().toFixed(2)"))
        # scene detection (auto-closes its progress modal)
        await pg.evaluate("Smart.detectScenes(P().clips[0])")
        await pg.wait_for_timeout(500)
        R('scenes', await pg.evaluate("clipsOn(mainTrack().id).map(c=>[+c.start.toFixed(2),+c.dur.toFixed(2)])"))
        await pg.evaluate("Hist.doUndo()"); await pg.wait_for_timeout(300)
        # grading
        g = await pg.evaluate("""(async()=>{
          const c = P().clips[0]; App.select([c.id]); await Engine.renderAt(1);
          const px = () => { const gl = Renderer.gl, d = new Uint8Array(4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(Renderer.W>>1, Renderer.H>>1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, d); return Array.from(d.slice(0,3)); };
          const a = px();
          const G = Grade.ensure(c); G.look = 'noir'; Grade.changed(); await Engine.renderAt(1); const b = px();
          G.look = null; G.curves.m = [[0,0],[.5,.8],[1,1]]; Grade.changed(); await Engine.renderAt(1); const cc = px();
          G.curves.m = [[0,0],[1,1]]; G.hsl = { blue: { h: 0, s: -100, l: 0 } }; Grade.changed(); await Engine.renderAt(1); const d = px();
          let cube = 'LUT_3D_SIZE 2\\n'; for (let b=0;b<2;b++) for (let g=0;g<2;g++) for (let r=0;r<2;r++) cube += (1-r)+' '+(1-g)+' '+(1-b)+'\\n';
          G.hsl = {}; G.lut = Grade.parseCube(cube, 'invert'); Grade.changed(); await Engine.renderAt(1); const e = px();
          return { a, noir: b, curve: cc, hsl: d, lutInvert: e, active: Grade.active(G) };
        })()""")
        R('grade', g)
        await pg.evaluate("P().clips[0].grade = null")
        # inspector tabs render
        tabs = await pg.evaluate("""(()=>{ const c=P().clips[0]; App.select([c.id]); const out=[]; for (const [n] of TABS.video) { Insp.tabs.video=n; Insp.render(); out.push([n, $$('#inspector .sec').length || $$('#inspector .ins-body > *').length]); } return out; })()""")
        R('insp tabs', tabs)
        # dynamic layers
        dy = await pg.evaluate("""(async()=>{ Dyn.add('bars'); await Dyn.ensure(); Dyn.add('progress'); await Engine.renderAt(2); return [!!Dyn.data, Dyn.frames, P().clips.filter(c=>c.sk&&c.sk.type==='dyn').map(c=>clipName(c))]; })()""")
        R('dyn', dy)
        # captions + viral style
        cap = await pg.evaluate("""(async()=>{ Captions.makeClips([{start:0,end:2,text:'Ini cara mudah membuat 3 video viral'},{start:2,end:4,text:'Ikuti langkahnya sekarang juga'}]);
          CapStyles.applyAll('pop'); const caps=P().clips.filter(c=>c.cap); await Engine.renderAt(1);
          CapStyles.chunkAll(3); return [caps.map(c=>c.kw), P().clips.filter(c=>c.cap).length, caps[0].style.upper]; })()""")
        R('captions', cap)
        # tracking: text over the video
        tr = await pg.evaluate("""(async()=>{ S.time=0.5; const t = App.addTextClip({}, 'Ikut', {dur:3}); t.x=-.1; t.y=-.1; App.select([t.id]); await Tracker.run(t, {size:12}); return [t.kf && t.kf.x ? t.kf.x.length : 0, t.tracked && !!t.tracked.target]; })()""")
        R('track', tr)
        # auto zoom
        R('zoom', await pg.evaluate("(()=>{const c=clipsOn(mainTrack().id)[0]; Smart.autoZoom(c,'ken'); return Object.keys(c.kf).filter(k=>c.kf[k]&&c.kf[k].length);})()"))
        # gif encode
        R('gif', await pg.evaluate("(()=>{ const f=new Uint8Array(16*16); for(let i=0;i<f.length;i++) f[i]=i%252; const b=Gif.encode([f,f.map(x=>251-x)],16,16,8); return b.size; })()"))
        # gif export via UI
        async with pg.expect_download(timeout=60000) as dl:
            await pg.evaluate("delete window.showSaveFilePicker; window.showSaveFilePicker=undefined; Gif.opt={width:320,fps:8,from:0,to:1.5}; Gif.export(); 0")
            await pg.wait_for_timeout(300)
            await pg.click('.modal .m-f .btn.accent')
        d = await dl.value
        p = await d.path()
        head = open(p, 'rb').read(6)
        R('gif export', [d.suggested_filename, head.decode(), __import__('os').path.getsize(p)])
        # transcript dialog
        await pg.evaluate("Smart.transcript()"); await pg.wait_for_timeout(200)
        n_items = await pg.evaluate("$$('.tr-item').length")
        await pg.click('.tr-item >> nth=0')
        await pg.click('.modal .m-f .btn.accent'); await pg.wait_for_timeout(300)
        R('transcript', [n_items, +await pg.evaluate("+projDuration().toFixed(2)")])
        # auto short
        await pg.evaluate("Smart.shortOpt=null; Smart.autoShort(); 0"); await pg.wait_for_timeout(300)
        await pg.evaluate("Smart.shortOpt.reframe=false; Smart.shortOpt.len=15")
        await pg.click('.modal .m-f .btn.accent')
        for _ in range(60):
            await pg.wait_for_timeout(500)
            nm = await pg.evaluate("P() && P().name")
            if nm and nm.startswith('Short'): break
        R('short', await pg.evaluate("[P().name, P().ratio, P().width+'x'+P().height, clipsOn(mainTrack().id).map(c=>[+c.in.toFixed(1),+c.dur.toFixed(1)])]"))
        # smart panel + mobile
        await pg.evaluate("Panels.show('smart')"); R('smart panel', await pg.evaluate("[$$('.sm-card').length, $$('#asset-body .tile').length]"))
        await pg.set_viewport_size({'width': 390, 'height': 800}); await pg.wait_for_timeout(500)
        R('mobile toolbar', await pg.evaluate("$$('#m-toolbar .mt span').map(s=>s.textContent).slice(0,4)"))
        await pg.evaluate("App.openPanel('smart')"); await pg.wait_for_timeout(300)
        R('mobile smart', await pg.evaluate("$$('#sheet .sm-card').length"))
        await pg.screenshot(path='/home/claude/tests/m_smart.png')
        await pg.evaluate("App.closeSheet(); App.closeProject()"); await pg.wait_for_timeout(600)
        await pg.screenshot(path='/home/claude/tests/m_home.png')
        await pg.set_viewport_size({'width': 1440, 'height': 900}); await pg.wait_for_timeout(500)
        await pg.screenshot(path='/home/claude/tests/home.png')
        print('ERRS', [e for e in errs if 'favicon' not in e][:12])
        await br.close()

if __name__ == "__main__": asyncio.run(main())
