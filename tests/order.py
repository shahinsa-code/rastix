import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
d=Path('extension')
m=json.loads((d/'manifest.json').read_text())['content_scripts'][0]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'])
 p=b.new_page()
 t='<table><tr><th>اقدام تو</th><th>توانمندی مرتبط</th></tr><tr><td>تشخیص مشکل هنگام استفاده از ChatGPT</td><td>مسئله‌یابی</td></tr></table>'
 en=t.replace('اقدام تو','Action').replace('توانمندی مرتبط','Skill').replace('تشخیص مشکل هنگام استفاده از ChatGPT','Testing').replace('مسئله‌یابی','Analysis')
 html=''.join(f'<article dir="{direction}" class="markdown">{lead}{tab}</article>' for direction,lead,tab in [('auto','',t),('auto','<p>این جدول است</p>',t+ '<p>English</p>'),('rtl','',t),('ltr','',t),('auto','',en),('auto','<p>English</p>',t),('rtl','',en.replace('<table>','<table dir="ltr">')),('auto','',t.replace('<table>','<table dir="auto">'))])
 p.set_content('<style>table{width:960px}</style><main>'+html+'</main>')
 order=lambda:p.evaluate("()=>Array.from(document.querySelectorAll('table'),t=>t.rows[0].cells[0].getBoundingClientRect().x>t.rows[0].cells[1].getBoundingClientRect().x?'R':'L').join('')")
 before=order()
 for f in m['css']: p.add_style_tag(path=str(d/f))
 for f in m['js']:p.evaluate((d/f).read_text())
 p.wait_for_timeout(500)
 print(before,order())
 assert order()==before
 assert p.evaluate("""()=>document.fonts.check('16px VazirmatnExt')&&[...document.querySelectorAll('th,td')].every(e=>{let s=getComputedStyle(e);return s.textAlign==='center'&&s.fontFamily.includes('VazirmatnExt')})""")
 p.evaluate("document.querySelector('main').insertAdjacentHTML('beforeend', '<article dir=auto>'+argumentsX+'</article>')".replace('argumentsX',json.dumps(t)))
 p.wait_for_timeout(350)
 assert order()==before+'R'
 b.close()
