"""Compare painted text centers with the physical centers of their cells."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
d=Path(os.getenv('EXT_DIR','extension'))
m=json.loads((d/'manifest.json').read_text())['content_scripts'][0]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
 p=b.new_page()
 p.set_content("""<meta charset=utf-8><style>
 main{width:95%;margin:auto} table{width:100%;border-collapse:collapse;table-layout:fixed}
 td:last-child,th:last-child {padding-inline-end:72px}
 td,th{padding-inline-start:12px} td div, th div{display:flex;justify-content:start;padding-inline-end:20px}
 h3{text-align:left} caption{text-align:right}
 </style><main><h3 id="ordinary">Other heading</h3><p>Paragraph</p>
 <h3 id="heading">Product Specifications</h3><div><div><table>
 <caption>Table Caption</caption><thead><tr><th>مشخصه</th><th><div>Value</div></th></tr></thead>
 <tbody><tr><td>نام فارسی</td><td>راست‌متن</td></tr>
 <tr><td>نام انگلیسی</td><td>RastMatn</td></tr>
 <tr><td>نسخه</td><td>1.5.0</td></tr>
 <tr><td>کد</td><td><code>rastmatn</code></td></tr>
 <tr><td>پلتفرم</td><td><div>ChatGPT Web</div></td></tr>
 <tr><td>نوع</td><td>Chrome Manifest V3</td></tr>
 <tr><td>انتشار</td><td>رایگان</td></tr></tbody></table></div></div></main>""")
 for f in m['css']:p.add_style_tag(path=str(d/f))
 for f in m['js']:p.evaluate((d/f).read_text())
 p.wait_for_timeout(400)
 for w in (1100,680):
  p.set_viewport_size({'width':w,'height':720})
  errors=p.evaluate("""()=>Array.from(document.querySelectorAll('td,th,caption,#heading'),e=>{
    const range=document.createRange(); range.selectNodeContents(e.firstElementChild||e);
    const t=range.getBoundingClientRect(), b=e.getBoundingClientRect();
    return Math.round(t.left+t.width/2-b.left-b.width/2);
  })""")
  print(w,errors)
  if not os.getenv('BASELINE'):assert max(map(abs,errors))<=1
  assert p.evaluate("getComputedStyle(ordinary).textAlign==='left'")
 p.evaluate("document.querySelector('th:last-child div').textContent='مقدار'")
 p.wait_for_timeout(150)
 assert p.evaluate("document.querySelector('th:last-child').dir==='rtl'")
 b.close()
