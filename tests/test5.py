import asyncio, json
from playwright.async_api import async_playwright
from test4 import ARGS, LOAD, URL
async def main():
    errs=[]
    async with async_playwright() as pw:
        br = await pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await (await br.new_context(viewport={'width':1440,'height':900}, accept_downloads=True)).new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(600)
        print(await pg.evaluate(LOAD, ['talk.mp4','music.mp3']))
        await pg.evaluate("(async()=>{ S.time=0; Dyn.add('circle'); Dyn.add('progress'); const c=clipsOn(mainTrack().id)[0]; Grade.ensure(c).look='teal'; Smart.autoZoom(c,'in'); App.select([c.id]); Insp.tabs.video='Grading'; Insp.render(); Panels.show('smart'); await Engine.renderAt(3); })()")
        await pg.wait_for_timeout(800)
        await pg.screenshot(path='/home/claude/tests/editor.png')
        await pg.evaluate("Exporter.run({res:480,fps:30,q:'low',fmt:'mp4',audio:true,name:'uji'}); 0")
        for i in range(120):
            await pg.wait_for_timeout(1000)
            b = await pg.evaluate("$$('.modal .m-f .btn').map(x=>x.textContent)")
            if any('Simpan' in x for x in b): break
        print('export modal', b, i)
        print('info', await pg.evaluate("$$('.modal .m-b').map(x=>x.innerText.slice(0,160))"))
        print('ERRS', errs)
        await br.close()
asyncio.run(main())
