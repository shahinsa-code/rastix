import os
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
texts=['تمام نسخه‌های قبلی وزیرمتن و Persian RTL Fix را غیرفعال کن.','فایل ZIP جدید را در یک پوشه مستقل استخراج کن.','وارد chrome://extensions/ شو.','Developer mode را فعال کن.','با Load unpacked پوشه حاوی manifest.json را انتخاب کن.','صفحه ChatGPT را مجدداً بارگذاری کن.']
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
 page=browser.new_page()
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content('<meta charset=utf-8><main><article id="widget"><div class="flex" style="display:flex;gap:8px" id="row"><button role="checkbox" aria-checked="false">○</button><span id="check0">'+texts[0]+'</span></div>'+''.join('<div class="flex" style="display:flex"><input type="checkbox"><div id="check'+str(i)+'">'+t+'</div></div>' for i,t in enumerate(texts[1:],1))+'<div id="split"><span>وارد </span><span>Chrome</span><span> شو.</span></div><p id="nested">متن <span id="fragment">English</span> ادامه</p><div id="english">English only</div></article></main>')
 page.add_style_tag(path='extension/style.css')
 page.evaluate(Path('extension/content.js').read_text())
 page.evaluate(Path('extension/font.js').read_text()); page.evaluate(Path('extension/charts.js').read_text())
 page.wait_for_timeout(300)
 result=page.evaluate("""()=>({dirs:Array.from({length:6},(_,i)=>getComputedStyle(document.getElementById('check'+i)).direction),row:getComputedStyle(row).direction,split:getComputedStyle(split).direction,fragment:fragment.hasAttribute('data-vz-dir'),english:english.hasAttribute('data-vz-dir')})""")
 print(result)
 assert result['dirs']==['rtl']*6 and result['row']=='ltr' and result['split']=='rtl' and not result['fragment'] and not result['english']
 assert page.evaluate("""()=>Array.from({length:6},(_,i)=>document.getElementById('check'+i).textContent)""")==texts
 page.evaluate("""()=>{check0.textContent='English only';widget.insertAdjacentHTML('beforeend','<label><input type="checkbox"><span id="late">وارد ChatGPT شو.</span></label>')}""")
 page.wait_for_timeout(250)
 assert page.evaluate("!check0.hasAttribute('data-vz-dir')&&late.dir==='rtl'")
 assert not errors,errors
 print('Checklist, split spans, checkbox order, exact text and dynamic change PASS')
 browser.close()
