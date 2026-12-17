"""Offline integration test. Use Chrome for Testing with extension support."""
from pathlib import Path
import os,tempfile,json
from playwright.sync_api import sync_playwright
ext=Path(os.getenv("EXT_DIR","extension")).resolve()
fixture='''<meta charset="utf-8"><div id="grok-content-area" role="main"><div data-composer-field><textarea dir="auto"></textarea></div></div>'''
snapshot=os.getenv('GROK_HTML')
if snapshot: fixture=Path(snapshot).read_text()
with sync_playwright() as pw,tempfile.TemporaryDirectory() as tmp:
 inject=os.getenv("INJECT_ONLY")=="1"
 b=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH")) if inject else pw.chromium.launch_persistent_context(tmp,executable_path=os.environ.get('CHROMIUM_PATH'),channel='chromium',args=[f'--disable-extensions-except={ext}',f'--load-extension={ext}'])
 page=b.new_page()
 def route(r):
    if r.request.resource_type!='document': return r.abort()
    r.fulfill(content_type='text/html; charset=utf-8',body=fixture,headers={'Content-Security-Policy':"script-src 'unsafe-eval'; default-src 'none'; style-src 'unsafe-inline'"})
 page.route('**/*',route)
 page.goto('https://grok.com/')
 if inject:
    manifest=json.loads((ext/'manifest.json').read_text())
    spec=manifest['content_scripts'][0]
    assert set(spec['matches'])=={'https://grok.com/*','https://chatgpt.com/*','https://chat.openai.com/*'}
    for name in spec['css']: page.add_style_tag(path=str(ext/name))
    for name in spec['js']: page.evaluate((ext/name).read_text())
 page.wait_for_selector('html.rastix-grok.vazir-font-ready',timeout=5000,state='attached')
 box=page.locator('[data-composer-field] textarea').first
 for value,direction in [('سلام Grok','rtl'),('Hello Grok','ltr')]:
    box.fill(value)
    assert box.evaluate('(e)=>[e.dir,getComputedStyle(e).direction,e.selectionStart,e.value,e.hasAttribute("data-vz-dir")]')==['auto',direction,len(value),value,False]
    assert 'VazirmatnExt' in box.evaluate('e=>getComputedStyle(e).fontFamily')
 print('Grok composer PASS')
 page.evaluate("""()=>document.querySelector('#grok-content-area').insertAdjacentHTML('afterbegin',`<article id="testmsg"><div id="fa">برای <strong>Grok</strong> تست کن</div><div id="en">Build ۱۲۳۴۵۶</div><p id="stream">Test</p><pre id="snippet"><code>print('سلام')</code></pre><h3 id="headtest">Report</h3><table><tr><th>Title</th><td id="cell">سلام</td></tr></table><svg><text id="tick">توسعه</text></svg><div class="katex"><span id="eq">الف</span></div></article>`)""")
 page.wait_for_function("document.getElementById('fa').dir==='rtl'",timeout=4000)
 page.evaluate("document.querySelector('#stream').firstChild.data='این تست Grok است'")
 page.wait_for_function("document.getElementById('stream').dir==='rtl'",timeout=4000)
 assert page.evaluate("""()=>{const g=id=>getComputedStyle(document.getElementById(id));return g('en').direction==='ltr'&&g('snippet').direction==='ltr'&&g('cell').textAlign==='center'&&g('headtest').textAlign==='center'&&g('tick').fontFamily.includes('VazirmatnExt')&&!document.querySelector('#eq').dir}""")
 page.evaluate("document.querySelector('#stream').textContent='English test'")
 page.wait_for_function("!document.getElementById('stream').dir",timeout=4000)
 for host,active in [] if inject else [('chatgpt.com',True),('chat.openai.com',True),('x.com',False),('other.grok.com',False)]:
    page.goto('https://'+host+'/')
    page.wait_for_timeout(350)
    assert page.evaluate("document.documentElement.classList.contains('vazir-font-ready')") == active,host
    assert not page.evaluate("document.documentElement.classList.contains('rastix-grok')")
 print('PASS mixed text, streaming, table, code, math, SVG')
 b.close()
