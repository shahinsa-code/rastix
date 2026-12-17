import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
 page=b.new_page()
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content('<meta charset=utf-8><main><svg xmlns="http://www.w3.org/2000/svg" class="recharts-surface" width="800" height="100"><g class="recharts-cartesian-axis"><text font-family="Arial" text-anchor="middle" x="110" y="40" font-size="14"><tspan id="tick" style="font-family: Arial">توسعه Web</tspan></text><text id="num" x="20" y="20" style="font-family:Arial">100</text></g><rect id="bar" width="20" height="30" fill="blue"/><g data-icon="test"><text id="icon" style="font-family:monospace">G</text></g></svg><div class="katex"><svg><text id="math" style="font-family:serif">x</text></svg></div><div id="later"></div></main>')
 page.add_style_tag(path='extension/style.css')
 for name in ['content.js','font.js','charts.js']:page.evaluate((Path('extension')/name).read_text())
 page.wait_for_timeout(350)
 res=page.evaluate("""()=>{const tick=document.getElementById('tick'),num=document.getElementById('num'),g=getComputedStyle;return {font:g(tick).fontFamily,num:g(num).fontFamily,anchor:g(tick).textAnchor,size:g(tick).fontSize,icon:g(document.getElementById('icon')).fontFamily,math:g(document.getElementById('math')).fontFamily,bar:document.getElementById('bar').getAttribute('fill'),attrs:tick.getAttribute('dir')}}""")
 print(res)
 assert 'VazirmatnExt' in res['font'] and 'VazirmatnExt' in res['num'] and res['anchor']=='middle' and res['size']=='14px' and res['icon']=='monospace' and res['math']=='serif' and res['bar']=='blue' and res['attrs'] is None
 page.evaluate("""()=>{later.innerHTML='<svg><text id="dynamic" style="font-family:sans-serif">تحلیل Data</text></svg>'}""")
 assert page.evaluate("getComputedStyle(dynamic).fontFamily.includes('VazirmatnExt')")
 assert not errors,errors
 print('SVG chart labels and dynamic insertion PASS; anchoring and math/icon font preserved')
 b.close()
